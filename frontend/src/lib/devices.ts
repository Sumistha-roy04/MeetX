// Helpers for picking the microphone, speaker and camera used in a call.
// Kept free of React so the decisions can be unit tested.

export type DeviceKind = 'audioinput' | 'audiooutput' | 'videoinput';

export interface DeviceOption {
  deviceId: string;
  groupId: string;
  label: string;
}

export interface DeviceLists {
  mics: DeviceOption[];
  speakers: DeviceOption[];
  cameras: DeviceOption[];
  // Name of the device the system currently uses as its default, per kind.
  defaultLabel: { mic: string; speaker: string; camera: string };
  // groupId of the system default microphone. Used to notice when the
  // default changes, for example when a Bluetooth headset connects.
  defaultMicGroupId: string;
}

// The user's choice per kind. An empty string means "same as system".
export interface DevicePrefs {
  mic: string;
  speaker: string;
  camera: string;
}

export const EMPTY_PREFS: DevicePrefs = { mic: '', speaker: '', camera: '' };

// Chrome adds two virtual entries that point at a real device.
const VIRTUAL_IDS = new Set(['default', 'communications']);

const FALLBACK_NAMES: Record<DeviceKind, string> = {
  audioinput: 'Microphone',
  audiooutput: 'Speaker',
  videoinput: 'Camera',
};

// Chrome labels its virtual entry "Default - AirPods (Bluetooth)".
export function cleanLabel(label: string): string {
  return label.replace(/^(Default|Communications)\s*-\s*/i, '').trim();
}

type DeviceLike = Pick<MediaDeviceInfo, 'deviceId' | 'groupId' | 'kind' | 'label'>;

export function groupDevices(devices: DeviceLike[]): DeviceLists {
  const byKind = (kind: DeviceKind) => devices.filter(d => d.kind === kind);

  const realOptions = (kind: DeviceKind): DeviceOption[] => {
    const seen = new Set<string>();
    const out: DeviceOption[] = [];
    byKind(kind).forEach(d => {
      if (!d.deviceId || VIRTUAL_IDS.has(d.deviceId) || seen.has(d.deviceId)) return;
      seen.add(d.deviceId);
      out.push({
        deviceId: d.deviceId,
        groupId: d.groupId,
        label: cleanLabel(d.label) || `${FALLBACK_NAMES[kind]} ${out.length + 1}`,
      });
    });
    return out;
  };

  // The spec puts the default device first. Chrome makes that a virtual
  // "default" entry, other browsers list the real device first.
  const defaultEntry = (kind: DeviceKind) => {
    const list = byKind(kind);
    return list.find(d => d.deviceId === 'default') || list[0];
  };

  const label = (kind: DeviceKind) => cleanLabel(defaultEntry(kind)?.label || '');

  return {
    mics: realOptions('audioinput'),
    speakers: realOptions('audiooutput'),
    cameras: realOptions('videoinput'),
    defaultLabel: { mic: label('audioinput'), speaker: label('audiooutput'), camera: label('videoinput') },
    defaultMicGroupId: defaultEntry('audioinput')?.groupId || '',
  };
}

// The device id to ask for: the user's pick if it is still plugged in,
// otherwise undefined, which means the system default.
export function resolveDeviceId(options: DeviceOption[], preferred: string): string | undefined {
  if (!preferred) return undefined;
  return options.some(o => o.deviceId === preferred) ? preferred : undefined;
}

export interface TrackInfo {
  readyState: MediaStreamTrackState | null;
  deviceId?: string;
  groupId?: string;
}

export function trackInfo(track: MediaStreamTrack | null | undefined): TrackInfo {
  if (!track) return { readyState: null };
  const settings = typeof track.getSettings === 'function' ? track.getSettings() : {};
  return { readyState: track.readyState, deviceId: settings.deviceId, groupId: settings.groupId };
}

// Decide whether the microphone has to be opened again after the device list
// changed or the track stopped. This is what keeps voice flowing when a
// Bluetooth headset connects or disconnects in the middle of a call.
export function needsDeviceSwitch(
  track: TrackInfo,
  options: DeviceOption[],
  preferred: string,
  defaultGroupId = ''
): boolean {
  if (track.readyState !== 'live') return true;

  const target = resolveDeviceId(options, preferred);
  if (target) {
    // A specific device was chosen and is plugged in: make sure we use it.
    return track.deviceId !== target;
  }

  // Following the system default (or the chosen device was unplugged).
  if (track.deviceId && !VIRTUAL_IDS.has(track.deviceId) && !options.some(o => o.deviceId === track.deviceId)) {
    return true; // the device we were capturing from is gone
  }
  if (preferred && track.deviceId === preferred) {
    return true; // chosen device unplugged but the track has not ended yet
  }
  if (defaultGroupId && track.groupId && track.groupId !== defaultGroupId) {
    return true; // the system default moved to another device
  }
  return false;
}

// Human name of the device a track is reading from.
export function describeTrack(track: TrackInfo, options: DeviceOption[], fallback = ''): string {
  if (track.readyState !== 'live') return '';
  const byId = options.find(o => o.deviceId === track.deviceId);
  if (byId) return byId.label;
  const byGroup = track.groupId ? options.find(o => o.groupId === track.groupId) : undefined;
  return byGroup?.label || fallback;
}

export function supportsSpeakerSelection(): boolean {
  return typeof HTMLMediaElement !== 'undefined' && 'setSinkId' in HTMLMediaElement.prototype;
}

const PREFS_KEY = 'meetx_devices';

export function loadDevicePrefs(storage: Pick<Storage, 'getItem'> | null = safeStorage()): DevicePrefs {
  try {
    const raw = storage?.getItem(PREFS_KEY);
    if (!raw) return { ...EMPTY_PREFS };
    const parsed = JSON.parse(raw);
    return {
      mic: typeof parsed.mic === 'string' ? parsed.mic : '',
      speaker: typeof parsed.speaker === 'string' ? parsed.speaker : '',
      camera: typeof parsed.camera === 'string' ? parsed.camera : '',
    };
  } catch {
    return { ...EMPTY_PREFS };
  }
}

export function saveDevicePrefs(prefs: DevicePrefs, storage: Pick<Storage, 'setItem'> | null = safeStorage()) {
  try { storage?.setItem(PREFS_KEY, JSON.stringify(prefs)); } catch { /* private mode */ }
}

function safeStorage(): Storage | null {
  try { return typeof localStorage === 'undefined' ? null : localStorage; } catch { return null; }
}

// Put a new mic or camera track on every call connection. Returns the
// connections that need a new offer because they were not sending this kind
// of media before (for example you joined without a microphone).
export async function replaceTrackOnPeers(
  pcs: RTCPeerConnection[],
  kind: 'audio' | 'video',
  track: MediaStreamTrack,
  stream: MediaStream
): Promise<RTCPeerConnection[]> {
  const needOffer: RTCPeerConnection[] = [];
  for (const pc of pcs) {
    if (pc.connectionState === 'closed') continue;
    const transceiver = pc.getTransceivers().find(t =>
      t.currentDirection !== 'stopped' &&
      (t.sender.track?.kind === kind || t.receiver.track?.kind === kind)
    );
    if (!transceiver) {
      pc.addTrack(track, stream);
      needOffer.push(pc);
      continue;
    }
    try {
      await transceiver.sender.replaceTrack(track);
    } catch (err) {
      console.warn(`[WebRTC] replaceTrack(${kind}) failed:`, err);
    }
    if (transceiver.direction === 'recvonly' || transceiver.direction === 'inactive') {
      transceiver.direction = transceiver.direction === 'recvonly' ? 'sendrecv' : 'sendonly';
      needOffer.push(pc);
    }
  }
  return needOffer;
}
