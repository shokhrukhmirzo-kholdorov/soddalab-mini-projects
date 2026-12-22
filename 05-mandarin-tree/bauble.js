// Glass bauble: the dome forms from the bottom up; cap, ring, string and the snow inside
import * as THREE from 'three';
import { pattern, NOISE } from './utils.js';
import { hills } from './nature.js';

export const SR = 1.8;
export function bauble(Q) {
  const G = new THREE.Group(), g = new THREE.SphereGeometry(SR, 80, 56), U = { uB: { value: -2 }, uT: { value: 0 }, uZ: { value: 0 } };
  const make = (old) => new THREE.ShaderMaterial({ side: old ? THREE.FrontSide : THREE.BackSide, transparent: true, depthWrite: false, uniforms: U,
    blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
    vertexShader: 'varying vec3 vP,vN2,vV; void main(){ vP=position; vec4 w=modelMatrix*vec4(position,1.); vN2=normalize(mat3(modelMatrix)*normal); vV=cameraPosition-w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }',
    fragmentShader: `varying vec3 vP,vN2,vV; uniform float uB,uT,uZ; ${NOISE}
      float windowAt(vec2 p,vec2 c,vec2 s){ vec2 q=(p-c)/s; vec2 a=smoothstep(1.,.5,abs(q)); float m=smoothstep(.0,.07,abs(q.x))*smoothstep(.0,.07,abs(q.y)); return a.x*a.y*(.25+.75*m); }
      float flakes(vec2 p,float s){ float r=length(p)/s; if(r>1.)return 0.; float a=mod(atan(p.y,p.x)+.5236,1.0472)-.5236; vec2 q=vec2(cos(a),abs(sin(a)))*r; float w=.035;
        float d=smoothstep(w,.0,q.y)*step(q.x,.95); for(int i=1;i<4;i++){ float x=float(i)*.24; vec2 e=q-vec2(x,0.); float l=dot(e,vec2(.6,.8)); d=max(d,smoothstep(w,.0,abs(dot(e,vec2(.8,-.6))))*step(0.,l)*step(l,.26-.045*float(i))); } return d; }
      void main(){ float k=n3(vP*3.)*.10+n3(vP*11.)*.04, c=uB-vP.y+k; if(c<0.)discard;
        vec3 n=normalize(vN2)*${old ? '1.' : '-1.'}, v=normalize(vV), R=reflect(-v,n); float nv=max(dot(n,v),0.), f=pow(1.-nv,${old ? '4.6' : '5.2'}); vec3 col=vec3(0.); float al=0.;
        float ya=(1.-smoothstep(0.,.07,c))*step(uB,1.95); col+=vec3(1.6,.72,.18)*ya*ya*1.5;
        vec2 h=vec2(atan(R.x,R.z),R.y); ${old ? `
        float o1=windowAt(h,vec2(-.98,.52),vec2(.20,.24));
        float o2=windowAt(h,vec2(.95,.40),vec2(.12,.20)); col+=vec3(.75,.82,.95)*o1*.26+vec3(1.5,.78,.30)*o2*.45; al+=o1*.025;
        float bok=0.; for(int i=0;i<7;i++){ float z=float(i); vec2 cc=vec2(-2.2+z*.72+.2*sin(z*5.),.34+.22*sin(z*2.7)); bok+=smoothstep(.055,.03,length(h-cc)); } col+=vec3(1.5,.75,.25)*bok*.35;
        // frost pattern: along the edge, with a few snowflakes
        vec2 q=vP.xy; float ch=smoothstep(.62,1.,length(vP.xy)/${SR.toFixed(2)}), ay=ch*smoothstep(.5,.78,fb3(vP*5.)*.6+n3(vP*26.)*.45)*step(0.,vP.z)*smoothstep(1.3,-.6,vP.y);
        float pr=step(0.,vP.z)*(flakes(q-vec2(-1.08,.62),.22)+flakes(q-vec2(1.12,.30),.26)+flakes(q-vec2(-1.22,-.28),.20)+flakes(q-vec2(.96,-.72),.18)+flakes(q-vec2(.92,.98),.15)+flakes(q-vec2(-.78,1.16),.13));
        col+=vec3(.62,.78,1.)*(ay*.06+pr*.34); al+=ay*.02+pr*.12;
        vec3 H=normalize(normalize(vec3(-.5,.8,.6))+v); col+=vec3(1.0,.9,.75)*pow(max(dot(n,H),0.),500.)*2.;` : `
        col+=vec3(1.1,.5,.15)*pow(max(dot(n,normalize(vec3(.4,-.8,-.4))),0.),5.)*.10;`}
        vec3 os=mix(vec3(.16,.18,.22),vec3(.92,.92,.88),smoothstep(-.4,.9,R.y)); os+=vec3(1.3,.55,.14)*smoothstep(.0,.9,-R.y+.2*R.x)*.8;
        col+=os*(f*.11+pow(1.-nv,16.)*1.15); al+=f*.02; float wave=uZ<0.?0.:exp(-pow((length(vP.xy-vec2(0.,-.2))-uZ*2.6)*7.,2.))*exp(-uZ*1.6)*step(.001,uZ); col+=vec3(1.4,.8,.3)*wave*.5;
        gl_FragColor=vec4(col,clamp(al,0.,.9)); }` });
  const back = new THREE.Mesh(g, make(false)), old = new THREE.Mesh(g, make(true)); back.renderOrder = -1; old.renderOrder = 20; G.add(back, old);
  // snow inside
  const edge = (a) => .12 * (hills(Math.cos(a) * 2 + 9, Math.sin(a) * 2 + 4) - .4) + .09 * (hills(Math.cos(a) * 9 + 2, Math.sin(a) * 9 + 6) - .4);
  const tp = (x, z, a, b, r, h) => h * Math.exp(-((x - a) ** 2 + (z - b) ** 2) / r), heap = (x, z) => tp(x, z, .1, -.1, .5, .06) + tp(x, z, -.72, .55, .10, .05) + tp(x, z, .78, .42, .08, .04) + tp(x, z, .15, .92, .07, .035) + tp(x, z, -.5, -.8, .2, .06);
  const N = 200, K = 46, yq = -1.40, p = [], ix = [];
  for (let j = 0; j <= K; j++) for (let i = 0; i <= N; i++) { const a = i / N * 6.28319, ye = yq + edge(a), rq = Math.sqrt(SR * SR - ye * ye) * .965; let r, y; if (j <= 34) { r = rq * j / 34; y = yq + (heap(Math.cos(a) * r, Math.sin(a) * r) + .12 * (hills(Math.cos(a) * r * 2.2 + 7, Math.sin(a) * r * 2.2 + 5) - .42) + .12 * (hills(Math.cos(a) * r * 9, Math.sin(a) * r * 9 + 5) - .4)) * (1 - (j / 34) ** 8) + edge(a) * (j / 34) ** 3; } else { const q = (j - 34) / (K - 34), b = Math.acos(-ye / SR) * (1 - q), h = SR * (.965 - .03 * Math.min(1, q * 5) * hills(Math.cos(a) * 14 * Math.sin(b) + 3, Math.sin(a) * 14 * Math.sin(b) + b * 9)); r = Math.sin(b) * h; y = -Math.cos(b) * h; } p.push(Math.cos(a) * r, y, Math.sin(a) * r); }
  for (let j = 0; j < K; j++) for (let i = 0; i < N; i++) { const a = j * (N + 1) + i, b = a + N + 1; ix.push(a, a + 1, b, b, a + 1, b + 1); }
  const qg = new THREE.BufferGeometry(); qg.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); qg.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(p.length / 3 * 2), 2)); qg.setIndex(ix); qg.computeVertexNormals();
  const snow = new THREE.Mesh(qg, pattern(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .8, envMapIntensity: .5 }), 'mandarin-snow', `
    float a=fb3(vP*4.2), b=n3(vP*64.), u=h13(floor(vP*180.)), m=length(vP.xz), o=smoothstep(.45,1.55,m), yn=smoothstep(-1.38,-1.62,vP.y);   // warm shade in the middle, bluish at the edge
    diffuseColor.rgb=mix(vec3(.34,.29,.25),vec3(.11,.16,.23),o)*(.72+.45*a+.08*b)*(1.-.86*yn);
    totalEmissiveRadiance+=vec3(.26,.088,.014)*exp(-m*m*1.8)*(.6+.8*a)+vec3(.010,.014,.026)*o; slH=a*.05+b*.006; slR=u>.985?.2:1.05-.15*b;`)); snow.receiveShadow = true; G.add(snow);
  // cap
  const gold = pattern(new THREE.MeshStandardMaterial({ color: 0xe09a35, metalness: 1, roughness: .27, side: THREE.DoubleSide }), 'mandarin-cap', `
    float a=atan(vP.z,vP.x), y=vP.y, b=smoothstep(.02,.04,y)*smoothstep(.25,.22,y), z=a*7.; vec2 q=vec2(fract(z/3.14159)-.5,(y-.13)/.19);
    float gu=smoothstep(.09,.0,abs(length(q*vec2(1.,1.))-.30-.08*cos(atan(q.y,q.x)*4.)))+smoothstep(.07,0.,abs(q.x*q.y)-.0)*.0; float c=fb3(vP*13.); diffuseColor.rgb*=.72+.6*c-.45*gu*b; slH=-gu*b*.014+c*.004; slR=.8+.7*c+.4*gu*b;`);
  const C = new THREE.Group(), pr = [[.40, -.07], [.44, -.03], [.43, .0], [.385, .02], [.375, .13], [.385, .235], [.42, .25], [.43, .285], [.40, .32], [.30, .37], [.16, .41], [.10, .46], [.10, .50], [.06, .54], [0, .55]].map((x) => new THREE.Vector2(...x));
  const cm = new THREE.Mesh(new THREE.LatheGeometry(pr, 48), gold); cm.castShadow = true; C.add(cm);
  const beads = new THREE.InstancedMesh(new THREE.SphereGeometry(.028, 8, 6), gold, 34), X = new THREE.Matrix4(); for (let i = 0; i < 34; i++) beads.setMatrixAt(i, X.makeTranslation(Math.cos(i / 34 * 6.2832) * .435, .005, Math.sin(i / 34 * 6.2832) * .435)); C.add(beads);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(.15, .026, 10, 36), gold); ring.position.y = .68; ring.rotation.y = .5; C.add(ring);
  C.position.y = SR - .04; G.add(C);
  const ipm = pattern(new THREE.MeshStandardMaterial({ color: 0xd9a04a, roughness: .55, metalness: .35 }), 'mandarin-ip', 'float z=sin(vP.y*190.+atan(vP.z,vP.x)*2.); slH=z*.006; diffuseColor.rgb*=.75+.35*z;');
  const ip = new THREE.Mesh(new THREE.CylinderGeometry(.017, .017, 1, 8), ipm); ip.geometry.translate(0, .5, 0);
  Object.assign(G, { U, snow, cap: C, ip, glass: [back, old] }); return G;
}
