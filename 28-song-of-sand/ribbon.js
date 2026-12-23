// The chosen groove: a golden ribbon that bends from a bright line on the record into an upright ring
import * as THREE from 'three';
import { NOISE, ease, lerp } from '../shared/utils.js';

const N = 260, M = 12, PI2 = Math.PI * 2, WIDE = .76, TILT = .50;
const VS = 'attribute vec3 aT; varying vec3 vP,vN,vT; varying vec2 vQ; void main(){ vP=position; vN=normal; vT=aT; vQ=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }';
export function buildRibbon() {
  const V = (N + 1) * (M + 1), g = new THREE.BufferGeometry(), P = new Float32Array(V * 3), R = new Float32Array(V * 3), T = new Float32Array(V * 3), U = new Float32Array(V * 2), ix = [];
  for (let i = 0; i <= N; i++) for (let j = 0; j <= M; j++) { const k = i * (M + 1) + j; U[k * 2] = i / N; U[k * 2 + 1] = j / M; }
  for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) { const a = i * (M + 1) + j, b = a + M + 1; ix.push(a, a + 1, b, b, a + 1, b + 1); }
  for (const [n, a, q] of [['position', P, 3], ['normal', R, 3], ['aT', T, 3], ['uv', U, 2]]) g.setAttribute(n, new THREE.BufferAttribute(a, q)); g.setIndex(ix);
  const u = { uLitTo: { value: 0 }, uIg: { value: -1 }, uRing: { value: 0 }, uUz: { value: 5 }, uLevel: { value: 0 } };
  const mat = new THREE.ShaderMaterial({ uniforms: u, side: THREE.DoubleSide, vertexShader: VS, fragmentShader: `uniform float uLitTo,uIg,uRing,uUz,uLevel; varying vec3 vP,vN,vT; varying vec2 vQ; ${NOISE}
    void main(){ if(vQ.x>uLitTo) discard; vec3 V=normalize(cameraPosition-vP), T=normalize(vT), N=normalize(vN); float v=vQ.y, x=vQ.x*uUz; float inside=dot(N,V)>0.?1.:0.; if(dot(N,V)<0.) N=-N;
      float dt=max(fwidth(v),1e-4); float a=n3(vec3(v*26.,x*.55,1.)), b=n3(vec3(v*74.,x*1.1,4.)), c=mix(.5,n3(vec3(v*190.,x*2.1,7.)),1.-smoothstep(.3,1.,dt*95.)); float g=a*.42+b*.34+c*.24;      // long groove lines
      vec3 s=vec3(0.);
      #define RAY_OF(Lx,tint,n) { vec3 H=normalize(normalize(Lx)+V); float th=dot(H,T); s+=tint*pow(max(1.-th*th,0.),n)*(.35+.65*max(dot(N,H),0.)); }
      RAY_OF(vec3(-.55,.62,-.55),vec3(2.5,.70,.085),46.) RAY_OF(vec3(.85,-.12,.35),vec3(2.5,.64,.065),30.) RAY_OF(vec3(.1,1.,.5),vec3(.50,.14,.022),9.)
      float edge=smoothstep(.055,.0,min(v,1.-v));
      vec3 q=mix(vec3(.050,.010,.002),vec3(.34,.070,.006),smoothstep(.28,.72,g))*(.8+.55*inside); q+=s*(.05+1.25*g*g)*.85; q+=vec3(1.7,.52,.06)*edge*.62; q*=1.-.72*smoothstep(.022,.010,abs(v-.36))-.72*smoothstep(.022,.010,abs(v-.70));
      vec3 even=mix(vec3(1.5,.30,.012),vec3(2.3,.72,.055),smoothstep(.5,.0,abs(v-.5)))*(.8+.35*g);                              // lying flat: a narrow bright line
      vec3 o=mix(even,q,uRing*smoothstep(.0,.10,vQ.x)*smoothstep(1.,.90,vQ.x)); float d=vQ.x-uIg; if(uIg>=0.){ float tail=smoothstep(-.17,0.,d)*step(d,0.); o+=vec3(2.6,1.15,.24)*(tail*tail*.75+exp(-d*d*9000.)*1.9)*(.55+.45*g); }
      o*=1.+.22*uLevel; gl_FragColor=vec4(o,1.); }` });
  const O = new THREE.Mesh(g, mat); O.frustumCulled = false; O.castShadow = true;
  const p = Array.from({ length: N + 1 }, () => new THREE.Vector3()), w = Array.from({ length: N + 1 }, () => new THREE.Vector3()), kn = new Float32Array(N + 1), t = new THREE.Vector3(), n = new THREE.Vector3(), a = new THREE.Vector3(), b = new THREE.Vector3(), e1 = new THREE.Vector3(), e2 = new THREE.Vector3(), W = new THREE.Vector3();
  // Arc: { aA, span, rA, rB, ground(a, r) }; bend 0..1
  const tmpQ = (jA, jB, e1, e2, d, o) => b.copy(jA).add(jB).multiplyScalar(.5).addScaledVector(e1, d).addScaledVector(e2, o);
  O.update = (Y, X, ig, gate, jA, jB) => {
    O.visible = X.ray > .004; if (!O.visible) return; const k = ease(0, 1, X.ring), kt = ease(.05, .72, X.ring);
    e1.subVectors(jB, jA).setY(0); const c = e1.length(); e1.normalize(); e2.set(-e1.z, 0, e1.x); if (e2.x * (jA.x + jB.x) + e2.z * (jA.z + jB.z) < 0) e2.negate();      // e2: away from the record
    const s1 = Math.cos(TILT), s2 = Math.sin(TILT);                          // the ring stands at an angle to the camera, so its inner side shows too
    let y0 = .06; for (let i = -3; i < 4; i++) { const d = i / 3 * .8; tmpQ(jA, jB, e1, e2, d, .35); y0 = Math.max(y0, Y.ground(Math.atan2(b.z, b.x), Math.hypot(b.x, b.z)) + .07); tmpQ(jA, jB, e1, e2, d, -.35); y0 = Math.max(y0, Y.ground(Math.atan2(b.z, b.x), Math.hypot(b.x, b.z)) + .07); }
    const Rh = Math.min(1.08, .60 + c * .13);
    for (let i = 0; i <= N; i++) {
      const f = i / N, an = Y.aA - f * Y.span, r = lerp(Y.rA, Y.rB, f); a.set(Math.cos(an) * r, 0, Math.sin(an) * r); a.y = Math.max(.004, Y.ground(an, r)) + .012; W.set(Math.cos(an), 0, Math.sin(an));
      if (k > 0) {
        const th = PI2 * sm2((f - .15) / .70), x = f < .30 ? lerp(-c / 2, 0, ease(0, .30, f)) : f > .70 ? lerp(0, c / 2, ease(.70, 1, f)) : 0, o = Math.sin(th / 2 - Math.PI / 2) * -WIDE * .62 * ease(0, .16, f) * ease(1, .84, f), tag = ease(0, .16, f) * ease(1, .84, f);
        b.copy(jA).add(jB).multiplyScalar(.5).addScaledVector(e1, x + s1 * Rh * Math.sin(th) + s2 * o).addScaledVector(e2, s1 * o - s2 * Rh * Math.sin(th)); b.y = lerp(f < .5 ? jA.y : jB.y, y0, tag) + .012 + Rh * (1 - Math.cos(th)) + .02 * tag; b.y = Math.max(b.y, Y.ground(Math.atan2(b.z, b.x), Math.hypot(b.x, b.z)) + .02); a.lerp(b, k); n.copy(e2).multiplyScalar(lerp(1, s1, tag)).addScaledVector(e1, s2 * tag); W.lerp(n, k).normalize();
      }
      p[i].copy(a); w[i].copy(W); kn[i] = lerp(.020, lerp(.022, WIDE / 2, ease(.02, .24, f) * ease(.98, .76, f)), kt);
    }
    let uz = 0;
    for (let i = 0; i <= N; i++) {
      t.subVectors(p[Math.min(N, i + 1)], p[Math.max(0, i - 1)]); uz += t.length() / 2; t.normalize(); b.copy(w[i]).addScaledVector(t, -w[i].dot(t)).normalize(); n.crossVectors(b, t);
      for (let j = 0; j <= M; j++) { const q = (i * (M + 1) + j) * 3, h = (j / M * 2 - 1) * kn[i]; P[q] = p[i].x + b.x * h; P[q + 1] = p[i].y + b.y * h; P[q + 2] = p[i].z + b.z * h; R[q] = n.x; R[q + 1] = n.y; R[q + 2] = n.z; T[q] = t.x; T[q + 1] = t.y; T[q + 2] = t.z; }
    }
    for (const q of ['position', 'normal', 'aT']) g.attributes[q].needsUpdate = true; Object.assign(u.uRing, { value: kt }); u.uLitTo.value = ease(0, 1, X.ray) * 1.001; u.uIg.value = ig; u.uUz.value = uz; u.uLevel.value = gate;
    O.center.copy(jA).add(jB).multiplyScalar(.5).setY(y0 + Rh);
  };
  const sm2 = (x) => { x = Math.min(1, Math.max(0, x)); return x < .12 ? x * x / .24 / .88 : x > .88 ? 1 - (1 - x) ** 2 / .24 / .88 : (x - .06) / .88; };      // even speed in the middle
  O.center = new THREE.Vector3(); O.point = (f, out) => { const x = Math.min(N - .001, Math.max(0, f * N)), i = Math.floor(x); out.lerpVectors(p[i], p[i + 1], x - i); return out; };
  return O;
}
