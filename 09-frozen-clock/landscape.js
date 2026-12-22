// Night landscape: sky, full moon, mountains, forest, frozen lake with a reflection, snowy shore, front branches
import * as THREE from 'three';
import { mulberry32, pattern, NOISE, ease } from './utils.js';
import { noise2, snowGround, snowMaterial, spruce, glowSprite } from './nature.js';
import { buildBranches, branchMaterial } from './branches.js';
import { TAU, TOTAL } from './timeline.js';

export const MOON = new THREE.Vector3(12.6, 33.4, -62);
const MIST = new THREE.Color(0x0a1738);

function sky() {
  const m = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { uMoon: { value: MOON.clone().normalize() }, uN: { value: 0 }, uV: { value: 0 } },
    vertexShader: 'varying vec3 vD; void main(){ vD=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `varying vec3 vD; uniform vec3 uMoon; uniform float uN,uV; ${NOISE}
    void main(){ vec3 d=normalize(vD); float y=max(d.y,0.); vec3 c=mix(vec3(.018,.046,.125),vec3(.0045,.012,.046),smoothstep(0.,.34,y)); c=mix(c,vec3(.0018,.004,.018),smoothstep(.25,.75,y));
      float o=max(dot(d,uMoon),0.); c+=vec3(.16,.24,.42)*pow(o,90.)*.30+vec3(.05,.09,.2)*pow(o,12.)*.22;
      float b=fb3(vec3(d.x*3.4,d.y*11.,d.z*3.4)+vec3(uV,0.,0.)), k=smoothstep(.44,.78,b)*smoothstep(.02,.14,y)*(1.-smoothstep(.34,.6,y)); c=mix(c,vec3(.022,.042,.10)+vec3(.45,.58,.85)*pow(o,40.)*.34,k*.6);
      vec3 q=d*150.; vec3 i=floor(q); float h=h13(i); vec3 f=fract(q)-.5; float s=smoothstep(.985,1.,h)*smoothstep(.33,.0,length(f)); c+=vec3(.8,.88,1.)*s*(1.-k)*smoothstep(.03,.2,y)*(1.1+.9*sin(uN*6.2831853*(3.+floor(h13(i+5.)*5.))+h13(i+2.)*6.3));
      c+=vec3(1.,.55,.2)*.05*exp(-d.y*d.y*60.)*step(d.z,0.); gl_FragColor=vec4(c,1.); }` });
  const o = new THREE.Mesh(new THREE.SphereGeometry(150, 40, 24), m); o.frustumCulled = false; o.renderOrder = -10; return { o, m };
}
function moon() {
  const G = new THREE.Group(); G.position.copy(MOON); G.position.y += 12.5;
  const m = new THREE.ShaderMaterial({ fog: false, transparent: true, depthWrite: false, vertexShader: 'varying vec2 vU; void main(){ vU=uv*2.-1.; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `varying vec2 vU; ${NOISE} void main(){ float r=length(vU); if(r>1.) discard; vec3 p=vec3(vU,sqrt(1.-r*r)); float a=fb3(p*1.9+3.), b=fb3(p*6.+1.), k=smoothstep(.06,.0,abs(crack(p*3.2)-.12)); float v=mix(1.,.34,smoothstep(.40,.60,a))*(.62+.76*b)+k*.10; v*=mix(.45,1.,pow(p.z,.6)); gl_FragColor=vec4(mix(vec3(.72,.82,1.),vec3(1.,.95,.84),v)*v*.92,smoothstep(1.,.93,r)); }` });
  const o = new THREE.Mesh(new THREE.CircleGeometry(2.55, 64), m); G.add(o); const h = glowSprite(0x86aef5, 13, .16); h.renderOrder = -4; G.add(h); o.renderOrder = -6; m.depthTest = h.material.depthTest = true; return G;
}
// ridges: each octave is stronger along the crest of the one before, so ridges and gullies connect
const ridge = (x, y, n = 6) => { let a = .55, w = 1, s = 0; for (let i = 0; i < n; i++) { let v = 1 - Math.abs(2 * noise2(x, y) - 1); v *= v * w; s += v * a; w = Math.min(1, v * 1.7 + .12); const q = x * 1.62 - y * 1.26 + 7.3; y = x * 1.26 + y * 1.62 + 3.9; x = q; a *= .5; } return s; };
function mountain(width, z, tall, seed, valley, nx = 260, nz = 72) {
  const g = new THREE.PlaneGeometry(width, 34, nx, nz); g.rotateX(-Math.PI / 2); const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getZ(i), e = Math.pow(Math.max(0, 1 - Math.abs(y) / 17), 1.15), u = ease(valley * .3, valley * 1.5, Math.abs(x + seed % 3)), eg = (noise2(x * .11 + seed + 40, y * .11 + 60) - .5) * 9; p.setY(i, tall * e * (.22 + .78 * u) * (.26 + 1.12 * ridge((x + eg) * .050 + seed + 50, (y + eg * .6) * .062 + seed * 1.7 + 50)) - .6); }
  g.computeVertexNormals();
  // the moon stands to the side: one slope is lit, the other is dark; snow lies by slope, with forest and mist below
  const m = pattern(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .95 }), 'mv-mountain3', `float a=fb3(vP*.9), b=fb3(vP*vec3(2.6,5.,2.6)+3.), c=n3(vP*7.); vec3 nq=normalize(vNo+vec3(a-.47,0.,b-.47)*.55);
    float elev=clamp(vP.y/uB,0.,1.), q=smoothstep(.30,.50,vNo.y+(b-.47)*.80+(a-.47)*.5+(c-.5)*.12+elev*.10)*smoothstep(.03,.20,elev+(a-.47)*.30), L=dot(nq,normalize(vec3(.74,.40,.54))), bright=smoothstep(-.05,.80,L);
    vec3 rock=mix(vec3(.010,.017,.036),vec3(.060,.078,.115),b*.8+.2*c), snow=mix(vec3(.065,.130,.300),vec3(.86,.93,1.04),bright); rock*=.45+1.3*bright;
    vec3 forestMask=vec3(.006,.013,.026)*(.6+.9*c); diffuseColor.rgb=mix(mix(rock,forestMask,smoothstep(.20,.08,elev+(b-.47)*.22)),snow,q); slH=b*.16+c*.02;`, { uniforms: { uB: { value: tall } }, head: 'uniform float uB;' });
  const o = new THREE.Mesh(g, m); o.position.z = z; return o;
}
// distant pine: tiers of drooping star-shaped cones
function pine(seed, snowy) {
  const r = mulberry32(seed), P = [], U = [], V = 11, n = 9; const nq = (a, b, c, u) => { P.push(...a, ...b, ...c); U.push(...u); };
  for (let k = 0; k < V; k++) { const u = k / V, y1 = .10 + u * .86 + .10, R = .21 * Math.pow(1 - u, .82) + .012, f = r() * 6; for (let i = 0; i < n; i++) { const a = f + i / n * TAU, w = TAU / n * .62, R1 = R * (.72 + r() * .45), y0 = y1 - .12 - R * .32; const e = [Math.cos(a) * R1, y0, Math.sin(a) * R1], l = [Math.cos(a - w) * R1 * .5, y0 + .045, Math.sin(a - w) * R1 * .5], o = [Math.cos(a + w) * R1 * .5, y0 + .045, Math.sin(a + w) * R1 * .5], t = [0, y1, 0]; nq(t, e, l, [1, 1, 0, .4, .4, .1]); nq(t, o, e, [1, 1, .4, .1, 0, .4]); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.computeVertexNormals(); void snowy; return g;
}
const forestMat = () => pattern(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .9, side: THREE.DoubleSide }), 'mv-forest', `float a=fb3(vP*6.), q=smoothstep(.40,.72,a+vQ.x*.20); diffuseColor.rgb=mix(vec3(.004,.012,.022),vec3(.16,.23,.36),q*.55); slH=a*.01;`);

export function landscape({ Q, scene, uWarm, rand }) {
  const r = rand || mulberry32(3), G = new THREE.Group(); scene.add(G); scene.fog = new THREE.FogExp2(MIST, .0085);
  const os = sky(), MOON_G = moon(), MOON_Y = MOON_G.position.y; G.add(os.o, MOON_G, mountain(150, -58, 21, 5.3, 8.5), mountain(110, -40, 10, 33.1, 9));
  // the shore rises around the lake
  const ridgeLine = (x, z) => { const e = 6.3 + 1.5 * Math.sin(z * .32 + 1) + Math.sin(z * .81 + (x > 0 ? 2 : 0)) * .7; return -.75 + 1.7 * ease(e - 1.3, e + 2.6, Math.abs(x)) + 1.5 * ease(-13, -19, z) + .7 * ease(e + 2, e + 9, Math.abs(x)); };
  const ground = snowGround({ width: 64, len: 44, share: 150, power: .55, period: .3, mat: snowMaterial({ tint: 0x8294b6 }), shape: (x, z) => ridgeLine(x, z - 13) }); ground.position.z = -13; G.add(ground); const elev = (x, z) => ground.height(x, z + 13);
  // forest
  const om = forestMat(), d = new THREE.Object3D();
  for (let k = 0; k < 3; k++) { const n = Q.amount(150), o = new THREE.InstancedMesh(pine(k + 3), om, n); for (let i = 0; i < n; i++) { let x, z; do { z = -4 - r() * 24; x = (r() - .5) * 60; } while (elev(x, z) < .25); const h = (1.9 + r() * 2.3) * (z < -14 ? 1.15 : 1); d.position.set(x, elev(x, z) - .1, z); d.rotation.set((r() - .5) * .06, r() * 6, (r() - .5) * .06); d.scale.set(h * (.9 + r() * .3), h, h * (.9 + r() * .3)); d.updateMatrix(); o.setMatrixAt(i, d.matrix); } o.frustumCulled = false; G.add(o); }
  // spruces nearby
  [[-6.6, -3.5, 5.4], [7.4, -4.4, 5.8], [-9.2, -1.4, 6.4], [9.8, -1, 6.2]].forEach(([x, z, h], i) => { const a = spruce({ Q, height: h, tiers: 13, density: .22, snow: .3, seed: 31 + i, shadow: false }); a.position.set(x, elev(x, z) - .05, z); (a.isObject3D ? a : a.group).rotation.y = i * 1.7; G.add(a); });

  // frosted branches in front
  const shm = branchMaterial(), sg = [4, 9].map((k) => buildBranches(k, Q.lite ? .4 : 1)), SH = [];
  const branch = (g, x, y, z, a, b, s) => { const o = new THREE.Mesh(sg[g], shm); o.position.set(x, y, z); o.rotation.set(b, 0, a); o.scale.setScalar(s); G.add(o); SH.push([o, a, r() * 6, x, y]); };
  branch(0, -2.75, 6.05, 5.6, -.42, .2, 1.35); branch(1, -2.7, 5.1, 5.2, -.30, -.6, 1.0); branch(1, -2.1, 6.75, 5.4, -.75, .5, 1.1);
  branch(0, 2.9, 6.9, 5.2, Math.PI + .62, .3, .85); branch(1, -4.6, 6.3, 4, -.3, .2, 1.9); branch(0, 5.4, 6.6, 4, Math.PI + .4, .2, 1.9);

  // ---------- lake ----------
  const rt = new THREE.WebGLRenderTarget(256, 256, { type: THREE.HalfFloatType }), TM = new THREE.Matrix4();
  const U = { tA: { value: rt.texture }, uM: { value: TM }, uWarm, uStrike: { value: 0 }, uC: { value: new THREE.Vector3(0, 3.3, 0) } };
  const km = new THREE.ShaderMaterial({ uniforms: U, vertexShader: 'varying vec3 vW; varying vec4 vA; uniform mat4 uM; void main(){ vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; vA=uM*w; gl_Position=projectionMatrix*viewMatrix*w; }',
    fragmentShader: `varying vec3 vW; varying vec4 vA; uniform sampler2D tA; uniform float uWarm,uStrike; uniform vec3 uC; ${NOISE}
    float dir2(vec2 p){ vec2 i=floor(p),f=fract(p); float a=9.,b=9.; for(int x=-1;x<=1;x++)for(int y=-1;y<=1;y++){ vec2 g=vec2(x,y); float d=length(g+vec2(h12(i+g),h12(i+g+31.7))-f); if(d<a){b=a;a=d;}else if(d<b)b=d; } return b-a; }
    void main(){ vec2 p=vW.xz; float D=length(cameraPosition-vW), u=smoothstep(34.,5.,D); vec3 V=normalize(cameraPosition-vW);
      float a=fb3(vec3(p*.55,1.)), b=n3(vec3(p*3.2,4.)), e=n3(vec3(p*15.,2.));
      vec2 bz=vec2((b-.5)*.010+(e-.5)*.005*u,(a-.5)*.03+(b-.5)*.016); vec2 q=vA.xy/vA.w+bz; vec3 R=vec3(0.); float W=0.;
      for(int i=0;i<7;i++){ float k=float(i)-3., w=exp(-k*k*.16); R+=min(texture2D(tA,q+vec2((e-.5)*.004,k*.0105)).rgb,vec3(7.))*w; W+=w; } R/=W;
      float F=.34+.66*pow(1.-max(V.y,0.),3.2); vec2 qq=p+vec2(a,b)*.35; float w1=fwidth(p.x)*.9+.004; float y1=smoothstep(.028+w1,.0,dir2(qq*.42)), y2=smoothstep(.03+w1*2.,.0,dir2(qq*1.35+7.))*smoothstep(.45,.62,a);
      vec3 ic=mix(vec3(.002,.006,.018),vec3(.006,.020,.048),a); float jl=min(1.,y1*.8+y2*.45)*u; float og=exp(-length(p-vec2(0.,.9))*.42); vec3 il=vec3(1.,.55,.18)*uWarm*og*1.3+vec3(1.,.8,.5)*uStrike*og*1.6;
      float qr=smoothstep(.50,.70,fb3(vec3(p*vec2(.34,.6),9.))+smoothstep(3.4,7.,abs(p.x)+.7*sin(p.y*.5))*.32-.02); qr*=.55+.45*fb3(vec3(p*6.,1.));
      vec3 c=ic+R*F*(1.-.75*qr); c+=(vec3(.14,.30,.55)*.30+il*.35)*jl; c+=(vec3(.05,.10,.21)*.34+il*.4)*qr;
      float x0=cameraPosition.x*clamp(p.y/max(cameraPosition.z,.1),0.,1.), us=(p.x-x0+(b-.5)*.5)/(.62+.07*max(p.y,0.)); float upper=exp(-us*us)*smoothstep(-7.,0.,p.y)*(.25+.75*smoothstep(.42,.7,n3(vec3(p.x*2.2,p.y*7.,3.))*.6+e*.4)); c+=vec3(1.,.56,.17)*upper*(.90+2.3*uWarm+1.1*uStrike);
      float yl=smoothstep(.82,.86,h12(floor(p*46.)))*smoothstep(.35,.0,length(fract(p*46.)-.5))*u*u; c+=yl*(vec3(.4,.6,.9)*.35+il*.8);
      c=mix(c,vec3(${MIST.r.toFixed(4)},${MIST.g.toFixed(4)},${MIST.b.toFixed(4)}),1.-exp(-D*D*.00016)); gl_FragColor=vec4(c,1.); }` });
  const lake = new THREE.Mesh(new THREE.PlaneGeometry(80, 50).rotateX(-Math.PI / 2), km); lake.position.z = -8; lake.frustumCulled = false; G.add(lake);
  const ak = new THREE.PerspectiveCamera(), v = new THREE.Vector3(), pl = new THREE.Plane(), v4 = new THREE.Vector4(), qv = new THREE.Vector4();
  function drawMirror(R, cam, hide) {
    cam.updateMatrixWorld(); ak.position.copy(cam.position); ak.position.y *= -1; cam.getWorldDirection(v); v.y *= -1; ak.up.set(0, 1, 0); ak.lookAt(v.add(ak.position)); ak.updateMatrixWorld(); ak.projectionMatrix.copy(cam.projectionMatrix);
    TM.set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1).multiply(ak.projectionMatrix).multiply(ak.matrixWorldInverse);
    pl.setFromNormalAndCoplanarPoint(v.set(0, 1, 0), new THREE.Vector3(0, -.02, 0)).applyMatrix4(ak.matrixWorldInverse); v4.set(pl.normal.x, pl.normal.y, pl.normal.z, pl.constant); const e = ak.projectionMatrix.elements;
    qv.set((Math.sign(v4.x) + e[8]) / e[0], (Math.sign(v4.y) + e[9]) / e[5], -1, (1 + e[10]) / e[14]); v4.multiplyScalar(2 / v4.dot(qv)); e[2] = v4.x; e[6] = v4.y; e[10] = v4.z + 1; e[14] = v4.w; ak.projectionMatrixInverse.copy(ak.projectionMatrix).invert();
    const Y = [lake, ground, ...SH.map((x) => x[0]), ...hide], es = Y.map((o) => o.visible); Y.forEach((o) => { o.visible = false; }); R.setRenderTarget(rt); R.clear(); R.render(scene, ak); R.setRenderTarget(null); Y.forEach((o, i) => { o.visible = es[i]; });
  }
  return { moonPos(c, aspect = 1, offset = 0, low = 0) { const k = (c.z + 62) / Math.max(4, c.z); MOON_G.position.y = MOON_Y + (aspect > 1 ? -4.2 - low : offset); MOON_G.position.x = c.x + (1.98 * Math.max(1, c.z / 11.5) * Math.max(1, aspect * .9) - c.x) * k; }, drawMirror, U, elev, resize: (w, h) => rt.setSize(Math.max(64, w | 0), Math.max(64, h | 0)), update({ s, d, peak = 0 }) { os.m.uniforms.uN.value = s.clock / TOTAL; os.m.uniforms.uV.value = Math.sin(d * TAU) * .12; for (const [o, a, f, x, y] of SH) o.position.set(x + Math.sign(x) * peak * .85, y + peak * .30, o.position.z), o.rotation.z = a + (Math.sin(d * TAU * 3 + f) - Math.sin(f)) * .02; } };
}
