// Scenery: setting sun, misty mountains, reddish desert, stone slab and boulders
import * as THREE from 'three';
import { mulberry32, pattern, NOISE, ease } from '../shared/utils.js';

export const SUN = new THREE.Vector3(.03, .062, -1).normalize();
const V3 = (v) => `vec3(${v.x.toFixed(4)},${v.y.toFixed(4)},${v.z.toFixed(4)})`;
// horizon colour from the direction towards the sun: everything far away fades into it
export const AIR = /* glsl */`
const vec3 QU=${V3(SUN)};
float close(vec3 d){ return clamp(.5+.5*dot(normalize(d.xz+1e-5),normalize(QU.xz)),0.,1.); }
vec3 horizon(vec3 d){ float s=close(d); return mix(vec3(.375,.155,.165),vec3(1.05,.27,.075),pow(s,3.2)); }`;

// random number at a grid node; kept in a table so the page opens faster
const TJ = new Float32Array(1 << 20).fill(-1);
const h2 = (x, y) => { const k = (x & 1023) | (y & 1023) << 10; let v = TJ[k]; if (v < 0) { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; v = TJ[k] = s - Math.floor(s); } return v; };
export const n2 = (x, y) => { const i = Math.floor(x), j = Math.floor(y); let u = x - i, v = y - j; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); return (h2(i, j) * (1 - u) + h2(i + 1, j) * u) * (1 - v) + (h2(i, j + 1) * (1 - u) + h2(i + 1, j + 1) * u) * v; };
const ridges = (x, z, f0, n) => { let a = 1, f = f0, s = 0, w = 1; const wx = x + 9 * n2(x * .05, z * .05), wz = z + 9 * n2(x * .05 + 9, z * .05); for (let i = 0; i < n; i++) { let r = 1 - Math.abs(2 * n2(wx * f + i * 7.3, wz * f + i * 3.1) - 1); r = r ** 1.35 * w; w = Math.min(1, .3 + r); s += r * a; a *= .47; f *= 2.1; } return s; };

export function sky() {
  const m = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: { uS: { value: 0 } },
    vertexShader: 'varying vec3 vD; void main(){ vD=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `uniform float uS; varying vec3 vD; ${NOISE} ${AIR}
      void main(){ vec3 d=normalize(vD); float y=max(d.y,0.), s=close(d);
        vec3 mid=mix(vec3(.30,.105,.135),vec3(.86,.135,.060),pow(s,2.4)), top=mix(vec3(.125,.062,.115),vec3(.32,.060,.095),pow(s,2.));
        vec3 c=mix(horizon(d),mid,smoothstep(.0,.17,y)); c=mix(c,top,smoothstep(.12,.62,y));
        vec3 q=vec3(d.xz/(d.y+.16),0.); float b=fb3(vec3(q.x*.9+uS,q.y*2.6,1.)), b2=fb3(vec3(q.x*2.7+uS*2.,q.y*8.,4.));
        float bu=smoothstep(.46,.78,b*.72+b2*.36)*smoothstep(.03,.13,y); c=mix(c,mix(vec3(.20,.070,.135),vec3(.52,.085,.105),pow(s,2.2)*(1.-y)),bu*.78);
        float a=acos(clamp(dot(d,QU),-1.,1.)); c+=vec3(1.,.27,.045)*(.26*exp(-a*5.5)+.30*exp(-a*17.));
        float disk=smoothstep(.0935,.0905,a), v=clamp((d.y-QU.y)/.09*.5+.5,0.,1.); vec3 qr=mix(vec3(1.7,.36,.035),vec3(2.7,1.22,.17),smoothstep(0.,.9,v)); c=mix(c,qr,disk);
        gl_FragColor=vec4(c,1.); }` });
  const o = new THREE.Mesh(new THREE.SphereGeometry(320, 48, 28), m); o.renderOrder = -5; o.frustumCulled = false; o.update = (s) => { m.uniforms.uS.value = s.wave(1) * .05; }; return o;
}

const GROUND = -1.35;
const groundY = (x, z) => { const r = Math.hypot(x, z), t = ease(6, 16, r); return GROUND + t * ((n2(x * .16 + z * .05, z * .27) - .35) * .9 + (n2(x * .05, z * .06 + 5) - .4) * 2.4 * ease(14, 34, r)) + .05 * n2(x * 1.6, z * 1.9); };
export function buildGround(Q) {          // desert and mountains in one mesh: sand nearby, ridged mountains far away
  const na = Q.low ? 300 : 460, nr = Q.low ? 74 : 104, p = [], ix = [];
  for (let i = 0; i <= na; i++) for (let j = 0; j <= nr; j++) {
    const a = i / na * Math.PI * 2, r = 3.2 * (190 / 3.2) ** (j / nr), x = Math.cos(a) * r, z = Math.sin(a) * r, m = ease(34, 74, r) * (1 - .25 * ease(150, 190, r)), k = .75 + .4 * Math.sin(a * 3 + .6) * Math.sin(a * 2 + 2);
    const pour = Math.exp(-((Math.atan2(x - .03 * r, -z)) ** 2) / .035);        // the pass where the sun shows
    p.push(x, groundY(x, z) + m * ridges(x * .32, z * .32, .075, 6) * r * .128 * k * (1 - .62 * pour) - m * 1.6, z);
  }
  for (let i = 0; i < na; i++) for (let j = 0; j < nr; j++) { const a = i * (nr + 1) + j, b = a + nr + 1; ix.push(a, a + 1, b, b, a + 1, b + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(ix); g.computeVertexNormals();
  const m = new THREE.ShaderMaterial({ side: THREE.DoubleSide, vertexShader: 'varying vec3 vP,vN; void main(){ vP=position; vN=normal; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `varying vec3 vP,vN; ${NOISE} ${AIR}
      void main(){ vec3 n=normalize(vN); if(n.y<0.) n=-n; vec3 e=vP-cameraPosition; float D=length(e); vec3 d=e/D; float r=length(vP.xz), uz=smoothstep(26.,60.,r);
        float f=fb3(vP*.7), f2=fb3(vP*vec3(2.6,2.6,5.)), wave=sin(vP.z*9.+vP.x*2.6+f*9.)*.5+.5;         // sand waves drawn by the wind
        n=normalize(n+(1.-uz)*vec3((f-.5)*.5,0.,(wave-.5)*.34*smoothstep(60.,8.,D)+(f2-.5)*.5)+uz*vec3(n3(vP*.42)-.5,0.,n3(vP*.42+9.)-.5)*.8);
        vec3 al=mix(mix(vec3(.200,.074,.066),vec3(.36,.148,.112),f2),vec3(.15,.045,.055),uz); al*=.7+.6*f; al*=.86+.28*n3(vP*34.)*(1.-uz);
        float l=max(dot(n,normalize(vec3(.10,.30,-1.))),0.), g=max(dot(n,normalize(vec3(-.8,.35,-.2))),0.); vec3 c=al*(vec3(.14,.105,.165)+vec3(1.05,.50,.27)*pow(l,1.3)+vec3(.42,.17,.16)*g+vec3(.30,.13,.17)*n.y);
        float b=smoothstep(5.4,3.6,length(max(abs(vP.xz-vec2(.1,-.1))-vec2(1.6,1.2),0.))); c*=1.-.72*b;             // the deep shadow under the slab
        float so=smoothstep(2.2,.0,abs(vP.x+.25*vP.z*.1)-3.4)*smoothstep(2.6,5.,vP.z)*smoothstep(17.,7.,vP.z); c*=1.-.55*so;
        float low=exp(-max(vP.y-YP,0.)*.21), k=1.-exp(-D*(.0032+.0066*low)); c=mix(c,mix(horizon(d)*(.80+.2*low),vec3(.40,.105,.165)*(.75+.7*close(d)),uz*.72*(1.-.55*low)),clamp(k,0.,.97)); gl_FragColor=vec4(c,1.); }`.replace(/YP/g, `(${GROUND.toFixed(2)})`) });
  const o = new THREE.Mesh(g, m); o.frustumCulled = false; return o;
}

const stoneMat = () => pattern(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .93, side: THREE.DoubleSide }), 'q74stone', `
  float a=fb3(vP*1.3), b=fb3(vP*5.2+3.), c=n3(vP*42.), q=smoothstep(.40,.62,fb3(vP*vec3(1.1,3.6,1.1)+9.));
  diffuseColor.rgb=mix(vec3(.150,.098,.078),vec3(.42,.30,.225),b)*(.62+.75*a); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.30,.125,.09),q*.5); diffuseColor.rgb*=.80+.4*c;
  float y=crack(vP*vec3(1.5,1.1,1.5)+a*1.4); diffuseColor.rgb*=.45+.55*smoothstep(.0,.06,y); float qu=smoothstep(.72,.96,vNo.y)*smoothstep(.46,.66,fb3(vP*.9+21.)); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.30,.075,.055)*(.8+.4*c),qu*.7);
  slH=b*.05+c*.006+.03*smoothstep(0.,.09,y);`, { relief: 1 });

export const SLAB = -.36;                        // height of the top of the slab
export function buildSlab(Q) {
  const G = new THREE.Group(), mat = stoneMat(), R = mulberry32(740), strength = (x, y, z, k) => (n2(x * k + y * 1.7 * k, z * k + y * k) - .5);
  // slab: a flat stone with chipped edges
  const s = new THREE.BoxGeometry(9.7, 1.05, 9.1, 64, 9, 60), P = s.attributes.position, v = new THREE.Vector3();
  for (let i = 0; i < P.count; i++) {
    v.fromBufferAttribute(P, i); const ch = Math.max(Math.abs(v.x) / 4.85, Math.abs(v.z) / 4.55), y = v.y;
    const enter = .5 * Math.max(0, n2(v.x * .8 + 3, v.z * .8) - .25) + .16 * n2(v.x * 3.1, v.z * 3.1 + y * 4); if (ch > .985) { const k = 1 - enter * .16 * (.7 + .6 * n2(y * 5 + v.x, v.z * 2)); v.x *= k; v.z *= k; }
    if (y > .5) v.y += strength(v.x, 0, v.z, 1.1) * .05 * ease(.62, .75, ch) - ease(.93, 1, ch) * (.04 + .16 * n2(v.x * 1.9, v.z * 1.9 + 7)); P.setXYZ(i, v.x, v.y, v.z);
  }
  s.computeVertexNormals(); const S = new THREE.Mesh(s, mat); S.position.y = SLAB - .525; S.rotation.y = .05; S.receiveShadow = S.castShadow = true; G.add(S);
  // boulders: a sphere cut by flat planes
  const boulder = (seed) => { const g = new THREE.IcosahedronGeometry(1, Q.low ? 9 : 14), p = g.attributes.position, r = mulberry32(seed), T = Array.from({ length: 15 }, () => [new THREE.Vector3(r() - .5, (r() - .35) * .9, r() - .5).normalize(), .56 + .3 * r()]);
    for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).normalize(); let d = 1; for (const [n, q] of T) { const c = n.dot(v); if (c > .05) d = Math.min(d, q / c); } d += .05 * n2(v.x * 5 + seed, v.y * 5 + v.z * 3) + .02 * n2(v.x * 17, v.z * 17 + v.y * 9); p.setXYZ(i, v.x * d, v.y * d, v.z * d); }
    g.computeVertexNormals(); return g; };
  const shape = [11, 23, 37].map(boulder), PLACE = [[-7.4, -.75, -2.6, 2.5, 1.9, 2.1], [-9.6, -.6, -5.2, 3.3, 3.0, 2.8], [-6.0, -1.1, .9, 1.3, .8, 1.2], [6.9, -1.0, .4, 1.6, .95, 1.4], [8.9, -.9, -4.4, 2.6, 1.7, 2.2], [-3.9, -.62, 4.7, 1.35, .55, .8], [4.3, -.95, 5.2, 1.5, .7, 1.0], [-5.9, -1.15, 5.6, 1.2, .7, 1.1], [5.5, -1.05, -6.3, 1.7, .9, 1.3], [-4.6, -1.1, -6.6, 1.5, .8, 1.2], [.6, -1.25, 6.7, 1.2, .5, .9], [12.5, -1, -9, 3.4, 2.6, 3]];
  for (let k = 0; k < 3; k++) {
    const count = PLACE.filter((_, i) => i % 3 === k), fine = Q.amount(16), I = new THREE.InstancedMesh(shape[k], mat, count.length + fine), M = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
    count.forEach((o, i) => { e.set(R() * .5, R() * 6.28, R() * .4); I.setMatrixAt(i, M.compose(new THREE.Vector3(o[0], o[1], o[2]), q.setFromEuler(e), new THREE.Vector3(o[3], o[4], o[5]).multiplyScalar(.8))); });
    for (let i = 0; i < fine; i++) { const a = R() * 6.28, r = 5.7 + R() * 9, x = Math.cos(a) * r, z = Math.sin(a) * r, o = .1 + .3 * R() * R(); e.set(R() * 6, R() * 6, R() * 6); I.setMatrixAt(count.length + i, M.compose(new THREE.Vector3(x, groundY(x, z) + o * .3, z), q.setFromEuler(e), new THREE.Vector3(o, o * .75, o))); }
    I.castShadow = I.receiveShadow = true; I.frustumCulled = false; G.add(I);
  }
  return G;
}

// the sky that PBR materials reflect
export function environment(e, card) {
  e.add(new THREE.Mesh(new THREE.SphereGeometry(20, 32, 20), new THREE.ShaderMaterial({ side: THREE.BackSide, vertexShader: 'varying vec3 vD; void main(){ vD=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `varying vec3 vD; ${AIR} void main(){ vec3 d=normalize(vD); vec3 c=mix(horizon(d)*1.25,vec3(.16,.07,.12),smoothstep(0.,.7,d.y)); c=mix(c,vec3(.10,.03,.028),smoothstep(.0,-.12,d.y)); gl_FragColor=vec4(c,1.); }` })));
  card(9, 5, 0xffd2a4, 2.3, -2, 3.4, 13); card(5, 3.4, 0xffa040, 11, 0, 2.2, -13); card(3, 8, 0xffb070, 3.2, -12, 6, 3); card(9, 3, 0xffc79a, 1.7, 2, 13, 4); card(2.4, 7, 0xff8a50, 2.6, 12, 4, 5);
}
