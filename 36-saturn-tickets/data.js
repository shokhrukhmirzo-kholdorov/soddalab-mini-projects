// Sample data: showings, taken seats, price, and the search for the best pair
export const ROW = ['A', 'B', 'C', 'D', 'E', 'F'], COLUMN = 8, PRICE = 45000, MANY = 4;
// '#' taken, '.' free; line = row (A is close to the screen), character = seat 1..8
export const SHOWINGS = [
  { id: '14:00', hall: 1, taken: ['........', '...#....', '.##.....', '......##', '........', '#.......'] },
  { id: '16:45', hall: 2, taken: ['#.##.#.#', '.#.##.##', '##.##.#.', '#.####.#', '.##.#.##', '##.#.##.'] },
  { id: '19:30', hall: 1, taken: ['........', '..#.##..', '..###...', '.#####..', '...##...', '....#..#'] },
  { id: '22:10', hall: 2, taken: ['.....##.', '..##....', '####.#..', '...#...#', '.##.....', '........'] },
];
export const findShowing = (id) => SHOWINGS.find((s) => s.id === id) || null;
export const seatName = (i) => ROW[Math.floor(i / COLUMN)] + (i % COLUMN + 1);
export const seatNumber = (n) => ROW.indexOf(n[0]) * COLUMN + Number(n.slice(1)) - 1;
export const isTaken = (s, i) => !!s && s.taken[Math.floor(i / COLUMN)][i % COLUMN] === '#';
export const freeCount = (s) => s.taken.join('').split('.').length - 1;
export const TOTAL_SEAT = ROW.length * COLUMN;

// Rating of a pair: distance from the axis of the hall and from the best row (between C and D, closer to C). Smaller is better.
const CENTER = (COLUMN + 1) / 2, COMFY = 2.2, ROW_WEIGHT = 1.1;
export const pairRatingOf = (q, j) => Math.abs(j + 1.5 - CENTER) + Math.abs(q - COMFY) * ROW_WEIGHT;
export function bestPair(s) {
  let most = null, rating = Infinity;
  for (let q = 0; q < ROW.length; q++) for (let j = 0; j < COLUMN - 1; j++) {
    const a = q * COLUMN + j; if (isTaken(s, a) || isTaken(s, a + 1)) continue;
    const b = pairRatingOf(q, j); if (b < rating - 1e-9) { rating = b; most = [a, a + 1]; }
  }
  return most;
}
export const price = (n) => String(n).replace(/\B(?=(\d{3})+$)/g, ' ');
// the ticket number is computed from the choice
export const ticketNumberOf = (s, t) => `${s.hall}${s.id.replace(':', '')}-${t.map(seatName).join('')}`;
