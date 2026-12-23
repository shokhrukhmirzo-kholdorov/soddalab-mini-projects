// Glass tiles: drop -> ball -> faceted tile
import * as THREE from 'three';
import { COMMON, U } from './glsl.js';

export const TILE_PIECE = { e: .43, x: .97, y: 1.74, z: -.30 };
export function buildTilePiece(scene) {
  const g = new THREE.BoxGeometry(2, 2, 2, 22, 22, 4), p = g.attributes.position, sh = new Float32Array(p.count * 3), v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).normalize(); v.toArray(sh, i * 3); }
  g.setAttribute('aSh', new THREE.BufferAttribute(sh, 3));
  const O = Array.from({ length: 5 }, () => {
    const uz = { ...U, uM: { value: 0 }, uD: { value: new THREE.Vector3(1, 1, 1) }, uCh: { value: 1 } };
    const m = new THREE.ShaderMaterial({
      uniforms: uz,
      vertexShader: `attribute vec3 aSh; uniform float uM,uCh; varying vec3 vW,vN,vP; varying mat3 vA;
      void main(){ vec3 b=position; vec2 a=abs(b.xy); float cx=max(0.,a.x+a.y-1.90);                              // cut corners
        vec3 t=vec3(b.xy-sign(b.xy)*cx*.5,b.z); vec3 h=vec3(.43,.465,.095), pl=t*h; float r=.02; pl.xy*=1.-.018*abs(b.z)*step(.98,abs(b.z));
        vec3 s=aSh*.30; s.y*=uCh; vec3 q=mix(s,pl,uM); vP=b; vA=mat3(modelMatrix); vN=normalize(vA*mix(aSh,normalize(mix(aSh,normal,.85)),uM)); vec4 w=modelMatrix*vec4(q,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`,
      fragmentShader: `${COMMON}
      uniform float uM; uniform vec3 uD; varying vec3 vW,vN,vP; varying mat3 vA;
      void main(){ vec3 V=normalize(vW-cameraPosition), N=normalize(vN); vec2 a=abs(vP.xy); float m=max(max(a.x,a.y),(a.x+a.y)*.5+.055), surface=step(.99,abs(vP.z));
        // front face: a pillow-like field, a wide soft edge, a bright border
        float q=smoothstep(.83,.89,m), qi=smoothstep(.80,.845,m)*(1.-smoothstep(.85,.90,m)), rim=smoothstep(.925,.955,m)*(1.-smoothstep(.972,.995,m));
        vec2 tagParts=a.x>a.y?vec2(sign(vP.x),0.):vec2(0.,sign(vP.y)); float turn=smoothstep(.0,.04,(a.x+a.y)*.5+.055-max(a.x,a.y)); tagParts=normalize(mix(tagParts,sign(vP.xy),turn)+1e-4);
        vec3 fullness=vec3(vP.x*.16+sin(vP.y*2.1+vP.x*1.1+1.)*.07,vP.y*.16+cos(vP.x*1.9-vP.y)*.06,1.);
        vec3 nl=normalize(mix(fullness,vec3(tagParts*.95,1.),q)), Nf=normalize(vA*(vP.z<0.?nl*vec3(1.,1.,-1.):nl)); N=normalize(mix(N,Nf,uM*surface)); if(dot(N,V)>0.) N=-N;
        vec3 R=reflect(V,N), r=refract(V,N,.68); float c=clamp(-dot(V,N),0.,1.);
        vec3 inside=pow(uD+.012,vec3(.85))*cube(vW,r,3.6);
        // a slanted ray through the glass: two wide, soft bands
        float dg=vP.x*.80+vP.y*.55+(n3(vP*1.3)-.5)*.35, radiant=smoothstep(.42,.05,abs(dg-.30))+.6*smoothstep(.22,.02,abs(dg+.48));
        vec3 x=uD*(.74+.26*radiant+.16*smoothstep(-.1,-.80,vP.y+vP.x*.25))+inside*.12;
        // inner reflection of the opposite edges: a bright thread at the bottom and on the right
        x+=uD*.55*(smoothstep(.055,.0,abs(vP.y+.755))*smoothstep(.80,.55,a.x)+.7*smoothstep(.045,.0,abs(vP.x-.765))*smoothstep(.80,.5,a.y));
        float n1=max(dot(N,normalize(vec3(-.45,.72,.52))),0.), n2=max(dot(N,normalize(vec3(.62,-.60,.50))),0.);
        x=mix(x,uD*(.30+.95*n1*n1+.55*n2*n2)+inside*.22,q*surface); x*=1.-.30*qi*surface;
        float sheen=.30+.70*smoothstep(.35,.75,n3(vec3(vP.xy*2.3,uD.x*9.+4.))); x+=(uD*.5+vec3(.62,.59,.55))*rim*surface*sheen*(.55+.95*n1+.6*turn);
        vec3 sh=paint(uD,vW,N,V); x=mix(sh,x,uM);
        x+=cube(vW,R,1.2)*schlick(c)*.8+vec3(1.,.96,.9)*1.6*pow(max(dot(R,uQ),0.),140.); gl_FragColor=vec4(x,1.); }`,
    });
    const o = new THREE.Mesh(g, m); o.castShadow = false; scene.add(o); return o;
  });
  return O;
}
