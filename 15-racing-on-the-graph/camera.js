// Film time: cursor distance and camera keys (azimuth: 0 = front, 90 = side, 155 = back)
export const TOTAL = 37;
export const GATE = [{ t: .8, itemName: 'select' }, { t: 4.4, itemName: 'speed' }, { t: 9.7, itemName: 'brake' }, { t: 15.2, itemName: 'add' }, { t: 21.6, itemName: 'measure' }, { t: 28.3, itemName: 'finish' }, { t: 34.7, itemName: 'more' }];
export const LOOP = 35.95;                                              // behind the veil the state returns to the beginning

// monotone cubic: no breaks in speed and no extra swinging
export function smooth(q) {
  const n = q.length, d = [], m = []; for (let i = 0; i < n - 1; i++) d.push((q[i + 1][1] - q[i][1]) / (q[i + 1][0] - q[i][0]));
  for (let i = 0; i < n; i++) m.push(i === 0 || i === n - 1 || d[i - 1] * d[i] <= 0 ? 0 : 2 * d[i - 1] * d[i] / (d[i - 1] + d[i]));
  return (t) => { if (t <= q[0][0]) return q[0][1]; if (t >= q[n - 1][0]) return q[n - 1][1]; let i = 0; while (t > q[i + 1][0]) i++; const h = q[i + 1][0] - q[i][0], u = (t - q[i][0]) / h, a = u * u, b = a * u; return q[i][1] * (2 * b - 3 * a + 1) + m[i] * h * (b - 2 * a + u) + q[i + 1][1] * (3 * a - 2 * b) + m[i + 1] * h * (b - a); };
}
export const CURSOR = smooth([[0, 0], [1, 0], [4.4, 9], [6.1, 146], [8.2, 236], [8.9, 264], [10.2, 424], [14.6, 482], [15.4, 492], [18.2, 612], [21.6, 640], [23.2, 700], [28.3, 700], [30.4, 1074], [34.3, 1228], [35.9, 1256]]);
//  t: [azimuth, elevation angle, distance, look ahead, look up, how much it follows the tilt of the car]
const CAM_KEYS = [
  [0, [-3.5, 6, 15, 0, 1.45, 0]], [2.6, [-4.5, 6, 14, 0, 1.35, 0]], [4.4, [-3.5, 6.5, 14.5, 0, 1.4, 0]], [6.2, [70, 4, 27, 4, 3.2, 0]], [7.6, [86, -5, 34, 6, 3.4, 0]], [8.8, [86, -4, 33, 5, 2.4, 0]],
  [10.2, [48, 13, 8.8, .45, .42, 1]], [12.4, [41, 11, 8.0, .6, .42, 1]], [14.6, [48, 13, 9.0, .45, .42, 1]], [17.0, [86, -1, 42, 2, 3.0, 0]], [19.6, [90, -4, 44, 2, 3.6, 0]], [21.6, [91, -4, 42, 2, 3.4, 0]],
  [23.2, [90, -3, 31, 0, 2.5, 0]], [28.3, [88, -3, 28, 0, 2.5, 0]], [30.2, [146, 12.5, 32, 9, 2.0, 0]], [32.6, [148, 12.5, 29, 8, 2.8, 0]], [35.0, [156, 11.5, 29, 8, 3.2, 0]], [35.94, [160, 11, 30, 8, 3.2, 0]],
];
const CURVES = [0, 1, 2, 3, 4, 5].map((k) => smooth(CAM_KEYS.map(([t, q]) => [t, q[k]])));
export const cam = (e) => CURVES.map((f) => f(e));
