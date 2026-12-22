// Snow, ice, falling snow, snowy ground, spruce trees and a soft glow sprite
import * as THREE from 'three';
import { mulberry32, pattern, lerp, ease, swap } from './utils.js';

// ---------- noise for bending geometry ----------
const hash2 = (x, y) => { let h = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263); h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; };
export function noise2(x, y) { const i = Math.floor(x), j = Math.floor(y); let a = x - i, b = y - j; a = a * a * (3 - 2 * a); b = b * b * (3 - 2 * b); return lerp(lerp(hash2(i, j), hash2(i + 1, j), a), lerp(hash2(i, j + 1), hash2(i + 1, j + 1), a), b); }
export const hills = (x, y, n = 4) => { let a = .5, s = 0; for (let i = 0; i < n; i++) { s += a * noise2(x, y); x = x * 2.03 + 7.1; y = y * 2.03 + 3.7; a *= .5; } return s; };

// ---------- materials (they need uv; fine: density of the pattern) ----------
export function snowMaterial({ tint = 0xe9f1ff, fine = 1 } = {}) {
  return pattern(new THREE.MeshPhysicalMaterial({ color: tint, roughness: .82, sheen: .5, sheenRoughness: .5, sheenColor: new THREE.Color(0xa9c8ff) }), 'nt-snow' + fine, `
    vec3 p=vP*${fine.toFixed(3)}; float a=fb3(p*3.), b=n3(p*46.), u=h13(floor(p*130.));
    diffuseColor.rgb*=.86+.2*a+.05*b; slH=a*.05+b*.006; slR=u>.985?.16:1.05-.15*b;`);
}
// clear: 0 bluish, 1 transparent
export function iceMaterial({ tint = 0x9fd4f5, clear = .45, fine = 1 } = {}) {
  return pattern(new THREE.MeshPhysicalMaterial({ color: tint, roughness: .13, clearcoat: 1, clearcoatRoughness: .06, ior: 1.31, specularIntensity: 1, envMapIntensity: 1.4, transparent: clear > 0, opacity: 1, attenuationColor: new THREE.Color(tint) }), `nt-ice${fine}-${clear}`, `
    vec3 p=vP*${fine.toFixed(3)}; float y=smoothstep(.07,0.,crack(p*1.7+fb3(p*2.)*.6)), a=fb3(p*2.4), b=n3(p*24.), h=smoothstep(.93,1.,n3(p*17.));
    diffuseColor.rgb=mix(diffuseColor.rgb*(.45+.75*a),vec3(.93,.98,1.),clamp(y*.6+h*.5,0.,1.)); diffuseColor.a=clamp(${(1 - clear).toFixed(3)}+y*.35+a*.2+h*.3,0.,1.);
    slH=a*.02+b*.0025+y*.01; slR=.8+1.8*a*a+y*2.;`);
}

// ---------- soft glow ----------
let glowTex;
export function glowSprite(tint = 0xffc27a, size = 1, power = 1) {
  if (!glowTex) { const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'), d = x.createImageData(256, 256); for (let i = 0; i < 65536; i++) { const r = Math.hypot(i % 256 - 127.5, (i >> 8) - 127.5) / 127.5, v = r >= 1 ? 0 : Math.exp(-r * r * 5.5) * (1 - r * r) ** 2; d.data[i * 4] = d.data[i * 4 + 1] = d.data[i * 4 + 2] = 255; d.data[i * 4 + 3] = v * 255; } x.putImageData(d, 0, 0); glowTex = new THREE.CanvasTexture(c); }
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: new THREE.Color(tint).multiplyScalar(power), blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, fog: false })); s.scale.setScalar(size); s.renderOrder = 4; return s;
}

// ---------- falling snow: fits the loop exactly, depends only on s.f ----------
// box [width, height, depth] around the center; speed: how many times it falls per loop (a whole number)
export function snowfall(count, { box = [8, 9, 8], size = .035, speed = 2, sway = .25, tint = 0xffffff, power = 1, seed = 5, shadow = false } = {}) {
  const r = mulberry32(seed), p = new Float32Array(count * 3), q = new Float32Array(count * 4), tz = Math.max(1, Math.round(speed));
  for (let i = 0; i < count; i++) { p.set([r() - .5, r(), r() - .5], i * 3); q.set([tz + (r() < .35 ? 1 : 0), .45 + r() * r() * 1.3, r(), 1 + Math.floor(r() * 3)], i * 4); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('aQ', new THREE.BufferAttribute(q, 4));
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: shadow ? THREE.NormalBlending : THREE.AdditiveBlending,
    uniforms: { uF: { value: 0 }, uPx: { value: 1000 }, uB: { value: new THREE.Vector3(...box) }, uS: { value: size }, uT: { value: sway }, uC: { value: new THREE.Color(tint).multiplyScalar(power) } },
    vertexShader: `attribute vec4 aQ; uniform float uF,uPx,uS,uT; uniform vec3 uB,uC; varying vec4 vR;
      void main(){ float y=fract(position.y-uF*aQ.x), a=6.2831853*(uF*aQ.w*3.+aQ.z); vec3 p=vec3(position.x*uB.x+sin(a)*uT,(y-.5)*uB.y,position.z*uB.z+cos(a*1.+aQ.z*9.)*uT);
       vec4 mv=modelViewMatrix*vec4(p,1.); float d=-mv.z, px=uS*aQ.y*uPx/max(d,.4); float e=max(1.6,uPx*.0022); gl_PointSize=clamp(px,e,160.); float ch=min(y,1.-y);
       vR=vec4(uC,min(1.,px*px/(e*e))*smoothstep(0.,.06,ch)*smoothstep(.5,1.6,d)*mix(1.,.35,smoothstep(20.,120.,px))); gl_Position=projectionMatrix*mv; }`,
    fragmentShader: `varying vec4 vR; void main(){ float l=length(gl_PointCoord-.5)*2.; if(l>1.) discard; float a=exp(-l*l*3.2)*(1.-l*l); gl_FragColor=vec4(vR.rgb,vR.a*a); }` });
  const o = new THREE.Points(g, m); o.frustumCulled = false; o.renderOrder = 5; o.update = (s) => { m.uniforms.uF.value = s.f; m.uniforms.uPx.value = s.px; }; return o;
}

// ---------- snowy ground ----------
// .height(x, z) gives the height of the ground
export function snowGround({ width = 24, len = 24, segments = 160, power = .5, period = .35, mat, shape } = {}) {
  const f = (x, z) => (hills(x * period + 31, z * period + 17) - .45) * power + (shape ? shape(x, z) : 0), g = new THREE.PlaneGeometry(width, len, segments, segments); g.rotateX(-Math.PI / 2);
  const p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, f(p.getX(i), p.getZ(i))); g.computeVertexNormals();
  const o = new THREE.Mesh(g, mat || snowMaterial()); o.receiveShadow = true; o.height = f; return o;
}

// ---------- spruce ----------
// uv.x holds the kind of part: 0 needle, 1 snow, 2 bark; uv.y: distance to the needle tip, or how open the snow is
function needleBuilder() {
  const P = [], N = [], C = [], U = [], I = [], IN = [], t = new THREE.Vector3(), a = new THREE.Vector3(), b = new THREE.Vector3(), v = new THREE.Vector3(), n = new THREE.Vector3(), w = new THREE.Vector3(), hw = new THREE.Vector3(), VOLUME = new THREE.Vector3(.34, .62, 0);
  const vert = (p, m, c, k, kind, y) => { P.push(p.x, p.y, p.z); N.push(m.x, m.y, m.z); C.push(c[0] * k, c[1] * k, c[2] * k); U.push(kind, y); };
  // normals are bent towards the overall shape of the branch: even light, no flicker
  const soften = (m, z) => hw.copy(m).multiplyScalar(.5).add(VOLUME).setZ(hw.z + z * .55).normalize();
  return {
    stem(f, q, steps, r0, c, ao, kind) { const s = P.length / 3; for (let i = 0; i <= steps; i++) { const u = i / steps; t.subVectors(f(Math.min(1, u + .05)), f(Math.max(0, u - .05))).normalize(); a.set(0, 1, 0).addScaledVector(t, -t.y).normalize(); b.crossVectors(t, a); v.copy(f(u));
        for (let j = 0; j < q; j++) { const an = j / q * Math.PI * 2; n.copy(a).multiplyScalar(Math.cos(an)).addScaledVector(b, Math.sin(an)); const r = r0 * (1 - u * .75); vert(w.copy(v).addScaledVector(n, r), soften(n, v.z), c, ao(v), kind, 0); } }
      for (let i = 0; i < steps; i++) for (let j = 0; j < q; j++) { const k = s + i * q + j, l = s + i * q + (j + 1) % q; I.push(k, l, k + q, l, l + q, k + q); } },
    needle(p, d, side, l, r, c0, c1, k) { const s = P.length / 3, m = soften(d, p.z).clone(); vert(v.copy(p).addScaledVector(side, r), m, c0, k, 0, 0); vert(v.copy(p).addScaledVector(side, -r), m, c0, k, 0, 0); vert(v.copy(p).addScaledVector(d, l), m, c1, k, 0, 1); IN.push([s, s + 1, s + 2]); },
    // soft pad of snow over several twigs: uneven edges, low parts sink between the needles
    pad(cx, cz, rx, rz, turn, tall, surface, q, h, z) { const s = P.length / 3, cb = Math.cos(turn), sb = Math.sin(turn), bump = (x, y) => { const d = Math.hypot(x, y); return Math.max(0, 1 - d * d) ** .6 * (.65 + .7 * noise2(x * 2.2 + z, y * 2.2 + z)) - .22 * d * d; };
      const put = (x, y) => { const e = .04, H = tall, X = cx + (x * rx * cb - y * rz * sb), Z = cz + (x * rx * sb + y * rz * cb), gx = (bump(x + e, y) - bump(x - e, y)) / (2 * e) * H / rx, gy = (bump(x, y + e) - bump(x, y - e)) / (2 * e) * H / rz; n.set(-(gx * cb - gy * sb), 1, -(gx * sb + gy * cb)).normalize(); vert(w.set(X, surface(X, Z) + bump(x, y) * H, Z), n, [1, 1, 1], 1, 1, 1 - .3 * Math.min(1, x * x + y * y)); };
      put(0, 0); for (let k = 1; k <= h; k++) for (let j = 0; j < q; j++) { const an = (j + (k % 2) * .5) / q * 6.2832, d = k / h * (k === h ? .72 + .5 * noise2(Math.cos(an) * 1.8 + z, Math.sin(an) * 1.8 + 7) : 1); put(Math.cos(an) * d, Math.sin(an) * d); }
      for (let j = 0; j < q; j++) I.push(s, s + 1 + (j + 1) % q, s + 1 + j); for (let k = 1; k < h; k++) for (let j = 0; j < q; j++) { const a0 = s + 1 + (k - 1) * q, b0 = a0 + q, t0 = (j + 1) % q; if (k % 2) I.push(a0 + j, a0 + t0, b0 + j, a0 + t0, b0 + t0, b0 + j); else I.push(a0 + j, b0 + t0, b0 + j, a0 + j, a0 + t0, b0 + t0); } },
    geo(r) { for (let i = IN.length - 1; i > 0; i--) { const j = r() * (i + 1) | 0; [IN[i], IN[j]] = [IN[j], IN[i]]; } const base = I.length; for (const x of IN) I.push(...x);
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I);
      g.userData.shadow = base + Math.floor(IN.length * .4) * 3; return g; },   // a part of the needles is enough for the shadow
  };
}
const branchAxis = (u, o = new THREE.Vector3()) => o.set(u * .985, .1 * u - .3 * u * u + .13 * u ** 4, 0);   // main twig: bent by its weight, with the tip slightly raised
// one branch along +X, length 1. density: of the needles, snow: amount of snow on the branch, 0..1
export function branchGeometry({ seed = 1, density = 1, snow = 0, needle = .06, side = 11 } = {}) {
  const r = mulberry32(seed), y = needleBuilder(), sparse = density < .3, medium = density < .6, needleW = needle * (sparse ? .085 : medium ? .078 : .084) / Math.sqrt(Math.min(1.3, density)), d = new THREE.Vector3(), a = new THREE.Vector3(), b = new THREE.Vector3(), n = new THREE.Vector3(), e = new THREE.Vector3(), p = new THREE.Vector3();
  const DARK = [.006, .032, .017], MID = [.014, .088, .04], YOUNG = [.045, .19, .07], STALK = [.05, .034, .02];
  const ao = (v) => .3 + .7 * ease(.05, .75, v.x + Math.abs(v.z) * .55);
  const along = (o, dir, L, droop) => (u) => new THREE.Vector3(o.x + dir.x * L * u, o.y + dir.y * L * u - droop * L * u * u, o.z + dir.z * L * u);
  const twig = (f, L, level) => {
    if (level === 0) y.stem(f, 4, 6, .012, STALK, ao, 2);
    if (level < 2 || !sparse) y.stem(f, 3, level === 0 ? 6 : level === 1 ? 2 : 1, needle * (level === 2 ? .26 : .32), DARK, ao, 0);
    const m = Math.round((L + .02) * (sparse ? 140 : medium ? 94 : 100) * density), len0 = needle * (level === 2 ? .85 : 1), spin = r() * 6.28;
    for (let i = 0; i < m; i++) { const u = (i + r()) / m; p.copy(f(u)); d.subVectors(f(Math.min(1, u + .03)), f(u - .03)).normalize(); a.set(0, 1, 0).addScaledVector(d, -d.y).normalize(); b.crossVectors(d, a);
      const an = spin + i * 2.39996 + r() * .5, ahead = .75 + r() * .4 + .8 * ease(.86, 1, u); n.copy(d).multiplyScalar(ahead).addScaledVector(a, Math.cos(an) * .8 + .1).addScaledVector(b, Math.sin(an)).normalize();
      e.set(r() - .5, r() - .5, r() - .5).cross(n).normalize(); const dir = ease(.55, 1, u) * (.35 + .65 * p.x), s = .75 + r() * .5;
      y.needle(p, n, e, len0 * (.75 + r() * .45), needleW * .5 * (.85 + r() * .4), MID.map((c, k) => lerp(DARK[k], c, .45) * s), MID.map((c, k) => lerp(c, YOUNG[k], dir * .8) * s * 1.1), ao(p)); }
  };
  twig(branchAxis, 1, 0);
  for (let i = 0; i < side; i++) for (const t of [-1, 1]) {
    const u = .07 + (i + r() * .6 + (t > 0 ? .3 : 0)) / side * .87, L = (.45 * Math.pow(1 - u, .8) * ease(-.25, .2, u) + .075) * (.78 + r() * .42), an = lerp(1.15, .6, u) + (r() - .5) * .25, f = along(branchAxis(u), d.set(Math.cos(an), .08 - r() * .22, t * Math.sin(an)).normalize().clone(), L, .3); twig(f, L, 1);
    const m = Math.round(L * 11); for (let j = 0; j < m; j++) for (const h of [-1, 1]) { const w = .16 + (j + r() * .7) / m * .74, l = (.34 * L * (1 - w) + .05) * (.8 + r() * .5), ang2 = an * t + h * (.75 + r() * .3); twig(along(f(w), new THREE.Vector3(Math.cos(ang2), -.05 - r() * .5, Math.sin(ang2)).normalize(), l, .25), l, 2); }
  }
  // snow pads: in groups over the branch, smaller at the tips
  if (snow > 0) { const surface = (x, z) => branchAxis(Math.min(1, Math.max(0, x))).y - .16 * Math.abs(z) - .35 * z * z + needle * .16, padCount = Math.round((sparse ? 18 : medium ? 62 : 105) * (.35 + .8 * snow)); for (let i = 0; i < padCount; i++) { const u = .1 + .88 * Math.sqrt(r()), half = .42 * Math.pow(1 - u, .8) + .03, cz = (r() + r() - 1) * half * .95, clump = noise2(u * 4 + seed, cz * 6 + 5) * .85 + r() * .15; const k = ease(.62 - snow * .5, .92 - snow * .5, clump); if (k < .2) continue; const R = (.024 + .042 * k * r()) * (sparse ? 1.7 : medium ? 1.2 : 1) * (.75 + .5 * (1 - u)); y.pad(u, cz, R * (1.1 + r() * .7), R * (.65 + r() * .3), Math.sign(cz) * (.5 + r() * .5), R * .42, surface, sparse ? 6 : 8, 2, r() * 90); } }
  return y.geo(r);
}
// snow: 0..1, settles on needles that face up
export function spruceMaterial({ snow = 0, name = 'nt-spruce' } = {}) {
  const m = pattern(new THREE.MeshStandardMaterial({ color: 0xffffff, vertexColors: true, roughness: .6, envMapIntensity: .8, side: THREE.DoubleSide }), name + '2-' + snow, `
    float up=inverseTransformDirection(normalize(vNormal),viewMatrix).y, a=n3(vP*7.), b=n3(vP*31.), isSnow=step(.5,vQ.x)*step(vQ.x,1.5);
    float q=(1.-step(.5,vQ.x))*${Math.min(1, snow * 1.3).toFixed(3)}*.9*smoothstep(.4,.85,up)*smoothstep(.42,.72,a*.65+b*.35+${(snow * .22).toFixed(3)})*smoothstep(.1,.8,vQ.y+.25);
    if(isSnow>.5&&vQ.y<.7+.27*smoothstep(.3,.75,n3(vP*150.)*.7+n3(vP*60.)*.3))discard;   // crumbled edge
    slN=(1.-isSnow)*(1.-q); diffuseColor.rgb=mix(diffuseColor.rgb*(.7+.6*a),vec3(.8,.87,.96),q);
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.84,.9,.98)*(.75+.25*smoothstep(.7,1.,vQ.y))*(.92+.12*b),isSnow); slR=mix(1.,1.45,max(q,isSnow));`, { relief: 0, head: 'float slN=1.;' });
  const patched = m.onBeforeCompile;
  m.onBeforeCompile = (s, R) => { patched(s, R); let f = s.fragmentShader;
    f = f.replace(/normal=bumpN\([^;]*;/, 'normal=normalize(vNormal);');   // two-sided needles keep their normal
    f = swap(f, '#include <lights_physical_pars_fragment>', swap(THREE.ShaderChunk.lights_physical_pars_fragment, 'reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );', 'reflectedLight.directDiffuse += directLight.color * saturate( ( dot( geometryNormal, directLight.direction ) + .3 * slN ) / ( 1. + .3 * slN ) ) * BRDF_Lambert( material.diffuseColor );'));   // some light passes through a needle
    f = swap(f, '#include <opaque_fragment>', `{ float ch=pow(1.-saturate(dot(normal,normalize(vViewPosition))),3.); outgoingLight+=reflectedLight.indirectDiffuse*ch*mix(.25,1.1,slN);
      float luma=dot(outgoingLight,vec3(.2,.7,.1)); outgoingLight=mix(outgoingLight,luma*vec3(.84,.98,1.2),(1.-slN)*(.35+.5*(1.-smoothstep(.15,.8,luma))));   // snow in the shade is bluish
      outgoingLight.rb=mix(outgoingLight.rb,vec2(min(outgoingLight.r,outgoingLight.g*.62),clamp(outgoingLight.b,outgoingLight.g*.45,outgoingLight.g*.86)),slN*.9); }   // stays green in warm light
      #include <opaque_fragment>`);
    s.fragmentShader = f; };
  return m;
}
// returns a Group; .tips: [{ p, h, angle }] branch ends, for toys and lights
export function spruce({ Q, height = 4, width = height * .32, tiers = 19, snow = 0, seed = 7, density = 1, shadow = true } = {}) {
  const G = new THREE.Group(), r = mulberry32(seed), k = Q ? Q.detail ** 2 : 1, kind = 3, mat = spruceMaterial({ snow }), geo = Array.from({ length: kind }, (_, i) => branchGeometry({ seed: seed + i * 11, density: density * k, snow, side: density * k < .3 ? 8 : 11 })), spots = geo.map(() => []), tips = [];
  const E = new THREE.Euler(), q = new THREE.Quaternion(), M = new THREE.Matrix4(), S = new THREE.Vector3(), P = new THREE.Vector3(); let ay = 0;
  const profile = (h) => width * Math.pow(1 - h * .95, .92), put = (h, an, L, y, droop) => { E.set((r() - .5) * .4, an, droop, 'YZX'); q.setFromEuler(E); spots[ay++ % kind].push(M.compose(P.set(0, y, 0), q, S.set(L, L * (.85 + r() * .3), L * lerp(.95, .8, h))).clone()); };
  for (let i = 0; i < tiers; i++) { const h = (i + .5) / tiers, count = Math.max(4, Math.round(lerp(12, 5, h)));
    for (let j = 0; j < count; j++) { const an = (j + r() * .55) / count * Math.PI * 2 + i * 1.3, reach = .86 + .26 * noise2(Math.cos(an) * 1.6 + 9 + seed, Math.sin(an) * 1.6 + h * 7) + (r() - .5) * .22, L = profile(h) * reach, y = height * (.1 + .86 * h + (r() - .5) * .1), droop = lerp(-.12, .75, h * h) + (r() - .5) * .22;
      put(h, an, L, y, droop); tips.push({ p: branchAxis(.97).applyMatrix4(M), h, angle: an }); }
    if (h < .85) for (let j = 0; j < 7; j++) put(h, (j + r()) / 7 * 6.28, profile(h) * (.38 + r() * .34), height * (.1 + .86 * h + (r() - .5) * .13), lerp(.15, .6, h)); }   // short inner branches fill the gaps
  E.set(0, 0, Math.PI / 2); q.setFromEuler(E); spots[0].push(M.compose(P.set(0, height * .885, 0), q, S.set(height * .115, height * .05, height * .06)).clone());
  spots.forEach((a, i) => { const m = new THREE.InstancedMesh(geo[i], mat, a.length), c = new THREE.Color(); a.forEach((x, j) => { m.setMatrixAt(j, x); const s = .82 + r() * .36; m.setColorAt(j, c.setRGB(s * (.9 + r() * .25), s, s * (.85 + r() * .35))); }); m.castShadow = m.receiveShadow = shadow; m.computeBoundingSphere();
    m.onBeforeShadow = () => geo[i].setDrawRange(0, geo[i].userData.shadow); m.onAfterShadow = () => geo[i].setDrawRange(0, Infinity); G.add(m); });
  // dark inner volume: the background does not show between branches
  const core = new THREE.CylinderGeometry(width * .012, width * .19, height * .74, 14, 12, true), corePos = core.attributes.position; for (let i = 0; i < corePos.count; i++) { const s = .7 + .6 * noise2(corePos.getX(i) * 9 / width + 20, corePos.getY(i) * 14 / height + corePos.getZ(i) * 5 / width + 20); corePos.setX(i, corePos.getX(i) * s); corePos.setZ(i, corePos.getZ(i) * s); }
  const coreMesh = new THREE.Mesh(core, pattern(new THREE.MeshStandardMaterial({ color: 0x06150c, roughness: 1, envMapIntensity: .3 }), 'nt-spruce-core', 'float ig=n3(vP*vec3(60.,14.,60.)),jg=n3(vP*vec3(22.,40.,22.)); diffuseColor.rgb=mix(vec3(.002,.008,.005),vec3(.012,.06,.028),smoothstep(.45,.8,ig*.6+jg*.4));', { relief: 0 })); coreMesh.position.y = height * .47; G.add(coreMesh);
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(height * .002, height * .022, height * .97, 10, 6), pattern(new THREE.MeshStandardMaterial({ color: 0x4a3022, roughness: .95 }), 'nt-trunk2', 'float y=smoothstep(.22,0.,crack(vP*vec3(22.,5.,22.))); diffuseColor.rgb*=mix(.7+.6*fb3(vP*14.),.25,y); slH=-y*.02; diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.012,.05,.024),smoothstep(-.6,.4,vP.y));')); trunk.position.y = height * .485; trunk.castShadow = trunk.receiveShadow = shadow; G.add(trunk);
  G.tips = tips; return G;
}
