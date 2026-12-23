// The wheel of time: 12 months (moon discs), four season sectors and a golden zodiac. The months turn into coins later
import * as THREE from 'three';
import { NOISE } from '../shared/utils.js';
import { G, om, std, islandUniforms } from './materials.js';
import { Foliage, buildTree, barkMat, KINDS } from './foliage.js';

const V = THREE.Vector3;
// the view of every season is a picture taken of a real 3D tree
function bakeSeasons(renderer, Q, env) {
  const w = Q.low ? 384 : 640, h = w * .625 | 0, rt = new THREE.WebGLRenderTarget(w * 2, h * 2, { type: THREE.HalfFloatType, samples: 4, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter }), sc = new THREE.Scene(), cam = new THREE.OrthographicCamera(-1.6, 1.6, 2, 0, .1, 30); cam.position.set(0, .5, 10); cam.lookAt(0, .35, 0); cam.top = 1.72; cam.bottom = -.28; cam.updateProjectionMatrix();
  sc.environment = env; sc.environmentIntensity = .6; const q = new THREE.DirectionalLight(0xffe6c0, 3.4); q.position.set(-4, 6, 6); sc.add(q);
  const oldTarget = renderer.getRenderTarget(), ec = renderer.getClearColor(new THREE.Color()), ea = renderer.getClearAlpha(), as = renderer.shadowMap.enabled; renderer.shadowMap.enabled = false; renderer.setClearColor(0, 0); renderer.setRenderTarget(rt); renderer.clear();
  for (let i = 0; i < 4; i++) {
    const U = islandUniforms(), g = new THREE.Group(), F = new Foliage(Q, 60 + i), T = []; U.uSeason.value.setComponent(i, 1); U.uCh.value = 0;
    if (i < 3) { T.push(buildTree(F, { x: 0, y: 0, z: 0, h: 1.62, R: .52, kind: KINDS.fire, seed: 7 + i * 3, topR: .32 }), buildTree(F, { x: -1.1, y: 0, z: -.4, h: 1.05, R: .32, kind: KINDS.fire, seed: 21 + i, topR: .22 }), buildTree(F, { x: 1.08, y: 0, z: -.4, h: 1.15, R: .34, kind: KINDS.fire, seed: 33 + i, topR: .22 })); }
    else for (const [x, z, k, r] of [[0, 0, 1.6, .36], [-.62, -.3, 1.2, .3], [.6, -.3, 1.3, .3], [-1.15, -.5, .95, .26], [1.15, -.5, 1.0, .26]]) F.cypress(x, 0, z, k, r);
    for (let j = 0; j < 9; j++) F.cluster(new V((j / 8 - .5) * 3.1, .02, .5), .2, i < 3 ? KINDS.shrub : KINDS.cypress, { geo: 'small', flattened: .6 });
    for (const t of T) g.add(new THREE.Mesh(t, barkMat(U))); g.add(F.finish(U)); sc.add(g);
    rt.viewport.set((i % 2) * w, (i >> 1) * h, w, h); rt.scissor.copy(rt.viewport); rt.scissorTest = true; renderer.setRenderTarget(rt); renderer.render(sc, cam); sc.remove(g); g.traverse((o) => { o.geometry?.dispose(); });
  }
  rt.scissorTest = false; rt.viewport.set(0, 0, w * 2, h * 2); renderer.setRenderTarget(oldTarget); renderer.setClearColor(ec, ea); renderer.shadowMap.enabled = as; return rt.texture;
}
export const MONTH_RING = .9;   // circle of the months, as a share of the wheel radius
export function buildWheel(renderer, Q, env) {
  const g = new THREE.Group(), u = { ...G, tF: { value: bakeSeasons(renderer, Q, env) }, uO: { value: 0 }, uSeasonNow: { value: 0 }, turnU: { value: 0 }, uY: { value: 0 }, uDeep: { value: 0 } };
  const disk = new THREE.Mesh(new THREE.CircleGeometry(1.0, 128), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: u, vertexShader: 'varying vec2 vL; void main(){ vL=position.xy; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `${NOISE} varying vec2 vL; uniform sampler2D tF; uniform float uO,uSeasonNow,turnU,uF,uY;
    float ch(float d,float w){ float a=fwidth(d); return smoothstep(w+a,w-a*.2,abs(d)); }
    void main(){ float r=length(vL), a=atan(vL.x,vL.y); float open=smoothstep(0.,.08,uO*1.12*3.14159-abs(a)); if(r>1.||open<=0.) discard;
      vec3 gold=vec3(1.05,.70,.27); vec4 c=vec4(0.); float an=a-turnU, second=mod(an/6.2831853*4.+.5+8.,4.), k=floor(second), l=(second-k-.5)*1.5707963; float current=1.-min(1.,min(abs(uSeasonNow-k),4.-abs(uSeasonNow-k)));
      // outer belt: a starry night and the emblems of the months
      float km=smoothstep(.79,.795,r); float yu=pow(h12(floor(vL*130.)),46.)*step(.35,.5+.5*sin(uF*6.283*5.+h12(floor(vL*130.)+7.)*40.)); vec3 night=mix(vec3(.010,.055,.085),vec3(.03,.13,.16),fb3(vec3(vL*3.,1.)))+vec3(1.,.9,.6)*yu*1.4; c=mix(c,vec4(night,.80),km);
      // season sectors
      float sb=step(.335,r)*step(r,.79); if(sb>.5){ vec2 p=vec2(sin(l),cos(l))*r; vec2 q=vec2(p.x/.96+.5,(p.y-.26)/.56); q=clamp(q,.004,.996); vec4 t=texture2D(tF,(q+vec2(mod(k,2.),floor(k*.5)))/2.); vec3 tb=t.rgb/max(t.a,.02);
        vec3 of=k<.5?vec3(.62,.78,.74):k<1.5?vec3(.40,.74,.72):k<2.5?vec3(.80,.62,.40):vec3(.50,.66,.76); vec3 f=mix(of*1.05,of*.55,smoothstep(.34,.80,r)); f=mix(f,of*1.3,.5*fb3(vec3(p*6.,k))); if(k>2.5) f+=step(.982,h12(floor(p*90.+vec2(0.,uF*0.))))*.6; vec3 s=mix(f,tb*1.12,smoothstep(.2,.8,t.a)); s*=mix(.62,1.12,current); c=vec4(s,.93); }
      // inner zodiac
      float ic=step(r,.335); if(ic>.5){ float x=0.; for(int i=0;i<5;i++) x+=ch(r-.06*float(i+1),.0016); float n=24.,b=mod(a+turnU*.5,6.2831853/n)-3.14159/n; x+=ch(b*r,.0011)*step(.06,r); vec2 w=vL*mat2(.92,.39,-.39,.92); x+=ch(length(w-vec2(.09,0.))-.2,.0014)+ch(length(w+vec2(.09,0.))-.2,.0014); c=vec4(gold*(x*.8+.35*exp(-r*7.))+vec3(1.,.82,.5)*exp(-r*r*26.)*1.25,clamp(x*.75+exp(-r*r*16.)*.85+.16,0.,.95)); }
      // golden lines
      float z=ch(r-.79,.0045)+ch(r-.335,.0045)+ch(r-.815,.0016)+ch(r-.978,.0016); float b4=mod(an+.785398,1.5707963); b4=min(b4,1.5707963-b4); z+=ch(b4*r,.0030)*sb; float b12=mod(a-uY+.2618,.5235988)-.2618; float bb=mod(a-uY,.5235988); bb=min(bb,.5235988-bb); z+=ch((.2618-abs(b12))*r,.0018)*km; float b60=mod(a,.1047198)-.0523599; z+=ch(b60*r,.0011)*step(.955,r)*step(r,.978);
      z=min(z,1.); float ya=.75+.5*sin(a*3.+uF*6.283*4.); c=mix(c,vec4(gold*(.9*ya+.35),1.),z);
      float wipeEdge=exp(-abs(uO*1.12*3.14159-abs(a))*26.)*step(uO,.985); c.rgb+=vec3(1.,.75,.35)*wipeEdge*2.; gl_FragColor=vec4(c.rgb,c.a*open); }` }));
  disk.renderOrder = -4; g.add(disk);
  const golden = om(std({ color: 0xffc766, metalness: 1, roughness: .26, envMapIntensity: 1.5 }), 'golden-h', { fb: 'uniform float uO;', f: 'float a=atan(vP.x,vP.y); if(abs(a)>uO*1.12*3.14159) discard; float n=fb3(vP*14.); diffuseColor.rgb=mix(vec3(.72,.42,.11),vec3(1.,.72,.30),n); slR=.8+.5*n;', uniforms: { uO: u.uO } });
  for (const [r, q] of [[1.0, .016], [.79, .008], [.335, .006]]) { const t = new THREE.Mesh(new THREE.TorusGeometry(r, q, 12, 180), golden); g.add(t); }
  // golden ribbons of wind
  const streamers = []; for (let i = 0; i < 5; i++) { const P = [], s = i % 2 ? 1 : -1, b = i * 1.1; for (let j = 0; j <= 40; j++) { const k = j / 40, a = b + k * (1.5 + i * .12) * s, r = 1.06 + .13 * Math.sin(k * 3.14) + i * .018; P.push(new V(Math.cos(a) * r, Math.sin(a) * r * .92, .12 + .3 * Math.sin(k * 3.14 + i))); }
    const m = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(P), 80, .0055, 5), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { ...G, uO: u.uO, uS: { value: i } }, vertexShader: 'varying vec2 vU; void main(){ vU=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'varying vec2 vU; uniform float uF,uO,uS; void main(){ float k=fract(vU.x-uF*(3.+mod(uS,2.))+uS*.27); gl_FragColor=vec4(vec3(1.3,.95,.45)*pow(1.-k,2.5)*smoothstep(0.,.06,vU.x)*smoothstep(1.,.8,vU.x)*smoothstep(.55,1.,uO)*.9,1.); }' })); streamers.push(m); g.add(m); }
  // months
  const monthUniforms = { uE: { value: new Float32Array(12) } }, monthMat = new THREE.ShaderMaterial({ uniforms: { ...G, ...monthUniforms }, vertexShader: `uniform float uE[12]; varying vec3 vN,vP; varying float vE; void main(){ vP=position+float(gl_InstanceID)*3.; vE=uE[gl_InstanceID]; vN=normalize(normalMatrix*mat3(instanceMatrix)*normal); gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.); }`,
    fragmentShader: `${NOISE} varying vec3 vN,vP; varying float vE; void main(){ float d=fb3(vP*3.4)*.7+n3(vP*9.)*.3; if(d<vE*1.05-.03) discard; vec3 N=normalize(vN); float l=clamp(dot(N,normalize(vec3(-.45,.45,.8))),0.,1.); float m=smoothstep(.42,.60,fb3(vP*1.5+4.)); float kr=0.; for(int i=0;i<2;i++){ float y=crack(vP*(3.+float(i)*4.)); kr+=smoothstep(.0,.25,y)*.12; } vec3 c=mix(vec3(1.05,.82,.48),vec3(.55,.38,.20),m)*(.78+kr)*(.16+1.25*l); c+=vec3(1.,.7,.3)*pow(1.-max(N.z,0.),3.)*.35; c+=vec3(2.4,1.3,.4)*smoothstep(.09,.0,d-vE*1.05+.03)*step(.01,vE); gl_FragColor=vec4(c,1.); }` });
  const month = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 32, 24), monthMat, 12); month.frustumCulled = false;
  return { g, u, month, erased: monthUniforms.uE.value, streamers };
}
