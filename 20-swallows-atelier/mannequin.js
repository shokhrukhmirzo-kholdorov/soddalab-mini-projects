// Glass mannequin, the linen that covers it, a wooden stand and the yellow tape in the air
import * as THREE from 'three';
import { pattern, wood, swap, ease, lerp, NOISE } from '../shared/utils.js';
import { body, profile, deform, DEFORM } from './shape.js';
import { U } from './cloth-material.js';

const YB = .06, YN = 3.52;
// body with a neck; the ends of the shoulders are closed and round
function shape(th, v) {
  const y = lerp(YB, YN, v < .78 ? v / .78 * .80 : .80 + (v - .78) / .22 * .20);
  let p;
  if (y < 3.0) p = body(th, y, -.075);
  else {
    const a = body(th, 3.0, -.075), q = ease(3.0, 3.16, y), r = .235 + .012 * Math.sin((y - 3.1) * 5),
      n = [Math.cos(th) * r, y, Math.sin(th) * r * 1.02 + .02];
    p = [lerp(a[0], n[0], q), y, lerp(a[2], n[2], q)];
  }
  return p;
}
function bodyGeo(nu, nv) {
  const P = [], q = [], ix = [];
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
    const u = i / nu, v = j / nv, p = shape(u * Math.PI * 2, v);
    P.push(...p);
    q.push(u * 4.4, p[1]);
  }
  const W = nu + 1;
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) {
    const a = j * W + i;
    ix.push(a, a + W, a + 1, a + 1, a + W, a + W + 1);
  }
  // lower cap
  const c = P.length / 3;
  P.push(0, YB, 0);
  q.push(0, 0);
  const b0 = c + 1;
  for (let i = 0; i <= nu; i++) {
    P.push(...shape(i / nu * Math.PI * 2, 0));
    q.push(i / nu, 0);
  }
  for (let i = 0; i < nu; i++) ix.push(c, b0 + i, b0 + i + 1);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(q, 2));
  g.setIndex(ix);
  g.computeVertexNormals();
  const N = g.attributes.normal;
  for (let j = 0; j <= nv; j++) {
    const a = j * W, b = a + nu, x = N.getX(a) + N.getX(b), y = N.getY(a) + N.getY(b), z = N.getZ(a) + N.getZ(b), l = Math.hypot(x, y, z);
    N.setXYZ(a, x / l, y / l, z / l);
    N.setXYZ(b, x / l, y / l, z / l);
  }
  return g;
}
export function buildMannequin(Q) {
  const g = new THREE.Group(), geo = bodyGeo(Q.low ? 72 : 110, Q.low ? 80 : 120),
    u = { uDm: { value: new THREE.Vector3() }, uCoverLevel: { value: 9 }, uView: { value: 1 } };
  const bend = (m, front, frag) => {
    m.onBeforeCompile = (sh) => {
      front?.(sh);
      Object.assign(sh.uniforms, u);
      sh.vertexShader = swap(sh.vertexShader, '#include <common>', `#include <common>\nvarying float vY;\n${DEFORM.replace(/uD\b/g, 'uDm')}`);
      sh.vertexShader = swap(sh.vertexShader, '#include <begin_vertex>',
        '#include <begin_vertex>\nvY=position.y; transformed=deform(transformed,0.);');
      sh.fragmentShader = swap(sh.fragmentShader, '#include <common>', '#include <common>\nvarying float vY; uniform float uCoverLevel,uView;');
      frag(sh);
    };
    return m;
  };
  // linen
  const zig = pattern(new THREE.MeshPhysicalMaterial({ color: 0xc4b192, roughness: .9, sheen: .35, sheenRoughness: .6, sheenColor: 0xffe2b0 }), '', `
    vec2 q=vQ*150.; vec2 c=floor(q), f=fract(q)-.5; float L=1.-smoothstep(.25,.7,max(fwidth(q.x),fwidth(q.y))); float us=mod(c.x+c.y,2.); float h=mix(cos(f.x*2.8),cos(f.y*2.8),us);
    float thread=mix(h12(vec2(c.x,3.)),h12(vec2(9.,c.y)),us); diffuseColor.rgb*=mix(1.,(.74+.30*h)*(.84+.28*thread),L); slH=h*L*.6; diffuseColor.rgb*=.86+.22*fb3(vP*3.);
    float ch=min(abs(vP.x)+step(vP.z,-9.)*9., 9.); float s=smoothstep(.012,.002,ch); diffuseColor.rgb*=1.-.45*s; slH-=s*4.; float yb=smoothstep(.010,.002,abs(vP.y-3.13)); diffuseColor.rgb*=1.-.4*yb;`, { relief: .0016 });
  const before = zig.onBeforeCompile;
  bend(zig, before, (sh) => {
    sh.fragmentShader = swap(sh.fragmentShader, '#include <clipping_planes_fragment>',
      '#include <clipping_planes_fragment>\nfloat slC=vY+.05*sin(vP.x*9.+vP.z*7.)+.03*(n3(vP*9.)-.5); if(slC>uCoverLevel) discard;');
    sh.fragmentShader = swap(sh.fragmentShader, '#include <emissivemap_fragment>',
      '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=vec3(1.,.72,.34)*smoothstep(.10,.0,uCoverLevel-slC)*.7;');
  });
  zig.customProgramCacheKey = () => 'linen20';
  const m1 = new THREE.Mesh(geo, zig);
  m1.castShadow = m1.receiveShadow = true;
  const dep = bend(new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }), null, (sh) => {
    sh.fragmentShader = swap(sh.fragmentShader, '#include <map_fragment>', '#include <map_fragment>\nif(vY>uCoverLevel) discard;');
  });
  dep.customProgramCacheKey = () => 'linen20shadow';
  m1.customDepthMaterial = dep;
  // glass: bright at the edge, clear inside
  const glass = (side) => {
    const m = bend(new THREE.MeshPhysicalMaterial({
      color: 0xfff3df, roughness: .07, metalness: 0, transparent: true, opacity: 1, side, depthWrite: false, envMapIntensity: 1.5,
      specularIntensity: 1
    }), null, (sh) => {
      sh.fragmentShader = swap(sh.fragmentShader, '#include <opaque_fragment>',
        `float fr=pow(1.-abs(dot(normalize(vViewPosition),normal)),2.6); float chz=smoothstep(.018,.0,abs(vY-.1))*.5; diffuseColor.a=clamp(.055+fr*.80+chz,0.,.92)*uView*smoothstep(uCoverLevel-.05,uCoverLevel+.02,vY); outgoingLight=mix(outgoingLight*.55,vec3(1.,.93,.82)*(.55+.9*fr),.35+.5*fr);\n#include <opaque_fragment>`);
    });
    m.customProgramCacheKey = () => 'glass20';
    return m;
  };
  const s1 = new THREE.Mesh(geo, glass(THREE.BackSide)), s2 = new THREE.Mesh(geo, glass(THREE.FrontSide));
  s1.renderOrder = 3;
  s2.renderOrder = 4;
  for (const m of [m1, s1, s2]) {
    m.frustumCulled = false;
    g.add(m);
  }
  // middle seam: a line of thread inside the glass
  // stand: wooden cap on top and a foot below
  const oil = wood(0x5a2c14, 'y', { density: .9, r: .32, lacquer: .9 }),
    lt = (a, n = 40) => new THREE.LatheGeometry(a.map(([x, y]) => new THREE.Vector2(x, y)), n);
  const soft = (a) => new THREE.CatmullRomCurve3(a.map(([x, y]) => new THREE.Vector3(x, y, 0)), false, 'centripetal').getPoints(a.length * 7).map((p) => [Math.max(0, p.x), p.y]);
  const top = new THREE.Mesh(lt(soft([
    [0, 3.50], [.20, 3.50], [.262, 3.515], [.268, 3.56], [.24, 3.595], [.12, 3.62], [.075, 3.66], [.10, 3.70], [.075, 3.735], [.055, 3.77],
    [.105, 3.83], [.125, 3.90], [.10, 3.98], [.05, 4.03], [0, 4.045]
  ])),
    oil);
  top.position.z = .02;
  const foot = new THREE.Mesh(lt(soft([
    [0, .10], [.13, .08], [.15, .02], [.10, -.04], [.075, -.10], [.13, -.17], [.145, -.25], [.10, -.33], [.07, -.40], [.105, -.47],
    [.07, -.55], [.06, -1.4], [.075, -2.4], [.11, -2.7], [.07, -2.8], [.12, -2.95], [.10, -3.2], [0, -3.2]
  ])),
    oil);
  const brass = new THREE.Mesh(lt(soft([[0, 0], [.09, 0], [.092, .05], [0, .05]])),
    new THREE.MeshStandardMaterial({ color: 0xc08a3a, metalness: 1, roughness: .3 }));
  brass.position.y = -.62;
  g.add(top, foot, brass);
  for (let i = 0; i < 3; i++) {
    const a = i * 2.094 + .5,
      c = new THREE.CatmullRomCurve3([
        [0, -2.95, 0], [.45, -3.05, 0], [.85, -3.45, 0], [1.1, -3.62, 0], [1.22, -3.60, 0]
      ].map((p) => new THREE.Vector3(...p))),
      m = new THREE.Mesh(new THREE.TubeGeometry(c, 24, .07, 10), oil);
    m.rotation.y = a;
    m.castShadow = true;
    g.add(m);
  }
  for (const m of [top, foot]) { m.castShadow = m.receiveShadow = true; }
  // level: height covered by the cloth (from the bottom up)
  g.update = (k, coverLevel) => {
    u.uDm.value.set(k, 0, 0);
    u.uCoverLevel.value = coverLevel;
    m1.visible = coverLevel > 0;
    s1.visible = s2.visible = coverLevel < 3.6;
    s1.material.opacity = s2.material.opacity = 1;
  };
  g.radius = (y, k) => {
    const [a, f] = profile(Math.min(3, Math.max(0, y))), p = deform([a, y, f], false, { k, w: 0, l: 0 });
    return [p[0] - .06, p[2] - .06];
  };
  return g;
}

// ---------- yellow measuring tape ----------
function tapeTex() {   // 8 rows, 20 cm each
  const c = document.createElement('canvas'), W = 2048, h = 96;
  c.width = W;
  c.height = h * 8;
  const x = c.getContext('2d');
  x.fillStyle = '#e6a91c';
  x.fillRect(0, 0, W, h * 8);
  x.fillStyle = '#2a1a08';
  x.strokeStyle = '#2a1a08';
  x.textAlign = 'center';
  x.textBaseline = 'middle';
  for (let r = 0; r < 8; r++) for (let m = -5; m <= 205; m++) {
    const X = m / 200 * W, l = m % 10 === 0 ? .42 : m % 5 === 0 ? .30 : .18;
    x.lineWidth = m % 10 === 0 ? 5 : 3;
    x.beginPath();
    x.moveTo(X, r * h);
    x.lineTo(X, r * h + h * l);
    x.stroke();
    if (m % 10 === 0) {
      const s = r * 20 + m / 10;
      x.font = `bold ${s % 10 === 0 ? 50 : 40}px Arial`;
      x.fillStyle = s % 10 === 0 ? '#9c1c10' : '#2a1a08';
      if (s > 0) x.fillText(String(s), X + (m === 0 ? 0 : 0), r * h + h * .72);
      x.fillStyle = '#2a1a08';
    }
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
  return t;
}
export function buildTape(mannequin) {
  const N = 420, g = new THREE.BufferGeometry(), P = new Float32Array((N + 1) * 2 * 3), S = new Float32Array((N + 1) * 2 * 2), ix = [];
  for (let i = 0; i < N; i++) {
    const a = i * 2;
    ix.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
  }
  g.setAttribute('position', new THREE.BufferAttribute(P, 3));
  g.setAttribute('uv', new THREE.BufferAttribute(S, 2));
  g.setIndex(ix);
  const m = new THREE.MeshPhysicalMaterial({
    color: 0xffffff, roughness: .42, clearcoat: .5, clearcoatRoughness: .35, side: THREE.DoubleSide, map: tapeTex()
  });
  m.onBeforeCompile = (sh) => {
    sh.fragmentShader = swap(sh.fragmentShader, '#include <map_fragment>', `float sm_=clamp(vMapUv.x,0.,159.99), qt=floor(sm_/20.), xx=fract(sm_/20.), yy=clamp(vMapUv.y,.02,.98); vec2 dx=vec2(dFdx(vMapUv.x)/20.,dFdx(vMapUv.y)/8.), dy=vec2(dFdy(vMapUv.x)/20.,dFdy(vMapUv.y)/8.);
    diffuseColor.rgb*=textureGrad(map,vec2(xx,1.-(qt+yy)/8.),dx,dy).rgb; diffuseColor.rgb*=1.-.35*smoothstep(.06,.0,min(vMapUv.y,1.-vMapUv.y)); diffuseColor.rgb*=1.12;`);
  };
  const o = new THREE.Mesh(g, m);
  o.frustumCulled = false;
  o.castShadow = true;
  const nq = Array.from({ length: N + 1 }, () => new THREE.Vector3()), yn = new THREE.Vector3(), tangent = new THREE.Vector3(), sh = new THREE.Vector3();
  // h: visibility; part: how much of the tape is out (0 on the table, 1 fully wrapped); squeeze: closing in on the body; wide: over the garment
  o.update = ({ part, squeeze, k, amount, clock, wide = 0 }) => {
    o.visible = part > .01;
    if (!o.visible) return;
    const LOOPS = 2.62, OX = [2.35, -.12, 1.25];
    const point = (u, out) => {   // u 0: the tail on the table, 1: the end on the shoulder
      const h = Math.max(0, (u - .20) / .80), a = 1.05 - h * LOOPS * Math.PI * 2,
        y = lerp(.42, 3.02, Math.pow(h, .94)) + .06 * Math.sin(a * 2 + clock), [rx, rz] = mannequin.radius(y, k),
        bo = lerp(.95, .30, squeeze) + .10 * Math.sin(h * 9 + clock * 1.3) * (1.2 - squeeze) + wide * .55, endOffset = ease(.86, 1, h) * .12;
      const X = (rx + bo + endOffset) * Math.cos(a), Z = (rz + bo + endOffset) * Math.sin(a);
      if (u < .20) {
        const q = u / .20, s = 1 - q, r0 = mannequin.radius(.42, k), bx = (r0[0] + bo) * Math.cos(1.05), bz = (r0[1] + bo) * Math.sin(1.05);
        out.set(s * s * s * OX[0] + 3 * s * s * q * (OX[0] - .95) + 3 * s * q * q * (bx + .62) + q * q * q * bx,
          s * s * s * OX[1] + 3 * s * s * q * (OX[1] - .06) + 3 * s * q * q * (.25 + .05 * Math.sin(clock)) + q * q * q * .42
          + .055 * q * Math.sin(1.05 * 2 + clock),
          s * s * s * OX[2] + 3 * s * s * q * 1.65 + 3 * s * q * q * (bz + .32) + q * q * q * bz);
      } else out.set(X, y, Z);
      return out;
    };
    for (let i = 0; i <= N; i++) point(i / N * part, nq[i]);
    // the front middle of the chest ring shows the number itself: the length is counted from that point
    let s = 0;
    const L = [0];
    for (let i = 1; i <= N; i++) {
      s += nq[i].distanceTo(nq[i - 1]) * 25;
      L.push(s);
    }
    let most = 9, b0 = 0;
    const uK = .2 + .8 * Math.pow((2.12 - .42) / 2.6, 1 / .94);
    for (let i = 0; i <= N; i++) {
      const u = i / N * part, d = Math.abs(u - uK) * 6 + (nq[i].z > .3 ? Math.abs(nq[i].x) : 3);
      if (d < most) {
        most = d;
        b0 = L[i];
      }
    }
    for (let i = 0; i <= N; i++) {
      tangent.subVectors(nq[Math.min(N, i + 1)], nq[Math.max(0, i - 1)]).normalize();
      const u = i / N * part, lie = ease(.10, .02, u);
      yn.set(0, 1, 0).addScaledVector(tangent, -tangent.y);
      if (lie > 0) {
        sh.set(-tangent.z, 0, tangent.x);
        yn.lerp(sh, lie);
      }
      yn.normalize().multiplyScalar(.082);
      const j = i * 6;
      P[j] = nq[i].x - yn.x;
      P[j + 1] = nq[i].y - yn.y;
      P[j + 2] = nq[i].z - yn.z;
      P[j + 3] = nq[i].x + yn.x;
      P[j + 4] = nq[i].y + yn.y;
      P[j + 5] = nq[i].z + yn.z;
      const q = i * 4, v = amount + (b0 - L[i]);
      S[q] = v;
      S[q + 1] = 1;
      S[q + 2] = v;
      S[q + 3] = 0;
    }
    g.attributes.position.needsUpdate = g.attributes.uv.needsUpdate = true;
    g.computeVertexNormals();
  };
  return o;
}
