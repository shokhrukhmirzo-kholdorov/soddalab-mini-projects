// Pool: mirror image, waves, blue tiles at the bottom and caustics. The waves fit the loop a whole number of times
import * as THREE from 'three';
import { mulberry32, lerp } from '../shared/utils.js';
import { NOISE, uSh, uPhase } from './materials.js';

const N = 9;
export function buildPool(scene, Q, sun) {
  const r = mulberry32(31),
    W = [];
  for (let i = 0; i < N; i++) {
    const L = 0.22 * 1.42 ** i * lerp(0.9, 1.1, r()),
      k = 6.283 / L,
      a = lerp(-0.75, 0.75, r()) + 1.57;
    W.push(
      new THREE.Vector4(
        Math.cos(a) * k,
        Math.sin(a) * k,
        Math.round(((Math.sqrt(9.8 * k) * 37) / 6.283) * 0.62),
        (0.0168 * L ** 0.7) / k,
      ),
    );
  }
  const rt = new THREE.WebGLRenderTarget(8, 8, { type: THREE.HalfFloatType, samples: Q.low ? 0 : 2 });
  const u = {
    uSh,
    uF: uPhase,
    uMirror: { value: rt.texture },
    uM: { value: new THREE.Matrix4() },
    uW: { value: W },
    uQ: { value: sun.clone().normalize() },
    uFog: { value: new THREE.Color() },
    uFz: { value: new THREE.Vector2(20, 80) },
    uH: { value: Array.from({ length: 4 }, () => new THREE.Vector4(0, 0, 9, 0)) },
    dragU: { value: 0 },
  };
  const mat = new THREE.ShaderMaterial({
    uniforms: u,
    defines: { N },
    vertexShader:
      'varying vec3 vW; void main(){ vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }',
    fragmentShader: /* glsl */ `
      varying vec3 vW; uniform sampler2D uMirror; uniform mat4 uM; uniform vec4 uW[N];
        uniform vec4 uH[4]; uniform vec3 uQ,uFog; uniform vec2 uFz; uniform float uF,dragU;
        ${NOISE}
      float caustics(vec2 q){ float k=0.; for(int i=0;i<3;i++){ float f=float(i);
        q+=.36*vec2(sin(q.y*1.9+uF*6.28318*(5.+f*2.)+f),cos(q.x*2.1-uF*6.28318*(4.+f*3.)+f*2.));
        k+=1./(.30+5.*abs(sin(q.x*1.6+q.y*1.2))); } return pow(k*.33,3.); }
      void main(){
        vec3 V=vW-cameraPosition; float D=length(V); V/=D; vec2 p=vW.xz; p.y-=dragU; vec2 g=vec2(0.);
        float uz=1./(1.+D*.06);
        for(int i=0;i<N;i++){ vec4 w=uW[i]; float som=1.-smoothstep(.25,1.1,length(w.xy)*D*.0022);
          g+=w.xy*w.w*cos(dot(p,w.xy)+6.28318*w.z*uF)*som; }
        vec2 s=vec2(n3(vec3(p*1.6,uF*0.)),n3(vec3(p*1.6+9.,3.)))-.5; g*=.45+1.0*n3(vec3(p*.45,2.)); g+=s*.008;
        for(int i=0;i<4;i++){ vec4 h=uH[i]; if(h.w>0.){ vec2 e=vW.xz-h.xy; float R=length(e)+1e-3, x=R-h.z*.95;
          g+=e/R*sin(x*13.)*exp(-x*x*3.2)*h.w*.16; } }
        vec3 n=normalize(vec3(-g.x,1.,-g.y));
        vec4 t=uM*vec4(vW.x,0.,vW.z,1.); vec2 uv=t.xy/t.w; uv+=vec2(-g.x,-g.y*.9)*(.30*uz+.03);
        vec3 mirror=min(texture2D(uMirror,clamp(uv,.002,.998)).rgb,vec3(6.));
        float co=max(dot(-V,n),0.02), fr=.035+.965*pow(1.-co,4.2);
        // bottom: blue tiles shifted by refraction
        vec3 R=refract(V,n,.75); float ch=1.05; vec2 b=p+R.xz/max(-R.y,.2)*ch; vec2 q=b*2.6;
          vec2 f=abs(fract(q)-.5); float w=fwidth(q.x)+fwidth(q.y), seam=smoothstep(.465-w*.5,.49,max(f.x,f.y))*(1.-smoothstep(.2,.9,w));
        float a=h12(floor(q)+40.); vec3 bottom=mix(vec3(.010,.175,.205),vec3(.024,.30,.32),.35+.4*a+.35*(n3(vec3(b*.5,1.))-.5));
          bottom=mix(bottom,vec3(.12,.42,.42),seam*.30);
        bottom*=.88+.22*caustics(b*1.05)*(1.-smoothstep(8.,26.,D)); bottom=mix(bottom,vec3(.035,.30,.32),smoothstep(6.,24.,D)*.6);
        vec3 c=mix(bottom,mirror*vec3(.93,.99,1.),clamp(fr*1.12+.12,0.,1.));
        vec3 H=normalize(uQ-V); c+=vec3(1.,.86,.66)*pow(max(dot(n,H),0.),420.)*2.2;
        c=mix(c,uFog,smoothstep(uFz.x,uFz.y,D)*.92); gl_FragColor=vec4(c,1.); }`,
  });
  const water = new THREE.Mesh(new THREE.PlaneGeometry(60, 140), mat);
  water.rotation.x = -Math.PI / 2;
  water.position.z = -48;
  water.frustumCulled = false;
  scene.add(water);

  const vc = new THREE.PerspectiveCamera(),
    n = new THREE.Vector3(0, 1, 0),
    a = new THREE.Vector3(),
    b = new THREE.Vector3(),
    rm = new THREE.Matrix4(),
    pl = new THREE.Plane(),
    cp = new THREE.Vector4(),
    qv = new THREE.Vector4();
  const bias = new THREE.Matrix4().set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1);
  return {
    water,
    u,
    rt,
    resize(w, h) {
      const k = Q.low ? 0.42 : 0.55;
      rt.setSize(Math.max(8, Math.round(w * k)), Math.max(8, Math.round(h * k)));
    },
    mirror(renderer, camera) {
      camera.updateMatrixWorld();
      a.setFromMatrixPosition(camera.matrixWorld);
      if (a.y < 0.02) return;
      rm.extractRotation(camera.matrixWorld);
      b.set(0, 0, -1).applyMatrix4(rm).add(a);
      b.y = -b.y;
      vc.position.set(a.x, -a.y, a.z);
      vc.up.set(0, 1, 0).applyMatrix4(rm).reflect(n);
      vc.lookAt(b);
      vc.near = camera.near;
      vc.far = camera.far;
      vc.updateMatrixWorld();
      vc.projectionMatrix.copy(camera.projectionMatrix);
      const E = vc.projectionMatrix.elements;
      E[8] = -E[8]; // a mirror for the shifted frame
      u.uM.value.copy(bias).multiply(vc.projectionMatrix).multiply(vc.matrixWorldInverse);
      // cuts off everything below the water level
      pl.setFromNormalAndCoplanarPoint(n, a.set(0, -0.012, 0)).applyMatrix4(vc.matrixWorldInverse);
      cp.set(pl.normal.x, pl.normal.y, pl.normal.z, pl.constant);
      qv.set((Math.sign(cp.x) + E[8]) / E[0], (Math.sign(cp.y) + E[9]) / E[5], -1, (1 + E[10]) / E[14]);
      cp.multiplyScalar(2 / cp.dot(qv));
      E[2] = cp.x;
      E[6] = cp.y;
      E[10] = cp.z + 1;
      E[14] = cp.w;
      vc.projectionMatrixInverse.copy(vc.projectionMatrix).invert();
      water.visible = false;
      renderer.setRenderTarget(rt);
      renderer.clear();
      renderer.render(scene, vc);
      renderer.setRenderTarget(null);
      water.visible = true;
    },
  };
}
