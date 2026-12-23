// The lot: an old rangefinder camera without a brand. Origin: the center of the base, the lens looks towards +z.
import * as THREE from 'three';
import { Assemble, KIND, slab, lathe, rounded, place, V, circle } from './geo.js';

const CHROME = 0xc9d2de, CHROME2 = 0x9aa3b0, BLACK = 0x15120f, LEATHER = 0x1b1613, D2 = Math.PI * 2, LANDSCAPE = -Math.PI / 2;
export const LENS_AT = { x: .13, y: .43, z: .705, r: .272 };   // the glass of the lens
const capsule = (w, d, o = 0) => { const r = d / 2 + o, q = [], n = 18; for (const [s, a0] of [[1, -Math.PI / 2], [-1, Math.PI / 2]]) for (let i = 0; i <= n; i++) { const a = a0 + i / n * Math.PI; q.push([s * (w / 2 - d / 2) + r * Math.cos(a), r * Math.sin(a)]); } return q; };
const knurl = (r, n, h) => { const q = []; for (let i = 0; i < n; i++) { const a = i / n * D2, p = D2 / n; for (const [b, k] of [[-.30, 0], [-.2, 1], [.2, 1], [.30, 0]]) q.push([(r - h + h * k) * Math.cos(a + b * p), (r - h + h * k) * Math.sin(a + b * p)]); } return q; };

export function buildCamera(mat, reflMat) {
  const Y = new Assemble(), W = 1.92, D = .50;
  const layer = (y0, y1, o, color, kind, b = .012) => Y.add(slab(capsule(W, D, o), [], y1 - y0, b), color, kind, place(0, (y0 + y1) / 2, 0, LANDSCAPE));
  layer(0, .075, .006, CHROME, KIND.chrome, .018); layer(.07, .655, -.004, LEATHER, KIND.leather, .003); layer(.645, .80, .008, CHROME, KIND.chrome, .022);
  layer(.652, .662, .016, CHROME2, KIND.chrome, .004); layer(.066, .076, .014, CHROME2, KIND.chrome, .003);
  // the housing of the viewfinder on top
  Y.add(slab([[-.36, 0], [.70, 0], [.70, .13], [.665, .165], [-.17, .165], [-.25, .12], [-.36, .10]], [], .40, .02), CHROME, KIND.chrome, place(.05, .79, -.005));
  const pane = (x, y, w, h, f, kind) => {
    Y.add(slab(rounded(w + .05, h + .05, .02), [rounded(w, h, .012)], .035, .008), CHROME2, KIND.chrome, place(x, y, .262));
    Y.add(slab(rounded(w + .01, h + .01, .01), [], .01, 0), f, kind, place(x, y, .256));
  };
  pane(.60, .868, .15, .098, 0x0a0a10, KIND.brass); pane(.335, .872, .135, .072, 0x2a2622, KIND.brass); pane(.02, .87, .052, .052, 0x08080c, KIND.brass);
  Y.add(slab(rounded(.085, .042, .006), [], .012, 0), 0x6d5b45, KIND.brass, place(.60, .868, .262));
  // the disc and levers on top
  const disk = (x, z, r, h, y = .80, n = 44) => {
    Y.add(slab(knurl(r, n, .008), [], h, .006), CHROME, KIND.chrome, place(x, y + h / 2, z, LANDSCAPE));
    Y.add(lathe([[r * .9, 0], [r * .86, .014], [r * .5, .018], [r * .46, .012], [0, .012]], 36), CHROME2, KIND.chrome, place(x, y + h, z));
  };
  disk(-.74, -.01, .135, .075); disk(-.45, .02, .105, .062); disk(.80, -.02, .085, .055); disk(-.585, -.12, .05, .05, .8, 24);
  Y.add(lathe([[.07, 0], [.07, .03], [.045, .04], [.045, .07], [.038, .078], [0, .07]], 28), CHROME, KIND.chrome, place(-.255, .80, .10));
  Y.add(slab([[0, -.03], [.27, -.016], [.29, 0], [.27, .016], [0, .03], [-.03, 0]], [], .018, .005), CHROME, KIND.chrome, place(-.74, .885, .0, LANDSCAPE, 0, .5));
  // small parts on the front
  const button = (x, y, r, h, z = .25) => Y.add(lathe([[r, 0], [r, h * .7], [r * .86, h], [r * .5, h], [r * .42, h * .82], [0, h * .8]], 28), CHROME, KIND.chrome, place(x, y, z, Math.PI / 2));
  button(-.47, .505, .062, .06); button(-.475, .285, .058, .085); button(-.56, .725, .036, .03, .255); button(-.335, .60, .03, .035); button(.74, .725, .024, .02, .255);
  Y.add(slab([[-.026, 0], [.026, 0], [.036, .21], [.02, .235], [-.02, .235], [-.036, .21]], [], .026, .008), CHROME, KIND.chrome, place(-.474, .28, .327));
  // strap rings
  for (const s of [-1, 1]) {
    Y.add(lathe([[.045, 0], [.045, .03], [.022, .036], [.022, .07], [.036, .078], [0, .09]], 20), CHROME, KIND.chrome, place(s * .955, .60, .05, 0, 0, -s * Math.PI / 2));
    Y.add(new THREE.TorusGeometry(.062, .0095, 8, 28), CHROME2, KIND.chrome, place(s * 1.035, .555, .05, 0, .35 * s, 0));
  }
  // lens: rings, a knurled wheel, a black cone inside
  const O = (z = 0) => place(LENS_AT.x, LENS_AT.y, z, Math.PI / 2);
  const ringPart = (l, color, kind = KIND.chrome, s = 96) => Y.add(lathe(l, s), color, kind, O(.25));
  ringPart([[.445, 0], [.445, .022], [.43, .034], [.375, .036], [.375, .06]], CHROME);
  ringPart([[.38, .055], [.38, .075], [.372, .082]], CHROME2);
  Y.add(slab(knurl(.405, 84, .014), [circle(.3, 40)], .092, .009), CHROME, KIND.chrome, place(LENS_AT.x, LENS_AT.y, .25 + .128));
  ringPart([[.386, .17], [.392, .176], [.392, .19], [.374, .198], [.362, .2], [.362, .232], [.378, .24]], CHROME2);
  Y.add(slab(knurl(.398, 118, .011), [circle(.3, 40)], .115, .008), CHROME, KIND.chrome, place(LENS_AT.x, LENS_AT.y, .25 + .294));
  ringPart([[.383, .348], [.383, .366], [.40, .374], [.408, .388], [.408, .43], [.40, .446], [.386, .455], [.368, .455], [.352, .445], [.345, .428]], CHROME, KIND.chrome, 128);
  const inside = [[.345, .432]]; for (let i = 0; i < 7; i++) { const r = .343 - i * .0095, z = .428 - i * .008; inside.push([r, z], [r - .0035, z - .008]); } inside.push([LENS_AT.r + .004, .372], [LENS_AT.r - .012, .36]);
  ringPart(inside, BLACK, KIND.black, 96);
  // focus lever
  Y.add(slab(rounded(.085, .06, .02), [], .05, .012), CHROME, KIND.chrome, place(LENS_AT.x - .405, LENS_AT.y + .06, .378, 0, 0, .15));
  const G = new THREE.Group(), body = new THREE.Mesh(Y.ready(), mat); body.castShadow = body.receiveShadow = true; G.add(body);
  // convex glass
  const sf = []; for (let i = 0; i <= 18; i++) { const a = i / 18; sf.push([LENS_AT.r * (1 - a), .095 * (1 - (1 - a) ** 2)]); }
  const g = lathe(sf, 64), sh = new THREE.Mesh(g, reflMat); sh.rotation.x = Math.PI / 2; sh.position.set(LENS_AT.x, LENS_AT.y, LENS_AT.z - .095); G.add(sh);
  return { G, glass: sh, center: V(LENS_AT.x, LENS_AT.y, LENS_AT.z) };
}
