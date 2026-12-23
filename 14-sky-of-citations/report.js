// The report to download: a standalone HTML file with the citation map (SVG) and the list
import { WORKS, CITING, constellation } from './data.js';
import { TEXT } from './text.js';

const x = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
export const fileName = (id, lang) => `${lang === 'en' ? 'citation-report' : 'iqtibos-hisoboti'}-${String(id + 1).padStart(2, '0')}.html`;

export function mapSvg(id, lang) {
  const T = constellation(id), X = (p) => (p.x * 220).toFixed(1), Y = (p) => (-p.y * 220).toFixed(1);
  const stripe = T.P.map((p, k) => k ? `<line x1="${X(T.P[T.parent[k]])}" y1="${Y(T.P[T.parent[k]])}" x2="${X(p)}" y2="${Y(p)}" stroke="#ffc66a" stroke-width="1.2"/>` : '').join('');
  const star = T.P.map((p, k) => `<circle cx="${X(p)}" cy="${Y(p)}" r="${(k ? 4 * p.k : 9).toFixed(1)}" fill="${k ? '#ffe2ad' : '#fff'}"><title>${x(WORKS[T.nodes[k]][lang])}</title></circle>`).join('');
  return `<svg viewBox="-250 -250 500 500" role="img" aria-label="${x(TEXT[lang].h.map)}"><rect x="-250" y="-250" width="500" height="500" rx="10" fill="#123a2a"/><circle r="238" fill="none" stroke="#c89040"/>${stripe}${star}</svg>`;
}

const STYLE = `body{font:16px/1.5 Georgia,serif;color:#1d2a23;background:#f6f1e5;max-width:760px;margin:0 auto;padding:32px 20px}
h1{font-size:28px;line-height:1.2;margin:4px 0}
dl{display:grid;grid-template-columns:max-content 1fr;gap:4px 18px}dt{color:#6b5a3f}dd{margin:0}
svg{display:block;width:min(100%,520px);margin:12px 0 24px}
table{border-collapse:collapse;width:100%}td,th{text-align:left;padding:7px 10px 7px 0;border-bottom:1px solid #d9ccb0;vertical-align:top}
.i{color:#6b5a3f;font-size:14px}`;

export function report(id, lang, standing) {
  const M = TEXT[lang], m = WORKS[id], c = [...CITING[id]].sort((a, b) => WORKS[b].year - WORKS[a].year || a - b);
  const line = c.map((j, k) => `<tr><td>${k + 1}</td><td>${x(WORKS[j][lang])}</td><td>${x(WORKS[j].author)}</td><td>${WORKS[j].year}</td></tr>`).join('\n');
  return `<!doctype html>
<html lang="${lang}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${x(M.h.heading)}: ${x(m[lang])}</title><style>${STYLE}</style></head><body>
<p class="i">${x(M.h.heading)}</p><h1>${x(m[lang])}</h1>
<dl><dt>${M.h.author}</dt><dd>${x(m.author)}</dd><dt>${M.year}</dt><dd>${m.year}</dd><dt>${M.standing}</dt><dd>${x(M[standing])}</dd><dt>${M.citation}</dt><dd>${c.length}</dd></dl>
<h2>${M.h.map}</h2>${mapSvg(id, lang)}
<h2>${M.h.list} (${c.length})</h2>
<table><thead><tr><th>#</th><th>${M.title}</th><th>${M.h.author}</th><th>${M.year}</th></tr></thead><tbody>
${line}
</tbody></table><p class="i">${x(M.h.note)}</p></body></html>`;
}

export function load(id, lang, standing) {
  const u = URL.createObjectURL(new Blob([report(id, lang, standing)], { type: 'text/html;charset=utf-8' })), a = document.createElement('a');
  a.href = u; a.download = fileName(id, lang); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 4000);
}
