import { Page } from '../App';
import { Shield, Sparkles, Check, Flame, ArrowLeft } from 'lucide-react';

interface PricingPageProps {
  notify: (text: string, type?: 'info' | 'success' | 'warn') => void;
  navigateTo: (page: Page) => void;
}

export default function PricingPage({ notify, navigateTo }: PricingPageProps) {
  const handleUpgrade = (planName: string) => {
    notify(`Redirecting to Stripe checkout for ${planName} Plan...`, 'success');
  };

  return (
    <div className="space-y-6 py-8 text-left">
      <button
        onClick={() => navigateTo('dashboard')}
        className="flex items-center gap-1 text-xs font-bold text-slate-400 hover:text-white transition-colors"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>Back to Dashboard</span>
      </button>
      <div className="text-center max-w-2xl mx-auto space-y-4">
        <h2 className="text-4xl font-extrabold tracking-tight">Simple, Transparent Pricing</h2>
        <p className="text-slate-400">Choose the perfect plan for your personal meetings or organization.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
        {/* Free Plan */}
        <div className="p-8 rounded-3xl border border-white/5 bg-slate-900/30 flex flex-col justify-between text-left space-y-8">
          <div className="space-y-4">
            <h3 className="text-lg font-bold text-slate-300">Free Plan</h3>
            <div className="flex items-baseline gap-1">
              <span className="text-4xl font-black">$0</span>
              <span className="text-slate-500 text-xs font-semibold">/ month</span>
            </div>
            <p className="text-xs text-slate-400">Great for getting started with standard video calling.</p>
            <ul className="space-y-3.5 pt-4 text-xs font-semibold text-slate-400">
              <li className="flex items-center gap-2"><Check className="w-4 h-4 text-emerald-400" /> Up to 40 minutes per call</li>
              <li className="flex items-center gap-2"><Check className="w-4 h-4 text-emerald-400" /> Max 50 participants</li>
              <li className="flex items-center gap-2"><Check className="w-4 h-4 text-emerald-400" /> Collaborative whiteboard</li>
            </ul>
          </div>
          <button
            onClick={() => handleUpgrade('Free')}
            className="w-full py-3 rounded-xl border border-slate-800 bg-slate-950/60 hover:bg-slate-800 text-xs font-bold transition-all"
          >
            Start Free
          </button>
        </div>

        {/* Pro Plan */}
        <div className="p-8 rounded-3xl border border-purple-500/20 bg-slate-900/60 relative overflow-hidden flex flex-col justify-between text-left space-y-8 glow-purple">
          <div className="absolute top-4 right-4 bg-purple-500/10 text-purple-400 text-[10px] font-extrabold px-2.5 py-1 rounded-full uppercase tracking-wider flex items-center gap-1 border border-purple-500/30">
            <Flame className="w-3 h-3" />
            <span>Popular</span>
          </div>
          <div className="space-y-4">
            <h3 className="text-lg font-bold text-white">Pro Plan</h3>
            <div className="flex items-baseline gap-1">
              <span className="text-4xl font-black">$15</span>
              <span className="text-slate-400 text-xs font-semibold">/ month</span>
            </div>
            <p className="text-xs text-slate-300">Perfect for professional teams, teachers, and creators.</p>
            <ul className="space-y-3.5 pt-4 text-xs font-semibold text-slate-300">
              <li className="flex items-center gap-2"><Check className="w-4 h-4 text-purple-400" /> Unlimited call duration</li>
              <li className="flex items-center gap-2"><Check className="w-4 h-4 text-purple-400" /> Up to 150 participants</li>
              <li className="flex items-center gap-2"><Check className="w-4 h-4 text-purple-400" /> AI notes & action items</li>
              <li className="flex items-center gap-2"><Check className="w-4 h-4 text-purple-400" /> Cloud meeting recording</li>
            </ul>
          </div>
          <button
            onClick={() => handleUpgrade('Pro')}
            className="w-full py-3 rounded-xl bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-500 hover:to-purple-500 text-white text-xs font-bold transition-all shadow-lg shadow-purple-950/30"
          >
            Upgrade to Pro
          </button>
        </div>

        {/* Business Plan */}
        <div className="p-8 rounded-3xl border border-white/5 bg-slate-900/30 flex flex-col justify-between text-left space-y-8">
          <div className="space-y-4">
            <h3 className="text-lg font-bold text-slate-300">Business Plan</h3>
            <div className="flex items-baseline gap-1">
              <span className="text-4xl font-black">$49</span>
              <span className="text-slate-500 text-xs font-semibold">/ month</span>
            </div>
            <p className="text-xs text-slate-400">Built for large-scale operations and secure organizations.</p>
            <ul className="space-y-3.5 pt-4 text-xs font-semibold text-slate-400">
              <li className="flex items-center gap-2"><Check className="w-4 h-4 text-emerald-400" /> Custom branding & Logo</li>
              <li className="flex items-center gap-2"><Check className="w-4 h-4 text-emerald-400" /> Up to 500 participants</li>
              <li className="flex items-center gap-2"><Check className="w-4 h-4 text-emerald-400" /> SSO / SAML integration</li>
              <li className="flex items-center gap-2"><Check className="w-4 h-4 text-emerald-400" /> Dedicated API access</li>
            </ul>
          </div>
          <button
            onClick={() => handleUpgrade('Business')}
            className="w-full py-3 rounded-xl border border-slate-800 bg-slate-950/60 hover:bg-slate-800 text-xs font-bold transition-all"
          >
            Contact Sales
          </button>
        </div>
      </div>
    </div>
  );
}
