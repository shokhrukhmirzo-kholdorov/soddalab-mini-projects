// The drop of water: the port is drawn in a world of its own and the surface of the ball refracts it; once inside, it fills the screen
import * as THREE from 'three';
import { ROOM, OCTAVES, NOISE_T as NOISE } from './base.js';
import { R, CENTER, MY, RP } from './setting.js';

const SHELL_V = /* glsl */`
uniform float uF,uR; uniform vec3 uC; uniform vec4 uT[4]; varying vec3 vW,vN,vD;
float shape(vec3 d){ float a=acos(clamp(-d.y,-1.,1.)), f=6.2831853*uF; float r=1.+.075*exp(-a*a/.012)+.045*exp(-a*a/.06)+.012*exp(-a*a/.4);
  r+=.0045*sin(d.x*3.+d.y*2.+f*9.)+.0035*sin(d.z*4.-d.y*3.+f*13.)+.0025*sin(d.x*7.+d.z*5.-f*17.);
  for(int i=0;i<4;i++){ float q=acos(clamp(dot(d,uT[i].xyz),-1.,1.)); r+=uT[i].w*.022*sin(q*26.-uT[i].w*0.)*exp(-q*q*9.); } return r; }
void main(){ vec3 d=normalize(position); vec3 a=normalize(abs(d.y)>.9?cross(d,vec3(1.,0.,0.)):cross(d,vec3(0.,1.,0.))), b=cross(d,a); float e=.012; vec3 p0=d*shape(d), p1=normalize(d+a*e), p2=normalize(d+b*e); p1*=shape(p1); p2*=shape(p2);
  vec3 n=normalize(cross(p1-p0,p2-p0)); if(dot(n,d)<0.) n=-n; vN=n; vD=d; vW=uC+p0*uR; gl_Position=projectionMatrix*viewMatrix*vec4(vW,1.); }`;
const SHELL_F = /* glsl */`
uniform sampler2D uPort; uniform mat4 uVP; uniform float uF,uR,uNear,uPower; uniform vec3 uC; varying vec3 vW,vN,vD; ${NOISE} ${ROOM}
vec2 screen(vec3 p){ vec4 q=uVP*vec4(p,1.); return q.xy/q.w*.5+.5; }
float caustics(vec2 p, float f){ vec2 q=p; float s=0.; for(int i=0;i<3;i++){ float fi=float(i); q+=vec2(sin(q.y*1.7+f*(2.+fi)+fi),cos(q.x*1.5-f*(3.+fi)))*.55; s+=pow(1.-abs(sin(q.x+q.y*.6+fi)*cos(q.y-q.x*.4)),7.); q=q*1.55+3.1; } return s/3.; }
void main(){ vec3 V=normalize(cameraPosition-vW), N=normalize(vN); float f=6.2831853*uF; vec3 d=normalize(vD);
  float e0=1.-abs(dot(N,V)); vec3 g=vec3(n3(d*3.2+vec3(0.,sin(f)*.4,0.)),n3(d*3.2+vec3(9.,0.,cos(f)*.4)),n3(d*3.2+5.))-.5, g2=vec3(n3(d*vec3(9.,16.,9.)),n3(d*vec3(9.,16.,9.)+7.),n3(d*9.+3.))-.5;
  vec3 M=normalize(N+g*(.10+.50*e0*e0)+g2*(.02+.30*e0*e0)); float c=max(dot(N,V),0.), e=1.-c;
  vec2 u=screen(vW), u0=screen(uC); float curve=.015+.10*e*e+.62*pow(e,5.); vec2 uv=mix(u,u0,curve)+(M.xy-N.xy)*vec2(.03,-.03)*(.3+2.*e*e); vec3 port=texture2D(uPort,uv).rgb;
  // volume under the water: when the front surface is below the water line
  float yc=(vW.y-uC.y)/uR, az=atan(d.x,d.z), y0=${(-MY / RP).toFixed(4)}+.010*sin(az*9.+f*8.)+.007*sin(az*17.-f*11.)+.012*n3(vec3(az*4.,sin(f),2.)); float footer=smoothstep(y0+.004,y0-.012,yc);
  vec3 rd=refract(-V,normalize(mix(N,M,.4)),.80); vec3 p=(vW-uC)/uR; float L=max(.02,-2.*dot(p,rd)); vec3 q=p+rd*L; float deep=clamp((y0-yc)/.75,0.,1.);
  vec3 water=mix(vec3(.012,.120,.130),vec3(.002,.026,.036),smoothstep(0.,.75,deep+.18*(1.-L*.5))); float ray=smoothstep(-.9,.5,dot(d,normalize(vec3(-.62,.2,.7))));
  float k1=caustics(q.xz*3.1+q.y*1.3,f*2.), k2=caustics(p.xy*vec2(4.6,6.)+2.,f*3.); water+=vec3(.06,.27,.26)*k1*(.30+.7*ray)*(1.-.55*deep); water+=vec3(.20,.55,.53)*k2*.34*exp(-deep*4.)*(.35+ray);
  float fiber=fb3(vec3(p.x*3.+sin(f)*.2,p.y*9.,p.z*3.)); water*=.62+.8*fiber; water+=port*.10*smoothstep(.25,.0,deep);
  // bubbles
  for(int i=0;i<2;i++){ float z=i==0?15.:27.; vec2 b=vec2(az*z*.55,p.y*z); b.y-=uF*(i==0?6.:9.); vec2 id=mod(floor(b),vec2(200.,i==0?6.:9.)); vec2 o=vec2(h12(id+3.1),h12(id+8.7))*.6+.2; float ra=.05+.16*h12(id+1.3), t=length(fract(b)-o); if(h12(id+5.5)>.80) water+=vec3(.55,.85,.85)*(smoothstep(ra,ra*.75,t)*smoothstep(ra*.35,ra*.95,t)*.8+smoothstep(.05,.0,length(fract(b)-o+vec2(ra*.35,-ra*.35)))*1.6)*smoothstep(.02,.12,deep); }
  float shine=step(.985,h12(floor(vec2(az*110.,p.y*150.))))*pow(k2,2.); water+=shine*vec3(1.4,1.8,1.7)*ray;
  footer*=uNear; vec3 col=mix(port,water,footer); float me=smoothstep(.016,.0,abs(yc-y0+.004)); col+=vec3(.30,.52,.52)*me*(.35+.65*ray)*uNear;
  // thick edge of water: the room is seen refracted, two layers of shine
  vec3 bk=refract(-V,M,.72); vec3 xo=room(bk)*.55+vec3(.010,.055,.060); float rim=smoothstep(.62,.97,e); col=mix(col,xo+col*.25,rim*.72);
  float F=.022+.978*pow(e,4.6); vec3 ak=room(reflect(-V,M)); col=mix(col,ak*1.25,min(F,.92)*.85); col+=room(reflect(-V,N))*.030;
  vec3 ic=normalize(mix(-q,-q+g*.6,.8)); col+=room(reflect(rd,ic))*.16*smoothstep(.25,.85,e)*(.4+.6*(1.-footer));
  float chz=pow(max(0.,sin(e*34.+fb3(d*4.)*9.)),14.)*smoothstep(.5,.75,e)*smoothstep(1.,.9,e); col+=vec3(.45,.78,.80)*chz*.55*(.35+ray);
  col+=vec3(.55,.85,.88)*pow(e,9.)*.22;
  col=mix(col,min(col,vec3(.95)),smoothstep(.80,.93,e))*(1.-.6*smoothstep(.90,.99,e));   // no overly bright point is left at the very edge
  gl_FragColor=vec4(col*uPower,smoothstep(0.,1.,c/max(fwidth(c)*2.,1e-4))); }`;

export function buildDrop({ scene, Q }) {
  const rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: Q.ms });
  rt.depthTexture = new THREE.DepthTexture(4, 4, THREE.FloatType);
  const C = new THREE.Vector3(...CENTER), VP = new THREE.Matrix4(), cam = new THREE.PerspectiveCamera(),
    U = { uOctaves: OCTAVES, uPort: { value: rt.texture }, uVP: { value: VP }, uF: { value: 0 }, uR: { value: R }, uC: { value: C }, uNear: { value: 1 }, uPower: { value: 1 }, uT: { value: Array.from({ length: 4 }, () => new THREE.Vector4(0, 1, 0, 0)) } };
  const shell = new THREE.Mesh(new THREE.IcosahedronGeometry(1, Q.low ? 40 : 60), new THREE.ShaderMaterial({ vertexShader: SHELL_V, fragmentShader: SHELL_F, uniforms: U, toneMapped: false, transparent: true, depthWrite: true }));
  shell.frustumCulled = false; shell.renderOrder = 1;
  scene.add(shell);

  const detail = new THREE.BufferGeometry();
  detail.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
  detail.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 2, 0, 0, 2], 2));
  const VERTEX_CODE = 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }',
    filmU = { uZ: { value: rt.depthTexture }, uNF: { value: new THREE.Vector4(1, 1000, .1, 200) }, uZk: { value: .05 }, uFk: { value: 3 }, uAsp: { value: 1 }, uRing: { value: 0 }, uHole: { value: 2 }, uShake: { value: 0 }, uSoft: { value: 1 } };
  const screen = new THREE.Mesh(detail, new THREE.ShaderMaterial({ vertexShader: VERTEX_CODE, uniforms: { ...U, ...filmU }, depthTest: true, depthWrite: true, depthFunc: THREE.AlwaysDepth, toneMapped: false, fragmentShader: `
    uniform sampler2D uPort; uniform highp sampler2D uZ; uniform vec4 uNF; uniform float uZk,uFk,uShake,uF,uSoft; varying vec2 vUv; ${NOISE}
    void main(){ vec2 u=vUv; if(uShake>.001){ vec2 g=vec2(n3(vec3(u*5.,uF*60.)),n3(vec3(u*5.+9.,uF*60.)))-.5; u=clamp(u+g*uShake*.10,.001,.999); }
     gl_FragColor=vec4(texture2D(uPort,u).rgb,1.); float d=texture2D(uZ,u).x, z=uNF.x*uNF.y/(uNF.y-(uNF.y-uNF.x)*d)*uZk; float x=z/uFk-1., b=smoothstep(.10,.34,abs(x)); x*=b; z=uFk*(1.+mix(clamp(x,-.04,.05),x,uSoft)); z=clamp(z,uNF.z*1.01,uNF.w*.99); gl_FragDepth=(uNF.w*(z-uNF.z))/(z*(uNF.w-uNF.z)); }` }));
  screen.frustumCulled = false; screen.renderOrder = -50; screen.visible = false; scene.add(screen);
  // film of water: a wall of water turning around the opening
  const ring = new THREE.Mesh(detail, new THREE.ShaderMaterial({ vertexShader: VERTEX_CODE, uniforms: { ...U, ...filmU }, transparent: true, depthTest: false, depthWrite: false, toneMapped: false, fragmentShader: `
    uniform sampler2D uPort; uniform float uAsp,uRing,uHole,uF; varying vec2 vUv; ${NOISE} ${ROOM}
    float score(vec2 p, float f){ float r=length(p), a=atan(p.y,p.x)+.55/(r+.35)-f*.22; vec2 h=vec2(cos(a),sin(a)); float s=fb3(vec3(h*2.1,r*5.5-f*.5)); s+=.45*fb3(vec3(h*5.5,r*15.-f*.8+3.)); s+=.12*n3(vec3(h*18.,r*42.-f*1.4)); return s; }
    void main(){ vec2 as=uAsp>1.?vec2(uAsp,1.):vec2(1.,1./uAsp); vec2 p=(vUv-.5)*2.*as, w=p/mix(vec2(1.),as,.82); float f=uF*62.8318, r=length(w);
      float n=score(w,f), qo=uHole+(n-.75)*.34+.05*sin(atan(w.y,w.x)*5.+f*.3); float m=smoothstep(qo-.012,qo+.022,r); if(m*uRing<.003) discard;
      float e=.012; vec2 g=vec2(score(w+vec2(e,0.),f)-n,score(w+vec2(0.,e),f)-n)/e; float lab=smoothstep(qo+.17,qo,r); vec2 ra=w/max(r,.01); vec3 N=normalize(vec3(-g*.30-ra*lab*1.25,1.));
      vec3 V=normalize(vec3(-p*.35,1.)); vec3 re=reflect(-V,N); float F=.05+.95*pow(1.-max(dot(N,V),0.),3.2);
      vec3 sin1=texture2D(uPort,clamp(vUv+N.xy*vec2(.20/uAsp,.20)*(.4+lab),.002,.998)).rgb; float thick=smoothstep(qo,qo+.75,r);
      vec3 c=mix(vec3(.030,.250,.270),vec3(.004,.048,.062),thick); c*=.55+1.0*n; c=mix(c,sin1*vec3(.50,.86,.88)+c*.35,.62*(1.-thick)); c+=room(normalize(vec3(re.xy,re.z)))*F*.55+vec3(.35,.62,.66)*pow(max(dot(N,normalize(vec3(-.5,.65,.55))),0.),26.)*.9;
      float ko=n3(vec3(w*17.+g*.6,f*.2))*.6+n3(vec3(w*41.,f*.3))*.4, many=smoothstep(.60,.82,ko+.22*smoothstep(1.0,1.45,n)+.12*lab); c=mix(c,vec3(.80,.95,.98),many*.55*(.35+.65*smoothstep(.95,1.3,n)+.3*lab));
      c+=vec3(.5,.8,.82)*smoothstep(.030,.0,abs(r-qo-.012))*.7; gl_FragColor=vec4(c,m*uRing); }` }));
  ring.frustumCulled = false; ring.renderOrder = 60; ring.visible = false; scene.add(ring);

  const _a = new THREE.Vector3(), _b = new THREE.Vector3(), mm = new THREE.Matrix4(),
    qy = new THREE.Quaternion(), YQ = new THREE.Vector3(0, 1, 0), k = RP / R;
  let W = 4, H = 4;
  return { shell, screen, ring, U, filmU, rt, cam, C,
    resize(w, h) { W = w; H = h; rt.setSize(w, h); filmU.uAsp.value = w / h; },
    setSamples(ms) { if (rt.samples !== ms) { rt.dispose(); rt.samples = ms; } },
    // desk -> port: turned by yaw
    toPort(v, yaw, out = v) { return out.copy(v).sub(C).multiplyScalar(k).applyAxisAngle(YQ, -yaw).add(_a.set(0, MY, 0)); },
    toDesk(v, yaw, out = v) { return out.copy(v).sub(_a.set(0, MY, 0)).applyAxisAngle(YQ, yaw).multiplyScalar(1 / k).add(C); },
    cameraMatch(base, yaw, near, far, lens = 1) {
      base.updateMatrixWorld();
      this.toPort(base.position, yaw, cam.position);
      cam.quaternion.copy(base.quaternion).premultiply(qy.setFromAxisAngle(YQ, -yaw));
      cam.fov = base.fov;
      cam.aspect = base.aspect;
      cam.zoom = base.zoom;
      cam.near = near;
      cam.far = far;
      cam.view = base.view ? { ...base.view } : null;
      cam.updateProjectionMatrix();
      cam.updateMatrixWorld();
      if (lens > 1.001) {   // the drop magnifies like a lens: its center is next to the water line
        _b.set(0, MY * .55, 0).project(cam);
        const e = cam.projectionMatrix.elements;
        for (let i = 0; i < 4; i++) {
          e[i * 4] = lens * e[i * 4] + (1 - lens) * _b.x * e[i * 4 + 3];
          e[i * 4 + 1] = lens * e[i * 4 + 1] + (1 - lens) * _b.y * e[i * 4 + 3];
        }
        cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
      }
      VP.multiplyMatrices(base.projectionMatrix, base.matrixWorldInverse); filmU.uNF.value.set(near, far, base.near, base.far);
    },
    // only the rectangle where the ball is visible is drawn
    border(base, innermost) {
      if (innermost) { rt.scissorTest = false; return; } const d = base.position.distanceTo(C), q = _b.copy(C).applyMatrix4(base.matrixWorldInverse), z = -q.z, r2 = R * 1.12 * d / Math.sqrt(Math.max(.05, d * d - R * R * 1.25)), p = base.projectionMatrix.elements;
      const cx = (p[0] * q.x + p[8] * q.z) / z, cy = (p[5] * q.y + p[9] * q.z) / z,
        rx = p[0] * r2 / z, ry = p[5] * r2 / z, x0 = Math.max(0, Math.floor((cx - rx + 1) / 2 * W)),
        x1 = Math.min(W, Math.ceil((cx + rx + 1) / 2 * W)), y0 = Math.max(0, Math.floor((cy - ry + 1) / 2 * H)),
        y1 = Math.min(H, Math.ceil((cy + ry + 1) / 2 * H));
      rt.scissorTest = true; rt.scissor.set(x0, y0, Math.max(1, x1 - x0), Math.max(1, y1 - y0));
    } };
}
