// The only price model: cards, coins, jars and the bill are all computed from it
export const MONTHS = 12;
export const PLANS = [
  { code: 'solo', monthly: 40000, discount: 10 },
  { code: 'team', monthly: 100000, discount: 20 },
  { code: 'company', monthly: 250000, discount: 25 },
];
// a coin = one monthly payment; how many coins the yearly plan equals and how many are left over
export function billFor(i) {
  const { code, monthly, discount } = PLANS[i], paidMonthly = monthly * MONTHS, gap = paidMonthly * discount / 100, yearly = paidMonthly - gap;
  return { code, monthly, discount, paidMonthly, yearly, gap, perMonth: yearly / MONTHS, coin: yearly / monthly, extra: gap / monthly };
}
// whole coins in the jar and the share of the cut coin
export function splitCoins(coin) { const whole = Math.floor(coin + 1e-9), share = +(coin - whole).toFixed(6); return { whole, share }; }
export const money = (n) => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, '\u00a0');
export const num = (n, lang) => { const s = String(+n.toFixed(1)); return lang === 'en' ? s : s.replace('.', ','); };
