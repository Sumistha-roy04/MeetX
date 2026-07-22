import React, { useState, useRef, useEffect } from 'react';
import { MessageSquare, X, Send, User, Bot, HelpCircle } from 'lucide-react';

interface SupportChatbotProps {
  isOpen: boolean;
  onClose: () => void;
  theme: 'dark' | 'light';
}

interface Message {
  id: string;
  sender: 'user' | 'bot';
  text: string;
  timestamp: Date;
}

export default function SupportChatbot({ isOpen, onClose, theme }: SupportChatbotProps) {
  const [messages, setMessages] = useState<Message[]>([
    {
      id: 'init-1',
      sender: 'bot',
      text: 'Hello! I am the MeetX Support Assistant. How can I help you today?',
      timestamp: new Date()
    }
  ]);
  const [inputValue, setInputValue] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const quickQuestions = [
    'Is MeetX free?',
    'Is MeetX secure and encrypted?',
    'How do I fix microphone issues?',
    'Can I schedule meetings?',
    'Does it support mobile devices?'
  ];

  const getBotResponse = (input: string): string => {
    const text = input.toLowerCase();
    
    if (text.includes('free') || text.includes('pricing') || text.includes('price') || text.includes('cost')) {
      return 'MeetX is completely free to use for all features! We do not charge or gate any features behind paywalls.';
    }
    if (text.includes('encrypt') || text.includes('security') || text.includes('secure') || text.includes('private')) {
      return 'MeetX protects your calls with AES-256-GCM End-to-End Encryption (E2EE). Only participants in your meeting have access to the cryptographic keys, ensuring complete privacy.';
    }
    if (text.includes('microphone') || text.includes('mic') || text.includes('hear') || text.includes('audio')) {
      return 'If others can\'t hear you, check that your preferred mic is selected in Settings > Audio (three dots in control bar). Also, make sure you allowed browser permissions in the browser address bar.';
    }
    if (text.includes('schedule') || text.includes('later') || text.includes('calendar')) {
      return 'You can schedule a meeting for later by clicking "New meeting" and selecting "Create a meeting for later". You can copy the link and save it, or schedule directly in Google Calendar.';
    }
    if (text.includes('mobile') || text.includes('phone') || text.includes('android') || text.includes('ios')) {
      return 'Yes! MeetX is fully optimized for mobile devices and smartphones. You can join and host meetings directly through any mobile browser without needing to download any app.';
    }
    if (text.includes('record') || text.includes('save')) {
      return 'Standard meetings support local recording. However, for End-to-End Encrypted (E2EE) meetings, cloud recording is disabled to ensure absolute privacy of your data streams.';
    }
    if (text.includes('code') || text.includes('random') || text.includes('generate')) {
      return 'In MeetX, you can generate a random meeting code by clicking the "New Meeting" button on your dashboard and selecting "Start an instant meeting" or "Create a meeting for later". It will instantly generate a unique 10-character code (e.g., abc-defg-hij).';
    }
    if (text.includes('join') || text.includes('connect')) {
      return 'To join a meeting, simply paste the 10-character meeting code into the input field on the home screen or dashboard, and click the "Join" button.';
    }
    if (text.includes('host') || text.includes('create')) {
      return 'To host a meeting, log into your account, go to the dashboard, click "New Meeting" and choose "Start an instant meeting".';
    }
    if (text.includes('share') || text.includes('screen') || text.includes('present')) {
      return 'During a call, you can share your screen by clicking the screen sharing icon in the bottom control bar. You can choose to share your entire screen, an application window, or a browser tab.';
    }
    if (text.includes('hello') || text.includes('hi') || text.includes('hey')) {
      return 'Hello there! Ask me any question about MeetX features, security, audio/video settings, or generating meeting links!';
    }
    
    return 'I\'m sorry, I don\'t have the answer to that question. If you need further assistance, please raise a support ticket and our team will get back to you shortly.';
  };

  const handleSendMessage = (text: string) => {
    if (!text.trim()) return;
    
    const userMsg: Message = {
      id: Math.random().toString(),
      sender: 'user',
      text,
      timestamp: new Date()
    };
    
    setMessages(prev => [...prev, userMsg]);
    setInputValue('');
    setIsTyping(true);
    
    setTimeout(() => {
      const botResponseText = getBotResponse(text);
      const botMsg: Message = {
        id: Math.random().toString(),
        sender: 'bot',
        text: botResponseText,
        timestamp: new Date()
      };
      setMessages(prev => [...prev, botMsg]);
      setIsTyping(false);
    }, 600);
  };

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isTyping]);

  if (!isOpen) return null;

  return (
    <div className="fixed bottom-6 right-6 w-96 max-w-[calc(100vw-2rem)] h-[500px] max-h-[80vh] rounded-3xl border shadow-2xl z-[100] flex flex-col overflow-hidden transition-all animate-float text-left" style={{
      backgroundColor: theme === 'dark' ? '#0f172a' : '#ffffff',
      borderColor: theme === 'dark' ? '#1e293b' : '#e2e8f0'
    }}>
      
      {/* Chat Header */}
      <div className="p-4 bg-gradient-to-r from-blue-600 to-purple-600 text-white flex justify-between items-center shrink-0">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-full bg-white/20 flex items-center justify-center">
            <Bot className="w-4.5 h-4.5 text-white" />
          </div>
          <div>
            <span className="font-extrabold text-sm block">Support Assistant</span>
            <span className="text-[10px] text-blue-100 font-bold flex items-center gap-1">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
              <span>Online • Bot Agent</span>
            </span>
          </div>
        </div>
        <button
          onClick={onClose}
          className="p-1 rounded-lg hover:bg-white/10 text-white transition-colors"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Message Area */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {messages.map((msg) => (
          <div key={msg.id} className={`flex items-start gap-2.5 ${msg.sender === 'user' ? 'flex-row-reverse' : ''}`}>
            
            {/* Avatar */}
            <div className={`w-7 h-7 rounded-full flex items-center justify-center shrink-0 text-xs ${
              msg.sender === 'user' 
                ? 'bg-blue-600 text-white' 
                : theme === 'dark' ? 'bg-slate-800 text-slate-300' : 'bg-slate-100 text-slate-600'
            }`}>
              {msg.sender === 'user' ? <User className="w-3.5 h-3.5" /> : <Bot className="w-3.5 h-3.5" />}
            </div>

            {/* Bubble */}
            <div className="space-y-1 max-w-[70%]">
              <div className={`p-3 rounded-2xl text-xs font-semibold leading-relaxed ${
                msg.sender === 'user'
                  ? 'bg-blue-600 text-white rounded-tr-none'
                  : theme === 'dark'
                    ? 'bg-slate-900 border border-white/5 text-slate-200 rounded-tl-none'
                    : 'bg-slate-105 border border-slate-200 text-slate-800 rounded-tl-none'
              }`}>
                {msg.text}
                {msg.sender === 'bot' && msg.text.includes('raise a support ticket') && (
                  <div className="mt-2.5 pt-2 border-t border-slate-700/50 flex">
                    <button
                      onClick={() => {
                        const ticketId = 'TX-' + Math.floor(Math.random() * 900000 + 100000);
                        const ticketConfirmMsg: Message = {
                          id: Math.random().toString(),
                          sender: 'bot',
                          text: `Ticket ${ticketId} has been successfully raised. A support specialist will follow up with you via email shortly!`,
                          timestamp: new Date()
                        };
                        setMessages(prev => [...prev, ticketConfirmMsg]);
                      }}
                      className="px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-lg text-[10px] transition-all"
                    >
                      Raise Support Ticket
                    </button>
                  </div>
                )}
              </div>
              <span className="text-[9px] text-slate-500 font-bold block px-1">
                {msg.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
              </span>
            </div>

          </div>
        ))}

        {isTyping && (
          <div className="flex items-start gap-2.5">
            <div className={`w-7 h-7 rounded-full flex items-center justify-center shrink-0 ${
              theme === 'dark' ? 'bg-slate-800 text-slate-300' : 'bg-slate-100 text-slate-650'
            }`}>
              <Bot className="w-3.5 h-3.5" />
            </div>
            <div className={`p-3 rounded-2xl bg-slate-900 border border-white/5 text-slate-400 rounded-tl-none flex gap-1 items-center shrink-0`}>
              <span className="w-1.5 h-1.5 bg-slate-500 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
              <span className="w-1.5 h-1.5 bg-slate-500 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
              <span className="w-1.5 h-1.5 bg-slate-500 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
            </div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Quick Suggestions list (only shown if user hasn't asked anything yet, or as suggestions) */}
      <div className="px-4 py-2 border-t border-slate-800/20 shrink-0 space-y-1">
        <span className="text-[9px] text-slate-500 font-bold uppercase tracking-wider block mb-1">Suggested Questions</span>
        <div className="flex flex-wrap gap-1.5 max-h-[80px] overflow-y-auto pb-1.5">
          {quickQuestions.map((q) => (
            <button
              key={q}
              onClick={() => handleSendMessage(q)}
              className={`px-2.5 py-1 rounded-full border text-[10px] font-bold text-left hover:border-blue-500/50 hover:text-blue-500 transition-all ${
                theme === 'dark' 
                  ? 'border-white/5 bg-slate-900 text-slate-400' 
                  : 'border-slate-200 bg-slate-50 text-slate-650'
              }`}
            >
              {q}
            </button>
          ))}
        </div>
      </div>

      {/* Input Box */}
      <form
        onSubmit={(e) => { e.preventDefault(); handleSendMessage(inputValue); }}
        className="p-3 border-t border-slate-800/20 flex gap-2 items-center bg-slate-950/20 shrink-0"
      >
        <input
          type="text"
          value={inputValue}
          onChange={(e) => setInputValue(e.target.value)}
          placeholder="Ask a question..."
          className={`flex-1 px-3.5 py-2 rounded-xl border text-xs font-semibold outline-none focus:ring-1 focus:ring-blue-500 transition-all ${
            theme === 'dark'
              ? 'bg-slate-900 border-white/5 text-white placeholder-slate-500'
              : 'bg-slate-50 border-slate-200 text-slate-900 placeholder-slate-450'
          }`}
        />
        <button
          type="submit"
          disabled={!inputValue.trim()}
          className="p-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white disabled:opacity-50 transition-all shadow-md"
        >
          <Send className="w-3.5 h-3.5" />
        </button>
      </form>

    </div>
  );
}
