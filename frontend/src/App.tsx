import React, { useState, useEffect } from 'react';
import LandingPage from './pages/LandingPage';
import Dashboard from './pages/Dashboard';
import MeetingRoom from './pages/MeetingRoom';
import AuthPage from './pages/AuthPage';
import ProfilePage from './pages/ProfilePage';
import PrivacyPage from './pages/PrivacyPage';
import TermsPage from './pages/TermsPage';
import HelpPage from './pages/HelpPage';
import SecurityPage from './pages/SecurityPage';
import SupportChatbot from './components/SupportChatbot';
import { Sun, Moon, LogOut, User, LayoutDashboard, Settings, Video } from 'lucide-react';
import { BACKEND_URL } from './lib/config';
import { rememberMeeting } from './lib/meeting';

export type Page = 'landing' | 'auth' | 'dashboard' | 'meeting' | 'profile' | 'privacy' | 'terms' | 'help' | 'security';

export interface UserSession {
  id: string;
  name: string;
  email: string;
  company?: string;
  theme?: string;
  bio?: string;
  avatarUrl?: string;
}

export default function App() {
  const [currentPage, setCurrentPage] = useState<Page>('landing');
  const [theme, setTheme] = useState<'dark' | 'light'>('dark');
  const [user, setUser] = useState<UserSession | null>(null);
  const [activeMeetingCode, setActiveMeetingCode] = useState<string | null>(null);
  const [isGuest, setIsGuest] = useState(false);
  // A meeting someone tried to open before signing in. They join it right after they sign in.
  const [pendingRoom, setPendingRoom] = useState<string | null>(null);
  const pendingRoomRef = React.useRef<string | null>(null);
  const setPending = (code: string | null) => { pendingRoomRef.current = code; setPendingRoom(code); };
  const isSignedIn = () => { try { return !!localStorage.getItem('meetx_token'); } catch { return false; } };
  const [guestName, setGuestName] = useState(() => { try { return localStorage.getItem('meetx_guest_name') || ''; } catch { return ''; } });
  const [notifications, setNotifications] = useState<{ id: string; text: string; type: 'info' | 'success' | 'warn' }[]>([]);
  const [isChatOpen, setIsChatOpen] = useState(false);

  // Toast notifier function
  const notify = (text: string, type: 'info' | 'success' | 'warn' = 'info') => {
    const id = Math.random().toString();
    setNotifications(prev => [...prev, { id, text, type }]);
    setTimeout(() => {
      setNotifications(prev => prev.filter(n => n.id !== id));
    }, 2000);
  };

  useEffect(() => {
    // Parse room URL parameter or pathname to automatically join a meeting (e.g. ?room=abc or /room/abc)
    const urlParams = new URLSearchParams(window.location.search);
    let roomParam = urlParams.get('room');

    // Fallback: Check document.referrer for iframe parents (e.g. WordPress host page)
    if (!roomParam && document.referrer) {
      try {
        const referrerUrl = new URL(document.referrer);
        roomParam = referrerUrl.searchParams.get('room');
      } catch (e) {
        console.warn("Failed to parse referrer URL for room code:", e);
      }
    }

    const pathParts = window.location.pathname.split('/');
    const roomIndex = pathParts.indexOf('room');
    if (roomIndex !== -1 && pathParts[roomIndex + 1]) {
      roomParam = pathParts[roomIndex + 1];
    }

    if (roomParam) {
      navigateTo('meeting', roomParam);
    }

    // Check if user session is saved
    const savedUser = localStorage.getItem('meetx_user');
    const savedToken = localStorage.getItem('meetx_token');
    const savedTheme = localStorage.getItem('meetx_theme') as 'dark' | 'light' | null;
    const activeTheme = savedTheme || 'dark';
    setTheme(activeTheme);
    const html = document.documentElement;
    if (activeTheme === 'dark') {
      html.classList.add('dark');
    } else {
      html.classList.remove('dark');
    }
    if (savedUser && savedToken) {
      try {
        setUser(JSON.parse(savedUser));
        if (!roomParam) setCurrentPage('dashboard');
      } catch { /* ignore broken saved data */ }
      // Check the saved session with the server; sign out if it expired or is invalid.
      fetch(`${BACKEND_URL}/api/auth/me`, { headers: { Authorization: `Bearer ${savedToken}` } })
        .then(async res => {
          if (res.status === 401) {
            localStorage.removeItem('meetx_user');
            localStorage.removeItem('meetx_token');
            setUser(null);
            if (roomParam) setPending(roomParam);
            setCurrentPage('auth');
          } else if (res.ok) {
            const data = await res.json();
            setUser(data.user);
            localStorage.setItem('meetx_user', JSON.stringify(data.user));
          }
        })
        .catch(() => { /* offline or server asleep: keep the saved session */ });
    }
  }, []);

  const handleLogout = () => {
    localStorage.removeItem('meetx_user');
    localStorage.removeItem('meetx_token');
    setUser(null);
    setIsGuest(false);
    setCurrentPage('landing');
    notify('Logged out successfully', 'info');
  };

  const toggleTheme = () => {
    const newTheme = theme === 'dark' ? 'light' : 'dark';
    setTheme(newTheme);
    localStorage.setItem('meetx_theme', newTheme);
    const html = document.documentElement;
    if (newTheme === 'dark') {
      html.classList.add('dark');
    } else {
      html.classList.remove('dark');
    }
    notify(`Switched to ${newTheme} mode`, 'success');
  };

  const [securityTab, setSecurityTab] = useState<'overview' | 'privacy' | 'encryption' | 'compliance' | 'about'>('overview');

  const navigateTo = (page: Page, param?: string) => {
    // Meetings need an account: send signed-out people to sign in, then into the meeting.
    if (page === 'meeting' && !isSignedIn()) {
      const code = param || activeMeetingCode;
      if (code) setPending(code);
      page = 'auth';
      param = undefined;
    } else if (page === 'dashboard' && pendingRoomRef.current && isSignedIn()) {
      // Just signed in after opening a meeting link: go to that meeting.
      param = pendingRoomRef.current;
      setPending(null);
      page = 'meeting';
    } else if (page === 'landing') {
      setPending(null);
    }
    if (page === 'meeting' && param) {
      setActiveMeetingCode(param);
      rememberMeeting(param);
    }
    // Keep the meeting link in the address bar so refresh or copy-paste rejoins the same room.
    try {
      const room = page === 'meeting' ? (param || activeMeetingCode) : page === 'auth' ? pendingRoomRef.current : null;
      const url = room ? `/?room=${encodeURIComponent(room)}` : '/';
      if (window.location.pathname + window.location.search !== url) window.history.replaceState(null, '', url);
    } catch { /* ignore */ }
    if (page === 'security') {
      setSecurityTab((param as any) || 'overview');
    }
    setCurrentPage(page);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className={`min-h-screen ${theme === 'dark' ? 'bg-slate-950 text-slate-100' : 'bg-slate-50 text-slate-900'} transition-colors duration-300`}>
      {/* Toast Notification Container */}
      <div className="fixed top-4 right-4 z-50 flex flex-col gap-2">
        {notifications.map(n => (
          <div
            key={n.id}
            className={`px-4 py-3 rounded-xl border shadow-xl flex items-center gap-2 animate-float ${
              n.type === 'success' ? 'bg-emerald-950/80 border-emerald-500/30 text-emerald-400' :
              n.type === 'warn' ? 'bg-amber-950/80 border-amber-500/30 text-amber-400' :
              'bg-indigo-950/80 border-indigo-500/30 text-indigo-400'
            } backdrop-blur-md`}
          >
            <div className={`w-2 h-2 rounded-full ${
              n.type === 'success' ? 'bg-emerald-400' :
              n.type === 'warn' ? 'bg-amber-400' :
              'bg-indigo-400'
            }`} />
            <span className="text-sm font-medium">{n.text}</span>
          </div>
        ))}
      </div>

      {/* Main Navbar */}
      {currentPage !== 'meeting' && (
        <nav className={`sticky top-0 z-40 border-b transition-colors duration-300 ${
          theme === 'dark' ? 'bg-slate-950/80 border-slate-800/80' : 'bg-white/80 border-slate-200'
        } backdrop-blur-md`}>
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
            <div className="flex items-center gap-2 cursor-pointer" onClick={() => navigateTo(user ? 'dashboard' : 'landing')}>
              <div className="p-2.5 bg-gradient-to-tr from-blue-600 to-purple-600 rounded-xl shadow-lg shadow-purple-900/20 text-white">
                <Video className="w-6 h-6" />
              </div>
              <span className="text-2xl font-extrabold tracking-tight bg-gradient-to-r from-blue-400 to-purple-500 bg-clip-text text-transparent">
                MeetX
              </span>
            </div>

            <div className="flex items-center gap-4">
              
              <button
                onClick={toggleTheme}
                className={`p-2 rounded-lg transition-colors ${
                  theme === 'dark' ? 'hover:bg-slate-800 text-slate-400 hover:text-white' : 'hover:bg-slate-100 text-slate-500 hover:text-slate-900'
                }`}
                title="Toggle Theme"
              >
                {theme === 'dark' ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
              </button>

              {user ? (
                <div className="flex items-center gap-3">
                  <button
                    onClick={() => navigateTo('dashboard')}
                    className={`p-2 rounded-lg transition-colors flex items-center gap-1.5 ${
                      theme === 'dark' ? 'hover:bg-slate-800 text-slate-400' : 'hover:bg-slate-100 text-slate-600'
                    }`}
                    title="Dashboard"
                  >
                    <LayoutDashboard className="w-5 h-5" />
                  </button>
                  <button
                    onClick={() => navigateTo('profile')}
                    className={`p-2 rounded-lg transition-colors flex items-center gap-1.5 ${
                      theme === 'dark' ? 'hover:bg-slate-800 text-slate-400' : 'hover:bg-slate-100 text-slate-600'
                    }`}
                    title="Profile Settings"
                  >
                    <User className="w-5 h-5" />
                  </button>
                  <button
                    onClick={handleLogout}
                    className="flex items-center gap-1.5 text-rose-400 hover:bg-rose-500/10 px-3 py-1.5 rounded-lg text-sm font-medium transition-all"
                  >
                    <LogOut className="w-4 h-4" />
                    <span>Logout</span>
                  </button>
                </div>
              ) : (
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => navigateTo('auth')}
                    className={`px-3 sm:px-4 py-2 text-sm font-semibold rounded-xl whitespace-nowrap transition-all ${
                      theme === 'dark' ? 'hover:bg-slate-800 text-slate-200' : 'hover:bg-slate-100 text-slate-700'
                    }`}
                  >
                    Sign In
                  </button>
                  <button
                    onClick={() => navigateTo('auth')}
                    className="bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-500 hover:to-purple-500 text-white px-3 sm:px-4 py-2 text-sm font-semibold rounded-xl whitespace-nowrap shadow-lg shadow-purple-900/20 transition-all hover:scale-105 active:scale-95"
                  >
                    Get Started
                  </button>
                </div>
              )}
            </div>
          </div>
        </nav>
      )}

      {/* Render Current Page */}
      <main className={`${currentPage === 'meeting' ? '' : 'max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6'}`}>
        {currentPage === 'landing' && <LandingPage navigateTo={navigateTo} notify={notify} theme={theme} user={user} />}
        {currentPage === 'auth' && <AuthPage navigateTo={navigateTo} setUser={setUser} notify={notify} theme={theme} pendingRoom={pendingRoom} />}
        {currentPage === 'dashboard' && <Dashboard navigateTo={navigateTo} notify={notify} user={user} theme={theme} />}
        {currentPage === 'profile' && <ProfilePage user={user} setUser={setUser} notify={notify} navigateTo={navigateTo} theme={theme} />}
        {currentPage === 'privacy' && <PrivacyPage navigateTo={navigateTo} theme={theme} />}
        {currentPage === 'terms' && <TermsPage navigateTo={navigateTo} theme={theme} />}
        {currentPage === 'help' && <HelpPage navigateTo={navigateTo} theme={theme} startChat={() => setIsChatOpen(true)} />}
        {currentPage === 'security' && <SecurityPage navigateTo={navigateTo} theme={theme} initialTab={securityTab} startChat={() => setIsChatOpen(true)} />}
        {currentPage === 'meeting' && (
          <MeetingRoom
            meetingCode={activeMeetingCode || 'abc-defg-hij'}
            user={user}
            isGuest={isGuest}
            guestName={guestName}
            setGuestName={setGuestName}
            setIsGuest={setIsGuest}
            navigateTo={navigateTo}
            notify={notify}
            theme={theme}
          />
        )}
      </main>

      {/* Main Footer */}
      {currentPage !== 'meeting' && (
        <footer className={`border-t py-12 transition-colors duration-300 mt-20 ${
          theme === 'dark' ? 'bg-slate-950 border-slate-800/80 text-slate-400' : 'bg-white border-slate-200 text-slate-500'
        }`}>
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col md:flex-row justify-between items-center gap-6">
            <div className="flex items-center gap-2">
              <div className="p-1.5 bg-gradient-to-tr from-blue-600 to-purple-600 rounded-lg text-white">
                <Video className="w-4 h-4" />
              </div>
              <span className="font-extrabold bg-gradient-to-r from-blue-400 to-purple-500 bg-clip-text text-transparent">MeetX</span>
              <span className="text-xs">&copy; 2026 MeetX Inc. All rights reserved.</span>
            </div>
            <div className="flex gap-6 text-sm">
              <button onClick={() => navigateTo('privacy')} className="hover:text-purple-500 transition-colors font-semibold">Privacy Policy</button>
              <button onClick={() => navigateTo('terms')} className="hover:text-purple-500 transition-colors font-semibold">Terms of Service</button>
              <button onClick={() => navigateTo('help')} className="hover:text-purple-500 transition-colors font-semibold">Help Center</button>
              <button onClick={() => navigateTo('security')} className="hover:text-purple-500 transition-colors font-semibold">Security</button>
            </div>
          </div>
        </footer>
      )}

      {/* Floating Chat Trigger Button with Bot Logo */}
      {!isChatOpen && currentPage !== 'meeting' && (
        <button
          onClick={() => setIsChatOpen(true)}
          className="fixed bottom-6 right-6 w-16 h-16 rounded-full bg-transparent flex items-center justify-center z-50 transition-all hover:scale-110 active:scale-95 shadow-xl"
          title="Open Support Chat"
        >
          <svg className="w-full h-full filter drop-shadow-lg" viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg">
            <defs>
              <linearGradient id="botGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#3b82f6" />
                <stop offset="100%" stopColor="#a855f7" />
              </linearGradient>
            </defs>
            {/* Antenna */}
            <rect x="47" y="10" width="6" height="15" rx="3" fill="url(#botGrad)" />
            <circle cx="50" cy="10" r="6" fill="url(#botGrad)" />
            
            {/* Main Outer Head Bubble */}
            <rect x="15" y="22" width="70" height="60" rx="22" fill="url(#botGrad)" />
            <path d="M42 80 L50 94 L58 80 Z" fill="url(#botGrad)" />
            
            {/* Dark Face Shield */}
            <rect x="23" y="30" width="54" height="42" rx="14" fill="#0f172a" />
            
            {/* Glowing Blue Eyes */}
            <rect x="36" y="42" width="6" height="15" rx="3" fill="#38bdf8" />
            <rect x="58" y="42" width="6" height="15" rx="3" fill="#38bdf8" />
            
            {/* Smiling Mouth */}
            <path d="M44 61 Q50 66 56 61" stroke="#38bdf8" strokeWidth="4" strokeLinecap="round" fill="none" />
            
            {/* Speech Bubble Badge on Right side */}
            <circle cx="82" cy="54" r="11" fill="url(#botGrad)" />
            <circle cx="77" cy="54" r="1.5" fill="white" />
            <circle cx="82" cy="54" r="1.5" fill="white" />
            <circle cx="87" cy="54" r="1.5" fill="white" />
          </svg>
        </button>
      )}

      {/* Global Bot Chatbot */}
      {currentPage !== 'meeting' && <SupportChatbot isOpen={isChatOpen} onClose={() => setIsChatOpen(false)} theme={theme} />}
    </div>
  );
}
