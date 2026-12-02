import type { Room, Booking } from './types';

export const SAMPLE_ROOMS: Room[] = [
  { id: 'r1', name: 'Thorne 101', building: 'Thorne Hall', capacity: 30, blocked: false },
  { id: 'r2', name: 'Thorne 102', building: 'Thorne Hall', capacity: 20, blocked: false },
  { id: 'r3', name: 'Hale 201', building: 'Hale Center', capacity: 50, blocked: false },
  { id: 'r4', name: 'Hale 202', building: 'Hale Center', capacity: 12, blocked: true },
  { id: 'r5', name: 'Mercer Studio', building: 'Mercer Wing', capacity: 8, blocked: false },
];

export const SAMPLE_BOOKINGS: Booking[] = [
  { id: 'b1', roomId: 'r1', start: 540, end: 600, title: 'Intro to Algorithms' },   // 9:00–10:00
  { id: 'b2', roomId: 'r1', start: 720, end: 810, title: 'Faculty Sync' },          // 12:00–13:30
  { id: 'b3', roomId: 'r2', start: 600, end: 660, title: 'Design Seminar' },        // 10:00–11:00
  { id: 'b4', roomId: 'r3', start: 480, end: 540, title: 'Morning Lecture' },       // 8:00–9:00
  { id: 'b5', roomId: 'r3', start: 900, end: 960, title: 'Guest Talk' },            // 15:00–16:00
  { id: 'b6', roomId: 'r5', start: 840, end: 900, title: 'Rehearsal' },             // 14:00–15:00
];
