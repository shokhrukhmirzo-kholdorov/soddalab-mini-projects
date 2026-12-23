// Tunnel: a corridor lined with brake discs. One object is used in two places: at 1/4 size inside the wheel, then at full size behind the cabin.
// Local axis: forward is -z. a = distance along the axis in meters.
import * as THREE from 'three';
import { NOISE } from '../shared/utils.js';
import { lathe } from './geo.js';
import { G_OLD, G_R } from './shape.js';

export const TUNNEL = { L: 13, k: .25, z0: .79, xEnd: 1.25, y: .95, quantity: 22, step: .60 };
const TT = Math.PI * 2;

const LIT = `${NOISE}
  // light in the tunnel depends on the local direction only, so it looks the same in both places
  vec3 mirrorOf(vec3 R,float wide){ float a=atan(R.y,R.x); float b=length(R.xy);
    float white=pow(max(cos(a-2.35),0.),mix(34.,9.,wide))*1.5+pow(max(cos(a-.60),0.),mix(60.,14.,wide))*1.1+pow(max(cos(a-1.45),0.),90.)*.6;
    float amber=pow(max(cos(a+2.1),0.),mix(18.,7.,wide))*1.1+pow(max(cos(a+1.0),0.),mix(22.,7.,wide))*1.2;
    vec3 c=vec3(.020,.021,.024)+vec3(.86,.89,.95)*white*b+vec3(1.,.42,.06)*amber*b*.66; c+=vec3(1.,.50,.14)*.16*smoothstep(.55,1.,-R.z); return c; }`;

export function buildTunnel(M, G, low) {
  const g = new THREE.Group(), U = { uCam: { value: new THREE.Vector3() }, uSpread: { value: 1 }, uSpin: { value: 0 } }, seg = low ? 72 : 120;
  const V = `attribute vec4 aH; varying vec3 vP,vN; varying vec3 vQ; varying float vI; uniform float uSpread,uSpin;
    void main(){ vI=aH.x; float a=aH.y+uSpin*aH.z, c=cos(a), s=sin(a); vec3 p=position; vQ=vec3(length(p.xy),normalize(p.xy)); p.xy*=aH.w; p.xy=mat2(c,s,-s,c)*p.xy; vec3 n=normal; n.xy=mat2(c,s,-s,c)*n.xy;
      p.z-=aH.x*mix(.055,1.,uSpread); vP=p; vN=n; gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.); }`;
  const F = `varying vec3 vP,vN; varying vec3 vQ; varying float vI; uniform vec3 uCam; ${LIT}
    void main(){ vec3 v=normalize(vP-uCam), n=normalize(vN); if(dot(n,v)>0.) n=-n;
      float gap=n3(vec3(vQ.x*150.,vQ.y*1.6,vQ.z*1.6+vI*7.))*.6+n3(vec3(vQ.x*420.,vQ.y*3.,vQ.z*3.+vI*3.))*.4, uz=length(vP-uCam);
      n=normalize(n+normalize(vec3(vP.xy,0.))*(gap-.5)*.22*smoothstep(9.,1.,uz)); vec3 R=reflect(v,n);
      vec3 c=mirrorOf(R,.55)*.55+mirrorOf(normalize(R+vec3(0.,0.,(gap-.5)*.5)),1.)*.45; c*=.42+.75*gap; float ch=smoothstep(.0,.05,abs(vQ.x-1.012)); c*=mix(1.7,1.,ch);
      c*=mix(1.,.30,smoothstep(1.03,1.40,vQ.x)); c=mix(c,vec3(.050,.026,.010),1.-exp(-uz*.05)); gl_FragColor=vec4(c,1.); }`;
  // one disc: a round inner lip and a hollow back
  const ring = lathe([[1.36, -.52], [1.40, -.40], [1.36, -.26], [1.24, -.17], [1.10, -.115], [1.035, -.075], [1.004, -.035], [1.0, .0], [1.012, .025], [1.045, .035], [1.10, .02], [1.30, .0], [1.42, .0]], seg);
  const ig = new THREE.InstancedBufferGeometry(); for (const k of ['position', 'normal']) ig.setAttribute(k, ring.attributes[k]); ig.setIndex(ring.index);
  const H = []; for (let i = 0; i < TUNNEL.quantity; i++) { const a = .32 + i * TUNNEL.step, layer = [.50, .66, .82, .94][i] ?? 1; H.push(a, i * 1.7, (i % 2 ? -1 : 1) * (.5 + .1 * (i % 3)), layer); }
  ig.setAttribute('aH', new THREE.InstancedBufferAttribute(new Float32Array(H), 4)); ig.instanceCount = TUNNEL.quantity;
  const disc = new THREE.Mesh(ig, new THREE.ShaderMaterial({ uniforms: U, vertexShader: V, fragmentShader: F, side: THREE.DoubleSide })); disc.frustumCulled = false; g.add(disc);

  // corridor, outer shell and the black ring at the end: one shader, the kind is stored in the vertices
  const VS = 'attribute float kind; varying float vT; varying vec3 vP; void main(){ vT=kind; vP=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }';
  const FS = `varying float vT; varying vec3 vP; uniform vec3 uCam; ${LIT}
    void main(){ if(vT>1.5){ gl_FragColor=vec4(1.,.44,.07,1.)*1.3; return; }
      if(vT<.5){ gl_FragColor=vec4(.016,.011,.008,1.); return; }
      vec3 v=normalize(vP-uCam); float uz=length(vP-uCam), x=vP.x, z=vP.z; vec2 pl=vec2(abs(x)-.0,fract(z/.92)); float mz=fb3(vec3(x*3.,z*1.4,2.)), qr=n3(vec3(x*220.,z*5.,1.));
      vec3 n=normalize(vec3((qr-.5)*.06+(mz-.5)*.03,1.,(mz-.5)*.02)); vec3 R=reflect(v,n);
      // reflection of the discs on the wall, stretched along the floor
      float t=(R.y>.02)?(.9/R.y):40.; float zz=z+R.z*t*.5, h=fract((-zz-.32)/${TUNNEL.step.toFixed(2)}); vec3 c=mirrorOf(normalize(vec3(R.xy*vec2(2.6,1.),R.z*.6)),.9)*(.40+.35*smoothstep(.1,.5,h)*smoothstep(1.,.6,h))*.40;
      c+=vec3(1.,.50,.14)*.42*exp(-x*x*22.)*smoothstep(.55,.98,-v.z)*(.7+.6*mz); c*=.62+.5*mz+.18*qr;
      float w=fwidth(z/.92)+.004, cz=smoothstep(w+.006,.0,min(pl.y,1.-pl.y)); c*=1.-.75*cz; float yb=abs(x); c*=1.-.6*smoothstep(.006+fwidth(x),.0,abs(yb-.30));
      float ln=smoothstep(.012+fwidth(x),.004,abs(yb-.555)); c+=vec3(1.,.44,.07)*(ln*2.6+exp(-abs(yb-.555)*17.)*.32);
      c=mix(c,vec3(.050,.026,.010),1.-exp(-uz*.05)); gl_FragColor=vec4(c,1.); }`;
  const pieces = [], tq = (geo, t) => { geo.setAttribute('kind', new THREE.BufferAttribute(new Float32Array(geo.attributes.position.count).fill(t), 1)); const o = new THREE.Mesh(geo, my); o.frustumCulled = false; pieces.push(o); g.add(o); };
  const my = new THREE.ShaderMaterial({ uniforms: U, vertexShader: VS, fragmentShader: FS, side: THREE.DoubleSide });
  const L = TUNNEL.L, a0 = 1.75;
  tq(new THREE.CylinderGeometry(1.43, 1.43, L - .30, 64, 1, true).rotateX(Math.PI / 2).translate(0, 0, -(L - .30) / 2 - .30), 0);
  tq(new THREE.RingGeometry(.93, 1.6, 64).translate(0, 0, -L), 0); tq(new THREE.RingGeometry(.44, 1.43, 48).translate(0, 0, -.30), 0);
  const floor = new THREE.PlaneGeometry(1.24, L - a0, 1, 1).rotateX(-Math.PI / 2).translate(0, -.56, -(a0 + L) / 2); tq(floor, 1);
  const edge = new THREE.BoxGeometry(1.24, .05, L - a0).translate(0, -.587, -(a0 + L) / 2); tq(edge, 0);
  tq(new THREE.PlaneGeometry(1.24, .016).translate(0, -.568, -a0 + .003), 2);   // front edge of the corridor: joins the side lines

  // golden calipers: on both sides of every third disc
  const caliper = [];
  for (let i = 3; i < TUNNEL.quantity - 1; i += 3) for (const s of [0, 1]) { const o = new THREE.Mesh(G.support, M.part); o.scale.set(3, 3, 2.5); o.position.x = s ? -.29 : .29; o.rotation.z = s ? Math.PI : 0; g.add(o); caliper.push([o, .32 + i * TUNNEL.step - .30]); }
  return {
    g, U, disc,
    // true: behind the cabin; false: inside the wheel
    place(real) {
      if (real) { g.position.set(TUNNEL.xEnd + L, TUNNEL.y, 0); g.rotation.set(0, Math.PI / 2, 0); g.scale.setScalar(1); }
      else { g.position.set(G_OLD, G_R, TUNNEL.z0); g.rotation.set(0, 0, 0); g.scale.setScalar(TUNNEL.k); }
      g.updateMatrixWorld(true);
    },
    update(camera, spread, spin) {
      U.uSpread.value = spread; U.uSpin.value = spin; g.worldToLocal(U.uCam.value.copy(camera.position));
      for (const [o, a] of caliper) o.position.z = -a * (.055 + .945 * spread);
    },
  };
}
export { TT };
