// The train to the cloud: an envelope folds into a train, every confirmed chunk opens the track, and it resumes where it was cut
import * as THREE from 'three';
import { runScene } from '../shared/engine.js';
import { ease, lerp } from '../shared/utils.js';
import { buildSky, buildClouds } from './sky.js';
import { buildCliffs } from './cliff.js';
import { buildTrain } from './train.js';
import { buildEnvelope } from './envelope.js';
import { buildRails, GROUND } from './rails.js';
import { buildLetters } from './letters.js';
import { glowMat, buildSmoke, buildLightning, buildRays } from './effects.js';
import { film, appearance, TOTAL, initialState } from './model.js';
import { putCamera, SCREEN } from './shots.js';
import { point, trackPoint, UNIT, SUN } from './track.js';
import { Live } from './live.js';

const V = THREE.Vector3, calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
await runScene({
  total: TOTAL, cover: 32.9, background: 0x8fc0f5, environment: false, exposure: 1,
  cam: { halfw: 2.75, dist: 10, mintg: .37, near: .15, far: 400, parallax: [.14, .08] },
  bloom: [.24, .5, 1.6], dof: { power: .16, max: .006 }, color: { vignette: .09, contrast: .18, saturation: 1.1, grain: .012, aberration: .004 }, warmup: [1, 7.4, 12, 16, 23, 32.9, 36.4],
  async build({ scene, camera, renderer, Q, lang }) {
    const sky = buildSky(renderer, scene, Q.low ? 512 : 1024); scene.fog = new THREE.Fog(0x9cc6f2, 30, 260);
    const FK = [new THREE.Color(.34, .55, .88), new THREE.Color(.075, .125, .21)], KK = [new THREE.Color(1, .93, .82), new THREE.Color(.42, .54, .82)];
    const sunlight = new THREE.DirectionalLight(0xffffff, 3), air = new THREE.HemisphereLight(0xdceaff, 0xb9c4d6, .4);
    sunlight.castShadow = true;
    sunlight.shadow.mapSize.setScalar(Q.shadow);
    sunlight.shadow.bias = -.0005;
    sunlight.shadow.normalBias = .03;
    sunlight.shadow.radius = 2.2;
    scene.add(sunlight, sunlight.target, air);
    const sc = sunlight.shadow.camera, lamp = new THREE.PointLight(0xffa040, 0, 9, 1.6); scene.add(lamp);
    const yMat = glowMat(), cliff = buildCliffs(scene), train = buildTrain(scene, Q), envelope = buildEnvelope(scene), rails = buildRails(scene, Q, yMat), letters = buildLetters(scene, envelope, train), cloud = buildClouds(scene, Q, sky), smoke = buildSmoke(scene, sky), lightning = buildLightning(scene), rays = buildRays(scene);
    const headlight = new THREE.Sprite(yMat.clone()); headlight.material.color.setRGB(1, .78, .45); scene.add(headlight);
    const H = appearance(initialState()), v = new V(), n = new V(), kP = new V(), kT = new V(); let primed = false;
    const J = Live({ camera, renderer, lang, envelope });
    const draw = (s) => {
      train.update(H, s); rails.update(H, s, camera); letters.update(H, s, camera);
      const { P, T } = putCamera(H, camera, s);
      if (calm && s.live && primed) { const k = 1 - Math.exp(-(J.dt || .016) * 1.6);
        kP.lerp(P, k);
        kT.lerp(T, k);
        } else { kP.copy(P);
        kT.copy(T);
        primed = true; }
      camera.position.copy(kP); camera.up.set(0, 1, 0); camera.lookAt(kT); camera.updateMatrixWorld();
      // light: a clear day, a storm, a golden sun after the cut
      const b = H.storm, q = H.afterglow, c = lightning.update(H, camera) * (calm ? .35 : 1), F = sky.u;
      sky.g.position.copy(camera.position);
      F.uF.value = b;
      F.uC.value = c * .3;
      F.uR.value = q * .4 * (1 - b);
      F.uV.value = s.wave(1) * 1.2;
      F.uS.value = .03 * s.wave(1) + .8 * H.w[5];
      trackPoint(H.x + 30, 0, -6, n).sub(camera.position).setY(0).normalize();
      F.uN.value.set(n.x, .42, n.z).normalize();
      sunlight.color.copy(KK[0]).lerp(KK[1], b);
      sunlight.intensity = lerp(3.05, .62, b) + c * 2.2 + q * .5;
      air.intensity = lerp(.22, .2, b) + c * .7;
      scene.environmentIntensity = lerp(.44, .17, b) + c * .4;
      scene.fog.color.copy(FK[0]).lerp(FK[1], b);
      scene.fog.near = lerp(30, 18, b);
      const U = cloud.u;
      U.uY.value.setRGB(1.02, .95, .86).lerp(KK[1], b).multiplyScalar(lerp(1, .34, b) + c * .5);
      U.uS.value.setRGB(.12, .26, .56).multiplyScalar(lerp(1, .26, b) + c * .28);
      U.uT.value.copy(FK[0]).lerp(FK[1], b);
      smoke.u.uY.value.setRGB(.46, .43, .40).multiplyScalar(lerp(1, .4, b));
      smoke.u.uS.value.setRGB(1.12, 1.16, 1.25).multiplyScalar(lerp(1, .5, b));
      // the shadow camera follows the action
      const stationWeight = H.w[5], x = lerp(H.rideT > 0 ? H.x - .5 : -3, 53, stationWeight), R = lerp(H.w[2] > .5 ? 9.5 : 7.5, 13, stationWeight), g = R / Q.shadow * 2;
      point(x, v);
      v.set(Math.round(v.x / g) * g, v.y, Math.round(v.z / g) * g);
      sunlight.target.position.copy(v);
      sunlight.position.copy(SUN).multiplyScalar(30).add(v);
      if (Math.abs(sc.right - R) > .01) { Object.assign(sc, { left: -R, right: R, top: R, bottom: -R, near: 4, far: 64 });
        sc.updateProjectionMatrix(); }
      // warm light: inside the open envelope, later the last gate
      const d = H.cuts.at(-1), dk = d ? d.a * (.35 + .65 * d.glow) : 0;
      if (H.inside > .01 && !d) { trackPoint(-3.4, .55, -.35, lamp.position);
        lamp.intensity = 15 * H.inside;
        } else if (d) { trackPoint(d.mb * UNIT - .42, 2.7, .1, lamp.position);
        lamp.intensity = 48 * dk;
        } else lamp.intensity = 0;
      v.set(.97, .9, 0).applyMatrix4(train.loco.matrix);
      headlight.position.copy(v);
      headlight.scale.setScalar(lerp(.9, 2.2, H.storm));
      headlight.material.opacity = H.lamp * lerp(.28, .75, H.storm);
      v.set(1, 0, 0).transformDirection(train.loco.matrix);
      n.subVectors(camera.position, headlight.position).normalize();
      headlight.material.opacity *= ease(-.25, .25, v.dot(n));
      const glowK = ease(1.2, 2.8, H.arrival) * (H.phase === 'goBack' ? 1 - ease(0, .5, H.returnT) : 1);
      rays.visible = glowK > .01;
      if (rays.visible) { rays.position.copy(envelope.large.userData.center);
        n.subVectors(rays.position, camera.position).normalize();
        rays.position.addScaledVector(n, 1.2);
        rays.quaternion.copy(camera.quaternion);
        rays.scale.setScalar(17);
        rays.material.uniforms.uK.value = glowK * (1.0 + .6 * ease(3.7, 3.85, H.arrival) * (1 - ease(3.85, 5, H.arrival)));
        rays.material.uniforms.uV.value = Math.floor(0) + s.clock / TOTAL; }
      cloud.update(camera, s); smoke.update(H, s, TOTAL);
    };
    return {
      resize: () => J.resize(),
      update(s) { appearance(J.state(s, film), H); draw(s); J.draw(H, s); },
      focus: () => H.w[5] > .5 ? point(51, v) : H.rideT > 0 ? point(H.x - 1, v) : trackPoint(-3.6, 1, 0, v),
      press: () => false,
    };
  },
});
