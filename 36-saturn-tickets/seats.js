// Table of seats: the place of every seat of the plan in the 3D hall (a single source)
import { STEP } from './armchair.js';
import { ROW, COLUMN } from './data.js';

export const Z0 = -5.5, R0 = 6, RQ = 1.25, LIFT = .32;       // center of the arc, radius of the first row, row spacing, rise
export const SIDE = ROW.map((_, i) => 4 + i * 2);
export function houseSeat(q, arc) { const r = R0 + q * RQ, a = arc / r; return { x: Math.sin(a) * r, y: q * LIFT, z: Z0 + Math.cos(a) * r, a, r }; }   // a: turn around y
export const SEATS = [];
for (let q = 0; q < ROW.length; q++) for (let j = 0; j < COLUMN; j++) SEATS.push({ q, j, ...houseSeat(q, (j - (COLUMN - 1) / 2) * STEP), opened: true });
for (let q = 0; q < ROW.length; q++) for (let j = 0; j < SIDE[q]; j++) for (const t of [-1, 1]) SEATS.push({ q, j, ...houseSeat(q, t * (3.62 + j * STEP)), opened: false });
