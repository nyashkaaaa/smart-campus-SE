import { describe, expect, it } from 'vitest';
import { checkAvailability, getRoomBookings } from './availability';
import { minutesToLabel } from './utils';
import type { AvailabilityResult, Booking } from './types';

const CURRENT_MINUTES = 540;
const ROOM_ID = 'r1';

interface Fixture {
  rooms: { id: string; blocked: boolean }[];
  bookings: Booking[];
}

function makeFixture(): Fixture {
  return {
    rooms: [{ id: 'r1', blocked: false }],
    bookings: [
      { id: 'b1', roomId: 'r1', title: 'Sample', start: 600, end: 660 },
    ],
  };
}

/**
 * Asserts an unavailable result with a non-empty reason whose content
 * matches the AC that should have rejected it. The keyword check catches
 * implementations that reject for the wrong cause (e.g. a 121-minute request
 * rejected by the bounds branch instead of the duration branch), which a
 * bare "reason is a string" assertion cannot detect.
 */
function expectUnavailable(result: AvailabilityResult, reasonHint: string): void {
  expect(result.available).toBe(false);
  if (result.available) throw new Error('expected unavailable');
  expect(typeof result.reason).toBe('string');
  expect(result.reason.length).toBeGreaterThan(0);
  expect(result.reason.toLowerCase()).toContain(reasonHint.toLowerCase());
}

describe('checkAvailability', () => {
  describe('AC4: no overlap with existing bookings (touching allowed)', () => {
    it('T01 AC4: touching after is available', () => {
      const { rooms, bookings } = makeFixture();
      const result = checkAvailability(ROOM_ID, 660, 720, CURRENT_MINUTES, rooms, bookings);
      expect(result.available).toBe(true);
    });

    it('T08 AC4: touching before is available', () => {
      const { rooms, bookings } = makeFixture();
      const result = checkAvailability(ROOM_ID, 570, 600, CURRENT_MINUTES, rooms, bookings);
      expect(result.available).toBe(true);
    });

    it('T09 AC4: straddling the existing booking end is unavailable', () => {
      const { rooms, bookings } = makeFixture();
      const before = JSON.stringify(bookings);
      const result = checkAvailability(ROOM_ID, 630, 690, CURRENT_MINUTES, rooms, bookings);
      expectUnavailable(result, 'overlap');
      // AC5: bookings must not change even on a rejection path.
      expect(JSON.stringify(bookings)).toBe(before);
    });

    it('T10 AC4: overlapping start (straddles whole booking) is unavailable', () => {
      const { rooms, bookings } = makeFixture();
      const result = checkAvailability(ROOM_ID, 570, 690, CURRENT_MINUTES, rooms, bookings);
      expectUnavailable(result, 'overlap');
    });

    it('T11 AC4: fully inside existing booking is unavailable', () => {
      const { rooms, bookings } = makeFixture();
      const result = checkAvailability(ROOM_ID, 615, 645, CURRENT_MINUTES, rooms, bookings);
      expectUnavailable(result, 'overlap');
    });

    it('T12 AC4: identical interval is unavailable', () => {
      const { rooms, bookings } = makeFixture();
      const result = checkAvailability(ROOM_ID, 600, 660, CURRENT_MINUTES, rooms, bookings);
      expectUnavailable(result, 'overlap');
    });

    it('T14 AC4: empty bookings is available', () => {
      const { rooms } = makeFixture();
      const result = checkAvailability(ROOM_ID, 630, 690, CURRENT_MINUTES, rooms, []);
      expect(result.available).toBe(true);
    });
  });

  describe('AC1: start after current time, 0 <= start < end <= 1440', () => {
    it('T02 AC1: start equals current time is unavailable', () => {
      const { rooms, bookings } = makeFixture();
      const result = checkAvailability(ROOM_ID, 540, 570, CURRENT_MINUTES, rooms, bookings);
      expectUnavailable(result, 'current time');
    });

    it('T03 AC1: start equals end is unavailable', () => {
      const { rooms, bookings } = makeFixture();
      const result = checkAvailability(ROOM_ID, 720, 720, CURRENT_MINUTES, rooms, bookings);
      expectUnavailable(result, '1440');
    });

    it('T04 AC1: start after end is unavailable', () => {
      const { rooms, bookings } = makeFixture();
      const result = checkAvailability(ROOM_ID, 750, 720, CURRENT_MINUTES, rooms, bookings);
      expectUnavailable(result, '1440');
    });

    it('T05 AC1: end beyond 1440 is unavailable', () => {
      const { rooms, bookings } = makeFixture();
      const result = checkAvailability(ROOM_ID, 1380, 1441, CURRENT_MINUTES, rooms, bookings);
      expectUnavailable(result, '1440');
    });

    it('T16 AC1 (lowest valid start): 541-600 is available', () => {
      const { rooms, bookings } = makeFixture();
      const result = checkAvailability(ROOM_ID, 541, 600, CURRENT_MINUTES, rooms, bookings);
      expect(result.available).toBe(true);
    });

    it('T17 AC1 (end exactly 1440 allowed): 1320-1440 is available', () => {
      const { rooms, bookings } = makeFixture();
      const result = checkAvailability(ROOM_ID, 1320, 1440, CURRENT_MINUTES, rooms, bookings);
      expect(result.available).toBe(true);
    });

          it('T18 AC1 (R1): invalid current time (NaN) is unavailable', () => {
      const { rooms, bookings } = makeFixture();
      const result = checkAvailability(ROOM_ID, 541, 600, Number.NaN, rooms, bookings);
      expect(result.available).toBe(false);
    });
  });





  describe('AC2: duration at most 120 minutes', () => {
    it('T06 AC2: exactly 120 minutes is available', () => {
      const { rooms, bookings } = makeFixture();
      const result = checkAvailability(ROOM_ID, 720, 840, CURRENT_MINUTES, rooms, bookings);
      expect(result.available).toBe(true);
    });

    it('T07 AC2: 121 minutes is unavailable', () => {
      const { rooms, bookings } = makeFixture();
      const result = checkAvailability(ROOM_ID, 720, 841, CURRENT_MINUTES, rooms, bookings);
      expectUnavailable(result, '120');
    });
  });

  describe('AC3: blocked room is always unavailable', () => {
    it('T13 AC3: blocked room is unavailable', () => {
      const { bookings } = makeFixture();
      const result = checkAvailability(
        ROOM_ID,
        660,
        720,
        CURRENT_MINUTES,
        [{ id: 'r1', blocked: true }],
        bookings
      );
      expectUnavailable(result, 'blocked');
    });
  });

  describe('AC5: result type and booking data unchanged', () => {
    it('T15 AC5: available result and bookings unchanged before and after', () => {
      const { rooms, bookings } = makeFixture();
      const before = JSON.stringify(bookings);
      const result = checkAvailability(ROOM_ID, 660, 720, CURRENT_MINUTES, rooms, bookings);
      expect(result.available).toBe(true);
      expect(JSON.stringify(bookings)).toBe(before);
    });
  });
});
describe('getRoomBookings', () => {
  it('returns only the bookings of the given room and does not mutate the input array', () => {
    const bookings: Booking[] = [
      { id: 'b1', roomId: 'r1', title: 'A', start: 600, end: 660 },
      { id: 'b2', roomId: 'r2', title: 'B', start: 700, end: 760 },
      { id: 'b3', roomId: 'r1', title: 'C', start: 720, end: 780 },
    ];
    const before = JSON.stringify(bookings);
    const roomBookings = getRoomBookings(bookings, 'r1');
    expect(roomBookings.map((b) => b.id)).toEqual(['b1', 'b3']);
    expect(JSON.stringify(bookings)).toBe(before);
  });
});

describe('minutesToLabel', () => {
  it('formats the end of the day as midnight', () => {
    expect(minutesToLabel(1440)).toBe('12:00 AM');
  });
});
// Issue #2: regression tests for the duration limit (0 / 120 / 121 minutes)
describe('Issue #2: duration regression (AC2, AC6)', () => {
  it('R01: 0-minute request is rejected', () => {
    const { rooms, bookings } = makeFixture();
    const result = checkAvailability(ROOM_ID, 720, 720, CURRENT_MINUTES, rooms, bookings);
    expect(result.available).toBe(false);
    if (result.available) throw new Error('expected unavailable');
    expect(result.reasonCode).toBe('INVALID_INTERVAL');
  });

  it('R02: 120-minute request is accepted', () => {
    const { rooms, bookings } = makeFixture();
    const result = checkAvailability(ROOM_ID, 720, 840, CURRENT_MINUTES, rooms, bookings);
    expect(result.available).toBe(true);
  });

  it('R03: 121-minute request is rejected with the duration message', () => {
    const { rooms, bookings } = makeFixture();
    const before = JSON.stringify(bookings);
    const result = checkAvailability(ROOM_ID, 720, 841, CURRENT_MINUTES, rooms, bookings);
    expect(result.available).toBe(false);
    if (result.available) throw new Error('expected unavailable');
    expect(result.reasonCode).toBe('TOO_LONG');
    // the message must name the 120-minute limit as a separate number
    // (not e.g. "1200") and talk about minutes
    expect(result.reason).toMatch(/\b120\b/);
    expect(result.reason.toLowerCase()).toContain('minutes');
    // bookings must stay unchanged (AC5)
    expect(JSON.stringify(bookings)).toBe(before);
  });
});