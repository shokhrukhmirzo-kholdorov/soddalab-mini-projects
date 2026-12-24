// SoddaLab mini projects: 46 Shadow Tree
// Ornaments hang before a wall and their shadow is a tree. Sign in: they gather into a real tree, and its shadow writes 2027. No models, no image files: everything is code.
// Controls: move the mouse, type in both fields, press Sign in (or Enter).
import * as THREE from 'three';
import { runScene } from './engine.js';
import { buildFields, flatText } from './fields.js';
import { ease, lerp, keys } from './utils.js';
import { snowfall, glowSprite } from './nature.js';
import { buildRoom } from './room.js';
import { buildOrnaments, MOVES } from './ornaments.js';
import { buildSparks, buildGlints, goldenRim, capsulePoint, floorTrail, lightStrand } from './sparks.js';

const TOTAL = 18, WAIT = 5.2, PRESS = WAIT + 2.85, CLOSE = PRESS + .5, OPEN = [3.25, 3.05, 2.85], V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);

// an evening studio: warm cards for the gold, a few thin bright ones for the glints
const ENVIRONMENT = { sky: 0x7d6338, power: 1, blur: .008, cards: [[7, 7, 0xffd6a0, 6, -9, 9, 7], [3, 9, 0xffb878, 7, -11, 3, -1], [2.5, 8, 0xffe9cc, 7, 10, 5, 6], [12, 1.4, 0xffe0b0, 7, 0, 12, 2], [5, 3, 0x9fb4ff, 2, 7, 8, -9], [16, 5, 0x9a7650, 1, 0, -6, 8], [9, 7, 0xfff4da, 2.9, -7, 7, 10], [8, 4, 0xfff4da, 3.2, 3, 12, 7], [2.4, 9, 0xffefc8, 3.6, 8, 3, 11], [26, 6, 0xffe0a4, 1.9, 0, -7, 9], [1.6, 9, 0xfff0d8, 9, 3, 5, 14], [1, 8, 0xffe6c0, 9, -3.5, 3, 14], [3, 3, 0xffffff, 12, -5, 7, 12], [6, 5, 0xe0a050, 1.5, 6, -3, 11], [5, 4, 0xe8b060, 1.7, -8, -1, 10], [7, 3, 0xffcf8a, 1.6, 0, 3, 14]] };

async function build({ scene, camera, Q, total, lang }) {
  const room = buildRoom({ scene, Q }), orn = buildOrnaments({ scene, Q, total }), sparks = buildSparks({ scene, Q, total }), glints = buildGlints({ scene, items: orn.items, topStar: orn.topStar, total }), tree = orn.tree;
  // light: a projector, and a peach glow from the doorway
  const key = new THREE.SpotLight(0xffebda, 4.6, 0, .42, .6, 0); key.castShadow = true; key.shadow.mapSize.setScalar(Q.lite ? 1024 : 2048); key.shadow.camera.near = 5; key.shadow.camera.far = 26; key.shadow.bias = -.0006; key.shadow.normalBias = .02; key.shadow.radius = 4; scene.add(key, key.target);
  const side = new THREE.DirectionalLight(0xffb48c, .7); side.position.set(-8, 4, 5); scene.add(side, new THREE.HemisphereLight(0xffeedd, 0x7a5840, .62));
  const walker = new THREE.PointLight(0xffd9a0, 0, 9, 1.4); scene.add(walker);   // a lamp that walks around the tree and flashes on the edges

  // ---------- the form ----------
  const F = await buildFields({ scene, Q, lang, total }, { width: 2.7, shade: 0xecd2ac, buttonShade: 0x04382a, density: .86, glow: 0x1d6b43, text: '#0d3a25', textPower: 1, corner: .46, buttonWidth: 2.7, frame: false, welcome: false, shown: (s) => (s.t > OPEN[2] && s.t < CLOSE + .31 ? 1 : 0) });
  // the fields do not fade: they open in one piece once the rim is drawn, the text appears after that, and at the end they close like a lid
  const opened = (i, t) => ease(OPEN[i], OPEN[i] + .3, t), written = (i, t) => ease(OPEN[i] + .22, OPEN[i] + .44, t), folded = (t) => Math.max(.001, 1 - ease(CLOSE, CLOSE + .3, t));
  const parts = [F.username, F.password, F.buttonG].map((g) => ({ g, b: g.children[0].children })), baseUpdate = F.update;
  F.update = (s) => { baseUpdate(s); parts.forEach(({ g, b }, i) => { b[0].visible = opened(i, s.t) > .02; b[0].scale.y = Math.max(.001, opened(i, s.t)); b[1].material.opacity = written(i, s.t); g.scale.y = folded(s.t); }); };
  const FP = V3(0, 2.45, 1.0); F.group.position.copy(FP); scene.add(F.group); F.group.traverse((m) => { m.receiveShadow = false; });
  const dust = snowfall(Q.lite ? 90 : 170, { box: [9, 8, 6], size: .02, speed: 1, sway: .5, tint: 0xffe2bc, power: .4, seed: 4 }); dust.position.set(0, 0, 4); scene.add(dust);
  const flash = glowSprite(0xffb648, 1, 1); scene.add(flash);
  const halo = new THREE.Mesh(new THREE.RingGeometry(.93, 1, 80), new THREE.MeshBasicMaterial({ color: 0xffc060, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); scene.add(halo);

  // thin golden rims, the dividers and the emerald plate of the button
  const RG = new THREE.Group(); RG.position.copy(FP); scene.add(RG);
  const rimM = new THREE.MeshPhysicalMaterial({ color: 0xf0b860, metalness: 1, roughness: .16, envMapIntensity: 1.7, transparent: true });
  const ROWS = [[1.2, 2.74, .96], [0, 2.74, .96], [-1.2, 2.74, .9]], DRAW = [[2.45, .85], [2.25, .85], [2.05, .85]];   // [y, width, height] and [start, duration]
  const rims = ROWS.map(([y, w, h], i) => { const o = goldenRim(w, h, i < 2 ? .021 : .026, rimM); o.m.castShadow = false; o.m.position.y = y; RG.add(o.m); return o; }), tips = ROWS.map(() => { const g = glowSprite(0xffc46a, 1, 1); scene.add(g); return g; });
  const dividerM = new THREE.MeshBasicMaterial({ color: 0xc08a3a, transparent: true, depthWrite: false }); for (const y of [1.2, 0]) { const a = new THREE.Mesh(new THREE.PlaneGeometry(.012, .5), dividerM); a.position.set(.02 - 1.25 + 322 / 857, y, .05); a.renderOrder = 3; RG.add(a); }
  F.buttonG.traverse((m) => { if (m.material?.emissiveIntensity && m.material.emissive.getHex() === 0xffd9a0) m.material.emissive.setHex(0x3a2a14); });
  const face = F.buttonG.children[0].children[0]; face.material.colorWrite = false; face.material.depthWrite = false;
  const capsuleShape = (w, h) => { const r = h / 2, s = new THREE.Shape(); s.absarc(w / 2 - r, 0, r, -Math.PI / 2, Math.PI / 2); s.absarc(r - w / 2, 0, r, Math.PI / 2, Math.PI * 1.5); return s; };
  const plate = new THREE.Mesh(new THREE.ExtrudeGeometry(capsuleShape(2.7, .86), { depth: .05, bevelEnabled: true, bevelSize: .02, bevelThickness: .02, bevelSegments: 4, curveSegments: 40 }), new THREE.MeshPhysicalMaterial({ color: 0x02381f, roughness: .24, clearcoat: 1, clearcoatRoughness: .12, envMapIntensity: .7, transparent: true })); plate.position.set(0, -1.2, -.09); RG.add(plate);
  // soft shadow of the form on the wall
  const formShadow = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 5), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uK: { value: 0 } }, vertexShader: 'varying vec2 v; void main(){ v=position.xy; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: 'varying vec2 v; uniform float uK; float p(float y,float h){ vec2 q=vec2(max(abs(v.x)-1.37+h,0.),v.y-y); return smoothstep(.17,-.2,length(q)-h); } void main(){ float k=max(max(p(1.2,.48),p(0.,.48)),p(-1.2,.45)); gl_FragColor=vec4(.07,.06,.04,k*uK*.74); }' })); scene.add(formShadow);

  // the welcome text on an emerald plate, always in front of the ornaments
  const welcome = flatText(lang === 'uz' ? 'Xush kelibsiz!' : 'Welcome!', { height: .62, width: 2.95, tint: 0xfff0d2, power: 1.25, shadow: 'rgba(0,20,10,.6)' }); welcome.renderOrder = 9; Object.assign(welcome.material, { transparent: true, depthFunc: THREE.AlwaysDepth, depthWrite: true, alphaTest: .02 }); scene.add(welcome);
  [[3.56, .92, 0xffc866], [3.5, .86, 0x04452f]].forEach(([w, h, color], i) => { const a = new THREE.Mesh(new THREE.ShapeGeometry(capsuleShape(w, h), 40), new THREE.MeshBasicMaterial({ color, transparent: true, depthFunc: THREE.AlwaysDepth, depthWrite: true })); a.renderOrder = 7 + i; a.position.z = -.02 + i * .01; welcome.add(a); });

  // ---------- layout for this screen shape: wide goes from 0 (phone) to 1 (landscape) ----------
  let wide = 0, px = 900, tanY = .345, treeX = 0, trail = null, strands = []; const near = V3(), kp = V3(), v = V3();
  function resize(o) {
    const asp = o.w / o.h; wide = ease(.75, 1.5, asp); px = o.px; room.resize(px * asp, px); const land = wide > .5;
    tanY = Math.max(.23 / asp, .345); treeX = lerp(-.1, -2.5, wide);
    orn.arrange({ wide, form: FP, treeX, height: lerp(4.15, 4.5, wide), radius: lerp(1.5, 1.72, wide), eye: { y: 3.9, z: 10.7 },
      cloud: land ? [-4.9, .6, 1.3, 6.1] : [-1.95, 1.95, 1.0, 6.45], starCloud: land ? [-1.9, 4.7] : [-1.05, 5.0],
      penalty: land ? (u, y) => Math.max(0, u + .2) * .5 + Math.max(0, 2.6 - y) * .12 : (u, y) => (y < 5.5 ? 2.2 * ease(-.75, -.1, u + Math.max(0, y - 3.4) * -.16) + (y < 1.6 ? .1 : 0) : 0),   // keeps the pieces off the shadow
      starForm: land ? [-2.35, 1.35, .9, .36] : [-.85, 2.2, .75, .32],   // x, y, z, size
      slots: land ? [['green', 0, -1.85, 2.0, .7, 1.15, 0], ['golden', 2, -2.05, .35, .9, 1.15, 0], ['shard', 1, -2.75, -.35, .6, 1, 1.2], ['box', 0, -2.4, -1.45, .5, 1.1, .1], ['golden', 4, 2.05, 1.75, .8, 1.1, 0], ['shard2', 1, 2.7, 1.0, .5, 1.1, 1.9], ['green', 3, 2.1, .1, .9, 1.1, 0], ['star', 1, 2.75, -.6, .7, 1, .2], ['box', 3, 2.3, -1.6, .5, 1.1, -.1]]
        : [['green', 0, -.22, 2.35, .5, 1.05, 0], ['shard', 1, .42, 2.3, .8, .9, 1.25], ['golden', 2, 1.0, 2.2, .7, 1.1, 0], ['box', 0, -.95, -2.12, .7, .95, .08], ['shard2', 1, -.25, -2.2, .9, .9, 1.9], ['green', 3, .42, -2.08, .7, 1.1, 0], ['star', 1, 1.05, -2.12, .8, .95, .15]] });   // kind, number, x, y, z, scale, turn
    room.middle.visible = land;
    const shadowX = lerp(.78, 2.9, wide), shadowSize = lerp(5.7, 6.5, wide);
    room.U.uTree.value.set(shadowX, shadowSize * .465, shadowSize, 0); room.U.uYear.value.set(lerp(.2, 3.0, wide), lerp(6.05, 2.55, wide), lerp(4.6, 6.7, wide), 0); room.FU.uTrail.value.set(treeX + .8, treeX, 2.0, 0);
    room.left.position.x = lerp(-1.05, -2.9, wide); room.right.position.x = lerp(3.4, 7.4, wide);
    key.position.set(lerp(-3.6, -8.5, wide), lerp(10.2, 8.2, wide), 11); key.target.position.set(lerp(.1, .3, wide), lerp(3.6, 3, wide), 0); key.angle = lerp(.44, .5, wide);
    if (trail) { scene.remove(trail.m); trail.m.geometry.dispose(); }
    const X0 = lerp(-2.3, -5.2, wide); trail = floorTrail([V3(X0, .02, .5), V3(X0 * .55, .02, 1.5), V3(.2, .02, 1.55), V3(lerp(1.35, 2.4, wide), .02, .95), V3(.9, .02, .5), V3(0, .02, .95)], lerp(.3, .4, wide)); scene.add(trail.m);
    strands.forEach((a) => { scene.remove(a.m); a.m.geometry.dispose(); }); strands = [lightStrand(spiralUp, .036), lightStrand(spiralDown, .036)]; strands.forEach((a) => scene.add(a.m));
  }
  const spiralUp = (u, o) => { const a = u * 16, R = tree.radius * (1.3 - 1.15 * u) + .15; return o.set(tree.x + Math.sin(a) * R, lerp(.1, tree.height * 1.04, u), tree.z + Math.cos(a) * R); };
  const spiralDown = (u, o) => { const a = 2 + u * 11, R = tree.radius * lerp(.2, 1.35, u) + .2; return o.set(tree.x + Math.sin(a) * R, lerp(tree.height * .98, .3, u), tree.z + Math.cos(a) * R); };
  const trailHead = (t) => ease(1.0, 2.05, t);
  // where the head of the sparks is: along the floor, along the rims, around the tree, over the year
  function path(t, o) {
    if (t > 1.0 && t < 2.05) { trail.c.getPointAt(trailHead(t), o); o.y += .06; return 1; }
    if (t >= 2.05 && t < 3.55) { const i = t % .06 < .02 ? 2 : t % .06 < .04 ? 1 : 0, p = (t - DRAW[i][0]) / DRAW[i][1]; if (p <= 0 || p >= 1) return 0; capsulePoint(ease(0, 1, p), ROWS[i][1], ROWS[i][2], o); o.add(FP); o.y += ROWS[i][0]; return .7; }
    if (t > 8.5 && t < 11.7) { const u = (t - 8.5) / 3.2; spiralUp(u, o); return ease(0, .06, u); }
    if (t > 11.7 && t < 13.2) { const u = (t - 11.7) / 1.5, y = room.U.uYear.value; o.set(y.x + (u - .5) * y.z * .9, y.y - y.z * lerp(.29, .23, u) + .1, .35); return ease(0, .1, u) * ease(1, .9, u) * .8; }
    if (t > 13.2 && t < 16.6) { const u = (t - 13.2) / 3.4; spiralDown(u, o); return ease(0, .1, u) * ease(1, .85, u) * .7; }
    return 0;
  }

  return {
    form: F, resize,
    drawMirror(renderer, cam) { room.drawMirror(renderer, cam, [orn.threads, orn.starThread, sparks.points, glints.points, halo, trail.m]); },
    focus(t) { if (t > 8.6 && t < 12) return near.copy(FP).lerp(welcome.position, ease(8.6, 9.2, t)).lerp(v.set(tree.x, 2, tree.z + .6), ease(10.7, 11.6, t)); return t > 2.6 && t < 8.6 ? FP : near.set(tree.x, 2, t < 2.6 || t > 17 ? 2.2 : tree.z + .6); },
    update(s) {
      const t = s.t, U = room.U;
      const year = ease(11.0, 12.5, t), yearK = ease(11.0, 11.4, t) * (1 - ease(lerp(15.25, 15.7, wide), lerp(16.0, 16.7, wide), t)), breath = 1 + .05 * s.wave(4, 1);
      // the shadow of the tree: scattered, then sharp; faint behind the form; soft behind the tree of ornaments
      const back = ease(lerp(16.05, 15.9, wide), lerp(17.6, 17.35, wide), t), born = t >= 5 ? back * .62 : lerp(.62, 1, ease(0, 1.4, t)), behind = ease(2.0, 3.4, t) * (1 - ease(8.8, 10.2, t)), loose = t >= 5 ? back : 1 - ease(0, 1.4, t), real = ease(lerp(8.3, 9.0, wide), lerp(9.1, 10.8, wide), t) * (1 - ease(16.1, 17.2, t));
      const treeK = t < 5 ? lerp(born, 0, behind) : Math.max(lerp(.72, 0, wide) * real, born);
      U.uState.value.set(treeK * .97, year, yearK * .97, loose * .16); U.uPen.value = (.065 + behind * .08 * (1 - real * (1 - wide)) + real * .07 + loose * .16) * breath; U.uScatter.value = loose * .12;
      U.uBand.value.set(treeX - .3, U.uYear.value.x - 2.4, .42, wide > .5 ? 1 : 0); room.FU.uTrail.value.w = yearK;
      // on wide screens the wall must not stay bare: shadows of hanging ornaments get stronger before and after 2027
      U.uHanging.value.set(wide * keys(t, [[0, .34], [1.2, .20], [3.2, 0], [8.3, 0], [9.1, .7], [10.9, .7], [12.0, 0], [15.6, 0], [16.4, .7], [17.2, .5], [TOTAL, .34]]), s.wave(2) * .07, s.wave(3, 1.3) * .06, s.wave(2, 2.6) * .08);
      U.uPool.value.set(lerp(lerp(.55, 1.0, wide), 0, behind), lerp(2.95, 2.6, behind) + lerp(1.3, .2, wide) * yearK, lerp(2.75, 4.35, wide) + lerp(1.5, 2.1, wide) * yearK, .38);
      U.uReal.value = t < 5 ? lerp(.14, .5, ease(2.6, 3.6, t)) : lerp(.5, .14, ease(16, 17.6, t));
      const turn = -.22 * Math.cos((t - 11.5) / 4.6 * Math.PI) * ease(8, 9, t); orn.update(s, turn);
      F.update(s); dust.update(s); const pp = px * .9 / Math.max(.3, tanY) * .55; sparks.update(t, path, pp); glints.update(t, pp);
      strands[0].update((t - 8.5) / 3.2, (t < 12.5 ? 1 : 0) * ease(12.5, 11.7, t)); strands[1].update((t - 13.2) / 3.4, ease(17.4, 16.6, t));
      const wa = (t - 11) * 2.1; walker.intensity = 26 * ease(10.8, 11.8, t) * ease(17, 16, t); walker.position.set(tree.x + Math.sin(wa) * 2.3, 2.3 + 1.5 * Math.sin(wa * .63), tree.z + 1.6 + Math.cos(wa) * 1.1);
      // the golden parts of the form
      const fold = folded(t), there = t < CLOSE + .31 ? 1 : 0, shade = ease(2.9, 3.6, t) * ease(CLOSE + .3, CLOSE, t), bz = F.buttonG.children[0].position.z; rimM.opacity = there; dividerM.opacity = written(0, t) * there; RG.children.forEach((m) => { m.scale.y = fold; }); plate.scale.y = Math.max(.001, opened(2, t) * fold); plate.visible = t > OPEN[2] && there > 0; RG.visible = t > 1.9 && there > 0;
      rims.forEach((h, i) => { const p = ease(0, 1, (t - DRAW[i][0]) / DRAW[i][1]); h.draw(t > 5 ? 1 : p); const g = tips[i]; g.visible = p > 0 && p < 1; if (g.visible) { capsulePoint(p, h.w, h.h, v); g.position.set(FP.x + v.x, FP.y + ROWS[i][0] + v.y, FP.z + .05); g.scale.setScalar(.55 * Math.sin(Math.PI * p) + .25); } });
      rims[2].m.position.z = bz; plate.position.z = -.09 + bz;
      formShadow.material.uniforms.uK.value = shade; formShadow.visible = shade > 0; formShadow.position.set(FP.x + .42, FP.y - .3, .03);
      trail.update(trailHead(t) * 1.001, ease(1.0, 1.15, t) * (1 - ease(2.7, 3.9, t)) * (t < 5 ? 1 : 0));
      const wk = ease(8.82, 9.12, t) * (1 - ease(10.75, 11.05, t)); welcome.visible = wk > 0; welcome.position.set(lerp(0, 2.3, wide), lerp(lerp(4.1, 5.75, ease(8.6, 10.6, t)), 3.1, wide), 2); welcome.scale.setScalar((.92 + .08 * wk) * lerp(.85, 1, wide)); welcome.scale.y *= Math.max(.001, wk);
      // flashes: the head of the trail, the pressed button, the star landing on the tree
      const f1 = Math.exp(-(((t - PRESS - .05) / .16) ** 2)), f2 = Math.exp(-(((t - MOVES.BC[1]) / .2) ** 2)), f3 = t > 1 && t < 2.15 ? 1 : 0;
      if (f3) { trail.c.getPointAt(Math.min(1, trailHead(t)), flash.position); flash.position.y += .08; } else { flash.position.copy(f1 > f2 ? near.set(FP.x, FP.y - 1.2, FP.z + .3) : orn.topStar.position); flash.position.z += .25; }
      flash.scale.setScalar(Math.max(.001, f3 * .8 + f1 * .8 + f2 * 2 + (t > 11.4 && t < 16.3 ? .5 + .1 * s.wave(9) : 0)));
      const h = (t - PRESS) / .9; halo.visible = h > 0 && h < 1; if (halo.visible) { halo.position.set(FP.x, FP.y - 1.2, FP.z + .2); halo.scale.setScalar(.3 + 2.1 * Math.sqrt(h)); halo.material.opacity = (1 - h) * (1 - h) * .55; }
      // camera: a slow arc
      const z = keys(t, [[0, 10.7], [1.5, 10.5], [3.7, 8.3], [8.3, 8.1], [11.2, 11.5], [16.2, 12.0], [TOTAL, 10.7]]), y = keys(t, [[0, 3.9], [1.5, 3.85], [3.7, 2.6], [8.3, 2.55], [11.2, 3.7], [16.2, 4.1], [TOTAL, 3.9]]), ly = keys(t, [[0, 2.95], [1.5, 2.95], [3.7, 2.42], [8.3, 2.42], [11.2, lerp(3.5, 2.65, wide)], [16.2, lerp(3.6, 2.7, wide)], [TOTAL, 2.95]]), ay = keys(t, [[0, .035], [1.5, .01], [3.7, -.02], [8.3, .03], [11.2, -.13], [16.2, .15], [TOTAL, .035]]);
      const lx = lerp(0, .1, wide); kp.set(lx + Math.sin(ay) * z, y, Math.cos(ay) * z); camera.position.copy(kp); camera.lookAt(lx, ly, 0);
    },
  };
}

await runScene({
  total: TOTAL, heavy: 14.2, warmup: [5.4, 13.5, 14.2], background: 0x2a1a10, exposure: .74, environment: ENVIRONMENT, shadow: 'always',
  cam: { halfw: 2.3, dist: 10, mintg: .345, near: .3, far: 60, parallax: [.3, .16] },
  bloom: [.13, .4, 3], dof: { power: .7, max: .006 }, grade: { vignette: .34, contrast: .2, saturation: 1.08, grain: .02, aberration: .006 },
  form: { wait: WAIT, ready: WAIT - 1.7 }, build,
});
