// Ready-made pieces: smooth noise in JS and a soft glow
import * as THREE from 'three';
import { lerp } from './utils.js';

// ---------- noise in JS, for bending geometry ----------
const hash = (x, y) => { let h = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263); h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; };
export function noise2(x, y) { const i = Math.floor(x), j = Math.floor(y); let a = x - i, b = y - j; a = a * a * (3 - 2 * a); b = b * b * (3 - 2 * b); return lerp(lerp(hash(i, j), hash(i + 1, j), a), lerp(hash(i, j + 1), hash(i + 1, j + 1), a), b); }
export const hills = (x, y, n = 4) => { let a = .5, s = 0; for (let i = 0; i < n; i++) { s += a * noise2(x, y); x = x * 2.03 + 7.1; y = y * 2.03 + 3.7; a *= .5; } return s; };

// ---------- a soft spot of light ----------
let dot;
export function glow(color = 0xffc27a, size = 1, power = 1) {
  if (!dot) { const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'), d = x.createImageData(256, 256); for (let i = 0; i < 65536; i++) { const r = Math.hypot(i % 256 - 127.5, (i >> 8) - 127.5) / 127.5, v = r >= 1 ? 0 : Math.exp(-r * r * 5.5) * (1 - r * r) ** 2; d.data[i * 4] = d.data[i * 4 + 1] = d.data[i * 4 + 2] = 255; d.data[i * 4 + 3] = v * 255; } x.putImageData(d, 0, 0); dot = new THREE.CanvasTexture(c); }
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: dot, color: new THREE.Color(color).multiplyScalar(power), blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, fog: false })); s.scale.setScalar(size); s.renderOrder = 4; return s;
}
