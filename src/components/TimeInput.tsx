import { Clock } from 'lucide-react';

interface TimeInputProps {
  id: string;
  label: string;
  value: string; // "HH:MM" 24-hour format
  onChange: (val: string) => void;
  min?: string;
}

export function TimeInput({ id, label, value, onChange, min }: TimeInputProps) {
  return (
    <div>
      <label htmlFor={id} className="mb-1 block text-sm font-medium text-slate-700">
        {label}
      </label>
      <div className="relative">
        <Clock className="pointer-events-none absolute left-3 top-1/2 z-10 h-4 w-4 -translate-y-1/2 text-slate-400" />
        <input
          id={id}
          type="time"
          value={value}
          min={min}
          onChange={(e) => onChange(e.target.value)}
          className="w-full rounded-lg border border-slate-300 bg-white py-2 pl-9 pr-3 text-sm text-slate-800 transition-colors focus:border-sky-400 focus:outline-none focus:ring-1 focus:ring-sky-400 [color-scheme:light]"
        />
      </div>
    </div>
  );
}
