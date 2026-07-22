import React, { useState } from 'react';
import { Page, UserSession } from '../App';
import { 
  User, Shield, CreditCard, Bell, HelpCircle, LogOut, ArrowLeft, Search, Camera, 
  Key, ToggleLeft, ToggleRight, Laptop, Smartphone, Monitor, ChevronRight, Edit2, Plus, 
  Trash2, Download, ExternalLink
} from 'lucide-react';

interface ProfilePageProps {
  user: UserSession | null;
  setUser: (user: UserSession | null) => void;
  notify: (text: string, type?: 'info' | 'success' | 'warn') => void;
  navigateTo: (page: Page) => void;
  theme: 'dark' | 'light';
}

export default function ProfilePage({ user, setUser, notify, navigateTo, theme }: ProfilePageProps) {
  const [activeTab, setActiveTab] = useState<'profile' | 'security' | 'billing' | 'notifications'>('profile');
  
  // Profile state variables
  const [firstName, setFirstName] = useState(user?.name ? user.name.split(' ')[0] : 'Jane');
  const [lastName, setLastName] = useState(user?.name ? user.name.split(' ').slice(1).join(' ') : 'Cooper');
  const [email, setEmail] = useState(user?.email || 'jane.cooper@example.com');
  const [bio, setBio] = useState(user?.bio || '');
  const [avatarUrl, setAvatarUrl] = useState(user?.avatarUrl || 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&q=80&w=150');
  
  // Security settings state
  const [tfaEnabled, setTfaEnabled] = useState(true);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  
  // Notifications state
  const [emailNotif, setEmailNotif] = useState(true);
  const [desktopNotif, setDesktopNotif] = useState(true);
  const [remindersNotif, setRemindersNotif] = useState(true);

  // Form submit handler
  const handleSaveChanges = (e: React.FormEvent) => {
    e.preventDefault();
    if (user) {
      const updatedUser = { ...user, name: `${firstName} ${lastName}`, email, bio, avatarUrl };
      setUser(updatedUser);
      localStorage.setItem('meetx_user', JSON.stringify(updatedUser));
      notify('Changes saved successfully!', 'success');
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('meetx_user');
    localStorage.removeItem('meetx_token');
    setUser(null);
    navigateTo('landing');
    notify('Logged out successfully', 'info');
  };

  const sidebarLinks = [
    { id: 'profile', label: 'Profile', icon: <User className="w-4 h-4" /> },
    { id: 'security', label: 'Security', icon: <Shield className="w-4 h-4" /> }
  ] as const;

  return (
    <div className={`min-h-screen py-10 transition-colors duration-300 ${
      theme === 'dark' ? 'bg-slate-950 text-slate-100' : 'bg-slate-50 text-slate-800'
    }`}>
      
      {/* Top Navbar Section */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mb-8 flex flex-col sm:flex-row justify-between items-center gap-4">
        <button
          onClick={() => navigateTo('dashboard')}
          className={`flex items-center gap-2 text-xs font-bold transition-colors ${
            theme === 'dark' ? 'text-slate-400 hover:text-white' : 'text-slate-500 hover:text-slate-900'
          }`}
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Dashboard</span>
        </button>

        {/* Search settings input */}
        <div className="relative w-64">
          <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-500">
            <Search className="w-4 h-4" />
          </div>
          <input
            type="text"
            placeholder="Search settings..."
            className={`w-full pl-9 pr-3 py-1.5 rounded-lg border text-xs font-semibold outline-none focus:ring-1 focus:ring-blue-500 ${
              theme === 'dark' ? 'bg-slate-900 border-white/5 text-white placeholder-slate-500' : 'bg-white border-slate-200 text-slate-900 placeholder-slate-450 shadow-sm'
            }`}
          />
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-10">
        
        {/* Sidebar Container */}
        <aside className="lg:col-span-3 flex flex-col justify-between self-start h-[450px]">
          
          <div className="space-y-4">
            <div className="text-left">
              <h3 className={`text-sm font-extrabold tracking-tight ${theme === 'dark' ? 'text-white' : 'text-slate-900'}`}>Settings</h3>
              <p className="text-[10px] text-slate-500 font-bold">Manage your account</p>
            </div>
            
            <nav className="flex flex-col space-y-1">
              {sidebarLinks.map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`px-3 py-2.5 text-xs font-bold rounded-lg text-left flex items-center gap-2.5 transition-all ${
                    activeTab === tab.id
                      ? 'bg-emerald-400/20 text-emerald-500 border-l-2 border-emerald-500 font-black'
                      : theme === 'dark'
                        ? 'text-slate-400 hover:text-white hover:bg-white/5'
                        : 'text-slate-650 hover:text-slate-900 hover:bg-slate-200/50'
                  }`}
                >
                  {tab.icon}
                  <span>{tab.label}</span>
                </button>
              ))}
            </nav>
          </div>

          {/* Bottom Sidebar triggers */}
          <div className="space-y-1 pt-6 border-t border-slate-800/10">
            <button 
              onClick={() => navigateTo('help')}
              className={`w-full px-3 py-2 text-xs font-bold rounded-lg text-left flex items-center gap-2.5 transition-all ${
                theme === 'dark' ? 'text-slate-400 hover:text-white hover:bg-white/5' : 'text-slate-650 hover:text-slate-900 hover:bg-slate-200/50'
              }`}
            >
              <HelpCircle className="w-4 h-4" />
              <span>Help Center</span>
            </button>
            <button 
              onClick={handleLogout}
              className="w-full px-3 py-2 text-xs font-bold rounded-lg text-left flex items-center gap-2.5 text-rose-500 hover:bg-rose-500/10 transition-all"
            >
              <LogOut className="w-4 h-4" />
              <span>Sign Out</span>
            </button>
          </div>

        </aside>

        {/* Main Tab View */}
        <main className="lg:col-span-9 text-left">
          
          {/* ================= PROFILE TAB ================= */}
          {activeTab === 'profile' && (
            <div className={`p-8 rounded-3xl border space-y-8 ${
              theme === 'dark' ? 'bg-slate-900/30 border-white/5' : 'bg-white border-slate-200/80 shadow-sm'
            }`}>
              <div className="border-b border-slate-800/10 pb-4">
                <h2 className={`text-xl font-bold ${theme === 'dark' ? 'text-white' : 'text-slate-900'}`}>Profile Details</h2>
                <p className="text-xs text-slate-500 mt-1">Update your photo and personal details here.</p>
              </div>

              <form onSubmit={handleSaveChanges} className="space-y-6">
                
                {/* Photo Update widget */}
                <div className="flex items-center gap-6">
                  <div className="relative">
                    <img 
                      src="https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&q=80&w=150" 
                      alt="Jane Cooper avatar"
                      className="w-20 h-20 rounded-full object-cover border-2 border-emerald-500" 
                    />
                    <button 
                      type="button"
                      onClick={() => alert('Change profile photo...')}
                      className="absolute bottom-0 right-0 p-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-full shadow-md transition-all"
                    >
                      <Camera className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <div>
                    <h4 className={`text-xs font-bold ${theme === 'dark' ? 'text-white' : 'text-slate-800'}`}>Your Photo</h4>
                    <p className="text-[10px] text-slate-500 mt-0.5">This will be displayed on your profile.</p>
                    <div className="flex gap-2 mt-2">
                      <button type="button" onClick={() => alert('Updating...')} className="text-[10px] font-black text-blue-500 hover:underline">Update</button>
                      <button type="button" onClick={() => alert('Deleting...')} className="text-[10px] font-black text-rose-500 hover:underline">Delete</button>
                    </div>
                  </div>
                </div>

                {/* Form fields */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                  <div>
                    <label className={`block text-xs font-bold mb-2 ${theme === 'dark' ? 'text-slate-400' : 'text-slate-655'}`}>First Name</label>
                    <input 
                      type="text" 
                      value={firstName} 
                      onChange={(e) => setFirstName(e.target.value)} 
                      className={`w-full px-4 py-2.5 rounded-xl border text-xs font-semibold outline-none focus:ring-1 focus:ring-blue-500 ${
                        theme === 'dark' ? 'bg-slate-950 border-white/5 text-white' : 'bg-slate-50 border-slate-200 text-slate-900'
                      }`}
                    />
                  </div>
                  <div>
                    <label className={`block text-xs font-bold mb-2 ${theme === 'dark' ? 'text-slate-400' : 'text-slate-655'}`}>Last Name</label>
                    <input 
                      type="text" 
                      value={lastName} 
                      onChange={(e) => setLastName(e.target.value)} 
                      className={`w-full px-4 py-2.5 rounded-xl border text-xs font-semibold outline-none focus:ring-1 focus:ring-blue-500 ${
                        theme === 'dark' ? 'bg-slate-950 border-white/5 text-white' : 'bg-slate-50 border-slate-200 text-slate-900'
                      }`}
                    />
                  </div>
                </div>

                <div>
                  <label className={`block text-xs font-bold mb-2 ${theme === 'dark' ? 'text-slate-400' : 'text-slate-655'}`}>Email Address</label>
                  <input 
                    type="email" 
                    value={email} 
                    onChange={(e) => setEmail(e.target.value)} 
                    className={`w-full px-4 py-2.5 rounded-xl border text-xs font-semibold outline-none focus:ring-1 focus:ring-blue-500 ${
                      theme === 'dark' ? 'bg-slate-950 border-white/5 text-white' : 'bg-slate-50 border-slate-200 text-slate-900'
                    }`}
                  />
                </div>

                <div>
                  <div className="flex justify-between items-center mb-2">
                    <label className={`text-xs font-bold ${theme === 'dark' ? 'text-slate-400' : 'text-slate-655'}`}>Bio</label>
                    <span className="text-[10px] text-slate-500">600 characters remaining</span>
                  </div>
                  <textarea 
                    value={bio} 
                    onChange={(e) => setBio(e.target.value)}
                    rows={4} 
                    className={`w-full px-4 py-2.5 rounded-xl border text-xs font-semibold outline-none resize-none focus:ring-1 focus:ring-blue-500 ${
                      theme === 'dark' ? 'bg-slate-950 border-white/5 text-white' : 'bg-slate-50 border-slate-200 text-slate-900'
                    }`}
                  />
                </div>

                {/* Form Buttons */}
                <div className="pt-4 border-t border-slate-800/10 flex justify-end gap-3">
                  <button 
                    type="button" 
                    onClick={() => navigateTo('dashboard')}
                    className={`px-4 py-2 border rounded-xl text-xs font-bold transition-all ${
                      theme === 'dark' ? 'bg-slate-950 border-white/5 text-slate-300 hover:bg-slate-900' : 'bg-white border-slate-250 hover:bg-slate-50 text-slate-650'
                    }`}
                  >
                    Cancel
                  </button>
                  <button 
                    type="submit"
                    className="px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold shadow-md transition-all"
                  >
                    Save Changes
                  </button>
                </div>

              </form>

              {/* Workspace bottom helper */}
              <div className="text-center pt-2">
                <button onClick={() => navigateTo('admin')} className="text-[10px] font-bold text-blue-500 hover:underline flex items-center gap-1 mx-auto">
                  <span>Looking for workspace settings? Go to Admin Console</span>
                  <ExternalLink className="w-3 h-3" />
                </button>
              </div>

            </div>
          )}

          {/* ================= SECURITY TAB ================= */}
          {activeTab === 'security' && (
            <div className="space-y-6">
              
              <div className={`p-8 rounded-3xl border space-y-4 ${
                theme === 'dark' ? 'bg-slate-900/30 border-white/5' : 'bg-white border-slate-200/80 shadow-sm'
              }`}>
                <h2 className={`text-xl font-bold ${theme === 'dark' ? 'text-white' : 'text-slate-900'}`}>Security Settings</h2>
                <p className="text-xs text-slate-500">Protect your account and maintain control over your privacy across all devices.</p>
              </div>

              <div className="grid grid-cols-1 gap-6">
                {/* Change Password Card */}
                <div className={`p-6 rounded-3xl border space-y-4 text-left ${
                  theme === 'dark' ? 'bg-slate-900/40 border-white/5' : 'bg-white border-slate-200 shadow-sm'
                }`}>
                  <div className="flex items-center gap-2">
                    <div className="w-8 h-8 rounded-lg bg-blue-500/10 flex items-center justify-center text-blue-500">
                      <Key className="w-4 h-4" />
                    </div>
                    <h4 className={`text-xs font-extrabold uppercase tracking-wider ${theme === 'dark' ? 'text-slate-400' : 'text-slate-500'}`}>Change Password</h4>
                  </div>
                  
                  <form onSubmit={(e) => {
                    e.preventDefault();
                    if (!currentPassword) {
                      notify('Please enter your current password', 'warn');
                      return;
                    }
                    if (newPassword.length < 8 || !/[a-zA-Z]/.test(newPassword) || !/[0-9]/.test(newPassword)) {
                      notify('New password must be at least 8 characters long and contain both letters and numbers', 'warn');
                      return;
                    }
                    if (newPassword !== confirmPassword) {
                      notify('New passwords do not match', 'warn');
                      return;
                    }
                    notify('Password updated successfully!', 'success');
                    setCurrentPassword('');
                    setNewPassword('');
                    setConfirmPassword('');
                  }} className="space-y-3 pt-2">
                    <div>
                      <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">Current Password</label>
                      <input 
                        type="password"
                        required
                        value={currentPassword}
                        onChange={(e) => setCurrentPassword(e.target.value)}
                        placeholder="••••••••"
                        className={`w-full px-3 py-2 rounded-lg border text-xs font-semibold outline-none focus:ring-1 focus:ring-blue-500 ${
                          theme === 'dark' ? 'bg-slate-950 border-white/5 text-white' : 'bg-slate-50 border-slate-200 text-slate-900'
                        }`}
                      />
                    </div>
                    
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">New Password</label>
                        <input 
                          type="password"
                          required
                          value={newPassword}
                          onChange={(e) => setNewPassword(e.target.value)}
                          placeholder="Create New Password"
                          className={`w-full px-3 py-2 rounded-lg border text-xs font-semibold outline-none focus:ring-1 focus:ring-blue-500 ${
                            theme === 'dark' ? 'bg-slate-950 border-white/5 text-white' : 'bg-slate-50 border-slate-200 text-slate-900'
                          }`}
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">Confirm New Password</label>
                        <input 
                          type="password"
                          required
                          value={confirmPassword}
                          onChange={(e) => setConfirmPassword(e.target.value)}
                          placeholder="Confirm New Password"
                          className={`w-full px-3 py-2 rounded-lg border text-xs font-semibold outline-none focus:ring-1 focus:ring-blue-500 ${
                            theme === 'dark' ? 'bg-slate-950 border-white/5 text-white' : 'bg-slate-50 border-slate-200 text-slate-900'
                          }`}
                        />
                      </div>
                    </div>

                    <div className="pt-2 flex justify-end">
                      <button 
                        type="submit"
                        className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-bold shadow-md transition-all"
                      >
                        Save Password
                      </button>
                    </div>
                  </form>
                </div>

                {/* 2FA Card */}
                <div className={`p-6 rounded-3xl border space-y-4 text-left ${
                  theme === 'dark' ? 'bg-slate-900/40 border-white/5' : 'bg-white border-slate-200 shadow-sm'
                }`}>
                  <div className="flex justify-between items-center">
                    <div className="w-8 h-8 rounded-lg bg-emerald-500/10 flex items-center justify-center text-emerald-500">
                      <Shield className="w-4 h-4" />
                    </div>
                    <button onClick={() => setTfaEnabled(!tfaEnabled)}>
                      {tfaEnabled ? (
                        <ToggleRight className="w-8 h-8 text-blue-500" />
                      ) : (
                        <ToggleLeft className="w-8 h-8 text-slate-500" />
                      )}
                    </button>
                  </div>
                  <div>
                    <h4 className={`text-xs font-extrabold uppercase tracking-wider ${theme === 'dark' ? 'text-slate-400' : 'text-slate-500'}`}>Two-Factor Auth</h4>
                    <p className="text-[11px] text-slate-500 leading-relaxed mt-1">Extra security layer by requiring a code from your mobile device during login.</p>
                  </div>
                  <div className="p-2 bg-emerald-500/10 border border-emerald-500/20 text-emerald-500 rounded-lg text-[10px] font-bold flex items-center gap-1.5">
                    ✓ Currently enabled via Authenticator App
                  </div>
                </div>
              </div>


            </div>
          )}

          {/* ================= BILLING TAB ================= */}
          {activeTab === 'billing' && (
            <div className="space-y-6">
              
              <div className={`p-8 rounded-3xl border space-y-4 ${
                theme === 'dark' ? 'bg-slate-900/30 border-white/5' : 'bg-white border-slate-200/80 shadow-sm'
              }`}>
                <h2 className={`text-xl font-bold ${theme === 'dark' ? 'text-white' : 'text-slate-900'}`}>Billing & Subscription</h2>
                <p className="text-xs text-slate-500">Manage your active plan, payment methods, and view your billing history.</p>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                
                {/* Active Plan Card */}
                <div className={`lg:col-span-8 p-6 rounded-2xl border space-y-5 flex flex-col justify-between ${
                  theme === 'dark' ? 'bg-slate-900/40 border-white/5' : 'bg-white border-slate-200 shadow-sm'
                }`}>
                  <div className="space-y-2">
                    <span className="px-2 py-0.5 bg-blue-500/10 text-blue-500 text-[8px] font-black uppercase tracking-wider rounded-md">Active Plan</span>
                    <div className="flex justify-between items-baseline">
                      <h3 className={`text-lg font-bold ${theme === 'dark' ? 'text-white' : 'text-slate-900'}`}>Pro Individual</h3>
                      <span className={`text-lg font-black ${theme === 'dark' ? 'text-white' : 'text-slate-900'}`}>$18.00<span className="text-[10px] text-slate-500 font-bold"> / month</span></span>
                    </div>
                  </div>

                  <ul className="space-y-2 text-xs font-bold text-slate-500">
                    <li className="flex items-center gap-1.5">✓ Unlimited Meetings</li>
                    <li className="flex items-center gap-1.5">✓ Up to 100 Participants</li>
                    <li className="flex items-center gap-1.5">✓ Cloud Recording</li>
                  </ul>

                  <div className="pt-4 border-t border-slate-800/10 flex justify-between items-center gap-3">
                    <span className="text-[9px] text-slate-500 font-bold">Your next renewal is on <strong>Oct 24, 2026</strong>.</span>
                    <button onClick={() => alert('Upgrading subscription...')} className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold shadow-md transition-all">
                      Upgrade Plan
                    </button>
                  </div>
                </div>

                {/* Monthly Usage Widget */}
                <div className={`lg:col-span-4 p-6 rounded-2xl border space-y-4 ${
                  theme === 'dark' ? 'bg-slate-900/40 border-white/5' : 'bg-white border-slate-200 shadow-sm'
                }`}>
                  <h4 className={`text-xs font-extrabold uppercase tracking-wider ${theme === 'dark' ? 'text-slate-400' : 'text-slate-500'}`}>Monthly Usage</h4>
                  
                  {/* Storage Progress */}
                  <div className="space-y-1.5">
                    <div className="flex justify-between text-[10px] font-bold text-slate-500">
                      <span>Storage</span>
                      <span className={theme === 'dark' ? 'text-slate-350' : 'text-slate-750'}>12.8 GB / 20 GB</span>
                    </div>
                    <div className="h-1.5 w-full bg-slate-800/50 rounded-full overflow-hidden">
                      <div className="h-full bg-blue-500 rounded-full" style={{ width: '64%' }} />
                    </div>
                  </div>

                  {/* Recording Hours Progress */}
                  <div className="space-y-1.5">
                    <div className="flex justify-between text-[10px] font-bold text-slate-500">
                      <span>Recording Hours</span>
                      <span className={theme === 'dark' ? 'text-slate-350' : 'text-slate-750'}>84 / 100 hrs</span>
                    </div>
                    <div className="h-1.5 w-full bg-slate-800/50 rounded-full overflow-hidden">
                      <div className="h-full bg-emerald-500 rounded-full" style={{ width: '84%' }} />
                    </div>
                  </div>

                  <button onClick={() => alert('Redirecting to storage settings...')} className={`w-full py-1.5 border text-[10px] font-bold rounded-lg transition-all text-center block ${
                    theme === 'dark' ? 'bg-slate-950 border-white/5 text-slate-300 hover:bg-slate-900' : 'bg-slate-50 border-slate-200 text-slate-650 hover:bg-slate-100'
                  }`}>
                    View Detailed Usage
                  </button>
                </div>

              </div>

              {/* Payment Method section */}
              <div className={`p-6 rounded-3xl border space-y-4 ${
                theme === 'dark' ? 'bg-slate-900/30 border-white/5' : 'bg-white border-slate-200/80 shadow-sm'
              }`}>
                <div className="flex justify-between items-center border-b border-slate-800/10 pb-3">
                  <h3 className={`text-sm font-bold ${theme === 'dark' ? 'text-white' : 'text-slate-800'}`}>Payment Method</h3>
                  <button onClick={() => alert('Add new card...')} className="text-[10px] font-black text-blue-500 hover:underline flex items-center gap-0.5">
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add New</span>
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className={`p-4 rounded-xl border flex justify-between items-center ${
                    theme === 'dark' ? 'bg-slate-950/60 border-white/5' : 'bg-slate-50 border-slate-200'
                  }`}>
                    <div className="flex items-center gap-3">
                      <div className="px-2.5 py-1.5 bg-blue-600/10 text-blue-500 text-xs font-black rounded-lg">VISA</div>
                      <div>
                        <span className={`text-xs font-bold block ${theme === 'dark' ? 'text-white' : 'text-slate-850'}`}>Visa ending in 4242</span>
                        <span className="text-[9px] text-slate-500 font-bold block mt-0.5">Expiry 12/28 • Default</span>
                      </div>
                    </div>
                    <Edit2 className="w-4 h-4 text-slate-500 cursor-pointer hover:text-blue-500" onClick={() => alert('Editing Visa details...')} />
                  </div>

                  <div className={`p-4 rounded-xl border border-dashed flex items-center justify-center text-center text-slate-500 text-xs font-semibold ${
                    theme === 'dark' ? 'bg-slate-950/20 border-white/5' : 'bg-slate-50 border-slate-200'
                  }`}>
                    Secondary Method: No other methods linked.
                  </div>
                </div>
              </div>

              {/* Billing History Table */}
              <div className={`p-6 rounded-3xl border space-y-4 ${
                theme === 'dark' ? 'bg-slate-900/30 border-white/5' : 'bg-white border-slate-200/80 shadow-sm'
              }`}>
                <h3 className={`text-sm font-bold ${theme === 'dark' ? 'text-white' : 'text-slate-800'}`}>Billing History</h3>
                
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs font-semibold border-collapse">
                    <thead>
                      <tr className="border-b border-slate-800/10 text-slate-500">
                        <th className="py-2.5">Date</th>
                        <th className="py-2.5">Invoice</th>
                        <th className="py-2.5">Amount</th>
                        <th className="py-2.5">Status</th>
                      </tr>
                    </thead>
                    <tbody className={theme === 'dark' ? 'text-slate-300' : 'text-slate-650'}>
                      {[
                        { date: 'Sep 24, 2026', invoice: 'INV-2026-009', amount: '$18.00', status: 'Paid' },
                        { date: 'Aug 24, 2026', invoice: 'INV-2026-008', amount: '$18.00', status: 'Paid' },
                        { date: 'Jul 24, 2026', invoice: 'INV-2026-007', amount: '$18.00', status: 'Paid' }
                      ].map((inv, idx) => (
                        <tr key={idx} className="border-b border-slate-800/5 hover:bg-slate-500/5">
                          <td className="py-3">{inv.date}</td>
                          <td className="py-3 text-blue-500 hover:underline cursor-pointer" onClick={() => alert('Downloading ' + inv.invoice)}>{inv.invoice}</td>
                          <td className="py-3">{inv.amount}</td>
                          <td className="py-3">
                            <span className="px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-500 text-[9px] font-black uppercase">Paid</span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <div className="text-center pt-2">
                  <button onClick={() => alert('Opening full invoice list...')} className="text-[10px] font-black text-blue-500 hover:underline">View All Invoices</button>
                </div>
              </div>

              {/* Bottom billing configuration links */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className={`p-4 rounded-xl border flex items-center gap-3 ${theme === 'dark' ? 'bg-slate-900/40 border-white/5' : 'bg-white border-slate-205 shadow-sm'}`}>
                  <div className="w-8 h-8 rounded-lg bg-blue-500/10 text-blue-500 flex items-center justify-center"><User className="w-4 h-4" /></div>
                  <div>
                    <span className={`text-[10px] font-bold block ${theme === 'dark' ? 'text-white' : 'text-slate-850'}`}>Billing Email</span>
                    <span className="text-[9px] text-slate-500 font-bold block mt-0.5">admin@company.com</span>
                  </div>
                </div>

                <div className={`p-4 rounded-xl border flex items-center justify-between gap-3 ${theme === 'dark' ? 'bg-slate-900/40 border-white/5' : 'bg-white border-slate-205 shadow-sm'}`}>
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-lg bg-rose-500/10 text-rose-500 flex items-center justify-center"><Trash2 className="w-4 h-4" /></div>
                    <div>
                      <span className={`text-[10px] font-bold block ${theme === 'dark' ? 'text-white' : 'text-slate-850'}`}>Cancel Subscription</span>
                      <span className="text-[9px] text-slate-500 font-bold block mt-0.5">Pause or stop your plan.</span>
                    </div>
                  </div>
                  <button onClick={() => alert('Initiating plan cancellation...')} className="text-[9px] font-black text-rose-500 hover:underline">Cancel</button>
                </div>
              </div>

            </div>
          )}

          {/* ================= NOTIFICATIONS TAB ================= */}
          {activeTab === 'notifications' && (
            <div className="space-y-6">
              
              <div className={`p-8 rounded-3xl border space-y-4 ${
                theme === 'dark' ? 'bg-slate-900/30 border-white/5' : 'bg-white border-slate-200/80 shadow-sm'
              }`}>
                <h2 className={`text-xl font-bold ${theme === 'dark' ? 'text-white' : 'text-slate-900'}`}>Notifications</h2>
                <p className="text-xs text-slate-500">Choose how you want to be notified about meeting updates and activities.</p>
              </div>

              {/* Notification switches card */}
              <div className={`p-6 rounded-3xl border space-y-5 ${
                theme === 'dark' ? 'bg-slate-900/30 border-white/5' : 'bg-white border-slate-200/80 shadow-sm'
              }`}>
                {[
                  { title: 'Email Notifications', desc: 'Receive daily summaries and meeting invites via email.', state: emailNotif, setter: setEmailNotif },
                  { title: 'Desktop Alerts', desc: 'Show push notifications on your desktop even when MeetX is in the background.', state: desktopNotif, setter: setDesktopNotif },
                  { title: 'Meeting Reminders', desc: 'Get notified 5 minutes before your scheduled meetings start.', state: remindersNotif, setter: setRemindersNotif }
                ].map((item, idx) => (
                  <div key={idx} className="flex justify-between items-center py-2 border-b border-slate-800/5 last:border-b-0">
                    <div className="space-y-0.5">
                      <span className={`text-xs font-bold block ${theme === 'dark' ? 'text-white' : 'text-slate-850'}`}>{item.title}</span>
                      <span className="text-[10px] text-slate-500 font-bold block leading-relaxed max-w-sm">{item.desc}</span>
                    </div>
                    <button onClick={() => item.setter(!item.state)}>
                      {item.state ? (
                        <ToggleRight className="w-8 h-8 text-blue-500" />
                      ) : (
                        <ToggleLeft className="w-8 h-8 text-slate-500" />
                      )}
                    </button>
                  </div>
                ))}
              </div>

              {/* Do not disturb & Advanced controls */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                
                {/* Do Not Disturb */}
                <div className="p-6 rounded-3xl bg-blue-600 text-white space-y-4 text-left shadow-lg">
                  <h4 className="text-base font-extrabold">Do Not Disturb</h4>
                  <p className="text-xs text-blue-100 font-semibold leading-relaxed">
                    Pause all notifications during your focused hours.
                  </p>
                  <button 
                    onClick={() => alert('Quiet time scheduled from 9 PM to 8 AM.')}
                    className="px-4 py-2 bg-white hover:bg-slate-50 text-blue-600 rounded-xl text-xs font-bold shadow-md transition-all"
                  >
                    Schedule Quiet Time
                  </button>
                </div>

                {/* Advanced Controls */}
                <div className={`p-6 rounded-3xl border space-y-4 text-left flex flex-col justify-between ${
                  theme === 'dark' ? 'bg-slate-900/40 border-white/5' : 'bg-white border-slate-205 shadow-sm'
                }`}>
                  <div>
                    <h4 className={`text-xs font-extrabold uppercase tracking-wider ${theme === 'dark' ? 'text-slate-400' : 'text-slate-500'}`}>Advanced Controls</h4>
                    <p className="text-[11px] text-slate-500 leading-relaxed mt-1">Granular settings for specific workspaces.</p>
                  </div>
                  <button 
                    onClick={() => alert('Opening advanced preferences...')}
                    className="text-[10px] font-black text-blue-500 hover:underline text-left block"
                  >
                    Manage advanced preferences
                  </button>
                </div>

              </div>

              {/* Info bottom text */}
              <div className={`p-3.5 rounded-xl text-center text-[10px] font-semibold flex items-center justify-center gap-1.5 ${
                theme === 'dark' ? 'bg-slate-900/10 text-slate-450' : 'bg-slate-100 text-slate-550'
              }`}>
                <span>ⓘ Changes to your notification settings are saved automatically. Some system-critical alerts cannot be disabled.</span>
              </div>

            </div>
          )}

        </main>
      </div>

    </div>
  );
}
