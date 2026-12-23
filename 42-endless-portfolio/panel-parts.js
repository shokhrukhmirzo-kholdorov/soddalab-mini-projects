// Parts of the panel: the list in the museum and the title block of an open project. Structure only, the state is in panel.js
import { PROJECT } from './texts.js';
import { ORDER } from './photo.js';
import { PX } from './state.js';

export const el = (kind, className = '', text = '', props = {}) => {
  const e = document.createElement(kind);
  if (className) e.className = className;
  if (text) e.textContent = text;
  for (const k in props) e.setAttribute(k, props[k]);
  return e;
};
const ICON = {
  rear: 'M14.5 5.5 8 12l6.5 6.5',
  pencil: 'M5 19l1-4L16 5l3 3L9 18l-4 1ZM14 7l3 3',
  ha: 'M5 12.5l4.5 4.5L19 7.5',
  absent: 'M6.5 6.5l11 11M17.5 6.5l-11 11',
  diskette: 'M5 5h11l3 3v11H5ZM8 5v5h7V5M8 19v-5h8v5',
};
const icon = (n) => {
  const N = 'http://www.w3.org/2000/svg',
    s = document.createElementNS(N, 'svg'),
    p = document.createElementNS(N, 'path');
  s.setAttribute('viewBox', '0 0 24 24');
  s.setAttribute('aria-hidden', 'true');
  p.setAttribute('d', ICON[n]);
  s.append(p);
  return s;
};
const button = (className, text, ik, props = {}) => {
  const b = el('button', className, '', { type: 'button', ...props });
  if (ik) b.append(icon(ik));
  if (text) b.append(el('span', '', text));
  return b;
};
export const write = (e, m) => {
  if (e.textContent !== m) e.textContent = m;
};

export function buildParts({ lang, M, stream: O, sh }) {
  // ---------- museum: the list of projects ----------
  const mz = el('section', 'museum'),
    head = el('div', 'cell head'),
    nav = el('nav', 'list', '', { 'aria-label': M.list });
  head.append(el('h1', '', M.studio), el('p', '', M.tagline), el('p', 'sample', M.sample), el('p', 'hint', M.m.museum));
  const cell = ORDER.map((id, i) => {
    const L = PROJECT[id],
      b = el('button', 'cell clay', '', { type: 'button', 'data-id': id }),
      title = el('span', 'title'),
      q = el('span', 'touch', M.draft);
    b.append(el('span', 'digit', '0' + (i + 1)), title, el('span', 'note', `${L[lang][1]}, ${L.year}`), q);
    b.onclick = () => O.open(id);
    for (const [n, v] of [
      ['pointerenter', i],
      ['pointerleave', -1],
      ['focus', i],
      ['blur', -1],
    ])
      b.addEventListener(n, () => {
        O.above = v;
      });
    nav.append(b);
    return { id, b, title, q };
  });
  mz.append(head, nav);

  // ---------- project: title, view, numbers, draft ----------
  const ly = el('section', 'project'),
    kN = el('div', 'cell kN'),
    bO = button('rear', M.projects, 'rear', { 'aria-label': M.backward }),
    nm = el('div', 'name'),
    nR = el('p', 'note'),
    nH = el('h2');
  const nT = el('div', 'action'),
    bT = button('base', M.edit, 'pencil'),
    bH = button('base', M.ready, 'ha'),
    bB = button('plain', M.cancelled, 'absent'),
    amount = el('output', 'amount');
  nR.append(el('span'), el('span', 'kind'), el('span', 'year'), el('span', 'kv'), el('span', 'nb', ' · ' + M.sampleMark));
  nm.append(nR, nH);
  nT.append(bT, bH, bB);
  kN.append(bO, nm, nT, amount);
  const kK = el('div', 'cell kK'),
    seg = el('div', 'seg', '', { role: 'group', 'aria-label': M.appearance });
  const sg = [
    ['wide', M.wide],
    ['narrow', M.narrow],
    ['sideBySide', M.sideBySide],
  ].map(([k, m]) => {
    const b = button('', m, null, { 'aria-pressed': 'false', 'data-kind': k });
    b.onclick = () => O.select(k);
    seg.append(b);
    return [k, b];
  });
  const sq = el('div', 'slider'),
    sO = el('output', '', '', { for: 'width' }),
    sR = el('input', '', '', { id: 'width', type: 'range', min: PX.most0, max: PX.most1, step: 10 });
  sq.append(el('label', '', M.width, { for: 'width' }), sO, sR);
  kK.append(seg, sq);
  const kH = el('div', 'cell kH'),
    hQ = ['wide', 'narrow'].map((k) => {
      const d = el('div', 'hq'),
        i = el('i', k),
        q = el('span', 'q'),
        n = el('span', 'n');
      d.append(i, el('b', '', k === 'wide' ? M.wide : M.narrow), q, n);
      kH.append(d);
      return { k, i, q, n };
    });
  const kS = el('div', 'cell kS'),
    sB = el('div', 'action'),
    bS = button('plain', M.save, 'diskette'),
    bZ = button('textual', M.clean),
    sX = el('p', 'condition', '', { role: 'status' }),
    ml = el('p', 'hint');
  sB.append(bS, bZ);
  kS.append(sB, sX);
  ly.append(kN, kK, kH, kS, ml);
  sh.append(mz, ly);
  return { mz, cell, ly, nT, nR, nH, bT, bH, bB, bO, amount, sg, sO, sR, hQ, bS, bZ, sX, ml };
}
