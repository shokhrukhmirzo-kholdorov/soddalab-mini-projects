// Snow in the globe: calm snowfall, an S-shaped swirl, and the snow that draws the fields
import * as THREE from 'three';
import { mulberry32 } from './utils.js';

export function globeSnow(Q, total, F, K) { // F: fields [x, y, z, half width, half height]; K: times
  const count = Q.lite ? 5200 : 11000, R = mulberry32(5), A = new Float32Array(count * 4), P = new Float32Array(count * 3), H = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    A.set([R(), R(), R(), R()], i * 4);
    let x, y, z; do { x = R() * 2 - 1; y = R() * 2 - 1; z = R() * 2 - 1; } while (x * x + y * y + z * z > 1); P.set([x, y, z], i * 3);
    // point on the outline of a capsule
    const f = F[Math.floor(R() * F.length)], w = f[3] - f[4], r = f[4], per = 4 * w + 6.2832 * r; let l = R() * per, hx, hy; if (l < 2 * w) { hx = l - w; hy = r; } else if ((l -= 2 * w) < Math.PI * r) { const a = Math.PI / 2 - l / r; hx = w + Math.cos(a) * r; hy = Math.sin(a) * r; } else if ((l -= Math.PI * r) < 2 * w) { hx = w - l; hy = -r; } else { const a = -Math.PI / 2 - (l - 2 * w) / r; hx = -w + Math.cos(a) * r; hy = Math.sin(a) * r; }
    const g = () => (R() + R() + R() - 1.5) * .03; if (A[i * 4 + 3] > .58 && A[i * 4 + 3] < .88) { hx = (R() * 2 - 1) * f[3]; hy = (R() * 2 - 1) * r * Math.sqrt(1 - Math.max(0, (Math.abs(hx) - w) / r) ** 2); } // inner points: only in the burst
    H.set([f[0] + hx + g(), f[1] + hy + g() - (R() < .3 ? R() * R() * .1 : 0), f[2] + g()], i * 3);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('aA', new THREE.BufferAttribute(A, 4)); g.setAttribute('aH', new THREE.BufferAttribute(H, 3));
  const u = { uT: { value: 0 }, uS: { value: 0 }, uJ: { value: total }, uPx: { value: 1 }, uG: { value: 0 }, uF: { value: 0 }, uB: { value: 0 }, uPower: { value: 1 }, uL: { value: new THREE.Vector3() } };
  const m = new THREE.Points(g, new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false,
    vertexShader: `attribute vec4 aA; attribute vec3 aH; uniform vec3 uL; uniform float uT,uS,uJ,uPx,uG,uF,uB; varying float vA; varying vec3 vC; const float P2=6.2831853;
    void main(){ float f=P2*uS/uJ; vec3 p=position*1.86; // calm snowfall: a whole number of times per loop
      float n=2.+floor(aA.x*3.); p.y=mod(p.y+1.9-uS/uJ*n*3.8,3.8)-1.9; p.x+=.08*sin(f*(2.+floor(aA.y*3.))+aA.z*P2); p.z+=.08*cos(f*(2.+floor(aA.z*3.))+aA.w*P2); float r2=1.88*1.88-p.y*p.y; float l=length(p.xz); float inner=step(l*l,r2)*step(-1.0,p.y);
      // S-shaped ribbon: winds up from the bottom and twists around its own axis
      float s=fract(aA.x+uS/uJ*4.), y=mix(-.95,1.45,s), w=3.4*s-uS*P2/uJ*2.; vec3 L=vec3(sin(s*5.6+.5)*.95*(1.-.35*s),y,.35+cos(s*5.6+.5)*.75*(1.-.4*s)); L=mix(uL,L,smoothstep(.0,.42,s)); float q=pow(aA.y,3.)*(.035+.17*s); float b=aA.z*P2+s*26.+f*6.; L+=vec3(cos(b)*q,sin(b)*q*.7,sin(b+1.)*q);
      float ribbon=step(aA.w,.72); float k1=uG*ribbon; p=mix(p,L,k1);
      float has=step(aA.w,.58); float kf=smoothstep(aA.y*.55,aA.y*.55+.45,uF)*has; vec3 h=aH; h.x+=.006*sin(f*7.+aA.x*40.); h.y+=.006*sin(f*6.+aA.z*40.); float inside=step(.58,aA.w)*step(aA.w,.88)*step(.0005,uB); has=max(has,inside); kf=max(kf,inside); vec3 yo=mix(p,h,kf); yo.z+=sin(kf*3.1416)*.25; p=yo;
      // sign in: the snow bursts towards the viewer
      float bb=clamp(uB*1.35-aA.y*.35,0.,1.); bb=1.-(1.-bb)*(1.-bb); p+=has*bb*(normalize(vec3(h.xy*.9+(aA.xy-.5)*2.4,.5+aA.z*1.6))*(.3+2.2*aA.y)+vec3(sin(bb*5.+aA.x*6.),cos(bb*5.+aA.x*6.),0.)*.25);
      vec4 mv=modelViewMatrix*vec4(p,1.); gl_Position=projectionMatrix*mv; float z=-mv.z; float o=.009+.018*aA.z*aA.z; gl_PointSize=clamp(uPx*o*(1.+.75*k1*(1.-kf)-.35*kf)/z,1.1,22.);
      float yt=.55+.45*sin(f*(3.+floor(aA.y*7.))+aA.x*50.); vC=mix(vec3(.80,.90,1.),vec3(1.,.86,.74),aA.z*.8)*(.70+.8*yt*kf+.75*k1*(1.-kf)); vA=mix(inner*mix(.7,.22,uF),.9,max(k1,kf))*(1.-smoothstep(.55,1.,bb)*has)*mix(1.,smoothstep(0.,.06,uB),inside)*smoothstep(.15,.6,z)*(kf>.5?.85:1.); }`,
    fragmentShader: 'uniform float uPower; varying float vA; varying vec3 vC; void main(){ float r=length(gl_PointCoord-.5); float a=smoothstep(.5,.08,r)*vA*uPower; if(a<.01) discard; gl_FragColor=vec4(vC*1.15,a); }' })); m.frustumCulled = false; m.renderOrder = 9;
  return { mesh: m, u, update(s, t, { swirl, shape, burst, head }) { u.uL.value.copy(head).y += .09; u.uT.value = t; u.uS.value = s.clock % total; u.uPx.value = s.px; u.uG.value = swirl; u.uF.value = shape; u.uB.value = burst; } };
}
