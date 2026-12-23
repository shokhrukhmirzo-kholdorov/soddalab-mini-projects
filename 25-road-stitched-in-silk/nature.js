// Nature models: ground and water surfaces, Aydarkul (desert lake, yurts), Ustyurt (white cliffs). Charvak: charvak.js
import * as THREE from 'three';
import { pattern, mulberry32, ease, lerp } from '../shared/utils.js';
import { noise2 } from '../shared/props.js';
import { Builder, modelMat } from './models.js';

export const PHASE = { value: 0 };                 // water waves, 0..2pi (seamless loop)

// ground surface: field(x,z) -> height; h is how far it has risen
export function ground(width, depthZ, nx, nz, f, uH, code, name, head = '') {
  const g = new THREE.PlaneGeometry(width, depthZ, nx, nz), P = g.attributes.position; g.rotateX(-Math.PI / 2);
  for (let i = 0; i < P.count; i++) P.setY(i, f(P.getX(i), P.getZ(i))); g.computeVertexNormals();
  const grow = `uniform float uH; vec3 lift(vec3 p){ float d=smoothstep(.0,1.,clamp(uH*1.7-.7*clamp(length(p.xz)*.45,0.,1.),0.,1.)); return vec3(p.x, p.y>0.? mix(-.045,p.y,d) : p.y-.045*(1.-d), p.z); }`;
  // the sunken edge of the field is not drawn, so it does not show when the book page bends
  const m = pattern(new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: .9, sheen: .3, sheenColor: new THREE.Color(0xffe6bf), sheenRoughness: .6 }), name, 'if(vP.y<-.052) discard;' + code, { uniforms: { uH }, head: 'uniform float uH;\n' + head }), old = m.onBeforeCompile;
  m.onBeforeCompile = (sh, r) => { old.call(m, sh, r); sh.vertexShader = sh.vertexShader.replace('#include <common>', () => '#include <common>\n' + grow).replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\nobjectNormal=normalize(vec3(normal.x*uH,normal.y,normal.z*uH));').replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed=lift(position);'); };
  const d = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }); d.onBeforeCompile = (sh) => { sh.uniforms.uH = uH; sh.vertexShader = sh.vertexShader.replace('#include <common>', () => '#include <common>\n' + grow).replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed=lift(position);'); }; d.customProgramCacheKey = () => name + 's';
  const o = new THREE.Mesh(g, m); o.customDepthMaterial = d; o.castShadow = o.receiveShadow = true; o.frustumCulled = false; return o;
}
// water: shore(x,z) is the shallowness; when a mirror is given, the mountains of the height map are reflected with real rays
export function water(width, depthZ, uH, coast, y, name, n = 60, mirror = null) {
  const g = new THREE.PlaneGeometry(width, depthZ, n, n), U = g.attributes.uv, P = g.attributes.position;
  g.rotateX(-Math.PI / 2);
  for (let i = 0; i < P.count; i++) U.setXY(i, coast(P.getX(i), P.getZ(i)), 0);
  const mat = new THREE.MeshPhysicalMaterial({ color: 0x0c7f8c, roughness: .16, metalness: 0, clearcoat: .6, clearcoatRoughness: .05, envMapIntensity: 1.1 });
  const head = `uniform float uF; uniform float uH; ${mirror ? 'uniform sampler2D uMirror; uniform vec4 uMirrorJ; uniform vec3 uCam;' : ''} float gA=0., gS=0.;`;
  const m = pattern(mat, 'water25' + name, `
    vec2 p=vP.xz; if(vQ.x<mix(1.,-.09,smoothstep(.36,.8,uH))) discard;
    float s=clamp(vQ.x,0.,1.), a=0.;
    for(int i=0;i<5;i++){ float f=float(i), u=f*1.9+.4, k=31.+f*17.; vec2 d=vec2(cos(u),sin(u)); a+=sin(dot(p,d)*k+uF*(4.+f*3.)+4.*n3(vec3(p*4.,f)))/(1.+f*.7); }
    vec3 deep=vec3(.001,.055,.085), shallow=vec3(.012,.25,.26);
    diffuseColor.rgb=mix(shallow,deep,smoothstep(.02,.55,s)); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.5,.60,.46),smoothstep(.05,.0,s)*.3);
    gA=a; gS=s; slH=a*.00032; slR=1.+.5*smoothstep(.1,0.,s);`, { uniforms: { uF: PHASE, uH, ...mirror }, head });
  if (mirror) {
    const old = m.onBeforeCompile;
    m.onBeforeCompile = (sh, r) => {
      old.call(m, sh, r);
      sh.fragmentShader = sh.fragmentShader.replace('#include <emissivemap_fragment>', () => `{
        vec3 d=normalize(vP+vec3(0.,uMirrorJ.w,0.)-uCam); d.y=abs(d.y)+.02; d.x+=gA*.002; d.z+=gA*.005; vec3 q=vec3(vP.x,.05,vP.z);
        vec3 c=vec3(.20,.30,.40); float pace=.03;
        for(int i=0;i<52;i++){ q+=d*pace; pace*=1.035; vec2 u=(q.xz-uMirrorJ.xy)*uMirrorJ.z; u.y*=1.2424; u+=.5; if(u.x<0.||u.y<0.||u.x>1.||u.y>1.) break;
          vec4 t=texture2D(uMirror,u); if(q.y<t.a*uH){ for(int k=0;k<4;k++){ pace*=.5; vec3 e=q-d*pace; vec2 w=(e.xz-uMirrorJ.xy)*uMirrorJ.z; w.y*=1.2424; vec4 z=texture2D(uMirror,w+.5); if(e.y<z.a*uH){ q=e; t=z; } } c=t.rgb; break; } }
        float fr=.14+.5*pow(1.-clamp(d.y,0.,1.),2.2); diffuseColor.rgb*=1.-fr*.8;
        totalEmissiveRadiance+=c*fr*1.5*smoothstep(.0,.14,gS)*(.9+.05*gA); }`);
    };
  }
  const o = new THREE.Mesh(g, m); o.position.y = y; o.receiveShadow = true; o.userData.y = y; return o;
}

const DESERT = `float n=fb3(vP*9.), n2=fb3(vP*40.); vec3 c=mix(vec3(.36,.25,.12),vec3(.56,.42,.23),n)*(.75+.5*n2); c=mix(c,vec3(.10,.13,.04),smoothstep(.55,.7,n)*.55); c=mix(c,vec3(.56,.50,.38),smoothstep(.05,.036,vP.y)*.7); diffuseColor.rgb=c; slH=n2*.012;`;
export function aydarkul(Q) {
  const uH = { value: 0 }, G = new THREE.Group(), T = mulberry32(5), edge = (x, z) => { const a = Math.atan2(z, x); return .19 + .035 * Math.sin(a * 3 + 1) + .025 * Math.sin(a * 5) - Math.hypot(x / 1.35, z / .72); };
  const f = (x, z) => { const k = edge(x, z), r = Math.hypot(x / .43, z / .36); if (k > 0) return -.03; const c = ease(1, .72, r); return (.034 + .05 * ease(0, .14, -k) * (.5 + noise2(x * 11, z * 11))) * c - .05 * (1 - c); };
  G.add(ground(.92, .8, Q.low ? 48 : 72, Q.low ? 40 : 62, f, uH, DESERT, 'desert25')); const s = water(.64, .38, uH, (x, z) => edge(x, z) * 4.5, .024, 'ay', 24); G.add(s);
  const Y = new Builder(), yurt = (x, z, r) => { Y.lathe([[r, 0], [r, r * .8], [r * .55, r * 1.3], [r * .16, r * 1.52], [r * .14, r * 1.6], [.001, r * 1.6]], 0, 0xd9c7a2, x, .045, z, 18); Y.lathe([[r * 1.03, r * .62], [r * 1.03, r * .8], [r * .99, r * .84]], 3, 0x9c3b28, x, .045, z, 18); Y.box(r * .5, r * .72, r * .08, 4, 0x6a2f18, x, .045, z + r * .98); };
  yurt(-.24, .2, .062); yurt(-.09, .235, .05); yurt(.22, .2, .055);
  for (let i = 0; i < 90; i++) { const a = T() * 6.283, k = .19 + .035 * Math.sin(a * 3 + 1) + .025 * Math.sin(a * 5) + .008 + T() * .03; if (noise2(a * 2 + 3, 1) < .42) continue; Y.column(.0012, .003, .035 + T() * .045, 5, 0x5d6a2a, Math.cos(a) * k * 1.35, .025, Math.sin(a) * k * .72, 3); }
  return compose(G, Y, uH, .3, s, .024);
}
export function ustyurt(Q) {
  const uH = { value: 0 }, G = new THREE.Group();
  const f = (x, z) => { const r = Math.hypot(x / .54, z / .42), c = ease(1, .8, r), a = z - .06 - .12 * Math.sin(x * 7 + .6) - .05 * Math.sin(x * 19), pl = ease(.02, -.045, a + .03 * (noise2(x * 30, z * 30) - .5)), t = Math.exp(-(((x - .24) / .075) ** 4) - ((z - .2) / .06) ** 4), t2 = Math.exp(-(((x + .3) / .05) ** 4) - ((z - .2) / .05) ** 4); let h = Math.max(pl * .3, t * .23, t2 * .17); h += .035 + .025 * noise2(x * 14, z * 14) + .05 * ease(.12, 0, a) * (1 - pl) * noise2(x * 22, 3); return h * ease(1, .86, r) - .06 * (1 - c); };
  G.add(ground(1.14, .9, Q.low ? 80 : 130, Q.low ? 62 : 100, f, uH, `
    float n=fb3(vP*8.), n2=fb3(vP*vec3(34.,12.,34.)), steep=1.-clamp(vNo.y,0.,1.); float q=vP.y*46.+n*2.2; vec3 white=vec3(.74,.68,.57), pu=vec3(.62,.40,.27), c=mix(white,pu,smoothstep(.55,.8,sin(q)*.5+.5)*.55); c=mix(c,vec3(.60,.62,.55),smoothstep(.7,.95,sin(q*.37+1.)*.5+.5)*.4);
    c=mix(vec3(.42,.31,.17)*(.7+.6*n),c,smoothstep(.16,.4,steep)); c*=.72+.5*n2; diffuseColor.rgb=c; slH=n2*.016;`, 'ustyurt25')); return compose(G, null, uH, .42);
}
function compose(G, Y, uH, height, s, sy) {
  const uLvl = { value: 0 }; let o; if (Y) { const { m, d } = modelMat(uLvl); o = new THREE.Mesh(Y.merge(), m); o.customDepthMaterial = d; o.castShadow = o.receiveShadow = true; o.frustumCulled = false; G.add(o); }
  G.userData = { height, grow(h) { G.visible = h > .004; uH.value = h; if (o) { o.visible = h > .4; uLvl.value = h > .995 ? 2 : .045 + (h - .4) / .6 * height; } if (s) { s.visible = h > .3; s.position.y = lerp(-.04, sy, ease(.3, .65, h)); } } }; return G;
}
