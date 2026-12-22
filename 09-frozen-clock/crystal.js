// Clear blue ice: solid pieces with smooth edges, cracks and bubbles inside, the light of the clock refracted behind them
import * as THREE from 'three';
import { mulberry32, pattern } from './utils.js';
import { TAU } from './timeline.js';

// faceted piece: the intersection of half spaces with rounded edges. uv.x: closeness to an edge
export function chunk(seed, fine = 9, face = 8, p = 26, cut = [1, .62, .8]) {
  const r = mulberry32(seed), T = [], v = new THREE.Vector3(), n = new THREE.Vector3();
  for (const [x, y, z, d] of [[1, 0, 0, cut[0]], [-1, 0, 0, cut[0]], [0, 1, 0, cut[1]], [0, -1, 0, cut[1]], [0, 0, 1, cut[2]], [0, 0, -1, cut[2]]]) T.push([new THREE.Vector3(x + (r() - .5) * .7, y + (r() - .5) * .55, z + (r() - .5) * .7).normalize(), d * (.82 + r() * .3)]);
  for (let i = 0; i < face; i++) { const a = r() * TAU, y = r() * 1.5 - .5; v.set(Math.cos(a), y, Math.sin(a)).normalize(); T.push([v.clone(), Math.hypot(v.x * cut[0], v.y * cut[1], v.z * cut[2]) * (.78 + r() * .24)]); }
  const g = new THREE.IcosahedronGeometry(1, fine), P = g.attributes.position, N = g.attributes.normal, U = g.attributes.uv;
  for (let i = 0; i < P.count; i++) {
    v.fromBufferAttribute(P, i).normalize(); let s = 0, b = 0, c = 0; n.set(0, 0, 0);
    for (const [m, d] of T) { const k = Math.max(0, m.dot(v)) / d; s += Math.pow(k, p); n.addScaledVector(m, Math.pow(k, p - 1) / d); if (k > b) { c = b; b = k; } else if (k > c) c = k; }
    v.multiplyScalar(Math.pow(s, -1 / p)); P.setXYZ(i, v.x, v.y, v.z); n.normalize(); N.setXYZ(i, n.x, n.y, n.z); U.setXY(i, Math.max(0, 1 - (1 - c / b) / .16), 0);
  }
  return g;
}

// edge: brightness of the edges, a0: opacity inside, density: of the pattern, power: inner light, C: height of the clock center
export function clearIce({ uWarm, edge = 1, a0 = .5, density = 1, power = 1, gold = 1, CY = 3.7, two = false, uYo = { value: 0 } }) {
  const m = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: .07, metalness: 0, transparent: true, clearcoat: 1, clearcoatRoughness: .03, ior: 1.4, envMapIntensity: .75, emissive: 0xffffff, side: two ? THREE.DoubleSide : THREE.FrontSide }), f = (x) => x.toFixed(3);
  pattern(m, 'mv-clear', `
    vec3 vv=normalize(vViewPosition), nn=normalize(vNormal); nn*=sign(dot(nn,vv)+1e-5); float behind=gl_FrontFacing?0.:1.;
    mat3 iV=transpose(mat3(viewMatrix)); vec3 wP=iV*(-vViewPosition-viewMatrix[3].xyz), wN=iV*nn, wV=iV*vv;
    vec3 p=vP*uS.z; float a=fb2(p*1.7+wP*.15), b=n3(p*5.+3.); float fr=pow(1.-max(dot(nn,vv),0.),2.6);
    vec3 rr=refract(-wV,normalize(wN+vec3(a-.5,b-.5,.5-a)*.42),.76), inner=p+rr*.34;
    float qx=clamp(vQ.x,0.,1.), e=uS.x*pow(qx,3.), e2=uS.x*pow(qx,14.);
    float yq=crack(inner*1.5+a*.8), bright=smoothstep(.05,.0,yq)*smoothstep(.42,.62,a), veil2=smoothstep(.46,.72,fb2(inner*vec3(2.,4.5,2.)+4.));
    vec3 q=inner*11., qi=floor(q), qf=fract(q)-.5-(vec3(h13(qi+3.),h13(qi+7.),h13(qi+11.))-.5)*.5; float qr=.06+.16*h13(qi+1.), ql=length(qf)/qr, bubble=step(.72,h13(qi))*(smoothstep(1.,.8,ql)*smoothstep(.35,.95,ql)+smoothstep(.3,.0,length(qf/qr-vec3(-.3,.35,.2)))*1.4)*smoothstep(.40,.6,b);
    float glow=0.; if(rr.z<-.03){ vec2 h=wP.xy+rr.xy*min(max(wP.z,.6)/-rr.z,14.); float water=step(h.y,0.); h.y=abs(h.y); float R=length(h-vec2(0.,${f(CY)}));
      glow=exp(-pow((R-2.0)/.42,2.))*1.0+exp(-R*R*.35)*.55+exp(-h.x*h.x*1.1)*(.30+.45*water)*smoothstep(.35,.7,n3(vec3(h.x*3.,h.y*6.,1.))); }
    float top=clamp(wN.y*.5+.5,0.,1.), deep=1.-fr;
    diffuseColor.rgb=mix(vec3(.004,.030,.105),vec3(.05,.20,.42),fr*.6+veil2*.3);
    diffuseColor.a=clamp(uS.y+fr*.55+e*.35+bright*.3+veil2*.14+bubble*.3,0.,.97);
    gShine=(vec3(.004,.040,.150)*(.35+1.25*top)*(.5+a)+vec3(.05,.24,.55)*veil2*.30*top+vec3(.12,.42,.80)*pow(clamp(a*1.5-.35,0.,1.),2.)*.22)*deep;
    vec3 rim=vec3(.22,.66,1.)*(e*.10+fr*.26)+vec3(.66,.92,1.)*(e2*.42+bright*.12+bubble*.20);
    gShine+=vec3(1.,.56,.17)*smoothstep(.22,1.1,glow)*uFront*(.45+.95*uWarm)*(.3+1.2*a)*(1.-fr*.6);
    vec3 H1=normalize(vec3(.42,.66,.62)), H2=normalize(vec3(-.60,.38,.70)); rim+=vec3(.78,.92,1.)*(pow(max(dot(nn,H1),0.),70.)*.8+pow(max(dot(nn,H2),0.),110.)*.6); gShine*=uS.w*mix(1.,.55,behind);
    gShine=max(gShine,0.); gShine*=.60/(1.+.9*max(gShine.r,max(gShine.g,gShine.b))); rim=max(rim,0.)*uS.w; gShine+=rim*.95/(1.+1.1*max(rim.r,rim.b));
    if(uYo>0.){ // a shard in the air: its edge glows, its face reflects the moon and the fireworks
      float ya=pow(max(dot(nn,normalize(vec3(.30,.52,.80))),0.),14.), ya2=pow(max(dot(nn,normalize(vec3(-.46,.10,.88))),0.),16.); gShine+=uYo*(vec3(.05,.20,.50)*(.10+.42*a*a*2.)+vec3(.42,.78,1.)*(e*.34+e2*.55+fr*.50+veil2*.22+bright*.3)+vec3(.78,.92,1.)*ya*.40+vec3(1.,.74,.40)*ya2*.62); diffuseColor.a=clamp(diffuseColor.a+uYo*.10,0.,.97); }
    slH=a*.03+b*.006; slR=1.+veil2*.8;`, { uniforms: { uWarm, uYo, uS: { value: new THREE.Vector4(edge, a0, density, power) }, uFront: { value: gold } }, head: 'uniform float uWarm,uFront,uYo; uniform vec4 uS; vec3 gShine; float fb2(vec3 p){ return n3(p)*.62+n3(p*2.6+7.1)*.32; }' });
  const older = m.onBeforeCompile; m.onBeforeCompile = (sh, r) => { older(sh, r); sh.fragmentShader = sh.fragmentShader.replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance=gShine;'); };
  return m;
}

// front corners: flat pieces of different sizes. The middle stays open for the reflection and the text
export function crystals({ Q, scene, uWarm }) {
  const r = mulberry32(19), low = Q.lite, G = [3, 8, 14, 27, 3, 8, 14, 27].map((s, i) => chunk(s, i < 4 ? low ? 7 : 12 : low ? 4 : 5)), m = clearIce({ uWarm, a0: .46, power: 1.6, gold: 1.5, two: true }), d = new THREE.Object3D(), X = [];
  // [x, z, size, how many, side]
  for (const [x, z, b, n] of [[-1.42, 5.3, .62, 9], [1.46, 5.1, .70, 10], [-2.3, 3.5, .85, 9], [2.4, 3.2, .80, 8], [-4.6, 3.2, 1.2, 9], [4.8, 3.4, 1.2, 9], [-3.3, -1.4, .8, 6], [3.5, -1.8, .85, 6]]) {
    const y = Math.sign(x);
    for (let i = 0; i < n; i++) { const k = i ? .16 + .5 * r() * r() : 1, a = r() * TAU, R = i ? b * (.55 + r() * .95) : 0, s = b * k, px = x + Math.cos(a) * R * 1.15 - (i ? y * .12 * b : 0); X.push({ z: z + Math.sin(a) * R * .9, x: px, s, i }); }
  }
  X.sort((p, q) => p.z - q.z); const L = G.map(() => []); X.forEach((e, i) => L[i % 4 + (e.i ? 4 : 0)].push(e));
  L.forEach((T, k) => { const o = new THREE.InstancedMesh(G[k], m, T.length); T.forEach((e, i) => { d.position.set(e.x, e.s * (.14 + r() * .12), e.z); d.rotation.set((r() - .5) * .5, r() * TAU, (r() - .5) * .62); d.scale.set(e.s * (.9 + r() * .4), e.s * (.62 + r() * .4), e.s * (.75 + r() * .3)); d.updateMatrix(); o.setMatrixAt(i, d.matrix); }); o.castShadow = false; o.receiveShadow = true; o.frustumCulled = false; scene.add(o); });
}
