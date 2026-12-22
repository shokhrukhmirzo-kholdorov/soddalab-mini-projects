// Sparks: frozen and live fireworks, golden trails, the flash, "2027"
import * as THREE from 'three';
import { mulberry32, ease, NOISE } from './utils.js';
import { glowSprite } from './nature.js';
import { TAU, TOTAL, WAIT, STRIKE, RETURN, TICKS, fireAge } from './timeline.js';

const VS = `attribute vec3 iO,iV; attribute vec4 iP; attribute vec3 iC; uniform float uT,uPx,uN; uniform vec2 uShow; varying float vU,vS,vK; varying vec3 vC;
vec3 path(float a){ a=max(a,0.); float k=iP.w; return iO+iV*(1.-exp(-k*a))/k-vec3(0.,.42*a*a*(.4+.6*a/(a+.8)),0.); }
void main(){ float a=uT-iP.x, L=iP.y, lag=iP.z; float u=position.x; vec4 p=projectionMatrix*viewMatrix*vec4(path(a-u*lag),1.), q=projectionMatrix*viewMatrix*vec4(path(a-u*lag-.03),1.);
 vec2 e=(p.xy/p.w-q.xy/q.w)*vec2(uShow.x/uShow.y,1.); e=length(e)>1e-6?normalize(e):vec2(0.,1.); float w=max(.0098*projectionMatrix[1][1]/p.w,1.1/uShow.y)*(1.-u*.7); if(position.z>.5) w*=1.5; p.xy+=vec2(-e.y*uShow.y/uShow.x,e.x)*position.y*w*p.w;
 vU=u; vS=position.y; vC=iC; float r=fract(iO.x*7.3+iV.y*13.7+iV.x*3.1); vK=step(0.,a)*smoothstep(L,L*.45,a)*smoothstep(0.,.05,a)*(.7+.3*sin(uN*6.2831853*(20.+floor(r*30.))+r*40.));
 if(vK<.002) p=vec4(2.,2.,2.,1.); gl_Position=p; }`;
const FS = `varying float vU,vS,vK; varying vec3 vC; ${NOISE} void main(){ float s=1.-vS*vS; float j=1.; float b=pow(1.-vU,.8)*j+smoothstep(.04,0.,vU)*.35; gl_FragColor=vec4(mix(vC,vec3(1.,.86,.6),smoothstep(.06,0.,vU))*b*s*s*vK*1.7,1.); }`;
function ribbon(L) {
  const S = 12, P = [], I = []; for (let i = 0; i <= S; i++) { const u = Math.pow(i / S, 1.3); P.push(u, -1, 0, u, 1, 0); if (i < S) { const a = i * 2; I.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } }
  const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.instanceCount = L.length;
  const A = (n, k, f) => g.setAttribute(n, new THREE.InstancedBufferAttribute(new Float32Array(L.flatMap(f)), k)); A('iO', 3, (e) => e.o); A('iV', 3, (e) => e.v); A('iP', 4, (e) => [e.t, e.l, e.lag, e.k]); A('iC', 3, (e) => e.c);
  const m = new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: FS, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: { uT: { value: 0 }, uPx: { value: 1 }, uN: { value: 0 }, uShow: { value: new THREE.Vector2(540, 960) } } });
  const o = new THREE.Mesh(g, m); o.frustumCulled = false; o.renderOrder = 6; return o;
}
const COLORS = { t: [1, .50, .11], o: [1, .64, .24], q: [1, .36, .16], k: [.42, .70, 1], p: [1, .42, .56] };
const uz = (r) => { const z = r() * 2 - 1, a = r() * TAU, s = Math.sqrt(1 - z * z); return [Math.cos(a) * s, Math.sin(a) * s, z]; };

export async function sparkles({ Q, scene, CY }) {
  const r = mulberry32(2027), G = new THREE.Group(); scene.add(G);
  const burst = (L, x, y, z, t, n, power, shade, l, lag, k = 1.5) => { for (let i = 0; i < n; i++) { const d = uz(r), v = power * (.93 + r() * .11); L.push({ o: [x, y, z], v: d.map((q) => q * v), t: t + r() * .03, l: l * (.75 + r() * .35), lag, k, c: COLORS[r() < .18 ? 'o' : shade] }); } };
  // the frozen ones
  const M = [], n1 = Q.amount(84);
  burst(M, -3.0, CY + 1.5, -2.6, 0, n1, 3.5, 't', 2.9, .62); burst(M, 3.2, CY + .2, -3, 0, n1, 3.3, 't', 2.9, .62); burst(M, 1.5, CY + 4.1, -4, 0, n1, 3.2, 'o', 2.9, .55); burst(M, -7.6, CY + .6, -5, 0, n1, 4, 't', 2.9, .6); burst(M, 8.2, CY + 1.4, -6, 0, n1, 4.2, 'q', 2.9, .6);
  // the fireworks at midnight
  const J = [], n2 = Q.amount(170);
  [[-2.6, 6.4, -9, 4.35, 8.2, 't'], [3.4, 1.6, -5, 4.55, 5.6, 'q'], [-2.9, 3.9, -5, .15, 5, 't'], [3.0, 4.6, -6, .4, 5.4, 'o'], [-.2, 5.6, -8, .8, 6.2, 't'], [-4.2, 1.2, -5, 1.0, 4.2, 'p'], [4.3, 1.4, -5, 1.2, 4.4, 'k'], [2.0, 5.2, -7, 1.75, 5.6, 'q'], [-2.7, 5.0, -7, 2.1, 5.8, 'o'], [3.7, 3.0, -5, 2.55, 4.6, 't'], [-3.9, 2.8, -5, 2.95, 4.6, 'k'], [.6, 6, -8, 3.3, 6, 't'], [-2.4, 4.0, -6, 3.8, 5, 'q'], [3.2, 4.4, -6, 4.1, 5, 'o'], [-9, 3.4, -8, .5, 6, 'o'], [9, 3.8, -8, .9, 6, 't'], [-7.5, 4.6, -7, 2.3, 5.6, 't'], [8, 2.6, -7, 2.7, 5.6, 'p'], [-9, 2.6, -8, 3.6, 6, 'q'], [7.5, 5, -8, 3.9, 6, 'o']].forEach(([x, y, z, t, k, c], i) => burst(J, x, CY + y, z, STRIKE + t * .95, n2, k * 1.28, c === 'p' ? 'o' : c, i % 3 === 1 ? 2.7 : 2.0, i % 3 === 1 ? .95 : .48, i % 3 === 1 ? 1.9 : 1.5));
  // sparks thrown from the center of the clock
  for (let i = 0; i < Q.amount(260); i++) { const a = r() * TAU, v = 3 + r() * 9; J.push({ o: [0, CY, .5], v: [Math.cos(a) * v, Math.sin(a) * v + .6, (r() - .25) * 5], t: STRIKE - .02 + r() * r() * .5, l: .9 + r() * 1.5, lag: .16 + r() * .16, k: 1.7, c: COLORS[r() < .5 ? 't' : 'o'] }); }
  // each jolt at the start: sparks fly from the teeth
  const X = []; TICKS.forEach((t0, k) => { const a0 = [.5, 2.4, 4.1, 5.6, 1.5][k], x = Math.cos(a0) * 1.15, y = CY + Math.sin(a0) * 1.15; for (let i = 0; i < Q.amount(70); i++) { const a = a0 + (r() - .5) * 2.4, v = 1.2 + r() * r() * 6; X.push({ o: [x, y, .5], v: [Math.cos(a) * v, Math.sin(a) * v + .8, 1 + r() * 3], t: t0 + r() * .05, l: .5 + r() * .9, lag: .06 + r() * .08, k: 1.6, c: COLORS[r() < .6 ? 'o' : 't'] }); } });
  const ice = ribbon(M), live = ribbon(J), jolt = ribbon(X); G.add(ice, live, jolt);
  // the ice cracks: a bright web runs from the point of the strike; on the return it closes from the outside in
  const ym = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uT: { value: 0 } }, vertexShader: 'varying vec2 vP; void main(){ vP=position.xy; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `varying vec2 vP; uniform float uT; ${NOISE} float dir2(vec2 p){ vec2 i=floor(p),f=fract(p); float a=9.,b=9.; for(int x=-1;x<=1;x++)for(int y=-1;y<=1;y++){ vec2 g=vec2(x,y); float d=length(g+vec2(h12(i+g),h12(i+g+31.7))-f); if(d<a){b=a;a=d;}else if(d<b)b=d; } return b-a; }
    void main(){ float R=length(vP); vec2 q=vP+(vec2(n3(vec3(vP*5.,1.)),n3(vec3(vP*5.,8.)))-.5)*.28; float y=smoothstep(.055,.0,dir2(q*1.7))+.45*smoothstep(.06,.0,dir2(q*4.3+3.)), k=0.;
      ${TICKS.map((t0, i) => { const a = [.5, 2.4, 4.1, 5.6, 1.5][i]; return `{ float a=uT-${t0.toFixed(2)}, d=length(vP-vec2(${(Math.cos(a) * 1.9).toFixed(3)},${(Math.sin(a) * 1.9).toFixed(3)})); if(a>0.) k+=smoothstep(a*7.+.05,a*7.-.35,d)*smoothstep(1.9,.3,d)*exp(-a*2.6)*1.5; }`; }).join(' ')}
      float z=uT-${STRIKE.toFixed(2)}; if(z>-.5&&z<1.2) k+=(z<0.?smoothstep(-.5,0.,z):exp(-z*6.))*1.8*smoothstep(1.2,2.,R);
      float w=(uT-${RETURN.toFixed(2)})/2.7; if(w>0.&&w<1.){ float f=mix(3.6,.2,w); k+=exp(-pow((R-f)*2.6,2.))*1.1*sin(w*3.1416); }
      k*=smoothstep(3.4,2.5,R)*smoothstep(.5,1.5,R); gl_FragColor=vec4(vec3(.62,.86,1.)*y*k*1.6,1.); }` }); const bright = new THREE.Mesh(new THREE.PlaneGeometry(7, 7), ym); bright.position.set(0, CY, .60); bright.renderOrder = 6; scene.add(bright);

  // ---------- 2027 ----------
  const uK = { value: 0 }, uN = { value: 0 }, digits = new THREE.Group(); digits.position.set(-.2, CY + 2.92, .5); digits.scale.setScalar(.9); scene.add(digits);
  const TWO = [[0, .72], [.10, .92], [.30, 1.0], [.46, .82], [.38, .52], [.17, .22], [-.04, .03], [.10, .09], [.30, -.02], [.60, .10]], ZERO = [[.40, .97], [.16, .84], [.03, .46], [.13, .08], [.33, .0], [.53, .22], [.59, .60], [.48, .92], [.32, .99], [.25, .84], [.44, .80], [.72, .98]], SEVEN = [[.0, .80], [.06, .97], [.30, .89], [.66, 1.02], [.48, .64], [.30, .26], [.20, -.22]];
  const B = 1.12, HK = [TWO, ZERO, TWO, SEVEN].map((q, i) => new THREE.CatmullRomCurve3(q.map(([x, y]) => new THREE.Vector3((x + y * .24 + i * .80 - 1.62) * B, (y + i * .05) * B, 0)), false, 'centripetal')), P0 = [], R0 = [], N = Q.amount(4200), v = new THREE.Vector3();
  const draw = (i, q, power) => { const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uK, uN }, vertexShader: 'varying vec2 vU; varying vec3 vN,vV,vL; void main(){ vU=uv; vL=position; vec4 p=modelViewMatrix*vec4(position,1.); vN=normalMatrix*normal; vV=-p.xyz; gl_Position=projectionMatrix*p; }',
    fragmentShader: `varying vec2 vU; varying vec3 vN,vV,vL; uniform float uK,uN; ${NOISE} void main(){ float d=uK*1.06-(${i.toFixed(1)}+vU.x)/4.; if(d<0.) discard; float f=pow(max(dot(normalize(vN),normalize(vV)),0.),1.8), h=exp(-d*26.), e=.55+.9*n3(vL*14.+uN*30.); gl_FragColor=vec4(mix(vec3(1.,.60,.18),vec3(1.,.93,.74),h)*(e+3.*h)*f*${power.toFixed(2)},1.); }` });
    const o = new THREE.Mesh(new THREE.TubeGeometry(HK[i], 110, q, 7, false), m); o.renderOrder = 7; digits.add(o); };
  HK.forEach((c, i) => { draw(i, .015, 2.2); draw(i, .060, .20); });
  for (let i = 0; i < N; i++) { const u = r() * 4, k = Math.min(3, Math.floor(u)); HK[k].getPointAt(u - k, v); const g = r() < .82 ? .022 : .10, a = r() * TAU, q = Math.sqrt(-2 * Math.log(1 - r() * .97)) * g; P0.push(v.x * digits.scale.x + digits.position.x + Math.cos(a) * q, v.y * digits.scale.y + digits.position.y + Math.sin(a) * q, .5 + (r() - .5) * .06); R0.push(u / 4, r(), r(), r()); }
  const ng = new THREE.BufferGeometry(); ng.setAttribute('position', new THREE.Float32BufferAttribute(P0, 3)); ng.setAttribute('aR', new THREE.Float32BufferAttribute(R0, 4));
  const nm = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uT: { value: -1 }, uH: { value: 960 }, uN },
    vertexShader: `attribute vec4 aR; uniform float uT,uH,uN; varying float vK; void main(){ float k=clamp((uT-${STRIKE.toFixed(2)}-.35-aR.x*1.5)/(.45+aR.y*.35),0.,1.); k=1.-pow(1.-k,3.); vec3 c=vec3(0.,${CY.toFixed(2)},.5); vec3 p=mix(c,position,k); vec3 d=normalize(aR.yzw-.5); p+=d*sin(k*3.14159)*.9+vec3(sin(k*3.1+aR.w*6.)*.5*(1.-k),0.,0.);
      float g=max(uT-${(RETURN - .1).toFixed(2)}-aR.x*.5,0.); p+=(d*vec3(.7,.35,.5)+vec3(0.,-.35*g,0.))*g*1.2; vec4 q=viewMatrix*vec4(p,1.); gl_Position=projectionMatrix*q; vK=smoothstep(0.,.06,k)*smoothstep(1.5,.5,g)*(.25+.75*pow(.5+.5*sin(uN*6.2831853*(12.+floor(aR.z*24.))+aR.w*6.3),2.)); gl_PointSize=clamp(uH*projectionMatrix[1][1]*.5*(.020+.050*pow(aR.y,5.))/-q.z,1.5,60.); }`,
    fragmentShader: 'varying float vK; void main(){ float r=length(gl_PointCoord-.5)*2.; float a=exp(-r*r*5.)-.007; if(a<0.) discard; gl_FragColor=vec4(vec3(1.,.70,.30)*a*vK*2.4,1.); }' });
  const spotOf = new THREE.Points(ng, nm); spotOf.frustumCulled = false; spotOf.renderOrder = 7; scene.add(spotOf);

  // ---------- the flash ----------
  const flash = glowSprite(0xffc268, 1, 1); flash.position.set(0, CY, .62); scene.add(flash); const flash2 = glowSprite(0xff8a2a, 1, 1); flash2.position.set(0, CY, -.5); scene.add(flash2);
  const flashGlow = new THREE.Mesh(new THREE.PlaneGeometry(19, 19), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uK: { value: 0 }, uA: { value: 0 } }, vertexShader: 'varying vec2 vU; void main(){ vU=uv*2.-1.; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `varying vec2 vU; uniform float uK,uA; ${NOISE} void main(){ float r=length(vU); vec2 d=vU/max(r,1e-3); float a=n3(vec3(d*5.,uA))*.6+n3(vec3(d*13.,uA*2.+4.))*.4; a=smoothstep(.45,.9,a); gl_FragColor=vec4(vec3(1.,.62,.24)*a*uK*smoothstep(1.,.15,r)*exp(-r*2.2)*2.6,1.); }` }));
  flashGlow.position.set(0, CY, -.45); flashGlow.renderOrder = 5; scene.add(flashGlow);

  // ---------- golden dust around the clock (frozen at first) ----------
  const cn = Q.amount(520), cP = [], cR = []; for (let i = 0; i < cn; i++) { const a = r() * TAU, R = 1.6 + r() * 3.2; cP.push(Math.cos(a) * R, CY + Math.sin(a) * R * .95, -.6 + r() * 3.2); cR.push(r(), r(), r(), r()); }
  const cg = new THREE.BufferGeometry(); cg.setAttribute('position', new THREE.Float32BufferAttribute(cP, 3)); cg.setAttribute('aR', new THREE.Float32BufferAttribute(cR, 4));
  const cm = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uD: { value: 0 }, uN, uH: { value: 960 }, uK: { value: .5 } }, vertexShader: `attribute vec4 aR; uniform float uD,uN,uH,uK; varying float vK; void main(){ vec3 p=position; float s=uD*6.2831853; p+=vec3(sin(s*2.+aR.x*6.3)-sin(aR.x*6.3),sin(s*3.+aR.y*6.3)-sin(aR.y*6.3),sin(s*2.+aR.z*6.3)-sin(aR.z*6.3))*.45; vec4 q=viewMatrix*vec4(p,1.); gl_Position=projectionMatrix*q; vK=uK*(.35+.65*pow(.5+.5*sin(uN*6.2831853*(4.+floor(aR.z*8.))+aR.w*6.3),3.)); gl_PointSize=clamp(uH*projectionMatrix[1][1]*.5*(.02+.035*aR.y*aR.y*aR.y)/-q.z,1.2,40.); }`, fragmentShader: 'varying float vK; void main(){ float r=length(gl_PointCoord-.5)*2.; float a=exp(-r*r*4.5)-.012; if(a<0.) discard; gl_FragColor=vec4(vec3(1.,.66,.26)*a*vK*1.8,1.); }' });
  const motes = new THREE.Points(cg, cm); motes.frustumCulled = false; motes.renderOrder = 7; scene.add(motes);

  return { digits, resize(px, h, w2) { nm.uniforms.uH.value = cm.uniforms.uH.value = h; for (const o of [ice, live, jolt]) o.material.uniforms.uShow.value.set(w2, h); },
    update({ t, s, d, heat }) {
      const N = s.clock / TOTAL, y = fireAge(t); uN.value = N; ice.visible = y > .001; ice.material.uniforms.uT.value = y; ice.material.uniforms.uN.value = N;
      live.visible = t > STRIKE - .1 && t < RETURN + 2.3; live.material.uniforms.uT.value = t < RETURN ? t : RETURN - (RETURN - STRIKE + .15) * Math.pow(ease(0, 2.3, t - RETURN), 1.0); jolt.visible = t < 3.4; jolt.material.uniforms.uT.value = t; ym.uniforms.uT.value = t; bright.visible = t < 3.6 || (t > STRIKE - .5 && t < STRIKE + 1.2) || t > RETURN; live.material.uniforms.uN.value = N;
      const q = t - STRIKE; uK.value = Math.min(1, Math.max(0, (q - .75) / 1.6)) * (1 - ease(RETURN - .1, RETURN + .9, t)); digits.visible = uK.value > .003; spotOf.visible = q > 0 && t < RETURN + 1.7; nm.uniforms.uT.value = t;
      const z = q < 0 ? ease(-.45, 0, q) * .25 : Math.exp(-q * 2.6), z2 = q < 0 ? 0 : Math.exp(-q * .75) * (1 - ease(3.6, 5.2, q)); flash.visible = z > .004; flash.scale.setScalar(1 + z * 5); flash.material.opacity = Math.min(1, z * 1.1); flash2.visible = z2 > .01; flash2.scale.setScalar(5 + z2 * 4); flash2.material.opacity = z2 * .13; flashGlow.visible = z2 > .01; flashGlow.material.uniforms.uK.value = z2 * z2 * .22; flashGlow.material.uniforms.uA.value = q * .35;
      cm.uniforms.uD.value = d; cm.uniforms.uK.value = .35 + heat * .65;
    } };
}

// ---------- trails drawn by the tips of the hands ----------
class Path extends THREE.Curve { constructor(f) { super(); this.f = f; } getPoint(u, o = new THREE.Vector3()) { return this.f(u, o); } }
// outline of a capsule: a full turn that starts at the top middle
export function capsule({ w, h, y = 0, b = 1, z = .09 }) { const R = h / 2, a = w / 2 - R, P = Math.PI * R, U = 4 * a + 2 * P;
  return new Path((u, o) => { let q = ((u % 1) + 1) % 1 * U; if (q < a) o.set(q, R, 0); else if ((q -= a) < P) { const g = Math.PI / 2 - q / R; o.set(a + Math.cos(g) * R, Math.sin(g) * R, 0); } else if ((q -= P) < 2 * a) o.set(a - q, -R, 0); else if ((q -= 2 * a) < P) { const g = -Math.PI / 2 - q / R; o.set(-a + Math.cos(g) * R, Math.sin(g) * R, 0); } else o.set(-a + q - P, R, 0); o.x *= b; o.y += y; o.z = z; return o; }); }
export function trails({ F, capsules }) {
  const L = [], curve = [];
  const mk = (G, c, r0, power) => { const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uH: { value: 0 }, uS: { value: 0 }, uK: { value: power } }, vertexShader: 'varying vec2 vU; varying vec3 vN,vV; void main(){ vU=uv; vec4 p=modelViewMatrix*vec4(position,1.); vN=normalMatrix*normal; vV=-p.xyz; gl_Position=projectionMatrix*p; }', fragmentShader: 'varying vec2 vU; varying vec3 vN,vV; uniform float uH,uS,uK; void main(){ float d=uH-vU.x; if(d<0.||uS<.003) discard; float f=pow(max(dot(normalize(vN),normalize(vV)),0.),1.6); float b=.55+2.6*exp(-d*9.); gl_FragColor=vec4(mix(vec3(1.,.50,.12),vec3(1.,.86,.58),exp(-d*7.))*b*f*uS*uK,1.); }' }); const o = new THREE.Mesh(new THREE.TubeGeometry(c, 160, r0, 8, false), m); o.frustumCulled = false; o.renderOrder = 8; G.add(o); L.push(m); return o; };
  // wide loops are drawn, then tighten into the outline of a field
  const wide = (u) => 1 - ease(.60, 1, u), GR = capsules.map((k) => { const g = new THREE.Group(); g.position.y = k.y; F.add(g); const c = capsule({ ...k, y: 0 }); curve.push(c); mk(g, c, .020, 1.9); mk(g, c, .075, .26);
    for (let i = 0; i < 3; i++) mk(g, new Path((u, o) => { const a = Math.PI / 2 - u * TAU * 1.03; return o.set(k.b * Math.cos(a) * (k.w / 2 + .03 + i * .045), Math.sin(a) * (k.h / 2 + .03 + i * .075) + Math.cos(a) * (i - 1) * .10, .10 + .16 * Math.sin(a + i)); }), i ? .007 : .011, .9); return g; });
  const head = capsules.map(() => { const y = glowSprite(0xffc877, .62, 1); y.renderOrder = 9; F.add(y); return y; });
  return { point: (i, u, o) => { curve[i].getPoint(u, o); const e = wide(u); o.x *= 1 + .14 * e; o.y = o.y * (1 + .62 * e) + capsules[i].y; return o; }, update(u, sh) { L.forEach((m) => { m.uniforms.uH.value = u * 1.02; m.uniforms.uS.value = sh; }); const e = wide(u); GR.forEach((g) => g.scale.set(1 + .14 * e, 1 + .62 * e, 1)); head.forEach((b, i) => { curve[i].getPoint(Math.min(u, .9999), b.position); b.position.x *= 1 + .14 * e; b.position.y = b.position.y * (1 + .62 * e) + capsules[i].y; b.position.z += .08; b.visible = u > .001 && sh > .01; b.material.opacity = sh * (1 - ease(.96, 1, u)); }); } };
}
void WAIT;
