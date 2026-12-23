// Timetable of the arm, the dial and the dome: everything is a pure function of v
import { ease, keys, lerp } from '../shared/utils.js';
import { SLOT, HOLD, HOLD_Y, R_SLOT } from './measures.js';
import { inverse } from './kinematics.js';
import { Q_BLOCK, Q_KEY, Q_OPENED } from './robot.js';

const G = Math.PI / 180, TOP = 1.62, LOW = HOLD_Y - SLOT.depth, STRIKE = .54;
export const REST = 78 * G;                                            // the resting direction (to the right)
const FOLDED_UP = { a1: 122 * G, a2: -138 * G, a3: -66 * G, q: .1 };
const Y = [[8.9, 2.35], [10.5, 1.25], [11.5, LOW], [12, LOW], [13.5, TOP], [15, TOP], [15.95, STRIKE], [16.12, STRIKE + .1], [16.3, STRIKE], [16.55, STRIKE], [17.6, TOP], [23, TOP], [24.3, LOW], [25.9, LOW], [27.2, 1.5], [27.9, 1.5], [29.5, 3.3], [34.6, 3.3], [35.6, 2.35]];
const R = [[8.9, 3.5], [10.5, R_SLOT], [12, R_SLOT], [13.5, 4.68], [15, 4.68], [15.7, R_SLOT], [16.6, R_SLOT], [17.6, 4.68], [23, 4.68], [23.7, R_SLOT], [25.9, R_SLOT], [27.2, 4.6], [27.9, 4.6], [29.5, 3.45], [34.6, 3.45], [35.6, 3.5]];
const PSI = [[8.9, -62 * G], [10.4, HOLD], [12.2, HOLD], [13.5, -62 * G], [15, -62 * G], [15.6, HOLD], [16.6, HOLD], [17.6, -62 * G], [23, -62 * G], [23.6, HOLD], [26, HOLD], [27.9, -62 * G], [29.5, -3 * G], [34.6, -3 * G], [35.6, -62 * G]];
const Q = [[8.9, .3], [10, Q_OPENED], [11.5, Q_OPENED], [11.95, Q_BLOCK], [25.3, Q_BLOCK], [25.8, Q_OPENED], [28.2, Q_OPENED], [29.2, .22], [30.9, .22], [31.4, Q_KEY], [34.1, Q_KEY], [34.6, .22], [35.4, .3]];
export const HOLDING = 11.95, LOWERING = 25.3;                           // the block is in the gripper during this interval

export function armPose(v, s) {
  const alive = ease(8, 8.8, v) * (1 - ease(34.4, 35, v)) * (1 - ease(10.4, 11, v) * (1 - ease(13, 13.6, v))) * (1 - ease(14.9, 15.1, v) * (1 - ease(17.5, 18, v))) * (1 - ease(22.9, 23.1, v) * (1 - ease(26.6, 27.4, v)));
  const y = keys(v, Y) + s.wave(9) * .022 * alive, r = keys(v, R) + s.wave(7, 1) * .014 * alive;
  const k = inverse(r, y, keys(v, PSI)), f = Math.max(1 - ease(5.8, 8, v), ease(35.2, 36.8, v)), nudge = ease(3, 3.18, v) * (1 - ease(3.2, 3.75, v));
  const m = (n) => lerp(k[n], FOLDED_UP[n], f);
  return {
    a1: m('a1') + nudge * .02, a2: m('a2') + nudge * .035, a3: m('a3') + nudge * .09 * Math.sin(v * 24), q: lerp(keys(v, Q), FOLDED_UP.q, f),
    inSlot: ease(9, 10.5, v) * (1 - ease(27.9, 29.3, v)), reachable: k.reachable, target: { r, y },
  };
}
export const timeline = (v) => ({
  dome: keys(v, [[4.3, 0], [7.4, 13], [35.9, 13], [37.8, 0]]),
  arc: ease(5.4, 7.2, v) * (1 - ease(35.4, 36.8, v)),
  spin: ease(3.95, 5.35, v),
  dayK: ease(4, 5.4, v) * (1 - ease(34.5, 35.9, v)),                        // how booked the chosen day is
  mine: ease(9.1, 10.3, v) * (1 - ease(34.3, 35.5, v)),
  mineGlow: ease(24, 24.7, v) * (1 - ease(34.2, 35.2, v)),
  red: ease(15.15, 15.9, v) * (1 - ease(34.3, 35.5, v)),
  keys: ease(29.6, 30.9, v) * (1 - ease(34.1, 34.9, v)),
  lamp: ease(2.95, 3.25, v) * (1 - ease(36, 37, v)),
  near: ease(9.2, 11.3, v) * (1 - ease(27.5, 29.4, v)),
});
