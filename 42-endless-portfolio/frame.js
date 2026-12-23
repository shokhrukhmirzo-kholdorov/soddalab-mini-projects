// Frame: gilded molding, the picture in it, a brass plaque and an engraved title. Changes smoothly from an arch to the shape of a phone
import * as THREE from 'three';
import { Assemble, T, KIND, rotary } from './materials.js';
import { Molding, Surface, arc } from './shape.js';
import { Writing } from './writing.js';

const GILT = { color: 0xe2a84c, r: 0.27, m: 1, kind: KIND.bronze },
  BRASS = { color: 0xecc886, r: 0.5, m: 0.72, kind: KIND.bronze };
const MOLDING = [
  [
    [-0.018, -0.05],
    [-0.018, 0.012],
  ],
  arc(-0.004, 0.012, 0.014, 1, 0, 5),
  [
    [0.01, 0.012],
    [0.016, 0.006],
  ],
  arc(0.05, 0.008, 0.034, 1, 0, 9),
  [
    [0.084, 0.008],
    [0.09, 0.0],
    [0.09, -0.075],
    [0.08, -0.085],
  ],
  [
    [0.08, -0.085],
    [-0.018, -0.085],
  ],
];
const BOARD = [
  arc(-0.018, -0.0, 0.018, 0.5, 0, 5),
  [
    [0, 0],
    [0, -0.034],
  ],
];

const photoMat = (rt) =>
  new THREE.ShaderMaterial({
    uniforms: {
      tS: { value: rt.texture },
      uK: { value: new THREE.Vector2(1, 1) },
      uO: { value: new THREE.Vector4(1, 1, 0.1, 0.1) },
      uY: { value: 1 },
      uN: { value: new THREE.Vector2(0.5, 0.5) },
    },
    vertexShader:
      `varying vec2 vU; varying vec3 vW; void main(){ vU=uv; vec4 w=modelMatrix*vec4(position,1.);
        vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`,
    fragmentShader: `varying vec2 vU; varying vec3 vW; uniform sampler2D tS; uniform vec2 uK; uniform vec4 uO; uniform float uY;
    void main(){ vec3 c=texture2D(tS,vU*uK*.998+.001*uK).rgb; vec2 p=vec2(vU.x-.5,vU.y-.5)*uO.xy;
      float r=p.y>0.?uO.z:uO.w; vec2 q=abs(p)-uO.xy*.5+r; float d=-(length(max(q,0.))+min(max(q.x,q.y),0.)-r);
      c*=mix(.42,1.,smoothstep(-.005,.075,d+.02*sign(p.y)*-1.)); vec3 V=normalize(vW-cameraPosition);
        float s=vU.x*.9+vU.y*.7+V.x*1.4; c+=vec3(.95,.98,1.)*(smoothstep(.10,.0,abs(s-.62))*.030+smoothstep(.035,.0,abs(s-.80))*.022);
        gl_FragColor=vec4(c*uY,1.); }`,
  });
const screwG = new Assemble()
  .add(
    rotary(
      [
        [0, -0.01],
        [0.026, -0.01],
        [0.026, 0.008],
        [0.02, 0.016],
        [0, 0.019],
      ],
      20,
    ),
    { color: 0xb08238, r: 0.34, m: 1, kind: KIND.bronze },
    T(0, 0, 0, Math.PI / 2),
  )
  .add(new THREE.BoxGeometry(0.036, 0.006, 0.004), { color: 0x1d1207, r: 0.8 }, T(0, 0, 0.0185, 0, 0, 0.6))
  .geo();

export class Frame {
  constructor(mat, photo, Q, tex) {
    const G = (this.G = new THREE.Group());
    this.rt = photo.target();
    this.photo = photo;
    this.ease = photoMat(this.rt);
    this.picture = new Surface(this.ease);
    this.picture.receiveShadow = false;
    this.picture.castShadow = false;
    this.rear = new Surface(mat, { color: 0x3a2413, r: 0.8, rear: true });
    this.rear.castShadow = true;
    this.gilt = new Molding(mat, MOLDING, GILT);
    this.rear.position.z = -0.05;
    G.add(this.picture, this.rear, this.gilt);
    const L = (this.boardG = new THREE.Group());
    this.lr = new Molding(mat, BOARD, BRASS);
    this.ly = new Surface(mat, BRASS);
    this.lo = new Surface(mat, { color: 0x5a3c17, r: 0.7, rear: true });
    this.lo.position.z = -0.034;
    this.v = [-1, 1].map(() => {
      const m = new THREE.Mesh(screwG, mat);
      m.castShadow = true;
      return m;
    });
    this.yz = new Writing(tex, Q.name === 'cinema' ? 900 : Q.low ? 460 : 620);
    this.yz.mesh.position.z = 0.0195;
    this.yz.mesh.renderOrder = 4;
    L.add(this.lr, this.ly, this.lo, ...this.v, this.yz.mesh);
    G.add(L);
    this.ky = [1, 1];
  }
  // p: position, turn, scale and size of the frame, its corner radii, the arch, the plaque, the letters with cursor and selection, the window of the picture, ppu and brightness
  lay(p) {
    const { G, boardG: L } = this;
    this.p = p;
    G.visible = p.view !== false;
    if (!G.visible) return;
    G.position.set(p.x, p.y, p.z);
    G.rotation.set(0, p.ry || 0, 0);
    G.scale.setScalar(p.sc || 1);
    this.picture.lay(p.W, p.H, p.rt, p.rb);
    this.rear.lay(p.W, p.H, p.rt, p.rb);
    this.gilt.lay(p.W, p.H, p.rt, p.rb);
    this.gilt.position.z = p.zz || 0;
    const r = Math.min(0.15, p.hp / 2 - 0.001),
      w = p.L.w;
    this.lr.lay(w, p.hp, r, r);
    this.ly.lay(w - 0.036, p.hp - 0.036, r - 0.018, r - 0.018);
    this.ly.position.set(0, 0.018, 0.018);
    this.lo.lay(w, p.hp, r, r);
    L.position.set(p.lx || 0, p.ly, p.lz);
    L.rotation.set(p.lrx || 0, p.lry || 0, 0);
    this.v.forEach((m, i) => m.position.set((i ? 1 : -1) * (w / 2 - 0.066), p.hp / 2, 0.018));
    this.yz.mesh.position.y = p.hp / 2;
    this.yz.draw(p.L, p.places, p);
    this.ease.uniforms.uO.value.set(p.W, p.H, p.rt, p.rb);
  }
  drawPhoto() {
    const p = this.p;
    if (!p || !this.G.visible) return;
    const k = this.photo.draw(this.rt, p.o, p.W, p.H, p.ppu * (p.sc || 1), p.arch);
    this.ease.uniforms.uK.value.set(k[0], k[1]);
    this.ease.uniforms.tS.value = this.rt.texture;
  }
}
export { GILT };
