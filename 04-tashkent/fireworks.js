// New Year sky: closed-form fireworks and "2027" written in sparks
import * as THREE from 'three';
import { mulberry32, ease, lerp } from './utils.js';
import { ADDITIVE, GOLD, ribbon, sparks, setState } from './light.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);

export function fireworks({ scene, Q }) {
  const COLORS = [GOLD, [.35, 2.2, 1.9], [2.6, .9, 1.5], [2.6, 1.5, .45]], R = mulberry32(44), TAIL = Q.amount(22), N = Q.amount(120);
  // [time, x, y, z, radius, color, x and y for wide screens]
  const J = [[10.7, -9, 27, -14, 7, 0, -27, 27], [11.25, 10.5, 24, -10, 6, 1, 45, 21], [11.8, -11, 14.5, -6, 4.2, 3, -20, 17], [12.05, 11.5, 34, -18, 6.6, 0, -13, 41], [12.6, -10.5, 34, -12, 6.2, 1, -33, 38],
    [13.0, 11, 14, -8, 4.4, 2, 38, 13], [13.35, -8.5, 23, -20, 7.6, 3, -17, 31], [13.95, 9.5, 28, -16, 5.4, 1, 27, 16], [14.4, -11, 31, -12, 5.6, 0, -30, 20], [14.7, 11, 19, -14, 5.2, 3, 47, 17]];
  const M = J.map(([, , , , rad, c]) => {
    const g = new THREE.BufferGeometry(), p = [], a = [];
    for (let i = 0; i < N; i++) { const z = 1 - 2 * (i + .5) / N, f = i * 2.39996, q = Math.sqrt(1 - z * z), d = V(Math.cos(f) * q, z, Math.sin(f) * q).multiplyScalar(.70 + .38 * Math.sqrt(R())), r = R(); for (let j = 0; j < TAIL; j++) { p.push(d.x, d.y, d.z); a.push(j / TAIL, r); } }
    for (let j = 0; j < 30; j++) { p.push(0, 0, 0); a.push(j / 30, 2 + R()); }
    g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('aI', new THREE.Float32BufferAttribute(a, 2));
    const m = new THREE.ShaderMaterial({ ...ADDITIVE, uniforms: { uT: { value: 0 }, uR: { value: rad }, uPx: { value: 1000 }, uC: { value: V(...COLORS[c]) } },
      vertexShader: `attribute vec2 aI; uniform float uT,uR,uPx; uniform vec3 uC; varying vec3 vC;
        void main(){ vec3 p; float k, s;
          if(aI.y>1.5){ float t=uT-aI.x*.32, q=clamp((t+.95)/.95,0.,1.); p=vec3(sin(q*9.)*.12,-(1.-q)*(1.-q)*24.,0.); k=step(uT,.05)*step(-.95,t)*(1.-aI.x); s=.16; vC=vec3(2.4,1.5,.7)*k; }  // rising trail
          else { float t=max(uT-aI.x*(.16+max(uT,0.)*.55),0.); p=position*uR*(1.-exp(-4.6*t)); p.y-=.85*t*t; float life=1.75+.7*aI.y; k=step(0.,uT)*(pow(1.-aI.x,1.5)*.8+1.1*step(aI.x,.01))*(1.-smoothstep(life*.45,life,uT));
            float blink=mix(1.,.35+.65*step(.45,fract(aI.y*41.+uT*(7.+aI.y*5.))),smoothstep(.7,1.5,uT)); vC=mix(uC,vec3(2.4,2.1,1.7),clamp(exp(-max(uT,0.)*9.)*.45+.16*step(aI.x,.01),0.,1.))*k*blink*mix(.16,1.,smoothstep(.03,.5,uT)); s=aI.x<.01?.24:mix(.15,.05,aI.x); }
          vec4 mv=modelViewMatrix*vec4(p,1.); float px=s*uPx*1.5/max(-mv.z,1.), e=max(1.7,uPx*.0021); gl_PointSize=clamp(px,e,40.); vC*=min(1.,px*px/(e*e)); gl_Position=k<.002?vec4(2.,2.,2.,1.):projectionMatrix*mv; }`,
      fragmentShader: 'varying vec3 vC; void main(){ float l=length(gl_PointCoord-.5)*2.; if(l>1.) discard; gl_FragColor=vec4(vC*(exp(-l*l*7.)*1.25),1.); }' });
    const o = new THREE.Points(g, m); o.frustumCulled = false; o.renderOrder = 4; scene.add(o); return o;
  });
  const flash = V(0, 0, 0);
  return {
    resize(k) { M.forEach((m, i) => { const [, x, y, z, , , x2, y2] = J[i]; m.position.set(lerp(x, x2, k), lerp(y, y2, k), z); }); },
    update(s) {   // returns the color of the shared flash
      flash.set(0, 0, 0); M.forEach((m, i) => { const t = s.t - J[i][0], u = m.material.uniforms; m.visible = t > -.95 && t < 2.6; u.uT.value = t; u.uPx.value = s.px; if (t > 0) { const k = Math.exp(-t * 3.4) * ease(0, .05, t) * .05, c = COLORS[J[i][5]]; flash.x += c[0] * k; flash.y += c[1] * k; flash.z += c[2] * k; } }); return flash;
    },
  };
}

export function lettering({ scene, Q }) {
  // calligraphy strokes: [x, y] in a 0..1 cell, slanted afterwards
  const I2 = [[[.08, .70], [.15, .90], [.37, 1.0], [.60, .93], [.67, .73], [.56, .50], [.30, .23], [.0, .03]], [[.0, .03], [.16, .10], [.40, .03], [.62, .0], [.80, .16]]];
  const I0 = [[[.50, .99], [.24, .90], [.08, .55], [.12, .16], [.34, .0], [.58, .12], [.72, .48], [.68, .84], [.50, .99], [.36, .95]]], I7 = [[[.06, .78], [.14, .95], [.36, .92], [.60, .96], [.84, 1.0]], [[.84, 1.0], [.60, .66], [.42, .34], [.32, .0]]];
  const E = [], addGlyph = (c, x0) => c.forEach((p) => E.push(new THREE.CatmullRomCurve3(p.map(([x, y]) => V(x0 + x + y * .26, y, 0)), false, 'centripetal'))); addGlyph(I2, 0); addGlyph(I0, .98); addGlyph(I2, 1.92); addGlyph(I7, 2.86);
  const lengths = E.map((c) => c.getLength()), J = lengths.reduce((a, b) => a + b, 0), G = new THREE.Group(), r = mulberry32(27), OFFSET = V(-2.05, -.5, 0); let o = 0; const parts = lengths.map((u) => { const a = o; o += u / J; return [a, u / J]; });
  // calligraphy: strokes pulled down are thick, strokes going up are thin
  const stroke = (c, t) => { const d = c.getTangent(t); return .018 + .062 * Math.pow(Math.abs(d.y * .92 + d.x * .15), 1.5) * Math.pow(Math.sin(Math.PI * Math.min(Math.max(t, .04), .96)), .5); };
  const ribbonsG = E.map((c) => ribbon(90, [2.5, .80, .07], { strands: 2, density: 7, flow: 2 }).path((t) => c.getPoint(t).add(OFFSET), (t) => stroke(c, t) * 1.35));
  const U = sparks(Q.amount(5200), [2.7, 1.05, .17], [3.0, 1.65, .5]).fill((_, f) => {
    let i = 0; while (i < E.length - 1 && f > parts[i][0] + parts[i][1]) i++; const t = Math.min((f - parts[i][0]) / parts[i][1], 1), c = E[i], p = c.getPoint(t).add(OFFSET), d = c.getTangent(t), edge = r() < .16, q = (r() - .5) * 2 * (edge ? .16 * r() + .05 : stroke(c, t));
    p.x += -d.y * q; p.y += d.x * q - (edge ? r() * .07 : 0); return [p, [f, r(), edge ? .010 + r() ** 5 * .03 : .016 + r() ** 5 * .05, .003]]; });
  G.add(...ribbonsG, U); scene.add(G);
  return { group: G, update(s, b, k, fall) { G.visible = k > .003 && b > 0; ribbonsG.forEach((l, i) => setState(l, s, Math.min(Math.max((b - parts[i][0]) / parts[i][1], 0), 1), -1, k * (1 - ease(parts[i][0] * .7 - .02, parts[i][0] * .7 + .28, fall)) * .8)); setState(U, s, b, -1, k, fall); U.u.uPx.value = s.px * G.scale.x; } };
}
