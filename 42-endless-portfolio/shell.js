// The layers that make up an arch: terracotta and white stone shells, two panes of glass; a light running along the arches and brass signs with numbers
import * as THREE from 'three';
import { KIND } from './materials.js';
import { Molding, Surface, arc } from './shape.js';
import { FONT } from './writing.js';
import { INTERVAL } from './museum.js';
import { mulberry32 } from '../shared/utils.js';

const disc = arc(0, 0, 0.021, 1, -1, 10),
  box = (a, b, d, f = 0.02) => [
    [
      [a, -d],
      [a, -f],
    ],
    [
      [a, -f],
      [a + f, 0],
    ],
    [
      [a + f, 0],
      [b - f, 0],
    ],
    [
      [b - f, 0],
      [b, -f],
    ],
    [
      [b, -f],
      [b, -d],
    ],
    [
      [b, -d],
      [a, -d],
    ],
  ];
export function rayMat() {
  return new THREE.ShaderMaterial({
    uniforms: { uP: { value: 1 }, uK: { value: 0 }, uC: { value: new THREE.Color(1, 0.58, 0.2) } },
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    vertexShader:
      `attribute float aU; varying float vU; varying vec3 vN,vV; void main(){
        vU=aU; vec4 v=modelViewMatrix*vec4(position,1.); vN=normalMatrix*normal;
        vV=-v.xyz; gl_Position=projectionMatrix*v; }`,
    fragmentShader:
      `varying float vU; varying vec3 vN,vV; uniform float uP,uK; uniform vec3 uC;
        void main(){ float a=1.-smoothstep(uP-.02,uP+.004,vU); float f=max(dot(normalize(vN),normalize(vV)),0.);
        float b=exp(-abs(vU-uP)*26.)*step(.001,uP)*step(uP,.999); vec3 c=mix(uC*2.2,vec3(3.5,2.5,1.25),f*f);
        gl_FragColor=vec4(c*uK*a*(1.+b*1.6),1.); }`,
  });
}
const glassMat = () =>
  new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    uniforms: { uK: { value: 0 } },
    vertexShader:
      `varying vec3 vN,vV,vP; void main(){ vP=position; vec4 v=modelViewMatrix*vec4(position,1.);
        vN=normalMatrix*normal; vV=-v.xyz; gl_Position=projectionMatrix*v; }`,
    fragmentShader:
      `varying vec3 vN,vV,vP; uniform float uK; void main(){ float f=pow(1.-abs(dot(normalize(vN),normalize(vV))),2.2);
        float s=smoothstep(.16,.0,abs(vP.x*.8+vP.y*.55-1.1))*.10; gl_FragColor=vec4(mix(vec3(.86,.95,.95),vec3(1.,.96,.90),f)*1.02,(.075+f*.55+s)*uK);
        }`,
  });

export function buildShell(mat) {
  const G = new THREE.Group(),
    terracotta = new Molding(mat, box(-0.17, 0.1, 0.34), { color: 0xcf6c54, r: 0.93, kind: KIND.plaster, isOpen: true }),
    white = new Molding(mat, box(-0.15, 0.05, 0.26), { color: 0xeadccd, r: 0.9, kind: KIND.white, isOpen: true }),
    ray = new Molding(rayMat(), [disc], { isOpen: false });
  ray.castShadow = false;
  const back = new Surface(mat, { color: 0xc08a3c, r: 0.42, m: 0.9, kind: KIND.bronze }),
    ease = [glassMat(), glassMat()],
    glass = ease.map((m) => {
      const y = new Surface(m),
        r = new Molding(m, box(-0.01, 0.012, 0.03, 0.004), { isOpen: false }),
        g = new THREE.Group();
      y.renderOrder = r.renderOrder = 5;
      r.castShadow = false;
      g.add(y, r);
      return { g, y, r, m };
    });
  G.add(terracotta, white, ray, back, ...glass.map((s) => s.g));
  return {
    G,
    ray,
    // e: spreading apart 0..1; sink: the shells going down into the water 0..1; zr: the z of the gilded molding
    lay({ W, H, e, seam, zr, side, view }) {
      G.visible = view;
      if (!view) return;
      const r = W / 2,
        d = -seam * 4.4,
        q = Math.max(0.12, e);
      terracotta.lay(W - 0.02, H, r - 0.01, 0, q);
      terracotta.position.set(0, d, -0.1 - 1.92 * e);
      white.lay(W - 0.08, H - 0.05, r - 0.04, 0, q);
      white.position.set(0, d, -0.09 - 1.2 * e);
      terracotta.visible = white.visible = seam < 0.999;
      glass.forEach((s, i) => {
        s.y.lay(W - 0.03, H - 0.02, r - 0.015, 0);
        s.r.lay(W - 0.03, H - 0.02, r - 0.015, 0);
        s.g.position.set(0, d, -0.075 - (i ? 0.42 : 0.78) * e);
        s.m.uniforms.uK.value = e;
        s.g.visible = e > 0.01 && seam < 0.999;
      });
      back.lay(W - 0.02, H - 0.01, r - 0.01, 0);
      back.position.set(0, d, zr - 0.12 - 0.06 * e);
      back.visible = seam < 0.999 && e > 0.01;
      ray.lay(W - 0.16, H - 0.09, r - 0.08, 0);
      ray.position.set(0, 0.012 + d, zr - 0.085);
      ray.material.uniforms.uK.value = side;
      ray.visible = side > 0.003 && seam < 0.999;
    },
  };
}

// the ring of light in four arches and the sign with a number
export function buildMarks(mat, quantity) {
  const G = new THREE.Group(),
    L = [],
    c = document.createElement('canvas');
  c.width = 512;
  c.height = 128;
  const x = c.getContext('2d');
  x.fillStyle = '#000';
  x.fillRect(0, 0, 512, 128);
  x.fillStyle = '#fff';
  x.font = `700 82px ${FONT}`;
  x.textAlign = 'center';
  x.textBaseline = 'alphabetic';
  for (let i = 0; i < quantity; i++) x.fillText('0' + (i + 1), 64 + i * 128, 92);
  const t = new THREE.CanvasTexture(c);
  t.anisotropy = 8;
  for (let j = 0; j < 5; j++) {
    const g = new THREE.Group(),
      ray = new Molding(rayMat(), [disc], { isOpen: true }),
      d = new Surface(mat, { color: 0xecc886, r: 0.5, m: 0.72, kind: KIND.bronze }),
      r = new Molding(
        mat,
        [
          arc(-0.012, 0, 0.012, 0.5, 0, 4),
          [
            [0, 0],
            [0, -0.05],
          ],
        ],
        { color: 0xe2a84c, r: 0.3, m: 1, kind: KIND.bronze },
      );
    ray.lay(2.38, 3.54, 1.19, 0);
    ray.castShadow = false;
    ray.position.set(0, 0, -0.02);
    r.lay(0.34, 0.34, 0.17, 0.17);
    d.lay(0.316, 0.316, 0.158, 0.158);
    d.position.y = 0.012;
    d.position.z = 0.012;
    const b = new THREE.Mesh(
      new THREE.PlaneGeometry(0.26, 0.26),
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        uniforms: { tT: { value: t }, uI: { value: 0 }, uN: { value: quantity } },
        vertexShader: 'varying vec2 vU; void main(){ vU=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
        fragmentShader:
          `varying vec2 vU; uniform sampler2D tT; uniform float uI,uN; void main(){
            float a=texture2D(tT,vec2((vU.x+uI)/4.,vU.y)).r; if(a<.01) discard; gl_FragColor=vec4(.035,.016,.006,a);
            }`,
      }),
    );
    b.position.set(0, 0.17, 0.014);
    const lg = new THREE.Group();
    lg.add(r, d, b);
    lg.position.set(1.6, 1.72, 0.045);
    g.add(ray, lg);
    g.position.z = -j * INTERVAL;
    G.add(g);
    L.push({ g, ray: ray.material.uniforms, digit: b.material.uniforms.uI, mark: lg });
  }
  return { G, L };
}

// golden dust that flies up when the frame rises and the layers spread
export function buildDust(Q) {
  const n = Q.amount(260),
    r = mulberry32(12),
    p = new Float32Array(n * 3),
    a = new Float32Array(n * 2);
  for (let i = 0; i < n; i++) {
    p[i * 3] = (r() - 0.5) * 4.6;
    p[i * 3 + 1] = r() * 3.6;
    p[i * 3 + 2] = (r() - 0.5) * 2.6;
    a[i * 2] = r();
    a[i * 2 + 1] = 2 + Math.floor(r() * 4);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(p, 3));
  g.setAttribute('aA', new THREE.BufferAttribute(a, 2));
  const m = new THREE.Points(
    g,
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: { uF: { value: 0 }, uK: { value: 0 }, uPx: { value: 500 } },
      vertexShader:
        `attribute vec2 aA; varying float vA; uniform float uF,uPx; void main(){
          float t=6.28318*uF; vec3 p=position; p.x+=.18*sin(t*aA.y+aA.x*40.); p.y=mod(p.y+uF*aA.y*3.6,3.6);
          vA=(.4+.6*sin(t*aA.y*4.+aA.x*90.))*smoothstep(0.,.5,p.y)*smoothstep(3.6,2.8,p.y);
          vec4 v=modelViewMatrix*vec4(p,1.); gl_Position=projectionMatrix*v; gl_PointSize=min(uPx*(.010+.016*aA.x)/-v.z,9.);
          }`,
      fragmentShader:
        `varying float vA; uniform float uK; void main(){ float d=length(gl_PointCoord-.5);
          gl_FragColor=vec4(vec3(1.4,1.0,.55)*smoothstep(.5,.05,d)*vA*uK,1.); }`,
    }),
  );
  m.frustumCulled = false;
  m.renderOrder = 6;
  return m;
}
