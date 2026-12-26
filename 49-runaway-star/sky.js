// Sky, moon, mountains and a sea of clouds
import * as THREE from 'three';
import { mulberry32, NOISE, pattern } from './utils.js';
import { noise2, hills, glowSprite } from './nature.js';

export function buildSky({ scene, Q }) {
  const u = { uT: { value: 0 }, uP: { value: 0 } };   // uP: light of the fireworks
  const dome = new THREE.Mesh(new THREE.SphereGeometry(150, 48, 32), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: u,
    vertexShader: 'varying vec3 vD; void main(){ vD=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `uniform float uT,uP; varying vec3 vD; ${NOISE}
      float star(vec3 d,float k,float limit){ vec3 p=d*k,i=floor(p),f=fract(p)-.5; float h=h13(i); if(h<limit) return 0.;
        vec3 o=vec3(h13(i+3.1),h13(i+7.7),h13(i+11.3))*.6-.3; float r=length(f-o), m=.72+.28*sin(uT*(1.+floor(h13(i+2.)*5.))*6.2832+h*90.);
        return smoothstep(.17,0.,r)*m*(.25+3.*pow(h13(i+5.),5.)); }
      void main(){ vec3 d=normalize(vD); float h=max(d.y,0.);
        vec3 c=mix(vec3(.012,.036,.100),vec3(.004,.013,.050),smoothstep(0.,.32,h)); c=mix(c,vec3(.002,.006,.030),smoothstep(.25,.9,h));
        c+=vec3(.20,.11,.06)*exp(-h*26.)*.22;
        float b=dot(d,normalize(vec3(.62,.40,.62))), y=exp(-b*b*16.), n=fb3(d*4.5), q=fb3(d*13.+4.);
        c+=y*(vec3(.05,.075,.19)*smoothstep(.3,.8,n)*1.2+vec3(.12,.06,.16)*smoothstep(.45,.85,n*.6+q*.5)*.8);
        float s=star(d,58.,.90)+star(d,110.,.90-.10*y)*.8+star(d,190.,.92-.2*y)*.5;
        c+=vec3(.82,.90,1.)*s*smoothstep(.0,.14,h)*1.25; c+=vec3(.05,.045,.09)*uP*exp(-h*1.6)*.35;
        gl_FragColor=vec4(c,1.); }` }));
  dome.renderOrder = -10; dome.frustumCulled = false; scene.add(dome);

  // moon: seas and craters
  const moon = new THREE.Mesh(new THREE.SphereGeometry(2.45, 48, 32), new THREE.ShaderMaterial({
    vertexShader: 'varying vec3 vP,vN; void main(){ vP=position; vN=normalize(normalMatrix*normal); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `varying vec3 vP,vN; ${NOISE}
      float crater(vec3 p){ vec3 i=floor(p),f=fract(p); float s=0.; for(int x=-1;x<=1;x++)for(int y=-1;y<=1;y++)for(int z=-1;z<=1;z++){ vec3 g=vec3(x,y,z); vec3 o=vec3(h13(i+g),h13(i+g+9.),h13(i+g+23.)); float r=.18+.3*h13(i+g+5.), d=length(g+o-f)/r; s+=smoothstep(1.25,.95,d)*smoothstep(.55,.95,d)*.5-smoothstep(.9,.2,d)*.22; } return s; }
      void main(){ vec3 p=vP*.886; float m=smoothstep(.40,.64,fb3(p*1.1+2.3)), k=crater(p*1.7)+crater(p*4.)*.5, n=fb3(p*7.);
        vec3 c=mix(vec3(1.,.96,.87),vec3(.20,.27,.44),m*.92)*(.62+.60*n)*(1.+k*.7); float q=max(vN.z,0.); c*=.62+.42*pow(q,.5);
        gl_FragColor=vec4(c*1.7,1.); }` }));
  moon.position.set(-8.2, 21, -62); scene.add(moon);
  const halos = [glowSprite(0x9fc0ff, 30, .24), glowSprite(0xfff0d0, 11.5, .42)]; halos.forEach((h) => { h.position.copy(moon.position); h.position.z -= 3.6; h.renderOrder = -5; scene.add(h); });

  // mountains: three rows of ridges, snow and rock lit by the moon
  const ridge = (x, z) => { let a = .5, s = 0, w = 1, p = x, q = z; for (let i = 0; i < 6; i++) { let v = 1 - Math.abs(2 * noise2(p, q) - 1); v *= v * w; w = Math.min(1, v * 1.8); s += a * v; p = p * 2.07 + 5.3; q = q * 2.07 + 1.9; a *= .5; } return s; };
  const nx = Math.round(300 * Q.detail), nz = Math.round(110 * Q.detail), tg = new THREE.PlaneGeometry(130, 46, nx, nz); tg.rotateX(-Math.PI / 2);
  const tp = tg.attributes.position;
  for (let i = 0; i < tp.count; i++) { const x = tp.getX(i), z = tp.getZ(i), edge = .55 + .6 * Math.min(1, Math.abs(x + 3) / 22), layer = .5 + .5 * Math.sin((z + 23) / 46 * Math.PI * 3 - .7 + noise2(x * .05, 3) * 2.4);
    tp.setY(i, (ridge(x * .062 + 9, z * .075 + 4) * 17.5 * edge * (.35 + .65 * layer)) * (.5 + .5 * Math.min(1, (z + 23) / 12)) - 6.5); }
  tg.computeVertexNormals();
  const tm = pattern(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .9, transparent: true, alphaTest: .01 }), 'runaway-mountains', `
    float a=fb3(vP*.9), b=fb3(vP*vec3(2.6,1.1,2.6)), q=smoothstep(.40,.60,vNo.y+(a-.45)*.55+(b-.5)*.35);
    diffuseColor.rgb=mix(vec3(.030,.040,.070)*(.55+1.1*b),vec3(.22,.36,.58)*(.85+.2*a),q); slH=b*.35*(1.-q*.6);
    float et=smoothstep(2.6,-4.6,vP.y+(a-.5)*5.); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.20,.30,.52),et*.85); totalEmissiveRadiance+=vec3(.034,.054,.135)*et*et; diffuseColor.a=smoothstep(-6.1,-2.6,vP.y+(a-.5)*2.4);   /* the foot melts into the mist */`);
  const mountains = new THREE.Mesh(tg, tm); mountains.position.set(0, 0, -47); mountains.renderOrder = -4; scene.add(mountains);

  // sea of clouds: soft puffs, warm light from below
  const bx = Math.round(230 * Q.detail), bz = Math.round(170 * Q.detail), bg = new THREE.PlaneGeometry(120, 74, bx, bz); bg.rotateX(-Math.PI / 2); bg.translate(0, 0, -23);
  const puff = (x, z) => { let a = .5, s = 0, p = x, q = z; for (let i = 0; i < 5; i++) { const v = Math.abs(2 * noise2(p, q) - 1); s += a * (1 - v * v); p = p * 2.13 + 3.1; q = q * 2.13 + 8.2; a *= .46; } return s; };
  const bp = bg.attributes.position; for (let i = 0; i < bp.count; i++) { const x = bp.getX(i), z = bp.getZ(i); bp.setY(i, -9.6 + puff(x * .115, z * .16) * 2.7 + hills(x * .05, z * .07, 2) * 3.2); } bg.computeVertexNormals();
  const clouds = new THREE.Mesh(bg, new THREE.ShaderMaterial({ uniforms: u,
    vertexShader: `varying vec3 vP,vN; varying float vD; uniform float uT; void main(){ vP=position; vN=normal; vec3 p=position; p.y+=.22*sin(6.2832*uT+p.x*.21+p.z*.17)+.12*sin(12.5664*uT+p.x*.4-p.z*.3); vec4 m=modelViewMatrix*vec4(p,1.); vD=-m.z; gl_Position=projectionMatrix*m; }`,
    fragmentShader: `uniform float uT,uP; varying vec3 vP,vN; varying float vD; ${NOISE}
      void main(){ vec3 s=vec3(sin(6.2832*uT),cos(6.2832*uT),0.)*.25; float a=fb3(vP*vec3(.75,1.3,.75)+s), b=fb3(vP*vec3(2.3,3.,2.3)-s); vec3 n=normalize(vN+vec3(a-.47,0.,b-.47)*1.5);
        float l=max(dot(n,normalize(vec3(-.42,.62,-.5))),0.), y=max(n.y,0.), ch=smoothstep(-8.9,-6.2,vP.y+b*.8);
        vec3 c=mix(vec3(.010,.020,.075),vec3(.055,.10,.24),y*ch)*(.25+.75*b)+vec3(.34,.46,.80)*pow(l,2.6)*.55*ch;
        float g=smoothstep(.40,.66,fb3(vP*vec3(.10,0.,.13)+7.)); c+=vec3(1.0,.40,.12)*g*(1.-ch*.7)*(.2+1.1*a*a)*2.9;
        c+=vec3(.30,.20,.24)*uP*l*.45; float f=1.-exp(-vD*.0075); c=mix(c,vec3(.014,.030,.082),f);
        gl_FragColor=vec4(c,1.); }` }));
  scene.add(clouds);

  // wisps of cloud close to the island
  const wispM = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: u,
    vertexShader: `attribute vec4 aB; varying vec2 vQ; varying float vS; uniform float uT; void main(){ vQ=uv; vS=aB.w; vec4 m=modelViewMatrix*vec4(instanceMatrix[3].xyz+vec3(sin(6.2832*uT+aB.w)*.5,0.,0.),1.); m.xy+=position.xy*aB.xy; gl_Position=projectionMatrix*m; }`,
    fragmentShader: `varying vec2 vQ; varying float vS; uniform float uT; ${NOISE} void main(){ vec2 p=vQ-.5; float r=length(p)*2., n=fb3(vec3(p*3.6+vS,vS+.3*sin(6.2832*uT))), a=smoothstep(.98,.05,r+(n-.5)*1.25); vec3 c=mix(vec3(.025,.04,.11),vec3(.10,.15,.29),smoothstep(-.35,.45,p.y+(n-.5)*.9)); c+=vec3(.75,.30,.08)*smoothstep(.1,-.5,p.y)*n*.9; gl_FragColor=vec4(c,a*a*.55); }` });
  const r = mulberry32(21), N = 16, pg = new THREE.PlaneGeometry(1, 1), aB = new Float32Array(N * 4), pm = new THREE.InstancedMesh(pg, wispM, N), M = new THREE.Matrix4();
  for (let i = 0; i < N; i++) { const a = i / N * 6.283, R = 5 + r() * 5; M.makeTranslation(Math.cos(a) * R * 1.3, -6.6 + r() * 1.5, Math.sin(a) * R * .55 - 3.5); pm.setMatrixAt(i, M); const w = 5 + r() * 5; aB.set([w, w * .42, 0, r() * 40], i * 4); }
  pg.setAttribute('aB', new THREE.InstancedBufferAttribute(aB, 4)); pm.frustumCulled = false; pm.renderOrder = 1; scene.add(pm);

  return { update(s, flash) { u.uT.value = s.f; u.uP.value = flash; } };
}
