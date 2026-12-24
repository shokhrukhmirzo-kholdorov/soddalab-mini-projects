// The hall: a plaster wall that carries the living shadow, a polished floor with its reflection, columns, an arch and the sky
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { pattern, NOISE } from './utils.js';
import { shadowTexture, TREE_BOX, YEAR_BOX } from './shadow.js';

const V2 = (x, y) => new THREE.Vector2(x, y), V3 = (x, y, z) => new THREE.Vector3(x, y, z);

// weakens the real shadows in a standard material: getShadow in the light chunk is blended with 1
const softShadows = () => THREE.ShaderChunk.lights_fragment_begin.replace(/\? getShadow\(/g, '? 1.-uReal+uReal*getShadow(');

function wallMaterial(U) {
  const m = new THREE.MeshStandardMaterial({ color: 0xcfa68a, roughness: .86, envMapIntensity: .5 });
  pattern(m, 'plaster', `float a=fb3(vP*vec3(.55,.55,.55)), b=fb3(vP*3.1), c=n3(vP*22.);
    diffuseColor.rgb*=.93+.1*a+.05*b;
    slH=b*.35+c*.05;`, { relief: .05 });
  const base = m.onBeforeCompile;
  m.onBeforeCompile = (s, r) => {
    base.call(m, s, r); Object.assign(s.uniforms, U);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vWall;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvWall=(modelMatrix*vec4(position,1.)).xy;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec2 vWall; uniform sampler2D tSdf; uniform vec4 uTree,uYear; uniform vec4 uState,uPool,uBand; uniform float uReal,uPen,uScatter; uniform vec4 uHanging;
      // shadow of a hanging ornament: o = x, y, size, power; k 0 ball, 1 star, 2 box; b sway
      float starSdf(vec2 p,float r){ float a=atan(p.x,p.y), s=1.2566371; a=abs(mod(a+.5*s,s)-.5*s); vec2 q=length(p)*vec2(sin(a),cos(a)), A=vec2(0.,r), e=vec2(sin(.5*s),cos(.5*s))*r*.46-A; return dot(q-A,normalize(vec2(-e.y,e.x))); }
      float hanging(vec2 p,vec4 o,float k,float b){ vec2 q=p-vec2(o.x+b*clamp((8.-p.y)/(8.-o.y),0.,1.4),o.y); float pn=.05+.02*k, m;
        if(k<.5) m=min(length(q)-o.z,length(q-vec2(0.,o.z*1.12))-o.z*.2); else if(k<1.5) m=starSdf(q,o.z*1.5); else { vec2 d=abs(q)-o.z*vec2(.86,.8); m=min(length(max(d,0.))+min(max(d.x,d.y),0.),length(abs(q-vec2(0.,o.z))-vec2(o.z*.25,0.))-o.z*.22); }
        return max(smoothstep(pn,-pn,m),.45*smoothstep(.032,.004,abs(q.x))*step(o.z*.6,q.y))*o.w; }
      float wallN(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); vec4 h=fract(sin(vec4(dot(i,vec2(12.9,78.2)),dot(i+vec2(1,0),vec2(12.9,78.2)),dot(i+vec2(0,1),vec2(12.9,78.2)),dot(i+1.,vec2(12.9,78.2))))*43758.5); return mix(mix(h.x,h.y,f.x),mix(h.z,h.w,f.x),f.y); }
      float wallSdf(vec2 p,vec4 q,int k){ vec2 u=(p-q.xy)/q.z+.5, c=clamp(u,.004,.996); vec2 t=texture2D(tSdf,c).rg; return ((k==0?t.x:t.y)+length(u-c))*q.z; }`)
      .replace('#include <lights_fragment_begin>', softShadows())
      .replace('#include <opaque_fragment>', `{
        // uState: x power of the tree, y how much of the year is drawn (0..1), z power of the year, w ripple
        vec2 p=vWall; float w1=wallN(p*1.6)-.5, w2=wallN(p*5.+7.)-.5;
        vec2 ps=p+vec2(wallN(p*1.3+3.)-.5,wallN(p*1.3+19.)-.5)*uScatter*1.5;
        float a=wallSdf(ps,uTree,0)+(w1*1.1+w2*.5)*uState.w, y=wallSdf(p,uYear,1), pen=uPen+.014*max(0.,p.y);
        float s=smoothstep(pen,-pen,a)*uState.x; s=max(s,smoothstep(pen*5.+.12,-.3,a)*uState.x*.45);
        float ux=(p.x-uYear.x)/uYear.z+.5, py=.03+.07*clamp(ux,0.,1.)+(1.-uState.y)*.12, front=smoothstep(0.,.22,uState.y*1.24-ux);
        float g=smoothstep(py,-py,y); g=max(g,smoothstep(py*4.+.1,-.3,y)*.4);
        if(uBand.w>0.){ float bx=(p.x-uBand.x)/(uBand.y-uBand.x); g=max(g,uBand.w*smoothstep(-.03,.06,bx)*smoothstep(1.03,.8,bx)*smoothstep(uBand.z+.16,uBand.z-.22,p.y+.05*w1)); if(p.x<uYear.x-.5*uYear.z) front=1.; }
        s=max(s,g*front*uState.z);
        // shadows of ornaments outside the frame: balls, stars and boxes sway slowly on their threads
        if(uHanging.x>.002){ float hs=max(max(hanging(p,vec4(-.55,4.55,.27,.85),0.,uHanging.y),hanging(p,vec4(.35,3.3,.31,.95),1.,uHanging.z)),max(hanging(p,vec4(1.15,4.75,.27,.8),2.,uHanging.w),hanging(p,vec4(2.55,4.8,.34,.9),1.,uHanging.y*.8)));
          hs=max(hs,max(hanging(p,vec4(4.05,4.1,.32,.95),0.,uHanging.w*.8),hanging(p,vec4(1.35,1.9,.25,.8),0.,uHanging.z*1.2))); s=max(s,hs*uHanging.x*(1.-.8*s)); }
        float dr=length((p-uPool.xy)*vec2(1.,.94)); float lum=mix(.37,1.16,smoothstep(uPool.z+uPool.w,uPool.z-uPool.w,dr));
        outgoingLight*=mix(vec3(1.),vec3(.052,.147,.205),s)*lum*mix(vec3(.95,1.12,1.32),vec3(1.03,.97,.88),smoothstep(.4,1.1,lum));
      }
      #include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => 'wall-shadow'; return m;
}

function floorMaterial(U) {
  const m = new THREE.MeshStandardMaterial({ color: 0x26272d, roughness: .14, metalness: 0, envMapIntensity: .4 });
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, U);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vD;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvD=(modelMatrix*vec4(position,1.)).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\n${NOISE}
      varying vec3 vD; uniform sampler2D tMirror; uniform mat4 uMirror; uniform vec4 uTrail; float gY;`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        float mr=fb3(vD*vec3(.9,1.,.9)+vec3(3.)), ve=abs(fb3(vD*vec3(1.7,1.,1.7)+vec3(9.)+mr*1.5)-.5);
        diffuseColor.rgb*=.72+.6*mr; diffuseColor.rgb=mix(diffuseColor.rgb*vec3(1.22,1.2,1.2),diffuseColor.rgb,smoothstep(.0,.05,ve));
        vec2 pl=abs(fract(vD.xz/1.5+vec2(.5,.35))-.5)*1.5; gY=smoothstep(.0,.016,min(.75-pl.x,.75-pl.y)); diffuseColor.rgb*=.75+.25*gY;
        // the shadow of the year goes on across the floor
        float tr=smoothstep(.5,0.,abs(vD.x-mix(uTrail.x,uTrail.y,clamp(1.-vD.z/uTrail.z,0.,1.)))-.35)*smoothstep(uTrail.z+.3,uTrail.z-.6,vD.z)*uTrail.w; diffuseColor.rgb*=1.-.72*tr;`)
      .replace('#include <opaque_fragment>', `{
        vec4 q=uMirror*vec4(vD,1.); vec2 u=q.xy/q.w; u+=(vec2(n3(vD*vec3(2.3,1.,2.3)),n3(vD*vec3(2.3,1.,2.3)+7.))-.5)*.006;
        vec3 r=vec3(0.); float e=.0016+.0011*vD.z; for(int i=0;i<7;i++){ float k=float(i)-3.; r+=texture2D(tMirror,u+vec2(sin(k*2.1)*e*.8,k*e*1.5)).rgb; } r/=7.;
        float f=pow(1.-max(dot(normalize(vViewPosition),normal),0.),3.); outgoingLight+=min(r,vec3(6.))*(.26+.62*f)*(.8+.2*gY)*vec3(.64,.81,1.06);
        // slanted bands of light from the window
        float qy=vD.z*1.05-vD.x*.16+.25*fb3(vD*.7), band=smoothstep(.52,.9,sin(qy*7.5)*.5+.5)*(.35+.65*n3(vec3(vD.x*.6,qy*2.,3.)));
        outgoingLight+=vec3(1.,.78,.56)*band*smoothstep(-3.2,-.4,vD.x)*smoothstep(6.5,3.,vD.z)*(1.-.8*tr)*.17;
      }
      #include <opaque_fragment>`);
  };
  return m;
}

// fluted column: the shaft has a grooved outline, the base is turned on a lathe
function columnGeometry(R, H, sides) {
  const g = new THREE.CylinderGeometry(R * .9, R, H, sides, 1, true), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), a = Math.atan2(z, x), k = 1 - .085 * Math.pow(Math.abs(Math.cos(a * 10)), .7); p.setX(i, x * k); p.setZ(i, z * k); }
  g.translate(0, H / 2 + .5, 0); g.computeVertexNormals();
  const pr = [[1.42, 0], [1.42, .16], [1.3, .18], [1.36, .25], [1.3, .33], [1.12, .36], [1.16, .43], [1.05, .5], [.98, .54]].map(([a, b]) => V2(a * R, b));
  return mergeGeometries([g.toNonIndexed(), new THREE.LatheGeometry(pr, 40).toNonIndexed()]);
}

export function buildRoom({ scene, Q }) {
  const U = { tSdf: { value: shadowTexture() }, uTree: { value: new THREE.Vector4(0, 0, TREE_BOX) }, uYear: { value: new THREE.Vector4(0, 0, YEAR_BOX) }, uState: { value: new THREE.Vector4() }, uReal: { value: 1 }, uPen: { value: .03 }, uScatter: { value: 0 }, uPool: { value: new THREE.Vector4(0, 3, 3, .5) }, uBand: { value: new THREE.Vector4(0, 1, .5, 0) }, uHanging: { value: new THREE.Vector4() } };
  // the wall has an arched doorway on the left; x moves with the group
  const sh = new THREE.Shape(); sh.moveTo(-12, -.2); sh.lineTo(26, -.2); sh.lineTo(26, 13); sh.lineTo(-12, 13); sh.closePath();
  const hole = new THREE.Path(), ax = -2.3, ar = 1.7, ah = 3.1; hole.moveTo(ax - ar, 0); hole.lineTo(ax + ar, 0); hole.lineTo(ax + ar, ah); hole.absarc(ax, ah, ar, 0, Math.PI, false); hole.lineTo(ax - ar, 0); sh.holes.push(hole);
  const left = new THREE.Group(); scene.add(left);
  const wall = new THREE.Mesh(new THREE.ShapeGeometry(sh, 40), wallMaterial(U)); wall.receiveShadow = true; left.add(wall);

  const stone = new THREE.MeshStandardMaterial({ color: 0xbf9f7c, roughness: .72, envMapIntensity: .7 });
  pattern(stone, 'column', `float a=fb3(vP*vec3(2.,.9,2.)); diffuseColor.rgb*=.8+.35*a; slH=fb3(vP*5.)*.4;`, { relief: .07 });
  // the arch: its border and inner face
  const inner = new THREE.Shape(); inner.moveTo(ax - ar - .22, 0); inner.lineTo(ax - ar, 0); inner.lineTo(ax - ar, ah); inner.absarc(ax, ah, ar, Math.PI, 0, true); inner.lineTo(ax + ar, 0); inner.lineTo(ax + ar + .22, 0); inner.lineTo(ax + ar + .22, ah); inner.absarc(ax, ah, ar + .22, 0, Math.PI, false); inner.closePath();
  // arch stone: joints between the blocks, and a shade that gets darker inwards
  const archStone = pattern(new THREE.MeshStandardMaterial({ color: 0xc4a584, roughness: .7, envMapIntensity: .6 }), 'arch-stone', `float a=fb3(vP*vec3(2.,1.4,2.)), b=fb3(vP*5.); vec2 q=vP.xy-vec2(-2.3,3.1); float sg=q.y>0.?atan(q.y,q.x)*4.1380285:vP.y*2.2580645+.5, cf=abs(fract(sg)-.5), id=floor(sg), jt=smoothstep(.5,.468,cf);
    diffuseColor.rgb*=(.78+.34*a)*(.92+.16*h12(vec2(id,3.)))*mix(.42,1.,jt); float deep=1.-smoothstep(.35,.75,abs(vNo.z)); diffuseColor.rgb*=mix(1.,mix(.34,.92,smoothstep(.05,1.05,vP.z)),deep)*mix(vec3(1.),vec3(1.02,.93,.86),deep); slH=b*.35-(1.-jt)*.5;`, { relief: .07 });
  const arch = new THREE.Mesh(new THREE.ExtrudeGeometry(inner, { depth: 1.1, bevelEnabled: true, bevelSize: .03, bevelThickness: .03, bevelSegments: 2, curveSegments: 40 }), archStone); arch.position.z = -.98; arch.castShadow = arch.receiveShadow = true; left.add(arch);
  // stepped mouldings, a keystone, and the heads and feet of the pillars make the arch look deep
  const moulding = (r0, r1, z0, depth, mat, f = .02) => { const s = new THREE.Shape(); s.moveTo(ax - r1, 0); s.lineTo(ax - r0, 0); s.lineTo(ax - r0, ah); s.absarc(ax, ah, r0, Math.PI, 0, true); s.lineTo(ax + r0, 0); s.lineTo(ax + r1, 0); s.lineTo(ax + r1, ah); s.absarc(ax, ah, r1, 0, Math.PI, false); s.closePath(); const m = new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: true, bevelSize: f, bevelThickness: f, bevelSegments: 3, curveSegments: 40 }), mat); m.position.z = z0; m.castShadow = m.receiveShadow = true; left.add(m); };
  moulding(ar + .20, ar + .29, .10, .13, stone, .035); moulding(ar - .02, ar + .055, .12, .055, stone, .022); moulding(ar - .13, ar + .02, -.86, .26, archStone, .02);
  { const q = [], block = (w, h, d, x, y, z) => { const g = new THREE.BoxGeometry(w, h, d).toNonIndexed(); g.translate(x, y, z); q.push(g); };
    for (const y of [-1, 1]) { const x = ax + y * (ar + .10); block(.40, .07, 1.26, x, ah - .03, -.36); block(.34, .06, 1.20, x, ah - .10, -.38); block(.30, .04, 1.16, x, ah - .18, -.39); block(.38, .34, 1.24, x, .17, -.37); block(.33, .07, 1.19, x, .375, -.38); }
    const k = new THREE.Shape(); k.moveTo(-.13, -.10); k.lineTo(.13, -.10); k.lineTo(.21, .44); k.lineTo(-.21, .44); k.closePath(); const kg = new THREE.ExtrudeGeometry(k, { depth: .22, bevelEnabled: true, bevelSize: .02, bevelThickness: .025, bevelSegments: 2 }); kg.translate(ax, ah + ar, .06); q.push(kg);
    const m = new THREE.Mesh(mergeGeometries(q), stone); m.castShadow = m.receiveShadow = true; left.add(m); }
  const cg = columnGeometry(.36, 9, Q.lite ? 80 : 160);
  const column = (x, z, k, parent) => { const u = new THREE.Mesh(cg, stone); u.position.set(x, 0, z); u.scale.set(k, 1, k); u.castShadow = u.receiveShadow = true; parent.add(u); return u; };
  const middle = column(.05, .55, 1, left); column(-4.7, .55, 1, left);
  const right = new THREE.Group(); scene.add(right); column(0, .55, 1, right); column(1.5, 1.2, 1.15, right);
  // sky behind the doorway
  const sky = new THREE.Mesh(new THREE.PlaneGeometry(14, 14), new THREE.ShaderMaterial({ fog: false, toneMapped: true,
    vertexShader: 'varying vec2 u; void main(){ u=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    // morning sky, two rows of mountains, the sea and the path of the sun on it
    fragmentShader: `${NOISE} varying vec2 u; void main(){ float G=.335, h=(u.y-G)/.42; vec2 S=vec2(.60,.415);
      vec3 c=mix(vec3(1.40,.74,.42),vec3(.52,.68,.84),smoothstep(0.,1.05,h)); float b=fb3(vec3(u*vec2(5.,15.),2.)), b2=fb3(vec3(u*vec2(11.,34.),6.)); c=mix(c,mix(vec3(1.45,.92,.66),vec3(.92,.82,.78),smoothstep(.1,.9,h)),smoothstep(.42,.70,b*.75+b2*.3)*.75);
      vec2 q=(u-S)*vec2(1.,1.15); float r2=dot(q,q); c+=vec3(1.5,.85,.40)*exp(-r2*130.)*.75+vec3(1.6,1.3,.9)*smoothstep(.00042,.00030,r2);
      float t1=G+.052*fb3(vec3(u.x*7.,1.,1.))+.022*abs(n3(vec3(u.x*26.,1.,5.))-.5)+.012, t2=G+.040*fb3(vec3(u.x*9.+4.,3.,2.))+.012*n3(vec3(u.x*55.,2.,5.))-.004;
      c=mix(c,vec3(.82,.58,.46)+vec3(.35,.18,.08)*exp(-r2*60.),smoothstep(t1+.002,t1-.002,u.y)*.80); c=mix(c,vec3(.38,.33,.33),smoothstep(t2+.002,t2-.002,u.y)*.82);
      float w=G-u.y; if(w>0.){ float y1=pow(w,.75)*90., wv=n3(vec3(u.x*38.,y1*2.2,1.))*.6+n3(vec3(u.x*90.,y1*5.,4.))*.4; vec3 d=mix(vec3(.88,.58,.46),vec3(.22,.35,.42),smoothstep(0.,.10,w)); d*=.78+.44*wv; d+=vec3(1.5,.95,.55)*exp(-pow((u.x-S.x)/(.012+w*.20),2.))*smoothstep(.50,.78,wv)*.95; c=mix(c,d,smoothstep(0.,.002,w)); }
      gl_FragColor=vec4(c*1.12,1.); }` }));
  sky.position.set(-3, 4, -5); left.add(sky);
  // skirting board
  const skirting = new THREE.Mesh(new THREE.BoxGeometry(26, .3, .12), stone); skirting.position.set(12.5, .15, .06); skirting.receiveShadow = true; left.add(skirting);

  // the floor and its reflection
  const rt = new THREE.WebGLRenderTarget(16, 16, { type: THREE.HalfFloatType, generateMipmaps: false }), size = Q.lite ? .4 : .6;
  const FU = { tMirror: { value: rt.texture }, uMirror: { value: new THREE.Matrix4() }, uTrail: { value: new THREE.Vector4(0, 0, 2, 0) } };
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(60, 40), floorMaterial(FU)); floor.rotation.x = -Math.PI / 2; floor.position.set(0, 0, 14); floor.receiveShadow = true; scene.add(floor);
  const mc = new THREE.PerspectiveCamera(), d = V3(), pn = new THREE.Plane(), v4 = new THREE.Vector4(), qv = new THREE.Vector4();
  function drawMirror(renderer, camera, hidden) {
    camera.updateMatrixWorld(); mc.position.copy(camera.position); mc.position.y *= -1; camera.getWorldDirection(d); d.y *= -1; mc.up.set(0, 1, 0); mc.lookAt(d.add(mc.position)); mc.updateMatrixWorld();
    mc.projectionMatrix.copy(camera.projectionMatrix); FU.uMirror.value.set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1).multiply(mc.projectionMatrix).multiply(mc.matrixWorldInverse);
    pn.setFromNormalAndCoplanarPoint(d.set(0, 1, 0), V3(0, 0, 0)).applyMatrix4(mc.matrixWorldInverse); v4.set(pn.normal.x, pn.normal.y, pn.normal.z, pn.constant); const e = mc.projectionMatrix.elements;   // cut away everything below the floor
    qv.set((Math.sign(v4.x) + e[8]) / e[0], (Math.sign(v4.y) + e[9]) / e[5], -1, (1 + e[10]) / e[14]); v4.multiplyScalar(2 / v4.dot(qv)); e[2] = v4.x; e[6] = v4.y; e[10] = v4.z + 1; e[14] = v4.w; mc.projectionMatrixInverse.copy(mc.projectionMatrix).invert();
    const seen = hidden.map((o) => o.visible); floor.visible = false; hidden.forEach((o) => { o.visible = false; });
    renderer.setRenderTarget(rt); renderer.clear(); renderer.render(scene, mc); renderer.setRenderTarget(null);
    floor.visible = true; hidden.forEach((o, i) => { o.visible = seen[i]; });
  }
  return { U, FU, middle, left, right, drawMirror, resize: (W, H) => rt.setSize(Math.max(64, Math.round(W * size)), Math.max(64, Math.round(H * size))) };
}
