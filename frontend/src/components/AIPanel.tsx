import React, { useState, useEffect } from 'react';
import { Sparkles, MessageSquare, ListTodo, FileText, Send, HelpCircle } from 'lucide-react';

interface AIPanelProps {
  theme?: 'dark' | 'light';
}

export default function AIPanel({ theme = 'dark' }: AIPanelProps) {
  const [tab, setTab] = useState<'assistant' | 'notes' | 'actions'>('assistant');
  const [transcripts, setTranscripts] = useState<string[]>([
    'Jane Doe joined the meeting room.',
    'David Chen mentioned the Q4 project forecast is looking positive.',
    'Elena Rodriguez suggested setting up a staging branch for next week.'
  ]);
  const [aiChat, setAIChat] = useState<{ query: string; reply: string }[]>([]);
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(false);

  // Simulate incoming speech-to-text transcripts
  useEffect(() => {
    const mockTranscripts = [
      'David Chen: We need to finalize the WebRTC signaling connection.',
      'Jane Doe: I will handle the CSS theme alignment.',
      'Elena Rodriguez: Let us compile test scenarios for the final build check.',
      'David Chen: I can help deploy the backend to Railway.'
    ];

    let count = 0;
    const interval = setInterval(() => {
      if (count < mockTranscripts.length) {
        setTranscripts(prev => [...prev, mockTranscripts[count]]);
        count++;
      } else {
        clearInterval(interval);
      }
    }, 12000);

    return () => clearInterval(interval);
  }, []);

  const handleAskAI = (e: React.FormEvent) => {
    e.preventDefault();
    if (!query.trim()) return;

    setLoading(true);
    const userQuery = query;
    setQuery('');

    setTimeout(() => {
      let reply = 'I am scanning the live meeting context. Could you please specify your question details?';
      if (userQuery.toLowerCase().includes('webrtc') || userQuery.toLowerCase().includes('signaling')) {
        reply = 'According to David Chen: "We need to finalize the WebRTC signaling connection". He also offered to deploy the backend instance to Railway.';
      } else if (userQuery.toLowerCase().includes('css') || userQuery.toLowerCase().includes('theme')) {
        reply = 'Jane Doe committed to aligning the custom CSS theme elements and visual dashboard tokens.';
      } else if (userQuery.toLowerCase().includes('test') || userQuery.toLowerCase().includes('build')) {
        reply = 'Elena Rodriguez proposed compiling test scenarios for the final build verification check.';
      }

      setAIChat(prev => [...prev, { query: userQuery, reply }]);
      setLoading(false);
    }, 800);
  };

  return (
    <div className={`h-full flex flex-col border-l w-80 text-left ${
      theme === 'dark' ? 'bg-slate-900 border-white/5 text-slate-100' : 'bg-white border-slate-200 text-slate-800'
    }`}>
      {/* Header with quick tabs */}
      <div className={`p-4 border-b space-y-3 ${theme === 'dark' ? 'border-white/5' : 'border-slate-200'}`}>
        <div className="flex items-center gap-2">
          <div className="p-1 bg-purple-500/10 text-purple-400 rounded">
            <Sparkles className="w-4 h-4" />
          </div>
          <h3 className={`font-extrabold text-sm ${theme === 'dark' ? 'text-white' : 'text-slate-900'}`}>AI Meeting Assistant</h3>
        </div>

        <div className={`grid grid-cols-3 gap-1 p-1 rounded-xl ${theme === 'dark' ? 'bg-slate-950' : 'bg-slate-100'}`}>
          <button
            onClick={() => setTab('assistant')}
            className={`py-1.5 rounded-lg text-[10px] font-bold text-center transition-all ${
              tab === 'assistant' ? 'bg-purple-600 text-white shadow' : 'text-slate-500 hover:text-slate-350 dark:hover:text-slate-300'
            }`}
          >
            Assistant
          </button>
          <button
            onClick={() => setTab('notes')}
            className={`py-1.5 rounded-lg text-[10px] font-bold text-center transition-all ${
              tab === 'notes' ? 'bg-purple-600 text-white shadow' : 'text-slate-500 hover:text-slate-350 dark:hover:text-slate-300'
            }`}
          >
            Live Notes
          </button>
          <button
            onClick={() => setTab('actions')}
            className={`py-1.5 rounded-lg text-[10px] font-bold text-center transition-all ${
              tab === 'actions' ? 'bg-purple-600 text-white shadow' : 'text-slate-500 hover:text-slate-350 dark:hover:text-slate-300'
            }`}
          >
            Action Items
          </button>
        </div>
      </div>

      {/* Tab Content */}
      <div className="flex-1 overflow-y-auto p-4">
        {tab === 'assistant' && (
          <div className="space-y-4 h-full flex flex-col justify-between">
            <div className="space-y-3 flex-1 overflow-y-auto max-h-[300px] pr-1">
              {aiChat.length === 0 ? (
                <div className={`flex flex-col items-center justify-center text-center py-8 space-y-2 ${theme === 'dark' ? 'text-slate-500' : 'text-slate-550'}`}>
                  <HelpCircle className="w-8 h-8 opacity-40" />
                  <p className="text-xs font-semibold">Ask the AI Assistant questions about what was discussed in this session.</p>
                  <p className="text-[10px] text-slate-500 italic">Try: "What did John say about WebRTC?"</p>
                </div>
              ) : (
                aiChat.map((chat, idx) => (
                  <div key={idx} className="space-y-2 text-xs">
                    <div className={`p-2.5 rounded-xl border ${theme === 'dark' ? 'bg-slate-800/80 border-white/5 text-slate-200' : 'bg-slate-100 border-slate-200 text-slate-700'}`}>
                      <span className="font-bold text-slate-500 dark:text-slate-400">You:</span> {chat.query}
                    </div>
                    <div className="bg-purple-950/20 p-2.5 rounded-xl border border-purple-500/10 text-purple-650 dark:text-purple-200">
                      <span className="font-extrabold text-purple-500 dark:text-purple-400">AI:</span> {chat.reply}
                    </div>
                  </div>
                ))
              )}
            </div>

            <form onSubmit={handleAskAI} className={`flex gap-1.5 pt-2 border-t ${theme === 'dark' ? 'border-white/5' : 'border-slate-200'}`}>
              <input
                type="text"
                placeholder="Ask AI assistant..."
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                className={`flex-1 px-3 py-2 rounded-xl border text-xs font-semibold outline-none focus:ring-1 focus:ring-purple-500/50 ${
                  theme === 'dark' ? 'border-slate-800 bg-slate-950 text-white' : 'border-slate-200 bg-white text-slate-900'
                }`}
              />
              <button
                type="submit"
                disabled={loading}
                className="p-2.5 rounded-xl bg-purple-600 hover:bg-purple-500 text-white transition-all disabled:opacity-50"
              >
                <Send className="w-4 h-4" />
              </button>
            </form>
          </div>
        )}

        {tab === 'notes' && (
          <div className="space-y-4">
            <div className={`flex items-center justify-between text-xs font-semibold border-b pb-2 ${theme === 'dark' ? 'text-slate-500 border-white/5' : 'text-slate-600 border-slate-200'}`}>
              <span>Live Transcription Feed</span>
              <span className="w-2 h-2 rounded-full bg-red-500 animate-pulse" />
            </div>
            <div className="space-y-3.5">
              {transcripts.map((t, idx) => (
                <div key={idx} className={`text-xs leading-relaxed pl-2.5 border-l border-purple-500/40 ${theme === 'dark' ? 'text-slate-300' : 'text-slate-700'}`}>
                  {t}
                </div>
              ))}
            </div>
          </div>
        )}

        {tab === 'actions' && (
          <div className="space-y-4">
            <h4 className={`text-xs font-bold uppercase tracking-wider ${theme === 'dark' ? 'text-slate-400' : 'text-slate-600'}`}>Detected Actions</h4>
            <div className="space-y-2.5">
              <div className={`p-3 rounded-xl border text-xs space-y-1 ${theme === 'dark' ? 'bg-slate-950/60 border-white/5' : 'bg-slate-100 border-slate-250 shadow-sm'}`}>
                <p className={`font-bold ${theme === 'dark' ? 'text-white' : 'text-slate-900'}`}>Finalize WebRTC Signaling</p>
                <div className="flex justify-between text-[10px] text-slate-500">
                  <span>Owner: David Chen</span>
                  <span className="text-purple-600 dark:text-purple-400">High priority</span>
                </div>
              </div>
              <div className={`p-3 rounded-xl border text-xs space-y-1 ${theme === 'dark' ? 'bg-slate-950/60 border-white/5' : 'bg-slate-100 border-slate-255 shadow-sm'}`}>
                <p className={`font-bold ${theme === 'dark' ? 'text-white' : 'text-slate-900'}`}>Align CSS theme & tokens</p>
                <div className="flex justify-between text-[10px] text-slate-500">
                  <span>Owner: Jane Doe</span>
                  <span>Normal priority</span>
                </div>
              </div>
              <div className={`p-3 rounded-xl border text-xs space-y-1 ${theme === 'dark' ? 'bg-slate-950/60 border-white/5' : 'bg-slate-100 border-slate-255 shadow-sm'}`}>
                <p className={`font-bold ${theme === 'dark' ? 'text-white' : 'text-slate-900'}`}>Compile test build scenarios</p>
                <div className="flex justify-between text-[10px] text-slate-500">
                  <span>Owner: Elena Rodriguez</span>
                  <span>Normal priority</span>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
