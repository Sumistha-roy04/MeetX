import React, { useState } from 'react';
import { Page } from '../App';
import { 
  ArrowLeft, Search, Laptop, Video, Calendar, User, Users, Cpu, 
  ArrowRight, MessageSquare, BookOpen, Clock, ThumbsUp, ThumbsDown, CheckCircle, HelpCircle
} from 'lucide-react';

interface HelpPageProps {
  navigateTo: (page: Page) => void;
  theme: 'dark' | 'light';
  startChat: () => void;
}

export default function HelpPage({ navigateTo, theme, startChat }: HelpPageProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedArticle, setSelectedArticle] = useState<string | null>(null);
  const [feedbackSubmitted, setFeedbackSubmitted] = useState(false);

  const categories = [
    {
      title: 'Getting Started',
      icon: <Laptop className="w-4 h-4 text-blue-500" />,
      bgIcon: 'bg-blue-500/10',
      articles: [
        { title: 'Setup your MeetX account', id: 'setup-account' },
        { title: 'Hosting your first meeting', id: 'first-meeting' },
        { title: 'Supported browsers & devices', id: 'supported-devices' },
        { title: 'Join a meeting as guest', id: 'join-guest' }
      ]
    },
    {
      title: 'Audio & Video',
      icon: <Video className="w-4 h-4 text-emerald-500" />,
      bgIcon: 'bg-emerald-500/10',
      articles: [
        { title: 'Troubleshooting mic issues', id: 'mic-issues' },
        { title: 'Adjusting video quality', id: 'video-quality' },
        { title: 'Setting virtual backgrounds', id: 'virtual-backgrounds' },
        { title: 'Noise cancellation guide', id: 'noise-cancellation' }
      ]
    },
    {
      title: 'Scheduling',
      icon: <Calendar className="w-4 h-4 text-purple-500" />,
      bgIcon: 'bg-purple-500/10',
      articles: [
        { title: 'Calendar integrations', id: 'calendar-integration' },
        { title: 'Setting recurring meetings', id: 'recurring-meetings' },
        { title: 'Managing time zones', id: 'time-zones' },
        { title: 'Booking pages for teams', id: 'booking-pages' }
      ]
    },
    {
      title: 'Account & Privacy',
      icon: <User className="w-4 h-4 text-rose-500" />,
      bgIcon: 'bg-rose-500/10',
      articles: [
        { title: 'Managing subscriptions', id: 'subscriptions' },
        { title: '2FA & Security settings', id: 'security-2fa' },
        { title: 'Data retention policy', id: 'data-policy' },
        { title: 'Updating billing details', id: 'billing-details' }
      ]
    },
    {
      title: 'Collaborative Tools',
      icon: <Users className="w-4 h-4 text-amber-500" />,
      bgIcon: 'bg-amber-500/10',
      articles: [
        { title: 'Screen sharing basics', id: 'screen-sharing' },
        { title: 'Using the interactive whiteboard', id: 'whiteboard' },
        { title: 'Polls and Q&A sessions', id: 'polls-qa' },
        { title: 'Collaborating on docs', id: 'doc-collab' }
      ]
    },
    {
      title: 'Integrations',
      icon: <Cpu className="w-4 h-4 text-indigo-500" />,
      bgIcon: 'bg-indigo-500/10',
      articles: [
        { title: 'Slack Integration setup', id: 'slack-setup' },
        { title: 'Connecting with Notion', id: 'notion-connect' },
        { title: 'API Documentation for devs', id: 'api-docs' },
        { title: 'Webhooks configurations', id: 'webhooks' }
      ]
    }
  ];

  // Flat list for search matching
  const allArticles = categories.flatMap(cat => 
    cat.articles.map(art => ({ ...art, category: cat.title }))
  );

  const filteredCategories = categories.map(cat => {
    const matchedArticles = cat.articles.filter(art =>
      art.title.toLowerCase().includes(searchQuery.toLowerCase())
    );
    const categoryMatches = cat.title.toLowerCase().includes(searchQuery.toLowerCase());
    
    return {
      ...cat,
      articles: categoryMatches ? cat.articles : matchedArticles,
      matches: categoryMatches || matchedArticles.length > 0
    };
  }).filter(cat => cat.matches);

  const handleArticleClick = (id: string) => {
    setSelectedArticle(id);
    setFeedbackSubmitted(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className={`min-h-screen py-10 transition-colors duration-300 ${
      theme === 'dark' ? 'bg-slate-950 text-slate-100' : 'bg-slate-50 text-slate-800'
    }`}>
      
      {/* Top Header Navigation */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mb-8">
        <button
          onClick={() => {
            if (selectedArticle) {
              setSelectedArticle(null);
            } else {
              navigateTo('landing');
            }
          }}
          className={`flex items-center gap-2 text-xs font-bold transition-colors ${
            theme === 'dark' ? 'text-slate-400 hover:text-white' : 'text-slate-500 hover:text-slate-900'
          }`}
        >
          <ArrowLeft className="w-4 h-4" />
          <span>{selectedArticle ? 'Back to Help Center' : 'Back to Home'}</span>
        </button>
      </div>

      {!selectedArticle ? (
        /* ================= HELP CENTER HOMEPAGE ================= */
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
          
          <div className="text-center space-y-5 max-w-2xl mx-auto">
            <h1 className={`text-4xl font-black tracking-tight ${theme === 'dark' ? 'text-white' : 'text-slate-900'}`}>
              How can we help?
            </h1>
            
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-500">
                <Search className="w-5 h-5" />
              </div>
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search for articles, guides, or keywords..."
                className={`w-full pl-10 pr-4 py-3.5 rounded-xl border text-sm font-semibold outline-none focus:ring-2 focus:ring-blue-500/50 transition-all ${
                  theme === 'dark'
                    ? 'bg-slate-900 border-white/5 text-white placeholder-slate-500 shadow-2xl'
                    : 'bg-white border-slate-200 text-slate-900 placeholder-slate-400 shadow-md'
                }`}
              />
            </div>

            <div className="flex flex-wrap items-center justify-center gap-2.5 text-xs text-slate-500 font-semibold">
              <span>Popular:</span>
              {[
                { title: 'Troubleshooting mic issues', id: 'mic-issues' },
                { title: 'Adjusting video quality', id: 'video-quality' },
                { title: 'Noise cancellation guide', id: 'noise-cancellation' }
              ].map((tag) => (
                <button
                  key={tag.id}
                  onClick={() => handleArticleClick(tag.id)}
                  className={`px-2.5 py-1 rounded-full border transition-all hover:border-blue-500/50 hover:text-blue-500 ${
                    theme === 'dark' ? 'border-white/5 bg-slate-900 text-slate-400' : 'border-slate-200 bg-white text-slate-650'
                  }`}
                >
                  {tag.title}
                </button>
              ))}
            </div>
          </div>

          {filteredCategories.length === 0 ? (
            <div className="text-center py-12 border border-dashed border-slate-800 rounded-3xl space-y-2">
              <p className="text-sm font-bold text-slate-400">No help articles found matching "{searchQuery}"</p>
              <button onClick={() => setSearchQuery('')} className="text-xs text-blue-500 font-extrabold hover:underline">Reset Search Filter</button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 pt-6">
              {filteredCategories.map((cat, index) => (
                <div
                  key={index}
                  className={`p-6 rounded-2xl border text-left flex flex-col justify-between transition-all ${
                    theme === 'dark' ? 'bg-slate-900/40 border-white/5' : 'bg-white border-slate-200/80 shadow-sm'
                  }`}
                >
                  <div>
                    <div className={`w-8 h-8 rounded-lg ${cat.bgIcon} flex items-center justify-center mb-4`}>
                      {cat.icon}
                    </div>
                    <h3 className={`text-sm font-extrabold mb-3 ${theme === 'dark' ? 'text-white' : 'text-slate-800'}`}>
                      {cat.title}
                    </h3>
                    <ul className="space-y-2 text-xs font-semibold leading-relaxed">
                      {cat.articles.map((art) => (
                        <li key={art.id}>
                          <button
                            onClick={() => handleArticleClick(art.id)}
                            className={`hover:text-blue-500 hover:underline transition-colors text-left block ${
                              theme === 'dark' ? 'text-slate-400' : 'text-slate-500'
                            }`}
                          >
                            {art.title}
                          </button>
                        </li>
                      ))}
                    </ul>
                  </div>
                  <button 
                    onClick={() => handleArticleClick(cat.articles[0].id)}
                    className="text-blue-500 hover:text-blue-600 text-xs font-bold flex items-center gap-1 mt-5 hover:underline text-left"
                  >
                    <span>View all articles</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}

          {/* Still Need Help Banner */}
          <div className={`rounded-3xl border overflow-hidden grid grid-cols-1 md:grid-cols-12 items-center text-left ${
            theme === 'dark' ? 'bg-slate-900/20 border-white/5' : 'bg-white border-slate-200/80 shadow-sm'
          }`}>
            <div className="md:col-span-8 p-8 space-y-4">
              <h3 className={`text-xl font-bold ${theme === 'dark' ? 'text-white' : 'text-slate-900'}`}>
                Still need help?
              </h3>
              <p className={`text-xs font-semibold leading-relaxed max-w-md ${theme === 'dark' ? 'text-slate-400' : 'text-slate-500'}`}>
                Our dedicated support team is available 24/7 to help you resolve any issues or answer questions about your MeetX experience.
              </p>
              <div className="flex flex-col sm:flex-row gap-3 pt-2">
                <button
                  onClick={startChat}
                  className="flex items-center justify-center gap-2 px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold shadow-md transition-all"
                >
                  <MessageSquare className="w-4 h-4" />
                  <span>Start Live Chat</span>
                </button>
                <button
                  onClick={() => alert('Redirecting to ticket portal...')}
                  className={`flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl border text-xs font-bold transition-all ${
                    theme === 'dark'
                      ? 'bg-slate-900 border-white/5 hover:bg-slate-800 text-slate-200'
                      : 'bg-slate-50 border-slate-250 hover:bg-slate-100 text-slate-650'
                  }`}
                >
                  <BookOpen className="w-4 h-4" />
                  <span>Submit Ticket</span>
                </button>
              </div>
            </div>
            
            <div className="md:col-span-4 p-8 bg-slate-900/30 self-stretch flex items-center justify-center border-t md:border-t-0 md:border-l border-white/5">
              <div className={`p-5 rounded-2xl border w-48 text-center space-y-1.5 shadow-xl relative ${
                theme === 'dark' ? 'bg-slate-950 border-white/5' : 'bg-white border-slate-200'
              }`}>
                <div className="absolute w-16 h-16 rounded-full bg-blue-500/10 blur-xl top-4 left-1/2 -translate-x-1/2" />
                <div className="w-8 h-8 rounded-full bg-blue-500/10 text-blue-500 flex items-center justify-center mx-auto">
                  <MessageSquare className="w-4 h-4" />
                </div>
                <span className={`text-[10px] font-black uppercase tracking-wider block ${theme === 'dark' ? 'text-white' : 'text-slate-800'}`}>Agent Connected</span>
                <span className="text-[9px] text-slate-500 font-bold block">Avg. response: &lt; 2m</span>
              </div>
            </div>
          </div>
        </div>
      ) : (
        /* ================= DETAILED ARTICLE VIEW ================= */
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-10">
          
          {/* Main Article Body */}
          <article className="lg:col-span-8 text-left space-y-8">
            
            {/* Breadcrumb path */}
            <div className={`flex items-center gap-2 text-xs font-bold ${
              theme === 'dark' ? 'text-slate-500' : 'text-slate-450'
            }`}>
              <button onClick={() => setSelectedArticle(null)} className="hover:underline">Help Center</button>
              <span>&gt;</span>
              <span>Audio & Video</span>
              <span>&gt;</span>
              <span className={theme === 'dark' ? 'text-slate-300' : 'text-slate-700'}>
                {selectedArticle === 'mic-issues' && 'Troubleshooting mic issues'}
                {selectedArticle === 'video-quality' && 'Adjusting video quality'}
                {selectedArticle === 'noise-cancellation' && 'Noise cancellation guide'}
                {selectedArticle === 'virtual-backgrounds' && 'Virtual background guide'}
                {(!['mic-issues', 'video-quality', 'noise-cancellation', 'virtual-backgrounds'].includes(selectedArticle)) && 'General Guide'}
              </span>
            </div>

            {/* Article Header */}
            <div className="space-y-3">
              <h1 className={`text-3xl font-extrabold tracking-tight ${theme === 'dark' ? 'text-white' : 'text-slate-900'}`}>
                {selectedArticle === 'mic-issues' && 'Troubleshooting your microphone'}
                {selectedArticle === 'video-quality' && 'Adjusting video quality'}
                {selectedArticle === 'noise-cancellation' && 'Noise cancellation guide'}
                {selectedArticle === 'virtual-backgrounds' && 'Setting virtual backgrounds'}
                {(!['mic-issues', 'video-quality', 'noise-cancellation', 'virtual-backgrounds'].includes(selectedArticle)) && 'Connecting Bluetooth devices'}
              </h1>
              
              <div className={`flex items-center gap-4 text-xs font-bold ${theme === 'dark' ? 'text-slate-500' : 'text-slate-450'}`}>
                <span className="flex items-center gap-1">
                  <Clock className="w-3.5 h-3.5" />
                  <span>Last updated: October 24, 2026</span>
                </span>
                <span>•</span>
                <span>4 min read</span>
              </div>
            </div>

            {/* Render Article Details depending on selection */}
            <div className={`text-sm leading-relaxed space-y-6 ${theme === 'dark' ? 'text-slate-300' : 'text-slate-650'}`}>
              
              {/* --- MIC ISSUES CONTENT --- */}
              {selectedArticle === 'mic-issues' && (
                <>
                  <p>
                    If others can't hear you during a MeetX call, it's usually due to your browser permissions, system settings, or hardware connections. Follow this guide to identify and resolve common microphone issues.
                  </p>
                  
                  <div className="space-y-4">
                    <h3 className={`text-lg font-bold ${theme === 'dark' ? 'text-white' : 'text-slate-900'}`}>1. Check MeetX In-App Settings</h3>
                    <p>Before checking your computer's system settings, ensure the correct microphone is selected within MeetX:</p>
                    <ol className="list-decimal pl-5 space-y-2">
                      <li>Click on the <strong>More Options</strong> (three dots) icon in the control bar.</li>
                      <li>Select <strong>Settings</strong> and navigate to the <strong>Audio</strong> tab.</li>
                      <li>Under the <strong>Microphone</strong> dropdown, ensure your preferred device is selected.</li>
                      <li>Speak aloud; if the blue bars under "Test" move, your microphone is working within the app.</li>
                    </ol>
                  </div>

                  <div className="space-y-4">
                    <h3 className={`text-lg font-bold ${theme === 'dark' ? 'text-white' : 'text-slate-900'}`}>2. Browser Permissions</h3>
                    <p>Your browser must have permission to access your microphone. If you denied access when first joining, you'll need to re-enable it:</p>
                    <ul className="list-disc pl-5 space-y-2">
                      <li><strong>Chrome/Edge:</strong> Click the lock icon in the address bar and toggle the Microphone switch to "On."</li>
                      <li><strong>Safari:</strong> Go to Settings &gt; Websites &gt; Microphone and set MeetX to "Allow."</li>
                      <li><strong>Firefox:</strong> Click the microphone icon in the address bar and clear the "Blocked Temporarily" status.</li>
                    </ul>
                  </div>

                  <div className="space-y-4">
                    <h3 className={`text-lg font-bold ${theme === 'dark' ? 'text-white' : 'text-slate-900'}`}>3. Operating System Settings</h3>
                    <p>Sometimes your OS might have the microphone muted at a system level or restricted by privacy settings.</p>
                    
                    {/* Pro Tip Box */}
                    <div className={`p-4 rounded-xl border flex gap-3 ${
                      theme === 'dark' ? 'bg-slate-900/40 border-white/5' : 'bg-slate-100 border-slate-200'
                    }`}>
                      <div className="w-8 h-8 rounded-lg bg-blue-500/10 flex items-center justify-center text-blue-500 shrink-0">
                        <HelpCircle className="w-4 h-4" />
                      </div>
                      <div>
                        <span className={`text-xs font-bold block ${theme === 'dark' ? 'text-white' : 'text-slate-800'}`}>Pro Tip</span>
                        <span className="text-xs leading-relaxed text-slate-500">On Windows 10/11, ensure "Allow desktop apps to access your microphone" is turned on under Privacy & Security settings.</span>
                      </div>
                    </div>
                  </div>

                  <div className="space-y-4">
                    <h3 className={`text-lg font-bold ${theme === 'dark' ? 'text-white' : 'text-slate-900'}`}>Common Hardware Checks</h3>
                    <ul className="list-disc pl-5 space-y-2">
                      <li>Ensure your microphone is plugged in securely (USB or 3.5mm jack).</li>
                      <li>Check if your headset has a physical "Mute" switch on the cable or earcup.</li>
                      <li>Try restarting your browser or computer if you've recently plugged in a new device.</li>
                    </ul>
                  </div>
                </>
              )}

              {/* --- VIDEO QUALITY CONTENT --- */}
              {selectedArticle === 'video-quality' && (
                <>
                  <p>
                    To ensure the best experience during your MeetX calls, you can manually adjust your video settings based on your hardware capabilities and current network conditions.
                  </p>
                  
                  <div className="space-y-4">
                    <h3 className={`text-lg font-bold ${theme === 'dark' ? 'text-white' : 'text-slate-900'}`}>Change camera resolution</h3>
                    <ol className="list-decimal pl-5 space-y-2">
                      <li>During a meeting, click the <strong>More Options</strong> icon in the bottom control bar.</li>
                      <li>Select <strong>Settings</strong> from the menu.</li>
                      <li>Click on the <strong>Video</strong> tab on the left sidebar.</li>
                      <li>Locate <strong>Send resolution</strong> and choose between 360p (Standard Definition) or 720p (High Definition).</li>
                      <li>Changes are applied instantly. Click <strong>Done</strong> to return to the call.</li>
                    </ol>

                    {/* Screenshot visual mockup */}
                    <div className="p-4 rounded-3xl bg-slate-900 border border-white/5 flex flex-col justify-between overflow-hidden max-w-xl mx-auto shadow-2xl space-y-2 mt-4">
                      {/* Browser top */}
                      <div className="flex gap-1.5 pb-2 border-b border-white/5">
                        <div className="w-2 h-2 rounded-full bg-rose-500" />
                        <div className="w-2 h-2 rounded-full bg-amber-500" />
                        <div className="w-2 h-2 rounded-full bg-emerald-500" />
                      </div>
                      <div className="grid grid-cols-12 gap-4 pt-2">
                        {/* Mock sidebar */}
                        <div className="col-span-4 border-r border-white/5 pr-4 space-y-2 text-[10px] text-left text-slate-500 font-bold">
                          <div>General</div>
                          <div>Audio</div>
                          <div className="text-blue-500 bg-blue-500/10 p-1.5 rounded-lg">Video Settings</div>
                          <div>Backgrounds</div>
                        </div>
                        {/* Mock config */}
                        <div className="col-span-8 space-y-3 text-left">
                          <span className="text-[10px] font-bold text-slate-400 block">Camera Device</span>
                          <div className="p-2 bg-slate-950 border border-white/5 rounded-lg text-xs text-white font-semibold">FaceTime HD Camera</div>
                          
                          <span className="text-[10px] font-bold text-slate-400 block">Maximum Send Resolution</span>
                          <div className="p-2 bg-slate-950 border border-white/5 rounded-lg text-xs text-white font-semibold flex justify-between">
                            <span>720p (High Definition)</span>
                            <span className="text-blue-500 font-bold">Active</span>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="space-y-4">
                    <h3 className={`text-lg font-bold ${theme === 'dark' ? 'text-white' : 'text-slate-900'}`}>Manage bandwidth settings</h3>
                    <p>If you're experiencing lag or "choppy" video, your internet connection might be struggling. MeetX allows you to limit incoming data to prioritize audio stability.</p>
                    
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div className={`p-4 rounded-xl border ${theme === 'dark' ? 'bg-slate-900/40 border-white/5' : 'bg-slate-100 border-slate-200'}`}>
                        <h4 className={`text-xs font-bold ${theme === 'dark' ? 'text-white' : 'text-slate-800'}`}>Standard Definition (360p)</h4>
                        <p className="text-[11px] text-slate-500 mt-1">Recommended for basic home Wi-Fi or tethered mobile connections. Balances clarity and stability.</p>
                      </div>
                      <div className={`p-4 rounded-xl border ${theme === 'dark' ? 'bg-slate-900/40 border-white/5' : 'bg-slate-100 border-slate-200'}`}>
                        <h4 className={`text-xs font-bold ${theme === 'dark' ? 'text-white' : 'text-slate-800'}`}>Audio Only</h4>
                        <p className="text-[11px] text-slate-500 mt-1">When bandwidth is extremely low, turning off incoming video can save up to 80% of data usage.</p>
                      </div>
                    </div>
                  </div>
                </>
              )}

              {/* --- NOISE CANCELLATION CONTENT --- */}
              {selectedArticle === 'noise-cancellation' && (
                <>
                  <p>
                    Clear communication is the backbone of productive collaboration. MeetX employs advanced AI-driven noise suppression to ensure that your voice remains the focal point of every meeting, even in challenging acoustic environments.
                  </p>
                  
                  {/* Banner Image Mockup */}
                  <div className="h-48 rounded-2xl bg-gradient-to-r from-blue-900/20 to-purple-900/20 border border-white/5 flex items-center justify-center relative overflow-hidden">
                    <div className="absolute inset-0 bg-slate-900/30 backdrop-blur-sm" />
                    <div className="z-10 text-center space-y-2">
                      <div className="w-12 h-12 rounded-full bg-blue-500/10 flex items-center justify-center text-blue-500 mx-auto border border-blue-500/20">
                        <Cpu className="w-6 h-6 animate-pulse" />
                      </div>
                      <span className="text-xs font-bold tracking-wider text-slate-300 block">AI Waveform Suppression Engaged</span>
                    </div>
                  </div>

                  <div className="space-y-4">
                    <h3 className={`text-lg font-bold ${theme === 'dark' ? 'text-white' : 'text-slate-900'}`}>How to enable AI noise suppression</h3>
                    <p>Our AI-powered noise suppression filters out non-human sounds such as keyboard clicks, barking dogs, or nearby construction. To enable this feature:</p>
                    <ul className="list-disc pl-5 space-y-2">
                      <li>Open the MeetX application and join a meeting or enter the <strong>Pre-call Lobby</strong>.</li>
                      <li>Click on the <strong>Settings</strong> icon (gear) in the bottom control bar.</li>
                      <li>Navigate to the <strong>Audio</strong> tab.</li>
                      <li>Toggle the <strong>AI Noise Suppression</strong> switch to 'On'.</li>
                      <li>Choose your level: <em>Low</em> (retains more natural background), <em>Auto</em> (recommended), or <em>High</em> (aggressive filtering).</li>
                    </ul>
                  </div>

                  <div className="space-y-4">
                    <h3 className={`text-lg font-bold ${theme === 'dark' ? 'text-white' : 'text-slate-900'}`}>Reducing background echo</h3>
                    <p>Echo often occurs when audio from your speakers is picked up by your microphone. MeetX uses Acoustic Echo Cancellation (AEC), but you can further improve clarity by:</p>
                    <ul className="list-disc pl-5 space-y-2">
                      <li><strong>Using Headphones:</strong> This is the single most effective way to eliminate echo loops.</li>
                      <li><strong>Microphone Positioning:</strong> Ensure your mic is 6-12 inches away from your mouth and facing away from your speakers.</li>
                      <li><strong>Acoustic Treatment:</strong> Soft furnishings like rugs and curtains help absorb sound reflections in minimalist or glass-walled rooms.</li>
                    </ul>
                  </div>
                </>
              )}

              {/* --- GENERAL / BLUETOOTH CONTENT --- */}
              {(!['mic-issues', 'video-quality', 'noise-cancellation', 'virtual-backgrounds'].includes(selectedArticle)) && (
                <>
                  <p>
                    Ensuring your wireless audio devices are correctly connected is critical for a high-quality video conferencing experience. MeetX supports most modern Bluetooth 4.0+ headphones, headsets, and external speakers.
                  </p>
                  
                  <div className="space-y-4">
                    <h3 className={`text-lg font-bold ${theme === 'dark' ? 'text-white' : 'text-slate-900'}`}>Pairing wireless headphones</h3>
                    <p>Before using your Bluetooth device in MeetX, ensure it is properly paired with your operating system (Windows, macOS, or ChromeOS). Follow these general steps:</p>
                    <ul className="list-disc pl-5 space-y-2">
                      <li>Put your headphones into pairing mode (usually by holding the power button for 5 seconds).</li>
                      <li>Open your device's System Settings and navigate to <strong>Bluetooth & Devices</strong>.</li>
                      <li>Select "Add Device" and choose your headphones from the list.</li>
                      <li>Once connected by the system, MeetX will automatically detect the new hardware.</li>
                    </ul>
                  </div>

                  <div className="space-y-4">
                    <h3 className={`text-lg font-bold ${theme === 'dark' ? 'text-white' : 'text-slate-900'}`}>Troubleshooting connection drops</h3>
                    <p>If you experience frequent audio cutouts or lag during your MeetX calls, try the following solutions:</p>
                    <ul className="list-disc pl-5 space-y-2">
                      <li><strong>Proximity:</strong> Ensure your device is within 10 feet of your computer. Physical barriers like metal desks can interfere with signal strength.</li>
                      <li><strong>Battery Level:</strong> Bluetooth signals often weaken when the device battery drops below 20%.</li>
                      <li><strong>Interference:</strong> Turn off other nearby Bluetooth devices (like smartwatches or tablets) that might be competing for the signal.</li>
                      <li><strong>Restart:</strong> Toggling Bluetooth OFF and ON again in your system settings often resets the driver communication.</li>
                    </ul>
                  </div>
                </>
              )}

            </div>

            {/* Was this article helpful? block */}
            <div className={`p-6 rounded-2xl border flex flex-col sm:flex-row items-center justify-between gap-4 mt-8 ${
              theme === 'dark' ? 'bg-slate-900/30 border-white/5' : 'bg-white border-slate-200'
            }`}>
              <div className="space-y-1">
                <h4 className={`text-xs font-bold ${theme === 'dark' ? 'text-white' : 'text-slate-800'}`}>Was this article helpful?</h4>
                <p className="text-[11px] text-slate-500">Your feedback helps us improve our documentation.</p>
              </div>
              <div className="flex gap-2">
                <button
                  onClick={() => { setFeedbackSubmitted(true); }}
                  className={`flex items-center gap-1.5 px-4 py-2 rounded-xl border text-xs font-bold transition-all ${
                    feedbackSubmitted
                      ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-500'
                      : theme === 'dark'
                        ? 'bg-slate-950 border-white/5 hover:bg-slate-900 text-slate-200'
                        : 'bg-slate-50 border-slate-250 hover:bg-slate-100 text-slate-650'
                  }`}
                >
                  <ThumbsUp className="w-3.5 h-3.5" />
                  <span>{feedbackSubmitted ? 'Thanks!' : 'Yes'}</span>
                </button>
                <button
                  onClick={() => alert('Thanks for the feedback!')}
                  className={`flex items-center gap-1.5 px-4 py-2 rounded-xl border text-xs font-bold transition-all ${
                    theme === 'dark'
                      ? 'bg-slate-950 border-white/5 hover:bg-slate-900 text-slate-200'
                      : 'bg-slate-50 border-slate-250 hover:bg-slate-100 text-slate-650'
                  }`}
                >
                  <ThumbsDown className="w-3.5 h-3.5" />
                  <span>No</span>
                </button>
              </div>
            </div>

          </article>

          {/* Right Sidebar */}
          <aside className="lg:col-span-4 space-y-6">
            
            {/* Search Help input in sidebar */}
            <div className={`p-5 rounded-2xl border text-left space-y-3 ${
              theme === 'dark' ? 'bg-slate-900/40 border-white/5' : 'bg-white border-slate-200 shadow-sm'
            }`}>
              <h4 className={`text-xs font-extrabold uppercase tracking-wider ${theme === 'dark' ? 'text-slate-400' : 'text-slate-500'}`}>Search Help</h4>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-500">
                  <Search className="w-4 h-4" />
                </div>
                <input
                  type="text"
                  placeholder="Search articles..."
                  className={`w-full pl-9 pr-3 py-2 rounded-lg border text-xs font-semibold outline-none focus:ring-1 focus:ring-blue-500 ${
                    theme === 'dark' ? 'bg-slate-950 border-white/5 text-white' : 'bg-slate-50 border-slate-200 text-slate-900'
                  }`}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      setSelectedArticle(null);
                      setSearchQuery((e.target as HTMLInputElement).value);
                    }
                  }}
                />
              </div>
            </div>

            {/* Related Articles List */}
            <div className={`p-5 rounded-2xl border text-left space-y-4 ${
              theme === 'dark' ? 'bg-slate-900/40 border-white/5' : 'bg-white border-slate-200 shadow-sm'
            }`}>
              <h4 className={`text-xs font-extrabold uppercase tracking-wider ${theme === 'dark' ? 'text-slate-400' : 'text-slate-500'}`}>Related Articles</h4>
              
              <div className="flex flex-col space-y-3">
                {[
                  { title: 'Adjusting video quality', id: 'video-quality', read: '3 min read' },
                  { title: 'Noise cancellation guide', id: 'noise-cancellation', read: '5 min read' },
                  { title: 'Connecting Bluetooth devices', id: 'bluetooth', read: '4 min read' },
                  { title: 'Screen sharing permissions', id: 'screen-sharing', read: '3 min read' }
                ].filter(a => a.id !== selectedArticle).map((art) => (
                  <button
                    key={art.id}
                    onClick={() => handleArticleClick(art.id)}
                    className="group text-left space-y-1 block"
                  >
                    <span className={`text-xs font-bold group-hover:text-blue-500 group-hover:underline transition-all block ${
                      theme === 'dark' ? 'text-slate-200' : 'text-slate-800'
                    }`}>
                      {art.title}
                    </span>
                    <span className="text-[10px] text-slate-500 font-bold block">{art.read}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Need More Help support Box */}
            <div className="p-6 rounded-3xl bg-blue-600 text-white space-y-4 text-left shadow-lg">
              <h4 className="text-base font-extrabold">Need more help?</h4>
              <p className="text-xs text-blue-100 font-semibold leading-relaxed">
                Our support team is available 24/7 to assist with complex technical issues.
              </p>
              <button
                onClick={startChat}
                className="w-full py-2.5 bg-white hover:bg-slate-50 text-blue-600 rounded-xl text-xs font-bold shadow-md transition-all block text-center"
              >
                Contact Support
              </button>
            </div>

          </aside>

        </div>
      )}

      {/* Footer Center Links */}
      <div className="text-center pt-16 flex items-center justify-center gap-6 text-[10px] font-bold text-slate-500 tracking-widest uppercase">
        <button onClick={() => navigateTo('privacy')} className="hover:text-slate-350 transition-colors">Privacy Policy</button>
        <span>•</span>
        <button onClick={() => navigateTo('terms')} className="hover:text-slate-350 transition-colors">Terms of Service</button>
        <span>•</span>
        <button onClick={() => alert('Cookie Settings coming soon')} className="hover:text-slate-350 transition-colors">Cookie Settings</button>
      </div>

    </div>
  );
}
