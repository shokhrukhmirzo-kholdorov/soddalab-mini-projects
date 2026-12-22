// Parts of the form: a capsule of frosted glass, snow along its edge, and a faceted golden button
import * as THREE from 'three';
import { roundedRect } from './fields.js';
import { mulberry32 } from './utils.js';
import { relief2 } from './kit.js';

// outline without doubled points (they would break the bevel)
const clean = (s) => { const p = s.getPoints(28).filter((a, i, h) => !i || a.distanceTo(h[i - 1]) > 1e-3); if (p[0].distanceTo(p[p.length - 1]) < 1e-3) p.pop(); return new THREE.Shape(p); };
export function fieldGlass() { return { frame: false }; }

// frosted glass: clear and dark in the middle so the text is readable, ice crystals along the edge
function frost(u, r) {
  const m = new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false }); m.userData.u = u; const ur = { value: r };
  m.onBeforeCompile = (s) => { Object.assign(s.uniforms, u, { uR: ur });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vL;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvL=position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vL; uniform float uShow,uGlow,uR; uniform vec2 uO;
      float x2(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
      float sh(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(x2(i),x2(i+vec2(1,0)),f.x),mix(x2(i+vec2(0,1)),x2(i+vec2(1,1)),f.x),f.y); }
      float fb(vec2 p){ return sh(p)*.5+sh(p*2.1+3.)*.28+sh(p*4.3+7.)*.16+sh(p*9.+1.)*.08; }`).replace('#include <opaque_fragment>', `
      { vec2 p=vL.xy, q=abs(p)-(uO-uR); float d=-(length(max(q,0.))+min(max(q.x,q.y),0.)-uR); // distance to the edge
        float n=fb(p*7.), fibre=pow(1.-abs(sh(vec2(p.x*13.+p.y*9.,p.y*17.-p.x*7.))*2.-1.),4.);
        float ice=smoothstep(.15,.0,d+(n-.5)*.15), edge=smoothstep(.020,.0,d)+.35*smoothstep(.014,.0,abs(d-.040)), uf=.5+.5*p.y/uO.y;
        float shine=smoothstep(.16,0.,abs(p.x-p.y*.6+uO.x*.5))*.5+smoothstep(.05,0.,abs(p.x-p.y*.6+uO.x*.3))*.35;
        vec3 c=mix(vec3(.006,.030,.046),vec3(.016,.068,.094),uf*.7+.3*n); c+=vec3(.55,.78,.88)*(ice*(.30+.55*fibre)+edge*.5+uf*uf*.05+shine*.045); c+=vec3(1.,.72,.42)*uGlow*(.05+ice*.5);
        outgoingLight=c; float o=uShow*1.7-fb(p*3.3+4.)*.95-.30*sh(p*46.), fringe=smoothstep(.30,.02,o)*step(uShow,.995); outgoingLight+=vec3(.75,.92,1.)*fringe*1.1; // falls apart into snow
        diffuseColor.a=clamp(.91+.05*ice+.1*n+.2*edge+.3*fringe,0.,.96)*mix(smoothstep(.0,.10,o),1.,step(.995,uShow)); }
      #include <opaque_fragment>`); };
  m.customProgramCacheKey = () => 'ss-frost'; return m;
}
// rough snow around the capsule: thick on top, thin below
function snowRing(w, h, r, seed) {
  const sh = roundedRect(w, h, r).getSpacedPoints(260), n = sh.length - 1, m = 9, P = [], I = [], R = mulberry32(seed), f = [R() * 9, R() * 9, R() * 9];
  for (let i = 0; i <= n; i++) { const p = sh[i % n], a = sh[(i + n - 1) % n], b = sh[(i + 1) % n], nx = b.y - a.y, ny = a.x - b.x, L = Math.hypot(nx, ny) || 1, N = [nx / L, ny / L], k = i / n * 6.283185;
    const g = .5 + .5 * Math.sin(k * 7 + f[0]) * Math.sin(k * 17 + f[1]) + .25 * Math.sin(k * 41 + f[2]), upper = Math.max(0, N[1]), q = .0065 + upper * (.010 + .014 * g) + .004 * g;
    for (let j = 0; j <= m; j++) { const t = j / m * 6.283185, d = q * (1 + .16 * Math.sin(t * 3 + k * 60)); P.push(p.x + N[0] * (Math.cos(t) * d + q * .4 * upper), p.y + N[1] * (Math.cos(t) * d + q * .4 * upper), Math.sin(t) * d * 1.15 - .004); } }
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const a = i * (m + 1) + j, b = a + m + 1; I.push(a, b, a + 1, b, b + 1, a + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(P.length / 3 * 2), 2)); g.setIndex(I); g.computeVertexNormals(); return g;
}
const melt = 'diffuseColor.a*=smoothstep(0.,.45,uShow*1.45-n3(vP*5.)*.8-.2*n3(vP*17.));'; // gathers and falls apart grain by grain
export function goldButton(F) {
  const snowM = (u, i) => relief2(new THREE.MeshStandardMaterial({ color: '#eef4ff', roughness: .8, envMapIntensity: .7, transparent: true }), 'field-snow' + i, melt + 'float g=n3(vP*90.),k=fb3(vP*16.); diffuseColor.rgb*=.72+.34*k; slH=g*.004+k*.012; slE=vec3(.50,.68,.80)*(.16+.20*k)+vec3(1.)*smoothstep(.80,.95,n3(vP*120.))*.5+vec3(.42,.52,.60)*smoothstep(.75,.0,abs(vNo.z));', { head: 'uniform float uShow;', uniforms: { uShow: u.uShow } });
  [F.username, F.password].forEach((g, i) => { const s = g.children[0].children[0], u = s.material.userData.u; s.material = frost(u, .46);
    const q = new THREE.Mesh(snowRing(u.uO.value.x * 2, u.uO.value.y * 2, .46, 3 + i), snowM(u, '')); q.renderOrder = 11; g.children[0].add(q); });
  // button: cast gold with cut edges and a horizontally brushed face
  const b = F.buttonG.children[0], s = b.children[0], ty = b.children[1], u = s.material.userData.u, W = u.uO.value.x * 2, H = .84;
  s.geometry = new THREE.ExtrudeGeometry(clean(roundedRect(W - .07, H - .07, .385)), { depth: .05, bevelEnabled: true, bevelSize: .035, bevelThickness: .035, bevelSegments: 6 }).translate(0, 0, -.085);
  s.material = relief2(new THREE.MeshStandardMaterial({ color: '#e0a044', metalness: 1, roughness: .34, envMapIntensity: 1.6, transparent: true }), 'gold', melt + `
    float g=n3(vec3(vP.x*2.2,vP.y*150.,1.))*.6+n3(vec3(vP.x*7.,vP.y*420.,5.))*.4, d=fb3(vP*4.); float old=smoothstep(.6,.95,vNo.z);
    vec2 q=abs(vP.xy)-(uO-.42); float ch=-(length(max(q,0.))+min(max(q.x,q.y),0.)-.42); float draw=smoothstep(.012,.0,abs(ch-.085))*old;
    diffuseColor.rgb*=(.72+.5*g)*(.85+.3*d); diffuseColor.rgb*=1.-.6*draw; slH=g*.0012*old-draw*.004; slR=.75+.5*g;
    float glow=exp(-pow((vP.x*.5+vP.y*.35-.12)*2.2,2.)); slE=vec3(.72,.36,.09)*(.30+.42*glow+.25*g)*(1.-.6*draw)*(1.+1.1*uGlow)*mix(.55,1.,old);`, { head: 'uniform float uShow,uGlow; uniform vec2 uO;', uniforms: { uShow: u.uShow, uGlow: u.uGlow, uO: u.uO } });
  ty.material = relief2(new THREE.MeshStandardMaterial({ color: '#1d0c03', roughness: .5, metalness: .2, emissive: '#000000', transparent: true, envMapIntensity: .3 }), 'text', melt, { head: 'uniform float uShow;', uniforms: { uShow: u.uShow } });
  const q = new THREE.Mesh(snowRing(W + .02, H + .02, .43, 9), snowM(u, '')); q.position.z = -.05; q.scale.z = .8; b.add(q);
}
