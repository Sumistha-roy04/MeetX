import React, { useState } from 'react';
import { Page, UserSession } from '../App';
import { Video, ChevronDown, Keyboard, Link as LinkIcon, Plus, Calendar, ArrowLeft, ArrowRight, X, Clipboard, ExternalLink } from 'lucide-react';

interface DashboardProps {
  navigateTo: (page: Page, code?: string) => void;
  notify: (text: string, type?: 'info' | 'success' | 'warn') => void;
  user: UserSession | null;
  theme: 'dark' | 'light';
}

export default function Dashboard({ navigateTo, notify, user, theme }: DashboardProps) {
  const [meetingCode, setMeetingCode] = useState('');
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [laterCode, setLaterCode] = useState('');
  const [showLaterModal, setShowLaterModal] = useState(false);
  const [currentSlide, setCurrentSlide] = useState(0);

  const slides = [
    {
      title: "Get a link you can share",
      description: "Click New meeting to get a link you can send to people you want to meet with."
    },
    {
      title: "Plan ahead",
      description: "Click New meeting to schedule meetings in Google Calendar and send invitations to participants."
    },
    {
      title: "Your meeting is safe",
      description: "No one can join a meeting unless invited or admitted by the host."
    }
  ];

  const handleJoin = (e: React.FormEvent) => {
    e.preventDefault();
    if (!meetingCode.trim()) {
      notify('Please enter a valid meeting code', 'warn');
      return;
    }
    navigateTo('meeting', meetingCode.trim());
  };

  const handleStartInstant = () => {
    const id = Math.random().toString(36).substr(2, 9);
    const code = `${id.slice(0, 3)}-${id.slice(3, 6)}-${id.slice(6)}`;
    notify('Starting instant meeting room...', 'success');
    navigateTo('meeting', code);
  };

  const handleCreateLater = () => {
    const id = Math.random().toString(36).substr(2, 9);
    const code = `${id.slice(0, 3)}-${id.slice(3, 6)}-${id.slice(6)}`;
    setLaterCode(code);
    setShowLaterModal(true);
    setDropdownOpen(false);
  };

  const handleCopyLink = () => {
    navigator.clipboard.writeText(`${window.location.origin}/room/${laterCode}`);
    notify('Copied meeting link to clipboard!', 'success');
  };

  const nextSlide = () => {
    setCurrentSlide((prev) => (prev + 1) % slides.length);
  };

  const prevSlide = () => {
    setCurrentSlide((prev) => (prev - 1 + slides.length) % slides.length);
  };

  return (
    <div className="min-h-[80vh] flex flex-col justify-between py-10 relative">
      
      {/* Main Grid Section */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-8 items-center my-auto">
        
        {/* Left Column: Actions & Typography */}
        <div className="lg:col-span-7 space-y-8 text-left max-w-xl">
          <div className="space-y-4">
            <h1 className={`text-4xl sm:text-5xl font-extrabold tracking-tight leading-tight ${theme === 'dark' ? 'text-white' : 'text-slate-900'}`}>
              Premium video meetings.<br />Now free for everyone.
            </h1>
            <p className={`text-base sm:text-lg font-medium leading-relaxed ${theme === 'dark' ? 'text-slate-400' : 'text-slate-500'}`}>
              We re-engineered the service we built for secure business meetings, MeetX, to make it free and available for all.
            </p>
          </div>

          {/* Action Row */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-4 relative">
            
            {/* New Meeting Dropdown Button */}
            <div className="relative">
              <button
                onClick={() => setDropdownOpen(!dropdownOpen)}
                className="flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-5 py-3 font-bold rounded-lg shadow-md transition-all text-sm w-full sm:w-auto"
              >
                <Video className="w-4 h-4" />
                <span>New meeting</span>
                <ChevronDown className={`w-3.5 h-3.5 ml-1 transition-transform ${dropdownOpen ? 'rotate-180' : ''}`} />
              </button>

              {/* Dropdown Menu */}
              {dropdownOpen && (
                <>
                  <div className="fixed inset-0 z-40" onClick={() => setDropdownOpen(false)} />
                  <div className={`absolute left-0 mt-2 w-64 border rounded-xl shadow-2xl z-50 overflow-hidden ${
                    theme === 'dark' ? 'bg-slate-900 border-white/10 text-slate-200' : 'bg-white border-slate-200 text-slate-700'
                  }`}>
                    <button
                      onClick={handleCreateLater}
                      className={`w-full px-4 py-3 text-left transition-all flex items-center gap-3 text-xs font-semibold border-b ${
                        theme === 'dark' ? 'hover:bg-slate-800 border-white/5 text-slate-200' : 'hover:bg-slate-50 border-slate-100 text-slate-700'
                      }`}
                    >
                      <LinkIcon className="w-4 h-4 text-slate-400" />
                      <span>Create a meeting for later</span>
                    </button>
                    <button
                      onClick={handleStartInstant}
                      className={`w-full px-4 py-3 text-left transition-all flex items-center gap-3 text-xs font-semibold border-b ${
                        theme === 'dark' ? 'hover:bg-slate-800 border-white/5 text-slate-200' : 'hover:bg-slate-50 border-slate-100 text-slate-700'
                      }`}
                    >
                      <Plus className="w-4 h-4 text-slate-400" />
                      <span>Start an instant meeting</span>
                    </button>
                    <button
                      onClick={() => { notify('Calendar integration coming soon!', 'info'); setDropdownOpen(false); }}
                      className={`w-full px-4 py-3 text-left transition-all flex items-center gap-3 text-xs font-semibold ${
                        theme === 'dark' ? 'hover:bg-slate-800 text-slate-200' : 'hover:bg-slate-50 text-slate-700'
                      }`}
                    >
                      <Calendar className="w-4 h-4 text-slate-400" />
                      <span>Schedule in Calendar</span>
                    </button>
                  </div>
                </>
              )}
            </div>

            {/* Enter Code / Link Input & Join Button */}
            <form onSubmit={handleJoin} className="flex-1 flex items-center gap-3 max-w-md">
              <div className="relative flex-1">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-500">
                  <Keyboard className="w-4 h-4" />
                </div>
                <input
                  type="text"
                  placeholder="Enter a code or link"
                  value={meetingCode}
                  onChange={(e) => setMeetingCode(e.target.value)}
                  className={`w-full pl-9 pr-4 py-3 rounded-lg border font-semibold outline-none focus:ring-1 focus:ring-blue-500 focus:border-blue-500 transition-all text-sm ${
                    theme === 'dark'
                      ? 'bg-slate-900 border-slate-800 text-white placeholder-slate-500'
                      : 'bg-white border-slate-300 text-slate-900 placeholder-slate-400'
                  }`}
                />
              </div>
              <button
                type="submit"
                disabled={!meetingCode.trim()}
                className={`text-sm font-bold transition-colors py-2 px-3 rounded-lg ${
                  meetingCode.trim()
                    ? 'text-blue-500 hover:text-blue-600 bg-blue-500/10'
                    : 'text-slate-500 cursor-not-allowed'
                }`}
              >
                Join
              </button>
            </form>
          </div>

          {/* Learn More link */}
          <div className="pt-4 border-t border-white/5">
            <button
              onClick={() => navigateTo('security', 'about')}
              className="text-blue-500 hover:text-blue-400 text-xs font-bold flex items-center gap-1 hover:underline text-left bg-transparent border-none p-0 cursor-pointer"
            >
              <span>Learn more about MeetX</span>
              <ExternalLink className="w-3 h-3" />
            </button>
          </div>
        </div>

        {/* Right Column: Carousel Illustration */}
        <div className="lg:col-span-5 flex flex-col items-center space-y-6">
          
          {/* Big Round Circle Carousel */}
          <div className="w-72 h-72 sm:w-80 sm:h-80 rounded-full bg-slate-900/40 border border-white/5 flex items-center justify-center p-6 shadow-2xl relative overflow-hidden">
            {/* Visual elements inside representing laptop screen with lock */}
            <div className="relative w-44 h-28 bg-slate-950 border-2 border-slate-700 rounded-lg shadow-2xl flex flex-col justify-between overflow-hidden">
              {/* Header Bar */}
              <div className="bg-slate-900 border-b border-white/5 p-1 flex justify-between items-center">
                <div className="flex gap-1">
                  <div className="w-1.5 h-1.5 rounded-full bg-rose-500" />
                  <div className="w-1.5 h-1.5 rounded-full bg-amber-500" />
                  <div className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                </div>
                <div className="w-3 h-1 bg-slate-700 rounded" />
              </div>
              
              {/* Screen Content: Dynamic depending on currentSlide */}
              <div className="flex-1 flex flex-col items-center justify-center space-y-1.5 bg-gradient-to-tr from-slate-950 via-slate-900 to-slate-950 p-2">
                {currentSlide === 0 && (
                  <>
                    <div className="w-9 h-9 rounded-full bg-blue-500/10 border border-blue-500/20 flex items-center justify-center text-blue-400">
                      <svg className="w-4.5 h-4.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.5">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101m-.758-4.899a4 4 0 005.656 0l4-4a4 4 0 00-5.656-5.656l-1.1 1.1" />
                      </svg>
                    </div>
                    <div className="px-2 py-0.5 bg-slate-800 rounded text-[8px] text-blue-450 font-bold border border-white/5 truncate max-w-full">
                      meetx.com/abc-defg-hij
                    </div>
                  </>
                )}
                {currentSlide === 1 && (
                  <>
                    <div className="w-9 h-9 rounded-full bg-purple-500/10 border border-purple-500/20 flex items-center justify-center text-purple-400">
                      <svg className="w-4.5 h-4.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.5">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                      </svg>
                    </div>
                    <div className="w-14 h-1 bg-purple-400/20 rounded" />
                  </>
                )}
                {currentSlide === 2 && (
                  <>
                    <div className="w-9 h-9 rounded-full bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400">
                      <svg className="w-4.5 h-4.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.5">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                      </svg>
                    </div>
                    <div className="w-14 h-1 bg-emerald-400/20 rounded" />
                  </>
                )}
              </div>

              {/* Bottom Bezel */}
              <div className="h-1.5 bg-slate-800" />
            </div>

            {/* Laptop Base Stand */}
            <div className="absolute bottom-20 w-48 h-2 bg-slate-800 rounded-b-md shadow-md" />
            <div className="absolute bottom-19 w-12 h-1.5 bg-slate-700 rounded-b" />
          </div>

          {/* Carousel Slide Texts */}
          <div className="text-center max-w-sm space-y-2 h-20">
            <h3 className="text-base font-bold text-white">{slides[currentSlide].title}</h3>
            <p className="text-xs text-slate-400 leading-relaxed px-4">{slides[currentSlide].description}</p>
          </div>

          {/* Navigation Controls */}
          <div className="flex items-center gap-6">
            <button
              onClick={prevSlide}
              className="p-1.5 rounded-full hover:bg-slate-800 text-slate-400 hover:text-white transition-colors"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
            <div className="flex gap-1.5">
              {slides.map((_, idx) => (
                <div
                  key={idx}
                  className={`w-1.5 h-1.5 rounded-full transition-all ${
                    idx === currentSlide ? 'bg-blue-500 w-3' : 'bg-slate-600'
                  }`}
                />
              ))}
            </div>
            <button
              onClick={nextSlide}
              className="p-1.5 rounded-full hover:bg-slate-800 text-slate-400 hover:text-white transition-colors"
            >
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>

        </div>

      </div>

      {/* Footer Center Links */}
      <div className="text-center pt-8 border-t border-white/5 flex items-center justify-center gap-6 text-[10px] font-bold text-slate-500 tracking-widest uppercase">
        <button onClick={() => navigateTo('privacy')} className="hover:text-slate-350 transition-colors">Privacy</button>
        <span>•</span>
        <button onClick={() => navigateTo('terms')} className="hover:text-slate-350 transition-colors">Terms</button>
        <span>•</span>
        <button onClick={() => navigateTo('help')} className="hover:text-slate-350 transition-colors">Help</button>
      </div>

      {/* "Create a meeting for later" Modal Popup */}
      {showLaterModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fadeIn">
          <div className="bg-slate-900 border border-white/10 p-6 rounded-2xl w-full max-w-md text-left space-y-4 shadow-2xl">
            <div className="flex justify-between items-center">
              <h3 className="text-lg font-bold text-white">Here's your meeting link</h3>
              <button
                onClick={() => setShowLaterModal(false)}
                className="p-1 rounded-lg hover:bg-slate-800 text-slate-400 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-xs text-slate-400 leading-relaxed">
              Copy this link and send it to people you want to meet with. Be sure to save it so you can use it later.
            </p>
            {(() => {
              const meetingLink = window.location.origin.includes('localhost')
                ? `${window.location.origin}/?room=${laterCode}`
                : `https://meet.pi2.in/meetx/?room=${laterCode}`;
              return (
                <div className="space-y-4">
                  <div className="p-3 bg-slate-950 border border-white/5 rounded-xl text-center space-y-1">
                    <span className="text-[10px] uppercase font-bold text-slate-500 tracking-widest block">Room Code</span>
                    <span className="text-lg font-black tracking-widest text-white select-all">{laterCode}</span>
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">Clickable Meeting Link</label>
                    <div className="flex items-center justify-between p-3 rounded-xl bg-slate-950 border border-white/5 gap-3">
                      <a
                        href={meetingLink}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-xs font-semibold text-blue-400 hover:underline break-all select-all flex-1"
                      >
                        {meetingLink}
                      </a>
                      <button
                        onClick={() => {
                          const htmlText = `<a href="${meetingLink}">${meetingLink}</a>`;
                          let copied = false;
                          
                          // 1. Try modern clipboard write (HTML + Plain text)
                          try {
                            if (navigator.clipboard && window.ClipboardItem) {
                              const clipboardItem = new ClipboardItem({
                                "text/plain": new Blob([meetingLink], { type: "text/plain" }),
                                "text/html": new Blob([htmlText], { type: "text/html" })
                              });
                              navigator.clipboard.write([clipboardItem]).then(() => {
                                notify('Clickable link copied!', 'success');
                              }).catch(() => {
                                // Fallback to writeText
                                navigator.clipboard.writeText(meetingLink).then(() => {
                                  notify('Link copied!', 'success');
                                }).catch(() => {
                                  // Fallback to legacy execCommand
                                  executeFallbackCopy();
                                });
                              });
                              copied = true;
                            }
                          } catch (e) {
                            copied = false;
                          }

                          // 2. Try simple writeText if ClipboardItem failed/blocked
                          if (!copied) {
                            try {
                              if (navigator.clipboard && navigator.clipboard.writeText) {
                                navigator.clipboard.writeText(meetingLink).then(() => {
                                  notify('Link copied!', 'success');
                                }).catch(() => {
                                  executeFallbackCopy();
                                });
                                copied = true;
                              }
                            } catch (e) {
                              copied = false;
                            }
                          }

                          // 3. Foolproof Legacy copy fallback (works in iframe without clipboard-write permission)
                          function executeFallbackCopy() {
                            try {
                              const textArea = document.createElement("textarea");
                              textArea.value = meetingLink;
                              textArea.style.position = "fixed";
                              textArea.style.top = "0";
                              textArea.style.left = "0";
                              textArea.style.opacity = "0";
                              document.body.appendChild(textArea);
                              textArea.focus();
                              textArea.select();
                              const success = document.execCommand('copy');
                              document.body.removeChild(textArea);
                              if (success) {
                                notify('Link copied successfully!', 'success');
                              } else {
                                notify('Please select and copy the link text manually.', 'warn');
                              }
                            } catch (err) {
                              notify('Copy failed. Please copy the link manually.', 'warn');
                            }
                          }
                          
                          if (!copied) {
                            executeFallbackCopy();
                          }
                        }}
                        className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 flex items-center gap-1.5 text-xs font-semibold transition-all shrink-0"
                      >
                        <Clipboard className="w-4 h-4" />
                        <span>Copy</span>
                      </button>
                    </div>
                  </div>
                </div>
              );
            })()}
          </div>
        </div>
      )}

    </div>
  );
}
