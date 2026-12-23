// The graph road: height = speed. The same formula places the body, the road mesh and the measuring line.
import * as THREE from 'three';
import { swap, NOISE, ease, lerp } from '../shared/utils.js';
import { closedSpline, L } from './data.js';

export const X = .32, K = .40, V0 = 85, LANE_GAP = 8, ROAD_HALF = 1.72;       // 1 m = .32 units; 1 km/h = .4 units
export const height = (v) => K * (v - V0);
// outside the lap (before the start, after the finish) the road slowly levels out
const outside = (T, s) => { const n = s < 0 ? 0 : L, d = 4, q = (T.speed(d) - T.speed(-d)) / (2 * d), x = s - n; return T.speed(0) + q * 26 * Math.sign(x) * (1 - Math.exp(-Math.abs(x) / 26)); };
export const shownSpeed = (T, s) => (s >= 0 && s <= L ? T.speed(s) : outside(T, s));
const START = -140, END = 1430, STEP = 2, NS = (END - START) / STEP;
const bend = closedSpline([[0, 0], [150, 0], [250, 0], [330, 1.4], [410, 7], [485, 9.4], [570, 4.6], [640, .7], [700, 0], [780, 0], [860, -.4], [950, -5.5], [1030, -3.6], [1110, 0], [1160, 0]], L);
export const sideways = (s) => (s < 0 || s > L ? 0 : bend(s));
// the lanes come closer toward the finish: both roads enter one ring
export const between = (s) => lerp(LANE_GAP, ROAD_HALF * 2 + .06, ease(1010, 1130, s));

// section: [across -1..1, up, normal(across, up), whether it is on top]
const TOP_U = [-1, -.955, -.90, -.80, -.55, 0, .55, .80, .90, .955, 1], SECTION = [];
const lip = (u) => .15 * ease(.80, 1, Math.abs(u));
for (const u of TOP_U) { const e = .01, d = (lip(u + e) - lip(u - e)) / (2 * e * ROAD_HALF), l = Math.hypot(1, d); SECTION.push([u, lip(u), -d / l, 1 / l, 1]); }
for (let i = 0; i <= 12; i++) { const a = Math.PI * i / 12, u = Math.cos(a), y = -Math.pow(Math.sin(a), .8) * .78 + .15 * (1 - Math.sin(a)); const nx = u * .62, ny = -Math.sin(a) - .05, l = Math.hypot(nx, ny); SECTION.push([u, y, nx / l, ny / l, 0]); }
const NK = SECTION.length, A = new THREE.Vector3(), B = new THREE.Vector3();

export class Track {
  constructor(lap, laneSide) { this.lap = lap; this.laneSide = laneSide; this.g = () => 0; }   // side: 0 = near lane, 1 = far lane
  pointAt(s, o) { return o.set(s * X, lerp(.014, height(shownSpeed(this.lap, s)), this.g(s)), sideways(s) - this.laneSide * between(s)); }
  // unit vectors along the road, sideways and up
  frame(s, t, n, b) {
    this.pointAt(s + 1, A); this.pointAt(s - 1, B); t.subVectors(A, B).normalize();
    const eg = (sideways(s + 14) - 2 * sideways(s) + sideways(s - 14)) / (14 * X) ** 2, og = Math.max(-.42, Math.min(.42, eg * 7)) * this.g(s);
    b.set(0, 1, 0).cross(t).normalize().negate(); n.crossVectors(b, t).normalize();                 // b: toward +z
    A.copy(b); b.multiplyScalar(Math.cos(og)).addScaledVector(n, -Math.sin(og)); n.multiplyScalar(Math.cos(og)).addScaledVector(A, Math.sin(og)); return og;
  }
}

export class Road extends THREE.Mesh {
  constructor(trackLine, color, open) {
    const g = new THREE.BufferGeometry(), n = (NS + 1) * NK, at = (k, d) => { const a = new THREE.BufferAttribute(new Float32Array(n * k), k); if (d) a.setUsage(THREE.DynamicDrawUsage); return a; };
    g.setAttribute('position', at(3, 1)); g.setAttribute('normal', at(3, 1)); g.setAttribute('aQ', at(3)); g.setAttribute('aG', at(1, 1));
    const ix = [];
    for (let i = 0; i < NS; i++) for (let j = 0; j < NK - 1; j++) { if (j === TOP_U.length - 1) continue; const a = i * NK + j, b = a + NK; ix.push(a, a + 1, b, b, a + 1, b + 1); }
    g.setIndex(ix); const q = g.attributes.aQ; for (let i = 0; i <= NS; i++) for (let j = 0; j < NK; j++) q.setXYZ(i * NK + j, SECTION[j][0], START + i * STEP, SECTION[j][4]);
    const u = { uColor: { value: new THREE.Color(color) }, openU: { value: new THREE.Color(open) }, uStart: { value: 0 }, uEnd: { value: 0 }, uRay: { value: 1 }, uBrake: { value: new THREE.Vector3(0, 1, 0) }, uCursor: { value: new THREE.Vector2(0, 0) } };
    const m = new THREE.MeshPhysicalMaterial({ roughness: .5, metalness: .1, clearcoat: .16, clearcoatRoughness: .42, side: THREE.DoubleSide, envMapIntensity: .5 });
    m.onBeforeCompile = (sh) => {
      Object.assign(sh.uniforms, u);
      sh.vertexShader = swap(sh.vertexShader, '#include <common>', '#include <common>\nattribute vec3 aQ; attribute float aG; varying vec3 vK; varying float vG;');
      sh.vertexShader = swap(sh.vertexShader, '#include <begin_vertex>', '#include <begin_vertex>\nvK=aQ; vG=aG;');
      let f = sh.fragmentShader;
      f = swap(f, '#include <common>', `#include <common>\nvarying vec3 vK; varying float vG; uniform vec3 uColor,openU,uBrake; uniform vec2 uCursor; uniform float uStart,uEnd,uRay; vec3 yoE; float yoR;\n${NOISE}
        float fibers(float u,float s,float k){ return n3(vec3(u*k,s*.018,k)); }
        float draw(float u,float a,float w){ float f=fwidth(u)*.75; return exp(-pow(abs(u-a)/(w+f),2.))*w/(w+f*.6); }`);
      f = swap(f, '#include <color_fragment>', `#include <color_fragment>
        { if(vK.y<uStart||vK.y>uEnd) discard; float u=vK.x, au=abs(u), s=vK.y, us=step(.5,vK.z);
          float t1=fibers(u,s,16.), t2=fibers(u+3.,s*1.7,48.), t3=fibers(u,s*.6,5.), uz=smoothstep(.02,.12,fwidth(u)); t2=mix(t2,.5,uz);
          float q=t1*.5+t2*.3+t3*.4;
          vec3 topColor=mix(vec3(.016,.018,.024),uColor*.50,smoothstep(.34,1.0,q+.16*au)); topColor+=openU*.05*pow(t1,3.);
          vec3 underside=mix(vec3(.36,.39,.45),mix(uColor,openU,.16),smoothstep(.25,.85,q*.62+.50*au)); underside*=.35+.95*t2*t1+.35*t1;
          diffuseColor.rgb=mix(underside,topColor,us); yoR=mix(.5,.30+.25*t2,us);
          float pulse=.75+.5*n3(vec3(s*.02,1.,2.));
          float edgeLine=draw(au,.90,.022), halo=exp(-abs(au-.90)*9.);
          float inside=draw(u,.40,.010)*smoothstep(.35,.75,n3(vec3(s*.012,3.,0.)))+draw(u,-.52,.008)*smoothstep(.4,.8,n3(vec3(s*.015,9.,0.)))+draw(u,-.14,.006)*smoothstep(.45,.8,n3(vec3(s*.02,5.,0.)));
          vec3 e=uColor*3.*edgeLine*pulse+openU*2.6*draw(au,.90,.005)+uColor*halo*.30+(uColor*2.4+openU*.5)*inside*.55;
          float threadK=smoothstep(.62,.80,t2)*smoothstep(.35,.7,t1); vec3 eo=uColor*3.*draw(au,.985,.022)*pulse+openU*2.4*draw(au,.99,.005)+uColor*(pow(au,7.)*.55+threadK*.30);
          // brake trace: dark red strokes in the corner
          float ti=uBrake.z*smoothstep(uBrake.x,uBrake.x+14.,s)*(1.-smoothstep(uBrake.y-14.,uBrake.y,s)); e+=vec3(1.,.42,.10)*ti*(draw(au,.40,.045))*.8*us;
          float ku=abs(s-uCursor.x); e+=vec3(1.,.66,.22)*uCursor.y*(exp(-pow(ku/.22,2.))*2.2+exp(-ku*.9)*.22);
          e+=vec3(1.,.62,.28)*exp(-abs(s-1194.)*.045)*(.04+.12*t2)*us;                                    // the glow of the finish ring on the road
          float ch=vG; vec3 lin=uColor*4.2+openU*.55; yoE=mix(lin,mix(eo,e,us),smoothstep(.0,.35,ch))*uRay;
          float up=smoothstep(26.,0.,uEnd-s)*step(uEnd,1400.); yoE+=(uColor*1.5+openU)*up*.8; }`);
      f = swap(f, '#include <roughnessmap_fragment>', 'float roughnessFactor=yoR;'); f = swap(f, '#include <emissivemap_fragment>', 'totalEmissiveRadiance+=yoE;');
      sh.fragmentShader = f;
    };
    m.customProgramCacheKey = () => 'gp-path'; super(g, m); this.u = u; this.trackLine = trackLine; this.frustumCulled = false;
    this.castShadow = false; this.receiveShadow = true; this.meshKey = null;
  }
  // the mesh is computed again only when the key changes
  update(meshKey) {
    if (meshKey === this.meshKey) return; this.meshKey = meshKey;
    const { position: P, normal: N, aG } = this.geometry.attributes, p = P.array, r = N.array, gg = aG.array, T = this.trackLine, c = new THREE.Vector3(), t = new THREE.Vector3(), n = new THREE.Vector3(), b = new THREE.Vector3();
    for (let i = 0, k = 0; i <= NS; i++) {
      const s = START + i * STEP, g = T.g(s), w = lerp(.034, ROAD_HALF, g), h = Math.max(.02, g); T.pointAt(s, c); T.frame(s, t, n, b);
      for (let j = 0; j < NK; j++, k++) {
        const [u, y, nu, ny] = SECTION[j], a = u * w, q = y * h; p[k * 3] = c.x + b.x * a + n.x * q; p[k * 3 + 1] = c.y + b.y * a + n.y * q;
        p[k * 3 + 2] = c.z + b.z * a + n.z * q;
        r[k * 3] = b.x * nu + n.x * ny; r[k * 3 + 1] = b.y * nu + n.y * ny; r[k * 3 + 2] = b.z * nu + n.z * ny; gg[k] = g;
      }
    }
    P.needsUpdate = N.needsUpdate = aG.needsUpdate = true;
  }
}
// puts the car on the road by its two axles
const P1 = new THREE.Vector3(), P2 = new THREE.Vector3(), T1 = new THREE.Vector3(), N1 = new THREE.Vector3(), B1 = new THREE.Vector3(), M = new THREE.Matrix4();
export function place(obj, T, s) {
  T.pointAt(s + 1, P1); T.pointAt(s - 1, P2); const d = 1.42 / (P1.distanceTo(P2) / 2); T.frame(s, T1, N1, B1); T.pointAt(s + d, P1); T.pointAt(s - d, P2);
  obj.position.addVectors(P1, P2).multiplyScalar(.5); T1.subVectors(P1, P2).normalize();
  B1.addScaledVector(T1, -B1.dot(T1)).normalize(); N1.crossVectors(B1, T1);
  obj.quaternion.setFromRotationMatrix(M.makeBasis(T1, N1, B1)); obj.position.addScaledVector(N1, .012);
}
