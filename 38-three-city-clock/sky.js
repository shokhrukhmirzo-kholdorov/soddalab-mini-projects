// Sky: five moods (dusk, starry night, golden sun, heavy clouds, clear day) blend smoothly in one shader.
// the sky color function is used in the glass globe too, so the reflection always fits the sky around
import * as THREE from 'three';
import { NOISE } from '../shared/utils.js';

const c = (h, k = 1) => new THREE.Color(h).multiplyScalar(k), v3 = (x, y, z) => new THREE.Vector3(x, y, z).normalize();
// z: top, o: middle, u: horizon, qr: color of the sun, q: its direction, by/bs: light and shadow of the clouds, bk: amount of clouds, yu: stars, fu: Fuji, to: mountains and crescent
const K = [
  { z: c(0x0e1440), o: c(0x27306f, .9), u: c(0xc8764a, .55), qr: c(0xff7a40, .26), q: v3(.25, -.02, -1), by: c(0xa8648c, .42), bs: c(0x25275a, .8), bk: .44, yu: .55, fu: 0, wave: 1 },
  { z: c(0x040817), o: c(0x0a1636), u: c(0x1c2b4c, .8), qr: c(0x7f9fe0, .1), q: v3(-.5, .5, -1), by: c(0x24345c, .6), bs: c(0x0c1430), bk: .33, yu: 1, fu: 1, wave: 0 },
  { z: c(0x24488c), o: c(0x5c7cb8, .9), u: c(0xf6b070, .78), qr: c(0xffb860, 1.25), q: v3(.29, .30, -1), by: c(0xffd2a0, .85), bs: c(0x6d6c94, .7), bk: .43, yu: 0, fu: 0, wave: 0 },
  { z: c(0x0b1428), o: c(0x1a2a48), u: c(0x3a4c70, .9), qr: c(0xa8c0f0, .16), q: v3(-.4, .6, -.8), by: c(0x7c8cac, .72), bs: c(0x1b2740), bk: .57, yu: .12, fu: 0, wave: 0 },
  { z: c(0x1b58b4), o: c(0x4488d8, .95), u: c(0x9cc8f0, .92), qr: c(0xfff0d0, .5), q: v3(.75, .75, -.5), by: c(0xffffff, .98), bs: c(0x7f9fc8, .86), bk: .425, yu: 0, fu: 0, wave: 0 },
];
export const SKY = /* glsl */`
uniform vec3 uZ,uO,uU,uQr,uQ;
vec3 skyTint(vec3 d){
  float e=d.y; vec3 c=mix(uU,uO,smoothstep(-.04,.26,e)); c=mix(c,uZ,smoothstep(.18,.9,e)); c=mix(c,mix(uU,uO,.72)*.62,smoothstep(.02,-.42,e));
  float s=max(dot(d,uQ),0.); return c+uQr*(pow(s,6.)*.30+pow(s,40.)*.40);
}`;

function bakeNoise(renderer, n) {
  const rt = new THREE.WebGLRenderTarget(n, n, { wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, depthBuffer: false, type: THREE.HalfFloatType });
  const m = new THREE.ShaderMaterial({ depthTest: false, vertexShader: 'varying vec2 vU; void main(){ vU=uv; gl_Position=vec4(position.xy,0.,1.); }', fragmentShader: `varying vec2 vU; ${NOISE}
    float pn(vec2 p,float d){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); vec2 a=mod(i,d), b=mod(i+1.,d); return mix(mix(h12(a+.5),h12(vec2(b.x,a.y)+.5),f.x),mix(h12(vec2(a.x,b.y)+.5),h12(b+.5),f.x),f.y); }
    float pf(vec2 u,float d,int k){ float a=.5,s=0.; for(int i=0;i<8;i++){ if(i>=k) break; s+=a*pn(u*d+float(i)*7.,d); d*=2.; a*=.5; } return s; }
    float bl(vec2 u,float d,int k){ float a=.5,s=0.; for(int i=0;i<6;i++){ if(i>=k) break; s+=a*(1.-abs(2.*pn(u*d+float(i)*5.,d)-1.)); d*=2.; a*=.5; } return s; }
    void main(){ vec2 u=vU, w=vec2(pf(u+.13,4.,5),pf(u+.57,4.,5))-.5; float a=pf(u+w*.10,5.,8), b=bl(u+w*.05,9.,6); gl_FragColor=vec4(a*.80+b*.24,b,pf(u,24.,5),1.); }` });
  const s = new THREE.Scene(), q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), m), e = renderer.getRenderTarget();
  q.frustumCulled = false; s.add(q);
  renderer.setRenderTarget(rt); renderer.render(s, new THREE.Camera()); renderer.setRenderTarget(e);
  q.geometry.dispose(); m.dispose();
  return rt.texture;
}

export function buildSky({ renderer, Q }) {
  const u = { uZ: { value: c(0) }, uO: { value: c(0) }, uU: { value: c(0) }, uQr: { value: c(0) }, uQ: { value: v3(0, 1, 0) } };
  const h = { ...u, tN: { value: bakeNoise(renderer, Q.low ? 512 : 1024) }, uBy: { value: c(0) }, uBs: { value: c(0) }, uB: { value: 0 }, uYu: { value: 0 }, uFu: { value: 0 }, uTo: { value: 0 }, uPhase: { value: 0 }, uEg: { value: 0 } };
  const m = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: h,
    vertexShader: 'varying vec3 vD; uniform float uEg; void main(){ float a=cos(uEg), b=sin(uEg); vD=vec3(position.x,position.y*a-position.z*b,position.y*b+position.z*a); vec4 p=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position,1.); gl_Position=p.xyww; }',
    fragmentShader: `varying vec3 vD; uniform sampler2D tN; uniform vec3 uBy,uBs; uniform float uB,uYu,uFu,uTo,uPhase; ${SKY} ${NOISE}
    float dense(vec2 q){ return texture2D(tN,q).r*.90+(texture2D(tN,q*3.7+.37).g-.62)*.20+(texture2D(tN,q*9.3+.13).g-.62)*.09+.06; }
    void main(){ vec3 d=normalize(vD); float az=atan(d.x,-d.z), e=d.y; vec3 c=skyTint(d);
      // stars: one in each cell, they twinkle slowly
      vec2 yq=vec2(az*26.,e*30.), yi=floor(yq); float yh=h12(yi), yr=h12(yi+31.7); vec2 yp=fract(yq)-.5-.36*(vec2(yr,h12(yi+77.))-.5)*2.;
      float yo=step(.58,yh)*exp(-dot(yp,yp)*mix(900.,260.,pow(yr,9.)))*(.35+2.6*pow(yr,7.))*(.8+.2*sin(uPhase*float(2+int(yr*5.))+yh*40.));
      c+=mix(vec3(.75,.85,1.),vec3(1.,.9,.75),h12(yi+5.))*yo*uYu*smoothstep(.02,.35,e);
      // crescent
      vec2 moon=vec2(az-.42,e-.36); float o1=smoothstep(.026,.0225,length(moon)), o2=smoothstep(.022,.027,length(moon-vec2(-.012,.007))); c+=vec3(1.,.92,.74)*(o1*o2*1.5+.10*exp(-dot(moon,moon)*260.))*uTo;
      // clouds
      vec2 q=vec2(az*.36,e*.62+.11); q.x+=.010*sin(uPhase); float n=dense(q), th=1.-uB; float hintLine=smoothstep(.95,.35,abs(e));
      th+=.13*smoothstep(.16,.75,e)*(1.-hintLine*.3); float dz=smoothstep(th-.005,th+.085,n);
      vec2 side=normalize(vec2(uQ.x,uQ.y+.45))*vec2(.007,.013); float y=clamp(.50+(n-dense(q+side))*3.0+(n-dense(q+side*3.2))*2.2,0.,1.25);
      vec3 bc=mix(uBs,uBy,y); bc+=uQr*pow(max(dot(d,uQ),0.),9.)*(1.-dz*.55)*.8; c=mix(c,bc,dz*(.94-.5*smoothstep(.5,.0,uB)));
      // dusk: far mountains and mist; night: Fuji
      float t1=.045+.05*fb3(vec3(az*3.2,1.,2.))+.03*fb3(vec3(az*11.,4.,2.)), t2=-.01+.07*fb3(vec3(az*5.+4.,7.,2.));
      c=mix(c,mix(uO*.42+uU*.10,uO*.5+uU*.42,smoothstep(.05,-.05,e)),smoothstep(t1+.003,t1-.003,e)*uTo); c=mix(c,mix(uO*.26+uZ*.3,uO*.75+uU*.10,smoothstep(.03,-.16,e)),smoothstep(t2+.003,t2-.003,e)*uTo);
      float ax=abs(az+.02); float fh=mix(.30,.0,1.-exp(-ax*2.7))+.012*(fb3(vec3(az*16.,2.,3.))-.5); fh=min(fh,.262+.006*sin(az*60.)); fh=fh*uFu-(1.-uFu)*.2;
      float fm=smoothstep(fh+.003,fh-.003,e)*smoothstep(-.01,.04,fh); float rowsNow=fb3(vec3(az*34.+e*6.*sign(az),e*16.,1.)), snow=smoothstep(-.012,.016,e-(.150+.17*(rowsNow-.42)+.035*(abs(fract(az*11.+rowsNow*.6)-.5)*2.-.5)));
      vec3 fj=mix(vec3(.030,.044,.095),vec3(.36,.45,.68)*(.55+.75*smoothstep(-.12,.22,-az+.22*(rowsNow-.5))),snow); fj=mix(fj,uU*.8,smoothstep(.12,-.02,e)); c=mix(c,fj,fm*step(.001,uFu));
      // disc and rays of the sun
      float s=max(dot(d,uQ),0.); vec3 qx=normalize(cross(uQ,vec3(0.,1.,0.))), qy=cross(qx,uQ); float an=atan(dot(d,qy),dot(d,qx)), rays=pow(abs(sin(an*4.+.4)),22.)+.6*pow(abs(sin(an*7.+1.3)),30.);
      float ku=max(uQr.r-.9,0.); c+=uQr*ku*(smoothstep(.9988,.9993,s)*5.+pow(s,420.)*2.2+rays*pow(s,34.)*.42);
      gl_FragColor=vec4(c,1.); }` });
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 32), m);
  mesh.frustumCulled = false; mesh.renderOrder = -10;
  const COLOR = [['uZ', 'z'], ['uO', 'o'], ['uU', 'u'], ['uQr', 'qr'], ['uBy', 'by'], ['uBs', 'bs']], COUNT = [['uB', 'bk'], ['uYu', 'yu'], ['uFu', 'fu'], ['uTo', 'wave']];
  return { mesh, u, update(w, f, bending) {
    h.uEg.value = bending;   // w: weights of the moods
    for (const [a, b] of COLOR) {
      const x = h[a].value.setRGB(0, 0, 0);
      K.forEach((k, i) => {
        x.r += k[b].r * w[i];
        x.g += k[b].g * w[i];
        x.b += k[b].b * w[i];
      });
    }
    for (const [a, b] of COUNT) h[a].value = K.reduce((s, k, i) => s + k[b] * w[i], 0);
    u.uQ.value.set(0, 0, 0); K.forEach((k, i) => u.uQ.value.addScaledVector(k.q, w[i])); u.uQ.value.normalize();
    h.uPhase.value = f * Math.PI * 2;
  } };
}
