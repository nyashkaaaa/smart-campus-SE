import { minutesToLabel } from '../utils';
import { getRoomBookings } from '../availability';
import type { Booking, Room } from '../types';

interface TimelineProps {
  room: Room | null;
  bookings: Booking[];
  candidateStart: number | null;
  candidateEnd: number | null;
}

const DAY_START = 7 * 60; // 7:00 AM visible start
const DAY_END = 22 * 60; // 10:00 PM visible end

export function Timeline({ room, bookings, candidateStart, candidateEnd }: TimelineProps) {
  const visibleStart = DAY_START;
  const visibleEnd = DAY_END;
  const span = Math.max(1, visibleEnd - visibleStart);

  const pct = (min: number) => ((Math.max(visibleStart, Math.min(visibleEnd, min)) - visibleStart) / span) * 100;

  const roomBookings = room ? getRoomBookings(bookings, room.id) : [];

  // Hour ticks every 3 hours
  const ticks: number[] = [];
  for (let m = visibleStart; m <= visibleEnd; m += 180) ticks.push(m);

  const candidateValid =
    candidateStart !== null &&
    candidateEnd !== null &&
    candidateStart >= 0 &&
    candidateEnd <= 1440 &&
    candidateStart < candidateEnd;

  return (
    <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
      <div className="mb-2 flex items-center justify-between">
        <h3 className="text-sm font-semibold text-slate-700">
          Today's schedule {room ? `· ${room.name}` : ''}
        </h3>
        <span className="text-xs text-slate-400">7:00 AM – 10:00 PM</span>
      </div>

      {/* Track */}
      <div className="relative h-12 overflow-hidden rounded-lg bg-white ring-1 ring-slate-200">
        {/* Hour grid lines */}
        {ticks.map((t) => (
          <div
            key={t}
            className="absolute top-0 bottom-0 border-l border-slate-100"
            style={{ left: `${pct(t)}%` }}
          />
        ))}

        {/* Existing bookings */}
        {roomBookings.map((b) => (
          <div
            key={b.id}
            className="absolute top-1 bottom-1 rounded bg-slate-300/80 px-1 text-[10px] leading-tight text-slate-700 overflow-hidden whitespace-nowrap"
            style={{ left: `${pct(b.start)}%`, width: `${Math.max(0, pct(b.end) - pct(b.start))}%` }}
            title={`${b.title} (${minutesToLabel(b.start)}–${minutesToLabel(b.end)})`}
          >
            {b.title}
          </div>
        ))}

        {/* Candidate interval */}
        {candidateValid && (
          <div
            className="absolute top-0 bottom-0 border-x-2 border-dashed border-sky-500 bg-sky-200/50"
            style={{ left: `${pct(candidateStart)}%`, width: `${Math.max(0, pct(candidateEnd) - pct(candidateStart))}%` }}
          />
        )}

        {room?.blocked && (
          <div className="absolute inset-0 flex items-center justify-center bg-rose-100/60 text-xs font-medium text-rose-600">
            Room blocked
          </div>
        )}
      </div>

      {/* Hour labels */}
      <div className="relative mt-1 h-4 text-[10px] text-slate-400">
        {ticks.map((t) => (
          <span key={t} className="absolute -translate-x-1/2" style={{ left: `${pct(t)}%` }}>
            {minutesToLabel(t)}
          </span>
        ))}
      </div>
    </div>
  );
}
