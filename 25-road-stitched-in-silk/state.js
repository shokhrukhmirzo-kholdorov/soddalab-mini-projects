// State of the viewer: filter, plan, days, book. Values move smoothly, and so do the changes to the demo and back.
import { ease } from '../shared/utils.js';
import { PLACES, PLACE, distanceKm } from './geo.js';
import { route, along, THREAD_N } from './needle.js';
import { freshState, demo, demoUI, demoLength, IX } from './demo.js';
import { CAMERA, screenKind, smallScreen, fitPlan } from './camera.js';

const near = (a, b, q) => a < b ? Math.min(b, a + q) : Math.max(b, a - q), OX = (THREAD_N - 1) * 3;
// the needle passes over the raised models: x, z, radius, height
const DOMES = PLACES.flatMap((j, i) => j.id === 'charvak' ? [[j.x + .39, j.z - 1.5, 1.6, 1.7, i]] : [[j.x, j.z, j.r, { khiva: 1.5, bukhara: 1.1, samarkand: .58, aydarkul: .18, ustyurt: .44 }[j.id], i]]);
const heightOver = (x, z, h) => DOMES.reduce((m, [a, b, r, y, i]) => Math.max(m, y * h[i] * ease(1.35, .85, Math.hypot(x - a, z - b) / r)), 0);
export function buildState(B, calm, say) {
  const D = freshState(), T = freshState(), Z = freshState(), day = Object.fromEntries(PLACES.map((j) => [j.id, j.day]));
  const U = { unrolled: false, filter: null, plan: [], book: false };
  let w = 0, time = 0, yl = route([]), L = 0, Lm = 0, relay = 1, from = null, closeUp = null, cursorAt = null, dragged = null;
  const H = { U, Z, day, still: false, get w() { return w; }, get ui() { return B.manual ? { ...U, pressed: null } : demoUI(B.v); } };

  function takeOver() {   // from the demo to manual: the current view is kept exactly
    if (B.manual) { B.touch(); return; }
    const d = demoUI(B.v); Object.assign(U, { unrolled: d.unrolled, filter: d.filter, plan: [...d.plan], book: d.book });
    for (const k in Z) if (typeof Z[k] === 'number') T[k] = Z[k]; else T[k].set(Z[k]);
    yl = route(['khiva', 'charvak']); L = demoLength(B.v); Lm = yl.stopLengths[Math.max(0, U.plan.length - 1)]; relay = 1; w = 1; closeUp = null; cursorAt = null; B.touch();
  }
  // event time that matches the state of the viewer: if nothing is touched, the demo goes on from here
  const matchingTime = () => !U.unrolled ? .7 : U.book ? 32 : U.plan.length > 1 ? 27 : U.plan.length ? (U.filter === 'nature' ? 20 : 14.9) : U.filter ? 9 : 4.35;
  const settle = () => { H.still = false; B.goTo(matchingTime()); }, startRelay = () => { from = T.pt.slice(); relay = 0; };
  function setPlan(fresh) {
    const old = U.plan, isPrefix = (a, b) => a.every((x, i) => x === b[i]); if (old.length === fresh.length && isPrefix(old, fresh)) return; U.plan = fresh;
    if (old.length <= fresh.length && isPrefix(old, fresh)) {   // stitched on at the end
      if (old.length && (L > route(old).length + .02 || relay < 1)) startRelay(); if (!old.length) L = 0; yl = route(fresh); Lm = yl.length;
    } else if (isPrefix(fresh, old)) Lm = yl.stopLengths[Math.max(0, fresh.length - 1)] ?? 0;   // the last one is unpicked
    else { startRelay(); yl = route(fresh); L = Lm = yl.length; }                                  // the thread lifts and is laid down again
  }
  const A = H.action = {
    takeOver,
    unroll() { takeOver(); if (U.unrolled) return; U.unrolled = true; say('mapUnrolled'); settle(); },
    filter(f) {
      takeOver(); U.unrolled = true; U.book = false; U.filter = U.filter === f ? null : f;
      closeUp = U.filter && !calm ? { id: f === 'history' ? 'khiva' : 'charvak', t: time + (T.unroll < .9 ? 6 : 3.6) } : null; say(U.filter ? 'f-' + f : 'f-none'); settle();
    },
    add(id, place = U.plan.length) { takeOver(); if (!U.unrolled || U.plan.includes(id)) return; const r = [...U.plan]; r.splice(place, 0, id); setPlan(r); closeUp = !calm && !U.book ? { id, t: time + 2.4 } : null; say('+' + id); settle(); },
    remove(id) { takeOver(); if (!U.plan.includes(id)) return; setPlan(U.plan.filter((x) => x !== id)); if (!U.plan.length) U.book = false; closeUp = null; say('-' + id); settle(); },
    toggle(id) { takeOver(); if (U.plan.includes(id)) A.remove(id); else A.add(id); },
    order(r) { setPlan(r); closeUp = null; say('order'); settle(); },
    moveBy(id, d) { takeOver(); const r = [...U.plan], i = r.indexOf(id), k = i + d; if (i < 0 || k < 0 || k >= r.length) return; [r[i], r[k]] = [r[k], r[i]]; A.order(r); },
    swapStops(a, b) {   // dragged from end to end, the whole order is reversed; otherwise the two stops swap places
      takeOver(); const r = [...U.plan], i = r.indexOf(a), k = r.indexOf(b); if (i < 0 || k < 0 || i === k) return;
      if (i + k === r.length - 1 && i * k === 0) r.reverse(); else [r[i], r[k]] = [r[k], r[i]]; A.order(r);
    },
    reverse() { takeOver(); if (U.plan.length > 1) A.order([...U.plan].reverse()); },
    day(id) { takeOver(); day[id] = day[id] % 4 + 1; },
    book() { takeOver(); if (!U.plan.length) return; U.book = !U.book; closeUp = null; say(U.book ? 'book' : 'map'); settle(); },
    restart() { takeOver(); setPlan([]); Object.assign(U, { unrolled: false, filter: null, book: false }); closeUp = null; for (const j of PLACES) day[j.id] = j.day; say('foldedAway'); settle(); },
    cursor(p) { cursorAt = p; },
    hold(id) { if (id) takeOver(); dragged = id; },
  };
  H.tally = () => { const r = H.ui.plan; let km = 0, k = 0; r.forEach((id, i) => { k += day[id]; if (i) km += distanceKm(PLACE[r[i - 1]], PLACE[id]); }); return { km: Math.round(km), day: k }; };

  function stepModels(dt, folding) {
    const standing = folding && (L > .01 || T.h.some((x) => x > .02) || T.bookK > .02 || T.pin.some((x) => x > .02)), opened = T.unroll > .97;   // first the models sink, then the cloth folds
    T.unroll = near(T.unroll, folding ? (standing ? T.unroll : 0) : 1, dt / 2.9); T.bookK = near(T.bookK, U.book ? 1 : 0, dt / 2.3);
    PLACES.forEach((j, i) => {
      const n = U.plan.indexOf(j.id), k = opened && !folding && (n >= 0 || U.filter === j.kind) ? 1 : 0, big = j.id === 'khiva' || j.id === 'charvak';
      T.h[i] = near(T.h[i], k, dt / (k ? (big ? 2.6 : 1.6) : .9)); T.pin[i] = near(T.pin[i], n >= 0 && opened && L >= (yl.stopLengths[n] ?? 0) - .03 ? 1 : 0, dt / .9);
    });
    return opened;
  }
  function stepThread(dt, opened) {
    if (opened || Lm < L) L = near(L, Lm, dt * (2.4 + Math.abs(Lm - L) * .8)); relay = Math.min(1, relay + dt / 1.15); along(yl, L, T.pt); const P = T.pt;
    if (relay < 1) { const m = ease(0, 1, relay), lift = Math.sin(m * Math.PI); for (let i = 0; i < THREAD_N; i++) for (let k = 0; k < 3; k++) { const q = i * 3 + k; P[q] = from[q] + (P[q] - from[q]) * m + (k === 1 ? lift * (.45 + .1 * Math.sin(i * .15)) : 0); } }
    if (dragged && U.plan.length > 1) {
      for (let i = 0; i < THREAD_N; i++) P[i * 3 + 1] += .1 * Math.sin(i / THREAD_N * Math.PI) * (1 + .4 * Math.sin(i * .2));
      if (U.plan[0] === dragged) for (let i = 0; i < THREAD_N >> 1; i++) for (let k = 0; k < 3; k++) { const a = i * 3 + k, b = (THREAD_N - 1 - i) * 3 + k, t = P[a]; P[a] = P[b]; P[b] = t; }   // held by its first end
    }
    return L < Lm - .01;
  }
  function pickView(folding) {
    const K = CAMERA[screenKind()].K, nature = U.plan.some((x) => PLACE[x].kind === 'nature');
    if (folding) return T.unroll > .05 ? K.unrolling : K.folded;
    if (T.unroll < .8) return K.unrolling;
    if (U.book) return K.book;
    if (closeUp) return K[closeUp.id];
    if (smallScreen()) return fitPlan(U.plan, U.filter) || K.map;
    return U.filter === 'history' && !nature ? K.history : K.map;
  }
  function step(dt, wave) {   // the state of the viewer one frame forward
    const folding = !U.unrolled, opened = stepModels(dt, folding), stitching = stepThread(dt, opened), I = T.needle, ex = T.pt[OX], ez = T.pt[OX + 2], present = U.plan.length, e = 1 - Math.exp(-dt * 7); let n;
    if (folding) n = [.55, T.unroll > .02 ? 4.5 : 1.02, .62, 0]; else if (T.unroll < .9) n = [1, 4.6, 0, 0]; else if (U.book || T.bookK > .02) n = [-2.6, .07, 5.45, 1];
    else if (stitching) n = [ex + .05, .1 + Math.abs(Math.sin(L * 5.2)) * .34, ez, 0]; else if (cursorAt) n = [cursorAt[0], (dragged ? .3 : .42) + heightOver(cursorAt[0], cursorAt[1], T.h), cursorAt[1], 0]; else n = present ? [ex + .5, .5, ez + .25, 0] : [-1.2, .8, 1.6, 0];
    n[1] += .035 * wave(9, .5) * (1 - n[3]); for (let i = 0; i < 4; i++) I[i] += (n[i] - I[i]) * (stitching && i !== 1 ? Math.min(1, e * 2.4) : e);
    T.tail = near(T.tail, present && !U.book && T.bookK < .02 && !folding && (stitching || cursorAt || dragged || present === 1) ? 1 : 0, dt * 2.2); T.present = present || L > .01 || T.tail > .01 ? 1 : 0; T.green = near(T.green, folding && T.unroll < .02 ? 1 : 0, dt * 1.6);
    T.shine[0] += ((U.book ? .62 : .55) - T.shine[0]) * e * .4; T.shine[1] = (time / 2.6 % 1) * 1.3 - .15; T.shine[2] = near(T.shine[2], present > 1 && !stitching ? 1 : 0, dt * 1.5); T.sparks = near(T.sparks, stitching || (dragged && T.tail > .5) ? 1 : 0, dt * 3);
    if (closeUp && time > closeUp.t) closeUp = null;
    const K = pickView(folding);
    const ke = 1 - Math.exp(-dt * (calm ? 1.2 : 2.3)); for (let i = 0; i < 7; i++) T.shot[i] += (K[i] - T.shot[i]) * ke;
    H.still = !stitching && relay >= 1 && Math.abs(K[3] - T.shot[3]) < .3 && !closeUp && (folding ? T.unroll < .01 : T.unroll > .99) && T.bookK === (U.book ? 1 : 0);
  }
  H.update = (v, dt, clock, wave, live) => {
    time = clock; demo(v, D, wave, calm); if (!live) w = 0; else if (B.manual) { w = 1; step(dt, wave); } else w = Math.max(0, w - dt / 1.8);
    const m = ease(0, 1, w); for (const k in Z) { if (typeof Z[k] === 'number') Z[k] = D[k] + (T[k] - D[k]) * m; else for (let i = 0; i < Z[k].length; i++) Z[k][i] = D[k][i] + (T[k][i] - D[k][i]) * m; }
    if (m > 0 && m < 1 && !(D.present && T.present)) { Z.present = D.present || T.present; Z.pt.set(T.present ? T.pt : D.pt); } return Z;
  };
  H.snapshot = () => ({ ...U, L, Lm, relay, closeUp: closeUp?.id || null, h: Object.fromEntries(PLACES.map((j) => [j.id, +Z.h[IX[j.id]].toFixed(3)])) });
  return H;
}
