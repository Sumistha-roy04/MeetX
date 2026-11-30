// Where the backend (REST API + Socket.io signaling) lives.
// Override at build time with VITE_BACKEND_URL, e.g. VITE_BACKEND_URL=https://api.example.com
const isLocal = typeof window !== 'undefined' &&
  (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1');

export const BACKEND_URL: string =
  (import.meta.env.VITE_BACKEND_URL as string | undefined) ||
  (isLocal ? 'http://localhost:5000' : 'https://meetx-backend-k5px.onrender.com');

const FALLBACK_ICE_SERVERS: RTCIceServer[] = [
  { urls: ['stun:stun.l.google.com:19302', 'stun:stun1.l.google.com:19302'] },
];

// Ask the backend for STUN + TURN servers. TURN credentials stay on the server.
export async function fetchIceServers(): Promise<RTCIceServer[]> {
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 8000);
    const res = await fetch(`${BACKEND_URL}/api/ice-servers`, { signal: controller.signal });
    clearTimeout(timer);
    if (!res.ok) throw new Error(`status ${res.status}`);
    const data = await res.json();
    if (Array.isArray(data.iceServers) && data.iceServers.length > 0) return data.iceServers;
  } catch (err) {
    console.warn('[WebRTC] Could not load ICE servers, using STUN only:', err);
  }
  return FALLBACK_ICE_SERVERS;
}

// Public link people click to open a meeting. Always points at this site,
// so a shared link opens MeetX directly. Override with VITE_PUBLIC_URL if needed.
export function buildMeetingLink(code: string): string {
  const base = ((import.meta.env.VITE_PUBLIC_URL as string | undefined) || window.location.origin).replace(/\/$/, '');
  return `${base}/?room=${encodeURIComponent(code)}`;
}
