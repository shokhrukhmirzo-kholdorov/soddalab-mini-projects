// The story: its state comes from the demo time, or from real choices once a visitor steps in
import * as THREE from 'three';
import { buildControls } from './controls.js';
import { search, LESSON } from './catalog.js';
import { ISLAND, HOME, PLATFORM, SOCKET, ease, lerp } from './place.js';
import { angleTo } from './pose.js';
import { DROP } from './cable.js';

const V = THREE.Vector3;
export const TOTAL = 37,
  IDS = Object.keys(ISLAND);
export const GATE = [
  { t: 4, title: 'seek' },
  { t: 15, title: 'found' },
  { t: 21, title: 'select' },
  { t: 34.7, title: 'goBack' },
];
const WRITE = [
  [9.9, 'S'],
  [10.3, 'Se'],
  [10.7, 'Ser'],
  [15.25, 'Serv'],
  [15.6, 'Servo'],
];
export const filmText = (v) => {
  if (v > 35.6) return '';
  let m = '';
  for (const [t, x] of WRITE) if (v >= t) m = x;
  return m;
};
export const filmAngle = (v) => 90 + 75 * Math.sin((v - 30.4) * 1.45) * ease(30.4, 31.2, v) * (1 - ease(33.9, 34.6, v));

// ---------- target of a throw: where it lands and how long it flies ----------
export function target(id) {
  const o = ISLAND[id],
    a = Math.atan2(o.p.x - HOME.x, o.p.z - HOME.z),
    L = Math.hypot(o.p.x - HOME.x, o.p.z - HOME.z),
    yaw = angleTo(o.p.x, o.p.z),
    d = new V(Math.sin(a), 0, Math.cos(a));
  if (id === 'servo') return { id, pt: o.p, T: 1.25, hit: SOCKET.clone(), yaw, d, kind: 'hookUp' };
  if (id === 'spool')
    return {
      id,
      pt: o.p,
      T: 1.3,
      hit: o.p
        .clone()
        .addScaledVector(d, -0.8)
        .setY(o.p.y + PLATFORM + 0.3),
      yaw,
      d,
      kind: 'match',
    }; // it reaches the island, but there is no socket
  return {
    id,
    pt: o.p,
    T: 1.3,
    hit: HOME.clone()
      .addScaledVector(d, Math.min(8.4, L * 0.72))
      .setY(Math.min(1.6, o.p.y * 0.5)),
    yaw,
    d,
    kind: 'tooFar',
  }; // the cable is not long enough
}
const N0 = target('servo');
export const ADD = 3.65; // until the cable is back and the magnifier is open again

// v: story time; X: {id, u, w} a wrong throw or an unplugging
export function state(vv, X, H = { servo: { p: new V(), q: new THREE.Quaternion(), o: 1 } }) {
  const v = vv >= 36 ? vv - TOTAL : vv,
    n = X ? target(X.id) : N0;
  H.v = X ? 15 : v;
  H.n = n;
  H.T = n.T;
  H.targetYaw = n.yaw;
  H.x = X || null;
  H.u = X ? X.u : v > 15 ? v - 16.2 : -9;
  H.w = X ? Math.max(-1, X.w) : -1;
  if (H.w < 0) H.w = -1;
  const goAway = ease(-0.5, 0.75, H.u),
    goBack = H.w > 0 ? 1 - ease(2.2, 3.5, H.w) : 1;
  H.magnifier = ease(4.5, 6.6, H.v) * (1 - goAway * goBack);
  H.kL = ease(8.7, 10.3, H.v) * (1 - ease(-0.5, 1.1, H.u) * (H.w > 0 ? 1 - ease(2.1, 3.5, H.w) : 1));
  H.kO = ease(-0.5, 1.1, H.u) * (H.w > 0 ? 1 - ease(2.1, 3.5, H.w) : 1);
  H.b = H.v - 21;
  H.curtain = vv > 34 ? ease(35.0, 35.95, vv) * (1 - ease(36.05, 36.95, vv)) : 0;
  H.pv = ease(35.0, 37, vv);
  H.linked = !X && v > 16.2 + DROP + n.T;
  return H;
}

export class Stream {
  constructor(lang) {
    this.lang = lang;
    this.B = buildControls({ total: TOTAL, gate: GATE, calm: 28 });
    this.text = '';
    this.own = null;
    this.choice = null;
    this.X = null;
    this.message = null;
    this.pane = 'searching';
    this.lesson = null;
    this.degree = 0;
    this.atHome = 0;
    this.servoAngle = null;
    this.jumpT = 9;
    this.fast = 0;
    this.isOpen = this.later = this.backward = false;
    this.writeT = 0;
  }
  get v() {
    return this.B.v;
  }
  touch() {
    if (!this.B.manual) {
      this.own = this.text;
    }
    this.B.touch();
  }
  // ---------- actions of the visitor ----------
  searching() {
    this.touch();
    this.isOpen = true;
    this.pane = 'searching';
    this.lesson = null;
    if (this.v < 4.05) {
      this.B.proceed('seek');
    } else if (this.v > 28.9) {
      this.returning();
      this.later = true;
    } else if (this.v > 21.05) {
      // the visitor changed their mind while the bridge was being built: the path and the cable fold back
      this.own = this.text = '';
      this.choice = null;
      this.backward = true;
      this.B.goTo(12);
    }
  }
  write(m) {
    this.touch();
    this.isOpen = true;
    this.own = this.text = m;
    this.choice = null;
    this.message = null;
    this.writeT = 0.4;
    if (this.v < 4.05) this.B.proceed('seek');
    if (this.v < 10.6 && m) this.fast = 10.6;
  }
  select(id) {
    if ((this.v > 21.05 && !this.later && !this.backward) || !ISLAND[id]) return false;
    this.touch();
    this.message = null;
    this.choice = id;
    this.pane = 'searching';
    this.lesson = null;
    if (this.v < 4.05) this.B.proceed('seek');
    if (this.v < 14.95 || this.backward) this.fast = 15;
    return true;
  }
  returning() {
    this.touch();
    this.own = this.text = '';
    this.choice = null;
    this.servoAngle = null;
    if (this.v > 28.9 && this.v < 35) this.B.goTo(35);
  }
  goHome() {
    this.touch();
    this.choice = null;
    this.message = null;
    this.pane = 'home';
    this.lesson = null;
  }
  correct(id) {
    this.touch();
    this.message = null;
    this.choice = null;
    if (id === 'servo') {
      this.pane = 'searching';
      this.lesson = null;
      if (this.v > 34.75) this.isOpen = this.later = true;
      if (this.v < 21.05 || this.later || this.backward) {
        this.own = this.text = 'servo';
        this.select('servo');
      }
      return;
    }
    this.pane = 'lesson';
    this.lesson = id;
  } // opens it the plain way
  // ---------- every frame ----------
  update(s) {
    const B = this.B;
    if (!s.live) {
      B.update(s);
      this.X = null;
      this.text = filmText(s.t);
      this.pane = 'searching';
      this.lesson = null;
      this.degree = this.atHome = 0;
      this.message = null;
      this.choice = null;
      this.jumpT = 9;
      return state(s.t, null, (this.H ||= state(0)));
    }
    const before = B.v,
      dt = Math.min(0.06, Math.max(0, s.clock - (this.clock ?? s.clock)));
    this.clock = s.clock;
    const remaining = B.manual;
    if (this.X) {
      // a side story: the main time waits
      const X = this.X;
      B.update(s);
      B.v = before;
      X.x += dt;
      X.u = X.untie ? 4.8 : X.x - 0.9;
      X.w = X.untie ? X.x : X.u - DROP - X.T;
      if (X.w > 0.55 && !X.untie && !X.say) {
        X.say = true;
        this.message = { id: X.id, kind: target(X.id).kind };
      }
      if (X.w >= ADD) {
        this.X = null;
        B.v = 14.95;
        if (B.manual) B.goTo(14.95);
      }
    } else {
      B.update(s);
      if (this.fast && B.manual && B.onTheWay); // first the chosen moment has to be reached
      else if (this.fast && B.manual) {
        if (B.v < this.fast) {
          const d = this.fast - B.v;
          B.v = Math.min(this.fast, B.v + dt * Math.min(4.5, 1.2 + d * 2));
          if (this.fast === 15 && B.v >= 14.98) {
            B.v = 14.98;
            this.fast = 0;
          }
        } else this.fast = 0;
      } else this.fast = 0;
    }
    if (remaining && !B.manual) {
      this.choice = null;
      this.message = null;
      this.pane = 'searching';
      this.lesson = null;
      this.servoAngle = null;
      this.isOpen = this.later = this.backward = false;
    } // the visitor has left
    // search text: moves to the text of the demo letter by letter
    this.writeT -= dt;
    const goal = B.manual ? (this.own ?? '') : filmText(B.v);
    if (this.text !== goal) {
      if (B.manual) this.text = goal;
      else if (this.writeT <= 0) {
        this.writeT = 0.06;
        let k = 0;
        while (k < goal.length && this.text[k] === goal[k]) k++;
        this.text = k < this.text.length ? this.text.slice(0, -1) : goal.slice(0, k + 1);
      }
    }
    if (!B.manual && this.text !== goal && B.v > 16 && B.v < 21 && !this.X) B.v = Math.min(B.v, 16);
    const match = this.match(),
      alone = match.length === 1 ? match[0] : null,
      wait = B.waiting,
      ready = !this.X && B.manual;
    if (ready) {
      const wanted = this.choice,
        sv = wanted ? wanted === 'servo' : alone === 'servo' && this.writeT <= 0;
      if (B.v > 14.9 && B.v < 15.01) {
        if (sv) {
          B.proceed('found');
        } else if (wanted) {
          this.X = { id: wanted, x: 0, u: -0.9, w: -1, T: target(wanted).T };
          this.choice = null;
        }
      } else if (wait === 'select') {
        if (wanted === 'servo') {
          B.proceed('select');
          this.choice = null;
        } else if (!sv && this.writeT <= 0) this.X = { id: 'servo', untie: true, x: 0, u: 4.8, w: 0, T: 1.25 };
      }
      if (this.later && B.v < 1.2 && B.v > 0.05) {
        this.later = false;
        B.proceed('seek');
      }
    }
    if (B.v < before - 20) {
      // a new loop: a word the visitor typed meanwhile is not lost
      if (!this.later) this.own = this.text = '';
      else if (this.choice) this.fast = 15;
      else if (this.text) this.fast = 10.6;
      this.servoAngle = null;
      this.isOpen = !!this.later;
    }
    if (this.backward && B.v < 21) this.backward = false;
    const d = this.pane === 'lesson' ? 1 : 0;
    this.degree += (d - this.degree) * (1 - Math.exp(-dt * 3.2));
    if (Math.abs(d - this.degree) < 0.002) this.degree = d;
    this.atHome = Math.min(1, Math.max(0, this.atHome + (this.pane === 'home' ? dt : -dt) / 0.7));
    if (d) this.lessonPlace = this.lesson;
    this.jumpT += dt;
    const H = state(B.v, this.X, (this.H ||= state(0)));
    H.jump = this.jumpT < 0.55 ? Math.sin((Math.PI * this.jumpT) / 0.55) : 0;
    return H;
  }
  match() {
    return search(this.text, this.lang);
  }
}
// lens camera and island glow: they turn to the matching lessons
const c = new V(),
  d = new V();
export function lensTarget(match, o) {
  const L = match.length ? match : IDS;
  c.set(0, 0, 0);
  for (const id of L) c.add(ISLAND[id].p);
  c.multiplyScalar(1 / L.length);
  c.y += match.length > 1 ? 0.15 : 0.42;
  let R = 1.0;
  for (const id of L) R = Math.max(R, ISLAND[id].p.distanceTo(c) + ISLAND[id].r * (match.length > 1 ? 0.5 : match.length ? 0.62 : 0.9));
  d.set(HOME.x - c.x, 0, HOME.z + 0.6 - c.z).normalize();
  if (match.length > 1) d.lerp(new V(0.05, 0, 1), 0.8).normalize();
  const F = match.length ? 34 : 46,
    dist = R / Math.sin((F * Math.PI) / 360);
  if (match.length > 1) c.addScaledVector(d.clone().set(d.z, 0, -d.x), R * 0.16);
  o.c.copy(c);
  o.p
    .copy(c)
    .addScaledVector(d, dist * 0.97)
    .setY(c.y + dist * 0.2);
  o.f = F;
  return o;
}
export { LESSON, lerp };
