// Sky: a dome at dusk, stars, distant snowy mountains
import * as THREE from 'three';
import { mulberry32, pattern } from './utils.js';
import { hills } from './nature.js';

export const SUN = new THREE.Vector3(-.165, .03, -1).normalize();

// tiling noise texture, R: coarse, G: fine
let noiseT;
export function noiseTexture() {
  if (noiseT) return noiseT;
  const N = 256, r = mulberry32(17), d = new Uint8Array(N * N * 4), layer = (k) => { const g = Array.from({ length: k * k }, () => r()); return (x, y) => { x = x / N * k; y = y / N * k; const i = Math.floor(x), j = Math.floor(y); let a = x - i, b = y - j; a = a * a * (3 - 2 * a); b = b * b * (3 - 2 * b); const q = (m, n) => g[(n % k) * k + m % k]; return (q(i, j) * (1 - a) + q(i + 1, j) * a) * (1 - b) + (q(i, j + 1) * (1 - a) + q(i + 1, j + 1) * a) * b; }; };
  const A = [4, 8, 16, 32, 64].map(layer), B = [16, 32, 64, 128].map(layer);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { let a = .5, s = 0, u = 0; for (const f of A) { s += a * f(x, y); a *= .52; } a = .5; for (const f of B) { u += a * f(x, y); a *= .55; } const i = (y * N + x) * 4; d[i] = s / .97 * 255; d[i + 1] = u * 255; d[i + 3] = 255; }
  noiseT = new THREE.DataTexture(d, N, N); noiseT.wrapS = noiseT.wrapT = THREE.RepeatWrapping; noiseT.magFilter = THREE.LinearFilter; noiseT.minFilter = THREE.LinearMipmapLinearFilter; noiseT.generateMipmaps = true;
  noiseT.needsUpdate = true; return noiseT;
}

export function skyDome() {
  const m = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { uF: { value: 0 }, uS: { value: SUN }, uN: { value: noiseTexture() } },
    vertexShader: 'varying vec3 vD; void main(){ vD=position; vec4 p=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position,1.); gl_Position=p.xyww; }',
    fragmentShader: `varying vec3 vD; uniform float uF; uniform vec3 uS; uniform sampler2D uN;
      float h13(vec3 p){ p=fract(p*.1031); p+=dot(p,p.zyx+31.32); return fract((p.x+p.y)*p.z); }
      float starAt(vec3 d,float k,float o){ vec3 p=d*k,i=floor(p),f=fract(p)-.5; float h=h13(i); if(h<o) return 0.; vec3 c=vec3(h13(i+3.),h13(i+7.),h13(i+11.))*.6-.3; float l=length(f-c), tw=.65+.35*sin(6.2832*(uF*floor(2.+h13(i+5.)*5.)+h*9.)); return exp(-l*l*420.)*tw*(h-o)/(1.-o); }
      void main(){ vec3 d=normalize(vD); float h=d.y, az=atan(d.x,-d.z), q=max(dot(d,uS),0.), da=az-atan(uS.x,-uS.z), dh=h-uS.y, g=exp(-(da*da*9.+dh*dh*150.)), g2=exp(-(da*da*110.+dh*dh*700.));
        vec3 zen=vec3(.008,.007,.050), upper=vec3(.022,.016,.108), middle=vec3(.085,.038,.235), low=mix(vec3(.26,.085,.33),vec3(.95,.27,.17),g);
        vec3 c=mix(low,middle,smoothstep(-.02,.085,h)); c=mix(c,upper,smoothstep(.06,.20,h)); c=mix(c,zen,smoothstep(.18,.50,h));
        // nebula
        float haze=texture2D(uN,vec2(az*.35+h*.5,h*.7+.2)).r; c+=vec3(.10,.035,.20)*pow(haze,3.)*smoothstep(.12,.4,h)*1.4;
        // clouds at dusk: long bands
        vec2 b=vec2(az*.55,h*3.1+az*.18); float n=texture2D(uN,b).r*.62+texture2D(uN,b*vec2(2.7,2.1)+.3).g*.38, band=smoothstep(-.02,.03,h)*(1.-smoothstep(.07,.21,h));
        float cloud=smoothstep(.47,.66,n)*band, ch=smoothstep(.47,.54,n)*(1.-smoothstep(.54,.70,n));
        vec3 bc=mix(vec3(.26,.10,.34),mix(vec3(.95,.25,.38),vec3(2.1,.72,.30),g),.25+.75*ch); c=mix(c,bc,cloud*(.45+.45*g));
        float bq=acos(min(q,1.)); c+=vec3(.62,.20,.08)*g2+vec3(.85,.36,.13)*exp(-bq*bq*1300.)+vec3(4.2,2.7,1.35)*smoothstep(.0135,.0085,bq); c=min(c,vec3(4.2,2.8,1.5));
        float ys=(starAt(d,55.,.80)*1.6+starAt(d,110.,.86)*.8)*smoothstep(.10,.34,h)*(1.-cloud*.8); c+=vec3(.85,.88,1.15)*ys*1.9;
        c=mix(c,mix(vec3(.17,.09,.32),vec3(.62,.22,.30),g),smoothstep(.012,-.06,h));
        gl_FragColor=vec4(c,1.); }` });
  const o = new THREE.Mesh(new THREE.SphereGeometry(50, 40, 24), m); o.frustumCulled = false; o.renderOrder = -20; o.update = (s) => { m.uniforms.uF.value = s.f; }; return o;
}

// Distant mountain ridges
export function mountains() {
  const G = new THREE.Group(), mat = pattern(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .95 }), 'ud-mountain', `
    float q=smoothstep(.50,.80,vNo.y+(fb3(vP*vec3(.9,.5,.9))-.5)*.75+smoothstep(0.,9.,vP.y)*.16); vec3 k=mix(vec3(.045,.038,.10),vec3(.13,.10,.20),fb3(vP*2.1));
    diffuseColor.rgb=mix(k,vec3(.70,.70,.92),q); slH=fb3(vP*3.)*.3;`);
  const sides = new THREE.Group(); sides.visible = false; G.add(sides);   // ridges at the sides, only for a very wide window
  for (const [x, z, w, H, sd, q] of [[-23, -58, 34, 11.5, 3.1], [25, -56, 36, 12.5, 8.4], [2, -74, 60, 6.5, 5.7], [-56, -64, 42, 9, 2.3, 1], [58, -64, 48, 9.5, 6.2, 1]]) {
    const n = 150, k = 34, g = new THREE.PlaneGeometry(w, 20, n, k); g.rotateX(-Math.PI / 2); const P = g.attributes.position;
    for (let i = 0; i < P.count; i++) { const a = P.getX(i), b = P.getZ(i), e = Math.max(0, 1 - Math.abs(a / w * 2) ** 2) * Math.max(0, 1 - Math.abs(b / 10) ** 1.5), t = 1 - Math.abs(2 * hills(a * .13 + sd * 9, b * .12 + sd, 5) - .97) * 1.5, f = hills(a * .55 + sd, b * .5, 3); P.setY(i, H * e * (.18 + .82 * Math.max(0, t) ** 1.7) + f * 1.6 * e - 1 - 5 * Math.max(0, 1 - e / .3) ** 2); } // the foot sinks into the clouds
    g.computeVertexNormals(); const o = new THREE.Mesh(g, mat); o.position.set(x, -4.6, z); o.renderOrder = -10; (q ? sides : G).add(o);
  }
  G.setWide = (k) => { sides.visible = k; }; return G;
}
