import React, { useState } from 'react';
import { Page } from '../App';
import { ArrowLeft, User, Shield, Lock, Eye, CheckCircle, ChevronDown, ChevronUp, Mail, MapPin } from 'lucide-react';

interface PrivacyPageProps {
  navigateTo: (page: Page) => void;
  theme: 'dark' | 'light';
}

export default function PrivacyPage({ navigateTo, theme }: PrivacyPageProps) {
  const [activeAccordion, setActiveAccordion] = useState<number | null>(null);

  const toggleAccordion = (index: number) => {
    setActiveAccordion(activeAccordion === index ? null : index);
  };

  const sections = [
    { id: 'introduction', label: '1. Introduction' },
    { id: 'data-collection', label: '2. Data Collection' },
    { id: 'use-information', label: '3. How We Use Information' },
    { id: 'sharing-data', label: '4. Sharing Your Data' },
    { id: 'user-rights', label: '5. User Rights' },
    { id: 'security-standards', label: '6. Security Standards' },
    { id: 'contact-us', label: '7. Contact Us' }
  ];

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
        
        {/* Sidebar Table of Contents */}
        <aside className="lg:col-span-3 space-y-3">
          <h3 className={`text-xs font-extrabold uppercase tracking-wider mb-4 ${
            theme === 'dark' ? 'text-slate-500' : 'text-slate-400'
          }`}>
            Contents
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
              Privacy Policy
            </h1>
            <p className={`text-xs font-semibold mt-2 ${theme === 'dark' ? 'text-slate-500' : 'text-slate-400'}`}>
              Last updated: October 24, 2026. We value your trust and are committed to protecting your personal data and privacy at MeetX.
            </p>
          </div>

          {/* 1. Introduction */}
          <section id="introduction" className="space-y-4 scroll-mt-20">
            <h2 className={`text-xl font-bold ${theme === 'dark' ? 'text-white' : 'text-slate-900'}`}>
              1. Introduction
            </h2>
            <div className={`text-sm leading-relaxed space-y-3 ${theme === 'dark' ? 'text-slate-350' : 'text-slate-600'}`}>
              <p>
                Welcome to MeetX. This Privacy Policy explains how we collect, use, disclose, and safeguard your information when you visit our website or use our video conferencing application. Please read this privacy policy carefully. If you do not agree with the terms of this privacy policy, please do not access the site.
              </p>
              <p>
                We reserve the right to make changes to this Privacy Policy at any time and for any reason. We will alert you about any changes by updating the "Last Updated" date of this Privacy Policy. Any changes or modifications will be effective immediately upon posting the updated Privacy Policy on the Site.
              </p>
            </div>
          </section>

          {/* 2. Data Collection */}
          <section id="data-collection" className="space-y-6 scroll-mt-20">
            <h2 className={`text-xl font-bold ${theme === 'dark' ? 'text-white' : 'text-slate-900'}`}>
              2. Data Collection
            </h2>
            <p className={`text-sm ${theme === 'dark' ? 'text-slate-350' : 'text-slate-600'}`}>
              We collect several types of information from and about users of our App, including:
            </p>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              
              {/* Card 1: Personal Data */}
              <div className={`p-5 rounded-2xl border transition-colors ${
                theme === 'dark' ? 'bg-slate-900/40 border-white/5' : 'bg-white border-slate-200/80 shadow-sm'
              }`}>
                <div className="w-8 h-8 rounded-lg bg-blue-500/10 flex items-center justify-center text-blue-500 mb-3.5">
                  <User className="w-4 h-4" />
                </div>
                <h4 className={`text-sm font-bold mb-1 ${theme === 'dark' ? 'text-white' : 'text-slate-800'}`}>
                  Personal Data
                </h4>
                <p className={`text-xs leading-relaxed ${theme === 'dark' ? 'text-slate-400' : 'text-slate-500'}`}>
                  Information such as your name, email address, and profile photo that you provide when registering.
                </p>
              </div>

              {/* Card 2: Meeting Data */}
              <div className={`p-5 rounded-2xl border transition-colors ${
                theme === 'dark' ? 'bg-slate-900/40 border-white/5' : 'bg-white border-slate-200/80 shadow-sm'
              }`}>
                <div className="w-8 h-8 rounded-lg bg-purple-500/10 flex items-center justify-center text-purple-500 mb-3.5">
                  <Shield className="w-4 h-4" />
                </div>
                <h4 className={`text-sm font-bold mb-1 ${theme === 'dark' ? 'text-white' : 'text-slate-800'}`}>
                  Meeting Data
                </h4>
                <p className={`text-xs leading-relaxed ${theme === 'dark' ? 'text-slate-400' : 'text-slate-500'}`}>
                  Metadata related to meetings including duration, participants, and technical quality logs.
                </p>
              </div>

              {/* Card 3: Device Info */}
              <div className={`p-5 rounded-2xl border transition-colors ${
                theme === 'dark' ? 'bg-slate-900/40 border-white/5' : 'bg-white border-slate-200/80 shadow-sm'
              }`}>
                <div className="w-8 h-8 rounded-lg bg-amber-500/10 flex items-center justify-center text-amber-500 mb-3.5">
                  <Lock className="w-4 h-4" />
                </div>
                <h4 className={`text-sm font-bold mb-1 ${theme === 'dark' ? 'text-white' : 'text-slate-800'}`}>
                  Device Info
                </h4>
                <p className={`text-xs leading-relaxed ${theme === 'dark' ? 'text-slate-400' : 'text-slate-500'}`}>
                  IP address, browser type, operating system, and hardware specifications for optimization.
                </p>
              </div>

              {/* Card 4: Usage Trackers */}
              <div className={`p-5 rounded-2xl border transition-colors ${
                theme === 'dark' ? 'bg-slate-900/40 border-white/5' : 'bg-white border-slate-200/80 shadow-sm'
              }`}>
                <div className="w-8 h-8 rounded-lg bg-emerald-500/10 flex items-center justify-center text-emerald-500 mb-3.5">
                  <Eye className="w-4 h-4" />
                </div>
                <h4 className={`text-sm font-bold mb-1 ${theme === 'dark' ? 'text-white' : 'text-slate-800'}`}>
                  Usage Trackers
                </h4>
                <p className={`text-xs leading-relaxed ${theme === 'dark' ? 'text-slate-400' : 'text-slate-500'}`}>
                  Cookies and web beacons to track interaction patterns and improve user experience.
                </p>
              </div>

            </div>
          </section>

          {/* 3. How We Use Information */}
          <section id="use-information" className="space-y-6 scroll-mt-20">
            <h2 className={`text-xl font-bold ${theme === 'dark' ? 'text-white' : 'text-slate-900'}`}>
              3. How We Use Information
            </h2>
            <p className={`text-sm leading-relaxed ${theme === 'dark' ? 'text-slate-350' : 'text-slate-600'}`}>
              Having accurate information about you permits us to provide you with a smooth, efficient, and customized experience. Specifically, we may use information collected about you via the Site or App to:
            </p>
            
            <ul className="space-y-2.5 pl-2">
              {[
                'Create and manage your account.',
                'Facilitate reliable, high-quality video and audio connections.',
                'Deliver targeted marketing, service updates, and other information regarding our app.',
                'Monitor and analyze usage and trends to improve your experience with the Site.',
                'Prevent fraudulent transactions, monitor against theft, and protect against criminal activity.'
              ].map((bullet, idx) => (
                <li key={idx} className="flex items-start gap-2.5 text-xs font-semibold">
                  <CheckCircle className="w-4 h-4 text-blue-500 shrink-0 mt-0.5" />
                  <span className={theme === 'dark' ? 'text-slate-350' : 'text-slate-600'}>{bullet}</span>
                </li>
              ))}
            </ul>

            {/* Design Banner */}
            <div className={`p-8 rounded-3xl border text-center space-y-2 mt-6 ${
              theme === 'dark' ? 'bg-gradient-to-br from-slate-900 to-slate-950 border-white/5' : 'bg-gradient-to-br from-blue-50/50 to-purple-50/50 border-slate-100'
            }`}>
              <h3 className="text-xl font-extrabold bg-gradient-to-r from-blue-500 to-purple-600 bg-clip-text text-transparent">
                Privacy by Design
              </h3>
              <p className={`text-xs max-w-lg mx-auto leading-relaxed font-semibold ${theme === 'dark' ? 'text-slate-400' : 'text-slate-500'}`}>
                We build our tools with security and transparency as the core pillars, ensuring your meetings remain yours alone.
              </p>
            </div>
          </section>

          {/* 4. Sharing Your Data */}
          <section id="sharing-data" className="space-y-4 scroll-mt-20">
            <h2 className={`text-xl font-bold ${theme === 'dark' ? 'text-white' : 'text-slate-900'}`}>
              4. Sharing Your Data
            </h2>
            <p className={`text-sm ${theme === 'dark' ? 'text-slate-350' : 'text-slate-600'}`}>
              We may share information we have collected about you in certain situations. Your information may be disclosed as follows:
            </p>
            <div className={`p-6 rounded-2xl border grid grid-cols-1 md:grid-cols-2 gap-6 ${
              theme === 'dark' ? 'bg-slate-900/20 border-white/5' : 'bg-slate-50 border-slate-200'
            }`}>
              <div className="space-y-1">
                <h4 className={`text-xs font-extrabold uppercase tracking-wider ${theme === 'dark' ? 'text-white' : 'text-slate-800'}`}>
                  By Law or Protection of Rights
                </h4>
                <p className={`text-xs leading-relaxed ${theme === 'dark' ? 'text-slate-400' : 'text-slate-500'}`}>
                  If we believe disclosure is necessary to respond to legal process or to investigate potential violations of our policies.
                </p>
              </div>
              <div className="space-y-1">
                <h4 className={`text-xs font-extrabold uppercase tracking-wider ${theme === 'dark' ? 'text-white' : 'text-slate-800'}`}>
                  Third-Party Service Providers
                </h4>
                <p className={`text-xs leading-relaxed ${theme === 'dark' ? 'text-slate-400' : 'text-slate-500'}`}>
                  We may share your information with third parties that perform services for us or on our behalf, such as hosting services.
                </p>
              </div>
            </div>
          </section>

          {/* 5. User Rights */}
          <section id="user-rights" className="space-y-4 scroll-mt-20">
            <h2 className={`text-xl font-bold ${theme === 'dark' ? 'text-white' : 'text-slate-900'}`}>
              5. User Rights
            </h2>
            <p className={`text-sm ${theme === 'dark' ? 'text-slate-350' : 'text-slate-600'}`}>
              Depending on your location, you may have the following rights regarding your personal data:
            </p>
            
            <div className="space-y-2">
              {[
                {
                  title: 'The right to access and portability',
                  content: 'You have the right to request copies of your personal data from us. We may charge you a small fee for this service. You also have the right to request that we transfer the data that we have collected to another organization.'
                },
                {
                  title: 'The right to rectification',
                  content: 'You have the right to request that we correct any information you believe is inaccurate. You also have the right to request that we complete the information you believe is incomplete.'
                },
                {
                  title: 'The right to erasure',
                  content: 'You have the right to request that we erase your personal data, under certain conditions, such as when the data is no longer necessary for the purposes it was collected.'
                }
              ].map((item, idx) => (
                <div key={idx} className={`border rounded-xl overflow-hidden transition-all ${
                  theme === 'dark' ? 'border-white/5 bg-slate-900/20' : 'border-slate-200 bg-white'
                }`}>
                  <button
                    onClick={() => toggleAccordion(idx)}
                    className="w-full px-5 py-4 flex justify-between items-center text-xs font-bold transition-all text-left"
                  >
                    <span className={theme === 'dark' ? 'text-white' : 'text-slate-800'}>{item.title}</span>
                    {activeAccordion === idx ? (
                      <ChevronUp className="w-4 h-4 text-slate-400" />
                    ) : (
                      <ChevronDown className="w-4 h-4 text-slate-400" />
                    )}
                  </button>
                  {activeAccordion === idx && (
                    <div className={`px-5 pb-5 pt-1 text-xs leading-relaxed border-t ${
                      theme === 'dark' ? 'border-white/5 text-slate-400' : 'border-slate-100 text-slate-500'
                    }`}>
                      {item.content}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </section>

          {/* 6. Security Standards */}
          <section id="security-standards" className="space-y-4 scroll-mt-20">
            <h2 className={`text-xl font-bold ${theme === 'dark' ? 'text-white' : 'text-slate-900'}`}>
              6. Security Standards
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
              <div className={`md:col-span-8 text-sm leading-relaxed space-y-3 ${theme === 'dark' ? 'text-slate-350' : 'text-slate-600'}`}>
                <p>
                  We use administrative, technical, and physical security measures to help protect your personal information. While we have taken reasonable steps to secure the personal information you provide to us, please be aware that despite our efforts, no security measures are perfect or impenetrable.
                </p>
                <p>
                  MeetX uses AES-256 encryption for data at rest and TLS 1.3+ for data in transit to ensure your communications remain confidential.
                </p>
              </div>
              <div className="md:col-span-4 flex justify-center">
                {/* Shield Graphic Box */}
                <div className={`w-36 h-28 rounded-2xl flex items-center justify-center relative overflow-hidden border ${
                  theme === 'dark' ? 'bg-slate-900/50 border-white/5' : 'bg-slate-100 border-slate-200'
                }`}>
                  <div className="absolute w-24 h-24 rounded-full bg-blue-500/10 blur-xl" />
                  <div className="z-10 text-center space-y-1.5 flex flex-col items-center">
                    <Shield className="w-9 h-9 text-blue-500" />
                    <span className={`text-[10px] font-extrabold uppercase tracking-wider ${theme === 'dark' ? 'text-white' : 'text-slate-800'}`}>AES-256 Secured</span>
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* 7. Contact Us */}
          <section id="contact-us" className="scroll-mt-20">
            <div className="p-8 rounded-3xl bg-blue-600 text-white space-y-4 text-left">
              <h3 className="text-xl font-extrabold">7. Contact Us</h3>
              <p className="text-xs font-semibold leading-relaxed text-blue-100 max-w-xl">
                If you have questions or comments about this Privacy Policy, please contact us at:
              </p>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-lg bg-white/10 flex items-center justify-center">
                    <Mail className="w-4 h-4 text-white" />
                  </div>
                  <span className="text-xs font-bold">privacy@meetx.com</span>
                </div>
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-lg bg-white/10 flex items-center justify-center">
                    <MapPin className="w-4 h-4 text-white" />
                  </div>
                  <span className="text-xs font-bold">123 Tech Place, San Francisco, CA 94103</span>
                </div>
              </div>
            </div>
          </section>

        </main>
      </div>

    </div>
  );
}
