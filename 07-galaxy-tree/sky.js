// Space: Milky Way, distant nebulae, stars and a small faraway galaxy
import * as THREE from 'three';
import { mulberry32 } from './utils.js';
import { U } from './morph.js';

export function buildSky({ Q }) {
  const g = new THREE.Group(), u = { uN: U.uN, uW: { value: 0 }, uF: U.uF };
  const sphere = new THREE.Mesh(new THREE.SphereGeometry(70, 32, 20), new THREE.ShaderMaterial({ uniforms: u, side: THREE.BackSide, depthWrite: false,
    vertexShader: 'varying vec3 d; void main(){ d=normalize(position); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: /* glsl */`varying vec3 d; uniform sampler2D uN; uniform float uW,uF;
    void main(){ vec3 n=normalize(d); vec2 p=n.xy/max(.25,-n.z);
      vec2 b=vec2(p.x*.67+p.y*.74, p.y*.67-p.x*.74-.035);            // b.x along the band, b.y across it
      vec4 a=texture2D(uN,b*vec2(1.1,1.7)+.13), c=texture2D(uN,b*vec2(3.7,5.6)+a.xy*.22), e=texture2D(uN,mat2(.8,.6,-.6,.8)*b*vec2(6.3,8.7)+c.yz*.3+a.xy*.5);
      float w=.05+.04*a.r, l=(b.y+(a.g-.5)*.07)/w, yo=exp(-l*l);
      float cloud=yo*(.18+1.5*c.r*c.r)*(.35+1.1*e.g*e.g+.35*e.r);
      float dust=smoothstep(.4,.62,c.b*.6+e.r*.3+.26*exp(-l*l*9.))*yo;
      vec3 k=mix(vec3(.09,.1,.3),vec3(.3,.13,.38),smoothstep(.3,.7,a.b+.12*l));
      k=mix(k,vec3(.72,.4,.46),smoothstep(.4,.9,yo*c.g*1.35));
      vec3 r=vec3(.0012,.0026,.0075)+vec3(.001,.005,.011)*a.r*a.r;
      r+=k*cloud*.95; r*=1.-dust*.92;
      vec4 t=texture2D(uN,p*vec2(.8,.7)+.4), t2=texture2D(uN,p*vec2(2.6,2.2)+t.xy*.3);
      r+=vec3(.004,.028,.034)*pow(max(t.g*t2.r*1.6,0.),2.6)*(1.-yo);
      gl_FragColor=vec4(r*(1.-uW*.55),1.); }` }));
  sphere.renderOrder = -10; g.add(sphere);

  // stars: fine dust and a few large ones with rays
  const N = Q.lite ? 4200 : 9000, r = mulberry32(5), P = new Float32Array(N * 3), S = new Float32Array(N * 2), C = new Float32Array(N * 3), tints = [[1, 1, 1], [.72, .84, 1], [1, .86, .66], [.62, .95, 1]];
  for (let i = 0; i < N; i++) {
    let x = (r() - .5) * 2.4, y = (r() - .5) * 1.3; if (i % 5 < 3) { const s = (r() - .5) * 2.2, q = (r() + r() + r() - 1.5) * .075 + .035; x = s * .67 - q * .74; y = s * .74 + q * .67; }
    const v = new THREE.Vector3(x, y, -1).normalize().multiplyScalar(62); P.set([v.x, v.y, v.z], i * 3);
    const big = i < 11; S.set([big ? 10 + r() * 8 : 1 + 1.7 * Math.pow(r(), 7) + .4 * r(), r()], i * 2); const c = tints[(r() * 4) | 0], k = big ? 2.2 : .22 + 1.5 * Math.pow(r(), 3); C.set(c.map((q) => q * k), i * 3);
  }
  const ge = new THREE.BufferGeometry(); ge.setAttribute('position', new THREE.BufferAttribute(P, 3)); ge.setAttribute('aS', new THREE.BufferAttribute(S, 2)); ge.setAttribute('aC', new THREE.BufferAttribute(C, 3));
  const yl = new THREE.Points(ge, new THREE.ShaderMaterial({ uniforms: { uF: U.uF, uPx: U.uPx, uW: u.uW }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: `attribute vec2 aS; attribute vec3 aC; uniform float uF,uPx,uW; varying vec3 c; varying float k;
    void main(){ gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); k=aS.x; float n=floor(4.+aS.y*9.); c=aC*(.68+.32*sin(6.2832*(uF*n+aS.y*17.)))*(1.-uW*.7); gl_PointSize=max(1.35,aS.x*uPx/900.); }`,
    fragmentShader: `varying vec3 c; varying float k; void main(){ vec2 p=gl_PointCoord*2.-1.; float r=length(p), a=k<8.? smoothstep(1.,.1,r) : (exp(-r*r*22.)*1.1+.6*exp(-abs(p.x)*22.)*exp(-abs(p.y)*4.5)+.6*exp(-abs(p.y)*22.)*exp(-abs(p.x)*4.5))*smoothstep(1.,.6,r); gl_FragColor=vec4(c*a,1.); }` }));
  yl.frustumCulled = false; yl.renderOrder = -8; g.add(yl);

  // faraway galaxy
  const small = new THREE.Mesh(new THREE.PlaneGeometry(9, 9), new THREE.ShaderMaterial({ uniforms: { uN: U.uN, uF: U.uF, uW: u.uW }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: 'varying vec2 p; void main(){ p=uv*2.-1.; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `varying vec2 p; uniform sampler2D uN; uniform float uF,uW; void main(){ float r=length(p), a=atan(p.y,p.x); float s=.5+.5*cos(2.*(a-3.4*log(r+.07))-6.2832*uF*2.); float n=texture2D(uN,p*.9).r;
      float d=exp(-r*4.2)*(.25+1.5*s*n)*smoothstep(1.,.65,r); gl_FragColor=vec4((mix(vec3(1.,.8,.6),vec3(.3,.42,.62),smoothstep(0.,.5,r))*d*.7+vec3(1.,.85,.6)*exp(-r*r*120.)*1.1)*(1.-uW*.8),1.); }` }));
  small.position.set(-9.5, 7.2, -48); small.rotation.set(-1.0, .35, .5); small.renderOrder = -7; g.add(small);
  return { g, update(s, warp, cam) { u.uW.value = warp; g.position.copy(cam.position).multiplyScalar(.85); } };
}
