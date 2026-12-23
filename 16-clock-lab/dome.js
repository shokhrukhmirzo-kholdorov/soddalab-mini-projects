// Glass dome and backdrop: a seamless mint studio, soft shadow, window light
import * as THREE from 'three';
import { assemble, lathe } from './shape.js';
import { HUB, FLOOR } from './measures.js';

export function buildDome() {
  const R = 2.4, H = 2.2, q = .05, g = new THREE.Group();
  const arc = (r, n = 26) => Array.from({ length: n + 1 }, (_, i) => { const a = i / n * Math.PI / 2; return [r * Math.cos(a), H + r * Math.sin(a)]; });
  const outer = lathe([[R + .05, 0], [R + .075, .03], [R + .075, .07], [R + .03, .11], [R, .16], ...arc(R)], 96);
  const innermost = lathe([[R - q, .04], ...arc(R - q)], 96);
  const handle = lathe([[0, H + R - .01], [.2, H + R - .015], [.13, H + R + .05], [.1, H + R + .1], [.13, H + R + .15], [.27, H + R + .23], [.325, H + R + .37], [.27, H + R + .51], [.13, H + R + .59], [0, H + R + .61]], 40);
  const u = { uK: { value: 1 } };
  const mat = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: .03, metalness: 0, transparent: true, opacity: 1, depthWrite: false, envMapIntensity: 1.25 });
  mat.onBeforeCompile = (s) => {
    s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', `
      float fr=1.-abs(dot(normalize(normal),normalize(vViewPosition))); float polygon=pow(fr,2.6);
      vec3 mirror=reflectedLight.directSpecular+reflectedLight.indirectSpecular; float y=max(mirror.r,max(mirror.g,mirror.b));
      vec3 glass=mix(vec3(.58,.72,.67),vec3(.2,.29,.26),smoothstep(.62,1.,fr));
      outgoingLight=mirror*1.35+glass*(.05+polygon*.9)+vec3(.9)*smoothstep(.72,.9,fr)*smoothstep(1.,.93,fr)*.55; diffuseColor.a=clamp(.05+polygon*.8+y*.9,0.,.95);
      #include <opaque_fragment>`);
  };
  mat.customProgramCacheKey = () => 'clock-dome';
  const back = mat.clone(); back.onBeforeCompile = mat.onBeforeCompile; back.customProgramCacheKey = mat.customProgramCacheKey; back.side = THREE.BackSide;
  const a = new THREE.Mesh(innermost, back), b = new THREE.Mesh(outer, mat), c = new THREE.Mesh(handle, mat);
  a.renderOrder = 4; b.renderOrder = 6; c.renderOrder = 5; g.add(a, b, c);
  // a thin steel wire lifts the dome
  const wire = new THREE.Mesh(new THREE.CylinderGeometry(.014, .014, 40, 8).translate(0, H + R + .6 + 20, 0), new THREE.MeshStandardMaterial({ color: 0x8b8f92, metalness: .9, roughness: .35 })); g.add(wire);
  g.position.y = HUB.y;
  // the shadow of the dome: a light ring
  return { group: g, height(y) { g.position.y = HUB.y - .045 + y; g.visible = y < 30; } };
}

export function studio(scene, Q) {
  const sky = new THREE.Mesh(new THREE.SphereGeometry(90, 32, 24), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    vertexShader: 'varying vec3 vD; varying vec4 vS; void main(){ vD=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); vS=gl_Position; }',
    fragmentShader: `varying vec3 vD; varying vec4 vS;
      void main(){ vec2 p=vS.xy/vS.w; float a=smoothstep(-1.1,1.1,p.y), m=1.-smoothstep(.1,1.5,length(p*vec2(.9,.8)-vec2(-.15,.35)));
        vec3 c=mix(vec3(.205,.385,.315),vec3(.325,.52,.445),a); gl_FragColor=vec4(c*(.93+.2*m),1.); }`,
  }));
  sky.renderOrder = -5; sky.frustumCulled = false; scene.add(sky);
  const floor = new THREE.Mesh(new THREE.CircleGeometry(40, 64).rotateX(-Math.PI / 2), new THREE.ShadowMaterial({ color: 0x0b2e24, opacity: .42 }));
  floor.position.y = FLOOR; floor.receiveShadow = true; scene.add(floor);
  const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'), gr = x.createRadialGradient(128, 128, 40, 128, 128, 128);
  gr.addColorStop(0, 'rgba(6,36,28,.85)'); gr.addColorStop(.55, 'rgba(6,36,28,.62)'); gr.addColorStop(.78, 'rgba(6,36,28,.2)'); gr.addColorStop(1, 'rgba(6,36,28,0)'); x.fillStyle = gr; x.fillRect(0, 0, 256, 256);
  const spot = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false }));
  spot.position.y = FLOOR + .004; scene.add(spot);

  const day = new THREE.DirectionalLight(0xffeedd, 2.7); day.position.set(-7, 13, 7.5); day.castShadow = true;
  day.shadow.mapSize.setScalar(Q.shadow); day.shadow.bias = -.0003; day.shadow.normalBias = .025; day.shadow.radius = 3;
  Object.assign(day.shadow.camera, { left: -8, right: 8, top: 8, bottom: -8, near: 2, far: 32 }); scene.add(day);
  const fillIn = new THREE.DirectionalLight(0xf3f0ea, .6); fillIn.position.set(8, 6, -5); scene.add(fillIn);
  return { spotSize(r) { spot.scale.setScalar(r); } };
}
// surroundings for reflections: a large window at the upper left, a soft panel above, a narrow bright strip on the right
export function environment(e, card) {
  e.add(new THREE.Mesh(new THREE.SphereGeometry(20, 24, 12), new THREE.MeshBasicMaterial({ color: 0x93a59d, side: THREE.BackSide })));
  for (let i = 0; i < 2; i++) for (let j = 0; j < 3; j++) card(2.3, 1.9, 0xfffaf0, 9, -10.5 + i * 2.6, 4.6 + j * 2.2, 7 + i * 1.6);
  card(12, 8, 0xffffff, 2.6, 0, 15, 1); card(2.4, 9, 0xeafff7, 4.5, 12, 5, 3); card(9, 3, 0xffffff, 1.6, 0, 6, -14); card(26, 26, 0x9fb9ae, .7, 0, -14, 0); card(3, 3, 0xfff1da, 5, 6, 8, 11);
}
