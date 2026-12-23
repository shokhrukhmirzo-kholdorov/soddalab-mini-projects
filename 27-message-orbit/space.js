// Layout in space: position of the station and the port in the world, path of the archive capsule. Shared by the scene and the hit test
import * as THREE from 'three';
import { ease } from '../shared/utils.js';
import { stationState, T } from './timeline.js';
import { PORT_AZ } from './station.js';

const V3 = THREE.Vector3;

export function buildSpace({ ST, port, archivePod }) {
  const M = new V3(), portAxis = new V3(), portQ = new THREE.Quaternion(), eu = new THREE.Euler(),
    k1 = new THREE.Quaternion(), YQ = new V3(0, 1, 0), ZERO = new V3(), tan = new V3(), ay = new THREE.Matrix4();
  function twisting(v, swing, near) {
    const h = stationState(v, swing, near);
    eu.set(0, PORT_AZ - h.port, 0);
    ST.G.quaternion.setFromEuler(eu);
    eu.set(h.slanted, 0, h.side, 'ZYX');
    ST.G.quaternion.premultiply(k1.setFromEuler(eu));
    ST.G.updateMatrixWorld(true);
    port.G.getWorldPosition(M);
    port.G.getWorldQuaternion(portQ);
    portAxis.set(0, 0, 1).applyQuaternion(portQ);
  }
  twisting(29.6, 0, 0);
  // path: straight out of the port, then down and to the right in front of the station
  const M0 = M.clone(), O0 = portAxis.clone(), END = new V3(2.75, -2.15, 5.0),
    nq = (d) => M0.clone().addScaledVector(O0, d);
  const curve = new THREE.CatmullRomCurve3(
    [
      nq(-.52), nq(.3), nq(1.3), new V3(-3.0, 1.42, 4.35), new V3(-3.05, .55, 6.2), new V3(-1.9, -1.25, 6.7),
      new V3(.4, -2.05, 6.3), END, new V3(5.9, -1.5, 2.2), new V3(8.6, .3, -4), new V3(16, 3.5, -14)
    ], false, 'centripetal'
  );
  let e = 1e9;
  for (let i = 0; i <= 400; i++) {
    const d = curve.getPointAt(i / 400).distanceTo(END);
    if (d < e) { e = d; curve.manual = i / 400; }
  }
  const point = (k, o) => o.copy(curve.getPointAt(Math.min(1, Math.max(0, k))));
  return {
    M, portAxis, portQ, twisting, point,
    // archive capsule: leaves the port, stops in front of the station, flies away at the end; returns the share of the way covered
    archive(v, wave) {
      const p = curve.manual * ease(T.flight, 33, v) + (1 - curve.manual) * ease(35.4, 37.9, v) ** 1.4;
      curve.getPointAt(p, archivePod.position);
      archivePod.position.addScaledVector(tan.subVectors(M, M0), 1 - ease(0, .16, p));
      curve.getTangentAt(Math.min(.999, p), tan);
      ay.lookAt(tan, ZERO, YQ);
      archivePod.quaternion.setFromRotationMatrix(ay).multiply(k1.setFromAxisAngle(YQ, -Math.PI / 2)).multiply(
        k1.setFromAxisAngle(tan.set(1, 0, 0), .12 * wave(2))
      );
      archivePod.position.y += p > 0 ? .05 * wave(3) * ease(.2, 1, p / curve.manual) : 0;
      archivePod.scale.setScalar(.94);
      return p;
    },
  };
}
