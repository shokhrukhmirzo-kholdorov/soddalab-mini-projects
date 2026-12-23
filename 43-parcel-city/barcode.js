// Code 39 barcode: the bars are computed from the code itself
const C39 = {
  0: 'nnnwwnwnn', 1: 'wnnwnnnnw', 2: 'nnwwnnnnw', 3: 'wnwwnnnnn', 4: 'nnnwwnnnw', 5: 'wnnwwnnnn', 6: 'nnwwwnnnn', 7: 'nnnwnnwnw', 8: 'wnnwnnwnn', 9: 'nnwwnnwnn',
  U: 'wwnnnnnnw', Z: 'nwwnwnnnn', '-': 'nwnnnnwnw', '*': 'nwnnwnwnn',
};

export function barcode(code) {
  const r = []; let x = 0;
  for (const b of `*${code}*`) {
    [...C39[b]].forEach((c, i) => { const w = c === 'w' ? 2.6 : 1; if (i % 2 === 0) r.push([x, w]); x += w; });
    x += 1;
  }
  return { r, breadth: x };
}
