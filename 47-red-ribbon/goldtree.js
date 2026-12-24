// The golden tree: tiers of hanging needle branches, a dark core that hides the trunk, baubles and a string of lights
import * as THREE from 'three';
import { pattern, mulberry32, lerp } from './utils.js';
import { starGeometry } from './decor.js';

const LOW = .82, HIGH = 4.12, WIDE = 1.46, STAR_Y = 4.42;   // height of the lowest and highest tier, radius at the bottom, height of the star
const radius = (h) => lerp(WIDE, .13, Math.pow(h, .86));

// one branch of length 1: a twig that bends down along +x, side twigs like a fish bone, short dense needles on each
function branchGeometry(n) {
  const p = [], bend = (x) => .1 * x - .5 * x * x, r = mulberry32(3), up = new THREE.Vector3(0, 1, 0);
  const needle = (o, d, e) => {   // three-sided needle: o start, d direction and length, e thickness
    const u = up.clone().cross(d); if (u.lengthSq() < 1e-8) u.set(1, 0, 0); u.normalize().multiplyScalar(e); const w = d.clone().cross(u).normalize().multiplyScalar(e), q = o.clone().add(d);
    const a = o.clone().add(u), b = o.clone().sub(u).add(w), c = o.clone().sub(u).sub(w); for (const v of [a, b, q, b, c, q, c, a, q]) p.push(v.x, v.y, v.z);
  };
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  for (let i = 0; i < 8; i++) { const a = i / 8, b = (i + 1) / 8; needle(V(a, bend(a), 0), V(b - a + .05, bend(b) - bend(a), 0), .018); }
  for (let i = 0; i < n; i++) {
    const x = .05 + .9 * i / (n - 1), y = bend(x), L = .3 * (1 - x * .68) * (.85 + .3 * r()), k = .1 - x;
    for (const s of [-1, 1]) {   // side twig: forward and sideways, hanging a little
      const d = V(.55, .05 + .35 * k - .1 * r(), s * .83).normalize(), o = V(x, y, 0), m = 4;
      needle(o, d.clone().multiplyScalar(L), .007);
      for (let j = 0; j < m; j++) {
        const t = (j + .6) / m, c = o.clone().addScaledVector(d, L * t), l = .085 * (1 - .45 * t) * (.85 + .3 * r());
        const side = V(-d.z, 0, d.x).multiplyScalar(s);   // the outer side of the twig
        needle(c, d.clone().multiplyScalar(.75).addScaledVector(side, .75).add(V(0, .35, 0)).normalize().multiplyScalar(l), .011);
        needle(c, d.clone().multiplyScalar(.75).addScaledVector(side, -.75).add(V(0, .3, 0)).normalize().multiplyScalar(l), .011);
        needle(c, d.clone().multiplyScalar(.6).add(V(0, .8, 0)).normalize().multiplyScalar(l * .8), .011);
      }
    }
    needle(V(x, y + .004, 0), V(.07, .1, 0).multiplyScalar(1 - x * .5), .011);
  }
  needle(V(.97, bend(.97), 0), V(.14, -.08, 0), .014);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.computeVertexNormals(); return g;
}

export function buildGoldTree({ Q, gold }) {
  const A = new THREE.Group(), r = mulberry32(21), M = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), S = new THREE.Vector3(), P = new THREE.Vector3(), tint = new THREE.Color();
  // bright tips and dark honey at the base keep the tiers apart
  const leaf = pattern(new THREE.MeshStandardMaterial({ color: 0xcf8426, metalness: .62, roughness: .46, envMapIntensity: 1.05, emissive: 0xff8a1c, emissiveIntensity: .04, side: THREE.DoubleSide }), 'golden-leaf', `float u=smoothstep(.15,1.0,vP.x), tip=smoothstep(.0,.1,length(vP.yz)); diffuseColor.rgb*=mix(vec3(.12,.06,.02),vec3(1.15,1.05,.9),u*mix(.55,1.,tip)); slR=1.3-.4*u; slH=0.;`, { relief: 0 });
  const tiers = Q.lite ? 10 : 11, spots = [], tips = [];
  for (let i = 0; i < tiers; i++) {
    const h = i / (tiers - 1), R = radius(h), y = lerp(LOW, HIGH, h), n = Math.round(lerp(21, 11, h) * (Q.lite ? .85 : 1));
    for (let j = 0; j < n; j++) {   // every tier: a long skirt and a shorter row above it, so no gap is left
      const a = (j + (i % 2) * .5 + (r() - .5) * .35) / n * Math.PI * 2, l = R * (.88 + .22 * r()), inner = i ? 1 : .84;
      spots.push([a, y + (r() - .5) * .04, l * inner, .06 + .08 * r() - .16 * h, h]);
      spots.push([a + .2 + r() * .1, y + .14 * lerp(1.25, .7, h), l * .74 * inner, .14 - .12 * h + .08 * r(), h]); if (j % 3 === 0) tips.push([a, y, l, h]);
    }
  }
  const branches = new THREE.InstancedMesh(branchGeometry(Q.lite ? 12 : 16), leaf, spots.length); branches.castShadow = branches.receiveShadow = true;
  // the bend grows with the length of the branch; the upper ones hang steeper
  spots.forEach(([a, y, l, k, h], i) => { q.setFromEuler(e.set((r() - .5) * .5, a, k, 'YXZ')); branches.setMatrixAt(i, M.compose(P.set(0, y + .16 * l, 0), q, S.set(l, l * lerp(1, 1.7, h), Math.max(l, .42)))); const g = .82 + .3 * r(); branches.setColorAt(i, tint.setRGB(g, g * .98, g * .93)); });
  A.add(branches);
  const core = new THREE.Mesh(new THREE.ConeGeometry(WIDE * .62, HIGH - LOW + .3, 24, 1), new THREE.MeshStandardMaterial({ color: 0x3e2408, metalness: .5, roughness: .7, emissive: 0xff8418, emissiveIntensity: .02 })); core.position.y = (HIGH + LOW) / 2 - .05; A.add(core);

  // baubles at the tips of the branches
  const tints = [0xb30a18, 0xffd58a, 0xc40e1e, 0xfff0d8], places = tips.filter((u, i) => u[3] < .9 && u[3] > .05 && i % 2 === 0), baubles = new THREE.InstancedMesh(new THREE.SphereGeometry(.066, 16, 12), new THREE.MeshPhysicalMaterial({ color: 0xffffff, metalness: .5, roughness: .16, clearcoat: 1, envMapIntensity: 1.3 }), places.length); q.identity();
  places.forEach(([a, y, l, h], i) => { baubles.setMatrixAt(i, M.compose(P.set(Math.cos(a) * l * .93, y - .3 * l - .04, -Math.sin(a) * l * .93), q, S.setScalar((.85 + .5 * r()) * (1 - .35 * h)))); baubles.setColorAt(i, tint.set(tints[i % 4])); }); baubles.castShadow = true; A.add(baubles);
  // a string of warm lights winds around the tree and hangs between the branches
  const N = 190, string = (u) => { const h = .09 + Math.pow(u, .8) * .87, a = h * 7 * Math.PI * 2, R = radius(h) * 1.0 + .03; return [Math.cos(a) * R, lerp(LOW, HIGH, h) - .24 * radius(h) - .05 * Math.abs(Math.sin(a * 2.5)), Math.sin(a) * R]; };
  A.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(Array.from({ length: 280 }, (_, i) => new THREE.Vector3(...string(i / 279)))), 560, .009, 5), gold));
  // bulb: a hot white-yellow middle and a dark amber edge, with a warm halo around it
  const uGlow = { value: 1 }, bulbs = new THREE.InstancedMesh(new THREE.SphereGeometry(.03, 14, 10), new THREE.ShaderMaterial({ uniforms: { uGlow },
    vertexShader: 'varying vec3 n,e; void main(){ vec4 p=modelViewMatrix*instanceMatrix*vec4(position,1.); n=normalize(mat3(modelViewMatrix)*mat3(instanceMatrix)*normal); e=-normalize(p.xyz); gl_Position=projectionMatrix*p; }',
    fragmentShader: 'varying vec3 n,e; uniform float uGlow; void main(){ float d=max(dot(normalize(n),normalize(e)),0.); vec3 c=mix(vec3(.62,.13,.008),vec3(1.5,.52,.05),smoothstep(.15,.7,d)); c=mix(c,vec3(3.4,2.5,1.25)*uGlow,smoothstep(.72,.97,d)); gl_FragColor=vec4(c,1.); }' }), N);
  const halos = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({ uniforms: { uGlow }, transparent: true, depthWrite: false, premultipliedAlpha: true,
    vertexShader: 'varying vec2 q; void main(){ q=position.xy*2.; vec4 p=modelViewMatrix*instanceMatrix*vec4(0.,0.,0.,1.); float k=length(modelViewMatrix[0].xyz)*length(instanceMatrix[0].xyz); p.xyz-=normalize(p.xyz)*.07*k; p.xy+=position.xy*.27*k; gl_Position=projectionMatrix*p; }',
    fragmentShader: 'varying vec2 q; uniform float uGlow; void main(){ float r=length(q); if(r>1.) discard; float a=exp(-r*r*5.)*(1.-r)*uGlow; gl_FragColor=vec4(vec3(1.,.34,.03)*a*.62,a*.5); }' }), N); halos.renderOrder = 3; halos.frustumCulled = false;
  for (let i = 0; i < N; i++) bulbs.setMatrixAt(i, M.compose(P.set(...string((i + .5) / N)), q, S.setScalar(.85 + .5 * (i % 3 === 0)))); halos.instanceMatrix = bulbs.instanceMatrix; A.add(bulbs, halos);
  const starM = gold.clone(); starM.emissive = new THREE.Color(0xffb83c); starM.emissiveIntensity = .55; starM.color.set(0xe0a030);
  const star = new THREE.Mesh(starGeometry(.42, .13), starM); star.castShadow = true; star.position.y = STAR_Y; A.add(star);
  return { group: A, star, glow: uGlow };
}
