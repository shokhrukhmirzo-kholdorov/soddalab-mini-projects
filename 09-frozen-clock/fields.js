// Glass form fields: canvas text on glass, a 3D button and the welcome text
import * as THREE from 'three';
import { FontLoader } from 'three/addons/loaders/FontLoader.js';
import { TextGeometry } from 'three/addons/geometries/TextGeometry.js';
import { ease, lerp } from './utils.js';

// ---------- text ----------
const fontCache = {}, glyphs = (s) => String(s).replace(/[ʻʼ`]/g, (c) => c === 'ʼ' ? '’' : '‘');
// font: gentilis | helvetiker | optimer, then _bold or _regular
export function loadFont(name = 'gentilis_bold') {
  return fontCache[name] ??= (async () => {
    const j = await fetch(new URL(`../fonts/${name}.typeface.json`, import.meta.resolve('three/addons/')));
    if (!j.ok) throw new Error('Font not found: ' + name); return new FontLoader().parse(await j.json());
  })();
}
// 3D letters: centered on (0,0), back side at z=0
export async function text3d(text, { size = 1, depth = size * .18, bevel = size * .025, name = 'gentilis_bold', mat, width = 0, smooth = 8 } = {}) {
  const g = new TextGeometry(glyphs(text), { font: await loadFont(name), size, depth, curveSegments: smooth, bevelEnabled: bevel > 0, bevelSize: bevel * .8, bevelThickness: bevel, bevelSegments: 3 });
  g.computeBoundingBox(); const b = g.boundingBox; g.translate(-(b.min.x + b.max.x) / 2, -(b.min.y + b.max.y) / 2, -b.min.z);
  const w = b.max.x - b.min.x; if (width && w > width) g.scale(width / w, width / w, 1);
  const m = new THREE.Mesh(g, mat || new THREE.MeshStandardMaterial({ color: 0xe8c07a, metalness: 1, roughness: .28 })); m.castShadow = m.receiveShadow = true; return m;
}
const FONT = 'Georgia, "Times New Roman", "Noto Serif", serif';
function flatMaterial(map, tint, power) { return new THREE.MeshBasicMaterial({ map, color: new THREE.Color(tint).multiplyScalar(power), transparent: true, alphaTest: .02, fog: false }); }
// flat, very crisp text
export function flatText(text, { height = .5, width = 0, tint = 0xffffff, power = 1.6, font = 'bold 200px ' + FONT, shadow = 'rgba(0,0,0,.75)' } = {}) {
  const c = document.createElement('canvas'), x = c.getContext('2d'); x.font = font; text = glyphs(text);
  const w = Math.ceil(x.measureText(text).width) + 80; c.width = w; c.height = 300; x.font = font; x.textBaseline = 'middle'; x.fillStyle = '#fff';
  if (shadow) { x.shadowColor = shadow; x.shadowBlur = 26; x.fillText(text, 40, 158); } x.fillText(text, 40, 158);
  if (width) height = Math.min(height, width * 200 / w);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w / 200 * height, 1.5 * height), flatMaterial(t, tint, power)); m.renderOrder = 3; return m;
}

// soft dark shade behind a text
function softShade(m, power) {
  const { width: w, height: h } = m.geometry.parameters, c = document.createElement('canvas'), x = c.getContext('2d'), W = c.width = 512, H = c.height = 192, d = x.createImageData(W, H);
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    const a = Math.max(0, Math.abs(i + .5 - W / 2) / (W / 2) - .62) / .38, b = Math.abs(j + .5 - H / 2) / (H / 2), r = Math.min(1, Math.hypot(a, b)), q = 1 - r * r * (3 - 2 * r), k = 1 - (1 - q) ** 2.2;
    d.data[(j * W + i) * 4 + 3] = 255 * k;
  }
  x.putImageData(d, 0, 0); const t = new THREE.CanvasTexture(c);
  const f = new THREE.Mesh(new THREE.PlaneGeometry(w * 1.28, h * 1.75), new THREE.MeshBasicMaterial({ map: t, color: 0x02040c, transparent: true, depthWrite: false, fog: false }));
  f.position.z = -.03; f.renderOrder = 2; f.power = power; m.add(f); return f;
}

// ---------- shapes ----------
export function roundedRect(w, h, r) {
  const s = new THREE.Shape(), a = w / 2, b = h / 2; r = Math.min(r, a, b); s.moveTo(-a + r, -b); s.lineTo(a - r, -b); s.absarc(a - r, -b + r, r, -Math.PI / 2, 0); s.lineTo(a, b - r); s.absarc(a - r, b - r, r, 0, Math.PI / 2); s.lineTo(-a + r, b); s.absarc(-a + r, b - r, r, Math.PI / 2, Math.PI); s.lineTo(-a, -b + r); s.absarc(-a + r, -b + r, r, Math.PI, Math.PI * 1.5); return s; }
// a frame with a w x h opening, q thick
export function frame(w, h, r, q = .06, deep = .1) {
  const s = roundedRect(w + q * 2, h + q * 2, r + q); s.holes.push(new THREE.Path(roundedRect(w, h, r).getPoints(12).reverse()));
  const g = new THREE.ExtrudeGeometry(s, { depth: deep * .5, curveSegments: 14, bevelEnabled: true, bevelSize: q * .42, bevelOffset: -q * .42, bevelThickness: deep * .25 + q * .2, bevelSegments: 6 }); g.translate(0, 0, -deep / 4); return g;
}
// w and h are half sizes
export function glassMaterial(w, h, shade = 0x040f38, density = .74, glow = 0x8cc7ff) {
  const c = new THREE.Color(glow), u = { uShow: { value: 1 }, uGlow: { value: 0 }, uO: { value: new THREE.Vector2(w, h) }, uZ: { value: density }, uN: { value: new THREE.Vector3(c.r, c.g, c.b).multiplyScalar(1.4) } };
  const m = new THREE.MeshStandardMaterial({ color: shade, roughness: .12, metalness: 0, envMapIntensity: .7, transparent: true, depthWrite: false }); m.userData.u = u;
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vL;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvL=position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vL; uniform float uShow,uGlow,uZ; uniform vec2 uO; uniform vec3 uN;').replace('#include <opaque_fragment>', `
      { vec2 ch=uO-abs(vL.xy); float rim=exp(-max(min(ch.x,ch.y),0.)*22.);
        float shine=smoothstep(.10,0.,abs(vL.x-vL.y*.55+uO.x*.42))+.6*smoothstep(.035,0.,abs(vL.x-vL.y*.55+uO.x*.24)), upper=smoothstep(-uO.y,uO.y,vL.y);
        outgoingLight+=uN*(rim*.55+shine*.07+upper*upper*.05+uGlow*(.10+rim*.8)); diffuseColor.a=clamp(uZ+rim*.28+shine*.03,0.,1.)*uShow; }
      #include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => 'slab-form'; return m;
}

// ---------- the form ----------
export async function buildFields(ctx, o = {}) {
  const { width = 2.6, shade = 0x040f38, buttonShade = 0x0a2c9c, density = .78, glow = 0x8cc7ff, text = '#fff3da', textPower = 1.8, corner = .2, buttonWidth = 1.9 } = o;
  const Y = ctx.lang === 'uz' ? { username: 'Login', password: 'Parol', signin: 'Kirish', welcome: 'Xush kelibsiz!' } : { username: 'Username', password: 'Password', signin: 'Sign in', welcome: 'Welcome!' };
  const metal = o.frame === false ? null : o.frame || new THREE.MeshStandardMaterial({ color: 0xd9a04a, metalness: 1, roughness: .26 });
  const group = new THREE.Group(), H = .92, K = ctx.Q.text, PX = 600 / .7;   // PX: text pixels per unit
  const slab = (w, h, r) => { const g = new THREE.ExtrudeGeometry(roundedRect(w, h, r), { depth: .03, bevelEnabled: false, curveSegments: 12 }); g.translate(0, 0, -.03); return g; };

  const slots = ['username', 'password'].map((name, n) => {
    const g = new THREE.Group(), inner = new THREE.Group(), glassM = glassMaterial(width / 2, H / 2, shade, density, glow), s = new THREE.Mesh(slab(width, H, corner), glassM); s.renderOrder = 1; inner.add(s); g.add(inner);
    if (metal) { const r = new THREE.Mesh(frame(width, H, corner, .055, .09), metal); r.castShadow = !!o.shadow; r.receiveShadow = true; inner.add(r); }
    const pw = width - .2, W = Math.round(pw * PX), c = document.createElement('canvas'); c.width = Math.round(W * K); c.height = Math.round(600 * K);
    const x = c.getContext('2d'), t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
    const textM = flatMaterial(t, 0xffffff, textPower), y = new THREE.Mesh(new THREE.PlaneGeometry(pw, .7), textM); y.position.set(.02, 0, .035); y.renderOrder = 2; inner.add(y);
    g.position.y = n ? 0 : 1.2; group.add(g); let last = '';
    const draw = (m, focused, caret) => {
      const k = m + '|' + focused + caret; if (k === last) return; last = k;
      x.setTransform(K, 0, 0, K, 0, 0); x.clearRect(0, 0, W, 600); x.fillStyle = x.strokeStyle = text; x.lineWidth = 30; x.lineCap = x.lineJoin = 'round'; x.beginPath();
      if (!n) { x.arc(165, 235, 62, 0, 7); x.fill(); x.beginPath(); x.moveTo(50, 425); x.quadraticCurveTo(50, 318, 165, 318); x.quadraticCurveTo(280, 318, 280, 425); x.fill(); }
      else { x.roundRect(62, 275, 206, 160, 24); x.fill(); x.beginPath(); x.arc(165, 262, 66, Math.PI, 0); x.stroke(); x.globalCompositeOperation = 'destination-out'; x.beginPath(); x.arc(165, 345, 21, 0, 7); x.fill(); x.fillRect(156, 345, 18, 50); x.globalCompositeOperation = 'source-over'; }
      const filled = m.length > 0, room = W - 494; x.save(); x.beginPath(); x.rect(345, 0, W - 404, 600); x.clip(); x.textBaseline = 'middle'; x.font = `bold ${n ? 290 : 285}px ${FONT}`; x.letterSpacing = n && filled ? '16px' : '0px';
      const s2 = filled ? (n ? '•'.repeat(m.length) : m) : Y[name]; let e = x.measureText(s2).width, fit = Math.min(1, room / e);
      x.globalAlpha = !filled && focused ? .72 : 1; x.translate(!filled && focused ? 395 : 370, 318); x.scale(fit, fit); x.fillText(s2, 0, 0); x.restore(); e *= fit;
      if (caret) x.fillRect(filled ? Math.min(370 + e + 14, W - 79) : 368, 180, 15, 262);
      t.needsUpdate = true; };
    draw('', false, false); return { g, inner, u: glassM.userData.u, textM, draw };
  });

  // button: a thick metal rim, a glass face and a 3D label
  const buttonBox = new THREE.Group(), cap = new THREE.Group(), buttonM = glassMaterial(buttonWidth / 2, .42, buttonShade, .86, glow), buttonGlass = new THREE.Mesh(slab(buttonWidth, .84, .3), buttonM); buttonGlass.renderOrder = 1; cap.add(buttonGlass);
  const label = await text3d(Y.signin, { size: .335, depth: .035, bevel: .008, width: buttonWidth - .4, mat: new THREE.MeshStandardMaterial({ color: 0xfff1d6, roughness: .35, emissive: 0xffd9a0, emissiveIntensity: .5, transparent: true }) });
  label.castShadow = false; label.position.z = .012; label.renderOrder = 2; cap.add(label); buttonBox.add(cap);
  if (metal) { const r = new THREE.Mesh(frame(buttonWidth, .84, .3, .06, .12), metal); r.castShadow = !!o.shadow; r.receiveShadow = true; cap.add(r); }
  buttonBox.position.y = -1.2; group.add(buttonBox);

  // welcome text: appears and leaves by itself
  const welcome = flatText(Y.welcome, { height: .56, width: width * 1.12, tint: 0xfff0d0, power: 3, shadow: 'rgba(0,0,0,1)' }); welcome.visible = false; group.add(welcome);
  const shadeMesh = o.welcomeShade === false ? null : softShade(welcome, typeof o.welcomeShade === 'number' ? o.welcomeShade : .88);

  function visibility(s) {   // 0..1
    if (o.shown) return o.shown(s); const { ready: a, press: b } = s.times, fade = 1 - ease(b + .5, b + 1.3, s.t);
    return a < 1.2 ? Math.max(fade, ease(ctx.total - 1.2, ctx.total - .05, s.t)) : ease(a - 1.2, a - .05, s.t) * fade;
  }
  function update(s) {
    const e = visibility(s), B = s.times.press, flash = ease(B - .02, B + .12, s.t) * (1 - ease(B + .3, B + 1, s.t));
    slots.forEach((m, n) => {
      const on = s.typed.f === n; m.g.visible = e > .003; m.u.uShow.value = e; m.u.uGlow.value = .05 + (on ? .35 : 0) + flash * .6; m.textM.opacity = e;
      m.inner.position.x = Math.sin(s.clock * 46) * .07 * s.shake; m.inner.scale.setScalar(o.grow === false ? 1 : lerp(.86, 1, e)); m.draw(n ? s.typed.p : s.typed.l, on, on && s.clock * 1.6 % 1 < .55);
    });
    buttonBox.visible = e > .003; buttonM.userData.u.uShow.value = e; buttonM.userData.u.uGlow.value = .06 + s.hover * .4 + flash; label.material.opacity = e; label.material.emissiveIntensity = .5 + s.hover * .5 + flash;
    cap.scale.setScalar(o.grow === false ? 1 : lerp(.86, 1, e)); cap.position.z = -.075 * s.pressed + .03 * s.hover;
    const x = o.welcome === false ? 0 : ease(B + .7, B + 1.3, s.t) * (1 - ease(Math.min(B + 3.2, ctx.total - .9), Math.min(B + 4, ctx.total - .1), s.t)); welcome.visible = x > .003; welcome.material.opacity = x; if (shadeMesh) shadeMesh.material.opacity = x * shadeMesh.power; welcome.scale.setScalar(lerp(.8, 1, x));
  }
  return { group, username: slots[0].g, password: slots[1].g, buttonG: buttonBox, welcome, metal, fields: slots.map((m) => ({ g: m.g, w: width + .1, h: H + .1, z: .05 })), button: { g: buttonBox, w: buttonWidth + .12, h: .96, z: .05 }, update };
}
