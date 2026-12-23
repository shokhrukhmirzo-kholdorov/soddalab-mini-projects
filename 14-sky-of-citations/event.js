// Everything that moves: cards, the sky, threads, the selected sheet, the seal, the quill, the book
import * as THREE from 'three';
import { ease, lerp } from '../shared/utils.js';
import { WORKS, COUNT, citation, constellation } from './data.js';
import { RATIO, buildAtlas, LargeSheet, Map } from './drawing.js';
import { SHEET_H, SHEET_W, PLATE, Sheets, Columns, sheetGeo, largeMat, studs } from './sheets.js';
import { Threads } from './threads.js';
import { Seal, sealGeo, sealMat, SEAL_COLOR, buildQuill } from './seal.js';
import { Book, BOOK_W, BOOK_H, COVER_T, PAGES_T } from './book.js';
import { COLS, ROWS, CAM, CENTER, BIG_K, slotOf, lineup, sky } from './placement.js';

const V = THREE.Vector3, Qt = THREE.Quaternion, TAU = Math.PI * 2, LIE = -Math.PI / 2;
const MAX_SHEETS = 125, SEAL_SPOT = [.02, -.235];   // the most sheets in the sky; the place of the seal on a sheet (as a share of the sheet height)
const BOOK_SPOT = new V(0, 1.92, .1), BOOK_TURN = new THREE.Euler(-.38, .20, 0, 'YXZ'), AWAY_SPOT = new V(6.2, -.80, -10), AWAY_TURN = new THREE.Euler(LIE, .5, 0, 'YXZ');   // the book: in front of the viewer and on the desk in the hall

export async function stageObjects({ scene, camera, Q, B, lang, total, brass }) {
  const map = new Map(Q.low ? 768 : 1024), atlas = buildAtlas(WORKS.slice(0, COUNT), lang, COLS, ROWS, 2048);
  const cards = new Sheets(COUNT, atlas, COLS, ROWS), column = new Columns(WORKS.slice(0, COUNT).map((m) => citation(m.i))), brassT = new THREE.MeshStandardMaterial({ color: 0xe0a550, metalness: 1, roughness: .3, emissive: 0x5a3608 }), nodes = studs(COUNT + 2, brassT);
  // the atlas for the sky is smaller: 30 different sheets
  const osAtlas = buildAtlas(WORKS.slice(COUNT, COUNT + 30), lang, 6, 5, Q.low ? 1024 : 1536), skySheets = new Sheets(MAX_SHEETS, osAtlas, 6, 5, false, [5, 6]);
  skySheets.receiveShadow = false;
  const threads = new Threads(MAX_SHEETS); scene.add(cards, column, nodes, skySheets, threads);

  const t1 = new LargeSheet(1024), t2 = new LargeSheet(1024), kg = sheetGeo(24, 30), large = new THREE.Mesh(kg, largeMat(t1.tex, map.tex)), partner = new THREE.Mesh(kg, largeMat(t2.tex, null));
  for (const m of [large, partner]) { m.castShadow = m.receiveShadow = true; scene.add(m); }
  const seal = new Seal(map.tex); large.add(seal); const rA = new THREE.Color(), rB = new THREE.Color();
  const fine = new THREE.InstancedMesh(sealGeo(), sealMat(map.tex), COUNT); fine.material.userData.u.uXt.value = 0;
  fine.material.color.set(0xffffff); fine.frustumCulled = false; fine.castShadow = true; fine.count = 0;
  for (let i = 0; i < COUNT; i++) fine.setColorAt(i, rA); scene.add(fine);
  const quill = buildQuill(); scene.add(quill); const book = new Book(map.tex); scene.add(book);
  const ray = new THREE.PointLight(0xffa850, 0, 12, 1.5), sideRay = new THREE.PointLight(0xffc98a, 0, 6, 1.4); scene.add(ray, sideRay);

  const M = new THREE.Matrix4(), M2 = new THREE.Matrix4(), ONE = new V(1, 1, 1), E = new THREE.Euler(), p = new V(), turnQ = new Qt(), s = new V(), a = new V(), b = new V(), c = new V(), qk = new Qt(), qa = new Qt(), kp = new V(), kq = new Qt(), kn = new V(), kx = new V(), ky = new V(), yq = new Qt();
  const poses = Array.from({ length: COUNT }, () => ({ p: new V(), q: new Qt(), k: 1, n: 0 })), osP = Array.from({ length: MAX_SHEETS }, () => ({ p: new V(), k: 0, e: 0 })), hoverK = new Float32Array(COUNT), find = (x) => x < 0 ? large.position : osP[x].p;
  let sealK = 1 / BIG_K, O = null, ShownId = -1, hovered = -1;   // hovered: the card under the pointer
  const tag = [new V(), new V()]; let pairK = 0;

  function bookPlace(q, wave) {
    const come = ease(0, .30, q.binding), leave = ease(.42, 1, q.leave), e = come * (1 - leave), y = Math.sin(e * Math.PI) * 2.2;
    qa.setFromEuler(AWAY_TURN); qk.setFromEuler(BOOK_TURN); book.position.lerpVectors(AWAY_SPOT, BOOK_SPOT, e); book.position.y += y + wave(2) * .035 * e;
    book.quaternion.slerpQuaternions(qa, qk, e); book.scale.setScalar(lerp(.42, 1, e));
    const T = lerp(.09, PAGES_T, ease(.34, .74, q.binding)), open = 2.35 * ease(.12, .32, q.binding) * (1 - ease(.77, .93, q.binding));
    book.setPose(open, T, ease(.86, 1, q.binding) * (1 - ease(.0, .4, q.leave) * .0), ease(.80, .97, q.binding) * (1 - ease(.6, 1, q.leave) * .7));
    book.updateMatrixWorld(); book.matrixWorld.decompose(kp, kq, s); kx.set(1, 0, 0).applyQuaternion(kq); ky.set(0, 1, 0).applyQuaternion(kq);
    kn.set(0, 0, 1).applyQuaternion(kq);
  }
  const thick = (k) => lerp(.09, PAGES_T, ease(.34, .74, k));
  // the place of a sheet inside the book: on top of the pages at the moment it lands
  const inBook = (kk, out) => out.copy(kp).addScaledVector(kn, COVER_T + thick(kk) + .006).addScaledVector(kx, .0);
  function spiral(beginning, e, phase, out) {   // circles around the book and lands on the pages
    const y = 1 - e, r = Math.hypot(beginning.x - kp.x, beginning.z - kp.z), al = Math.atan2(beginning.z - kp.z, beginning.x - kp.x) + (1 - y * y) * (2.6 + phase * .35), rr = Math.min(r, 4.4) * y ** .8 + (r > 4.4 ? (r - 4.4) * y ** 3 : 0) + .0;
    return out.set(kp.x + Math.cos(al) * rr, lerp(beginning.y, kp.y, 1 - y ** 1.6) + Math.sin(e * Math.PI) * .55, kp.z + Math.sin(al) * rr + ease(.72, 1, e) * .0);
  }

  function update(S, q, mc) {
    const { wave, clock } = S, dt = 1 / 60, cycle = clock / total, F = B.active; bookPlace(q, wave);
    if (ShownId !== F) { ShownId = F; O = sky(F); map.lay(F); t1.lay(WORKS[F], lang); } t2.lay(WORKS[B.pairId], lang);
    markHovered(S);
    const raised = ease(0, 1, q.column) * (1 - ease(0, .25, q.sorting) + ease(.74, 1, q.sorting)) * (1 - ease(0, .16, q.binding)), lift = ease(0, .28, q.sorting), slide = ease(.22, .78, q.sorting), drop = ease(.72, 1, q.sorting), mapK = q.mapK, rise = ease(0, .62, mapK), fg = ease(0, 1, q.statusFilter);
    const oldPlace = [], newPlace = []; B.oldOrder.forEach((i, n) => { oldPlace[i] = n; }); B.newOrder.forEach((i, n) => { newPlace[i] = n; });

    // ---------- cards ----------
    let ms = 0; const frontH = Math.max(...B.newOrder.slice(18).map(citation)) * PLATE * raised;
    for (let i = 0; i < COUNT; i++) {
      const n = newPlace[i], u0 = slotOf(oldPlace[i]), u1 = slotOf(n), P = poses[i], open = ease(0, 1, q.open * 1.55 - n / COUNT * .55), H = citation(i) * PLATE * raised, x = lerp(u0[0], u1[0], slide), z = lerp(u0[1], u1[1], slide);
      column.lay(i, x, z, H * (open > .99 ? 1 : 0));
      const stackY = .012 + (COUNT - n) * .0085;
      P.p.set(lerp(0, x, open), lerp(stackY, .014 + H + (.22 + (n * 7 % COUNT) * .036) * (lift - drop), open) + Math.sin(open * Math.PI) * (.55 + (n % 6) * .07), lerp(.55, z, open));
      P.k = 1; P.n = 0;
      const jit = ((i * 37) % 11 - 5) * .012; let og = LIE + Math.sin(open * Math.PI) * .5, yaw = lerp(jit * 3, jit * .28, open), roll = 0;
      if (S.live && B.manual) hoverK[i] += ((hovered === i && mapK < .02 && q.binding === 0 ? 1 : 0) - hoverK[i]) * (1 - Math.exp(-dt * 12)); else { const t = B.v, qa1 = 2.7 + n * .045; hoverK[i] = t > 2.6 && t < 4.6 ? Math.exp(-(((t - qa1) / .16) ** 2)) : 0; }   // in the demo a light runs along the rows of the table
      P.p.y += hoverK[i] * .13; P.n += hoverK[i] * .5;
      const f = B.filterK[i] * (i === F ? 1 : 1 - ease(0, .3, mapK)); if (f > 0) {
        const [fx, fy, fz, fo, fk] = lineup(...B.spot[i], x, z, H, frontH), e = ease(.18, 1, f), ey = ease(0, .7, f);
        P.p.set(lerp(P.p.x, fx, e), lerp(P.p.y, fy + wave(2, i) * .03, ey) + Math.sin(ey * Math.PI) * .5, lerp(P.p.z, fz, e));
        og = lerp(og, fo, ease(.1, .85, f)); yaw = lerp(yaw, 0, e); P.k = lerp(1, fk, e); P.n += e * .9;
      }
      P.q.setFromEuler(E.set(og, yaw, roll, 'YXZ'));
      let shine = lerp(1, .30, fg * (1 - ease(0, .5, f))); shine = lerp(shine, 1, ease(0, .2, q.binding)); P.shine = shine;
      if (q.binding > 0) {   // into the book, one after another
        const k0 = .10 + (n / COUNT) * .22, k1 = k0 + .30, e = ease(k0, k1, q.binding); a.copy(P.p); spiral(a, e, i % 3, P.p); inBook(k1, b);
        P.p.lerp(b, ease(.70, 1, e)); P.q.slerp(kq, ease(.45, .95, e)); P.k = lerp(P.k, 2.5, ease(.5, 1, e)); P.n *= 1 - e;
        P.n += .12 * Math.sin(e * Math.PI);
        if (q.leave > 0) {   // from beside the book to the stack on the desk
          const g0 = .02 + (COUNT - n) / COUNT * .24, g = ease(g0, g0 + .34, q.leave), y = 1 - g; a.copy(kp).addScaledVector(kn, COVER_T + PAGES_T / 2);
          b.copy(a).addScaledVector(kx, 3.1); c.set(1.9, 1.5, 1.7);
          p.set(0, stackY, .55);
          P.p.set(0, 0, 0).addScaledVector(a, y ** 3).addScaledVector(b, 3 * y * y * g).addScaledVector(c, 3 * y * g * g).addScaledVector(p, g ** 3);
          P.q.setFromEuler(E.set(LIE, jit * 3, 0, 'YXZ')); P.q.slerp(kq, 1 - ease(.2, .9, g)); P.k = lerp(2.2, 1, ease(0, .35, g));
          P.n = .3 * Math.sin(g * Math.PI);
        }
      }
      const hidden = i === F && mapK > 0 && q.leave === 0, kk = hidden ? 1e-4 : P.k;
      M.compose(hidden ? p.set(0, -9, 0) : P.p, P.q, s.set(kk, kk, kk * (kk > 1.8 ? .1 : 1))); cards.lay(i, M, i, P.n, P.shine);
      nodes.setMatrixAt(i, M2.compose(a.set(0, SHEET_H * .43, .002).applyMatrix4(M), P.q, s.setScalar(kk * (P.k > 1.8 ? .3 : 1))));
      const mk = B.sealK[i] * (1 - ease(.04, .26, q.binding));
      if (mk > .01 && !hidden) { M2.makeTranslation(SEAL_SPOT[0], SEAL_SPOT[1] * SHEET_H, .002).scale(a.setScalar(ease(0, 1, mk) / BIG_K)); M2.premultiply(M); fine.setMatrixAt(ms, M2); fine.setColorAt(ms++, rA.set(SEAL_COLOR[B.sealStatus[i]])); }
    }
    fine.count = ms; if (ms) { fine.instanceMatrix.needsUpdate = fine.instanceColor.needsUpdate = true; }

    // ---------- the selected sheet and its partner ----------
    const ju = ease(0, 1, q.pair) * (1 - ease(0, .1, q.binding)), T0 = poses[F], settle = q.binding > 0 ? ease(.42, .72, q.binding) : 0; pairK = ju;
    large.visible = mapK > 0 && q.leave === 0;
    if (large.visible) {
      a.copy(T0.p); if (q.binding > 0) a.copy(CENTER); p.lerpVectors(a, b.set(CENTER.x - 1.32 * ju, CENTER.y + wave(2) * .05, CENTER.z + .2 * ju), rise);
      p.y += Math.sin(rise * Math.PI) * .5;
      turnQ.copy(T0.q).slerp(qa.setFromEuler(E.set(-.05 + wave(1, 1) * .02, .16 * ju + wave(1) * .03 * (1 - mc), 0, 'YXZ')), rise);
      let k = lerp(T0.k, BIG_K * lerp(1, .97, ju), rise);
      if (settle > 0) { inBook(.74, b); p.lerp(b, settle); p.y += Math.sin(settle * Math.PI) * .3; p.addScaledVector(kn, Math.sin(settle * Math.PI) * .6); turnQ.slerp(kq, ease(.1, .9, settle)); k = lerp(k, 2.52, settle); }
      const enlarge = 1 + .35 * mc; k *= enlarge; sealK = 1 / BIG_K / enlarge;
      large.position.copy(p); large.quaternion.copy(turnQ); large.scale.set(k, k, k * (1 - .94 * settle));
      const u = large.material.userData.u, xr = ease(.08, .22, q.seal) * (1 - ease(.90, 1, q.seal));
      u.uN.value = lerp(T0.n, .95, rise) * (1 - .93 * mc) * (1 - .8 * settle); u.uYo.value = lerp(T0.shine, 1, rise); u.uX.value = xr;
      u.uXt.value = ease(.10, .5, q.seal);
      large.updateMatrixWorld();
      nodes.setMatrixAt(COUNT, M2.compose(a.set(0, SHEET_H * .43, .002).applyMatrix4(large.matrixWorld), turnQ, s.setScalar(k * .8 * (1 - settle))));
    } else nodes.setMatrixAt(COUNT, M.makeTranslation(0, -9, 0));

    // ---------- sky ----------
    const { L, citingCount: nb } = O; let jn = -1; threads.visible = skySheets.visible = mapK > 0 && L.length > 0;
    for (let i = 0; i < MAX_SHEETS; i++) {
      const X = L[i], R = osP[i]; if (!X || mapK <= 0) { skySheets.lay(i, M.makeTranslation(0, -9, 0), 0, 0, 0); R.k = 0; threads.lay(i, null, 0); continue; }
      if (X.work === B.pairId && i < nb) jn = i;
      const d0 = (i < nb ? .12 : .30) + X.delayBy * .22, e = ease(d0, d0 + .46, mapK); R.p.lerpVectors(X.b, X.p, e); const w = wave(X.n, X.f);
      R.p.y += w * .07; R.p.x += wave(X.n, X.f + 1.7) * .05 + Math.sin(e * Math.PI) * X.bendK * 2; R.k = X.scaleOf; R.e = e;
      if (ju > 0 && i !== jn) { c.copy(R.p).sub(CAM); R.p.addScaledVector(c, ju * Math.max(0, 10.5 / c.length() - 1) * 1.06); }
      turnQ.setFromEuler(E.set(X.e[0] + w * .12, X.e[1] + wave(X.n, X.f + .8) * .2, X.e[2] + wave(1, X.f) * .08));
      let shine = lerp(.25, 1, e), n = .55 * e + .10; shine *= 1 - .55 * ju; n *= 1 - .6 * ju; let visibleK = 1;
      const orb = i < nb && i % 2 === 0;
      if (q.binding > 0) {
        if (orb) {   // the ones that orbit the book
          const g = ease(.02 + X.delayBy * .1, .55, q.binding), th = X.f + cycle * TAU * 2, rr = 2.35 + (X.delayBy * 1.3); orbit(th, rr, X.delayBy, b);
          R.p.lerp(b, g); n = lerp(n, .22, g); R.k = lerp(X.scaleOf, .42, g); R.g = g; R.th = th; R.rr = rr;
          if (q.leave > 0) { const h = ease(X.delayBy * .12, .34, q.leave); a.copy(kp).addScaledVector(kn, COVER_T + PAGES_T / 2); b.copy(a).addScaledVector(kx, 1.6); R.p.lerp(b, ease(0, .7, h)); R.p.lerp(a, ease(.55, 1, h)); turnQ.slerp(kq, ease(0, .6, h)); if (h >= 1) R.k = 0; }
        } else { const k0 = .06 + X.delayBy * .24, k1 = k0 + .36, g = ease(k0, k1, q.binding); a.copy(R.p); spiral(a, g, i % 3, R.p); inBook(k1, b); R.p.lerp(b, ease(.70, 1, g)); turnQ.slerp(kq, ease(.45, .95, g)); R.k = lerp(X.scaleOf, 2.5, ease(.55, 1, g)); n = lerp(n, 0, g) +   .1 * Math.sin(g * Math.PI); R.g = g; if (q.leave > 0) R.k = 0; }
        shine = 1;
      }
      if (i === jn && ju > 0) { visibleK = 0; }
      skySheets.lay(i, M.compose(visibleK ? R.p : p.set(0, -9, 0), turnQ, s.set(1, 1, R.k > .9 ? lerp(1, .1, ease(.9, 2, R.k)) : 1).multiplyScalar(Math.max(1e-4, R.k * visibleK))), X.work % 30, n, shine);
      if (i === jn) { partner.quaternion.copy(turnQ); partner.position.copy(R.p); }
      thread(i, X, R, orb, q, ju, jn, nb, e);
    }
    partner.visible = ju > 0 && jn >= 0;
    if (partner.visible) {
      const R = osP[jn]; partner.position.lerp(a.set(CENTER.x + 1.32, CENTER.y - wave(2) * .05, CENTER.z + .2), ju);
      partner.quaternion.slerp(qa.setFromEuler(E.set(-.05, -.16, 0, 'YXZ')), ju); partner.scale.setScalar(lerp(R.k, BIG_K * .97, ju));
      R.p.copy(partner.position); const u = partner.material.userData.u; u.uN.value = lerp(.25, .8, ju); u.uYo.value = 1;
      thread(jn, L[jn], R, false, q, ju, jn, nb, 1);
    }
    cards.finishAll(); skySheets.finishAll(); column.finishAll(); nodes.instanceMatrix.needsUpdate = true; nodes.setMatrixAt(COUNT + 1, M.makeTranslation(0, -9, 0));
    threads.finishAll(cycle * 6);
    tag[0].copy(large.position).y -= SHEET_H * BIG_K * .52; tag[1].copy(partner.position).y -= SHEET_H * BIG_K * .52;
    ray.position.copy(CENTER).z += 1.1; ray.position.lerp(a.copy(BOOK_SPOT).add(b.set(0, .3, 2.2)), ease(0, .5, q.binding));
    ray.intensity = 9 * rise * (1 - mc) * (1 - .55 * ease(.3, .8, q.binding)) * (1 - ease(0, .5, q.leave)) + 3.2 * fg * (1 - rise);
    if (rise < .01) ray.position.set(0, 1.2, 3.6);
    sealPaper(q, mc);
  }
  // tilted orbit: low in front, high behind
  function orbit(th, rr, k, out) { const z = Math.sin(th) * rr * .92; return out.set(BOOK_SPOT.x + Math.cos(th) * rr * 1.22, BOOK_SPOT.y - .1 - z * .46 + (k - .5) * 1.1, BOOK_SPOT.z + z); }

  function thread(i, X, R, orb, q, ju, jn, nb, e) {
    const present = ease(.55, 1, e), source = X.parent < 0; let k = (source ? .95 : .30) * present * (1 - .72 * ju); if (i === jn) k = lerp(k, 1.5, ju);
    if (q.binding > 0) k *= orb ? 1 - ease(0, .5, q.leave) * 1 : 1 - ease(.0, .4, R.g ?? 0); if (k < .003) { threads.lay(i, null, 0); return; }
    const A = a.copy(find(X.parent));
    if (source) { c.copy(R.p).sub(A); const sx = SHEET_W * BIG_K * .5 / Math.max(.01, Math.abs(c.x)), sy = SHEET_H * BIG_K * .5 / Math.max(.01, Math.abs(c.y)); A.addScaledVector(c, Math.min(.8, sx, sy) * .98); A.z = large.position.z - .02; }
    const start = p.copy(A), end = b.copy(R.p), o = c.copy(end).sub(start), uz = o.length(), kx0 = -o.y * X.bendK * (1 - ju * (i === jn ? .8 : 0)), ky0 = o.x * X.bendK * (1 - ju * (i === jn ? .8 : 0)), mx = (start.x + end.x) / 2 + kx0, my = (start.y + end.y) / 2 + ky0, mz = (start.z + end.z) / 2 + X.deep * Math.min(1, uz * .3), g = orb && q.binding > 0 ? R.g : 0;
    const x0 = start.x, y0 = start.y, z0 = start.z, x1 = end.x, y1 = end.y, z1 = end.z;
    threads.lay(i, (u, out) => {
      const v = 1 - u;
      out.set(v * v * x0 + 2 * u * v * mx + u * u * x1, v * v * y0 + 2 * u * v * my + u * u * y1, v * v * z0 + 2 * u * v * mz + u * u * z1);
      if (g > 0) { orbit(R.th - (1 - u) * 1.9, R.rr, X.delayBy, kb0); out.lerp(kb0, g); } return out;
    }, k * (g > 0 ? lerp(1, .75, g) : 1), i === jn ? ju : 0);
  }
  const kb0 = new V();

  // ---------- seal and quill ----------
  function sealPlace(j, n, t) { large.updateMatrixWorld(); j.set(SEAL_SPOT[0], SEAL_SPOT[1] * SHEET_H, 0).applyMatrix4(large.matrixWorld); n.set(0, 0, 1).applyQuaternion(large.quaternion); t.set(0, 1, 0).applyQuaternion(large.quaternion); }
  function sealPaper(q, mc) {
    const f = q.seal, present = B.present; seal.position.set(SEAL_SPOT[0], SEAL_SPOT[1] * SHEET_H, .001); seal.scale.setScalar(sealK);
    seal.scale.z *= 1 + 3 * ease(.42, .72, q.binding);
    const o = present ? 1 : ease(.27, .47, f), pressed = present ? 1 : ease(.43, .58, f), trail = present ? 1 : ease(.50, .84, f), heat = present ? .8 * (1 - B.colorP) * B.colorP * 4 : (1 - ease(.36, .70, f));
    seal.setPose(large.visible && (f > 0 || present) ? o : 0, pressed, trail, heat * .8);
    seal.material.color.copy(rA.set(SEAL_COLOR[B.colorFrom])).lerp(rB.set(SEAL_COLOR[B.color]), B.colorP);
    quill.visible = f > .06 && f < .995; sideRay.intensity = 0; if (!quill.visible) return;
    sealPlace(kp, kn, ky); kx.crossVectors(ky, kn);
    // the tip: comes down to the center, follows the constellation once the drop has grown, then leaves
    const T = constellation(B.active), path = T.path, u = ease(.52, .84, f), m = u * (T.order[path.at(-1)] || 0); let x = T.P[0].x, y = T.P[0].y;
    for (let i = 1; i < path.length; i++) { const t0 = T.order[path[i - 1]], t1n = T.order[path[i]], w = Math.min(1, Math.max(0, (m - t0) / (t1n - t0 || 1))); if (m >= t0) { x = lerp(T.P[path[i - 1]].x, T.P[path[i]].x, w); y = lerp(T.P[path[i - 1]].y, T.P[path[i]].y, w); } }
    const kr = .33 * .735 * .863, advance = ease(.46, .53, f), come = 1 - ease(.10, .27, f), leave = ease(.855, .97, f), uz = come + leave, lift = (present ? .03 : .062 * ease(.27, .45, f) * (1 - advance) + .028 * advance) + Math.sin(advance * Math.PI) * .10 + uz * uz * 2.6 + .002;
    quill.position.copy(kp).addScaledVector(kx, x * kr * advance + uz * 1.9).addScaledVector(ky, y * kr * advance + uz * 1.5).addScaledVector(kn, lift);
    const sway = Math.sin(u * 16) * .03 * advance;
    a.copy(kx).multiplyScalar(.50 + sway).addScaledVector(ky, .60).addScaledVector(kn, .66 - sway).normalize();
    b.copy(kn).addScaledVector(a, -a.dot(kn)).normalize(); c.crossVectors(a, b); M.makeBasis(c, a, b); quill.quaternion.setFromRotationMatrix(M);
    quill.scale.setScalar(.92); sideRay.position.copy(kp).addScaledVector(kx, 1.2).addScaledVector(ky, 1.1).addScaledVector(kn, 1.5);
    sideRay.intensity = 7 * mc;
  }

  // ---------- pointer and finger ----------
  const T = new V(), pl = new THREE.Plane(), hitPoint = new V(), inverse = new THREE.Matrix4();
  function findCard(rayR) {
    let best = 1e9, k = -1;
    for (let i = 0; i < COUNT; i++) { const P = poses[i]; pl.setFromNormalAndCoplanarPoint(T.set(0, 0, 1).applyQuaternion(P.q), P.p); if (!rayR.intersectPlane(pl, hitPoint)) continue; const d = hitPoint.distanceTo(rayR.origin); inverse.compose(P.p, P.q, ONE); hitPoint.applyMatrix4(inverse.invert()); if (Math.abs(hitPoint.x) < SHEET_W * P.k / 2 && Math.abs(hitPoint.y) < SHEET_H * P.k / 2 && d < best) { best = d; k = i; } } return k;
  }
  function findInSky(rayR) { let best = 1, k = -1; for (let i = 0; i < O.citingCount; i++) { const R = osP[i]; if (!R.k) continue; const d = rayR.distanceToPoint(R.p) / (R.k * .62 + .06); if (d < best) { best = d; k = i; } } return k; }
  function markHovered(S) { hovered = B.hovered ?? -1; if (hovered < 0 && S.ray && B.D.page === 'tableView' && B.q.mapK < .02 && B.q.binding === 0 && B.over) hovered = findCard(S.ray); B.hoveredCard = hovered; }
  function press(x) {
    const k = B.D.page;
    if (k === 'closed') { if (findCard(x.ray) < 0) return false; B.open(); return true; }
    if (k === 'tableView' && B.q.open >= 1 && B.q.mapK < .05) { const n = findCard(x.ray); if (n >= 0) { B.enter(n); return true; } }
    if (k === 'paper' && B.q.mapK > .8) { if (B.q.pair > .3) { B.link(B.D.pair); return true; } const n = findInSky(x.ray); if (n >= 0) { B.link(O.L[n].work); return true; } } return false;
  }
  return { update, sealPlace, press, tag, pair: () => pairK, camera };
}
