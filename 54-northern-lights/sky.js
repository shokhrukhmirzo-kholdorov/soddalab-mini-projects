// The sky dome: stars, aurora, snowy mountains and the dawn in the valley
import * as THREE from 'three';
import { FAST_NOISE } from './noise.js';
import { RANGE } from './mountains.js';

export function buildSky({ mountains, aurora }) {
  const U = {
    uAurora: { value: aurora.rt.texture }, uTA: { value: mountains.a }, uTB: { value: mountains.b }, uHX: { value: .3 }, uHY: { value: .56 }, uK: { value: new THREE.Vector2(1, 1) },
    uDawn: { value: 0 }, uStars: { value: 1 }, uForm: { value: new THREE.Vector4(0, .18, .24, 0) }, uA: { value: new THREE.Vector4() }, uMeteor: { value: new THREE.Vector4(0, 0, 0, 0) },
  };
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, uniforms: U,
    vertexShader: 'varying vec3 vD; void main(){ vD=position; vec4 p=projectionMatrix*vec4(mat3(viewMatrix)*position,1.); gl_Position=p.xyww; }',
    fragmentShader: FAST_NOISE + /* glsl */`
      varying vec3 vD; uniform sampler2D uAurora,uTA,uTB; uniform float uHX,uHY,uDawn,uStars; uniform vec2 uK; uniform vec4 uA,uMeteor,uForm;
      vec3 star(vec2 p,float density,float o){ vec2 q=p*density, i=floor(q), f=fract(q); float a=h12(i+o); if(a<.55) return vec3(0.); vec2 c=vec2(h12(i+o+3.1),h12(i+o+7.7))*.7+.15; float d=length(f-c), b=pow((a-.55)/.45,9.);
        float twinkle=.75+.25*sin(6.2831*h12(i+1.7)+(h12(i+5.)<.5?uA.y:uA.z)*(h12(i+9.)<.5?1.:2.)); vec3 r=mix(vec3(.65,.8,1.),vec3(1.,.86,.7),h12(i+2.2));
        return r*twinkle*(b*2.6+.03)*smoothstep(.07+.09*b,.0,d); }
      void main(){ if(-vD.z<.02){ gl_FragColor=vec4(.004,.010,.026,1.); return; }
        vec2 P=vD.xy/-vD.z; float Y=max(P.y,0.);
        vec2 au=vec2(P.x/uHX*.5+.5,Y/uHY); vec3 A=texture2D(uAurora,au).rgb, G=textureLod(uAurora,clamp(au,.02,.98),5.).rgb*.55+textureLod(uAurora,clamp(au,.05,.95),6.6).rgb*.6;
        { float mx=max(A.r,max(A.g,A.b)); A*=1./(1.+.62*mx); vec2 fq=(P-uForm.xy)/vec2(uForm.z,.135); fq*=fq; A*=1.-uForm.w*.84*exp(-dot(fq,fq)); }
        vec3 G0=textureLod(uAurora,vec2(clamp(au.x,.1,.9),.35),6.).rgb;
        vec3 sky=mix(vec3(.012,.034,.082),vec3(.0035,.008,.030),smoothstep(0.,.42,Y));
        sky+=vec3(.010,.05,.07)*exp(-Y*9.);
        float dim=1.-smoothstep(.2,1.4,dot(A,vec3(.4)));
        sky+=(star(P,110.,0.)+star(P*1.03+4.,62.,11.)*1.5+star(P+9.,200.,23.)*.5)*dim*uStars*(1.-uDawn*.75)*smoothstep(.02,.16,Y);
        { vec2 h=P-uMeteor.xy, y=normalize(vec2(-.78,-.62)); float l0=dot(h,-y), l=max(l0,0.), k=abs(dot(h,vec2(-y.y,y.x))); sky+=vec3(.8,.95,1.)*uMeteor.z*3.*smoothstep(0.,.004,l0)*exp(-l*22.)*exp(-k*k*1.6e6*(.3+l*4.)); }
        sky+=A*(1.-uDawn*.30)+G*.10*(1.-uForm.w*.4);
        float r=length((P-vec2(.012,.012))*vec2(1.,1.5));
        vec3 dawn=uDawn*(vec3(1.,.34,.06)*exp(-r*11.)*1.05+vec3(1.,.58,.16)*exp(-r*34.)*1.9+vec3(.65,.22,.20)*exp(-Y*15.)*exp(-abs(P.x)*3.)*.26);
        sky+=dawn; sky+=vec3(1.,.86,.55)*uDawn*5.*smoothstep(.0068,.0045,length(P-vec2(.012,.012+.018*uDawn)));
        vec2 tu=vec2(P.x/uK.x*.5+.5,(P.y-(${RANGE.y0.toFixed(3)}))/${(RANGE.y1 - RANGE.y0).toFixed(3)}); vec4 a=texture2D(uTA,tu), b=texture2D(uTB,tu); if(tu.y>1.) a.a=0.;
        vec3 green=G0*vec3(.35,1.,.75)+vec3(.0,.10,.07);
        vec3 t=a.r*mix(vec3(.27,.47,.98)*.95,vec3(.20,.36,.80)*(.45+.62*a.r),smoothstep(.5,.9,uK.x))+a.g*(vec3(.022,.050,.135)+green*.10)+a.b*G0*vec3(.8,.45,1.)*.16;
        t+=b.g*vec3(1.,.46,.16)*uDawn*.10*exp(-abs(P.x)*6.); t*=1.-.62*uDawn*exp(-abs(P.x)*4.5);
        vec3 haze=(vec3(.016,.052,.098)+G*.10)*(1.-.72*uDawn)+dawn*.035; t=mix(t,haze,clamp(b.r*.82+b.b*.22,0.,.94));
        sky=mix(sky,t,clamp(a.a,0.,1.)); { vec2 z=abs(P-vec2(.012,.012+.018*uDawn)); sky+=vec3(1.,.70,.28)*uDawn*(exp(-z.y*900.)*exp(-z.x*38.)+exp(-z.x*900.)*exp(-z.y*50.)+exp(-dot(z,z)*4200.)*.5)*1.6; }
        sky+=(vec3(.02,.075,.095)+G0*.10+vec3(.8,.34,.10)*uDawn*exp(-abs(P.x)*9.)*.22)*exp(-Y*75.)*.9;
        gl_FragColor=vec4(dot(sky,sky)<1e4?sky:vec3(0.),1.); }` });
  const m = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 32), mat); m.frustumCulled = false; m.renderOrder = -10;
  return { m, U };
}
