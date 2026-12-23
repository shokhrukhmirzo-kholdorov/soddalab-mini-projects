// Courtyard: an iwan with a portal, two-story wings, turquoise domes, a marble floor and the sky
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { pattern } from '../shared/utils.js';
import { tex, TAU } from './draw.js';
import { drawMosaic, drawShoulder, archPoint } from './patterns.js';
import { U } from './materials.js';

export const SUN = new THREE.Vector3(-.60, .60, .53).normalize();
const Z0 = -13;

const brickMat = (color, props = {}) => pattern(new THREE.MeshStandardMaterial({ color, roughness: .92, ...props }), 'brick21', `
  vec2 b=abs(vNo.x)>.62 ? vP.zy : (abs(vNo.y)>.62 ? vP.xz : vP.xy); b/=vec2(.235,.068); vec2 fw2=fwidth(b); float k=1.-smoothstep(.12,.62,max(fw2.x,fw2.y));
  b.x+=mod(floor(b.y),2.)*.5; vec2 id=floor(b), f=fract(b); float ch=smoothstep(0.,.055,f.x)*smoothstep(1.,.945,f.x)*smoothstep(0.,.13,f.y)*smoothstep(1.,.87,f.y), t=h12(id+3.);
  float torn=fb3(vP*.55+4.), may=n3(vP*24.); diffuseColor.rgb*=mix(1.,(.84+.30*t)*mix(.74,1.,ch),k)*(.74+.52*torn)*(.93+.14*may);
  diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(1.08,.96,.82),t*k); slH=(ch*.010+may*.004)*k*uK;`, { uniforms: { uK: U.uK }, head: 'uniform float uK;' });

// a wall with an arch: front face at z = 0, thickness t to the back
function wall(x0, x1, y0, y1, hole, t) {
  const s = new THREE.Shape([[x0, y0], [x1, y0], [x1, y1], [x0, y1]].map((p) => new THREE.Vector2(...p)));
  for (const { x, y, w, ys, rise } of hole) s.holes.push(new THREE.Path(archPoint(w, ys, rise, y, 12).map(([a, b]) => new THREE.Vector2(a + x, b)).reverse()));
  return new THREE.ExtrudeGeometry(s, { depth: t, bevelEnabled: false }).translate(0, 0, -t);
}
const box = (w, h, d, x, y, z) => new THREE.BoxGeometry(w, h, d).translate(x, y, z).toNonIndexed();
const together = (L) => mergeGeometries(L.map((g) => {
  const o = g.index ? g.toNonIndexed() : g;
  for (const n of Object.keys(o.attributes)) if (!['position', 'normal', 'uv'].includes(n)) o.deleteAttribute(n);
  return o;
}));

// tile band: repeats along its length
function band(w, h, x, y, z, upright = false) {
  const g = new THREE.PlaneGeometry(upright ? h : w, upright ? w : h), uv = g.attributes.uv, L = (upright ? h : w) / (upright ? w : h) / 4;
  for (let i = 0; i < uv.count; i++) uv.setX(i, uv.getX(i) * Math.max(1, Math.round(L * 1.2)));
  if (upright) g.rotateZ(Math.PI / 2);
  return g.translate(x, y, z).toNonIndexed();
}

// muqarnas: rows of small niches inside a half dome
function muqarnas(w, ys, rise, deep, row) {
  const L = [], layer = new THREE.SphereGeometry(1, 10, 7, 0, Math.PI, 0, Math.PI * .5);
  const p = layer.attributes.position;
  for (let i = 0; i < p.count; i++) {              // a pointed niche: a small bowl open at the bottom
    const y = p.getY(i);
    p.setXYZ(i, p.getX(i) * (1 - .25 * y * y), y * 1.35, -p.getZ(i));
  }
  layer.computeVertexNormals();
  const M = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
  for (let j = 0; j < row; j++) {
    const t = j / row, r = Math.sqrt(1 - Math.pow(t * .97, 1.7)), n = Math.max(2, Math.round(11 * r)), y = ys + rise * t * .97, s = w * 1.62 / 11 * (1 - .12 * t) * 1.12;
    for (let i = 0; i < n; i++) {
      const a = (i + .5 + (j % 2) * 0) / n * Math.PI, R = r * .97;
      M.compose(new THREE.Vector3(-Math.cos(a) * w * R, y - .1, -Math.sin(a) * deep * R), q.setFromEuler(e.set(.0, a - Math.PI / 2 > 0 ? -(a - Math.PI / 2) : Math.PI / 2 - a, 0)), new THREE.Vector3(s, s * 1.05, s * .9));
      L.push(layer.clone().applyMatrix4(M).toNonIndexed());
    }
  }
  return together(L);
}

export function buildCourtyard(Q) {
  const g = new THREE.Group(), F = [], T = [], darkish = [], AY = { w: 3.35, ys: 4.3, rise: 4.15 };
  const brick = brickMat(0xc4a27c), inside = brickMat(0xa58561, { side: THREE.DoubleSide }), mosaic = tex(drawMosaic(1024, 256), { repeat: [1, 1] }), tm = new THREE.MeshPhysicalMaterial({ map: mosaic, roughness: .38, clearcoat: .5, clearcoatRoughness: .2 });
  const PZ = Z0 + 1.6;                                             // the portal stands forward
  // ---------- portal ----------
  F.push(wall(-5.1, 5.1, 0, 12.6, [{ x: 0, y: 0, ...AY }], 1.1).translate(0, 0, PZ));
  F.push(box(10.5, .35, 1.4, 0, 12.75, PZ - .5), box(.34, 12.6, .34, -5.05, 6.3, PZ + .05), box(.34, 12.6, .34, 5.05, 6.3, PZ + .05));
  T.push(band(.78, 11.2, -4.25, 5.95, PZ + .035, true), band(.78, 11.2, 4.25, 5.95, PZ + .035, true), band(9.28, .78, 0, 11.94, PZ + .036));
  // the frame of the arch and the tiles of its shoulders
  const shoulder = new THREE.Shape([[-3.72, 4.2], ...archPoint(3.62, 4.3, 4.42, 4.2, 16), [3.72, 4.2], [3.72, 11.4], [-3.72, 11.4]].map((p) => new THREE.Vector2(...p)));
  const yg = new THREE.ShapeGeometry(shoulder);
  for (let i = 0; i < yg.attributes.uv.count; i++) yg.attributes.uv.setXY(i, yg.attributes.position.getX(i) / 7.44 + .5, (yg.attributes.position.getY(i) - 4.2) / 7.2);
  const ym = tm.clone(), shoulderM = new THREE.Mesh(yg.translate(0, 0, PZ + .03), ym);
  ym.map = tex(drawShoulder(Q.low ? 1024 : 1536), { exact: 16 });
  shoulderM.receiveShadow = true;
  g.add(shoulderM);
  for (const [w, r, z] of [[3.42, .10, .02], [3.66, .06, .03]]) {
    const E = new THREE.CatmullRomCurve3(archPoint(w, 4.3, 4.15 + (w - 3.35) * 1.1, 0, 14).map(([x, y]) => new THREE.Vector3(x, y, PZ + z)), false, 'centripetal');
    F.push(new THREE.TubeGeometry(E, 90, r, 7));
  }
  // inside the iwan: a three-sided back wall and muqarnas
  const D = 3.6, side = (a) => {
    const o = wall(-1.75, 1.75, 0, 6.0, [{ x: 0, y: .9, w: 1.0, ys: 2.7, rise: 1.35 }], .45), b = wall(-1.75, 1.75, 0, 6.2, [], .1).translate(0, 0, -.45);
    for (const h of [o, b]) h.translate(0, 0, -D * .93).rotateY(a).translate(0, 0, PZ);
    F.push(o);
    darkish.push(b);
  };
  side(0);
  side(.92);
  side(-.92);
  darkish.push(box(1.0, 2.2, .1, 0, 6.6, PZ - D * .97));
  const knot = new THREE.CylinderGeometry(3.42, 3.42, .22, 24, 1, true, Math.PI / 2, Math.PI).translate(0, 4.3, PZ - .3);
  darkish.push(together([knot]));
  const mq = muqarnas(3.45, 4.35, 4.1, D * .95, 8).translate(0, 0, PZ - .25);
  const underside = new THREE.SphereGeometry(1, 24, 12, Math.PI, Math.PI, 0, Math.PI / 2).scale(3.5, 4.35, D).translate(0, 4.25, PZ - .3);
  // ---------- wings ----------
  for (const s of [-1, 1]) {
    const x0 = s > 0 ? 5.1 : -16, x1 = s > 0 ? 16 : -5.1, H = [];
    for (const [c, w] of [[7.35, 1.35], [11.1, 1.35], [14.4, 1.3]]) {
      H.push({ x: s * c, y: 3.75, w, ys: 4.75, rise: 1.45 }, { x: s * c - .85, y: .25, w: .62, ys: 1.75, rise: .8 }, { x: s * c + .85, y: .25, w: .62, ys: 1.75, rise: .8 });
    }
    F.push(wall(x0, x1, 0, 7.0, H, 1.0).translate(0, 0, Z0), box(10.9, .22, 1.2, (x0 + x1) / 2, 7.1, Z0 - .45), box(10.9, .12, 1.12, (x0 + x1) / 2, 3.42, Z0 - .45));
    darkish.push(box(10.9, 7, .1, (x0 + x1) / 2, 3.5, Z0 - 1.05));
    T.push(band(10.9, .34, (x0 + x1) / 2, 6.72, Z0 + .02), band(10.9, .26, (x0 + x1) / 2, 3.18, Z0 + .02));
    // side wall (near): closes the edge of the frame
    const yd = wall(-14, 3, 0, 9.5, [-11, -6.6, -2.2].map((x) => ({ x, y: 0, w: 1.45, ys: 4.1, rise: 1.7 })).concat([-13.1, -8.8, -4.4, 0].map((x) => ({ x, y: 2.4, w: .42, ys: 4.3, rise: .55 }))), 1.0);
    const yt = together([band(17, .5, -5.5, 8.3, .02), band(17, .34, -5.5, 6.7, .02)]), yq = box(17, 9.5, .1, -5.5, 4.75, -1.05), kr = box(17, .3, 1.3, -5.5, 9.6, -.4), us = together([-13.9, -8.8, -4.4, 0].map((x) => new THREE.CylinderGeometry(.27, .27, 9.4, 14).translate(x, 4.7, .06)));
    const turn = (o) => (s < 0 ? o.rotateY(Math.PI / 2).translate(-10.6, 0, 0).scale(1, 1, 1) : o.rotateY(-Math.PI / 2).translate(10.6, 0, 0));
    // on the left wall x -> -z, on the right wall x -> z: both face the courtyard
    if (s < 0) for (const o of [yd, yt, yq, kr, us]) o.scale(-1, 1, 1);
    for (const o of [yd, yt, yq, kr, us]) {
      if (s < 0) ag(o);
      turn(o);
    }
    F.push(yd, kr, us);
    T.push(yt);
    darkish.push(yq);
    // dome
    const gx = s * 7.7, gz = Z0 - 4.2, profile = [[2.05, 0], [2.1, .3], [2.28, .75], [2.32, 1.2], [2.2, 1.75], [1.9, 2.3], [1.42, 2.8], [.8, 3.2], [.25, 3.45], [.06, 3.6], [.05, 3.9], [.0, 4.1]];
    const gg = new THREE.LatheGeometry(new THREE.SplineCurve(profile.map((p) => new THREE.Vector2(...p))).getPoints(40), 96), gp = gg.attributes.position;
    for (let i = 0; i < gp.count; i++) {
      const a = Math.atan2(gp.getZ(i), gp.getX(i)), k = 1 + .018 * Math.abs(Math.sin(a * 16));
      gp.setX(i, gp.getX(i) * k);
      gp.setZ(i, gp.getZ(i) * k);
    }
    gg.computeVertexNormals();
    const gm = new THREE.Mesh(gg, domeM());
    gm.position.set(gx, 8.0, gz);
    const br = new THREE.Mesh(new THREE.CylinderGeometry(2.06, 2.06, 1.0, 48, 1, true), new THREE.MeshPhysicalMaterial({ map: drum(mosaic), roughness: .4, clearcoat: .4 }));
    br.position.set(gx, 7.52, gz);
    const os = new THREE.Mesh(new THREE.CylinderGeometry(2.3, 2.3, 1.4, 48), brick);
    os.position.set(gx, 6.4, gz);
    for (const o of [gm, br, os]) {
      o.castShadow = o.receiveShadow = true;
      g.add(o);
    }
  }
  const add = (L, m, props = {}) => {
    const o = new THREE.Mesh(together(L), m);
    Object.assign(o, { castShadow: true, receiveShadow: true, ...props });
    g.add(o);
    return o;
  };
  // the near side walls must not shade the whole courtyard: shadows come only from the invisible blockers below
  const primary = add(F, brick, { castShadow: false });
  add(darkish, inside, { castShadow: false });
  add(T, tm, { castShadow: false });
  add([mq], brickMat(0xd2b18a, { side: THREE.DoubleSide }), { castShadow: false });
  g.add(new THREE.Mesh(underside, inside));
  const barrier = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false }), S = [];
  S.push(wall(-5.1, 5.1, 0, 12.6, [{ x: 0, y: 0, ...AY }], .6).translate(0, 0, PZ - .1));
  // the columns on the left throw striped shadows on the floor
  for (const [z, w, h] of [[1.2, .5, 4.4], [4.4, .9, 7.5], [6.6, .7, 9], [9.6, 1.6, 9]]) S.push(box(w, h, w, -7.4, h / 2, z - 1));
  S.push(box(.6, .5, 20, -7.4, 7.6, 12), box(.8, 5.2, 8, -7.6, 2.6, -9), box(1, 9, 1.4, -5.6, 4.5, 9.6), box(.5, 9, .6, -3.4, 4.5, 10));
  const ease1 = add(S, barrier, { receiveShadow: false });
  ease1.renderOrder = -5;
  for (const s of [-1, 1]) {
    const o = new THREE.Mesh(wall(5.1, 16, 0, 7, [], 1), barrier);
    o.position.set(s > 0 ? 0 : -21.1, 0, Z0 - .2);
    o.castShadow = true;
    g.add(o);
  }
  g.add(buildSky());
  g.primary = primary;
  return g;
}
function ag(o) {                                     // in the mirror the order of the triangles is reversed
  for (const n of ['position', 'normal', 'uv']) {
    const t = o.attributes[n], k = t.itemSize, A = t.array;
    if (o.index) continue;
    for (let i = 0; i < t.count; i += 3) for (let q = 0; q < k; q++) [A[(i + 1) * k + q], A[(i + 2) * k + q]] = [A[(i + 2) * k + q], A[(i + 1) * k + q]];
  }
  if (o.index) for (let i = 0, I = o.index.array; i < I.length; i += 3) [I[i + 1], I[i + 2]] = [I[i + 2], I[i + 1]];
}
const drum = (t) => {
  const b = t.clone();
  b.repeat.set(4, 1);
  b.needsUpdate = true;
  return b;
};
const domeM = () => pattern(new THREE.MeshPhysicalMaterial({ color: 0x1f8f94, roughness: .36, clearcoat: .6, clearcoatRoughness: .25 }), 'dome21', `
  float a=atan(vP.z,vP.x); vec2 b=vec2(a*42.,vP.y*11.); vec2 fw=fwidth(b); float k=1.-smoothstep(.3,.9,max(fw.x*.5,fw.y)); vec2 id=floor(b), f=fract(b); float t=h12(id);
  float chase=abs(sin(a*16.)); diffuseColor.rgb*=(.72+.4*chase)*mix(1.,.74+.5*t,k)*(.75+.5*fb3(vP*1.3)); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.02,.14,.30),.5*step(.82,h12(vec2(floor(a*10.186),floor(vP.y*5.5)))));
  float ch=smoothstep(0.,.08,f.x)*smoothstep(0.,.1,f.y); diffuseColor.rgb*=mix(1.,mix(.6,1.,ch),k); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.55,.42,.24),.4*smoothstep(.72,.8,n3(vP*5.)));`);

// ---------- floor: polished marble with a mirror image ----------
export function buildFloor(Q, mirror) {
  const m = pattern(new THREE.MeshStandardMaterial({ color: 0xc3ad92, roughness: .5, envMapIntensity: .35 }), 'floor21', `
    vec2 b=vP.xz/1.25+vec2(.5,.2); vec2 fw=fwidth(b); vec2 id=floor(b), f=fract(b); float t=h12(id+7.); vec2 e=smoothstep(vec2(0.),vec2(.008)+fw,min(f,1.-f)); float ch=e.x*e.y;
    vec3 q=vP*vec3(1.,1.,1.)+t*17.; float v1=fb3(q*1.1+fb3(q*2.3)*1.7), roof=smoothstep(.035,.0,abs(v1-.47))*.5+smoothstep(.02,.0,abs(fb3(q*2.7+5.)-.5))*.3;
    diffuseColor.rgb*=(.80+.34*t)*(.78+.42*v1); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.86,.74,.60),roof*.45); diffuseColor.rgb*=mix(.55,1.,ch);
    float tk=max(abs(vP.x)*.924+abs(vP.z)*.383,abs(vP.x)*.383+abs(vP.z)*.924); diffuseColor.rgb*=mix(.35,1.,smoothstep(.80,1.55,tk));
    floorR=.05+.10*fb3(vP*3.)+(1.-ch)*.3+.05*t;`, { head: 'float floorR; uniform sampler2D uMirror; uniform mat4 uMirrorM; uniform float uMirrorB; uniform vec3 uCamD; varying vec4 vMirror;', uniforms: mirror.U });
  const original = m.onBeforeCompile;
  m.onBeforeCompile = (sh) => {
    original(sh);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec4 vMirror; uniform mat4 uMirrorM;').replace('#include <project_vertex>', '#include <project_vertex>\nvMirror=uMirrorM*modelMatrix*vec4(transformed,1.);');
    sh.fragmentShader = sh.fragmentShader.replace('#include <opaque_fragment>', `
      { vec2 au=vMirror.xy/vMirror.w; vec3 s=vec3(0.); float ww=0.; float vd=length(vViewPosition);
        float bl=floorR*.10; for(int i=0;i<10;i++){ float a=float(i)*2.4+h12(gl_FragCoord.xy)*6.28, r=sqrt((float(i)+.5)/10.)*bl; vec3 c=texture2D(uMirror,au+vec2(cos(a)*r*.6,sin(a)*r*1.6)).rgb; s+=min(c,vec3(6.)); ww+=1.; }
        s/=ww; vec3 V=normalize(vViewPosition); float fr=.05+.95*pow(1.-clamp(dot(normal,V),0.,1.),4.); outgoingLight=mix(outgoingLight,s,clamp(fr*1.0,0.,.62)*uMirrorB*(1.-floorR)); }
      #include <opaque_fragment>`);
  };
  const p = new THREE.Mesh(new THREE.PlaneGeometry(60, 60).rotateX(-Math.PI / 2), m);
  p.receiveShadow = true;
  return p;
}
// flat mirror: the scene is reflected about y = 0 into a small target
export function buildMirror(Q) {
  const rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 0 }), cam = new THREE.PerspectiveCamera(), M = new THREE.Matrix4(), half = new THREE.Matrix4().set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1);
  const mirror = {
    U: { uMirror: { value: rt.texture }, uMirrorM: { value: M }, uMirrorB: { value: 0 } }, resize: (w, h) => rt.setSize(Math.max(2, Math.round(w * Q.mirror)), Math.max(2, Math.round(h * Q.mirror))),
    draw(renderer, camera, scene, hide) {
      const e = camera.matrixWorld;
      cam.projectionMatrix.copy(camera.projectionMatrix);
      cam.projectionMatrixInverse.copy(camera.projectionMatrixInverse);
      // the camera and the scene in the mirror: y -> -y; x is flipped too, so the order of the triangles stays right
      cam.matrixAutoUpdate = false;
      cam.matrixWorldAutoUpdate = false;
      const E = cam.matrixWorld.elements, A = e.elements;
      for (let c = 0; c < 4; c++) {
        const s = c === 1 ? -1 : 1;
        E[c * 4] = A[c * 4] * s;
        E[c * 4 + 1] = -A[c * 4 + 1] * s;
        E[c * 4 + 2] = A[c * 4 + 2] * s;
        E[c * 4 + 3] = A[c * 4 + 3];
      }
      cam.matrixWorldInverse.copy(cam.matrixWorld).invert();
      // the y axis is reversed: so is the y of the projection (together with the vertical shift)
      cam.projectionMatrix.elements[9] *= -1;
      cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
      M.copy(half).multiply(cam.projectionMatrix).multiply(cam.matrixWorldInverse);
      const v = hide.map((o) => o.visible), front = renderer.getRenderTarget();
      hide.forEach((o) => { o.visible = false; });
      renderer.setRenderTarget(rt);
      renderer.clear();
      renderer.render(scene, cam);
      renderer.setRenderTarget(front);
      hide.forEach((o, i) => { o.visible = v[i]; });
    },
  };
  return mirror;
}

function buildSky() {
  const o = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 20), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, depthTest: false, uniforms: { uQ: { value: SUN } },
    vertexShader: 'varying vec3 vD; void main(){ vD=position; vec4 p=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position*50.,1.); gl_Position=p.xyww; gl_Position.z*=.99999; }',
    fragmentShader: 'varying vec3 vD; uniform vec3 uQ; void main(){ vec3 d=normalize(vD); float h=clamp(d.y,0.,1.); vec3 c=mix(vec3(.62,.72,.80),vec3(.10,.27,.60),pow(h,.55)); c+=vec3(1.,.72,.42)*pow(max(dot(d,uQ),0.),6.)*.35; gl_FragColor=vec4(c*.95,1.); }',
  }));
  o.frustumCulled = false;
  o.renderOrder = -10;
  return o;
}
