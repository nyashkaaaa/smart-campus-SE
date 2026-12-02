export interface Booking {
  id: string;
  roomId: string;
  start: number; // minutes since midnight (0–1440)
  end: number; // minutes since midnight
  title: string;
}

export interface Room {
  id: string;
  name: string;
  building: string;
  capacity: number;
  blocked: boolean;
}

export type ReasonCode =
  | 'AVAILABLE'
  | 'OVERLAP'
  | 'BLOCKED'
  | 'INVALID_INTERVAL'
  | 'PAST_TIME'
  | 'TOO_LONG'
  | 'INVALID_ROOM';

export const REASON_CODES = [
  'AVAILABLE',
  'OVERLAP',
  'BLOCKED',
  'INVALID_INTERVAL',
  'PAST_TIME',
  'TOO_LONG',
  'INVALID_ROOM',
] as const;

export type AvailabilityResult =
  | { available: true; reasonCode: 'AVAILABLE' }
  | { available: false; reasonCode: ReasonCode; reason: string };
