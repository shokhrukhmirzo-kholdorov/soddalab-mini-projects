// Keyboard: layout of the keys, shape of a cap, atlas of symbols and the black caps
import * as THREE from 'three';
import { patch, U } from './glsl.js';

// [code, symbol, width, character it types, with Shift]
const H = (s) => [...s].map((c) => ['Key' + c, c, 1, c.toLowerCase(), c]);
const ROW = [
  [['Escape', 'Esc', 1], ...[...'1234567890'].map((c, i) => ['Digit' + c, c, 1, c, '!@#$%^&*()'[i]]), ['Minus', '-', 1, '-', '_'], ['Equal', '=', 1, '=', '+'], ['Backspace', '⌫', 2], ['Backquote', '`', 1, '`', '~']],
  [['Tab', 'Tab', 1.5, '  ', '  '], ...H('QWERTYUIOP'), ['BracketLeft', '[', 1, '[', '{'], ['BracketRight', ']', 1, ']', '}'], ['Backslash', '\\', 1.5, '\\', '|'], ['PageUp', 'PgUp', 1]],
  [['CapsLock', 'Caps', 1.75], ...H('ASDFGHJKL'), ['Semicolon', ';', 1, ';', ':'], ['Quote', '’', 1, "'", '"'], ['Enter', 'Enter', 2.25], ['PageDown', 'PgDn', 1]],
  [['ShiftLeft', 'Shift', 2.25], ...H('ZXCVBNM'), ['Comma', ',', 1, ',', '<'], ['Period', '.', 1, '.', '>'], ['Slash', '/', 1, '/', '?'], ['ShiftRight', 'Shift', 1.75], ['ArrowUp', '↑', 1], ['End', 'End', 1]],
  [['ControlLeft', 'Ctrl', 1.25], ['MetaLeft', '⊞', 1.25], ['AltLeft', 'Alt', 1.25], ['Space', '', 2.75, ' ', ' '], ['ControlRight', 'Ctrl', 1.25], ['Space2', '', 2.25, ' ', ' '], ['AltRight', 'Alt', 1.5], ['Fn', 'Fn', 1.5], ['ArrowLeft', '←', 1], ['ArrowDown', '↓', 1], ['ArrowRight', '→', 1]],
];
export const BUTTON = [];
ROW.forEach((q, r) => {
  let x = -8;
  for (const [code, mark, breadth, write, large] of q) {
    BUTTON.push({ i: BUTTON.length, code, mark, breadth, write, large, r, x: x + breadth / 2, z: r - 2 });
    x += breadth;
  }
});
export const topCode = Object.fromEntries(BUTTON.map((t) => [t.code, t.i]));
topCode.MetaRight = topCode.MetaLeft;
topCode.ContextMenu = topCode.Fn;
topCode.Home = topCode.End;
topCode.Delete = topCode.Backspace;
topCode.NumpadEnter = topCode.Enter;
export const fromSymbol = (c) => {
  const k = c === '\n' ? 'Enter' : c === '‘' || c === '’' ? 'Quote' : null;
  return k ? topCode[k] : BUTTON.find((t) => t.write === c || t.large === c)?.i;
};
export const buttonTop = (x, z) => BUTTON.find((t) => Math.abs(x - t.x) < t.breadth / 2 && Math.abs(z - t.z) < .5)?.i ?? -1;
export const CAP_HEIGHT = .64;   // height of a cap

// A cap: wide at the bottom, narrow at the top, with rounded edges and a hollow top. The edge attribute tells how near an edge is; the width is stretched in the shader
export function lidGeo(angle = 4) {
  const P = [], E = [], I = [], n = angle + 1, N = n * 4;
  const ring = (hx, hz, r, y, e, sz = 0, dip = 0) => {
    const b = P.length / 3;
    for (let c = 0; c < 4; c++) for (let j = 0; j < n; j++) {
      const a = (c + j / angle) * Math.PI / 2,
        sx = c === 0 || c === 3 ? 1 : -1,
        sy = c < 2 ? 1 : -1,
        x = sx * (hx - r) + Math.cos(a) * r,
        z = sy * (hz - r) + Math.sin(a) * r;
      P.push(x, y - dip * (1 - (x / .34) ** 2), z + sz);
      E.push(Math.max(e, .85 * (1 - Math.abs(j / angle - .5) * 1.5)) * (e < 0 ? 0 : 1));
    }
    return b;
  };
  const connect = (a, b) => {
    for (let j = 0; j < N; j++) {
      const k = (j + 1) % N;
      I.push(a + j, b + j, a + k, a + k, b + j, b + k);
    }
  };
  const S = [ring(.462, .462, .07, 0, 1), ring(.468, .468, .07, .03, .7), ring(.45, .45, .07, .12, 0, -.002)];
  for (const [y, h] of [[.28, .413], [.44, .376]]) S.push(ring(h, h, .075, y, 0, -.01 * y));
  S.push(ring(.352, .352, .078, .55, .3, -.008), ring(.343, .343, .078, .59, .9, -.008), ring(.325, .325, .07, .622, 1, -.008, .004), ring(.3, .3, .06, CAP_HEIGHT, .7, -.008, .022), ring(.262, .262, .055, CAP_HEIGHT, -1, -.008, .036), ring(.17, .17, .05, CAP_HEIGHT, -1, -.008, .038), ring(.07, .07, .03, CAP_HEIGHT, -1, -.008, .038));
  for (let i = 1; i < S.length; i++) connect(S[i - 1], S[i]);
  const m = P.length / 3;
  P.push(0, CAP_HEIGHT - .038, -.008);
  E.push(0);
  const b = S.at(-1);
  for (let j = 0; j < N; j++) I.push(b + j, m, b + (j + 1) % N);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('aQir', new THREE.Float32BufferAttribute(E, 1));
  g.setIndex(I);
  g.computeVertexNormals();
  return g;
}
export function symbolAtlas(renderer) {
  const k = document.createElement('canvas'), S = 128;
  k.width = S * 10;
  k.height = S * 8;
  const c = k.getContext('2d');
  c.fillStyle = '#000';
  c.fillRect(0, 0, k.width, k.height);
  c.fillStyle = '#fff';
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  for (const t of BUTTON) {
    const x = (t.i % 10 + .5) * S, y = (Math.floor(t.i / 10) + .5) * S, u = t.mark.length;
    c.font = `600 ${u > 3 ? 38 : u > 1 ? 44 : 70}px "Segoe UI", system-ui, sans-serif`;
    if (t.large && !/[A-Z ]/.test(t.large) && t.write.trim()) {
      c.font = '600 46px "Segoe UI", system-ui, sans-serif';
      c.fillText(t.large, x, y - 27);
      c.fillText(t.mark, x, y + 27);
    } else c.fillText(t.mark, x, y + 3);
  }
  const x = new THREE.CanvasTexture(k);
  x.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  x.generateMipmaps = true;
  x.minFilter = THREE.LinearMipmapLinearFilter;
  return x;
}
export function buildButtons({ scene, renderer }) {
  const g = lidGeo(),
    n = BUTTON.length,
    en = new Float32Array(n),
    id = new Float32Array(n),
    side = new THREE.InstancedBufferAttribute(new Float32Array(n), 1);
  BUTTON.forEach((t, i) => {
    en[i] = (t.breadth - 1) / 2;
    id[i] = i;
  });
  g.setAttribute('aEn', new THREE.InstancedBufferAttribute(en, 1));
  g.setAttribute('aId', new THREE.InstancedBufferAttribute(id, 1));
  g.setAttribute('aSide', side);
  U.tSymbol = { value: symbolAtlas(renderer) };
  const mat = patch(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .5, metalness: 0 }), 'knob', {
    vStart: 'attribute float aQir,aEn,aId,aSide; varying float vQir,vSide; varying vec2 vB; flat varying float vId;',
    v: 'transformed.x+=sign(position.x)*aEn; vQir=aQir; vSide=aSide; vId=aId; vB=vec2(transformed.x,position.z+.008)/.62;',
    head: 'varying float vQir,vSide; varying vec2 vB; flat varying float vId; uniform sampler2D tSymbol; float gB, gQ;', relief: 1,
    color: `if(damp(vW)>-.05+.35*n2(vW.xy*6.)&&uW>0.) discard;
      float column=smoothstep(.8,.96,vNl.y); vec2 b=vB+.5; gB=0.; vec2 cellPos=vec2(mod(vId,10.),floor(vId/10.)); vec2 uv=(cellPos+clamp(vec2(b.x,b.y),0.02,.98))/vec2(10.,8.); uv.y=1.-uv.y;
      float glyph=texture2D(tSymbol,uv).r; if(all(greaterThan(b,vec2(.02)))&&all(lessThan(b,vec2(.98)))) gB=glyph*column;
      float speck=n2(vL.xz*85.+vL.y*63.)*.6+n2(vL.xz*170.+vL.y*140.)*.4;
      vec3 c=vec3(.021,.025,.035)*(.82+.36*speck); c+=max(vQir,0.)*vec3(.012,.016,.028);
      float stone=n2(vW.xz*2.6+vW.y*1.9)*.5+n2(vW.xz*9.+vW.y*7.)*.3; gQ=smoothstep(0.,.42,uQ*1.45-stone-.18*(1.-column)-.12)*uQ;
      float item=n2(vL.xz*70.+vL.y*90.); vec3 qr=sandColor()*(.95+.30*item);
      gQ*=1.-.62*gB; c=mix(c,qr,gQ*.95); diffuseColor.rgb=c; gR=mix(1.,1.75,gQ); gH=mix(speck*.0035,item*.0042,gQ);`,
    ray: `float qir=pow(max(vQir,0.),1.6), yq=1.-smoothstep(0.,.62,vL.y); vec3 blue=vec3(.012,.19,1.);
      totalEmissiveRadiance+=vSide*blue*(.16+.55*yq*yq+1.9*qir+.42*column2(vNl.y))*(1.-gQ);
      vec3 glyphR=mix(vec3(.26,.42,.78),mix(vec3(1.,.62,.22),vec3(.5,.75,1.),uSnow)*.7,uQ); totalEmissiveRadiance+=mix(vec3(.0025,.0045,.012)*(1.-gQ),sandColor()*mix(vec3(.20,.115,.06),vec3(.10,.13,.18),uSnow)*gQ,uQ)*(1.-column2(vNl.y)); totalEmissiveRadiance+=gB*glyphR*(.85+vSide*2.6)*(1.-.4*gQ);
      for(int i=0;i<2;i++){ vec2 d=vW.xz-uSide[i].xy; float r=length(d*vec2(.85,1.)); float surface=max(0.,dot(normalize(vNw),normalize(vec3(-d.x,.18-vL.y*.4,-d.y)))); totalEmissiveRadiance+=blue*uSide[i].z*(1.-vSide)*surface*1.25/(1.+r*r*r*1.6)*(1.-gQ)*(1.-.5*vL.y); }`,
  });
  // world normal: the instances do not turn, so the local normal is enough
  const original = mat.onBeforeCompile;
  mat.onBeforeCompile = (sh) => {
    original(sh);
    sh.uniforms.tSymbol = U.tSymbol;
    sh.fragmentShader = sh.fragmentShader.replace('float gB, gQ;', 'float gB, gQ; float column2(float y){ return smoothstep(.8,.96,y); }\n#define vNw vNl\n');
  };
  const m = new THREE.InstancedMesh(g, mat, n);
  m.castShadow = m.receiveShadow = true;
  m.frustumCulled = false;
  scene.add(m);
  const M = new THREE.Matrix4();
  return {
    mesh: m,
    geo: g,
    update(press, ray) {
      BUTTON.forEach((t, i) => {
        m.setMatrixAt(i, M.makeTranslation(t.x, .05 - .2 * press[i], t.z));
        side.array[i] = ray[i];
      });
      m.instanceMatrix.needsUpdate = side.needsUpdate = true;
    }
  };
}
