// A song made of sand: record grooves, sand raised by the sound, and a ring bent from the A-B passage
import * as THREE from 'three';
import { runScene, attachPanel } from '../shared/engine.js';
import { ease, lerp, keys } from '../shared/utils.js';
import { sky, buildGround, buildSlab, environment } from './scenery.js';
import { buildDisk, grooveRadius } from './record.js';
import { buildNeedle, needleAngle } from './needle.js';
import { buildSand, buildGrains, buildGlows } from './sand.js';
import { buildPillar } from './pillar.js';
import { buildRibbon } from './ribbon.js';
import { putCamera } from './camera.js';
import { buildState, levelAt, TOTAL, START_P } from './state.js';
import { buildSound } from './sound.js';
import { buildInterface } from './interface.js';

const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, C = (r, g, b) => new THREE.Color(r, g, b), PI2 = Math.PI * 2, RAD = Math.PI / 180, mod = (a) => ((a % PI2) + PI2) % PI2;
const TONE = {                       // label and sand of each album
  desert: [C(.92, .16, .035), C(.128, .030, .034), C(.30, .080, .062), C(1, .46, .20)],
  valley: [C(.03, .30, .25), C(.045, .15, .125), C(.22, .33, .14), C(1, .74, .28)],
  night: [C(.13, .085, .52), C(.10, .040, .24), C(.33, .12, .40), C(1, .58, .72)],
};
const IZ = 22;                       // pieces of soft glow around the golden groove lying on the record
const ARC_M = 255 * RAD, arcWide = (L) => 150 * L / (L + 11.43) * RAD;      // 10 s = 70 degrees; a long passage still fits on the record
// record rotation: a whole number of turns in one loop
const FAST = PI2 * 16 / 30.15, fast = (v) => ease(4.3, 5.6, v) * (1 - ease(34.5, 35.7, v)), integral = (a, b, x) => { const u = Math.min(1, Math.max(0, (x - a) / (b - a))); return (b - a) * (u ** 3 - u ** 4 / 2) + Math.max(0, x - b); };
const turnOf = (v) => FAST * (integral(4.3, 5.6, v) - integral(34.5, 35.7, v));
// light direction and focus distance for each phase
const AZ = [[0, -90], [4, -90], [6.4, -52], [9, -52], [11.6, -128], [20, -128], [23.4, -140], [27.6, -140], [31, -92], [36, -90]], EL = [[0, .46], [4, .46], [6.4, .34], [20, .34], [23.4, .40], [27.6, .40], [31, .34], [36, .46]];
const FOCAL = [[0, 6.2], [4, 5.8], [6.4, 1.9], [9, 1.9], [11.6, 1.75], [14.6, 1.75], [17.2, 2.7], [20, 2.7], [23.6, 4.4], [27.8, 4.2], [31.2, 3.1], [34, 3.0], [36, 6.2]];

await runScene({
  total: TOTAL, cover: 25.6, background: 0x2a1018, environment, exposure: 1.0,
  cam: { halfw: 3.55, dist: 10, mintg: .37, near: .08, far: 700, parallax: calm ? false : [.16, .08] },
  bloom: [.30, .55, 1.25], dof: { power: .34, max: .0085 }, color: { vignette: .26, contrast: .30, saturation: 1.0, grain: .014, aberration: .004 }, warmup: [2, 13, 25, 32],
  async build({ scene, camera, Q, lang }) {
    let UI = null, H = null;
    const sound = buildSound({ frugal: !!Q.low, message: (x) => {
      if (x === 'error') { H.playback = false; UI.say(UI.M.error); }
      if (x === 'ended') { H.playback = false; H.p = 0; H.startPassage(0); UI.say(UI.M.ended); }
    } });
    H = buildState(sound, calm); H.onIdle = () => { sound.setLoop(false, 0, 0); sound.prepare('desert', START_P); }; UI = buildInterface({ lang, H, sound }); attachPanel({ center: UI.center });

    const day = new THREE.DirectionalLight(0xffb884, 3.1); day.castShadow = true; day.shadow.mapSize.setScalar(Q.shadow); day.shadow.bias = -.0004; day.shadow.normalBias = .018; day.shadow.radius = 3;
    Object.assign(day.shadow.camera, { left: -5.6, right: 5.6, top: 4.6, bottom: -4.6, near: 1, far: 34 });
    const back = new THREE.DirectionalLight(0xff9a78, .8); scene.add(day, day.target, back, back.target, new THREE.HemisphereLight(0xb98fa6, 0x3a2024, .55));
    const nA = new THREE.PointLight(0xff9a30, 0, 3.2, 1.7), nB = nA.clone(), nC = new THREE.PointLight(0xff8a28, 0, 6, 1.6); scene.add(nA, nB, nC);
    const os = sky(), disk = buildDisk(Q), needle = buildNeedle(Q), sand = buildSand(Q), grain = buildGrains(Q, TOTAL), uA = buildPillar(), uB = buildPillar(), ribbon = buildRibbon(), ray = buildGlows(9 + IZ);
    scene.add(os, buildGround(Q), buildSlab(Q), disk, needle, sand, grain, uA, uB, ribbon, ray);

    const jA = new THREE.Vector3(), jB = new THREE.Vector3(), tipOf = new THREE.Vector3(), tmp = new THREE.Vector3(), color = TONE.desert.map((c) => c.clone()), Y = { aA: 0, span: 1, rA: 2, rB: 2, ground: (a, r) => sand.gauge(a, r) }, U = disk.U;
    let upright = 0, spin = 0, tz = null, focal = 5;
    const sandMost = () => { let m = 0; for (let a = 3.4; a < 5.4; a += .05) for (const r of [2.0, 2.2, 2.4, 2.6]) m = Math.max(m, sand.gauge(a, r)); return m; };
    window.__page = () => ({ v: H.v, manual: H.manual, phase: H.phase, p: H.p, A: H.A, B: H.B, looped: H.looped, wasOpened: H.wasOpened, playback: H.playback, isPlaying: !!H.isPlaying, albumName: H.albumName, loudness: H.loudness, X: { ...H.X },
      waiting: sound.waiting, ready: sound.isReady(H.albumName, H.p), level: sound.levelAt(), envelope: levelAt(H.albumName, H.p), sand: sandMost(), ctx: sound.ctx?.state ?? null, pillars: [jA.toArray(), jB.toArray()] });
    window.__diskPlace = (p) => { const r = grooveRadius(p), a = 95 * RAD; tmp.set(Math.cos(a) * r, .001, Math.sin(a) * r).project(camera); return [(tmp.x + 1) / 2 * innerWidth, (1 - tmp.y) / 2 * innerHeight]; };
    setTimeout(() => { if (!sound.ctx && H.albumName === 'desert') sound.prepare('desert', H.manual ? H.p : START_P); }, 800);      // the starting place is computed in advance, sound comes only after a press

    return {
      update(s) {
        H.update(s); const X = H.X, v = H.v; s.clockQ = H.manual ? H.clockQ : v;
        // pillars and passage: when the length changes, so does the distance between them
        const L = Math.max(.5, H.tB - H.tA), sp = arcWide(L) * (1 + .24 * ease(0, 1, X.ring)), rA = grooveRadius(H.tA), rB = grooveRadius(H.tB), aA = ARC_M + sp / 2, aB = aA - sp, a1 = lerp(ARC_M + arcWide(10) / 2, aA, ease(.1, 1, X.b));
        Object.assign(Y, { span: sp, aA, rA, rB }); jA.set(Math.cos(a1) * rA, 0, Math.sin(a1) * rA); jB.set(Math.cos(aB) * rB, 0, Math.sin(aB) * rB); jA.turn = Math.PI / 2 - a1; jB.turn = Math.PI / 2 - aB;
        const e = s.live ? 1 - Math.exp(-H.dt * 2.6) : 1; TONE[H.albumName].forEach((c, i) => color[i].lerp(c, e));
        U.uLit.value.copy(color[0]); sand.U.uQ1.value.copy(color[1]); sand.U.uQ2.value.copy(color[2]); sand.U.uQ3.value.copy(color[3]); grain.U.uQ.value.copy(color[2]); grain.U.uO.value.copy(color[3]);
        putCamera(camera, v, upright, s, calm, Math.max(0, aA - ARC_M - arcWide(10) / 2) * ease(.1, 1, X.b), innerHeight < 500 && innerWidth > innerHeight ? 1 : innerWidth < 760 && innerHeight < 700 ? 2.2 : 0); const az = keys(v, AZ) * RAD;
        day.position.set(Math.cos(az) * 15, 15 * keys(v, EL), Math.sin(az) * 15); back.position.set(-Math.cos(az) * 6 + 3, 5, -Math.sin(az) * 6);
        const rp = grooveRadius(H.p), aN = needleAngle(rp); sand.update(H, s, jA, jB, { aB, uz: mod(aB - aN), rB, rN: rp }); jA.y = Math.max(0, sand.gauge(a1, rA)); jB.y = Math.max(0, sand.gauge(aB, rB));
        const tremble = s.clock * PI2 / TOTAL * 14, lA = uA.update(jA, X.a, tremble), lB = uB.update(jB, X.b, tremble + 1);

        // the needle is always in the groove of the current second
        tipOf.copy(needle.update(rp, ease(.52, 1, X.needle), 1 - ease(0, .58, X.needle))); const touch = ease(.93, 1, X.needle), gate = H.isPlaying ? levelAt(H.albumName, H.p) * (H.manual ? H.loudness * 1.2 : 1) : 0;
        if (s.live) { tz = H.manual ? lerp(tz ?? fast(v), H.isPlaying ? 1 : 0, 1 - Math.exp(-H.dt * 2.2)) : fast(v); spin += FAST * tz * H.dt; } else { tz = fast(v); spin = turnOf(v); }
        const nr = ease(0, 1, X.ray), resolve = ease(0, .5, X.ring); U.uSpin.value = spin % PI2; U.uSpeed.value = tz; U.uQ1.value.set(Math.cos(az), .28, Math.sin(az)).normalize();
        U.uArc.value.set(mod(aA), sp, nr * (1 - resolve), 0); U.uYr.value.set(rA, rB, rp, 0); U.uIz.value.set(mod(aB), mod(aB - aN), ease(0, 1, X.trail), 0);
        const f = X.ray > .3 && H.p >= H.tA && H.p <= H.tB ? (H.p - H.tA) / L : -1; ribbon.update(Y, X, f, gate, jA, jB);

        // glows
        ray.lay(0, uA.eye, .42, .42 * lA); ray.lay(1, uB.eye, .42, .42 * lB); ray.lay(2, tmp.copy(tipOf).setY(.03), .5 + .25 * gate, touch * (.12 + .50 * gate + .75 * X.trail), 1, .5 + X.trail);
        if (f >= 0 && X.ray > .5) ray.lay(3, ribbon.point(f, tmp), .55 + .2 * gate, .75 * ease(.5, 1, X.ray), 1, .6); else ray.lay(3, tipOf, .1, 0);
        for (let i = 0; i < 5; i++) {      // the light that jumps from B to A: along an arc in front of the ring
          const u = (H.jumpTime - i * .035) / .55, k = X.ray > .5 && u > 0 && u < 1 ? Math.sin(Math.PI * u) ** .5 : 0; tmp.lerpVectors(jB, jA, ease(0, 1, u)); tmp.y += .08 + 4 * u * (1 - u) * (.45 + .5 * X.ring); ray.lay(4 + i, tmp, .42 - i * .05, k * (.85 - i * .14));
        }
        for (let i = 0; i < IZ; i++) { const u = (i + .5) / IZ, k = X.ray > .01 && resolve < 1 ? ease(u - .05, u + .05, nr) * (1 - resolve) : 0; if (k > 0) ribbon.point(u, tmp); ray.lay(9 + i, tmp, .52, .115 * k, 0); }
        ray.finish(s.px); grain.update(H, s, sand, jA, jB); os.update(s);
        nA.position.copy(uA.eye).y -= .08; nB.position.copy(uB.eye).y -= .08; nA.intensity = 1.1 * lA; nB.intensity = 1.1 * lB;
        if (X.ring > .001) { nC.position.copy(ribbon.center).setY(.55); nC.intensity = 3.9 * resolve; } else { const yq = nr * (1 - X.trail); nC.position.copy(tipOf).setY(.16); if (yq > 0) nC.position.lerp(ribbon.point(.5, tmp).setY(tmp.y + .22), yq); nC.intensity = lerp(touch * (.15 + .35 * gate + X.trail), 1.5, yq); }
        focal = keys(v, FOCAL) * lerp(1, 1.22, upright); UI.update(H);
      },
      focus: () => focal,
      resize({ pane }) { upright = 1 - ease(.7, 1.75, pane); UI.resize(); },
      press(b) {                          // pressing a groove on the record moves the needle to that second
        const { origin: o, direction: d } = b.ray; if (Math.abs(d.y) < 1e-3) return false; const t = -o.y / d.y, r = Math.hypot(o.x + d.x * t, o.z + d.z * t);
        if (t <= 0 || r < grooveRadius(160) || r > grooveRadius(0)) return false; UI.Z.seek((2.78 - r) / .9 * 160); return true;
      },
    };
  },
});
