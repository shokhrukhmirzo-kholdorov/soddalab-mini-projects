// The aurora: folded curtains are drawn into their own half-float texture; the sky and the ice read it
import * as THREE from 'three';
import { FAST_NOISE } from './noise.js';

export const CURTAINS = [
  // [x, y, height]; x: -1..1 across the screen, y: 0 horizon .. 1 top
  { kind: 0, power: 1.15, q: [[-1.75, .66, .62], [-1.15, .47, .62], [-.62, .50, .56], [-.08, .56, .50], [.26, .46, .40], [.10, .34, .30], [-.24, .25, .22], [-.10, .165, .13], [.10, .12, .09], [.04, .085, .06]] },
  { kind: 1, power: 1.3, q: [[1.8, .40, .70], [1.3, .42, .72], [.92, .50, .66], [.56, .50, .60], [.40, .38, .44], [.66, .28, .34], [.50, .20, .25], [.36, .155, .18], [.22, .11, .11], [.12, .07, .05]] },
  { kind: 2, power: .8, q: [[-1.6, .16, .40], [-1.15, .20, .38], [-.86, .27, .32], [-.62, .23, .26], [-.70, .165, .2], [-.46, .125, .15], [-.22, .13, .11], [-.10, .10, .08], [-.04, .075, .06], [0, .06, .04]] },
];

export function buildAurora({ Q }) {
  const steps = Q.lite ? 640 : 1200, layers = Q.lite ? 4 : 6;
  const base = new THREE.PlaneGeometry(1, 1, steps, 9), geo = new THREE.InstancedBufferGeometry();
  geo.index = base.index; geo.setAttribute('position', base.attributes.position);
  const lay = new Float32Array(layers); for (let i = 0; i < layers; i++) lay[i] = (i + .5) / layers - .5;
  geo.setAttribute('aL', new THREE.InstancedBufferAttribute(lay, 1)); geo.instanceCount = layers;
  const sc = new THREE.Scene(), cam = new THREE.OrthographicCamera(-1, 1, 1, 0, -1, 1), U = { uA: { value: new THREE.Vector4() }, uPower: { value: 1 }, uLean: { value: 1 } };
  for (const p of CURTAINS) {
    const mat = new THREE.ShaderMaterial({
      transparent: true, depthTest: false, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendEquation: THREE.AddEquation, side: THREE.DoubleSide,
      uniforms: { ...U, uQ: { value: p.q.map((a) => new THREE.Vector3(...a)) }, uKind: { value: p.kind }, uGain: { value: p.power / layers } },
      vertexShader: FAST_NOISE + /* glsl */`
        attribute float aL; uniform vec3 uQ[10]; uniform vec4 uA; uniform float uKind,uLean; varying vec3 vP; varying float vK, vEnds;
        vec3 curve(float s){ float f=clamp(s,0.,.9999)*7.; int i=int(f); f-=float(i); vec3 a=uQ[i],b=uQ[i+1],c=uQ[i+2],d=uQ[i+3];
          return .5*((2.*b)+(-a+c)*f+(2.*a-5.*b+4.*c-d)*f*f+(-a+3.*b-3.*c+d)*f*f*f); }
        vec3 at(float s){ vec3 p=curve(s); float h=p.z, o=uKind*2.1;
          p.x+=h*(.13*sin(s*17.+uA.x+o)+.055*sin(s*39.-uA.y+o*2.)+.01*sin(s*83.+uA.z+o));
          p.y+=h*(.10*sin(s*13.-uA.x+o*3.)+.05*sin(s*31.+uA.y)); return p; }
        void main(){ float s=position.x+.5, v=position.y+.5; vec3 p=at(s), q=at(s+.0012); vec2 tn=(q.xy-p.xy)/.0012;
          vK=clamp(length(vec2(tn.x,tn.y*1.4))/max(abs(tn.x),.12),1.,3.6);
          float h=p.z*(.72+.55*n3(vec3(s*9.,uA.w*.0+cos(uA.x)*.8,sin(uA.x)*.8)));
          float lean=(uKind<.5?.40:uKind<1.5?.52:.30)+.16*sin(s*8.+uKind*2.+uA.x);   // the rays lean: they bend a little towards the top
          p.x+=aL*p.z*.045+p.x*v*h*.16+uLean*lean*h*(v*.75+v*v*.45); p.y+=v*h*1.35-aL*p.z*.022;
          vP=vec3(s,v,aL); vEnds=smoothstep(0.,.06,s)*smoothstep(1.,.90,s);
          gl_Position=vec4(p.x,p.y*2.-1.,0.,1.); }`,
      fragmentShader: FAST_NOISE + /* glsl */`
        float kv(float x){ return x*x; }
        varying vec3 vP; varying float vK, vEnds; uniform vec4 uA; uniform float uKind,uGain,uPower;
        void main(){ float s=vP.x, v=vP.y, o=uKind*13.;
          vec2 c1=vec2(cos(uA.x),sin(uA.x)), c2=vec2(cos(uA.y),sin(uA.y));
          float sl=s+vP.z*.0012;
          float grid=fwidth(s); float r1=n3(vec3(sl*46.+o,c1*1.3)), r2=n3(vec3(sl*215.+o,c2*1.1)), r3=n3(vec3(sl*560.+o,c2.yx*1.4));
          r2=mix(r2,.5,smoothstep(.25,.8,grid*215.)); r3=mix(r3,.5,smoothstep(.25,.8,grid*560.));   // fine lines do not turn into a grid in the folds
          float ray=pow(smoothstep(.18,.85,r1),1.5)*.5+pow(smoothstep(.25,.85,r2),2.2)*1.0*(.35+.9*r1); ray=ray*(.25+1.2*smoothstep(.2,.8,r3))+.10*r3;
          float clump=.45+1.1*n3(vec3(s*7.+o,c1.yx*1.2+3.));
          float fall=mix(8.5,2.3,clamp(ray*1.1,0.,1.));
          float rays=smoothstep(0.,.055,v)*exp(-v*fall)*(1.-smoothstep(.72,1.,v));
          float foot=smoothstep(0.,.02,v)*exp(-kv(v-.032)*1500.);
          float g=(rays*(.07+2.3*ray)+foot*(.22+1.1*ray))*clump*vK*vEnds;
          vec3 green=vec3(.03,1.,.13), teal=vec3(.02,.62,.42), violet=vec3(.30,.07,1.), pink=vec3(.40,.05,1.);
          vec3 c;
          if(uKind<.5) c=mix(mix(green,teal,smoothstep(.10,.38,v)),violet,smoothstep(.26,.62,v)*.95);
          else if(uKind<1.5) c=mix(mix(pink,violet,smoothstep(.02,.22,v)),vec3(.20,.18,.95),smoothstep(.45,1.,v));
          else c=mix(teal,violet,smoothstep(.2,.7,v));
          c+=vec3(.4,.4,.2)*foot*.04*(uKind<.5?1.:.3);
          vec3 col=c*g*uGain*uPower*.95; gl_FragColor=vec4((col.g>=0.&&col.g<50.)?col:vec3(0.),1.); }` });
    const m = new THREE.Mesh(geo, mat); m.frustumCulled = false; sc.add(m);
  }
  const rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false, samples: Q.lite ? 2 : 4 });
  const prepare = (renderer) => { const e = renderer.getRenderTarget(); renderer.setRenderTarget(rt); const p = renderer.compileAsync(sc, cam); renderer.setRenderTarget(e); return p; };   // shaders are compiled ahead, in parallel
  return {
    rt, U, prepare,
    resize(aspect, hx = .72) { U.uLean.value = .72 / hx; const k = Q.lite ? .72 : 1; rt.setSize(...(aspect < 1 ? [640 * k | 0, 1024 * k | 0] : [1280 * k | 0, 720 * k | 0])); },
    draw(renderer) { const e = renderer.getRenderTarget(), a = renderer.autoClear; renderer.autoClear = true; const c = new THREE.Color(), al = renderer.getClearAlpha(); renderer.getClearColor(c); renderer.setClearColor(0, 1); renderer.setRenderTarget(rt); renderer.render(sc, cam); renderer.setRenderTarget(e); renderer.setClearColor(c, al); renderer.autoClear = a; },
  };
}
