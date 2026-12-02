import type { ReasonCode } from './types';
import { REASON_CODES } from './types';

export type MockMode = 'normal' | 'timeout' | 'error' | 'bad-output';

export interface ExplainInput {
  roomLabel: string;
  start: string; // "HH:MM" 24-hour
  end: string; // "HH:MM" 24-hour
  isAvailable: boolean;
  reasonCode: ReasonCode;
}

export interface ExplainOutput {
  explanation: string;
}

export interface ExplainAdapter {
  explain(input: ExplainInput): Promise<ExplainOutput>;
}

export const EXPLAIN_TIMEOUT_MS = 5000;

export const FALLBACK_EXPLANATION =
  'An explanation could not be generated right now. The availability status shown above remains authoritative.';

const HHMM = /^([01]\d|2[0-3]):[0-5]\d$/;
const MAX_EXPLANATION_CHARS = 300;
const MAX_SENTENCES = 2;

const NEGATIVE_HINTS =
  /unavailable|not available|isn't available|cannot be booked|can't be booked|already booked|is booked\b/i;
const POSITIVE_HINTS = /\b(is available|is free|can be booked|free for your requested interval)\b/i;

/** Returns an error message, or null when the input is acceptable. */
export function validateExplainInput(input: ExplainInput): string | null {
  const label = typeof input.roomLabel === 'string' ? input.roomLabel.trim() : '';
  if (label.length < 1 || label.length > 50) return 'Room label must be 1-50 characters.';
  if (typeof input.start !== 'string' || !HHMM.test(input.start)) return 'Start must be HH:MM.';
  if (typeof input.end !== 'string' || !HHMM.test(input.end)) return 'End must be HH:MM.';
  if (!(REASON_CODES as readonly string[]).includes(input.reasonCode)) {
    return 'Unknown reason code.';
  }
  return null;
}

/** Returns an error message, or null when the explanation is acceptable. */
export function validateExplanation(text: string, isAvailable: boolean): string | null {
  const trimmed = typeof text === 'string' ? text.trim() : '';
  if (trimmed.length === 0) return 'Empty explanation.';
  if (trimmed.length > MAX_EXPLANATION_CHARS) return 'Explanation is too long.';
  const sentences = trimmed.split(/[.!?]+/).filter((s) => s.trim().length > 0).length;
  if (sentences > MAX_SENTENCES) return 'Explanation has too many sentences.';
  if (/[<>#*_`]/.test(trimmed)) return 'Explanation must be plain text.';
  if (isAvailable && NEGATIVE_HINTS.test(trimmed)) return 'Explanation contradicts the status.';
  if (!isAvailable && POSITIVE_HINTS.test(trimmed)) return 'Explanation contradicts the status.';
  return null;
}

function templateFor(input: ExplainInput): string {
  switch (input.reasonCode) {
    case 'AVAILABLE':
      return `${input.roomLabel} is free between ${input.start} and ${input.end}. No existing booking conflicts with your request.`;
    case 'OVERLAP':
      return `${input.roomLabel} already has a booking that overlaps your requested interval from ${input.start} to ${input.end}. Try a different time slot.`;
    case 'BLOCKED':
      return `${input.roomLabel} is blocked and cannot be booked. Choose another room.`;
    case 'INVALID_INTERVAL':
      return `The requested interval from ${input.start} to ${input.end} is not a valid booking window. Adjust the times and try again.`;
    case 'PAST_TIME':
      return `The start time ${input.start} is not after the current time. Pick a later start.`;
    case 'TOO_LONG':
      return `The requested booking from ${input.start} to ${input.end} exceeds the 120-minute limit. Shorten your interval.`;
    case 'INVALID_ROOM':
      return 'The selected room could not be found. Choose a room from the list.';
  }
}

/** Mock adapter — no network, no API keys, deterministic templates. */
export class MockExplainAdapter implements ExplainAdapter {
  constructor(private readonly mode: MockMode = 'normal') {}

  explain(input: ExplainInput): Promise<ExplainOutput> {
    const validationError = validateExplainInput(input);
    if (validationError) return Promise.reject(new Error(validationError));

    switch (this.mode) {
      case 'timeout':
        return new Promise<never>(() => {}); // never settles
      case 'error':
        return Promise.reject(new Error('Mock adapter failure.'));
      case 'bad-output': {
        const contradiction = input.isAvailable
          ? `${input.roomLabel} is not available and cannot be booked.`
          : `${input.roomLabel} is available for your requested interval.`;
        return Promise.resolve({
          explanation: `${contradiction} ${'Padding text to push the output past the length limit. '.repeat(6)}`.trim(),
        });
      }
      case 'normal':
        return Promise.resolve({ explanation: templateFor(input) });
    }
  }
}

export function withTimeout(p: Promise<ExplainOutput>, ms: number): Promise<ExplainOutput> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('Explain request timed out.')), ms);
    p.then(
      (value) => {
        clearTimeout(timer);
        resolve(value);
      },
      (err: unknown) => {
        clearTimeout(timer);
        reject(err instanceof Error ? err : new Error(String(err)));
      }
    );
  });
}

/** True when a response belongs to a superseded request and must be dropped. */
export function isStale(requestId: number, currentId: number): boolean {
  return requestId !== currentId;
}
