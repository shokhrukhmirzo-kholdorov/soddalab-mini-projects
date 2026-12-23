// Camera views: [target x, y, z, width needed, height needed, tilt, turn]. Portrait phones have their own
export const screenKindOf = () => (innerHeight > innerWidth && innerWidth < 820 ? 'tall' : 'wide');
const WIDE = {
  beginning: [0, .25, -.35, 6.6, 4.5, 25, 0], beginning2: [0, .22, -.25, 6.1, 4.1, 27, 3], nearby: [0, .16, .06, 2.5, 1.72, 41, 0], nearby2: [.02, .20, .0, 2.35, 1.6, 43, -7], nearby3: [0, .14, .04, 2.35, 1.6, 41, 5],
  root: [0, -.1, 1.3, 9.6, 5.5, 31, 0], root2: [0, -.1, 1.25, 9.2, 5.2, 31, 4], tree: [.12, 1.72, 0, 6.7, 4.9, 9, -3], tree2: [.1, 1.72, 0, 6.5, 4.75, 10, 7], water: [0, .1, -.15, 9.8, 5.3, 42, 0], watermark2: [0, .1, -.1, 9.5, 5.1, 43, 2],
};
const TALL = {
  beginning: [0, .25, -.2, 4.9, 5.2, 31, 0], beginning2: [0, .22, -.15, 4.7, 4.9, 33, 3], nearby: [0, .16, .04, 1.75, 2, 45, 0], nearby2: [.02, .16, .04, 1.62, 1.9, 43, -7], nearby3: [0, .14, .02, 1.66, 1.9, 45, 5],
  root: [0, -.1, 1.0, 7.4, 7, 39, 0], root2: [0, -.1, 1.0, 7, 6.6, 39, 4], tree: [.05, 1.7, 0, 6.5, 5, 10, -3], tree2: [.05, 1.7, 0, 6.3, 4.8, 11, 7], water: [0, .1, .1, 4.9, 7.6, 50, 0], watermark2: [0, .1, .1, 4.8, 7.4, 51, 2],
};
const path = (K) => [[0, K.beginning], [2.5, K.beginning2], [4.9, K.nearby], [9.2, K.nearby2], [15, K.nearby3], [17.6, K.root], [21.3, K.root2], [24.6, K.tree], [28.3, K.tree2], [31, K.water], [33.8, K.watermark2], [36.9, K.beginning], [37, K.beginning]];
export const CAMERA = { wide: { K: WIDE, path: path(WIDE) }, tall: { K: TALL, path: path(TALL) } };
// where the second sheet lies: side by side on a computer, one behind the other on a phone
export const PAIR = { wide: [[-2.32, .02], [2.32, .02]], tall: [[0, -2.25], [.03, 2.28]] };
