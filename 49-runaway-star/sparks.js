// Sparks: each has its own birth time, place and speed. The state depends on time alone.
import * as THREE from 'three';

export class Sparks {
  constructor(total) { this.total = total; this.a = []; }
  // j place, v speed, t0 birth, then life, color, width, tail (s), drag, weight
  add(j, v, t0, life, tint, width = .02, tail = .05, drag = 1.5, weight = .6) { this.a.push([j.x, j.y, j.z, width, v.x, v.y, v.z, tail, ((t0 % this.total) + this.total) % this.total, life, drag, weight, tint.r, tint.g, tint.b]); }
  build() {
    const n = this.a.length, g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([0, -1, 0, 1, -1, 0, 1, 1, 0, 0, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.instanceCount = n;
    const column = (k, m) => { const f = new Float32Array(n * m); this.a.forEach((q, i) => { for (let j = 0; j < m; j++) f[i * m + j] = q[k + j]; }); return new THREE.InstancedBufferAttribute(f, m); };
    g.setAttribute('aJ', column(0, 4)); g.setAttribute('aV', column(4, 4)); g.setAttribute('aT', column(8, 4)); g.setAttribute('aC', column(12, 3));
    this.u = { uT: { value: 0 }, uJ: { value: this.total }, uPx: { value: 1000 } };
    const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: this.u,
      vertexShader: `attribute vec4 aJ,aV,aT; attribute vec3 aC; uniform float uT,uJ,uPx; varying vec4 vC; varying vec2 vQ; varying float vL;
        vec3 at(float t){ float q=aT.z; vec3 p=aJ.xyz+aV.xyz*(1.-exp(-q*t))/q; p.y-=aT.w*t*t*.5/(1.+q*t*.35); return p; }
        void main(){ float t=uT-aT.x; if(t<0.) t+=uJ; float k=t/aT.y; if(k>=1.){ gl_Position=vec4(2.,2.,2.,1.); return; }
          vec4 a=modelViewMatrix*vec4(at(t),1.), b=modelViewMatrix*vec4(at(max(0.,t-aV.w)),1.);
          float d=max(-a.z,.3), e=max(aJ.w,1.3*d/uPx)*(1.-.5*k), thin=aJ.w/max(aJ.w,1.3*d/uPx); vec2 y=a.xy-b.xy; float L=length(y); y=L>1e-5?y/L:vec2(1.,0.); vec2 n=vec2(-y.y,y.x);
          vec4 p=mix(b,a,position.x); p.xy+=y*(position.x*2.-1.)*e*2.+n*position.y*e*2.; gl_Position=projectionMatrix*p; vL=(L+e*4.)/(e*4.); vQ=vec2(position.x,position.y);
          float s=sin(aT.x*97.+t*(17.+fract(aT.x*31.)*20.)); vC=vec4(aC*(.75+.35*s*smoothstep(.3,.8,k)),thin*smoothstep(0.,.04,k)*pow(1.-k,1.3)*smoothstep(.4,1.2,d)); }`,
      fragmentShader: `varying vec4 vC; varying vec2 vQ; varying float vL; void main(){ float x=vQ.x*vL*2., u=vL*2.; float ux=min(1.,x), back=min(1.,u-x); float r=length(vec2(1.-min(ux,back),vQ.y)); float a=exp(-r*r*4.5)*(1.-r*r*.9); if(a<.004) discard; a*=mix(.12,1.,vQ.x*vQ.x); vec3 c=mix(vC.rgb,vec3(dot(vC.rgb,vec3(.33)))*1.3,exp(-r*r*18.)*.55*vQ.x); gl_FragColor=vec4(c*vC.a*a,1.); }` });
    this.mesh = new THREE.Mesh(g, m); this.mesh.frustumCulled = false; this.mesh.renderOrder = 6; return this.mesh;
  }
  update(s) { this.u.uT.value = s.t; this.u.uPx.value = s.px; }
}
