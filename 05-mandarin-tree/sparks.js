// Drops of juice, golden sparks and the star
import * as THREE from 'three';
import { mulberry32, ease } from './utils.js';
import { glowSprite } from './nature.js';
import { crack, treePoint } from './peel.js';

export function juice(Q, peeling) {
  const N = Q.amount(110), B = 44, r = mulberry32(8), g = new THREE.SphereGeometry(1, 10, 8), m = new THREE.MeshPhysicalMaterial({ color: 0xff7a08, roughness: .06, clearcoat: 1, clearcoatRoughness: .05, emissive: 0xff5a00, emissiveIntensity: .55 });
  const M = new THREE.InstancedMesh(g, m, N + B), a = [], X = new THREE.Matrix4(), P = new THREE.Vector3(), V = new THREE.Vector3(), q = new THREE.Quaternion(), S = new THREE.Vector3(), U = new THREE.Vector3(0, 1, 0), T = new THREE.Vector3();
  for (let i = 0; i < N; i++) { const t0 = i < N * .75 ? .55 + r() * 4.6 : 5.05 + r() * .5, an = r() * 6.28; crack(peeling(t0), P); a.push({ t0, p: P.clone(), v: new THREE.Vector3(P.x * 1.1 + Math.cos(an) * .9, 1.7 + r() * 2.2, P.z * 1.1 + Math.sin(an) * .9), o: .014 + Math.pow(r(), 2.5) * .042 }); }
  M.frustumCulled = false; M.castShadow = false;
  const put = (i, p, v, d, o) => { P.copy(p).addScaledVector(v, d); P.y -= 3.1 * d * d; V.copy(v); V.y -= 6.2 * d; const c = V.length(); q.setFromUnitVectors(U, V.normalize()); const e = 1 + Math.min(.8, c * .13); X.compose(P, q, S.set(o / Math.sqrt(e), o * e, o / Math.sqrt(e))); M.setMatrixAt(i, X); };
  M.update = (t, clicks, center) => {
    a.forEach((x, i) => { const d = t - x.t0; if (d < 0 || d > 1.7) { X.makeScale(0, 0, 0); M.setMatrixAt(i, X); return; } put(i, x.p, x.v, d, x.o * ease(0, .08, d) * (1 - ease(1.3, 1.7, d))); if (P.y < .02) { X.makeScale(0, 0, 0); M.setMatrixAt(i, X); } });
    const b = clicks.filter((x) => x.age < 1.7).slice(-2);
    for (let i = 0; i < B; i++) { const c = b[i % 2]; if (!c) { X.makeScale(0, 0, 0); M.setMatrixAt(N + i, X); continue; } const z = i * 2.4, w = (i * .618) % 1; T.set(Math.cos(z) * (.6 + 1.6 * w), 1.2 + 2.4 * ((i * .37) % 1), Math.sin(z) * (.6 + 1.6 * w) + .6); put(N + i, c.p || center, T, c.age, (.016 + .035 * w * w) * (1 - ease(1.2, 1.7, c.age))); }
    M.instanceMatrix.needsUpdate = true;
  };
  return M;
}

// golden trails: rings around the tree and sparks from the fruit
export function sparkles(Q, peeling) {
  const N = Q.amount(1500), M2 = Q.amount(420), r = mulberry32(77), n = N + M2, p = new Float32Array(n * 4), c = new Float32Array(n * 4), P = new THREE.Vector3();
  for (let i = 0; i < N; i++) { const iz = i % 5, u = Math.pow(r(), 1.15), k = r() < .22 ? 3 : 1; p.set([iz * 2.4 - u * 6.1, iz, u, r()], i * 4); c.set([(r() - .5) * .10 * (u + .12) * k, (r() - .5) * .08 * (u + .12) * k, .5 + r() * r() * 1.4, 0], i * 4); }
  for (let i = N; i < n; i++) { const t0 = .5 + r() * 5.1; crack(peeling(t0), P); p.set([P.x, P.y, P.z, r()], i * 4); c.set([r(), r(), .4 + r(), t0], i * 4); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute('aP', new THREE.BufferAttribute(p, 4)); g.setAttribute('aC', new THREE.BufferAttribute(c, 4));
  const U = { uT: { value: 0 }, uPx: { value: 1 }, uK: { value: 0 }, uY: { value: 0 }, uM: { value: 1 } };
  const m = new THREE.ShaderMaterial({ uniforms: U, transparent: true, blending: THREE.AdditiveBlending,
    vertexShader: `attribute vec4 aP,aC; uniform float uT,uPx,uK,uY,uM; varying float vA; varying float vW; void main(){ vec3 p; float a, o;
      if(aC.w<.1){ float z=aP.x+uT*(1.5+.16*aP.y), R=1.80-.24*aP.y+aC.x, e=.24*cos(aP.y*2.1); p=vec3(cos(z)*R,.42+aP.y*.66+e*sin(z+aP.y*1.7)+aC.y+uY,sin(z)*R); p.xz*=uM; a=uK*pow(1.-aP.z,.8)*(.62+.38*sin(uT*(5.+aP.w*7.)+aP.w*40.)); o=.0125*aC.z; }
      else { float d=uT-aC.w; float an=aC.x*6.28; p=aP.xyz*(1.+d*.5)+vec3(cos(an)*.5*d+.1*sin(d*5.+an),d*(.45+.9*aC.y)-.12*d*d,sin(an)*.5*d); a=step(0.,d)*smoothstep(0.,.15,d)*(1.-smoothstep(.9,2.1,d))*(.5+.5*sin(d*17.+an*5.)); o=.017*aC.z; }
      vec4 v=modelViewMatrix*vec4(p,1.); gl_Position=projectionMatrix*v; float s=o*projectionMatrix[1][1]*uPx/max(-v.z,.1); vA=max(a,0.)*min(1.,s*s*.35); gl_PointSize=a<.004?0.:max(s*2.2,1.3); vW=aP.w; }`,
    fragmentShader: `varying float vA; varying float vW; void main(){ vec2 q=gl_PointCoord*2.-1.; float d=dot(q,q); if(d>.8)discard; float k=exp(-d*7.)+.10*(1.-d); gl_FragColor=vec4(mix(vec3(1.,.48,.10),vec3(1.,.74,.32),vW)*k*vA*1.6,1.); }` });
  const M = new THREE.Points(g, m); M.frustumCulled = false; M.renderOrder = 8;
  M.update = (t, px, k, y, mas) => { U.uT.value = t; U.uPx.value = px; U.uK.value = k; U.uY.value = y; U.uM.value = mas; }; return M;
}

export function star() {
  const v = [], T = .19, R = .47; const n = (i) => { const a = i * Math.PI / 5 + Math.PI / 2, r = i % 2 ? R * .46 : R; return [Math.cos(a) * r, Math.sin(a) * r, 0]; };
  for (let i = 0; i < 10; i++) { v.push(0, 0, T, ...n(i), ...n(i + 1)); v.push(0, 0, -T, ...n(i + 1), ...n(i)); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.computeVertexNormals();
  const rg = []; for (let i = 0; i < 20; i++) { const j = i >> 1, L = (j % 2 ? .42 : 1.15) * (.85 + .25 * Math.sin(j * 1.3 + .5)); for (let k = 0; k < 3; k++) rg.push(L, L * (j % 2 ? .82 : 1), L * (j % 2 ? .55 : 1)); } g.setAttribute('color', new THREE.Float32BufferAttribute(rg, 3));
  const G = new THREE.Group(), m = new THREE.MeshStandardMaterial({ color: 0xffb93a, metalness: .9, roughness: .3, vertexColors: true, flatShading: true, emissive: 0xff8a10, emissiveIntensity: .28 }), s = new THREE.Mesh(g, m); s.castShadow = true; G.add(s);
  m.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance*=vColor;'); };
  const y = glowSprite(0xffa838, 3.1, .75); G.add(y); G.glow = y; G.m = m; return G;
}

// thin wire lights around the tree
export function wireLights(Q) {
  const G = new THREE.Group(), P = [], N = 260; for (let i = 0; i <= N; i++) { const s = .10 + .88 * i / N, v = treePoint(s, new THREE.Vector3()), k = 1.16 + .04 * Math.sin(i * .7); P.push(new THREE.Vector3(v.x * k, v.y - .14 + .035 * Math.sin(i * .9), v.z * k)); }
  const c = new THREE.CatmullRomCurve3(P); G.add(new THREE.Mesh(new THREE.TubeGeometry(c, Q.lite ? 420 : 700, .0085, 5), new THREE.MeshStandardMaterial({ color: 0xffc266, metalness: 1, roughness: .3, emissive: 0xff9a30, emissiveIntensity: .9 })));
  const count = 58, q = new Float32Array(count * 4); for (let i = 0; i < count; i++) { const v = c.getPointAt((i + .5) / count); q.set([v.x, v.y, v.z, (i * .618) % 1], i * 4); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(q, 4)); const U = { uPx: { value: 1 }, uF: { value: 0 } };
  const M = new THREE.Points(g, new THREE.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: 'uniform float uPx,uF; varying float vA; void main(){ vec4 v=modelViewMatrix*vec4(position.xyz,1.); float h=fract(position.x*37.+position.y*91.); vA=.55+.45*sin(6.2832*(uF*(6.+floor(h*6.))+h*9.)); gl_Position=projectionMatrix*v; gl_PointSize=(.14+.10*h)*projectionMatrix[1][1]*uPx/max(-v.z,.1); }',
    fragmentShader: 'varying float vA; void main(){ vec2 q=gl_PointCoord*2.-1.; float d=length(q), k=exp(-d*d*42.)*3.+exp(-d*d*7.)*.08, n=exp(-abs(q.x)*38.)*exp(-abs(q.y)*4.5)+exp(-abs(q.y)*38.)*exp(-abs(q.x)*4.5); gl_FragColor=vec4(vec3(1.,.60,.20)*(k+n*1.1)*vA*smoothstep(1.,.7,d),1.); }' })); M.frustumCulled = false; M.renderOrder = 9; M.U = U; G.add(M);
  G.points = M; return G;
}
