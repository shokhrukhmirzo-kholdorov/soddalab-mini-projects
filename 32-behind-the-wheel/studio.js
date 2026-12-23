// Dark studio: white lines of light spread like a fan, a polished floor with a reflection, amber streams on the floor.
import * as THREE from 'three';
import { NOISE } from '../shared/utils.js';

// surroundings for the reflections in lacquer and metal: long lights, soft panels, amber below
export function environment(stage, card) {
  const wall = new THREE.Mesh(new THREE.SphereGeometry(20, 32, 16), new THREE.ShaderMaterial({
    side: THREE.BackSide, vertexShader: 'varying vec3 p; void main(){ p=normalize(position); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `varying vec3 p; void main(){ float y=p.y; vec3 c=mix(vec3(.012,.013,.016),vec3(.075,.08,.09),smoothstep(-.05,.35,y)*smoothstep(1.,.3,y));
      c=mix(c,vec3(.016,.012,.009),smoothstep(.0,-.12,y)); c+=vec3(.9,.36,.06)*.30*exp(-pow((y+.13)*9.,2.))*(.45+.55*sin(atan(p.x,p.z)*3.+1.)); gl_FragColor=vec4(c,1.); }` }));
  stage.add(wall);
  card(13, .55, 0xffffff, 13, 0, 7.5, 5.2);            // long overhead light: the shoulder line
  card(13, .35, 0xf3f6ff, 10, 0, 7.8, -4.2);
  card(9, 1.5, 0xe9eef8, 1.0, -1, 3.2, 10);            // side panel: the surface of the door
  card(.8, 5.5, 0xf3f6ff, 9, -11, 3.6, 4);             // upright light in front of the nose
  card(1.1, 4.5, 0xf3f6ff, 7, 10, 3.2, 6);
  card(4, .5, 0xffffff, 8, -9, 5.5, -1);
  card(9, .5, 0xffa040, 5, 0, -1.6, 9);                // warm light coming back from the floor
  card(.6, 3, 0xffa040, 4, -9, -.4, 6);
}

const PATTERN = `
  float pour(vec2 p){ // amber streams on the floor: long, sparse veins
    vec2 q=p*vec2(.17,.42); q+=.55*vec2(fb3(vec3(q*1.3,uWhite*.35)),fb3(vec3(q*1.3+7.,uWhite*.35)));
    float a=1.-abs(2.*n3(vec3(q*1.9+3.,uWhite*.22))-1.), b=1.-abs(2.*n3(vec3(q*3.4+11.,uWhite*.3))-1.);
    float m=smoothstep(.42,.72,n3(vec3(p*.23+4.,.5)));
    return (pow(a,22.)*1.1+pow(b,30.)*.5*m+pow(a,5.)*.07)*(.25+m); }`;

export function studio(scene, Q) {
  const U = { uGlow: { value: 1 }, uWhite: { value: 0 }, uAmberGlow: { value: 1 }, uRing: { value: 0 }, uTag: { value: 1 }, uFloorX: { value: 99 }, uTagP: { value: new THREE.Vector4(0, 0, 0, 1) } };
  // room: a round wall that brightens gently
  const room = new THREE.Mesh(new THREE.CylinderGeometry(16, 16, 14, 64, 1, true).translate(0, 7, 0), new THREE.ShaderMaterial({
    uniforms: U, side: THREE.BackSide, vertexShader: 'varying vec3 w; void main(){ w=(modelMatrix*vec4(position,1.)).xyz; gl_Position=projectionMatrix*viewMatrix*vec4(w,1.); }',
    fragmentShader: `varying vec3 w; uniform float uGlow,uAmberGlow; ${NOISE} void main(){ float y=w.y; float a=atan(w.x,w.z);
      vec3 c=vec3(.052,.055,.062)*exp(-pow((y-3.2)*.27,2.))+vec3(.010,.0105,.012); c*=.78+.44*fb3(vec3(w.xz*.22,y*.35));
      c*=mix(.30,1.,uGlow); c+=vec3(.55,.20,.03)*.05*uAmberGlow*exp(-y*.9)*(.5+.5*sin(a*2.+.6)); c+=(h12(gl_FragCoord.xy)-.5)*.004; gl_FragColor=vec4(max(c,0.),1.); }` }));
  room.frustumCulled = false; scene.add(room);
  // lines of light around the circle, leaning towards the center at the top
  const n = 26, g = new THREE.BoxGeometry(.028, 1, .02, 1, 24, 1), drawMat = new THREE.ShaderMaterial({
    uniforms: U, vertexShader: 'varying float h; varying vec3 w; void main(){ h=position.y+.5; vec4 p=instanceMatrix*vec4(position,1.); w=p.xyz; gl_Position=projectionMatrix*modelViewMatrix*p; }',
    fragmentShader: 'varying float h; varying vec3 w; uniform float uGlow; void main(){ float k=smoothstep(0.,.35,h)*smoothstep(1.,.8,h)*smoothstep(3.5,7.,distance(w,cameraPosition)); gl_FragColor=vec4(vec3(.93,.96,1.)*(.12+3.4*k)*uGlow*smoothstep(0.,.1,k),k); }',
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
  const line = new THREE.InstancedMesh(g, drawMat, n), o = new THREE.Object3D(), a = new THREE.Vector3(), b = new THREE.Vector3();
  for (let i = 0; i < n; i++) {
    const f = (i + .5) / n * Math.PI * 2, uz = i % 2 ? 1 : .84;
    a.set(Math.sin(f) * 8.8, 1.9 + (i % 2) * .5, Math.cos(f) * 8.8); b.set(Math.sin(f) * 4.6, 7.8 * uz + .6, Math.cos(f) * 4.6);
    o.position.copy(a).add(b).multiplyScalar(.5); o.up.set(0, 1, 0); o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize()); o.scale.set(1, a.distanceTo(b), 1);
    o.updateMatrix(); line.setMatrixAt(i, o.matrix);
  }
  line.frustumCulled = false; scene.add(line);

  // floor
  const rt = new THREE.WebGLRenderTarget(256, 256, { samples: 4, type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter });
  const UP = { ...U, tMirror: { value: rt.texture }, uMirror: { value: new THREE.Matrix4() }, uMirrorPresent: { value: 1 } };
  const pm = new THREE.MeshStandardMaterial({ color: 0x17181b, roughness: .62, metalness: 0, envMapIntensity: .25 });
  pm.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, UP);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;').replace('#include <project_vertex>', '#include <project_vertex>\nvW=(modelMatrix*vec4(transformed,1.)).xyz;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vW; uniform sampler2D tMirror; uniform mat4 uMirror; uniform float uGlow,uWhite,uAmberGlow,uRing,uTag,uMirrorPresent,uFloorX; uniform vec4 uTagP; ${NOISE} ${PATTERN}
      float box(vec2 p,vec2 b){ vec2 d=abs(p)-b; return length(max(d,0.))+min(max(d.x,d.y),0.); }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        if(vW.x>uFloorX) discard; float R=length(vW.xz), bt=fb3(vec3(vW.xz*.6,2.)), mz=fb3(vec3(vW.xz*7.,1.)); diffuseColor.rgb*=.7+.45*bt+.2*mz;
        vec2 cc=cos(uTagP.z)*(vW.xz-uTagP.xy)+sin(uTagP.z)*vec2(-(vW.z-uTagP.y),vW.x-uTagP.x); cc/=uTagP.w;
        float ao=uTag*.9*smoothstep(.5,-.4,box(cc,vec2(2.05,.80)));`)
      .replace('#include <opaque_fragment>', `vec4 aq=uMirror*vec4(vW,1.); vec2 au=aq.xy/aq.w; float nv=clamp(normalize(cameraPosition-vW).y,0.,1.);
        float uz=length(cameraPosition-vW), fr=.30+.62*pow(1.-nv,3.);
        au+=(vec2(bt,mz)-.5)*vec2(.006,.02); vec3 ak=vec3(0.); float s=0., ig=h12(gl_FragCoord.xy), ld=max(1.,log2(float(textureSize(tMirror,0).y)*.012));
        for(int i=0;i<16;i++){ float f=(float(i)+ig)/8.-1., g=exp(-f*f*2.4); ak+=textureLod(tMirror,au+vec2((fract(float(i)*.618+ig)-.5)*.011,f*.095),ld).rgb*g; s+=g; }
        ak=min(ak/s,vec3(2.2)); outgoingLight*=(1.-ao)*mix(.35,1.,uGlow);
        outgoingLight+=ak*fr*uMirrorPresent*(.72+.45*bt)*(1.-.45*ao);
        float white=pour(vW.xz)*smoothstep(15.,10.,R)*uAmberGlow, hq=0.; if(uRing>0.){ float d=abs(length(vW.xz*vec2(1.,1.18))-3.05); hq=uRing*(smoothstep(.030,.008,d)*3.2+exp(-d*7.)*.35+exp(-d*1.6)*.05); }
        outgoingLight+=vec3(1.,.40,.055)*(white*1.6*(1.-.6*ao)+hq);
        outgoingLight*=smoothstep(16.,11.,R)*.9+.1;
        #include <opaque_fragment>`);
  };
  pm.customProgramCacheKey = () => 'gl-floor';
  const floor = new THREE.Mesh(new THREE.CircleGeometry(16, 64).rotateX(-Math.PI / 2), pm); floor.receiveShadow = true; floor.frustumCulled = false; scene.add(floor);

  const ak = new THREE.PerspectiveCamera(), d = new THREE.Vector3(), B = new THREE.Matrix4().set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1);
  ak.layers.enable(0);
  function drawMirror(renderer, camera) {
    camera.updateMatrixWorld(); camera.getWorldDirection(d); d.y *= -1;
    ak.position.copy(camera.position); ak.position.y *= -1; ak.up.set(0, 1, 0); ak.lookAt(d.add(ak.position)); ak.updateMatrixWorld();
    ak.projectionMatrix.copy(camera.projectionMatrix); ak.projectionMatrixInverse.copy(camera.projectionMatrixInverse);
    UP.uMirror.value.copy(B).multiply(ak.projectionMatrix).multiply(ak.matrixWorldInverse);
    floor.visible = false; const moon = renderer.shadowMap.needsUpdate; renderer.shadowMap.needsUpdate = false;
    renderer.setRenderTarget(rt); renderer.clear(); renderer.render(scene, ak); renderer.setRenderTarget(null); floor.visible = true; renderer.shadowMap.needsUpdate = moon;
  }
  return { U: UP, floor, room, line, drawMirror, resize: ({ w, h, Q: q }) => { const k = (q || Q).mirror || .4; rt.setSize(Math.max(64, w * k | 0), Math.max(64, h * k | 0)); } };
}
