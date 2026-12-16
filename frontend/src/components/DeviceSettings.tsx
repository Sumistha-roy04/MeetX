import { Mic, Volume2, Video as VideoIcon } from 'lucide-react';
import type { DeviceLists, DeviceOption, DevicePrefs } from '../lib/devices';

interface DeviceSettingsProps {
  devices: DeviceLists;
  prefs: DevicePrefs;
  inUse: { mic: string; speaker: string; camera: string };
  speakerSupported: boolean;
  onChange: (kind: keyof DevicePrefs, deviceId: string) => void;
  theme: 'dark' | 'light';
}

// Microphone / speaker / camera pickers, like the Audio and Video tabs in Meet.
export default function DeviceSettings({ devices, prefs, inUse, speakerSupported, onChange, theme }: DeviceSettingsProps) {
  const selectClass = `w-full px-3 py-2 rounded-xl border text-xs font-semibold outline-none focus:ring-2 focus:ring-purple-500/50 ${
    theme === 'dark' ? 'border-slate-700 bg-slate-950 text-white' : 'border-slate-200 bg-slate-50 text-slate-900'
  }`;

  const row = (
    kind: keyof DevicePrefs,
    title: string,
    Icon: typeof Mic,
    options: DeviceOption[],
    defaultLabel: string,
    current: string,
    disabledNote?: string
  ) => {
    // A chosen device that was unplugged is shown as "same as system" until it comes back.
    const value = options.some(o => o.deviceId === prefs[kind]) ? prefs[kind] : '';
    return (
      <div className="space-y-1.5">
        <label htmlFor={`device-${kind}`} className="flex items-center gap-1.5 text-xs font-bold">
          <Icon className="w-3.5 h-3.5 text-purple-400" />
          {title}
        </label>
        <select
          id={`device-${kind}`}
          value={value}
          disabled={!!disabledNote || options.length === 0}
          onChange={e => onChange(kind, e.target.value)}
          className={selectClass}
        >
          <option value="">{defaultLabel ? `Same as system (${defaultLabel})` : 'Same as system'}</option>
          {options.map(o => (
            <option key={o.deviceId} value={o.deviceId}>{o.label}</option>
          ))}
        </select>
        <p className="text-[10px] text-slate-500">
          {disabledNote || (options.length === 0 ? `No ${title.toLowerCase()} found` : current ? `Now using: ${current}` : '')}
        </p>
      </div>
    );
  };

  return (
    <div className="space-y-4">
      {row('mic', 'Microphone', Mic, devices.mics, devices.defaultLabel.mic, inUse.mic)}
      {row('speaker', 'Speaker', Volume2, devices.speakers, devices.defaultLabel.speaker, inUse.speaker,
        speakerSupported && devices.speakers.length > 0
          ? undefined
          : 'This browser plays sound on the system speaker. Change it in your computer sound settings.')}
      {row('camera', 'Camera', VideoIcon, devices.cameras, devices.defaultLabel.camera, inUse.camera)}
    </div>
  );
}
