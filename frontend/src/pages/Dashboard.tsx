import React, { useMemo, useState } from 'react';
import { Page, UserSession } from '../App';
import {
  Video, Keyboard, Link as LinkIcon, X, Clipboard, Clock, ArrowRight, Copy,
  Trash2, MonitorUp, Pin, Captions, Sparkles,
} from 'lucide-react';
import { buildMeetingLink } from '../lib/config';
import { copyLink } from '../lib/clipboard';
import { parseMeetingInput, newMeetingCode, getRecentMeetings, forgetMeeting, timeAgo, RecentMeeting } from '../lib/meeting';

interface DashboardProps {
  navigateTo: (page: Page, code?: string) => void;
  notify: (text: string, type?: 'info' | 'success' | 'warn') => void;
  user: UserSession | null;
  theme: 'dark' | 'light';
}

const TIPS = [
  { icon: Pin, title: 'Pin a speaker', text: 'Double-click any video to pin it, or use the full-screen button on a tile.' },
  { icon: MonitorUp, title: 'Share your screen', text: 'Present a tab, a window or your whole screen from the control bar.' },
  { icon: Captions, title: 'Turn on captions', text: 'Live captions help when audio is unclear or you are somewhere noisy.' },
];

function greeting(hour: number) {
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
}

export default function Dashboard({ navigateTo, notify, user, theme }: DashboardProps) {
  const dark = theme === 'dark';
  const [meetingCode, setMeetingCode] = useState('');
  const [laterCode, setLaterCode] = useState('');
  const [recent, setRecent] = useState<RecentMeeting[]>(() => getRecentMeetings());
  const firstName = (user?.name || '').split(' ')[0];
  const hello = useMemo(() => greeting(new Date().getHours()), []);

  const muted = dark ? 'text-slate-400' : 'text-slate-600';
  const heading = dark ? 'text-white' : 'text-slate-900';
  const card = dark ? 'bg-slate-900/60 border-white/5' : 'bg-white border-slate-200 shadow-sm';

  const handleJoin = (e: React.FormEvent) => {
    e.preventDefault();
    const code = parseMeetingInput(meetingCode);
    if (!code) {
      notify('Please enter a meeting code or link', 'warn');
      return;
    }
    navigateTo('meeting', code);
  };

  const startNow = () => {
    notify('Starting your meeting...', 'success');
    navigateTo('meeting', newMeetingCode());
  };

  const copy = async (code: string) => {
    const ok = await copyLink(buildMeetingLink(code));
    notify(ok ? 'Meeting link copied' : 'Copy failed. Please copy the link manually.', ok ? 'success' : 'warn');
  };

  const remove = (code: string) => {
    forgetMeeting(code);
    setRecent(getRecentMeetings());
  };

  return (
    <div className="py-6 space-y-10 text-left">
      {/* Greeting */}
      <header className="space-y-2">
        <p className={`text-sm font-medium ${muted}`}>
          {new Date().toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' })}
        </p>
        <h1 className={`text-3xl sm:text-4xl font-extrabold tracking-tight ${heading}`}>
          {hello}{firstName ? `, ${firstName}` : ''}
        </h1>
      </header>

      {/* Quick actions */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <button
          onClick={startNow}
          className="group rounded-2xl p-6 text-left bg-gradient-to-br from-blue-600 to-indigo-700 text-white shadow-lg shadow-blue-900/30 hover:from-blue-500 hover:to-indigo-600 transition-colors"
        >
          <span className="h-11 w-11 rounded-xl bg-white/15 flex items-center justify-center"><Video className="w-5 h-5" /></span>
          <h2 className="mt-5 text-lg font-bold">New meeting</h2>
          <p className="mt-1 text-sm text-blue-100">Start an instant meeting and invite people with a link.</p>
          <span className="mt-4 inline-flex items-center gap-1 text-sm font-semibold">Start now <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5" /></span>
        </button>

        <div className={`rounded-2xl border p-6 ${card}`}>
          <span className="h-11 w-11 rounded-xl bg-emerald-500/15 text-emerald-400 flex items-center justify-center"><Keyboard className="w-5 h-5" /></span>
          <h2 className={`mt-5 text-lg font-bold ${heading}`}>Join a meeting</h2>
          <form onSubmit={handleJoin} className="mt-3 flex gap-2">
            <input
              aria-label="Meeting code or link"
              placeholder="Code or link"
              value={meetingCode}
              onChange={e => setMeetingCode(e.target.value)}
              className={`min-w-0 flex-1 px-3 py-2.5 rounded-xl border text-sm font-medium outline-none focus:ring-2 focus:ring-emerald-500/40 focus:border-emerald-500 ${
                dark ? 'bg-slate-950 border-slate-800 text-white placeholder-slate-500' : 'bg-slate-50 border-slate-300 text-slate-900 placeholder-slate-400'
              }`}
            />
            <button
              type="submit"
              disabled={!meetingCode.trim()}
              className="px-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-40 disabled:cursor-not-allowed text-white text-sm font-semibold"
            >
              Join
            </button>
          </form>
        </div>

        <button onClick={() => setLaterCode(newMeetingCode())} className={`group rounded-2xl border p-6 text-left transition-colors ${card} ${dark ? 'hover:border-purple-500/30' : 'hover:border-purple-300'}`}>
          <span className="h-11 w-11 rounded-xl bg-purple-500/15 text-purple-400 flex items-center justify-center"><LinkIcon className="w-5 h-5" /></span>
          <h2 className={`mt-5 text-lg font-bold ${heading}`}>Create a link for later</h2>
          <p className={`mt-1 text-sm ${muted}`}>Get a meeting link to share now and use whenever you are ready.</p>
          <span className="mt-4 inline-flex items-center gap-1 text-sm font-semibold text-purple-400">Create link <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5" /></span>
        </button>
      </section>

      <section className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Recent meetings */}
        <div className={`lg:col-span-2 rounded-2xl border ${card}`}>
          <div className={`flex items-center justify-between px-6 py-4 border-b ${dark ? 'border-white/5' : 'border-slate-200'}`}>
            <h2 className={`font-bold ${heading}`}>Recent meetings</h2>
            <span className={`text-xs ${muted}`}>Saved in this browser</span>
          </div>
          {recent.length === 0 ? (
            <div className="px-6 py-12 text-center">
              <Clock className={`w-8 h-8 mx-auto ${muted}`} />
              <p className={`mt-3 font-semibold ${heading}`}>No meetings yet</p>
              <p className={`mt-1 text-sm ${muted}`}>Meetings you start or join will show up here so you can rejoin quickly.</p>
            </div>
          ) : (
            <ul className={`divide-y ${dark ? 'divide-white/5' : 'divide-slate-100'}`}>
              {recent.map(m => (
                <li key={m.code} className="flex items-center gap-2 sm:gap-4 px-4 sm:px-6 py-3.5">
                  <span className="hidden sm:flex h-9 w-9 shrink-0 rounded-lg bg-blue-500/10 text-blue-400 items-center justify-center"><Video className="w-4 h-4" /></span>
                  <div className="min-w-0 flex-1">
                    <p className={`font-semibold tracking-wide truncate ${heading}`}>{m.code}</p>
                    <p className={`text-xs ${muted}`}>{timeAgo(m.at)}</p>
                  </div>
                  <button aria-label={`Copy link for ${m.code}`} title="Copy link" onClick={() => copy(m.code)} className={`p-2 rounded-lg ${dark ? 'hover:bg-slate-800 text-slate-400' : 'hover:bg-slate-100 text-slate-500'}`}>
                    <Copy className="w-4 h-4" />
                  </button>
                  <button aria-label={`Remove ${m.code}`} title="Remove" onClick={() => remove(m.code)} className={`p-2 rounded-lg ${dark ? 'hover:bg-slate-800 text-slate-400' : 'hover:bg-slate-100 text-slate-500'}`}>
                    <Trash2 className="w-4 h-4" />
                  </button>
                  <button onClick={() => navigateTo('meeting', m.code)} className="px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold">
                    Rejoin
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Tips */}
        <div className={`rounded-2xl border p-6 ${card}`}>
          <h2 className={`font-bold flex items-center gap-2 ${heading}`}><Sparkles className="w-4 h-4 text-amber-400" /> Tips</h2>
          <ul className="mt-4 space-y-4">
            {TIPS.map(({ icon: Icon, title, text }) => (
              <li key={title} className="flex gap-3">
                <span className={`h-8 w-8 shrink-0 rounded-lg flex items-center justify-center ${dark ? 'bg-slate-800 text-slate-300' : 'bg-slate-100 text-slate-600'}`}><Icon className="w-4 h-4" /></span>
                <div>
                  <p className={`text-sm font-semibold ${heading}`}>{title}</p>
                  <p className={`text-xs leading-relaxed ${muted}`}>{text}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* "Create a link for later" modal */}
      {laterCode && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm" onClick={() => setLaterCode('')}>
          <div
            role="dialog"
            aria-modal="true"
            onClick={e => e.stopPropagation()}
            className={`border p-6 rounded-2xl w-full max-w-md space-y-4 shadow-2xl ${dark ? 'bg-slate-900 border-white/10' : 'bg-white border-slate-200'}`}
          >
            <div className="flex justify-between items-center">
              <h3 className={`text-lg font-bold ${heading}`}>Here's your meeting link</h3>
              <button aria-label="Close" onClick={() => setLaterCode('')} className="p-1 rounded-lg hover:bg-slate-500/10 text-slate-400"><X className="w-4 h-4" /></button>
            </div>
            <p className={`text-sm ${muted}`}>Send this link to the people you want to meet with. Save it so you can use it later.</p>
            <div className={`flex items-center justify-between p-3 rounded-xl gap-3 ${dark ? 'bg-slate-950 border border-white/5' : 'bg-slate-50 border border-slate-200'}`}>
              <span className="text-xs font-semibold text-blue-400 break-all flex-1 select-all">{buildMeetingLink(laterCode)}</span>
              <button onClick={() => copy(laterCode)} className="p-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white flex items-center gap-1.5 text-xs font-semibold shrink-0">
                <Clipboard className="w-4 h-4" /><span>Copy</span>
              </button>
            </div>
            <button onClick={() => navigateTo('meeting', laterCode)} className="w-full py-2.5 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 text-white text-sm font-semibold">
              Join now
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
