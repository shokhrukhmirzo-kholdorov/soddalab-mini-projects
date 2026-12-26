// SoddaLab mini projects: 53 Liquid Ice
// A ball of clear water splits into two fields and a button, then freezes. Signing in shatters the ice into crystals and a giant snowflake opens. No models, no image files: everything is code.
// Controls: move the mouse, type in both fields, press Sign in (or Enter).
import * as THREE from 'three';
import { runScene } from './engine.js';
import { buildFields, flatText } from './fields.js';
import { snowfall } from './nature.js';
import { ease, lerp, keys, mulberry32 } from './utils.js';
import { buildSky, SUN } from './sky.js';
import { buildLake, cubeUniforms, LAKE_Y } from './lake.js';
import { buildLiquid } from './liquid.js';
import { frostTexture, frostVeil } from './frost.js';
import { buildVillage } from './village.js';
import { buildForest } from './forest.js';
import { crystalMaterial, snowflakeGeometry, shardGeometry, boulderGeometry, buildDrops } from './crystals.js';
import { buildPieces } from './shatter.js';
import { TIMES, BALL, RADIUS, SPOTS, moveWater, dropPaths, shardPaths } from './motion.js';

const DAY = new THREE.Color(1, 1, 1), DUSK = new THREE.Color(.60, .74, 1);

// a star of light, as when the sun shines into a lens
function starGlint(tint) {
  const U = { uK: { value: 1 }, uC: { value: new THREE.Color(tint) }, uB: { value: 0 } };
  const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending, uniforms: U,
    vertexShader: 'varying vec2 u; void main(){ u=uv*2.-1.; vec4 p=modelViewMatrix*vec4(0.,0.,0.,1.); p.xy+=position.xy*length(modelMatrix[0].xyz); gl_Position=projectionMatrix*p; }',
    fragmentShader: `varying vec2 u; uniform float uK,uB; uniform vec3 uC;
    float beam(vec2 p,float a,float w){ float c=cos(a),s=sin(a); p=vec2(p.x*c+p.y*s,p.y*c-p.x*s); return exp(-abs(p.y)/w*(1.+abs(p.x)*4.))*pow(max(0.,1.-abs(p.x)),4.); }
    void main(){ float l=length(u); float a=exp(-l*l*160.)*7.+exp(-l*9.)*.9+exp(-l*3.2)*.10; a+=(beam(u,.35+uB,.010)+beam(u,1.92+uB,.010))*2.6+(beam(u,1.13+uB,.006)+beam(u,2.70+uB,.006))*1.1;
      a*=smoothstep(1.,.6,l); vec3 k=mix(uC,vec3(1.),exp(-l*8.)); gl_FragColor=vec4(k*a*uK,1.); }` }));
  m.frustumCulled = false; m.renderOrder = 7; return { m, U };
}
// soft dark blue patch behind the greeting
function greetingShade() {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(6.4, 2.3), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, depthTest: false, uniforms: { k: { value: 0 } },
    vertexShader: 'varying vec2 u; void main(){ u=uv*2.-1.; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: 'varying vec2 u; uniform float k; void main(){ float a=exp(-dot(u*vec2(1.25,1.7),u*vec2(1.25,1.7))*1.6); gl_FragColor=vec4(.004,.018,.085,a*k*smoothstep(1.,.7,abs(u.x))*smoothstep(1.,.7,abs(u.y))); }' }));
  m.position.set(0, -1.95, 1.1); m.renderOrder = 7; return m;
}
// blocks of ice on both shores and blurred ones in front: [x, z, size]
const BOULDERS = [[-2.75, -2.6, .78], [-3.5, -1.5, .62], [-2.2, -3.9, .42], [2.65, -2.3, .85], [3.5, -3.3, 1.0], [2.15, -4.2, .45], [-4.4, -4.4, 1.1], [4.9, -2.2, .7], [-5.4, -2.4, .8], [5.9, -4.6, 1.1], [-1.75, -1.2, .20], [1.7, -.8, .17], [-2.1, -.5, .13], [2.2, -.1, .15],
  [-1.35, 5.2, .5], [1.45, 5.35, .46], [2.6, 4.6, .6], [-2.7, 4.7, .62]];

await runScene({
  total: TIMES.total, heavy: 13.6, background: 0x9cc8f0, exposure: 1, warmup: [4.2, 8, 11.8], shadow: 'once',
  cam: { halfw: 2.3, dist: 10, mintg: .345, near: .1, far: 200, parallax: [.35, .2] },
  bloom: [.24, .5, 2.6], dof: { power: .35, max: .0011 }, grade: { vignette: .20, contrast: .18, saturation: 1.14, grain: .014, aberration: .004 },
  form: { ready: TIMES.ready, wait: TIMES.wait, release: TIMES.release, press: TIMES.press, close: TIMES.close },
  async build({ scene, camera, renderer, Q, lang, total }) {
    // --- light ---
    const hemi = new THREE.HemisphereLight(0xbfdcff, 0x8fb4d8, .9), sunLight = new THREE.DirectionalLight(0xfff0d8, 3.2); sunLight.position.copy(SUN).multiplyScalar(40).add(new THREE.Vector3(0, 0, -18)); sunLight.target.position.set(0, -2, -18); scene.add(hemi, sunLight, sunLight.target);
    sunLight.castShadow = true; Object.assign(sunLight.shadow.camera, { left: -26, right: 26, top: 26, bottom: -26, near: 1, far: 90 }); sunLight.shadow.mapSize.setScalar(Q.lite ? 2048 : 4096); sunLight.shadow.bias = -.0006; sunLight.shadow.normalBias = .05;
    const N = Q.lite ? 512 : 1024, MIPS = { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter }, cube = (n) => new THREE.WebGLCubeRenderTarget(n, MIPS);
    const dayCube = cube(N), warmCube = cube(N), cubeU = cubeUniforms(dayCube.texture, warmCube.texture), houses = new THREE.WebGLRenderTarget(1320, 1024, { ...MIPS, samples: 4 });

    // --- water, ice and crystals: their heavy shaders start compiling first, all at once ---
    const early = new THREE.Group(), lake = buildLake(cubeU); early.add(lake.lake);
    const edgeFrost = frostTexture(4, Q.lite ? 512 : 1024, 'edge'), cornerFrost = frostTexture(9, Q.lite ? 640 : 1024, 'corner'), liquid = buildLiquid({ Q, cubeU, tFrost: edgeFrost }); early.add(liquid.liquid, liquid.twin);
    const r = mulberry32(12), boulderM = crystalMaterial('ice', cubeU), boulders = [0, 1, 2].map(() => boulderGeometry(r, 14, Q.lite ? 4 : 5));
    const DROPS = Q.lite ? 84 : 116, drops = buildDrops(DROPS, cubeU, Q), moveDrops = dropPaths(DROPS); early.add(drops.m);
    const pieces = buildPieces(SPOTS, liquid.pieceMaterial), broken = new THREE.Group(); broken.add(...pieces.map((b) => b.m)); early.add(broken);
    const paths = shardPaths(pieces), shardG = shardGeometry(), shardM = crystalMaterial('shard', cubeU, { tHouses: { value: houses.texture } }); shardG.setAttribute('aK', new THREE.InstancedBufferAttribute(paths.K, 4));
    const shards = new THREE.InstancedMesh(shardG, shardM, paths.count); shards.frustumCulled = false; early.add(shards);
    const flakeM = crystalMaterial('flake', cubeU), flake = new THREE.Mesh(snowflakeGeometry(1.95), flakeM); flake.frustumCulled = false; early.add(flake);
    const probe = new THREE.Mesh(boulders[0], boulderM), stand = [new THREE.PointLight(), new THREE.PointLight()];   // stand-ins for the two lamps of the village: the shaders must be built for the same number of lights
    early.add(probe); renderer.setRenderTarget(houses); scene.add(...stand); const compiled = renderer.compileAsync(early, camera, scene); compiled.catch(() => {}); scene.remove(...stand); renderer.setRenderTarget(null);

    // --- mountains, village, and what the ice sees of them ---
    const forest = buildForest({ Q, renderer }), sky = await buildSky({ renderer, Q }); scene.add(sky.dome);
    const look = (target) => { const c = new THREE.CubeCamera(.1, 300, target); c.position.set(0, .35, 0); scene.add(c); c.updateMatrixWorld(true); c.update(renderer, scene); scene.remove(c); };
    const pmrem = new THREE.PMREMGenerator(renderer), skyCube = cube(256); look(skyCube); scene.environment = pmrem.fromCubemap(skyCube.texture).texture; skyCube.dispose(); scene.environmentIntensity = .8;
    const setDusk = (e) => { sky.uTint.value.lerpColors(DAY, DUSK, e); sunLight.intensity = lerp(3.2, 1.5, e); hemi.intensity = lerp(.9, .75, e); };
    await forest.ready; forest.takePictures(); const village = buildVillage({ Q, forest }); village.glows.forEach((o) => { o.material.toneMapped = false; }); scene.add(village.G);
    renderer.setRenderTarget(houses); await renderer.compileAsync(scene, camera); renderer.setRenderTarget(null); const s0 = { t: 0, f: 0, wave: () => 0 };
    village.update(s0, 0); setDusk(0); look(dayCube); village.update(s0, 1); setDusk(1); village.glows.forEach((o) => { o.visible = false; }); look(warmCube);
    // two views of the village, seen later inside the crystals
    houses.scissorTest = true; village.update(s0, .42); setDusk(.55); village.glows.forEach((o) => { o.visible = true; });
    [[5.5, -17.5, -.62], [-5.7, -20.5, .55]].forEach(([x, z, a], i) => {
      const c = new THREE.PerspectiveCamera(40, 660 / 1024, .1, 200), y = village.Y(x, z), b = a + (i ? -.33 : .33); c.position.set(x + Math.sin(b) * 17, y + 2.2, z + Math.cos(b) * 17); c.lookAt(x, y + 1.9, z);
      houses.viewport.set(i * 660, 0, 660, 1024); houses.scissor.set(i * 660, 0, 660, 1024); renderer.setRenderTarget(houses); renderer.clear(); renderer.render(scene, c);
    });
    renderer.setRenderTarget(null); houses.viewport.set(0, 0, 1320, 1024); houses.scissorTest = false;

    scene.add(lake.lake, liquid.liquid, drops.m, broken, shards, flake);
    BOULDERS.forEach(([x, z, k], i) => { const o = new THREE.Mesh(boulders[i % 3], boulderM); o.position.set(x, LAKE_Y + k * (i > 13 ? -.05 : .22), z); o.scale.setScalar(k); o.rotation.set(r() * 6, r() * 6, r() * 6); scene.add(o); });

    // --- the form: only the text is drawn, the ice itself is the glass ---
    const F = await buildFields({ scene, Q, lang, total }, { width: 3.5, buttonWidth: 2.3, shade: 0x9fd4ff, buttonShade: 0x0a2fae, text: '#0a2350', textPower: 1, frame: false, welcome: false, shadow: false, shown: (s) => ease(TIMES.ready - .2, TIMES.ready + .35, s.t) * (1 - ease(TIMES.press + .02, TIMES.shatter - .02, s.t)) });
    F.group.position.set(0, .35, .27); scene.add(F.group); for (const g of [F.username, F.password, F.buttonG]) g.children[0].children[0].visible = false;
    const dividerM = new THREE.MeshBasicMaterial({ color: 0x0a2350, transparent: true, depthWrite: false });
    for (const g of [F.username, F.password]) { const c = new THREE.Mesh(new THREE.PlaneGeometry(.012, .46), dividerM); c.position.set(-1.27, 0, .036); c.renderOrder = 2; g.children[0].add(c); }
    const letters = F.buttonG.children[0].children[1]; letters.visible = false;   // flat text has smoother edges
    const label = flatText(lang === 'uz' ? 'Kirish' : 'Sign in', { height: .4, width: 1.7, tint: '#ffffff', power: 1.25, shadow: 'rgba(4,20,90,.55)' }); label.position.set(0, 0, .09); label.onBeforeRender = () => { label.material.opacity = letters.material.opacity; }; F.buttonG.children[0].add(label);
    const welcome = flatText(lang === 'uz' ? 'Xush kelibsiz!' : 'Welcome!', { height: .56, width: 3.7, tint: '#ffffff', power: 1.75 }), shade = greetingShade(); welcome.position.set(0, -1.95, 1.2); welcome.renderOrder = 9; welcome.material.depthTest = false; scene.add(welcome, shade);

    // --- glints, frost in the corners, diamond dust ---
    const sunGlint = starGlint(0xfff0d2), coldGlint = starGlint(0x9fd0ff), veil1 = frostVeil(cornerFrost), veil2 = frostVeil(cornerFrost); scene.add(sunGlint.m, coldGlint.m, veil1.m, veil2.m); veil1.m.material.side = veil2.m.material.side = THREE.DoubleSide;
    const dust = snowfall(Q.lite ? 90 : 170, { box: [11, 9, 9], size: .03, speed: 1, power: 1.5, seed: 8 }); dust.position.y = .8; scene.add(dust);
    const notMirrored = [veil1.m, veil2.m, sunGlint.m, coldGlint.m, dust, welcome, shade], tinted = [liquid.U, drops.U, shardM.uniforms, flakeM.uniforms, boulderM.uniforms, lake.U], corner = new THREE.Vector3(); let ratio = .5625;

    return {
      form: F,
      resize({ px, aspect }) { ratio = aspect; liquid.U.uPix.value = 2 * Math.tan(camera.fov * Math.PI / 360) / px; const k = Q.mirror || .4; lake.resize(px * aspect * k, px * k); },
      update(s) {
        const t = s.t, { split, freeze, ready, wait, press, shatter, back } = TIMES;
        const e = ease(shatter, shatter + 1.5, t) * (1 - ease(back - .2, total - .5, t)), burst = keys(t, [[shatter, 0], [shatter + .4, .6], [shatter + 1.2, 0]]);   // e: how far the evening has come
        cubeU.uPhase.value = 6.2831853 * s.f; cubeU.uWarm.value = e; setDusk(e); for (const u of tinted) u.uTint.value.copy(sky.uTint.value); village.update(s, e);
        // camera
        const an = Math.sin(s.wave(1)) * .055 + keys(t, [[shatter, 0], [13.6, .07], [16, -.03], [total, 0]]), D = keys(t, [[0, 9.6], [split, 9.5], [ready, 10], [wait + 1, 9.75], [press, 9.7], [12.6, 10.5], [16, 10.2], [total, 9.6]]);
        camera.position.set(Math.sin(an) * D, -.82 + Math.sin(s.wave(2, 1)) * .07, Math.cos(an) * D); camera.lookAt(0, .02, 0);
        // the water and its trace on the lake
        liquid.liquid.visible = moveWater(t, s, liquid.U); if (liquid.liquid.visible) { liquid.U.uPress.value = s.pressed; liquid.setBounds(); }
        F.group.position.y = .35 + Math.sin(s.wave(3)) * .02; const R = liquid.liquid.visible ? liquid.U.uR.value.x : 0, round = 1 - ease(split, freeze, t) + ease(back + .6, total - .4, t);
        lake.U.uBelow.value.set(0, 0, lerp(1.9, RADIUS, Math.min(1, round)), lerp(.72, 1, Math.min(1, round)));
        lake.U.uWaves.value = 1 + .5 * keys(t, [[split, 0], [split + 1.2, 1], [freeze + 1, 0]]) - .75 * ease(freeze, wait, t) * (1 - ease(back, total - .3, t)); lake.U.uFrost.value = keys(t, [[shatter, 0], [shatter + 1.9, 1], [shatter + 2, 1]]) * (t < 16 ? 1 : 0);
        moveDrops(drops.m, t, s);
        // snowflake and crystals
        const o = ease(shatter + .08, shatter + 1.5, t) * 1.25 * (1 - ease(back, back + 1.15, t)); flake.visible = o > .003; flakeM.uniforms.uGrow.value = o; flakeM.uniforms.uGlow.value = e * .9 + burst * 2.5;
        flake.position.set(0, lerp(.75, BALL.y, ease(back - .3, back + .9, t)), .35); flake.rotation.set(Math.sin(s.wave(2)) * .10, Math.sin(s.wave(3)) * .26, (1 - ease(shatter, shatter + 2.4, t)) * -.9 + Math.sin(s.wave(1)) * .05); flake.scale.setScalar(1 + .012 * Math.sin(s.wave(4)));
        shards.visible = t > shatter && t < back + 1.75; if (shards.visible) paths.update(shards, t, s); broken.visible = t > shatter && t < shatter + 1.45; if (broken.visible) paths.updatePieces(t, s);
        dividerM.opacity = .55 * ease(ready - .2, ready + .35, t) * (1 - ease(press + .02, shatter - .02, t)); dividerM.visible = t < shatter;
        // greeting
        const w = ease(shatter + 1.35, shatter + 1.65, t) * (1 - ease(back - .5, back, t)); welcome.material.opacity = w; welcome.visible = shade.visible = w > .004; shade.material.uniforms.k.value = w * .95; welcome.position.y = -1.95 - (1 - w) * .18;
        // glints: one on the ball, one in the snowflake
        const g = .84 + .55 * Math.sin(s.wave(2)), k1 = Math.min(1, R / RADIUS) * Math.min(1, round), k2 = (e * .34 * Math.min(1, o) + burst * 1.6) * (1 + .1 * Math.sin(s.wave(6)));
        sunGlint.m.position.set(R * Math.cos(g), BALL.y + R * Math.sin(g), R * .25); sunGlint.m.scale.setScalar(3.4); sunGlint.U.uK.value = k1 * (1 + .12 * Math.sin(s.wave(5))); sunGlint.U.uB.value = Math.sin(s.wave(1)) * .1; sunGlint.m.visible = k1 > .01;
        coldGlint.m.position.copy(flake.position); coldGlint.m.position.z += .3; coldGlint.m.scale.setScalar(4.6 + burst * 4); coldGlint.U.uK.value = k2; coldGlint.m.visible = k2 > .004;
        // the frost in the corners stays fixed to the camera
        const cold = ease(4.4, 7.4, t) * (1 - ease(back - .6, total - .8, t)), hh = 3 * Math.tan(camera.fov * Math.PI / 360), ww = hh * ratio, a = Math.min(hh, ww) * 1.05; camera.updateMatrixWorld();
        for (const [b, x, y] of [[veil1, -1, 1], [veil2, 1, -1]]) {
          b.U.uGrow.value = cold; b.U.uDist.value = camera.position.distanceTo(BALL); b.U.uPower.value = lerp(1, .45, e); b.m.visible = cold > .001;
          b.m.position.copy(corner.set(x * (ww - a * .5), y * (hh - a * .5), -3).applyMatrix4(camera.matrixWorld)); b.m.quaternion.copy(camera.quaternion); b.m.scale.set(-x * a, -y * a, 1);
        }
        dust.update(s);
      },
      drawMirror(rd, cam) { lake.drawMirror(rd, cam, scene, notMirrored); },
    };
  },
});
