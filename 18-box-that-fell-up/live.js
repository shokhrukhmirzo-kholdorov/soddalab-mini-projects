// Live mode: actions of the visitor change the model, the box and the camera follow smoothly
import * as THREE from 'three';
import { ease, lerp } from '../shared/utils.js';
import { Model, START, address, mod4 } from './model.js';
import { boxInCell, cellFront } from './warehouse.js';
import { facingPoint, boxAppearance, assemblingCamera, descent, returning, AIR, SCREEN } from './shots.js';
import { freshH, C02, C04 } from './film.js';

const V = THREE.Vector3, QUARTER = Math.PI / 2, CALM = 25, SOFT = matchMedia('(prefers-reduced-motion: reduce)').matches;
const NOR = { A: [0, 1], B: [-1, 0], C: [1, 0], D: [0, -1] };
const tp = new V(), tl = new V(), nn = new V(), hv = new V(), aq = new THREE.Quaternion(), eu = new THREE.Euler();
const spring = (x, v, m, w, dt) => { const a = (m - x) * w * w - 2 * w * v; v += a * dt; return [x + v * dt, v]; };

export class Live {
  constructor() {
    this.H = freshH(); this.M = this.H.M = new Model(); this.phase = 'cell'; this.clock = 0; this.wasTouched = 0; this.f = this.fM = 0; this.facing = 'box'; this.vp = new V(); this.vk = new V(); this.vl = new V(); this.ray = null; this.above = -1; this.queue = null; this.card = false; this.arcT = 0; this.cubeM = { turn: -.62, bend: -.3 }; this.tried = false; this.homeward = false; this.message = 'grabIt'; this.ready = false; this.later = -1; this.bringOut = false;
  }
  // taken over from the demo: everything goes on from where it stands
  take(F, clock) {
    const H = this.H; this.M = H.M = F.M.duplicate(); for (const k of ['p', 'q', 'cam', 'target']) H[k].copy(F[k]); H.th = F.th; this.turnSpeed = 0; this.f = F.f <= 0 ? 0 : F.f >= 1 ? 1 : .5 - Math.sin(Math.asin(1 - 2 * F.f) / 3); this.fM = F.message === 'assembled' || F.card || F.phase === 'goBack' ? 1 : F.f > .5 && F.message !== 'undone' ? 1 : 0; H.sk.copy(F.sk); Object.assign(this.cubeM, F.cube); Object.assign(H.cube, F.cube);
    this.vp.set(0, 0, 0); this.vk.set(0, 0, 0); this.vl.set(0, 0, 0); this.phase = F.phase; this.u = F.u; this.bp = H.p.clone(); this.bq = H.q.clone(); this.wasTouched = this.clock = clock; this.homeward = false; this.queue = null; this.above = -1; this.message = F.message === 'turningNow' ? 'letGo' : F.message; this.card = F.card; this.tried = this.M.k !== 0 || F.message === 'taken'; this.refusedT = this.greenT = -9; this.later = -1; this.bringOut = F.phase === 'air' && this.fromMouth(this.M.place) < .45; this.dust = F.dust && { ...F.dust, clock: clock - F.dust.age }; this.waves = null;
    if (F.phase === 'fall') { this.targetK = C04; const w = this.u; this.phase = 'fall'; this.uB = w; } else if (F.phase === 'goBack') { this.targetK = this.M.place; this.fromK = -1; this.s0 = F.sk.clone(); this.u = this.uB = 0; }
    this.facing = this.M.byHand ? (F.message === 'taken' || F.message === 'tryIt' ? 'center' : this.gravitySide()) : 'box'; this.ready = true;
  }
  touch() { this.wasTouched = this.clock; this.homeward = false; }
  fromMouth(i) { cellFront(i, 0, this.H.th, 0, this.H.cube, tl, nn); return tp.copy(this.H.p).sub(tl).dot(nn); }   // how far the box is outside the mouth of the cell
  isBusy() { return this.later >= 0 || this.phase === 'fall' || this.phase === 'goBack' || this.phase === 'trial'; }
  inCube() { return this.fM > .5 || this.f > .12; }
  gravitySide() { return mod4(this.M.k) % 2 ? 'top' : 'low'; }
  side(y) { const [x, z] = NOR[y], a = -this.M.k * QUARTER, nx = Math.round(x * Math.cos(a) - z * Math.sin(a)), ny = Math.round(x * Math.sin(a) + z * Math.cos(a)); return nx > 0 ? 'left' : nx < 0 ? 'right' : ny > 0 ? 'low' : 'top'; }
  say(x) { this.message = x; }
  // ---------- actions ----------
  grab(ray) {   // dragging begins
    this.touch(); if (this.inCube() || this.isBusy()) return false; this.lift(); this.phase = 'manual'; this.ray = ray; if (this.facing === 'box') this.facing = 'center'; this.zoneT = this.clock + .5; if (!this.tried) this.say('tryIt'); return true;
  }
  lift() { if (this.M.grab()) { this.raiseDust(this.M.place, 0); this.bringOut = true; } }   // it leaves the cell in a straight line first
  drag(ray, zone) { if (this.phase !== 'manual') return; this.touch(); this.ray = ray; if (zone && zone !== this.facing && this.clock - this.zoneT > .38) { this.facing = this.facing !== 'center' && zone !== 'center' ? 'center' : zone; this.zoneT = this.clock; } }
  putting() {   // the finger let go
    this.touch(); if (this.phase !== 'manual') return; const i = this.above; this.ray = null; this.above = -1; this.phase = 'air'; if (i >= 0) this.drop(i, false);
  }
  drop(i, flying = true) {
    const t = this.M.check(i); this.latestCell = i;
    if (t === 'old') return this.returnIt(); if (this.bringOut) { this.phase = 'air'; this.later = i; return; }
    if (t === 'ok') return this.fall(i);
    if (flying) { this.phase = 'trial'; this.targetK = i; this.u = 0; this.uB = 0; this.bp = this.H.p.clone(); this.bq = this.H.q.clone(); return; }
    this.refused(i, t);
  }
  refused(i, t) {
    this.phase = 'air'; this.refusedK = i; this.refusedT = this.clock; this.refusedKind = t;
    if (t === 'gravity') { this.say('gravity'); return; }
    this.tried = true; this.waves = { i, clock: this.clock }; this.raiseDust(i, .55); cellFront(i, 0, this.H.th, 0, this.H.cube, tp, nn); this.vp.copy(nn).multiplyScalar(SOFT ? 3 : SCREEN.upright ? 5 : 7.5); this.shake = 1; this.say(t === 'closed' ? 'closed' : this.hint() >= 0 ? 'takenY' : 'taken');
  }
  fall(i) { this.phase = 'fall'; this.targetK = i; this.u = this.uB = 0; this.bp = this.H.p.clone(); this.bq = this.H.q.clone(); this.facing = this.gravitySide(); this.say('falling'); }
  returnIt() { if (!this.M.byHand || this.phase === 'fall' || this.phase === 'goBack') return; this.touch(); this.later = -1; this.bringOut = false; this.goBackBegin(-1, this.M.place); this.say('returned'); }
  goBackBegin(cameFrom, goesTo) { this.phase = 'goBack'; this.fromK = cameFrom; this.targetK = goesTo; this.u = this.uB = 0; this.bp = this.H.p.clone(); this.bq = this.H.q.clone(); this.s0 = this.H.sk.clone(); this.facing = 'box'; }
  toCell(i) {   // from the keyboard or a button of the map
    this.touch(); if (this.isBusy()) return; if (this.inCube()) { if (i === this.M.place) { if (this.f > .95) this.openCard(); } else { this.cubeFace(i >> 4); this.say('inCube'); } return; }
    if (!this.M.byHand) { if (i === this.M.place) { this.lift(); this.phase = 'air'; this.facing = 'center'; this.say(!this.tried ? 'tryIt' : this.hint(true) >= 0 ? 'letGo' : 'inAir'); return; } this.lift(); this.phase = 'air'; }
    this.facing = this.side(address(i)[0]); this.drop(i, true);
  }
  turn(d) { this.touch(); if (this.isBusy() || this.inCube()) return; this.M.turn(d); this.facing = this.M.byHand ? this.gravitySide() : 'center'; this.say(this.M.byHand ? (this.hint(true) >= 0 ? 'letGo' : 'inAir') : 'turned'); }
  cubeFace(y) {   // the requested face of the cube turns to the camera the short way
    const b = [-.62, -.95, -.40, .70][y], T = 2 * Math.PI; this.cubeM.turn = b + T * Math.round((this.H.cube.turn - b) / T); this.cubeM.bend = y === 0 ? -.75 : -.3;
  }
  foldCube() {
    this.touch(); if (this.isBusy()) return; if (this.fM > .5) { this.fM = 0; this.card = false; this.say(this.M.latest() ? 'placed' : 'grabIt'); return; }
    if (this.M.byHand) { this.returnIt(); this.queue = 'cube'; return; } this.fM = 1; this.facing = 'box'; this.cubeFace(this.M.place >> 4); this.say('assembled');
  }
  openCard() { this.touch(); this.card = !this.card; this.arcT = this.clock; this.say(this.card ? 'history' : 'assembled'); }
  undo() { this.touch(); if (this.isBusy() || this.M.byHand) return; const j = this.M.undo(); if (!j) return; this.card = false; this.goBackBegin(j.goesTo, j.cameFrom); this.say('undone'); }
  turnCube(dx, dy) { this.touch(); this.cubeM.turn += dx; this.cubeM.bend = Math.min(.9, Math.max(-1.1, this.cubeM.bend + dy)); }
  raiseDust(i, m) { this.dust = { p: cellFront(i, m - .05, this.H.th, 0, this.H.cube, new V(), nn), n: nn.clone(), clock: this.clock, g: mod4(this.M.k) % 2 ? 1 : -1 }; }
  hint(wanted = false) {   // a free cell on the side of gravity: C-04, or if it is taken, the one closest to the view
    const M = this.M; if (!M.byHand || !wanted && this.message !== 'letGo' && mod4(M.k) === 0) return -1; if (M.check(C04) === 'ok') return C04;
    const placeKey = M.place + '|' + M.k; if (placeKey !== this.hintK) {
      this.hintK = placeKey; this.hintI = -1; let most = 1e9; for (let i = 0; i < 64; i++) if (M.check(i) === 'ok') { cellFront(i, 0, -M.k * QUARTER, 0, this.H.cube, tl); const d = (tl.y > 0 ? Math.hypot(tl.x - .8, tl.z + .8) : Math.hypot(tl.x - .3, tl.z + 1.6)); if (d < most) { most = d; this.hintI = i; } }
    } return this.hintI;
  }
  // ---------- every frame ----------
  cellTop(ray) {   // the face a ray hits: [cell, point]
    const a = -this.H.th, c = Math.cos(a), s = Math.sin(a), o = [ray.origin.x * c - ray.origin.y * s, ray.origin.x * s + ray.origin.y * c, ray.origin.z], d = [ray.direction.x * c - ray.direction.y * s, ray.direction.x * s + ray.direction.y * c, ray.direction.z]; let t = 1e9, y = 0;
    [[1, -3], [0, 3], [0, -3], [1, 3]].forEach(([k, R], i) => { const q = (R - o[k]) / d[k]; if (q > .05 && q < t) { t = q; y = i; } }); if (t > 40) return null; const p = o.map((x, i) => x + d[i] * t);
    const u = y === 0 || y === 3 ? p[0] : y === 1 ? p[2] : -p[2], v = y === 0 ? -p[2] : y === 3 ? p[2] : p[1], inside = Math.abs(u) < 2 && Math.abs(v) < 2; return { i: inside ? y * 16 + Math.floor(2 - v) * 4 + Math.floor(u + 2) : -1, t };
  }
  update(clock, dt) {
    const H = this.H, M = H.M = this.M; this.clock = clock; dt = Math.min(dt, .05);
    if (!this.homeward && clock - this.wasTouched > CALM && this.phase !== 'manual') this.homeward = true; if (this.homeward) this.homewardStep();
    // gravity and folding
    [H.th, this.turnSpeed] = spring(H.th, this.turnSpeed || 0, -M.k * QUARTER, SOFT ? 2.6 : 3.6, dt); if (Math.abs(H.th + M.k * QUARTER) < 2e-4 && Math.abs(this.turnSpeed) < 1e-3) { H.th = -M.k * QUARTER; this.turnSpeed = 0; }
    this.f += Math.sign(this.fM - this.f) * Math.min(Math.abs(this.fM - this.f), dt / (SOFT ? 4.6 : 2.7)); H.f = this.f * this.f * (3 - 2 * this.f); const e6 = 1 - Math.exp(-dt * 6); H.cube.turn += (this.cubeM.turn - H.cube.turn) * e6; H.cube.bend += (this.cubeM.bend - H.cube.bend) * e6;
    // box
    H.trail = null; const g = mod4(M.k) % 2 ? 1 : -1;
    if (this.phase === 'cell') { boxInCell(M.place, M.lying, H.th, H.f, H.cube, H.p, H.q, H.sk); }
    else if (this.phase === 'manual' || this.phase === 'air') {
      H.sk.setScalar(1); hv.copy(AIR); if (SCREEN.upright) hv.x += { left: -1.1, right: 1.1 }[this.facing] || 0;   // on a narrow screen the box waits next to the wall in view, inside the frame
      tp.copy(hv); if (this.phase === 'air' && this.refusedT > clock - 1.1) { cellFront(this.refusedK, SCREEN.upright ? 1.8 : 2.3, H.th, 0, H.cube, tp); tp.lerp(hv, .25); } this.above = -1;
      if (this.phase === 'manual' && this.ray) { const k = this.cellTop(this.ray); if (k) { this.above = k.i; const o = this.ray.origin, d = this.ray.direction; let t = Math.max(2.1, k.t - 1.35); tp.copy(o).addScaledVector(d, Math.min(t, 7.5)); const L = 2.05; tp.set(Math.min(L, Math.max(-L, tp.x)), Math.min(L, Math.max(-L, tp.y)), Math.min(2.4, Math.max(-2.2, tp.z))); if (k.i >= 0 && 'taken closed'.includes(M.check(k.i))) { cellFront(k.i, 0, H.th, 0, H.cube, tl, nn); tp.addScaledVector(nn, .28 + (SOFT ? 0 : .035 * Math.sin(clock * 31))); } } }
      if (this.above >= 0) { tl.copy(H.target).sub(H.cam).normalize(); nn.set(0, 1, 0).addScaledVector(tl, -tl.y).normalize(); tp.addScaledVector(nn, -.62); }   // the box stays below the target cell and does not cover it
      if (this.bringOut) { if (this.fromMouth(M.place) > .45) { this.bringOut = false; if (this.later >= 0) { const i = this.later; this.later = -1; this.drop(i); } } this.fromMouth(M.place); tp.copy(tl).addScaledVector(nn, 1.3); }
      tp.y += this.bringOut ? 0 : .05 * Math.sin(clock * 1.9); const w = this.phase === 'manual' ? 11 : 4.6; for (const o of ['x', 'y', 'z']) [H.p[o], this.vp[o]] = spring(H.p[o], this.vp[o], tp[o], w, dt);
      this.shake = (this.shake || 0) * Math.exp(-dt * 1.5); eu.set(.14 - this.vp.y * .05 + .05 * Math.sin(clock * 1.4) + this.shake * .5, (H.cam.x > .5 ? .55 : -.55) + .06 * Math.sin(clock * 1.1), -this.vp.x * .055 + .05 * Math.sin(clock * 1.7) + this.shake * .8); if (!this.bringOut) H.q.slerp(aq.setFromEuler(eu), 1 - Math.exp(-dt * 4.5));
    } else {
      const uz = { fall: 1.9, goBack: this.inCube() ? 1.7 : 1.35, trial: .95 }[this.phase]; this.u = Math.min(1, this.u + dt / uz); const u = this.u;
      if (this.phase === 'fall') { H.sk.setScalar(1); const k = descent(H.p, H.q, this.bp, this.bq, this.targetK, u, H.th, 0, H.cube); H.trail = { k, flank: new V(0, g, 0) }; if (this.uB > 0) { H.p.lerpVectors(this.bp, H.p, ease(this.uB, Math.min(1, this.uB + .35), u)); H.q.slerpQuaternions(this.bq, H.q.clone(), ease(this.uB, Math.min(1, this.uB + .35), u)); } if (u >= 1) { M.arrange(this.targetK, 60 + clock); this.phase = 'cell'; this.greenT = clock; this.say('placed'); this.facing = 'box'; } }
      else if (this.phase === 'goBack') { returning(H.p, H.q, H.sk, this.bp, this.bq, this.s0, this.fromK, this.targetK, M.lying, u, H.th, H.f, H.cube); if (u >= 1) { M.returnIt(); this.phase = 'cell'; if (this.queue === 'cube') { this.queue = null; this.foldCube(); } } }
      else { cellFront(this.targetK, .95, H.th, 0, H.cube, tp); H.p.lerpVectors(this.bp, tp, u * u * (3 - 2 * u)); H.sk.setScalar(1); if (u >= 1) this.refused(this.targetK, M.check(this.targetK)); }
    }
    this.marks(H, M, clock); this.moveCamera(H, dt); return H;
  }
  marks(H, M, clock) {
    const s = (o, i, k, dt = .14) => { if (i >= 0 && i !== o.i && k > 0) { o.i = i; o.k = 0; } const m = i < 0 ? 0 : k; o.k += (m - o.k) * dt; if (o.k < .004) o.k = 0; }, kind = this.above >= 0 ? M.check(this.above) : null, refused = clock - (this.refusedT ?? -9) < 2.6 ? this.refusedK : -1, refusedB = refused >= 0 && this.refusedKind !== 'gravity';
    const room = this.f < .02;
    s(H.red, kind === 'taken' || kind === 'closed' ? this.above : refusedB ? refused : -1, 1); s(H.yellow, kind === 'gravity' ? this.above : !refusedB ? refused : -1, 1);
    const hint = room ? this.hint() : -1, fallK = this.phase === 'fall' ? this.targetK : -1; s(H.green, fallK >= 0 ? fallK : kind === 'ok' ? this.above : clock - (this.greenT ?? -9) < 3 && !M.byHand ? M.place : hint, 1);
    const j = M.latest(); s(H.old, M.byHand ? M.place : this.card && j ? j.cameFrom : -1, 1); s(H.fresh, this.card ? M.place : -1, 1);
    if (j) { H.arc.cameFrom = j.cameFrom; H.arc.goesTo = j.goesTo; } H.arc.k = j && this.card ? H.fresh.k : 0; H.arc.u = ease(0, 1.1, clock - this.arcT); H.card = this.card;
    const T = this.waves; H.waves = T && clock - T.clock < 2 ? { i: T.i, age: clock - T.clock } : null; const c = this.dust; H.dust = c && clock - c.clock < 2.6 ? { ...c, age: clock - c.clock } : null;
    H.cursor = null; H.mark = this.card && this.f > .95; const X = (i, t) => ({ i, kind: t });
    H.chip = !room ? null : this.above >= 0 && kind !== 'old' ? X(this.above, kind) : refused >= 0 ? X(refused, this.refusedKind) : this.phase === 'fall' ? X(this.targetK, 'fall') : this.phase === 'cell' ? X(M.place, M.latest() ? 'fresh' : 'yellow') : M.byHand ? (hint >= 0 ? X(hint, 'ok') : !this.tried ? X(C02, 'destination') : null) : null;
    H.message = this.message; H.phase = this.phase; H.taken = this.isBusy(); H.inCube = this.inCube(); H.foldedUp = this.fM > .5;
  }
  moveCamera(H, dt) {
    const M = this.M; if (this.facing === 'box' && (this.phase === 'cell' || this.phase === 'goBack')) { boxAppearance(this.phase === 'goBack' ? this.targetK : M.place, -M.k * QUARTER, tp, tl, 0); } else facingPoint(this.facing === 'box' ? 'center' : this.facing, tp, tl);
    if (this.H.f > 0) { assemblingCamera(H.f, tp, tl); }
    const w = (SOFT ? 1.8 : 2.9) + H.f * 2; for (const o of ['x', 'y', 'z']) { [H.cam[o], this.vk[o]] = spring(H.cam[o], this.vk[o], tp[o], w, dt); [H.target[o], this.vl[o]] = spring(H.target[o], this.vl[o], tl[o], w * 1.1, dt); }
    this.camGap = H.cam.distanceTo(tp) + H.target.distanceTo(tl);
  }
  homewardStep() {   // 25 s without a touch: everything returns to its starting state in plain sight
    if (this.isBusy()) return; const M = this.M; this.card = false; if (M.byHand) { this.goBackBegin(-1, M.place); return; }
    const j = M.latest(); if (j) { M.undo(); this.goBackBegin(j.goesTo, j.cameFrom); this.say('undone'); return; } if (this.fM > 0) { this.fM = 0; return; } if (this.f > 0) return; this.facing = 'box'; const n = 4 * Math.round(M.k / 4); if (M.k !== n) { if (Math.abs(this.H.th + M.k * QUARTER) < .03) M.turn(Math.sign(n - M.k)); return; }
    this.tried = false; this.say('grabIt');
  }
  isHome() { return this.homeward && this.phase === 'cell' && this.M.place === START && !this.M.lying && mod4(this.M.k) === 0 && this.f === 0 && Math.abs(this.H.th + this.M.k * QUARTER) < 1e-3 && this.camGap < .02; }
}
