import type { Booking, AvailabilityResult } from './types';
import { minutesToLabel } from './utils';

/** Touching endpoints are allowed: [a,b) and [b,c) don't overlap. */
export function overlaps(aStart: number, aEnd: number, bStart: number, bEnd: number): boolean {
  return aStart < bEnd && bStart < aEnd;
}

/** Returns the bookings for a room without mutating the input array. */
export function getRoomBookings(bookings: Booking[], roomId: string): Booking[] {
  return bookings.filter((b) => b.roomId === roomId);
}

export interface IntervalError {
  code: 'INVALID_INTERVAL' | 'PAST_TIME' | 'TOO_LONG';
  reason: string;
}

/**
 * Time-interval validation enforcing AC1 and AC2.
 * Returns an error with a reason code if invalid, or null if the interval passes.
 */
export function validateTimeInterval(
  start: number,
  end: number,
  currentMinutes: number
): IntervalError | null {
  // Reject a non-finite or out-of-range clock before any other check.
  if (!Number.isFinite(currentMinutes) || currentMinutes < 0 || currentMinutes > 1439) {
    return { code: 'INVALID_INTERVAL', reason: 'Invalid current time.' };
  }

  // AC1: valid interval bounds and start after current time
  if (
    !Number.isFinite(start) ||
    !Number.isFinite(end) ||
    start < 0 ||
    end > 1440 ||
    start >= end
  ) {
    return { code: 'INVALID_INTERVAL', reason: 'Interval must have 0 ≤ start < end ≤ 1440.' };
  }
  if (start <= currentMinutes) {
    return {
      code: 'PAST_TIME',
      reason: `Start time must be after the current time (${minutesToLabel(currentMinutes)}).`,
    };
  }

  // AC2: max 120 minutes
  if (end - start > 120) {
    return { code: 'TOO_LONG', reason: `Requested ${end - start} minutes, but the maximum is 120. Please shorten your booking.` };
  }

  return null;
}

/**
 * Core availability check enforcing all acceptance criteria.
 * Does NOT mutate bookings.
 */
export function checkAvailability(
  roomId: string,
  start: number,
  end: number,
  currentMinutes: number,
  rooms: { id: string; blocked: boolean }[],
  bookings: Booking[]
): AvailabilityResult {
  const intervalError = validateTimeInterval(start, end, currentMinutes);
  if (intervalError) {
    return { available: false, reasonCode: intervalError.code, reason: intervalError.reason };
  }

  // AC3: blocked room
  const room = rooms.find((r) => r.id === roomId);
  if (!room) {
    return { available: false, reasonCode: 'INVALID_ROOM', reason: 'Select a valid room.' };
  }
  if (room.blocked) {
    return {
      available: false,
      reasonCode: 'BLOCKED',
      reason: 'This room is currently blocked and cannot be booked.',
    };
  }

  // AC4: no overlap with existing bookings (touching allowed)
  const roomBookings = getRoomBookings(bookings, roomId);
  const conflict = roomBookings.find((b) => overlaps(start, end, b.start, b.end));
  if (conflict) {
    return {
      available: false,
      reasonCode: 'OVERLAP',
      reason: `Overlaps "${conflict.title}" (${minutesToLabel(conflict.start)}–${minutesToLabel(conflict.end)}).`,
    };
  }

  return { available: true, reasonCode: 'AVAILABLE' };
}
