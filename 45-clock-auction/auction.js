// Rules of the auction. Price, leader, winner, history and the height of the coins are computed from this state only.
export const HEAD = 800000, STEP = 50000, MOST = 1200000, TIME = 35;
export const ANSWER = 6;            // the bidder run by the program answers this many seconds after you
export const OPENING = 23;          // when nobody bids, it opens the bidding at this second
export const BORDER = [900000, 1050000, 950000, 1100000];   // the highest price of the program's bidder, different in every auction
export const COIN = 10000;        // one coin: every 10,000 UZS above the starting price

export const newAuction = (round = 0) => ({ round, offers: [] });
export const latest = (h) => h.offers.at(-1) || null;
export const price = (h) => latest(h)?.price ?? HEAD;
export const leader = (h) => latest(h)?.who ?? null;
export const lowestBid = (h) => price(h) + STEP;
export const ownBid = (h, who) => h.offers.reduce((a, t) => (t.who === who ? t.price : a), HEAD);
export const coin = (n) => Math.max(0, (n - HEAD) / COIN);

// the next bid of the program's bidder (or null)
export function nextBid(h) {
  const o = latest(h), border = BORDER[h.round % BORDER.length];
  if (!o) return { who: 'rival', price: HEAD + STEP, t: OPENING };
  if (o.who !== 'you') return null;
  const t = o.t + ANSWER, n = o.price + STEP;
  return n <= border && t < TIME ? { who: 'rival', price: n, t } : null;
}

// runs the auction up to second e: bids made while the page was hidden are recorded with their own second too
export function move(h, e) {
  for (let n = nextBid(h); n && n.t <= Math.min(e, TIME); n = nextBid(h)) h.offers.push(n);
  return h;
}

// your bid: 'ok' or the reason for the refusal
export function offer(h, e, n) {
  move(h, e);
  if (e >= TIME) return 'finished';
  if (leader(h) === 'you') return 'leader';
  if (!Number.isFinite(n) || n % STEP) return 'badStep';
  if (n < lowestBid(h)) return 'low';
  if (n > MOST) return 'high';
  h.offers.push({ who: 'you', price: n, t: e });
  return 'ok';
}
