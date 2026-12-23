// Message capsule: three glass shells (a dome and two petals), inner ribs, a glowing base
import * as THREE from 'three';
import { NOISE, mulberry32, ease } from '../shared/utils.js';
import { Assembly, lathe, box, cylinder, place } from './parts.js';
import { KIND } from './materials.js';

export const RK = .30;
const VS = 'varying vec3 vP; varying vec3 vN; varying vec3 vE; void main(){ vP=position; vec4 m=modelViewMatrix*vec4(position,1.); vN=normalize(normalMatrix*normal); vE=normalize(-m.xyz); gl_Position=projectionMatrix*m; }';
const FS = `varying vec3 vP; varying vec3 vN; varying vec3 vE; uniform vec3 uR; uniform float uK,uT,uO,uInside,uRead; ${NOISE}
void main(){ vec3 n=normalize(vN)*(uInside>.5?-1.:1.); float f=max(1.-abs(dot(n,normalize(vE))),0.); vec3 p=vP/${RK.toFixed(2)};
 float w=fb3(p*2.2+vec3(0.,0.,uT)); float y1=crack(p*2.1+w*.9), y2=crack(p*4.6-w*.7);
 float q1=smoothstep(.30,.66,fb3(p*1.7+9.)), q2=smoothstep(.42,.7,fb3(p*2.6+3.));
 float veins=exp(-y1*46.)*(.25+.95*q1)+exp(-y2*44.)*.55*q2+exp(-y1*9.)*.16*q1;
 float pulse=.75+.25*sin(uT*3.+p.y*3.); float rim=pow(f,2.4);
 vec3 paleTone=mix(uR,vec3(1.),.42); vec3 c=uR*(.15+.75*w*w)+uR*rim*1.35+paleTone*pow(f,6.)*1.0;
 c+=mix(uR,paleTone,.75)*veins*1.5*pulse*mix(1.,.18,uRead);
 vec3 h=normalize(vec3(-.45,.7,.55)); float s=pow(max(dot(reflect(-normalize(vE),n),h),0.),60.);
 c+=vec3(1.,.97,.95)*s*1.5;
 float qir=max(smoothstep(.030,.012,abs(p.y-.4695)),smoothstep(.026,.008,abs(p.x))*step(p.y,.46));
 c=mix(c,uR*.10,qir*.75);
 c*=uK*mix(1.,.42,uRead); if(uInside>.5) c*=.55; float a=mix(.93,.62+.38*rim,uO); gl_FragColor=vec4(c,a); }`;

const T0 = 1.0817;   // edge of the dome: cos = .4695
function shellGeo(t0, t1, p0, p1, r = RK) { return new THREE.SphereGeometry(r, 56, 36, p0, p1, t0, t1 - t0); }

let UM = null;
function common() {
  if (UM) return UM; const PI = Math.PI;
  // ribs: the mechanics inside the dome and the petals
  const Yg = new Assembly(), r = mulberry32(5), RG = RK * Math.sin(T0) - .012, yg = RK * Math.cos(T0);
  Yg.add(
    'black',
      lathe([[RG - .022, yg - .004], [RG, yg - .004], [RG - .004, yg + .022], [RG - .024, yg + .018]], 0, PI * 2, 56)
  );
  for (let i = 0; i < 14; i++) {
    const a = i / 14 * PI * 2;
    Yg.add(
      'black', box(.030, .020, .05 + r() * .03, .004),
        place(Math.cos(a) * (RG - .03), yg + .022, Math.sin(a) * (RG - .03), 0, -a, 0), [1, 1, 1.1]
    );
    if (i % 2) Yg.add(
      'ray', box(.006, .008, .03), place(Math.cos(a) * (RG - .046), yg + .020, Math.sin(a) * (RG - .046), 0, -a, 0),
        [KIND.port, .8, r()]
    );
  }
  const petal = (s) => {   // s: +1 right, -1 left
    const Y = new Assembly();
    const b0 = s > 0 ? -PI / 2 : PI / 2;
    Y.add(
      'black',
        lathe(
          [[RG - .030, yg - .030], [RG - .002, yg - .030], [RG + .002, yg - .006], [RG - .026, yg - .006]], b0 + .02,
            b0 + PI - .02, 36
        ),
        null, [1, 1, 1.1]
    );
    for (let i = 0; i < 9; i++) {
      const a = b0 + .28 + i * .323, q = RG - .034;
      Y.add(
        'black', box(.030, .05 + r() * .03, .06, .005), place(Math.cos(a) * q, yg - .042, Math.sin(a) * q, 0, -a, 0),
          [1.1, 1.1, 1.2]
      );
      if (i % 3 === 1) Y.add(
        'ray', box(.005, .008, .034), place(Math.cos(a) * (q - .017), yg - .034, Math.sin(a) * (q - .017), 0, -a, 0),
          [KIND.port, .8, r()]
      );
    }
    for (let i = 0; i < 7; i++) {
      const b = 1.35 + i * .2, q = RK - .045;
      Y.add(
        'black', box(.022, .055, .05 - i * .003, .005),
          place(Math.sin(b) * q * s, Math.cos(b) * q, 0, 0, 0, s * (b - PI / 2) * -1), [1.1, 1.1, 1.2]
      );
    }
    return Y;
  };
  const Yt = new Assembly();
  Yt.add('black', cylinder(.10, .135, .05, 40), place(0, -.222, 0), [.8, .8, .9]);
  Yt.add('metal', cylinder(.140, .140, .016, 48), place(0, -.192, 0), [.7, .7, .8]);
  for (let i = 0; i < 12; i++) {
    const a = i / 12 * PI * 2;
    Yt.add(
      'black', box(.03, .034, .036, .005), place(Math.cos(a) * .128, -.22, Math.sin(a) * .128, 0, -a, 0), [1.2, 1.2, 1.3]
    );
  }
  UM = {
    Yg, YL: petal(-1), YR: petal(1), Yt, dome: shellGeo(0, T0, 0, PI * 2), or: shellGeo(T0, PI, PI / 2, PI),
    left: shellGeo(T0, PI, -PI / 2, PI), disk: new THREE.CircleGeometry(.118, 40).rotateX(-PI / 2), q: {}
  };
  return UM;
}
const cloneMesh = (title, Y, mat) => { UM.q[title] ??= Y.meshes(mat, { ray: false }); return UM.q[title].clone(); };

export function buildCapsule({ mat, color }) {
  const U = common(), G = new THREE.Group(),
    u = {
      uR: { value: new THREE.Color(color) }, uK: { value: 1 }, uT: { value: 0 }, uO: { value: 0 }, uRead: { value: 0 }
    };
  const M = (inside) => new THREE.ShaderMaterial(
    {
      uniforms: { ...u, uInside: { value: inside } }, vertexShader: VS, fragmentShader: FS, transparent: true,
      side: inside ? THREE.BackSide : THREE.FrontSide, depthWrite: !inside
    }
  );
  const mi = M(1), mo = M(0),
    part = (g, mex) => {
      const q = new THREE.Group(), a = new THREE.Mesh(g, mi), b = new THREE.Mesh(g, mo);
      a.renderOrder = 6;
      b.renderOrder = 9;
      a.frustumCulled = b.frustumCulled = false;
      q.add(a, b);
      if (mex) { mex.traverse((o) => { o.renderOrder = 5; }); q.add(mex); q.mex = mex; } G.add(q);
      return q;
    };
  const dome = part(U.dome, cloneMesh('g', U.Yg, mat)), left = part(U.left, cloneMesh('l', U.YL, mat)),
    right = part(U.or, cloneMesh('r', U.YR, mat)), tag = cloneMesh('t', U.Yt, mat);
  G.add(tag);
  const disk = new THREE.Mesh(
    U.disk,
      new THREE.ShaderMaterial(
        {
          uniforms: u, vertexShader: VS,
          fragmentShader: 'varying vec3 vP; uniform vec3 uR; uniform float uT,uO; void main(){ float r=length(vP.xz)/.118; float h=smoothstep(.10,.0,abs(fract(r*3.-uT*.5)-.5)-.2)*.5+smoothstep(.12,.0,abs(r-.86)); gl_FragColor=vec4(mix(uR,vec3(1.),.35)*(h*1.6+.5*(1.-r))*uO,1.); }'
        }
      )
  );
  disk.position.y = -.1835;
  G.add(disk);
  // soft halo: always faces the viewer
  const halo = new THREE.Mesh(
    new THREE.PlaneGeometry(2, 2),
      new THREE.ShaderMaterial(
        {
          uniforms: u, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
          vertexShader: 'varying vec2 vU; void main(){ vU=position.xy; vec4 p=modelViewMatrix*vec4(0.,0.,0.,1.); p.xy+=position.xy*length(modelMatrix[0].xyz)*.92; gl_Position=projectionMatrix*p; }',
          fragmentShader: 'varying vec2 vU; uniform vec3 uR; uniform float uK,uO,uRead; void main(){ float l=length(vU); gl_FragColor=vec4(uR*exp(-l*l*7.)*smoothstep(1.,.6,l)*.62*uK*(1.-uO)*(1.-.75*uRead),1.); }'
        }
      )
  );
  halo.frustumCulled = false;
  halo.renderOrder = 3;
  G.add(halo);
  const HX = -.10, HY = -.235;
  return {
    G, u,
    // o: opening 0..1, clock: living wave
    update(o, ray, read, phase) {
      const a = ease(0, .45, o), b = ease(.18, .85, o);
      u.uO.value = o;
      u.uK.value = ray;
      u.uRead.value = read;
      u.uT.value = Math.sin(phase) * 1.4;
      dome.position.y = .40 * a; dome.rotation.x = -.16 * b;
      for (const [q, s] of [[left, -1], [right, 1]]) {
        const w = .74 * b, hx = -HX * s, c = Math.cos(w), si = Math.sin(w) * s;
        q.rotation.z = -w * s;
        q.position.set(hx - (hx * c + HY * si) + s * .10 * b, HY - (HY * c - hx * si) - .10 * b, 0);
      }
      tag.position.y = -.10 * b;
      disk.position.y = -.1835 - .10 * b;
      const k = 1 + .32 * b;
      tag.scale.set(k, 1, k);
      disk.scale.set(k, 1, k);
      disk.visible = o > .01;
      halo.visible = o < .99;
      for (const q of [dome, left, right]) q.mex.visible = o > .01; tag.visible = o > .01;
    },
  };
}
