// Two main materials: lacquer for the body and one for all other parts. The differences are in the vertex attributes, so there are few shaders.
import * as THREE from 'three';
import { NOISE } from '../shared/utils.js';
import { G_OLD, G_R } from './shape.js';

export function materials() {
  const U = {
    uCoat: { value: 1 },        // the height the liquid silver has covered (0 nothing .. 1 everything)
    uHeadlight: { value: 1 }, uStop: { value: 1 },
    uLine: { value: -9 },      // the light that runs along the shoulder line (x)
    uLinePower: { value: 0 }, uGlow: { value: 1 }, uClock: { value: 0 },
    uClipX: { value: 9 },        // when the camera comes from the tunnel, the back of the body is cut away from this x
    uPierce: { value: 0 },       // the inside of a cylinder is cut out so that the body does not block the corridor in the wheel
    uTunnel: { value: 0 },        // the calipers are brighter inside the tunnel
    uInside: { value: 0 },        // cabin lights
  };
  const V1 = '#include <common>\nattribute vec4 aM; varying vec4 vM; varying vec3 vL, vNL;';
  const V2 = '#include <begin_vertex>\nvM=aM; vL=position; vNL=normal;';
  const HEAD = `#include <common>\nvarying vec4 vM; varying vec3 vL, vNL; uniform float uCoat,uHeadlight,uStop,uLine,uLinePower,uGlow,uClock,uClipX,uPierce,uInside,uChosenK,uTunnel; ${NOISE}`;
  const connect = (m, title, k) => {
    const chosen = m.userData.chosen = { value: 0 };   // glow of the selected layer: every material has its own
    m.onBeforeCompile = (sh) => {
      Object.assign(sh.uniforms, U, { uChosenK: chosen });
      sh.vertexShader = sh.vertexShader.replace('#include <common>', V1).replace('#include <begin_vertex>', V2);
      let f = sh.fragmentShader.replace('#include <common>', HEAD);
      for (const [q, code] of Object.entries(k)) f = f.replace(`#include <${q}>`, `#include <${q}>\n${code}`);
      sh.fragmentShader = f;
    };
    m.customProgramCacheKey = () => 'gl-' + title; return m;
  };
  const CUT = `if(vL.x>uClipX||uPierce>.5&&length(vL.xy-vec2(${G_OLD},${G_R}))<.362) discard;`;

  // body: liquid silver rises over a matte black base
  const makeLacquer = () => connect(new THREE.MeshPhysicalMaterial({ color: 0xffffff, metalness: 1, roughness: .3, clearcoat: 1, clearcoatRoughness: .03, side: THREE.DoubleSide }), 'lacquer', {
    clipping_planes_fragment: CUT,
    color_fragment: `
      float kind=vM.z, old=gl_FrontFacing?1.:0.;
      float wave=n3(vec3(vL.xz*2.4,uClock*.35))*.6+n3(vec3(vL.xz*6.5,uClock*.6))*.25, levelSurface=uCoat*2.05-.35+(wave-.42)*.42*smoothstep(1.,.75,uCoat);
      float qd=levelSurface-vL.y, coat=smoothstep(0.,.012,qd), lab=exp(-max(qd,0.)*16.)*coat*step(uCoat,.995);
      float bo=step(kind,.5);
      vec3 silver=vec3(.56,.575,.595); diffuseColor.rgb=mix(vec3(.012),silver,coat*bo);
      if(kind>3.5){ // front grille: horizontal slats
        float s=fract(vL.y/.0275), w=fwidth(vL.y/.0275)*1.2, q=smoothstep(.0,w+.02,s)*smoothstep(.42+w,.42,s); diffuseColor.rgb=mix(vec3(.0015),vec3(.16,.165,.175)*(.4+.6*coat),q); }
      else if(kind>.5) diffuseColor.rgb=vec3(.010);
      if(old<.5) diffuseColor.rgb=vec3(.085,.080,.076); diffuseColor.rgb*=mix(.10,1.,vM.w);   // the inside of a gap is dark`,
    roughnessmap_fragment: `
      roughnessFactor=mix(.42,mix(.215,.05,lab),coat); if(kind>.5) roughnessFactor=.24; if(kind>3.5) roughnessFactor=.35; if(old<.5) roughnessFactor=.48; roughnessFactor=mix(.6,roughnessFactor,vM.w);`,
    metalnessmap_fragment: 'metalnessFactor=bo>.5?mix(.2,.96,coat):.3; if(kind>3.5) metalnessFactor=.8; if(old<.5) metalnessFactor=.45;',
    normal_fragment_maps: `
      if(bo>.5&&old>.5){ vec3 zr=floor(vL*560.); float uz=length(vViewPosition); normal=normalize(normal+(vec3(h13(zr),h13(zr+7.),h13(zr+13.))-.5)*.007*smoothstep(6.,1.5,uz)*coat);
        if(lab>.01){ float a=n3(vL*vec3(9.,14.,9.)+uClock*.5)-.5, b=n3(vL*vec3(9.,14.,9.)+9.-uClock*.4)-.5; normal=normalize(normal+vec3(a,b+.35,a-b)*lab*1.1); } }`,
    emissivemap_fragment: `
      { vec3 vv=normalize(vViewPosition); float ch=1.-abs(dot(normal,vv)); vec3 nw=inverseTransformDirection(normal,viewMatrix);
        // a white outline along the shoulder and the roof in the dark, brightest at the head of the running light
        float d=vL.x-uLine, trail=smoothstep(.06,-.02,d)*(.30+.70*exp(d*1.6)), head=exp(-d*d*9.);
        float outline=pow(ch,5.)*smoothstep(.05,.6,nw.y)*smoothstep(.55,.70,vL.y); totalEmissiveRadiance+=vec3(.92,.96,1.)*outline*(trail*2.6+head*4.)*uLinePower*old;
        totalEmissiveRadiance+=vec3(.92,.96,1.)*head*smoothstep(.62,.9,vL.y)*max(nw.y,0.)*.10*uLinePower*old;
        totalEmissiveRadiance+=vec3(1.,.42,.08)*uChosenK*pow(ch,4.)*.22*old*bo;
        if(kind>1.5&&kind<2.5&&old>.5){ // headlight: a long line above, lens cells below
          float m=.612+.112*smoothstep(-2.2,-1.58,vL.x), v=(vL.y-m)/.029, w=fwidth(v)*.8, s=(vL.x+2.25)*.75+(.94-abs(vL.z));
          float a=1.-smoothstep(.16-w,.16+w,abs(v-.50)), b=(1.-smoothstep(.07-w,.07+w,abs(v+.62)))*smoothstep(.02,.06,s), u=fract(s/.085)-.5;
          float li=1.-smoothstep(.40,.52,max(abs(u*2.3),abs((v+.10)*2.6)));
          totalEmissiveRadiance+=(vec3(4.6,5.2,6.)*a+vec3(1.4,1.7,2.1)*b+vec3(.8,1.,1.3)*li*(.25+2.6*u*u))*uHeadlight; }
        if(kind>2.5&&kind<3.5) totalEmissiveRadiance+=vec3(3.4,.10,.05)*uStop*old*vM.w*(.35+.65*smoothstep(.46,.2,abs(fract(vL.z*22.)-.5))); }`,
    lights_physical_fragment: 'material.clearcoat*=old*mix(.55,1.,coat)*vM.w; material.specularColor*=mix(.6,1.,coat);',
  });
  const lacquer = makeLacquer(), tiny = makeLacquer();   // the tiny car: the same shader with brighter reflections

  const pane = connect(new THREE.MeshStandardMaterial({ color: 0x090b0d, metalness: 0, roughness: .03, transparent: true, opacity: .70, side: THREE.DoubleSide, depthWrite: false }), 'pane', {
    clipping_planes_fragment: CUT,
    color_fragment: 'float ch=1.-abs(dot(normalize(vNormal),normalize(vViewPosition))); float ko=gl_FrontFacing?mix(.93,.68,uGlow):.10; diffuseColor.a=mix(ko,gl_FrontFacing?.96:.22,pow(ch,4.));   // clear when seen from inside',
    emissivemap_fragment: '{ float d=vL.x-uLine; totalEmissiveRadiance+=vec3(.92,.96,1.)*pow(ch,6.)*(exp(-d*d*8.)*2.+smoothstep(.06,-.02,d)*.5)*uLinePower*smoothstep(.9,1.2,vL.y); }',
  });

  // parts: leather, rubber, polished metal, light, brake disc, screen, carpet
  const PART = {
    clipping_planes_fragment: '',
    color_fragment: `
      float kind=floor(vM.z+.5), hh=0., nr=0.;
      if(kind>.5&&kind<1.5){ float a=n3(vL*210.), b=n3(vL*95.+4.); hh=(a*.8+b*.2)*.0007; diffuseColor.rgb*=.90+.16*fb3(vL*7.)+.08*a; }
      else if(kind>1.5&&kind<2.5){ float rr=length(vL.xy), an=atan(vL.y,vL.x), pr=step(.377,rr), trail=smoothstep(.10,.03,abs(fract(an*13.+abs(vL.z)*16.)-.5))*pr;
        diffuseColor.rgb*=1.-.75*trail; float yz=smoothstep(.004,.0,abs(rr-.356))+smoothstep(.003,.0,abs(rr-.340))+smoothstep(.002,.0,abs(rr-.366)); diffuseColor.rgb+=vec3(.022)*yz; }
      else if(kind>4.5&&kind<5.5){ float rr=length(vL.xy), an=atan(vL.y,vL.x)/6.2832; float te=0.; for(int i=0;i<3;i++){ float q=.168+float(i)*.024, k=fract(an*30.+float(i)*.33)-.5; vec2 d=vec2(k/30.*6.2832*rr,rr-q); te=max(te,smoothstep(.0052,.0038,length(d))); }
        diffuseColor.rgb*=1.-.93*te; }
      else if(kind>6.5&&kind<7.5) diffuseColor.rgb*=.55+.9*h13(floor(vL*520.));
      diffuseColor.rgb*=mix(1.,vM.w,.75);`,
    roughnessmap_fragment: `
      roughnessFactor=vM.x; if(kind>.5&&kind<1.5) roughnessFactor+=.16*(n3(vL*180.)-.5);
      if(kind>2.5&&kind<3.5) roughnessFactor+=.10*(n3(vec3(length(vL.xy+vec2(.02,0.))*700.,atan(vL.y,vL.x)*2.,vL.z*300.))-.5);
      if(kind>4.5&&kind<5.5) roughnessFactor+=.10*sin(length(vL.xy)*1500.);`,
    metalnessmap_fragment: 'metalnessFactor=vM.y;',
    normal_fragment_maps: `
      if(hh>0.){ vec3 vp=-vViewPosition, dx=dFdx(vp), dy=dFdy(vp), r1=cross(dy,normal), r2=cross(normal,dx); float dt=dot(dx,r1); vec3 g=sign(dt)*(dFdx(hh)*r1+dFdy(hh)*r2); normal=normalize(abs(dt)*normal-g*smoothstep(3.5,.8,length(vViewPosition))); }`,
    emissivemap_fragment: `
      if(kind>3.5&&kind<4.5) totalEmissiveRadiance+=vColor.rgb*vM.x*6.*mix(.25,1.,uInside);
      if(kind>5.5&&kind<6.5){ // instrument screen: two arcs with speed lines in the middle
        vec2 p=vec2(vL.z,vL.y); float e=0.; for(int i=0;i<2;i++){ vec2 q=p-vec2(i==0?.072:-.072,0.); float r=length(q), a=atan(q.x,q.y); float spread=step(abs(a),2.25); e+=smoothstep(.0016,.0,abs(r-.040))*spread*.8+smoothstep(.007,.005,abs(r-.033))*step(-a,-.6+2.*sin(uClock*.4+float(i)))*spread*.35+smoothstep(.0045,.003,abs(r-.047))*step(.55,fract(a*4.))*spread*.5; }
        e+=smoothstep(.0014,.0004,abs(fract(p.y*62.)-.5)/62.)*step(abs(p.x),.022)*step(abs(p.y),.026)*.45; totalEmissiveRadiance+=mix(vec3(1.,.52,.14),vec3(.85,.93,1.),smoothstep(-.02,.03,p.y))*e*1.3*uInside; }
      if(kind>.5&&kind<1.5) totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.,.90,.78)*uInside*(.15+.13*max(inverseTransformDirection(normal,viewMatrix).y,0.))*vM.w;
      if(kind>8.5&&kind<9.5) totalEmissiveRadiance+=diffuseColor.rgb*(.05+uTunnel*vM.w*(.03+.62*pow(max(dot(normalize(vNL),vec3(-.27,.53,.80)),0.),4.)+.22*pow(max(dot(normalize(vNL),vec3(-.62,-.62,.48)),0.),3.)));
      { float ch=1.-abs(dot(normal,normalize(vViewPosition))); totalEmissiveRadiance+=vec3(1.,.42,.08)*uChosenK*pow(ch,3.)*.30*step(kind,3.5); }`,
    lights_physical_fragment: '',
    aomap_fragment: 'reflectedLight.indirectDiffuse*=vM.w; reflectedLight.indirectSpecular*=mix(1.,vM.w,.8);',
  };
  const partBase = () => new THREE.MeshStandardMaterial({ color: 0xffffff, vertexColors: true, side: THREE.DoubleSide });
  const part = connect(partBase(), 'part', PART), leather = connect(partBase(), 'part', PART);
  const innermost = connect(partBase(), 'innermost', { ...PART, clipping_planes_fragment: CUT });   // lining of the roof: cut away together with the body
  return { U, lacquer, tiny, pane, part, leather, innermost };
}
