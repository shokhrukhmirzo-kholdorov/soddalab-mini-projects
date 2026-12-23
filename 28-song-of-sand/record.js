// The record: shine of the grooves (anisotropic), the sun label, brass rim and spindle
import * as THREE from 'three';
import { pattern } from '../shared/utils.js';

export const D2R = Math.PI / 180, NEEDLE_A = 53 * D2R, STATE_K = 7 * D2R;      // 1 second = a 7 degree arc
export const grooveRadius = (p) => 2.78 - .9 * p / 160;
export const brass = (color, r = .3, old = .5) => { const u = { uEs: { value: old } }; const m = pattern(new THREE.MeshStandardMaterial({ color, metalness: 1, roughness: r }), 'q74brass', `
  float a=fb3(vP*3.1), b=fb3(vP*13.), c=mix(.5,n3(vP*vec3(30.,120.,30.)),1.-smoothstep(.2,.7,fwidth(vP.y)*120.)), d=n3(vP*38.); float k=smoothstep(.36,.68,a*.6+b*.45)*uEs;
  diffuseColor.rgb*=mix(1.06,.80,k); diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.95,.90,.84),k); slR=1.+k*.7+(c-.5)*.10*uEs; slH=(d*.0009+b*.0007)*uEs;`, { uniforms: u, head: 'uniform float uEs;' }); return m; };

// the profile runs from the top to the edge, then down: the surface faces outwards
export const rotary = (q, n) => new THREE.LatheGeometry(q.map(([x, y]) => new THREE.Vector2(x, y)).reverse(), n);

export function buildDisk(Q) {
  const G = new THREE.Group(), U = { uSpin: { value: 0 }, uSpeed: { value: 0 }, uLit: { value: new THREE.Color(.92, .16, .035) }, uQ1: { value: new THREE.Vector3(0, .25, -1).normalize() }, uArc: { value: new THREE.Vector4(0, 0, 0, 0) }, uYr: { value: new THREE.Vector4() }, uIz: { value: new THREE.Vector4() }, uGlow: { value: 1 } };
  const profile = [[0, 0], [.2, 0], [.5, 0], [.8, 0], [.935, 0], [.95, -.006], [1.1, -.004], [1.38, -.004], [1.42, 0], [1.8, 0], [2.2, 0], [2.6, 0], [2.86, 0], [2.90, .008], [2.945, .020], [2.985, .014], [3.005, -.004], [3.0, -.03], [2.9, -.045]];
  const mat = pattern(new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: .5, envMapIntensity: .3, specularIntensity: .22 }), 'q74disk', `
    float r=length(vP.xz); vec2 R2=vP.xz/max(r,1e-4); float an=atan(vP.z,vP.x), as=an-uSpin; vec3 T=vec3(-R2.y,0.,R2.x);
    vec3 V=normalize(cameraPosition-vP); float D=length(cameraPosition-vP), fw=fwidth(r)*1.2;
    if(r<.945){                                                    // label: the setting sun
      vec2 q=vec2(cos(as),sin(as))*r; float paper=n3(vec3(q*70.,1.)), fibre=n3(vec3(q*vec2(24.,150.),3.)), h=.5+.5*sin(r*150.); float a=1.-smoothstep(.25,.6,fw*150./6.28);
      vec3 c=uLit*(.80+.30*smoothstep(.95,.1,r)); c*=.90+.12*paper+.10*fibre; c*=1.-.16*pow(h,6.)*a; float nr=abs(fract(as*36./6.28318)-.5)*2.;
      c=mix(c,c*vec3(1.22,1.75,2.1),smoothstep(.55,.42,abs(r-.70)/.055)*smoothstep(.34,.22,nr)*.75); c*=1.-.45*smoothstep(.012,.004,abs(r-.62)); c*=smoothstep(.055,.075,r)*.7+.3; c*=1.-.6*smoothstep(.925,.945,r);
      diffuseColor.rgb=c; slR=1.5; slH=paper*.0012;
    } else {
      float eg=smoothstep(1.40,1.43,r)*smoothstep(2.885,2.87,r);
      float a1=1.-smoothstep(.3,1.,fw*95.), a2=1.-smoothstep(.3,1.,fw*260.);
      float g=mix(.5,n3(vec3(r*46.,2.,0.)),1.)*.45+mix(.5,n3(vec3(r*118.,5.,0.)),a1)*.35+mix(.5,n3(vec3(r*330.,8.,0.)),a2)*.30;
      float path=0.; path=max(path,smoothstep(.013,.006,abs(r-2.47))); path=max(path,smoothstep(.013,.006,abs(r-2.13))); path=max(path,smoothstep(.013,.006,abs(r-1.83))); path=max(path,smoothstep(.013,.006,abs(r-1.60)));
      float trail=n3(vec3(r*30.,cos(as)*3.,sin(as)*3.))*.6+n3(vec3(r*90.,cos(as)*8.,sin(as)*8.))*.4; float tm=mix(trail,.5,uSpeed*.75);
      diffuseColor.rgb=vec3(.0065,.0055,.0062)*(.6+g); slR=mix(.62,mix(.95,.5,path),eg)+.25*(g-.5);
      float strength=mix(.35,(.35+1.25*g)*(.55+.9*tm),eg)*(1.-.75*path);
      vec3 s=vec3(0.);                                             // the groove walls spread light in the radial plane
      #define RAY_OF(Lx,tint,n) { vec3 H=normalize(normalize(Lx)+V); float th=dot(H,T); float el=abs(dot(H,vec3(R2.x,0.,R2.y))); s+=tint*exp(-th*th*n)*exp(-el*el*3.2); }
      RAY_OF(uQ1,vec3(.40,.155,.062),1500.)
      RAY_OF(vec3(-uQ1.x*.5+.25,.55,-uQ1.z*.8),vec3(.27,.115,.06),900.)
      RAY_OF(vec3(-.95,.42,.12),vec3(.20,.085,.065),420.)
      RAY_OF(vec3(.95,.40,.34),vec3(.46,.18,.11),150.)
      RAY_OF(vec3(.2,1.,.1),vec3(.034,.015,.020),16.)
      totalEmissiveRadiance+=s*strength*uGlow;
      // golden groove: from A to B, then on to the needle
      float sp=mod(uArc.x-an,6.28318), sp2=mod(uIz.x-an,6.28318); vec3 gold=vec3(0.); float yq=smoothstep(8.,2.,D);
      if(uArc.z>0.){ float f=sp/max(uArc.y,1e-3); if(f>1.) f=sp>uArc.y+(6.28318-uArc.y)*.5?0.:1.; float ro=mix(uYr.x,uYr.y,f), d=abs(r-ro), k=smoothstep(uArc.z+.02,uArc.z-.02,f); vec2 pp=ro*vec2(cos(uArc.x-f*uArc.y),sin(uArc.x-f*uArc.y)); d=max(d,length(vP.xz-pp)*.999);
        gold+=k*(vec3(1.,.33,.045)*(.34*exp(-d*9.)+.07*exp(-d*2.6))*(.35+1.3*g)+vec3(2.2,.95,.20)*uArc.w*smoothstep(.034,.012,d)); }
      if(uIz.z>0.){ float f=sp2/max(uIz.y,1e-3); if(f>1.) f=sp2>uIz.y+(6.28318-uIz.y)*.5?0.:1.; float ro=mix(uYr.y,uYr.z,f), d=abs(r-ro); vec2 pp=ro*vec2(cos(uIz.x-f*uIz.y),sin(uIz.x-f*uIz.y)); d=max(d,length(vP.xz-pp)*.999); float k=smoothstep(uIz.z+.02,uIz.z-.03,f);
        gold+=k*(vec3(1.,.30,.04)*(.40*exp(-d*8.)+.09*exp(-d*2.2))*(.35+1.3*g)+vec3(2.6,1.05,.20)*smoothstep(.030,.010,d)+vec3(1.3,.42,.06)*smoothstep(.016,.006,abs(d-.055))*.5); }
      totalEmissiveRadiance+=gold*(1.-.5*path);
    }`, { uniforms: U, head: 'uniform float uSpin,uSpeed,uGlow; uniform vec3 uLit,uQ1; uniform vec4 uArc,uYr,uIz;' });
  const disk = new THREE.Mesh(rotary(profile, Q.low ? 120 : 200), mat); disk.receiveShadow = true; G.add(disk);
  const side = [[2.86, -.045], [3.06, -.05], [3.105, -.062], [3.125, -.085], [3.13, -.12], [3.13, -.25], [3.115, -.285], [3.05, -.305], [2.9, -.36]];
  const gm = brass(0xc9a55e, .27, .35), rim = new THREE.Mesh(rotary(side, Q.low ? 120 : 200), gm); rim.castShadow = rim.receiveShadow = true; G.add(rim);
  const spindle = new THREE.Mesh(rotary([[0, .245], [.022, .243], [.042, .232], [.056, .212], [.062, .19], [.062, .035], [.07, .02], [.095, .012], [.098, 0]], 28), brass(0xc79b58, .22, .2)); spindle.castShadow = true; G.add(spindle);
  return Object.assign(G, { U });
}
