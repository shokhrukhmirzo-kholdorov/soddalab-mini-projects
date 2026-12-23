// Map of the world at night: bronze continents, golden cities, coast lights, the trail of the flight and clouds
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { mulberry32, pattern, NOISE } from '../shared/utils.js';
import { DRY, WATER, CITY } from './continents.js';
import { tashkentCity, FLIGHT, arc } from './flights.js';

const V3 = THREE.Vector3,
  GX = 0.098,
  GZ = 0.125,
  L0 = 84,
  B0 = 36;
export const place = (lon, lat, y = 0, o = new V3()) => o.set((lon - L0) * GX, y, -(lat - B0) * GZ);

export function buildMap({ Q }) {
  const G = new THREE.Group(),
    r = mulberry32(5806),
    THICK = 0.17,
    fog = { uFogMix: { value: 0 }, uTR: { value: new THREE.Color() } };
  // finer coastlines: the segments shift like a fractal
  const fine = (p, n = 3) => {
    let q = [...p, p[0]];
    for (let d = 0; d < n; d++) {
      const m = [q[0]];
      for (let i = 1; i < q.length; i++) {
        const a = q[i - 1],
          b = q[i],
          dx = b[0] - a[0],
          dy = b[1] - a[1],
          s = Math.hypot(dx, dy) < 0.5 ? 0 : (r() - 0.5) * 0.3;
        m.push([(a[0] + b[0]) / 2 - dy * s, (a[1] + b[1]) / 2 + dx * s], b);
      }
      q = m;
    }
    q.pop();
    return q;
  };
  const ground = DRY.map((p) => fine(p)),
    water = WATER.map((p) => fine(p, 2)),
    geo = [],
    edgeG = [];
  const pt = (q) => q.map(([l, b]) => new THREE.Vector2((l - L0) * GX, (b - B0) * GZ));
  ground.forEach((q, i) => {
    const s = new THREE.Shape(pt(q));
    if (i === 0) s.holes = water.map((h) => new THREE.Path(pt(h)));
    geo.push(new THREE.ExtrudeGeometry(s, { depth: THICK, bevelEnabled: false, curveSegments: 1 }).rotateX(-Math.PI / 2));
    edgeG.push(q);
  });
  const pm = pattern(
    new THREE.MeshStandardMaterial({ color: 0x5c4630, metalness: 0.72, roughness: 0.5 }),
    'slab12',
    `
    float over=step(.5,vNo.y); vec3 p=vec3(vP.x,0.,vP.z); float a=fb3(p*2.2), m=fb3(p*7.); float y=crack(p*1.5+fb3(p*2.)*.35), f=fwidth(y); float ch=(1.-smoothstep(.004,.012+f,y))*over;
    diffuseColor.rgb*=mix(.28,.95,a)*(.75+.5*m); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.85,.52,.22),ch*.30); slH=(a*.05+m*.018)*over-ch*.008; slR=mix(1.25,.8,m);
    float nq=step(.80,h13(floor(p*17.)))*smoothstep(.42,.0,length(fract(p.xz*17.)-.5))*smoothstep(.50,.68,fb3(p*1.1+4.)); shRay=vec3(1.,.55,.18)*(nq*1.5*over+ch*.05+(1.-over)*(.16+.55*smoothstep(${(THICK * 0.6).toFixed(3)},${THICK.toFixed(3)},vP.y)));`,
    { relief: 0.8, head: 'vec3 shRay;' },
  );
  const original = pm.onBeforeCompile;
  pm.onBeforeCompile = (sh) => {
    original(sh);
    sh.fragmentShader = sh.fragmentShader.replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance+=shRay;');
  };
  const pl = new THREE.Mesh(mergeGeometries(geo), pm);
  pl.receiveShadow = true;
  G.add(pl);
  // sea
  const den = new THREE.Mesh(
    new THREE.PlaneGeometry(70, 60).rotateX(-Math.PI / 2),
    new THREE.ShaderMaterial({
      uniforms: fog,
      vertexShader:
        'varying vec3 vW,vL; void main(){ vL=position; vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }',
      fragmentShader: `varying vec3 vW,vL; uniform float uFogMix; uniform vec3 uTR; ${NOISE}
    void main(){ float a=fb3(vec3(vL.xz*.35,1.)), b=n3(vec3(vL.xz*6.,2.)); vec3 V=normalize(cameraPosition-vW); vec3 c=mix(vec3(.0022,.006,.024),vec3(.007,.020,.070),a)*(.8+.4*b); c+=vec3(.02,.05,.16)*pow(1.-max(V.y,0.),4.); vec2 g=abs(fract(vL.xz*vec2(1./1.47,1./1.875))-.5)*vec2(1.47,1.875); float f=fwidth(vL.x)+.004; c+=vec3(.012,.026,.07)*(1.-smoothstep(f*.6,f*1.6,.0+min(abs(g.x),abs(g.y))))*.6;
     float d=length(vW-cameraPosition); gl_FragColor=vec4(mix(mix(c,vec3(.050,.066,.16),smoothstep(18.,46.,d)*.9),uTR,uFogMix),1.); }`,
    }),
  );
  G.add(den);
  // sky: glow on the horizon and stars
  const sky = new THREE.Mesh(
    new THREE.PlaneGeometry(150, 60),
    new THREE.ShaderMaterial({
      uniforms: fog,
      depthWrite: false,
      vertexShader: 'varying vec2 p; void main(){ p=position.xy; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
      fragmentShader: `varying vec2 p; uniform float uFogMix; uniform vec3 uTR; ${NOISE} void main(){ float y=p.y+30.; float b=fb3(vec3(p.x*.07,y*.22,3.)); vec3 c=vec3(.004,.009,.032)+vec3(.030,.075,.24)*exp(-max(y-1.,0.)*.13)*(.65+.7*b)+vec3(.24,.11,.035)*exp(-max(y-1.2,0.)*.55)*.55; vec2 g=p*1.4; float s=step(.985,h12(floor(g)))*smoothstep(.30,.0,length(fract(g)-.5)); c+=vec3(.6,.72,1.)*s*smoothstep(5.,14.,y)*.8; gl_FragColor=vec4(mix(c,uTR,uFogMix),1.); }`,
    }),
  );
  sky.position.set(0, 28.6, -30);
  G.add(sky);
  // city towers
  const T = [],
    S = CITY.filter((s) => s[2] >= 1.15 && !(s[0] < -20 && s[2] < 1.1)),
    layer = (l, b) => (Math.abs(l - tashkentCity.lon) < 1.5 && Math.abs(b - tashkentCity.lat) < 1.5 ? 1.35 : 1);
  for (const [l, b, w] of S) {
    const n = Math.round(1 + w * 1.7 * layer(l, b));
    for (let i = 0; i < n; i++) {
      const m = i ? 0.5 + 0.9 * r() : 0,
        a = r() * 6.28,
        h = (0.08 + 0.17 * w * (i ? 0.35 + 0.5 * r() : 1)) * layer(l, b);
      T.push([l + Math.cos(a) * m * (0.5 + w * 0.28), b + Math.sin(a) * m * (0.4 + w * 0.22), h, 0.024 + 0.016 * r()]);
    }
  }
  const mg = mergeGeometries(
    [
      new THREE.BoxGeometry(1, 0.62, 1).translate(0, 0.31, 0),
      new THREE.BoxGeometry(0.66, 0.24, 0.66).translate(0, 0.74, 0),
      new THREE.ConeGeometry(0.12, 0.2, 4).translate(0, 0.95, 0),
    ].map((g) => g.toNonIndexed()),
  );
  const mm = new THREE.InstancedMesh(
      mg,
      new THREE.ShaderMaterial({
        uniforms: fog,
        vertexShader:
          'varying vec3 vP,vN; varying float vD,vR; void main(){ vP=position; vN=normal; vR=instanceMatrix[3].x*3.7+instanceMatrix[3].z; vec4 w=modelViewMatrix*instanceMatrix*vec4(position,1.); vD=-w.z; gl_Position=projectionMatrix*w; }',
        fragmentShader:
          'varying vec3 vP,vN; varying float vD,vR; uniform float uFogMix; uniform vec3 uTR; float h(vec2 p){ return fract(sin(dot(p,vec2(12.98,78.23)))*43758.5); } void main(){ vec2 q=vec2((vP.x+vP.z)*5.,vP.y*13.); float o=.35+.5*step(.4,h(floor(q)+floor(vR*9.)))*smoothstep(.5,.3,abs(fract(q.y)-.5)); float y=.5+.5*abs(vN.x)+.2*vN.y; vec3 c=vec3(.42,.20,.065)*y*(.5+vP.y)+vec3(1.,.50,.15)*(o*.95+smoothstep(.12,.0,vP.y)*1.3+smoothstep(.86,1.,vP.y)*2.4); gl_FragColor=vec4(mix(c,uTR,max(uFogMix,smoothstep(20.,46.,vD))),1.); }',
      }),
      T.length,
    ),
    M = new THREE.Matrix4(),
    p = new V3();
  T.forEach(([l, b, h, e], i) => {
    place(l, b, THICK, p);
    mm.setMatrixAt(i, M.makeScale(e * 2, h, e * 2).setPosition(p));
  });
  mm.frustumCulled = false;
  G.add(mm);
  // small lights along the coast
  const C = [];
  for (const q of edgeG) {
    let s = 0;
    for (let i = 1; i < q.length; i++) {
      s += Math.hypot(q[i][0] - q[i - 1][0], q[i][1] - q[i - 1][1]);
      if (s > 0.85) {
        s = 0;
        if (q[i][1] < 72 && r() < 0.8) C.push(q[i][0], q[i][1], 0.4 + r());
      }
    }
  }
  for (const [l, b, w] of CITY)
    for (let i = 0; i < 5 + w * 7; i++) {
      const a = r() * 6.28,
        d = r() * (1 + w * 1.1);
      C.push(l + Math.cos(a) * d, b + Math.sin(a) * d * 0.8, 0.35 + r() * 0.8);
    }
  const cp = new Float32Array(C.length),
    ck = new Float32Array(C.length / 3);
  for (let i = 0; i < ck.length; i++) {
    place(C[i * 3], C[i * 3 + 1], THICK + 0.012, p);
    cp.set([p.x, p.y, p.z], i * 3);
    ck[i] = C[i * 3 + 2];
  }
  const cg = new THREE.BufferGeometry();
  cg.setAttribute('position', new THREE.BufferAttribute(cp, 3));
  cg.setAttribute('k', new THREE.BufferAttribute(ck, 1));
  const cu = { uPx: { value: 800 }, uFogMix: fog.uFogMix },
    pointMat = (code, u) =>
      new THREE.ShaderMaterial({
        uniforms: u,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        vertexShader: code,
        fragmentShader: 'varying float vA; void main(){ float d=length(gl_PointCoord-.5); gl_FragColor=vec4(vec3(1.,.56,.19)*1.7*vA*smoothstep(.5,.0,d),1.); }',
      });
  const ch = new THREE.Points(
    cg,
    pointMat(
      'attribute float k; uniform float uPx,uFogMix; varying float vA; void main(){ vec4 v=modelViewMatrix*vec4(position,1.); gl_Position=projectionMatrix*v; float s=.055*k*uPx/-v.z; gl_PointSize=max(s,1.6); vA=k*min(1.,s/1.6)*(1.-uFogMix)*smoothstep(44.,20.,-v.z); }',
      cu,
    ),
  );
  ch.frustumCulled = false;
  G.add(ch);
  // ---------- flight trails ----------
  const trails = FLIGHT.map((R) => {
    const score = 0.1 * Math.sqrt(R.km / 100) * 0.62,
      f = (t, o = new V3()) => {
        const [l, b] = arc(tashkentCity, R, t);
        return place(l, b, THICK + 0.05 + Math.sin(Math.PI * t) * score, o);
      },
      c = new THREE.CatmullRomCurve3(Array.from({ length: 33 }, (_, i) => f(i / 32)));
    const u = { uP: { value: 0 }, uK: { value: 0 }, uV: { value: 0 }, uFogMix: fog.uFogMix },
      m = new THREE.ShaderMaterial({
        uniforms: u,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        vertexShader:
          'varying vec2 vU; varying vec3 vN,vV; void main(){ vU=uv; vec4 v=modelViewMatrix*vec4(position,1.); vN=normalize(normalMatrix*normal); vV=normalize(-v.xyz); gl_Position=projectionMatrix*v; }',
        fragmentShader:
          'varying vec2 vU; varying vec3 vN,vV; uniform float uP,uK,uV,uFogMix; void main(){ float s=vU.x, f=max(dot(vN,vV),0.), white=smoothstep(uP+.004,uP-.004,s), nq=smoothstep(.30,.18,abs(fract(s*42.)-.5))*.16; float head=exp(-max(uP-s,0.)*16.)*white, stream=pow(.5+.5*sin(s*50.-uV*5.),8.)*.35; float a=(white*(.62+stream)+head*2.2)*uK+nq*(1.-white)*uK; gl_FragColor=vec4(vec3(1.,.60,.20)*2.4*a*(.25+.75*f*f)*(1.-uFogMix),1.); }',
      });
    const t = new THREE.Mesh(new THREE.TubeGeometry(c, 120, 0.03, 8), m),
      hq = new THREE.Mesh(new THREE.TubeGeometry(c, 90, 0.1, 8), m.clone());
    hq.material.uniforms = { ...u, uK: { value: 0 } };
    const uh = hq.material.uniforms;
    t.frustumCulled = hq.frustumCulled = false;
    G.add(t, hq);
    return { R, f, u, uh };
  });
  // rings at the destination
  const ring = (R) => {
    const m = new THREE.Mesh(
      new THREE.RingGeometry(0.0, 1, 48).rotateX(-Math.PI / 2),
      new THREE.ShaderMaterial({
        uniforms: { uK: { value: 0 }, uV: { value: 0 }, uFogMix: fog.uFogMix },
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        vertexShader: 'varying vec2 p; void main(){ p=position.xz; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
        fragmentShader:
          'varying vec2 p; uniform float uK,uV,uFogMix; void main(){ float r=length(p), s=fract(uV*.5); float a=smoothstep(.05,.0,abs(r-.32))*1.2+smoothstep(.05,.0,abs(r-.32-s*.6))*(1.-s)+smoothstep(.14,.05,r)*1.6; gl_FragColor=vec4(vec3(1.,.62,.24)*1.7*a*uK*(1.-uFogMix),1.); }',
      }),
    );
    place(R.lon, R.lat, THICK + 0.02, m.position);
    m.scale.setScalar(0.62);
    G.add(m);
    return m;
  };
  const HT = ring(tashkentCity),
    HR = FLIGHT.map(ring);
  // the small light on its way
  const glowDot = new THREE.Mesh(new THREE.SphereGeometry(0.055, 14, 10), new THREE.MeshBasicMaterial({ color: new THREE.Color(1, 0.78, 0.45).multiplyScalar(4) }));
  G.add(glowDot);
  // clouds: soft layers
  const bm = (k) =>
    new THREE.ShaderMaterial({
      uniforms: { uN: { value: +(k * 3.1).toFixed(1) }, uV: { value: k * 7 }, uK: { value: 1 }, uFogMix: fog.uFogMix, uTR: fog.uTR },
      transparent: true,
      depthWrite: false,
      vertexShader: 'varying vec2 u0; void main(){ u0=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
      fragmentShader: `varying vec2 u0; uniform float uV,uK,uFogMix,uN; uniform vec3 uTR; ${NOISE} void main(){ vec2 p=u0*2.-1.; float d=1.-smoothstep(.25,1.,length(p*vec2(1.,1.15))); float a=fb3(vec3(p*2.1+uN,uV*.05)), b=fb3(vec3(p*5.+a*1.5,uV*.08+4.)); float q=smoothstep(.34,.86,a*.7+b*.45+d*.22)*d; vec3 c=mix(vec3(.010,.020,.060),vec3(.075,.115,.25),smoothstep(-.6,.8,p.y+b-.4)); gl_FragColor=vec4(mix(c,uTR,uFogMix),q*.85*uK); }`,
    });
  const cloud = [
    [-9.5, 1.0, 5.5, 9, 4.6],
    [8.8, 0.7, 6.2, 9, 4.2],
    [-13, 1.4, -8, 13, 4.6],
    [12, 1.7, -10, 15, 5],
    [0, 1.6, -17, 20, 4.4],
    [-2.5, 0.3, 8.8, 9, 3.2],
  ].map(([x, y, z, w, h], i) => {
    const o = new THREE.Mesh(new THREE.PlaneGeometry(w, h), bm(i + 1));
    o.position.set(x, y, z);
    o.renderOrder = 3;
    G.add(o);
    return o;
  });

  return {
    G,
    fog,
    trails,
    HT,
    HR,
    glowDot,
    f: place,
    update({ v, clock, px, trail, fogMix, fogMixR, camera, score }) {
      // trail: [{p,k}] for each direction
      fog.uFogMix.value = fogMix;
      fog.uTR.value.copy(fogMixR);
      cu.uPx.value = px;
      pm.color.setRGB(0.107, 0.063, 0.03);
      let most = null;
      trails.forEach((z, i) => {
        z.u.uP.value = trail[i].p;
        z.uh.uP.value = trail[i].p;
        z.u.uK.value = trail[i].k;
        z.uh.uK.value = trail[i].k * 0.16;
        z.u.uV.value = z.uh.uV.value = clock;
        HR[i].material.uniforms.uK.value = trail[i].k * (0.25 + 0.75 * trail[i].p);
        HR[i].material.uniforms.uV.value = clock;
        if (trail[i].k > 0.3 && trail[i].p > 0.001) most = i;
      });
      HT.material.uniforms.uK.value = Math.max(...trail.map((q) => q.k));
      HT.material.uniforms.uV.value = clock + 0.5;
      glowDot.visible = most !== null && fogMix < 0.5;
      if (most !== null) trails[most].f(Math.min(1, trail[most].p), glowDot.position);
      for (const b of cloud) {
        b.material.uniforms.uV.value = clock;
        b.quaternion.copy(camera.quaternion);
      }
    },
  };
}
