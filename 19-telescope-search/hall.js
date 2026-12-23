// Hall of the observatory: arched windows, ribs of the dome, wooden desk, engraved brass disc and instruments
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { wood, mulberry32 } from '../shared/utils.js';
import { pattern, fastNoise } from './noise.js';
import { arch } from './desert.js';
import { brassMat, brassPlain, soften } from './lens.js';

export const DESK_Y = -2.0;
const joinParts = (L) => mergeGeometries(L.map((x) => { const y = x.index ? x.toNonIndexed() : x;
  for (const k of Object.keys(y.attributes)) if (!['position', 'normal', 'uv'].includes(k)) y.deleteAttribute(k); return y; }));
const lat = (P, s = 40) => new THREE.LatheGeometry(soften(P, false, 5).map(([r, y]) => new THREE.Vector2(Math.max(r, 0), y)), s);
const slab = (w, h, d, r = .03) => { const s = new THREE.Shape(), x = w / 2 - r, y = h / 2 - r; s.moveTo(-x, -y); s.lineTo(x, -y); s.lineTo(x, y);
  s.lineTo(-x, y); s.closePath(); return new THREE.ExtrudeGeometry(s, { depth: d - 2 * r, bevelEnabled: true, bevelSize: r, bevelThickness: r, bevelSegments: 3 }).translate(0, 0, -d / 2 + r);
  };

export function buildHall({ Q }) {
  const g = new THREE.Group(), shadow = (m, c = true) => { m.castShadow = c; m.receiveShadow = true; return m;
    }, T = 18, RZ = 13, pw = 2 * RZ * Math.tan(Math.PI / T), PY = -4.6;
  // ---------- wall and dome ----------
  const devM = pattern(new THREE.MeshStandardMaterial({ color: 0x4a3022, roughness: .7 }), 'hall19', `float a=fb3(vP*vec3(.9,.5,.9)); diffuseColor.rgb*=.65+.7*a; float f=vP.y+${(-PY).toFixed(2)}; float c=smoothstep(.04,.0,abs(fract(f*.9)-.5)-.45); slH=c*.01; uPath=exp(-abs(f-3.4)*.75);`, { head: 'float uPath=0.;' });
  const eB = devM.onBeforeCompile; devM.onBeforeCompile = (sh) => { eB(sh);
    sh.fragmentShader = sh.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\nvec3 vq=vP; float vb=atan(vq.x,-vq.z); float vk=pow(abs(cos(vb*9.)),22.); totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.,.50,.18)*(.05+2.0*vk*uPath);');
    };
  const D = [], M4 = (i, f = 0) => new THREE.Matrix4().makeRotationY(Math.PI - (i + f) / T * Math.PI * 2);
  const room = (x, m) => x.applyMatrix4(m), rom = [];
  for (let i = -5; i <= 5; i++) {
    const m = M4(i).multiply(new THREE.Matrix4().makeTranslation(0, PY, RZ)); D.push(room(arch(pw + .02, 9.4, 3.1, 7.7, .45, 1.15), m.clone()));
    D.push(room(arch(3.7, 8.15, 3.12, 7.72, .18, .9).translate(0, 0, -.14), m.clone()));
    for (const x of [-.78, 0, .78]) rom.push(room(new THREE.BoxGeometry(.07, 7.2, .08).toNonIndexed().translate(x, 4.4, .2), m.clone()));
    for (let y = 2; y < 7.6; y += 1.05) rom.push(room(new THREE.BoxGeometry(3.1, .06, .08).toNonIndexed().translate(0, y, .2), m.clone()));
    const u = M4(i, .5).multiply(new THREE.Matrix4().makeTranslation(0, PY, RZ * 1.012 - .25));
    D.push(room(slab(.62, 9.2, .46, .05).translate(0, 4.6, 0), u.clone()), room(slab(.86, .55, .66, .06).translate(0, .3, 0), u.clone()), room(slab(.84, .30, .64, .05).translate(0, 8.35, 0), u.clone()), room(slab(.98, .22, .76, .05).translate(0, 8.66, 0), u.clone()));
  }
  for (const [r, y, q] of [[RZ - .1, 9.35, .34], [RZ - .35, 9.8, .22], [RZ - .2, 9.62, .16]]) D.push(new THREE.TorusGeometry(r, q, 10, 90).rotateX(Math.PI / 2).translate(0, PY + y, 0));
  g.add(new THREE.Mesh(joinParts(D), devM));
  const brass = brassPlain(0xa8743a, .34), G = [], H = 9.4; for (let i = 0; i < T; i++) G.push(new THREE.TorusGeometry(1, .02, 8, 30, Math.PI / 2).scale(RZ - .3, H, (RZ - .3)).rotateY(i / T * Math.PI * 2 + Math.PI / T).translate(0, PY + 9.8, 0));
  for (const t of [.28, .56, .84, 1.12]) G.push(new THREE.TorusGeometry((RZ - .3) * Math.cos(t), .07, 8, 80).rotateX(Math.PI / 2).translate(0, PY + 9.8 + H * Math.sin(t), 0));
  g.add(new THREE.Mesh(joinParts(G), brass), new THREE.Mesh(joinParts(rom), new THREE.MeshStandardMaterial({ color: 0x2c1d14, roughness: .6 })));
  const floor = new THREE.Mesh(new THREE.CircleGeometry(RZ, 60).rotateX(-Math.PI / 2).translate(0, PY, 0), new THREE.MeshStandardMaterial({ color: 0x1c100b, roughness: .38 }));
  g.add(floor);
  // wall lamps
  const CH = [], background = new THREE.InstancedMesh(new THREE.SphereGeometry(.13, 14, 10), new THREE.MeshBasicMaterial({ color: new THREE.Color(5, 2.5, .9) }), 10);
  for (let i = -5; i < 5; i++) { const m = M4(i, .5).multiply(new THREE.Matrix4().makeTranslation(0, PY + 3.5, RZ - .72)); background.setMatrixAt(i + 5, m);
    CH.push(room(lat([[0, -.34], [.05, -.3, .02], [.08, -.2, .03], [.2, -.12, .03], [.22, -.08]], 16), m.clone()), room(new THREE.CylinderGeometry(.03, .03, .5, 8).rotateX(Math.PI / 2).translate(0, -.24, .25), m.clone()));
    } g.add(background, new THREE.Mesh(joinParts(CH), brass));

  // ---------- desk ----------
  const oil = fastNoise(wood(0x6a2c14, 'x', { density: .55, snow: .42, r: .30, lacquer: 1 })), S = new THREE.Group(); g.add(S);
  const plank = shadow(new THREE.Mesh(slab(17, .20, 6.6, .06).translate(0, DESK_Y - .10, -.55), oil), false), under = shadow(new THREE.Mesh(joinParts([slab(16.7, .12, 6.35, .05).translate(0, DESK_Y - .26, -.55), slab(16.2, .85, 5.9, .04).translate(0, DESK_Y - .72, -.55), slab(16.5, .10, 6.15, .04).translate(0, DESK_Y - 1.12, -.55)]), oil));
  S.add(plank, under);
  const uD = { uSide: { value: 0 }, uAy: { value: 0 } }, dM = brassMat('disc', 0xc08a48, .36, `float r=length(vP.xz)/1.75, a=atan(vP.z,vP.x)/6.2831853+.5; float trail=0.; for(int i=0;i<8;i++){ float R=i<4?.17+float(i)*.105:.60+float(i-4)*.112; trail=max(trail,smoothstep(.007,.003,abs(r-R))); }
    float t1=abs(fract(a*72.)-.5), t2=abs(fract(a*180.)-.5); trail=max(trail,smoothstep(.10,.05,t1)*step(.72,r)*step(r,.765)); trail=max(trail,smoothstep(.16,.08,t2)*step(.94,r)*step(r,.97));
    vec2 q=vec2(fract(a*24.)-.5,(r-.885)*13.); float id=floor(a*24.); float w=h12(vec2(id,3.)); float be=min(abs(length(q*vec2(1.,1.))-.24),abs(q.x*(w>.5?1.:-1.)+q.y*(w-.4))+step(.32,length(q))); trail=max(trail,smoothstep(.055,.025,be)*step(.845,r)*step(r,.925));
    vec2 q2=vec2(fract(a*12.)-.5,(r-.655)*9.); trail=max(trail,smoothstep(.04,.015,abs(length(q2)-.16))*step(.6,r)*step(r,.71)); slH-=trail*.02; diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.10,.055,.02),trail*.8); slR+=trail*.8; uIz=trail*exp(-r*2.2)*1.6+exp(-r*r*70.)*2.2+exp(-r*5.)*.16;`, { uniforms: uD, head: 'uniform float uSide; float uIz=0.;' });
  const dB = dM.onBeforeCompile; dM.onBeforeCompile = (sh) => { dB(sh);
    sh.fragmentShader = sh.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=vec3(1.,.55,.18)*uIz*uSide;');
    };
  const disc = shadow(new THREE.Mesh(lat([[1.80, 0], [1.80, .045, .02], [1.72, .055, .01], [1.70, .035, .005], [0, .035]], 120), dM), false);
  disc.position.set(0, DESK_Y, .15); S.add(disc);

  // ---------- instruments ----------
  const left = new THREE.Group(), right = new THREE.Group(), rear = new THREE.Group(); S.add(left, right, rear);
  const leather = (c) => pattern(new THREE.MeshPhysicalMaterial({ color: c, roughness: .55, clearcoat: .35, clearcoatRoughness: .45 }), 'leather19', 'float a=fb3(vP*4.), b=crack(vP*24.); diffuseColor.rgb*=.6+.75*a; slH=smoothstep(0.,.25,b)*.004; slR=1.2-.4*a;');
  const sheet = pattern(new THREE.MeshStandardMaterial({ color: 0xc9a878, roughness: .9 }), 'sheet19', 'float s=n3(vec3(vP.x*1.5,vP.y*190.,vP.z*1.5)); diffuseColor.rgb*=.55+.55*s; slH=s*.004;');
  const book = (w, h, d, c, x, y, z, a) => {
    const k = new THREE.Group(), t = .035, m = leather(c), um = new THREE.Shape(); um.absellipse(0, 0, .11, h / 2, -Math.PI / 2, Math.PI / 2);
    k.add(shadow(new THREE.Mesh(joinParts([slab(w, t, d, .012).translate(0, h / 2 - t / 2, 0), slab(w, t, d, .012).translate(0, -h / 2 + t / 2, 0), new THREE.ExtrudeGeometry(um, { depth: w, bevelEnabled: false, curveSegments: 14 }).rotateY(-Math.PI / 2).translate(w / 2, 0, 0).rotateY(0).applyMatrix4(new THREE.Matrix4().makeRotationY(0)).translate(0, 0, d / 2 - .01)]), m)));
    // the spine faces forward (z+): gilded bands across it
    k.add(shadow(new THREE.Mesh(new THREE.BoxGeometry(w - .06, h - 2 * t, d - .08).translate(0, 0, -.03), sheet)));
    const z0 = []; for (const q of [-.42, -.33, -.12, .12, .33, .42]) { const e = new THREE.TorusGeometry(1, .012, 6, 20, Math.PI).rotateZ(-Math.PI / 2).scale(.118, h / 2 + .004, 1).rotateY(-Math.PI / 2).translate(q * w, 0, d / 2 - .01);
      z0.push(e); } k.add(new THREE.Mesh(joinParts(z0), brass));
    k.position.set(x, y + h / 2, z); k.rotation.y = a; return k;
  };
  left.add(book(1.95, .52, 1.35, 0x4a1c12, 0, DESK_Y, 0, .10), book(1.75, .44, 1.2, 0x37201a, -.05, DESK_Y + .52, -.02, -.05));
  const glob = new THREE.Group(), er = pattern(new THREE.MeshPhysicalMaterial({ color: 0xa06a34, metalness: .85, roughness: .38, clearcoat: .4 }), 'glob19', 'float a=fb3(normalize(vP)*2.3+4.); float q=smoothstep(.49,.52,a); diffuseColor.rgb*=mix(.42,1.25,q); slH=q*.02; float l=smoothstep(.02,.0,abs(fract(vQ.x*12.)-.5)-.485)*0.+smoothstep(.485,.5,abs(fract(vQ.x*12.)-.5))+smoothstep(.485,.5,abs(fract(vQ.y*8.)-.5)); diffuseColor.rgb*=1.-.5*min(l,1.); slR=mix(1.5,.9,q);');
  glob.add(shadow(new THREE.Mesh(new THREE.SphereGeometry(.52, 48, 32), er)), shadow(new THREE.Mesh(joinParts([new THREE.TorusGeometry(.60, .025, 10, 60, Math.PI * 1.25).rotateZ(-Math.PI * .63), lat([[0, -.98], [.34, -.98, .02], [.34, -.93, .03], [.12, -.88, .05], [.05, -.78, .04], [.09, -.70, .03], [.04, -.62, .02], [.04, -.56]], 32), new THREE.SphereGeometry(.05, 12, 8).translate(0, .58, 0)]), brass)));
  glob.position.set(-.15, DESK_Y + .96 + .98, -.05); left.add(glob);
  // armillary sphere
  const arm = new THREE.Group(), resolve = (r, w, t) => lat([[r, -w / 2], [r + t, -w / 2, .008], [r + t, w / 2, .008], [r, w / 2], [r, -w / 2]], 72);
  arm.add(shadow(new THREE.Mesh(joinParts([lat([[0, 0], [.58, 0, .02], [.58, .08, .03], [.48, .13, .03], [.44, .22, .05], [.20, .34, .06], [.10, .48, .05], [.16, .58, .05], [.07, .70, .04], [.055, .92, .03], [.11, .98, .03], [.05, 1.05]], 44)]), brass)));
  const sf = new THREE.Group(); sf.position.y = 1.86; arm.add(sf);
  const H1 = shadow(new THREE.Mesh(joinParts([resolve(.80, .075, .03).rotateX(Math.PI / 2)]), brass)), H2 = shadow(new THREE.Mesh(joinParts([resolve(.92, .11, .035)]), brass)), H3 = shadow(new THREE.Mesh(joinParts([resolve(.66, .05, .025).rotateX(Math.PI / 2).rotateY(1.1), resolve(.66, .05, .025).rotateX(Math.PI / 2).rotateY(1.1 + Math.PI / 2), resolve(.655, .05, .025), resolve(.60, .035, .02).translate(0, .25, 0), resolve(.60, .035, .02).translate(0, -.25, 0), new THREE.CylinderGeometry(.012, .012, 1.62, 8)]), brass)), H4 = shadow(new THREE.Mesh(joinParts([resolve(.40, .04, .02).rotateX(1.0), resolve(.34, .035, .02).rotateX(-.7).rotateZ(.5)]), brass)), inside = shadow(new THREE.Mesh(new THREE.SphereGeometry(.17, 28, 18), er));
  H3.rotation.z = .41; sf.add(H1, H2, H3, H4, inside);
  arm.position.y = DESK_Y; right.add(arm);
  rear.add(book(1.7, .30, 1.1, 0x4d2415, 3.6, DESK_Y, -2.2, .25), book(1.5, .26, 1.0, 0x2d1a14, 4.9, DESK_Y, -1.7, -.2), book(1.4, .24, 1.0, 0x53301a, 4.8, DESK_Y + .26, -1.75, .1));
  return { group: g, uD, left, right, rear, disc, stretch(k) { for (const m of [plank, under]) { m.scale.z = k; m.position.z = 3.85 * (k - 1);
        } }, update({ phase, side }) { uD.uSide.value = side; H3.rotation.y = phase; H4.rotation.y = -2 * phase; H1.rotation.y = .5; } };
}

// Light and dust that fall from the lens. Light column: top centre A, bottom B
export function rayColumn({ Q }) {
  const g = new THREE.Group(), U = { uK: { value: 0 }, uF: { value: 0 }, uPx: { value: 800 } }, add = { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending };
  const k = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 1), new THREE.ShaderMaterial({ uniforms: U, vertexShader: 'varying vec2 vU; void main(){ vU=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: `uniform float uK,uF; varying vec2 vU; void main(){ float y=vU.y, w=mix(.115,.05,y)+.025*pow(1.-y,3.), x=abs(vU.x-.5); float a=exp(-x*x/(w*w))*.16+exp(-x*x/(w*w*.05))*.20*smoothstep(.45,1.,y); a+=exp(-x*x/(w*w*.012))*.10; a*=.9+.1*sin(uF); gl_FragColor=vec4(vec3(1.,.60,.24)*a*uK*smoothstep(0.,.05,y)*smoothstep(1.,.93,y),1.); }`, ...add, side: THREE.DoubleSide }));
  k.renderOrder = 6; g.add(k);
  const n = Q.low ? 260 : 520, r = mulberry32(91), P = [], X = []; for (let i = 0; i < n; i++) { P.push(r() * 6.283, Math.pow(r(), .7), r());
    X.push(.012 + .022 * Math.pow(r(), 4), 1 + Math.floor(r() * 3), r() < .5 ? 1 : 2, r() * 6.28); }
  const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  pg.setAttribute('aX', new THREE.Float32BufferAttribute(X, 4));
  const p = new THREE.Points(pg, new THREE.ShaderMaterial({ uniforms: U, vertexShader: `attribute vec4 aX; uniform float uF,uPx,uK; varying float vA; void main(){ float h=fract(position.z-uF/6.2831853*aX.y); float R=(.10+.62*pow(1.-h,1.3)+.12*sin(h*9.+aX.w))*position.y+.03; float a=position.x+uF*aX.z+h*5.; vec4 mv=modelViewMatrix*vec4(cos(a)*R,h-.5,sin(a)*R,1.); vA=smoothstep(0.,.08,h)*smoothstep(1.,.85,h)*uK*(.6+.4*sin(uF*aX.y*4.+aX.w)); gl_PointSize=max(1.5,aX.x*2.2*uPx/-mv.z); gl_Position=projectionMatrix*mv; }`, fragmentShader: 'varying float vA; void main(){ vec2 q=gl_PointCoord-.5; float r=dot(q,q)*4.; gl_FragColor=vec4(vec3(1.7,1.0,.42)*exp(-r*4.)*(1.-min(r,1.))*vA*1.5,1.); }', ...add }));
  p.frustumCulled = false; p.renderOrder = 7; g.add(p);
  g.update = ({ A, B, power, phase, px }) => { g.visible = power > .003; U.uK.value = power; U.uF.value = phase; U.uPx.value = px;
    g.position.set((A.x + B.x) / 2, (A.y + B.y) / 2, (A.z + B.z) / 2); g.scale.set(1, A.y - B.y, 1); };
  return g;
}
