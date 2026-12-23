// Earth: coasts and cities are drawn on a canvas, clouds are baked once; surface, air, sun and stars are shaders.
// The group always travels with the camera (no parallax at the real distance), only the turn is visible.
import * as THREE from 'three';
import { mulberry32, NOISE } from '../shared/utils.js';
import { DRY, WATER, CITY } from './coast.js';

// LAT, LON: the point under the station
const R = 100, H = 1.122 * R, L0 = -16, L1 = 62, B0 = 21, B1 = 68, LAT = 26.5, LON = 14.5;
const G2 = Math.PI / 180;

function map(low) {   // red: land, green: lights
  const W = low ? 3072 : 4096, Hh = Math.round(W * (B1 - B0) / (L1 - L0)), c = document.createElement('canvas');
  c.width = W;
  c.height = Hh;
  const x = c.getContext('2d', { willReadFrequently: true }), r = mulberry32(73), k = W / (L1 - L0),
    X = (l) => (l - L0) * k, Y = (b) => (B1 - b) * k;
  const fine = (p) => {
    let q = [...p, p[0]];
    for (let d = 0; d < 5; d++) {
      const n = [q[0]];
      for (let i = 1; i < q.length; i++) {
        const a = q[i - 1], b = q[i], dx = b[0] - a[0], dy = b[1] - a[1], s = (r() - .5) * .26;
        n.push([(a[0] + b[0]) / 2 - dy * s, (a[1] + b[1]) / 2 + dx * s], b);
      } q = n;
    } return q;
  };
  const path = (q) => {
    x.beginPath(); q.forEach((p, i) => (i ? x.lineTo(X(p[0]), Y(p[1])) : x.moveTo(X(p[0]), Y(p[1]))));
  };
  const Qr = DRY.map(fine), S = WATER.map(fine);
  x.fillStyle = '#000';
  x.fillRect(0, 0, W, Hh);
  x.fillStyle = '#f00';
  for (const q of Qr) { path(q); x.fill(); } x.fillStyle = '#000';
  for (const q of S) { path(q); x.fill(); }
  const sharp = x.getImageData(0, 0, W, Hh).data,
    dry = (l, b) => { const i = (Math.round(Y(b)) * W + Math.round(X(l))) * 4; return sharp[i] > 128; };
  x.globalCompositeOperation = 'lighter';
  // a soft spot is drawn once and copied to many places
  const d = document.createElement('canvas');
  d.width = d.height = 64;
  const dx = d.getContext('2d'), gr = dx.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, 'rgba(0,255,0,1)');
  gr.addColorStop(.3, 'rgba(0,255,0,.42)');
  gr.addColorStop(.6, 'rgba(0,255,0,.12)');
  gr.addColorStop(1, 'rgba(0,255,0,0)');
  dx.fillStyle = gr;
  dx.fillRect(0, 0, 64, 64);
  const ray = (l, b, q, a) => {
    x.globalAlpha = Math.min(1, a); const s = q * k; x.drawImage(d, X(l) - s, Y(b) - s, s * 2, s * 2);
  };
  const N = () => (r() + r() + r() - 1.5) * 1.1, near = [];
  for (const [l, b, w] of CITY) {
    ray(l, b, .20 + .22 * w, .16 + .10 * w); ray(l, b, .06 + .055 * w, 1);
    const n = Math.round(22 + w * w * 34);
    for (let i = 0; i < n; i++) {
      const e = .22 + w * .42, a = l + N() * e * 1.35, c2 = b + N() * e;
      if (dry(a, c2)) ray(a, c2, .022 + r() * r() * .07, .25 + r() * .7);
    }
    for (const [l2, b2, w2] of near) {
      const m = Math.hypot((l - l2) * .75, b - b2);
      if (m < 2.6 && r() < .75) {
        const u = Math.round(m * 16);
        for (let i = 1; i < u; i++) {
          const t = i / u, e = Math.sin(t * 9 + l) * .05;
          const a = l + (l2 - l) * t + e, c2 = b + (b2 - b) * t - e;
          if (dry(a, c2) && r() < .8) ray(a, c2, .018 + r() * .025, .16 + r() * .3 * Math.min(w, w2));
        }
      }
    } near.push([l, b, w]);
  }
  const DENSE = [
    [-9, 22, 38, 56, 2600], [7, 15, 42, 46.2, 700], [12, 18.5, 38, 42, 380], [19, 42, 40, 56, 1700],
      [26, 42, 36, 41.5, 700], [30.2, 32.2, 29.8, 31.5, 520], [34.2, 36.8, 31, 37, 260], [-8, 11, 33, 37, 520],
      [42, 60, 24, 40, 600], [-5, 1.5, 50.5, 55, 420]
  ];
  for (const [a, b, c1, d1, n] of DENSE) for (let i = 0; i < n; i++) {
    const l = a + r() * (b - a), h = c1 + r() * (d1 - c1);
    if (dry(l, h)) ray(l, h, .018 + r() * r() * .055, .14 + r() * r() * .75);
  }
  for (const q of Qr) for (const [l, b] of q) if (r() < (b > 35 && b < 47 && l > -2 && l < 37 ? .13 : .04)) ray(
    l + (r() - .5) * .1, b + (r() - .5) * .1, .02 + r() * .05, .2 + r() * .5
  );
  // Nile valley
  for (let i = 0, b = 24; i < 260; i++, b += .028) {
    const l = 32.7 - Math.sin(b * 1.7) * .5 - (b > 27 ? (b - 27) * .5 : 0);
    ray(l + N() * .05, b, .03 + r() * .06, .3 + r() * .5);
  }
  x.globalAlpha = 1;
  const t = new THREE.CanvasTexture(c);
  t.anisotropy = 8;
  t.colorSpace = THREE.NoColorSpace;
  t.generateMipmaps = true;
  return t;
}

function bakeCloud(renderer, low) {   // periodic field of clouds: red is density, green is fine relief
  const n = low ? 1024 : 2048,
    rt = new THREE.WebGLRenderTarget(
      n, n,
        {
          wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, generateMipmaps: true,
          minFilter: THREE.LinearMipmapLinearFilter, depthBuffer: false, anisotropy: 8
        }
    );
  const m = new THREE.ShaderMaterial({ depthTest: false, vertexShader: 'varying vec2 vU; void main(){ vU=uv; gl_Position=vec4(position.xy,0.,1.); }', fragmentShader: `varying vec2 vU; ${NOISE}
    float pn(vec2 p,float d){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); vec2 a=mod(i,d), b=mod(i+1.,d); return mix(mix(h12(a+.5),h12(vec2(b.x,a.y)+.5),f.x),mix(h12(vec2(a.x,b.y)+.5),h12(b+.5),f.x),f.y); }
    float pf(vec2 u,float d,int k){ float a=.5,s=0.; for(int i=0;i<8;i++){ if(i>=k) break; s+=a*pn(u*d+float(i)*7.,d); d*=2.; a*=.5; } return s; }
    void main(){ vec2 u=vU; vec2 w=vec2(pf(u+.13,5.,5),pf(u+.57,5.,5))-.5; float a=pf(u+w*.20,6.,8); vec2 w2=vec2(pf(u+.3,14.,4),pf(u+.8,14.,4))-.5; float b=1.-abs(2.*pf(u+w*.12+w2*.05,18.,7)-1.); float c=pf(u+w*.2+w2*.03,24.,7); gl_FragColor=vec4(a*.72+b*.28,c,b,1.); }` });
  const s = new THREE.Scene(), q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), m);
  q.frustumCulled = false;
  s.add(q);
  const e = renderer.getRenderTarget();
  renderer.setRenderTarget(rt);
  renderer.render(s, new THREE.Camera());
  renderer.setRenderTarget(e);
  q.geometry.dispose();
  m.dispose();
  return rt.texture;
}

const SURFACE = `varying vec3 vP; varying vec3 vW; uniform sampler2D tX,tB; uniform vec3 uC,uS; uniform float uT,uF,uOvercast,uDawn; ${NOISE}
vec2 ll(vec3 n){ return vec2(degrees(atan(n.x,n.z)),degrees(asin(clamp(n.y,-1.,1.)))); }
vec2 cloud(vec2 q){ float a=fract(uF),b=fract(uF+.5); vec2 d=vec2(.030,.008); vec4 A=texture2D(tB,q+d*(a-.5)), B=texture2D(tB,q+vec2(.37,.21)*0.+d*(b-.5)); vec4 m=mix(B,A,1.-abs(2.*a-1.)); return vec2(m.r,m.g); }
float dense(vec2 q){ vec2 m=cloud(q); float ch=mix(.580,.455,uOvercast); float d=smoothstep(ch,ch+mix(.17,.24,uOvercast),m.x+(m.y-.45)*.22); vec4 p=texture2D(tB,q*2.7+.19), r=texture2D(tB,q*6.1+.43); float k=smoothstep(mix(.34,.24,uOvercast),mix(.62,.70,uOvercast),p.g*.6+r.b*.4); return d*mix(mix(.12,.22,uOvercast),1.,k); }
// height of the large heaped clouds at dawn
float top(vec2 q){ return (texture2D(tB,q).r-.5)*1.7+(texture2D(tB,q*3.1+.27).b-.62)*.42+(texture2D(tB,q*8.3+.61).b-.62)*.17; }
void main(){ vec3 n=normalize(vP), wn=normalize(vW-uC), e=normalize(cameraPosition-vW); vec2 g=ll(n), t=(g-vec2(${L0.toFixed(1)},${B0.toFixed(1)}))/vec2(${(L1 - L0).toFixed(1)},${(B1 - B0).toFixed(1)}); vec4 m=texture2D(tX,t); vec2 bq=vec2(g.x*.74,g.y)/34.+vec2(.16,.62);
 float y=smoothstep(.35,.65,m.r), h=fb3(n*70.), h2=texture2D(tB,bq*1.7+.3).b, f=clamp(1.-dot(wn,e),0.,1.);
 vec3 ground=mix(vec3(.020,.026,.038),vec3(.064,.066,.074),smoothstep(.3,.75,h))*(.7+.7*h2);
 ground=mix(ground,ground*vec3(1.5,1.25,.95),smoothstep(34.,29.,g.y)*.8);
 vec3 water=vec3(.0035,.0125,.034)*(.75+.5*h2); water+=vec3(.035,.075,.15)*pow(max(dot(reflect(-e,wn),normalize(vec3(-.35,.55,-.75))),0.),7.)*.55;
 vec3 c=mix(water,ground,y); c+=vec3(.012,.036,.066)*exp(-abs(m.r-.5)*7.)*.6;
 float l=m.g, tw=.80+.40*n3(vec3(g*22.,uT*.8)); vec3 ch=vec3(1.,.47,.13)*pow(l,1.05)*3.6*tw+vec3(1.,.80,.50)*pow(l,2.6)*7.*tw;
 float b=dense(bq), so=dense(bq+vec2(-.0016,.0022)), re=clamp((b-so)*1.6+.55,0.,1.4);
 float snow=max(dot(wn,uS)+.42,0.); vec3 sun=normalize(uS); float side=pow(max(dot(-e,sun),0.),3.);
 c+=ch*(1.-b*.86)*mix(1.,.55,uDawn); c*=1.-.4*so*(1.-b);
 vec3 bt=vec3(.27,.34,.47)*(.22+1.10*re); 
 vec2 tq=bq*.62+vec2(.21,.08)+vec2(sin(6.2832*uF),0.)*.0025; float hT=top(tq), dT=smoothstep(.02,.20,hT);
 float yT=clamp((hT-top(tq+vec2(.0016,.0042)))*3.4+(hT-top(tq+vec2(.0048,.0125)))*1.7+.10,0.,1.4)*(.35+.65*smoothstep(0.,.35,hT));
 vec3 bd=vec3(.026,.048,.112)*(.5+1.4*smoothstep(0.,.4,hT))+vec3(1.10,.40,.11)*(.09+1.30*side)*yT;
 b=mix(b,dT,uOvercast);
 c=mix(c,mix(bt,bd*1.1,uDawn),b*mix(.74,.95,uOvercast)); c+=vec3(.05,.09,.17)*uDawn*.22*(1.-b);
 c=mix(c,mix(vec3(.022,.075,.20),vec3(.42,.20,.12)*side*side+vec3(.022,.060,.15),uDawn),pow(f,3.6)*mix(.62,.42,uDawn)); c+=mix(vec3(.08,.33,1.),vec3(.10,.24,.70)+vec3(1.3,.48,.12)*side*side,uDawn*.85)*pow(f,8.)*mix(.85,.6,uDawn); gl_FragColor=vec4(c,1.); }`;
const AIR = `varying vec3 vW; uniform vec3 uC,uS; uniform float uDawn; void main(){ vec3 d=normalize(vW-cameraPosition), o=cameraPosition-uC; float b=length(cross(o,d)), h=(b-${R.toFixed(1)})/${R.toFixed(1)}; h=max(h,0.); float side=max(dot(d,normalize(uS)),0.);
 float a=exp(-h*95.)*1.05+exp(-h*36.)*.17; vec3 c=vec3(.09,.38,1.25)*a+vec3(.5,.75,1.)*exp(-h*300.)*.8; vec3 q=vec3(.07,.19,.58)*(exp(-h*16.)*.34+exp(-h*80.)*.7)+vec3(1.5,.62,.20)*(exp(-h*70.)*pow(side,22.)*.9+exp(-h*26.)*pow(side,70.)*.34); c=mix(c,q,uDawn); c*=smoothstep(.12,.07,h); gl_FragColor=vec4(c,1.); }`;

export function buildGround({ renderer, Q }) {
  const G = new THREE.Group(), slanted = new THREE.Group(),
    V = 'varying vec3 vP; varying vec3 vW; void main(){ vP=position; vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }';
  const u = {
    tX: { value: map(Q.low) }, tB: { value: bakeCloud(renderer, Q.low) }, uC: { value: new THREE.Vector3() },
    uS: { value: new THREE.Vector3(0, -1, 0) }, uT: { value: 0 }, uF: { value: 0 }, uOvercast: { value: 0 },
    uDawn: { value: 0 }
  };
  const ball = new THREE.Mesh(
    new THREE.SphereGeometry(R, 256, 160),
      new THREE.ShaderMaterial({ uniforms: u, vertexShader: V, fragmentShader: SURFACE })
  );
  ball.position.y = -H;
  ball.frustumCulled = false;
  const air = new THREE.Mesh(
    new THREE.SphereGeometry(R * 1.121, 160, 96),
      new THREE.ShaderMaterial(
        {
          side: THREE.BackSide, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: u,
          vertexShader: V, fragmentShader: AIR
        }
      )
  );
  air.position.y = -H;
  air.frustumCulled = false;
  air.renderOrder = -2;
  slanted.add(ball, air);
  G.add(slanted);
  // stars
  const r = mulberry32(8), n = Q.amount(6000), P = new Float32Array(n * 3), S = new Float32Array(n * 2);
  for (let i = 0; i < n; i++) {
    const z = r() * 2 - 1, a = r() * 6.283, q = Math.sqrt(1 - z * z);
    P.set([Math.cos(a) * q * 300, z * 300, Math.sin(a) * q * 300], i * 3);
    S[i * 2] = Math.pow(r(), 6);
    S[i * 2 + 1] = r();
  }
  const yg = new THREE.BufferGeometry();
  yg.setAttribute('position', new THREE.BufferAttribute(P, 3));
  yg.setAttribute('aS', new THREE.BufferAttribute(S, 2));
  const yu = { uP: { value: 1000 }, uDawn: u.uDawn };
  const yl = new THREE.Points(
    yg,
      new THREE.ShaderMaterial(
        {
          uniforms: yu, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
          vertexShader: 'attribute vec2 aS; uniform float uP; varying vec2 vS; void main(){ vS=aS; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); gl_PointSize=max(1.3,uP*(.0011+.0036*aS.x)); }',
          fragmentShader: 'varying vec2 vS; uniform float uDawn; void main(){ float l=length(gl_PointCoord-.5)*2.; gl_FragColor=vec4(mix(vec3(.70,.82,1.),vec3(1.,.90,.78),vS.y)*(.34+3.2*vS.x)*exp(-l*l*3.2)*(1.-.55*uDawn),1.); }'
        }
      )
  );
  yl.frustumCulled = false;
  yl.renderOrder = -4;
  G.add(yl);
  // sun: the disc rises from behind the Earth, the halo is soft
  const kv = new THREE.PlaneGeometry(2, 2),
    qm = (f, d) => new THREE.ShaderMaterial(
      {
        uniforms: { uK: { value: 0 } }, transparent: true, depthWrite: false, depthTest: d,
        blending: THREE.AdditiveBlending,
        vertexShader: 'varying vec2 vU; void main(){ vU=uv*2.-1.; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
        fragmentShader: `varying vec2 vU; uniform float uK; void main(){ float l=length(vU); ${f} }`
      }
    );
  const side = new THREE.Mesh(kv, qm('gl_FragColor=vec4(vec3(1.,.66,.30)*5.*smoothstep(1.,.82,l)*uK,1.);', true)),
    same = new THREE.Mesh(
      kv,
        qm(
          'float a=exp(-l*l*40.)*.45+exp(-l*9.)*.30; gl_FragColor=vec4(vec3(1.,.50,.17)*a*smoothstep(1.,.5,l)*uK,1.);',
            true
        )
    );
  side.scale.setScalar(3.3);
  same.scale.setScalar(58);
  side.renderOrder = same.renderOrder = -3;
  G.add(side, same);
  const d = new THREE.Vector3();
  return {
    G, u,
    // drift: degrees the Earth has moved under us; dawn 0..1; overcast: cloud cover; qy: raises the horizon
    update({ camera, px, phase, f, drift, dawn, overcast, qy, sun }) {
      G.position.copy(camera.position);
      slanted.rotation.set(qy, 0, 0);
      ball.rotation.set(-(90 - LAT) * G2, 0, 0);
      ball.rotateY(-(LON + drift) * G2);
      G.updateMatrixWorld(true);
      u.uC.value.setFromMatrixPosition(ball.matrixWorld);
      u.uT.value = Math.sin(phase) * 3; u.uF.value = f * 2; u.uDawn.value = dawn; u.uOvercast.value = overcast; yu.uP.value = px;
      const ba = THREE.MathUtils.lerp(-.62, sun[1], dawn), az = sun[0];
      d.set(Math.sin(az) * Math.cos(ba), Math.sin(ba), -Math.cos(az) * Math.cos(ba));
      u.uS.value.copy(d);
      for (const m of [side, same]) {
        m.position.copy(d).multiplyScalar(200);
        m.lookAt(G.position);
        m.material.uniforms.uK.value = dawn;
        m.visible = dawn > .01;
      } return d;
    },
  };
}
