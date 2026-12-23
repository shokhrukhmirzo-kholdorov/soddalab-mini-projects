// Sky dome: night, a desert at sunset, a snowy sky; under water, rays coming from above
import * as THREE from 'three';
import { LIB, U } from './glsl.js';

export const SKY = /* glsl */`
vec3 nightO(vec3 d){ vec3 c=mix(vec3(.004,.007,.018),vec3(.006,.012,.034),smoothstep(-.1,.5,d.y)); float a=d.x*1.2+d.y*.5+.35; c+=vec3(.020,.045,.12)*exp(-a*a*4.)*smoothstep(0.,.5,d.y+.1); return c; }
vec3 desertO(vec3 d, vec3 s, float qr){
  float h=max(d.y,0.); vec3 c=mix(vec3(.88,.27,.05),vec3(.36,.10,.06),smoothstep(0.,.22,h)); c=mix(c,vec3(.13,.055,.085),smoothstep(.15,.62,h));
  vec3 k=mix(vec3(.66,.72,.80),vec3(.22,.36,.60),smoothstep(0.,.4,h)); c=mix(c,k,qr);
  float cs=max(dot(d,s),0.); c+=mix(vec3(1.3,.45,.08),vec3(.55,.5,.4),qr)*(pow(cs,14.)*.45+pow(cs,90.)*.6);
  vec2 p=d.xz/(h+.10)*vec2(.42,1.05); float b=fb(p*1.1+vec2(uT*.012,2.)), b2=fb(p*2.6+vec2(5.+uT*.02,1.)); float bl=smoothstep(.46,.72,b*.75+b2*.32)*smoothstep(.015,.12,h);
  vec3 bc=mix(vec3(.20,.065,.06),vec3(1.5,.52,.13),smoothstep(.75,.42,b)*(.35+.65*pow(cs,3.))); bc=mix(bc,mix(vec3(.45,.52,.62),vec3(.95,.92,.88),smoothstep(.7,.45,b)),qr); c=mix(c,bc,bl*.85);
  c=mix(c,mix(vec3(3.4,1.75,.34),vec3(2.6,2.5,2.3),qr),smoothstep(.99885,.99915,dot(d,s))); return c; }
vec3 waterInside(vec3 d){
  float y=d.y; vec3 c=mix(vec3(.004,.045,.065),vec3(.010,.20,.235),smoothstep(-.12,.30,y)); c=mix(c,vec3(.06,.62,.66),smoothstep(.22,.62,y));
  vec2 m=vec2(d.x-.05,.95-y); float a=atan(m.x,m.y); float nr=n2(vec2(a*13.+uT*.10,1.+uT*.12))*n2(vec2(a*31.-uT*.16,4.)); nr=smoothstep(.16,.6,nr); c+=vec3(.10,.62,.60)*nr*smoothstep(-.07,.16,y)*exp(-a*a*1.9)*1.15; return c; }
`;
export function buildSky({ scene }) {
  const m = new THREE.Mesh(new THREE.SphereGeometry(95, 48, 32), new THREE.ShaderMaterial({
    uniforms: U, side: THREE.BackSide, depthWrite: false,
    vertexShader: 'varying vec3 vW; void main(){ vW=(modelMatrix*vec4(position,1.)).xyz; gl_Position=projectionMatrix*viewMatrix*vec4(vW,1.); }',
    fragmentShader: `varying vec3 vW; ${LIB} ${SKY}
      void main(){ vec3 d=normalize(vW-cameraPosition); vec3 c=nightO(d); c+=vec3(.010,.030,.085)*uO*exp(-dot(d.xy-vec2(0.,.05+.25*uM),d.xy-vec2(0.,.05+.25*uM))*5.);
       float q=smoothstep(0.,1.,uQ); if(q>0.) c=mix(c,desertO(d,uSun,uSnow),q);
       if(uW>0.){ vec2 o=waterO(vW); float inside=smoothstep(-.02,.02,o.x); vec3 s=waterInside(d); s=mix(s,s+c*vec3(.05,.22,.2),exp(-max(o.x,0.)*.8)); c=waterColor(c,cameraPosition+d*(ZN-cameraPosition.z)/min(d.z,-.05)*1.001); c=mix(c,s,inside*smoothstep(0.,.5,o.x)); }
       gl_FragColor=vec4(c,1.); }` }));
  m.frustumCulled = false;
  m.renderOrder = -10;
  scene.add(m);
  return { update(c) { m.position.copy(c.position); } };
}
