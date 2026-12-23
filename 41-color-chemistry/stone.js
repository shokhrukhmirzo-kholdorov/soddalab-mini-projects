// One shader for limestone, plaster, powder, metal, crystal and leaves. Only the uniforms differ.
import * as THREE from 'three';
import { pattern, mulberry32 } from '../shared/utils.js';

const CODE = /* glsl */`
  float a=fb2(vP*uNq.y), b=n3(vP*uNq.y*9.); diffuseColor.rgb*=1.+(a-.47)*uNq.x*1.6+(b-.5)*uNq.x*.5;
  float t=abs(fb2(vP*uNq.y*.7+3.)-.47); diffuseColor.rgb*=1.-uNq.z*.45*smoothstep(.045,.0,t);
  slH=(b*.6+a)*uNq.w; slR=1.+(b-.5)*.3;`;

// stain: color patches, dense: density of the pattern, vein: stone veins, bump: relief
export function stone(color, { r = .8, m = 0, dog = .25, dense = 2, vein = 0, bump = .004, ray = 0, props = {} } = {}) {
  const mat = new THREE.MeshStandardMaterial({ color, roughness: r, metalness: m, emissive: color, emissiveIntensity: ray, side: THREE.DoubleSide, ...props });
  mat.shadowSide = THREE.DoubleSide;
  return pattern(mat, 'stone', CODE, { uniforms: { uNq: { value: new THREE.Vector4(dog, dense, vein, bump) } }, head: 'uniform vec4 uNq; float fb2(vec3 p){ return .5*n3(p)+.27*n3(p*2.03+7.1)+.085; }' });
}

export function add(parent, geo, mat, x = 0, y = 0, z = 0, shadow = true) {
  const o = new THREE.Mesh(geo, mat);
  o.position.set(x, y, z); o.castShadow = o.receiveShadow = shadow;
  parent.add(o);
  return o;
}

export const rotary = (point, n = 32) => new THREE.LatheGeometry(point.map(([x, y]) => new THREE.Vector2(x, y)), n);

// a wall with arches along its length: arches [center, half width, straight part]
export function archGeo(x0, x1, top, arches, thick, low = 0) {
  const s = new THREE.Shape([[x0, low], [x1, low], [x1, top], [x0, top]].map(([x, y]) => new THREE.Vector2(x, y)));
  for (const [c, w, h] of arches) {
    const p = new THREE.Path();
    p.moveTo(c - w, low + .001); p.lineTo(c - w, h); p.absarc(c, h, w, Math.PI, 0, true); p.lineTo(c + w, low + .001); p.closePath();
    s.holes.push(p);
  }
  const g = new THREE.ExtrudeGeometry(s, { depth: thick, bevelEnabled: true, bevelSize: .03, bevelThickness: .03, bevelSegments: 2, curveSegments: 20 });
  g.translate(0, 0, -thick / 2);
  return g;
}

// leaf: a long blade folded in the middle, length 1 (y axis)
function leafGeo() {
  const N = 4, p = [], idx = [], uv = [];
  for (let i = 0; i <= N; i++) {
    const u = i / N, w = Math.sin(Math.PI * (u * .9 + .05)) * .2;
    for (const k of [-1, 0, 1]) { p.push(k * w, u, (k ? .05 : 0) - .22 * u * u); uv.push(k * .5 + .5, u); }
    if (i < N) for (const q of [0, 1]) { const a = i * 3 + q; idx.push(a, a + 1, a + 3, a + 1, a + 4, a + 3); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx); g.computeVertexNormals();
  return g;
}

// a set of blades: the leaves of several trees and bushes in one draw call
export function leaves(seed = 5) {
  const r = mulberry32(seed), M = [], C = [], O = new THREE.Object3D(), c = new THREE.Color();
  const T = {
    r,
    leaf(x, y, z, uz, color, side) {   // side: where the leaves face (Vector3) or random
      O.position.set(x, y, z);
      const q = side || new THREE.Vector3(r() * 2 - 1, r() * 1.6 - .4, r() * 2 - 1).normalize();
      O.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), q); O.rotateY(r() * 6.28); O.scale.setScalar(uz); O.updateMatrix();
      M.push(O.matrix.clone()); const k = .72 + r() * .55; c.set(color); C.push(c.r * k, c.g * k, c.b * k);
    },
    // round foliage: dense on the surface
    clump(x, y, z, rx, ry, rz, n, uz, colors) {
      for (let i = 0; i < n; i++) {
        const t = r() * 6.283, h = r() * 2 - 1, q = Math.sqrt(1 - h * h), k = (.72 + .28 * r()) * (.86 + .22 * Math.sin(t * 3 + h * 5));
        const d = new THREE.Vector3(Math.cos(t) * q, h, Math.sin(t) * q);
        T.leaf(x + d.x * rx * k, y + d.y * ry * k, z + d.z * rz * k, uz * (.7 + r() * .6), colors[Math.floor(r() * colors.length)], d.clone().add(new THREE.Vector3(r() - .5, r() - .1, r() - .5)).normalize());
      }
    },
    cypress(x, y, z, tall, breadth, n, uz) {
      for (let i = 0; i < n; i++) {
        const h = r() ** 1.15, t = r() * 6.283, w = breadth * Math.sin(Math.PI * Math.min(1, h * .86 + .13)) ** .8 * (.8 + .25 * r());
        T.leaf(x + Math.cos(t) * w, y + h * tall, z + Math.sin(t) * w, uz * (.7 + .6 * r()), r() < .3 ? 0x55753a : 0x2c4d28, new THREE.Vector3(Math.cos(t) * .5, 1.4, Math.sin(t) * .5).normalize());
      }
    },
    ready(parent) {
      const o = new THREE.InstancedMesh(leafGeo(), stone(0xffffff, { r: .62, dog: .2, dense: 1.5, bump: 0 }), M.length);
      M.forEach((m, i) => o.setMatrixAt(i, m));
      o.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(C), 3);
      o.castShadow = o.receiveShadow = true; o.frustumCulled = false; parent.add(o);
      return o;
    },
  };
  return T;
}
