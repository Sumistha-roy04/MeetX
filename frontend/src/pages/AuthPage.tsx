import React, { useState } from 'react';
import { Page, UserSession } from '../App';
import { Mail, Lock, User, ShieldCheck, ArrowLeft } from 'lucide-react';
import { BACKEND_URL } from '../lib/config';

interface AuthPageProps {
  navigateTo: (page: Page) => void;
  setUser: (user: UserSession | null) => void;
  notify: (text: string, type?: 'info' | 'success' | 'warn') => void;
  theme: 'dark' | 'light';
  // Set when someone opened a meeting link and must sign in first.
  pendingRoom?: string | null;
}

const API_BASE = BACKEND_URL;

export default function AuthPage({ navigateTo, setUser, notify, theme, pendingRoom }: AuthPageProps) {
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [loading, setLoading] = useState(false);
  
  // OTP states
  const [showOtp, setShowOtp] = useState(false);
  // Email OTP verification is switched on by the server (OTP_ENABLED=true on the backend).
  const [otpEnabled, setOtpEnabled] = useState(false);
  const [googleClientId, setGoogleClientId] = useState<string | null>(null);

  React.useEffect(() => {
    fetch(`${API_BASE}/api/auth/config`)
      .then(res => (res.ok ? res.json() : null))
      .then(cfg => {
        if (!cfg) return;
        setOtpEnabled(!!cfg.otpEnabled);
        setGoogleClientId(cfg.googleClientId || null);
      })
      .catch(() => { /* keep the default: sign up without OTP */ });
  }, []);
  const [otpCode, setOtpCode] = useState('');
  
  const isPasswordValid = (val: string) => {
    if (!val) return true;
    const isAlphanumeric = /[a-zA-Z]/.test(val) && /[0-9]/.test(val);
    return val.length >= 8 && isAlphanumeric;
  };

  // Google sign-in: the Google button gives us an ID token ("credential"),
  // which the backend verifies with Google before creating a session.
  const handleGoogleCredentialResponse = async (response: { credential?: string }) => {
    if (!response.credential) return;
    setLoading(true);
    try {
      const res = await fetch(`${API_BASE}/api/auth/google`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ credential: response.credential })
      });
      const data = await res.json();
      if (res.ok) {
        localStorage.setItem('meetx_token', data.token);
        localStorage.setItem('meetx_user', JSON.stringify(data.user));
        setUser(data.user);
        notify(`Welcome ${data.user.name}!`, 'success');
        navigateTo('dashboard');
      } else {
        notify(data.error || 'Google sign-in failed', 'warn');
      }
    } catch {
      notify('Connection error. Please try again.', 'warn');
    } finally {
      setLoading(false);
    }
  };

  // Draw the official Google button once we know the client ID and the Google script has loaded.
  React.useEffect(() => {
    if (!googleClientId || showOtp) return;
    let tries = 0;
    const timer = setInterval(() => {
      const gsi = (window as any).google?.accounts?.id;
      const el = document.getElementById('google-signin-btn');
      if (!gsi || !el) {
        if (++tries > 40) clearInterval(timer);
        return;
      }
      clearInterval(timer);
      gsi.initialize({ client_id: googleClientId, callback: handleGoogleCredentialResponse, cancel_on_tap_outside: true });
      el.innerHTML = '';
      gsi.renderButton(el, {
        theme: theme === 'dark' ? 'filled_black' : 'outline',
        size: 'large',
        shape: 'pill',
        text: isLogin ? 'signin_with' : 'signup_with',
        width: 320
      });
    }, 250);
    return () => clearInterval(timer);
  }, [googleClientId, isLogin, showOtp, theme]);

  // Direct sign-up, used while OTP verification is turned off on the server.
  const registerWithoutOtp = async () => {
    setLoading(true);
    const wakeNotice = setTimeout(() => notify('Waking up the server, this can take up to a minute...', 'info'), 6000);
    try {
      const res = await fetch(`${API_BASE}/api/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email, password })
      });
      const data = await res.json();
      if (res.ok) {
        localStorage.setItem('meetx_token', data.token);
        localStorage.setItem('meetx_user', JSON.stringify(data.user));
        setUser(data.user);
        notify(`Account created! Welcome ${data.user.name}`, 'success');
        navigateTo('dashboard');
      } else {
        notify(data.error || 'Sign up failed', 'warn');
      }
    } catch (err) {
      notify('Connection error. Please check your network and try again.', 'warn');
    } finally {
      clearTimeout(wakeNotice);
      setLoading(false);
    }
  };

  const handleSendOTP = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name || !email || !password) {
      notify('Please fill in Name, Email and Password first', 'warn');
      return;
    }
    
    // Alphanumeric + 8 chars validation
    const isAlphanumeric = /[a-zA-Z]/.test(password) && /[0-9]/.test(password);
    if (password.length < 8 || !isAlphanumeric) {
      notify('Password must be at least 8 characters long and contain both letters and numbers.', 'warn');
      return;
    }

    if (!otpEnabled) {
      await registerWithoutOtp();
      return;
    }

    setLoading(true);

    // The free server sleeps when idle and can take up to a minute to wake up.
    const controller = new AbortController();
    const wakeNotice = setTimeout(() => notify('Waking up the server, this can take up to a minute...', 'info'), 6000);
    const abortTimer = setTimeout(() => controller.abort(), 90000);

    try {
      const res = await fetch(`${API_BASE}/api/auth/send-otp`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
        signal: controller.signal
      });
      const data = await res.json();
      if (res.ok) {
        setShowOtp(true);
        if (data.demoOtp) {
          // Email isn't configured on the server: show the code so sign-up still works.
          setOtpCode(data.demoOtp);
          notify(`Demo mode: email is not set up yet. Your code is ${data.demoOtp} (filled in for you).`, 'info');
        } else {
          notify('OTP code sent successfully to your email!', 'success');
        }
      } else {
        notify(data.error || 'Failed to send OTP', 'warn');
      }
    } catch (err) {
      notify(controller.signal.aborted
        ? 'The server took too long to respond. Please try again.'
        : 'Connection error. Please check your network and try again.', 'warn');
    } finally {
      clearTimeout(wakeNotice);
      clearTimeout(abortTimer);
      setLoading(false);
    }
  };

  const handleVerifyRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!otpCode) {
      notify('Please enter the OTP verification code', 'warn');
      return;
    }
    setLoading(true);

    try {
      const res = await fetch(`${API_BASE}/api/auth/register-otp`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email, password, otp: otpCode })
      });
      const data = await res.json();
      if (res.ok) {
        localStorage.setItem('meetx_token', data.token);
        localStorage.setItem('meetx_user', JSON.stringify(data.user));
        setUser(data.user);
        notify(`Registration verified! Welcome ${data.user.name}`, 'success');
        navigateTo('dashboard');
      } else {
        notify(data.error || 'Invalid OTP code', 'warn');
      }
    } catch (err) {
      notify('Verification connection error. Please check your network and try again.', 'warn');
    } finally {
      setLoading(false);
    }
  };

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await fetch(`${API_BASE}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password })
      });
      const data = await res.json();
      if (res.ok) {
        localStorage.setItem('meetx_token', data.token);
        localStorage.setItem('meetx_user', JSON.stringify(data.user));
        setUser(data.user);
        notify(`Welcome back, ${data.user.name}!`, 'success');
        navigateTo('dashboard');
      } else {
        notify(data.error || 'Invalid credentials', 'warn');
      }
    } catch (err) {
      notify('Could not reach the server. It may be waking up, so please try again in a minute.', 'warn');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[75vh] flex items-center justify-center py-12 px-4 sm:px-6 lg:px-8">
      <div className={`max-w-md w-full space-y-6 p-8 rounded-3xl border transition-colors relative text-left ${
        theme === 'dark' ? 'bg-slate-900/50 border-white/5 shadow-2xl text-white' : 'bg-white border-slate-200 shadow-xl text-slate-800'
      }`}>
        <button
          type="button"
          onClick={() => navigateTo('landing')}
          className={`flex items-center gap-1 text-xs font-bold transition-colors ${
            theme === 'dark' ? 'text-slate-400 hover:text-white' : 'text-slate-500 hover:text-slate-900'
          }`}
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Home</span>
        </button>
        <div className="text-center">
          <div className="mx-auto h-12 w-12 rounded-2xl bg-gradient-to-tr from-blue-600 to-purple-600 flex items-center justify-center text-white">
            <ShieldCheck className="w-6 h-6" />
          </div>
          <h2 className={`mt-6 text-3xl font-extrabold tracking-tight ${theme === 'dark' ? 'text-white' : 'text-slate-900'}`}>
            {isLogin ? 'Sign in to MeetX' : showOtp ? 'Verify OTP Code' : 'Create your account'}
          </h2>
          {pendingRoom && (
            <div className={`mt-4 rounded-xl border px-4 py-3 text-sm ${theme === 'dark' ? 'border-blue-500/30 bg-blue-500/10 text-blue-200' : 'border-blue-200 bg-blue-50 text-blue-800'}`}>
              Sign in or create an account to join meeting <span className="font-bold tracking-wide">{pendingRoom}</span>. You'll go straight into the meeting after.
            </div>
          )}
          <p className={`mt-2 text-sm ${theme === 'dark' ? 'text-slate-400' : 'text-slate-500'}`}>
            {isLogin ? "Don't have an account?" : 'Already have an account?'}
            <button
              onClick={() => { setIsLogin(!isLogin); setShowOtp(false); }}
              className="ml-1 font-bold text-purple-400 hover:text-purple-300 transition-colors"
            >
              {isLogin ? 'Sign up' : 'Sign in'}
            </button>
          </p>
        </div>

        {isLogin ? (
          /* Login Form */
          <form className="mt-8 space-y-4" onSubmit={handleLoginSubmit}>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-500">
                <Mail className="h-5 w-5" />
              </div>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="jane@meetx.com"
                className={`block w-full pl-10 pr-3 py-3 rounded-xl border transition-all text-sm font-semibold outline-none focus:ring-2 focus:ring-purple-500/50 ${
                  theme === 'dark'
                    ? 'bg-slate-950/60 border-slate-800 placeholder-slate-500 text-white'
                    : 'bg-slate-50 border-slate-200 placeholder-slate-400 text-slate-900'
                }`}
              />
            </div>

            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-500">
                <Lock className="h-5 w-5" />
              </div>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className={`block w-full pl-10 pr-3 py-3 rounded-xl border transition-all text-sm font-semibold outline-none focus:ring-2 focus:ring-purple-500/50 ${
                  theme === 'dark'
                    ? 'bg-slate-950/60 border-slate-800 placeholder-slate-500 text-white'
                    : 'bg-slate-50 border-slate-200 placeholder-slate-400 text-slate-900'
                }`}
              />
            </div>

            <div>
              <button
                type="submit"
                disabled={loading}
                className="w-full flex justify-center py-3 px-4 text-sm font-bold rounded-xl text-white bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-500 hover:to-purple-500 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-purple-500 transition-all disabled:opacity-50"
              >
                {loading ? 'Signing In...' : 'Sign In'}
              </button>
            </div>
          </form>
        ) : showOtp ? (
          /* OTP Verification Form */
          <form className="mt-8 space-y-4" onSubmit={handleVerifyRegister}>
            <p className={`text-xs text-center font-medium leading-relaxed ${theme === 'dark' ? 'text-slate-400' : 'text-slate-500'}`}>
              We generated a One-Time Verification code for <span className={`${theme === 'dark' ? 'text-white' : 'text-slate-900'} font-bold`}>{email}</span>. Please enter the 6-digit code below to create your password and register.
            </p>

            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-500">
                <Lock className="h-5 w-5" />
              </div>
              <input
                type="text"
                required
                maxLength={6}
                value={otpCode}
                onChange={(e) => setOtpCode(e.target.value)}
                placeholder="6-Digit OTP Code"
                className={`block w-full pl-10 pr-3 py-3 rounded-xl border transition-all text-center tracking-widest text-lg font-bold outline-none focus:ring-2 focus:ring-purple-500/50 ${
                  theme === 'dark'
                    ? 'bg-slate-950/60 border-slate-800 placeholder-slate-500 text-white'
                    : 'bg-slate-50 border-slate-200 placeholder-slate-400 text-slate-900'
                }`}
              />
            </div>

            <div>
              <button
                type="submit"
                disabled={loading}
                className="w-full flex justify-center py-3 px-4 text-sm font-bold rounded-xl text-white bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-500 hover:to-purple-500 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-purple-500 transition-all"
              >
                {loading ? 'Verifying OTP...' : 'Verify & Create Account'}
              </button>
            </div>
          </form>
        ) : (
          /* SignUp / Registration Form */
          <form className="mt-8 space-y-4" onSubmit={handleSendOTP}>
            <div className="grid grid-cols-2 gap-4">
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-500">
                  <User className="h-5 w-5" />
                </div>
                <input
                  type="text"
                  required
                  value={firstName}
                  onChange={(e) => {
                    setFirstName(e.target.value);
                    setName(`${e.target.value} ${lastName}`.trim());
                  }}
                  placeholder="First Name"
                  className={`block w-full pl-10 pr-3 py-3 rounded-xl border transition-all text-sm font-semibold outline-none focus:ring-2 focus:ring-purple-500/50 ${
                    theme === 'dark'
                      ? 'bg-slate-950/60 border-slate-800 placeholder-slate-500 text-white'
                      : 'bg-slate-50 border-slate-200 placeholder-slate-400 text-slate-900'
                  }`}
                />
              </div>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-500">
                  <User className="h-5 w-5" />
                </div>
                <input
                  type="text"
                  required
                  value={lastName}
                  onChange={(e) => {
                    setLastName(e.target.value);
                    setName(`${firstName} ${e.target.value}`.trim());
                  }}
                  placeholder="Last Name"
                  className={`block w-full pl-10 pr-3 py-3 rounded-xl border transition-all text-sm font-semibold outline-none focus:ring-2 focus:ring-purple-500/50 ${
                    theme === 'dark'
                      ? 'bg-slate-950/60 border-slate-800 placeholder-slate-500 text-white'
                      : 'bg-slate-50 border-slate-200 placeholder-slate-400 text-slate-900'
                  }`}
                />
              </div>
            </div>

            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-500">
                <Mail className="h-5 w-5" />
              </div>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="jane@meetx.com"
                className={`block w-full pl-10 pr-3 py-3 rounded-xl border transition-all text-sm font-semibold outline-none focus:ring-2 focus:ring-purple-500/50 ${
                  theme === 'dark'
                    ? 'bg-slate-950/60 border-slate-800 placeholder-slate-500 text-white'
                    : 'bg-slate-50 border-slate-200 placeholder-slate-400 text-slate-900'
                }`}
              />
            </div>

            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-500">
                <Lock className="h-5 w-5" />
              </div>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Create Password"
                className={`block w-full pl-10 pr-3 py-3 rounded-xl border transition-all text-sm font-semibold outline-none focus:ring-2 focus:ring-purple-500/50 ${
                  theme === 'dark'
                    ? 'bg-slate-950/60 border-slate-800 placeholder-slate-500 text-white'
                    : 'bg-slate-50 border-slate-200 placeholder-slate-400 text-slate-900'
                }`}
              />
            </div>
            
            <p className={`text-[10px] text-left leading-normal transition-all ${!isPasswordValid(password) ? 'text-rose-400 font-bold' : 'text-slate-500 font-semibold'}`}>
              {!isPasswordValid(password)
                ? 'Password must be at least 8 characters and contain both letters and numbers.'
                : 'Must be at least 8 characters and contain both letters and numbers.'}
            </p>

            <div>
              <button
                type="submit"
                disabled={loading}
                className="w-full flex justify-center py-3 px-4 text-sm font-bold rounded-xl text-white bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-500 hover:to-purple-500 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-purple-500 transition-all disabled:opacity-50"
              >
                {otpEnabled
                  ? (loading ? 'Sending OTP...' : 'Send Verification OTP')
                  : (loading ? 'Creating account...' : 'Create account')}
              </button>
            </div>
          </form>
        )}

        {!showOtp && googleClientId && (
          <div className="mt-6 space-y-4">
            <div className="flex items-center gap-3">
              <div className={`flex-1 h-px ${theme === 'dark' ? 'bg-slate-800' : 'bg-slate-200'}`} />
              <span className={`text-[10px] font-bold uppercase tracking-wider ${theme === 'dark' ? 'text-slate-500' : 'text-slate-400'}`}>or</span>
              <div className={`flex-1 h-px ${theme === 'dark' ? 'bg-slate-800' : 'bg-slate-200'}`} />
            </div>
            <div id="google-signin-btn" className="flex justify-center min-h-[44px]" />
          </div>
        )}

      </div>
    </div>
  );
}
