// Citation threads: glowing ribbons that face the camera. Their ends and path are given every frame
import * as THREE from 'three';

const N = 30;
export class Threads extends THREE.Mesh {
  constructor(capacity) {
    const V = capacity * (N + 1) * 2, g = new THREE.BufferGeometry(), at = (n, k) => { const a = new THREE.BufferAttribute(new Float32Array(V * k), k); g.setAttribute(n, a); return a; };
    const ix = [], side = at('aSide', 3);
    for (let i = 0; i < capacity; i++) for (let j = 0; j <= N; j++) {
      const v = (i * (N + 1) + j) * 2; for (const s of [0, 1]) side.setXYZ(v + s, s * 2 - 1, j / N, (i * .618) % 1);
      if (j < N) ix.push(v, v + 1, v + 2, v + 2, v + 1, v + 3);
    }
    g.setIndex(ix); const pos = at('position', 3), tan = at('aTan', 3), k = at('aK', 2);
    super(g, new THREE.ShaderMaterial({
      uniforms: { uS: { value: 0 }, uW: { value: .0145 } }, transparent: true, depthWrite: true, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
      vertexShader: `attribute vec3 aSide,aTan; attribute vec2 aK; varying vec3 vY; varying vec2 vK; uniform float uW;
        void main(){ vec4 p=modelViewMatrix*vec4(position,1.); vec3 t=normalize((modelViewMatrix*vec4(aTan,0.)).xyz+1e-5), n=normalize(cross(t,normalize(p.xyz)));
          float w=uW*(.45+.11*max(0.,-p.z)); p.xyz+=n*aSide.x*w*(1.+aK.y*.8); vY=aSide; vK=aK; gl_Position=projectionMatrix*p; }`,
      fragmentShader: `varying vec3 vY; varying vec2 vK; uniform float uS;
        void main(){ float a=abs(vY.x); if(a>.62||vK.x<.01) discard; float o=exp(-a*a*26.), h=exp(-a*a*4.)*(1.-a);
          float d=fract(vY.y+uS*(1.+floor(vY.z*3.))+vY.z), z=exp(-pow((d-.5)*22.,2.));   // a spark runs from the citing work to the source
          float k=vK.x*(.55+vK.y*1.6); vec3 c=vec3(1.,.46,.12)*(o*2.7+h*.35)+vec3(1.,.70,.32)*(o*6.+h*1.2)*z;
          gl_FragColor=vec4(c*k,1.); }`,
    }));
    Object.assign(this, { capacity, pos, tan, k, frustumCulled: false, renderOrder: 5 }); this._p = new THREE.Vector3(); this._e = new THREE.Vector3();
    this._f = new THREE.Vector3();
  }
  // f(u, out): u = 0 at the source, 1 at the citing work; k = brightness; selected 0..1
  lay(i, f, k, selected = 0) {
    const b = i * (N + 1) * 2;
    if (k < .003) { for (let j = 0; j < (N + 1) * 2; j++) { this.k.setXY(b + j, 0, 0); this.pos.setXYZ(b + j, 0, -50, 0); } return; }
    for (let j = 0; j <= N; j++) {
      const v = b + j * 2, p = f(j / N, this._p), e = f(Math.min(1, j / N + .01), this._e).sub(f(Math.max(0, j / N - .01), this._f));
      for (const s of [0, 1]) { this.pos.setXYZ(v + s, p.x, p.y, p.z); this.tan.setXYZ(v + s, e.x, e.y, e.z); this.k.setXY(v + s, k, selected); }
    }
  }
  finishAll(s) { this.pos.needsUpdate = this.tan.needsUpdate = this.k.needsUpdate = true; this.material.uniforms.uS.value = s; }
}
