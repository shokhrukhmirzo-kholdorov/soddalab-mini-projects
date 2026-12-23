// Glass globe of the Earth: two halves, thick polished glass, frosted continents, facets. The reflection of the sky is computed in the shader
import * as THREE from 'three';
import { mulberry32, NOISE } from '../shared/utils.js';
import { SKY } from './sky.js';
import { groundCanvas } from './continents.js';

export const R = 2;
const VS = `varying vec3 vO; varying vec3 vW; varying vec3 vNw; void main(){ vO=normal; vNw=normalize(mat3(modelMatrix)*normal); vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`;
const FS = (old) => `varying vec3 vO; varying vec3 vW; varying vec3 vNw; uniform sampler2D tX; uniform mat3 uY; uniform float uInside,uRay,uPhase; uniform mat3 uG; ${SKY} ${NOISE}
  void main(){
    vec3 o=normalize(vO), V=normalize(cameraPosition-vW), n=normalize(vNw)*${old ? '1.' : '-1.'};
    // polished facets: 24 x 12 flat pieces, each bends the reflection in its own way
    vec2 g=vec2(atan(o.x,o.z)/6.2831853*24.,acos(clamp(o.y,-1.,1.))/3.1415927*12.); vec2 gi=floor(g)+.5, gf=abs(fract(g)-.5);
    float la=gi.x/24.*6.2831853, fi=gi.y/12.*3.1415927; vec3 bm=vec3(sin(fi)*sin(la),cos(fi),sin(fi)*cos(la)); vec3 nb=normalize(uG*bm)*${old ? '1.' : '-1.'}; vec3 nq=normalize(mix(n,nb,.62));
    float seam=smoothstep(.455,.497,max(gf.x*clamp(sin(fi)*1.2,.3,1.),gf.y));
    float ko=abs(dot(n,V)), kq=abs(dot(nq,V)), fr=pow(1.-ko,2.6), fq=pow(1.-kq,3.);
    vec3 r=reflect(-V,nq), ak=skyTint(r);
    // reflection of studio windows: upright bright bands
    float ta=smoothstep(.80,.93,dot(r,normalize(vec3(-.62,.62,.52))))+.55*smoothstep(.93,.97,dot(r,normalize(vec3(.72,.35,.62))));
    // continent
    vec3 y=uY*o; vec2 uv=vec2(atan(y.x,y.z)/6.2831853+.5,.5+asin(clamp(y.y,-1.,1.))/3.1415927); vec3 x=texture2D(tX,uv).rgb; x*=smoothstep(.992,.97,abs(y.y));
    float build=smoothstep(.35,.65,x.r), edge=x.g, inside=x.b*build; float yo=fb3(o*13.), wanted=n3(o*46.);
    vec3 label=skyTint(normalize(n+vec3(0.,.35,0.)))*.75+uQr*.25; float day=smoothstep(.15,.7,dot(label,vec3(.33)));
    vec3 soft=(label+.10)*(.42+.55*yo+.16*wanted)+vec3(.05,.055,.07); soft=mix(soft,vec3(.52,.62,.76)*(.62+.55*yo),day);
    // fine crack lines and knots glitter inside the continents
    float tu=crack(o*7.); soft+=(label+.15)*.55*smoothstep(.035,.0,tu)+vec3(1.,.72,.36)*.8*pow(wanted,9.)*3.*(.6+.4*sin(uPhase*3.+yo*30.));
    float a=.035+.52*fr+.10*fq+.10*seam; vec3 c=ak*(.05+.95*fq)+vec3(1.)*ta*(.16+.5*fq)*(label+.25)+ak*seam*.22;
    float qa=build*(.40+.22*yo)*(1.-.72*day*(1.-fr)); c=mix(c,soft+ak*fq*.6,qa); a=mix(a,.52+.3*fr,qa);   // by day the continents get thinner, so the cities inside can be seen
    float qi=smoothstep(.25,.8,edge)*smoothstep(.985,.95,abs(y.y)); c+=(label*1.1+vec3(.30,.33,.38))*qi*.62; a=max(a,qi*.62);
    a+=day*(1.-build)*(.02+.34*fr); c+=vec3(.03,.10,.20)*day*(1.-build)*(.3+fr);   // by day the edges of the glass get thicker and bluish
    // a warm glow from the mechanism inside
    c+=vec3(1.,.56,.18)*uRay*(.05+.35*fq*fq+.10*seam*fr+.05*qa);
    ${old ? '' : 'c*=.55; a*=.62;'}
    gl_FragColor=vec4(c*uInside,a*uInside); }`;

export function buildGlobe({ Q, gold, skyU }) {
  const G = new THREE.Group(), cv = groundCanvas(Q.low ? 1536 : 2048, mulberry32(41)), t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.NoColorSpace; t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; t.wrapS = THREE.RepeatWrapping;
  // turn of the map: Africa and Asia are at the front
  const u = { ...skyU, tX: { value: t }, uY: { value: new THREE.Matrix3() }, uG: { value: new THREE.Matrix3() }, uInside: { value: 1 }, uRay: { value: 0 }, uPhase: { value: 0 } };
  const mat = (side, old) => new THREE.ShaderMaterial({ side, uniforms: u, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, vertexShader: VS, fragmentShader: FS(old) });
  const mo = mat(THREE.FrontSide, true), mi = mat(THREE.BackSide, false), n = Q.low ? 64 : 96;
  const half = [0, 1].map((k) => {
    const g = new THREE.SphereGeometry(R, n, n / 4, 0, Math.PI * 2, k * Math.PI / 2, Math.PI / 2), q = new THREE.Group();
    const a = new THREE.Mesh(g, mi), b = new THREE.Mesh(g, mo);
    a.renderOrder = 1; b.renderOrder = 4;
    // rim of the cut and arcs of the meridians
    const arc = new THREE.Mesh(new THREE.TorusGeometry(R * 1.002, .022, 8, 120).rotateX(Math.PI / 2), gold);
    arc.position.y = k ? -.02 : .02;
    q.add(a, b, arc); G.add(q);
    return q;
  });
  const e = new THREE.Euler(), m4 = new THREE.Matrix4();
  return { G, u, half, canvas: cv, update({ isOpen, yaw, ray, f }) {
    half[0].position.y = isOpen; half[1].position.y = -isOpen * .85;
    u.uY.value.setFromMatrix4(m4.makeRotationFromEuler(e.set(.42, yaw, 0, 'YXZ')));
    G.updateWorldMatrix(true, false); u.uG.value.setFromMatrix4(G.matrixWorld);
    u.uRay.value = ray; u.uPhase.value = f * Math.PI * 2;
  } };
}
