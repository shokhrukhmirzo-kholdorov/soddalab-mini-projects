// Chassis: aluminium frame, cross members, suspension arms, shock absorbers, half shafts.
import { paint, merge, box, tube, lathe, place, T } from './geo.js';
import { G_OLD, G_BACK, G_R } from './shape.js';

export function buildChassis() {
  const L = [], al = (g, r = .30) => L.push(paint(g, 0x9da2a9, { r, m: 1, kind: T.smooth })), qo = (g) => L.push(paint(g, 0x17181b, { r: .42, m: .7 })), n = (P, r, s = 24) => tube(P, r, s, 10);
  for (const s of [1, -1]) {
    // side members: wide in the middle, narrow at the ends
    al(box(1.50, .040, .085, .012).applyMatrix4(place(-.03, .176, s * .52)));
    al(n([[-.74, .176, s * .52], [-.94, .215, s * .47], [-1.16, .325, s * .36], [-1.70, .330, s * .34], [-1.92, .33, s * .36]], .030));
    al(n([[.70, .176, s * .52], [.88, .215, s * .47], [1.08, .325, s * .37], [1.55, .335, s * .36], [1.86, .34, s * .38]], .030));
  }
  for (const [x, z, y] of [[-1.90, .37, .33], [-1.18, .37, .325], [-.72, .52, .174], [-.24, .52, .174], [.22, .52, .174], [.68, .52, .174], [1.10, .38, .325], [1.84, .39, .34]]) al(box(.055, .036, z * 2, .012).applyMatrix4(place(x, y, 0)));
  // thin floor and center tunnel
  qo(box(1.40, .012, .98, .004).applyMatrix4(place(-.02, .160, 0)));
  al(box(1.62, .034, .10, .014).applyMatrix4(place(.06, .178, 0)), .36);
  for (let i = 0; i < 7; i++) qo(box(.10, .010, .32, .004).applyMatrix4(place(-.56 + i * .18, .170, .29))), qo(box(.10, .010, .32, .004).applyMatrix4(place(-.56 + i * .18, .170, -.29)));
  for (const gx of [G_OLD, G_BACK]) {
    const y = G_R;
    // differential and half shafts
    al(box(.24, .17, .22, .05).applyMatrix4(place(gx, y - .01, 0)), .4);
    for (let i = -2; i <= 2; i++) al(box(.21, .185, .010, .004).applyMatrix4(place(gx, y - .01, i * .034)), .4);
    for (const s of [1, -1]) {
      al(n([[gx, y, s * .10], [gx, y, s * .72]], .019, 4), .25);
      for (const z of [.17, .62]) qo(lathe([[.020, -.05], [.044, -.045], [.034, -.03], [.042, -.015], [.031, 0], [.038, .015], [.028, .03], [.022, .05]], 20).applyMatrix4(place(gx, y, s * z)));
      // upper and lower arm
      for (const e of [-1, 1]) { al(n([[gx + e * .20, .275, s * .36], [gx + e * .13, .262, s * .52], [gx + e * .02, .262, s * .70]], .0145)); al(n([[gx + e * .15, .505, s * .36], [gx + e * .09, .52, s * .50], [gx + e * .015, .515, s * .67]], .0120)); }
      al(box(.075, .30, .055, .02).applyMatrix4(place(gx, y, s * .70)), .35);
      // shock absorber and spring
      const A = [gx + .10, .29, s * .54], B = [gx + .07, .66, s * .40]; al(n([A, B], .013, 4), .2);
      const P = []; for (let i = 0; i <= 150; i++) { const u = i / 150, a = u * Math.PI * 2 * 7; P.push([A[0] + (B[0] - A[0]) * (.18 + .76 * u) + Math.cos(a) * .043, A[1] + (B[1] - A[1]) * (.18 + .76 * u), A[2] + (B[2] - A[2]) * (.18 + .76 * u) + Math.sin(a) * .043]); }
      L.push(paint(tube(P, .0065, 210, 6), 0xe59a1c, { r: .34, m: .6 }));
      al(n([[gx + .07, .66, s * .40], [gx + .07, .67, s * .28], [gx + .02, .52, s * .30], [gx, .335, s * .35]], .018));
    }
  }
  return merge(L);
}
