// Solar panels: they come down from the air to the roof and sit on the rails
import * as THREE from 'three';
import { swap, ease, lerp } from '../shared/utils.js';
import { HOUSE, V3, PANEL, NORMAL, panelPlace, onRoof } from './size.js';
import { G as U, SKY } from './materials.js';

export const PU = { uWhite: { value: 0 } };
function mat() {
  const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .3, metalness: 0, envMapIntensity: .35 });
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, U, PU);
    sh.vertexShader = swap(swap(sh.vertexShader, '#include <common>', '#include <common>\nattribute float aN; attribute float aQ; varying vec3 vL,vW,vM; varying float vI,vQ1;'), '#include <begin_vertex>', `#include <begin_vertex>
      vL=position; vI=aN; vQ1=aQ; vW=(modelMatrix*instanceMatrix*vec4(position,1.)).xyz; vM=normalize(mat3(modelMatrix)*mat3(instanceMatrix)*objectNormal);`);
    let f = swap(sh.fragmentShader, '#include <common>', `#include <common>\nvarying vec3 vL,vW,vM; varying float vI,vQ1; uniform float uWhite,uT; ${SKY}
      float chz(float x,float n,float w){ float a=abs(fract(x*n)-.5); float d=fwidth(x*n); return (1.-smoothstep(w,w+d*1.2,.5-a))*w/(w+d*.6); }`);
    f = swap(f, '#include <color_fragment>', `vec2 h=vec2(${(PANEL.breadth / 2).toFixed(4)},${(PANEL.tallness / 2).toFixed(4)}); vec2 e=h-abs(vL.xy); float frame=1.-step(.0085,min(e.x,e.y)), col=step(.0085,vL.z); float innermost=(1.-frame)*col;
      vec2 k=(vL.xy+h-.0085)/(2.*h-.017); vec2 k2=vec2(k.x,k.y<.5?k.y*2.:k.y*2.-1.); float kt=max(chz(k.x,6.,.025),chz(k.y,20.,.045)), sh=chz(k.x,60.,.09)*.35, mid=1.-smoothstep(.004,.008,abs(k.y-.5));
      vec3 layer=mix(vec3(.008,.018,.055),vec3(.014,.032,.095),fract(floor(k.x*6.)*.37+floor(k.y*20.)*.61+vI*.3)); layer=mix(layer,vec3(.22,.27,.36),max(kt*.62,sh*.4)); layer=mix(layer,vec3(.2,.24,.32),mid*.7);
      diffuseColor.rgb=mix(vec3(.72,.74,.77),layer,innermost);`);
    f = swap(f, '#include <roughnessmap_fragment>', 'float roughnessFactor=mix(.34,.42,innermost);'); f = swap(f, '#include <metalnessmap_fragment>', 'float metalnessFactor=mix(.85,0.,innermost);');
    f = swap(f, '#include <emissivemap_fragment>', `{ vec3 V=normalize(cameraPosition-vW), N=normalize(vM); float fr=pow(1.-max(dot(N,V),0.),4.); totalEmissiveRadiance+=innermost*sky(reflect(-V,N))*(.03+.32*fr);
      float border=smoothstep(.02,.0,min(e.x,e.y)), stream=.55+.45*sin(vL.y*26.+uT*38.+vI*2.1); totalEmissiveRadiance+=vec3(1.,.46,.06)*vQ1*(border*(.45+.95*stream)*.9+kt*innermost*.05); }`);
    f = swap(f, '#include <lights_fragment_end>', '#include <lights_fragment_end>\nreflectedLight.directSpecular*=mix(.14,.1,innermost);');
    sh.fragmentShader = f;
  };
  m.customProgramCacheKey = () => 'panel37'; return m;
}

export function buildPanels() {
  const g = new THREE.BoxGeometry(PANEL.breadth, PANEL.tallness, PANEL.thick), n = PANEL.quantity, aQ = new THREE.InstancedBufferAttribute(new Float32Array(n), 1);
  g.setAttribute('aN', new THREE.InstancedBufferAttribute(new Float32Array(Array.from({ length: n }, (_, i) => i)), 1)); g.setAttribute('aQ', aQ);
  const I = new THREE.InstancedMesh(g, mat(), n), m = new THREE.Matrix4(), q = new THREE.Quaternion(), q0 = new THREE.Quaternion(), e = new THREE.Euler(), s = V3(), p = V3(), jy = V3(); I.frustumCulled = false; I.castShadow = I.receiveShadow = true;
  // axes of a panel: x sideways, y up the slope, z normal
  q0.setFromRotationMatrix(new THREE.Matrix4().makeBasis(V3(1, 0, 0), V3(0, Math.sin(HOUSE.slanted), -Math.cos(HOUSE.slanted)), NORMAL));
  const state = Array.from({ length: n }, () => ({ detail: V3(), rels: V3(), wire: 0 }));
  return {
    mesh: I, state,
    update(P, wattage, wave) {
      for (let i = 0; i < n; i++) {
        // p: 0 far above, .5 hovering over the roof, 1 on the rail
        const k = P[i], come = ease(0, .55, k), settle = ease(.6, 1, k), usT = 1 - settle, top = Math.pow(1 - come, 1.6) * 4.6; panelPlace(i, jy);
        p.copy(jy).addScaledVector(NORMAL, usT * (.4 + (i % 3) * .07)); p.y += top + usT * .1; p.x += (1 - come) * (i % 2 ? 1.1 : -.8) + usT * (i % 2 ? .05 : -.07); p.z += (1 - come) * .7 + usT * (i % 2 ? .05 : -.04);
        e.set((1 - come) * 1.1 + usT * (.1 + .05 * wave(5, i)), usT * (.12 * wave(4, i * 2) + (1 - come) * .9), usT * (.16 * (i % 2 ? 1 : -1)) + (1 - come) * .8);
        const o = ease(0, .14, k); I.setMatrixAt(i, m.compose(p, q.copy(q0).multiply(new THREE.Quaternion().setFromEuler(e)), s.setScalar(Math.max(o, 1e-4))));
        const H = state[i]; H.detail.set(0, -PANEL.tallness * .47, -.006).applyQuaternion(q).multiplyScalar(o).add(p); onRoof(jy.x, .035 + (i & 1) * (PANEL.tallness + PANEL.spacing) + PANEL.tallness * .76, .032, H.rels); H.wire = ease(.36, .52, k) * (1 - ease(.93, 1, k));
        aQ.array[i] = (k > .97 ? 1 : 0) * wattage + H.wire * .5;
      }
      I.instanceMatrix.needsUpdate = aQ.needsUpdate = true;
    },
  };
}
