// Water spilling out of a frame: a sheet over the border, loose drops and gold dust
import * as THREE from 'three';
import { NOISE_FAST as NOISE } from './materials.js';
import { DROP_LIFETIME, DUST_LIFETIME } from './water.js';

export function sheetWater() {
  // for one card
  const g = new THREE.PlaneGeometry(1, 1, 110, 34),
    U = {
      uO: { value: 0 },
      uY: { value: 0 },
      uF: { value: 0 },
      uT: { value: null },
      uWater: { value: new THREE.Color(0x123038) },
      uLight: { value: new THREE.Color(0xff9a55) },
    };
  const m = new THREE.Mesh(
    g,
    new THREE.ShaderMaterial({
      uniforms: U,
      transparent: true,
      side: THREE.DoubleSide,
      vertexShader: `
    uniform float uO,uY,uF; varying vec2 vQ; varying vec3 vV; varying float vO; ${NOISE}
    void main(){ float x=(uv.x-.5)*2., v=1.-uv.y, a=6.2831853*uF; float side=clamp(.62+1.05*uY*x,.12,1.5), o=uO*side; vec3 h=vec3(x*3.2+uY*.6,v*2.1,0.); vec2 c=vec2(cos(a*11.),sin(a*11.))*.55; float n=fb3(h+vec3(c,2.)), n2=n3(vec3(x*8.+c.x*2.,v*5.-c.y*2.,4.));
      vec3 p; p.x=x*(.392+smoothstep(.02,.4,v)*(.145+.13*o*(n+.35)*abs(x)));
      float top=exp(-v*9.); p.y=mix(-.075+.03*x*uY,-.425-.24*o*(.55+.9*n),v)+top*o*(.05*(n-.4)+.04*sin(x*5.-a*23.)*side)+.045*o*(n2-.5);
      p.z=.012+o*(.13*sin(min(v*1.25,1.)*3.1416)*(.45+n)+.05*n2)+smoothstep(.0,.35,v)*.022; vQ=vec2(x,v); vO=o; vec4 q=modelViewMatrix*vec4(p,1.); vV=q.xyz; gl_Position=projectionMatrix*q; }`,
      fragmentShader: `uniform float uO,uF; uniform sampler2D uT; uniform vec3 uWater,uLight; varying vec2 vQ; varying vec3 vV; varying float vO; ${NOISE}
    void main(){ if(uO<.01) discard; float x=vQ.x, v=vQ.y, a=6.2831853*uF; vec2 c=vec2(cos(a*13.),sin(a*13.))*.5;
      float n=fb3(vec3(x*4.6+c.x,v*3.4-c.y,1.)), n2=fb3(vec3(x*13.-c.y,v*10.+c.x,7.)), t=n3(vec3(x*21.,v*3.+sin(a*17.)*.8,3.));
      float clampTo=(vO*(.62+.95*n)+.14*vO*(t-.5))*(1.-.5*pow(abs(x),5.)), q=clampTo-v*.92; if(q<0.) discard;   // the edge the water has reached
      // inside the frame the water blends into the waves of the picture, beyond the border it gets denser
      float yx=smoothstep(1.,.90,abs(x)+(n2-.5)*.16), al=smoothstep(0.,.05,q)*yx*smoothstep(.10,.46,v+.22*(n-.5))*smoothstep(.02,.16,vO);
      vec3 N=normalize(cross(dFdx(vV),dFdy(vV))); if(N.z<0.) N=-N;
      N=normalize(vec3(N.xy*.45,N.z)+vec3(n2-.5,(n-.5)*1.3,0.)*1.5); vec3 V=normalize(-vV), R=reflect(-V,N); float fr=pow(1.-max(dot(N,V),0.),3.);
      float veins=abs(2.*fb3(vec3(x*7.5+c.x*1.4,v*8.5+c.y,11.))-1.), narrow=smoothstep(.13,.02,veins)*smoothstep(.40,.62,n2+.12);
      float ko=clamp(smoothstep(.08,.0,q)+narrow*.6+smoothstep(.64,.76,n2)*.6,0.,1.);
      vec3 image=texture2D(uT,vec2(.5+x*.45+N.x*.07,clamp(.26-v*.20+N.y*.06,.02,.4))).rgb;
      vec3 s=mix(uWater*1.15,image,.42)*(.45+.95*n)+uLight*(fr*.16+pow(max(dot(R,normalize(vec3(.35,.75,.5))),0.),44.)*1.5+pow(max(dot(R,normalize(vec3(-.5,.5,.6))),0.),70.)*1.1);
      vec3 many=(vec3(.78,.86,.90)*.66+uLight*.20)*(.45+.7*n2+.25*max(N.y,0.)), col=mix(s,many,ko); al*=mix(.74+.2*fr,.96,ko); if(al<.03) discard; gl_FragColor=vec4(col,al); }`,
    }),
  );
  m.renderOrder = 6;
  m.U = U;
  return m;
}

export function splash({ Q }) {
  const N = Q.low ? 170 : 300,
    g = new THREE.IcosahedronGeometry(1, Q.low ? 1 : 2),
    m = new THREE.ShaderMaterial({
      transparent: true,
      vertexShader:
        'varying vec3 vN; varying vec3 vV; void main(){ vec4 q=modelViewMatrix*instanceMatrix*vec4(position,1.); vV=-q.xyz; vN=normalMatrix*mat3(instanceMatrix)*normal; gl_Position=projectionMatrix*q; }',
      fragmentShader:
        'varying vec3 vN; varying vec3 vV; void main(){ vec3 n=normalize(vN+1e-4), v=normalize(vV), r=reflect(-v,n); float f=pow(1.-max(dot(n,v),0.),1.7); float y=.5+.5*n.y; vec3 c=mix(vec3(.10,.13,.14),vec3(.50,.55,.57),y*y)+vec3(.35)*f*y+vec3(1.,.80,.56)*pow(max(dot(r,normalize(vec3(.4,.7,.55))),0.),22.)*2.4; gl_FragColor=vec4(c,min(1.,.62+.38*f)); }',
    });
  const T = new THREE.InstancedMesh(g, m, N);
  T.frustumCulled = false;
  T.renderOrder = 9;
  const K = Q.low ? 160 : 320,
    pos = new Float32Array(K * 3),
    power = new Float32Array(K * 2),
    cg = new THREE.BufferGeometry();
  cg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  cg.setAttribute('aK', new THREE.BufferAttribute(power, 2));
  const U = { uPx: { value: 800 } };
  const P = new THREE.Points(
    cg,
    new THREE.ShaderMaterial({
      uniforms: U,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      vertexShader:
        'attribute vec2 aK; uniform float uPx; varying float vK; void main(){ vK=aK.x; vec4 q=modelViewMatrix*vec4(position,1.); gl_Position=projectionMatrix*q; gl_PointSize=vK>0.?max(1.4,uPx*aK.y*2./-q.z):0.; }',
      fragmentShader:
        'varying float vK; void main(){ float d=length(gl_PointCoord-.5); gl_FragColor=vec4(vec3(1.,.55,.18)*smoothstep(.5,.0,d)*vK*3.2,1.); }',
    }),
  );
  P.frustumCulled = false;
  P.renderOrder = 7;
  const m4 = new THREE.Matrix4(),
    q = new THREE.Quaternion(),
    v = new THREE.Vector3(),
    s = new THREE.Vector3(),
    p = new THREE.Vector3(),
    Y = new THREE.Vector3(0, 1, 0),
    zero = new THREE.Matrix4().makeScale(0, 0, 0);
  return {
    T,
    P,
    update(list, time, px) {
      // list: [{kind,t0,x,y,z,vx,vy,vz,r}]
      let a = 0,
        b = 0;
      U.uPx.value = px;
      for (const z of list) {
        const t = time - z.t0;
        if (t < 0) continue;
        if (z.kind === 0) {
          if (t > DROP_LIFETIME || a >= N) continue;
          p.set(z.x + z.vx * t, z.y + z.vy * t - 2.6 * t * t, z.z + z.vz * t);
          if (p.y < -1.95) continue;
          v.set(z.vx, z.vy - 5.2 * t, z.vz);
          const c = v.length(),
            h = 1 + Math.min(0.9, c * 0.16),
            k = z.r * Math.min(1, t * 14) * (1 - (Math.max(0, t - 1.2) / 0.3) * 0.9);
          q.setFromUnitVectors(Y, v.divideScalar(c || 1));
          s.set(k / Math.sqrt(h), k * h, k / Math.sqrt(h));
          T.setMatrixAt(a++, m4.compose(p, q, s));
        } else if (t < DUST_LIFETIME && b < K) {
          const e = (1 - Math.exp(-t * 1.6)) / 1.6;
          pos[b * 3] = z.x + z.vx * e;
          pos[b * 3 + 1] = z.y + z.vy * e - 0.05 * t * t + 0.02 * Math.sin(t * 5 + z.r * 900);
          pos[b * 3 + 2] = z.z + z.vz * e;
          const u = t / DUST_LIFETIME;
          power[b * 2] = Math.min(1, t * 9) * (1 - u) ** 1.5 * (0.6 + 0.4 * Math.sin(t * 17 + z.r * 3000));
          power[b * 2 + 1] = z.r;
          b++;
        }
      }
      T.count = a;
      T.visible = a > 0;
      T.instanceMatrix.needsUpdate = true;
      for (let i = b; i < K; i++) power[i * 2] = 0;
      cg.setDrawRange(0, b);
      P.visible = b > 0;
      cg.attributes.position.needsUpdate = cg.attributes.aK.needsUpdate = true;
      return a;
    },
  };
}
