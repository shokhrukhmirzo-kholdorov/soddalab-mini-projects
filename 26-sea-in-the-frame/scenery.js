// A small sea scene for every card: drawn into its own target, the card shows it like a window
import * as THREE from 'three';
import { skyItsForm, buildSky, buildSea, cloudLayer } from './sea.js';
import { buildCliff, buildLighthouse, buildLight, buildIceberg, buildBoat, buildIsland } from './scenery-objects.js';

const KIND = {
  lighthouse: {
    sky: {
      top: 0x222a44,
      horizon: 0x9a4a26,
      cloudQ: 0x1c1a28,
      cloudY: 0xd8683a,
      by: 0.85,
      sunR: 0xff9438,
      sunK: 0.62,
      sun: [0.225, 0.035, -1],
      cloud: 0.66,
      sunSize: 0.9996,
      sunWide: [-0.135, 0.088, -1], // in the frame on the wall the sun is to the left of the lighthouse
    },
    sea: { mirror: 0.42, water: 0x123640, foam: 0xfff2e2, cliff: [0.35, -0.2, 1.75, 1.35], high: 1.3 },
    ray: [0xff9a4a, 3.4, [6, 1.6, -5]],
    swell: [0x6a5a86, 0x24140e, 1.5],
    forward: [0xffc48a, 0.9, [-4, 5, 7]],
  },
  ice: {
    sky: {
      top: 0x071a2e,
      horizon: 0x4f8f9e,
      cloudQ: 0x10283a,
      cloudY: 0xa8d4da,
      sunR: 0xbfe8ff,
      sunK: 0.5,
      sun: [-0.5, 0.16, -1],
      cloud: 0.42,
      sunSize: 2,
      star: 1,
      glow: 0.75,
    },
    sea: { water: 0x04303c, foam: 0xf2ffff, cliff: [0, 0, 1.75, 1.2], high: 0.6 },
    ray: [0xc6ecff, 2.6, [-5, 5, 3]],
    swell: [0x3f8f96, 0x0a2a34, 1.6],
    forward: [0x9ff0d8, 0.8, [5, 3, -3]],
  },
  sail: {
    sky: {
      top: 0x0a1330,
      horizon: 0x3a4a7c,
      cloudQ: 0x10162e,
      cloudY: 0xaab8e6,
      sunR: 0xd6e2ff,
      sunK: 0.75,
      sun: [-0.34, 0.3, -1],
      cloud: 0.5,
      sunSize: 0.9995,
      star: 1.2,
    },
    sea: { water: 0x07183a, foam: 0xe8f0ff, cliff: [0.2, 0.2, 0.85, 0.32], high: 0.85 },
    ray: [0xbdcdff, 3, [-5, 6, -3]],
    swell: [0x3c4c86, 0x0a1024, 1.6],
    forward: [0xffb070, 1.1, [3, 2.5, 6]],
  },
  island: {
    sky: {
      top: 0x2f6fa6,
      horizon: 0xd8a184,
      cloudQ: 0x66688a,
      cloudY: 0xffe4c8,
      by: 0.85,
      sunR: 0xffd29a,
      sunK: 0.6,
      sun: [-0.42, 0.2, -1],
      cloud: 0.52,
      sunSize: 0.9996,
    },
    sea: { water: 0x06506a, foam: 0xffffff, cliff: [0, 0, 2.2, 1.45], high: 0.5, clear: 0.85 },
    ray: [0xffe0b4, 3.2, [-5, 4, 2]],
    swell: [0x9cc4e6, 0x8a6a48, 1.5],
    forward: [0xffffff, 0.5, [4, 3, 6]],
  },
};

export function buildScenery(kind, { low, W, H }) {
  const T = KIND[kind],
    S = new THREE.Scene(),
    U = skyItsForm(T.sky),
    sea = buildSea(U, { ...T.sea, low }),
    cam = new THREE.PerspectiveCamera(36, 4 / 3, 0.3, 140);
  S.add(buildSky(U), sea);
  const l = (c, k, p) => {
    const o = new THREE.DirectionalLight(c, k);
    o.position.set(...p);
    S.add(o);
    return o;
  };
  const primary = l(...T.ray),
    sun = [U.uSun.value.clone(), new THREE.Vector3(...(T.sky.sunWide || T.sky.sun)).normalize()];
  l(...T.forward);
  S.add(new THREE.HemisphereLight(...T.swell));
  let float = null,
    may = null,
    ray = null,
    lamp = null;
  if (kind === 'lighthouse') {
    const q = buildCliff({ low });
    q.position.set(0.35, -0.1, -0.2);
    may = buildLighthouse();
    may.position.set(0.42, 1.12, -0.2);
    ray = buildLight();
    ray.position.set(0.42, 1.12 + may.bulbY, -0.2);
    lamp = new THREE.PointLight(0xffa24a, 6, 7, 1.7);
    lamp.position.copy(ray.position).add(new THREE.Vector3(0, 0.1, 0.5));
    S.add(q, may, ray, lamp);
  } else if (kind === 'ice') {
    float = buildIceberg(low);
    S.add(float);
  } else if (kind === 'sail') {
    float = buildBoat();
    float.scale.setScalar(1.12);
    float.position.set(0.2, 0.02, 0.2);
    S.add(float);
    lamp = new THREE.PointLight(0xff9a45, 3, 4, 1.8);
    lamp.position.set(-0.8, 0.8, 0.9);
    S.add(lamp);
  } else S.add(buildIsland(low));
  if (!lamp) S.add(new THREE.PointLight(0x000000, 0)); // the number of lights is the same: four views share one set of shaders
  const cloud = cloudLayer(U, low ? 4 : 6);
  cloud.visible = false;
  S.add(cloud);
  const rt = new THREE.WebGLRenderTarget(W, H, {
    type: THREE.HalfFloatType,
    samples: low ? 2 : 4,
    generateMipmaps: true,
    minFilter: THREE.LinearMipmapLinearFilter,
    anisotropy: 4,
  });
  const o = { rt, S, cam, lampK: 0, side: 0 },
    A = 2 * Math.PI;
  // keng: the large frame on the wall (clouds instead of sea); px, py: shift of the view through the window
  const lp = new THREE.Vector3();
  o.uv = [0.5, 0.7];
  o.draw = (renderer, target, { f, E = 0, og = 0, px = 0, py = 0, wide = 0, ratio = 4 / 3 }) => {
    U.uF.value = f;
    sea.S.uE.value = E;
    sea.S.uOg.value = og;
    const b = A * (f * 5 - 0.342),
      side = Math.cos(b); // the beam turns five times
    if (may) {
      const c = 0.55 + 0.45 * Math.abs(Math.sin(b)) ** 2 + 0.5 * Math.max(0, Math.sin(-b)) ** 14;
      o.lampK = c;
      o.side = side;
      may.bulb.material.color.setRGB(9 * c, 5.6 * c, 2.3 * c);
      lamp.intensity = 5 * c;
      ray.rotation.y = b;
      ray.rotation.z = 0.05;
      ray.U.uK.value = 1.25 - wide * 0.2;
      sea.S.uLamp.value.set(0.35, 1.2, 0, 0.5 * c);
    }
    if (float) {
      const y = kind === 'sail' ? 1 : 0.22;
      float.position.y = (kind === 'sail' ? 0.1 : 0) + Math.sin(A * f * 9 + 1) * 0.07 * y * (1 + 2 * E);
      float.rotation.z = Math.sin(A * f * 9) * 0.06 * y * (1 + 2.5 * E) + og * 0.8 * y;
      float.rotation.x = Math.sin(A * f * 13) * 0.04 * y;
      if (kind === 'sail') sea.S.uLamp.value.set(-0.8, 0.9, 0, 0.55);
    }
    cloud.visible = wide > 0;
    sea.visible = !(wide > 0);
    U.uSun.value.copy(sun[wide ? 1 : 0]);
    U.uOs.value.x = T.sky.cloud - (wide && T.sky.sunWide ? 0.14 : 0);
    primary.position.x = T.ray[2][0] * (wide && T.sky.sunWide ? -1 : 1);
    if (wide) {
      cam.fov = 35;
      cam.position.set(-0.5 + Math.sin(A * f) * 0.18, 1.5, 9.6);
      cam.up.set(0, 1, 0);
      cam.lookAt(-0.42, 2.05, 0);
    } else {
      cam.fov = 35;
      cam.position.set(px, 1.05 + py, 9);
      cam.lookAt(px * 0.12, 1.72 + py * 0.1, 0);
    }
    if (cam.aspect !== ratio) cam.aspect = ratio;
    cam.updateProjectionMatrix();
    if (wide && may) {
      cam.updateMatrixWorld();
      lp.copy(ray.position).project(cam);
      o.uv = [lp.x * 0.5 + 0.5, lp.y * 0.5 + 0.5];
    }
    renderer.setRenderTarget(target || rt);
    renderer.clear();
    renderer.render(S, cam);
    renderer.setRenderTarget(null);
  };
  return o;
}
