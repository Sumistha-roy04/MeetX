import React, { useState } from 'react';
import { Page } from '../App';
import { 
  ArrowLeft, Download, ShieldCheck, Lock, Shield, Eye, Settings, 
  CheckCircle, ChevronDown, ChevronUp, MessageSquare, BookOpen, FileText, ExternalLink, Users
} from 'lucide-react';

interface SecurityPageProps {
  navigateTo: (page: Page, param?: string) => void;
  theme: 'dark' | 'light';
  initialTab?: 'overview' | 'privacy' | 'encryption' | 'compliance' | 'about';
  startChat: () => void;
}

export default function SecurityPage({ navigateTo, theme, initialTab, startChat }: SecurityPageProps) {
  const [activeTab, setActiveTab] = useState<'overview' | 'privacy' | 'encryption' | 'compliance' | 'about'>(initialTab || 'overview');
  const [activeFaq, setActiveFaq] = useState<number | null>(null);

  React.useEffect(() => {
    if (initialTab) {
      setActiveTab(initialTab);
    }
  }, [initialTab]);

  const toggleFaq = (index: number) => {
    setActiveFaq(activeFaq === index ? null : index);
  };

  const tabs = [
    { id: 'overview', label: 'Overview' },
    { id: 'privacy', label: 'Privacy Policy' },
    { id: 'encryption', label: 'Encryption Details' },
    { id: 'compliance', label: 'Compliance' },
    { id: 'about', label: 'About MeetX' }
  ] as const;

  return (
    <div className={`min-h-screen py-10 transition-colors duration-300 ${
      theme === 'dark' ? 'bg-slate-950 text-slate-100' : 'bg-slate-50 text-slate-800'
    }`}>
      
      {/* Top Header Navigation */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mb-8">
        <button
          onClick={() => navigateTo('landing')}
          className={`flex items-center gap-2 text-xs font-bold transition-colors ${
            theme === 'dark' ? 'text-slate-400 hover:text-white' : 'text-slate-500 hover:text-slate-900'
          }`}
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Home</span>
        </button>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-10">
        
        {/* Sidebar Tabs */}
        <aside className="lg:col-span-3 space-y-3">
          <div className="flex items-center gap-2 mb-4">
            <ShieldCheck className="w-5 h-5 text-blue-500" />
            <h3 className={`text-xs font-extrabold uppercase tracking-wider ${
              theme === 'dark' ? 'text-white' : 'text-slate-800'
            }`}>
              Security Center
            </h3>
          </div>
          
          <nav className="flex flex-col space-y-1">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                onClick={() => {
                  if (tab.id === 'privacy') {
                    navigateTo('privacy');
                  } else {
                    setActiveTab(tab.id);
                  }
                }}
                className={`px-3 py-2 text-xs font-bold rounded-lg text-left transition-all ${
                  activeTab === tab.id
                    ? 'bg-blue-600 text-white shadow-md'
                    : theme === 'dark'
                      ? 'text-slate-400 hover:text-white hover:bg-white/5'
                      : 'text-slate-650 hover:text-slate-900 hover:bg-slate-200/50'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </nav>
        </aside>

        {/* Main Content Area */}
        <main className="lg:col-span-9 space-y-10 text-left">
          
          {/* ================= OVERVIEW TAB ================= */}
          {activeTab === 'overview' && (
            <div className="space-y-10">
              {/* Overview Hero Block */}
              <div className="space-y-4">
                <span className="inline-flex items-center px-3 py-1 rounded-full text-[9px] font-black tracking-widest uppercase bg-blue-500/10 text-blue-500">
                  Trust & Safety
                </span>
                <h1 className={`text-4xl font-extrabold tracking-tight ${theme === 'dark' ? 'text-white' : 'text-slate-900'}`}>
                  Security is built-in,<br />not bolted on.
                </h1>
                <p className={`text-sm leading-relaxed max-w-2xl font-medium ${theme === 'dark' ? 'text-slate-450' : 'text-slate-550'}`}>
                  MeetX protects your communications with enterprise-grade encryption and privacy controls designed to ensure your data stays yours, from the moment you start a call to the second you hang up.
                </p>
                <div className="flex flex-wrap gap-3 pt-2">
                  <button onClick={() => alert('Downloading Security Guide...')} className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-5 py-2.5 font-bold rounded-lg text-xs shadow-md transition-all">
                    <Download className="w-4 h-4" />
                    <span>Download Security Guide</span>
                  </button>
                  <button onClick={() => setActiveTab('compliance')} className={`flex items-center gap-2 px-5 py-2.5 rounded-lg border text-xs font-bold transition-all ${
                    theme === 'dark' ? 'bg-slate-900 border-white/5 text-slate-300 hover:bg-slate-800' : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                  }`}>
                    <span>View Certifications</span>
                  </button>
                </div>
              </div>

              {/* Encryption Overview Card */}
              <div className={`p-6 rounded-3xl border grid grid-cols-1 md:grid-cols-12 gap-6 items-center ${
                theme === 'dark' ? 'bg-slate-900/40 border-white/5' : 'bg-white border-slate-200 shadow-sm'
              }`}>
                <div className="md:col-span-7 space-y-4">
                  <div className="w-8 h-8 rounded-lg bg-blue-500/10 flex items-center justify-center text-blue-500">
                    <Lock className="w-4 h-4" />
                  </div>
                  <h3 className={`text-lg font-bold ${theme === 'dark' ? 'text-white' : 'text-slate-900'}`}>
                    End-to-End Encryption
                  </h3>
                  <p className={`text-xs leading-relaxed ${theme === 'dark' ? 'text-slate-400' : 'text-slate-500'}`}>
                    Your conversations are encrypted from the moment they leave your device until they reach your participants. No one, not even MeetX, can access your audio, video, or chat content.
                  </p>
                  <div className="flex flex-col gap-2 pt-1.5 text-[11px] font-bold text-blue-500">
                    <span className="flex items-center gap-1.5">
                      <CheckCircle className="w-4 h-4" />
                      <span>AES-256-GCM Encryption</span>
                    </span>
                    <span className="flex items-center gap-1.5">
                      <CheckCircle className="w-4 h-4" />
                      <span>Perfect Forward Secrecy</span>
                    </span>
                  </div>
                </div>
                
                {/* Visual Art graphic */}
                <div className="md:col-span-5 flex justify-center">
                  <div className={`w-48 h-32 rounded-2xl flex items-center justify-center relative overflow-hidden border ${
                    theme === 'dark' ? 'bg-slate-950 border-white/5' : 'bg-slate-50 border-slate-200'
                  }`}>
                    <div className="absolute w-28 h-28 rounded-full bg-blue-500/10 blur-2xl" />
                    <div className="z-10 text-center flex flex-col items-center">
                      <Shield className="w-10 h-10 text-blue-500 mb-1" />
                      <span className={`text-[10px] font-extrabold uppercase tracking-wider ${theme === 'dark' ? 'text-white' : 'text-slate-800'}`}>E2EE Shield Engaged</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Secure Meeting & Data Privacy Cards */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                
                {/* Meeting Controls */}
                <div className={`p-6 rounded-3xl border space-y-3.5 text-left ${
                  theme === 'dark' ? 'bg-slate-900/40 border-white/5' : 'bg-white border-slate-200 shadow-sm'
                }`}>
                  <div className="w-8 h-8 rounded-lg bg-emerald-500/10 flex items-center justify-center text-emerald-500">
                    <Settings className="w-4 h-4" />
                  </div>
                  <h4 className={`text-base font-bold ${theme === 'dark' ? 'text-white' : 'text-slate-900'}`}>
                    Secure Meeting Controls
                  </h4>
                  <p className={`text-xs leading-relaxed ${theme === 'dark' ? 'text-slate-400' : 'text-slate-500'}`}>
                    Take complete control of your meetings with features designed to prevent unauthorized access.
                  </p>
                  <div className="flex gap-2 pt-2.5">
                    <span className={`px-2.5 py-1 rounded-lg text-[10px] font-bold ${theme === 'dark' ? 'bg-slate-950 text-slate-400' : 'bg-slate-100 text-slate-650'}`}>Waiting Rooms</span>
                    <span className={`px-2.5 py-1 rounded-lg text-[10px] font-bold ${theme === 'dark' ? 'bg-slate-950 text-slate-400' : 'bg-slate-100 text-slate-650'}`}>Host Locks</span>
                  </div>
                </div>

                {/* Data Privacy */}
                <div className={`p-6 rounded-3xl border space-y-3.5 text-left ${
                  theme === 'dark' ? 'bg-slate-900/40 border-white/5' : 'bg-white border-slate-200 shadow-sm'
                }`}>
                  <div className="w-8 h-8 rounded-lg bg-purple-500/10 flex items-center justify-center text-purple-500">
                    <Eye className="w-4 h-4" />
                  </div>
                  <h4 className={`text-base font-bold ${theme === 'dark' ? 'text-white' : 'text-slate-900'}`}>
                    Data Privacy
                  </h4>
                  <p className={`text-xs leading-relaxed ${theme === 'dark' ? 'text-slate-400' : 'text-slate-500'}`}>
                    We adhere to the strictest global privacy standards, ensuring full compliance with GDPR, CCPA, and HIPAA requirements.
                  </p>
                  <div className="flex gap-2 pt-2.5">
                    <span className={`px-2 py-0.5 border rounded text-[9px] font-black tracking-wider ${theme === 'dark' ? 'border-slate-800 text-slate-400 bg-slate-950' : 'border-slate-200 text-slate-600 bg-slate-50'}`}>GDPR</span>
                    <span className={`px-2 py-0.5 border rounded text-[9px] font-black tracking-wider ${theme === 'dark' ? 'border-slate-800 text-slate-400 bg-slate-950' : 'border-slate-200 text-slate-600 bg-slate-50'}`}>CCPA</span>
                    <span className={`px-2 py-0.5 border rounded text-[9px] font-black tracking-wider ${theme === 'dark' ? 'border-slate-800 text-slate-400 bg-slate-950' : 'border-slate-200 text-slate-600 bg-slate-50'}`}>HIPAA</span>
                  </div>
                </div>

              </div>

              {/* Regular Audits Certifications */}
              <div className={`p-5 rounded-2xl border flex flex-col sm:flex-row justify-between items-center gap-4 ${
                theme === 'dark' ? 'bg-slate-900/20 border-white/5' : 'bg-slate-50 border-slate-200'
              }`}>
                <div>
                  <h4 className={`text-sm font-bold ${theme === 'dark' ? 'text-white' : 'text-slate-800'}`}>Regular Audits & Certifications</h4>
                  <p className="text-[11px] text-slate-500 mt-0.5">Our infrastructure is regularly tested by independent third-party firms.</p>
                </div>
                <div className="flex gap-4">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-slate-500">
                    <div className="w-5 h-5 rounded-full bg-blue-500/10 flex items-center justify-center text-blue-500">✓</div>
                    <span>SOC2 Type II</span>
                  </div>
                  <div className="flex items-center gap-1.5 text-xs font-bold text-slate-500">
                    <div className="w-5 h-5 rounded-full bg-blue-500/10 flex items-center justify-center text-blue-500">✓</div>
                    <span>ISO 27001</span>
                  </div>
                </div>
              </div>

              {/* Trust Center Banner */}
              <div className={`p-8 rounded-3xl border text-center space-y-6 ${
                theme === 'dark' ? 'bg-gradient-to-br from-slate-900 to-slate-950 border-white/5' : 'bg-slate-100 border-slate-200'
              }`}>
                <div className="space-y-1">
                  <h3 className={`text-xl font-bold ${theme === 'dark' ? 'text-white' : 'text-slate-900'}`}>Trust Center</h3>
                  <p className={`text-xs font-semibold ${theme === 'dark' ? 'text-slate-400' : 'text-slate-500'}`}>Everything you need to verify our security posture.</p>
                </div>
                
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  {[
                    { title: 'Security Whitepaper', desc: 'Deep dive into our architecture.', action: 'Download' },
                    { title: 'Privacy Policy', desc: 'How we handle your data.', action: 'Read Policy', page: 'privacy' },
                    { title: 'Terms of Service', desc: 'The legal foundation of MeetX.', action: 'Read Terms', page: 'terms' }
                  ].map((card, idx) => (
                    <div key={idx} className={`p-5 rounded-xl border text-left flex flex-col justify-between ${
                      theme === 'dark' ? 'bg-slate-950 border-white/5' : 'bg-white border-slate-250 shadow-sm'
                    }`}>
                      <div>
                        <div className="w-8 h-8 rounded-lg bg-blue-500/10 flex items-center justify-center text-blue-500 mb-3">
                          <FileText className="w-4 h-4" />
                        </div>
                        <h4 className={`text-xs font-bold ${theme === 'dark' ? 'text-white' : 'text-slate-800'}`}>{card.title}</h4>
                        <p className="text-[10px] text-slate-500 mt-1 leading-relaxed mb-4">{card.desc}</p>
                      </div>
                      <button
                        onClick={() => card.page ? navigateTo(card.page as Page) : alert('Downloading Document...')}
                        className="w-full py-1.5 bg-slate-950 hover:bg-slate-900 text-white rounded-lg text-[10px] font-bold transition-all block text-center"
                      >
                        {card.action}
                      </button>
                    </div>
                  ))}
                </div>
              </div>

            </div>
          )}

          {/* ================= ENCRYPTION DETAILS TAB ================= */}
          {activeTab === 'encryption' && (
            <div className="space-y-10">
              
              {/* Breadcrumb path */}
              <div className={`flex items-center gap-2 text-xs font-bold ${
                theme === 'dark' ? 'text-slate-500' : 'text-slate-450'
              }`}>
                <button onClick={() => setActiveTab('overview')} className="hover:underline">Security Center</button>
                <span>&gt;</span>
                <span className={theme === 'dark' ? 'text-slate-300' : 'text-slate-700'}>Encryption Details</span>
              </div>

              {/* Hero Banner Box */}
              <div className="p-8 rounded-3xl bg-blue-600 text-white space-y-4 relative overflow-hidden flex flex-col items-center justify-center text-center">
                <div className="w-12 h-12 rounded-full bg-white/10 flex items-center justify-center text-white mb-2">
                  <Lock className="w-6 h-6" />
                </div>
                <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight">End-to-End Encryption in MeetX</h2>
                <p className="text-xs font-bold text-blue-100 max-w-md">Maximum privacy for your most sensitive conversations.</p>
              </div>

              {/* What is E2EE */}
              <section className="space-y-4">
                <h3 className={`text-lg font-bold ${theme === 'dark' ? 'text-white' : 'text-slate-900'}`}>What is E2EE?</h3>
                <p className={`text-sm leading-relaxed ${theme === 'dark' ? 'text-slate-350' : 'text-slate-650'}`}>
                  End-to-end encryption (E2EE) is a security standard that ensures only the participants in a meeting can access the video, audio, and chat content. Unlike standard encryption where the service provider (like MeetX) may have access to the data to process it, E2EE ensures that even MeetX cannot view or listen to your calls.
                </p>
              </section>

              {/* Key generation & Verification cards */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                <div className={`p-6 rounded-2xl border space-y-2 ${theme === 'dark' ? 'bg-slate-900/40 border-white/5' : 'bg-white border-slate-200 shadow-sm'}`}>
                  <h4 className={`text-sm font-bold ${theme === 'dark' ? 'text-white' : 'text-slate-800'}`}>Local Key Generation</h4>
                  <p className="text-xs text-slate-500 leading-relaxed">Keys are generated on your device. They never leave your hardware and are never shared with our servers.</p>
                </div>
                <div className={`p-6 rounded-2xl border space-y-2 ${theme === 'dark' ? 'bg-slate-900/40 border-white/5' : 'bg-white border-slate-200 shadow-sm'}`}>
                  <h4 className={`text-sm font-bold ${theme === 'dark' ? 'text-white' : 'text-slate-800'}`}>Participant Verification</h4>
                  <p className="text-xs text-slate-500 leading-relaxed">Each participant is verified using a unique cryptographic signature, preventing unauthorized interception.</p>
                </div>
              </div>

              {/* How to verify meeting */}
              <div className={`p-6 rounded-2xl border-l-4 border-emerald-500 space-y-3 ${
                theme === 'dark' ? 'bg-emerald-500/5 border-emerald-500/20' : 'bg-emerald-50 border-emerald-100 shadow-sm'
              }`}>
                <h4 className={`text-sm font-extrabold flex items-center gap-2 ${theme === 'dark' ? 'text-white' : 'text-slate-900'}`}>
                  <ShieldCheck className="w-5 h-5 text-emerald-500" />
                  <span>How to verify a secure meeting</span>
                </h4>
                <p className={`text-xs leading-relaxed ${theme === 'dark' ? 'text-slate-400' : 'text-slate-500'}`}>
                  You can easily identify if your current call is end-to-end encrypted by looking for the <strong>Security Shield</strong> icon in the top left corner of your call window.
                </p>
                
                <div className={`p-3.5 rounded-xl border flex items-center gap-3 max-w-sm ${theme === 'dark' ? 'bg-slate-950 border-white/5' : 'bg-white border-slate-200'}`}>
                  <div className="w-8 h-8 rounded-full bg-emerald-500/10 flex items-center justify-center text-emerald-500">
                    ✓
                  </div>
                  <div>
                    <span className={`text-[10px] font-black uppercase tracking-wider block ${theme === 'dark' ? 'text-white' : 'text-slate-850'}`}>Encrypted Badge</span>
                    <span className="text-[9px] text-slate-500 font-bold block">Click the shield to view your unique Security Code.</span>
                  </div>
                </div>
              </div>

              {/* FAQs Accordions */}
              <section className="space-y-4">
                <h3 className={`text-lg font-bold ${theme === 'dark' ? 'text-white' : 'text-slate-900'}`}>Frequently Asked Questions</h3>
                
                <div className="space-y-2">
                  {[
                    {
                      q: 'Does MeetX store my meeting recordings?',
                      a: 'No. When E2EE is enabled, MeetX cannot record meetings on our servers because we do not have the encryption keys. Cloud recording is disabled for E2EE meetings. You may still record locally to your hard drive.'
                    },
                    {
                      q: 'Who has access to the keys?',
                      a: 'Only you and the participants in your active call have access to the session encryption keys. Keys are generated client-side using Web Cryptography APIs and never transmitted to our network.'
                    },
                    {
                      q: 'Can I use E2EE on mobile?',
                      a: 'Yes. E2EE is fully supported across desktop browsers, native desktop clients, and iOS/Android mobile browsers.'
                    }
                  ].map((faq, index) => (
                    <div key={index} className={`border rounded-xl overflow-hidden transition-all ${
                      theme === 'dark' ? 'border-white/5 bg-slate-900/20' : 'border-slate-200 bg-white'
                    }`}>
                      <button
                        onClick={() => toggleFaq(index)}
                        className="w-full px-5 py-4 flex justify-between items-center text-xs font-bold transition-all text-left"
                      >
                        <span className={theme === 'dark' ? 'text-white' : 'text-slate-850'}>{faq.q}</span>
                        {activeFaq === index ? (
                          <ChevronUp className="w-4 h-4 text-slate-400" />
                        ) : (
                          <ChevronDown className="w-4 h-4 text-slate-400" />
                        )}
                      </button>
                      {activeFaq === index && (
                        <div className={`px-5 pb-5 pt-1 text-xs leading-relaxed border-t ${
                          theme === 'dark' ? 'border-white/5 text-slate-450' : 'border-slate-100 text-slate-550'
                        }`}>
                          {faq.a}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </section>

              {/* Bottom Support Call to Action */}
              <div className={`p-6 rounded-2xl border flex flex-col sm:flex-row justify-between items-center gap-4 ${
                theme === 'dark' ? 'bg-slate-900/40 border-white/5' : 'bg-white border-slate-200 shadow-sm'
              }`}>
                <div>
                  <h4 className={`text-xs font-bold ${theme === 'dark' ? 'text-white' : 'text-slate-800'}`}>Still need help?</h4>
                  <p className="text-[10px] text-slate-500 mt-0.5">Our security experts are available 24/7 for Enterprise customers.</p>
                </div>
                <div className="flex gap-2">
                  <button onClick={startChat} className={`px-4 py-2 border text-xs font-bold rounded-xl transition-all ${
                    theme === 'dark' ? 'bg-slate-950 border-white/5 text-white hover:bg-slate-900' : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50 shadow-sm'
                  }`}>
                    Chat with us
                  </button>
                  <button onClick={() => navigateTo('help')} className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-xl shadow-md transition-all">
                    Contact Support
                  </button>
                </div>
              </div>

            </div>
          )}

          {/* ================= COMPLIANCE TAB ================= */}
          {activeTab === 'compliance' && (
            <div className="space-y-6">
              <h2 className={`text-xl font-bold ${theme === 'dark' ? 'text-white' : 'text-slate-900'}`}>Compliance & Regulatory Standards</h2>
              <p className={`text-sm leading-relaxed ${theme === 'dark' ? 'text-slate-350' : 'text-slate-600'}`}>
                MeetX is dedicated to providing services that comply with worldwide privacy laws and technical frameworks. We undergo regular verification of our security controls to maintain compliance.
              </p>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-4">
                {[
                  { title: 'SOC 2 Type II Certified', desc: 'Verified security, availability, and confidentiality practices.' },
                  { title: 'ISO/IEC 27001 Certified', desc: 'International standard for Information Security Management Systems.' },
                  { title: 'HIPAA Compliant BAA', desc: 'Secure medical and healthcare video transmission capabilities.' },
                  { title: 'GDPR / CCPA Ready', desc: 'User data protection and deletion keys control.' }
                ].map((item, idx) => (
                  <div key={idx} className={`p-5 rounded-2xl border ${theme === 'dark' ? 'bg-slate-900/40 border-white/5' : 'bg-white border-slate-250 shadow-sm'}`}>
                    <div className="w-5 h-5 rounded-full bg-blue-500/10 flex items-center justify-center text-blue-500 mb-2">✓</div>
                    <h4 className={`text-xs font-bold ${theme === 'dark' ? 'text-white' : 'text-slate-800'}`}>{item.title}</h4>
                    <p className="text-[10px] text-slate-550 mt-1 leading-relaxed">{item.desc}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* ================= ABOUT MEETX TAB ================= */}
          {activeTab === 'about' && (
            <div className="space-y-12">
              
              {/* Mission Header */}
              <div className="text-center space-y-4 max-w-2xl mx-auto">
                <span className="inline-flex items-center px-3 py-1 rounded-full text-[9px] font-black tracking-widest uppercase bg-blue-500/10 text-blue-500">
                  Our Mission
                </span>
                <h1 className={`text-3xl font-black tracking-tight leading-tight ${theme === 'dark' ? 'text-white' : 'text-slate-900'}`}>
                  Secure, Seamless<br />Communication for Every Team.
                </h1>
                <p className={`text-xs leading-relaxed font-semibold ${theme === 'dark' ? 'text-slate-400' : 'text-slate-500'}`}>
                  We're rebuilding the foundations of digital collaboration to prioritize what matters most: human connection, without compromising on enterprise-grade privacy.
                </p>
              </div>

              {/* Vision Section */}
              <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-center pt-4">
                
                {/* Meeting Illustration */}
                <div className="md:col-span-5 flex justify-center">
                  <div className={`p-4 rounded-3xl border w-full max-w-[280px] h-48 flex flex-col justify-between overflow-hidden shadow-lg relative ${
                    theme === 'dark' ? 'bg-slate-900/60 border-white/5' : 'bg-white border-slate-200'
                  }`}>
                    {/* Screen on wall */}
                    <div className="h-16 bg-slate-950 rounded-lg border border-white/5 flex items-center justify-center text-[10px] font-black text-slate-500 gap-1.5 relative overflow-hidden">
                      <div className="absolute inset-0 bg-blue-500/5 blur-md" />
                      <span>MeetX Video Session</span>
                    </div>
                    {/* Desk table */}
                    <div className="h-16 bg-slate-800 border-t-2 border-slate-700 rounded-t-xl flex justify-around items-center px-4 relative">
                      <div className="w-5 h-5 rounded-full bg-slate-650" />
                      <div className="w-5 h-5 rounded-full bg-slate-650" />
                      <div className="w-5 h-5 rounded-full bg-slate-650" />
                    </div>
                  </div>
                </div>

                {/* Vision Text */}
                <div className="md:col-span-7 space-y-3">
                  <h3 className={`text-lg font-bold ${theme === 'dark' ? 'text-white' : 'text-slate-900'}`}>Our Vision</h3>
                  <div className={`text-xs leading-relaxed space-y-3 ${theme === 'dark' ? 'text-slate-400' : 'text-slate-550'}`}>
                    <p>
                      At MeetX, we believe that professional video conferencing should be both accessible and fundamentally private. The barrier between "easy to use" and "secure" shouldn't exist.
                    </p>
                    <p>
                      Our goal is to create a digital workspace where ideas flow freely, protected by the most advanced encryption technologies available, while feeling as natural as being in the same room.
                    </p>
                  </div>
                </div>

              </div>

              {/* Core Values */}
              <div className="space-y-6">
                <div className="text-center">
                  <h3 className={`text-lg font-bold ${theme === 'dark' ? 'text-white' : 'text-slate-900'}`}>Core Values</h3>
                  <p className="text-[10px] text-slate-500 mt-0.5">The principles that guide every feature we build.</p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
                  
                  {/* Privacy First */}
                  <div className={`md:col-span-7 p-6 rounded-2xl border space-y-2.5 text-left ${
                    theme === 'dark' ? 'bg-slate-900/40 border-white/5' : 'bg-white border-slate-200 shadow-sm'
                  }`}>
                    <div className="w-8 h-8 rounded-lg bg-blue-500/10 flex items-center justify-center text-blue-500">
                      <Shield className="w-4 h-4" />
                    </div>
                    <h4 className={`text-xs font-bold ${theme === 'dark' ? 'text-white' : 'text-slate-800'}`}>Privacy First</h4>
                    <p className={`text-[11px] leading-relaxed ${theme === 'dark' ? 'text-slate-450' : 'text-slate-500'}`}>
                      End-to-end encryption is not an option, it's our standard. We never sell your data, and we provide total control over your meeting environment.
                    </p>
                    <div className="flex gap-2 pt-1">
                      <span className={`px-2 py-0.5 rounded text-[9px] font-black uppercase ${theme === 'dark' ? 'bg-slate-950 text-slate-400' : 'bg-slate-100 text-slate-600'}`}>E2EE</span>
                      <span className={`px-2 py-0.5 rounded text-[9px] font-black uppercase ${theme === 'dark' ? 'bg-slate-950 text-slate-400' : 'bg-slate-100 text-slate-600'}`}>Zero Knowledge</span>
                    </div>
                  </div>

                  {/* User-Centric Design */}
                  <div className="md:col-span-5 p-6 rounded-2xl bg-blue-600 text-white space-y-2 text-left shadow-md flex flex-col justify-between">
                    <div className="w-8 h-8 rounded-lg bg-white/10 flex items-center justify-center">
                      <Users className="w-4 h-4" />
                    </div>
                    <div>
                      <h4 className="text-xs font-bold">User-Centric Design</h4>
                      <p className="text-[10px] leading-relaxed text-blue-100 mt-1">
                        Interfaces that get out of your way so you can focus on what matters: the conversation.
                      </p>
                    </div>
                  </div>

                  {/* Reliability */}
                  <div className={`md:col-span-12 p-6 rounded-2xl border grid grid-cols-1 md:grid-cols-2 gap-4 items-center ${
                    theme === 'dark' ? 'bg-slate-900/40 border-white/5' : 'bg-white border-slate-205 shadow-sm'
                  }`}>
                    <div className="space-y-2 text-left">
                      <div className="w-8 h-8 rounded-lg bg-indigo-500/10 flex items-center justify-center text-indigo-500">
                        <CheckCircle className="w-4 h-4" />
                      </div>
                      <h4 className={`text-xs font-bold ${theme === 'dark' ? 'text-white' : 'text-slate-800'}`}>Enterprise-Grade Reliability</h4>
                      <p className={`text-[10px] leading-relaxed ${theme === 'dark' ? 'text-slate-450' : 'text-slate-500'}`}>
                        99.99% uptime guarantee powered by our global distributed edge network for lag-free communication anywhere on Earth.
                      </p>
                    </div>
                    {/* server rack decoration */}
                    <div className={`h-24 rounded-xl border flex items-center justify-center relative overflow-hidden ${
                      theme === 'dark' ? 'bg-slate-950 border-white/5' : 'bg-slate-50 border-slate-200'
                    }`}>
                      <div className="w-16 h-16 rounded-full bg-indigo-500/10 blur-lg" />
                      <span className="text-[10px] font-black text-slate-500 uppercase tracking-widest z-10">Uptime Core Active</span>
                    </div>
                  </div>

                </div>
              </div>

              {/* Journey Timeline */}
              <div className="space-y-6 text-left">
                <h3 className={`text-lg font-bold text-center ${theme === 'dark' ? 'text-white' : 'text-slate-900'}`}>Our Journey</h3>
                
                <div className="relative pl-6 border-l border-blue-500/30 space-y-6 max-w-lg mx-auto">
                  
                  {/* Point 1 */}
                  <div className="relative">
                    <div className="absolute -left-[30px] top-1 w-4 h-4 rounded-full bg-blue-600 border-4 border-slate-950" />
                    <span className={`text-xs font-bold block ${theme === 'dark' ? 'text-white' : 'text-slate-900'}`}>2020: The Spark</span>
                    <p className="text-[10px] text-slate-500 mt-0.5 leading-relaxed">
                      Founded by a group of security engineers and UX designers frustrated by the trade-offs between privacy and usability in early video call platforms.
                    </p>
                  </div>

                  {/* Point 2 */}
                  <div className="relative">
                    <div className="absolute -left-[30px] top-1 w-4 h-4 rounded-full bg-blue-600 border-4 border-slate-950" />
                    <span className={`text-xs font-bold block ${theme === 'dark' ? 'text-white' : 'text-slate-900'}`}>2022: Growth & Impact</span>
                    <p className="text-[10px] text-slate-500 mt-0.5 leading-relaxed">
                      MeetX scaled to support thousands of teams worldwide, becoming the preferred choice for legal, medical, and financial institutions.
                    </p>
                  </div>

                  {/* Point 3 */}
                  <div className="relative">
                    <div className="absolute -left-[30px] top-1 w-4 h-4 rounded-full bg-blue-600 border-4 border-slate-950" />
                    <span className={`text-xs font-bold block ${theme === 'dark' ? 'text-white' : 'text-slate-900'}`}>Today: The Future of Trust</span>
                    <p className="text-[10px] text-slate-500 mt-0.5 leading-relaxed">
                      With over 1 million meetings hosted monthly, we continue to innovate in real-time encrypted communication and AI-assisted collaboration.
                    </p>
                  </div>

                </div>
              </div>

              {/* Ready to see full picture Card */}
              <div className={`p-8 rounded-3xl text-center space-y-3 relative overflow-hidden border ${
                theme === 'dark' ? 'bg-slate-900/30 border-white/5' : 'bg-slate-100 border-slate-205 shadow-sm'
              }`}>
                <h3 className={`text-xl font-bold ${theme === 'dark' ? 'text-white' : 'text-slate-900'}`}>Ready to see the full picture?</h3>
                <button
                  onClick={() => alert('Opening product documentation...')}
                  className="inline-flex items-center gap-1 text-sm font-bold text-blue-500 hover:text-blue-600 hover:underline"
                >
                  <span>Learn more about MeetX</span>
                  <ExternalLink className="w-4 h-4" />
                </button>
                <p className="text-[10px] text-slate-500">Download our security whitepaper or visit our trust center for deep technical insights.</p>
              </div>

            </div>
          )}

        </main>
      </div>

      {/* Footer Center Links */}
      <div className="text-center pt-16 flex items-center justify-center gap-6 text-[10px] font-bold text-slate-500 tracking-widest uppercase">
        <button onClick={() => navigateTo('privacy')} className="hover:text-slate-350 transition-colors">Privacy</button>
        <span>•</span>
        <button onClick={() => navigateTo('terms')} className="hover:text-slate-350 transition-colors">Terms</button>
        <span>•</span>
        <button onClick={() => navigateTo('help')} className="hover:text-slate-350 transition-colors">Help</button>
      </div>

    </div>
  );
}
