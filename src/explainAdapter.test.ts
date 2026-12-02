import { describe, expect, it, vi, afterEach } from 'vitest';
import {
  FALLBACK_EXPLANATION,
  MockExplainAdapter,
  isStale,
  validateExplainInput,
  validateExplanation,
  withTimeout,
} from './explainAdapter';
import type { ExplainInput } from './explainAdapter';

const VALID_INPUT: ExplainInput = {
  roomLabel: 'Room 101',
  start: '09:00',
  end: '10:00',
  isAvailable: true,
  reasonCode: 'AVAILABLE',
};

describe('validateExplainInput', () => {
  it('accepts a valid input', () => {
    expect(validateExplainInput(VALID_INPUT)).toBeNull();
  });

  it('rejects an empty room label', () => {
    expect(validateExplainInput({ ...VALID_INPUT, roomLabel: '  ' })).toMatch(/room label/i);
  });

  it('rejects a room label longer than 50 characters', () => {
    expect(validateExplainInput({ ...VALID_INPUT, roomLabel: 'x'.repeat(51) })).toMatch(
      /room label/i
    );
  });

  it('rejects a malformed start time', () => {
    expect(validateExplainInput({ ...VALID_INPUT, start: '25:00' })).toMatch(/HH:MM/i);
    expect(validateExplainInput({ ...VALID_INPUT, start: '11:5' })).toMatch(/HH:MM/i);
  });

  it('rejects a malformed end time', () => {
    expect(validateExplainInput({ ...VALID_INPUT, end: '9:00' })).toMatch(/HH:MM/i);
  });

  it('rejects an unknown reason code', () => {
    const bad = { ...VALID_INPUT, reasonCode: 'NOT_A_CODE' as unknown as ExplainInput['reasonCode'] };
    expect(validateExplainInput(bad)).toMatch(/reason code/i);
  });
});

describe('validateExplanation', () => {
  it('accepts clean text matching the status', () => {
    expect(validateExplanation('Room 101 is free at that time.', true)).toBeNull();
    expect(validateExplanation('Room 101 is booked at that time.', false)).toBeNull();
  });

  it('rejects more than 2 sentences', () => {
    expect(
      validateExplanation('One. Two. Three.', true)
    ).toMatch(/sentence/i);
  });

  it('rejects more than 300 characters', () => {
    expect(validateExplanation('a'.repeat(301), true)).toMatch(/long/i);
  });

  it('rejects markup characters', () => {
    expect(validateExplanation('<b>bold</b>', true)).toMatch(/plain text/i);
  });

  it('rejects contradictions of an available status', () => {
    expect(validateExplanation('Room 101 is not available.', true)).toMatch(/contradict/i);
  });

  it('rejects contradictions of an unavailable status', () => {
    expect(validateExplanation('Room 101 is available.', false)).toMatch(/contradict/i);
  });
});

describe('MockExplainAdapter (normal mode)', () => {
  it('returns a template containing the checked room and times, and passes output validation', async () => {
    const adapter = new MockExplainAdapter('normal');
    const output = await adapter.explain(VALID_INPUT);
    expect(output.explanation).toContain('Room 101');
    expect(output.explanation).toContain('09:00');
    expect(output.explanation).toContain('10:00');
    expect(validateExplanation(output.explanation, true)).toBeNull();
  });

  it('rejects invalid input before generating', async () => {
    const adapter = new MockExplainAdapter('normal');
    await expect(
      adapter.explain({ ...VALID_INPUT, roomLabel: '' })
    ).rejects.toMatchObject({ message: expect.stringMatching(/room label/i) });
  });
});

describe('MockExplainAdapter (mock modes)', () => {
  it('error mode rejects', async () => {
    const adapter = new MockExplainAdapter('error');
    await expect(adapter.explain(VALID_INPUT)).rejects.toThrow(/failure/i);
  });

  it('bad-output mode returns text that fails output validation for both statuses', async () => {
    const adapter = new MockExplainAdapter('bad-output');
    const available = await adapter.explain(VALID_INPUT);
    expect(validateExplanation(available.explanation, true)).not.toBeNull();

    const unavailable = await adapter.explain({ ...VALID_INPUT, isAvailable: false, reasonCode: 'BLOCKED' });
    expect(validateExplanation(unavailable.explanation, false)).not.toBeNull();
  });

  it('timeout mode never settles', async () => {
    const adapter = new MockExplainAdapter('timeout');
    let settled = false;
    adapter.explain(VALID_INPUT).then(
      () => {
        settled = true;
      },
      () => {
        settled = true;
      }
    );
    await new Promise((r) => setTimeout(r, 20));
    expect(settled).toBe(false);
  });
});

describe('withTimeout', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it('resolves a fast promise', async () => {
    const result = await withTimeout(Promise.resolve({ explanation: 'ok' }), 1000);
    expect(result.explanation).toBe('ok');
  });

  it('rejects when the deadline passes first', async () => {
    vi.useFakeTimers();
    const never = new Promise<never>(() => {});
    const p = withTimeout(never, 20);
    const assertion = expect(p).rejects.toThrow(/timed out/i);
    vi.advanceTimersByTime(25);
    await assertion;
  });
});

describe('isStale', () => {
  it('false when the ids match (response is current)', () => {
    expect(isStale(3, 3)).toBe(false);
  });

  it('true when the ids differ (response is superseded)', () => {
    expect(isStale(2, 3)).toBe(true);
    expect(isStale(4, 3)).toBe(true);
  });
});

describe('FALLBACK_EXPLANATION', () => {
  it('passes output validation for both statuses', () => {
    expect(validateExplanation(FALLBACK_EXPLANATION, true)).toBeNull();
    expect(validateExplanation(FALLBACK_EXPLANATION, false)).toBeNull();
  });
});
