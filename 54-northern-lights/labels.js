// Labels in the clean font of the system: field text (icon, text or dots, caret) and the greeting
import * as THREE from 'three';
import { flatText } from './fields.js';

const FAMILY = '"Segoe UI", system-ui, -apple-system, Roboto, "Helvetica Neue", Arial, sans-serif';
export const FONT = `600 190px ${FAMILY}`;

export function fieldLabels(ctx, F, width, lang) {
  const K = ctx.Q.text, pw = width - .2, W = Math.round(pw * 600 / .7), HINTS = lang === 'uz' ? ['Login', 'Parol'] : ['Username', 'Password'];
  const rows = [F.username, F.password].map((g, n) => {
    let old; g.traverse((o) => { if (o.material?.map?.isCanvasTexture) old = o; }); old.visible = false;
    const c = document.createElement('canvas'); c.width = Math.round(W * K); c.height = Math.round(600 * K); const x = c.getContext('2d'), t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
    const mat = new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, toneMapped: old.material.toneMapped, color: new THREE.Color(1.35, 1.42, 1.42) }), y = new THREE.Mesh(old.geometry, mat); y.position.copy(old.position); y.renderOrder = 5; old.parent.add(y);
    let last = '';
    return { mat, draw(m, focused, caret) {
      const k = m + '|' + focused + caret; if (k === last) return; last = k;
      x.setTransform(K, 0, 0, K, 0, 0); x.clearRect(0, 0, W, 600); x.shadowColor = 'rgba(0,8,20,.95)'; x.shadowBlur = 24 * K; x.fillStyle = x.strokeStyle = '#fff'; x.lineWidth = 27; x.lineCap = x.lineJoin = 'round'; x.beginPath();
      if (!n) { x.arc(215, 228, 58, 0, 7); x.stroke(); x.beginPath(); x.moveTo(112, 420); x.bezierCurveTo(112, 300, 318, 300, 318, 420); x.closePath(); x.stroke(); }
      else { x.roundRect(122, 278, 186, 146, 22); x.stroke(); x.beginPath(); x.moveTo(158, 274); x.lineTo(158, 236); x.arc(215, 236, 57, Math.PI, 0); x.lineTo(272, 274); x.stroke(); x.beginPath(); x.arc(215, 350, 19, 0, 7); x.fill(); }
      const filled = m.length > 0, X0 = 425, room = W - X0 - 190; x.textBaseline = 'middle'; let e;
      if (n && filled) { const q = Math.min(118, room / m.length); for (let i = 0; i < m.length; i++) { x.beginPath(); x.arc(X0 + 34 + i * q, 316, 31, 0, 7); x.fill(); } e = m.length * q; }
      else { x.font = `${filled ? 600 : 500} 268px ${FAMILY}`; const s = filled ? m : HINTS[n]; e = x.measureText(s).width; const fit = Math.min(1, room / e); e *= fit; x.save(); x.globalAlpha = !filled && focused ? .55 : filled ? 1 : .92; x.translate(!filled && focused ? X0 + 30 : X0, 322); x.scale(fit, fit); x.fillText(s, 0, 0); x.restore(); }
      if (caret) x.fillRect(filled ? X0 + e + 16 : X0 - 4, 188, 13, 250);
      t.needsUpdate = true; } };
  });
  rows.forEach((l) => l.draw('', false, false));
  const hello = flatText(lang === 'uz' ? 'Xush kelibsiz!' : 'Welcome!', { height: .56, width: width * 1.12, font: FONT, shadow: 'rgba(0,10,16,1)' }); F.welcome.geometry = hello.geometry; F.welcome.material.map = hello.material.map; F.welcome.material.color.setRGB(1.5, 1.62, 1.55);
  return { update(s, e) { rows.forEach((l, n) => { const on = s.typed.f === n; l.mat.opacity = e; l.draw(n ? s.typed.p : s.typed.l, on, on && s.clock * 1.6 % 1 < .55); }); } };
}
