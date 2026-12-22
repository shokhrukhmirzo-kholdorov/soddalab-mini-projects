// Stardust: every particle has two homes, the disk of the galaxy and a hanging branch of the tree
import * as THREE from 'three';
import { mulberry32 } from './utils.js';
import { U, MORPH } from './morph.js';

const cone = (q) => .02 + 2.3 * Math.pow(q, .94) + .75 * q ** 6, PI2 = Math.PI * 2;

export function buildDust({ Q }) {
  const N = Q.lite ? 210000 : 820000, r = mulberry32(21), g3 = () => (r() + r() + r() - 1.5) / 1.5;
  const A = new Float32Array(N * 4), P = new Float32Array(N * 4), B = new Uint8Array(N * 4);
  // tiers: each has branches of different length with drooping tips
  const T = 10, tiers = [], lean = [];
  for (let i = 0; i < T; i++) {
    const q = .085 + .95 * (i + .35) / T, R = cone(q) * 1.02 + .1, nb = 8 + Math.round(i * 1.7), sh = [];
    for (let j = 0; j < nb; j++) sh.push([(j + .5 * r()) / nb * PI2 + i * .73, R * (.74 + .34 * r()), .7 + .6 * r(), (r() - .5) * .16 * R]);
    tiers.push({ q, R, y: 3 - 6.6 * q, sh }); lean.push((lean[i - 1] || 0) + Math.pow(R, .75));
  }
  const fibre = Array.from({ length: 40 }, () => [(r() < .5 ? 0 : Math.PI) + g3() * 1.1, .05 + r() * .5, .2 + r() * .5, .02 + .07 * r(), r() * 6]);
  for (let n = 0, o = 0; n < N; n++, o += 4) {
    const z = r() * lean[T - 1]; let i = 0; while (lean[i] < z) i++;
    const { q, R, y, sh } = tiers[i], b = sh[(r() * sh.length) | 0], len = b[1], x = r(), w = r(), tip = r() < .012; let ol, side = 0, upright = 0, s;
    if (tip) { const k = r() < .4; s = 1; ol = k ? len : len * (.45 + .5 * r()); if (!k) { side = (r() < .5 ? -1 : 1) * .3 * (len * 1.08 - ol); ol += Math.abs(side); } }
    else if (x < .24) { s = .08 + .92 * Math.pow(r(), .7); ol = len * s; side = g3() * .035 * R; upright = g3() * .03 * R; }
    else if (x < .9) { // side twigs: they fork at an angle, like on a spruce branch
      const k = (.1 + .86 * ((r() * 9) | 0) / 9), L = len * .52 * (1.06 - k), u = Math.pow(r(), .75), g = .012 + .016 * R; ol = len * k + u * L * .78 + g3() * g; side = ((r() < .5 ? -1 : 1) * u * L * .66) + g3() * g; upright = -u * L * .3 - Math.abs(g3()) * .05 * R; s = .35 * k + .65 * u; }
    else { s = r() * .7; ol = len * s; side = g3() * R * .4; upright = g3() * .2 * R; }
    const h = Math.min(1.1, ol / len), d = .46 * R * b[2] + .1;
    P[o] = Math.sqrt(ol * ol + side * side); P[o + 1] = y + d * (1 - Math.pow(h, .85)) + .1 * R * h ** 7 + upright + b[3]; P[o + 2] = b[0] + Math.atan2(side, Math.max(.001, ol)); P[o + 3] = s;
    // disk: two arms with fibres inside, and sparse dust all over
    const e = r(); let v = Math.max(.004, q + (r() - .5) * 1.9 / T - .06), a;
    if (e < .3) { const f = fibre[(r() * 40) | 0]; v = f[1] + f[2] * r(); a = f[0] + .2 * Math.sin(v * 9 + f[4]) + g3() * f[3]; }
    else if (e < .76) a = (r() < .5 ? 0 : Math.PI) + g3() * (.3 + .6 * r()); else a = r() * PI2;
    A[o] = Math.min(1.06, v * (e < .3 ? 1 : .55 + .5 * r())); A[o + 1] = a; A[o + 2] = g3(); A[o + 3] = g3();
    B[o] = 255 * Math.min(1, .08 + .4 * w * w + .52 * w ** 14); B[o + 1] = r() * 255; B[o + 2] = r() * 255; B[o + 3] = tip ? 90 + 165 * r() * r() : 0;
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Uint8Array(N * 3), 3, true));
  g.setAttribute('aA', new THREE.BufferAttribute(A, 4)); g.setAttribute('aP', new THREE.BufferAttribute(P, 4)); g.setAttribute('aB', new THREE.BufferAttribute(B, 4, true));
  const m = new THREE.ShaderMaterial({ uniforms: { ...U, uJ: { value: Q.lite ? 1.8 : .88 } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: MORPH + /* glsl */`uniform float uJ; uniform sampler2D uN; attribute vec4 aA,aP,aB; varying vec3 c; varying float y;
    void main(){ float v=clamp(aA.x,0.,1.1), m=gM(v), x=aB.y, z=aB.z, ph=6.28318*(uF*floor(2.+x*7.)+z); y=aB.w;
      float mu=v*(1.-m), t0=aA.y+3.1*log(v+.13), dt=mod(aP.z-t0+3.14159,6.28318)-3.14159;
      float th=t0+dt*m+uA*(1.-.5*m)+.012*sin(ph)*(1.-m)+.02*sin(6.28318*uF*2.+aP.y*2.)*aP.w*m;
      float rd=mix(v,.4+.68*v,uH)*uK*(1.+uZ*.35)+aA.z*.16*(1.+uZ*4.), yd=aA.w*(.07+.42*exp(-v*v*34.)*(1.-uH));
      float ko=m*(1.-m), R=mix(rd,aP.x*uWide,m)+ko*.7*v, Y=mix(yd,aP.y+.03*sin(6.28318*uF*2.+aP.z*3.)*aP.w,m)+ko*.8*(1.-v);
      vec3 p=vec3(R*cos(th),Y,R*sin(th)); p*=1.+uZ*(z-.3)*.9;
      // colors of the disk: emerald, turquoise and violet patches of mist, dark dust lanes, bright knots
      vec4 dg=texture2D(uN,vec2(cos(aA.y),sin(aA.y))*v*.42+.31), yo=texture2D(uN,vec2(aA.y*.31831+dg.a*.12,v*2.6+dg.r*.3)), my=texture2D(uN,vec2(cos(aA.y),sin(aA.y))*v*1.9);
      vec3 d=mix(vec3(.01,.56,.27),vec3(.01,.52,.56),smoothstep(.35,.6,dg.r+(x-.5)*.2)); d=mix(d,vec3(.3,.2,.95),smoothstep(.48,.64,dg.g+(z-.5)*.2)); d=mix(vec3(1.,.6,.22),d,smoothstep(.1,.34,v+(x-.5)*.18+uH));
      float bright=(.05+2.6*pow(smoothstep(.25,.85,yo.r),2.))*(.12+2.4*pow(smoothstep(.3,.9,my.b),2.)); bright=mix(.75,bright,smoothstep(.05,.3,v+uH*.5))*mix(1.,1.5,uH);
      // tree: dark emerald inside, bright at the tips
      vec4 q=modelViewMatrix*vec4(p,1.); vec3 n=normalize(mat3(modelViewMatrix)*vec3(p.x+1e-4,0.,p.z)); float old=smoothstep(-.35,.45,dot(n,normalize(-q.xyz)));
      vec4 td=texture2D(uN,vec2(aP.z*.31831,aP.y*.17)); float uc=aP.w*aP.w;
      vec3 t=mix(vec3(.003,.3,.1),vec3(.012,.62,.42),clamp(.2+uc*.7+(td.r-.5)*.9,0.,1.)); t=mix(t,vec3(.04,.4,.75),smoothstep(.6,.8,td.g)*.45);
      float ty=(.12+.95*uc*aP.w)*(.25+1.7*td.b*td.b)*mix(.3,1.,old);
      c=mix(d,t,m); float ol=step(.95,z); c=mix(c,vec3(1.,.66,.24),ol*.9); c=mix(c,z>.45?vec3(1.,.74,.34):vec3(.6,1.,.86),step(.01,y)*.8);
      float blink=.5+.5*sin(ph*2.+x*30.), yk=step(.01,y);
      c*=uJ*(aB.x*2.4*mix(bright,ty,m)+yk*y*mix(.25,.9,m)*(.4+2.6*blink*blink)*mix(1.,.35+.65*old,m))*(1.+uZ*.4)*mix(smoothstep(-.02,.2,v),1.,max(m,uH))*mix(.3,1.,veil(q));
      gl_Position=projectionMatrix*q; float s=(.0065+.008*x*x+.07*y*mix(.6,1.,m))*uPx/-q.z, k=min(1.,s/1.35); c*=k*k; gl_PointSize=clamp(s,1.35,uPx*.03); }`,
    fragmentShader: 'varying vec3 c; varying float y; void main(){ vec2 p=gl_PointCoord*2.-1.; float r=dot(p,p); if(r>1.) discard; float a=1.-r; a*=a; if(y>.01) a=pow(a,5.)*1.6+a*.12; gl_FragColor=vec4(c*a*1.5,1.); }' });
  const o = new THREE.Points(g, m); o.frustumCulled = false; o.renderOrder = 4; return o;
}
