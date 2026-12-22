// SoddaLab mini projects: 10 Khiva
// A finger draws a line in the desert. It becomes a city plan, the plan grows into old Khiva, and the wind turns it back into sand. No models, no image files: everything is code.
// Controls: move the mouse, click or tap the sand.
import * as THREE from 'three';
import { runScene } from './engine.js';
import { ease, lerp } from './utils.js';
import { PERIOD, LEAD, KALTA, headZ, ground, trail, buildPlan, planTexture } from './plan.js';
import { sharedUniforms, buildSand, buildSky, TOUCHES } from './desert.js';
import { cityMaterial } from './tiles.js';
import { buildCity } from './city.js';
import { buildParticles } from './particles.js';

const DUSK = new THREE.Color(1, .56, .25), DAY = new THREE.Color(1, .62, .32);
// path of the camera: [T, position, target]
const PATH = [
  [0, [-1.75, 1.5, 54.2], [-1.35, .25, 45]], [2.6, [-1., 1.75, 51], [.1, .1, 40]], [4.1, [1.4, 4.8, 44], [.3, .1, 24]], [6.2, [3, 32, 43], [0, .4, -2.6]], [7.6, [7, 21, 33], [-.3, .9, 0]], [9, [4.5, 11.5, 26], [-1.2, 1.8, 1]],
  [10.7, [-3.4, 5.6, 18.5], [-3.9, 5, 1.5]], [12.6, [-7.4, 5.4, 17.5], [-3.5, 4.9, 1.5]], [14.2, [-5, 6.5, 19.5], [-1.8, 4, 0]], [16.6, [6.2, 15, 31.5], [-.4, 3.3, -5]], [19.1, [-2.2, 3.1, 32], [-.6, 5.2, 0]], [21, [-1.2, 2.9, 27.5], [-.2, 4.8, 0]],
  [22.1, [-1.3, 2.7, 57.5], [-1, 1., 44]], [24, [-1.75, 1.5, 54.2], [-1.35, .25, 45]],
];
const camAt = (T, j) => { // smooth curve (Hermite) that rests at both ends
  let i = 1; while (i < PATH.length - 1 && T > PATH[i][0]) i++;
  const a = PATH[i - 1], b = PATH[i], h = b[0] - a[0], f = Math.min(1, Math.max(0, (T - a[0]) / h)), o = [];
  for (let k = 0; k < 3; k++) {
    const slope = (n) => { const p = PATH[n - 1], q = PATH[n + 1], s = PATH[n]; if (!p || !q) return j === 1 ? -1.6 * (k === 2) : -2 * (k === 2); const u = (s[j][k] - p[j][k]) / (s[0] - p[0]), v = (q[j][k] - s[j][k]) / (q[0] - s[0]); return u * v <= 0 ? 0 : 2 * u * v / (u + v); };
    const m0 = slope(i - 1) * h, m1 = slope(i) * h, f2 = f * f, f3 = f2 * f; o.push((2 * f3 - 3 * f2 + 1) * a[j][k] + (f3 - 2 * f2 + f) * m0 + (3 * f2 - 2 * f3) * b[j][k] + (f3 - f2) * m1);
  }
  return o;
};

runScene({
  total: PERIOD, heavy: 17, background: 0x4a2412, exposure: 1.0,
  environment: { sky: 0x33231c, power: .62, cards: [] },
  cam: { halfw: 2.75, dist: 10, mintg: .35, near: .3, far: 260, parallax: [.7, .4] },
  bloom: [.24, .55, 1.15], dof: { power: 1.1, max: .0075 }, grade: { vignette: .26, contrast: .44, saturation: 1.10, grain: .018 }, shadow: true, warmup: [11],
  async build({ scene, camera, Q, lite }) {
    const R = buildPlan(), N = lite ? 512 : 1024, plan = planTexture(R, N), U = sharedUniforms(plan);
    const sky = buildSky(U); scene.add(sky); const sand = buildSand(U, lite ? { cols: 150, rows: 260 } : { cols: 380, rows: 560 }); scene.add(sand);
    const geo = buildCity(R, lite), { m, d } = cityMaterial(U), city = new THREE.Mesh(geo, m); city.customDepthMaterial = d; city.castShadow = city.receiveShadow = true; city.frustumCulled = false; scene.add(city);
    const particles = buildParticles(U, { plan, N, geo, R, few: lite }); scene.add(particles);

    const sun = new THREE.DirectionalLight(0xffa35c, 3.4); sun.castShadow = true; sun.shadow.mapSize.set(Q.shadow, Q.shadow);
    Object.assign(sun.shadow.camera, { left: -24, right: 24, top: 22, bottom: -20, near: 1, far: 90 }); sun.shadow.bias = -.0008; sun.shadow.normalBias = .045; scene.add(sun, sun.target);
    const skyLight = new THREE.HemisphereLight(0xb98a78, 0x6b3c1c, .75); scene.add(skyLight);
    const tipLight = new THREE.PointLight(0xff8a30, 0, 13, 1.7); scene.add(tipLight);
    const D0 = new THREE.Vector3(-.70, .165, -.70), D1 = new THREE.Vector3(-.80, .50, .42), D2 = new THREE.Vector3(-.86, .29, .30), aim = new THREE.Vector3(), flat = new THREE.Vector3(), center = new THREE.Vector3();

    const toGround = (ray) => { // the point where a ray meets the sand
      if (!ray || ray.direction.y > -.01) return null; let k = -ray.origin.y / ray.direction.y;
      for (let i = 0; i < 4; i++) { const x = ray.origin.x + ray.direction.x * k, z = ray.origin.z + ray.direction.z * k; k = (ground(x, z) - ray.origin.y) / ray.direction.y; }
      return k > 0 && k < 90 ? [ray.origin.x + ray.direction.x * k, ray.origin.z + ray.direction.z * k] : null;
    };
    return {
      update(s) {
        const T = (s.t + LEAD) % PERIOD, u = U; u.uT.value = T;
        const dusk = ease(14.2, 17.2, T) * (1 - ease(21, 23.6, T)), built = ease(8.5, 12.5, T) * (1 - ease(20, 22.4, T));
        u.uDusk.value = dusk; u.uSun.value.set(lerp(-.14, .005, ease(14.8, 18, T) * (1 - ease(20.2, 22.4, T))), .064, -1).normalize(); // at the climax the sun stands between the two minarets
        u.uBuilt.value = built; u.uPile.value = ease(7, 9.5, T) * lerp(1.55, .34, ease(12.4, 16, T)) * (1 - ease(20.3, 23.2, T)); u.uLines.value = (1 - .93 * ease(9.5, 14, T)) * (1 - ease(19.8, 21.2, T));
        if (T < 21.5) { u.uHead.value = headZ(Math.min(T, 11)); u.uTrail.value = 1 - ease(19.8, 21.2, T); } else { u.uHead.value = headZ(T); u.uTrail.value = 1; }
        const c = camAt(T, 1), l = camAt(T, 2);
        // in a wide frame, show the horizon and the sun beside the city
        const wide = Math.min(1, Math.max(0, (camera.aspect - 1) / .6)) * ease(14.2, 16, T) * (1 - ease(20, 22, T)); c[1] -= 3.5 * wide; l[1] += 1.9 * wide;
        camera.position.set(c[0] + s.wave(3) * .06, Math.max(c[1], ground(c[0], c[2]) + .7) + s.wave(2, 1) * .04, c[2]); camera.lookAt(l[0], l[1], l[2]);
        sky.position.copy(camera.position);

        const planLit = ease(3.8, 5, T) * (1 - ease(7.6, 9.4, T)); // while the plan glows, everything around it gets darker
        const inCity = ease(4.5, 8, T) * (1 - ease(20.4, 23.2, T)); aim.copy(D0).lerp(flat.copy(D1).lerp(D2, dusk), inCity).normalize(); flat.set(0, 0, lerp(camera.position.z - 14, -3, inCity));
        sun.target.position.copy(flat); sun.position.copy(flat).addScaledVector(aim, 45); sun.color.setRGB(1, .47, .17).lerp(DAY, inCity).lerp(DUSK, dusk); sun.intensity = lerp(lerp(4.4, 4.4, inCity), 4.4, dusk) * (1 - .55 * planLit);
        skyLight.intensity = lerp(.55, .70, dusk) * (1 - .45 * planLit); skyLight.color.setRGB(lerp(.52, .36, dusk), lerp(.50, .37, dusk), lerp(.60, .60, dusk)); scene.environmentIntensity = lerp(.42, .36, dusk) * (1 - .4 * planLit);
        const bz = u.uHead.value; tipLight.position.set(trail(bz), ground(trail(bz), bz) + .35, bz + .2); tipLight.intensity = 5 * (1 - ease(4.6, 5.6, T) + ease(21.6, 22.1, T));
        if (T > 13 && T < 21.2) { tipLight.position.set(0, 1.5, 13.6); tipLight.intensity = 26 * dusk * (1 - ease(19.6, 20.6, T)); } // light that falls on the sand from the gate

        // touches on the sand
        const B = u.uTouch.value; for (let i = 0; i < TOUCHES; i++) B[i].set(0, 0, 99, 0); let i = 0;
        for (const b of s.clicks.slice(-TOUCHES)) { b.spot ??= toGround(b.ray) || 0; if (b.spot) B[i++].set(b.spot[0], b.spot[1], b.age, Math.max(0, 1 - b.age / 6)); }
        const n = toGround(s.ray); u.uTip.value.set(n ? n[0] : 0, n ? n[1] : 0, 0, n ? 1 : 0);
        particles.material.uniforms.uPx.value = s.px; particles.material.uniforms.uCam.value.copy(camera.position);
      },
      focus(t) { const T = (t + LEAD) % PERIOD, c = camera.position; const near = Math.max(4, c.z - Math.min(headZ(T), c.z - 5) + .5), far = ease(3.6, 5, T) * (1 - ease(22.4, 23.7, T)); return lerp(near, lerp(c.distanceTo(center.set(0, 1, 3)), c.distanceTo(center.set(KALTA.x, 3.5, KALTA.z + 1.5)) * .8, ease(8.5, 10, T) * (1 - ease(14, 15.5, T))), far); },
    };
  },
});
