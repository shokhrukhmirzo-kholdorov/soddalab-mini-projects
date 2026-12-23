// Real HTML layer: strip names, cards to drag, panel of the selected scene, hint line
import { CARD, PEOPLE, TW, CH, TH } from './settings.js';
import { filmPress, dragFilm } from './film.js';
import { G, stripPlace, spliceStages } from './layout.js';
import { ease } from '../shared/utils.js';

const el = (parent, kind, className = '', text = '', props = {}) => {
  const e = document.createElement(kind);
  if (className) e.className = className;
  if (text) e.textContent = text;
  for (const k in props) e.setAttribute(k, props[k]);
  parent?.append(e);
  return e;
};
const MARK =
  '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="4"/><path d="M7 12.5l3.4 3.4L17.4 8.6"/></svg>';

export function buildPanel({ B, rig, M, canvas }) {
  const root = el(document.body, 'div', '', '', { id: 'board' }),
    sceneName = (i) => M.stage(CARD[i].number);
  canvas.setAttribute('aria-hidden', 'true');
  const head = el(root, 'header', 'head'),
    title = el(head, 'div', 'title');
  el(title, 'h1', '', M.section);
  el(title, 'p', '', M.film);
  el(head, 'p', 'sample', M.sample);
  const field = el(root, 'section', 'field', '', { 'aria-label': M.boardAria }),
    column = M.lane.map((u) => {
      const h = el(field, 'h2', 'column');
      el(h, 'span', '', u);
      const b = el(h, 'b');
      return { h, b };
    });
  const card = CARD.map((k, i) => {
    const b = el(field, 'button', 'card', '', { type: 'button', 'data-i': i }),
      t = el(b, 'span', 'tag');
    el(t, 'b', '', k.number);
    el(t, 'i', '', M.title[k.kind]);
    return b;
  });
  // bottom panel
  const low = el(root, 'div', 'low'),
    hint = el(low, 'div', 'hint'),
    hintT = el(hint, 'p', '', '', { 'aria-live': 'polite' }),
    projectorButton = el(hint, 'button', 'projectorButton', '', { type: 'button' }),
    pan = el(low, 'section', 'panel');
  const who = el(pan, 'div', 'who'),
    kNum = el(who, 'strong'),
    kO = el(who, 'div'),
    kTitle = el(kO, 'h2'),
    kSecond = el(kO, 'p');
  const block = (className, heading) => {
    const d = el(pan, 'div', 'block ' + className, '', { role: 'group', 'aria-label': heading }),
      h = el(d, 'h3', '', heading),
      q = el(d, 'div', 'row');
    return { d, h, q };
  };
  const mB = block('editor', M.editor),
    person = PEOPLE.map((o, n) => {
      const b = el(mB.q, 'button', 'person', '', { type: 'button', style: `--r:${o.css}` });
      el(b, 'i');
      el(b, 'span', '', o.title);
      b.onclick = () => B.person(n);
      return b;
    });
  const vB = block('task', M.task),
    vCount = el(vB.h, 'b'),
    taskButton = ['sound', 'edit'].map((n) => {
      const b = el(vB.q, 'button', 'taskButton', '', { type: 'button', role: 'checkbox' });
      b.insertAdjacentHTML('afterbegin', MARK);
      const o = el(b, 'span');
      el(o, 'b', '', M[n]);
      b.note = el(o, 'small');
      b.onclick = () => B[n]();
      return b;
    });
  const tB = block('strip', M.column),
    seg = M.lane.map((u, n) => {
      const b = el(tB.q, 'button', 'seg', u, { type: 'button' });
      b.onclick = () => B.move(B.L.choice, n);
      return b;
    });
  let hold = null; // the card being dragged
  projectorButton.onclick = () => B.projection(B.L.projection >= 0 ? -1 : B.L.choice);
  addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    if (B.drag) {
      card[B.drag.i].classList.remove('held');
      B.cancelled();
      hold = null;
    } else if (B.L.projection >= 0) B.projection(-1);
  });

  // dragging a card: mouse, finger, keyboard
  const near = (e) => {
    const [x, y] = rig.onPlane(e.clientX, e.clientY, 0.72);
    return [x, y];
  };
  card.forEach((b, i) => {
    b.addEventListener('pointerdown', (e) => {
      if (e.button > 0 || hold) return;
      b.setPointerCapture(e.pointerId);
      hold = { id: e.pointerId, i, x: e.clientX, y: e.clientY, moving: false };
      B.select(i);
    });
    b.addEventListener('pointermove', (e) => {
      if (!hold || hold.id !== e.pointerId) return;
      if (!hold.moving && Math.hypot(e.clientX - hold.x, e.clientY - hold.y) > 6) {
        if (!B.grab(i)) {
          hold = null;
          return;
        }
        hold.moving = true;
        const [x, y] = rig.onPlane(hold.x, hold.y, 0.72),
          q = B.X.k[i];
        hold.dx = q.x - x;
        hold.dy = q.y - y;
        b.classList.add('held');
      }
      if (hold.moving) {
        const [x, y] = near(e),
          m = G.gx + 0.9;
        B.pull(Math.max(-m, Math.min(m, x + hold.dx)), Math.max(-1.35, Math.min(1.45, y + hold.dy)));
      }
    });
    const drop = (e) => {
      if (!hold || hold.id !== e.pointerId) return;
      if (hold.moving) e.type === 'pointerup' ? B.lay() : B.cancelled();
      hold = null;
      b.classList.remove('held');
    };
    b.addEventListener('pointerup', drop);
    b.addEventListener('pointercancel', drop);
    b.addEventListener('lostpointercapture', drop);
    b.addEventListener('click', (e) => {
      if (e.detail === 0) B.select(i);
    });
    b.addEventListener('keydown', (e) => {
      const L = B.L,
        c = L.k[i],
        y = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
      if (!y) return;
      e.preventDefault();
      if (y[0]) {
        const u = c.lane + y[0];
        if (u >= 0 && u < 3) B.move(i, u);
      } else {
        const s = c.slot + y[1];
        if (s >= 0 && s < 3) B.move(i, c.lane, s);
      }
    });
  });

  // messages replace the hint for a few seconds
  let xb = null;
  const P = {
    message(kind, a, i, u) {
      const m =
        kind === 'refused'
          ? a === 'full'
            ? M.refused.full(M.lane[u])
            : a === 'person'
              ? M.refused.person
              : M.refused[a](sceneName(i))
          : {
              moved: () => M.message.moved(sceneName(i), M.lane[a]),
              person: () => M.message.person(PEOPLE[a].title),
              sound: () => M.message.sound,
              sound2: () => M.message.sound2,
              edit: () => M.message.edit,
              returned: () => M.message.returned(sceneName(i), M.lane[a]),
              reopened: () => M.message.reopened,
              projection: () => M.message.projection(sceneName(i)),
            }[kind]();
      xb = { m, refused: kind === 'refused', t: performance.now(), kind: a, uz: kind === 'refused' ? 5200 : kind === 'moved' || kind === 'person' ? 1500 : 3000 };
    },
  };
  const oz = new Map(),
    write = (e, m) => {
      if (oz.get(e) !== m) {
        oz.set(e, m);
        e.textContent = m;
      }
    },
    at = (e, n, q) => {
      q = String(q);
      if (e.getAttribute(n) !== q) e.setAttribute(n, q);
    },
    place = {},
    oldCount = [-1, -1, -1];
  P.freeArea = (W, H) => {
    const r = low.getBoundingClientRect(),
      h = head.getBoundingClientRect();
    return W > H && H < 520
      ? { x: 0, y: 0, w: r.left, h: H }
      : { x: 0, y: H > W ? h.bottom - 6 : 0, w: W, h: r.top - (H > W ? h.bottom - 6 : 0) + 4 };
  };
  P.update = (s, v) => {
    const L = B.L,
      X = B.X,
      i = L.choice,
      c = L.k[i],
      film = !B.manual,
      mi = X.k.findIndex((k) => k.mT > 0 && k.mT < 1),
      covered = Math.max(ease(0.02, 0.3, X.pk), mi >= 0 ? spliceStages(X.k[mi].mT).closeUp : 0),
      shown = 1 - ease(0, 0.5, covered);
    field.style.opacity = shown.toFixed(3);
    field.classList.toggle('covered', shown < 0.5);
    // strip headings
    column.forEach(({ h, b }, u) => {
      stripPlace(u, X, place);
      const [x, y] = rig.toScreen(place.x, place.y + (TH / 2 + 0.13) * place.sc, place.z);
      h.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) translate(-50%,-100%)`;
      const n = B.amount(u);
      write(b, String(n));
      if (oldCount[u] !== n) {
        if (oldCount[u] >= 0) {
          h.classList.remove('fresh');
          void h.offsetWidth;
          h.classList.add('fresh');
        }
        oldCount[u] = n;
        at(h, 'aria-label', M.laneAria(M.lane[u], n));
      }
      h.classList.toggle('target', X.target[u] > 0.5);
      h.classList.toggle('refused', X.target[u] > 0.5 && !!B.drag && !!B.reason(B.drag.i, u));
    });
    card.forEach((b, j) => {
      const k = X.k[j],
        q = L.k[j],
        w = (TW / 2) * k.s,
        h = (CH / 2) * k.s,
        a = rig.toScreen(k.x - w, k.y + h, k.z),
        z = rig.toScreen(k.x + w, k.y - h, k.z),
        ww = Math.max(44, z[0] - a[0]),
        hh = Math.max(44, z[1] - a[1]);
      b.style.transform = `translate(${a[0].toFixed(1)}px,${a[1].toFixed(1)}px)`;
      b.style.width = ww.toFixed(1) + 'px';
      b.style.height = hh.toFixed(1) + 'px';
      b.style.zIndex = B.drag?.i === j || (film && !j) ? 3 : 1;
      at(b, 'aria-label', M.cardAria(sceneName(j), M.title[CARD[j].kind], M.lane[q.lane], +q.sound + +q.edit));
      at(b, 'aria-pressed', i === j);
      b.classList.toggle('flying', B.drag?.i === j || (film && !j && dragFilm(v)));
    });
    // panel
    const K = CARD[i],
      ul = !!c.joining,
      bs = film ? filmPress(v) : '',
      ky = B.next(),
      cue = film ? '' : ky.title;
    at(pan, 'aria-label', M.panelAria(sceneName(i)));
    write(kNum, K.number);
    write(kTitle, M.title[K.kind]);
    write(kSecond, `${M.stage(K.number)}, ${M.second(K.second)}`);
    write(vCount, `${+c.sound + +c.edit} / 2`);
    person.forEach((b, n) => {
      at(b, 'aria-pressed', c.editor === n);
      b.classList.toggle('pressing', bs === 'editor' + n);
    });
    mB.d.classList.toggle('upNext', cue === 'person');
    const [o, m] = taskButton;
    at(o, 'aria-checked', c.sound);
    write(o.note, c.sound ? M.confirm : M.awaits);
    at(m, 'aria-checked', c.edit);
    at(m, 'aria-busy', ul);
    write(m.note, ul ? M.joining : c.edit ? M.joined : M.notJoined);
    o.classList.toggle('pressing', bs === 'sound');
    m.classList.toggle('pressing', bs === 'edit');
    o.classList.toggle('upNext', cue === 'sound');
    m.classList.toggle('upNext', cue === 'edit');
    m.style.setProperty('--u', ul ? X.k[i].mT.toFixed(3) : 0);
    const now = performance.now(),
      xk = xb && now - xb.t < xb.uz ? xb : null,
      xr = xk?.refused ? xk.kind : '';
    o.classList.toggle('missing', xr === 'two' || xr === 'sound');
    m.classList.toggle('missing', xr === 'two' || xr === 'edit');
    mB.d.classList.toggle('missing', xr === 'person');
    seg.forEach((b, n) => {
      at(b, 'aria-pressed', c.lane === n);
      b.classList.toggle('lock', n === 2 && !(c.sound && c.edit));
      b.classList.toggle('upNext', (cue === 'pull' && n === 1) || (cue === 'ready' && n === 2));
    });
    // hint
    const e = L.projection,
      Y = M.hint,
      t =
        xk && (!film || (B.returning === false && B.manual))
          ? xk.m
          : e >= 0
            ? CARD[e].kind === 'lighthouse'
              ? Y.watch
              : Y.watch2
            : {
                pull: () => Y.pull(sceneName(i)),
                person: () => Y.person,
                sound: () => Y.sound,
                edit: () => Y.edit,
                ready: () => Y.ready(sceneName(i)),
                projection: () => Y.projection,
                join: () => Y.join,
                drag: () => Y.drag,
                watch: () => Y.watch2,
              }[ky.title]();
    write(hintT, t);
    hint.classList.toggle('refused', !!xk?.refused);
    hint.classList.toggle('news', !!xk && !xk.refused);
    const tk = c.lane === 2 || e >= 0;
    projectorButton.hidden = !tk;
    if (tk) write(projectorButton, e >= 0 ? M.board : M.show);
  };
  return P;
}
