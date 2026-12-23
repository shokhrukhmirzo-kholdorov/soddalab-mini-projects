// One data graph: nodes = works, edges = citations (from -> to). Every number is computed from it.
import { mulberry32 } from '../shared/utils.js';
import { PAPERS, TOPIC, APPROACH, FIRST_NAME, LAST_NAME } from './papers.js';

export const COUNT = PAPERS.length, OUTSIDE = 150;
export const STATUSES = ['published', 'inReview', 'revising', 'draft'];

const r = mulberry32(6060);
const mixed = (a) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

// 0..COUNT-1 are our own papers, then come the outside works
export const WORKS = PAPERS.map((m) => ({ ...m, own: true }));
{
  const pair = mixed(TOPIC.flatMap((_, a) => APPROACH.map((_, b) => [a, b])));
  for (let k = 0; k < OUTSIDE; k++) {
    const [a, b] = pair[k], M = TOPIC[a], Y = APPROACH[b], en = Y[1] + ' ' + M[1];
    WORKS.push({
      i: COUNT + k, own: false, uz: `${M[0]}: ${Y[0]}`, en: en[0].toUpperCase() + en.slice(1),
      author: `${FIRST_NAME[Math.floor(r() * FIRST_NAME.length)]} ${LAST_NAME[Math.floor(r() * LAST_NAME.length)]}`,
      year: 2017 + Math.floor(Math.sqrt(k / OUTSIDE) * 8),
    });
  }
}

// edges: [citing work, source]. Only a work from an earlier year can be a source
export const EDGES = [];
export const CITING = WORKS.map(() => []);     // the works that cite this one
const EXTERNAL_REFS = WORKS.map(() => new Set());   // the works this one refers to
const connect = (from, to) => { EDGES.push([from, to]); CITING[to].push(from); EXTERNAL_REFS[from].add(to); };
for (const m of PAPERS) {
  const candidate = WORKS.filter((x) => x.i !== m.i && x.year >= m.year && (x.own ? x.year > m.year && x.standing !== 'draft' && r() < .16 : true)).map((x) => x.i);
  for (const k of mixed(candidate).slice(0, m.n)) connect(k, m.i);
}
for (let k = COUNT + 6; k < WORKS.length; k++) {   // outside works refer to one another as well
  const previous = mixed(WORKS.slice(Math.max(COUNT, k - 55), k).filter((x) => x.year <= WORKS[k].year).map((x) => x.i));
  for (const m of previous.slice(0, 5 + Math.floor(r() * 7))) connect(k, m);
}
export const citation = (i) => CITING[i].length;
export const refers = (from, to) => EXTERNAL_REFS[from].has(to);

// ---------- table actions ----------
const compare = {
  number: (a, b) => a.i - b.i,
  title: (a, b, lang) => a[lang].localeCompare(b[lang], lang),
  year: (a, b) => a.year - b.year || a.i - b.i,
  citation: (a, b) => citation(a.i) - citation(b.i) || b.i - a.i,
  standing: (a, b, lang, H) => STATUSES.indexOf(H(a.i)) - STATUSES.indexOf(H(b.i)) || a.i - b.i,
};
export function order({ k, descending }, lang, H) {
  const f = compare[k], q = descending ? -1 : 1;
  return WORKS.slice(0, COUNT).sort((a, b) => q * f(a, b, lang, H)).map((x) => x.i);
}

// ---------- citation map: a constellation ----------
// Each star is a work, each line is a real citation in the graph. The first star is id itself.
const memory = new Map();
export function constellation(id) {
  if (memory.has(id)) return memory.get(id);
  const c = [...CITING[id]].sort((a, b) => citation(b) - citation(a) || a - b), nodes = [id, ...c], n = nodes.length, parent = [-1], rr = mulberry32(900 + id);
  for (let k = 1; k < n; k++) {   // when this work also refers to another work on the map, the line goes to that one
    let best = 0; for (let j = 1; j < k; j++) if (refers(nodes[k], nodes[j]) && parent.filter((o) => o === j).length < 3) { best = j; break; }
    parent.push(best);
  }
  const P = nodes.map((_, k) => { const a = k * 2.39996 + rr() * .7, q = .12 + .5 * Math.sqrt(k / n); return { x: Math.cos(a) * q, y: Math.sin(a) * q }; });
  const uz = nodes.map(() => .22 + rr() * .2), it = 420;
  for (let s = 0; s < it; s++) {
    const power = .02 * (1 - s / it) + .002, F = P.map(() => [0, 0]);
    for (let a = 0; a < n; a++) for (let b = a + 1; b < n; b++) {
      const dx = P[a].x - P[b].x, dy = P[a].y - P[b].y, d2 = dx * dx + dy * dy + 1e-4, f = Math.min(3, .035 / d2); F[a][0] += dx * f;
      F[a][1] += dy * f; F[b][0] -= dx * f; F[b][1] -= dy * f;
    }
    for (let k = 1; k < n; k++) { const o = parent[k], dx = P[o].x - P[k].x, dy = P[o].y - P[k].y, d = Math.hypot(dx, dy) + 1e-5, f = (d - uz[k]) * 5 / d; F[k][0] += dx * f; F[k][1] += dy * f; F[o][0] -= dx * f; F[o][1] -= dy * f; }
    P.forEach((p, k) => { const m = Math.hypot(...F[k]) || 1, q = Math.min(m * power, .05) / m; p.x += F[k][0] * q - p.x * .004; p.y += F[k][1] * q - p.y * .004; });
  }
  const mx = (Math.min(...P.map((p) => p.x)) + Math.max(...P.map((p) => p.x))) / 2, my = (Math.min(...P.map((p) => p.y)) + Math.max(...P.map((p) => p.y))) / 2;
  const R = Math.max(1e-3, ...P.map((p) => Math.hypot(p.x - mx, p.y - my)));
  const distance = [0];
  P.forEach((p, k) => { p.x = n > 1 ? (p.x - mx) / R : 0; p.y = n > 1 ? (p.y - my) / R : 0; p.k = k ? .35 + .65 * Math.min(1, citation(nodes[k]) / 8) : 1.5; });
  for (let k = 1; k < n; k++) distance.push(distance[parent[k]] + Math.hypot(P[k].x - P[parent[k]].x, P[k].y - P[parent[k]].y));
  const longest = Math.max(1e-3, ...distance), T = { id, nodes, parent, P, order: distance.map((m) => m / longest), path: [] };
  for (let k = distance.indexOf(Math.max(...distance)); k >= 0; k = parent[k]) T.path.unshift(k);   // the longest path, the one the quill follows
  memory.set(id, T); return T;
}

// second ring: works that refer to the citing works. [work, which work it refers to]
export function secondRing(id, limit = 60) {
  const present = new Set([id, ...CITING[id]]), N = [];
  for (const c of CITING[id]) for (const d of CITING[c]) if (!present.has(d)) { present.add(d); N.push([d, c]); }
  return N.slice(0, limit);
}
