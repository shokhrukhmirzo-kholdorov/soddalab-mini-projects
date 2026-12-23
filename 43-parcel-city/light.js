// Light: sun through a window, a soft fill, the door lamp and the warehouse lamp
import * as THREE from 'three';
import { ease, lerp, keys } from '../shared/utils.js';
import { buildWindow } from './table.js';
import { WAREHOUSE } from './warehouse.js';
import { LAMP } from './door.js';
import { GROUND } from './motion.js';

export function buildLight(scene, Q, low) {
  const sun = new THREE.DirectionalLight(0xffd9ac, 3.6), sc = sun.shadow.camera;
  sun.castShadow = true; sun.shadow.mapSize.setScalar(Math.max(Q.shadow, low ? 1536 : 2048)); sun.shadow.radius = 2.2; sun.shadow.bias = -.0006;
  const fill = new THREE.DirectionalLight(0xb9cbe6, .55); fill.position.set(-7, 6, 7);
  const door = new THREE.PointLight(0xffa850, 0, 1.6, 2), warehouse = new THREE.PointLight(0xffd9a0, 0, 1.8, 2);
  door.position.set(LAMP.x, LAMP.y + GROUND, LAMP.z + .03); warehouse.position.set(WAREHOUSE.x, GROUND + .54, WAREHOUSE.z - .4);
  scene.add(sun, sun.target, fill, door, warehouse);
  const window = buildWindow(scene), a = new THREE.Vector3(), n = new THREE.Vector3();

  return {
    update({ v, camera, d, pr, kS, accepted, upright }) {
      const inside = ease(9.4, 11, v) * (1 - ease(28.4, 30.2, v)), near = Math.max(inside, accepted), city = ease(6, 8.6, v) * (1 - ease(29.4, 31.6, v));
      // in the room the light comes from the back right, once the city opens from the front right
      const az = lerp(2.15, keys(v, [[0, .72], [15, .72], [21, 1.05], [26, .95], [30, .72]]), city), el = lerp(.78, .82, inside);
      camera.getWorldDirection(n); a.copy(camera.position).addScaledVector(n, d); a.y = Math.max(0, a.y); a.multiplyScalar(1 - (1 - near) * .85);
      n.set(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el));
      sun.target.position.copy(a); sun.position.copy(a).addScaledVector(n, 24); sun.shadow.normalBias = lerp(.03, .006, near);
      const k = lerp(9.5, upright ? 2.5 : 2.3, near);
      if (Math.abs(sc.right - k) > .002) { Object.assign(sc, { left: -k, right: k, top: k, bottom: -k, near: 1, far: 44 }); sc.updateProjectionMatrix(); }
      window.position.copy(n).multiplyScalar(14); window.lookAt(0, 0, 0); window.scale.setScalar(lerp(1, 3.2, ease(4.8, 8.4, v) * (1 - ease(30, 32.4, v))));
      sun.intensity = lerp(lerp(4.4, 3.1, city), 3.3, inside) * lerp(.8, 1, pr); fill.intensity = lerp(.8, .95, inside);
      door.intensity = kS * .085 * ease(20, 23.5, v);
      warehouse.intensity = kS * .16 * ease(8, 10.4, v) * (1 - ease(15.5, 18, v));
    },
  };
}
