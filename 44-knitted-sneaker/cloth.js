// Knitted material: the loop pattern is drawn in code and the surface opens loop by loop (uK)
import * as THREE from 'three';
import { swap } from '../shared/utils.js';

// a cell of knitwear: two half loops in the shape of a V. The normal and the shadow come from the height
function ringTexture(n = 256) {
  const H = new Float32Array(n * n), o = (x) => ((x % n) + n) % n, layer = 2;
  const foot = (fx, fy, lean) => {   // section of a long slanted fiber
    const t = fy, mx = .5 + lean * (.07 + .27 * (t * t * (3 - 2 * t))), d = Math.abs(fx - mx) / .205, head = Math.min(1, Math.min(t, 1 - t) * 5.5);
    return d >= 1 ? 0 : Math.sqrt(1 - d * d) * (.35 + .65 * head) * (.9 + .1 * Math.sin((fx * lean + fy * .8) * 34));
  };
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const u = x / n * layer, v = y / n * layer, fx = u % 1; let h = 0;
    for (const s of [0, .5]) { const q = (v + s) % 1; for (const t of [-1, 1]) h = Math.max(h, foot(fx, q, t) * (s ? .97 : 1)); }
    H[y * n + x] = h;
  }
  const nr = new Uint8Array(n * n * 4), rg = new Uint8Array(n * n * 4), power = n / layer * .13;
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const dx = (H[y * n + o(x + 1)] - H[y * n + o(x - 1)]) * power, dy = (H[o(y + 1) * n + x] - H[o(y - 1) * n + x]) * power,
      l = Math.hypot(dx, dy, 1), k = (y * n + x) * 4, h = H[y * n + x], s = 70 + 185 * Math.min(1, h * 1.15) ** .9;
    nr[k] = 127.5 - dx / l * 127.5; nr[k + 1] = 127.5 - dy / l * 127.5; nr[k + 2] = 127.5 + 127.5 / l; nr[k + 3] = 255;
    rg[k] = rg[k + 1] = rg[k + 2] = s; rg[k + 3] = 255;
  }
  const make = (d, srgb) => { const t = new THREE.DataTexture(d, n, n); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.generateMipmaps = true;
    t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = 8; if (srgb) t.colorSpace = THREE.SRGBColorSpace;
    t.needsUpdate = true; return t; };
  return { normal: make(nr), color: make(rg, true) };
}

let T = null;
export const clothTexture = () => (T ||= ringTexture());
// uK: the knitted share; loops not opened yet are not drawn. One program, only uniforms and vertex colors differ
export function clothMat(color, uK = { value: 2 }, { nap = 1, magnitude = .9 } = {}) {
  const t = clothTexture(),
    m = new THREE.MeshStandardMaterial({ color, roughness: .86, metalness: 0, map: t.color, normalMap: t.normal,
      normalScale: new THREE.Vector2(magnitude, magnitude), vertexColors: true, side: THREE.DoubleSide });
  const uNap = { value: nap };
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uK = uK; sh.uniforms.uNap = uNap;
    sh.vertexShader = swap(swap(sh.vertexShader, '#include <common>', '#include <common>\nattribute float aK; varying float vK;'),
      '#include <begin_vertex>', '#include <begin_vertex>\nvK=aK;');
    let f = swap(sh.fragmentShader, '#include <common>', '#include <common>\nuniform float uK,uNap; varying float vK;');
    f = swap(f, '#include <map_fragment>', `#include <map_fragment>
      vec2 layer=floor(vMapUv*2.); float kt=fract(sin(dot(mod(layer,97.),vec2(12.99,78.23)))*4375.5);
      float opened=uK*1.06-.03-vK+(kt-.5)*.012; if(opened<0.) discard;
      float fresh=(1.-smoothstep(0.,.05,opened))*step(uK,1.02);
      diffuseColor.rgb*=1.+fresh*.55; if(!gl_FrontFacing) diffuseColor.rgb*=.42;`);
    f = swap(f, '#include <opaque_fragment>', `float fuzz=pow(1.-clamp(abs(dot(normal,normalize(vViewPosition))),0.,1.),2.6);
      outgoingLight+=diffuseColor.rgb*(fuzz*1.5+fresh*.35)*uNap;
      #include <opaque_fragment>`);
    sh.fragmentShader = f;
  };
  m.customProgramCacheKey = () => 'cloth44';
  return m;
}
