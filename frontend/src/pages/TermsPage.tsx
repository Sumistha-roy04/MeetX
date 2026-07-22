import React from 'react';
import { Page } from '../App';
import { ArrowLeft, Download, Printer, Award, FileText, Lock, ShieldAlert, BookOpen, Mail, ExternalLink } from 'lucide-react';

interface TermsPageProps {
  navigateTo: (page: Page) => void;
  theme: 'dark' | 'light';
}

export default function TermsPage({ navigateTo, theme }: TermsPageProps) {
  const sections = [
    { id: 'acceptance', label: '1. Acceptance of Terms' },
    { id: 'obligations', label: '2. User Obligations' },
    { id: 'intellectual-property', label: '3. Intellectual Property' },
    { id: 'limitation-liability', label: '4. Limitation of Liability' },
    { id: 'termination', label: '5. Termination' },
    { id: 'questions', label: 'Questions about our Terms?' }
  ];

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className={`min-h-screen py-10 transition-colors duration-300 ${
      theme === 'dark' ? 'bg-slate-950 text-slate-100' : 'bg-slate-50 text-slate-800'
    }`}>
      
      {/* Top Header Navigation */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mb-8 flex justify-between items-center">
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
        
        {/* Sidebar Table of Contents */}
        <aside className="lg:col-span-3 space-y-3">
          <h3 className={`text-xs font-extrabold uppercase tracking-wider mb-4 ${
            theme === 'dark' ? 'text-slate-500' : 'text-slate-400'
          }`}>
            Legal Policy
          </h3>
          <nav className="flex flex-col space-y-1">
            {sections.map((sec) => (
              <a
                key={sec.id}
                href={`#${sec.id}`}
                className={`px-3 py-2 text-xs font-bold rounded-lg text-left transition-all ${
                  theme === 'dark'
                    ? 'text-slate-400 hover:text-white hover:bg-white/5'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/50'
                }`}
              >
                {sec.label}
              </a>
            ))}
          </nav>
        </aside>

        {/* Main Content Area */}
        <main className="lg:col-span-9 space-y-12 text-left">
          
          {/* Header Block */}
          <div>
            <h1 className={`text-4xl font-extrabold tracking-tight ${theme === 'dark' ? 'text-white' : 'text-slate-900'}`}>
              Terms of Service
            </h1>
            <p className={`text-xs font-semibold mt-2 ${theme === 'dark' ? 'text-slate-500' : 'text-slate-400'}`}>
              Last Updated: October 24, 2026. Please read these terms carefully before using our video conferencing services.
            </p>
          </div>

          {/* 1. Acceptance of Terms */}
          <section id="acceptance" className="space-y-4 scroll-mt-20">
            <h2 className={`text-xl font-bold flex items-center gap-2 ${theme === 'dark' ? 'text-white' : 'text-slate-900'}`}>
              <div className="w-6 h-6 rounded-lg bg-blue-500 flex items-center justify-center text-white text-xs">1</div>
              <span>1. Acceptance of Terms</span>
            </h2>
            <div className={`p-6 rounded-2xl border leading-relaxed space-y-3 ${
              theme === 'dark' ? 'bg-slate-900/40 border-white/5 text-slate-350' : 'bg-white border-slate-200 text-slate-600 shadow-sm'
            }`}>
              <p>
                By accessing or using the MeetX platform, services, or applications (collectively, the "Service"), you agree to be bound by these Terms of Service ("Terms"). If you do not agree to these Terms, you may not access or use the Service.
              </p>
              <p>
                MeetX Inc. ("Company," "we," "us," or "our") provides a digital communication platform for video conferencing, screen sharing, and collaborative workspace management. These Terms govern your legal relationship with MeetX and apply to all visitors, users, and others who access or use the Service.
              </p>
            </div>
          </section>

          {/* 2. User Obligations */}
          <section id="obligations" className="space-y-6 scroll-mt-20">
            <h2 className={`text-xl font-bold flex items-center gap-2 ${theme === 'dark' ? 'text-white' : 'text-slate-900'}`}>
              <div className="w-6 h-6 rounded-lg bg-emerald-500 flex items-center justify-center text-white text-xs">2</div>
              <span>2. User Obligations</span>
            </h2>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              
              {/* Card 1: Account Security */}
              <div className={`p-5 rounded-2xl border transition-colors ${
                theme === 'dark' ? 'bg-slate-900/40 border-white/5' : 'bg-slate-100 border-slate-200/80 shadow-sm'
              }`}>
                <h4 className={`text-sm font-bold mb-1.5 ${theme === 'dark' ? 'text-white' : 'text-slate-800'}`}>
                  Account Security
                </h4>
                <p className={`text-xs leading-relaxed ${theme === 'dark' ? 'text-slate-400' : 'text-slate-550'}`}>
                  You are responsible for safeguarding the password that you use to access the Service and for any activities or actions under your password. You agree not to disclose your password to any third party.
                </p>
              </div>

              {/* Card 2: Lawful Use */}
              <div className={`p-5 rounded-2xl border transition-colors ${
                theme === 'dark' ? 'bg-slate-900/40 border-white/5' : 'bg-slate-100 border-slate-200/80 shadow-sm'
              }`}>
                <h4 className={`text-sm font-bold mb-1.5 ${theme === 'dark' ? 'text-white' : 'text-slate-800'}`}>
                  Lawful Use
                </h4>
                <p className={`text-xs leading-relaxed ${theme === 'dark' ? 'text-slate-400' : 'text-slate-550'}`}>
                  You may use the Service only for lawful purposes and in accordance with these Terms. You agree not to use the Service in any way that violates any applicable national, state, local, or international law.
                </p>
              </div>

              {/* Card 3: Content Standards */}
              <div className={`p-5 rounded-2xl border transition-colors ${
                theme === 'dark' ? 'bg-slate-900/40 border-white/5' : 'bg-slate-100 border-slate-200/80 shadow-sm'
              }`}>
                <h4 className={`text-sm font-bold mb-1.5 ${theme === 'dark' ? 'text-white' : 'text-slate-800'}`}>
                  Content Standards
                </h4>
                <p className={`text-xs leading-relaxed ${theme === 'dark' ? 'text-slate-400' : 'text-slate-550'}`}>
                  Any content you upload or transmit through the Service must comply with all applicable laws and regulations and must not be defamatory, obscene, or infringing.
                </p>
              </div>

              {/* Card 4: Prohibited Actions */}
              <div className={`p-5 rounded-2xl border transition-colors ${
                theme === 'dark' ? 'bg-slate-900/40 border-white/5' : 'bg-slate-100 border-slate-200/80 shadow-sm'
              }`}>
                <h4 className={`text-sm font-bold mb-1.5 ${theme === 'dark' ? 'text-white' : 'text-slate-800'}`}>
                  Prohibited Actions
                </h4>
                <p className={`text-xs leading-relaxed ${theme === 'dark' ? 'text-slate-400' : 'text-slate-550'}`}>
                  You are prohibited from attempting to bypass any security features, distributing malware, or scraping data from the Service without express written consent.
                </p>
              </div>

            </div>
          </section>

          {/* 3. Intellectual Property */}
          <section id="intellectual-property" className="space-y-4 scroll-mt-20">
            <h2 className={`text-xl font-bold flex items-center gap-2 ${theme === 'dark' ? 'text-white' : 'text-slate-900'}`}>
              <div className="w-6 h-6 rounded-lg bg-slate-600 flex items-center justify-center text-white text-xs">3</div>
              <span>3. Intellectual Property</span>
            </h2>
            
            <div className={`p-6 rounded-2xl border grid grid-cols-1 md:grid-cols-12 gap-6 items-center ${
              theme === 'dark' ? 'bg-slate-900/20 border-white/5' : 'bg-slate-50 border-slate-200'
            }`}>
              <div className={`md:col-span-8 space-y-3 text-xs leading-relaxed ${theme === 'dark' ? 'text-slate-400' : 'text-slate-550'}`}>
                <p>
                  The Service and its original content (excluding content provided by users), features, and functionality are and will remain the exclusive property of MeetX and its licensors. Our trademarks and trade dress may not be used in connection with any product or service without the prior written consent of MeetX.
                </p>
                <p>
                  You retain all of your rights to any content you submit, post, or display on or through the Service. By submitting content, you grant MeetX a worldwide, non-exclusive, royalty-free license to copy, reproduce, process, and transmit such content solely for the purpose of providing the Service.
                </p>
              </div>
              <div className="md:col-span-4 flex justify-center">
                {/* Visual Art Box */}
                <div className={`w-36 h-28 rounded-2xl flex items-center justify-center relative overflow-hidden border ${
                  theme === 'dark' ? 'bg-slate-950 border-white/5' : 'bg-white border-slate-200 shadow-sm'
                }`}>
                  <div className="absolute w-24 h-24 rounded-full bg-indigo-500/10 blur-xl" />
                  <div className="z-10 text-center flex flex-col items-center">
                    <Award className="w-8 h-8 text-indigo-500 mb-1" />
                    <span className={`text-[10px] font-extrabold uppercase tracking-wider ${theme === 'dark' ? 'text-white' : 'text-slate-800'}`}>MeetX Proprietary</span>
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* 4. Limitation of Liability */}
          <section id="limitation-liability" className="space-y-4 scroll-mt-20">
            <h2 className={`text-xl font-bold flex items-center gap-2 ${theme === 'dark' ? 'text-white' : 'text-slate-900'}`}>
              <div className="w-6 h-6 rounded-lg bg-rose-500 flex items-center justify-center text-white text-xs">4</div>
              <span>4. Limitation of Liability</span>
            </h2>
            
            {/* Legal Alert Box */}
            <div className="p-6 rounded-2xl bg-slate-900 text-slate-300 space-y-2 border border-slate-800 shadow-xl">
              <span className="text-[10px] uppercase font-black text-rose-400 tracking-wider flex items-center gap-1.5">
                <ShieldAlert className="w-4 h-4" />
                <span>Important Legal Notice:</span>
              </span>
              <p className="text-[10px] leading-relaxed font-semibold uppercase tracking-normal text-slate-400">
                IN NO EVENT SHALL MEETX, NOR ITS DIRECTORS, EMPLOYEES, PARTNERS, AGENTS, SUPPLIERS, OR AFFILIATES, BE LIABLE FOR ANY INDIRECT, INCIDENTAL, SPECIAL, CONSEQUENTIAL OR PUNITIVE DAMAGES, INCLUDING WITHOUT LIMITATION, LOSS OF PROFITS, DATA, USE, GOODWILL, OR OTHER INTANGIBLE LOSSES, RESULTING FROM (I) YOUR ACCESS TO OR USE OF OR INABILITY TO ACCESS OR USE THE SERVICE; (II) ANY CONDUCT OR CONTENT OF ANY THIRD PARTY ON THE SERVICE; (III) ANY CONTENT OBTAINED FROM THE SERVICE; AND (IV) UNAUTHORIZED ACCESS, USE OR ALTERATION OF YOUR TRANSMISSIONS OR CONTENT, WHETHER BASED ON WARRANTY, CONTRACT, TORT (INCLUDING NEGLIGENCE) OR ANY OTHER LEGAL THEORY.
              </p>
            </div>
          </section>

          {/* 5. Termination */}
          <section id="termination" className="space-y-4 scroll-mt-20">
            <h2 className={`text-xl font-bold flex items-center gap-2 ${theme === 'dark' ? 'text-white' : 'text-slate-900'}`}>
              <div className="w-6 h-6 rounded-lg bg-slate-500 flex items-center justify-center text-white text-xs">5</div>
              <span>5. Termination</span>
            </h2>
            <p className={`text-sm leading-relaxed ${theme === 'dark' ? 'text-slate-350' : 'text-slate-650'}`}>
              We may terminate or suspend your account and bar access to the Service immediately, without prior notice or liability, under our sole discretion, for any reason whatsoever and without limitation, including but not limited to a breach of the Terms.
            </p>
          </section>

          {/* Questions Center Contact cards */}
          <section id="questions" className="space-y-6 pt-6 border-t border-white/5 scroll-mt-20">
            <h3 className={`text-base font-extrabold ${theme === 'dark' ? 'text-white' : 'text-slate-950'}`}>
              Questions about our Terms?
            </h3>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              
              {/* Legal Box */}
              <div className={`p-6 rounded-2xl border text-left flex flex-col justify-between ${
                theme === 'dark' ? 'bg-blue-950/20 border-blue-500/20' : 'bg-blue-50/50 border-blue-100 shadow-sm'
              }`}>
                <div>
                  <div className="w-8 h-8 rounded-lg bg-blue-500/10 flex items-center justify-center text-blue-500 mb-3">
                    <FileText className="w-4 h-4" />
                  </div>
                  <h4 className={`text-sm font-bold mb-1 ${theme === 'dark' ? 'text-white' : 'text-slate-800'}`}>
                    Legal Department
                  </h4>
                  <p className={`text-xs leading-relaxed mb-4 ${theme === 'dark' ? 'text-slate-400' : 'text-slate-500'}`}>
                    Our dedicated legal team is available to clarify any terms within our policies.
                  </p>
                </div>
                <button
                  onClick={() => window.location.href = 'mailto:legal@meetx.com'}
                  className="w-full py-2 bg-slate-950 hover:bg-slate-900 text-white rounded-lg text-xs font-bold transition-all"
                >
                  legal@meetx.com
                </button>
              </div>

              {/* Help Box */}
              <div className={`p-6 rounded-2xl border text-left flex flex-col justify-between ${
                theme === 'dark' ? 'bg-slate-900/40 border-white/5' : 'bg-slate-100 border-slate-200 shadow-sm'
              }`}>
                <div>
                  <div className="w-8 h-8 rounded-lg bg-slate-500/10 flex items-center justify-center text-slate-500 mb-3">
                    <BookOpen className="w-4 h-4" />
                  </div>
                  <h4 className={`text-sm font-bold mb-1 ${theme === 'dark' ? 'text-white' : 'text-slate-800'}`}>
                    Help Center
                  </h4>
                  <p className={`text-xs leading-relaxed mb-4 ${theme === 'dark' ? 'text-slate-400' : 'text-slate-500'}`}>
                    Browse our comprehensive documentation and user guides for common questions.
                  </p>
                </div>
                <button
                  onClick={() => navigateTo('help')}
                  className="w-full py-2 bg-slate-950 hover:bg-slate-900 text-white rounded-lg text-xs font-bold transition-all"
                >
                  Visit Support
                </button>
              </div>

            </div>
          </section>

        </main>
      </div>

    </div>
  );
}
