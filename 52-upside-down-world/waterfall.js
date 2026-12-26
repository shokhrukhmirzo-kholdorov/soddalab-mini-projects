// A waterfall: threads of water that speed up, soft edges, foam, and mist at the bottom
import * as THREE from 'three';
import { mulberry32 } from './utils.js';
import { noiseTexture } from './sky.js';

// w: width, L: height, bulge: how far it shoots forward. update(s, k): k is how open it is, 0..1
export function waterfall(w, L, bulge = .5, seed = 1) {
  const g = new THREE.PlaneGeometry(1, 1, 20, 48), P = g.attributes.position;
  for (let i = 0; i < P.count; i++) { const u = P.getX(i), t = .5 - P.getY(i); P.setXYZ(i, u * w * 1.7 * (1 + t * .9), -L * Math.pow(t, 1.25) + .03, bulge * Math.pow(t, .55) + Math.cos(u * 3) * .10 * w); }
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { uF: { value: 0 }, uK: { value: 0 }, uS: { value: seed * .37 }, uN: { value: noiseTexture() } },
    vertexShader: 'varying vec2 vU; void main(){ vU=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `varying vec2 vU; uniform float uF,uK,uS; uniform sampler2D uN;
      void main(){ float t=1.-vU.y, h=sqrt(t+.015), x=vU.x+uS;
        float wide=texture2D(uN,vec2(x*.42,h*.30-uF*5.)).r, thread=texture2D(uN,vec2(x*1.35+.3,h*.16-uF*6.)).g, thread2=texture2D(uN,vec2(x*2.7+.7,h*.26-uF*8.)).g, drop=texture2D(uN,vec2(x*1.9,h*1.5-uF*13.)).g;
        float c=abs(vU.x-.5)*2., edge=1.-smoothstep(.30,.98,c+(wide-.5)*.75+(thread-.5)*.35);
        float threads=smoothstep(.34,.70,thread*.55+thread2*.45), foam=smoothstep(.50,.72,drop*.6+wide*.45);
        float body=.20+.80*threads; body=max(body,(1.-smoothstep(0.,.07,t))*.95); body=mix(body,max(body*.7,foam),smoothstep(.35,.95,t));
        float a=edge*body*(1.-smoothstep(.62,1.,t+(wide-.5)*.35)); a*=smoothstep(t-.12,t,uK*1.15);
        vec3 k=mix(vec3(.20,.24,.62),vec3(.62,.70,1.10),threads); k=mix(k,vec3(1.10,1.02,1.18),clamp(foam*.65+smoothstep(.62,.8,thread2)*.7,0.,1.)); k+=vec3(.35,.14,.06)*(1.-smoothstep(0.,.25,t));
        gl_FragColor=vec4(k,a*.95); }` });
  const o = new THREE.Group(), water = new THREE.Mesh(g, m); water.renderOrder = 3; o.add(water);
  // mist: vapor that rises where the water lands, and small drops
  const n = 90, r = mulberry32(seed * 91 + 5), p = [], q = [];
  for (let i = 0; i < n; i++) { const b = i < 46; p.push((r() - .5) * w * (b ? 2.6 : 1.8), -L * (b ? .62 + .42 * r() : .15 + .8 * r()), bulge * (.75 + r() * .4)); q.push(b ? 1 : 0, r(), r(), 1 + Math.floor(r() * 3)); }
  const gt = new THREE.BufferGeometry(); gt.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); gt.setAttribute('aQ', new THREE.Float32BufferAttribute(q, 4));
  const mt = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uF: m.uniforms.uF, uK: m.uniforms.uK, uPx: { value: 1 }, uW: { value: w } },
    vertexShader: `attribute vec4 aQ; uniform float uF,uK,uPx,uW; varying float vA,vB; void main(){ float y=fract(uF*(aQ.x>.5?aQ.w:aQ.w*3.)+aQ.y); vec3 p=position; vB=aQ.x;
      if(aQ.x>.5){ p.x*=.6+y*.9; p.y+=(y-.4)*.30; p.z+=y*.12; } else { p.x*=1.+y*.8; p.y-=y*.55; p.z+=y*.08; }
      vA=sin(y*3.1416)*uK*(aQ.x>.5?.085:.75); vec4 v=modelViewMatrix*vec4(p,1.); gl_Position=projectionMatrix*v; gl_PointSize=(aQ.x>.5?(.34+.5*aQ.z)*(.5+uW*1.7)*(.7+.6*y):.012+.014*aQ.z)*uPx/-v.z; }`,
    fragmentShader: 'varying float vA,vB; void main(){ float d=length(gl_PointCoord-.5)*2.; float a=vB>.5?exp(-d*d*3.2)-.04:1.-smoothstep(.2,1.,d); if(a<=0.) discard; gl_FragColor=vec4(mix(vec3(1.),vec3(.86,.78,1.08),vB),a*vA); }' });
  const mist = new THREE.Points(gt, mt); mist.frustumCulled = false; mist.renderOrder = 4; o.add(mist);
  o.update = (s, k) => { m.uniforms.uF.value = s.f; m.uniforms.uK.value = k; mt.uniforms.uPx.value = s.px; o.visible = k > .004; }; return o;
}
