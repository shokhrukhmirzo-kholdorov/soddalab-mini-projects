// The drop of ink: its shape, the flow inside it and the droplets that splash when it lands
import * as THREE from 'three';
import { swap, mulberry32, ease } from '../shared/utils.js';
import { U, HEAD } from './glsl.js';

export const TR = 1.28;   // radius of the drop
export function buildInkDrop() {
  const n = 72, pr = [];
  for (let i = 0; i <= n; i++) {
    // a ball below, an inward curved neck above (the tangent has no breaks)
    const H = 2.3, a = i / n, y = a < .5 ? H + (.35 - H) * a * 2 : -Math.cos((1 - a) * 2 * Math.acos(-.35)), u = Math.max(0, (y - .35) / (H - .35)); let r = u > 0 ? .937 * Math.pow(1 - u, 1.45) * (1 + .67 * u) : Math.sqrt(Math.max(0, 1 - y * y));
    if (i && i < n * .13) r = Math.max(r, .045 + .05 * Math.exp(-Math.pow((y - 2.2) / .06, 2))); pr.push(new THREE.Vector2(i === 0 || i === n ? 0 : r, y));
  }
  const g = new THREE.LatheGeometry(pr.reverse(), 72); g.scale(TR, TR, TR); g.computeVertexNormals();
  const mat = new THREE.MeshPhysicalMaterial({ color: 0x000208, roughness: .035, metalness: 0, clearcoat: 1, clearcoatRoughness: .02, envMapIntensity: 1.15, ior: 1.6 });
  mat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, U);
    sh.vertexShader = swap(sh.vertexShader, '#include <common>', '#include <common>\nvarying vec3 vP,vWn,vWp;');
    sh.vertexShader = swap(sh.vertexShader, '#include <begin_vertex>', '#include <begin_vertex>\nvP=position; vWn=normalize(mat3(modelMatrix)*normal); vWp=(modelMatrix*vec4(position,1.)).xyz;');
    sh.fragmentShader = swap(sh.fragmentShader, '#include <common>', '#include <common>\nvarying vec3 vP,vWn,vWp;\n' + HEAD);
    sh.fragmentShader = swap(sh.fragmentShader, '#include <emissivemap_fragment>', `
    { vec3 N=normalize(vWn), Vv=normalize(vWp-cameraPosition), R=refract(Vv,N,.72); float nv=max(0.,dot(N,-Vv));
      vec3 p=vP*1.15+R*.9; float t=uClock*.330694; float w=fb3(p*1.5+.8*vec3(sin(t),cos(t),sin(t+1.))), s=fb3(p*2.4+w*3.4+.7*vec3(cos(t),sin(t+2.),sin(t))); s=smoothstep(.34,.72,s);
      float low=smoothstep(.6,-1.15,vP.y+R.x*.2), glowLit=pow(max(0.,dot(R,-uSun)),2.2);
      vec3 k=mix(vec3(.0,.0025,.045),vec3(.006,.045,.62),s*(.35+.65*nv)); k+=vec3(.01,.12,1.05)*glowLit*low*(.35+.9*s)*nv; 
      vec2 q=vP.xz-vec2(.15,.2); k+=vec3(.12,.45,1.5)*exp(-dot(q,q)*2.6)*smoothstep(-.55,-1.2,vP.y)*1.1; k+=vec3(.0,.03,.34)*pow(1.-nv,2.5); totalEmissiveRadiance+=k; }`);
  };
  mat.customProgramCacheKey = () => 'drop11';
  const m = new THREE.Mesh(g, mat); m.castShadow = false; m.frustumCulled = false;

  // the splash: 10 rays and fine droplets. The tips of the rays land exactly where the blot has them on the paper
  const r = mulberry32(57), ray = [], count = 34, droplets = [];
  for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2 + (r() - .5) * .5, L = 2.7 + r() * 3.1; ray.push([a, L]); U.uRay.value[i].set(Math.cos(a), Math.sin(a), L, .13 + r() * .15); }
  for (let i = 0; i < count; i++) { const n = ray[i % 10], ay = i < 10; droplets.push({ a: n[0] + (ay ? 0 : (r() - .5) * .5), L: ay ? n[1] : n[1] * (.35 + r() * .9), h: 1.2 + r() * 2.6, s: ay ? .15 : .05 + r() * .08, k: r() * .12 }); }
  const ins = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 14, 10), mat, count); ins.frustumCulled = false; ins.castShadow = true;
  const M = new THREE.Matrix4(), P = new THREE.Vector3(), Qn = new THREE.Quaternion(), S = new THREE.Vector3();
  // t: time since the drop touched the paper
  const splash = (t, drop) => {
    ins.visible = t > 0 && t < 1.05; if (!ins.visible) return;
    droplets.forEach((z, i) => { const u = Math.min(1, Math.max(0, (t - z.k) / (.42 + z.h * .13))), d = z.L * (1 - (1 - u) * (1 - u) * .35 - .65 * (1 - u)); P.set(drop.x + Math.cos(z.a) * d, z.h * 4 * u * (1 - u) + .03, drop.y + Math.sin(z.a) * d); S.setScalar(z.s * ease(0, .08, u) * (1 - ease(.96, 1, u)) + 1e-4); ins.setMatrixAt(i, M.compose(P, Qn, S)); });
    ins.instanceMatrix.needsUpdate = true;
  };
  return { mesh: m, particle: ins, splash };
}
