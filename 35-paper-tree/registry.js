// Sample registry and code check. Checking the format and searching the registry are two separate jobs.
export const REGISTRY = [
  { code: 'DEMO-017', holder: 'M. S.', uz: 'Grafik dizayn', en: 'Graphic design', hours: 96, date: '2026-03-02', tree: { seed: 11, wide: 1.1, tall: .94, leaf: 1.12, tint: .1, flower: 9, twist: -2.4 } },
  { code: 'DEMO-042', holder: 'A. K.', uz: 'Veb-dizayn', en: 'Web design', hours: 72, date: '2026-05-14', tree: { seed: 42, wide: 1, tall: 1, leaf: 1, tint: 0, flower: 13, twist: 2.5 } },
  { code: 'DEMO-108', holder: 'D. R.', uz: 'Ma’lumotlar tahlili', en: 'Data analysis', hours: 120, date: '2026-06-20', tree: { seed: 7, wide: .86, tall: 1.08, leaf: .86, tint: -.12, flower: 20, twist: 3.2 } },
  { code: 'DEMO-205', holder: 'N. T.', uz: 'Mobil ilovalar', en: 'Mobile apps', hours: 84, date: '2026-09-08', tree: { seed: 25, wide: 1.16, tall: .88, leaf: .95, tint: .2, flower: 7, twist: 1.9 } },
  { code: 'DEMO-311', holder: 'B. X.', uz: '3D modellashtirish', en: '3D modelling', hours: 144, date: '2026-11-27', tree: { seed: 93, wide: .94, tall: 1.03, leaf: 1.24, tint: -.2, flower: 11, twist: -3 } },
];
export const CODE_LENGTH = 8;
const LETTER = /^[A-Z]$/, DIGIT = /^[0-9]$/;
const LOOKALIKE = { O: '0', Q: '0', I: '1', L: '1', Z: '2', S: '5', B: '8' }, REVERSE = { 0: 'O', 1: 'I', 2: 'Z', 5: 'S', 8: 'B' };

// Cyrillic letters that look like Latin ones: used for suggestions
const CYRILLIC = { А: 'A', В: 'B', Е: 'E', К: 'K', М: 'M', Н: 'H', О: 'O', Р: 'P', С: 'C', Т: 'T', Х: 'X', У: 'Y', І: 'I', Ѕ: 'S' };

// finds the code inside pasted text: "Code: demo – 042." -> "DEMO-042". null when there is none
export function extractCode(text) {
  const m = text.toUpperCase().replace(/[\u200B-\u200D\uFEFF\u00AD]/g, '').replace(/[‐-―−_]/g, '-'), h = '[\\p{L}\\p{N}]', q = (o) => m.match(new RegExp(`(?<!${h})(${h}{4})${o}(${h}{3})(?!${h})`, 'u'));
  const t = q('\\s*-\\s*') || (/^\s*\S+\s*\S*\s*$/.test(m) ? q('\\s*') : null); return t ? `${t[1]}-${t[2]}` : null;
}
// turns what was typed into the "DEMO-042" form; the caret position is returned too
export function normalizeCode(text, caret = text.length) {
  const strip = (s) => s.toUpperCase().replace(/[‐-―−_]/g, '-').replace(/[\s\u200B-\u200D\uFEFF\u00AD]/g, '');
  let beforeCaret = strip(text.slice(0, caret)), m = strip(text);
  if (m.length > 4 && !m.includes('-') && /[A-Z0-9]/.test(m[4])) { m = m.slice(0, 4) + '-' + m.slice(4); if (beforeCaret.length > 4) beforeCaret = beforeCaret.slice(0, 4) + '-' + beforeCaret.slice(4); }
  return { fullLength: m.length, code: m.slice(0, CODE_LENGTH), caret: Math.min(CODE_LENGTH, beforeCaret.length) };
}
// Format only: 4 letters, a hyphen, 3 digits. Says nothing about the registry.
export function checkFormat(code) {
  const error = [];
  [...code].forEach((b, i) => {
    const needed = i < 4 ? 'letter' : i === 4 ? 'hyphen' : 'digit', ok = needed === 'letter' ? LETTER.test(b) : needed === 'hyphen' ? b === '-' : DIGIT.test(b); if (ok) return;
    const l = CYRILLIC[b] || b, suggestion = needed === 'digit' ? LOOKALIKE[l] : needed === 'letter' ? CYRILLIC[b] || REVERSE[b] : '-';
    error.push({ i, b, needed, variety: LETTER.test(b) ? 'letter' : DIGIT.test(b) ? 'digit' : /\p{Script=Cyrillic}/u.test(b) ? 'cyrillic' : 'mark', suggestion: suggestion || null });
  });
  return { error, complete: code.length === CODE_LENGTH, valid: code.length === CODE_LENGTH && !error.length };
}
// Registry search: records are compared one by one. n: how many were looked at
export function findRecord(code, n = REGISTRY.length) { for (let i = 0; i < n; i++) if (REGISTRY[i].code === code) return i; return -1; }
