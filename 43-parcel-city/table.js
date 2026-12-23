// A walnut table, light from a window and things on the table; in near views a soft sky behind
import * as THREE from 'three';
import { pattern, mulberry32 } from '../shared/utils.js';
import { Assembly, place, rotary } from './assembly.js';

export function buildTable(scene) {
  const m = pattern(new THREE.MeshStandardMaterial({ color: 0x6a3f26, roughness: .5 }), 'table-walnut', `
    vec2 p=vP.xy; float layer=floor(p.y/3.4+.18), k=h12(vec2(layer,4.)); p.x+=k*37.;
    float e=fb3(vec3(p.x*.16,p.y*.8,k*9.)), t=n3(vec3(p.x*.9,p.y*26.,k*5.))*.55+n3(vec3(p.x*2.6,p.y*70.,1.))*.45, h=sin((p.y*2.2+e*9.)*5.)*.5+.5;
    vec2 fw=fwidth(vP.xy); float fy=max(fw.x,fw.y); t=mix(t,.5,smoothstep(.003,.013,fy)); float ch=abs(fract(p.y/3.4+.18)-.5)*3.4; ch=mix(1.,smoothstep(0.,.035+fy*1.5,1.7-ch),.035/(.035+fy*.8));
    diffuseColor.rgb*=(.42+.5*h*t+.62*t)*(.8+.4*k); diffuseColor.rgb*=mix(.25,1.,ch); slH=t*.014-(1.-ch)*.03*smoothstep(.02,.004,fy); slR=.72+.5*t;`);
  const s = new THREE.Mesh(new THREE.PlaneGeometry(90, 70), m); s.rotation.x = -Math.PI / 2; s.receiveShadow = true; scene.add(s);
  return s;
}

// window frame: its shadow falls on the table as lanes of light (seen only in the shadow map)
export function buildWindow(scene) {
  const mat = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false, side: THREE.DoubleSide }), g = new THREE.Group();
  for (const [w, h, x, y] of [[14, 60, -15.2, 0], [1, 60, -4.6, 0], [1.2, 60, 5.6, 0], [30, 60, 25.5, 0], [60, 14, 0, 14.6], [60, .8, 0, 3.4], [60, 14, 0, -16]]) {
    const o = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat); o.position.set(x, y, 0); o.castShadow = true; o.frustumCulled = false; g.add(o);
  }
  scene.add(g); return g;
}

export function buildObjects(scene, M) {
  const Y = new Assembly(), r = mulberry32(5);
  const smooth = (q) => new THREE.SplineCurve(q.map(([a, b]) => new THREE.Vector2(a, b))).getSpacedPoints(60).map((p) => [Math.max(.001, p.x), p.y]);
  const vase = (x, z, s, q, uv) => Y.add(rotary(smooth(q).map(([a, b]) => [a * s, b * s]), 72), 'ceramic', 0xffffff, place(x, 0, z), { uv });
  vase(-7.4, -6.4, 1, [[.01, 0], [1.3, 0], [1.42, .1], [2.0, 1.1], [2.25, 2.2], [2.05, 3.3], [1.5, 4.1], [1.35, 4.5], [1.6, 4.8], [1.5, 4.9], [1.2, 4.6]], [10, 6.5]);
  vase(-3.3, -8.6, 1, [[.01, 0], [1.35, 0], [1.4, .08], [1.4, 2.7], [1.5, 2.85], [1.4, 3], [1.2, 2.9]], [9, 4.6]);
  const bowl = [[.01, 0], [.9, 0], [.95, .12], [.75, .25], [1.5, .55], [2.05, 1.1], [2.25, 1.65], [2.32, 1.7], [2.2, 1.72], [1.95, 1.15], [1.4, .65], [.01, .42]];
  Y.add(rotary(bowl, 48), 'metal', 0x8f6a3a, place(7.8, 0, -6.6));
  for (let i = 0; i < 40; i++) { const a = i / 40 * 6.283; Y.add(new THREE.SphereGeometry(.09, 8, 6), 'metal', 0xb58a4c, place(7.8 + Math.cos(a) * 2.2, 1.45, -6.6 + Math.sin(a) * 2.2)); }
  const walnutBall = (x, y, z, s) => { const g = new THREE.SphereGeometry(s, 26, 20), P = g.attributes.position; for (let i = 0; i < P.count; i++) { const zz = P.getZ(i), q = Math.exp(-Math.abs(zz) * 9 / s * .5) * .07; P.setXYZ(i, P.getX(i) * (1 + q), P.getY(i) * 1.08 * (1 + q), zz * .92); } Y.add(g, 'walnut', 0x9a5f2e, place(x, y, z, r() * 6, 1, r() * 3)); };
  for (const [a, b, c] of [[0, 1.35, 0], [1.05, 1.3, .3], [-1, 1.32, .25], [.3, 1.3, 1.05], [-.45, 1.28, -1], [.75, 1.3, -.85], [.15, 2.15, .15], [-.65, 1.95, .75], [.85, 2, -.2]]) walnutBall(7.8 + a, b, -6.6 + c, .62);
  walnutBall(5, .56, -5.2, .56);
  // satin cloth: in the front left corner, with its folds
  const g = new THREE.PlaneGeometry(9, 7, 70, 50).rotateX(-Math.PI / 2), P = g.attributes.position;
  for (let i = 0; i < P.count; i++) { const x = P.getX(i), z = P.getZ(i), ch = Math.min(1, (4.5 - Math.abs(x)) * 2.4, (3.5 - Math.abs(z)) * 2.4); P.setY(i, .035 + Math.max(0, Math.sin(x * 1.3 + Math.sin(z * .7) * 1.2) * .5 + .5) * .16 * Math.max(0, ch)); }
  g.computeVertexNormals(); Y.add(g, 'satin', 0xffffff, place(-8.6, 0, 6.6, .62), { uv: [5.5, 7] });
  const o = Y.mesh(M); scene.add(o); return o;
}

// background: the half dark of a room (0) and an afternoon sky (1)
export function buildSky(scene) {
  const U = { uK: { value: 0 } };
  const o = new THREE.Mesh(new THREE.SphereGeometry(45, 32, 20), new THREE.ShaderMaterial({ uniforms: U, side: THREE.BackSide, depthWrite: false,
    vertexShader: 'varying vec3 vD; void main(){ vD=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `uniform float uK; varying vec3 vD; float h(vec2 p){ return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5); }
      float n(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
      void main(){ vec3 d=normalize(vD); float y=d.y; vec2 p=vec2(atan(d.x,-d.z)*3.,y*6.);
       vec3 room=mix(vec3(.05,.022,.01),vec3(.16,.08,.035),smoothstep(-.1,.5,y+.25*n(p*1.3)));
       vec3 os=mix(vec3(.95,.68,.42),vec3(.24,.42,.62),smoothstep(-.02,.5,y)); float b=n(p*1.1+2.)*.6+n(p*2.6)*.3+n(p*5.)*.1; os=mix(os,vec3(1.05,.86,.66),smoothstep(.5,.78,b)*.6*smoothstep(0.,.25,y));
       os=mix(vec3(.3,.2,.1),os,smoothstep(-.12,.03,y)); gl_FragColor=vec4(mix(room,os,uK),1.); }` }));
  o.frustumCulled = false; o.renderOrder = -1; scene.add(o); return U;
}
