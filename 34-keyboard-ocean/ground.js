// Casing, table, dunes, cliffs and the seabed
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { patch } from './glsl.js';
import { ease, lerp, mulberry32 } from '../shared/utils.js';

const T = Array.from({ length: 4096 }, mulberry32(80));
const noise = (x, y) => {
  const i = Math.floor(x),
    j = Math.floor(y),
    s = (v) => v * v * (3 - 2 * v),
    u = s(x - i),
    v = s(y - j),
    h = (a, b) => T[((a * 73 + b * 1301) % 4096 + 4096) % 4096];
  return lerp(lerp(h(i, j), h(i + 1, j), u), lerp(h(i, j + 1), h(i + 1, j + 1), u), v);
};
const fbm = (x, y, n = 4) => {
  let a = .5, s = 0;
  for (let i = 0; i < n; i++) {
    s += a * noise(x, y);
    [x, y] = [x * 1.6 + y * 1.2 + 3.1, -x * 1.2 + y * 1.6 + 7.7];
    a *= .5;
  }
  return s;
};
const white = (d, a, b) => (d < 0 ? Math.exp(-((d / a) ** 2)) : Math.exp(-((d / b) ** 2)));   // a dune: one side is gentle, the other steep

// final height of the sand: a heap over the keyboard, dunes behind it
export function sandCapHeight(x, z) {
  const kl = .3 + .16 * fbm(x * .9, z * .9) + .82 * white(x - (2.7 + (z + 2.4) * .62 + .5 * Math.sin(z * 1.3)), 2.3, 1.15) * (.72 + .28 * Math.sin(z * .9 + 1)) + .5 * white(z + 2.6 + .35 * Math.sin(x * .55), .8, 1.1) * (.5 + .6 * noise(x * .35, 4));
  const o = Math.max(0, -3 - z),
    qir = 1 - Math.abs(2 * noise(x * .085 + z * .03 + 40, z * .11 + 9) - 1),
    qir2 = 1 - Math.abs(2 * noise(x * .21 + 13, z * .24 - x * .05) - 1);
  const back = .45 + Math.min(1, o * .2) * (qir ** 1.6 * 2.1 + qir2 * .55 + fbm(x * .3, z * .3) * .3) - ease(9, 40, o) * .9;
  const h = lerp(kl, back, ease(-2.7, -5, z) || 0);
  return lerp(h, .12, ease(2.25, 2.6, z)) - ease(8.2, 11, Math.abs(x)) * ease(-4, 0, z) * .5;
}
const cliff = (cx, cz, R, B, seed) => {   // a layered mesa
  const A = 52, Y = 34, P = [], I = [];
  for (let j = 0; j <= Y; j++) for (let i = 0; i <= A; i++) {
    const a = i / A * Math.PI * 2,
      h = j / Y,
      ca = Math.cos(a),
      sa = Math.sin(a),
      upright = fbm(ca * 2.4 + seed, sa * 2.4 + h * 1.1, 4),
      column = h > .93 ? (1 - h) / .07 : 1;
    const r = R * (1.28 - .62 * h - .16 * (h * 6 % 1) * .35) * (.62 + .85 * upright) * (1 + .13 * (fbm(ca * 9 + seed, sa * 9 + h * 9, 3) - .4)) * Math.sqrt(Math.max(0, column));
    P.push(cx + ca * r * 1.35, -1 + B * h * lerp(.72 + .5 * noise(ca * 1.5 + seed, sa * 1.5) + fbm(ca * 5, sa * 5 + seed, 2) * .14 * ease(.3, .7, h), 1.02, ease(.8, 1, h)), cz + sa * r);
  }
  for (let j = 0; j < Y; j++) for (let i = 0; i < A; i++) {
    const a = j * (A + 1) + i, b = a + A + 1;
    I.push(a, b, a + 1, a + 1, b, b + 1);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setIndex(I);
  g.computeVertexNormals();
  return g;
};
const kind = (g, k) => {
  g.deleteAttribute('uv');
  g.setAttribute('aKind', new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count).fill(k), 1));
  return g;
};

function sandGeo(nx, nz) {
  const P = [],
    N = [],
    I = [],
    X = (i) => {
      const u = i / nx * 2 - 1;
      return Math.sign(u) * Math.abs(u) ** 1.75 * 46;
    },
    Z = (j) => 2.6 - (j / nz) ** 2.1 * 62 - j / nz * 3,
    e = .06;
  for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) {
    const x = X(i),
      z = Z(j),
      h = sandCapHeight(x, z),
      n = new THREE.Vector3(h - sandCapHeight(x + e, z), e, h - sandCapHeight(x, z + e)).normalize();
    P.push(x, h, z);
    N.push(n.x, n.y, n.z);
  }
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
    const a = j * (nx + 1) + i, b = a + nx + 1;
    I.push(a, a + 1, b, a + 1, b + 1, b);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
  g.setIndex(I);
  return g;
}
export function buildGround({ scene, Q }) {
  const sand = kind(sandGeo(Q.low ? 130 : 210, Q.low ? 100 : 160), 0);
  const mesa = [[-13.5, -26, 4.6, 7.4, 3], [-21, -33, 5.5, 6.2, 11], [16.5, -30, 5, 6.6, 19], [25, -38, 7, 8, 27], [-4, -52, 7, 4.6, 33], [9, -55, 6, 4, 38]].map((a) => kind(cliff(...a), 1));
  const reef = [[-10.6, -5.2, 2.5, 5.4, 51], [-13.5, -8.5, 3.6, 7.5, 58], [11.2, -6.5, 2.3, 4.2, 64], [15, -10, 3.6, 6.4, 71], [-7.6, 6.2, .95, .7, 77], [7.4, 6.6, .9, .6, 83], [-3, -15, 3.2, 2.2, 90], [6, -19, 4, 3, 97]].map((a) => kind(cliff(...a), 2));
  const seabed = new THREE.PlaneGeometry(110, 74, 1, 1).rotateX(-Math.PI / 2);
  seabed.translate(0, -1, -24);
  const geo = mergeGeometries([sand, ...mesa, ...reef, kind(seabed, 3)]);
  const mat = patch(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .82, metalness: 0 }), 'ground', {
    vStart: 'attribute float aKind; varying float vKind;',
    v: `vKind=aKind; if(aKind<1.5){ float late=smoothstep(0.,1.,uQ*1.35-.35*n2(position.xz*.5+3.)); float washed=uW>0.?smoothstep(.6,3.6,profile(position.xz)+1.):0.; late*=1.-washed; transformed.y=mix(-1.25-.4*aKind-position.y*.04,position.y,late); }`,
    head: 'varying float vKind;', relief: 1,
    color: `vec2 p=vW.xz; float uz=length(vW-cameraPosition), approach=exp(-max(uz-9.,0.)*.055);
      vec3 c; if(vKind<.5||vKind>2.5){
        float eg=n2(p*.55)*2.6+n2(p*1.7)*.7, j=sin((p.y*.75+p.x*.42+eg*.62)*17.); j=j*.5+.5; j=pow(j,1.5); float item=n2(p*95.);
        c=sandColor()*(.70+.30*j*approach+.22*item*approach)*(.9+.2*n2(p*.35)); gH=(j*.026+item*.0045)*approach*(vKind<.5?1.:.6);
        gN+=sandColor()*step(.985,h21(floor(p*75.)))*approach*.55*(1.-uW)*(vKind<.5?1.:0.);
        if(vKind>2.5){ float ho=uW>0.?smoothstep(-.05,.2,waterO(vW).x):0.; float speckle=n2(p*60.); vec3 table=vec3(.0055,.0065,.010)*(.8+.4*speckle); vec3 dry=mix(table,vec3(.05,.022,.01),uQ*(1.-uSnow)); float arc=smoothstep(0.,.16,uQ-.10*n2(p*.7)-.05*n2(p*4.))*smoothstep(-2.6,-3.6,p.y); dry=mix(dry,c,arc); c=mix(dry,vec3(.16,.21,.18)*(.80+.20*j+.25*item),ho); gR=mix(1.15,1.,ho); gH*=max(ho,arc); }
      } else {
        float lineHeight=vW.y*(vKind>1.5?2.:3.1)+n2(p*.8)*1.6+n2(vec2(p.x+p.y,vW.y)*3.)*.5; float ql=n2(vec2(lineHeight*2.4,3.)), lit=n2(vec2((p.x-p.y)*2.6,vW.y*.6)); 
        c=mix(vec3(.30,.125,.05),vec3(.60,.29,.12),ql)*(.55+.65*lit); c=mix(c,mix(vec3(.16,.19,.24),vec3(.8,.87,.95),smoothstep(.25,.6,vNl.y+.3*n2(p*3.))),uSnow);
        gH=ql*.10+lit*.12;
        if(vKind>1.5){ if(waterO(vW).x<.02||uW<=0.) discard; float age=n2(p*4.+vW.y*5.); c=mix(vec3(.035,.055,.05),vec3(.13,.19,.12),age); c=mix(c,vec3(.32,.10,.24),smoothstep(.62,.8,n2(p*2.3+vW.y*2.+7.))*.8); c=mix(c,vec3(.36,.24,.06),smoothstep(.7,.85,n2(p*3.1-vW.y*3.))*.7); gH=age*.12+n2(p*14.+vW.y*13.)*.03; }
      } diffuseColor.rgb=c;`,
    ray: `float su=uW>0.?smoothstep(0.,.4,waterO(vW).x):0.; if(su>0.) totalEmissiveRadiance+=vec3(.16,.62,.58)*(caustics(vW.xz*.34)*(vKind>2.5?.45:1.)+(vKind>2.5?1.5*caustics(vW.xz*.62+1.):.6*caustics(vW.zx*.21+4.)))*max(vNl.y,.15)*su*(vKind>1.5?1.5:.9)*exp(-max(length(vW-cameraPosition)-9.,0.)*.07);
      if(vKind<.5) totalEmissiveRadiance+=sandColor()*vec3(1.2,.62,.3)*pow(max(0.,dot(normalize(vW-cameraPosition),uSun)),6.)*.09*uQ*(1.-uSnow);
      if(vKind>2.5) totalEmissiveRadiance+=mix(vec3(.004,.05,.26),mix(vec3(.5,.17,.02),vec3(.15,.25,.4),uSnow),uQ)*(1.-uW)*exp(-abs(vW.z-3.1)*1.5)*.5*smoothstep(9.,6.,abs(vW.x));`,
  });
  const m = new THREE.Mesh(geo, mat);
  m.receiveShadow = true;
  m.frustumCulled = false;
  scene.add(m);

  // casing: front bar, side and back walls, circuit board
  const q = (w, h, d, x, y, z, r = .06) => {
    const g = new RoundedBoxGeometry(w, h, d, 3, r);
    g.translate(x, y, z);
    return g;
  };
  const view = mergeGeometries([q(16.9, .9, .42, 0, -.33, 2.84), q(16.9, .9, .4, 0, -.33, -2.83), q(.4, .9, 5.4, -8.26, -.33, 0), q(.4, .9, 5.4, 8.26, -.33, 0), q(16.4, .3, 5.4, 0, -.36, 0, .02), q(16.2, .16, .3, 0, -.86, 2.8, .03)]);
  const metal = patch(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .34, metalness: .92 }), 'casing', {
    relief: 1,
    color: `float ch=n2(vec2(vW.x*1.3+vW.z*2.,(vW.y+vW.z)*170.))*.6+n2(vec2(vW.x*4.,(vW.y-vW.z)*320.))*.4; float su=uW>0.?smoothstep(0.,.3,damp(vW)):0.;
      float pl=step(vW.y,-.15)*step(abs(vW.z),2.6)*step(abs(vW.x),8.05); vec3 c=mix(vec3(.075,.085,.115),mix(vec3(.16,.095,.05),vec3(.12,.16,.21),uSnow),uQ)*(.62+.7*ch); c=mix(c,vec3(.05,.17,.19)*(.8+.4*ch),su);
      c=mix(c,mix(vec3(.008,.009,.013),vec3(.12,.2,.17)*(.7+.5*n2(vW.xz*50.)),su),pl); diffuseColor.rgb=c; gH=ch*.0016; gR=mix(.8+.6*ch,2.4,pl);`,
    ray: `vec3 blue=mix(vec3(.01,.30,1.),mix(vec3(1.,.42,.05),vec3(.45,.72,1.),uSnow),uQ); float su=uW>0.?smoothstep(0.,.3,damp(vW)):0.; blue=mix(blue,vec3(.02,.42,.46),su);
      float led=step(vW.y,-.775)*step(2.7,vW.z); totalEmissiveRadiance+=blue*led*(.55+.75*exp(-vW.x*vW.x*.05));
      float old=smoothstep(3.,3.05,vW.z)*smoothstep(-.78,.1,vW.y); float ch2=n2(vec2(vW.x*1.3+vW.z*2.,(vW.y+vW.z)*170.)); totalEmissiveRadiance+=mix(mix(vec3(.004,.010,.034),vec3(.060,.022,.006),uQ*(1.-uSnow)),mix(vec3(.02,.035,.06),vec3(.004,.075,.085),su),max(su,uQ*uSnow))*old*(.5+.8*ch2); totalEmissiveRadiance+=blue*exp(-abs(vW.y-.12)*26.)*step(2.6,vW.z)*.10*(1.+uQ*2.5);
      for(int i=0;i<2;i++){ vec2 d=vW.xz-uSide[i].xy; totalEmissiveRadiance+=vec3(.01,.16,.9)*uSide[i].z*.75/(1.+pow(length(d),3.)*2.)*step(-.4,vW.y); }
      totalEmissiveRadiance+=su*vec3(.10,.55,.55)*caustics(vec2(vW.x,vW.z+vW.y*1.3)*.21)*(.55+1.1*step(vW.y,-.15)*step(abs(vW.z),2.6));`,
  });
  const k = new THREE.Mesh(view, metal);
  k.castShadow = k.receiveShadow = true;
  scene.add(k);
}
