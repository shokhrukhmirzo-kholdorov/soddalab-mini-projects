// Desert at night: sharp dunes and the observatory on a cliff
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { ease } from '../shared/utils.js';
import { pattern } from './noise.js';
import { noise2, hills } from '../shared/props.js';

// Piece of wall with an arch
export function arch(w, h, aw, ah, q, tag = 0) {
  const s = new THREE.Shape([[-w / 2, 0], [w / 2, 0], [w / 2, h], [-w / 2, h]].map((p) => new THREE.Vector2(...p))), t = new THREE.Path(), r = aw / 2;
  t.moveTo(-r, tag); t.lineTo(r, tag); t.lineTo(r, ah - r); t.absarc(0, ah - r, r, 0, Math.PI); t.lineTo(-r, tag); s.holes.push(t);
  return new THREE.ExtrudeGeometry(s, { depth: q, bevelEnabled: false, curveSegments: 16 });
}
const box = (w, h, d, x, y, z) => new THREE.BoxGeometry(w, h, d).toNonIndexed().translate(x, y, z);
const nonIx = (g) => (g.index ? g.toNonIndexed() : g);

function height(x, z) {   // main dune: a sharp S-shaped crest that falls toward the viewer
  const s = 1.1 * Math.sin((z + 4) * .33) - .1 * (z + 4), d = x - s, e = Math.sqrt(d * d + .006), k = d < 0 ? 4.0 : 1.9;
  const old = Math.exp(-Math.pow((z + 3.5) / 7.5, 2)); let h = 2.25 * Math.exp(-e / k) * old;
  const far = ease(-8, -22, z), t = hills(x * .075 + 3, z * .11, 3), q = 1 - Math.abs(Math.sin(x * .16 + z * .11 + t * 3.2 + 1));
  h += far * (Math.pow(q, 1.5) * 2.1 - .5) + (hills(x * .22, z * .22 + 9, 3) - .5) * .5 * (1 - far * .3); return h;
}

export function buildDesert({ Q }) {
  const g = new THREE.Group(), n = Q.low ? 150 : 260, yg = new THREE.PlaneGeometry(1, 1, n, n).rotateX(-Math.PI / 2), P = yg.attributes.position, uv = yg.attributes.uv;
  for (let i = 0; i < P.count; i++) { const u = P.getX(i) * 2, v = P.getZ(i) + .5, x = Math.sign(u) * Math.pow(Math.abs(u), 1.7) * 62, z = 8 - Math.pow(1 - v, 1.9) * 88;
    P.setXYZ(i, x, height(x, z), z); uv.setXY(i, x, z); }
  yg.computeVertexNormals();
  const sand = pattern(new THREE.MeshStandardMaterial({ color: 0xa8835c, roughness: .92 }), 'sand19', `
    float dd=length(vViewPosition), k=smoothstep(26.,5.,dd); vec2 p=vP.xz; float w=fb3(vec3(p*.55,1.))*2.6; float f=p.y*9.5+p.x*2.4+w*3.2; float r=.5+.5*sin(f); r=pow(r,1.5); float f2=.5+.5*sin(p.y*23.+p.x*9.+w*6.);
    slH=(r*.028+f2*.006*smoothstep(9.,3.,dd))*k; diffuseColor.rgb*=.80+.30*r*k+.10*(1.-k); diffuseColor.rgb*=.82+.36*fb3(vec3(p*1.6,4.)); float d=n3(vec3(p*160.,2.)); diffuseColor.rgb*=1.+(d-.5)*.35*smoothstep(12.,3.,dd);`);
  const earth = new THREE.Mesh(yg, sand); earth.receiveShadow = true; g.add(earth);

  // ---------- observatory ----------
  const R = new THREE.Group(); g.add(R);
  const stone = pattern(new THREE.MeshStandardMaterial({ color: 0xa07c5c, roughness: .85 }), 'stone19', `vec2 q=vec2(vP.x+vP.z*.7,vP.y)*vec2(2.6,5.2); q.x+=.5*mod(floor(q.y),2.); vec2 f=fract(q); float c=smoothstep(0.,.07,f.x)*smoothstep(1.,.93,f.x)*smoothstep(0.,.1,f.y)*smoothstep(1.,.9,f.y); diffuseColor.rgb*=(.72+.34*h12(floor(q)))*(.65+.35*c); diffuseColor.rgb*=.8+.4*fb3(vP*3.); slH=c*.012;`);
  const rayMat = new THREE.ShaderMaterial({ vertexShader: 'varying vec3 vP; void main(){ vP=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'varying vec3 vP; void main(){ float y=fract(vP.y*.36+.05); vec3 c=mix(vec3(.55,.17,.03),vec3(1.15,.46,.11),exp(-pow((vP.y-1.)*.8,2.))); float p=step(.06,fract(vP.x*3.1+vP.z*3.1))*step(.05,fract(vP.y*2.6)); gl_FragColor=vec4(c*(.35+.65*p)*(.75+.25*y),1.); }' });
  const D = [], T = 14, r0 = 2.5, pw = 2 * r0 * Math.tan(Math.PI / T);
  for (let i = 0; i < T; i++) { const a = i / T * Math.PI * 2, m = new THREE.Matrix4().makeRotationY(a).multiply(new THREE.Matrix4().makeTranslation(0, 2.1, r0 - .16));
    D.push(arch(pw, 1.75, pw * .52, 1.35, .18, .28).applyMatrix4(m));
    D.push(box(.16, 1.8, .16, 0, 0, 0).applyMatrix4(new THREE.Matrix4().makeRotationY(a + Math.PI / T).multiply(new THREE.Matrix4().makeTranslation(0, 3, r0 + .07))));
    }
  const ring = (r, y, h, s = 56) => nonIx(new THREE.CylinderGeometry(r, r * 1.02, h, s).translate(0, y, 0));
  D.push(ring(2.82, 2.05, .2), ring(2.78, 3.93, .16), ring(2.62, 4.07, .14));
  const story = (x, z, w, h, status, by) => { const e = w / status; for (let i = 0; i < status; i++) { D.push(arch(e, h, e * .56, h * .76, .3, .1).translate(x - w / 2 + e * (i + .5), 0, z));
      D.push(box(.13, h, .14, x - w / 2 + e * i, h / 2, z + .34));
      } D.push(box(.13, h, .14, x + w / 2, h / 2, z + .34), box(w + .35, .16, by + .5, x, h + .06, z - by / 2 + .32), box(w + .2, .13, by + .4, x, h + .2, z - by / 2 + .32), box(w, h, .1, x, h / 2, z - by), box(.2, h, by, x - w / 2 + .1, h / 2, z - by / 2 + .1), box(.2, h, by, x + w / 2 - .1, h / 2, z - by / 2 + .1));
    for (let i = 0; i <= status; i++) D.push(nonIx(new THREE.ConeGeometry(.1, .34, 8).translate(x - w / 2 + e * i, h + .43, z + .2))); };
  story(0, 2.3, 6.2, 2.05, 6, 4.2); story(4.4, 1.7, 3.2, 1.65, 4, 2.6); D.push(box(6.8, .35, 5.6, 0, -.15, .4), box(4, .35, 3.6, 4.4, -.15, .5));
  for (const x of [-1.6, 1.6]) D.push(nonIx(new THREE.CylinderGeometry(.2, .24, 1.1, 12).translate(x * 1.9, 2.8, 2.1)), nonIx(new THREE.SphereGeometry(.24, 14, 8).translate(x * 1.9, 3.4, 2.1)));
  const wall = new THREE.Mesh(mergeGeometries(D.map((x) => { const y = nonIx(x);
    for (const k of Object.keys(y.attributes)) if (!['position', 'normal', 'uv'].includes(k)) y.deleteAttribute(k); return y; })), stone);
  wall.castShadow = wall.receiveShadow = true; R.add(wall);
  const rays = new THREE.Mesh(mergeGeometries([new THREE.CylinderGeometry(2.2, 2.2, 1.7, 40, 1, true).translate(0, 3, 0).toNonIndexed(), box(6, 1.95, .05, 0, 1, 1.9), box(3, 1.5, .05, 4.4, .8, 1.3)]), rayMat);
  R.add(rays);
  const glass = new THREE.Mesh(new THREE.SphereGeometry(2.42, 48, 24, 0, 6.2832, 0, Math.PI / 2).translate(0, 4.12, 0), pattern(new THREE.MeshPhysicalMaterial({ color: 0x27406e, metalness: .55, roughness: .16, clearcoat: 1, clearcoatRoughness: .06, emissive: 0xffa040, emissiveIntensity: .09 }), 'dome19', 'float p=n3(vP*3.); diffuseColor.rgb*=.7+.6*p; slR=.7+.7*p;'));
  glass.castShadow = true; R.add(glass);
  const rib = [], B = []; for (let i = 0; i < 16; i++) rib.push(new THREE.TorusGeometry(2.45, .035, 6, 24, Math.PI / 2).rotateY(i / 16 * Math.PI * 2).translate(0, 4.12, 0));
  for (const t of [.35, .7, 1.05]) rib.push(new THREE.TorusGeometry(2.45 * Math.cos(t), .03, 6, 56).rotateX(Math.PI / 2).translate(0, 4.12 + 2.45 * Math.sin(t), 0));
  rib.push(new THREE.SphereGeometry(.13, 12, 8).translate(0, 6.62, 0), new THREE.CylinderGeometry(.018, .03, .6, 6).translate(0, 6.95, 0));
  R.add(new THREE.Mesh(mergeGeometries(rib), new THREE.MeshStandardMaterial({ color: 0xb08a5a, metalness: .9, roughness: .35 })));
  // cliff: steep cracked rocks
  const jg = new THREE.CylinderGeometry(4.6, 7.4, 4.2, 90, 26, false), J = jg.attributes.position; for (let i = 0; i < J.count; i++) { const x = J.getX(i), y = J.getY(i), z = J.getZ(i), a = Math.atan2(z, x), r = Math.hypot(x, z);
    if (r < .01) continue; const q = 1 + .30 * (hills(a * 3.2 + 9, y * .35, 4) - .5) * 1.7 + .10 * (noise2(a * 14 + 40, y * 1.6) - .5) * 2, grade = .12 * Math.round((y + 2) * 1.4 + noise2(a * 5 + 9, 3) * 2) - .12 * (y + 2) * 1.4;
    const k = r > 4 ? q + grade * .16 : 1; J.setXYZ(i, x * k * 1.25, y, z * k); } jg.computeVertexNormals();
  const cliff = new THREE.Mesh(jg, pattern(new THREE.MeshStandardMaterial({ color: 0x6b4a36, roughness: .95 }), 'cliff19', 'float a=fb3(vP*vec3(2.4,.7,2.4)), b=fb3(vP*7.); diffuseColor.rgb*=.55+.9*a*b*1.7; slH=a*.16+b*.06;'));
  cliff.position.set(1.2, -2.35, .3); cliff.castShadow = cliff.receiveShadow = true; R.add(cliff);
  return { group: g, earth, observatory: R };
}
