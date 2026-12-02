# AGENTS.md

## Project
Smart Campus room availability checker (React + TypeScript + Vite + Tailwind).
Fictional rooms and bookings, fixed current time. Availability decision only.

## Structure
- src/utils.ts: time helpers (minutesToLabel, labelToMinutes, timeInputToMinutes, minutesToTimeInput)
- src/availability.ts: booking rules (overlaps, getRoomBookings, validateTimeInterval, checkAvailability)
- src/data.ts: fictional fixtures (SAMPLE_ROOMS, SAMPLE_BOOKINGS)
- src/App.tsx: main page UI and state
- src/components/Timeline.tsx: timeline view of bookings
- src/components/RoomCard.tsx: room selection card
- src/utils.test.ts: Vitest regression tests

## Acceptance criteria (must be preserved)
- AC1: reject start >= end, end > 1440, start <= current time; end = 1440 allowed
- AC2: reject duration > 120 min; exactly 120 allowed
- AC3: reject a blocked room
- AC4: reject overlaps (start < b.end && b.start < end); touching endpoints allowed
- AC5: return Available / Unavailable; never mutate booking data
- AC6: clear validation feedback on desktop and narrow/mobile screens

## Forbidden scope changes
- No backend, database, login, API, payments or booking creation.
- No new dependencies or new features.
- Do not change UI appearance, fixture data, error messages or currentMinutes.
- No secrets, API keys, credentials or environment variables.
- The agent must not deploy, publish or host the app. Publishing is done only by the human owner.

## Engineering rules
- Prefer pure functions and minimal changes; one refactoring at a time.
- Use at most 2 patterns, each with a written justification; zero is acceptable.
- Do not delete or weaken existing test assertions.
- Run `npx vitest run`, `npm run lint`, `npm run typecheck` and `npm run build` and confirm all pass before declaring a task accepted.
- Show the diff and wait for explicit human approval before applying or merging any change.

## Commands
- Tests: npx vitest run
- Lint: npm run lint
- Type check: npm run typecheck
- Build: npm run build

## Reporting
After every change, list changed files, explain the rationale and show real test output.
Never claim tests passed without terminal output.