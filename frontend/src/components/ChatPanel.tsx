import React, { useState, useRef, useEffect } from 'react';
import { Socket } from 'socket.io-client';
import { Send, Smile, Paperclip, Pin, Search } from 'lucide-react';

interface ChatMessage {
  senderId: string;
  senderName: string;
  text: string;
  timestamp: string;
  isPinned?: boolean;
}

interface ChatPanelProps {
  socket: Socket | null;
  roomId: string;
  userName: string;
  userId: string;
  theme?: 'dark' | 'light';
}

export default function ChatPanel({ socket, roomId, userName, userId, theme = 'dark' }: ChatPanelProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [inputText, setInputText] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const messagesEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (socket) {
      socket.on('receive-message', (msg: ChatMessage) => {
        setMessages(prev => [...prev, msg]);
      });
    }
    return () => {
      socket?.off('receive-message');
    };
  }, [socket]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSendMessage = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputText.trim()) return;

    const newMessage = {
      senderId: userId,
      senderName: userName,
      text: inputText.trim(),
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };

    if (socket) {
      socket.emit('send-message', newMessage);
    } else {
      // Local fallback
      setMessages(prev => [...prev, newMessage]);
    }
    setInputText('');
  };

  const togglePin = (index: number) => {
    setMessages(prev =>
      prev.map((msg, i) => (i === index ? { ...msg, isPinned: !msg.isPinned } : msg))
    );
  };

  const filteredMessages = messages.filter(m =>
    m.text.toLowerCase().includes(searchQuery.toLowerCase()) ||
    m.senderName.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className={`h-full flex flex-col border-l w-80 text-left ${
      theme === 'dark' ? 'bg-slate-900 border-white/5 text-slate-100' : 'bg-white border-slate-200 text-slate-800'
    }`}>
      <div className={`p-4 border-b space-y-3 ${theme === 'dark' ? 'border-white/5' : 'border-slate-200'}`}>
        <h3 className={`font-extrabold text-sm ${theme === 'dark' ? 'text-white' : 'text-slate-900'}`}>In-Call Chat</h3>
        <div className="relative">
          <input
            type="text"
            placeholder="Search messages..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className={`w-full pl-8 pr-3 py-1.5 rounded-lg border text-xs font-semibold outline-none focus:ring-1 focus:ring-purple-500/50 ${
              theme === 'dark' ? 'border-slate-800 bg-slate-950 text-white' : 'border-slate-200 bg-slate-50 text-slate-900'
            }`}
          />
          <Search className="w-3.5 h-3.5 text-slate-500 absolute left-2.5 top-2.5" />
        </div>
      </div>

      {/* Pinned Messages Header Widget */}
      {messages.some(m => m.isPinned) && (
        <div className={`p-3 border-b space-y-1.5 ${theme === 'dark' ? 'bg-purple-950/20 border-white/5' : 'bg-purple-50 border-slate-200'}`}>
          <div className="flex items-center gap-1.5 text-[10px] text-purple-600 dark:text-purple-400 font-extrabold tracking-wider uppercase">
            <Pin className="w-3 h-3" />
            <span>Pinned Message</span>
          </div>
          {messages.map((m, idx) => m.isPinned && (
            <div key={idx} className={`text-xs italic border-l-2 border-purple-500 pl-2 py-0.5 ${theme === 'dark' ? 'text-slate-300' : 'text-slate-650'}`}>
              <strong>{m.senderName}</strong>: {m.text}
            </div>
          ))}
        </div>
      )}

      {/* Scrollable messages area */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {filteredMessages.map((msg, index) => {
          const isMe = msg.senderId === userId;
          return (
            <div key={index} className={`flex flex-col ${isMe ? 'items-end' : 'items-start'} group relative`}>
              <div className="flex items-center gap-1.5 mb-1">
                <span className="text-[10px] font-bold text-slate-400">{msg.senderName}</span>
                <span className="text-[9px] text-slate-500">{msg.timestamp}</span>
              </div>
              <div className="relative flex items-center gap-2">
                <div className={`px-3 py-2 rounded-2xl text-xs max-w-[200px] leading-relaxed font-semibold break-words ${
                  isMe ? 'bg-blue-600 text-white rounded-tr-none' : (theme === 'dark' ? 'bg-slate-800 text-slate-200 rounded-tl-none' : 'bg-slate-100 text-slate-700 rounded-tl-none')
                }`}>
                  {msg.text}
                </div>
                <button
                  onClick={() => togglePin(index)}
                  className={`opacity-0 group-hover:opacity-100 p-1 rounded transition-opacity ${
                    theme === 'dark' ? 'hover:bg-slate-800 text-slate-500 hover:text-white' : 'hover:bg-slate-100 text-slate-500 hover:text-slate-900'
                  }`}
                  title="Pin Message"
                >
                  <Pin className="w-3 h-3" />
                </button>
              </div>
            </div>
          );
        })}
        <div ref={messagesEndRef} />
      </div>

      {/* Input Form */}
      <form onSubmit={handleSendMessage} className={`p-4 border-t flex gap-2 items-center ${
        theme === 'dark' ? 'bg-slate-950/60 border-white/5' : 'bg-slate-50 border-slate-200'
      }`}>
        <button
          type="button"
          onClick={() => setInputText(prev => prev + ' 👍')}
          className={`p-2 rounded-lg transition-colors ${
            theme === 'dark' ? 'text-slate-500 hover:text-white hover:bg-slate-800' : 'text-slate-500 hover:text-slate-900 hover:bg-slate-200'
          }`}
        >
          <Smile className="w-4 h-4" />
        </button>

        <input
          type="text"
          placeholder="Send a message to everyone..."
          value={inputText}
          onChange={(e) => setInputText(e.target.value)}
          className={`flex-1 px-3 py-2 rounded-xl border text-xs font-semibold outline-none focus:ring-2 focus:ring-purple-500/50 ${
            theme === 'dark' ? 'border-slate-800 bg-slate-950 text-white' : 'border-slate-200 bg-white text-slate-900'
          }`}
        />

        <button
          type="submit"
          className="p-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white transition-all hover:scale-105 active:scale-95"
        >
          <Send className="w-4 h-4" />
        </button>
      </form>
    </div>
  );
}
