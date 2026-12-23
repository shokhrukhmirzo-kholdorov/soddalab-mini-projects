// Shared sizes (1 unit = 10 cm) and story times. The surface of the blocks is y = 0.
export const TOTAL = 38, COVER = 32;
export const COUNT = 16, CLOCK0 = 7;                       // from 07:00 to 23:00, one hour each
export const STEP = Math.PI * 2 / COUNT;
export const angle = (k) => (k - 3.5) * STEP;         // 0 = towards the viewer, grows to the right
export const HUB = { r: 2.62, y: .14 };
export const BLOCK = { r1: 2.72, r2: 5.5, thick: .8, center: 4.02, spread: .78 };
export const SLOT = { depth: .24, long: 1.5, inside: .205, outer: .375 };
export const GLASS = { long: 1.36, inside: .165, outer: .325, tall: .55, narrow: .2 };
export const FLOOR = -1.12;
export const R_SLOT = BLOCK.center + BLOCK.spread;         // center of a slot when the blocks are spread

// Robot: shoulder center (X0, YE), links L1 and L2, LT from the wrist to the grip point
export const ARM = { x0: .3, ye: HUB.y + 1.45, l1: 2.35, l2: 2.3, lt: 1.7 };
export const HOLD = -72 * Math.PI / 180;                  // tilt while gripping
export const HOLD_Y = .42;                                // from the bottom of the block to the grip point

// Step gates: in manual mode the visitor is awaited here
export const GATE = [
  { t: 3, title: 'equipment' }, { t: 3.9, title: 'day' }, { t: 8.9, title: 'clock' }, { t: 14.95, title: 'confirm' },
  { t: 21, title: 'next' }, { t: 27.9, title: 'pass' }, { t: 34, title: 'fresh' },
];
