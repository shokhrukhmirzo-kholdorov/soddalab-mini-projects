// Charvak: snowy peaks, slopes with juniper groves and a reservoir that mirrors the mountains
import * as THREE from 'three';
import { mulberry32, ease, lerp } from '../shared/utils.js';
import { noise2 } from '../shared/props.js';
import { Builder, modelMat } from './models.js';
import { ground, water } from './nature.js';

// direction of the sun in the space of the model: the shade of snow and rock is painted from it
const SUN = new THREE.Vector3(8.2, 6.6, 3.6).normalize();
const TERRAIN_CODE = `
  float h=vP.y, n=fb3(vP*5.), n2=fb3(vP*24.), steep=1.-clamp(vNo.y,0.,1.), ay=fwidth(vP.x)+fwidth(vP.z), yq=1.-smoothstep(.01,.035,ay);
  // steep streaks of rock along the slope
  float streak=fb3(vec3(vP.x*17.,vP.y*3.2,vP.z*17.)+n*.8), streak2=fb3(vec3(vP.x*46.,vP.y*7.,vP.z*46.));
  vec3 stone=mix(vec3(.014,.024,.050),vec3(.095,.118,.165),streak2)*(.5+1.*streak);
  vec3 grass=mix(vec3(.018,.050,.010),vec3(.105,.125,.030),clamp(n2*.8+n*.5-.2,0.,1.));
  vec3 c=mix(grass,stone,smoothstep(.20,.42,h+(n-.5)*.36+steep*.12));
  float lit=dot(vNo,vec3(.737,.593,.324)), q=smoothstep(.47,.55,h*.36+.62*streak+.16*streak2-.13+.07*lit-smoothstep(.45,.8,steep)*.22)*smoothstep(.34,.58,h+(n-.5)*.3);
  vec3 snow=mix(vec3(.30,.46,.82),vec3(.80,.88,1.),smoothstep(-.05,.55,lit)); c=mix(c,snow*(.88+.16*n2),q);
  float shore=smoothstep(.088,.052,h); c=mix(c,vec3(.40,.31,.18)*(.7+.5*n2),shore*.75);
  // silk state: ridges stitched with blue thread
  vec3 thread=mix(vec3(.60,.485,.36),vec3(.015,.075,.25),smoothstep(.08,.42,h*(.6+.8*n))*(.45+.5*smoothstep(.3,.5,abs(fract((vP.x+vP.z*.6+n*.12)*30.)-.5)*2.)));
  float o=smoothstep(.35,.92,uH-.35*smoothstep(.0,1.9,length(vP.xz))*(1.-uH)); c=mix(thread,c,o);
  float tk=sin((vP.x*.8+vP.z)*260.)*yq; c*=.95+.05*tk; diffuseColor.rgb=c;
  slH=(n2*.026+(streak*.05+streak2*.02)*smoothstep(.2,.45,h)*(1.-.55*q))*mix(.2,1.,o)+tk*.0005; slR=mix(1.05,.6,q*o);`;

// distance to the lake shore (positive inside)
const lakeEdge = (x, z) => {
  const a = Math.atan2(z, x);
  const r = .62 + .07 * Math.sin(a * 2 + .7) + .055 * Math.sin(a * 3 + 2.1) + .03 * Math.sin(a * 5 + .4) + .12 * Math.max(0, Math.cos(a - 2.9)) ** 3;
  return r - Math.hypot(x / 1.24, z / .80);
};

// peaks: x, z, height, width, number of ridges, turn
const PEAK = [
  [.44, -1.24, 1.26, 1.5, 5, .2], [-.24, -1.32, .98, 1.2, 5, 1.1], [1.08, -1.2, 1.04, 1.2, 4, 2.0], [-.82, -1.2, .76, .98, 5, .6], [1.6, -.92, .7, .86, 4, 1.4],
  [-1.26, -.98, .5, .72, 4, 2.6], [.74, -.8, .74, .74, 5, 2.3], [.1, -.86, .62, .66, 4, .9], [-.5, -.86, .5, .6, 5, 1.8], [1.3, -.66, .5, .56, 4, .1], [-.96, -.74, .32, .46, 4, 1.2],
];
const triangle = (x) => Math.abs((x - Math.floor(x)) * 2 - 1);
function ridge(x, y) {
  let a = .55, s = 0, w = 1;
  for (let i = 0; i < 5; i++) {
    let n = 1 - Math.abs(noise2(x, y) * 2 - 1); n *= n; s += a * n * w; w = Math.min(1, n * 1.5);
    x = x * 2.07 + 5.3; y = y * 2.07 + 1.7; a *= .5;
  }
  return s;
}
// a pyramid peak: sharp ridges with gullies between them
function peak(x, z) {
  let best = 0;
  for (const [cx, cz, h, w, n, turn] of PEAK) {
    const dx = x - cx, dz = (z - cz) * 1.1, d = Math.hypot(dx, dz) / w; if (d > 1.1) continue;
    const a = Math.atan2(dz, dx) / 6.2832, eg = .22 * noise2(d * 4 + turn * 9, cx * 7);
    const q1 = triangle(a * n + turn + eg), q2 = triangle(a * n * 3 + turn * 2.3 - eg * 2 + d * .6);
    best = Math.max(best, h * Math.max(0, 1 - d * (1 + .5 * q1 * ease(0, .22, d) + .22 * q2 * ease(.08, .4, d))));
  }
  return best;
}
function terrain(x, z) {
  const k = lakeEdge(x, z); if (k > 0) return Math.max(-.07, .046 - k * 1.1);
  const u = -k, r = Math.hypot((x - .25) / 1.95, (z + .62) / 1.5), edge = ease(1, .6, r + .07 * (noise2(x * 3 + 5, z * 3) - .5));
  const wx = (noise2(x * 2.3 + 40, z * 2.3) - .5) * .12, wz = (noise2(x * 2.6 + 9, z * 2.6 + 3) - .5) * .12;
  const ch = peak(x + wx, z + wz), ridges = (ridge(x * 2.4 + 3.1, z * 2.4 + 7.4) - .5) * (.05 + .30 * ease(.1, .6, ch));
  const hills = .07 * ease(0, .2, u) * (.6 + .9 * noise2(x * 4, z * 4 + 9)) + .12 * ease(.75, 1.6, Math.abs(x - .1)) * ease(.85, -.1, z) * noise2(x * 3, z * 3);
  const y = (.046 + Math.min(.02, u * .5) + hills + (ch + ridges) * ease(.02, .42, u)) * edge - .06 * (1 - edge), sq = ease(.3, .1, u);
  return Math.max(y, (.046 + Math.min(.03, u * .45)) * sq - .06 * (1 - sq));
}
const WIDTH = 4.1, DEPTH_Z = 3.3, DX = .25, DZ = -.62;

// height (a) and lit color (rgb) for the reflection in the water
function mirrorMap() {
  const W = 128, H = 104, d = new Uint16Array(W * H * 4), n = new THREE.Vector3(), f = THREE.DataUtils.toHalfFloat, e = .03;
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    const x = DX + (i / (W - 1) - .5) * WIDTH, z = DZ + (j / (H - 1) - .5) * DEPTH_Z, h = terrain(x, z), o = (j * W + i) * 4;
    n.set(terrain(x - e, z) - terrain(x + e, z), 2 * e, terrain(x, z - e) - terrain(x, z + e)).normalize();
    const lit = Math.max(0, n.dot(SUN)), q = ease(.44, .66, h * .5 + .45 * noise2(x * 13, z * 13)) * ease(.36, .6, h), y = ease(.18, .4, h), t = .25 + 1.1 * lit;
    const color = [lerp(lerp(.05, .13, y), .85, q), lerp(lerp(.085, .13, y), .87, q), lerp(lerp(.02, .17, y), 1.05, q)];
    for (let k = 0; k < 3; k++) d[o + k] = f(color[k] * t);
    d[o + 3] = f(h);
  }
  const t = new THREE.DataTexture(d, W, H, THREE.RGBAFormat, THREE.HalfFloatType);
  t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; return t;
}

// junipers: dense on the shore, sparse on the slope
function juniperGrove(Q) {
  const T = mulberry32(17), ku = [], count = Q.amount(640);
  for (let u = 0; ku.length < count && u < 24000; u++) {
    const x = -1.5 + T() * 3.6, z = -1.3 + T() * 2.3, k = -lakeEdge(x, z), h = terrain(x, z);
    const slope = Math.abs(terrain(x + .04, z) - h) + Math.abs(terrain(x, z + .04) - h), g = noise2(x * 3.1 + 11, z * 3.1);
    if (k < .035 || h < .055 || h > .36 + .3 * noise2(x * 5, z * 5 + 3) || slope > .085 || g < .40 + .26 * ease(.06, .45, k)) continue;
    ku.push([x, h, z, (.085 + T() * .085) * lerp(1.2, .6, ease(.16, .5, h))]);
  }
  const Y = new Builder(); Y.column(.05, .06, .2, 4, 0x4a3018, 0, 0, 0, 5);
  for (let i = 0; i < 4; i++) Y.add(new THREE.ConeGeometry(.27 * (1 - i * .2), .42, 7), 5, 0x24451f, 0, .3 + i * .2, 0, i);
  const { m } = modelMat({ value: 2 }), o = new THREE.InstancedMesh(Y.merge(), m, ku.length), c = new THREE.Color();
  ku.forEach((_, i) => o.setColorAt(i, c.setHSL(.27 + T() * .08, .25, .6 + T() * .4)));
  o.castShadow = o.receiveShadow = true; o.frustumCulled = false; return { o, ku };
}

// puffs of fluffy cloud: lit from above, bluish shadow below
function cloudTex() {
  return [3, 8, 21].map((sd) => {
    const W = 224, H = 112, c = document.createElement('canvas'); c.width = W; c.height = H;
    const x = c.getContext('2d'), d = x.createImageData(W, H);
    for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
      const u = i / W * 2 - 1, v = j / H * 2 - 1; let n = 0, a = .5, f = 2.6;
      for (let k = 0; k < 5; k++) { n += a * Math.abs(noise2(u * f + sd, v * f * .8 + sd * 1.7) * 2 - 1); f *= 2; a *= .48; }
      const r = 1 - Math.hypot(u, v * (v > 0 ? 1.3 : 1.05)), al = ease(.04, .5, r * 1.1 + (.34 - n) * .8) * ease(0, .3, r);
      const y = ease(.55, -.55, v + n * 1.1 - .3), o = (j * W + i) * 4;
      d.data[o] = 168 + 87 * y; d.data[o + 1] = 172 + 78 * y; d.data[o + 2] = 190 + 50 * y; d.data[o + 3] = al * 240;
    }
    x.putImageData(d, 0, 0); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
  });
}
// x, y, z, size, density
const CLOUD = [
  [-1.12, .46, -.58, .5, .95], [-.8, .56, -.7, .42, .8], [-1.4, .36, -.48, .4, .8], [1.62, .54, -.46, .56, 1], [1.86, .42, -.28, .46, .95], [1.36, .44, -.38, .38, .85],
  [1.9, .7, -.72, .42, .8], [-.26, .8, -1.0, .32, .6], [1.5, .86, -1.05, .36, .65], [-1.2, .66, -1.0, .4, .7],
];

export function charvak(Q) {
  const uH = { value: 0 }, uCam = { value: new THREE.Vector3() }, G = new THREE.Group(), tn = Q.low ? [150, 122] : [250, 204];
  const y = ground(WIDTH, DEPTH_Z, ...tn, (x, z) => terrain(x + DX, z + DZ), uH, TERRAIN_CODE, 'mountain25'); y.position.set(DX, 0, DZ); G.add(y);
  const s = water(1.96, 1.4, uH, (x, z) => lakeEdge(x, z) * 1.6, .042, 'ch', 56, { uMirror: { value: mirrorMap() }, uMirrorJ: { value: new THREE.Vector4(DX, DZ, 1 / WIDTH, .042) }, uCam }); G.add(s);
  const { o: trees, ku } = juniperGrove(Q); G.add(trees);
  const bt = cloudTex(), clouds = CLOUD.map(([x, by, z, o, k], i) => {
    const b = new THREE.Sprite(new THREE.SpriteMaterial({ map: bt[i % 3], transparent: true, depthWrite: false, color: 0xf2ece4 }));
    b.userData = { x, y: by, z, o, k }; G.add(b); return b;
  });
  const M = new THREE.Matrix4(), q0 = new THREE.Quaternion(), v = new THREE.Vector3(), sc = new THREE.Vector3(); let oldH = -1;
  G.userData = { height: 1.34, uCam, grow(h, wave) {
    G.visible = h > .004; if (!G.visible) return;
    uH.value = h; s.position.y = lerp(-.05, .042, ease(.3, .62, h)); s.visible = h > .28;
    if (h !== oldH) {
      ku.forEach(([x, hh, z, o], i) => {
        const f = (i % 17) / 17, k = ease(.45 + .3 * f, .72 + .28 * f, h);
        trees.setMatrixAt(i, M.compose(v.set(x, hh - .012 - (1 - h) * .1, z), q0, sc.setScalar(Math.max(k, .0001) * o)));
      });
      trees.instanceMatrix.needsUpdate = true; trees.visible = h > .45; oldH = h;
    }
    clouds.forEach((b, i) => {
      const u = b.userData, k = ease(.55, 1, h); b.visible = k > .01;
      b.position.set(u.x + .09 * wave(1, i * 1.3) * (i % 2 ? 1 : -1), u.y + .015 * wave(2, i), u.z);
      b.scale.set(u.o * 1.75 * (.6 + .4 * k), u.o * .92 * (.6 + .4 * k), 1); b.material.opacity = u.k * k;
    });
  } };
  return G;
}
