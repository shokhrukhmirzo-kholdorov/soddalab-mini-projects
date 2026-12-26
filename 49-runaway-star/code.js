// The line of code, the golden star (*), its trail, and the teal braces { }
import * as THREE from 'three';
import { pattern, lerp, ease } from './utils.js';
import { roundedRect, frame } from './fields.js';
import { glowSprite } from './nature.js';

const MONO = 'Consolas, "Cascadia Mono", "SF Mono", Menlo, "Roboto Mono", "DejaVu Sans Mono", monospace';
const PARTS = [['import  ', '#5fe3ff', 1], ['*', '#ffc24a', 0], ['  as ', '#c79bff', 0], ['THREE', '#5ff0b0', 0], [' from ', '#c79bff', 0], ["'three'", '#8df58a', 0]];
export const LINE = { width: 3.66, height: .72 };

export function buildCodeLine({ Q }) {
  const G = new THREE.Group(), { width, height } = LINE;
  const g = new THREE.ExtrudeGeometry(roundedRect(width, height, .13), { depth: .1, bevelEnabled: true, bevelSize: .018, bevelThickness: .018, bevelSegments: 3, curveSegments: 10 }); g.translate(0, 0, -.12);
  const m = new THREE.MeshPhysicalMaterial({ color: 0x060b1c, roughness: .16, metalness: .2, clearcoat: 1, clearcoatRoughness: .08, envMapIntensity: 1.1, transparent: true, opacity: .9 });
  const p = new THREE.Mesh(g, m); p.castShadow = true; G.add(p);
  const rimM = new THREE.MeshStandardMaterial({ color: 0x9fd8ff, metalness: .6, roughness: .25, emissive: 0x58b8ff, emissiveIntensity: .75 }), h = new THREE.Mesh(frame(width + .02, height + .02, .135, .018, .03), rimM); h.position.z = .008; G.add(h);
  const W = 2048, H = Math.round(W * height / width), k = Q.text, c = document.createElement('canvas'); c.width = W * k; c.height = H * k; const x = c.getContext('2d'); x.scale(k, k);
  const all = PARTS.map((q) => q[0]).join(''), f = (o, i) => `${i ? 'italic ' : ''}bold ${o}px ${MONO}`; x.font = f(100); const o = 1860 / x.measureText(all).width * 100; x.textBaseline = 'middle';
  let X = (W - 1860) / 2, starX = 0; const Y = H * .53;
  PARTS.forEach(([t, r, i]) => { x.font = f(o, i); const w = x.measureText(t).width; if (t === '*') starX = X + w / 2; else { x.shadowColor = r; x.shadowBlur = 7 * k; x.fillStyle = r; x.fillText(t, X, Y); x.shadowBlur = 0; x.fillText(t, X, Y); } X += w; });
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  const textM = new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, color: new THREE.Color(1.06, 1.06, 1.06), fog: false }), y = new THREE.Mesh(new THREE.PlaneGeometry(width, height), textM); y.position.z = .022; y.renderOrder = 3; G.add(y);
  const sx = (starX / W - .5) * width, home = new THREE.Vector3(sx, 0, .075);
  const caret = new THREE.Mesh(new THREE.PlaneGeometry(.022, .33), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.2, 1.5, .55), transparent: true, depthWrite: false })); caret.position.set(sx, 0, .03); caret.renderOrder = 3; G.add(caret);
  const glow = glowSprite(0xffb040, 1, 1); glow.position.set(sx, 0, .1); G.add(glow);
  return { group: G, home, update(s, { home: present, hit }) {   // present: the star is in its place (0..1), hit: the shock of the landing
    caret.material.opacity = (1 - present) * (s.clock * 1.5 % 1 < .55 ? 1 : .08); glow.scale.set(1.1 + hit * 2.6, .8 + hit * .8, 1); glow.material.opacity = .42 * present + hit * .9;
    rimM.emissiveIntensity = .75 + hit * 3 + .2 * s.wave(3); textM.color.setScalar(1.55 + hit * .9); } };
}

// limits the output color, so that a bright edge stays smooth under MSAA
export function clampLight(mat, m) {
  const o = mat.onBeforeCompile, k = mat.customProgramCacheKey; mat.onBeforeCompile = (sh, r) => { o.call(mat, sh, r); sh.fragmentShader = sh.fragmentShader.replace('#include <opaque_fragment>', `outgoingLight=min(outgoingLight,vec3(${m.toFixed(2)}));\n#include <opaque_fragment>`); };
  mat.customProgramCacheKey = () => k.call(mat) + '-ch' + m; return mat;
}

// soft dark shade behind a text
export function softShade(m) {
  const { width: w, height: h } = m.geometry.parameters, c = document.createElement('canvas'), x = c.getContext('2d'), W = c.width = 256, H = c.height = 96, d = x.createImageData(W, H);
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const a = Math.max(0, Math.abs(i + .5 - W / 2) / (W / 2) - .55) / .45, b = Math.abs(j + .5 - H / 2) / (H / 2); d.data[(j * W + i) * 4 + 3] = 255 * ease(1, .25, Math.hypot(a, b)); }
  x.putImageData(d, 0, 0); const f = new THREE.Mesh(new THREE.PlaneGeometry(w * 1.3, h * 1.7), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), color: 0x02040c, transparent: true, depthWrite: false, depthTest: false, fog: false }));
  f.position.z = -.03; f.renderOrder = 2; m.add(f); return f;
}

// a blunt six-pointed star, radius 1
export function buildStar() {
  const s = new THREE.Shape(), w0 = .098, w1 = .135, L = 1, rc = .085; let first = 1;
  for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3 + Math.PI / 2, c = Math.cos(a), n = Math.sin(a), q = (u, v) => [c * u - n * v, n * u + c * v];
    const inner = q(w0 / Math.tan(Math.PI / 6), -w0); if (first) { s.moveTo(...inner); first = 0; } else s.lineTo(...inner);
    for (const y of [-1, 1]) for (let j = 0; j <= 7; j++) { const b = Math.PI / 2 * (y < 0 ? j / 7 - 1 : j / 7); s.lineTo(...q(L - rc + Math.cos(b) * rc, y * (w1 - rc) + Math.sin(b) * rc)); } }
  s.closePath(); const g = new THREE.ExtrudeGeometry(s, { depth: .10, bevelEnabled: true, bevelSize: .095, bevelThickness: .12, bevelSegments: 8, bevelOffset: -.075 }); g.translate(0, 0, -.05); g.computeVertexNormals();
  const m = clampLight(pattern(new THREE.MeshPhysicalMaterial({ color: 0xffbe3a, metalness: 1, roughness: .22, clearcoat: 1, clearcoatRoughness: .06, envMapIntensity: 1.5, emissive: 0xffffff, emissiveIntensity: 1 }), 'runaway-star', `float a=fb3(vP*4.), b=n3(vP*70.), l=length(vP.xy), q=exp(-l*l*3.2), y=smoothstep(.2,1.,abs(vNo.z)); diffuseColor.rgb*=.9+.2*a; slR=.75+.7*a; slH=b*.0012;
    totalEmissiveRadiance*=mix(vec3(.85,.36,.025)*(.55+.45*y)*(.75+.5*a),vec3(2.6,1.75,.42),q);`), 2.6);
  const G = new THREE.Group(), o = new THREE.Mesh(g, m); o.castShadow = true; G.add(o);
  const h1 = glowSprite(0xffac38, 4.4, .5), h2 = glowSprite(0xffd070, 1.7, .3); [h1, h2].forEach((h) => { h.position.z = -.25; G.add(h); });
  return { group: G, body: o, mat: m, h1, h2 };
}

// trail: a strip along the path; every point knows the time it was born
export function buildTrail(path, t0, t1, n, width = .11) {
  const p = [], q = [], a = [], ix = [], A = new THREE.Vector3(), B = new THREE.Vector3(), O = new THREE.Vector3(); let len = 0;
  for (let i = 0; i <= n; i++) { const t = lerp(t0, t1, i / n); path(t, A); if (i) len += A.distanceTo(O); O.copy(A); path(Math.min(t1, t + .012), B); if (A.distanceTo(B) < 1e-5) { path(t - .012, B); B.subVectors(A, B); } else B.sub(A); B.normalize(); for (const s of [-1, 1]) { p.push(A.x, A.y, A.z); q.push(B.x, B.y, B.z); a.push(s, t, len); } if (i < n) { const k = i * 2; ix.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('aQ', new THREE.Float32BufferAttribute(q, 3)); g.setAttribute('aA', new THREE.Float32BufferAttribute(a, 3)); g.setIndex(ix);
  const u = { uT: { value: 0 }, uK: { value: 1 }, uE: { value: width }, uLife: { value: 99 } }, m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: u,
    vertexShader: 'attribute vec3 aQ,aA; uniform float uE,uT; varying vec3 vA; varying float vE; void main(){ vec4 m=modelViewMatrix*vec4(position,1.); vec3 q=normalize((modelViewMatrix*vec4(aQ,0.)).xyz); vec3 n=normalize(cross(q,normalize(m.xyz))); float y=uT-aA.y; float e=uE*(1.+.7*exp(-max(y,0.)*4.)); m.xyz+=n*aA.x*e; vE=aA.x*e; vA=aA; gl_Position=projectionMatrix*m; }',
    fragmentShader: `uniform float uT,uK,uLife; varying vec3 vA; varying float vE; float h2(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
      float grains(vec2 p,float limit){ vec2 i=floor(p); float h=h2(i); if(h<limit) return 0.; vec2 f=fract(p)-.5-(vec2(h2(i+7.3),h2(i+19.1))-.5)*.5; float r=length(f)/(.13+.17*h2(i+3.7)), m=.5+.5*sin(uT*.38080*floor(10.+h2(i+31.)*26.)+h*91.); return smoothstep(1.,.15,r)*(.25+2.2*m*m*m); }
      void main(){ float y=uT-vA.y; if(y<0.) discard; float r=abs(vA.x), young=exp(-y*2.2), edge=exp(-r*r*5.)*(1.-r*r), l=exp(-pow(vE/.0085,2.));
        float a=grains(vec2(vA.z,vE)/.034+3.,.42)+grains(vec2(vA.z,vE)/.055+40.,.62-.25*young)*1.2;
        vec3 c=vec3(1.,.50,.10)*l*(.35+1.5*young)+mix(vec3(1.,.50,.09),vec3(1.,.78,.36),min(1.,a*.45))*a*edge*(.75+1.4*young)+vec3(1.,.42,.07)*edge*(.02+.22*young);
        gl_FragColor=vec4(min(c*uK*smoothstep(0.,.03,y)*(vA.y<1.8?1.-smoothstep(.35,1.0,y):1.)*(1.-smoothstep(uLife*.3,uLife,y)),vec3(2.4)),1.); }` }));
  m.frustumCulled = false; m.renderOrder = 4; return { mesh: m, u };
}

// glass brace: side -1 is "{", 1 is "}"
export function buildBrace(side, height = 3.9) {
  const b = height / 2, N = [[.30, b], [.12, b - .07], [.03, b - .3], [.0, b - .7], [0, .72], [-.02, .36], [-.08, .14], [-.21, 0]], P = [...N, ...N.slice(0, -1).reverse().map(([x, y]) => [x, -y])].map(([x, y]) => new THREE.Vector3(-x * side, y, 0));
  const curve = new THREE.CatmullRomCurve3(P, false, 'centripetal'), g = new THREE.TubeGeometry(curve, 150, .088, 14, false), p = g.attributes.position;
  const len = curve.getLength(), C = new THREE.Vector3();   // round ends, thicker in the middle
  for (let i = 0; i <= 150; i++) { curve.getPointAt(i / 150, C); const d = Math.min(i, 150 - i) / 150 * len, y = Math.min(1, d / .1), k = Math.sqrt(1 - (1 - y) ** 2) * lerp(.8, 1.16, ease(0, 1.1, d)); for (let j = 0; j <= 14; j++) { const n = i * 15 + j; p.setXYZ(n, C.x + (p.getX(n) - C.x) * k, C.y + (p.getY(n) - C.y) * k, C.z + (p.getZ(n) - C.z) * k * .6); } }
  g.computeVertexNormals(); const u = { uOpen: { value: 0 }, uGain: { value: 1 }, uPhase: { value: 0 }, uStay: { value: 1 } }, m = new THREE.ShaderMaterial({ transparent: true, uniforms: u,
    vertexShader: 'varying vec3 vN,vV,vP; void main(){ vP=position; vec4 m=modelViewMatrix*vec4(position,1.); vN=normalize(normalMatrix*normal); vV=normalize(-m.xyz); gl_Position=projectionMatrix*m; }',
    fragmentShader: `uniform float uOpen,uGain,uPhase; varying vec3 vN,vV,vP; float h3(vec3 p){ p=fract(p*.1031); p+=dot(p,p.zyx+31.32); return fract((p.x+p.y)*p.z); }
      void main(){ float k=(vP.y+${b.toFixed(2)})/${height.toFixed(2)}; if(k>uOpen) discard; vec3 n=normalize(vN), R=reflect(-vV,n); float f=1.-max(dot(n,vV),0.), l=pow(max(dot(R,normalize(vec3(-.5,.75,.6))),0.),60.), l2=pow(max(dot(R,normalize(vec3(.8,-.1,.5))),0.),22.);
      float rimGlow=smoothstep(.50,.66,f)*smoothstep(1.,.86,f), flow=.5+.5*sin(k*20.-uPhase*56.549), glitter=0.; for(int i=0;i<2;i++){ vec3 q=vP*(i==0?34.:58.), c0=floor(q); float h=h3(c0+float(i)*17.); vec3 d=fract(q)-.5; glitter+=step(.72,h)*smoothstep(.42,.05,length(d.xy))*pow(.5+.5*sin(uPhase*6.2832*floor(6.+h3(c0+5.)*16.)+h*77.),3.); }
      vec3 c=vec3(.0,.33,.19)*(1.05-.65*f)+vec3(.0,.20,.12)*flow+vec3(.06,1.25,.78)*rimGlow*1.15+vec3(.40,1.5,.95)*glitter*.95+vec3(.7,1.,.85)*l*.8+vec3(.2,.9,.6)*l2*.15; c+=vec3(.5,2.4,1.6)*smoothstep(.07,0.,uOpen-k)*(1.-smoothstep(.93,1.,uOpen)); gl_FragColor=vec4(min(c,vec3(1.7))*uGain,.96*min(uGain,1.)); }` });
  const G = new THREE.Group(); [g].forEach((q) => { const o = new THREE.Mesh(q, m); o.renderOrder = 2; G.add(o); });
  // while the brace dissolves its depth moves back smoothly, so the sparks behind it and the focus change without a jump
  const depth = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, colorWrite: false, uniforms: u, vertexShader: 'varying float vY; void main(){ vY=position.y; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `uniform float uOpen,uStay; varying float vY; void main(){ if((vY+${b.toFixed(2)})/${height.toFixed(2)}>uOpen) discard; gl_FragDepth=mix(1.,gl_FragCoord.z,uStay); gl_FragColor=vec4(0.); }` })); depth.renderOrder = 2; depth.visible = false; G.add(depth);
  const glow = glowSprite(0x18d890, 1, .3); glow.scale.set(1.1, height * 1.25, 1); glow.position.z = -.2; G.add(glow);
  return { group: G, u, mat: m, depth, glow, curve };
}
