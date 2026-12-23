// Colors of the editor and the list of commands
const X = (s) => s.split(' ').map((h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)));
const TITLE = ['background', 'head', 'draw', 'text', 'soft', 'keys', 'line', 'amount', 'fun', 'comment', 'accent', 'chosen'];
const COLOR = {
  night: X('#0b1020 #111831 #25305a #e6ebfb #8c9ac4 #7fb0ff #8fe0c0 #ffc18a #b6c8ff #8795bd #4aa3ff #1c2b57'),
  desert: X('#22130a #2f1b0d #5c3a1d #fdeed6 #cda67a #ffb454 #f3d08a #ff9d7a #ffd9a0 #c29a6c #ffb13d #5a3513'),
  sea: X('#04212b #06303d #14566a #e0fbfa #84bcc4 #5fe3e0 #a8f0b8 #ffb79a #9fdcff #7db4bc #37dbe0 #0c4c5e'),
  snow: X('#1b2836 #243547 #4a627c #f6fbff #a9bfd4 #a8d8ff #c9f0e2 #ffd3b0 #dcebff #a1b7cc #bfe4ff #3a536d'),
};
export const THEMES = ['desert', 'sea', 'snow', 'night'];
export const COMMANDS = [
  ...THEMES.map((m) => ({ id: m, theme: m })),
  ...['large', 'little', 'number', 'comment', 'duplicate', 'load', 'restore'].map((id) => ({ id })),
];
export const name = (M, b) => (b.theme ? `${M.theme}: ${M.themes[b.theme]}` : M.command[b.id]);
const simple = (s) => s.toLowerCase().replace(/[‘’'`ʻ]/g, '').replace(/\s+/g, ' ').trim();
// every typed word has to match the start of a word in the command
export function filter(M, word) {
  const q = simple(word).split(' ').filter(Boolean);
  return COMMANDS.filter((b) => {
    const s = simple(name(M, b)).split(/[ :]+/);
    return q.every((x) => s.some((y) => y.startsWith(x.replace(':', ''))));
  });
}
// P: shares of water, sand and snow -> CSS variables
export function colors(P) {
  const w = P.w, q = P.q * (1 - w),
    v = { sea: w, desert: q * (1 - P.snow), snow: q * P.snow, night: Math.max(0, 1 - w - q) }, r = {};
  TITLE.forEach((n, i) => { r[n] = [0, 1, 2].map((k) => Math.round(Object.keys(v).reduce((a, m) => a + v[m] * COLOR[m][i][k], 0))); });
  return r;
}
