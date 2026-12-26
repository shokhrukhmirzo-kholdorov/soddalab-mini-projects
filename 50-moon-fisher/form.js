// The sign-in form, sewn from felt: two panels and a golden button hang from the hook
import * as THREE from 'three';
import { feltMaterial, fuzz, stitches, stitchPath, starGeometry } from './felt.js';
import { Cord, ease, glow } from './utils.js';
import { buildDrips } from './sparks.js';

const V3 = THREE.Vector3, FONT = '"Trebuchet MS","Segoe UI",system-ui,sans-serif', INK = '#07114a';
const W_PANEL = 2.78, H_PANEL = .8, W_BUTTON = 1.78, H_BUTTON = .72, PX = 600 / .7;
const Y_USER = -.74, Y_PASS = -1.7, Y_BUTTON = -2.62;   // below the hook

// a rounded rectangle, w x h with corners r
function roundedRect(w, h, r) { const s = new THREE.Shape(), a = w / 2, b = h / 2; r = Math.min(r, a, b); s.moveTo(-a + r, -b); s.lineTo(a - r, -b); s.absarc(a - r, -b + r, r, -Math.PI / 2, 0); s.lineTo(a, b - r); s.absarc(a - r, b - r, r, 0, Math.PI / 2); s.lineTo(-a + r, b); s.absarc(-a + r, b - r, r, Math.PI / 2, Math.PI); s.lineTo(-a, -b + r); s.absarc(-a + r, -b + r, r, Math.PI, Math.PI * 1.5); return s; }
const outline = (sh, n, inset = 0) => sh.getSpacedPoints(n).map((p) => new V3(p.x, p.y, inset));
// a soft cushion: rings from the outline inwards; inset: distance of the sewn groove, k and n: scalloped edge
const height = (d, inset) => .15 * Math.sqrt(1 - (1 - Math.min(d / .15, 1)) ** 2) - .02 * Math.exp(-(((d - inset) / .028) ** 2)) + .012 * Math.min(1, Math.max(0, d - inset) * 7);
function cushion(w, h, inset, k = 0, n = 0) {
  const r = h / 2, A = 44, B = 74, K = [], s = w / 2 - r, L = 4 * s + 2 * Math.PI * r, P = [], U = [], I = [], nr = 20;
  for (const t of [1, -1]) { for (let i = 0; i < B; i++) K.push([t * (s - 2 * s * i / B), 0, 0, t, 2 * s * i / B + (t > 0 ? 0 : L / 2)]); for (let i = 0; i < A; i++) { const b = i / A * Math.PI; K.push([-t * s, 0, -t * Math.sin(b), t * Math.cos(b), 2 * s + b * r + (t > 0 ? 0 : L / 2)]); } }
  const N = K.length;
  for (const y of [1, -1]) for (let j = 0; j <= nr; j++) { const u = j / nr, d = r * (u < .6 ? (u / .6) ** 1.6 * .5 : .5 + (u - .6) / .4 * .5); for (const [cx, cy, nx, ny, l] of K) { const o = r - d + k * Math.abs(Math.sin(l / L * n * Math.PI)) * Math.max(0, 1 - d / .12); P.push(cx + nx * o, cy + ny * o, y * height(d, inset)); U.push(l, d); } }
  for (let y = 0; y < 2; y++) for (let j = 0; j < nr; j++) for (let i = 0; i < N; i++) { const o = y * (nr + 1) * N, a = o + j * N + i, b = o + j * N + (i + 1) % N, c = a + N, d = b + N; y ? I.push(a, c, b, b, c, d) : I.push(a, b, c, b, d, c); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals();
  const M = g.attributes.normal, F = (nr + 1) * N; for (let i = 0; i < N; i++) { M.setXYZ(i, K[i][2], K[i][3], 0); M.setXYZ(F + i, K[i][2], K[i][3], 0); M.setXYZ(nr * N + i, 0, 0, 1); M.setXYZ(F + nr * N + i, 0, 0, -1); } return g;
}

export function buildForm({ Q, Y, total }) {
  const G = new THREE.Group(), K = Q.text ?? 1, C = (c) => new THREE.Color(c);
  const Z = .165;   // front surface
  const blue = feltMaterial(0x93abee, { name: 'plain', lit: .24, sheenTint: 0xd8e2ff });
  const panel = (n) => {
    const g = new THREE.Group(), geo = cushion(W_PANEL, H_PANEL, .125), m = new THREE.Mesh(geo, blue); m.castShadow = m.receiveShadow = true; g.add(m);
    const a = C(0x8ea8ee), b = C(0xb9caf8);
    g.add(fuzz(geo, Q.amount(13000), { len: .06, width: .0055, seed: 200 + n, lit: .24, tint: (p, nn, o) => { if (p.z > .05 && Math.abs(p.y) < .27 && Math.abs(p.x) < 1.24) return false; o.copy(a).lerp(b, .5 + .5 * Math.sin(p.x * 9 + p.y * 13 + n)); } }));
    const L = outline(roundedRect(W_PANEL - .25, H_PANEL - .25, .275), 160, height(.125, .125) + .006); g.add(stitches(stitchPath(L, L.map(() => new V3(0, 0, 1)), .125), { len: .085, r: .0125, tint: 0xfffaf0, lit: .35 }));
    // divider
    const divider = new THREE.Mesh(new THREE.CapsuleGeometry(.011, .36, 4, 8), feltMaterial(0x28408c, { name: 'plain' })); divider.position.set(-.86, 0, Z + .004); g.add(divider);
    // text
    const pw = W_PANEL - .2, W = Math.round(pw * PX), cv = document.createElement('canvas'); cv.width = W * K; cv.height = 600 * K; const x = cv.getContext('2d'), t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
    const y = new THREE.Mesh(new THREE.PlaneGeometry(pw, .7), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, fog: false })); y.position.z = Z + .012; y.renderOrder = 6; g.add(y);
    let last = '';
    const draw = (m, focused, caret) => {
      const k = m + '|' + focused + caret; if (k === last) return; last = k;
      x.setTransform(K, 0, 0, K, 0, 0); x.clearRect(0, 0, W, 600); x.fillStyle = x.strokeStyle = INK; x.lineWidth = 30; x.lineCap = x.lineJoin = 'round'; x.beginPath();
      if (!n) { x.arc(200, 225, 66, 0, 7); x.fill(); x.beginPath(); x.moveTo(82, 432); x.quadraticCurveTo(82, 314, 200, 314); x.quadraticCurveTo(318, 314, 318, 432); x.closePath(); x.fill(); }
      else { x.roundRect(92, 275, 216, 168, 26); x.fill(); x.beginPath(); x.arc(200, 262, 68, Math.PI, 0); x.stroke(); x.globalCompositeOperation = 'destination-out'; x.beginPath(); x.arc(200, 345, 22, 0, 7); x.fill(); x.fillRect(190, 345, 20, 54); x.globalCompositeOperation = 'source-over'; }
      const filled = m.length > 0, X = 468, room = W - X - 110; x.textBaseline = 'middle'; x.font = `bold ${filled ? 315 : 300}px ${FONT}`; x.letterSpacing = n && filled ? '14px' : '0px';
      const s = filled ? (n ? '•'.repeat(m.length) : m) : Y[n ? 'password' : 'username']; let e = x.measureText(s).width; const fit = Math.min(1, room / e);
      x.save(); x.globalAlpha = !filled && focused ? .5 : 1; x.translate(!filled && focused ? X + 26 : X, 312); x.scale(fit, fit); x.fillText(s, 0, 0); x.restore(); e *= fit;
      if (caret) x.fillRect(filled ? Math.min(X + e + 14, W - 88) : X - 4, 168, 17, 280); t.needsUpdate = true;
    };
    const d = buildDrips(W_PANEL * .86, Q.amount(170), 300 + n, n ? .5 : .55); d.position.set(0, -H_PANEL / 2, .06); g.add(d); G.add(g); return { g, draw, d };
  };
  const P = [panel(0), panel(1)];

  // button
  const buttonBox = new THREE.Group(), cap = new THREE.Group(), capGeo = cushion(W_BUTTON, H_BUTTON, .115, .05, 30), capMat = feltMaterial(0xffa61c, { name: 'plain', lit: .5, sheenTint: 0xffe9b0 });
  const capMesh = new THREE.Mesh(capGeo, capMat); capMesh.castShadow = capMesh.receiveShadow = true; cap.add(capMesh); const a1 = C(0xffa21e), a2 = C(0xffcb62), ZT = Z;
  const capFuzz = fuzz(capGeo, Q.amount(6500), { len: .055, width: .0055, seed: 220, lit: .6, tint: (p, n, o) => { if (p.z > .05 && Math.abs(p.y) < .21 && Math.abs(p.x) < .68) return false; o.copy(a1).lerp(a2, .5 + .5 * Math.sin(p.x * 11)); } }); cap.add(capFuzz);
  { const L = outline(roundedRect(W_BUTTON - .23, H_BUTTON - .23, .245), 120, height(.115, .115) + .006); cap.add(stitches(stitchPath(L, L.map(() => new V3(0, 0, 1)), .115), { len: .078, r: .012, tint: 0xfff6d8, lit: .5 })); }
  { const cv = document.createElement('canvas'); cv.width = 1300 * K; cv.height = 560 * K; const x = cv.getContext('2d'); x.scale(K, K); x.textAlign = 'center'; x.textBaseline = 'middle'; let o = 330; x.font = `bold ${o}px ${FONT}`; const w = x.measureText(Y.signin).width; if (w > 1160) { o *= 1160 / w; x.font = `bold ${o}px ${FONT}`; } x.fillStyle = x.strokeStyle = INK; x.lineWidth = 7; x.lineJoin = 'round'; x.strokeText(Y.signin, 650, 292); x.fillText(Y.signin, 650, 292);
    const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; const p = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 1.4 * 560 / 1300), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, fog: false })); p.position.z = ZT + .014; p.renderOrder = 6; cap.add(p); }
  const capDrips = buildDrips(W_BUTTON * .8, Q.amount(130), 330, .7); capDrips.position.set(0, -H_BUTTON / 2, .05); buttonBox.add(cap, capDrips); G.add(buttonBox);

  // golden cords: [upper owner, x,y, lower owner, x,y]
  const goldMat = new THREE.MeshPhongMaterial({ color: 0xffb83c, emissive: 0xffa030, emissiveIntensity: .6, shininess: 40, specular: 0x8a6a30 }), edgeY = H_PANEL / 2 - .03;
  const E = [P[0].g, P[1].g, buttonBox], CORDS = [[null, 0, 0, 0, -1.02, edgeY], [null, 0, 0, 0, 1.02, edgeY], [0, -1.02, -edgeY, 1, -1.02, edgeY], [0, 1.02, -edgeY, 1, 1.02, edgeY], [1, -.55, -edgeY, 2, -.55, .33], [1, .55, -edgeY, 2, .55, .33]].map((r) => { const i = new Cord(goldMat, .0135, 8, 6); i.castShadow = false; G.add(i); return { i, r }; });
  const beadGeo = new THREE.SphereGeometry(.034, 12, 10); E.forEach((e, n) => { const L = n === 0 ? [[-1.02, edgeY], [1.02, edgeY], [-1.02, -edgeY], [1.02, -edgeY]] : n === 1 ? [[-1.02, edgeY], [1.02, edgeY], [-.55, -edgeY], [.55, -edgeY]] : [[-.55, .33], [.55, .33]]; for (const [a, b] of L) { const s = new THREE.Mesh(beadGeo, goldMat); s.position.set(a, b + .02 * Math.sign(b), 0); s.scale.y = 1.3; e.add(s); } });

  const A = new V3(), B = new V3();

  return {
    group: G, fields: P.map((p) => ({ g: p.g, w: W_PANEL + .1, h: H_PANEL + .1, z: .16 })), button: { g: buttonBox, w: W_BUTTON + .12, h: H_BUTTON + .16, z: .18 },
    // drop: when the parts start to fall, drip: strength of the drops; the hook is the origin of the group
    pose(s, { drop, drip, swing }) {
      const t = s.t; [Y_USER, Y_PASS, Y_BUTTON].forEach((y, n) => {
        const e = E[n], d = Math.max(0, t - drop - (2 - n) * .13), k = n === 1 ? -1 : 1, a = swing * (n + 1) * .5;
        e.position.set(Math.sin(a) * -y * .2 + k * .35 * d, y - 5.4 * d * d + .012 * s.wave(5, n * 1.2), k * .1 * d + .02 * s.wave(4, n)); e.rotation.set(-1.1 * d * d + .02 * s.wave(4, n + 1), .025 * s.wave(3, n * .8), a * .35 + k * .75 * d * d);
        if (n < 2) { const f = s.typed.f === n; P[n].draw(n ? s.typed.p : s.typed.l, f, f && s.clock * 1.6 % 1 < .55); e.position.x += Math.sin(s.clock * 46) * .07 * s.shake; }
        const D = n < 2 ? P[n].d : capDrips; D.u.uA.value = s.clock / total * Math.PI * 2; D.u.uK.value = drip * (d > .05 ? 0 : 1); D.u.uP.value = s.px; D.visible = D.u.uK.value > .01;
      });
      cap.position.z = -.075 * s.pressed + .03 * s.hover; cap.scale.setScalar(1 + .025 * s.hover - .03 * s.pressed); const y = .55 + .25 * s.hover + .9 * s.pressed + .06 * s.wave(9); capMat.userData.u.uLit.value = y; capFuzz.material.userData.u.uLit.value = y;
      G.updateMatrixWorld(true);
      const pulled = ease(drop, drop + .14, t);
      for (const { i, r } of CORDS) { const [u, ax, ay, p, bx, by] = r; if (u === null) A.set(ax, ay, 0); else A.set(ax, ay, 0).applyMatrix4(E[u].matrix); B.set(bx, by, 0).applyMatrix4(E[p].matrix); B.lerp(A, pulled); i.visible = pulled < .99; if (i.visible) i.update((v, o) => { o.lerpVectors(A, B, v); o.y -= .02 * Math.sin(v * Math.PI) * (1 - pulled); }); }
    },
  };
}

// The small bright star on the hook (the bobber)
export function buildBobber({ Q }) {
  const G = new THREE.Group(), g = starGeometry(.2, .085, 100, 12), m = new THREE.Mesh(g, feltMaterial(0xffc040, { name: 'plain', lit: 1.15 })); G.add(m, fuzz(g, Q.amount(1800), { len: .035, width: .004, seed: 9, lit: 1.1, tint: new THREE.Color(0xffd070) }));
  const h = glow(0xffae40, 1.5, .8); h.position.z = -.1; G.add(h); G.userData = { h }; return G;
}
