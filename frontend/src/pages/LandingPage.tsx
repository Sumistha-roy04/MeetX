import React, { useState } from 'react';
import { Page, UserSession } from '../App';
import {
  Video, ChevronDown, Keyboard, Link as LinkIcon, Plus, X, Clipboard,
  MonitorUp, MessageSquare, PenTool, Captions, Pin, ShieldCheck, Zap, Hand,
  Mic, MicOff, VideoIcon, PhoneOff, Users, ArrowRight, Check,
} from 'lucide-react';
import { buildMeetingLink } from '../lib/config';
import { copyLink } from '../lib/clipboard';

interface LandingPageProps {
  navigateTo: (page: Page, meetingCode?: string) => void;
  notify: (text: string, type?: 'info' | 'success' | 'warn') => void;
  theme: 'dark' | 'light';
  user: UserSession | null;
}

// Accepts a bare code ("abc-def-ghi") or a full meeting link and returns the room code.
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

function newMeetingCode() {
  const chars = 'abcdefghijkmnpqrstuvwxyz';
  const pick = (n: number) => Array.from({ length: n }, () => chars[Math.floor(Math.random() * chars.length)]).join('');
  return `${pick(3)}-${pick(4)}-${pick(3)}`;
}

const FEATURES = [
  { icon: Zap, title: 'Works across networks', text: 'Relay servers keep calls connected on mobile data, office Wi‑Fi and strict firewalls.' },
  { icon: Pin, title: 'Pin and full screen', text: 'Pin a speaker to make them big, or open any tile in full screen with one click.' },
  { icon: MonitorUp, title: 'Screen sharing', text: 'Present a tab, a window or your whole screen to everyone in the room.' },
  { icon: MessageSquare, title: 'In-call chat', text: 'Send messages and links to the room without interrupting the speaker.' },
  { icon: PenTool, title: 'Shared whiteboard', text: 'Sketch ideas together on a live canvas that everyone sees instantly.' },
  { icon: Captions, title: 'Live captions', text: 'Turn on captions to follow along in noisy places or when audio is unclear.' },
  { icon: Hand, title: 'Raise hand and reactions', text: 'Ask to speak or react with emoji, so big meetings stay orderly.' },
  { icon: ShieldCheck, title: 'Secure sign-in', text: 'Sign in with Google or email. Sessions expire automatically after 7 days.' },
];

const STEPS = [
  { title: 'Create a meeting', text: 'Click New meeting to start now, or create a link to use later.' },
  { title: 'Share the link', text: 'Anyone with the link can open it straight into the meeting, no install needed.' },
  { title: 'Meet face to face', text: 'Talk in HD, share your screen, and pin whoever is presenting.' },
];

const TILES = [
  { initials: 'AK', name: 'Aisha', from: 'from-sky-500', to: 'to-indigo-600', speaking: true },
  { initials: 'RM', name: 'Rahul', from: 'from-fuchsia-500', to: 'to-purple-600' },
  { initials: 'SL', name: 'Sara', from: 'from-emerald-500', to: 'to-teal-600', muted: true },
  { initials: 'You', name: 'You', from: 'from-amber-500', to: 'to-orange-600' },
];

export default function LandingPage({ navigateTo, notify, theme, user }: LandingPageProps) {
  const dark = theme === 'dark';
  const [meetingCode, setMeetingCode] = useState('');
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [laterCode, setLaterCode] = useState('');
  const [showLaterModal, setShowLaterModal] = useState(false);

  const requireUser = (why: string) => {
    if (user) return true;
    notify(`Please sign in or create an account to ${why}`, 'warn');
    navigateTo('auth');
    return false;
  };

  const handleJoin = (e: React.FormEvent) => {
    e.preventDefault();
    const code = parseMeetingInput(meetingCode);
    if (!code) {
      notify('Please enter a meeting code or link', 'warn');
      return;
    }
    // Opening a meeting works for guests too: the meeting room asks for a name.
    navigateTo('meeting', code);
  };

  const handleStartInstant = () => {
    if (!requireUser('start a meeting')) return;
    notify('Starting your meeting...', 'success');
    navigateTo('meeting', newMeetingCode());
  };

  const handleCreateLater = () => {
    setDropdownOpen(false);
    if (!requireUser('create a meeting link')) return;
    setLaterCode(newMeetingCode());
    setShowLaterModal(true);
  };

  const handleCopy = async () => {
    const ok = await copyLink(buildMeetingLink(laterCode));
    notify(ok ? 'Meeting link copied' : 'Copy failed. Please copy the link manually.', ok ? 'success' : 'warn');
  };

  const muted = dark ? 'text-slate-400' : 'text-slate-600';
  const card = dark ? 'bg-slate-900/60 border-white/5' : 'bg-white border-slate-200 shadow-sm';

  return (
    <div className="relative">
      {/* Soft background glow */}
      <div className="pointer-events-none absolute inset-x-0 -top-24 h-[480px] overflow-hidden" aria-hidden>
        <div className="absolute left-1/4 top-0 h-72 w-72 rounded-full bg-blue-600/20 blur-3xl" />
        <div className="absolute right-1/4 top-20 h-72 w-72 rounded-full bg-purple-600/20 blur-3xl" />
      </div>

      {/* Hero */}
      <section className="relative grid grid-cols-1 lg:grid-cols-12 gap-12 items-center pt-6 pb-20 lg:pt-14">
        <div className="lg:col-span-6 space-y-7 text-left">
          <span className={`inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs font-semibold ${
            dark ? 'border-blue-500/30 bg-blue-500/10 text-blue-300' : 'border-blue-200 bg-blue-50 text-blue-700'
          }`}>
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
            Free · Runs in your browser · No downloads
          </span>

          <h1 className={`text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight leading-[1.05] ${dark ? 'text-white' : 'text-slate-900'}`}>
            Meet face to face,{' '}
            <span className="bg-gradient-to-r from-blue-400 via-indigo-400 to-purple-500 bg-clip-text text-transparent">from anywhere.</span>
          </h1>
          <p className={`text-base sm:text-lg leading-relaxed max-w-xl ${muted}`}>
            MeetX gives you HD video calls with screen sharing, chat and a shared whiteboard.
            Send a link, and people join in one click.
          </p>

          {/* Actions */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
            <div className="relative">
              <button
                onClick={() => setDropdownOpen(!dropdownOpen)}
                className="flex items-center justify-center gap-2 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white px-5 py-3 font-semibold rounded-xl shadow-lg shadow-blue-900/30 transition-all text-sm w-full sm:w-auto"
              >
                <Video className="w-4 h-4" />
                <span>New meeting</span>
                <ChevronDown className={`w-3.5 h-3.5 transition-transform ${dropdownOpen ? 'rotate-180' : ''}`} />
              </button>
              {dropdownOpen && (
                <>
                  <div className="fixed inset-0 z-40" onClick={() => setDropdownOpen(false)} />
                  <div className={`absolute left-0 mt-2 w-64 rounded-xl border shadow-2xl z-50 overflow-hidden ${
                    dark ? 'bg-slate-900 border-white/10 text-slate-200' : 'bg-white border-slate-200 text-slate-700'
                  }`}>
                    <button onClick={handleStartInstant} className={`w-full px-4 py-3 text-left flex items-center gap-3 text-sm font-medium ${dark ? 'hover:bg-slate-800' : 'hover:bg-slate-50'}`}>
                      <Plus className="w-4 h-4 text-blue-400" />
                      <span>Start an instant meeting</span>
                    </button>
                    <button onClick={handleCreateLater} className={`w-full px-4 py-3 text-left flex items-center gap-3 text-sm font-medium ${dark ? 'hover:bg-slate-800' : 'hover:bg-slate-50'}`}>
                      <LinkIcon className="w-4 h-4 text-purple-400" />
                      <span>Create a meeting for later</span>
                    </button>
                  </div>
                </>
              )}
            </div>

            <form onSubmit={handleJoin} className="flex-1 flex items-center gap-2 max-w-md">
              <div className="relative flex-1">
                <Keyboard className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-500 pointer-events-none" />
                <input
                  type="text"
                  aria-label="Meeting code or link"
                  placeholder="Enter a code or link"
                  value={meetingCode}
                  onChange={(e) => setMeetingCode(e.target.value)}
                  className={`w-full pl-9 pr-3 py-3 rounded-xl border font-medium outline-none focus:ring-2 focus:ring-blue-500/50 focus:border-blue-500 transition-all text-sm ${
                    dark ? 'bg-slate-900/80 border-slate-800 text-white placeholder-slate-500' : 'bg-white border-slate-300 text-slate-900 placeholder-slate-400'
                  }`}
                />
              </div>
              <button
                type="submit"
                disabled={!meetingCode.trim()}
                className={`text-sm font-semibold py-3 px-4 rounded-xl transition-colors ${
                  meetingCode.trim()
                    ? (dark ? 'text-blue-300 bg-blue-500/15 hover:bg-blue-500/25' : 'text-blue-700 bg-blue-50 hover:bg-blue-100')
                    : 'text-slate-500 cursor-not-allowed'
                }`}
              >
                Join
              </button>
            </form>
          </div>

          <ul className={`flex flex-wrap gap-x-5 gap-y-2 text-xs font-medium ${muted}`}>
            {['Works in Chrome, Edge, Firefox and Safari', 'Join from a link, no account needed', 'Sign in with Google'].map(t => (
              <li key={t} className="flex items-center gap-1.5"><Check className="w-3.5 h-3.5 text-emerald-400" />{t}</li>
            ))}
          </ul>
        </div>

        {/* Product preview */}
        <div className="lg:col-span-6">
          <div className={`relative rounded-2xl border p-3 shadow-2xl ${dark ? 'bg-slate-900/80 border-white/10 shadow-black/40' : 'bg-white border-slate-200'}`}>
            <div className="flex items-center justify-between px-2 pb-3">
              <div className="flex gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-rose-500/80" />
                <span className="h-2.5 w-2.5 rounded-full bg-amber-500/80" />
                <span className="h-2.5 w-2.5 rounded-full bg-emerald-500/80" />
              </div>
              <span className={`text-[11px] font-medium ${muted}`}>Weekly sync · 4 people</span>
              <span className="flex items-center gap-1 text-[11px] font-semibold text-rose-400">
                <span className="h-1.5 w-1.5 rounded-full bg-rose-400 animate-pulse" />Live
              </span>
            </div>
            <div className="grid grid-cols-2 gap-2">
              {TILES.map(t => (
                <div
                  key={t.name}
                  className={`relative aspect-video rounded-xl bg-gradient-to-br ${t.from} ${t.to} flex items-center justify-center overflow-hidden ${
                    t.speaking ? 'ring-2 ring-emerald-400 ring-offset-2 ' + (dark ? 'ring-offset-slate-900' : 'ring-offset-white') : ''
                  }`}
                >
                  <div className="h-12 w-12 sm:h-14 sm:w-14 rounded-full bg-white/20 backdrop-blur flex items-center justify-center text-white font-bold text-sm">
                    {t.initials}
                  </div>
                  <span className="absolute bottom-1.5 left-2 rounded-md bg-black/40 px-1.5 py-0.5 text-[10px] font-semibold text-white">{t.name}</span>
                  {t.muted && <MicOff className="absolute top-2 right-2 w-3.5 h-3.5 text-white/80" />}
                </div>
              ))}
            </div>
            <div className="mt-3 flex items-center justify-center gap-2">
              {[Mic, VideoIcon, MonitorUp, MessageSquare, Users].map((Icon, i) => (
                <span key={i} className={`h-9 w-9 rounded-full flex items-center justify-center ${dark ? 'bg-slate-800 text-slate-300' : 'bg-slate-100 text-slate-600'}`}>
                  <Icon className="w-4 h-4" />
                </span>
              ))}
              <span className="h-9 w-12 rounded-full flex items-center justify-center bg-rose-600 text-white"><PhoneOff className="w-4 h-4" /></span>
            </div>
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="py-16">
        <div className="max-w-2xl mb-10 text-left">
          <p className="text-xs font-bold uppercase tracking-widest text-blue-400">Features</p>
          <h2 className={`mt-2 text-3xl font-extrabold tracking-tight ${dark ? 'text-white' : 'text-slate-900'}`}>Everything a meeting needs</h2>
          <p className={`mt-3 ${muted}`}>Built on WebRTC, so audio and video go straight between participants whenever the network allows it.</p>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {FEATURES.map(({ icon: Icon, title, text }) => (
            <div key={title} className={`rounded-2xl border p-5 text-left transition-colors ${card} ${dark ? 'hover:border-blue-500/30' : 'hover:border-blue-300'}`}>
              <div className="h-10 w-10 rounded-xl bg-gradient-to-br from-blue-500/20 to-purple-500/20 text-blue-400 flex items-center justify-center">
                <Icon className="w-5 h-5" />
              </div>
              <h3 className={`mt-4 font-bold ${dark ? 'text-white' : 'text-slate-900'}`}>{title}</h3>
              <p className={`mt-1.5 text-sm leading-relaxed ${muted}`}>{text}</p>
            </div>
          ))}
        </div>
      </section>

      {/* How it works */}
      <section className="py-16">
        <h2 className={`text-3xl font-extrabold tracking-tight text-left ${dark ? 'text-white' : 'text-slate-900'}`}>Start a call in seconds</h2>
        <ol className="mt-8 grid grid-cols-1 md:grid-cols-3 gap-4">
          {STEPS.map((s, i) => (
            <li key={s.title} className={`rounded-2xl border p-6 text-left ${card}`}>
              <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-r from-blue-600 to-purple-600 text-sm font-bold text-white">{i + 1}</span>
              <h3 className={`mt-4 font-bold ${dark ? 'text-white' : 'text-slate-900'}`}>{s.title}</h3>
              <p className={`mt-1.5 text-sm leading-relaxed ${muted}`}>{s.text}</p>
            </li>
          ))}
        </ol>
      </section>

      {/* CTA */}
      <section className="py-10">
        <div className="rounded-3xl bg-gradient-to-r from-blue-600 to-purple-600 p-8 sm:p-12 flex flex-col md:flex-row items-start md:items-center justify-between gap-6 text-left">
          <div>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-white">Ready for your next meeting?</h2>
            <p className="mt-2 text-blue-100">Create a free account and start a call in under a minute.</p>
          </div>
          <button
            onClick={() => (user ? handleStartInstant() : navigateTo('auth'))}
            className="inline-flex items-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-bold text-slate-900 hover:bg-blue-50 transition-colors"
          >
            {user ? 'Start a meeting' : 'Get started free'}
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </section>

      {/* "Create a meeting for later" modal */}
      {showLaterModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm" onClick={() => setShowLaterModal(false)}>
          <div
            role="dialog"
            aria-modal="true"
            onClick={e => e.stopPropagation()}
            className={`border p-6 rounded-2xl w-full max-w-md text-left space-y-4 shadow-2xl ${dark ? 'bg-slate-900 border-white/10' : 'bg-white border-slate-200'}`}
          >
            <div className="flex justify-between items-center">
              <h3 className={`text-lg font-bold ${dark ? 'text-white' : 'text-slate-900'}`}>Here's your meeting link</h3>
              <button aria-label="Close" onClick={() => setShowLaterModal(false)} className="p-1 rounded-lg hover:bg-slate-500/10 text-slate-400">
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className={`text-sm ${muted}`}>Send this link to the people you want to meet with. Save it so you can use it later.</p>
            <div className={`p-3 rounded-xl text-center ${dark ? 'bg-slate-950 border border-white/5' : 'bg-slate-50 border border-slate-200'}`}>
              <span className="text-[10px] uppercase font-bold text-slate-500 tracking-widest block">Room code</span>
              <span className={`text-lg font-black tracking-widest select-all ${dark ? 'text-white' : 'text-slate-900'}`}>{laterCode}</span>
            </div>
            <div className={`flex items-center justify-between p-3 rounded-xl gap-3 ${dark ? 'bg-slate-950 border border-white/5' : 'bg-slate-50 border border-slate-200'}`}>
              <a href={buildMeetingLink(laterCode)} target="_blank" rel="noopener noreferrer" className="text-xs font-semibold text-blue-400 hover:underline break-all flex-1">
                {buildMeetingLink(laterCode)}
              </a>
              <button onClick={handleCopy} className="p-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white flex items-center gap-1.5 text-xs font-semibold shrink-0">
                <Clipboard className="w-4 h-4" />
                <span>Copy</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
