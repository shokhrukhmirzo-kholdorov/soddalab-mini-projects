// Evening sky, the lake with a true reflection, and snow that follows the camera
import * as THREE from 'three';
import { NOISE, mulberry32 } from './utils.js';

export function sky() {
  const u = { uF: { value: 0 }, uNight: { value: 0 }, uFlash: { value: new THREE.Vector3() } };
  const m = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: u,
    vertexShader: 'varying vec3 vD; void main(){ vD=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `${NOISE} varying vec3 vD; uniform float uF,uNight; uniform vec3 uFlash;
      void main(){ vec3 d=normalize(vD); float h=d.y, a=6.2831853*uF;
        vec3 top=vec3(.006,.016,.058), mid=vec3(.010,.028,.102), low=vec3(.034,.046,.145), horizon=vec3(.38,.17,.26);
        vec3 c=mix(horizon,low,smoothstep(-.015,.065,h)); c=mix(c,mid,smoothstep(.05,.25,h)); c=mix(c,top,smoothstep(.2,.62,h));
        c=mix(c,vec3(.012,.022,.075)+vec3(.11,.055,.12)*smoothstep(.15,-.02,h),uNight*.8);
        // thin long clouds move along a circle, so the loop has no seam
        vec2 q=d.xz/(h+.22); vec3 p=vec3(q*vec2(1.1,3.1),0.)+vec3(cos(a),sin(a),sin(a)*.4)*.16;
        float b=fb3(p*1.25+4.), b2=fb3(p*3.3+b*1.8); float clouds=smoothstep(.47,.74,b*.72+b2*.34)*smoothstep(.0,.07,h)*smoothstep(.62,.16,h);
        vec3 bc=mix(vec3(.21,.10,.20),vec3(.026,.046,.128),smoothstep(.02,.15,h)); c=mix(c,bc*(.62+.8*b2),clouds*(.78-.3*uNight));
        // stars
        vec3 s=d*150.; vec3 i=floor(s); float r=h13(i); vec3 o=fract(s)-.5; float st=step(.9925,r)*smoothstep(.34,.0,length(o)); st*=.45+.55*sin(a*floor(2.+r*6000.-5950.)+r*900.);
        c+=vec3(.75,.85,1.)*max(st,0.)*smoothstep(.1,.4,h)*(1.-clouds)*1.1;
        c+=uFlash*.22*(.35+.65*smoothstep(-.05,.5,h))*(.55+.9*b);   // firework light on the clouds
        gl_FragColor=vec4(c,1.); }` });
  const o = new THREE.Mesh(new THREE.SphereGeometry(330, 48, 32), m); o.frustumCulled = false; o.renderOrder = -10;
  o.update = (s, night) => { u.uF.value = s.f; u.uNight.value = night; o.position.set(s.camera.position.x, 0, s.camera.position.z); }; o.u = u; return o;
}

// Lake: a mirror at y=0; the reflection is stretched vertically and rippled
export function lake({ scene, Q, lite }) {
  const mirrorRT = new THREE.WebGLRenderTarget(8, 8, { type: THREE.HalfFloatType, samples: lite ? 0 : 2 }), mirrorCam = new THREE.PerspectiveCamera(), mat4 = new THREE.Matrix4();
  const u = { uA: { value: mirrorRT.texture }, uM: { value: mat4 }, uF: { value: 0 }, uFlash: { value: new THREE.Vector3() } }, TAPS = lite ? 7 : 13;
  const m = new THREE.ShaderMaterial({ uniforms: u, fog: false,
    vertexShader: 'varying vec3 vW; varying vec4 vS; uniform mat4 uM; void main(){ vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; vS=uM*w; gl_Position=projectionMatrix*viewMatrix*w; }',
    fragmentShader: `${NOISE} varying vec3 vW; varying vec4 vS; uniform sampler2D uA; uniform float uF; uniform vec3 uFlash;
      float ripple(vec2 p){ float a=6.2831853*uF, s=0.; // sum of waves with whole frequencies
        s+=sin(p.y*3.1+p.x*.7+a*7.)*.5; s+=sin(p.y*5.3-p.x*1.3-a*9.)*.32; s+=sin(p.y*9.7+p.x*2.1+a*13.)*.2; s+=sin(p.y*17.-p.x*3.4-a*17.)*.12; return s; }
      void main(){ vec3 V=normalize(cameraPosition-vW); float d=length(cameraPosition-vW), far=smoothstep(4.,70.,d);
        float n=n3(vec3(vW.x*.55,vW.z*1.7,2.+sin(6.2831853*uF)*.6)), n2=n3(vec3(vW.x*2.2,vW.z*7.,5.+cos(6.2831853*uF)*.8));
        float w=ripple(vW.xz*vec2(1.,1.)+n*3.); vec2 uv=vS.xy/vS.w; float power=mix(.030,.0085,far);
        vec3 c=vec3(0.); float W=0.;
        for(int i=0;i<${TAPS};i++){ float f=(float(i)-${((TAPS - 1) / 2).toFixed(1)})/${((TAPS - 1) / 2).toFixed(1)}; float g=exp(-f*f*2.2);
          vec2 q=uv+vec2((n2-.5)*.007+w*.0016*(1.-far*.5),(w*.42+(n-.5)*1.4+f*2.5)*power); c+=min(texture2D(uA,clamp(q,vec2(.002),vec2(.998))).rgb,vec3(1.5))*g; W+=g; }
        c/=W; c+=c*vec3(1.,.72,.4)*smoothstep(.02,.45,c.r-c.b)*1.1; float fr=.05+.95*pow(1.-max(V.y,0.),4.); float tone=smoothstep(.1,.9,w*.5+.5+(n2-.5)*.7);
        c=max(mix(vec3(dot(c,vec3(.3,.55,.15))),c,1.4),0.); c*=mix(.42,1.2,tone)*mix(.22,.86,fr); c+=vec3(.004,.010,.030); c+=uFlash*.05*tone;
        gl_FragColor=vec4(c,1.); }` });
  const o = new THREE.Mesh(new THREE.PlaneGeometry(400, 100), m); o.rotation.x = -Math.PI / 2; o.position.set(0, 0, 54); o.frustumCulled = false; o.layers.set(1);   // not part of the reflection
  const P = new THREE.Vector3(), Y = new THREE.Vector3(), N = new THREE.Vector3(), clip = new THREE.Plane(), c4 = new THREE.Vector4(), q = new THREE.Vector4();
  o.resize = (w, h) => mirrorRT.setSize(Math.max(8, Math.round(w * (lite ? .4 : .5))), Math.max(8, Math.round(h * (lite ? .4 : .5))));
  // the reflection is drawn at half size: a sparse copy stands in for the near spruce, bushes and fine snow are skipped
  let only = null, skipped = null;
  const collect = () => { only = []; skipped = []; scene.traverse((x) => { if (x.userData.noMirror) skipped.push(x); else if (x.userData.mirrorOnly) only.push(x); }); };
  o.mirror = (R, cam) => {
    if (!only) collect();
    cam.updateMatrixWorld(); P.setFromMatrixPosition(cam.matrixWorld); cam.getWorldDirection(Y);
    mirrorCam.position.set(P.x, -P.y, P.z); N.set(0, 1, 0).applyQuaternion(cam.quaternion); mirrorCam.up.set(N.x, -N.y, N.z); mirrorCam.lookAt(P.x + Y.x, -P.y - Y.y, P.z + Y.z);
    mirrorCam.far = cam.far; mirrorCam.near = cam.near; mirrorCam.projectionMatrix.copy(cam.projectionMatrix); mirrorCam.updateMatrixWorld();
    mat4.set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1).multiply(mirrorCam.projectionMatrix).multiply(mirrorCam.matrixWorldInverse);
    // slanted clip plane that cuts off everything under water
    clip.set(new THREE.Vector3(0, 1, 0), -.02).applyMatrix4(mirrorCam.matrixWorldInverse); c4.set(clip.normal.x, clip.normal.y, clip.normal.z, clip.constant); const E = mirrorCam.projectionMatrix.elements;
    q.set((Math.sign(c4.x) + E[8]) / E[0], (Math.sign(c4.y) + E[9]) / E[5], -1, (1 + E[10]) / E[14]); c4.multiplyScalar(2 / c4.dot(q)); E[2] = c4.x; E[6] = c4.y; E[10] = c4.z + 1; E[14] = c4.w;
    const oldTarget = R.getRenderTarget(), sh = R.shadowMap.autoUpdate; R.shadowMap.autoUpdate = false; R.setRenderTarget(mirrorRT); R.clear();
    const vis = skipped.map((x) => x.visible); skipped.forEach((x) => { x.visible = false; }); only.forEach((x) => { x.visible = true; });
    R.render(scene, mirrorCam);
    skipped.forEach((x, i) => { x.visible = vis[i]; }); only.forEach((x) => { x.visible = false; }); R.setRenderTarget(oldTarget); R.shadowMap.autoUpdate = sh;
  };
  o.update = (s) => { u.uF.value = s.f; }; o.u = u; return o;
}

// snow: fixed to the world, repeated in a box around the camera, falls a whole number of times per loop
export function snow(count, box, size, { fall = 1, power = 1, seed = 1, tint = 0xffffff } = {}) {
  const r = mulberry32(seed), p = new Float32Array(count * 3), q = new Float32Array(count * 4), g = new THREE.BufferGeometry();
  for (let i = 0; i < count; i++) { p.set([r(), r(), r()], i * 3); q.set([fall + (r() < .4 ? 1 : 0), .45 + r() ** 2 * 1.4, r(), 1 + Math.floor(r() * 3)], i * 4); }
  g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('aQ', new THREE.BufferAttribute(q, 4));
  const u = { uF: { value: 0 }, uPx: { value: 1000 }, uB: { value: new THREE.Vector3(...box) }, uS: { value: size }, uK: { value: new THREE.Vector3() }, uC: { value: new THREE.Color(tint).multiplyScalar(power) } };
  const m = new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false,
    vertexShader: `attribute vec4 aQ; uniform float uF,uPx,uS; uniform vec3 uB,uK,uC; varying vec4 vR;
      void main(){ float a=6.2831853*(uF*aQ.w*2.+aQ.z); vec3 p=position*uB+vec3(sin(a)*.3,-uF*aQ.x*uB.y,cos(a+aQ.z*9.)*.3); p=uK+mod(p-uK,uB)-uB*.5;
        vec4 mv=viewMatrix*vec4(p,1.); float d=-mv.z, px=uS*aQ.y*uPx/max(d,.4), e=max(1.6,uPx*.0021); gl_PointSize=clamp(px,e,110.);
        vec3 ch=abs(p-uK)/uB*2.; float k=max(ch.x,max(ch.y,ch.z)); vR=vec4(uC,min(1.,px*px/(e*e))*smoothstep(1.,.82,k)*smoothstep(.6,2.2,d)*mix(1.,.3,smoothstep(18.,90.,px))); gl_Position=projectionMatrix*mv; }`,
    fragmentShader: 'varying vec4 vR; void main(){ float l=length(gl_PointCoord-.5)*2.; if(l>1.) discard; gl_FragColor=vec4(vR.rgb,vR.a*exp(-l*l*3.)*(1.-l*l)); }' });
  const o = new THREE.Points(g, m); o.frustumCulled = false; o.renderOrder = 6; o.layers.set(1); o.update = (s) => { u.uF.value = s.f; u.uPx.value = s.px; u.uK.value.copy(s.camera.position); }; return o;
}
