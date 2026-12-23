// Dispatch panel: berths -> cargo list -> contents -> tracking. Every number is computed from setting.js.
import * as THREE from 'three';
import { ease } from '../shared/utils.js';
import { BERTH, T, TOTAL, BASE_COUNT, berthWeightOf, berthCrate, place } from './setting.js';
import { TEXT, weightText } from './text.js';

const V = THREE.Vector3, hex = (c) => '#' + c.toString(16).padStart(6, '0');
const DRAW = (d) => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}" fill="none" stroke="currentColor" stroke-width="2"/></svg>`;
const LEFT = 'M15 5l-7 7 7 7', RIGHT = 'M9 5l7 7-7 7';
const MARK = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 1.8c4.6 5.4 7.4 8.8 7.4 12.6a7.4 7.4 0 0 1-14.8 0C4.6 10.6 7.4 7.2 12 1.8Z" fill="none" stroke="currentColor" stroke-width="1.7"/><path d="M5.3 14.5h13.400M9 14.5V9.800h6.3M11 9.800v4.7" fill="none" stroke="currentColor" stroke-width="1.5"/></svg>';

const write = (e, m) => { if (e.textContent !== m) e.textContent = m; };
const className = (e, n, x) => e.classList.toggle(n, !!x);
function el(kind, itemName, text, parent, props = {}) {
  const e = document.createElement(kind); if (itemName) e.className = itemName; if (text != null) e.textContent = text;
  for (const k in props) e.setAttribute(k, props[k]); parent?.append(e); return e;
}

export function buildPanel({ B, H, camera, waterDrop, lang }) {
  const M = TEXT[lang], tl = lang === 'en' ? 1 : 0, h = H.current, root = el('div', '', null, document.body, { id: 'port' }), curtain = el('div', 'curtain', null, root, { 'aria-hidden': 'true' });
  const button = (itemName, text, parent, work, props = {}) => {
    const e = el('button', itemName, text, parent, { type: 'button', ...props });
    e.addEventListener('click', () => { B.touch(); work(e); });
    return e;
  };

  // ---------- header ----------
  const header = el('header', 'head', null, root), itemName = el('div', 'itemName', null, header); itemName.innerHTML = MARK;
  const nt = el('div', '', null, itemName); el('b', '', M.port, nt); el('span', '', M.section, nt);
  const tally = el('div', 'tally', null, header); el('span', '', M.shipped, tally); const number = el('strong', '', String(BASE_COUNT), tally);

  // ---------- four views ----------
  const panel = el('section', 'panel', null, root, { 'aria-label': M.section }), K = {};
  const view = (n) => (K[n] = el('div', 'view ' + n, null, panel));
  const heading = (k, back) => {
    const s = el('div', 'titleRow', null, k); if (back) button('back', null, s, () => H.backward(), { 'aria-label': back }).innerHTML = DRAW(LEFT);
    const d = el('div', '', null, s); return { s, h: el(k === K.berth ? 'h1' : 'h2', '', '', d), p: el('p', '', '', d) };
  };
  const footerRow = (k, tag) => {
    const o = el('div', 'footer', null, k), j = el('div', 'total', null, o);
    el('small', '', tag, j);
    return { o, b: el('b', '', '', j) };
  };

  let k = view('berth'); const s1 = heading(k); write(s1.h, M.berths); write(s1.p, M.berthDescription);
  const l1 = el('ul', 'rows', null, k), prT = BERTH.map((p, i) => {
    const b = button('row', null, el('li', '', null, l1), () => H.selectShip(i)); el('span', 'number', p.number, b);
    const o = el('span', 'mid', null, b); el('b', '', p.ship, o); const ks = el('small', '', M.container(p.cargoes.length), o);
    const u = el('span', 'amount', null, b); b.numbers = [ks, el('b', '', weightText(M, berthWeightOf(p)), u), el('small', '', M.crate(berthCrate(p)), u)]; return b;
  });
  // shipped cargo leaves the totals of its berth
  const remaining = (p) => { const cargoes = p.cargoes.filter((y) => !H.isShipped(y.id)); return { cargoes, weight: weightText(M, berthWeightOf({ cargoes })), crate: M.crate(berthCrate({ cargoes })) }; };
  k = view('list');
  const s2 = heading(k, M.backPr), l2 = el('ul', 'rows', null, k), o2 = footerRow(k, M.total),
    tb = button('primary', M.contentsView, o2.o, () => H.contents());
  k = view('contents'); const s3 = heading(k, M.backRo), l3 = el('ul', 'rows', null, k), o3 = footerRow(k, M.weight); s3.h.className = 'id';
  const kz = button('keys', null, o3.o, () => H.track(), { role: 'switch', 'aria-checked': 'false' });
  el('span', '', M.track, kz);
  el('i', '', null, kz);
  k = view('tracking'); const s4 = heading(k); s4.h.className = 'id'; const chip = el('i', 'chip', null, null); s4.s.prepend(chip);
  const take = el('ol', 'steps', null, k), qd = M.stepNames.map((m) => {
    const li = el('li', '', null, take);
    el('i', '', null, li);
    el('span', '', m, li);
    return li;
  });
  const o4 = footerRow(k, M.weight), db = button('primary', M.open, o4.o, () => (B.v > T.passed + .3 ? H.next() : H.gate()));

  // ---------- marks above the scene ----------
  el('p', 'sample', M.sample, root); const hint = el('p', 'hint', '', root), turn = el('div', 'turnButtons', null, root);
  button('', null, turn, () => H.spinBy(-1), { 'aria-label': M.left }).innerHTML = DRAW(LEFT);
  button('', null, turn, () => H.spinBy(1), { 'aria-label': M.right }).innerHTML = DRAW(RIGHT);
  const mark = BERTH.map((p, i) => {
    const b = button('mark', null, root, () => H.selectShip(i), { 'aria-label': `${M.berth(p.number)}: ${p.ship}`, tabindex: '-1' });
    el('span', '', p.number, b);
    return b;
  });
  const target = BERTH.map((p) => place(p, p.breadth / 2 + 5, p.breadth * 1.6 + 8, p.long * .22, new V()));

  let yT = [], tT = [], oldP = -1, oldY = '', W = 1, HH = 1; const v1 = new V(), v2 = new V();
  function list(p) {
    l2.replaceChildren(); yT = p.cargoes.map((y, j) => {
      const b = button('row', null, el('li', '', null, l2), () => H.selectCargo(j), { 'aria-pressed': 'false' });
      el('i', 'chip', null, b).style.setProperty('--color', hex(y.color));
      const o = el('span', 'mid', null, b); el('b', 'id', y.id, o); el('small', '', y.itemName[tl], o);
      const u = el('span', 'amount', null, b); el('b', '', weightText(M, y.weight), u); b.little = el('small', '', M.crate(y.crate), u); return b;
    });
    write(s2.h, p.ship); write(s2.p, `${M.berth(p.number)}, ${M.list}`);
  }
  function contents(y) {
    l3.replaceChildren(); tT = y.contents.map((t, i) => {
      const b = button('row', null, el('li', '', null, l3), () => H.selectRow(i), { 'aria-pressed': 'false' });
      el('span', 'number', String(t.quantity), b);
      const o = el('span', 'mid', null, b); el('b', '', t.itemName[tl], o); el('small', '', `${M.crate(t.quantity)}, ${M.each(t.unit)}`, o);
      el('b', '', weightText(M, t.weight), el('span', 'amount', null, b)); return b;
    });
    const j = `${M.crate(y.crate)}, ${weightText(M, y.weight)}`;
    write(s3.h, y.id);
    write(s3.p, y.itemName[tl]);
    write(o3.b, j);
    write(o4.b, j);
    write(s4.h, y.id);
    chip.style.setProperty('--color', hex(y.color));
  }
  // the berth numbers stand above the ships and never stick together
  function marks(v, inside, dk) {
    const power = 1 - ease(3.95, 4.3, v) + ease(36.3, 36.9, v), R = [], J = [];
    target.forEach((n, i) => {
      const e = mark[i]; if (power < .02 || inside) { e.style.display = 'none'; return; }
      const uz = v2.copy(n).sub(waterDrop.cam.position).length();
      v1.copy(n).project(waterDrop.cam);
      R.push({ e, i, x: (v1.x + 1) / 2 * W, y: (1 - v1.y) / 2 * HH, uz });
    });
    // a mark pushed aside by the lens stays inside the ball
    v1.copy(waterDrop.C).project(camera);
    const cx = (v1.x + 1) / 2 * W, cy = (1 - v1.y) / 2 * HH, d = camera.position.distanceTo(waterDrop.C),
      rp = 1.7 / Math.sqrt(d * d - 2.89) * camera.projectionMatrix.elements[5] * HH / 2 * .9;
    for (const o of R) { const x = o.x - cx, y = o.y - cy, l = Math.hypot(x, y); if (l > rp) { o.x = cx + x * rp / l; o.y = cy + y * rp / l; } }
    R.sort((a, b) => a.uz - b.uz);
    for (const o of R) {
      let y = o.y - 26;
      for (let q = 0; q < 6; q++) for (const j of J) if (Math.abs(j.x - o.x) < 46 && Math.abs(j.y - y) < 46) y = j.y - 46.5;
      J.push({ x: o.x, y });
      const c = o.e.style;
      c.display = '';
      c.opacity = power;
      c.transform = `translate(${(o.x - 22).toFixed(1)}px,${(y - 22).toFixed(1)}px)`;
      c.setProperty('--ropes', `${Math.max(0, o.y - y - 15).toFixed(0)}px`);
      className(o.e, 'pressing', o.i === h.pr && dk(T.ship) > .2); className(o.e, 'primaryB', o.i === h.pr);
    }
  }
  const hintTextOf = (v) => {
    const m = M.hint, d = .1;
    if (v < T.ship + d || v > 36.4) return m.spin;
    if (v < 6.8) return '';
    if (v < T.cargo + d) return m.cargo;
    if (v < 13.3) return m.crane;
    if (v < T.contents + d) return m.contents;
    if (v < 17) return '';
    if (v < T.track + d) return m.layer;
    if (v < 23.4) return '';
    if (v < 27.9) return m.road;
    if (v < T.gate + d) return m.gate;
    return v > 29.6 && v < 34 ? m.over : '';
  };

  return {
    M, curtain,
    resize(w, hh) {   // the center of the scene shifts to the area the panel leaves free
      W = w;
      HH = hh;
      const low = hh < 480;
      let ox, offsetY;
      if (w < hh) { ox = 0; offsetY = 270 / hh - .5; } else { ox = -(low ? 336 : 420) / 2 / w; offsetY = low ? .02 : .03; }
      camera.setViewOffset(w, hh, -ox * w, -offsetY * hh, w, hh); camera.updateProjectionMatrix();
    },
    update(s, v, { yk, p, inside, yh, ms, curtain: pq = 0 }) {
      if (curtain.style.opacity !== String(pq)) curtain.style.opacity = pq;
      if (oldP !== h.pr) { oldP = h.pr; list(p); } if (oldY !== yk.id) { oldY = yk.id; contents(yk); }
      const open = (a, b) => ease(a, a + .35, v) * (1 - ease(b - .25, b, v));
      const kr = { berth: Math.max(1 - ease(T.ship + .1, T.ship + .4, v), ease(TOTAL - .5, TOTAL - .1, v)), list: open(T.ship + .4, T.contents + .3), contents: open(T.contents + .3, T.track + .4), tracking: open(T.track + .4, TOTAL - .5) };
      for (const n in kr) {
        const e = K[n], a = kr[n], y = a < .02;
        e.style.opacity = a.toFixed(3);
        e.style.transform = `translateY(${((1 - a) * 10).toFixed(1)}px)`;
        if (e.hidden !== y) e.hidden = y;
        e.inert = a < .6;
      }
      const dk = (t) => (!s.live || !B.manual ? ease(t - .45, t - .1, v) * (1 - ease(t + .15, t + .4, v)) : 0);   // the button being pressed in the demo
      const qp = remaining(p); write(o2.b, `${qp.crate}, ${qp.weight}`);
      prT.forEach((b, i) => { const q = remaining(BERTH[i]); write(b.numbers[0], q.cargoes.length ? M.container(q.cargoes.length) : M.gone); write(b.numbers[1], q.weight); write(b.numbers[2], q.crate); className(b, 'pressing', i === h.pr && dk(T.ship) > .3); b.disabled = BERTH[i].cargoes.every((y) => H.isShipped(y.id)); });
      yT.forEach((b, j) => {
        const y = p.cargoes[j], goAway = H.isShipped(y.id) && (v < T.passed || j !== h.yk),
          t = v > T.cargo + .02 && j === h.yk;
        b.disabled = goAway;
        className(b, 'selected', t);
        className(b, 'pressing', j === h.yk && dk(T.cargo) > .3);
        b.setAttribute('aria-pressed', t);
        write(b.little, goAway ? M.gone : M.crate(y.crate));
      });
      tb.disabled = v < 13.3; className(tb, 'pressing', dk(T.contents) > .3);
      tT.forEach((b, i) => { className(b, 'selected', h.row === i); b.setAttribute('aria-pressed', h.row === i); });
      kz.setAttribute('aria-checked', h.tracking || dk(T.track) > .5); className(kz, 'pressing', dk(T.track) > .3);
      const held = [v >= 23.5, ms >= yh.wall, v >= 28, v >= T.passed], end = held.lastIndexOf(true);
      qd.forEach((li, i) => {
        className(li, 'completed', held[i] && (i < end || i === 3));
        className(li, 'now', i === end && i < 3);
        if (i === end) li.setAttribute('aria-current', 'step');
        else li.removeAttribute('aria-current');
      });
      const over = v > T.passed + .3;
      write(s4.p, v >= T.passed ? M.gone : M.onTheWay);
      write(db, over ? M.next : M.open);
      db.disabled = !over && (v < 27.9 || v > T.gate + .1);
      className(db, 'pressing', dk(T.gate) > .3);
      write(number, String(H.amount(v))); className(number, 'fresh', v > T.passed && v < T.passed + 1.6); marks(v, inside, dk);
      {
        const x = hintTextOf(v);
        if (x) write(hint, x);
        className(hint, 'head', !x);
        turn.style.display = v < T.ship + .1 || v > 36.4 ? '' : 'none';
      }
    },
  };
}
