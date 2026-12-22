// Snow globe: thin glass shell, walnut base, copper rings
import * as THREE from 'three';
import { relief2 } from './kit.js';

export const RS = 2;
export const uTouch = { value: 0 }; // ripple of the touch on the glass, 0..1
export function globe(Q) {
  const group = new THREE.Group();
  const cut = 2.27, geo = new THREE.SphereGeometry(RS, Q.lite ? 64 : 112, Q.lite ? 40 : 72, 0, 6.283185, 0, cut);
  // thick glass: a dark ring and refracted light at the edge, curved golden glints on the surface; back wall: bluish night air
  const SCALE = (inner) => `uniform float uN,uA; uniform vec3 uYu; varying vec3 vN,vW,vL;
    float h1(float x){ return fract(sin(x*91.7)*4375.5); } float n1(float x){ float i=floor(x),f=fract(x); f=f*f*(3.-2.*f); return mix(h1(i),h1(i+1.),f); }
    float curved(float ro,float an,float r,float w,float a,float k){ float d=abs(mod(an-a+3.14159265,6.2831853)-3.14159265)/k; float t=sqrt(max(0.,1.-d*d)); return smoothstep(w*t+.004,w*t*.45,abs(ro-r))*step(d,1.)*(.45+.55*t); }
    void main(){ vec3 V=normalize(cameraPosition-vW), N=normalize(vN)*(${inner ? '-1.' : '1.'}); float nv=clamp(dot(N,V),0.,1.);
      ${inner ? `vec3 L=normalize(vL); float y=L.y; vec3 c=mix(vec3(.022,.066,.098),vec3(.004,.018,.036),smoothstep(-.25,.75,y)); c+=vec3(.12,.030,.030)*pow(max(0.,dot(L,normalize(vec3(-.75,.12,-.55)))),4.)*.55; float yu=step(.9975,h1(floor(L.x*90.)+floor(L.y*90.)*7.3))*smoothstep(.2,.7,y); c+=vec3(.5,.7,.8)*yu*.35; float al=.90;` : `
      vec3 n2=(viewMatrix*vec4(N,0.)).xyz; float ro=sqrt(max(0.,1.-nv*nv)), an=atan(n2.y,n2.x); float f=pow(1.-nv,4.6);
      vec3 gold=vec3(1.,.70,.36); vec3 c=gold*(curved(ro,an,.845,.020,2.72,.62)*3.0+curved(ro,an,.905,.008,2.55,.85)*2.0+curved(ro,an,.86,.013,-.12,.55)*2.6+curved(ro,an,.925,.006,.10,.80)*1.0);
      float glass=curved(ro,an,.66,.050,2.25,.24)*(1.-smoothstep(.012,.0,abs(an-2.25)))*smoothstep(1.4,2.2,length(cameraPosition-vW)); c+=vec3(.70,.92,1.)*(glass*.22+curved(ro,an,.80,.008,1.35,.4)*.28+curved(ro,an,.90,.010,-1.9,.35)*.2);
      float dark=smoothstep(.885,.950,ro)*smoothstep(.998,.972,ro); float sin1=n1(an*9.+ro*30.)*n1(an*23.-ro*55.); c+=mix(vec3(.10,.42,.50),vec3(1.,.46,.16),smoothstep(.35,-.5,n2.y))*dark*sin1*.85;
      c+=mix(vec3(.16,.42,.52),vec3(1.,.60,.26),smoothstep(.2,-.6,n2.y)+.5*smoothstep(.3,.9,abs(n2.x)))*(smoothstep(.965,.995,ro)*.60+f*.05);
      float al=dark*.56+f*.05;`}
      // ripple of the touch
      float d=acos(clamp(dot(normalize(vL),uYu),-1.,1.)); float w=uN*3.6; c+=vec3(1.,.72,.38)*exp(-pow((d-w)*20.,2.))*(1.-uN)*smoothstep(0.,.12,uN)*.55;
      gl_FragColor=vec4(c*uA,al*uA); }`;
  const VS = 'varying vec3 vN,vW,vL; void main(){ vL=position; vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; vN=normalize(mat3(modelMatrix)*normal); gl_Position=projectionMatrix*viewMatrix*w; }';
  const u = { uN: uTouch, uA: { value: 1 }, uYu: { value: new THREE.Vector3(0, .1, 1).normalize() } }, mk = (side, inner) => new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: SCALE(inner), uniforms: u, side, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor });
  const back = new THREE.Mesh(geo, mk(THREE.BackSide, true)), old = new THREE.Mesh(geo, mk(THREE.FrontSide, false)); back.renderOrder = -1; old.renderOrder = 20; group.add(back, old);
  // walnut base
  const P = (a) => a.map(([x, y]) => new THREE.Vector2(x, y)), seg = Q.lite ? 72 : 128;
  const wood = relief2(new THREE.MeshPhysicalMaterial({ color: '#5a3320', roughness: .42, specularIntensity: .35, clearcoat: .75, clearcoatRoughness: .07, envMapIntensity: .20 }), 'walnut', 'vec3 q=vec3(atan(vP.x,vP.z)*1.7*.5,vP.y,length(vP.xz)); float w=fb3(vec3(q.x*1.2,q.y*9.+fb3(vP*1.3)*3.,q.z*2.)); float g=n3(vec3(q.x*9.,q.y*85.,q.z*4.)); diffuseColor.rgb=mix(vec3(.007,.0030,.0018),vec3(.075,.026,.011),smoothstep(.25,.75,w))*(.7+.5*g); slH=g*.0008; slR=.8+.5*g; vec3 nk=normalize(vNormal); float st=min(1.,smoothstep(.30,.0,abs(nk.x+.45))+.75*smoothstep(.20,.0,abs(nk.x-.66))+.45*smoothstep(.25,.95,nk.y)); slE=diffuseColor.rgb*vec3(1.,.62,.42)*(.25+2.4*st*st);');
  const copper = relief2(new THREE.MeshStandardMaterial({ color: '#80592f', metalness: 1, roughness: .13, envMapIntensity: 1.15 }), 'brass', 'float a=atan(vP.x,vP.z); float g=n3(vec3(a*3.,vP.y*200.,length(vP.xz)*200.)), d=fb3(vP*5.); diffuseColor.rgb*=.86+.22*d; diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.085,.062,.038),smoothstep(.62,.8,d)*.22); slR=.8+.35*g+.3*d; vec3 nk=normalize(vNormal); float st=min(1.,smoothstep(.30,.0,abs(nk.x+.45))+.75*smoothstep(.20,.0,abs(nk.x-.66))+.45*smoothstep(.25,.95,nk.y)); diffuseColor.rgb*=mix(.20,1.35,st); slH=g*.0004; ');
  const la = (a, m) => { if (a[0][1] > a[a.length - 1][1]) a = [...a].reverse(); // normals point outwards: the points go from bottom to top
    const k = new THREE.Mesh(new THREE.LatheGeometry(P(a), seg), m); k.castShadow = k.receiveShadow = true; group.add(k); return k; };
  const ring = (r, y, h, q) => { const o = []; for (let i = 0; i <= 14; i++) { const a = -Math.PI / 2 + i / 14 * Math.PI; o.push([r + Math.cos(a) * q, y + Math.sin(a) * h]); } return o; };
  // carved brass collar that holds the glass
  la([[1.735, -1.01], [1.745, -.985], [1.775, -.975], [1.80, -.99], [1.805, -1.015], [1.79, -1.04], [1.765, -1.05], [1.755, -1.07], [1.735, -1.13], [1.705, -1.19], [1.675, -1.24], [1.665, -1.255], [1.69, -1.265], [1.70, -1.285], [1.69, -1.305], [1.66, -1.315], [1.64, -1.34], [1.66, -1.40], [1.62, -1.44], [1.5, -1.45]], copper); la(ring(1.63, -1.47, .045, .05), copper);
  la([[1.58, -1.45], [1.62, -1.5], [1.60, -1.56], [1.52, -1.64], [1.50, -1.74], [1.56, -1.86], [1.70, -1.96], [1.82, -2.02], [1.88, -2.08], [1.88, -2.2], [1.84, -2.24]], wood);
  la(ring(1.51, -1.69, .022, .03), copper); la(ring(1.80, -1.99, .02, .03), copper); la([[1.84, -2.22], [1.92, -2.24], [1.95, -2.28], [1.95, -2.36], [1.92, -2.40], [1.80, -2.42], [0, -2.42]], copper);
  // copper beads
  const n = 96, beads = new THREE.InstancedMesh(new THREE.SphereGeometry(.03, 10, 8), copper, n), o = new THREE.Object3D(); for (let i = 0; i < n; i++) { const a = i / n * 6.283185; o.position.set(Math.sin(a) * 1.665, -1.36, Math.cos(a) * 1.665); o.updateMatrix(); beads.setMatrixAt(i, o.matrix); } group.add(beads);
  return { group, glassShell: [back, old], u, copper, wood };
}
