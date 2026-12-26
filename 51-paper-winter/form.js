// The paper form: two strips, a folded red button and a banner with the greeting
import * as THREE from 'three';
import { ease, lerp, ramp } from './utils.js';
import { text3d } from './text.js';
import { Folded, paperMaterial } from './paper.js';

const FONT = 'Georgia, "Times New Roman", "Noto Serif", serif', INK = '#0d3a33', PX = 600 / .7, PAPER = 0xf4f0e8;
const TEXT = { en: { username: 'Username', password: 'Password', signin: 'Sign in', welcome: 'Welcome!' }, uz: { username: 'Login', password: 'Parol', signin: 'Kirish', welcome: 'Xush kelibsiz!' } };
const overshoot = (x) => { x = Math.min(Math.max(x, 0), 1); return 1 + 2.2 * (x - 1) ** 3 + 1.2 * (x - 1) ** 2; };   // goes slightly too far and comes back

// soft contact shadow under a strip: a, b are half sizes
function contactShadow(a, b, y = .2, z = -.2) {
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uK: { value: 0 }, uB: { value: new THREE.Vector2(a, b) } }, vertexShader: 'varying vec2 v; void main(){ v=position.xy; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'varying vec2 v; uniform float uK; uniform vec2 uB; void main(){ float s=length(max(abs(v)-uB+.12,0.)); float a=1.-smoothstep(0.,.46,s); gl_FragColor=vec4(.012,.05,.085,a*a*uK); }' });
  const o = new THREE.Mesh(new THREE.PlaneGeometry(a * 2 + .8, b * 2 + .8), m); o.position.set(.07, -y, z); o.renderOrder = 1; o.k = (v) => { m.uniforms.uK.value = v; o.visible = v > .004; }; return o;
}

function strip(n, K, Y, m) {
  const g = new THREE.Group(), inner = new THREE.Group(), H = .74, h = H / 2, q = .05, stripShadow = contactShadow(1.72, .38); g.add(inner, stripShadow);
  // middle board
  const o = new THREE.Group(), a = new Folded(21 + n, .5); o.position.x = -1.36; inner.add(o);
  a.board([[0, -h, 0], [2.72, -h, 0], [2.72, h, 0], [0, h, 0]], q, PAPER, { g: .12 }); a.shift().board([[.13, -.30, .022], [.72, -.30, .022], [.72, .30, .022], [.13, .30, .022]], .02, 0xfbf8f1);
  o.add(a.mesh(m.white));
  // left: a tip folded at an angle
  const L = new THREE.Group(), l = new Folded(31 + n, .5); L.position.x = -1.36; inner.add(L);
  l.board([[0, h, .004], [-.50, -h, .004], [0, -h, .004]], q, 0xe9e5dc, { g: .1 }); L.add(l.mesh(m.white));
  // right: a green triangle with a raised middle
  const R = new THREE.Group(), r = new Folded(41 + n, .5), T = [.20, -.02, .15], A = [-.09, h + .025, .03], B = [.03, -h - .025, .03], C = [.52, .06, .03]; R.position.x = 1.36; inner.add(R);
  r.tri(A, B, T, 0x1d6350); r.tri(B, C, T, 0x0f4437); r.tri(C, A, T, 0x2a7a62);
  const z = (p) => [p[0], p[1], p[2] - .06]; r.quad(z(A), z(B), B, A, 0x123f34).quad(z(B), z(C), C, B, 0x0e352b).quad(z(C), z(A), A, C, 0x3c8a72); r.tri(z(A), z(C), z(B), 0x123f34); R.add(r.mesh(m.green));
  // text: dark green ink printed on the paper
  const pw = 2.62, W = Math.round(pw * PX), c = document.createElement('canvas'); c.width = Math.round(W * K); c.height = Math.round(600 * K);
  const x = c.getContext('2d'), t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  const textMat = new THREE.MeshStandardMaterial({ map: t, transparent: true, roughness: .75, alphaTest: .02 }), y = new THREE.Mesh(new THREE.PlaneGeometry(pw, .7), textMat); y.position.set(1.38, 0, .026); y.renderOrder = 2; y.receiveShadow = true; o.add(y);
  // focus thread: a golden line that runs below
  const fibre = new THREE.Mesh(new THREE.BoxGeometry(1.80, .022, .02).translate(.9, 0, 0), m.brass); fibre.position.set(.82, -.265, .012); fibre.castShadow = true; o.add(fibre);
  let last = '';
  const draw = (typed, focused, caret) => {
    const k = typed + '|' + focused + caret; if (k === last) return; last = k;
    x.setTransform(K, 0, 0, K, 0, 0); x.clearRect(0, 0, W, 600); x.fillStyle = x.strokeStyle = INK; x.lineWidth = 30; x.lineCap = x.lineJoin = 'round'; x.save(); x.translate(190, -4); x.scale(1.02, 1.02); x.beginPath();
    if (!n) { x.arc(165, 232, 66, 0, 7); x.fill(); x.beginPath(); x.moveTo(50, 432); x.quadraticCurveTo(50, 318, 165, 318); x.quadraticCurveTo(280, 318, 280, 432); x.closePath(); x.fill(); }
    else { x.roundRect(62, 275, 206, 160, 24); x.fill(); x.beginPath(); x.arc(165, 262, 62, Math.PI, 0); x.stroke(); x.globalCompositeOperation = 'destination-out'; x.beginPath(); x.arc(165, 345, 21, 0, 7); x.fill(); x.fillRect(156, 345, 18, 50); x.globalCompositeOperation = 'source-over'; }
    x.restore();
    const X0 = 680, filled = typed.length > 0, room = W - X0 - 70; x.save(); x.textBaseline = 'middle'; x.font = `bold ${n && filled ? 330 : 300}px ${FONT}`; x.letterSpacing = n && filled ? '14px' : '0px';
    const s2 = filled ? (n ? '•'.repeat(typed.length) : typed) : Y; let e = x.measureText(s2).width; const fit = Math.min(1, room / e);
    x.globalAlpha = filled ? 1 : focused ? .7 : .85; x.translate(X0, 312); x.scale(fit, fit); x.fillText(s2, 0, 0); x.restore(); e *= fit;
    if (caret) { x.fillStyle = '#b3141d'; x.fillRect(filled ? Math.min(X0 + e + 14, W - 60) : X0 - 14, 170, 16, 270); }
    t.needsUpdate = true;
  };
  // p: 0 folded up, 1 unfolded
  const unfold = (p) => {
    g.visible = p > .002; g.scale.setScalar(Math.max(ease(0, .1, p), 1e-3)); const a = overshoot(ramp(p, .12, .8)), b = overshoot(ramp(p, 0, .35)), d = ramp(p, .62, 1), e = ramp(p, .3, .7);
    o.scale.set(Math.max(.02, a), Math.max(.02, b), 1); o.rotation.y = (1 - ease(0, 1, a)) * .9; R.position.x = -1.36 + 2.72 * a; R.rotation.y = -(1 - overshoot(d)) * 2.9; R.scale.setScalar(Math.max(.02, ease(.45, .72, p)));
    L.rotation.y = (1 - overshoot(e)) * 2.9; L.scale.setScalar(Math.max(.02, ease(.15, .4, p))); stripShadow.k(.74 * ease(.4, .95, p)); textMat.opacity = ease(.8, 1, p); y.visible = p > .8;
  };
  return { g, inner, o, fibre, draw, unfold };
}

export async function buildForm(ctx) {
  const Y = TEXT[ctx.lang], K = ctx.Q.text, G = new THREE.Group();
  const m = { white: paperMaterial({ gold: .55, relief: .95, edge: .35, scale: .8, lit: .10 }), green: paperMaterial({ relief: .9, edge: .34 }), red: paperMaterial({ gold: .8, relief: .95, edge: .3, scale: 1.1 }), brass: new THREE.MeshStandardMaterial({ color: 0xf0a83a, metalness: 1, roughness: .32 }) };
  const T = [strip(0, K, Y.username, m), strip(1, K, Y.password, m)];
  T[0].g.position.set(.02, 3.62, 1.2); T[1].g.position.set(.02, 2.68, 1.32); G.add(T[0].g, T[1].g);
  // button: a long hexagon with its ends folded in an X
  const buttonBox = new THREE.Group(), cap = new THREE.Group(), q = new Folded(51, .5), w = .92, u = 1.36, h = .40, z1 = .10, z0 = .03; buttonBox.position.set(0, 1.62, 1.5); const buttonShadow = contactShadow(1.3, .42); buttonBox.add(cap, buttonShadow); G.add(buttonBox);
  q.quad([-w, -h, z0], [w, -h, z0], [w, -.06, z1], [-w, -.06, z1], 0xc41a22, { g: .15 }).quad([-w, -.06, z1], [w, -.06, z1], [w, h, z0], [-w, h, z0], 0xcf2028, { g: .2 });
  for (const s of [1, -1]) { const f = (a, b, c, k, g) => s > 0 ? q.tri(a, b, c, k, { g }) : q.tri(c, b, a, k, { g }), M = [s * (w + .13), 0, .15], U = [s * u, 0, z0], X = [s * w, h, z0], Y = [s * w, -h, z0], Z = [s * w, -.06, z1]; f(Y, U, M, 0x9c0f17, .9); f(U, X, M, 0xd8323a, .5); f(X, Z, M, 0xb0151d, .8); f(Z, Y, M, 0xa81119, .5); }
  const O = [[-w, h], [-u, 0], [-w, -h], [w, -h], [u, 0], [w, h]]; O.forEach((a, i) => { const b = O[(i + 1) % 6]; q.quad([...a, -.07], [...b, -.07], [...b, z0], [...a, z0], 0x7d0b12); });
  cap.add(q.mesh(m.red));
  const cream = new THREE.MeshStandardMaterial({ color: 0xfff3dc, roughness: .6, emissive: 0xffe2b0, emissiveIntensity: .22 });
  const label = await text3d(Y.signin, { size: .37, depth: .035, bevel: .008, width: 1.6, mat: cream }); label.position.set(0, 0, .095); cap.add(label);
  // banner
  const X = new THREE.Group(), xi = new THREE.Group(), xq = new Folded(61, .5), xw = 1.62, xh = .46; const xs = contactShadow(1.8, .5); X.add(xi, xs); G.add(X); X.position.set(0, 2.86, 1.9);
  xq.board([[-xw, -xh, 0], [xw, -xh, 0], [xw, xh, 0], [-xw, xh, 0]], .05, 0xc41a22, { g: .4 }); xi.add(xq.mesh(m.red));
  const tails = [1, -1].map((s) => { const d = new THREE.Group(), e = new Folded(65 + s, .5), P = (a, b, c = -.09) => [s * a, b, c], f = (a, b, c, k) => s > 0 ? e.tri(a, b, c, k, { g: .5 }) : e.tri(c, b, a, k, { g: .5 });
    f(P(-.34, -xh - .16), P(.5, -xh - .16), P(-.34, xh - .16), 0x9c0f17); f(P(.5, -xh - .16), P(.22, -.16), P(-.34, xh - .16), 0xa81119); f(P(.22, -.16), P(.5, xh - .16), P(-.34, xh - .16), 0xb0151d); f(P(-.34, -xh - .16, -.1), P(0, -xh, -.03), P(0, -xh - .16, -.1), 0x5e070d);
    d.add(e.mesh(m.red)); d.position.x = s * xw; xi.add(d); return d; });
  const xt = await text3d(Y.welcome, { size: .42, depth: .04, bevel: .009, width: 2.96, mat: cream }); xt.position.z = .012; xi.add(xt);
  function update(s, grow = 1) {   // grow: the form is bigger on wide screens
    G.scale.setScalar(grow); G.position.y = 2.75 * (1 - grow);
    const t = s.t, B = s.times.press;
    T.forEach((x, n) => {
      const p = ramp(t, 3.0 + n * .3, 4.1 + n * .3) * (1 - ramp(t, B + .32 + (1 - n) * .12, B + .95 + (1 - n) * .12)), focused = s.typed.f === n; x.unfold(p); if (!x.g.visible) return;
      const j = focused ? 1 : 0; x.f = lerp(x.f ?? 0, j, .2);
      x.inner.position.set(Math.sin(s.clock * 46) * .07 * s.shake, .012 * s.wave(5, n * 1.7), .02 * s.wave(7, n) + .16 * x.f); x.inner.rotation.x = .02 * s.wave(5, n * 2 + 1); x.fibre.scale.x = Math.max(.001, x.f); x.fibre.visible = x.f > .01;
      x.draw(n ? s.typed.p : s.typed.l, focused, focused && s.clock * 1.6 % 1 < .55);
    });
    const e = ramp(t, 3.7, 4.5), k = 1 - ramp(t, B + .4, B + .95), bp = overshoot(e) * ease(0, 1, k); buttonBox.visible = bp > .004; buttonShadow.k(.7 * ease(.4, 1, bp));
    buttonBox.scale.set(Math.max(.01, bp), Math.max(.01, Math.min(1.05, overshoot(ramp(t, 3.7, 4.1)) * ease(0, .6, k))), 1); buttonBox.rotation.x = (1 - ease(0, 1, e)) * 1.4 - (1 - k) * 1.3;
    cap.position.z = -.15 * s.pressed + .05 * s.hover; cap.scale.setScalar(1 - .03 * s.pressed + .02 * s.hover); cream.emissiveIntensity = .22 + .2 * s.hover;
    // banner
    const y = ramp(t, B + .85, B + 1.55), leave = 1 - ramp(t, B + 2.65, B + 3.02), xo = overshoot(y) * ease(0, 1, leave); X.visible = xo > .004; xs.k(.62 * ease(.4, 1, xo));
    if (X.visible) { X.scale.set(Math.max(.01, .84 * xo), Math.max(.01, .84 * overshoot(ramp(y, 0, .5)) * ease(0, .5, leave)), .84); X.position.x = -.2; X.position.y = 3 + .8 * ease(0, 1, ramp(t, B + 1.6, B + 2.8)) + .03 * s.wave(6); X.rotation.set((1 - ease(0, 1, y)) * -1.3, .05 * s.wave(4, 1), 0); tails.forEach((d, i) => { d.rotation.y = (i ? -1 : 1) * ((1 - overshoot(ramp(y, .5, 1))) * 1.5 + .16 + .08 * s.wave(6, i)); }); }
  }
  return { group: G, banner: X, update, fields: T.map((x) => ({ g: x.g, w: 3.1, h: .8, z: .05 })), button: { g: buttonBox, w: 2.6, h: .84, z: .1 } };
}
