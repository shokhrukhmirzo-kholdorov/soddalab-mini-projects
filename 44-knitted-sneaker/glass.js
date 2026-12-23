// Glass: blue edges, soft reflections, a measuring grid on top. uK0, uK1: the visible range along x
import * as THREE from 'three';

const VS = `varying vec3 vN,vV,vP; void main(){ vec4 m=modelViewMatrix*vec4(position,1.); vP=position; vN=normalMatrix*normal; vV=-m.xyz; gl_Position=projectionMatrix*m; }`;
const FS = `
uniform vec3 uColor,uGoldR; uniform float uK0,uK1,uGold,uPower,uNarrow,uTop,uM; varying vec3 vN,vV,vP;
float draw(float q,float en){ float d=abs(fract(q-.5)-.5), w=fwidth(q); return 1.-smoothstep(w*en,w*(en+1.1),d); }
float dog(vec2 p,vec2 c,vec2 r){ vec2 q=(p-c)/r; return exp(-dot(q,q)); }
void main(){
  vec3 p=vP*uM; if(p.y>uTop) discard;
  float a0=p.x-uK0, a1=uK1-p.x; if(a0<0.||a1<0.) discard;
  vec3 N=normalize(vN), V=normalize(vV); N*=gl_FrontFacing?1.:-1.; float nv=clamp(abs(dot(N,V)),0.,1.), q=1.-nv;
  vec2 r=N.xy;
  float ak=dog(r,vec2(-.50,.42),vec2(.10,.30))*.95+dog(r,vec2(.62,.30),vec2(.07,.34))*.65+dog(r,vec2(-.05,.80),vec2(.42,.07))*.75+dog(r,vec2(.0,-.78),vec2(.5,.06))*.35;
  float t=(draw(p.x*3.4+p.y*.9,.5)+draw(p.y*3.-p.x*.8,.5)+draw(atan(p.z,p.y+.3)*2.4,.45)*.6)*uNarrow;
  float thick=smoothstep(.42,.80,q)*(1.-smoothstep(.86,1.,q)*.35);
  vec3 c=mix(vec3(.24,.36,.74),uColor,smoothstep(.0,.7,q))*(.42+.55*q)+uColor*thick*.55+vec3(.75,.88,1.)*smoothstep(.86,1.,q)*.9+vec3(1.)*ak*.95+vec3(.75,.88,1.)*t*.42;
  float al=.34+.20*q+.48*thick+.35*smoothstep(.86,1.,q)+ak*.62+t*.30;
  float qr=max(1.-smoothstep(0.,.05,a0),1.-smoothstep(0.,.05,a1));
  float og=uGold*smoothstep(.55,.86,q); c=mix(c,uGoldR*2.1,og); al=max(al,og);
  c+=vec3(2.4,1.5,.5)*qr; al=max(al,qr);
  gl_FragColor=vec4(c,clamp(al,0.,1.)*uPower);
}`;
const CLOTH_VERTEX = `varying vec3 vP; uniform float uGold; void main(){ vec4 m=modelViewMatrix*vec4(position,1.); vP=position; vec3 n=normalize(normalMatrix*normal);
  m.xyz+=normalize(vec3(n.xy,.0001))*(-m.z)*mix(.0011,.0030,uGold); gl_Position=projectionMatrix*m; }`;
const CLOTH_FRAGMENT = `uniform vec3 uGoldR; uniform float uK0,uK1,uGold,uPower,uTop,uM; varying vec3 vP; void main(){ vec3 p=vP*uM; if(p.y>uTop||p.x<uK0||p.x>uK1) discard;
  gl_FragColor=vec4(mix(vec3(.05,.17,.72),uGoldR*2.3,uGold),mix(.62,1.,uGold)*uPower); }`;
// two passes: first the back surface, then the front one
export function glassSolid(geometries, { m = 1, narrow = 1, top = 9, outline = null } = {}) {
  const u = { uColor: { value: new THREE.Color(.07, .24, .95) }, uGoldR: { value: new THREE.Color(1, .50, .085) }, uK0: { value: -9 },
    uK1: { value: 9 }, uGold: { value: 0 }, uPower: { value: 1 }, uNarrow: { value: narrow }, uTop: { value: top }, uM: { value: m } },
    g = new THREE.Group();
  const mat = [THREE.BackSide,
    THREE.FrontSide].map((side) => new THREE.ShaderMaterial({ uniforms: u, vertexShader: VS, fragmentShader: FS, transparent: true, side,
      depthWrite: side === THREE.FrontSide }));
  for (const geo of geometries) mat.forEach((x, i) => { const o = new THREE.Mesh(geo, x); o.renderOrder = 4 + i; g.add(o); });
  if (outline) {   // outline: visible only outside the edge of the body, turns golden on the longer foot
    const o = new THREE.Mesh(outline, new THREE.ShaderMaterial({ uniforms: u, vertexShader: CLOTH_VERTEX, fragmentShader: CLOTH_FRAGMENT, transparent: true, side: THREE.BackSide, depthWrite: false }));
    o.renderOrder = 7; g.add(o); }
  g.u = u; return g;
}
