// Shape of the body: an implicit function, f(x,y,z) < 0 is inside. The nose is at x = -2.3, the tail at x = +2.23, y points up.
const S = Math.sqrt, E = Math.exp;

// natural cubic spline: the curvature is continuous, so reflections have no kinks
export function spline(...tk) {
  const n = tk.length, X = tk.map((p) => p[0]), Y = tk.map((p) => p[1]);
  const M = new Float64Array(n), u = new Float64Array(n);
  for (let i = 1; i < n - 1; i++) {
    const s = (X[i] - X[i - 1]) / (X[i + 1] - X[i - 1]), p = s * M[i - 1] + 2;
    const q = (Y[i + 1] - Y[i]) / (X[i + 1] - X[i]) - (Y[i] - Y[i - 1]) / (X[i] - X[i - 1]);
    M[i] = (s - 1) / p;
    u[i] = (6 * q / (X[i + 1] - X[i - 1]) - s * u[i - 1]) / p;
  }
  M[n - 1] = 0;
  for (let i = n - 2; i >= 0; i--) M[i] = M[i] * M[i + 1] + u[i];
  const a = X[0], b = X[n - 1], q = 128 / (b - a), L = new Uint8Array(129);
  for (let i = 0, k = 0; i <= 128; i++) {
    while (k < n - 2 && X[k + 1] < a + i / q) k++;
    L[i] = k;
  }
  return (x) => {
    if (x < a) return Y[0] + (x - a) * ((Y[1] - Y[0]) / (X[1] - X[0]) - (X[1] - X[0]) * M[1] / 6);
    if (x > b) return Y[n - 1] + (x - b) * ((Y[n - 1] - Y[n - 2]) / (X[n - 1] - X[n - 2]) + (X[n - 1] - X[n - 2]) * M[n - 2] / 6);
    let k = L[((x - a) * q) | 0];
    while (k < n - 2 && x > X[k + 1]) k++;
    const h = X[k + 1] - X[k], A = (X[k + 1] - x) / h, B = 1 - A;
    return A * Y[k] + B * Y[k + 1] + ((A * A * A - A) * M[k] + (B * B * B - B) * M[k + 1]) * h * h / 6;
  };
}
export const smax = (a, b, k) => .5 * (a + b + S((a - b) * (a - b) + k * k));
export const smin = (a, b, k) => .5 * (a + b - S((a - b) * (a - b) + k * k));
const sp = (v, e) => .5 * (v + S(v * v + e * e));
export const st5 = (a, b, x) => { if (a > b) return 1 - st5(b, a, x); const q = x < a ? 0 : x > b ? 1 : (x - a) / (b - a); return q * q * q * (q * (6 * q - 15) + 10); };
const ga = (x) => E(-x * x);

// wheel axles and the offset of the cabin (a coupe with a long bonnet)
export const G_OLD = -1.43, G_BACK = 1.36, G_R = .385, CABLE = .17;
export const G_Z = (x) => x < 0 ? .84 : .872;

const Hc = spline([-2.4, .50], [-2.1, .625], [-1.8, .725], [-1.4, .805], [-.95, .868], [-.4, .915], [.3, .935], [1, .950], [1.6, .965], [2, .975], [2.4, .985]);
const Fa = spline([-2.4, 0], [-2.05, .018], [-1.78, .058], [-1.43, .098], [-1.02, .064], [-.6, .014], [-.2, 0], [.6, 0], [.9, .03], [1.35, .086], [1.85, .025], [2.4, 0]);
const Pl = spline([-2.4, .82], [-2, .90], [-1.72, .958], [-1.42, .99], [-.92, .952], [-.2, .918], [.45, .942], [.95, 1.005], [1.36, 1.038], [1.75, 1.005], [2.1, .93], [2.4, .84]);
export const Shoulder = spline([-2.4, .61], [-2, .655], [-1.4, .70], [-.6, .735], [.3, .757], [1.36, .80], [2, .83], [2.4, .845]);
const White = spline([.05, .22], [.18, .10], [.3, .045], [.45, .0], [.58, .012], [.7, .055], [.82, .055], [.93, .0], [1.05, -.02], [1.2, -.02]);
const Rt = spline([-1.5, .50], [-1.15, .755], [-.95, .868], [-.55, 1.045], [-.15, 1.172], [.3, 1.222], [.8, 1.195], [1.3, 1.095], [1.8, .965], [2.3, .82]);
const Gp = spline([-1.3, .50], [-1, .655], [-.6, .775], [-.1, .825], [.5, .820], [1, .755], [1.5, .64], [2.2, .44]);

const C = { u: 0, h: 0 };
export const field = C;
// half width of the side wall: the tub of the cabin uses it too
function sideBreadth(x, y, moon) {
  const ys = Shoulder(x), yc = .455 + .06 * (x + .1);
  const hollow = .100 * moon * ga((y - yc) / .125);
  return Pl(x) - .20 * sp(y - ys, .022) - .075 * sp(ys - y, .03) - .30 * sp(.27 - y, .06) - hollow + .012 * moon * ga((y - .235) / .05);
}
export function carBodyF(x, y, zz) {
  const z = zz < 0 ? -zz : zz, z2 = z * z;
  // lower body: bulges of the fenders, a crease in the middle of the bonnet
  const q = (z - .74) / .235;
  const H = Hc(x) - .018 * st5(-2.1, -1.5, x) * st5(-.6, -1, x) + Fa(x) * ga(q) - .035 * z2 + .013 * ga(z / .30) * st5(-.7, -1.2, x);
  const moon = st5(-1.12, -.64, x) * (1 - st5(.5, 1.12, x));
  let W = sideBreadth(x, y, moon);
  for (const gx of [G_OLD, G_BACK]) {
    const dx = x - gx, dy = y - G_R, d2 = dx * dx + dy * dy;
    if (d2 < .5) W += .017 * ga((S(d2) - G_R - .055) / .05) * st5(.2, .35, y + .1);
  }
  const old = -2.30 + .20 * z2 + .36 * z2 * z2 + .60 * (y - .46) * (y - .46) - .05 * ga((y - .185) / .034) - x;
  const behind = x - (2.23 - .10 * z2 - .17 * z2 * z2 - White(y));
  const b = smax(y - H, z - W, .085);
  // cabin
  const xk = x - CABLE, xs = xk - .24 * z2 * (1 - st5(-.5, .7, xk));
  const gt = (y - (Rt(xs) - .085 * z2 - .10 * z2 * z2)) * .93;
  const dy = sp(y - .86, .05) - .06;
  const gs = (z - (Gp(xk) - .50 * dy - .42 * dy * dy) + .25 * sp(.86 - y, .05)) * .9;
  const g = smax(gt, gs, .06), k = .028 + .10 * st5(.7, 1.7, xk);
  C.u = g - b; C.h = gs - gt;
  return smax(smax(smax(smin(b, g, k), .15 - y, .03), old, .11), behind, .045);
}
// the lower body alone, without the cabin: the tub is moved inwards from it
export function bodyF(x, y, zz) {
  const z = zz < 0 ? -zz : zz, moon = st5(-1.12, -.64, x) * (1 - st5(.5, 1.12, x));
  return z - sideBreadth(x, y, moon);
}
export function normal(x, y, z, o = [0, 0, 0]) {
  const e = .0015;
  const a = carBodyF(x + e, y, z) - carBodyF(x - e, y, z);
  const b = carBodyF(x, y + e, z) - carBodyF(x, y - e, z);
  const c = z < .002 ? 0 : carBodyF(x, y, z + e) - carBodyF(x, y, z - e);
  const l = 1 / S(a * a + b * b + c * c || 1);
  o[0] = a * l; o[1] = b * l; o[2] = c * l; return o;
}

// mesh of half the body: rays from the axis of the skeleton meet the surface
export function halfNarrow(quality = 1) {
  const nx = Math.round(210 * quality), ne = Math.round(46 * quality), nf = Math.round(146 * quality), A = 1.42;
  const OX = [], TH = [];
  for (let i = 0; i <= ne; i++) { OX.push(-A); TH.push(-Math.PI / 2 * (1 - i / ne)); }
  for (let i = 1; i < nx; i++) { OX.push(-A + 2 * A * i / nx); TH.push(0); }
  for (let i = 0; i <= ne; i++) { OX.push(A); TH.push(Math.PI / 2 * i / ne); }
  const nu = OX.length, nv = nf + 1, V = [], Y0 = .56, R = new Float64Array(nv).fill(.6);
  for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) {
    const fi = -Math.PI / 2 + Math.PI * j / nf, ct = Math.cos(TH[i]);
    const dx = Math.sin(TH[i]), dy = Math.sin(fi) * ct, dz = j === nf || j === 0 ? 0 : Math.cos(fi) * ct;
    const at = (r) => carBodyF(OX[i] + dx * r, Y0 + dy * r, dz * r);
    let a = Math.max(.02, R[j] - .02), b = R[j] + .02, fa = at(a), fb = at(b), w = .03;
    while (fa > 0 && a > .01) { b = a; fb = fa; a = Math.max(.005, a - w); fa = at(a); w *= 1.6; }
    while (fb < 0 && b < 2) { a = b; fa = fb; b += w; fb = at(b); w *= 1.6; }
    let r = b;
    for (let k = 0, sd = 0; k < 14; k++) {
      r = (a * fb - b * fa) / (fb - fa);
      const fr = at(r);
      if (Math.abs(fr) < 4e-6) break;
      if (fr < 0) { a = r; fa = fr; if (sd === -1) fb *= .5; sd = -1; } else { b = r; fb = fr; if (sd === 1) fa *= .5; sd = 1; }
    }
    R[j] = r;
    const x = OX[i] + dx * r, y = Y0 + dy * r, z = dz * r;
    carBodyF(x, y, z); V.push([x, y, z, C.u, C.h]);
  }
  const I = [];
  for (let i = 0; i < nu - 1; i++) for (let j = 0; j < nf; j++) {
    const a = i * nv + j, b = a + nv;
    if ((i + j) & 1) I.push(a, b, a + 1, b, b + 1, a + 1); else I.push(a, b, b + 1, a, b + 1, a + 1);
  }
  return { V, I };
}
const search = (f, a, b) => { for (let i = 0; i < 26; i++) { const m = (a + b) / 2; if (f(m) < 0) a = m; else b = m; } return a; };
export const sideZ = (x, y) => search((m) => carBodyF(x, y, m), .1, 1.2);
export const hoveredY = (x, z) => search((m) => carBodyF(x, m, z), .5, 1.5);
// silhouette from the side: the highest point for every x
export function silhouette(n) {
  const P = [];
  for (let i = 0; i <= n; i++) {
    const x = -2.24 + 4.38 * i / n;
    let y = 0, z = 0;
    for (let q = 0; q <= 10; q++) { const zz = q * .085, h = carBodyF(x, .5, zz) < 0 ? hoveredY(x, zz) : 0; if (h > y + .002) { y = h; z = zz; } }
    P.push([x, y, z]);
  }
  return P;
}
