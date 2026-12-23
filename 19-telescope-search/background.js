// Background queue: heavy materials are prepared one by one between frames, after the page is open
import * as THREE from 'three';

export function backgroundQueue({ scene, camera, renderer, target, ms }) {
  const work = [], small = new THREE.WebGLRenderTarget(8, 8, { type: THREE.HalfFloatType, samples: ms }), cam = new THREE.PerspectiveCamera(50, 1, .1, 200); let va = null;
  cam.layers.enableAll();
  const breath = (t) => new Promise((ok) => setTimeout(ok, t));

  async function compile(o) {
    const old = renderer.getRenderTarget(); renderer.setRenderTarget(target); const p = renderer.compileAsync(o, camera, scene); renderer.setRenderTarget(old); await p;
  }
  // one tiny draw: buffers load early, so no frame stalls later
  function warmup(o) {
    if (o.parent) return; const hidden = scene.children.filter((x) => !x.isLight && x.visible), cut = [], wasVisible = o.visible, old = renderer.getRenderTarget();
    for (const x of hidden) x.visible = false; o.traverse((x) => { if (x.frustumCulled) { cut.push(x); x.frustumCulled = false; } });
    o.visible = true; scene.add(o); renderer.setRenderTarget(small); renderer.render(scene, cam); renderer.setRenderTarget(old); scene.remove(o); o.visible = wasVisible;
    for (const x of cut) x.frustumCulled = true; for (const x of hidden) x.visible = true;
  }
  return {
    queue(bodies, ready) { work.push({ bodies, ready }); },
    begin() {   // starts once; the promise resolves when it is done
      return va ||= (async () => {
        for (const { bodies, ready } of work) { for (const o of bodies) { await compile(o); warmup(o); } ready(); await breath(30); }
        small.dispose();
      })();
    },
  };
}
