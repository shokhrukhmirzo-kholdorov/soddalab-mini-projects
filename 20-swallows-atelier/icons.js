// Small drawings on the docket: cloth sample, cut, lapel, button
const svg = (vb, inside) => `<svg viewBox="${vb}" aria-hidden="true" focusable="false">${inside}</svg>`;
const S = 'fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"';
const clothDrawing = {
  navy: ['#24315a', '<path d="M-2 10L10 -2M4 16L16 4" stroke="#43548a" stroke-width="2"/>', 12, 12],
  grey: [
    '#4a4d54', '<path d="M8 0V16" stroke="#c9ccd2" stroke-width="1.4"/><path d="M0 4H16M0 12H16" stroke="#41444a" stroke-width="1"/>', 16, 16
  ],
  tweed: ['#6b4a2f', '<path d="M0 8L8 0L16 8M0 16L8 8L16 16" fill="none" stroke="#b48f62" stroke-width="2.2"/>', 16, 8],
  green: [
    '#1f4a38', '<path d="M7 0V28M0 7H28" stroke="#6fae8c" stroke-width="2"/><path d="M21 0V28M0 21H28" stroke="#b08a3c" stroke-width="1.2"/>',
    28, 28
  ],
};
export const cloth = (n) => {
  const [r, p, w, h] = clothDrawing[n];
  return `<svg aria-hidden="true" focusable="false"><defs><pattern id="mp-${n}" width="${w}" height="${h}" patternUnits="userSpaceOnUse"><rect width="${w}" height="${h}" fill="${r}"/>${p}</pattern></defs><rect width="100%" height="100%" fill="url(#mp-${n})"/></svg>`;
};
const cutShape = { slim: [15, 11.5, 14.5, 57], classic: [15.5, 14, 16, 60], relaxed: [16.5, 16.5, 18.5, 65] };
export const cut = (n) => {
  const [y, b, e, u] = cutShape[n], X = (k, x) => 32 + k * x;
  const side = (k) => `M${X(k, 5)} 8L${X(k, y)} 13Q${X(k, y - 1.5)} 24 ${X(k, b)} 34Q${X(k, b + .5)} 46 ${X(k, e)} ${u}L${X(k, 5)} ${u}Q${X(k, 0)} ${u - 6} 32 42M${X(k, 5)} 8L32 32`;
  return svg('0 0 64 70', `<path d="${side(1)}${side(-1)}M32 32V42" ${S}/>`);
};
const lapelDrawing = {
  notch: 'M37 6L32 46L46 27L52 18L45 16.5L48 10L41 6', peak: 'M37 6L32 46L47 28L58 9L46.5 15L47.5 10L41 6',
  shawl: 'M37 6L32 46Q52 28 50 16Q49 9 41 6'
};
export const lapel = (n) => {
  const y = `<path d="${lapelDrawing[n]}" fill="currentColor" fill-opacity=".16" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>`;
  return svg('4 0 56 50', `${y}<g transform="matrix(-1 0 0 1 64 0)">${y}</g>`);
};
const buttonDrawing = {
  horn: ['#8a4a20', '#3a1a0a', '#c98a4c'], pearl: ['#f3ece4', '#b9aeb4', '#ffffff'], brass: ['#d9a245', '#7a4d12', '#ffe2a0'],
  black: ['#26262e', '#08080b', '#7c7c88']
};
export const buttons = (n) => {
  const [a, b, c] = buttonDrawing[n],
    t = [[19, 19], [29, 19], [19, 29], [29, 29]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="2.9" fill="#120a06"/>`).join('');
  return svg('0 0 48 48',
    `<circle cx="24" cy="24" r="21" fill="${b}"/><circle cx="24" cy="23.4" r="19.6" fill="${a}"/><circle cx="24" cy="24" r="13.5" fill="${b}" fill-opacity=".35"/><path d="M9 17A17 17 0 0 1 30 7.4" fill="none" stroke="${c}" stroke-width="2.4" stroke-linecap="round"/>${t}<path d="M19 19L29 29M29 19L19 29" stroke="#e0a030" stroke-width="2.2"/>`);
};
