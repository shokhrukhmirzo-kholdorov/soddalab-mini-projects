// Tracking data (sample) and the state of the visitor
import { STATION_TITLE, STATION_V, pathU, SWAP, TOTAL } from './script.js';
import { ease } from '../shared/utils.js';

const minute = (s) => { const [a, b] = s.split(':'); return a * 60 + +b; };

// every code has only the stations that were recorded; the last one is the present status
export const PARCEL = {
  'UZ-0048': ['08:15', '10:20', '13:45', '14:36'].map(minute),
  'UZ-0125': ['09:30', '11:05'].map(minute),
  'UZ-0310': ['07:50', '09:35', '12:58'].map(minute),
  'UZ-0207': ['15:10'].map(minute),
};
export const PRIMARY = 'UZ-0048';
const two = (n) => String(Math.floor(n)).padStart(2, '0');
export const clockText = (m) => `${two(m / 60)}:${two(m % 60)}`;

// typed text -> { code } or { error: 'empty' | 'error' (wrong form) | 'absent' (not found), code }
export function readCode(s) {
  const q = s.toUpperCase().replace(/[\s\-‐‑‒–—−_.\u200b-\u200d\u2060\ufeff]/g, '');
  if (!q) return { error: 'empty' };
  const m = /^UZ(\d{4})$/.exec(q);
  if (!m) return { error: 'error' };
  const code = 'UZ-' + m[1];
  return PARCEL[code] ? { code } : { error: 'absent', code };
}

export function buildState(B) {
  const H = { code: null, stage: PRIMARY, receivedSet: new Set(), accepted: 0, acceptedK: 0, receipt: 3, waited: 0, queue: -1, receivedAt: 0 };
  const demoCodeOf = () => (B.v >= 2 && B.v < SWAP ? PRIMARY : null);

  // a visitor stepped in: takes over the parcel of the demo
  H.touch = () => {
    if (!B.manual) {
      H.code = demoCodeOf(); H.receivedSet.clear(); H.accepted = 0;
      if (B.v > 28.3 && H.code) H.receivedSet.add(H.code);
    }
    B.touch();
  };
  H.active = () => (B.manual ? H.code : demoCodeOf());
  H.record = () => { const k = H.active(); return k ? PARCEL[k] : []; };
  H.confirmed = () => (B.manual ? !!H.code && H.receivedSet.has(H.code) : B.v > 28.4 && B.v < SWAP);
  H.canReceive = () => H.record().length === 4 && B.v >= 25.9 && B.v < 28.6 && !H.confirmed();

  H.insert = (text) => {
    H.touch();
    const r = readCode(text); if (r.error) return r;
    H.queue = -1;
    const other = r.code !== H.code;
    H.code = r.code; H.receivedSet.delete(r.code); H.accepted = 0;
    if (B.v < 4.25) B.proceed('code');
    else if (B.v > 28.3) B.present(TOTAL);
    else if (other) B.present(3.7);
    return r;
  };
  H.other = () => {
    H.touch(); H.code = null; H.accepted = 0; H.queue = -1;
    if (B.v > 28.3) B.present(TOTAL); else B.present(.4);
  };
  H.station = (j) => {
    H.touch(); if (j >= H.record().length) return false;
    // the scene still shows the previous parcel: the record waits in the queue until the new one opens
    if (H.stage !== H.code) { H.queue = j; return true; }
    const n = STATION_TITLE[j];
    H.accepted = j === 0 && B.v > 7 && B.v < 28.3 ? 1 : 0;
    if (B.waiting === n) B.proceed(n); else B.present(STATION_V[j]);
    return true;
  };
  H.received = () => {
    if (!H.canReceive()) return false;
    H.touch(); H.receivedSet.add(H.code); H.receivedAt = performance.now(); B.proceed('received');
    return true;
  };
  H.returnIt = () => {
    if (!H.confirmed() || performance.now() - H.receivedAt < 700) return false;   // a double press must not cancel the receipt
    H.touch(); H.receivedSet.delete(H.code); B.present(27);
    return true;
  };

  // every frame: the stage of the way, the clock and the share of the drop-off point view
  H.update = (v, dt) => {
    if (B.manual) {
      if (B.waiting === 'code' && H.code) B.proceed('code');
      if (B.waiting === 'received' && H.confirmed()) { H.waited += dt; if (H.waited > 1.6) B.proceed('received'); } else H.waited = 0;
      if (v < 4.4 && H.code) H.stage = H.code;
      if (H.queue >= 0 && H.stage === H.code && !B.isMoving()) { const j = H.queue; H.queue = -1; H.station(j); }
    } else { H.stage = PRIMARY; H.accepted = 0; H.queue = -1; }
    const T = PARCEL[H.stage], end = B.manual ? T.length - 1 : 3;
    H.receipt = !dt || v < 7 ? end : H.receipt + Math.max(-dt * 3, Math.min(dt * 1.2, end - H.receipt));
    H.acceptedK += ((H.accepted ? 1 : 0) - H.acceptedK) * (dt ? 1 - Math.exp(-dt * 3.2) : 1);
    const u = Math.min(pathU(v), H.receipt), i = Math.min(T.length - 1, Math.floor(u)), present = T[i + 1] !== undefined;
    return {
      u, clock: T[i] + (present ? (T[i + 1] - T[i]) * (u - i) : 0),
      accepted: H.acceptedK * ease(8, 8.8, v) * (1 - ease(9.25, 10, v)),
    };
  };
  return H;
}
