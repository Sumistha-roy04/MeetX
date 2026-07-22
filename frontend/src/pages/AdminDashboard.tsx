import { Page } from '../App';
import { Server, Users, Video, Database, HardDrive, ShieldCheck, ArrowLeft } from 'lucide-react';

interface AdminDashboardProps {
  navigateTo: (page: Page) => void;
}

export default function AdminDashboard({ navigateTo }: AdminDashboardProps) {
  return (
    <div className="space-y-6 py-6 text-left">
      <button
        onClick={() => navigateTo('dashboard')}
        className="flex items-center gap-1 text-xs font-bold text-slate-400 hover:text-white transition-colors"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>Back to Dashboard</span>
      </button>
      <div className="flex items-center justify-between">
        <h2 className="text-3xl font-extrabold tracking-tight">Admin Console</h2>
        <div className="flex items-center gap-2 px-3 py-1 rounded-full border border-emerald-500/30 bg-emerald-500/10 text-emerald-400 text-xs font-semibold">
          <ShieldCheck className="w-3.5 h-3.5" />
          <span>System Healthy</span>
        </div>
      </div>

      {/* Grid of Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="p-6 rounded-2xl border border-white/5 bg-slate-900/40 space-y-2">
          <div className="flex justify-between items-center text-slate-500">
            <span className="text-xs font-semibold uppercase tracking-wider">Active Meetings</span>
            <Video className="w-5 h-5 text-purple-400" />
          </div>
          <p className="text-3xl font-extrabold text-white">42</p>
          <p className="text-[10px] text-emerald-400 font-semibold">+12% in the last hour</p>
        </div>

        <div className="p-6 rounded-2xl border border-white/5 bg-slate-900/40 space-y-2">
          <div className="flex justify-between items-center text-slate-500">
            <span className="text-xs font-semibold uppercase tracking-wider">Total Users</span>
            <Users className="w-5 h-5 text-blue-400" />
          </div>
          <p className="text-3xl font-extrabold text-white">1,482</p>
          <p className="text-[10px] text-blue-400 font-semibold">+4.5% weekly growth</p>
        </div>

        <div className="p-6 rounded-2xl border border-white/5 bg-slate-900/40 space-y-2">
          <div className="flex justify-between items-center text-slate-500">
            <span className="text-xs font-semibold uppercase tracking-wider">Server CPU</span>
            <Server className="w-5 h-5 text-amber-400" />
          </div>
          <p className="text-3xl font-extrabold text-white">18.4%</p>
          <p className="text-[10px] text-slate-500 font-semibold">Load: Stable (0.42)</p>
        </div>

        <div className="p-6 rounded-2xl border border-white/5 bg-slate-900/40 space-y-2">
          <div className="flex justify-between items-center text-slate-500">
            <span className="text-xs font-semibold uppercase tracking-wider">Cloud Storage</span>
            <Database className="w-5 h-5 text-indigo-400" />
          </div>
          <p className="text-3xl font-extrabold text-white">142.8 GB</p>
          <p className="text-[10px] text-indigo-400 font-semibold">Limit: 1.0 TB (14.2%)</p>
        </div>
      </div>

      {/* System Status Table */}
      <div className="p-6 rounded-3xl border border-white/5 bg-slate-900/40 space-y-4">
        <h3 className="text-lg font-bold">Node Signaling Servers</h3>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs font-semibold text-slate-400">
            <thead>
              <tr className="border-b border-white/5 pb-2 text-slate-500 uppercase tracking-wider text-[10px]">
                <th className="py-3">Server Instance</th>
                <th>Region</th>
                <th>Active Sockets</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              <tr>
                <td className="py-4 font-bold text-white">meetx-sig-us-east-1</td>
                <td>N. Virginia, USA</td>
                <td>842 sockets</td>
                <td>
                  <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 text-[10px]">Active</span>
                </td>
              </tr>
              <tr>
                <td className="py-4 font-bold text-white">meetx-sig-eu-central-1</td>
                <td>Frankfurt, Germany</td>
                <td>619 sockets</td>
                <td>
                  <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 text-[10px]">Active</span>
                </td>
              </tr>
              <tr>
                <td className="py-4 font-bold text-white">meetx-sig-ap-south-1</td>
                <td>Mumbai, India</td>
                <td>1,104 sockets</td>
                <td>
                  <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 text-[10px]">Active</span>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
