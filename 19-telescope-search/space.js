// Sky: the Milky Way baked once, stars that stretch, and the radial section of Saturn's rings
import * as THREE from 'three';
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
import { mulberry32, lerp, ease } from '../shared/utils.js';
import { NOISE, octaves } from './noise.js';

const VS = 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }';

// Equirectangular sky picture: blue darkness, a tilted Milky Way, dust lanes
export function bakeSky(renderer) {
  const rt = new THREE.WebGLRenderTarget(2048, 1024, { type: THREE.HalfFloatType, depthBuffer: false, wrapS: THREE.RepeatWrapping });
  const mat = new THREE.ShaderMaterial({ vertexShader: VS, depthTest: false, depthWrite: false, toneMapped: false, fragmentShader: `
    varying vec2 vUv; ${NOISE}
    float f5(vec3 p){ ${octaves(6)} float a=.5,s=0.; for(int i=0;i<octaves;i++){ s+=a*n3(p); p=p*2.07+vec3(3.1,7.7,1.3); a*=.52; } return s; }
    void main(){
      float a=(vUv.x-.5)*6.2831853, b=(vUv.y-.5)*3.1415927; vec3 d=vec3(sin(a)*cos(b),sin(b),-cos(a)*cos(b));
      vec3 start=normalize(vec3(-.42,-.36,-1.)), lastState=normalize(vec3(.62,.52,-1.)), n=normalize(cross(start,lastState));   // plane of the band
      float w=f5(d*3.2+2.)-.5, h=dot(d,n)+w*.2, tall=dot(d,normalize(lastState+start*.35));
      float ribbon=exp(-h*h*34.), core=exp(-h*h*150.)*smoothstep(-.3,1.,tall);
      float cloud=f5(d*7.+f5(d*5.)*1.6), dust=smoothstep(.42,.66,f5(d*8.5+11.)+.16*exp(-h*h*260.));
      float q=smoothstep(.36,.80,cloud); dust*=smoothstep(.0,.5,ribbon);
      vec3 c=vec3(.0022,.0042,.0135)+vec3(.003,.007,.024)*f5(d*2.2+5.);
      c+=vec3(.006,.012,.042)*ribbon*q + vec3(.003,.006,.020)*ribbon;
      c+=vec3(.42,.115,.022)*core*q*q*(1.-dust*.9);
      c+=vec3(.85,.36,.11)*core*core*q*q*q*q*.7*(1.-dust);
      c+=vec3(.016,.005,.034)*exp(-pow(h+.18,2.)*50.)*q;
      vec3 g=d*330.; float s=h13(floor(g)); float yul=smoothstep(.9935-.012*ribbon,1.,s)*smoothstep(.55,.1,length(fract(g)-.5));
      c+=yul*mix(vec3(.7,.8,1.),vec3(1.,.75,.5),h13(floor(g)+9.))*(.16+.5*ribbon);
      gl_FragColor=vec4(c,1.); }` });
  // the shader compiles in the background while the shapes are built; draw() paints the picture once
  const q = new FullScreenQuad(mat), room = new THREE.Scene(); room.add(new THREE.Mesh(q._mesh.geometry, mat)); renderer.setRenderTarget(rt);
  const wait = renderer.compileAsync(room, new THREE.OrthographicCamera()); renderer.setRenderTarget(null);
  return { tex: rt.texture, async streak() { await wait; const old = renderer.getRenderTarget(); renderer.setRenderTarget(rt); q.render(renderer); renderer.setRenderTarget(old); q.dispose(); mat.dispose(); } };
}

const SIDE = `vec2 skyUv(vec3 d){ return vec2(atan(d.x,-d.z)/6.2831853+.5, asin(clamp(d.y,-1.,1.))/3.1415927+.5); }`;

// horizon: 1 means the glow of the desert night below. zoom: magnification of the telescope
export function skyDome(tex, { horizon = 0 } = {}) {
  const u = { uT: { value: tex }, uHorizon: { value: horizon }, uLarge: { value: 1 }, uPower: { value: 1 }, uSplit: { value: 0 } };
  const m = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 32), new THREE.ShaderMaterial({ uniforms: u, side: THREE.BackSide, depthWrite: false, vertexShader: `
    varying vec3 vD; void main(){ vD=position; vec4 p=projectionMatrix*vec4(mat3(viewMatrix)*position*50.,1.); gl_Position=vec4(p.xy,p.w*.99999,p.w); }`, fragmentShader: `
    uniform sampler2D uT; uniform float uHorizon,uLarge,uPower; varying vec3 vD; ${SIDE}
    void main(){ vec3 d=normalize(vD); vec3 e=normalize(vec3(d.xy/uLarge,d.z)); vec3 c=texture2D(uT,skyUv(e)).rgb*uPower;
      if(uHorizon>.5){ float y=max(d.y,0.); c*=mix(.25,1.,smoothstep(0.,.32,y));
        c+=vec3(.006,.014,.050)*exp(-y*2.6)+vec3(.022,.042,.115)*exp(-y*10.)+vec3(.12,.058,.034)*exp(-y*24.)*(.35+.65*smoothstep(.5,-.9,d.x)); }
      gl_FragColor=vec4(c,1.); }` }));
  m.frustumCulled = false; m.renderOrder = -10; m.u = u; return m;
}

// Stars: in flight they run from the centre and stretch into lines; "split" parts them to two sides
export function stars(n, seed = 5, { lower = -1 } = {}) {
  const r = mulberry32(seed), g = new THREE.InstancedBufferGeometry(), dir = [], props = [], color = [];
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3));
  g.setIndex([0, 1, 2, 0, 2, 3]);
  const tones = [[.62, .76, 1], [.8, .88, 1], [1, .96, .9], [1, .8, .58], [.45, .62, 1]];
  for (let i = 0; i < n; i++) {
    const old = r() < .78, z = old ? -Math.pow(r(), .55) : r() * 2 - 1, a = r() * 6.283, q = Math.sqrt(1 - z * z); let y = q * Math.sin(a);
    if (y < lower) y = -y * .8;
    const x = q * Math.cos(a), l = Math.hypot(x, y, z); dir.push(x / l, y / l, z / l);
    const brightness = Math.pow(r(), 5); props.push(.72 + 1.15 * brightness, .20 + 3.2 * brightness, r() * 6.28, 2 + Math.floor(r() * 9));
    color.push(...tones[Math.floor(r() * 5)]);
  }
  g.setAttribute('aD', new THREE.InstancedBufferAttribute(new Float32Array(dir), 3));
  g.setAttribute('aX', new THREE.InstancedBufferAttribute(new Float32Array(props), 4));
  g.setAttribute('aC', new THREE.InstancedBufferAttribute(new Float32Array(color), 3)); g.instanceCount = n;
  const u = { uStreak: { value: 0 }, uPx: { value: .0012 }, uPhase: { value: 0 }, uSplit: { value: 0 }, uLarge: { value: 1 }, uPower: { value: 1 }, uWhite: { value: new THREE.Vector2() }, uHorizon: { value: lower > -1 ? 1 : 0 } };
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexShader: `
    attribute vec3 aD,aC; attribute vec4 aX; uniform float uStreak,uPx,uPhase,uSplit,uLarge,uHorizon; uniform vec2 uWhite; varying vec2 vU; varying vec3 vC; varying float vS;
    void main(){ vec3 d=normalize(mat3(viewMatrix)*aD); d=normalize(vec3(d.xy*uLarge,d.z)); vec2 s=d.xy/max(-d.z,.05); vec2 o=s-uWhite; float l=length(o)+1e-4;
      s.x+=sign(o.x)*uSplit*.16*exp(-abs(o.x)*3.5); vec2 t=o/l, k=vec2(-t.y,t.x);
      float e=uPx*aX.x, stretch=uStreak*(.05+.32*l)*(.45+.55*fract(aX.z*7.)), ratio=e/(e+stretch*.35);
      vec2 p=s+t*(position.x*(e+stretch)+stretch*.6)+k*position.y*e; vU=position.xy; vS=stretch/e;
      float hand=.78+.22*sin(uPhase*aX.w+aX.z); vC=aC*aX.y*hand*mix(ratio,1.,.28)*mix(1.,smoothstep(.02,.22,aD.y),uHorizon);
      gl_Position=d.z>-.05?vec4(9.):projectionMatrix*vec4(vec3(p,-1.)*60.,1.); gl_Position.z=gl_Position.w*.99998; }`, fragmentShader: `
    uniform float uPower; varying vec2 vU; varying vec3 vC; varying float vS;
    void main(){ float a=vS>.6?exp(-vU.y*vU.y*3.)*smoothstep(1.,.2,abs(vU.x))*mix(.5,1.,vU.x*.5+.5):exp(-dot(vU,vU)*3.6)*smoothstep(1.,.6,length(vU)); gl_FragColor=vec4(vC*a*uPower,1.); }` }));
  m.frustumCulled = false; m.renderOrder = -9; m.u = u; return m;
}

// The real divisions of the rings, in Saturn equator radii: D, C, B, Cassini, A (Encke, Keeler), F
export const RING = { inside: 1.11, outer: 2.36 };
export function ringSection() {
  const n = 2048, d = new Uint8Array(n * 4), r = mulberry32(17), sh = [];
  for (let i = 0; i < 700; i++) sh.push(r());
  const nz = (x) => { const i = Math.floor(x), f = x - i;
    return lerp(sh[((i % 700) + 700) % 700], sh[(((i + 1) % 700) + 700) % 700], f * f * (3 - 2 * f)); };
  const between = (x, a, b, e = .004) => ease(a - e, a + e, x) * (1 - ease(b - e, b + e, x));
  for (let i = 0; i < n; i++) {
    const x = RING.inside + (RING.outer - RING.inside) * (i + .5) / n, m = .5 * nz(x * 90) + .3 * nz(x * 260 + 40) + .2 * nz(x * 640 + 90);
    let a = 0, y = .8;
    a += between(x, 1.11, 1.236) * .035;                                        // D
    a += between(x, 1.239, 1.526) * (.13 + .2 * (x - 1.239) / .287 + .16 * (m - .45));   // C
    a += between(x, 1.526, 1.950) * (.74 + .24 * ease(1.6, 1.72, x) + .42 * (m - .5));      // B
    a += between(x, 1.950, 2.027) * (.05 + .07 * m + .1 * between(x, 1.985, 1.995));       // Cassini
    a += between(x, 2.027, 2.269) * (.62 + .16 * (m - .5)) * (1 - between(x, 2.2115, 2.2175, .0015)) * (1 - between(x, 2.2635, 2.2655, .001));   // A
    a += between(x, 2.324, 2.329, .002) * .34;                                  // F
    y = x < 1.526 ? .48 + .3 * m : x < 1.95 ? .72 + .5 * (m - .3) : x < 2.027 ? .5 : .66 + .3 * (m - .4);
    const warm = x < 1.526 ? [.78, .62, .45] : x < 1.95 ? [1, .76, .46] : [.93, .74, .50];
    for (let k = 0; k < 3; k++) d[i * 4 + k] = Math.max(0, Math.min(255, 255 * Math.pow(warm[k] * Math.max(.1, y), 1.05)));
    d[i * 4 + 3] = Math.max(0, Math.min(255, 255 * a));
  }
  const t = new THREE.DataTexture(d, n, 1); t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true;
  t.anisotropy = 8; t.needsUpdate = true; return t;
}
