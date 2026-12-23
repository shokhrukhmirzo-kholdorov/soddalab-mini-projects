// Title text: really measured, split into lines and engraved on the plaque. Every view uses this one calculation
import * as THREE from 'three';
import { NOISE, uSh } from './materials.js';
import { graphemes } from './characters.js';

export const FONT = '"Palatino Linotype", Palatino, "Book Antiqua", "Noto Serif", Georgia, serif',
  WEIGHT = 700;
const ROW = 1.24,
  ctx = document.createElement('canvas').getContext('2d');
const memory = new Map();
// width of a text in em
export function breadth(m) {
  if (!m) return 0;
  let w = memory.get(m);
  if (w === undefined) {
    ctx.font = `${WEIGHT} 100px ${FONT}`;
    w = ctx.measureText(m).width / 100;
    if (memory.size > 4000) memory.clear();
    memory.set(m, w);
  }
  return w;
}

// splits a text to the given width (em). A word that does not fit is split by letters. Result: [{ a, b, w, word: [{ m, a, x }] }], a..b is the range in the text
export function split(text, en) {
  const Q = [],
    fresh = (a) => {
      const q = { a, b: a, w: 0, word: [] };
      Q.push(q);
      return q;
    };
  let q = fresh(0);
  const re = /\S+/gu;
  let t;
  while ((t = re.exec(text))) {
    let m = t[0],
      a = t.index;
    const before = q.word.length ? q.w + breadth(' ') : 0;
    if (q.word.length && before + breadth(m) > en) q = fresh(a);
    while (breadth(m) > en) {
      // a very long word: the part that fits stays on this line
      const H = graphemes(m);
      let low = 1,
        top = H.length;
      while (low < top) {
        const o = (low + top + 1) >> 1;
        if (breadth(H.slice(0, o).join('')) <= en) low = o;
        else top = o - 1;
      }
      const b = H.slice(0, low).join('');
      if (b.length === m.length) break;
      q.word.push({ m: b, a, x: 0 });
      q.w = breadth(b);
      q.b = a + b.length;
      m = m.slice(b.length);
      a += b.length;
      q = fresh(a);
    }
    const x = q.word.length ? q.w + breadth(text.slice(q.b, a).length ? ' ' : '') : 0;
    q.word.push({ m, a, x });
    q.w = x + breadth(m);
    q.b = a + m.length;
  }
  return Q;
}

// the plaque: W width of the frame, H its height (in units). As the text grows, lines are added first, then the font gets a little smaller, and at the very end the text is shortened
export function plaque(text, W, H, seat, cursor = -1) {
  const narrow = Math.min(1, Math.max(0, (W - 1.25) / 2.2)),
    f0 = 0.147 + 0.043 * narrow,
    edge = 0.13,
    absent = 0.115,
    head = !text.trim(),
    m = head ? seat : text;
  const Lw = W - 2 * 0.07,
    textBreadth = Lw - 2 * edge,
    most = H * 0.46;
  let f = f0,
    Q = split(m, textBreadth / f);
  while (f > f0 * 0.84 && Q.length * f * ROW + 2 * absent > most) {
    f -= f0 * 0.04;
    Q = split(m, textBreadth / f);
  }
  const sig = Math.max(1, Math.floor((most - 2 * absent) / (f * ROW) + 1e-3)),
    total = Q.length;
  let head0 = 0;
  if (total > sig) {
    if (cursor >= 0) {
      const k = Q.findIndex((q) => cursor <= q.b),
        i = k < 0 ? total - 1 : k;
      head0 = Math.min(Math.max(0, i - sig + 1), total - sig);
    }
    Q = Q.slice(head0, head0 + sig);
    if (cursor < 0) {
      // the last visible line ends with an ellipsis
      const q = (Q[sig - 1] = { ...Q[sig - 1], word: Q[sig - 1].word.map((s) => ({ ...s })) }),
        s = q.word[q.word.length - 1];
      let H2 = graphemes(s.m);
      while (H2.length > 1 && s.x + breadth(H2.join('') + '…') > textBreadth / f) H2.pop();
      s.m = H2.join('') + '…';
      q.w = s.x + breadth(s.m);
    }
  }
  return {
    Q,
    f,
    row: f * ROW,
    w: Lw,
    h: Q.length * f * ROW + 2 * absent,
    absent,
    textBreadth,
    total,
    sig,
    cutOut: total > sig,
    head,
    head0,
    m,
  };
}
// place of the cursor: line and x (em) from the middle of the line
export function cursorSpot(L, i) {
  for (let k = 0; k < L.Q.length; k++) {
    const q = L.Q[k],
      end = k === L.Q.length - 1;
    if (i <= q.b || end || i < L.Q[k + 1].a) {
      let x = 0;
      for (const s of q.word) {
        if (i >= s.a + s.m.length) x = s.x + breadth(s.m);
        else if (i > s.a) {
          x = s.x + breadth(s.m.slice(0, i - s.a));
        } else if (i === s.a) x = s.x;
      }
      if (i > q.b && L.m[q.b] === ' ') x = q.w + breadth(' ') * (i - q.b);
      return { k, x: x - q.w / 2 };
    }
  }
  return { k: 0, x: 0 };
}

// surface of the engraving: r letter, g bright lower edge, b selection and cursor
export class Writing {
  constructor(most, exact) {
    this.c = document.createElement('canvas');
    this.c.width = most[0];
    this.c.height = most[1];
    this.x = this.c.getContext('2d', { willReadFrequently: false });
    this.exact = exact;
    const t = (this.t = new THREE.CanvasTexture(this.c));
    t.colorSpace = THREE.NoColorSpace;
    t.generateMipmaps = true;
    t.minFilter = THREE.LinearMipmapLinearFilter;
    t.anisotropy = 8;
    this.u = { tY: { value: t }, uK: { value: new THREE.Vector2(1, 1) }, uSoft: { value: 0 }, uSh };
    this.mesh = new THREE.Mesh(
      new THREE.PlaneGeometry(1, 1),
      new THREE.ShaderMaterial({
        uniforms: this.u,
        transparent: true,
        depthWrite: false,
        vertexShader: 'varying vec2 vU; void main(){ vU=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
        fragmentShader: `varying vec2 vU; uniform sampler2D tY; uniform vec2 uK; uniform float uSoft;
        void main(){ vec2 q=vec2(vU.x*uK.x,1.-(1.-vU.y)*uK.y); vec3 t=texture2D(tY,q).rgb;
          vec3 c=vec3(1.,.90,.64)*1.05; float a=t.g*(1.-smoothstep(.0,.5,t.r))*.26;
            c=mix(c,vec3(.02,.22,.24),step(a,t.b*.86)); a=max(a,t.b*.86);
          float h=smoothstep(.06,.72,t.r)*(1.-uSoft*.45); vec3 letter=mix(vec3(.030,.014,.006),vec3(1.,.97,.90),smoothstep(.3,.9,t.b));
            c=mix(c,letter,h); a=max(a,h); if(a<.004) discard; gl_FragColor=vec4(c,a);
            }`,
      }),
    );
    this.keyPoints = '';
  }
  // shift: the smoothed places of the words { a: [x, y] } (units from the middle of the plaque)
  draw(L, places, { cursor = -1, choice = null, ppu = 300, sc = 1 } = {}) {
    // the resolution follows the size on screen, so small writing does not vanish either
    const needed = 80 * 2 ** (Math.ceil(Math.log2(Math.max(80, ppu * sc * 1.25) / 80) * 2) / 2),
      { c, x } = this,
      p = Math.min(this.exact, needed, c.width / L.w, c.height / L.h),
      keyPoints = [
        L.m,
        L.f.toFixed(4),
        L.w.toFixed(3),
        L.h.toFixed(3),
        L.head0,
        cursor,
        choice,
        p.toFixed(1),
        places.map((j) => j.x.toFixed(3) + ',' + j.y.toFixed(3) + ',' + (j.soft || 0).toFixed(2)).join(';'),
      ].join('|');
    this.mesh.scale.set(L.w, L.h, 1);
    this.u.uSoft.value = L.head ? 1 : 0;
    if (keyPoints === this.keyPoints) return;
    this.keyPoints = keyPoints;
    const w = L.w * p,
      h = L.h * p;
    this.u.uK.value.set(w / c.width, h / c.height);
    x.setTransform(1, 0, 0, 1, 0, 0);
    x.globalCompositeOperation = 'source-over';
    x.fillStyle = '#000';
    x.fillRect(0, 0, Math.min(c.width, w + 8), Math.min(c.height, h + 8));
    x.globalCompositeOperation = 'lighter';
    x.translate(w / 2, h / 2);
    x.font = `${WEIGHT} ${L.f * p}px ${FONT}`;
    x.textBaseline = 'alphabetic';
    x.textAlign = 'left';
    const yq = (k) => (-(L.Q.length - 1) / 2 + k) * L.row * p;
    if (choice && choice[1] > choice[0] && !L.head) {
      x.fillStyle = '#00f';
      L.Q.forEach((q, k) => {
        const a = Math.max(choice[0], q.a),
          b = Math.min(choice[1], q.b);
        if (b <= a) return;
        const A = cursorSpot(L, a).x,
          B = cursorSpot(L, b);
        const X2 = B.k === k ? B.x : q.w / 2;
        x.fillRect(A * L.f * p, yq(k) - L.row * p * 0.47, (X2 - A) * L.f * p, L.row * p * 0.94);
      });
    }
    for (const j of places) {
      x.globalAlpha = 1 - (j.soft || 0);
      x.fillStyle = '#0f0';
      x.fillText(j.m, j.x * p, (-j.y + L.f * 0.335 + L.f * 0.028) * p);
    }
    x.fillStyle = '#f00';
    for (const j of places) {
      x.globalAlpha = 1 - (j.soft || 0);
      x.fillText(j.m, j.x * p, (-j.y + L.f * 0.335) * p);
    }
    x.globalAlpha = 1;
    if (cursor >= 0) {
      const o = L.head ? { k: 0, x: -L.Q[0].w / 2 } : cursorSpot(L, cursor);
      x.fillStyle = '#f00';
      x.fillRect(o.x * L.f * p - L.f * p * 0.04, yq(o.k) - L.f * p * 0.56, Math.max(2, L.f * p * 0.08), L.f * p * 1.12);
    }
    this.t.needsUpdate = true;
  }
}
// the target places of the words (units from the middle of the plaque; y goes up)
export const wordSpot = (L) =>
  L.Q.flatMap((q, k) => q.word.map((s) => ({ m: s.m, k, x: (s.x - q.w / 2) * L.f, y: ((L.Q.length - 1) / 2 - k) * L.row })));
export { NOISE };
