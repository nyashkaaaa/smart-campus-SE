import { useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  XCircle,
  CalendarClock,
  Search,
  Building2,
  RotateCcw,
  Sparkles,
} from 'lucide-react';
import { SAMPLE_ROOMS, SAMPLE_BOOKINGS } from './data';
import { checkAvailability, getRoomBookings } from './availability';
import { timeInputToMinutes, minutesToLabel, minutesToTimeInput } from './utils';
import type { AvailabilityResult, Room } from './types';
import {
  EXPLAIN_TIMEOUT_MS,
  FALLBACK_EXPLANATION,
  MockExplainAdapter,
  isStale,
  validateExplanation,
  withTimeout,
} from './explainAdapter';
import type { ExplainInput, MockMode } from './explainAdapter';

/** The room and interval that were actually checked, kept for the explain call. */
interface CheckedInput {
  room: Room;
  start: number;
  end: number;
}
import { RoomCard } from './components/RoomCard';
import { TimeInput } from './components/TimeInput';
import { Timeline } from './components/Timeline';

function App() {
  const [rooms] = useState(SAMPLE_ROOMS);
  const [bookings] = useState(SAMPLE_BOOKINGS);

  const [selectedRoomId, setSelectedRoomId] = useState<string>('');
  const [startLabel, setStartLabel] = useState('');
  const [endLabel, setEndLabel] = useState('');

  // Demo "current time" — fixed at 10:30 AM so the prototype is deterministic.
  const currentMinutes = 630;

  const [result, setResult] = useState<AvailabilityResult | null>(null);
  const [checkedInput, setCheckedInput] = useState<CheckedInput | null>(null);
  const [explanation, setExplanation] = useState<string | null>(null);
  const [explainStatus, setExplainStatus] = useState<'idle' | 'loading' | 'done' | 'fallback'>(
    'idle'
  );
  const [mockMode, setMockMode] = useState<MockMode>('normal');
  const adapter = useMemo(() => new MockExplainAdapter(mockMode), [mockMode]);
  // Only the response of the latest request may render; every state change
  // that invalidates the result bumps the counter.
  const explainRequestRef = useRef(0);

  const clearExplanation = () => {
    setExplanation(null);
    setExplainStatus('idle');
    explainRequestRef.current += 1;
  };

  const selectedRoom = useMemo(
    () => rooms.find((r) => r.id === selectedRoomId) ?? null,
    [rooms, selectedRoomId]
  );

  const startMin = timeInputToMinutes(startLabel);
  const endMin = timeInputToMinutes(endLabel);

  const handleCheck = () => {
    clearExplanation();
    if (!selectedRoomId) {
      setResult({
        available: false,
        reasonCode: 'INVALID_ROOM',
        reason: 'Please select a room.',
      });
      setCheckedInput(null);
      return;
    }
    if (startMin === null || endMin === null) {
      setResult({
        available: false,
        reasonCode: 'INVALID_INTERVAL',
        reason: 'Please select both a start and end time.',
      });
      setCheckedInput(null);
      return;
    }
    if (!selectedRoom) return; // guarded by selectedRoomId check above
    setCheckedInput({ room: selectedRoom, start: startMin, end: endMin });
    setResult(checkAvailability(selectedRoomId, startMin, endMin, currentMinutes, rooms, bookings));
  };

  const handleExplain = async () => {
    if (!checkedInput || !result) return;
    const requestId = ++explainRequestRef.current;
    const input: ExplainInput = {
      roomLabel: checkedInput.room.name,
      start: minutesToTimeInput(checkedInput.start),
      end: minutesToTimeInput(checkedInput.end),
      isAvailable: result.available,
      reasonCode: result.reasonCode,
    };
    setExplainStatus('loading');
    setExplanation(null);
    try {
      const output = await withTimeout(adapter.explain(input), EXPLAIN_TIMEOUT_MS);
      if (isStale(requestId, explainRequestRef.current)) return;
      const outputError = validateExplanation(output.explanation, result.available);
      if (outputError) {
        setExplanation(FALLBACK_EXPLANATION);
        setExplainStatus('fallback');
      } else {
        setExplanation(output.explanation.trim());
        setExplainStatus('done');
      }
    } catch {
      if (isStale(requestId, explainRequestRef.current)) return;
      setExplanation(FALLBACK_EXPLANATION);
      setExplainStatus('fallback');
    }
  };

  const handleReset = () => {
    setSelectedRoomId('');
    setStartLabel('');
    setEndLabel('');
    setResult(null);
    setCheckedInput(null);
    clearExplanation();
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-50 to-slate-100">
      {/* Header */}
      <header className="border-b border-slate-200 bg-white/80 backdrop-blur-sm">
        <div className="mx-auto max-w-5xl px-4 py-5 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-sky-500 text-white shadow-sm">
              <Building2 className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-lg font-bold text-slate-800 sm:text-xl">Smart Campus Room Checker</h1>
              <p className="text-xs text-slate-500 sm:text-sm">
                Check room availability for today · fictional sample data
              </p>
            </div>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4 py-6 sm:px-6 sm:py-8">
        <div className="grid gap-6 lg:grid-cols-[1fr_1.1fr]">
          {/* Left: room selection */}
          <section>
            <h2 className="mb-3 flex items-center gap-2 text-sm font-semibold uppercase tracking-wide text-slate-500">
              <Building2 className="h-4 w-4" /> Select a room
            </h2>
            <div className="grid gap-3 sm:grid-cols-2">
              {rooms.map((room) => (
                <RoomCard
                  key={room.id}
                  room={room}
                  selected={selectedRoomId === room.id}
                  onSelect={() => {
                    setSelectedRoomId(room.id);
                    clearExplanation();
                  }}
                />
              ))}
            </div>
          </section>

          {/* Right: interval + check */}
          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="flex items-center gap-2 text-sm font-semibold uppercase tracking-wide text-slate-500">
                <CalendarClock className="h-4 w-4" /> Booking interval
              </h2>
              <button
                type="button"
                onClick={handleReset}
                className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 transition-colors hover:text-slate-700"
              >
                <RotateCcw className="h-3.5 w-3.5" /> Reset
              </button>
            </div>

            <p className="mb-4 rounded-lg bg-sky-50 px-3 py-2 text-xs text-sky-700">
              Current time: <span className="font-semibold">{minutesToLabel(currentMinutes)}</span> — start must be after this.
            </p>

            <div className="grid gap-4 sm:grid-cols-2">
              <TimeInput
                id="start-time"
                label="Start time"
                value={startLabel}
                onChange={(value) => {
                  setStartLabel(value);
                  clearExplanation();
                }}
                min={minutesToTimeInput(currentMinutes)}
              />
              <TimeInput
                id="end-time"
                label="End time"
                value={endLabel}
                onChange={(value) => {
                  setEndLabel(value);
                  clearExplanation();
                }}
                min={startMin !== null ? minutesToTimeInput(startMin) : minutesToTimeInput(currentMinutes)}
              />
            </div>

            <p className="mt-2 text-xs text-slate-400">
              Pick a start and end time. Max 120 minutes. Touching bookings are allowed.
            </p>

            <button
              type="button"
              onClick={handleCheck}
              className="mt-5 flex w-full items-center justify-center gap-2 rounded-lg bg-sky-500 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition-all hover:bg-sky-600 focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-300 active:scale-[.99]"
            >
              <Search className="h-4 w-4" /> Check availability
            </button>

            {/* Result banner */}
            {result && (
              <div
                className={[
                  'mt-4 flex items-start gap-3 rounded-xl border p-4 transition-all',
                  result.available
                    ? 'border-emerald-200 bg-emerald-50'
                    : 'border-rose-200 bg-rose-50',
                ].join(' ')}
              >
                {result.available ? (
                  <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" />
                ) : (
                  <XCircle className="mt-0.5 h-5 w-5 shrink-0 text-rose-600" />
                )}
                <div>
                  <p
                    className={[
                      'text-sm font-bold',
                      result.available ? 'text-emerald-800' : 'text-rose-800',
                    ].join(' ')}
                  >
                    {result.available ? 'Available' : 'Unavailable'}
                  </p>
                  <p
                    className={[
                      'mt-0.5 text-sm',
                      result.available ? 'text-emerald-700' : 'text-rose-700',
                    ].join(' ')}
                  >
                    {result.available
                      ? 'This room is free for your requested interval.'
                      : result.reason}
                  </p>
                </div>
              </div>
            )}

            {/* Explain availability (mock AI) */}
            {result && checkedInput && (
              <div className="mt-3 rounded-xl border border-slate-200 bg-white p-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={handleExplain}
                    disabled={explainStatus === 'loading'}
                    className="inline-flex items-center gap-2 rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-600 transition-colors hover:bg-slate-50 disabled:cursor-wait disabled:opacity-50"
                  >
                    <Sparkles className="h-3.5 w-3.5" />
                    {explainStatus === 'loading' ? 'Explaining…' : 'Explain availability'}
                  </button>
                  <label className="flex items-center gap-2 text-xs text-slate-500">
                    Mock mode
                    <select
                      value={mockMode}
                      onChange={(e) => {
                        clearExplanation();
                        setMockMode(e.target.value as MockMode);
                      }}
                      className="rounded-md border border-slate-200 bg-white px-2 py-1 text-xs text-slate-700"
                    >
                      <option value="normal">normal</option>
                      <option value="timeout">timeout</option>
                      <option value="error">error</option>
                      <option value="bad-output">bad-output</option>
                    </select>
                  </label>
                </div>
                {explanation && (
                  <div className="mt-3 rounded-lg bg-slate-50 p-3">
                    <p className="text-xs font-medium text-slate-500">
                      {explainStatus === 'fallback'
                        ? 'Explanation unavailable — the status above is authoritative'
                        : 'AI-generated explanation (mock) — not a booking confirmation'}
                    </p>
                    <p className="mt-1 text-sm text-slate-700">{explanation}</p>
                  </div>
                )}
              </div>
            )}

          </section>
        </div>

        {/* Timeline */}
        <div className="mt-6">
          <Timeline
            room={selectedRoom}
            bookings={bookings}
            candidateStart={startMin}
            candidateEnd={endMin}
          />
        </div>

        {/* Existing bookings list */}
        {selectedRoom && (() => {
          const roomBookings = getRoomBookings(bookings, selectedRoom.id)
            .sort((a, b) => a.start - b.start);
          return (
            <div className="mt-6 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
              <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-slate-500">
                Existing bookings · {selectedRoom.name}
              </h2>
              {roomBookings.length === 0 ? (
                <p className="text-sm text-slate-400">No existing bookings for this room.</p>
              ) : (
                <ul className="divide-y divide-slate-100">
                  {roomBookings.map((b) => (
                    <li key={b.id} className="flex items-center justify-between py-2.5 text-sm">
                      <span className="font-medium text-slate-700">{b.title}</span>
                      <span className="tabular-nums text-slate-500">
                        {minutesToLabel(b.start)} – {minutesToLabel(b.end)}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          );
        })()}
      </main>

      <footer className="border-t border-slate-200 py-4 text-center text-xs text-slate-400">
        Prototype only — fictional sample data, no bookings are actually saved.
      </footer>
    </div>
  );
}

export default App;
