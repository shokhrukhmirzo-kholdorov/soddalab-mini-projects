// Flying tile pieces: they orbit, build the sign-in form, then build "2027".
// All pieces live in one geometry. Position and rotation of each one come from a small texture, so everything is a single draw call.
import * as THREE from 'three';
import { FontLoader } from 'three/addons/loaders/FontLoader.js';
import { TextGeometry } from 'three/addons/geometries/TextGeometry.js';
import { mulberry32, ease, lerp, swap, NOISE } from './utils.js';

const TOTAL = 22, PI2 = Math.PI * 2, V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const font = new FontLoader().parse(await (await fetch(new URL('../fonts/gentilis_bold.typeface.json', import.meta.resolve('three/addons/')))).json());

// ---- polygons ----
// keeps the side where n·p <= d
function cut(P, nx, ny, d) {
  const R = [];
  for (let i = 0; i < P.length; i++) {
    const a = P[i], b = P[(i + 1) % P.length], da = nx * a[0] + ny * a[1] - d, db = nx * b[0] + ny * b[1] - d;
    if (da <= 0) R.push(a);
    if (da * db < 0) { const k = da / (da - db); R.push([a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k]); }
  }
  return R;
}
const area = (P) => { let s = 0; for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length]; s += a[0] * b[1] - b[0] * a[1]; } return s / 2; };
const centroid = (P) => { let x = 0, y = 0, s = 0; for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length], c = a[0] * b[1] - b[0] * a[1]; x += (a[0] + b[0]) * c; y += (a[1] + b[1]) * c; s += c; } return [x / (3 * s), y / (3 * s)]; };
const clean = (P) => P.filter((a, i) => { const b = P[(i + 1) % P.length]; return Math.hypot(a[0] - b[0], a[1] - b[1]) > .006; });
// splits an outline into cells around a jittered grid of points
function shatter(outline, dx, dy, gap, rnd, min) {
  let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; for (const [x, y] of outline) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  const S = [], nx = Math.max(1, Math.round((x1 - x0) / dx)), ny = Math.max(1, Math.round((y1 - y0) / dy));
  for (let j = -1; j <= ny; j++) for (let i = -1; i <= nx; i++) S.push([x0 + (i + .5 + (j & 1 ? .25 : -.25) + (rnd() - .5) * .75) / nx * (x1 - x0), y0 + (j + .5 + (rnd() - .5) * .7) / ny * (y1 - y0)]);
  const reach = Math.max(dx, dy) * 3, R = [];
  for (const s of S) {
    let C = [[s[0] - reach, s[1] - reach], [s[0] + reach, s[1] - reach], [s[0] + reach, s[1] + reach], [s[0] - reach, s[1] + reach]];
    for (const q of S) { if (q === s) continue; const ax = q[0] - s[0], ay = q[1] - s[1], l = Math.hypot(ax, ay); if (l > reach * 1.6) continue; C = cut(C, ax / l, ay / l, ((q[0] * q[0] + q[1] * q[1] - s[0] * s[0] - s[1] * s[1]) / 2) / l - gap / 2); if (C.length < 3) break; }
    if (C.length < 3) continue;
    let P = outline; for (let i = 0; i < C.length && P.length > 2; i++) { const a = C[i], b = C[(i + 1) % C.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nX = (b[1] - a[1]) / l, nY = -(b[0] - a[0]) / l; P = cut(P, nX, nY, nX * a[0] + nY * a[1]); }
    P = clean(P); if (P.length > 2 && Math.abs(area(P)) > min) R.push(P);
  }
  return R;
}
const toShape = (P) => new THREE.Shape(P.map(([x, y]) => new THREE.Vector2(x, y)));
const star8 = (R, r = R * .765, n = 8, f = 0) => Array.from({ length: n * 2 }, (_, i) => { const a = i * Math.PI / n + f, q = i % 2 ? r : R; return [Math.cos(a) * q, Math.sin(a) * q]; });

// frame with a rounded profile along a flat line
function frame(P, closed, w, h) {
  const n = P.length, M = 8, pos = [], seg = closed ? n : n - 1, nor = (i) => { const a = P[(i + n) % n], b = P[(i + 1 + n) % n], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[1] - a[1]) / l, -(b[0] - a[0]) / l]; };
  const ring = (i) => { let a = nor(i - 1), b = nor(i); if (!closed) { if (i <= 0) a = b; if (i >= n - 1) b = a; } let x = a[0] + b[0], y = a[1] + b[1]; const l = Math.hypot(x, y) || 1; x /= l; y /= l; const k = Math.min(1 / Math.max(x * a[0] + y * a[1], .3), 1.7), p = P[i % n];
    return Array.from({ length: M + 1 }, (_, j) => { const u = j / M * Math.PI, o = -Math.cos(u) * w * k; return [p[0] + x * o, p[1] + y * o, Math.pow(Math.sin(u), .8) * h]; }); };
  for (let s = 0; s < seg; s++) { const A = ring(s), B = ring(s + 1); for (let j = 0; j < M; j++) pos.push(...A[j], ...A[j + 1], ...B[j], ...B[j], ...A[j + 1], ...B[j + 1]); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals();
  // the surface must face forward whatever the direction of the line
  const N = g.attributes.normal; let z = 0; for (let i = 0; i < N.count; i++) z += N.getZ(i); if (z < 0) { for (let i = 0; i < pos.length; i += 9) for (let k = 0; k < 3; k++) { const q = pos[i + 3 + k]; pos[i + 3 + k] = pos[i + 6 + k]; pos[i + 6 + k] = q; } g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals(); }
  return g;
}
function merge(L) { // position and normal only
  const P = [], N = []; for (let g of L) { if (g.index) g = g.toNonIndexed(); P.push(g.attributes.position.array); N.push(g.attributes.normal.array); }
  const pack = (A) => { const R = new Float32Array(A.reduce((s, a) => s + a.length, 0)); let o = 0; for (const a of A) { R.set(a, o); o += a.length; } return new THREE.BufferAttribute(R, 3); };
  const g = new THREE.BufferGeometry(); g.setAttribute('position', pack(P)); g.setAttribute('normal', pack(N)); return g;
}

const PALETTE = { bone: '#e9dcc0', lapis: '#0f33a8', deep: '#081a56', turquoise: '#0f9fae', pale: '#4cc6cf', gold: '#d8962e', white: '#f4f6ff' };
const slab = (P, z, d, b) => { const g = new THREE.ExtrudeGeometry(toShape(P), { depth: Math.max(d - b * 1.4, .005), bevelEnabled: true, bevelThickness: b * .7, bevelSize: b, bevelOffset: -b, bevelSegments: 1, curveSegments: 1 }); g.translate(0, 0, z - d + b * .7); return g; };

export function buildTiles(scene, Q, { lang = 'en', sharp = 1 } = {}) {
  const rnd = mulberry32(2027), B = [];                       // B: list of pieces
  const G = { p: [], n: [], c: [], o: [], i: [], q: [] }, _c = new THREE.Color();
  // L: [[geometry, color, gold: 0 | 1 | -1 (auto)]] relative to the center
  function piece(L, T, o) {
    const id = B.length;
    for (let [g, tint, ti] of L) {
      if (g.index) g = g.toNonIndexed(); const P = g.attributes.position, N = g.attributes.normal, side = new Uint8Array(P.count); if (ti < 0) for (const q of g.groups) if (q.materialIndex === 1) side.fill(1, q.start, q.start + q.count);
      _c.set(tint); const k = ti === 0 ? 1 : .78 + rnd() * .44; const c = [_c.r * k, _c.g * k, _c.b * k]; _c.set(PALETTE.gold);
      for (let v = 0; v < P.count; v++) { const t = ti < 0 ? side[v] : ti; G.p.push(P.getX(v), P.getY(v), P.getZ(v)); G.n.push(N.getX(v), N.getY(v), N.getZ(v)); if (t) G.c.push(_c.r, _c.g, _c.b); else G.c.push(...c); G.o.push(t); G.i.push(id); }
    }
    const digit = o.kind === 3, r = Math.pow(rnd(), .7), y = digit ? 1.5 + r * 12 : .7 + r * 9.5;
    B.push({ T, id, ...o, y, R: (digit ? 4 : 3.4) + y * .32 + rnd() * 2.6, zM: digit ? -10 : -5.5, th: rnd() * PI2, k: rnd() < .3 ? 2 : 1, tk: 1 + Math.floor(rnd() * 3), tf: rnd() * PI2, to: .25 + rnd() * .5,
      ax: V3(rnd() - .5, rnd() - .5, rnd() - .5).normalize(), an: 1 + Math.floor(rnd() * 3), af: rnd() * PI2, r1: rnd(), r2: rnd(), kick: V3((rnd() - .5) * 5, (rnd() - .35) * 4.5, 1 + rnd() * 4.2), s: o.s || 1 });
  }
  const simple = (P, tint, z, d, b, o, extra = []) => { const [x, y] = centroid(P); piece([[slab(P.map((p) => [p[0] - x, p[1] - y]), 0, d, b), tint, -1], ...extra], V3(x, y, z), o); };

  // snowflake: white pattern on the star
  const bar = (x0, y0, x1, y1, w, z) => { const l = Math.hypot(x1 - x0, y1 - y0), g = new THREE.BoxGeometry(l, w, .018); g.rotateZ(Math.atan2(y1 - y0, x1 - x0)); g.translate((x0 + x1) / 2, (y0 + y1) / 2, z); return g; };
  const snowflake = (R, z) => { const L = []; for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3 + Math.PI / 6, X = (r, t = 0) => [Math.cos(a + t) * r, Math.sin(a + t) * r]; L.push(bar(0, 0, ...X(R), R * .1, z)); for (const [r, l] of [[.42, .30], [.68, .24]]) for (const s of [-1, 1]) { const p = X(R * r), b = a + s * .95; L.push(bar(...p, p[0] + Math.cos(b) * R * l, p[1] + Math.sin(b) * R * l, R * .075, z)); } } return merge(L); };
  const starTile = (x, y, z, R, o) => piece([[slab(star8(R), 0, .15, R * .13), PALETTE.lapis, -1], [snowflake(R * .56, .008), PALETTE.white, 0]], V3(x, y, z), { ...o, s: .75 });

  // ---- two fields ----
  const mirrored = (P) => [...P, ...P.map(([x, y]) => [-x, -y])];
  const FIELD = mirrored([[1.97, -.13], [1.97, .13], [1.62, .46], [-1.62, .46]]).slice(0, 8), fields = [];
  const goldM = (k0) => { // gold that grows and dissolves
    const u = { uGrow: { value: 0 }, uGlow: { value: 0 }, uW: { value: k0 } }, m = new THREE.MeshStandardMaterial({ color: 0xe2a03c, metalness: 1, roughness: .27, envMapIntensity: 1.25, side: THREE.DoubleSide });
    m.onBeforeCompile = (sh) => { Object.assign(sh.uniforms, u); sh.vertexShader = 'varying vec3 vL;\n' + swap(sh.vertexShader, '#include <begin_vertex>', '#include <begin_vertex>\nvL=position;');
      sh.fragmentShader = 'varying vec3 vL; uniform float uGrow,uGlow,uW;\n' + NOISE + '\n' + swap(swap(sh.fragmentShader, '#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\nfloat front=uGrow*1.12-(vL.x/uW+.5)*.62-n3(vL*7.)*.38-.06; if(front<0.) discard;'),
        '#include <emissivemap_fragment>', 'totalEmissiveRadiance+=vec3(1.,.50,.13)*(uGlow+smoothstep(.12,0.,front)*(1.-step(.999,uGrow))*7.); roughnessFactor=clamp(roughnessFactor+(n3(vL*18.)-.5)*.2,.1,1.);'); };
    m.customProgramCacheKey = () => 'goldGrow'; m.userData.u = u; return m; };
  const backG = (P, z, d) => { const g = new THREE.ExtrudeGeometry(toShape(P), { depth: d, bevelEnabled: false }); g.translate(0, 0, z); return g; };
  // clear glass: a blue tint keeps the text readable; it writes no depth, so the background stays softly blurred
  const glassM = (w, h, shade, alpha) => {
    const u = { uGrow: { value: 0 }, uGlow: { value: 0 }, uHalf: { value: new THREE.Vector2(w, h) }, uAlpha: { value: alpha } }, m = new THREE.MeshStandardMaterial({ color: shade, roughness: .12, metalness: 0, envMapIntensity: .7, transparent: true, depthWrite: false });
    m.onBeforeCompile = (sh) => { Object.assign(sh.uniforms, u); sh.vertexShader = 'varying vec3 vL;\n' + swap(sh.vertexShader, '#include <begin_vertex>', '#include <begin_vertex>\nvL=position;');
      sh.fragmentShader = 'varying vec3 vL; uniform float uGrow,uGlow,uAlpha; uniform vec2 uHalf;\n' + swap(sh.fragmentShader, '#include <opaque_fragment>', `
        vec2 ch=uHalf-abs(vL.xy); float rim=exp(-max(min(ch.x,ch.y),0.)*22.), shine=smoothstep(.10,0.,abs(vL.x-vL.y*.55+uHalf.x*.42))+.6*smoothstep(.035,0.,abs(vL.x-vL.y*.55+uHalf.x*.24));
        float upper=smoothstep(-uHalf.y,uHalf.y,vL.y); outgoingLight+=vec3(.55,.78,1.)*(rim*.55+shine*.07+upper*upper*.05)+vec3(.35,.6,1.)*uGlow*(.10+rim*.8);
        diffuseColor.a=clamp(uAlpha+rim*.28+shine*.03,0.,1.)*uGrow;
        #include <opaque_fragment>`); };
    m.customProgramCacheKey = () => 'glass'; m.userData.u = u; return m; };
  const HALF = 1.10, MIDDLE = [[HALF, -.46], [HALF, .46], [-HALF, .46], [-HALF, -.46]];
  for (let n = 0; n < 2; n++) {
    const g = new THREE.Group(); g.position.set(0, n ? 3.02 : 4.14, 0); scene.add(g);
    const mt = goldM(4.1), r = new THREE.Mesh(merge([...[-1, 1].flatMap((s) => [backG(cut(FIELD, -s, 0, -HALF), -.10, .04), frame([[s * HALF, -.46], [s * HALF, .46]], false, .022, .06)]), frame(FIELD, true, .035, .075)]), mt); r.castShadow = true; g.add(r);
    const sh = new THREE.Mesh(backG(MIDDLE, -.03, .03), glassM(HALF, .46, 0x040f38, .74)); g.add(sh);
    for (const s of [-1, 1]) for (const P of shatter(cut(FIELD, -s, 0, -HALF), .24, .21, .014, rnd, .003)) simple(P, [PALETTE.turquoise, PALETTE.deep, PALETTE.pale, PALETTE.lapis][Math.floor(rnd() * 4)], .035, .09, .014, { kind: n });
    for (const s of [-1, 1]) { starTile(s * 1.40, 0, .11, .46, { kind: n }); for (const u of [-1, 1]) simple([[s * 1.70, u * .20], [s * 1.86, u * .10], [s * 1.80, u * .24], [s * 1.66, u * .34]].slice(), PALETTE.pale, .075, .06, .014, { kind: n }); }
    // text
    const cv = document.createElement('canvas'); cv.width = Math.round(1664 * sharp); cv.height = Math.round(600 * sharp); const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 8;
    const ym = new THREE.MeshBasicMaterial({ map: tx, color: new THREE.Color(1.9, 1.85, 1.75), transparent: true, alphaTest: .3 }), y = new THREE.Mesh(new THREE.PlaneGeometry(1.94, .7), ym); y.position.set(.02, 0, .048); g.add(y);
    fields.push({ g, w: 3.9, h: .9, mt, ym, cv, tx, last: '', r, y, sh });
  }
  const NAMES = lang === 'en' ? ['Login', 'Password'] : ['Login', 'Parol'];
  function drawText(n, text, focused, caret) {
    const m = fields[n], k = text + '|' + focused + '|' + caret; if (k === m.last) return; m.last = k; const c = m.cv.getContext('2d'); c.setTransform(sharp, 0, 0, sharp, 0, 0); c.clearRect(0, 0, 1664, 600);
    c.fillStyle = c.strokeStyle = '#fff3da'; c.lineCap = c.lineJoin = 'round'; c.lineWidth = 30;
    if (n === 0) { c.beginPath(); c.arc(165, 235, 62, 0, 7); c.fill(); c.beginPath(); c.moveTo(50, 425); c.quadraticCurveTo(50, 318, 165, 318); c.quadraticCurveTo(280, 318, 280, 425); c.closePath(); c.fill(); }
    else { c.beginPath(); c.roundRect(62, 275, 206, 160, 24); c.fill(); c.beginPath(); c.arc(165, 262, 66, Math.PI, 0); c.stroke(); c.globalCompositeOperation = 'destination-out'; c.beginPath(); c.arc(165, 345, 21, 0, 7); c.fill(); c.fillRect(156, 345, 18, 50); c.globalCompositeOperation = 'source-over'; }
    const secret = n === 1 && text, empty = !text; c.font = `bold ${secret ? 290 : 285}px Georgia, "Times New Roman", serif`; c.textBaseline = 'middle'; c.save(); c.beginPath(); c.rect(345, 0, 1260, 600); c.clip();
    const s = secret ? '•'.repeat(text.length) : text || NAMES[n]; if (secret) c.letterSpacing = '16px'; let w = c.measureText(s).width; if (w > 1170) { const q = 1170 / w; if (secret) c.letterSpacing = 16 * q + 'px'; c.font = c.font.replace(/[\d.]+px/, ((secret ? 290 : 285) * q).toFixed(1) + 'px'); w = c.measureText(s).width; } const x = 370;   // long text shrinks to fit
    c.globalAlpha = empty && focused ? .5 : 1;
    if (!(empty && focused)) c.fillText(s, x, 318); else c.fillText(s, 395, 318); c.globalAlpha = 1; c.letterSpacing = '0px'; if (focused && caret) c.fillRect(empty ? 368 : Math.min(x + w + 14, 1585), 180, 15, 262); c.restore(); m.tx.needsUpdate = true;
  }

  // ---- button ----
  const buttonG = new THREE.Group(); buttonG.position.set(0, 1.84, 0); scene.add(buttonG);
  const corner = [[1.27, .11], [1.19, .16], [1.19, .245], [1.09, .33], [1.0, .345], [1.0, .42]], BUTTON = [...corner, ...corner.map(([x, y]) => [-x, y]).reverse(), ...corner.map(([x, y]) => [-x, -y]), ...corner.map(([x, y]) => [x, -y]).reverse()];
  const INNER = [[1.23, -.1], [1.23, .1], [.98, .375], [-.98, .375], [-1.23, .1], [-1.23, -.1], [-.98, -.375], [.98, -.375]];
  const HALF_B = .80, buttonGlass = new THREE.Mesh(backG([[HALF_B, -.42], [HALF_B, .42], [-HALF_B, .42], [-HALF_B, -.42]], -.03, .03), glassM(HALF_B, .42, 0x0a2c9c, .80)); buttonG.add(buttonGlass);
  for (const s of [-1, 1]) for (const P of shatter(cut(INNER, -s, 0, -HALF_B), .22, .20, .012, rnd, .002)) simple(P, rnd() < .72 ? PALETTE.lapis : PALETTE.deep, .035, .09, .009, { kind: 2 });
  const spiral = (s) => { const L = []; for (let i = 0; i <= 44; i++) { const u = i / 44, a = -1.4 + u * 9.2, r = .135 * (1 - u * .86); L.push([s * (.945 + Math.cos(a) * r), Math.sin(a) * r]); } return frame(L, false, .015, .03); };
  const spG = merge([-1, 1].map(spiral)); spG.translate(0, 0, .036);
  const buttonGold = goldM(2.6), buttonFrame = new THREE.Mesh(merge([...[-1, 1].flatMap((s) => [backG(cut(BUTTON, -s, 0, -HALF_B), -.10, .04), frame([[s * HALF_B, -.42], [s * HALF_B, .42]], false, .02, .055)]), frame(BUTTON, true, .045, .10), spG]), buttonGold); buttonFrame.castShadow = true; buttonG.add(buttonFrame);
  const labelG = new TextGeometry(lang === 'en' ? 'Sign in' : 'Kirish', { font: font, size: .335, depth: .035, curveSegments: 8, bevelEnabled: true, bevelSize: .007, bevelThickness: .008, bevelSegments: 2 }); labelG.computeBoundingBox(); { const b = labelG.boundingBox; labelG.translate(-(b.min.x + b.max.x) / 2, -.13, .038); }
  const labelM = new THREE.MeshStandardMaterial({ color: 0xfff1d6, roughness: .35, emissive: 0xffd9a0, emissiveIntensity: .15 }), label = new THREE.Mesh(labelG, labelM); buttonG.add(label);

  // ---- "2027" ----
  const RX = 0, RY = 14.6, RZ = -14, digitsG = new THREE.Group(); digitsG.position.set(RX, RY, RZ); scene.add(digitsG);
  const H = 3.5, outlines = [], backs = []; { let x = 0; const DIGITS = [];
    for (const h of '2027') { const s = font.generateShapes(h, H * 1.32)[0].extractPoints(9), f = (A) => clean(A.map((p) => [p.x, p.y])); const o = f(s.shape), t = s.holes.map(f); let a = 1e9, b = -1e9, q0 = 1e9, q1 = -1e9; for (const p of o) { a = Math.min(a, p[0]); b = Math.max(b, p[0]); q0 = Math.min(q0, p[1]); q1 = Math.max(q1, p[1]); } DIGITS.push({ o, t, a, x, en: b - a, q0, q1 }); x += b - a + .32; }
    const W = x - .32; DIGITS.forEach((q, i) => {
      const mx = q.x + q.en / 2 - W / 2, tilt = -(i - 1.5) * .055, my = -((i - 1.5) ** 2) * .16, kH = H / (q.q1 - q.q0), T = (P) => P.map(([x, y]) => { const X = x - q.a - q.en / 2, Y = (y - (q.q0 + q.q1) / 2) * kH; return [mx + X * Math.cos(tilt) - Y * Math.sin(tilt), my + X * Math.sin(tilt) + Y * Math.cos(tilt)]; });
      let O = T(q.o); if (area(O) < 0) O.reverse(); const HOLES = q.t.map((t) => { const r = T(t); if (area(r) < 0) r.reverse(); return r; });
      let parts = [O]; if (HOLES.length) { const arcFrom = (P, s) => { const K = cut(P, s, 0, s * mx), a = K.findIndex((p, i) => { const b = K[(i + 1) % K.length]; return Math.abs(p[0] - mx) < 1e-6 && Math.abs(b[0] - mx) < 1e-6; }); return [...K.slice(a + 1), ...K.slice(0, a + 1)]; }; parts = [1, -1].map((s) => [...arcFrom(O, s), ...arcFrom(HOLES[0], s).reverse()]); }
      outlines.push(frame(O, true, .085, .2), ...HOLES.map((t) => frame(t, true, .085, .2))); for (const P of parts) backs.push(backG(P, -.32, .12));
      const edgeDist = (x, y) => { let d = 1e9; for (const L of [O, ...HOLES]) for (let i = 0; i < L.length; i++) { const a = L[i], b = L[(i + 1) % L.length], ex = b[0] - a[0], ey = b[1] - a[1], u = Math.max(0, Math.min(1, ((x - a[0]) * ex + (y - a[1]) * ey) / (ex * ex + ey * ey || 1))); d = Math.min(d, Math.hypot(a[0] + ex * u - x, a[1] + ey * u - y)); } return d; };
      const flowers = [];
      for (const P of parts) for (const C of shatter(P, .5, .48, .03, rnd, .02)) { const [cx, cy] = centroid(C), v = rnd(); simple(C, v < .42 ? PALETTE.lapis : v < .72 ? PALETTE.turquoise : v < .84 ? PALETTE.pale : v < .93 ? PALETTE.gold : PALETTE.bone, 0, .28, .028, { kind: 3, i, s: 1 }); const d = edgeDist(cx, cy); if (d > .24) flowers.push([d, cx, cy]); }
      flowers.sort((a, b) => b[0] - a[0]); const placed = []; for (const [d, x, y] of flowers) { if (placed.length > 5 || placed.some((b) => Math.hypot(b[0] - x, b[1] - y) < 1.02)) continue; placed.push([x, y]); const R = Math.min(.4, d * .95);
        const petals = []; for (let k = 0; k < 8; k++) { const g = new THREE.SphereGeometry(1, 8, 6); g.scale(R * .27, R * .13, .03); g.translate(R * .42, 0, .01); g.rotateZ(k * Math.PI / 4); petals.push(g); } const heart = new THREE.SphereGeometry(R * .17, 10, 6); heart.scale(1, 1, .5); heart.translate(0, 0, .02);
        piece([[slab(star8(R, R * .9, 8), 0, .1, R * .13), PALETTE.deep, -1], [merge(petals), PALETTE.white, 0], [heart, PALETTE.gold, 1]], V3(x, y, .06), { kind: 3, i, s: 1 }); }
    }); }
  const digitsGold = goldM(11.5), digitsFrame = new THREE.Mesh(merge([...outlines, ...backs]), digitsGold); digitsG.add(digitsFrame);

  // ---- welcome sign above "2027": same gold frame and blue glass as the form ----
  const signG = new THREE.Group(); signG.position.set(RX, 18.55, RZ + .2); signG.scale.setScalar(2.75); scene.add(signG);
  const SIGN = [[2.0, -.12], [2.0, .12], [1.70, .42], [-1.70, .42], [-2.0, .12], [-2.0, -.12], [-1.70, -.42], [1.70, -.42]], signGold = goldM(4.1), signGlass = glassM(2.0, .42, 0x0a2688, .86);
  const signStars = [-1, 1].map((s) => { const g = backG(star8(.115), -.01, .05); g.translate(s * 1.74, 0, 0); return g; });
  const signFrame = new THREE.Mesh(merge([frame(SIGN, true, .04, .09), frame(SIGN.map(([x, y]) => [x * .955, y * .84]), true, .011, .04), ...signStars]), signGold), signBack = new THREE.Mesh(backG(SIGN, -.05, .03), signGlass); signBack.renderOrder = 5; signG.add(signFrame, signBack);
  const signTextG = new TextGeometry(lang === 'en' ? 'Welcome!' : 'Xush kelibsiz!', { font: font, size: .47, depth: .04, curveSegments: 8, bevelEnabled: true, bevelSize: .008, bevelThickness: .008, bevelSegments: 2 }); signTextG.computeBoundingBox(); { const b = signTextG.boundingBox, k = Math.min(1, 3.06 / (b.max.x - b.min.x)); signTextG.translate(-(b.min.x + b.max.x) / 2, -.155, .02); signTextG.scale(k, k, 1); }
  const signTextM = new THREE.MeshStandardMaterial({ color: 0xfff1d6, roughness: .35, emissive: 0xffe0b0, emissiveIntensity: .75, transparent: true }), signText = new THREE.Mesh(signTextG, signTextM); signText.renderOrder = 6; signG.add(signText);

  // ---- one mesh, places in a texture ----
  const N = B.length, D = new Float32Array(N * 12), dt = new THREE.DataTexture(D, 3, N, THREE.RGBAFormat, THREE.FloatType); dt.needsUpdate = true;
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(G.p, 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(G.n, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(G.c, 3)); geo.setAttribute('aO', new THREE.Float32BufferAttribute(G.o, 1)); geo.setAttribute('aN', new THREE.Float32BufferAttribute(G.i, 1));
  const placeU = { tJ: { value: dt } }, HEAD_V = `uniform highp sampler2D tJ; attribute float aN; vec3 spin(vec4 q,vec3 v){ return v+2.*cross(q.xyz,cross(q.xyz,v)+q.w*v); }\n`, PLACE_V = 'int jn=int(aN+.5); vec4 j0=texelFetch(tJ,ivec2(0,jn),0), j1=texelFetch(tJ,ivec2(1,jn),0);\n';
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, metalness: 0, roughness: .2, envMapIntensity: 1.15 });
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.tJ = placeU.tJ; sh.vertexShader = HEAD_V + 'attribute float aO; varying float vO; varying vec3 vL; varying vec2 vGlow;\n' + swap(swap(sh.vertexShader, '#include <beginnormal_vertex>', PLACE_V + 'vec3 objectNormal=spin(j1,normal);'), '#include <begin_vertex>', 'vec3 transformed=spin(j1,position)*j0.w+j0.xyz; vO=aO; vL=position+aN*1.7; vGlow=texelFetch(tJ,ivec2(2,jn),0).xy;');
    sh.fragmentShader = 'varying float vO; varying vec3 vL; varying vec2 vGlow;\n' + NOISE + '\n' + swap(swap(swap(sh.fragmentShader, '#include <color_fragment>', '#include <color_fragment>\nfloat zo=n3(vL*22.), kt=n3(vL*5.); diffuseColor.rgb*=mix(.80+.24*kt+.12*zo,1.,vO);'),
      '#include <roughnessmap_fragment>', 'float roughnessFactor=mix(.13+.20*zo*kt,.24+.16*zo,vO);'), '#include <metalnessmap_fragment>', 'float metalnessFactor=vO;');
    sh.fragmentShader = swap(sh.fragmentShader, '#include <emissivemap_fragment>', 'totalEmissiveRadiance+=mix(diffuseColor.rgb*.5*vGlow.y,vec3(1.,.48,.12),vO)*(vGlow.x*vO+vGlow.y);');
    sh.fragmentShader = swap(sh.fragmentShader, '#include <opaque_fragment>', '{ float eY=max(outgoingLight.r,max(outgoingLight.g,outgoingLight.b)); if(eY>1.1) outgoingLight*=mix(1.,(1.1+.5*(1.-exp(-(eY-1.1)*.6)))/eY,1.-vO); }\n#include <opaque_fragment>');
  };
  const depthM = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }); depthM.onBeforeCompile = (sh) => { sh.uniforms.tJ = placeU.tJ; sh.vertexShader = HEAD_V + swap(sh.vertexShader, '#include <begin_vertex>', PLACE_V + 'vec3 transformed=spin(j1,position)*j0.w+j0.xyz;'); };
  const tiles = new THREE.Mesh(geo, mat); tiles.customDepthMaterial = depthM; tiles.frustumCulled = false; tiles.castShadow = tiles.receiveShadow = true; scene.add(tiles);

  // ---- every frame ----
  const _q = new THREE.Quaternion(), _p = V3(), _t = V3(), ROW_Y = [4.14, 3.02, 1.84];
  function update({ t, f, clock, hover, pressed, typed, shake, cam }) {
    const openNow = ease(13.6, 15.2, t) * (1 - ease(18.9, 20.4, t));      // at night the pieces stay clear of the digits
    const sway = shake ? Math.sin(clock * 46) * .07 * shake : 0, pressZ = -.075 * pressed;
    const clearZone = ease(4.6, 6.6, t) * (1 - ease(12.3, 13.4, t));         // while the form is up, pieces pass over it in an arc and not behind the glass
    for (const b of B) {
      let t0, du, tb, du2; const x = (b.T.x + 2) / 4;
      if (b.kind < 3) { t0 = b.kind === 2 ? 3.5 + x * 1.1 + b.r1 * .5 : 1.75 + b.kind * .75 + x * 1.35 + b.r1 * .45; du = 1.5; tb = 12.2 + b.r2 * .28 + Math.hypot(b.T.x, ROW_Y[b.kind] - 1.84) * .06; du2 = 1.7; }
      else { t0 = 12.75 + b.i * .32 + b.r1 * .55; du = 1.6; tb = 19.3 + b.r2 * .65; du2 = 2; }
      const arrive = ease(t0, t0 + du, t), u = Math.min(Math.max((t - tb) / du2, 0), 1), e = arrive * (1 - ease(0, 1, u));
      if (b.kind < 3) _t.set(b.T.x + (b.kind < 2 ? sway : 0), b.T.y + ROW_Y[b.kind], b.T.z + (b.kind === 2 ? pressZ : 0)); else _t.set(b.T.x + RX, b.T.y + RY, b.T.z + RZ);
      let s = b.s;
      if (e < .9999) {
        const a = b.th + PI2 * b.k * f, r = b.R * (1 + .1 * Math.sin(PI2 * b.tk * f + b.tf)), y = b.y + b.to * Math.sin(PI2 * (b.tk + 1) * f + b.tf * 2);
        _p.set(Math.cos(a) * r, y, b.zM + Math.sin(a) * r);
        if (clearZone > 0 && b.kind === 3) { const d = cam.z - _p.z; if (d > 2) { const q = d / cam.z, X = .2 + (_p.x - .2) / q, Y = cam.y + (_p.y - cam.y) / q, w = clearZone * (1 - ease(2.3, 3.7, Math.abs(X))), T = 5, Y0 = .8, Y1 = 8; if (w > 0 && Y < Y1) _p.y = cam.y + (lerp(Y, T + Math.max(Y - Y0, 0) * (Y1 - T) / (Y1 - Y0), w) - cam.y) * q; } }
        _p.sub(_t); const g = 1 - e, w = Math.sin(e * Math.PI) * (u > 0 ? .5 : 1.15), c = Math.cos(w), n = Math.sin(w);
        _t.x += (_p.x * c - _p.y * n) * g; _t.y += (_p.x * n + _p.y * c) * g; _t.z += _p.z * g; if (_t.y < .35) _t.y = .35;
        if (u > 0) { const k = 4 * u * (1 - u) * (1 - u) * 1.5; _t.addScaledVector(b.kick, b.kind < 3 ? k : k * .6); }
        _q.setFromAxisAngle(b.ax, (PI2 * b.an * f + b.af) * g); s = lerp(b.s, b.kind < 3 ? 1.45 * b.s + .35 : 1.0, ease(0, .35, g));
      } else _q.identity();
      if (openNow > 0 && b.kind < 3) { const d = cam.z - _t.z, q = (_t.y - cam.y) / d; if (d > .5 && q > .16) _t.y = lerp(_t.y, cam.y + d * (.16 + .13 * (1 - Math.exp((.16 - q) / .13))), openNow); }
      const o = b.id * 12, goldFlash = Math.exp(-(((t - t0 - du + .12) / .2) ** 2)), burst = b.kind < 3 ? Math.exp(-(((t - 12.28) / .16) ** 2)) : 0;
      D[o] = _t.x; D[o + 1] = _t.y; D[o + 2] = _t.z; D[o + 3] = s; D[o + 4] = _q.x; D[o + 5] = _q.y; D[o + 6] = _q.z; D[o + 7] = _q.w;
      D[o + 8] = .10 + goldFlash * 2.4 + burst * 1.5 + (b.kind === 2 ? hover * .35 : 0) + (b.kind === 3 ? e * .5 : 0); D[o + 9] = burst * .22 + (b.kind === 2 ? hover * .25 + pressed * .5 : 0) + (b.kind === 3 ? e * 1.1 : 0);
    }
    dt.needsUpdate = true;
    const leave = 1 - ease(12.2, 12.55, t), flare = Math.exp(-(((t - 12.25) / .16) ** 2)) * 1.3;
    fields.forEach((m, n) => { const e = ease(2.6 + n * .75, 5.1 + n * .75, t) * leave, u = m.mt.userData.u, on = typed.f === n ? 1 : 0; u.uGrow.value = e; u.uGlow.value = .05 + on * .35 + flare; m.r.visible = e > .001; m.ym.opacity = ease(4.9 + n * .6, 5.8 + n * .6, t) * leave; m.y.visible = m.ym.opacity > .003; m.ym.alphaTest = Math.max(.3 * m.ym.opacity, .001); { const q = m.sh.material.userData.u; q.uGrow.value = ease(3.3 + n * .75, 5.0 + n * .75, t) * leave; q.uGlow.value = on * .55 + flare; m.sh.visible = q.uGrow.value > .003; } m.g.position.x = sway; drawText(n, n ? typed.p : typed.l, on === 1, clock * 1.6 % 1 < .55); });
    { const e = ease(4.3, 6.2, t) * leave, u = buttonGold.userData.u; u.uGrow.value = e; u.uGlow.value = .22 + hover * .5 + pressed * 1.2 + flare; buttonFrame.visible = e > .001; { const q = buttonGlass.material.userData.u; q.uGrow.value = ease(4.6, 6.0, t) * leave; q.uGlow.value = hover * .7 + pressed * 1.6 + flare; buttonGlass.visible = q.uGrow.value > .003; } buttonG.position.z = pressZ; const y = ease(5.4, 6.3, t) * leave; label.visible = y > .01; label.scale.setScalar(Math.max(y, .01)); labelM.emissiveIntensity = .15 + hover * .5 + pressed + flare; }
    { const e = ease(13.6, 15.5, t) * (1 - ease(19.0, 19.9, t)); digitsGold.userData.u.uGrow.value = e; digitsGold.userData.u.uGlow.value = .55 + .15 * Math.sin(PI2 * f * 11); digitsFrame.visible = e > .001; }
    { const e = ease(15.1, 16.4, t) * (1 - ease(18.9, 19.7, t)), y = ease(15.7, 16.4, t) * (1 - ease(18.8, 19.3, t)); signGold.userData.u.uGrow.value = e; signGold.userData.u.uGlow.value = .4; signGlass.userData.u.uGrow.value = ease(15.3, 16.2, t) * (1 - ease(18.9, 19.6, t)); signG.visible = e > .001; signText.visible = y > .01; signTextM.opacity = y; signText.scale.setScalar(lerp(.9, 1, y)); signG.position.y = 18.55 + .08 * Math.sin(PI2 * f * 5); }
  }
  return { fields, button: { g: buttonG, w: 2.55, h: .84 }, update };
}
