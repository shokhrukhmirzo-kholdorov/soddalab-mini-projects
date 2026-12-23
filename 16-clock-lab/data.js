// Sample bookings: 3 arms, 6 days, 16 hours a day. The counts come from this table.
import { mulberry32 } from '../shared/utils.js';
import { COUNT, CLOCK0 } from './measures.js';

export const EQUIPMENT = [
  { title: ['Robot qo‘li', 'Robot arm'], work: ['Ko‘tarish va joylash', 'Pick and place'], room: 204, color: 0xe8650e, css: '#e8650e' },
  { title: ['Payvand qo‘li', 'Welding arm'], work: ['Nuqtali payvand', 'Spot welding'], room: 206, color: 0x1f62b4, css: '#1f62b4' },
  { title: ['Bo‘yoq qo‘li', 'Painting arm'], work: ['Purkab bo‘yash', 'Spray painting'], room: 208, color: 0xd9a514, css: '#d9a514' },
];
export const DAY = [
  ['Dushanba', 'Monday', 'Du', 'Mon'], ['Seshanba', 'Tuesday', 'Se', 'Tue'], ['Chorshanba', 'Wednesday', 'Chor', 'Wed'],
  ['Payshanba', 'Thursday', 'Pay', 'Thu'], ['Juma', 'Friday', 'Ju', 'Fri'], ['Shanba', 'Saturday', 'Sha', 'Sat'],
];
export const DATE0 = 11, MONTH = ['yanvar', 'January'], YEAR = 2027;      // 11 January 2027, a Monday
export const SAMPLE = { j: 0, day: 2, a: 3, b: 4 };                  // demo: Wednesday, 10:00, then 11:00
export const FIRST_DAY = 1;                                           // the dial shows this day until one is chosen

const CHART = EQUIPMENT.map((_, j) => DAY.map((_, d) => {
  const a = Array(COUNT).fill(0);
  if (j === SAMPLE.j && d === SAMPLE.day) { for (const k of [1, 5, 7, 9, 12, 14]) a[k] = 1; return a; }
  const r = mulberry32(620 + j * 31 + d * 7), dense = [.38, .5, .4, .55, .45, .25][d];
  return a.map(() => (r() < dense ? 1 : 0));
}));
export const chart = (j, d) => CHART[j][d];

// the next free hour after k; if there is none until the end of the day, the closest one before it
export function nextFree(busy, k) {
  for (let i = k + 1; i < COUNT; i++) if (!busy[i]) return i;
  for (let i = k - 1; i >= 0; i--) if (!busy[i]) return i;
  return -1;
}
// the hour another student takes at the moment of confirming (one a day, with a free hour after it)
export function rival(j, d) {
  if (j === SAMPLE.j && d === SAMPLE.day) return SAMPLE.a;
  const b = chart(j, d), candidate = [];
  for (let k = 1; k < COUNT - 1; k++) if (!b[k] && nextFree(b, k) > k) candidate.push(k);
  return candidate.length ? candidate[(j * 5 + d * 3) % candidate.length] : -1;
}
const two = (n) => String(n).padStart(2, '0');
export const clockText = (k) => `${two(CLOCK0 + k)}:00`;
export const interval = (k) => `${clockText(k)}–${clockText(k + 1)}`;
