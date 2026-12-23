// Fish and corals: one shader, three kinds of geometry
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { LIB, U, profileJS } from './glsl.js';
import { BUTTON, topCode } from './button.js';
import { mulberry32, ease } from '../shared/utils.js';

const part = (g, k) => {
  g.deleteAttribute('uv');
  g.setAttribute('aQ', new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count).fill(k), 1));
  return g;
};
function fishGeo() {   // the head is at +x; body, tail, fins
  const P = [],
    I = [],
    X = 18,
    A = 14,
    H = (u) => .27 * Math.pow(Math.sin(Math.PI * Math.min(1, u ** .72)), .72) * (1 - .12 * u) + (u > .8 ? .045 * (u - .8) / .2 : 0);
  for (let i = 0; i <= X; i++) {
    const u = i / X, h = i === 0 ? 0 : Math.max(.045, H(u)), w = h * (.52 - .3 * u);
    for (let j = 0; j <= A; j++) {
      const a = j / A * Math.PI * 2;
      P.push(.5 - u * .84, Math.sin(a) * h, Math.cos(a) * w);
    }
  }
  for (let i = 0; i < X; i++) for (let j = 0; j < A; j++) {
    const a = i * (A + 1) + j, b = a + A + 1;
    I.push(a, a + 1, b, b, a + 1, b + 1);
  }
  const t = new THREE.BufferGeometry();
  t.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  t.setIndex(I);
  t.computeVertexNormals();
  const floaters = (n, z = 0) => {
    const s = new THREE.Shape(n.map(([x, y]) => new THREE.Vector2(x, y))), g = new THREE.ShapeGeometry(s);
    if (z) {
      g.rotateX(z);
      g.translate(0, -.03, Math.sign(z) * .08);
    }
    return g;
  };
  const el = (g) => {
    const k = new THREE.BufferGeometry();
    k.setAttribute('position', g.attributes.position);
    k.setAttribute('normal', g.attributes.normal);
    k.setIndex(g.index);
    return k;
  };
  return mergeGeometries([part(t, 0), ...[floaters([[-.3, .05], [-.42, .17], [-.56, .23], [-.6, .14], [-.56, 0], [-.6, -.14], [-.56, -.23], [-.42, -.17], [-.3, -.05]]), floaters([[.2, .2], [.1, .34], [-.04, .36], [-.12, .3], [-.24, .3], [-.3, .18], [-.27, .08], [.1, .16]]), floaters([[-.02, -.2], [-.1, -.33], [-.2, -.31], [-.25, -.1]]), floaters([[.17, 0], [.1, -.13], [-.03, -.15], [-.06, -.03], [.06, .04]], .75), floaters([[.17, 0], [.1, -.13], [-.03, -.15], [-.06, -.03], [.06, .04]], -.75)].map((g) => part(el(g), 1))]);
}
function coralGeo(seed, tufted) {   // a branching coral or a soft tuft
  const r = mulberry32(seed), G = [];
  const branch = (o, d, R, L, n) => {
    const u = o.clone().addScaledVector(d, L),
      g = new THREE.CylinderGeometry(R * (tufted ? .55 : .8), R, L, 6, 2, false);
    g.translate(0, L / 2, 0);
    g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d));
    g.translate(o.x, o.y, o.z);
    G.push(part(g, 2));
    const b = new THREE.IcosahedronGeometry(R * (tufted ? .8 : 1.02), 1);
    const bi = new THREE.BufferGeometry();
    bi.setAttribute('position', b.attributes.position);
    bi.setAttribute('normal', b.attributes.normal);
    bi.setIndex([...Array(b.attributes.position.count).keys()]);
    bi.translate(u.x, u.y, u.z);
    G.push(part(bi, 2));
    if (n > 0) for (let i = 0, k = 2 + (r() > .5 ? 1 : 0); i < k; i++) branch(u, d.clone().add(new THREE.Vector3(r() - .5, r() * .35, r() - .5).multiplyScalar(1.5)).normalize(), R * .76, L * (.72 + r() * .25), n - 1);
  };
  if (tufted) for (let i = 0; i < 13; i++) {
    const a = r() * 6.28, k = .15 + r() * .75;
    branch(new THREE.Vector3(Math.cos(a) * k * .16, 0, Math.sin(a) * k * .16), new THREE.Vector3(Math.cos(a) * k, 1, Math.sin(a) * k).normalize(), .045, .22 + r() * .2, 1);
  }
  else for (let i = 0; i < 3; i++) {
    const a = i * 2.1 + r();
    branch(new THREE.Vector3(Math.cos(a) * .05, 0, Math.sin(a) * .05), new THREE.Vector3(Math.cos(a) * .55, 1, Math.sin(a) * .55).normalize(), .075, .25, 3);
  }
  return mergeGeometries(G);
}
const VS = `attribute float aQ,aSpecies,aF; attribute vec3 aColor; varying vec3 vW,vN,vL,vTint; varying float vQ,vSpecies; ${LIB}
 void main(){ vec3 p=position; vSpecies=aSpecies; vQ=aQ; vL=p; vTint=aColor; if(aQ<1.5){ float k=.5-p.x; p.z+=sin(uT*7.+aF-k*4.4)*.085*k*k*1.6; if(aQ>.5) p.z+=sin(uT*9.+aF)*.02; } else { p.x+=sin(uT*1.1+aF+p.y*2.)*.05*p.y*p.y; }
 vec4 w=modelMatrix*instanceMatrix*vec4(p,1.); vW=w.xyz; vN=normalize(mat3(instanceMatrix)*normal); gl_Position=projectionMatrix*viewMatrix*w; }`;
const FS = `varying vec3 vW,vN,vL,vTint; varying float vQ,vSpecies; ${LIB}
 void main(){ if(waterO(vW).x<0.) discard; vec3 V=normalize(cameraPosition-vW), N=normalize(vN); if(dot(N,V)<0.) N=-N; vec3 c=vTint;
  if(vQ<1.5){ float x=vL.x+.035*sin(vL.y*9.);
   if(vSpecies<.5){ float ch=min(min(abs(x-.215)-.042,abs(x+.035-.035*smoothstep(.13,.0,abs(vL.y)))-.045),abs(x+.27)-.024); vec3 t=mix(vec3(1.35,.15,.004),vec3(1.4,.27,.02),smoothstep(-.05,-.2,vL.y)); c=mix(vec3(.93,.95,.98),vec3(.012),smoothstep(-.003,.003,ch)); c=mix(c,t,smoothstep(.013,.019,ch)); if(vQ>.5){ c=t; float ck=max(abs(vL.x+.42)*2.4,abs(vL.y)*1.); if(length(vec2((vL.x+.40)*.9,vL.y))>.165||vL.y>.30||vL.y<-.285) c=vec3(.015); } }
   else if(vSpecies<1.5){ c=mix(c,c*vec3(1.,1.1,.6),smoothstep(-.1,.2,vL.y)); }
   else { c=mix(vec3(.015,.10,.55),vec3(.5,.72,.85),smoothstep(.02,-.16,vL.y)); c=mix(c,vec3(1.,.62,.03),smoothstep(-.2,-.32,vL.x)); }
   if(vQ<.5){ float g=length(vec2(vL.x-.375,vL.y-.045)); c=mix(c,vec3(.9),smoothstep(.041,.036,g)*step(vSpecies,.5)); c=mix(c,vec3(.004),smoothstep(.031,.025,g)); c+=.9*smoothstep(.012,.006,length(vec2(vL.x-.383,vL.y-.057))); c*=.86+.2*n2(vL.xy*60.); }
  } else { float u=smoothstep(.15,.95,vL.y); c=mix(c*.35,c*1.25+.05,u); c*=.8+.45*n2(vL.xz*38.+vL.y*31.); }
  float l=max(N.y,0.), f=pow(1.-max(dot(N,V),0.),3.); vec3 r=c*(vec3(.18,.42,.46)+vec3(.95,1.15,1.05)*(l*.75+.25)+vec3(.5,.9,.85)*caustics(vW.xz*.26+vW.y*.1)*(.25+l)); r+=c*max(dot(N,V),0.)*.38+vec3(.12,.5,.5)*f*.5;
  gl_FragColor=vec4(waterColor(r,vW),1.); }`;
export function buildLife({ scene, Q }) {
  const mat = new THREE.ShaderMaterial({ uniforms: U, vertexShader: VS, fragmentShader: FS, side: THREE.DoubleSide }),
    r = mulberry32(12),
    M = new THREE.Matrix4(),
    q = new THREE.Quaternion(),
    e = new THREE.Euler(),
    p = new THREE.Vector3(),
    s = new THREE.Vector3();
  const target = (g, J) => {
    const n = J.length;
    g.setAttribute('aSpecies', new THREE.InstancedBufferAttribute(new Float32Array(J.map((j) => j.species || 0)), 1));
    g.setAttribute('aF', new THREE.InstancedBufferAttribute(new Float32Array(J.map(() => r() * 6.28)), 1));
    g.setAttribute('aColor', new THREE.InstancedBufferAttribute(new Float32Array(J.flatMap((j) => j.color || [1, 1, 1])), 3));
    const m = new THREE.InstancedMesh(g, mat, n);
    m.frustumCulled = false;
    scene.add(m);
    return m;
  };
  // corals: inside some keys, around the keyboard and in the front corners
  const COLOR = [[.95, .16, .34], [.93, .30, .10], [.62, .16, .62], [.30, .52, .10], [.85, .42, .5]], A = [], B = [];
  BUTTON.forEach((t) => {
    if (['Space', 'Space2', 'ControlRight', 'KeyK'].includes(t.code) ? false : r() > .42) return;
    const n = t.breadth > 2 ? 5 : t.breadth > 1.4 ? 3 : 2;
    for (let i = 0; i < n; i++) {
      const o = r() > .45 ? A : B, z = .3 + r() * .22;
      o.push({
        x: t.x + (n < 3 ? (i - .5) * .36 : ((i + .5) / n - .5) * (t.breadth - .45)),
        y: -.2,
        z: t.z + (r() - .4) * .34,
        k: z * (o === A ? .72 : .95),
        color: COLOR[o === A ? Math.floor(r() * 3) : 3 + Math.floor(r() * 2)]
      });
    }
  });
  for (const [x, y, z, k, c, a] of [[-7.4, -.75, 6.1, 1.15, 0, 0], [-6.6, -.95, 6.9, .8, 2, 0], [-8.2, -.7, 5.4, 1.1, 2, 0], [7.1, -.7, 6.5, 1.05, 0, 0], [8, -.8, 5.8, 1.2, 4, 0], [6.3, -.95, 7, .7, 1, 0], [-7.9, -.9, 7.2, 1.1, 3, 1], [7.7, -.9, 7.4, 1, 3, 1], [-10, -.9, -1.6, 1.7, 0, 0], [-9.4, -1, .4, 1.3, 3, 1], [10.2, -.9, -2, 1.7, 1, 0], [9.6, -1, .3, 1.3, 4, 1], [-9.6, 2.5, -4.6, 1.2, 2, 0], [10.6, 1.8, -5.6, 1.2, 0, 0], [-6, -1, -4.6, 1.5, 1, 0], [5.4, -1, -5, 1.6, 2, 0], [0, -1, -6, 1.3, 0, 0]]) (a ? B : A).push({ x, y, z, k, color: COLOR[c] });
  const put = (m, J) => J.forEach((j, i) => m.setMatrixAt(i, M.compose(p.set(j.x, j.y, j.z), q.setFromEuler(e.set(0, r() * 6.28, 0)), s.setScalar(j.k))));
  const mA = target(coralGeo(5, false), A), mB = target(coralGeo(9, true), B);
  put(mA, A);
  put(mB, B);
  // fish: [center, radius, speed, size, kind]
  const J = [];
  const add = (species, x, y, z, rx, rz, w, k, f, color) => J.push({ species, x, y, z, rx, rz, w, k, f, color });
  [[-.4, 3.3, -1.2, 3.4, .9, .26, .92, 0], [.5, 2.75, -.3, 3.2, .8, .26, .80, .55], [3.1, 4.1, -2.4, 3.2, 1, .24, .74, 1.2], [-2.4, 1.9, .3, 3, .7, .28, .62, 2.6], [2.2, 2.3, -1.6, 2.6, .8, .3, .7, 3.9]].forEach((a) => add(0, ...a));
  for (let i = 0; i < 9; i++) add(2, -4.4 + r() * 1.5, 3.2 + r() * 2.6, -5 - r() * 2, 4.4, 1.2, .17, .6 + r() * .3, i * .33 + r() * .2);
  for (let i = 0; i < 7; i++) add(1, 4 + r() * 1.4, 2.8 + r() * 2.4, -4.6 - r() * 2, 4, 1.1, .2, .6 + r() * .3, 3 + i * .4, i % 2 ? [1, .62, .03] : [.25, .62, .8]);
  // the tiny ones inside the keys
  const inner = [['ControlRight', 0, .44, .0], ['Space', 2, .36, .9], ['Space2', 1, .38, 2.2], ['Space', 2, .32, 2.7], ['KeyK', 1, .3, 1], ['KeyG', 0, .34, 3], ['ShiftRight', 1, .32, 4], ['KeyB', 0, .3, 5], ['KeyU', 2, .28, .4]];
  for (const [code, species, k, f] of inner) {
    const t = BUTTON[topCode[code]];
    J.push({ species, btn: t, x: t.x, y: .33, z: t.z + .04, rx: Math.max(.05, t.breadth / 2 - .36), rz: .07, w: .5, k, f, color: [1, .66, .02] });
  }
  const mF = target(fishGeo(), J);
  return {
    update(P, t, scares) {
      const view = P.w > .001;
      mF.visible = mA.visible = mB.visible = view;
      if (!view) return;
      J.forEach((j, i) => {
        const a = t * j.w + j.f, qy = Math.sin(a) * .12 * (j.btn ? .25 : 1);
        let x = j.x + Math.cos(a) * j.rx,
          z = j.z + Math.sin(a) * j.rz,
          y = j.y + qy + (j.btn ? 0 : Math.sin(a * 2.3) * .16),
          dx = -Math.sin(a) * j.rx,
          dz = Math.cos(a) * j.rz,
          yo = Math.sin(a * 2.3 + 1.6) * .1;
        if (!j.btn) {
          const old = U.uF.value + 4.6 + (i % 5) * .7;
          if (x < old) {
            const k = old - x;
            x = old + .1 * Math.sin(t + i);
            dx = dx / (1 + k) - (P.w < .999 ? Math.min(3, k) : 0);
          }
          const deep = profileJS(x, z) - .5 - .5 * j.k;
          if (P.w < .999 && y > deep) y = deep;
          for (const b of scares) {
            const u = Math.hypot(x - b.x, (y - b.y) * 1.3),
              g = Math.exp(-b.age * 1.1) * ease(0, .25, b.age) * Math.exp(-u * u * .16) * 2.2;
            x += (x - b.x) / (u + .3) * g;
            y += Math.max(-.6, (y - b.y)) / (u + .3) * g * .5;
          }
        }
        const yaw = Math.atan2(-dz, dx);
        mF.setMatrixAt(i, M.compose(p.set(x, y, z), q.setFromEuler(e.set(0, yaw, yo * Math.sign(dx || 1) * .8, 'YXZ')), s.setScalar(j.k)));
      });
      mF.instanceMatrix.needsUpdate = true;
    }
  };
}
