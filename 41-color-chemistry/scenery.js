// Sky, sea and mountains: a dome that depends on direction only. The same one serves the hall and the sample photo.
import * as THREE from 'three';
import { NOISE } from '../shared/utils.js';

export function buildScenery() {
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false,
    uniforms: { uMountain: { value: .35 }, uSharp: { value: 0 } },
    vertexShader: 'varying vec3 vD; void main(){ vD=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: /* glsl */`
    ${NOISE}
    uniform float uMountain,uSharp; varying vec3 vD;
    #ifdef BAKE
    uniform vec4 uDomain; varying vec2 vU;
    #endif
    float ridge(float a,float s,float b){ return (fb3(vec3(a*s,b,1.7))-.30)*1.5; }
    void main(){
      vec3 d=normalize(vD);
      #ifdef BAKE
      vec2 e=mix(uDomain.xz,uDomain.yw,vU); d=vec3(sin(e.x)*cos(e.y),sin(e.y),-cos(e.x)*cos(e.y));
      #endif
      float a=atan(d.x,-d.z), y=d.y;
      vec3 horizon=vec3(.66,.80,.96), c=mix(horizon,vec3(.13,.32,.74),smoothstep(-.02,.62,y)); c=mix(c,vec3(1.05,.92,.78),.42*exp(-max(y,0.)*9.));
      float cloud=smoothstep(.52,.78,fb3(vec3(d.xz/(abs(y)+.22)*1.3,4.))); c=mix(c,vec3(1.,.97,.93),cloud*.28*smoothstep(.05,.3,y));
      if(y<0.){ float k=clamp(-y*5.5,0.,1.); c=mix(mix(vec3(.20,.42,.74),vec3(.035,.14,.56),uSharp),vec3(.006,.050,.40),pow(k,mix(.55,.30,uSharp))); float q=n3(vec3(a*160.,1./(-y+.012)*3.,2.)); c+=vec3(.10,.15,.22)*smoothstep(.55,1.,q)*(1.-k*.7)*(1.-uSharp*.6); }
      for(int i=0;i<3;i++){
        float f=float(i), side=smoothstep(uMountain-.42+f*.16,uMountain+.12+f*.22,a), h=(.035+.150*side*(.55+.45*f))*(.55+ridge(a,5.-f,f*7.))*smoothstep(uMountain-.75,uMountain-.1,a);
        if(y<h&&y>-.012){
          float t=fb3(vec3(a*34.,y*60.,f*3.)), ray=smoothstep(.35,.66,fb3(vec3(a*16.+y*22.,y*30.,f)));
          vec3 m=mix(vec3(.045,.085,.040),vec3(.42,.33,.20),ray*.75+t*.15); c=mix(m,vec3(.42,.56,.78),mix(.74-.24*f,.50-.21*f,uSharp));
        }
      }
      gl_FragColor=vec4(c,1.);
    }`,
  });
  const o = new THREE.Mesh(new THREE.SphereGeometry(90, 32, 20), mat);
  o.frustumCulled = false; o.renderOrder = 10;              // drawn last: pixels behind the walls and the table are not computed
  return o;
}

// the scenery never changes: the part the camera sees is drawn into a texture once, then one read per pixel is enough
const DOMAIN = new THREE.Vector4(-1.15, 1.15, -.42, .72);       // angles: left, right, bottom, top (radians)
export function bakeScenery(renderer, dome, small) {
  const w = small ? 2048 : 3072, h = w / 2, rt = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, depthBuffer: false });
  const old = dome.material, g = new THREE.PlaneGeometry(2, 2), k = new THREE.Scene(), cam = new THREE.Camera();
  const draw = new THREE.ShaderMaterial({
    defines: { BAKE: 1 }, uniforms: { ...old.uniforms, uDomain: { value: DOMAIN } }, depthTest: false, depthWrite: false, toneMapped: false,
    vertexShader: 'varying vec3 vD; varying vec2 vU; void main(){ vU=uv; vD=vec3(0.,0.,-1.); gl_Position=vec4(position.xy,0.,1.); }', fragmentShader: old.fragmentShader,
  });
  const o = new THREE.Mesh(g, draw); o.frustumCulled = false; k.add(o);
  renderer.setRenderTarget(rt); renderer.render(k, cam); renderer.setRenderTarget(null); draw.dispose(); g.dispose(); old.dispose();
  dome.material = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, uniforms: { tM: { value: rt.texture }, uDomain: { value: DOMAIN } }, vertexShader: old.vertexShader,
    fragmentShader: 'uniform sampler2D tM; uniform vec4 uDomain; varying vec3 vD; void main(){ vec3 d=normalize(vD); vec2 e=vec2(atan(d.x,-d.z),asin(d.y)); gl_FragColor=vec4(texture2D(tM,clamp((e-uDomain.xz)/(uDomain.yw-uDomain.xz),.001,.999)).rgb,1.); }',
  });
}
