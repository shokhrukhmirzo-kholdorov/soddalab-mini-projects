// Buttons: four holes and a real rim; golden thread and the wire bird that pulls it
import * as THREE from 'three';
import { pattern, ease, lerp, keys, Rope } from '../shared/utils.js';
import { body, sleeve, deform, angle, YT, YP } from './shape.js';
import { goldBird } from './bird.js';
import { TABLE } from './atelier.js';

const V3 = THREE.Vector3, TS = .30, TR = .115;   // centre and radius of a hole (the radius of the button is 1)
const HOLE = `for(int i=0;i<4;i++){ float a=float(i)*1.5708+.7854; vec2 c=vec2(cos(a),sin(a))*${TS.toFixed(2)}; float d=length(vP.xz-c); if(vP.y>-.5 && vNo.y*vNo.y>.0 && d<${TR.toFixed(3)}) discard; float q=smoothstep(.05,.0,d-${TR.toFixed(3)}); diffuseColor.rgb*=1.-.45*q; slH-=q*q*.030; }`;
export const BUTTON = {
  horn: () => pattern(new THREE.MeshPhysicalMaterial({ color: 0x7a3d1a, roughness: .26, clearcoat: .8, clearcoatRoughness: .12 }), 'horn20',
    `vec3 p=vP+vP.yzx*0.; float a=fb3(vec3(p.x*1.3+fb3(p*2.4)*1.7,p.y*2.,p.z*4.2)); diffuseColor.rgb=mix(vec3(.050,.016,.007),vec3(.46,.19,.062),smoothstep(.28,.66,a)); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.72,.42,.18),smoothstep(.60,.78,fb3(vec3(p.x*2.,p.z*9.,3.)))*.35); ${HOLE}`),
  pearl: () => pattern(new THREE.MeshPhysicalMaterial({
    color: 0xf1e9df, roughness: .2, clearcoat: 1, iridescence: 1, iridescenceIOR: 1.6, iridescenceThicknessRange: [180, 420]
  }),
    'pearl20', `float a=fb3(vec3(vP.xz*3.,1.)+fb3(vP*2.)*1.5); diffuseColor.rgb*=mix(vec3(.74,.70,.72),vec3(1.05,1.,.96),a*1.3); ${HOLE}`),
  brass: () => pattern(new THREE.MeshPhysicalMaterial({ color: 0xd49a3e, metalness: 1, roughness: .24 }), 'brass20',
    `float a=n3(vec3(atan(vP.x,vP.z)*3.,length(vP.xz)*60.,1.)); diffuseColor.rgb*=.82+.25*a; slR=.8+.7*a; ${HOLE}`),
  black: () => pattern(new THREE.MeshPhysicalMaterial({ color: 0x14141a, roughness: .30, clearcoat: .7, clearcoatRoughness: .15 }), 'black20',
    `float a=fb3(vP*vec3(3.,2.,9.)); diffuseColor.rgb*=.7+.9*a; ${HOLE}`),
};
function buttonGeo() {   // front face: a hollow and a rounded rim
  const p = [
    [0, .10], [.30, .10], [.50, .105], [.62, .13], [.72, .20], [.82, .235], [.92, .21], [.985, .13], [1, .04], [.975, -.05], [.90, -.10],
    [.6, -.12], [0, -.12]
  ];
  return new THREE.LatheGeometry(new THREE.CatmullRomCurve3(p.map(([x, y]) => new V3(x, y, 0)), false, 'centripetal').getPoints(70).map((q) => new THREE.Vector2(Math.max(0, q.x), q.y)),
    72);
}
export function buildButtons() {
  const g = new THREE.Group(), geo = buttonGeo(), M = Object.fromEntries(Object.entries(BUTTON).map(([k, f]) => [k, f()])),
    holeWall = new THREE.CylinderGeometry(TR, TR, .22, 16, 1, true),
    holeWallMat = new THREE.MeshStandardMaterial({ color: 0x1c0c06, roughness: .5, side: THREE.BackSide }),
    threadMat = pattern(new THREE.MeshStandardMaterial({ color: 0xf0ae3a, metalness: .75, roughness: .34 }), 'thread20',
      'float s=fract(vQ.x*22.+vQ.y*2.); float b=sin(s*3.1416); diffuseColor.rgb*=.45+.75*b; slH=b*.0016;');
  // stitches: crossed, layer on layer
  const threads = [];
  for (let k = 0; k < 10; k++) {
    const a = (k % 2 ? -1 : 1) * Math.PI / 4, q = Math.floor(k / 2) - 2, c = Math.cos(a), s = Math.sin(a), o = q * .040,
      h = .19 + .035 * Math.floor(k / 2) + (k % 2 ? .03 : 0) - .012 * q * q;
    threads.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([
      [-1.02, -.10], [-1, .11], [-.66, h * .92], [0, h + .035], [.66, h * .92], [1, .11], [1.02, -.10]
    ].map(([t, y]) => new V3(c * t * TS - s * o, y, s * t * TS + c * o))),
      26, .034, 7));
  }
  for (let k = 0; k < 3; k++) {
    const a = [];
    for (let i = 0; i <= 20; i++) {
      const f = i / 20 * Math.PI * 2;
      a.push(new V3(Math.cos(f) * .115, .23 + k * .035 + .02 * Math.sin(f * 2), Math.sin(f) * .115));
    }
    threads.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(a), 26, .030, 7));
  }
  const place = [[.02, YT], [.02, YP]].map(([x, y]) => {
    const z = (h) => body(angle(x, y + h), y + h, .012)[2], q = (z(.064) - z(-.064)) / .128;   // slope of the cloth, so the button does not sink into it
    return { p: [x, y, Math.max(z(0), (z(.064) + z(-.064)) / 2) + .034 + .018], n: new V3(0, -q, 1).normalize(), r: .064, y: false };
  });
  for (const s of [1, -1]) for (let i = 0; i < 3; i++) {
    const v = .972 - i * .026, f = (a, b) => new V3(...sleeve(s, .085 + a, v + b)), p = f(0, 0),
      n = f(.01, 0).sub(f(-.01, 0)).cross(f(0, .01).sub(f(0, -.01))).multiplyScalar(s).normalize();
    p.addScaledVector(n, .006);
    place.push({ p: p.toArray(), n, r: .040, y: true });
  }
  const T = place.map((j, i) => {
    const o = new THREE.Group(), b = new THREE.Mesh(geo, M.horn), thread = threads.map((q) => {
      const m = new THREE.Mesh(q, threadMat);
      m.castShadow = true;
      o.add(m);
      return m;
    });
    b.castShadow = b.receiveShadow = true;
    o.add(b);
    for (let k = 0; k < 4; k++) {
      const a = k * Math.PI / 2 + Math.PI / 4, d = new THREE.Mesh(holeWall, holeWallMat);
      d.position.set(Math.cos(a) * TS, -.01, Math.sin(a) * TS);
      o.add(d);
    }
    o.scale.setScalar(j.r);
    g.add(o);
    return { ...j, o, b, thread, i };
  });
  const bird = goldBird();
  bird.scale.setScalar(.088);
  g.add(bird);
  const thread = new Rope(threadMat, .0026, 110, 7);
  g.add(thread);
  const buttonPlace = new V3(), a = new V3(), c = new V3(), q0 = new THREE.Quaternion(), YU = new V3(0, 1, 0), TRAY = new V3(2.42, TABLE + .16, .72),
    n = new V3(), tm = new THREE.Object3D(), dm = new V3();
  g.firstPlace = (D) => new V3(...deform(T[0].p, false, D));
  // path of the bird: comes in, draws loops in front of the button, waits, flies away
  const path = (v, clock, out) => {
    const h = 22.0 + (v - 22.0), k = ease(21.7, 22.5, v) * (1 - ease(25.75, 26.9, v)), al = 1.2 + (clock - v) * 1.7 + (v - 22) * 3.3,
      R = lerp(.105, .02, ease(24.7, 25.5, v));
    const x = lerp(1.1, .235, ease(21.5, 22.6, v)) + .9 * Math.pow(ease(25.8, 27.1, v), 1.4),
      y = lerp(.9, .135, ease(21.5, 22.6, v)) + 1.3 * Math.pow(ease(25.8, 27.1, v), 1.6), z = .155 + .545 * (1 - k);   // flies in one focus with the button and the thread
    return out.set(buttonPlace.x + x + Math.cos(al) * R * 1.15, buttonPlace.y + y + Math.sin(al) * R, buttonPlace.z + z + .03 * Math.sin(al * 2));
  };
  // v: event; C: { a, b, p } cycle of changing the buttons
  g.update = (v, D, C, clock) => {
    const p = C.p, al = p > 0 && p < 1, kind = al && p >= .46 ? C.b : C.a;
    buttonPlace.set(...deform(T[0].p, false, D));
    g.visible = v > 21.35 && v < 36.9;
    if (!g.visible) return;
    for (const t of T) {
      const s = t.i, come = s === 0 ? ease(21.45, 22.5, v) : ease(25.75 + s * .13, 26.75 + s * .13, v),
        leave = ease(35.0 + (s % 4) * .06, 35.75 + (s % 4) * .06, v);
      let q = Math.min(come, 1 - leave), upright = s === 0 ? ease(23.3, 25.5, v) : ease(26.7 + s * .13, 27.1 + s * .13, v);
      upright *= 1 - ease(34.8, 35.02, v);
      if (al) {
        q = Math.min(q, p < .46 ? 1 - ease(.05 + s * .012, .36 + s * .012, p) : ease(.50 + s * .012, .82 + s * .012, p));
        upright *= p < .46 ? 1 - ease(0, .05, p) : ease(.84, .98, p);
      }
      t.o.visible = q > .001;
      if (!t.o.visible) continue;
      t.b.material = M[kind];
      a.set(...deform(t.p, t.y, D));
      const dangle = s === 0 ? .10 * (1 - ease(23.2, 25.4, v)) * (al ? 1 : 1) : 0, uz = al ? (s ? .02 : 0) : 0;
      a.addScaledVector(t.n, dangle + uz * (1 - q));
      const w = 1 - q;
      c.copy(a).addScaledVector(t.n, .55).add(dm.set(.25, .25, 0));
      const A = w * w, B2 = 2 * w * q, C2 = q * q;
      t.o.position.set(A * TRAY.x + B2 * c.x + C2 * a.x, A * TRAY.y + B2 * (c.y + .35) + C2 * a.y, A * TRAY.z + B2 * c.z + C2 * a.z);
      t.o.quaternion.setFromUnitVectors(YU, t.n);
      q0.setFromAxisAngle(dm.set(.4, .5, .76).normalize(), w * 9 + dangle * 2.2 * Math.sin(clock * 1.4));
      t.o.quaternion.premultiply(q0);
      t.thread.forEach((m, k) => {
        const n0 = t.thread.length, f = ease(k / n0 * .92, k / n0 * .92 + .10, upright);
        m.visible = f > .01;
        m.geometry.setDrawRange(0, Infinity);
        if (s === 0 || f < 1) m.scale.set(1, lerp(.55, 1, f), 1);
        if (s === 0 && f < 1) m.visible = f > .5;
      });
    }
    // golden bird and thread: the thread repeats the path of the bird
    let vq = v;
    if (al) vq = p < .5 ? 30 : lerp(21.5, 27.4, (p - .5) / .5);
    const shown = vq > 21.45 && vq < 27.2;
    bird.visible = thread.visible = shown;
    if (!shown) return;
    const tie = ease(23.2, 23.6, vq) * (1 - ease(25.65, 25.85, vq)), Tq = .95;
    path(vq, clock, a);
    path(vq + .02, clock + .02, c);
    bird.position.copy(a);
    tm.position.copy(a);
    n.subVectors(c, a);
    if (vq > 24.6 && vq < 26) n.lerp(dm.set(.012, .006, .002), ease(24.6, 25.4, vq) * (1 - ease(25.7, 26, vq)));
    tm.up.set(0, 1, 0);
    tm.lookAt(dm.copy(a).add(n));
    bird.quaternion.copy(tm.quaternion);
    bird.rotateZ(.5 * Math.sin(clock * 1.3));
    bird.pose(.30 + .55 * Math.sin(clock * 15), .15 + .4 * Math.sin(clock * 15 - .9));
    const tail = dm.set(0, .0, -.62).applyQuaternion(bird.quaternion).multiplyScalar(.088).add(a).clone(),
      root = new V3().copy(T[0].o.position).addScaledVector(T[0].n, .022);
    thread.update((u, o) => {
      path(vq - u * Tq, clock - u * Tq, o);
      o.lerp(tail, 1 - ease(0, .10, u));
      const e = ease(.35, 1, u) * tie;
      o.lerp(root, e);
      o.y -= .035 * Math.sin(u * Math.PI) * (.4 + tie * .6);
    }, clock * 0);
  };
  return g;
}
