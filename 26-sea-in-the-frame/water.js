// Inertia of the water in a frame: when the card speeds up, the water lags behind, sloshes and splashes over the edge.
// For the demo it is computed once in advance (a pure function of t); in live mode it steps with every frame.
import { mulberry32 } from '../shared/utils.js';

const clampTo = (x, a) => Math.max(-a, Math.min(a, x));
export const freshWater = () => ({ x: null, y: 0, vx: 0, vy: 0, ax: 0, ay: 0, og: 0, ogT: 0, fi: 0, fiT: 0, E: 0, owed: 0, dust: 0 });
export const DROP_LIFETIME = 1.5,
  DUST_LIFETIME = 1.7;

// p: center of the card {x,y,z}; open: 0..1 (0 after the splice: the water stays in the frame)
export function waterStep(w, p, dt, opened, time, random, bringOut) {
  if (w.x === null) {
    w.x = p.x;
    w.y = p.y;
  }
  const vx = (p.x - w.x) / dt,
    vy = (p.y - w.y) / dt,
    q = 1 - Math.exp(-dt * 26);
  const ax = (vx - w.vx) / dt,
    ay = (vy - w.vy) / dt;
  w.vx += (vx - w.vx) * q;
  w.vy += (vy - w.vy) * q;
  w.ax += (clampTo(ax * q, 40) - w.ax) * q;
  w.ay += (clampTo(ay * q, 40) - w.ay) * q;
  w.x = p.x;
  w.y = p.y;
  // tilt of the card: follows the movement
  const ogM = clampTo(-w.vx * 0.17, 0.42);
  w.ogT += ((ogM - w.og) * 80 - w.ogT * 10) * dt;
  w.og += w.ogT * dt;
  // water level: tries to stand at a right angle to the effective gravity and swings
  const fiM = clampTo(-w.ax * 0.05, 0.5),
    O = 6.6;
  w.fiT += ((fiM - w.fi) * O * O - w.fiT * 2 * 0.11 * O) * dt;
  w.fi = clampTo(w.fi + w.fiT * dt, 0.6);
  const power = Math.hypot(w.ax, w.ay) * 0.11 + Math.abs(w.fiT) * 0.32 + Math.abs(w.vx) * 0.22;
  w.E += (Math.min(1, power) - w.E) * (1 - Math.exp(-dt * (power > w.E ? 7 : 1.15)));
  const T = Math.max(0, w.E - 0.16) * opened;
  w.owed += T * 170 * dt;
  while (w.owed > 1) {
    // a drop leaves the edge where the water is higher
    w.owed--;
    const roof = Math.sign(w.fi - w.og) || 1,
      side = random() < 0.45,
      a = w.og,
      lx = side ? roof * (0.5 + random() * 0.1) : roof * (random() * 0.62 - 0.08),
      ly = side ? -0.02 - random() * 0.36 : -0.38 - random() * 0.06;
    bringOut({
      kind: 0,
      t0: time,
      x: p.x + lx * Math.cos(a) - ly * Math.sin(a),
      y: p.y + lx * Math.sin(a) + ly * Math.cos(a),
      z: p.z + 0.06 + random() * 0.06,
      vx: w.vx * 0.45 + roof * (0.15 + random() * 0.75),
      vy: w.vy * 0.3 + (side ? 0.5 + random() * 1.3 : random() * 0.7 - 0.1),
      vz: random() * 0.5,
      r: 0.005 + 0.015 * random() ** 3,
    });
  }
  w.dust += Math.max(0, Math.hypot(w.vx, w.vy) - 0.5) * 46 * dt;
  while (w.dust > 1) {
    // gold dust flying off the film
    w.dust--;
    const d = random() - 0.5,
      e = random() - 0.5;
    bringOut({
      kind: 1,
      t0: time,
      x: p.x + d * 0.9,
      y: p.y + e * 0.7 + 0.1,
      z: p.z - 0.05 - random() * 0.1,
      vx: w.vx * 0.16 + (random() - 0.5) * 0.22,
      vy: 0.08 + (random() - 0.5) * 0.2,
      vz: (random() - 0.5) * 0.15,
      r: 0.004 + 0.007 * random(),
    });
  }
}

// table for the demo: place(v) gives the center of the card, open(v) how open the water is
export function timetable(total, place, opened) {
  const HZ = 60,
    n = Math.ceil(total * HZ),
    D = new Float32Array((n + 1) * 4),
    particles = [],
    w = freshWater(),
    random = mulberry32(72);
  for (let i = -90; i <= n; i++) {
    const v = i / HZ,
      h = Math.max(0, v);
    waterStep(w, place(h), 1 / HZ, opened(h), v, random, (z) => v >= 0 && particles.push(z));
    if (i >= 0) {
      const s = Math.min(1, (total - v) / 0.45);
      D.set([w.og * s, w.fi * s, w.E * s, w.vx], i * 4);
    }
  }
  for (const z of particles.filter((z) => z.t0 > total - DUST_LIFETIME)) particles.push({ ...z, t0: z.t0 - total }); // the last dust also fades out at the start of the loop
  const take = (v, j) => {
    const x = Math.min(n - 1e-4, Math.max(0, v * HZ)),
      i = Math.floor(x),
      f = x - i;
    return D[i * 4 + j] * (1 - f) + D[i * 4 + 4 + j] * f;
  };
  return {
    particles,
    take: (v, w) => {
      w.og = take(v, 0);
      w.fi = take(v, 1);
      w.E = take(v, 2);
      w.vx = take(v, 3);
    },
  };
}
