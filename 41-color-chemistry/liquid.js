// Liquid: a ball inside the flask (its level and vortex are computed), streams and drops
import * as THREE from 'three';
import { COMMON, U } from './glsl.js';
import { mulberry32 } from '../shared/utils.js';

const inst = (g, title, n, k) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(n * k), k); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(title, a); return a; };
const duplicateGeo = (base, n) => { const g = new THREE.InstancedBufferGeometry(); g.index = base.index; for (const k in base.attributes) g.setAttribute(k, base.attributes[k]); g.instanceCount = n; return g; };

// ---------- liquid in a flask: aS center+radius, aL level, wave, vortex share (2..1: the vortex is just opening), kind; aA/aB being mixed, aR the result ----------
export function buildLiquid(scene, COUNT) {
  const g = duplicateGeo(new THREE.SphereGeometry(1, 48, 32), COUNT), aS = inst(g, 'aS', COUNT, 4), aL = inst(g, 'aL', COUNT, 4), aA = inst(g, 'aA', COUNT, 3), aB = inst(g, 'aB', COUNT, 3), aR = inst(g, 'aR', COUNT, 3);
  const mat = new THREE.ShaderMaterial({
    uniforms: U,
    vertexShader: `attribute vec4 aS,aL; attribute vec3 aA,aB,aR; varying vec3 vW; flat varying vec4 vS,vL; flat varying vec3 cA,cB,cR;
      void main(){ vS=aS; vL=aL; cA=aA; cB=aB; cR=aR; vec4 w=modelMatrix*vec4(aS.xyz+position*aS.w,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`,
    fragmentShader: `${COMMON}
      varying vec3 vW; flat varying vec4 vS,vL; flat varying vec3 cA,cB,cR;
      float levelSurface(vec2 p){ vec2 q=p-vS.xz; float r=length(q)/vS.w; float w=vL.y;
        return vL.x+vS.w*w*(.115*exp(-r*r*16.)+.012*sin(r*22.-uClock*9.)*exp(-r*2.2)+.016*sin(q.x*17.+uClock*5.3)*sin(q.y*15.-uClock*4.1))+vS.w*.004*sin(q.x*9.+uClock*1.7); }
      float vortex(vec3 q){ float t=uClock*.55, k=step(.5,vL.w); vec2 p=mix(q.xy+vec2(0.,.05),q.xz,k); float r=length(p), a=atan(p.y,p.x+1e-5);
        float f=fb3(mix(q*2.3+vec3(0.,0.,t*.4),q*vec3(1.5,3.4,1.5)-vec3(0.,t*.4,0.),k)); return .5+.5*sin(mix(2.*a-8.5*r-t*2.2+7.*f,2.*a-6.5*r+6.*q.y+t*2.4+5.*f,k)); }
      vec3 tone(vec3 q,out float lit){ lit=1.; float w=vL.z; if(w<.004) return cR; float g=clamp(2.-w,0.,1.); w=min(w,1.);
        float p=vortex(q), m=smoothstep(.22,.78,p), k=fb3(q*3.1+4.); lit=mix(1.,.80+.42*smoothstep(.25,.75,p*.6+k*.5),min(1.,w*2.)*g);
        float layer=vL.w<.5?smoothstep(1.-w*1.25-.18,1.-w*1.25+.18,k*1.05+.06):clamp(w*(1.25+q.y*.9)+(k-.5)*.8,0.,1.);
        return mix(cR,mix(cA,cB,m*g),layer); }
      void main(){
        vec3 E=vW, V=normalize(vW-cameraPosition), c; float R=vS.w, L=levelSurface(E.xz);
        if(E.y>L){
          if(V.y>-.002) discard; float t=(L-E.y)/V.y; for(int i=0;i<3;i++){ vec3 S=E+V*t; t+=(levelSurface(S.xz)-S.y)/V.y*.8; }
          vec3 S=E+V*t, o=S-vS.xyz; float r=length(o); if(r>R) discard;
          float e=.006; vec3 n=normalize(vec3(levelSurface(S.xz-vec2(e,0.))-levelSurface(S.xz+vec2(e,0.)),2.*e,levelSurface(S.xz-vec2(0.,e))-levelSurface(S.xz+vec2(0.,e))));
          float y; vec3 d=tone(o/R,y); c=d*y*(.80+.25*n.z)+d*.10; c=mix(c,cube(S,reflect(V,n),2.),schlick(-dot(V,n))*.8);
          c+=vec3(1.,.95,.86)*1.6*pow(max(dot(reflect(V,n),uQ),0.),90.); c=mix(c,c*1.35+.05,smoothstep(.955,.995,r/R));
        } else {
          vec3 N=normalize(E-vS.xyz), r=refract(V,N,.75); float l=-2.*dot(r,N); vec3 X=E+r*l*R; float yk=0.;
          if(X.y>L&&r.y>0.){ l*=clamp((L-E.y)/(X.y-E.y),0.,1.); X=E+r*l*R; yk=1.; }
          vec3 Nx=normalize(X-vS.xyz), d2=yk>.5?reflect(r,vec3(0.,1.,0.)):refract(r,-Nx,1.33); if(dot(d2,d2)<.1) d2=reflect(r,-Nx);
          float y; vec3 q=(E-vS.xyz)/R, d=tone(q,y);
          if(vL.z>.01){ float y2; vec3 d3=tone(q+r*l*.42,y2); d=mix(d,d3,.35); y=mix(y,y2,.35); }
          float ck=clamp(-dot(V,N),0.,1.), deep=clamp((L-E.y)/R,0.,2.);
          vec3 o=pow(d+.004,vec3(.75+.55*l))*cube(X,d2,2.4);
          float focus=pow(max(dot(normalize(N+vec3(0.,.12,0.)),-refract(-uQ,vec3(0.,1.,0.),.75)*vec3(1.,-1.,1.)),0.),3.), low=pow(max(dot(N,normalize(vec3(.40,-.66,.62))),0.),5.);
          c=d*y*(.70+.22*ck+.07*N.y)+o*.22+d*(low*.34+focus*.08)+d*d*low*.2;
          c*=mix(.62,1.,smoothstep(.0,.34,ck)); c=mix(c,c*1.5+d*.12,smoothstep(.030,.0,L-E.y)*.75);
        }
        gl_FragColor=vec4(c,1.);
      }`,
  });
  const o = new THREE.Mesh(g, mat); o.frustumCulled = false; scene.add(o);
  return {
    o,
    put(i, x, y, z, r, levelSurface, waves, vortex, kind, A, B, R) { aS.setXYZW(i, x, y, z, r); aL.setXYZW(i, levelSurface, waves, vortex, kind); aA.setXYZ(i, ...A); aB.setXYZ(i, ...B); aR.setXYZ(i, ...R); },
    finish() { for (const a of [aS, aL, aA, aB, aR]) a.needsUpdate = true; },
  };
}

// ---------- stream: thick liquid along a curve of four points. The part head..tail is visible, r0 (wide) -> r1 (thin) ----------
export function buildStream(scene, COUNT) {
  const base = new THREE.CylinderGeometry(1, 1, 1, 24, 72, true); base.translate(0, .5, 0);
  const g = duplicateGeo(base, COUNT), P = [0, 1, 2, 3].map((i) => inst(g, 'aP' + i, COUNT, 4)), aC = inst(g, 'aC', COUNT, 4);
  const mat = new THREE.ShaderMaterial({
    uniforms: U,
    vertexShader: `attribute vec4 aP0,aP1,aP2,aP3,aC; uniform float uClock; varying vec3 vW,vN,vC; varying float vU,vK;
      vec3 path(float u){ float k=1.-u; if(aC.w>.5){ float s=clamp(u/aP1.x,0.,1.); s=s*s*s*(s*(s*6.-15.)+10.); return vec3(mix(aP0.xz,aP3.xz,s),mix(aP0.y,aP3.y,u)).xzy; } return aP0.xyz*k*k*k+aP1.xyz*3.*k*k*u+aP2.xyz*3.*k*u*u+aP3.xyz*u*u*u; }
      void main(){ float h=aP2.w, d=aP3.w, y=position.y; float u=mix(d,h,y); float L=length(aP0.xyz-aP3.xyz)+.001;
        vec3 c=path(u), T=path(u+.004)-path(u-.004); T=normalize(T+vec3(0.,-1e-5,0.)); vec3 S=normalize(cross(T,vec3(0.,0.,1.))), B=cross(S,T);
        float wide=aC.w, r1=aP1.w, r0=aP0.w; float crow=pow(max(0.,1.-u/.42),3.6);
        float e=1.+.10*sin(u*L*9.-uClock*13.+aP0.x*7.)*(1.-crow)+.05*sin(u*L*23.-uClock*21.);
        float ra=r1*e*(1.15-.25*u), detail=min(1.,(h-u)*L/(r1*2.6)), tail=d>.001?min(1.,(u-d)*L/(r1*3.)):1.; ra*=sqrt(max(0.,1.-(1.-detail)*(1.-detail)))*sqrt(max(0.,1.-(1.-tail)*(1.-tail)));
        float rx=ra+(r0-r1)*crow*wide*step(.0001,h-d), rz=ra*mix(1.,smoothstep(-.02,.10,u)*1.15,wide)+crow*.035*wide;
        vec3 q=S*position.x*rx+B*position.z*rz; vC=aC.rgb; vU=u; vK=wide; vN=normalize(S*position.x*rz+B*position.z*rx+vec3(0.,.55*crow*wide,0.)); if(h-d<.002) q*=0.;
        vec4 w=vec4(c+q,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`,
    fragmentShader: `${COMMON}
      varying vec3 vW,vN,vC; varying float vU,vK;
      void main(){ vec3 V=normalize(vW-cameraPosition), N=normalize(vN); if(dot(N,V)>0.) N=-N; N=normalize(mix(normalize(vec3(0.,.16,1.)),N,mix(1.,smoothstep(.03,.24,vU),vK))); float over=mix(1.,smoothstep(.03,.24,vU),vK); N=normalize(N+.10*over*vec3(n3(vec3(vW.x*22.,vW.y*4.+uClock*5.,vW.z*22.))-.5,0.,0.));
        gl_FragColor=vec4(paint(vC,vW,N,V)*mix(1.,.91+.18*n3(vec3(vW.x*30.,vW.y*3.+uClock*4.,1.)),over),1.); }`,
  });
  const o = new THREE.Mesh(g, mat); o.frustumCulled = false; scene.add(o);
  return {
    o,
    put(i, p0, p1, p2, p3, r0, r1, head, tail, color, wide) { [[p0, r0], [p1, r1], [p2, head], [p3, tail]].forEach(([p, w], k) => P[k].setXYZW(i, p.x, p.y, p.z, w)); aC.setXYZW(i, ...color, wide); },
    close(i) { P[2].setW(i, 0); P[3].setW(i, 0); },
    finish() { for (const a of [...P, aC]) a.needsUpdate = true; },
  };
}

// ---------- drops ----------
export function buildDrop(scene, COUNT) {
  const g = duplicateGeo(new THREE.SphereGeometry(1, 14, 10), COUNT), aS = inst(g, 'aS', COUNT, 4), aC = inst(g, 'aC', COUNT, 3), r = mulberry32(8);
  const mat = new THREE.ShaderMaterial({
    uniforms: U,
    vertexShader: 'attribute vec4 aS; attribute vec3 aC; varying vec3 vW,vN,vC; void main(){ vC=aC; vN=normal; vec4 w=vec4(aS.xyz+position*aS.w,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }',
    fragmentShader: `${COMMON}
      varying vec3 vW,vN,vC; void main(){ vec3 V=normalize(vW-cameraPosition), N=normalize(vN); vec3 c=paint(vC,vW,N,V); c+=vC*.6*pow(max(dot(N,normalize(vec3(.4,-.7,.5))),0.),4.); gl_FragColor=vec4(c,1.); }`,
  });
  const o = new THREE.Mesh(g, mat); o.frustumCulled = false; scene.add(o);
  return {
    o, ribbon: Array.from({ length: COUNT }, () => [r(), r(), r(), r()]),
    put(i, x, y, z, k, color) { aS.setXYZW(i, x, y, z, k); aC.setXYZ(i, ...color); },
    close(i) { aS.setXYZW(i, 0, -40, 0, 0); },
    finish() { aS.needsUpdate = aC.needsUpdate = true; },
  };
}
