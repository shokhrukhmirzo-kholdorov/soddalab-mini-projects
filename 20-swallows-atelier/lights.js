// Light: evening sun from the window, soft warm light from the front, rim lights
import * as THREE from 'three';
export const ENVIRONMENT = {
  sky: 0x1c120a, power: .62, soft: .03,
  cards: [
    [7, 9, 0xffd9a4, 5.5, -9, 4, -8], [6, 5, 0xffe6c4, 4.2, -7, 9, 9], [3, 8, 0xffb25a, 4, 12, 3, -3], [12, 5, 0xffcf94, 1.6, 2, 13, 2],
    [16, 6, 0x7d5a3a, .8, 0, 2, 15], [26, 26, 0x3a2212, .8, 0, -12, 0]
  ]
};
export function buildLight(scene, Q) {
  const base = new THREE.DirectionalLight(0xffe6c6, 3.2);
  base.position.set(-4.4, 6.6, 7.2);
  base.target.position.set(0, 1.2, 0);
  base.castShadow = true;
  base.shadow.mapSize.setScalar(Q.shadow);
  base.shadow.bias = -.0005;
  base.shadow.normalBias = .012;
  base.shadow.radius = 3;
  Object.assign(base.shadow.camera, { left: -5.4, right: 5.2, top: 5, bottom: -5, near: 1, far: 22 });
  const sun = new THREE.DirectionalLight(0xffbd70, 3.0);
  sun.position.set(-5.5, 5.5, -7);
  const right = new THREE.DirectionalLight(0xffa552, 2.5);
  right.position.set(6.5, 3.5, -4.5);
  const room = new THREE.PointLight(0xffa85a, 26, 12, 1.8);
  room.position.set(2.4, 3.6, -2.6);
  const left = new THREE.PointLight(0xffb469, 30, 10, 1.8);
  left.position.set(-2.8, 2.6, -4.6);
  const near = new THREE.PointLight(0xffe2c4, 0, 7, 1.6);   // shows the weave of the cloth and the bird in close shots
  near.position.set(1.7, 3.3, 2.7);
  scene.add(near, base, base.target, sun, right, room, left, new THREE.HemisphereLight(0xffe0b8, 0x3a2010, .62));
  return { near, base, sun, right, room, left };
}
