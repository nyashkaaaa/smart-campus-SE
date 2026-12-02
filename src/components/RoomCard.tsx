import { MapPin, Users, Lock } from 'lucide-react';
import type { Room } from '../types';

interface RoomCardProps {
  room: Room;
  selected: boolean;
  onSelect: () => void;
}

export function RoomCard({ room, selected, onSelect }: RoomCardProps) {
  return (
    <button
      type="button"
      onClick={onSelect}
      disabled={room.blocked}
      className={[
        'w-full text-left rounded-xl border p-4 transition-all duration-200',
        'focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-400',
        room.blocked
          ? 'border-slate-200 bg-slate-50 opacity-60 cursor-not-allowed'
          : selected
            ? 'border-sky-500 bg-sky-50 shadow-sm ring-1 ring-sky-200'
            : 'border-slate-200 bg-white hover:border-sky-300 hover:shadow-sm',
      ].join(' ')}
    >
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className="font-semibold text-slate-800">{room.name}</p>
          <p className="mt-0.5 flex items-center gap-1 text-sm text-slate-500">
            <MapPin className="h-3.5 w-3.5" /> {room.building}
          </p>
        </div>
        {room.blocked ? (
          <span className="inline-flex items-center gap-1 rounded-full bg-rose-100 px-2.5 py-1 text-xs font-medium text-rose-700">
            <Lock className="h-3 w-3" /> Blocked
          </span>
        ) : (
          <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-600">
            <Users className="h-3 w-3" /> {room.capacity}
          </span>
        )}
      </div>
    </button>
  );
}
