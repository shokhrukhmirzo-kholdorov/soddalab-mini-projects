// Brass lens: a cast ring pulled along an ellipse, a turning graded ring, side handles and the portal glass
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { pattern } from './noise.js';

// Profile with rounded corners (n: outward, z: forward)
function soften(P, closed, q = 5) {
  const C = [], n = P.length;
  for (let i = 0; i < n; i++) {
    const [x, y, r = 0] = P[i]; if (!r || (!closed && (i === 0 || i === n - 1))) { C.push([x, y]); continue; }
    const A = P[(i - 1 + n) % n], B = P[(i + 1) % n], la = Math.hypot(A[0] - x, A[1] - y), lb = Math.hypot(B[0] - x, B[1] - y), ka = Math.min(r, la * .48) / la, kb = Math.min(r, lb * .48) / lb;
    const a = [x + (A[0] - x) * ka, y + (A[1] - y) * ka], b = [x + (B[0] - x) * kb, y + (B[1] - y) * kb];
    for (let j = 0; j <= q; j++) { const t = j / q, s = 1 - t;
      C.push([s * s * a[0] + 2 * s * t * x + t * t * b[0], s * s * a[1] + 2 * s * t * y + t * t * b[1]]); }
  }
  return C;
}
// Sweep a profile along an ellipse. th: [start, end]; taper(k): narrowing at the ends
function pull(a, b, P, { n = 200, th = [0, Math.PI * 2], narrow = null, closed = true } = {}) {
  const C = soften(P, closed), m = C.length, pos = [], uv = [], ix = []; let lengthSoFar = 0, ox = null;
  for (let i = 0; i <= n; i++) {
    const t = th[0] + (th[1] - th[0]) * i / n, c = Math.cos(t), s = Math.sin(t), l = Math.hypot(c / a, s / b), nx = c / a / l, ny = s / b / l, x = a * c, y = b * s, k = narrow ? narrow(i / n) : 1;
    if (ox) lengthSoFar += Math.hypot(x - ox[0], y - ox[1]); ox = [x, y]; let v = 0;
    for (let j = 0; j <= m; j++) { const q = C[closed ? j % m : Math.min(j, m - 1)], e = C[(Math.min(j, closed ? m : m - 1) + m - 1) % m];
      if (j) v += Math.hypot(q[0] - e[0], q[1] - e[1]); pos.push(x + nx * q[0] * k, y + ny * q[0] * k, q[1] * (narrow ? .35 + .65 * k : 1));
      uv.push(lengthSoFar, v); }
  }
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const p = i * (m + 1) + j, q = p + m + 1; ix.push(p, q, p + 1, q, q + 1, p + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); g.computeVertexNormals();
  const N = g.attributes.normal, single = (p, q) => { const x = N.getX(p) + N.getX(q), y = N.getY(p) + N.getY(q), z = N.getZ(p) + N.getZ(q), l = Math.hypot(x, y, z) || 1;
    N.setXYZ(p, x / l, y / l, z / l); N.setXYZ(q, x / l, y / l, z / l); };
  if (closed) for (let i = 0; i <= n; i++) single(i * (m + 1), i * (m + 1) + m); if (th[1] - th[0] > 6.28) for (let j = 0; j <= m; j++) single(j, n * (m + 1) + j);
  g.lineLength = lengthSoFar; return g;
}

export function brassMat(title, color, r, code = '', add = {}) {
  const m = new THREE.MeshPhysicalMaterial({ color, metalness: 1, roughness: r, clearcoat: .25, clearcoatRoughness: .3 });
  return pattern(m, 'brass19-' + title, `float a=fb3(vP*5.), b=n3(vP*vec3(60.,60.,14.)), c=n3(vP*26.); diffuseColor.rgb*=mix(.80,1.08,smoothstep(.22,.62,a)); slR=mix(1.45,.85,smoothstep(.25,.6,a))*(.85+.3*b); slH=b*.0008+c*.0016;
    float qp=smoothstep(.60,.75,fb3(vP*11.+4.)); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.16,.11,.06),qp*.16); slR+=qp*.35; { ${code} }`, add);
}

// Plain and toothed brass share one shader: only the value of the teeth uniform differs
export function brassPlain(color, r, tooth = 0) {
  return brassMat('base', color, r, 'float e=abs(fract(vQ.x*9.)-.5)*2.; slH+=smoothstep(.15,.85,e)*.014*uTooth; diffuseColor.rgb*=mix(1.,.55+.6*smoothstep(.1,.7,e),uTooth);',
    { uniforms: { uTooth: { value: tooth } }, head: 'uniform float uTooth;' });
}

export function buildLens({ tex, Q }) {
  const g = new THREE.Group(), n = Q.low ? 150 : 240, u = { uTurn: { value: 0 }, uArc: { value: 0 }, uSide: { value: 0 }, uUz: { value: 1 } };
  const brass = brassPlain(0xd9a566, .25), toothed = brassPlain(0xc48f52, .32, 1);
  // graded ring: lines, and dots in place of numbers, slide with the turn uniform; the arc uniform lights the way back
  const degree = brassMat('degree', 0xe0b070, .30, `float N=72., x=(vQ.x/uUz+uTurn)*N, e=abs(fract(x)-.5), id=floor(x), layer=step(mod(id,6.),.5), v=vQ.y; float q=smoothstep(.07,.02,e)*step(.03+.02*(1.-layer),v)*step(v,.135); float nq=smoothstep(.028,.018,length(vec2((e)/N*uUz,v-.165)))*layer;
    float trail=max(q,nq); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.05,.03,.015),trail*.9); slH-=trail*.012; slR+=trail; float th=fract(vQ.x/uUz+.75); uIz=trail*step(th,uArc)+trail*uSide*.28;`, { uniforms: u, head: 'uniform float uTurn,uArc,uSide,uUz; float uIz=0.;' });
  const oldB = degree.onBeforeCompile; degree.onBeforeCompile = (sh) => { oldB(sh);
    sh.fragmentShader = sh.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=vec3(1.,.62,.24)*uIz*3.2;');
    };
  const addMesh = (m) => { const x = new THREE.Mesh(new THREE.BufferGeometry(), m); x.castShadow = x.receiveShadow = true; g.add(x); return x; };
  const M = { tilted: addMesh(brass), degree: addMesh(degree), base: addMesh(brass), tooth: addMesh(toothed), rear: addMesh(brass), arcL: addMesh(brass), arcR: addMesh(brass) };

  const uO = { tT: { value: tex }, uRes: { value: new THREE.Vector2(1, 1) }, uAB: { value: new THREE.Vector2(1, 1) }, uSoft: { value: 0 }, uPortal: { value: 1 }, uMirror: { value: 1 }, uBright: { value: 0 }, uPhase: { value: 0 } };
  const pane = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.ShaderMaterial({ uniforms: uO, transparent: true, side: THREE.DoubleSide, vertexShader: 'varying vec2 vP; varying vec3 vN,vV; void main(){ vP=position.xy; vec4 mv=modelViewMatrix*vec4(position,1.); vN=normalMatrix*normal; vV=-mv.xyz; gl_Position=projectionMatrix*mv; }', fragmentShader: `
    uniform sampler2D tT; uniform vec2 uRes,uAB; uniform float uSoft,uPortal,uMirror,uBright,uPhase; varying vec2 vP; varying vec3 vN,vV;
    void main(){ vec2 e=vP/uAB; float r=length(e); vec2 uv=gl_FragCoord.xy/uRes, y=normalize(e+1e-5); float q=pow(r,7.)*uMirror; vec2 ko=vec2(uRes.y/uRes.x,1.);
      vec3 c=vec3(0.); float w=0.; vec2 o=y*ko*q*.036;
      if(uSoft>.002){ for(int i=0;i<20;i++){ float fi=float(i), rr=sqrt((fi+.5)/20.)*uSoft*.022, a=fi*2.39996; vec2 s=uv-o+vec2(cos(a),sin(a))*ko*rr; c+=min(texture2D(tT,s).rgb,vec3(6.)); w+=1.; } c/=w; }
      else c=vec3(texture2D(tT,uv-o*.94).r,texture2D(tT,uv-o).g,texture2D(tT,uv-o*1.06).b);
      c*=mix(1.,.35,smoothstep(.80,1.,r)*uMirror);
      float a=atan(e.y,e.x), l1=exp(-pow((r-.915)*30.,2.))*pow(max(cos(a-2.35),0.),5.), l2=exp(-pow((r-.93)*38.,2.))*pow(max(cos(a+.72),0.),6.), l3=exp(-pow((r-.80)*13.,2.))*pow(max(cos(a-2.2),0.),14.);
      vec3 ak=(vec3(1.,.66,.34)*l1*.55+vec3(.40,.60,1.)*l2*.32+vec3(.8,.78,.9)*l3*.10+vec3(1.,.70,.38)*exp(-pow((r-.985)*70.,2.))*.25)*uMirror;
      float f=pow(1.-abs(dot(normalize(vN),normalize(vV))),3.); vec3 sh=vec3(.010,.014,.030)+vec3(.16,.20,.34)*f*.5;
      float hq=exp(-pow((r-.34)*22.,2.))*.5+exp(-pow((r-.56)*30.,2.))*.28+exp(-pow((r-.77)*40.,2.))*.18+exp(-r*r*34.)*2.0; sh+=vec3(1.,.50,.15)*hq*uBright*(.94+.06*sin(uPhase)); sh+=ak*.6;
      gl_FragColor=vec4(mix(sh,c+ak,uPortal),mix(clamp(.42+f*.4+hq*uBright*.6+dot(ak,vec3(.5)),0.,1.),1.,uPortal)); }` }));
  pane.renderOrder = 5; g.add(pane);

  // side handle: collar, neck, toothed head. It turns around its own X axis
  const onHandle = (side) => {
    const k = new THREE.Group(), lat = (P, m, s = 40) => { const x = new THREE.Mesh(new THREE.LatheGeometry(soften(P, false, 4).map(([r, y]) => new THREE.Vector2(r, y)), s).rotateZ(-Math.PI / 2), m);
      x.castShadow = x.receiveShadow = true; return x; };
    k.add(lat([[0, -.02], [.40, -.02, .02], [.40, .06, .03], [.30, .09, .03], [.27, .15, .03], [.17, .17, .03], [.155, .30, .02], [.22, .33, .025], [.22, .40, .03], [.15, .43, .02], [.15, .50], [0, .50]], brass));
    const start = new THREE.Group(), sh = new THREE.Shape(), T = 44; for (let i = 0; i <= T * 4; i++) { const f = i / (T * 4) * Math.PI * 2, r = .345 + .022 * Math.max(-.6, Math.min(.6, Math.sin(f * T))) / .6;
      i ? sh.lineTo(Math.cos(f) * r, Math.sin(f) * r) : sh.moveTo(r, 0); }
    const b = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: .20, bevelEnabled: true, bevelSize: .022, bevelThickness: .03, bevelSegments: 3, curveSegments: 1 }).rotateY(Math.PI / 2).translate(.52, 0, 0), brass);
    b.castShadow = true; start.add(b, lat([[0, .77], [.13, .77, .02], [.13, .79], [.27, .785, .02], [.29, .76, .01], [.29, .74]].reverse(), brass));
    const o = lat([[0, .81], [.09, .80, .03], [.12, .76]].reverse(), brass, 24); start.add(o); k.add(start); k.head = start;
    if (side < 0) k.rotation.y = Math.PI; g.add(k); return k;
  };
  const tL = onHandle(-1), tR = onHandle(1), boltG = new THREE.SphereGeometry(.036, 14, 8), bolts = addMesh(brass);
  const flyMark = new THREE.Mesh(new THREE.LatheGeometry(soften([[0, -.30], [.045, -.29, .03], [.075, -.24, .03], [.04, -.19, .02], [.05, -.15, .02], [.13, -.12, .02], [.13, -.05, .02], [.09, -.02, .01], [.09, .06]], false, 4).map(([r, y]) => new THREE.Vector2(r, y)), 28), brass);
  flyMark.castShadow = true; g.add(flyMark);

  const L = { group: g, pane, u, uO, a: 1, b: 1 };
  L.fit = (a, b) => {
    if (L.a === a && L.b === b) return; L.a = a; L.b = b; uO.uAB.value.set(a, b); const al = (m, x) => { m.geometry.dispose(); m.geometry = x; };
    al(M.tilted, pull(a, b, [[-.015, -.24, .01], [-.015, .10, .02], [.0, .135, .02], [.035, .135, .02], [.045, .10], [.045, -.24, .01]], { n }));
    const d = pull(a, b, [[.045, .10], [.050, .150, .008], [.225, .195, .012], [.235, .12]], { n, closed: false }); u.uUz.value = d.lineLength;
    al(M.degree, d);
    al(M.base, pull(a, b, [[.225, .10], [.235, .20, .02], [.255, .225, .02], [.285, .20, .02], [.290, .165, .01], [.315, .215, .05], [.395, .225, .07], [.440, .13, .06], [.415, .06, .02], [.225, .02]], { n }));
    al(M.tooth, pull(a, b, [[.24, .06], [.415, .055, .02], [.445, .02, .02], [.445, -.05, .02], [.415, -.08, .02], [.24, -.085]], { n: n * 2 }));
    al(M.rear, pull(a, b, [[.04, -.08], [.40, -.08, .03], [.43, -.14, .05], [.37, -.21, .04], [.30, -.20, .02], [.27, -.25, .03], [.04, -.25, .02]], { n }));
    const narrow = (k) => Math.pow(Math.sin(Math.PI * Math.min(1, Math.max(0, k))), .55), P = [[.30, -.17, .02], [.30, .27, .04], [.56, .24, .06], [.62, .10, .04], [.62, -.05, .04], [.56, -.17, .04]];
    al(M.arcR, pull(a, b, P, { n: 60, th: [-.62, .62], narrow })); al(M.arcL, pull(a, b, P, { n: 60, th: [Math.PI - .62, Math.PI + .62], narrow }));
    const s = new THREE.Shape(); s.absellipse(0, 0, a + .02, b + .02, 0, Math.PI * 2); al(pane, new THREE.ShapeGeometry(s, 80));
    tL.position.set(-a - .60, 0, .02); tR.position.set(a + .60, 0, .02); flyMark.position.set(0, -b - .42, .02);
    const T = [];
    for (const t of [-.40, -.24, .24, .40]) for (const y of [1, -1]) { const c = Math.cos(t) * y, q = Math.sin(t), l = Math.hypot(c / a, q / b);
      T.push(boltG.clone().translate(a * c + c / a / l * .45, b * q + q / b / l * .45, .245));
    }
    al(bolts, mergeGeometries(T));
  };
  L.update = ({ turn, handle, arc, side, phase }) => { u.uTurn.value = turn; u.uArc.value = arc; u.uSide.value = side; uO.uPhase.value = phase;
    tL.head.rotation.x = handle; tR.head.rotation.x = handle; };
  return L;
}
export { soften };
