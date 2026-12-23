// Warehouse state: cells, loads, gravity and the log. The panel and the 3D scene both read only from this model.
export const FACES = ['A', 'B', 'C', 'D'];
// Y: loaded, b: free, x: closed bay, S: yellow box. 4 cells a row, left to right and top to bottom, 01..16
const PLAN = {
  A: 'xYbY YxYx bYxY YxYb',
  B: 'YbSY xYYx YxbY xYYx',
  C: 'YYxb xYYx YbxY YxYx',
  D: 'YxYx xYbY YYxb xYYx',
};
// turn k: the number of quarter turns. With every quarter this face becomes "down"
export const GRAVITY_ORDER = ['A', 'C', 'D', 'B'];
export const YELLOW = { number: 'Q-117', kg: 12.4 };
export const mod4 = (k) => ((k % 4) + 4) % 4;
export const address = (i) => FACES[i >> 4] + '-' + String((i & 15) + 1).padStart(2, '0');
export const indexOf = (m) => FACES.indexOf(m[0]) * 16 + (+m.slice(2) - 1);
export const START = indexOf('B-03');

const TYPES = FACES.flatMap((y) => [...PLAN[y].replaceAll(' ', '')]);
export const isClosed = (i) => TYPES[i] === 'x';
export const isGray = (i) => TYPES[i] === 'Y';
const BOXES = TYPES.map((t, i) => (t === 'Y' ? i : -1)).filter((i) => i >= 0);

const START_TIME = 10 * 3600 + 41 * 60 + 8;
export const clockText = (s) => { const a = START_TIME + Math.floor(s); return [a / 3600 % 24, a / 60 % 60, a % 60].map((x) => String(Math.floor(x)).padStart(2, '0')).join(':'); };

export class Model {
  constructor(o) {
    this.place = o?.place ?? START;                  // the confirmed address of the yellow box
    this.lying = o?.lying ?? false;                 // has it fallen to the bottom of the cell (otherwise it stands on the shelf)
    this.byHand = o?.byHand ?? false;             // taken off the shelf, not placed yet
    this.k = o?.k ?? 0;                         // quarter turns
    this.log = (o?.log ?? []).map((x) => ({ ...x }));
  }
  duplicate() { return new Model(this); }
  gravity() { return GRAVITY_ORDER[mod4(this.k)]; }
  // closed | taken | old (the box was taken from here) | free
  state(i) { return isClosed(i) ? 'closed' : i === this.place ? (this.byHand ? 'old' : 'yellow') : isGray(i) ? 'taken' : 'free'; }
  // what happens on letting go: ok | taken | closed | gravity | old
  check(i) {
    const h = this.state(i);
    if (h === 'old' || h === 'yellow') return 'old';
    if (h !== 'free') return h;
    return address(i)[0] === this.gravity() ? 'ok' : 'gravity';
  }
  grab() { if (this.byHand) return false; this.byHand = true; return true; }
  returnIt() { this.byHand = false; }
  turn(d) { this.k += d; }
  arrange(i, time) {                              // placing is finished: the old cell becomes free at this moment
    if (this.check(i) !== 'ok') throw new Error('Cannot place the box: ' + address(i));
    this.log.push({ cameFrom: this.place, goesTo: i, fromLying: this.lying, time, undone: false });
    this.place = i; this.lying = true; this.byHand = false;
  }
  latest() { for (let i = this.log.length - 1; i >= 0; i--) if (!this.log[i].undone) return this.log[i]; return null; }
  undo() { const j = this.latest(); if (!j || this.byHand) return null; j.undone = true; this.place = j.cameFrom; this.lying = j.fromLying; return j; }
  tally() { const h = { free: 0, taken: 0, closed: 0 }; for (let i = 0; i < 64; i++) { const x = this.state(i); h[x === 'old' || x === 'yellow' ? 'taken' : x]++; } return h; }
}
export { BOXES };
