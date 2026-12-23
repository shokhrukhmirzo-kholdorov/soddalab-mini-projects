// A real desk: dark green stone, mirror reflection, caustics under the drop, a brass lamp, books, a curtain
import * as THREE from 'three';
import { Assembly, Mirror, fast } from './base.js';
import { pattern, mulberry32 } from '../shared/utils.js';
import { R, CENTER } from './setting.js';

export const IZ_N = 14;
// the depth of the objects behind the drop is stretched: the background is soft while the edge of the drop stays sharp
function depthOf(mat, u) {
  const old = mat.onBeforeCompile, keys = mat.customProgramCacheKey.call(mat); mat.onBeforeCompile = (sh, r) => {
    old?.call(mat, sh, r); sh.uniforms.uZ0 = u; const k = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 uZ0;');
    sh.fragmentShader = k.slice(0, k.lastIndexOf('}')) + '{ float z=vViewPosition.z; z+=max(0.,z-uZ0.x)*4.5; z=min(z,uZ0.z*.98); gl_FragDepth=(uZ0.z*(z-uZ0.y))/(z*(uZ0.z-uZ0.y)); } }';
  }; mat.customProgramCacheKey = () => keys + '-depth'; return mat;
}
export function buildDesk({ scene, Q }) {
  const mirror = new Mirror(0, true), u = { uMirror: { value: mirror.rt.texture }, uMirrorM: { value: mirror.m }, uF: { value: 0 }, uIz: { value: Array.from({ length: IZ_N }, () => new THREE.Vector2()) }, uIzS: { value: new THREE.Vector3(0, 0, 0) }, uM: { value: new THREE.Vector4(0, -50, 1, 0) }, uMk: { value: new THREE.Vector2(0, .3) }, uCaustics: { value: 1 }, uPath: { value: new THREE.Vector4(0, 0, 0, 0) } };
  const m = fast(pattern(new THREE.MeshPhysicalMaterial({ color: 0x1d2c2b, roughness: .42, metalness: 0, envMapIntensity: .5, clearcoat: .0 }), 'desk-stone', `
    vec2 p=vP.xz; float a=fb3(vec3(p*.42,2.)), b=fb3(vec3(p*2.1,5.)), c=n3(vec3(p*26.,1.)); vec2 w=p+vec2(a,b)*1.6; float t1=1.-abs(2.*fb3(vec3(w*.75,9.))-1.), t2=1.-abs(2.*fb3(vec3(w*2.3+7.,3.))-1.);
    float vein=smoothstep(.945,.995,t1)*.75+smoothstep(.95,1.,t2)*.32; diffuseColor.rgb*=.42+.85*a+.35*b; diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.20,.30,.285),vein*.42*smoothstep(.3,.6,b+.1)); diffuseColor.rgb*=.92+.16*c;
    slR=.72+.65*b+.18*c-.25*vein; slH=(b*.5+c*.05)*.006;
    // wheel tracks: two wet lines along the road
    float dm=1e3, sm1=0., assemble=0.; vec2 yn=vec2(1.,0.); for(int i=0;i<${IZ_N - 1};i++){ vec2 A=uIz[i], B=uIz[i+1]-A; float l=length(B); vec2 q=p-A; float h=clamp(dot(q,B)/max(l*l,1e-5),0.,1.); float d=length(q-B*h); if(d<dm){ dm=d; sm1=assemble+h*l; yn=B/max(l,1e-4); } assemble+=l; }
    float trail=0.; if(uIzS.y>0.){ float bo=smoothstep(uIzS.x,uIzS.x-.05,sm1)*smoothstep(uIzS.z-.12,uIzS.z+.3,sm1+.0001); float noise=n3(vec3(p*34.,2.)), uz=.52+.62*exp(-sm1*.33); trail=smoothstep(.052,.020,abs(dm-.0955)+(noise-.5)*.022)*bo*uIzS.y*smoothstep(.82-uz*.95,1.12-uz*.7,n3(vec3(sm1*7.,dm*20.,4.))+.32); trail=clamp(trail*uIzS.y,0.,1.);
      float ho=smoothstep(.34+.1*b,.12,dm+max(0.,sm1-.10)*.42)*smoothstep(-.02,.02,sm1)*uIzS.y; trail=max(trail,ho*smoothstep(.35,.6,b+.25)); }
    diffuseColor.rgb*=1.-.55*trail; slR=mix(slR,.12,trail); slH*=1.-trail; slH+=trail*.0016;
    // mirror reflection
    vec3 Vv=normalize(vViewPosition); float cs=max(dot(Vv,normalize((viewMatrix*vec4(0.,1.,0.,0.)).xyz)),0.); float F=.045+.80*pow(1.-cs,4.2); vec4 q4=uMirrorM*vec4(vP,1.); vec2 g=vec2(b-.5,c-.5)*vec2(.018,.030)*(1.-trail); vec2 uv=q4.xy/q4.w+g; float viewDist=length(vViewPosition);
    float lod=mix(3.0+1.4*b,.6,trail); vec3 ak=vec3(0.); for(int i=0;i<5;i++) ak+=textureLod(uMirror,clamp(uv+vec2(0.,(float(i)-2.)*.011*(1.-trail)),.002,.998),lod).rgb*.2; totalEmissiveRadiance+=ak*F*(1.+2.8*trail)*(.82+.3*b)+vec3(.02,.10,.10)*trail*(.5+b)*smoothstep(.95,.35,trail);
    // shadow of the drop and caustics
    vec2 k=p-vec2(.10,-.02); float r=length(k*vec2(.92,1.12)); float so=smoothstep(${(R * 1.35).toFixed(2)},.25,r); diffuseColor.rgb*=1.-.62*so*uCaustics;
    { float f=6.2831853*uF; vec2 z=k*2.3; float s=0.; for(int i=0;i<3;i++){ float fi=float(i); z+=vec2(sin(z.y*1.6+f*(3.+fi)+fi),cos(z.x*1.4-f*(4.+fi)))*.5; s+=pow(1.-abs(sin(z.x+z.y*.5+fi)*cos(z.y-z.x*.35)),6.); z=z*1.5+2.7; }
      float resolve=smoothstep(${(R * .92).toFixed(2)},.05,r); totalEmissiveRadiance+=vec3(.07,.31,.32)*(s*.33*.9+.10)*pow(resolve,1.25)*uCaustics*1.25; totalEmissiveRadiance+=vec3(.55,1.,.98)*exp(-r*r*9.)*.30*uCaustics*(.7+.5*s*.33); }
    // truck: contact shadow and headlight
    if(uM.y>-40.){ vec2 yo=vec2(uM.z,uM.w), d=p-uM.xy; vec2 l=vec2(dot(d,yo),dot(d,vec2(-yo.y,yo.x)))/uMk.y; vec2 h=max(abs(l)-vec2(8.0,2.0),0.); float ts=exp(-dot(h,h)*.9); diffuseColor.rgb*=1.-.80*ts*uMk.x; totalEmissiveRadiance*=1.-.72*ts*uMk.x;
      vec2 o=l-vec2(8.6,0.); if(o.x>0.){ float kn=0.; for(float e=-1.;e<2.;e+=2.){ float yy=o.y-e*1.7; kn+=exp(-pow(yy/(1.1+o.x*.32),2.)*1.4)*exp(-o.x*.085)*smoothstep(0.,2.2,o.x); } totalEmissiveRadiance+=vec3(1.,.80,.52)*kn*uMk.x*(.05+.42*diffuseColor.r*6.)*1.3; }
      vec2 z=l-vec2(-8.6,0.); if(z.x<0.) totalEmissiveRadiance+=vec3(1.,.07,.03)*exp(-dot(z,z)*.10)*uMk.x*.16; }
    float distant=smoothstep(5.,17.,length(p)); diffuseColor.rgb*=1.-.75*distant; totalEmissiveRadiance*=1.-.6*smoothstep(7.,16.,-p.y);`, { uniforms: u, head: `uniform sampler2D uMirror; uniform mat4 uMirrorM; uniform float uF,uCaustics; uniform vec2 uIz[${IZ_N}]; uniform vec3 uIzS; uniform vec4 uM; uniform vec2 uMk;` }));
  const g = new THREE.PlaneGeometry(44, 30);
  g.rotateX(-Math.PI / 2);
  g.translate(0, 0, 2);
  { const p = g.attributes.position; for (let i = 0; i < p.count; i++) if (p.getZ(i) < -8) p.setZ(i, -9); } const surface = new THREE.Mesh(g, m);
  surface.receiveShadow = true;
  scene.add(surface);

  // ---------- curtain and window ----------
  const pm = new THREE.ShaderMaterial({ side: THREE.DoubleSide, toneMapped: false, vertexShader: 'varying vec3 vW; void main(){ vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }', fragmentShader: `varying vec3 vW;
    void main(){ float x=vW.x, y=vW.y; float b=sin(x*2.1+sin(x*.7)*1.6+.12*y)*.5+.5, k=sin(x*5.3+sin(x*1.9)*1.1)*.5+.5; float heading=.35+.65*b*b*(.65+.35*k); vec3 c=mix(vec3(.0035,.012,.0135),vec3(.013,.055,.058),heading);
      c+=vec3(.03,.13,.13)*pow(b,6.)*exp(-pow((x-5.2)/3.4,2.))*exp(-pow((y-5.)/4.5,2.)); c+=vec3(.05,.03,.012)*pow(b,3.)*exp(-pow((x+6.)/2.6,2.))*exp(-pow((y-2.5)/3.5,2.)); c*=smoothstep(-1.,3.,y)*.65+.35; gl_FragColor=vec4(c,1.); }` });
  const curtain = new THREE.Mesh(new THREE.PlaneGeometry(60, 26), pm); curtain.position.set(0, 10, -9.5); scene.add(curtain);
  const nm = (color, k) => new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(k) }),
    lit = new THREE.Group();
  for (const [x, y, w, h, r, k] of [[5.0, 5.0, .55, 1.5, 0xa8f0e6, .75], [5.3, 3.2, .45, .9, 0x86dcd2, .42], [6.6, 6.6, .35, 2.2, 0x74c8c0, .28], [-4.4, 6.4, .3, 1.8, 0x6fc4bc, .16]]) {
    const o = new THREE.Mesh(new THREE.PlaneGeometry(w * 2.4, h * 2), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, toneMapped: false, uniforms: { c: { value: new THREE.Color(r).multiplyScalar(k) } }, vertexShader: 'varying vec2 u; void main(){ u=uv*2.-1.; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'uniform vec3 c; varying vec2 u; void main(){ vec2 q=smoothstep(1.,.25,abs(u)); gl_FragColor=vec4(c,q.x*q.y); }' }));
    o.position.set(x, y, -9.2);
    lit.add(o);
  }
  scene.add(lit);

  // ---------- brass lamp and books ----------
  const brass = pattern(new THREE.MeshPhysicalMaterial({ color: 0xc58a45, metalness: 1, roughness: .24, clearcoat: .4, clearcoatRoughness: .2 }), 'brass13', 'float a=fb3(vP*2.4), b=n3(vec3(vP.x*3.,vP.y*60.,vP.z*3.)); diffuseColor.rgb*=.72+.42*a; slR=.8+.9*a*a+.2*b; slH=b*.0006;');
  const profile = [[0, 0], [1.02, 0], [1.05, .05], [1.03, .12], [.92, .17], [.66, .21], [.40, .27], [.26, .38], [.20, .50], [.24, .56], [.24, .64], [.17, .70], [.15, .9], [.145, 5.2], [.22, 5.3], [.22, 5.45], [.0, 5.6]].map((v) => new THREE.Vector2(...v));
  const lamp = new THREE.Group(), body = new THREE.Mesh(new THREE.LatheGeometry(profile, 64), brass);
  body.castShadow = body.receiveShadow = true;
  lamp.add(body);
  const hood = new THREE.Mesh(new THREE.LatheGeometry([[.55, 0], [1.5, -1.35], [1.46, -1.35], [.52, -.02]].map((v) => new THREE.Vector2(...v)), 64), new THREE.MeshPhysicalMaterial({ color: 0x0d3a34, roughness: .25, clearcoat: 1, side: THREE.DoubleSide, emissive: 0x062a22, emissiveIntensity: .5 }));
  hood.position.y = 6.3;
  lamp.add(hood);
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(.28, 20, 14), nm(0xffc88a, 4));
  bulb.position.y = 5.5;
  lamp.add(bulb);
  lamp.position.set(-3.55, 0, -2.5);
  scene.add(lamp);
  const kq = (w, h, d, color, x, y0, z, b) => {
    const o = new THREE.Group(), y = new Assembly();
    y.crate(w, .07, d, color, 0, .035, 0, .025);
    y.crate(w, .07, d, color, 0, h - .035, 0, .025);
    y.crate(.09, h, d, color, -w / 2 + .045, h / 2, 0, .04);
    const t = y.mesh(pattern(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .62 }), 'book-cover', 'float a=fb3(vP*5.), b=n3(vP*70.); diffuseColor.rgb*=.8+.35*a+.15*b; slH=b*.0012; slR=.85+.4*a;'));
    o.add(t);
    const q = new THREE.Mesh(new THREE.BoxGeometry(w - .12, h - .14, d - .12), pattern(new THREE.MeshStandardMaterial({ color: 0xcdbf9f, roughness: .9 }), 'book-sheet', 'float a=n3(vec3(vP.x*1.5,vP.y*170.,vP.z*1.5)); diffuseColor.rgb*=.62+.42*a; slH=a*.002;'));
    q.position.set(.02, h / 2, 0);
    q.castShadow = q.receiveShadow = true;
    o.add(q);
    o.position.set(x, y0, z);
    o.rotation.y = b;
    scene.add(o);
    return o; };
  const book = [kq(2.5, .34, 1.75, 0x15343a, 4.35, 0, -.9, -.22), kq(2.2, .28, 1.6, 0x4a2219, 4.42, .34, -.95, -.05), kq(1.9, .22, 1.4, 0x2f3f38, 4.36, .62, -.9, -.32)];

  // ---------- light ----------
  const keyLight = new THREE.SpotLight(0xd8f2ff, 95, 30, .62, .7, 1.7);
  keyLight.position.set(-4.5, 8.2, 5.5);
  keyLight.target.position.set(.4, 0, .6);
  keyLight.castShadow = true;
  keyLight.shadow.mapSize.setScalar(Q.shadow);
  keyLight.shadow.bias = -.0004;
  keyLight.shadow.normalBias = .015;
  keyLight.shadow.camera.near = 2;
  keyLight.shadow.camera.far = 22;
  keyLight.shadow.radius = 4;
  const warm = new THREE.PointLight(0xffa55a, 15, 14, 1.7);
  warm.position.set(-3.3, 4.6, -1.9);
  const outline = new THREE.DirectionalLight(0x7fe0d6, .7);
  outline.position.set(5, 4, -7);
  const old = new THREE.DirectionalLight(0xffe2c0, .55);
  old.position.set(4, 3, 8);
  scene.add(keyLight, keyLight.target, warm, outline, old, new THREE.HemisphereLight(0x6fa8a4, 0x0c1a1a, .35));
  const uZ0 = { value: new THREE.Vector3(9.5, .1, 200) };
  const ko = new Set();
  for (const o of [surface, lamp, ...book]) o.traverse((x) => { if (x.material && !x.material.isMeshBasicMaterial && !ko.has(x.material)) { ko.add(x.material); depthOf(x.material, uZ0); } });
  return { surface, u, uZ0, mirror, group: [surface, curtain, lit, lamp, ...book], lamp, book, keyLight };
}
