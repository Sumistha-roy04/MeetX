// Helpers for meeting codes and the "recent meetings" list kept in this browser.

// Accepts a bare code ("abc-defg-hij") or a full meeting link and returns the room code.
export function parseMeetingInput(raw: string): string {
  const value = raw.trim();
  if (!value) return '';
  try {
    const url = new URL(value);
    const fromQuery = url.searchParams.get('room');
    if (fromQuery) return fromQuery;
    const parts = url.pathname.split('/').filter(Boolean);
    const i = parts.indexOf('room');
    if (i !== -1 && parts[i + 1]) return parts[i + 1];
    return parts[parts.length - 1] || '';
  } catch {
    return value.replace(/\s+/g, '');
  }
}

export function newMeetingCode(): string {
  const chars = 'abcdefghijkmnpqrstuvwxyz';
  const pick = (n: number) => Array.from({ length: n }, () => chars[Math.floor(Math.random() * chars.length)]).join('');
  return `${pick(3)}-${pick(4)}-${pick(3)}`;
}

export interface RecentMeeting {
  code: string;
  at: number; // last joined, ms since epoch
}

const KEY = 'meetx_recent_meetings';
const MAX = 8;

export function getRecentMeetings(): RecentMeeting[] {
  try {
    const list = JSON.parse(localStorage.getItem(KEY) || '[]');
    return Array.isArray(list) ? list.filter(m => m && typeof m.code === 'string' && typeof m.at === 'number') : [];
  } catch {
    return [];
  }
}

export function rememberMeeting(code: string, now = Date.now()): void {
  try {
    const rest = getRecentMeetings().filter(m => m.code !== code);
    localStorage.setItem(KEY, JSON.stringify([{ code, at: now }, ...rest].slice(0, MAX)));
  } catch { /* storage blocked: nothing to remember */ }
}

export function forgetMeeting(code: string): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(getRecentMeetings().filter(m => m.code !== code)));
  } catch { /* ignore */ }
}

export function timeAgo(at: number, now = Date.now()): string {
  const s = Math.max(0, Math.round((now - at) / 1000));
  if (s < 60) return 'just now';
  const m = Math.round(s / 60);
  if (m < 60) return `${m} min ago`;
  const h = Math.round(m / 60);
  if (h < 24) return `${h} hr ago`;
  const d = Math.round(h / 24);
  return d === 1 ? 'yesterday' : `${d} days ago`;
}
