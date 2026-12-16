import { describe, it, expect, vi } from 'vitest';
import {
  groupDevices, cleanLabel, resolveDeviceId, needsDeviceSwitch, describeTrack,
  loadDevicePrefs, saveDevicePrefs, replaceTrackOnPeers,
} from './devices';

const dev = (kind: MediaDeviceKind, deviceId: string, groupId: string, label: string) =>
  ({ kind, deviceId, groupId, label });

// What Chrome reports on a laptop with AirPods connected.
const chromeWithHeadset = [
  dev('audioinput', 'default', 'g-air', 'Default - AirPods (Bluetooth)'),
  dev('audioinput', 'mic-builtin', 'g-laptop', 'MacBook Microphone (Built-in)'),
  dev('audioinput', 'mic-air', 'g-air', 'AirPods (Bluetooth)'),
  dev('audiooutput', 'default', 'g-air', 'Default - AirPods (Bluetooth)'),
  dev('audiooutput', 'spk-builtin', 'g-laptop', 'MacBook Speakers (Built-in)'),
  dev('audiooutput', 'spk-air', 'g-air', 'AirPods (Bluetooth)'),
  dev('videoinput', 'cam-1', 'g-cam', 'FaceTime HD Camera'),
];

const lists = groupDevices(chromeWithHeadset);

describe('groupDevices', () => {
  it('drops the virtual default entries and keeps real devices', () => {
    expect(lists.mics.map(m => m.deviceId)).toEqual(['mic-builtin', 'mic-air']);
    expect(lists.speakers.map(s => s.deviceId)).toEqual(['spk-builtin', 'spk-air']);
    expect(lists.cameras).toHaveLength(1);
  });

  it('reports the system default device', () => {
    expect(lists.defaultLabel.mic).toBe('AirPods (Bluetooth)');
    expect(lists.defaultMicGroupId).toBe('g-air');
  });

  it('gives unnamed devices a readable fallback label', () => {
    const g = groupDevices([dev('audioinput', 'a', 'g', ''), dev('audioinput', 'b', 'g2', '')]);
    expect(g.mics.map(m => m.label)).toEqual(['Microphone 1', 'Microphone 2']);
  });

  it('uses the first device as default when there is no virtual entry (Firefox)', () => {
    const g = groupDevices([dev('audioinput', 'x', 'gx', 'USB Mic'), dev('audioinput', 'y', 'gy', 'Other')]);
    expect(g.defaultMicGroupId).toBe('gx');
    expect(g.defaultLabel.mic).toBe('USB Mic');
  });
});

describe('cleanLabel', () => {
  it('strips the Default / Communications prefix', () => {
    expect(cleanLabel('Default - Headset')).toBe('Headset');
    expect(cleanLabel('Communications - Headset')).toBe('Headset');
    expect(cleanLabel('Headset')).toBe('Headset');
  });
});

describe('resolveDeviceId', () => {
  it('keeps a chosen device that is still plugged in', () => {
    expect(resolveDeviceId(lists.mics, 'mic-air')).toBe('mic-air');
  });
  it('falls back to the system default when the chosen device is gone', () => {
    expect(resolveDeviceId(lists.mics, 'mic-gone')).toBeUndefined();
    expect(resolveDeviceId(lists.mics, '')).toBeUndefined();
  });
});

describe('needsDeviceSwitch', () => {
  it('switches when the mic track has ended (headset turned off)', () => {
    expect(needsDeviceSwitch({ readyState: 'ended', deviceId: 'mic-air' }, lists.mics, '')).toBe(true);
    expect(needsDeviceSwitch({ readyState: null }, lists.mics, '')).toBe(true);
  });

  it('follows the system default to a headset that just connected', () => {
    const builtinTrack = { readyState: 'live' as const, deviceId: 'default', groupId: 'g-laptop' };
    expect(needsDeviceSwitch(builtinTrack, lists.mics, '', lists.defaultMicGroupId)).toBe(true);
  });

  it('does nothing when already on the system default', () => {
    const airTrack = { readyState: 'live' as const, deviceId: 'default', groupId: 'g-air' };
    expect(needsDeviceSwitch(airTrack, lists.mics, '', lists.defaultMicGroupId)).toBe(false);
  });

  it('switches when the device being captured disappears', () => {
    const afterDisconnect = groupDevices(chromeWithHeadset.filter(d => !d.deviceId.endsWith('air')));
    const airTrack = { readyState: 'live' as const, deviceId: 'mic-air', groupId: 'g-air' };
    expect(needsDeviceSwitch(airTrack, afterDisconnect.mics, '', afterDisconnect.defaultMicGroupId)).toBe(true);
  });

  it('keeps a mic the user picked even when the default changes', () => {
    const builtinTrack = { readyState: 'live' as const, deviceId: 'mic-builtin', groupId: 'g-laptop' };
    expect(needsDeviceSwitch(builtinTrack, lists.mics, 'mic-builtin', lists.defaultMicGroupId)).toBe(false);
  });

  it('moves to a picked mic once it is plugged in', () => {
    const builtinTrack = { readyState: 'live' as const, deviceId: 'mic-builtin', groupId: 'g-laptop' };
    expect(needsDeviceSwitch(builtinTrack, lists.mics, 'mic-air', lists.defaultMicGroupId)).toBe(true);
  });
});

describe('describeTrack', () => {
  it('names the real device behind the default entry', () => {
    expect(describeTrack({ readyState: 'live', deviceId: 'default', groupId: 'g-air' }, lists.mics)).toBe('AirPods (Bluetooth)');
    expect(describeTrack({ readyState: 'live', deviceId: 'mic-builtin' }, lists.mics)).toBe('MacBook Microphone (Built-in)');
    expect(describeTrack({ readyState: 'ended' }, lists.mics)).toBe('');
  });
});

describe('device prefs', () => {
  it('round-trips through storage and ignores junk', () => {
    const store: Record<string, string> = {};
    const storage = { getItem: (k: string) => store[k] ?? null, setItem: (k: string, v: string) => { store[k] = v; } };
    saveDevicePrefs({ mic: 'm', speaker: 's', camera: '' }, storage);
    expect(loadDevicePrefs(storage)).toEqual({ mic: 'm', speaker: 's', camera: '' });
    store.meetx_devices = '{not json';
    expect(loadDevicePrefs(storage)).toEqual({ mic: '', speaker: '', camera: '' });
  });
});

describe('replaceTrackOnPeers', () => {
  const track = { kind: 'audio' } as MediaStreamTrack;
  const stream = {} as MediaStream;

  const fakePc = (transceivers: any[]) => ({
    connectionState: 'connected',
    getTransceivers: () => transceivers,
    addTrack: vi.fn(),
  }) as unknown as RTCPeerConnection;

  it('swaps the mic on every open call without a new offer', async () => {
    const sender = { track: { kind: 'audio' }, replaceTrack: vi.fn().mockResolvedValue(undefined) };
    const pc = fakePc([{ sender, receiver: { track: { kind: 'audio' } }, direction: 'sendrecv', currentDirection: 'sendrecv' }]);
    const needOffer = await replaceTrackOnPeers([pc], 'audio', track, stream);
    expect(sender.replaceTrack).toHaveBeenCalledWith(track);
    expect(needOffer).toEqual([]);
  });

  it('starts sending on a receive-only line and asks for a new offer', async () => {
    const t = { sender: { track: null, replaceTrack: vi.fn().mockResolvedValue(undefined) }, receiver: { track: { kind: 'audio' } }, direction: 'recvonly', currentDirection: 'recvonly' };
    const pc = fakePc([t]);
    const needOffer = await replaceTrackOnPeers([pc], 'audio', track, stream);
    expect(t.direction).toBe('sendrecv');
    expect(needOffer).toEqual([pc]);
  });

  it('adds the track when there is no audio line at all', async () => {
    const pc = fakePc([{ sender: { track: { kind: 'video' } }, receiver: { track: { kind: 'video' } }, direction: 'sendrecv' }]);
    const needOffer = await replaceTrackOnPeers([pc], 'audio', track, stream);
    expect(pc.addTrack).toHaveBeenCalledWith(track, stream);
    expect(needOffer).toEqual([pc]);
  });
});
