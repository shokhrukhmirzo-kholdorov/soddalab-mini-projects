// Color math: sRGB, OKLab, OKLCH, HEX. Everything (3D, panel, copying) reads the HEX from here.
const LIN = new Float32Array(256);
for (let i = 0; i < 256; i++) {
  const c = i / 255;
  LIN[i] = c <= .04045 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4;
}
export const linear = (byte) => LIN[byte];
const squeeze = (c) => (c <= .0031308 ? c * 12.92 : 1.055 * c ** (1 / 2.4) - .055);

export function labOl(r, g, b) {   // r, g, b: linear 0..1
  const l = Math.cbrt(.4122214708 * r + .5363325363 * g + .0514459929 * b);
  const m = Math.cbrt(.2119034982 * r + .6806995451 * g + .1073969566 * b);
  const s = Math.cbrt(.0883024619 * r + .2817188376 * g + .6299787005 * b);
  return [
    .2104542553 * l + .793617785 * m - .0040720468 * s,
    1.9779984951 * l - 2.428592205 * m + .4505937099 * s,
    .0259040371 * l + .7827717662 * m - .808675766 * s,
  ];
}

export function fromLabRgb([L, a, b]) {   // the result is linear and may leave the range
  const l = (L + .3963377774 * a + .2158037573 * b) ** 3;
  const m = (L - .1055613458 * a - .0638541728 * b) ** 3;
  const s = (L - .0894841775 * a - 1.291485548 * b) ** 3;
  return [
    4.0767416621 * l - 3.3077115913 * m + .2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - .3413193965 * s,
    -.0041960863 * l - .7034186147 * m + 1.707614701 * s,
  ];
}

const within = (c) => c.every((x) => x > -1e-4 && x < 1.0001);
export const hexByte = (r, g, b) => '#' + [r, g, b].map((x) => x.toString(16).padStart(2, '0')).join('').toUpperCase();
export const bytes = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
export const hexLinear = (hex) => bytes(hex).map(linear);
// scene color: the inverse of the neutral compression in the image chain (Khronos PBR Neutral), so evenly lit paint shows exactly the HEX on screen
export function hexStage(hex) {
  const T = hexLinear(hex).map((x) => Math.min(.93, x)), S = .76, d = 1 - S, np = Math.max(...T);
  let c = T;
  if (np > S) { const p = d * d / (1 - np) - d + S, g = 1 - 1 / (.15 * (p - np) + 1); c = T.map((x) => Math.max(0, (x - np * g) / (1 - g)) * p / np); }
  const m = Math.min(...c), of = m < .04 ? Math.sqrt(m / 6.25) - m : .04;
  return c.map((x) => x + of);
}
export const hexLab = (hex) => labOl(...hexLinear(hex));

// when a screen cannot show the color, its hue is kept and its chroma is reduced
export function labHex(lab) {
  let rgb = fromLabRgb(lab);
  if (!within(rgb)) {
    let low = 0, top = 1;
    for (let i = 0; i < 18; i++) {
      const k = (low + top) / 2;
      if (within(fromLabRgb([lab[0], lab[1] * k, lab[2] * k]))) low = k; else top = k;
    }
    rgb = fromLabRgb([lab[0], lab[1] * low, lab[2] * low]);
  }
  return hexByte(...rgb.map((x) => Math.round(Math.min(1, Math.max(0, squeeze(Math.max(0, x)))) * 255)));
}

export const gap = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]);
export const chroma = (p) => Math.hypot(p[1], p[2]);

// a mix in OKLCH: the hue takes the shortest arc (the same as CSS color-mix(in oklch)). share: the second color 0..1
export function mixed(hexA, hexB, share) {
  if (share <= 0) return hexA;
  if (share >= 1) return hexB;
  const p = hexLab(hexA), q = hexLab(hexB), cp = chroma(p), cq = chroma(q);
  let hp = Math.atan2(p[2], p[1]), hq = Math.atan2(q[2], q[1]);
  if (cp < .004) hp = hq;          // gray has no hue
  if (cq < .004) hq = hp;
  let d = hq - hp;
  if (d > Math.PI) d -= 2 * Math.PI;
  if (d < -Math.PI) d += 2 * Math.PI;
  const h = hp + d * share, c = cp + (cq - cp) * share, L = p[0] + (q[0] - p[0]) * share;
  return labHex([L, c * Math.cos(h), c * Math.sin(h)]);
}

// so the text on it is black or white
export const isLight = (hex) => hexLab(hex)[0] > .66;
