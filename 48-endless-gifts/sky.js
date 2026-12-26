// Background: a pink evening sky, snowy mountains and a sea of clouds, all made in code
import * as THREE from 'three';
import { mulberry32 } from './utils.js';
import { NOISE, uNoise } from './pattern.js';
import { noise2 } from './nature.js';

export const SUN = new THREE.Vector3(-.163, -.108, -1).normalize();
const R = (h) => new THREE.Color(h);

export function buildSky(scene, { lite }) {
  const g = new THREE.Group(); scene.add(g);
  const drift = { value: new THREE.Vector2() }, uDusk = { value: 0 };   // uDusk: evening light for the village in the box

  // sky dome: a color gradient, long thin clouds and a low sun
  const skyM = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { uNoise, uDusk, uQ: { value: SUN }, uS: drift, a: { value: R(0x8a4668) }, b: { value: R(0xc86880) }, c: { value: R(0xee8688) }, d: { value: R(0xff9660) } },
    vertexShader: 'varying vec3 vD; void main(){ vD=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `varying vec3 vD; uniform vec3 uQ,a,b,c,d; uniform vec2 uS; uniform float uDusk; ${NOISE}
      void main(){ vec3 v=normalize(vD); float y=v.y;
        vec3 k=mix(d,c,smoothstep(-.16,-.01,y)); k=mix(k,b,smoothstep(.0,.20,y)); k=mix(k,a,smoothstep(.16,.62,y));
        vec2 q=vec2(atan(v.x,-v.z),y); q.y+=q.x*.16;
        float w=fb3(vec3(q.x*2.2+uS.x,q.y*3.+uS.y,1.)); float n=fb3(vec3(q.x*3.4+w*1.3+uS.x,q.y*10.+w*2.5,4.+uS.y));
        float n2=fb3(vec3(q.x*9.+w*2.,q.y*24.+w*4.,9.));
        float cloud=smoothstep(.44,.74,n)*.75+smoothstep(.5,.8,n2)*.25; float s=max(dot(v,uQ),0.);
        k=mix(k,mix(vec3(.93,.60,.50),vec3(1.05,.72,.52),pow(s,6.)),cloud*.46*smoothstep(.75,.1,y));
        k*=1.-.17*smoothstep(.5,.25,n)*smoothstep(-.05,.25,y);
        k*=mix(vec3(1.),vec3(.62,.56,.70),uDusk); float sunK=1.-.45*uDusk; k+=vec3(1.,.50,.17)*(pow(s,10.)*.24+pow(s,60.)*.40)*sunK; k+=vec3(1.,.52,.10)*pow(s,700.)*1.1*sunK; k=mix(k,vec3(5.2,3.1,.95),smoothstep(.99915,.99938,s));
        gl_FragColor=vec4(k,1.); }` });
  const dome = new THREE.Mesh(new THREE.SphereGeometry(180, 40, 24), skyM); dome.renderOrder = -10; dome.frustumCulled = false; g.add(dome);

  // mountains: a height field with ridges
  const ridge = (x, y) => 1 - Math.abs(noise2(x, y) * 2 - 1);
  const mountainMaterial = (haze) => new THREE.ShaderMaterial({ fog: false, uniforms: { uNoise, uDusk, uT: { value: haze } },
    vertexShader: 'varying vec3 vN,vP; void main(){ vN=normal; vP=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `varying vec3 vN,vP; uniform float uT,uDusk; ${NOISE}
      void main(){ vec3 n=normalize(vN); float a=fb3(vP*vec3(1.1,.55,1.1)), b=fb3(vP*vec3(3.4,1.6,3.4)); n=normalize(n+vec3(a-.5,(b-.5)*.4,b-a)*1.5);
        float l=max(dot(n,normalize(vec3(-.80,.42,.30))),0.), r=max(dot(n,normalize(vec3(.7,.5,.4))),0.);
        float rock=smoothstep(.60,.34,n.y+(b-.5)*.6);
        vec3 k=mix(vec3(.98,.88,.92),vec3(.20,.18,.19),rock*.9); float snowline=smoothstep(-34.,-22.,vP.y); k*=vec3(.31,.37,.40)+mix(vec3(1.15,.66,.50),vec3(2.3,1.22,.82),snowline)*pow(l,1.5)+vec3(.09,.09,.12)*r;
        float h=smoothstep(-22.,-35.,vP.y); k=mix(k,vec3(.92,.62,.54),clamp(uT+h*.7,0.,1.))*mix(vec3(1.),vec3(.66,.63,.70),uDusk); gl_FragColor=vec4(k,1.); }` });
  const peaks = (wide, deep, s) => { const r = mulberry32(Math.round(s * 100)), p = []; for (let x = -wide / 2; x < wide / 2; x += wide / 15 * (.6 + .8 * r())) p.push([x, (r() - .5) * deep * .25, .42 + .58 * Math.pow(r(), 1.3), r() * 6.28]); return p; };
  const heightAt = (p, x, z, s, tall) => { let h = 0; const wx = (noise2(x * .16 + s, z * .16) - .5) * 5, wz = (noise2(x * .16, z * .16 + s + 9) - .5) * 5; for (const [a, b, H, f] of p) { const dx = x - a + wx, dz = (z - b) * 1.35 + wz, d = Math.hypot(dx, dz), R = H * tall * 1.35; if (d >= R) continue; const u = 1 - d / R, ang = Math.atan2(dz, dx); h = Math.max(h, H * (Math.pow(u, 1.12) + .13 * u * (1 - u) * 4 * Math.cos(ang * 5 + f + noise2(d * .3, s) * 3) * .8)); } let q = 0, k = .5, X = x * .21 + s, Y = z * .3; for (let i = 0; i < 5; i++) { q += k * ridge(X, Y); k *= .5; X = X * 2.1 + 3; Y = Y * 2.1 + 1; } return h * (.78 + .34 * q) + q * .10; };
  const mountains = (z, wide, deep, nx, nz, tall, y0, s, haze) => { const pk = peaks(wide, deep, s);
    const p = new THREE.PlaneGeometry(wide, deep, nx, nz); p.rotateX(-Math.PI / 2); const P = p.attributes.position;
    for (let i = 0; i < P.count; i++) { const x = P.getX(i), zz = P.getZ(i), e = Math.max(0, 1 - Math.abs(zz) / (deep / 2)); P.setY(i, y0 + heightAt(pk, x, zz, s, tall) * tall * Math.min(1, e * 3)); P.setZ(i, zz + z); }
    p.computeVertexNormals(); const m = new THREE.Mesh(p, mountainMaterial(haze)); m.frustumCulled = false; g.add(m); };
  const k = lite ? .6 : 1;
  mountains(-128, 300, 46, Math.round(420 * k), Math.round(56 * k), 24, -40, 3.1, .13);
  mountains(-88, 210, 34, Math.round(440 * k), Math.round(60 * k), 15, -33.5, 8.4, 0.);

  // sea of clouds: thick soft layers
  const clouds = (z, y, w, h, s, tint, shadow, density) => {
    const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, fog: false, uniforms: { uNoise, uDusk, uS: drift, r: { value: R(tint) }, q: { value: R(shadow) }, s: { value: s }, o: { value: density }, n: { value: w / h } },
      vertexShader: 'varying vec2 vU; void main(){ vU=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
      fragmentShader: `varying vec2 vU; uniform vec2 uS; uniform vec3 r,q; uniform float s,o,n,uDusk; ${NOISE}
        void main(){ vec2 p=vec2(vU.x*n,vU.y)*2.2; float ch=smoothstep(0.,-2.2,vU.y); float a=fb3(vec3(p.x*.8+s+uS.x*3.,p.y*.9,s)), b=fb3(vec3(p*3.+s+a*1.6,s+uS.y*2.));
          float t=.34+a*.62+(b-.5)*.26; float d=t-vU.y; float al=smoothstep(0.,.17,d);
          float lit=smoothstep(.34,.0,d)*.75+(b-.45)*.7; vec3 k=mix(q,r,clamp(lit+ch*.25+smoothstep(.42,.72,b)*.45*step(vU.y,.4),0.,1.)); al*=smoothstep(0.,.06,vU.x)*smoothstep(1.,.94,vU.x);
          gl_FragColor=vec4(k*mix(vec3(1.),vec3(.66,.62,.74),uDusk),al*o); }` });
    const pb = new THREE.PlaneGeometry(w, h, 1, 1); for (const i of [2, 3]) { pb.attributes.position.setY(i, -3.5 * h); pb.attributes.uv.setY(i, -3); }
    const o = new THREE.Mesh(pb, m); o.position.set(0, y, z); o.renderOrder = -5; o.frustumCulled = false; g.add(o); };
  clouds(-104, -33, 280, 20, 3.3, 0xffd6b8, 0x96869c, .95);
  clouds(-66, -25.5, 230, 15, 9.1, 0xffdfc8, 0x8f8ba4, .97);
  clouds(-44, -19.5, 170, 10, 15.7, 0xffe8d8, 0x8a90ac, .95);

  return { group: g, update(s, camera, dusk = 0, sinking = 1) { SUN.set(-.163, .062 + (-.108 - .062) * sinking, -1).normalize(); uDusk.value = dusk; drift.value.set(Math.cos(s.f * 6.28318) * .16, Math.sin(s.f * 6.28318) * .16); } };
}

// What gold and satin reflect: a pink sky, a warm sun and soft light from the front
export const environment = {
  sky: new THREE.Mesh(new THREE.SphereGeometry(20, 32, 16), new THREE.ShaderMaterial({ side: THREE.BackSide, vertexShader: 'varying vec3 v; void main(){ v=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: 'varying vec3 v; void main(){ float y=normalize(v).y; vec3 k=mix(vec3(.95,.52,.40),vec3(.42,.27,.33),smoothstep(-.05,.6,y)); k=mix(k,vec3(.26,.17,.17),smoothstep(0.,-.5,y)); gl_FragColor=vec4(k*.55,1.); }' })),
  power: 1, cards: [[7, 7, 0xffc58c, 7, -11, 4, 5], [3, 9, 0xffe9d6, 6, 12, 5, 6], [14, 5, 0xffe6dc, 3.2, 0, 14, 5], [9, 3, 0xff8f58, 5, -5, 1, -14], [18, 7, 0xffd9cc, .9, 0, 5, 16], [5, 1.4, 0xffffff, 5, 4, 9, 11], [12, 6, 0x4a2a30, .4, 6, -9, 8]],
};
