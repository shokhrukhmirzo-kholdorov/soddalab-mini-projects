// Hanging boards: username and password fields, velvet button, chains
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { pattern, wood, ease } from './utils.js';
import { scroll, velvet } from './stage.js';

export const TX = -.72, TW = 3.3, TH = .98, TOP = 10.2, ROWS = [5.72, 4.46, 3.3];
const TW2 = 2.35, TH2 = .8;
const FONT = 'Georgia, "Times New Roman", serif';

function frame(w, h, q, depthZ, mat) {     // frame with rounded corners
  const rounded = (S, a, b, r) => { S.moveTo(-a + r, -b); S.lineTo(a - r, -b); S.quadraticCurveTo(a, -b, a, -b + r); S.lineTo(a, b - r); S.quadraticCurveTo(a, b, a - r, b); S.lineTo(-a + r, b); S.quadraticCurveTo(-a, b, -a, b - r); S.lineTo(-a, -b + r); S.quadraticCurveTo(-a, -b, -a + r, -b); };
  const s = new THREE.Shape(); rounded(s, w / 2, h / 2, .12); const t = new THREE.Path(); rounded(t, w / 2 - q, h / 2 - q, .07); s.holes.push(t);
  const g = new THREE.ExtrudeGeometry(s, { depth: depthZ, bevelEnabled: true, bevelThickness: .035, bevelSize: .03, bevelSegments: 5, curveSegments: 10 });
  g.translate(0, 0, -depthZ / 2); const m = new THREE.Mesh(g, mat); m.castShadow = m.receiveShadow = true; return m;
}

export function buildBoards(scene, { goldMat }, { lang = 'en', sharp = 1 } = {}) {
  const LABELS = lang === 'uz' ? ['Login', 'Parol', 'Kirish'] : ['Username', 'Password', 'Sign in'];
  const woodX = wood(0x7a4420, 'x', { density: 1.6, dark: .35, r: .4, lacquer: .6 });
  const g0 = new THREE.Group(), g1 = new THREE.Group(), g2 = new THREE.Group(); g0.position.set(TX, TOP, 0); g0.scale.setScalar(.9); scene.add(g0);
  g1.position.y = ROWS[0] - TH / 2 - TOP; g0.add(g1); g2.position.y = ROWS[1] - TH / 2 - (ROWS[0] - TH / 2); g1.add(g2);

  // chain from y0 to y1 at each x
  const link = new THREE.TorusGeometry(.052, .0165, 8, 18); link.scale(.72, 1.25, 1);
  function chain(host, xs, y0, y1) {
    const n = Math.max(1, Math.round((y0 - y1) / .098)), m = new THREE.InstancedMesh(link, goldMat, n * xs.length), o = new THREE.Object3D(); let k = 0;
    for (const x of xs) for (let i = 0; i < n; i++) { o.position.set(x, y0 + (y1 - y0) * (i + .5) / n, 0); o.rotation.y = i % 2 ? 1.2 : -.35; o.updateMatrix(); m.setMatrixAt(k++, o.matrix); }
    m.castShadow = true; m.frustumCulled = false; host.add(m);
  }
  const X1 = [-1.18, 1.18], X2 = [-.82, .82];
  chain(g0, X1, 0, ROWS[0] + TH / 2 - TOP); chain(g1, X1, .03, ROWS[1] + TH / 2 - (ROWS[0] - TH / 2) - .03); chain(g2, X2, .03, ROWS[2] + TH2 / 2 - (ROWS[1] - TH / 2) - .03);

  const corners = (w, h) => {
    const g = new THREE.Group();
    for (const sx of [-1, 1]) for (const sy of [-1, 1]) {
      const m = new THREE.Mesh(scroll([[-.12, .02, .1, 0, 1.3, 1], [.02, -.12, .09, 1.57, 1.3, -1], [-.3, .035, .055, 0, 1.2, 1], [.035, -.27, .05, 1.57, 1.2, -1]], .0135), goldMat);
      m.position.set(sx * (w / 2 - .06), sy * (h / 2 - .06), .1); m.scale.set(sx, sy, 1); m.castShadow = true; g.add(m); }
    return g;
  };

  // ---- fields ----
  const fields = [0, 1].map((i) => {
    const g = new THREE.Group(); (i ? g1 : g0).add(g); g.position.y = i ? ROWS[1] - (ROWS[0] - TH / 2) : ROWS[0] - TOP;
    g.add(frame(TW, TH, .13, .13, woodX)); const inner = frame(TW - .23, TH - .23, .022, .03, goldMat); inner.position.z = .055; g.add(inner); g.add(corners(TW, TH));
    const c = document.createElement('canvas'); c.width = 1536 * sharp; c.height = 384 * sharp; const x = c.getContext('2d');
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
    const glowU = { uF: { value: 0 } };
    const pm = pattern(new THREE.MeshStandardMaterial({ map: t, roughness: .88 }), 'parchment', `float a=fb3(vP*vec3(2.2,3.,1.)+${i * 7}.), b=n3(vP*vec3(60.,14.,1.)); diffuseColor.rgb*=(.74+.42*a)*(.94+.1*b);
      vec2 e=abs(vP.xy)-vec2(${((TW - .27) / 2).toFixed(3)},${((TH - .27) / 2).toFixed(3)}); float ch=smoothstep(-.3,0.,max(e.x,e.y)); diffuseColor.rgb*=1.-.5*ch*(.5+a); slH=b*.002+a*.012; totalEmissiveRadiance+=vec3(1.,.62,.2)*uF*(.05+.5*ch*ch);`, { uniforms: glowU, head: 'uniform float uF;' });

    const p = new THREE.Mesh(new THREE.PlaneGeometry(TW - .22, TH - .22, 1, 1), pm); p.position.z = .03; p.receiveShadow = true; g.add(p);
    const back = new THREE.Mesh(new THREE.BoxGeometry(TW - .2, TH - .2, .04), woodX); back.position.z = -.02; back.castShadow = true; g.add(back);
    let lastDrawn = null;
    // text: value, cursor: 0/1, focused: 0..1
    function draw(text, cursor, focused) {
      glowU.uF.value = focused; const k = text + '|' + cursor; if (k === lastDrawn) return; lastDrawn = k;
      const W = 1536, H = 384; x.setTransform(sharp, 0, 0, sharp, 0, 0); x.fillStyle = '#ecd2a0'; x.fillRect(0, 0, W, H);
      x.strokeStyle = x.fillStyle = '#4a240c'; x.lineWidth = 15; x.lineCap = 'round'; x.lineJoin = 'round';
      if (!i) { x.beginPath(); x.arc(190, 138, 50, 0, 7); x.fill(); x.beginPath(); x.moveTo(94, 292); x.bezierCurveTo(94, 176, 286, 176, 286, 292); x.closePath(); x.fill(); }
      else { x.beginPath(); x.roundRect(112, 176, 156, 124, 20); x.fill(); x.lineWidth = 24; x.beginPath(); x.arc(190, 152, 48, Math.PI, 0); x.moveTo(142, 152); x.lineTo(142, 184); x.moveTo(238, 152); x.lineTo(238, 184); x.stroke(); x.fillStyle = '#ecd2a0'; x.beginPath(); x.arc(190, 226, 17, 0, 7); x.fill(); x.fillRect(182, 230, 16, 38); }
      x.fillStyle = '#5c3315'; x.fillRect(344, 84, 5, 216);
      x.textBaseline = 'middle'; let u = 0; const X0 = 404;
      if (text) {
        if (i) { x.fillStyle = '#2a1004'; const n = text.length, s = Math.min(68, 1010 / n); for (let j = 0; j < n; j++) { x.beginPath(); x.arc(X0 + 22 + j * s, 194, Math.min(27, s * .39), 0, 7); x.fill(); } u = n * s; }
        else { x.fillStyle = '#2a1004'; let f = 192; x.font = `bold ${f}px ${FONT}`; u = x.measureText(text).width; if (u > 1020) { f *= 1020 / u; x.font = `bold ${f}px ${FONT}`; u = 1020; } x.fillText(text, X0, 198); }
      } else { x.fillStyle = cursor === 2 ? '#7a5630' : '#43200a'; x.font = `bold 192px ${FONT}`; x.globalAlpha = focused > .5 ? .55 : 1; x.fillText(LABELS[i], X0 + (focused > .5 ? 12 : 0), 198); x.globalAlpha = 1; }
      if (cursor === 1) { x.fillStyle = '#a3260f'; x.fillRect(X0 + u + 8, 108, 9, 172); }
      t.needsUpdate = true;
    }
    return { g, draw, w: TW - .25, h: TH - .25 };
  });

  // ---- button ----
  const tg = new THREE.Group(); tg.position.y = ROWS[2] - (ROWS[1] - TH / 2); g2.add(tg);
  tg.add(frame(TW2, TH2, .1, .14, goldMat)); { const m = frame(TW2 - .21, TH2 - .21, .018, .04, goldMat); m.position.z = .075; tg.add(m); } tg.add(corners(TW2 + .04, TH2 + .04));
  const pad = new THREE.Group(); tg.add(pad);
  const bg = new RoundedBoxGeometry(TW2 - .18, TH2 - .18, .16, 10, .07); { const p = bg.attributes.position; for (let i = 0; i < p.count; i++) if (p.getZ(i) > 0) { const a = p.getX(i) / (TW2 / 2 - .09), b = p.getY(i) / (TH2 / 2 - .09); p.setZ(i, p.getZ(i) + .03 * Math.max(0, 1 - a ** 4) * Math.max(0, 1 - b * b)); } bg.computeVertexNormals(); }
  const bm = velvet(0xa30f16, new THREE.Color(1, .3, .22)); bm.emissive = new THREE.Color(0x5a0505); bm.emissiveIntensity = 0;
  const yb = new THREE.Mesh(bg, bm); yb.castShadow = yb.receiveShadow = true; pad.add(yb);
  { const c = document.createElement('canvas'); c.width = 1024 * sharp; c.height = 288 * sharp; const x = c.getContext('2d'); x.scale(sharp, sharp); x.fillStyle = '#000'; x.fillRect(0, 0, 1024, 288); x.fillStyle = '#fff'; x.font = `bold 176px ${FONT}`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(LABELS[2], 512, 146);
    const a = new THREE.CanvasTexture(c); a.anisotropy = 8;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(TW2 - .3, (TW2 - .3) * 288 / 1024), new THREE.MeshStandardMaterial({ color: 0xffc865, metalness: .55, roughness: .38, alphaMap: a, transparent: true, emissive: 0xffb040, emissiveIntensity: .32 })); m.position.z = .116; pad.add(m); }

  // ---- welcome sign: same style as the button, comes down on chains after sign-in ----
  const sign = new THREE.Group(), SW = 3.5, SH = 1.0, SY = 6.5; sign.position.set(.12, SY, .8); sign.visible = false; scene.add(sign);
  sign.add(frame(SW, SH, .11, .14, goldMat)); { const m = frame(SW - .23, SH - .23, .02, .04, goldMat); m.position.z = .075; sign.add(m); } sign.add(corners(SW + .04, SH + .04)); chain(sign, [-1.3, 1.3], 6, SH / 2);
  const sm = velvet(0xa30f16, new THREE.Color(1, .3, .22)); sm.emissive = new THREE.Color(0x5a0505); sm.emissiveIntensity = .55; { const p = new THREE.Mesh(new RoundedBoxGeometry(SW - .2, SH - .2, .14, 6, .06), sm); p.castShadow = p.receiveShadow = true; sign.add(p); }
  { const c = document.createElement('canvas'); c.width = 1536 * sharp; c.height = 384 * sharp; const x = c.getContext('2d'); x.scale(sharp, sharp); x.fillStyle = '#000'; x.fillRect(0, 0, 1536, 384); x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle';
    const s = lang === 'uz' ? 'Xush kelibsiz!' : 'Welcome!'; let f = 230; x.font = `bold ${f}px ${FONT}`; f *= Math.min(1, 1440 / x.measureText(s).width); x.font = `bold ${f}px ${FONT}`; x.fillText(s, 768, 196);
    const a = new THREE.CanvasTexture(c); a.anisotropy = 8; const m = new THREE.Mesh(new THREE.PlaneGeometry(SW - .34, (SW - .34) / 4), new THREE.MeshStandardMaterial({ color: 0xffd27a, metalness: .3, roughness: .4, alphaMap: a, transparent: true, emissive: 0xffbe5a, emissiveIntensity: .62 })); m.position.z = .085; sign.add(m); }
  function welcome(t) {   // drops, swings a little, lifts away before the curtain closes
    sign.visible = t > 13.7 && t < 18.75; if (!sign.visible) return;
    const u = t - 14.45, q = ease(13.7, 14.45, t), k = ease(17.75, 18.7, t); sign.position.y = SY + 5 * (1 - q) + 5 * k * k + (u > 0 ? -.16 * Math.exp(-4 * u) * Math.sin(u * 13) : 0);
    const v = Math.max(0, t - 14.2); sign.rotation.set(.03 * Math.exp(-1.2 * v) * Math.sin(v * 5), 0, .045 * Math.exp(-.9 * v) * Math.sin(v * 5.4) + .006 * Math.sin(v * 2.1));
  }

  // d: { drop (height offset), a: [b0, b1, b2] (z angles), e (x angle), pressed 0..1, hover 0..1 }
  function update(d) {
    g0.visible = d.drop < 8.6; g0.position.y = TOP + d.drop; g0.rotation.set(d.e, 0, d.a[0]); g1.rotation.set(-d.e * 1.6, 0, d.a[1]); g2.rotation.set(d.e * 1.2, 0, d.a[2]);
    pad.position.z = .06 - .085 * d.pressed; bm.emissiveIntensity = .5 * d.hover + 1.2 * d.pressed; pad.scale.setScalar(1 + .015 * d.hover);
  }
  return { update, welcome, fields, button: { g: tg, w: TW2, h: TH2 }, g0 };
}
