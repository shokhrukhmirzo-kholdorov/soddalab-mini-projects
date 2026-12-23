// Size chart. The limits are in millimeters (whole numbers): no gaps between the ranges and no overlap.
export const CHART = [[36, 226, 232], [37, 233, 239], [38, 240, 245], [39, 246, 252], [40, 253, 259], [41, 260, 265], [42, 266, 272],
  [43, 273, 279], [44, 280, 285], [45, 286, 292], [46, 293, 299]].map(([eu, a, b]) => ({ eu, a, b }));
export const MOST_SMALL = CHART[0].a, MOST_LARGE = CHART.at(-1).b;

// text -> { mm } or { error: 'empty' | 'count' (not a number) | 'small' | 'large' }. Both a comma and a point work; rounded to 0.1 cm
export function readLength(text) {
  const s = String(text ?? '').trim().replace(/\s*(sm|cm)\.?$/i, '').trim();
  if (!s) return { error: 'empty' };
  if (!/^\d+([.,]\d*)?$/.test(s) || s.length > 8) return { error: 'amount' };
  const mm = Math.round(Number(s.replace(',', '.')) * 10 + 1e-7);
  if (mm < MOST_SMALL) return { error: 'small', mm };
  if (mm > MOST_LARGE) return { error: 'large', mm };
  return { mm };
}
export const euTop = (mm) => CHART.find((q) => mm >= q.a && mm <= q.b)?.eu ?? null;
export const row = (eu) => CHART.find((q) => q.eu === eu);
export function recommendation(left, right) { return left && right ? euTop(Math.max(left, right)) : null; }
export const smText = (mm, en) => (mm / 10).toFixed(1).replace('.', en ? '.' : ',');
