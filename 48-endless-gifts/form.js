// The form: two shallow trays, a red velvet button, small gifts around them, and the greeting ribbon
import * as THREE from 'three';
import { ease, lerp } from './utils.js';
import { pattern } from './pattern.js';
import { text3d } from './text.js';
import { bodyGeometry, bandGeometry, roundPath, paperMaterial, velvetMaterial, goldBandMaterial, goldRibbonMaterial, bowGeometry, buildBox, crossRibbon } from './box.js';
import { Ribbon } from './ribbon.js';
import { GREEN, PINK, L1, L2 } from './gifts.js';

const TAU = 6.283185307, PI = Math.PI;
export const goldMaterial = () => new THREE.MeshPhysicalMaterial({ color: 0xe2a23c, metalness: 1, roughness: .24, clearcoat: .4, clearcoatRoughness: .2 });
const plushMaterial = () => pattern(new THREE.MeshPhysicalMaterial({ color: 0x960d18, roughness: .72, sheen: 1, sheenRoughness: .35, sheenColor: new THREE.Color(0xff5a55), side: THREE.DoubleSide }), 'plush', 'float k=fb3(vP*5.), z=n3(vP*160.); diffuseColor.rgb*=(.78+.4*k)*(.86+.2*z); slH=z*.0012; slR=.9+.2*k;');

// a plate with eight corners and bevelled edges
const bevelPlate = (w, h, c, q, f = .035) => { const s = new THREE.Shape(), a = w / 2 - f, b = h / 2 - f; c -= f * .4; s.moveTo(-a + c, -b); s.lineTo(a - c, -b); s.lineTo(a, -b + c); s.lineTo(a, b - c); s.lineTo(a - c, b); s.lineTo(-a + c, b); s.lineTo(-a, b - c); s.lineTo(-a, -b + c); s.closePath(); const g = new THREE.ExtrudeGeometry(s, { depth: q - f * 2, bevelEnabled: true, bevelSize: f, bevelThickness: f, bevelSegments: 4 }); g.translate(0, 0, f - q); return g; };

export async function buildForm({ scene, Q, lang }) {
  const en = lang === 'en', G = new THREE.Group(); scene.add(G);
  const goldM = goldMaterial(), bandM = goldBandMaterial(0xeccc74, 15), bowM = goldRibbonMaterial(), K = Q.text;
  const M = (g, m, parent, shadow = true) => { const o = new THREE.Mesh(g, m); o.castShadow = o.receiveShadow = shadow; parent.add(o); return o; };

  // ---- tray ----
  const tray = (w, h, outside, icon, place) => {
    const goldM = goldMaterial(), bandM = goldBandMaterial(0xeccc74, 15);   // own copies: every tray fades in by itself
    const g = new THREE.Group(), b = new THREE.Group(); b.rotation.x = PI / 2; b.position.z = -.40; g.add(b); G.add(g);
    const lining = velvetMaterial(0xf3e4cc); lining.emissive = new THREE.Color(0xf0c890); const q = bodyGeometry({ w, d: h, h: .44, c: .2, t: .095 }); for (const [a, m] of [[q.outer, outside], [q.inner, lining]]) M(a, m, b).castShadow = false;   // no hard shadow inside a field
    // the buckles in the middle hold the top and bottom edges
    for (const e of [1, -1]) { const y = roundPath([[0, e * (h / 2 + .012)], [.455, e * (h / 2 + .012)], [.455, e * (h / 2 - .125)], [.30, e * (h / 2 - .125)]], .05, 5); if (e < 0) y.reverse(); M(bandGeometry(y, .32, .024), bandM, b).castShadow = false; const t = M(new THREE.SphereGeometry(.042, 20, 14), goldM, g); t.castShadow = false; t.scale.z = .5; t.position.set(0, e * (h / 2 - .06), .075); }
    // golden icon and divider
    const x0 = -w / 2 + .44, z0 = -.285; const iconG = new THREE.Group(); iconG.position.set(x0, 0, z0); g.add(iconG);
    if (icon === 'person') { const b1 = M(new THREE.SphereGeometry(.092, 28, 20), goldM, iconG); b1.scale.z = .6; b1.position.set(0, .105, .02); const s = new THREE.Shape(); s.moveTo(-.165, -.17); s.bezierCurveTo(-.17, .02, -.08, .015, 0, .015); s.bezierCurveTo(.08, .015, .17, .02, .165, -.17); s.closePath(); M(new THREE.ExtrudeGeometry(s, { depth: .03, bevelEnabled: true, bevelSize: .016, bevelThickness: .02, bevelSegments: 4, curveSegments: 16 }), goldM, iconG); }
    else { const t = M(bevelPlate(.30, .235, .04, .08, .02), goldM, iconG); t.position.set(0, -.075, .075); const h1 = M(new THREE.TorusGeometry(.088, .026, 12, 28, PI), goldM, iconG); h1.position.set(0, .07, .035); for (const e of [1, -1]) { const u = M(new THREE.CylinderGeometry(.026, .026, .06, 12), goldM, iconG); u.position.set(e * .088, .045, .035); } const holeM = M(new THREE.CircleGeometry(.028, 16), new THREE.MeshBasicMaterial({ color: 0x2a1208 }), iconG, false); holeM.position.set(0, -.06, .078); const k2 = M(new THREE.PlaneGeometry(.022, .075), holeM.material, iconG, false); k2.position.set(0, -.10, .078); }
    const divider = M(new THREE.BoxGeometry(.016, h * .5, .018), goldM, g); divider.position.set(x0 + .30, 0, z0 + .01);
    // text
    const pw = w - 1.02, ph = .70, W = Math.round(pw * 600 / ph), c = document.createElement('canvas'); c.width = Math.round(W * K); c.height = Math.round(600 * K); const x = c.getContext('2d'), tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 8; let last = '';
    const textMesh = M(new THREE.PlaneGeometry(pw, ph), new THREE.MeshBasicMaterial({ map: tx, transparent: true, depthWrite: false }), g, false); textMesh.position.set(x0 + .37 + pw / 2, 0, -.295); textMesh.renderOrder = 2;
    const draw = (text, hint, focused, caret) => { const k = `${text}|${focused}|${caret}`; if (k === last) return; last = k; x.setTransform(K, 0, 0, K, 0, 0); x.clearRect(0, 0, W, 600); const secret = icon !== 'person' && text; x.textBaseline = 'middle'; x.font = secret ? 'bold 330px "Segoe UI",Arial,sans-serif' : 'bold 305px "Segoe UI",Arial,sans-serif'; x.letterSpacing = secret ? '14px' : '0px';
      const m = secret ? '•'.repeat(text.length) : text || hint, textW = x.measureText(m).width, room = W - 90, sx = Math.min(1, room / Math.max(1, textW)); x.save(); x.translate(30, 0); x.scale(sx, 1); x.shadowColor = 'rgba(255,240,215,.9)'; x.shadowOffsetY = 7 * K; x.shadowBlur = 0; x.fillStyle = text ? '#2c120a' : focused ? 'rgba(74,34,20,.55)' : '#4a2214'; x.fillText(m, 0, 312); x.restore(); x.letterSpacing = '0px';
      if (focused && caret) { x.fillStyle = '#a3131c'; x.fillRect(34 + (text ? textW * sx : 0), 160, 18, 290); } tx.needsUpdate = true; };
    const faded = [outside, lining, goldM, bandM]; for (const m of faded) { m.transparent = true; m.forceSinglePass = true; }
    const parts = []; g.traverse((o) => { if (faded.includes(o.material)) parts.push(o); });
    // a: the tray, i: icon and divider, l: text. A finished tray is drawn before everything else that is see-through
    const appear = (a, i, l) => { for (const m of faded) m.opacity = a; for (const o of parts) o.renderOrder = a < 1 ? 0 : -1; iconG.scale.setScalar(Math.max(.001, i)); divider.scale.y = Math.max(.001, i); textMesh.material.opacity = l; };
    return { g, draw, appear, lining, place, w, h, f: { g, w: w - .2, h: h - .16, z: -.2 } };
  };
  const A = tray(3.55, .98, paperMaterial(GREEN), 'person', L1), B = tray(3.64, .98, paperMaterial(PINK), 'lock', L2);

  // ---- button ----
  const T = new THREE.Group(), press = new THREE.Group(); T.add(press); G.add(T); const TW = 2.5, TH = .92;
  M(bevelPlate(TW, TH, .16, .46, .05), plushMaterial(), press); const rim = bevelPlate(TW + .05, TH + .05, .17, .09, .03); for (const z of [-.05, -.34]) { const o = M(rim, bandM, press); o.position.z = z - .02; }
  for (const e of [1, -1]) { const y = roundPath([[-.44, -TH / 2 - .014], [.014, -TH / 2 - .014], [.014, TH / 2 + .014], [-.44, TH / 2 + .014]], .05, 5); const o = M(bandGeometry(y, .17, .026, 0), bandM, press); o.rotation.set(PI / 2, 0, 0); o.scale.z = -1; o.position.x = e * (TW / 2 - .19); }
  const label = await text3d(en ? 'Sign in' : 'Kirish', { size: .45, depth: .07, bevel: .012, mat: goldM, smooth: 6 }); label.material = goldMaterial(); label.material.color.set(0xffd488); label.material.metalness = .7; label.material.emissive = new THREE.Color(0xffb450); label.material.emissiveIntensity = .30; label.position.set(0, -.04, .01); label.castShadow = true; press.add(label);
  const bow = M(bowGeometry({ L: .66, H: .42, W: .36, fineness: .8 }), bowM, press); bow.position.set(0, TH / 2 + .06, -.08); bow.rotation.x = .25;
  const tails = [1, -1].map((e) => { const o = new Ribbon(bowM, .24, 40, 4); press.add(o); o.e = e; return o; });

  // ---- small gifts ----
  const greenM = paperMaterial(0x9db89a), pinkM = paperMaterial(0xe59aa4), smallBow = bowGeometry({ L: .38, H: .30, W: .28, fineness: .5 });
  const GIFTS = [[-1.66, 2.36, -.3, 0], [1.70, 2.30, -.25, 1], [-1.74, -1.12, .15, 1], [1.76, -1.30, .2, 0], [-2.7, .5, -.6, 1], [2.75, .1, -.7, 0], [2.9, 2.3, -1, 0], [-2.95, -2.0, -.4, 0]].map(([x, y, z, p], i) => { const q = buildBox({ w: .56, d: .56, h: .46, c: .035, outside: p ? pinkM : greenM, lining: greenM, lidH: .15, overhang: .02, t: .04 }); crossRibbon(q, .13, bowM); const o = M(smallBow, bowM, q.lidInner); o.position.y = .19; o.rotation.y = -.7; const g = new THREE.Group(); q.group.position.y = -.25; g.add(q.group); scene.add(g); return { g, x, y, z, i }; });

  let k = 1, wide = 1;
  return { fields: [A.f, B.f], button: { g: press, w: TW, h: TH, z: .03 },
    resize(aspect) { k = aspect > 1 ? 1.46 : 1; wide = aspect > 1 ? 1.55 : 1; G.scale.setScalar(k); return k; },
    update(s, B0) {
      const t = s.t, y = s.typed, caret = s.clock * 1.6 % 1 < .55, leave = ease(B0 + .25, B0 + 1.25, t), tremble = Math.sin(s.clock * 46) * .07 * (s.shake || 0);
      const shown = t > 5.3 && t < B0 + 2.2, fly = 6 * Math.max(0, t - B0 - .9) ** 2; G.visible = shown;   // fly: the trays and small gifts leave the picture before they are hidden
      A.g.visible = t >= 5.34; B.g.visible = t >= 5.5; T.visible = t > 5.25;
      if (shown) for (const [i, q] of [[0, A], [1, B]]) { const e = i ? 1 : -1, f = y.f === i, bob = Math.sin(s.wave(3, i)) * .02 * ease(5.8, 6.6, t); q.draw(i ? y.p : y.l, i ? (en ? 'Password' : 'Parol') : en ? 'Username' : 'Login', f, caret); q.lining.emissiveIntensity = f ? .07 : .02; const t0 = i ? 5.5 : 5.34; q.appear(ease(t0, t0 + .26, t), ease(t0 + .1, t0 + .42, t), ease(t0 + .12, t0 + .4, t)); const o = .05 * Math.sin(PI * ease(i ? 5.74 : 5.34, i ? 6.2 : 5.8, t));
        q.g.position.set(q.place.x + e * (3.6 * leave * leave + fly) + tremble, q.place.y + 1.5 * leave + bob, .02 + (f ? .05 : 0) + .4 * Math.sin(PI * leave)); q.g.rotation.set(-.9 * leave, e * 1.1 * leave, -e * .5 * leave); q.g.scale.setScalar(1 + o); }
      const c = ease(5.25, 6.2, t); T.position.set(0, lerp(-2.75, -1.50, c) + Math.sin(PI * c) * .25 - 1.5 * leave * leave, .02 + .5 * Math.sin(PI * c)); T.rotation.set(.12 * (1 - c) + 1.2 * leave, (1 - c) * 2.6, 0); T.scale.setScalar(Math.max(.001, lerp(.08, 1, c) * ease(5.42, 5.66, t) * (1 - ease(0, .8, leave))));
      press.position.z = -.12 * s.pressed + .04 * s.hover; press.position.y = Math.sin(s.wave(3, 2)) * .015; press.scale.setScalar(1 + .02 * s.hover);
      if (shown) for (const o of tails) o.update((u, p, b) => { const w = Math.sin(TAU * (u * 1.1) - s.f * TAU * 9 + o.e); p.set(o.e * (.05 + 1.72 * u), TH / 2 + .07 + .10 * Math.sin(u * PI * 1.1) - .42 * u * u + .10 * w * u, -.16 + .1 * Math.sin(u * 5) - .22 * u); const a = .5 + 1.1 * Math.sin(u * 4.5 + o.e); b.set(0, Math.cos(a), Math.sin(a)); return .5 + .5 * ease(0, .15, u); });
      for (const v of GIFTS) { const i = v.i, a = ease(4.3 + i * .12, 5.5 + i * .12, t), b = ease(B0 + .1 + i * .04, B0 + 1.3 + i * .04, t); v.g.visible = a > 0 && t < B0 + 2.2; if (!v.g.visible) continue; const x = v.x * wide * (1 + .8 * b) + Math.sign(v.x) * fly, yy = v.y * (wide > 1 ? 1.12 : 1) - (wide === 1 && i === 2 ? .55 : 0) + Math.sin(s.wave(4, i * 1.9)) * .06;
        v.g.position.set(lerp(i % 2 ? .5 : -.3, x, a), lerp(-.3, yy, a) + Math.sin(PI * a) * .7 + b * b * 3, lerp(.6, v.z - (wide > 1 && i < 2 ? .75 : 0), a) + Math.sin(PI * a) * .6); v.g.scale.setScalar(Math.max(.001, ease(0, .5, a) * (1 - .6 * b)) * (wide > 1 ? 1.25 : 1)); v.g.rotation.set(.42 + .08 * Math.sin(s.wave(3, i)), .7 + i * 1.3 + 3 * (1 - a) + s.t * .16 + b * 2, .16 * (i % 2 ? 1 : -1)); }
    } };
}

// ---- greeting: golden letters on a red satin ribbon, fixed to the camera ----
export async function buildGreeting({ parent, red, lang }) {
  const g = new THREE.Group(); parent.add(g); const L = new Ribbon(red, .36, 90, 6); L.castShadow = false; g.add(L);
  const m = goldMaterial(); m.emissive = new THREE.Color(0xffb84a); m.emissiveIntensity = .55; const y = await text3d(lang === 'en' ? 'Welcome!' : 'Xush kelibsiz!', { size: .25, depth: .03, bevel: .006, mat: m, smooth: 6 }); y.geometry.computeBoundingBox(); const e0 = y.geometry.boundingBox.max.x - y.geometry.boundingBox.min.x, k = Math.min(1.15, 1.62 / e0); y.scale.setScalar(k); y.position.set(0, -.012, .045); g.add(y);
  // from: a point inside the golden box, seen from the camera; the ribbon unfolds out of it and folds back into it
  return { g, update(s, k1, k2, from) { const open = k1 * (1 - k2); g.visible = open > .001; if (!g.visible) return; g.position.lerpVectors(from, g.position, ease(0, .8, open)); g.scale.multiplyScalar(ease(0, .8, open));
      L.update((u, p, b) => { const x = (u * 2 - 1), q = Math.max(0, Math.abs(x) - .60) / .40, w = Math.sin(q * 5 - s.t * 2.6); p.set(x * 1.45 * Math.max(.02, open), .13 * w * q + .04 * q, -.14 * q + .16 * Math.sin(q * 4 - s.t * 2) * q); const a = .9 * q * Math.sin(q * 4 + s.t * 1.6); b.set(0, Math.cos(a), Math.sin(a)); return 1; });
      const o = Math.min(1, open * 1.02); y.scale.set(k * o, k * o, k * Math.max(.01, o)); y.visible = o > .01; } };
}
