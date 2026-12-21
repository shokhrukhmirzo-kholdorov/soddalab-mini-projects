// The theatre stage: floor, velvet curtains, columns, gilded ornaments, lights
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { mulberry32, ease, lerp, swap, NOISE, pattern, wood, gold, ropeMaterial } from './utils.js';

const V3 = (x, y, z) => new THREE.Vector3(x, y, z);

export function velvet(tint, shimmer) {
  const m = new THREE.MeshPhysicalMaterial({ color: tint, roughness: 0.82, side: THREE.DoubleSide, sheen: 1, sheenRoughness: 0.38, sheenColor: shimmer });
  return pattern(m, 'velvet', `float a=fb3(vP*vec3(1.4,.8,1.4)), b=h12(floor(vQ*vec2(1400.,1400.)));
    diffuseColor.rgb*=(.72+.5*a)*(.9+.2*b); slH=n3(vP*vec3(5.,2.,5.))*.012;`);
}

// row of fringe: gold threads hanging along points
export function tassel(points, len, mat, thick = 0.011) {
  const g = new THREE.CylinderGeometry(thick, thick * 1.25, 1, 5); g.translate(0, -0.5, 0);
  const m = new THREE.InstancedMesh(g, mat, points.length), o = new THREE.Object3D(), R = mulberry32(points.length);
  points.forEach((p, i) => {
    o.position.copy(p); o.rotation.set((R() - .5) * .16, 0, (R() - .5) * .16); o.scale.set(1, len * (.92 + R() * .14), 1);
    o.updateMatrix(); m.setMatrixAt(i, o.matrix);
  });
  m.castShadow = true; m.frustumCulled = false; return m;
}

// gilded scroll: several spiral rods in one geometry
export function scroll(list, r) {
  const gs = [];
  for (const [x, y, r0, angle, turns, dir] of list) {
    const q = [];
    for (let i = 0; i <= 44; i++) { const s = i / 44, a = angle + dir * turns * 6.2832 * s, d = r0 * (1 - .9 * s ** .8); q.push(V3(x + Math.cos(a) * d, y + Math.sin(a) * d, 0)); }
    gs.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(q), 60, r, 8));
    const b = new THREE.SphereGeometry(r * 2.1, 12, 10); b.translate(q[44].x, q[44].y, 0); gs.push(b);
    const c = new THREE.SphereGeometry(r * 1.7, 12, 10); c.scale(1.6, 1, 1); c.rotateZ(angle); c.translate(q[0].x, q[0].y, 0); gs.push(c);
  }
  const g = mergeGeometries(gs); g.scale(1, 1, .7); return g;
}

// grid surface f(u, v, out), normals from neighbouring points
class Cloth extends THREE.Mesh {
  constructor(mat, nu, nv) {
    const g = new THREE.PlaneGeometry(1, 1, nu, nv); super(g, mat);
    this.nu = nu; this.nv = nv; this.castShadow = this.receiveShadow = true; this.frustumCulled = false;
  }
  update(f) {
    const { nu, nv } = this, P = this.geometry.attributes.position, N = this.geometry.attributes.normal, a = P.array, b = N.array, p = _p;
    for (let j = 0, k = 0; j <= nv; j++) for (let i = 0; i <= nu; i++, k += 3) { f(i / nu, 1 - j / nv, p); a[k] = p.x; a[k + 1] = p.y; a[k + 2] = p.z; }
    const W = (nu + 1) * 3;
    for (let j = 0, k = 0; j <= nv; j++) for (let i = 0; i <= nu; i++, k += 3) {
      const l = i ? k - 3 : k, r = i < nu ? k + 3 : k, u = j ? k - W : k, d = j < nv ? k + W : k;
      const ax = a[r] - a[l], ay = a[r + 1] - a[l + 1], az = a[r + 2] - a[l + 2], bx = a[u] - a[d], by = a[u + 1] - a[d + 1], bz = a[u + 2] - a[d + 2];
      let x = ay * bz - az * by, y = az * bx - ax * bz, z = ax * by - ay * bx; const s = 1 / (Math.hypot(x, y, z) || 1);
      b[k] = x * s; b[k + 1] = y * s; b[k + 2] = z * s;
    }
    P.needsUpdate = N.needsUpdate = true; return this;
  }
}
const _p = V3();

export function buildStage(scene, Q) {
  const goldMat = gold(0xd39a3a, .32), rope = ropeMaterial(), cord = new THREE.MeshStandardMaterial({ color: 0xc98f35, roughness: .55, metalness: .35 });
  const red = velvet(0x8a0c14, new THREE.Color(1, .16, .14)), backMat = velvet(0x4a0f0c, new THREE.Color(.75, .2, .1));
  const drape = new THREE.Group(); scene.add(drape);

  // ---- front curtains (gathered with a tie-back) ----
  const inner = (y) => y > 3.1 ? 2.5 - 1.55 * ((y - 3.1) / 6.8) ** 1.5 : 2.5 - .42 * ease(0, 1, (3.1 - y) / 3.1);
  const squeeze = (y) => Math.exp(-(((y - 3.1) / .75) ** 2));
  for (const s of [-1, 1]) {
    const m = new Cloth(red, 180, 90).update((u, v, o) => {
      const y = v * 9.9, k = squeeze(y), a = u * 6.2832 * 8 + .7 * Math.sin(y * .6 + u * 4) + s;
      const w = Math.sin(a) * .72 + Math.sin(a * 2.03 + 1.3) * .22 + Math.sin(a * .37 + y * .3) * .3;
      const outer = 3.9 - .75 * k;
      o.set(s * (lerp(outer, inner(y) + .12 * k, u) + .03 * Math.cos(a)), y + .01, 1.15 + w * lerp(.17, .075, k) + .16 * k * Math.sin(u * 3.14));
    });
    drape.add(m);
    // tie-back rope and tassel
    const q = []; for (let i = 0; i <= 24; i++) { const a = i / 24 * 3.1416; q.push(V3(s * (2.93 + .5 * Math.cos(a)), 3.12 - .16 * Math.sin(a) + .06 * Math.cos(a), 1.15 + .33 * Math.sin(a))); }
    for (const d of [0, .1]) { const g = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(q), 60, .05, 10); ropeUv(g, 3); const b = new THREE.Mesh(g, rope); b.position.y = d; b.castShadow = true; drape.add(b); }
    const pg = new THREE.Group(); pg.position.set(s * 2.52, 3.02, 1.42); drape.add(pg);
    const head = new THREE.Mesh(new THREE.SphereGeometry(.1, 20, 16), rope); head.scale.y = 1.2; pg.add(head);
    const nn = []; for (let i = 0; i < 70; i++) { const a = i * 2.4, r = .085 * Math.sqrt(i / 70); nn.push(V3(Math.cos(a) * r, -.06, Math.sin(a) * r)); }
    pg.add(tassel(nn, .52, cord));
    // gold braid along the inner edge
    const e = []; for (let i = 0; i <= 60; i++) { const y = .02 + i / 60 * 9.6; e.push(V3(s * (inner(y) + .12 * squeeze(y) - .015), y, 1.2 + .1 * squeeze(y))); }
    const tieGeo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(e), 160, .035, 8); ropeUv(tieGeo, 9); const tie = new THREE.Mesh(tieGeo, rope); tie.castShadow = true; drape.add(tie);
  }

  // ---- top curtain: hanging swags ----
  const bottom = [];
  for (const [c, w, d, z] of [[-2.35, 1.35, 1.0, 1.62], [2.35, 1.35, 1.0, 1.62], [0, 1.5, .95, 1.75]]) {
    const f = (u, v, o) => {
      const x = u * 2 - 1, k = 1 - v, e = 1 - x * x;
      o.set(c + x * w * (1 - .05 * k), 10.1 - k * (.75 + d * e) + .04 * Math.sin(x * 9 + c), z + e * .22 * k + .13 * Math.sin(k * 6.2832 * 4.5 + e * 1.2) * (.35 + .65 * e) + .03 * Math.sin(x * 14));
      return o;
    };
    drape.add(new Cloth(red, 60, 90).update(f));
    const n = 130; for (let i = 0; i <= n; i++) bottom.push(f(i / n, 0, V3()).clone());
  }
  drape.add(tassel(bottom, .26, cord, .014));
  { const n = 3; for (let k = 0; k < n; k++) { const g = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(bottom.filter((_, i) => Math.floor(i / 131) === k)), 100, .04, 8); ropeUv(g, 4); const m = new THREE.Mesh(g, rope); m.castShadow = true; drape.add(m); } }

  // ---- columns ----
  const yT = wood(0x6b3417, 'y', { density: 1.1, dark: .35, r: .4, lacquer: .6 });
  const profile = [[.44, 0], [.44, .22], [.38, .26], [.4, .36], [.34, .44], [.3, .6], [.27, .75]].map((a) => new THREE.Vector2(...a));
  const body = new THREE.CylinderGeometry(.24, .27, 7.4, 96, 220); {   // twisted carved shaft
    const p = body.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), r = Math.hypot(x, z); if (r < .01) continue;
      const a = Math.atan2(z, x), k = 1 + .12 * Math.abs(Math.sin(a * 2.5 + y * 2.6)) ** .7 * ease(3.7, 3.4, Math.abs(y)); p.setX(i, x * k); p.setZ(i, z * k); } body.computeVertexNormals(); }
  for (const s of [-1, 1]) {
    const g = new THREE.Group(); g.position.set(s * 2.98, 0, 1.95); drape.add(g);
    const add = (geo, mat, y, r = 0) => { const m = new THREE.Mesh(geo, mat); m.position.y = y; m.rotation.x = r; m.castShadow = m.receiveShadow = true; g.add(m); return m; };
    add(new THREE.LatheGeometry(profile, 64), yT, 0); add(body, yT, 4.4);
    add(new THREE.LatheGeometry(profile, 64), yT, 8.95, Math.PI);
    for (const [y, r, q] of [[.24, .42, .035], [.46, .35, .03], [.78, .29, .04], [3.1, .31, .035], [3.25, .31, .025], [8.1, .27, .035], [8.5, .36, .03], [8.72, .42, .035]]) add(new THREE.TorusGeometry(r, q, 14, 72), goldMat, y, Math.PI / 2);
    const b = new THREE.Mesh(scroll([[0, 0, .42, 1.57, 1.5, 1], [-.55, .22, .3, 0, 1.4, 1], [.1, -.72, .28, 1.57, 1.4, -1], [-.95, .42, .19, 0, 1.3, 1], [.24, -1.18, .18, 1.6, 1.3, -1]], .036), goldMat);
    b.position.set(s * 2.62, 8.05, 2.28); b.scale.x = s; b.castShadow = true; drape.add(b);
  }
  // beam
  const woodX = wood(0x5a2a12, 'x', { density: .8, dark: .35, r: .42, lacquer: .6 });
  const box = (w, h, d, mat, x, y, z) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(x, y, z); m.receiveShadow = m.castShadow = true; drape.add(m); return m; };
  box(26, 1.5, .8, woodX, 0, 10.5, 2.2); box(26, .09, .9, goldMat, 0, 9.77, 2.22); 
  // side walls (seen on wide screens)
  const wall = pattern(new THREE.MeshStandardMaterial({ color: 0x3a0f0c, roughness: .8 }), 'wall', `
    vec2 q=vP.xy*vec2(1.1,.8); q.x+=mod(floor(q.y),2.)*.5; vec2 f=fract(q)-.5; float a=atan(f.y,f.x), r=length(f);
    float g=smoothstep(.02,.0,abs(r-.26-.1*cos(a*4.)*cos(a*2.))-.012)+smoothstep(.02,0.,abs(r-.12-.05*cos(a*6.))-.01);
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.42,.2,.05),g*.75); slR=1.-.45*g;`);
  wall.shadowSide = THREE.DoubleSide;
  for (const s of [-1, 1]) { box(12, 12, .2, wall, s * 9.35, 5, 1.7); box(12, 1.1, .3, woodX, s * 9.35, .55, 1.85); box(12, .07, .36, goldMat, s * 9.35, 1.12, 1.86); }

  // ---- back curtain ----
  const back = [-1, 1].map((s) => { const m = new Cloth(backMat, Q.curtain, 26); m.s = s; drape.add(m); return m; });
  function backCurtain(open, clock, W) {
    for (const m of back) { const s = m.s;
      m.update((u, v, o) => {
        const y = v * 10.2, delay = .3 * Math.sin(3.1416 * open) * (1 - v) * u, k = Math.min(Math.max(open - delay, 0), 1);
        const a = u * 6.2832 * 13 + .5 * Math.sin(y * .5 + u * 9) + s * .6;
        const wave = .05 * Math.sin(clock * W * 5 + u * 5 + y * .5) + .035 * Math.sin(clock * W * 8 - u * 11 + y * .8);
        const amp = .13 + .16 * k, w = Math.sin(a) + .3 * Math.sin(a * 2.1 + 1);
        o.set(s * (5.2 - u * 5.26 * (1 - .66 * k) + .04 * Math.cos(a)), y + .01, -3 + amp * w + wave * (1 - .6 * v) + (s > 0 ? .12 * u : 0));
      });
    }
  }
  // black cloth hiding the edges behind the stage
  const black = new THREE.MeshBasicMaterial({ color: 0x070302 });
  for (const s of [-1, 1]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(9, 14), black); m.position.set(s * 8.4, 5, -3.35); drape.add(m); }
  { const m = new THREE.Mesh(new THREE.PlaneGeometry(26, 4), black); m.position.set(0, 11.7, -3.3); drape.add(m); }

  // ---- floor ----
  const mirrorRT = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, samples: 2 });
  const mirrorU = { tMirror: { value: mirrorRT.texture }, uMirror: { value: new THREE.Matrix4() } };
  const floorMat = new THREE.MeshStandardMaterial({ color: 0x8a4a20, roughness: .42 });
  pattern(floorMat, 'floor', `
    float en=.42; float i=floor(vP.x/en), fx=fract(vP.x/en); float h=h12(vec2(i,3.)); float lz=(vP.z+h*7.)/3.1; float j=floor(lz), fz=fract(lz);
    vec3 p=vec3(vP.x-i*en+h*9.,vP.z*.8+j*5.3,h*7.); vec2 w=grain(p*1.3);
    float q=w.x*.5+w.y*.5; float x=min(min(fx,1.-fx)*en,min(fz,1.-fz)*3.1); float t=smoothstep(.0,.011,x);
    diffuseColor.rgb*=mix(.42,1.2,q)*(.65+.6*h12(vec2(i,j)))*(.18+.82*t);
    float iz=fb3(vP*2.2)*.6+fb3(vP*vec3(9.,1.,2.))*.4; slR=.75+.75*iz; slH=(t-1.)*.012+w.y*.0025; vYal=(1.-.55*iz)*t;`,
  { uniforms: mirrorU, head: 'uniform sampler2D tMirror; uniform mat4 uMirror; varying vec3 vWp; float vYal=1.;' });
  const prev = floorMat.onBeforeCompile;
  floorMat.onBeforeCompile = (sh) => {
    prev(sh);
    sh.vertexShader = swap(sh.vertexShader, '#include <begin_vertex>', '#include <begin_vertex>\nvWp=(modelMatrix*vec4(position,1.)).xyz;').replace('varying vec3 vP;', 'varying vec3 vWp; varying vec3 vP;');
    sh.fragmentShader = swap(sh.fragmentShader, '#include <opaque_fragment>', `
      { vec4 u=uMirror*vec4(vWp,1.); vec2 b=u.xy/u.w; vec3 V=normalize(cameraPosition-vWp); float nv=max(V.y,0.);
        vec2 n=(vec2(n3(vWp*vec3(7.,1.,3.)),n3(vWp*vec3(5.,1.,4.)+9.))-.5)*.012; vec3 c=vec3(0.);
        for(int k=0;k<5;k++){ float f=float(k)-2.; c+=textureLod(tMirror,b+n+vec2(f*.0012,f*.006),2.2).rgb; }
        outgoingLight+=min(c/5.,vec3(6.))*(.04+.96*pow(1.-nv,5.))*vYal*1.15; }
      #include <opaque_fragment>`);
  };
  const floor = new THREE.Mesh(new THREE.BoxGeometry(26, .3, 6.9), floorMat); floor.position.set(0, -.15, -.05); floor.receiveShadow = true; floor.layers.set(1); drape.add(floor);
  const old = [box(26, 1.6, .3, woodX, 0, -1.1, 3.35), box(26, .1, .16, goldMat, 0, -.12, 3.45), box(26, .06, .1, goldMat, 0, -.42, 3.52)];
  const bz = new THREE.Mesh(mergeGeometries([-3, -1.5, 0, 1.5, 3].map((x) => { const g = scroll([[-.32, 0, .22, 3.14, 1.4, 1], [.32, 0, .22, 0, 1.4, -1]], .024); g.translate(x, -.82, 0); return g; })), goldMat);
  bz.position.z = 3.53; drape.add(bz); old.push(bz); old.forEach((m) => m.layers.set(1));

  // ---- footlights: shells ----
  const shell = new THREE.SphereGeometry(.3, 64, 24, 0, Math.PI, 0, Math.PI / 2); {
    const p = shell.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), a = Math.atan2(y, x), k = 1 + .09 * Math.abs(Math.sin(a * 7)); p.setXYZ(i, x * k, y * k * .95, z * .55); } shell.computeVertexNormals(); }
  const goldMat2 = goldMat.clone(); goldMat2.side = THREE.DoubleSide; goldMat2.onBeforeCompile = goldMat.onBeforeCompile; goldMat2.customProgramCacheKey = goldMat.customProgramCacheKey;
  const lamp = new THREE.MeshBasicMaterial({ color: new THREE.Color(9, 5, 1.9) }), footlights = [];
  for (const x of [-2.1, -.72, .72, 2.1]) {
    const g = new THREE.Group(); g.position.set(x, .02, 3.12); drape.add(g);
    const c = new THREE.Mesh(shell, goldMat2); c.castShadow = false; g.add(c);
    const l = new THREE.Mesh(new THREE.SphereGeometry(.075, 16, 12), lamp); l.position.set(0, .1, -.06); g.add(l);
    const p = new THREE.PointLight(0xffa04a, 5, 9, 2); p.position.set(x, .32, 2.85); scene.add(p); footlights.push(p);
  }

  // ---- lighting ----
  const head = new THREE.SpotLight(0xffd6a6, 1250, 40, .36, .85, 2); head.position.set(-3.2, 10.5, 14); head.target.position.set(0, 2.9, -.3);
  head.castShadow = true; head.shadow.mapSize.set(Q.shadow, Q.shadow); head.shadow.camera.near = 8; head.shadow.camera.far = 26; head.shadow.bias = -.0004; head.shadow.normalBias = .02; head.shadow.radius = 3.5;
  const topLight = new THREE.SpotLight(0xffb765, 620, 24, .34, .8, 2); topLight.position.set(.6, 12.5, -1.9); topLight.target.position.set(.1, 0, .2);
  const leftLight = new THREE.SpotLight(0xff7a3a, 160, 24, .6, 1, 2); leftLight.position.set(6, 7, 5); leftLight.target.position.set(0, 3, 0);
  for (const l of [head, topLight, leftLight]) scene.add(l, l.target);

  // light beam
  const smokeU = { uS: { value: 0 }, uK: { value: 1 } };
  const kg = new THREE.CylinderGeometry(.5, 2.9, 12, 72, 1, true);
  const smoke = new THREE.Mesh(kg, new THREE.ShaderMaterial({ uniforms: smokeU, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.FrontSide,
    vertexShader: 'varying vec3 vP,vN2,vV; varying float vY; void main(){ vP=position; vY=uv.y; vN2=normalize(normalMatrix*normal); vec4 m=modelViewMatrix*vec4(position,1.); vV=normalize(-m.xyz); gl_Position=projectionMatrix*m; }',
    fragmentShader: `uniform float uS,uK; varying vec3 vP,vN2,vV; varying float vY; ${NOISE}
      void main(){ float e=pow(abs(dot(normalize(vN2),normalize(vV))),2.2); float d=n3(vec3(vP.x*.7+3.*sin(uS),vP.y*.45+2.*cos(uS),vP.z*.7+uS*0.));
        d=d*.7+.3*n3(vP*1.6+vec3(2.*cos(uS),0.,2.*sin(uS))); gl_FragColor=vec4(vec3(1.,.66,.3)*e*(.35+.9*d)*mix(.045,.24,vY*vY)*smoothstep(0.,.08,vY)*uK,1.); }` }));
  smoke.position.set(.25, 6.2, -.9); smoke.layers.set(1); scene.add(smoke);

  // dust motes
  const N = 260, R = mulberry32(8), cp = new Float32Array(N * 3), cr = new Float32Array(N * 3);
  for (let i = 0; i < N; i++) { cp.set([(R() - .5) * 7, R() * 9, -2.4 + R() * 5], i * 3); cr.set([R(), R(), R()], i * 3); }
  const cg = new THREE.BufferGeometry(); cg.setAttribute('position', new THREE.BufferAttribute(cp, 3)); cg.setAttribute('aR', new THREE.BufferAttribute(cr, 3));
  const dustU = { uF: { value: 0 }, uPx: { value: 1000 }, uK: { value: 1 } };
  const dust = new THREE.Points(cg, new THREE.ShaderMaterial({ uniforms: dustU, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: `attribute vec3 aR; uniform float uF,uPx; varying float vA; void main(){ float a=uF*6.2832; vec3 p=position; float n=1.+floor(aR.x*3.);
      p.x+=.5*sin(a*n+aR.y*6.28)+.2*sin(a*(n+3.)+aR.z*9.); p.z+=.4*cos(a*n+aR.z*6.28); p.y=mod(p.y-uF*9.*floor(1.+aR.y*1.6)+.25*sin(a*4.+aR.x*9.),9.);
      vA=(.4+.6*sin(a*(5.+floor(aR.z*9.))+aR.x*20.))*(.3+aR.y)*exp(-p.x*p.x*.16); vec4 m=viewMatrix*vec4(p,1.); gl_Position=projectionMatrix*m; gl_PointSize=(.022+.03*aR.z)*uPx/-m.z; }`,
    fragmentShader: 'uniform float uK; varying float vA; void main(){ float d=length(gl_PointCoord-.5)*2.; float s=exp(-d*d*3.5); gl_FragColor=vec4(vec3(1.,.72,.38)*max(vA,0.)*s*.8*uK,1.); }' }));
  dust.frustumCulled = false; dust.layers.set(1); scene.add(dust);

  // ---- floor reflection ----
  const ak = new THREE.PerspectiveCamera(), _d = V3();
  function drawMirror(renderer, camera) {
    camera.updateMatrixWorld();
    ak.position.copy(camera.position); ak.position.y *= -1; camera.getWorldDirection(_d); _d.y *= -1;
    ak.up.set(0, 1, 0).applyQuaternion(camera.quaternion); ak.up.y *= -1; ak.up.negate(); ak.up.y = Math.abs(ak.up.y); ak.up.set(0, 1, 0);
    ak.lookAt(_d.add(ak.position)); ak.updateMatrixWorld(); ak.projectionMatrix.copy(camera.projectionMatrix); ak.projectionMatrixInverse.copy(camera.projectionMatrixInverse);
    mirrorU.uMirror.value.set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1).multiply(ak.projectionMatrix).multiply(ak.matrixWorldInverse);
    renderer.setRenderTarget(mirrorRT); renderer.clear(); renderer.render(scene, ak); renderer.setRenderTarget(null);
  }
  return { backCurtain, drawMirror, mirrorRT, smokeU, dustU, head, topLight, leftLight, footlights, goldMat, rope, cord, red };
}
// uv for the rope pattern: y is length in units
export function ropeUv(g, len) { const u = g.attributes.uv; for (let i = 0; i < u.count; i++) { const a = u.getX(i), b = u.getY(i); u.setXY(i, b, a * len); } return g; }
