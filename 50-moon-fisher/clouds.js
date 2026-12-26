// Night sky, a sea of clouds, golden rings on the water and floating felt stars
import * as THREE from 'three';
import { feltMaterial, addPattern, fuzz, starGeometry } from './felt.js';
import { mulberry32, NOISE, glow } from './utils.js';

const V3 = THREE.Vector3;
// a cauliflower-like piece of cloud: a ball covered with round bumps
function puff(seed, a, b, smooth) {
  const r = mulberry32(seed), bumps = (n, k0, k1, h0, h1) => Array.from({ length: n }, () => { const k = r(); return { d: new V3(r() - .5, r() - .32, r() - .5).normalize(), k: k0 + k * k1, h: h0 + k * h1 }; });
  const D1 = smooth ? bumps(9, .6, .3, .12, .14) : bumps(13, .55, .3, .13, .14), D2 = smooth ? [] : bumps(30, .3, .16, .035, .045), g = new THREE.SphereGeometry(1, a, b), P = g.attributes.position, v = new V3(), tints = new Float32Array(P.count * 3);
  const highest = (L) => { let h = 0; for (const q of L) { const c = v.distanceTo(q.d) / q.k; if (c < 1) h = Math.max(h, q.h * Math.sqrt(1 - c * c)); } return h; };
  for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).normalize(); const h = highest(D1), k = highest(D2), s = .55 + .3 * Math.min(1, h / .3) ** 1.4 + .15 * (smooth ? 1 : Math.min(1, k / .06)); tints.set([s * (.86 + .14 * s), s * (.9 + .1 * s), s], i * 3); v.multiplyScalar((smooth ? .8 : .68) + h + k); P.setXYZ(i, v.x, v.y, v.z); }
  g.setAttribute('color', new THREE.BufferAttribute(tints, 3)); g.computeVertexNormals(); return g;
}

export function buildSky({ Q, total, SEA, HOOK_X, HOOK_Z }) {
  const G = new THREE.Group(), uA = { value: 0 };
  const sky = new THREE.Mesh(new THREE.SphereGeometry(80, 48, 32), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { uA }, vertexShader: 'varying vec3 d; void main(){ d=normalize(position); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: NOISE + `varying vec3 d; uniform float uA;
      vec3 stars(vec2 g,float density,float o){ vec2 c=floor(g),f=fract(g)-.5; float h=h12(c+o); if(h>density) return vec3(0.); vec2 q=vec2(h12(c+o+3.1),h12(c+o+7.7))-.5; float r=length(f-q*.7), k=h12(c+o+11.); float n=floor(2.+k*9.);
        float m=.55+.45*sin(uA*n+k*40.); float y=smoothstep(.045+.06*k*k*k,0.,r); return mix(vec3(.62,.76,1.),vec3(1.,.82,.5),step(.6,h12(c+o+5.)))*y*y*m*(.5+4.*k*k*k*k); }
      void main(){ vec3 n=normalize(d); float y=n.y; vec3 c=mix(vec3(.008,.022,.1),vec3(.0016,.0045,.03),smoothstep(-.02,.42,y));
        vec2 s=vec2(atan(n.x,-n.z),asin(clamp(y,-1.,1.))); float dir=s.y-.31-s.x*.42; float mist=fb3(vec3(s*4.5,1.)), t2=fb3(vec3(s*11.,4.)); float b=exp(-dir*dir*22.)*smoothstep(.25,.75,mist+.12);
        c+=b*mix(vec3(.012,.026,.095),vec3(.045,.045,.1),t2)*1.3; c-=b*.015*smoothstep(.5,.7,t2);
        c+=stars(s*30.,.13,0.)+stars(s*58.,.13+b*.25,20.)*.6+stars(s*100.,.12+b*.4,50.)*.35; c+=vec3(.006,.017,.075)*exp(-abs(y)*11.);
        gl_FragColor=vec4(max(c,0.)*smoothstep(-.3,0.,y+.05),1.); }` })); sky.renderOrder = -5; G.add(sky);

  // the sea: dark blue water. The star and the moon are mirrored along the reflected ray, and the rings break the reflection up
  const uPower = { value: 1 }, uSize = { value: .1 }, uStar = { value: new V3(HOOK_X, SEA, HOOK_Z) }, uRings = { value: new THREE.Vector4(-1, -1, -1, -1) };
  const WATER = `{ vec3 W=vec3(vP.x,${SEA.toFixed(3)},-vP.y), V=normalize(W-cameraPosition); vec2 dm=vP.xy-uM; float m=length(dm); vec2 dir=dm/max(m,.02);
    float ripple=.075*cos(m*17.-uA*9.)*exp(-m*.8); for(int i=0;i<4;i++){ float h=uRings[i]; if(h>0.){ float x=(m-.12-h*1.05)/.09; ripple+=.16*x*exp(-x*x)*exp(-h*1.5); } }
    vec2 noise=(vec2(n3(vec3(vP.x*5.,vP.y*13.+sin(uA*3.),2.+cos(uA*3.))),n3(vec3(vP.x*7.+cos(uA*2.),vP.y*15.,7.+sin(uA*2.))))-.5)*.16; vec2 q=dir*ripple+noise;
    vec3 R=reflect(V,normalize(vec3(q.x,1.,-q.y))); float fr=pow(1.-max(R.y,0.),4.), fade=1.-smoothstep(2.2,3.8,m);
    totalEmissiveRadiance+=fade*(vec3(.005,.014,.055)+vec3(.03,.065,.19)*fr*(.6+5.*max(ripple,0.)));
    float L=(uStar.z-W.z)/min(R.z,-.02); vec3 A=W+R*max(L,0.)-uStar; float starGlow=smoothstep(-.9,.5,W.z-uStar.z)*exp(-A.x*A.x/(uSize*uSize*1.2))*exp(-A.y*A.y/(uSize*uSize*4.+.09));
    float Lo=(-.2-W.z)/min(R.z,-.02); vec3 B=W+R*max(Lo,0.)-vec3(-1.6,1.6,0.); float moonGlow=smoothstep(-1.2,.6,W.z+.2)*exp(-B.x*B.x*1.1)*exp(-B.y*B.y*.35);
    totalEmissiveRadiance+=fade*(vec3(1.,.62,.2)*starGlow*uPower*1.5+vec3(1.,.55,.18)*moonGlow*.16); }`;
  const seaMat = addPattern(new THREE.MeshLambertMaterial({ color: 0x15296a }), 'sea', `vec2 w=vP.xy; float a=fb3(vec3(w*.9,2.+.35*sin(uA)))+.5*fb3(vec3(w*2.6+vec2(.25*sin(uA),.25*cos(uA)),5.)); float m=distance(w,uM); diffuseColor.rgb*=.55+.9*a*smoothstep(.8,3.4,m); slH=(a*.5)*smoothstep(1.2,3.2,m)+.012*sin(m*17.-uA*9.)*exp(-m*1.1);`, { head: 'uniform float uA,uPower,uSize; uniform vec2 uM; uniform vec3 uStar; uniform vec4 uRings;', uniforms: { uA, uM: { value: new THREE.Vector2(HOOK_X, -HOOK_Z) }, uPower, uSize, uStar, uRings }, glowCode: WATER });
  const sea = new THREE.Mesh(new THREE.PlaneGeometry(160, 120), seaMat); sea.rotation.x = -Math.PI / 2; sea.position.y = SEA; sea.receiveShadow = true; G.add(sea);

  // clouds
  // a warm edge on the sides that face the moon and the star
  const WARM = `{ vec3 Wn=normalize((vec4(normalize(vNormal),0.)*viewMatrix).xyz), Wp=cameraPosition-(vec4(vViewPosition,0.)*viewMatrix).xyz, o1=vec3(-1.4,1.4,.2)-Wp, o2=uStar-Wp; float q1=length(o1), q2=length(o2), face=.25+.75*rim;
    totalEmissiveRadiance+=diffuseColor.rgb*vec3(2.6,1.25,.34)*face*(pow(max(dot(Wn,o1/q1),0.),1.5)*3.6/(1.+.16*q1*q1)+uPower*pow(max(dot(Wn,o2/q2),0.),1.3)*3.2/(1.+.8*q2*q2)); }`;
  // noise eats into the outline, so the edge of a cloud looks like torn cotton
  const code = `float t=smoothstep(-.35,1.,vNo.y), facing=abs(dot(normalize(vNormal),normalize(vViewPosition))), frizz=n3(vP*30.)*.6+n3(vP*62.)*.4; if(facing<.5*frizz*frizz+.05) discard; diffuseColor.rgb*=mix(vec3(.3,.37,.62),vec3(2.05,1.85,1.5),t*t)*(.9+.2*frizz)*(1.+.7*pow(1.-facing,2.)*(.3+t)); slH+=(n3(vP*7.)*.02+frizz*.01);`;
  const cloudMat = feltMaterial(0x5c79b4, { name: 'cloud', code, sheenTint: 0x8fa8dc, sheen: .42, relief: .7, lit: 0, extra: WARM, head: 'uniform float uPower; uniform vec3 uStar;', uniforms: { uPower, uStar } }), M = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), C = new THREE.Color();
  let rnd = mulberry32(77); const near = [[], [], []], far = [[], [], []], tufts = [[], [], []], sides = [[], [], []];
  const add = (L, x, y, z, r, flat = .92) => L[Math.floor(rnd() * 3)].push({ x, y, z, r, flat, away: L === far || L === sides ? Math.min(1, (-z - 3) / 9) : 0, a: rnd() * 6.28, c: .78 + rnd() * .4 });
  const heap = (L, x, z, k, n) => { for (let i = 0; i < n; i++) { const a = rnd() * 6.28, d = Math.sqrt(rnd()) * k * 1.25, h = 1 - d / (k * 1.5); add(L, x + Math.cos(a) * d * 1.3, SEA - .12 + h * k * .5 * rnd(), z + Math.sin(a) * d * .8, k * (.5 + .42 * h * (.6 + .6 * rnd()))); } };
  for (const [x, z, k, n] of [[-3.0, 1.9, 1.0, 6], [-1.6, 2.7, .7, 5], [-.45, 3.6, .5, 4], [.9, 3.9, .42, 4], [2.1, 3.3, .52, 5], [3.4, 2.2, .95, 6], [-2.3, .2, .8, 5], [3.4, .2, .85, 5], [-1.4, -1.4, .85, 5], [3.1, -1.9, 1, 5], [.3, -2.6, .8, 5], [1.9, -2.9, .8, 5], [-4.8, .4, 1.2, 5], [5.4, 1.1, 1.2, 5], [-3.6, -2.8, 1.1, 5], [5.4, -3.2, 1.2, 5]]) heap(near, x, z, k, n);
  for (let i = 0; i < 74; i++) { const z = -4.2 - 34 * (i / 74) ** 1.35, spread = 6 + -z * .78, x = (rnd() * 2 - 1) * spread, k = 1 + rnd() * .8 - z * .035; heap(far, x, z, k, 5); }
  for (const [x, z, k] of [[13, -34, 5.4], [18, -36, 6], [-16, -35, 5], [-22, -36, 6], [7, -37, 3.6], [25, -34, 5]]) heap(far, x, z, k, 13);
  // small fluffy balls on the big pieces make the heaps look like cauliflower
  for (const L of near) for (const c of L) for (let i = 0; i < 3; i++) { const a = rnd() * 6.28, h = .1 + .75 * rnd(), d = Math.sqrt(1 - h * h) * .86, r = c.r * (.38 + .2 * rnd()); add(tufts, c.x + Math.cos(a) * d * c.r * 1.05, c.y + h * c.r * .8, c.z + Math.sin(a) * d * c.r * .95, r, .9); }
  // screens wider than 16:9 (a phone on its side): clouds fill the sides of the sea too. They use their own random numbers, so the other clouds stay in place
  { const saved = rnd; rnd = mulberry32(191); for (const s of [-1, 1]) for (let i = 0; i < 26; i++) { const z = 1.4 - 40 * (i / 26) ** 1.4, x = s * (7.6 + (i % 2) * 2.4 + rnd() * 1.2 + Math.max(0, -z) * (.74 + .16 * (i % 2))); heap(sides, x, z, 1.15 + rnd() * .6 + Math.max(0, -z) * .055, 5); } rnd = saved; }
  const layers = [[], [], []];
  const place = (L, a, b, hairs, len, smooth) => L.forEach((Y, n) => {
    const g = puff(5 + n * 7, a, b, smooth), I = new THREE.InstancedMesh(g, cloudMat, Y.length), F = hairs ? new THREE.InstancedMesh(fuzz(g, Q.amount(hairs), { len, width: .0062, seed: 90 + n, tint: (p, nn, o) => { const k = .16 + .62 * Math.max(0, .35 + .65 * nn.y); o.setRGB(.2 * k, .34 * k, .8 * k); } }).geometry, fuzz(g, 1).material, Y.length) : null;
    Y.forEach((c, i) => { M.compose(new V3(c.x, c.y, c.z), q.setFromEuler(e.set(0, c.a, 0)), new V3(c.r * 1.1, c.r * c.flat, c.r)); I.setMatrixAt(i, M); I.setColorAt(i, C.setScalar(c.c)); if (c.away) C.setRGB(c.c * (1 + .20 * c.away), c.c * (1 + .06 * c.away), c.c * (1 - .15 * c.away)), I.setColorAt(i, C); F?.setMatrixAt(i, M); F?.setColorAt(i, C); });
    const K = new THREE.Group(); I.receiveShadow = true; I.castShadow = false; I.frustumCulled = false; K.add(I); if (F) { F.frustumCulled = false; F.receiveShadow = true; K.add(F); } G.add(K); layers[n].push(K);
  });
  const low = Q.detail < 1; place(near, low ? 58 : 70, low ? 38 : 46, 3000, .07); place(tufts, low ? 20 : 25, low ? 14 : 17, 420, .085, true); place(far, low ? 28 : 32, low ? 18 : 21, 0, 0); place(sides, 28, 18, 0, 0); const sideGroups = layers.map((L) => L[L.length - 1]); sideGroups.forEach((g) => { g.visible = false; }); cloudMat.vertexColors = true;

  // rings of golden dots
  const rings = new THREE.Mesh(new THREE.PlaneGeometry(5.4, 5.4), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uA, uRings, uK: { value: 1 } }, vertexShader: 'varying vec2 p; void main(){ p=position.xy; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: NOISE + `varying vec2 p; uniform float uA,uK; uniform vec4 uRings; void main(){ float r=length(p), a=atan(p.y,p.x)/6.2831853+.5, s=0.; float f=uA/6.2831853*9.;
      for(int i=0;i<5;i++){ float u=(float(i)+fract(f))/5., R=.14+u*2.3, d=abs(r-R), id=float(i)-floor(f); float n=floor(26.+R*46.); float c=fract(a*n+.02*float(i)); float dots=smoothstep(.42,.1,length(vec2((c-.5)*6.2831853*R/n,r-R))/.045); float h=h12(vec2(floor(a*n),mod(float(i)-floor(f),45.)));
        s+=(exp(-d*d*2600.)*.3+dots*(.25+1.3*h*h))*smoothstep(0.,.1,u)*pow(max(0.,1.-u),1.25); }
      for(int i=0;i<4;i++){ float h=uRings[i]; if(h>0.){ float d=r-.12-h*1.05; s+=(exp(-d*d*1500.)*1.1+exp(-pow(d+.13,2.)*2200.)*.5)*exp(-h*1.7)*smoothstep(0.,.08,h); } }
      s+=exp(-r*r*9.)*.55; gl_FragColor=vec4(vec3(1.,.66,.24)*s*uK*1.7,1.); }` })); rings.rotation.x = -Math.PI / 2; rings.position.set(HOOK_X, SEA + .035, HOOK_Z); rings.renderOrder = 3; G.add(rings);

  // little stars between the clouds and in the sky
  const starGeo = starGeometry(1, .34, 50, 6), starMat = feltMaterial(0xffb93a, { name: 'plain', lit: 1.2 }), floating = [];
  for (const [x, y, z, r] of [[-2.35, -2.35, 1.4, .13], [2.75, -2.4, 1.2, .12], [-.9, -2.55, 2.3, .1], [2.0, -2.62, 2.6, .11], [-1.3, -2.45, -1.0, .11], [2.6, -2.3, -2.2, .13], [.9, -2.2, -3.4, .13], [-3.6, -2.1, -3, .16], [4.7, -2, -2.8, .17], [-4.3, -2.1, 1.6, .14], [5.2, -2.1, 1.3, .14], [-2.2, -1.9, -8, .2], [2.5, -1.8, -9, .22], [5.5, -1.7, -8, .22], [-6.5, -1.8, -8, .22], [-.1, -1.6, -13, .25], [7.5, -1.4, -14, .28], [-9, -1.4, -13, .3],
    [2.35, 4.2, -2, .1], [-2.1, 5.3, -3, .09], [2.7, 2.3, -4, .1], [4.6, 3.6, -3, .13], [6.8, 5, -4, .12], [-4.6, 4.4, -3, .13], [-6.8, 2.6, -4, .12]]) floating.push({ x, y, z, r, f: rnd() * 6.28, n: 2 + Math.floor(rnd() * 4) });
  const starMesh = new THREE.InstancedMesh(starGeo, starMat, floating.length); starMesh.frustumCulled = false; G.add(starMesh);
  const glowGeo = new THREE.PlaneGeometry(1, 1), glowMat = new THREE.MeshBasicMaterial({ map: glow(0xffffff).material.map, color: new THREE.Color(0xffa63c).multiplyScalar(.4), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }), glowMesh = new THREE.InstancedMesh(glowGeo, glowMat, floating.length); glowMesh.frustumCulled = false; glowMesh.renderOrder = 4; G.add(glowMesh);

  return {
    group: G, ringPower: rings.material.uniforms.uK, uPower, uSize, uStar, uRings, showSides(k) { sideGroups.forEach((g) => { g.visible = k; }); },
    update(s) {
      uA.value = s.clock / total * Math.PI * 2; layers.forEach((L, n) => L.forEach((k) => { k.position.y = .035 * s.wave(3, n * 2.1); k.position.x = .05 * s.wave(2, n * 1.7); }));
      floating.forEach((c, i) => { const u = s.wave(c.n, c.f), y = c.y + .06 * u; M.compose(new V3(c.x, y, c.z), q.setFromEuler(e.set(.25 * s.wave(2, c.f), .5 * s.wave(c.n, c.f + 1), .3 * s.wave(1, c.f))), new V3(c.r, c.r, c.r)); starMesh.setMatrixAt(i, M); const k = c.r * (6.2 + 1.6 * s.wave(c.n + 3, c.f)); M.compose(new V3(c.x, y, c.z + .05), s.camera.quaternion, new V3(k, k, k)); glowMesh.setMatrixAt(i, M); });
      starMesh.instanceMatrix.needsUpdate = glowMesh.instanceMatrix.needsUpdate = true;
    },
  };
}
