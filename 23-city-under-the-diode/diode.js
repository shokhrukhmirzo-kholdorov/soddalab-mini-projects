// Green diode: an epoxy dome, the cup and crystal inside it, the legs and the beams of light
import * as THREE from 'three';
import { ease } from '../shared/utils.js';
import { glow } from '../shared/props.js';
import { radiantMat, U, DIODE } from './materials.js';
import { merge, prism, roundedBox } from './shapes.js';

export const BASE_Y = 7, DOME_R = 2.5, DOME_H = 8.4;   // base, radius and height of the dome (mm)
const V2 = (a) => a.map((p) => new THREE.Vector2(...p));

function domeProfile(q = 0) {
  const o = [];
  if (!q) o.push([0, 0], [2.86, 0], [2.95, .1], [2.95, .82], [2.86, .95], [2.6, .98], [DOME_R, 1.1]);
  else o.push([DOME_R - q, .3]);
  const R = DOME_R - q, y = DOME_H - DOME_R;
  o.push([R, 2.4], [R, 4]);
  for (let i = 0; i <= 14; i++) {
    const a = i / 14 * Math.PI / 2;
    o.push([Math.max(.0001, Math.cos(a) * R), y + Math.sin(a) * R]);
  }
  return V2(o);
}

export function buildDiode(Q) {
  const G = new THREE.Group(), segments = Q.low ? 40 : 64;
  G.position.copy(DIODE);
  // dome: front and back wall apart, bright edges (Fresnel)
  const code = `
    vec3 V=normalize(vViewPosition); float nv=abs(dot(normalize(normal),V)), fr=pow(1.-nv,2.2), y=vP.y;
    float inner=exp(-pow((y-4.7)/1.7,2.)), item=smoothstep(.80,.93,n3(vP*7.5))*.5+smoothstep(.88,.97,n3(vP*15.+4.));
    float g=.04+.20*uLight+.20*uLight*uLight; float ring=1.-smoothstep(.9,1.15,y);
    slE+=vec3(.0,.74,.12)*g*(.10+.95*fr+inner*.42*nv+item*.30+ring*.42)+vec3(.20,1.,.42)*pow(fr,2.6)*g*1.2;`;
  const mat = (side, alpha) => radiantMat(new THREE.MeshPhysicalMaterial({
    color: 0x03561f, roughness: .07, clearcoat: 1, clearcoatRoughness: .03, transparent: true, opacity: alpha, side, depthWrite: side === THREE.FrontSide, envMapIntensity: 1.3
  }), 'dome' + alpha, 'float a=n3(vP*3.); diffuseColor.rgb*=.8+.3*a; slH=a*.004; diffuseColor.a=mix(diffuseColor.a,.92,1.-smoothstep(.85,1.3,vP.y));', code);
  const geo = new THREE.LatheGeometry(domeProfile(), segments), back = new THREE.Mesh(geo, mat(THREE.BackSide, .62)), front = new THREE.Mesh(geo, mat(THREE.FrontSide, .42));
  back.position.y = front.position.y = BASE_Y;
  back.renderOrder = 1;
  front.renderOrder = 3;
  front.castShadow = true;
  // cup: two wedges like an hourglass, with the crystal on top
  const inner = radiantMat(new THREE.MeshStandardMaterial({ color: 0xbfe8c6, metalness: .85, roughness: .32 }), 'cup', 'float a=n3(vP*8.); diffuseColor.rgb*=.75+.3*a; slH=a*.01;',
    'slE+=vec3(.12,1.,.34)*uLight*(.16+1.15*exp(-pow((vP.y-11.9)/1.3,2.)));');
  const wedge = (w0, w1, y0, y1, x, d) => {
    const s = new THREE.Shape();
    s.moveTo(x - w0 / 2, y0); s.lineTo(x + w0 / 2, y0); s.lineTo(x + w1 / 2, y1); s.lineTo(x - w1 / 2, y1); s.closePath();
    const g = new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: true, bevelSize: .06, bevelThickness: .06, bevelSegments: 1 });
    g.translate(0, 0, -d / 2);
    return g;
  };
  const cupShape = merge([wedge(1.7, .55, 8.1, 10.1, -.72, .5), wedge(.55, 1.5, 10.1, 11.7, -.72, .9), wedge(1.25, .42, 8.1, 10.3, 1.02, .5), wedge(.42, 1.15, 10.3, 11.6, 1.02, .5)]);
  const cup = new THREE.Mesh(cupShape, inner), crystal = new THREE.Mesh(new THREE.BoxGeometry(.72, .3, .6), new THREE.MeshBasicMaterial({ color: 0xffffff }));
  crystal.position.set(-.62, 11.86, 0);
  const wire = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[-.6, 12, 0], [-.1, 12.75, .05], [.6, 12.5, .05], [1, 11.62, 0]].map((p) => new THREE.Vector3(...p))), 20, .035, 6),
    new THREE.MeshStandardMaterial({ color: 0xffe0a0, metalness: 1, roughness: .3 }));
  // legs and solder
  const legMetal = radiantMat(new THREE.MeshStandardMaterial({ color: 0xd9dadb, metalness: 1, roughness: .24 }), 'leg',
    'float a=fb3(vP*vec3(5.,.7,5.)), b=n3(vP*vec3(30.,2.,30.)); diffuseColor.rgb*=.7+.35*a+.1*b; slH=b*.006; slR=.7+.8*a;', 'slE+=GREEN*uLight*.16*smoothstep(3.,7.4,vP.y);');
  const column = [-1.27, 1.27].flatMap((x) => {
    const a = prism(roundedBox(.52, .52, .08, 1), [[0, -1.7], [0, 8.4]]), k = new THREE.LatheGeometry(V2([[1.12, 0], [1.06, .1], [.78, .24], [.52, .5], [.38, .95], [.3, 1.35], [.1, 1.4]]), 26);
    return [a.translate(x, 0, 0), k.translate(x, 0, 0)];
  });
  const legs = new THREE.Mesh(merge(column), legMetal);
  legs.castShadow = true;
  const core = glow(0x7dffa0, 5.2, 1), halo = glow(0x08ff60, 22, 1), lamp = new THREE.PointLight(0x12ff62, 1, 0, 2);
  core.renderOrder = halo.renderOrder = 2;
  core.position.set(-.3, 11.95, 0);
  halo.position.y = 12;
  lamp.position.set(0, 12.4, 0);
  // light rays: always in a plane that faces the camera, turning slowly with L
  const lightMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: { ...U, uK: { value: 0 } },
    vertexShader: 'varying vec2 q; void main(){ q=uv*2.-1.; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `varying vec2 q; uniform float uK,uL;
      float h(float n){ return fract(sin(n*91.7)*4375.5); } float n1(float x,float m){ float i=floor(x),f=fract(x); f=f*f*(3.-2.*f); return mix(h(mod(i,m)),h(mod(i+1.,m)),f); }
      void main(){ float r=length(q), a=atan(q.y,q.x)/6.2831853+.5; if(r>1.) discard;
       float s=n1(a*14.+uL*.10,14.)*.6+n1(a*31.-uL*.16+40.,31.)*.4; s=smoothstep(.50,.94,s); float side=.25+.75*pow(abs(q.x)/max(r,.001),1.2);
       float f=pow(max(1.-r,.0001),1.7)*smoothstep(.03,.16,r); gl_FragColor=vec4(vec3(.0,1.,.27)*s*side*f*uK,1.); }`,
  });
  const ray = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), lightMat);
  ray.position.y = 12.2;
  ray.renderOrder = 0;
  // lighthouse beam: two opposite cones
  const kMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: { uK: { value: 0 } },
    vertexShader: 'varying float d; varying vec3 n,w; void main(){ d=uv.y; vec4 m=modelViewMatrix*vec4(position,1.); w=normalize(-m.xyz); n=normalize(normalMatrix*normal); gl_Position=projectionMatrix*m; }',
    fragmentShader: 'varying float d; varying vec3 n,w; uniform float uK; void main(){ float e=clamp(d,.0001,1.), f=pow(clamp(abs(dot(normalize(n),normalize(w))),.0001,1.),2.2); gl_FragColor=vec4(vec3(.0,1.,.27)*f*pow(e,2.4)*(1.-smoothstep(.93,1.,e))*uK,1.); }',
  });
  const lighthouse = new THREE.Group(), kg = new THREE.CylinderGeometry(1.2, 9, 74, 40, 1, true);
  for (const s of [1, -1]) {
    const m = new THREE.Mesh(kg, kMat);
    m.rotation.z = s * Math.PI / 2;
    m.position.x = s * 38.5;
    m.renderOrder = 4;
    lighthouse.add(m);
  }
  lighthouse.position.y = 12.3;
  lighthouse.rotation.order = 'YZX';
  const insides = new THREE.Group();   // in the city the cup faces the street
  insides.add(cup, crystal, wire, core);
  G.add(legs, back, insides, front, halo, ray, lighthouse, lamp);
  const kq = new THREE.Quaternion();
  G.update = ({ ray: n, M, L, k, camera }) => {
    insides.rotation.y = -Math.PI / 2 * ease(.72, 1, M) * (1 - ease(104, 128, L));
    crystal.material.color.setRGB(.6 + n * 5, 1.2 + n * 9, .8 + n * 7);
    core.material.opacity = .10 + n * .42;
    halo.material.opacity = (.03 + n * .10) * (.7 + .3 * M);
    halo.scale.setScalar(16 + 9 * M);
    lamp.intensity = (30 + 330 * n) * k * k * (.55 + .2 * M);
    const power = Math.max(0, n - .5) * 2 * M;
    ray.visible = lighthouse.visible = power > .01;
    lightMat.uniforms.uK.value = power * .58;
    kMat.uniforms.uK.value = power * .12;
    ray.quaternion.copy(camera.getWorldQuaternion(kq));
    ray.position.set(0, 0, -1).applyQuaternion(kq).multiplyScalar(46);   // stays behind the ribbon and the towers
    ray.position.y += 12.2;
    ray.scale.setScalar(178);
    lighthouse.rotation.y = 1.15 + (L - 96) * .16;
    lighthouse.rotation.z = .05;
  };
  return G;
}
