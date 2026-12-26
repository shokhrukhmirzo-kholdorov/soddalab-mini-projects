// The heavy ball of water: found with a closed formula, it ripples, and its thick rim is made of bright and dark lines
import * as THREE from 'three';
import { CAUSTICS, SURROUNDINGS } from './lake.js';
import { NOISE_LITE } from './sky.js';

// rim: curved bright threads with a dark blue shade beside them, gold and blue sparks. r: how close to the edge, a: angle around
// tilted: the upside-down view inside the ball looks at the mountain next to the valley, not at the empty sky above it
export const RIM = `vec3 tilted(vec3 v){ const float a=-.38; return normalize(vec3(v.x*cos(a)-v.z*sin(a),v.y*(v.y>0.?.45:.7)+.03,v.z*cos(a)+v.x*sin(a))); }
  float strand(float x,float w){ return smoothstep(w,w*.25,abs(x)); }
  vec3 rim(vec3 c,float r,float a,float power){ for(int k=0;k<LOOP(5);k++){ float f=float(k), q=1.-f*.2, x=r-(.775+f*.050)-q*.050*(sin(a*2.+f*1.9+uPhase*5.)+.55*sin(a*3.-f*2.7-uPhase*7.));
      float y=.5+.5*sin(a*(2.+f)+f*2.4+sin(a*3.+f)*1.3+uPhase*(4.+f)), w=.006+.013*y*y;
      c=mix(c,vec3(.004,.050,.200),power*(.35+.45*y)*(strand(x+.022,.020)*.9+strand(x-.017,.011)*.6));
      vec3 t=mix(vec3(1.05,1.16,1.26),k==1||k==3?vec3(1.7,.98,.42):vec3(.35,.80,1.65),smoothstep(.55,.95,sin(a*2.+f*1.3+.6))*.75); c=mix(c,t*(.55+1.35*y*y),power*strand(x,w)*(.18+.82*y)); } return c; }`;

export function ballMaterial(U) {
  return new THREE.ShaderMaterial({ side: THREE.BackSide, transparent: true, depthWrite: true, uniforms: U,
    vertexShader: 'varying vec3 w; void main(){ vec4 p=modelMatrix*vec4(position,1.); w=p.xyz; gl_Position=projectionMatrix*viewMatrix*p; }',
    fragmentShader: `varying vec3 w; uniform vec3 uP[3],uR,uTint; uniform float uRipple,uPix; uniform mat4 projectionMatrix;
    ${CAUSTICS} ${NOISE_LITE} ${SURROUNDINGS} ${RIM}
    float ripple(vec3 n){ return uRipple*(1.5*sin(uPhase*14.)*(n.y*n.y*1.5-.5)+.9*sin(n.y*2.4+n.x*1.3+uPhase*9.)+.7*sin(n.x*3.6-uPhase*12.+n.y*1.9)+.34*sin(n.y*6.+n.x*4.-uPhase*21.)+.42*sin(n.y*12.-uPhase*27.)*smoothstep(.15,-.95,n.y)); }
    vec3 corner(int i){ return 2.*vec3(((i+3)>>1)&1,(i>>1)&1,i&1)-1.; }
    void main(){ vec3 o=cameraPosition,d=normalize(w-o),oc=o-uP[0]; float B=dot(oc,d),l2=dot(oc,oc); vec3 m=oc-d*B; float Rn=uR.x*(1.+ripple(normalize(m))),r=length(m)/Rn,e=(length(m)-Rn)/(-B*uPix)+.65; if(e>1.) discard;
      float al=1.-smoothstep(0.,1.,e), T=-B-sqrt(max(Rn*Rn-dot(m,m),0.)); for(int i=0;i<LOOP(3);i++){ float q=uR.x*(1.+ripple(normalize(oc+d*T))); T=-B-sqrt(max(B*B-l2+q*q,0.)); }
      vec3 p=o+d*T,c0=normalize(p-uP[0]),g=vec3(0.); for(int i=0;i<LOOP(4);i++){ vec3 b=corner(i); g+=b*ripple(normalize(c0+b*.012)); } g/=.048; vec3 n=normalize(c0-(g-c0*dot(g,c0))); if(dot(n,d)>0.) n=normalize(n-d*dot(n,d)*1.02);
      float nv=max(dot(-d,n),0.),ck=1.-nv; r=min(r,1.);
      // refracted twice: an upside-down view, colors spread towards the edge
      vec3 d1=refract(d,n,1./1.33); float s=2.*uR.x*max(dot(d1,-c0),.02); vec3 p2=p+d1*s,n2=-normalize(p2-uP[0]),c; float y2=.003+.011*r*r*r;
      float lv=max(1.2,log2(1100.*T*uPix/uR.x)-1.75+.9*r*r*r*r); vec3 rf; for(int i=0;i<LOOP(4);i++){ vec3 v=i<3?refract(d1,n2,1.33+(float(i)-1.)*y2):reflect(d,n); if(dot(v,v)<.01) v=reflect(d1,n2); if(i<3) v=tilted(v); vec3 q=surroundings(i<3?p2:p,v,i<3?lv:0.); if(i<3) c[i]=q[i]; else rf=q; }
      float luma=dot(c,vec3(.3,.5,.2)); c=max(c+(c-luma)*.10,0.); c=mix(c,c*c*(1.65-.65*c),.40)*vec3(.90,.98,1.04);
      // heavy rim: dark blue towards the inside, threads on top
      vec2 h=m.xy/Rn; float a=atan(h.y,h.x); c*=mix(vec3(1.),vec3(.30,.52,.86),smoothstep(.80,.985,r)*.65); c=rim(c,r,a,smoothstep(.70,.82,r));
      // stretched web of light in the upper half
      float K=caustic(vec2(h.x*1.5+.25*h.y,h.y*3.4+h.x*h.x*1.3)*1.5+3.); c+=vec3(1.,1.08,1.15)*K*K*1.25*smoothstep(.02,.35,h.y)*smoothstep(1.,.75,r); c+=causticColor(p2.xy*1.2,.05)*.10*smoothstep(.2,-.6,h.y);
      c=mix(c,rf,.02+.75*pow(ck,4.2)); c+=vec3(.90,1.,1.12)*strand(r-.990,.011)*(.45+.65*(.5+.5*sin(a*3.-1.+uPhase*6.)));
      vec3 H=normalize(uSun-d),h2=normalize(vec3(-.52,.70,.45)-d); c+=vec3(1.,.95,.86)*(pow(max(dot(n,H),0.),900.)*22.+pow(max(dot(n,H),0.),70.)*.18)+vec3(.9,.97,1.)*smoothstep(.9965,.9985,dot(n,h2))*1.1;
      c*=mix(vec3(1.),uTint,.35); vec4 cp=projectionMatrix*viewMatrix*vec4(o-d*(B+.12),1.); gl_FragDepth=clamp(cp.z/cp.w*.5+.5,0.,1.); gl_FragColor=vec4(c,al); }` });
}
