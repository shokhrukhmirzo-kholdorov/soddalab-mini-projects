// Station: plated ring, five struts, hub with several levels, masts and an antenna
import * as THREE from 'three';
import { mulberry32 } from '../shared/utils.js';
import { Assembly, lathe, shell, shift, mirror, box, cylinder, tube, place, radial } from './parts.js';
import { KIND } from './materials.js';

export const RH = 5, STRUT = 5, PORT_AZ = Math.PI / STRUT;   // radius of the ring; the port is between two struts
const D = Math.PI * 2, SEG = 50, STEP = D / SEG;
const TOP = [[.50, .10], [.55, .17], [.47, .35], [.30, .45], [-.24, .45], [-.43, .33], [-.52, .15], [-.48, .10]];
// open bay: no outer wall
const SHORT = [[.44, .37], [.30, .45], [-.24, .45], [-.43, .33], [-.52, .15], [-.48, .10]];

function ring(Y, r) {
  const ash = () => { const k = .84 + r() * .2; return [k, k, k * (1 + r() * .03)]; };
  Y.add(
    'black',
      lathe(
        shift([[.40, -.33], [.40, .33], [.24, .40], [-.34, .30], [-.40, 0], [-.34, -.30], [.24, -.40]], RH), 0, D, 150
      ),
      null, [.42, .44, .5]
  );
  for (let i = 0; i < SEG; i++) {
    const a = i * STEP, inside = i % 10, bay = inside === 2 || inside === 7, arrow = inside === 0, q = .0042,
      L = bay ? SHORT : TOP, lift = (r() - .5) * .014;
    for (const P of [L, null]) {
      const K = P ? shell(P, .05) : mirror(shell(L, .05));
      Y.add('white', lathe(shift(K, RH + lift), a - STEP / 2 + q, a + STEP / 2 - q, 4), null, ash());
    }
    if (r() < .75) {
      const b = a + (r() - .5) * STEP * .4, w = STEP * (.12 + r() * .16), x0 = -.2 + r() * .1, x1 = .08 + r() * .2;
      Y.add(
        'white', lathe(shift([[x1, .44], [x1 - .012, .468], [x0 + .012, .468], [x0, .44]], RH + lift), b - w, b + w, 3),
          null, ash()
      );
    }
    if (r() < .4) Y.add(
      'black', box(.10 + r() * .1, .04, .12 + r() * .16, .012),
        radial(a + (r() - .5) * STEP * .5, RH - .1 + r() * .2, .475), [.9, .9, 1]
    );
    // outer and inner band: lights inside a dark groove
    if (!bay) {
      Y.add(
        'ray', box(.02, .045, RH * STEP * (.5 + r() * .3)), radial(a, RH + .415, 0),
          [r() < .45 ? KIND.blue : KIND.pane, .9, r()]
      );
    } else for (const s of [-1, 1]) {
      Y.add('white', box(.12, .66, .05, .02), radial(a + s * (STEP / 2 - .006), RH + .47), [.8, .8, .84]);
    }
    if (bay) {
      for (let j = 0; j < 15; j++) {
        const w = .05 + r() * .12, h = .04 + r() * .14, d = .03 + r() * .08;
        Y.add(
          'black', box(d * 1.6, h, w, .008), radial(a + (r() - .5) * STEP * .8, RH + .41 + d * .3, (r() - .5) * .52),
            [.7 + r() * .7, .7 + r() * .7, .8 + r() * .7]
        );
      }
      for (let j = 0; j < 7; j++) Y.add(
        'ray', box(.02, .022, .06 + r() * .1), radial(a + (r() - .5) * STEP * .7, RH + .47, -.2 + j * .066),
          [r() < .45 ? KIND.blue : KIND.yellow, .8 + r() * .5, r()]
      );
      Y.add('black', tube([0, -.22, -.26], [0, -.22, .26], .022), radial(a, RH + .47), [1.2, 1.2, 1.3]);
    }
    Y.add(
      'ray', box(.02, .03, RH * STEP * .5), radial(a, RH - .425, -.02), [r() < .55 ? KIND.blue : KIND.pane, .75, r()]
    );
    if (inside === 5) Y.add(
      'black',
        lathe(
          shift([[.58, -.2], [.60, -.12], [.60, .12], [.58, .2], [.46, .2], [.46, -.2]], RH), a - STEP * .16,
            a + STEP * .16, 3
        ),
        null, [.8, .82, .9]
    );
    if (arrow) {   // joint where a strut is attached
      for (const s of [-1, 1]) Y.add(
        'white',
          lathe(
            shift(
              shell(
                [[.60, -.18], [.58, .22], [.49, .40], [.32, .50], [-.26, .50], [-.50, .37], [-.60, .16], [-.60, -.18]],
                  .09
              ),
                RH
            ),
              a + s * .052 - .012, a + s * .052 + .012, 2
          ),
          null, [.86, .87, .92]
      );
      Y.add('white', box(.34, .62, .62, .05), radial(a, RH - .56), [.95, .96, 1]);
      Y.add('black', box(.16, .44, .74, .03), radial(a, RH - .62), [.8, .8, .9]);
    }
  }
}

function struts(Y, r) {
  for (let i = 0; i < STRUT; i++) {
    const a = i * D / STRUT, J = (x, y, z) => radial(a, x, y, place(0, 0, z));
    Y.add('black', box(2.9, .17, .20, .02), radial(a, 2.95), [.6, .62, .7]);
    for (let j = 0; j < 6; j++) {
      const x = 1.78 + j * .435, k = .84 + r() * .18;
      for (const s of [-1, 1]) Y.add('white', box(.42, .115, .34, .028), J(x, s * .125, 0), [k, k, k]);
      if (j % 2 === 0) for (const s of [-1, 1]) Y.add(
        'ray', box(.26, .028, .012), J(x, 0, s * .108), [j === 2 ? KIND.pane : KIND.blue, .9, r()]
      );
      Y.add('black', box(.05, .30, .39, .012), J(x + .218, 0, 0), [.9, .92, 1]);
      if (r() < .7) Y.add(
        'black', box(.12 + r() * .1, .035, .1 + r() * .08, .01), J(x, .195, (r() - .5) * .14), [1, 1, 1.1]
      );
    }
    for (const s of [-1, 1]) Y.add(
      'metal', tube([1.6, 0, s * .235], [4.35, 0, s * .235], .026), new THREE.Matrix4().makeRotationY(-a),
        [.9, .9, .95]
    );
    Y.add('white', box(.36, .46, .52, .05), J(1.72, 0, 0), [.92, .93, .97]);
    Y.add('black', box(.10, .54, .60, .03), J(1.93, 0, 0), [.9, .9, 1]);
  }
}

// level: plates around a circle
function story(Y, r, L, n, q = .05, labelSpots = .012) {
  for (let i = 0; i < n; i++) {
    const k = .86 + r() * .17;
    Y.add(
      'white', lathe(shell(L, q), i * D / n + labelSpots, (i + 1) * D / n - labelSpots, Math.max(2, Math.round(60 / n))), null,
        [k, k, k * 1.02]
    );
  }
}
function windows(Y, r, R, y, h, n, kind = KIND.pane, power = 1.25) {
  for (let i = 0; i < n; i++) {
    const a = (i + .5) * D / n;
    Y.add('ray', box(.02, h, R * D / n * .80), radial(a, R, y), [kind, power, r()]);
    if (i % 3 === 0) Y.add('black', box(.07, h * 1.25, .035, .006), radial(i * D / n, R + .012, y), [1, 1, 1.1]);
  }
}
function center(Y, r) {
  const black = (P, n = 72) => Y.add('black', lathe(P, 0, D, n), null, [.62, .64, .72]);
  black([[0, -.62], [1.0, -.62], [1.50, -.30], [1.52, .30], [1.05, .62], [0, .62]]);
  story(Y, r, [[1.62, .17], [1.60, .30], [1.30, .50], [1.02, .62]], 15);
  story(Y, r, [[1.0, -.62], [1.28, -.50], [1.60, -.32], [1.62, -.19]], 15);
  for (const y of [.165, -.185]) Y.add(
    'black', lathe([[1.655, y - .02], [1.665, y], [1.655, y + .02], [1.5, y + .02], [1.5, y - .02]], 0, D, 96), null,
      [1, 1, 1.1]
  );
  windows(Y, r, 1.535, .015, .23, 66); windows(Y, r, 1.33, -.535, .03, 30, KIND.blue, 1);
  for (let i = 0; i < 26; i++) Y.add(
    'black', box(.08 + r() * .14, .05, .06 + r() * .14, .012),
      radial(r() * D, 1.12 + r() * .3, .60 - r() * .02, place(0, -.04, 0, 0, 0, -.62)), [1, 1, 1.12]
  );
  // upper levels
  black([[0, .6], [.90, .6], [.90, .86], [.52, 1.0], [.52, 1.18], [0, 1.2]]);
  story(Y, r, [[.99, .62], [.99, .70]], 12);
  story(Y, r, [[.985, .82], [.93, .90], [.60, 1.02]], 12);
  windows(Y, r, .915, .765, .075, 40, KIND.pane, 1.1);
  story(Y, r, [[.60, 1.05], [.60, 1.13], [.50, 1.22], [.30, 1.27]], 8);
  windows(Y, r, .545, 1.035, .03, 18, KIND.blue, 1.1);
  // upper mast
  Y.add('white', cylinder(.25, .22, .55, 10), place(0, 1.50, 0), [.9, .9, .95]);
  Y.add('black', cylinder(.28, .28, .05, 16), place(0, 1.79, 0), [1, 1, 1.1]);
  Y.add('white', cylinder(.19, .16, .62, 8), place(0, 2.10, 0), [.95, .95, 1]);
  for (let i = 0; i < 4; i++) {
    const a = i * D / 4 + .4;
    Y.add('white', box(.07, .8, .09, .02), radial(a, .235, 1.72), [.84, .85, .9]);
    Y.add('ray', box(.012, .42, .02), radial(a + .78, .225, 1.55), [KIND.blue, 1, r()]);
    Y.add('metal', tube([.17, 1.9, 0], [.10, 2.75, 0], .012), new THREE.Matrix4().makeRotationY(a + .5));
  }
  Y.add('black', cylinder(.20, .17, .05, 12), place(0, 2.43, 0));
  Y.add('white', cylinder(.10, .075, .5, 10), place(0, 2.70, 0));
  Y.add('metal', cylinder(.028, .006, .85, 8), place(0, 3.36, 0));
  Y.add('ray', new THREE.SphereGeometry(.028, 10, 8), place(0, 3.79, 0), [KIND.yellow, 1.6, .3]);
  // lower mast
  black([[0, -.95], [.52, -.95], [.60, -.62], [0, -.6]], 48);
  story(Y, r, [[.40, -1.02], [.56, -.96], [.66, -.70], [.62, -.64]], 9);
  windows(Y, r, .56, -.83, .04, 20, KIND.pane, .8);
  Y.add('white', cylinder(.27, .33, .55, 10), place(0, -1.28, 0), [.88, .89, .94]);
  Y.add('black', cylinder(.31, .31, .05, 16), place(0, -1.57, 0), [1, 1, 1.1]);
  Y.add('white', cylinder(.17, .23, .62, 8), place(0, -1.90, 0), [.92, .92, .97]);
  for (let i = 0; i < 4; i++) {
    Y.add('white', box(.07, .72, .09, .02), radial(i * D / 4 + .4, .27, -1.42), [.84, .85, .9]);
    Y.add('ray', box(.012, .34, .02), radial(i * D / 4 + 1.18, .30, -1.28), [KIND.yellow, .8, r()]);
  }
  Y.add('black', cylinder(.16, .18, .05, 12), place(0, -2.24, 0));
  Y.add('white', cylinder(.07, .11, .46, 10), place(0, -2.49, 0));
  Y.add('metal', cylinder(.005, .026, .85, 8), place(0, -3.14, 0));
}

// the real antenna of the station: bent and red when the link is lost, raised and green when the problem is resolved
function buildAntenna(mat, r) {
  const Y = new Assembly(), G = new THREE.Group(), Yb = new Assembly(), n = 7, P = [];
  for (let i = 0; i <= n; i++) { const q = .40 * i / n; P.push([q, q * q * .62]); } for (let i = n; i >= 0; i--) {
    const q = .40 * i / n; P.push([q, q * q * .62 - .018]);
  }
  P[0][0] = P[P.length - 1][0] = .001; Yb.add('white', lathe(P, 0, D, 32), null, [1, 1, 1.03]);
  for (let i = 0; i < 3; i++) {
    const a = i * D / 3; Yb.add('metal', tube([Math.cos(a) * .33, .07, Math.sin(a) * .33], [0, .30, 0], .007, 5));
  } Yb.add('black', cylinder(.028, .02, .07, 10), place(0, .31, 0));
  Yb.add('ray', new THREE.SphereGeometry(.022, 8, 6), place(0, .355, 0), [KIND.beacon, 1.4, .1]);
  Y.add('black', cylinder(.10, .07, .12, 14), place(0, .06, 0));
  Y.add('white', box(.07, .34, .07, .015), place(0, .26, 0));
  Y.add('black', box(.14, .10, .13, .02), place(0, .42, 0));
  const head = Yb.meshes(mat, { ray: false });
  head.position.y = .46;
  const b = new THREE.Group();
  b.position.y = 0;
  b.add(head);
  G.add(Y.meshes(mat), b);
  G.position.set(.60, .96, -.33);
  G.rotation.y = Math.PI / 2 + .51;
  G.scale.setScalar(1.35);
  return { G, head };
}

export function buildStation({ mat }) {
  const r = mulberry32(73), Y = new Assembly(); ring(Y, r); struts(Y, r); center(Y, r);
  const G = Y.meshes(mat, { ray: false }), A = buildAntenna(mat, r); G.add(A.G);
  return { G, antenna: A };
}
