// Timetable of the events: every movement is a pure function of v (event time)
import { ease, keys } from '../shared/utils.js';

export const TOTAL = 38;
export const GATE = [
  { t: 2.2, heading: 'code' }, { t: 4.2, heading: 'knot' }, { t: 9.2, heading: 'sorting' }, { t: 15.2, heading: 'bridge' },
  { t: 21.2, heading: 'door' }, { t: 28.2, heading: 'received' }, { t: 34.4, heading: 'more' },
];
// the moment that shows the place of each record in the city
export const STATION_V = [8.9, 14.6, 20.4, 26.2];
export const STATION_TITLE = ['knot', 'sorting', 'bridge', 'door'];
export const SWAP = 36.45;   // the moment the cardboard folds are completely closed inside the box

export const WRITE = [.5, 1.7];  // the code is typed in the demo
export const typingIn = (v, n) => v > SWAP ? 0 : Math.round(ease(WRITE[0], WRITE[1], v) * n);

// the parcel slides from the depth of the table into the light (0 -> 1) and returns at the end
export const slip = (v) => ease(2.2, 3.7, v) * (1 - ease(36.5, 37.9, v));
export const untying = (v) => v > 28 ? 1 : ease(4.3, 5.55, v) * .5 + Math.min(1, Math.max(0, (v - 4.3) / 1.25)) * .5;
export const ipPulling = (v) => 1 - ease(9.3, 10.9, v);

// city: 0 folded, 1 upright
export const cityK = (v) => v > SWAP ? 0 : ease(6.2, 8.8, v) * (1 - ease(29.2, 30.7, v));

// stage of the way: 0 accepted, 1 sorting, 2 bridge, 3 door
export const pathU = (v) => v > SWAP ? 0 : keys(v, [[8.3, 0], [8.9, .12], [9.3, .14], [11, 1], [11.3, 1], [14.6, 1.265], [15.3, 1.265], [19.7, 2], [21.3, 2], [24.6, 3]]);

export const giftK = (v) => ease(24.8, 26, v);          // from the van to the threshold
export const largeK = (v) => ease(28.5, 32.5, v);         // tiny box -> real parcel
export const departureK = (v) => keys(v, [[28.3, 0], [30.4, .73], [31.4, .81], [32.6, 1], [34.6, 1], [36.3, 2]]);   // the van comes down to the table and then leaves

export const phase = (v) => {
  let b = 0;
  for (const t of [4, 9, 15, 21, 28]) if (v >= t) b++;
  return b;
};
