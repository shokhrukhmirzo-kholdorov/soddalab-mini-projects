// Forward and inverse kinematics of the robot arm. In the plane: r is the distance from the center, y the height; the third dimension is the turn of the base.
import { ARM } from './measures.js';
const { x0, ye, l1, l2, lt } = ARM;
const clamp = (x) => Math.min(1, Math.max(-1, x));

// joint angles from the target (r, y) and the tool tilt psi; the elbow always stays up
export function inverse(r, y, psi) {
  const x = r - lt * Math.cos(psi) - x0, z = y - lt * Math.sin(psi) - ye;
  const d2 = x * x + z * z, d = Math.sqrt(d2), cb = (d2 - l1 * l1 - l2 * l2) / (2 * l1 * l2);
  const a2 = -Math.acos(clamp(cb));
  const a1 = Math.atan2(z, x) + Math.acos(clamp((l1 * l1 + d2 - l2 * l2) / (2 * l1 * d)));
  return { a1, a2, a3: psi - a1 - a2, reachable: cb >= -1 && cb <= 1 };
}
// grip point from the angles: checks the inverse solution
export function forward({ a1, a2, a3 }) {
  const b = a1 + a2, c = b + a3;
  return { r: x0 + l1 * Math.cos(a1) + l2 * Math.cos(b) + lt * Math.cos(c), y: ye + l1 * Math.sin(a1) + l2 * Math.sin(b) + lt * Math.sin(c), psi: c };
}
