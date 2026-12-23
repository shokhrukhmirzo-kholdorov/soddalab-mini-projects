// Picture of a project: a separate 3D scene, drawn with a cut that matches the window of the frame. The scale stays, only the border of the window moves:
// when the plaque grows, the top of the picture leaves the frame; when it shrinks, the building shows
import * as THREE from 'three';
import { uber } from './materials.js';
import { buildCourtyard } from './courtyard.js';
import { buildTeahouse } from './teahouse.js';
import { buildLibrary } from './library.js';
import { buildObservatory } from './observatory.js';
import { lerp } from '../shared/utils.js';

export const ORDER = ['courtyard', 'teahouse', 'library', 'observatory'];
const BUILD = { courtyard: buildCourtyard, teahouse: buildTeahouse, library: buildLibrary, observatory: buildObservatory };

// window: frame W x H, lt top of the plaque, l1 top of a plaque with one line, arch 0..1. The result is in tangents
export function pane(P, W, H, lt, l1, arch, wideness) {
  const a = -P.eye.y / (P.eye.z - P.tag),
    b = (P.top - P.eye.y) / (P.eye.z - P.topZ),
    bh = lerp(0.9, 0.72, arch) * (H - l1),
    k = (b - a) / bh;
  const cx = (lerp(P.narrow, P.wide, wideness) - P.eye.x) / P.eye.z,
    h = (W * k) / 2;
  return {
    k,
    l: cx - h,
    r: cx + h,
    b: a - lt * k,
    t: a + (H - lt) * k,
    building: Math.min(1, ((H - lt) * k) / (b - a)),
    t1: a + (H - l1) * k,
  };
}

export function buildPhoto(renderer, environment, Q) {
  const mat = uber({ sheen: 0 }),
    S = {},
    most = Q.name === 'cinema' ? 2048 : Q.low ? 900 : 1280;
  const day = new THREE.DirectionalLight(0xffffff, 3),
    air = new THREE.HemisphereLight(0xffffff, 0x888888, 0.7),
    bulb = new THREE.PointLight(0xffffff, 0, 5, 1.8);
  day.castShadow = true;
  day.shadow.mapSize.setScalar(Math.min(2048, Q.shadow * 1.5));
  day.shadow.bias = -0.0005;
  day.shadow.normalBias = 0.03;
  Object.assign(day.shadow.camera, { left: -10, right: 10, top: 9, bottom: -9, near: 2, far: 50 });
  const stage = new THREE.Scene();
  stage.environment = environment;
  stage.environmentIntensity = 0.38;
  stage.fog = new THREE.Fog(0xffffff, 20, 100);
  stage.add(day, day.target, air, bulb);
  let now = null,
    shadow = true;
  const cam = new THREE.PerspectiveCamera();
  cam.near = 0.35;
  cam.far = 420;
  const take = (id) => {
    if (!S[id]) {
      S[id] = BUILD[id](mat, Q);
      S[id].G.visible = false;
      stage.add(S[id].G);
    }
    return S[id];
  };
  const replaceWith = (id) => {
    if (now === id) return S[id];
    if (now) S[now].G.visible = false;
    const P = take(id);
    P.G.visible = true;
    now = id;
    shadow = true;
    day.position
      .copy(P.sun)
      .multiplyScalar(24)
      .add(day.target.position.set(0.5, 1.5, 0));
    day.color.set(P.ray[0]);
    day.intensity = P.ray[1];
    air.color.set(P.air[0]);
    air.groundColor.set(P.air[1]);
    air.intensity = P.air[2];
    stage.fog.color.set(P.fog[0]);
    stage.fog.near = P.fog[1];
    stage.fog.far = P.fog[2];
    return P;
  };
  const target = () => {
    const t = new THREE.WebGLRenderTarget(16, 16, { type: THREE.HalfFloatType, samples: Q.low ? 2 : 4 });
    return t;
  };
  return {
    stage,
    take,
    replaceWith,
    target,
    get P() {
      return S[now];
    },
    // every project is drawn once while loading, so a later change causes no freeze and no new shader
    warmup(rt) {
      const old = now;
      for (const id of ORDER) {
        const P = replaceWith(id);
        for (const W of [1.25, 3.7]) this.draw(rt, pane(P, W, 2.6, 0.6, 0.6, 0, W > 2 ? 1 : 0), W, 2.6, 60, 0);
      }
      replaceWith(old);
    },
    shadeIn() {
      shadow = true;
    },
    // o: the result of the window function, W, H the frame; ppu pixels per unit on screen; rt the render target; arch
    draw(rt, o, W, H, ppu, arch) {
      const P = S[now];
      let w = Math.max(16, Math.ceil(W * ppu)),
        h = Math.max(16, Math.ceil(H * ppu));
      const m = Math.min(1, most / Math.max(w, h));
      w = Math.round(w * m);
      h = Math.round(h * m);
      const kw = Math.ceil(w / 128) * 128,
        kh = Math.ceil(h / 128) * 128;
      if (rt.width < kw || rt.height < kh || rt.width > kw * 2.2 || rt.height > kh * 2.2)
        rt.setSize(Math.max(kw, rt.width > kw * 2.2 ? kw : rt.width), Math.max(kh, rt.height > kh * 2.2 ? kh : rt.height));
      cam.position.copy(P.eye);
      cam.updateMatrixWorld();
      const n = cam.near;
      cam.projectionMatrix.makePerspective(o.l * n, o.r * n, o.t * n, o.b * n, n, cam.far);
      cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
      if (P.branch) {
        const d = 3.0,
          e = o.k * d,
          q = Math.min(W * 0.74, H * 0.5);
        P.branch.scale.setScalar(e * q * 0.7);
        P.branch.position.set(
          P.eye.x + (o.l + o.k * W * lerp(0.1, 0.24, arch)) * d,
          P.eye.y + (o.t1 - o.k * H * lerp(0.06, 0.2, arch)) * d,
          P.eye.z - d,
        );
      }
      rt.viewport.set(0, 0, w, h);
      rt.scissor.set(0, 0, w, h);
      rt.scissorTest = true;
      renderer.shadowMap.needsUpdate = shadow;
      shadow = false;
      renderer.setRenderTarget(rt);
      renderer.clear();
      renderer.render(stage, cam);
      renderer.setRenderTarget(null);
      return [w / rt.width, h / rt.height];
    },
  };
}
