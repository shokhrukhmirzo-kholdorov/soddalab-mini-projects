// Strip: real peaks of the whole recording, selection, silence and playing position
import { H, D } from './state.js';
import { peaks } from './signal.js';
import { ease } from '../shared/utils.js';

const PAD = 34, minute = (t) => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`;
export { minute };
export function buildStrip(strip) {
  const canvas = strip.querySelector('canvas'), g = canvas.getContext('2d'); let ch = null, chZ = null, tw = 1, th = 1, dense = 1, old = '';
  const measure = () => { const r = strip.getBoundingClientRect(); tw = r.width; th = r.height; dense = Math.min(3, devicePixelRatio || 1); canvas.width = Math.round(tw * dense); canvas.height = Math.round(th * dense); old = ''; };
  new ResizeObserver(measure).observe(strip); measure();
  const X = (t) => PAD + t / H.z.D * (tw - PAD * 2);
  return {
    X, time: (x) => (x - PAD) / (tw - PAD * 2) * H.z.D,
    draw(v, sk) {
      const d = H.z.D, ko = ease(.6, 4.6, v), fade = ease(D.plane, D.plane + 1, v), cut = ease(D.cut, D.cut + 1.4, v), keys = [H.A, H.B, H.pos, ko, fade, cut, tw, th, H.z.title, d, sk.uz].join(); if (keys === old) return; old = keys;
      const n = Math.max(20, Math.floor((tw - PAD * 2) / 4)), breadth = tw - PAD * 2; if (chZ !== H.z || ch.length !== n) { ch = peaks(H.z, n); chZ = H.z; }
      g.setTransform(dense, 0, 0, dense, 0, 0); g.clearRect(0, 0, tw, th); const tall = th - 18, my = tall / 2, xa = X(H.A), xb = X(H.B);
      g.fillStyle = '#ffffff0a'; g.fillRect(PAD, 0, breadth, tall);
      if (fade > 0) { g.fillStyle = `rgba(255,178,84,${.13 * fade})`; g.fillRect(xa, 0, xb - xa, tall); }
      if (sk.uz >= .3 && fade > .9 && cut < .5) {                                 // silence at the end of the selection: slanted lines
        const x0 = X(sk.t); g.save(); g.beginPath(); g.rect(x0, 0, xb - x0, tall); g.clip(); g.strokeStyle = '#ffb25499'; g.lineWidth = 1; g.beginPath(); for (let x = x0 - tall; x < xb; x += 6) { g.moveTo(x, tall); g.lineTo(x + tall, 0); } g.stroke(); g.restore();
      }
      for (let i = 0; i < n; i++) {
        const u = (i + .5) / n; if (u > ko) break; const t = u * d, inside = t >= H.A && t <= H.B, h = Math.max(1.5, ch[i] * (tall - 8));
        g.fillStyle = H.pos !== null && inside && t <= H.pos ? '#ff9a86' : fade < .5 || inside ? '#cdb6ff' : `rgba(150,128,190,${.62 - .28 * cut})`; g.fillRect(PAD + i / n * breadth + .6, my - h / 2, 2.6, h);
      }
      const step = [1, 2, 5, 10, 15, 30, 60, 120].find((q) => q / d * breadth > 46) || 120; g.fillStyle = '#b9a9d2'; g.font = '12px Bahnschrift, system-ui, sans-serif'; g.textAlign = 'center';
      for (let t = 0; t <= d + .01; t += step) if (t === 0 || d - t > step * .6 || d - t < .01) g.fillText(minute(t), X(t), th - 2);
      if (H.pos !== null) { g.fillStyle = '#fff'; g.fillRect(X(H.pos) - 1, 0, 2, tall); }
    },
  };
}
