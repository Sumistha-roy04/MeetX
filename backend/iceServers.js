// Builds the list of ICE servers (STUN + TURN) that browsers use to connect.
//
// STUN alone only works when both people are on "easy" networks. Most mobile
// data, college Wi-Fi and office networks need a TURN relay, otherwise the
// call connects but nobody sees or hears the other person.
//
// Configure TURN with environment variables (pick one option):
//   A) Metered (free tier):  METERED_APP=<your-app-name>  METERED_API_KEY=<key>
//   B) Any TURN server:      TURN_URLS=turn:host:3478,turns:host:443?transport=tcp
//                            TURN_USERNAME=<user>  TURN_CREDENTIAL=<password>

const STUN_SERVERS = [
  { urls: ['stun:stun.l.google.com:19302', 'stun:stun1.l.google.com:19302'] },
];

const CACHE_MS = 10 * 60 * 1000;
let cache = { servers: null, expires: 0 };

function staticTurnFromEnv(env) {
  if (!env.TURN_URLS || !env.TURN_USERNAME || !env.TURN_CREDENTIAL) return [];
  const urls = env.TURN_URLS.split(',').map((u) => u.trim()).filter(Boolean);
  if (urls.length === 0) return [];
  return [{ urls, username: env.TURN_USERNAME, credential: env.TURN_CREDENTIAL }];
}

async function meteredTurnFromEnv(env, fetchImpl) {
  if (!env.METERED_APP || !env.METERED_API_KEY) return [];
  const url = `https://${encodeURIComponent(env.METERED_APP)}.metered.live/api/v1/turn/credentials?apiKey=${encodeURIComponent(env.METERED_API_KEY)}`;
  const res = await fetchImpl(url);
  if (!res.ok) throw new Error(`Metered TURN request failed with status ${res.status}`);
  const servers = await res.json();
  if (!Array.isArray(servers)) throw new Error('Metered TURN response was not a list');
  return servers;
}

async function getIceServers({ env = process.env, fetchImpl = globalThis.fetch, now = Date.now() } = {}) {
  if (cache.servers && cache.expires > now) return cache.servers;

  let turn = staticTurnFromEnv(env);
  if (turn.length === 0) {
    try {
      turn = await meteredTurnFromEnv(env, fetchImpl);
    } catch (err) {
      console.error('[ICE] Could not load TURN credentials:', err.message);
      turn = [];
    }
  }

  const servers = [...STUN_SERVERS, ...turn];
  // Only cache a result that includes TURN, so a temporary failure is retried.
  if (turn.length > 0) cache = { servers, expires: now + CACHE_MS };
  return servers;
}

function hasTurn(servers) {
  return servers.some((s) => [].concat(s.urls).some((u) => /^turns?:/.test(u)));
}

function resetIceCache() {
  cache = { servers: null, expires: 0 };
}

module.exports = { getIceServers, hasTurn, resetIceCache, STUN_SERVERS };
