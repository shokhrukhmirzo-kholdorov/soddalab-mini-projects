// Glass caps: the keyboard under water, the lifted Ctrl and K, columns of light, flying pieces, the key with a landscape
import * as THREE from 'three';
import { LIB, U } from './glsl.js';
import { BUTTON, topCode, lidGeo } from './button.js';
import { SCENERY } from './scenery.js';
import { ease, lerp, mulberry32 } from '../shared/utils.js';

const FS = /* glsl */`
uniform sampler2D tSymbol; uniform vec4 uMz; uniform mat4 uInverseMatrix; varying vec3 vW,vN,vL,vShade; varying float vQir,vPower,vEn; flat varying float vKind,vId;
vec3 surroundings(vec3 d){ float a=atan(d.x,-d.z); vec3 c=vec3(.008,.018,.055)*(1.2+d.y); vec3 t=mix(vec3(.75,.88,1.3),vec3(.45,1.2,1.25),uW);
  c+=t*2.6*smoothstep(.55,.95,d.y)*(.4+.6*smoothstep(.1,.6,sin(d.x*7.+1.))); c+=t*3.4*smoothstep(.16,.0,abs(a-1.9))*smoothstep(-.5,.2,d.y); c+=vec3(1.3,.85,.5)*1.9*smoothstep(.10,.0,abs(a+2.2))*smoothstep(-.4,.1,d.y); c+=t*1.6*smoothstep(.09,.0,abs(a+.7))*smoothstep(-.3,.2,d.y); c+=vec3(.05,.2,.9)*1.1*smoothstep(-.2,-.9,d.y); return c; }
`;
export function buildGlass({ scene, Q }) {
  const r = mulberry32(41),
    PIECE = 16,
    FLOATERS = 9,
    n = BUTTON.length,
    J = n + 4 + PIECE + FLOATERS,
    g = lidGeo(Q.low ? 3 : 5),
    en = new Float32Array(J),
    id = new Float32Array(J).fill(-1),
    kind = new Float32Array(J).fill(1),
    power = new THREE.InstancedBufferAttribute(new Float32Array(J), 1),
    shade = new Float32Array(J * 3).fill(1);
  BUTTON.forEach((t, i) => {
    en[i] = (t.breadth - 1) / 2;
    id[i] = i;
    kind[i] = 0;
  });
  const kC = topCode.ControlRight, kK = topCode.KeyK;
  en[n] = en[n + 2] = .125;
  id[n] = kC;
  id[n + 1] = kK;
  kind[n + 2] = kind[n + 3] = 2;
  for (const [a, k, s] of [['aEn', en, 1], ['aId', id, 1], ['aKind', kind, 1], ['aShade', shade, 3]]) g.setAttribute(a, new THREE.InstancedBufferAttribute(k, s));
  g.setAttribute('aPower', power);
  const uz = { ...U, uMz: { value: new THREE.Vector4(1, 0, 0, 0) }, uInverseMatrix: { value: new THREE.Matrix4() } };
  const mat = new THREE.ShaderMaterial({
    uniforms: uz,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    forceSinglePass: true,
    blending: THREE.CustomBlending,
    blendSrc: THREE.OneFactor,
    blendDst: THREE.OneMinusSrcAlphaFactor,
    vertexShader: `attribute float aQir,aEn,aId,aKind,aPower; attribute vec3 aShade; varying vec3 vW,vN,vL,vShade; varying float vQir,vPower,vEn; flat varying float vKind,vId;
      void main(){ vec3 p=position; p.x+=sign(p.x)*aEn; vec4 w=modelMatrix*instanceMatrix*vec4(p,1.); vW=w.xyz; mat3 m=mat3(instanceMatrix); vN=normalize(m*(normal/vec3(dot(m[0],m[0]),dot(m[1],m[1]),dot(m[2],m[2])))); vL=p; vQir=aQir; vPower=aPower; vShade=aShade; vKind=aKind; vId=aId; vEn=aEn; gl_Position=projectionMatrix*viewMatrix*w; }`,
    fragmentShader: `${LIB} ${FS}
      void main(){ float su=0.; if(vKind<.5){ if(uW<=0.) discard; su=damp(vW)+.05-.35*n2(vW.xy*6.); if(su<0.) discard; } if(vPower<.004) discard;
       vec3 V=normalize(cameraPosition-vW), N=normalize(vN); if(dot(N,V)<0.) N=-N; float nv=max(dot(N,V),0.), f=pow(1.-nv,3.);
       float a,qir=pow(clamp(vQir,0.,1.),1.5); vec3 c;
       if(vKind>1.5){ float h=clamp(vL.y/.64,0.,1.); vec2 p=vL.xz/(.46-.18*h); float ma=exp(-dot(p,p)*3.);   // an upside-down column of light
         vec3 is=vec3(.05,.20,.95)*(pow(h,1.6)*1.5+.05)+vec3(.55,.75,1.2)*pow(h,3.5)*1.5*(.15+ma); float chz=pow(n2(vec2((vW.x+vW.z*.6)*13.,1.+uT*.25)),2.6)*1.7; c=is*(.12+chz*.55)+f*vec3(.20,.34,.85)*.30;
         vec3 sp=.5+.5*cos(6.283*(vW.y*.42+vec3(0.,.33,.67))+vW.x*3.); c+=vec3(.62,.80,1.25)*(pow(h,9.)*1.9+pow(h,4.)*ma*.9); c+=qir*mix(vec3(.22,.40,.95),sp*1.5,.65*smoothstep(.45,.8,n2(vec2(vW.y*1.7,vW.x*4.))))*.55; a=.06+.16*pow(h,2.); }
       else {
         vec3 R=reflect(-V,N); c=surroundings(R)*(.05+.75*f); vec3 k; for(int i=0;i<3;i++){ vec3 q=refract(-V,N,1./(1.36+.07*float(i))); q=reflect(q,normalize(N.zxy+vec3(.2,.4,.1))); k[i]=surroundings(q)[i]; } c+=k*(vKind<.5?.05:.15);
         c+=qir*(vKind<.5?vec3(.16,.88,.95):vec3(.32,.50,1.05))*(vKind<.5?.55:.62); a=(vKind<.5?.03:.05)+.30*f+qir*.22;
         vec3 sp=clamp(.5+.6*cos(6.283*(vL.x*.8+vL.y*1.1+N.x*.6+vec3(0.,.33,.67))),0.,1.); if(vKind>.5) c+=sp*qir*.55*smoothstep(.45,.75,n2(vW.xy*1.3+vL.xz*3.));
         vec2 b=vec2(vL.x,vL.z+.008)/.62+.5; if(vId>=0.&&vL.y>.58&&all(greaterThan(b,vec2(.02)))&&all(lessThan(b,vec2(.98)))){ vec2 uv=(vec2(mod(vId,10.),floor(vId/10.))+b)/vec2(10.,8.); uv.y=1.-uv.y; float glyph=texture2D(tSymbol,uv).r; c+=glyph*mix(vec3(.85,.95,1.2),vec3(.8,1.1,1.1),uW)*1.05; a=max(a,glyph*.8); }
         if(vKind<.5){ float ks=caustics(vW.xz*.23+vW.y*.12); c+=vec3(.10,.85,.88)*ks*(.05+.6*step(.8,N.y))*.42; c*=.8; c+=vec3(.0,.012,.015); c*=smoothstep(0.,.35,su)*.85+.15; c+=vec3(.5,1.,1.)*exp(-su*7.)*.8; c=waterColor(c,vW)-waterColor(vec3(0.),vW); }
         else if(vKind<1.5) c+=vec3(.05,.10,.26)*(.4+.6*smoothstep(.1,.64,vL.y));
       }
       gl_FragColor=vec4(max(c,0.)*vPower*vShade,a*vPower); }`
  });
  uz.tSymbol = U.tSymbol;
  const m = new THREE.InstancedMesh(g, mat, J);
  m.frustumCulled = false;
  m.renderOrder = 6;
  scene.add(m);

  // the large key with a landscape: a real volume inside, thick glass outside
  const qg = lidGeo(8), QU = { ...U, uMz: uz.uMz, uInverse: { value: new THREE.Matrix4() }, uVisible: { value: 0 } };
  const heroKey = new THREE.Mesh(qg, new THREE.ShaderMaterial({
    uniforms: QU, transparent: true,
    vertexShader: 'attribute float aQir; varying vec3 vW,vL,vN; varying float vQir; void main(){ vL=position; vQir=aQir; vN=mat3(modelMatrix)*normal; vW=(modelMatrix*vec4(position,1.)).xyz; gl_Position=projectionMatrix*viewMatrix*vec4(vW,1.); }',
    fragmentShader: `${LIB} ${SCENERY} ${FS.split('\n').filter((l) => !l.startsWith('uniform')).join('\n')} uniform vec4 uMz; uniform mat4 uInverse,modelMatrix; uniform float uVisible; varying vec3 vW,vL,vN; varying float vQir;
      void main(){ vec3 V=normalize(cameraPosition-vW), N=normalize(vN); float nv=max(dot(N,V),0.), f=pow(1.-nv,3.), qir=pow(clamp(vQir,0.,1.),1.3);
       vec3 dl=normalize((uInverse*vec4(-V,0.)).xyz), take=(uInverse*vec4(vW,1.)).xyz, nl=normalize((uInverse*vec4(N,0.)).xyz); float inside=smoothstep(.584,.598,take.y)*smoothstep(.30,.275,abs(take.x))*smoothstep(.302,.272,abs(take.z+.008)); vec3 Nu=normalize(mat3(modelMatrix)*vec3(-take.x*.35,1.,0.)); N=normalize(mix(N,Nu,inside)); f=mix(f,pow(1.-max(dot(Nu,V),0.),3.),inside); vec3 dr=normalize(mix(dl,-vec3(0.,1.,0.),.10));
       vec3 mz=scenery(vec3(take.x,-take.z,.64-take.y),vec3(dr.x,-dr.z,-dr.y),uMz);
       vec3 R=reflect(-V,N), k; for(int i=0;i<3;i++){ vec3 q=refract(-V,N,1./(1.34+.08*float(i))); k[i]=surroundings(reflect(q,normalize(N.yzx+vec3(.1,.5,.2))))[i]; }
       vec3 side=k*.13+surroundings(R)*.10+vec3(.010,.022,.065)+mz*.05*smoothstep(.05,.6,take.y); float ik=smoothstep(.3,.7,n2(take.xz*9.+take.y*7.)); vec3 sp=clamp(.5+.65*cos(6.283*(take.x*1.6+take.y*2.3+N.x+vec3(0.,.33,.67))),0.,1.);
       vec3 c=mix(side,mz,inside); c+=surroundings(R)*f*mix(.55,.35,inside)+qir*mix(vec3(.25,.38,.85),sp*1.3,.6*ik*ik)*.6; c+=exp(-pow((take.y-.045)*30.,2.))*vec3(.4,.55,1.)*.45*(1.-inside);
       gl_FragColor=vec4(c,uVisible); }` }));
  heroKey.renderOrder = 7;
  scene.add(heroKey);

  const M = new THREE.Matrix4(),
    q = new THREE.Quaternion(),
    e = new THREE.Euler(),
    p = new THREE.Vector3(),
    s = new THREE.Vector3(),
    lay = (i, x, y, z, a, b, c, sx, sy, sz, k) => {
      m.setMatrixAt(i, M.compose(p.set(x, y, z), q.setFromEuler(e.set(a, b, c)), s.set(sx, sy, sz)));
      power.array[i] = k;
    };
  const U1 = Array.from({ length: PIECE }, () => [r(), r(), r(), r()]),
    U2 = [[-3.2, 1.9, -1.5, .95], [3.3, 2.0, -.6, 1.05], [3.5, .3, .4, .9], [-3.1, -.75, .4, 1], [1.75, -1.95, 1.2, 1.1], [-1.3, -2.1, -.6, .75], [-.35, -1.75, -3, .5], [-4.9, .6, -4, .9], [5.2, -1.1, -3.4, .9]];
  const T = BUTTON[kC], K = BUTTON[kK], LIFT_HEIGHT = 2.35;
  return {
    heroKey, LIFT_HEIGHT,
    update(P, press, t, mz) {
      BUTTON.forEach((k, i) => lay(i, k.x, .05 - .2 * press[i], k.z, 0, 0, 0, 1, 1, 1, P.w > 0 ? 1 : 0));
      const o = P.o, ku = ease(0, .16, o) * (1 - .0 * P.m), h = ease(.05, 1, o), yo = h * LIFT_HEIGHT + Math.sin(t * 1.3) * .05 * h, flee = P.m;
      const cy = .69 + yo, tz = lerp(T.z, T.z - .1, h), kz = lerp(K.z, K.z + .5, h), xk = lerp(K.x, K.x + .12, h), xc = lerp(T.x, T.x - .15, h);
      lay(n, xc - flee * 2.2, cy + flee * 5.2, tz - flee * 1.4, flee * .7 + h * .03 * Math.sin(t), -.12 * h + flee * .8, flee * -.4, 1, 1, 1, ku);
      lay(n + 1, xk, cy, kz, 0, .12 * h, 0, 1, 1, 1, ku * (1 - ease(0, .25, flee)));
      const uk = ku * (1 - ease(0, .55, flee)); // columns: the narrow end is at the bottom
      lay(n + 2, xc, cy + .02, tz, Math.PI, 0, 0, .98, Math.max(.01, (yo + .02) / .64), .98, uk);
      lay(n + 3, xk, cy + .02, kz, Math.PI, 0, 0, .98, Math.max(.01, (yo + .02) / .64), .98, uk);
      U1.forEach(([a, b, c, d], i) => {
        const f = (i / PIECE + t * .055 * 2 / 1.8) % 1, y = .7 + f * 6.6 * ease(0, .8, o), z = .11 + .17 * a;
        lay(n + 4 + i, .19 + (b - .5) * .55 + Math.sin(t * .7 + i) * .05, y, 1.4 + (c - .5) * .7, t * (.3 + a * .5) + i, t * .35 + b * 6, .5 * (d - .5) + i, z * 1.9, z * 1.5, z, o * ease(0, .08, f) * (1 - ease(.8, 1, f)) * 1.5);
      });
      const hx = .2, hy = 7.4, km = ease(.15, 1, P.m);
      U2.forEach(([x, y, z, k], i) => lay(n + 4 + PIECE + i, hx + x * (1.5 - .5 * km), hy + y * (1.35 - .35 * km) - (1 - km) * 2.5, z, .9 + Math.sin(t * .22 + i * 2) * .25 + i, i * 1.7 + t * .06, i * .9 + Math.cos(t * .2 + i) * .15, k * km, k * km, k * km, km * .85));
      m.instanceMatrix.needsUpdate = power.needsUpdate = true;
      // the K cap turns into the key with a landscape
      const km2 = ease(0, 1, P.m), S = lerp(1, 3.1, km2);
      heroKey.visible = P.m > .001;
      heroKey.scale.set(S * lerp(1, 1.3, km2), S, S);
      heroKey.position.set(lerp(xk, hx, km2), lerp(cy, hy - .15, km2), lerp(kz, .4, km2));
      heroKey.rotation.set(1.12 * km2, .12 * (1 - km2) + Math.sin(t * .42) * .2 * km2, (-.05 + Math.sin(t * .55 + 1) * .05) * km2, 'YXZ');
      heroKey.updateMatrixWorld();
      QU.uInverse.value.copy(heroKey.matrixWorld).invert();
      QU.uVisible.value = ease(0, .12, P.m);
      const v = uz.uMz.value;
      v.set(mz.desert, mz.sea, mz.snow, mz.night);
    },
  };
}
