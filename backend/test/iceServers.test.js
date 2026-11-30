const { test, beforeEach } = require('node:test');
const assert = require('node:assert/strict');
const { getIceServers, hasTurn, resetIceCache, STUN_SERVERS } = require('../iceServers');

beforeEach(() => resetIceCache());

const noFetch = () => { throw new Error('fetch should not be called'); };

test('falls back to STUN only when no TURN is configured', async () => {
  const servers = await getIceServers({ env: {}, fetchImpl: noFetch });
  assert.deepEqual(servers, STUN_SERVERS);
  assert.equal(hasTurn(servers), false);
});

test('uses a static TURN server from env', async () => {
  const env = { TURN_URLS: 'turn:t.example.com:3478, turns:t.example.com:443?transport=tcp', TURN_USERNAME: 'u', TURN_CREDENTIAL: 'p' };
  const servers = await getIceServers({ env, fetchImpl: noFetch });
  assert.equal(hasTurn(servers), true);
  assert.deepEqual(servers.at(-1), {
    urls: ['turn:t.example.com:3478', 'turns:t.example.com:443?transport=tcp'],
    username: 'u',
    credential: 'p',
  });
});

test('fetches and caches Metered TURN credentials', async () => {
  let calls = 0;
  const fetchImpl = async (url) => {
    calls += 1;
    assert.match(url, /^https:\/\/myapp\.metered\.live\/api\/v1\/turn\/credentials\?apiKey=k$/);
    return { ok: true, json: async () => [{ urls: 'turn:global.relay.metered.ca:80', username: 'a', credential: 'b' }] };
  };
  const env = { METERED_APP: 'myapp', METERED_API_KEY: 'k' };
  const first = await getIceServers({ env, fetchImpl, now: 0 });
  const second = await getIceServers({ env, fetchImpl, now: 1000 });
  assert.equal(hasTurn(first), true);
  assert.deepEqual(first, second);
  assert.equal(calls, 1);
});

test('keeps working with STUN when the TURN provider fails', async () => {
  const fetchImpl = async () => ({ ok: false, status: 401 });
  const servers = await getIceServers({ env: { METERED_APP: 'a', METERED_API_KEY: 'bad' }, fetchImpl });
  assert.deepEqual(servers, STUN_SERVERS);
});
