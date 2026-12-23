// Dome of the port sky and the wavy water: mirror reflection, sky reflection, sun glitter, foam at the ships
import * as THREE from 'three';
import { SKY } from './base.js';
import { NOISE } from '../shared/utils.js';
import { RP, MY, BERTH } from './setting.js';

export function skyDome(tex) {
  const u = { uSky: { value: tex }, uSeabed: { value: new THREE.Color(0x01202a) } };
  const m = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: u, toneMapped: false,
    vertexShader: 'varying vec3 vD; void main(){ vec4 w=modelMatrix*vec4(position,1.); vD=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }',
    fragmentShader: `varying vec3 vD; uniform vec3 uSeabed; ${SKY}
      void main(){ vec3 d=normalize(vD); vec3 c=sky(d,0.); c=mix(c,uSeabed,smoothstep(0.,-.02,d.y)); gl_FragColor=vec4(c,1.); }` });
  const o = new THREE.Mesh(new THREE.SphereGeometry(1, 64, 40), m); o.renderOrder = -10; o.frustumCulled = false; return o;
}

const shipU = BERTH.map((p) => {   // center and direction of a ship: foam around it
  const x = p.breadth / 2 + 5, c = Math.cos(p.heading), s = Math.sin(p.heading), zm = 6;
  return { original: [p.place[0] + x * c + zm * s, p.place[1] - x * s + zm * c], m: new THREE.Vector4(p.place[0] + x * c + zm * s, p.place[1] - x * s + zm * c, s, c), o: new THREE.Vector2(p.long / 2, p.breadth / 2) };
});
export function buildSea(tex, mirror) {
  const u = { uSky: { value: tex }, uMirror: { value: mirror.rt.texture }, uMirrorM: { value: mirror.m }, uF: { value: 0 }, uR: { value: RP }, uInside: { value: 0 }, uMirrorK: { value: 1 },
    uShip: { value: shipU.map((k) => k.m) }, uShipO: { value: shipU.map((k) => k.o) } };
  const m = new THREE.ShaderMaterial({ uniforms: u, toneMapped: false,
    vertexShader: `varying vec3 vW; uniform float uR; void main(){ vec3 p=position*uR; vW=p; gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }`,
    fragmentShader: `varying vec3 vW; uniform sampler2D uMirror; uniform mat4 uMirrorM; uniform float uF,uR,uInside,uMirrorK; uniform vec4 uShip[4]; uniform vec2 uShipO[4]; ${SKY} ${NOISE}
      // directed waves: each one fits into the loop a whole number of times
      vec2 ripple(vec2 p, float px){ vec2 g=vec2(0.); vec2 b=vec2(n3(vec3(p*.045,1.)),n3(vec3(p*.045,7.)))*5.; p+=b;
        for(int i=0;i<13;i++){ float fi=float(i), a=.9+fi*2.399+sin(fi*1.7)*.5, k=.16*pow(1.36,fi), n=floor(4.+fi*2.6); vec2 d=vec2(sin(a),cos(a)); float amp=.085*exp(-px*k*.75); if(amp<.002) continue;
          float f=dot(p,d)*k+6.2831853*n*uF+fi*3.7; g+=d*cos(f+.6*sin(f))*amp*(.7+.6*n3(vec3(p*k*.13,fi))); } return g; }
      void main(){ vec2 p=vW.xz; float r=length(p), edge=sqrt(uR*uR-${(MY * MY).toFixed(1)}*(1.-uInside)); if(r>edge) discard;
        vec3 V=normalize(cameraPosition-vW); float uz=length(cameraPosition-vW), px=length(fwidth(p)); vec2 g=ripple(p,px); float slanted=max(V.y,.02);
        vec3 N=normalize(vec3(-g.x,1.,-g.y)); vec3 Rr=reflect(-V,N); Rr.y=abs(Rr.y)+.01; Rr=normalize(Rr);
        float F=.025+.975*pow(1.-max(dot(N,V),0.),5.); F=mix(F,.55,smoothstep(.12,.0,slanted)*.4);
        vec3 mirror=sky(Rr,2.5+px*.6);
        vec4 q=uMirrorM*vec4(vW,1.); vec2 uv=q.xy/q.w; uv+=vec2(-g.x,g.y*1.6)*.20*vec2(1.,1.4)*min(1.,30./uz+.25); vec4 a=texture2D(uMirror,clamp(uv,.002,.998)); mirror=mix(mirror,a.rgb,a.a*uMirrorK);
        vec3 seabed=mix(vec3(.004,.034,.050),vec3(.012,.115,.125),.5+.5*n3(vec3(p*.03,3.))); float facet=max(0.,dot(N.xz,normalize(vec2(-.62,.70)))); seabed+=vec3(.02,.16,.15)*facet*1.4;
        vec3 c=mix(seabed,mirror,F);
        vec3 Q=normalize(vec3(-.62,.34,.70)); float sheen=pow(max(dot(reflect(-V,N),Q),0.),220.)*7.; c+=vec3(1.,.78,.5)*sheen;
        // line of foam along the side of a ship
        float many=0.; for(int i=0;i<4;i++){ vec2 d=p-uShip[i].xy; vec2 l=vec2(d.x*uShip[i].w-d.y*uShip[i].z,d.x*uShip[i].z+d.y*uShip[i].w); float t=clamp(l.y/uShipO[i].x,-1.,1.); float en=uShipO[i].y*(t>.35?sqrt(max(0.,1.-pow((t-.35)/.65,2.))):1.); float e=length(vec2(max(abs(l.x)-en,0.),max(abs(l.y)-uShipO[i].x,0.))); many=max(many,smoothstep(2.6,.0,e)); }
        float ko=fb3(vec3(p*1.1+g*3.,sin(6.2831853*uF*3.)*.6)); c=mix(c,vec3(.62,.80,.84),smoothstep(.62-.28*many,.80-.25*many,ko+many*.12)*many*.75);
        // distant haze blends into the horizon
        float tm=(1.-exp(-uz*.0024))*uInside; vec3 uf=sky(normalize(vec3(vW.x,length(vW.xz)*.03,vW.z)),5.); c=mix(c,uf,tm*tm);
        gl_FragColor=vec4(c,1.); }` });
  const g = new THREE.CircleGeometry(1, 96); g.rotateX(-Math.PI / 2); const o = new THREE.Mesh(g, m); o.frustumCulled = false;
  o.foam = (i, z) => { const k = shipU[i]; k.m.x = k.original[0] + z * k.m.z; k.m.y = k.original[1] + z * k.m.w; };   // when a ship moves, its foam moves too
  return o;
}
