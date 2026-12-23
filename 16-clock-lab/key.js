// Pass key: a green glass key with a clover head, growing out of the gripper to both sides
import * as THREE from 'three';
import { pattern } from '../shared/utils.js';
import { assemble, lathe } from './shape.js';

export function buildKey() {
  const q = [], narrow = (r, w, x, y) => new THREE.TorusGeometry(r, w, 14, 44).translate(x, y, 0);
  q.push(lathe([[0, -.86], [.07, -.86], [.085, -.84], [.062, -.8], [.055, -.74], [.055, .56], [.09, .58], [.1, .61], [.09, .64], [.06, .66], [.06, .7], [.085, .72], [.085, .76], [.05, .79], [0, .8]], 24));
  q.push(narrow(.17, .048, -.19, .98), narrow(.17, .048, .19, .98), narrow(.17, .048, 0, 1.24));
  q.push(new THREE.SphereGeometry(.09, 20, 14).translate(0, 1.04, 0));
  for (const [y, w] of [[-.7, .24], [-.52, .17]]) q.push(new THREE.BoxGeometry(w, .11, .07, 1, 1, 1).translate(.045 + w / 2, y, 0));
  q.push(new THREE.BoxGeometry(.07, .2, .07).translate(.25, -.64, 0));
  const g = assemble(q), u = { uL: { value: -1 }, uCh: { value: new THREE.Color(0x9dffd2) } };
  const m = pattern(new THREE.MeshPhysicalMaterial({ color: 0x07875a, roughness: .12, metalness: .1, clearcoat: 1, clearcoatRoughness: .08, emissive: 0x0fae72, emissiveIntensity: .3, side: THREE.DoubleSide }), 'clock-key',
    'float uz=abs(vP.y-.12); if(uz>uL) discard; float f=1.-abs(dot(normalize(vNormal),normalize(vViewPosition))); diffuseColor.rgb*=.5+.6*f; diffuseColor.rgb+=vec3(.25,.75,.5)*pow(f,5.); diffuseColor.rgb+=uCh*4.*smoothstep(.09,0.,uL-uz)*step(uL,1.38);', { uniforms: u, head: 'uniform float uL; uniform vec3 uCh;' });
  const e = new THREE.Mesh(g, m); e.castShadow = true;
  const ray = new THREE.PointLight(0x4dffa8, 0, 6, 1.8); ray.position.set(0, .3, .7);
  const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'), gr = x.createRadialGradient(64, 64, 0, 64, 64, 64);
  gr.addColorStop(0, 'rgba(150,255,190,.95)'); gr.addColorStop(.35, 'rgba(110,255,165,.45)'); gr.addColorStop(1, 'rgba(60,255,140,0)'); x.fillStyle = gr; x.fillRect(0, 0, 128, 128);
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false, opacity: 0 })); halo.scale.set(3.6, 4.2, 1); halo.position.set(0, .25, -.35);
  const group = new THREE.Group(); group.add(e, ray, halo);
  return {
    group,
    update(k, bright) {                                               // k: 0..1 assembly
      group.visible = k > .002; u.uL.value = k * 1.42; m.emissiveIntensity = .04 + .14 * bright; ray.intensity = 1.1 * k * bright; halo.material.opacity = .9 * k * bright;
    },
  };
}
