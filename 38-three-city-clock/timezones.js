// Time zones: the offset is taken from Intl for the very day, so summer time is right too
export const WORK_HOURS = [9 * 60, 18 * 60], LENGTH = 60, STEP = 30, LATEST = 24 * 60 - STEP;

export const CITIES = {
  tashkent: { tz: 'Asia/Tashkent', uz: 'Toshkent', en: 'Tashkent' },
  tokyo: { tz: 'Asia/Tokyo', uz: 'Tokio', en: 'Tokyo' },
  dubai: { tz: 'Asia/Dubai', uz: 'Dubay', en: 'Dubai' },
  istanbul: { tz: 'Europe/Istanbul', uz: 'Istanbul', en: 'Istanbul' },
  berlin: { tz: 'Europe/Berlin', uz: 'Berlin', en: 'Berlin' },
  london: { tz: 'Europe/London', uz: 'London', en: 'London' },
  newYork: { tz: 'America/New_York', uz: 'Nyu-York', en: 'New York' },
  seoul: { tz: 'Asia/Seoul', uz: 'Seul', en: 'Seoul' },
  singapore: { tz: 'Asia/Singapore', uz: 'Singapur', en: 'Singapore' },
};
export const HOME = 'tashkent', TRIO = ['tashkent', 'tokyo', 'dubai'];
export const EXTRA_CITIES = Object.keys(CITIES).filter((k) => !TRIO.includes(k));

const F = {};
const format = (tz) => (F[tz] ??= new Intl.DateTimeFormat('en-US', {
  timeZone: tz, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit',
  hour: '2-digit', minute: '2-digit', second: '2-digit',
}));
// difference of the zone from UTC at this moment, in minutes
export function shift(tz, utc) {
  const q = {};
  for (const p of format(tz).formatToParts(utc)) q[p.type] = +p.value;
  return Math.round((Date.UTC(q.year, q.month - 1, q.day, q.hour % 24, q.minute, q.second) - utc) / 60000);
}
// UTC moment from a local date (YYYY-MM-DD) and minutes
export function toUtc(meetingDate, minutes, tz) {
  const [y, m, d] = meetingDate.split('-').map(Number), wall = Date.UTC(y, m - 1, d) + minutes * 60000;
  let u = wall - shift(tz, wall) * 60000;
  u = wall - shift(tz, u) * 60000;
  return u;
}
export function local(tz, utc) {
  const s = shift(tz, utc), d = new Date(utc + s * 60000);
  return { shift: s, minutes: d.getUTCHours() * 60 + d.getUTCMinutes(), meetingDate: d.toISOString().slice(0, 10), weekday: d.getUTCDay() };
}
export const isWorkday = (h) => h > 0 && h < 6;
// does a one-hour meeting fit completely into the work hours
export function fits(tz, utc) {
  const m = local(tz, utc);
  return isWorkday(m.weekday) && m.minutes >= WORK_HOURS[0] && m.minutes + LENGTH <= WORK_HOURS[1];
}
export const clock = (minutes) => `${String(Math.floor(minutes / 60)).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`;
export const utcLabel = (s) => {
  const a = Math.abs(s), m = a % 60;
  return `UTC${s < 0 ? '−' : '+'}${Math.floor(a / 60)}${m ? ':' + String(m).padStart(2, '0') : ''}`;
};

// Full result for the chosen date and cities
function fittingTimes(meetingDate, ids) {
  const head = [], tz = ids.map((i) => CITIES[i].tz);
  for (let d = 0; d <= LATEST; d += STEP) {
    const u = toUtc(meetingDate, d, CITIES[HOME].tz);
    if (tz.every((z) => fits(z, u))) head.push(d);
  }
  return head;
}
const addDays = (meetingDate, n) => new Date(Date.parse(meetingDate) + n * 864e5).toISOString().slice(0, 10);
// when there is no shared time: the first day it appears after a change of summer time, null when there is none within a year
export function nearestDay(meetingDate, ids) {
  for (let n = 7; n <= 371; n += 7) {   // offsets change only with the season, and the weekday stays the same
    if (!fittingTimes(addDays(meetingDate, n), ids).length) continue;
    for (let i = n - 6; i <= n; i++) if (fittingTimes(addDays(meetingDate, i), ids).length) return addDays(meetingDate, i);
  }
  return null;
}
let stash = { k: '' };
export function compute(meetingDate, ids) {
  const k = meetingDate + '|' + ids.join();
  if (stash.k === k) return stash;
  const head = fittingTimes(meetingDate, ids);
  // unbroken intervals: [first start, last start]
  const interval = [];
  for (const d of head) {
    const o = interval.at(-1);
    if (o && d - o[1] === STEP) o[1] = d; else interval.push([d, d]);
  }
  stash = { k, head, interval, weekend: !isWorkday(local(CITIES[HOME].tz, toUtc(meetingDate, 720, CITIES[HOME].tz)).weekday) };
  return stash;
}
// State of every city at the chosen start time
export function rows(meetingDate, minutes, ids) {
  const u = toUtc(meetingDate, minutes, CITIES[HOME].tz);
  return ids.map((id) => {
    const m = local(CITIES[id].tz, u), gap = Math.round((Date.parse(m.meetingDate) - Date.parse(meetingDate)) / 864e5);
    return { id, ...m, day: gap, fit: fits(CITIES[id].tz, u), dayOff: !isWorkday(m.weekday) };
  });
}
// work hours of a city on the axis of the home city, in minutes [start, end]
export function workParts(meetingDate, id) {
  const q = [], base = toUtc(meetingDate, 0, CITIES[HOME].tz), t0 = Date.parse(meetingDate);
  for (const d of [-1, 0, 1]) {
    const s = new Date(t0 + d * 864e5).toISOString().slice(0, 10);
    if (!isWorkday(new Date(t0 + d * 864e5).getUTCDay())) continue;
    const a = Math.max(0, (toUtc(s, WORK_HOURS[0], CITIES[id].tz) - base) / 60000);
    const b = Math.min(1440, (toUtc(s, WORK_HOURS[1], CITIES[id].tz) - base) / 60000);
    if (b > a) q.push([a, b]);
  }
  return q;
}
export function nextWorkday(now = Date.now()) {
  for (let i = 1; ; i++) {
    const m = local(CITIES[HOME].tz, now + i * 864e5);
    if (isWorkday(m.weekday)) return m.meetingDate;
  }
}

// ---------- iCalendar (RFC 5545) ----------
const zulu = (t) => new Date(t).toISOString().replace(/[-:]|\.\d{3}/g, '');
const escapeText = (s) => s.replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');
// a line is never longer than 75 octets and is never cut inside a multi-byte character
function foldLine(line) {
  const E = new TextEncoder(), q = [];
  let s = '', n = 0;
  for (const b of line) {
    const l = E.encode(b).length;
    if (n + l > 75) { q.push(s); s = ' '; n = 1; }
    s += b; n += l;
  }
  return [...q, s].join('\r\n');
}
export function icsText({ meetingDate, minutes, ids, lang = 'en', now = Date.now(), uid }) {
  const u = toUtc(meetingDate, minutes, CITIES[HOME].tz), en = lang === 'en';
  const heading = ids.map((i) => CITIES[i][lang]), Q = rows(meetingDate, minutes, ids);
  const note = Q.map((q, i) => {
    const day = q.day ? ` (${q.meetingDate})` : '';
    return `${heading[i]}: ${clock(q.minutes)}–${clock((q.minutes + LENGTH) % 1440)}${day}${q.fit ? '' : en ? ' (outside work hours)' : ' (ish vaqtidan tashqari)'}`;
  }).join('\n');
  return [
    'BEGIN:VCALENDAR', 'VERSION:2.0', `PRODID:-//Three-city clock//Meeting//${lang.toUpperCase()}`, 'CALSCALE:GREGORIAN',
    'BEGIN:VEVENT', `UID:${uid || (globalThis.crypto?.randomUUID?.() ?? zulu(now) + '-' + Math.random().toString(36).slice(2))}@three-city-clock`,
    `DTSTAMP:${zulu(now)}`, `DTSTART:${zulu(u)}`, `DTEND:${zulu(u + LENGTH * 60000)}`,
    `SUMMARY:${escapeText((en ? 'Team meeting: ' : 'Jamoa uchrashuvi: ') + heading.join(', '))}`, `DESCRIPTION:${escapeText(note)}`,
    'STATUS:CONFIRMED', 'TRANSP:OPAQUE', 'END:VEVENT', 'END:VCALENDAR',
  ].map(foldLine).join('\r\n') + '\r\n';
}
