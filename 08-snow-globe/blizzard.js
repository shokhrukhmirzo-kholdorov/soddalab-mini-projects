// The dive through the glass: a growing ring of glass -> a snowy corridor in dusk colors with warm lights rushing past -> the street opens in the middle
import * as THREE from 'three';
export function blizzard() {
  const u = { uG: { value: 0 }, uT: { value: 0 }, uN: { value: .56 } };
  const m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, depthTest: false, uniforms: u, vertexShader: 'varying vec2 vU; void main(){ vU=position.xy; gl_Position=vec4(position.xy,0.,1.); }',
    fragmentShader: `varying vec2 vU; uniform float uG,uT,uN; float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);} float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);} float fb(vec2 p){return n(p)*.5+n(p*2.1+3.)*.27+n(p*4.4+7.)*.15+n(p*9.)*.08;}
      // long streaks of snow coming from far away
      float snow(float a,float r,float k,float v,float s){ float A=a/6.2831853*k, i=floor(A), x=(fract(A)-.5)/k*6.2831853*r; float z=log(r+.02)*1.1-uT*v+h(vec2(i,s))*7.; float j=floor(z), f=fract(z), e=h(vec2(i,j+s*13.)); return step(.62,e)*smoothstep(.0,.12,f)*smoothstep(.55,.12,f)*smoothstep(.0035+.006*r,.0,abs(x+(e-.8)*.3*r*6.28/k)); }
      void main(){ vec2 p=vec2(vU.x*uN,vU.y)/max(1.,uN*.75); float r=length(p)+1e-3, a=atan(p.y,p.x)+3.14159265;
        float R=pow(smoothstep(11.25,12.45,uG),1.7)*2.6, inner=smoothstep(R+.02,R-.04-.10*R,r)*step(.001,R); // inside the ring
        float openUp=smoothstep(12.72,14.05,uG), hole=smoothstep(openUp*2.7-.65,openUp*2.7+.25,r+.22*(fb(p*3.+uT)-.5)); // the street opens from the middle
        vec2 q=vec2(cos(a+uT*.25),sin(a+uT*.25)); float z=log(r+.05); float f=fb(q*2.4+vec2(z*1.3-uT*2.4,-z+uT*2.));
        vec3 c=mix(vec3(.024,.062,.135),vec3(.125,.185,.35),f*f*1.5); c+=vec3(.60,.30,.30)*exp(-r*r*7.)*.55; c*=1.-.35*smoothstep(.5,1.3,r);
        float lampAt=0.; for(int i=0;i<16;i++){ float k=float(i); vec2 hh=vec2(h(vec2(k,1.)),h(vec2(k,2.))); float w=fract(hh.y+uT*.42), d=1.02-w; float an=mix(3.35,6.07,hh.x)+step(.7,hh.y)*3.1; vec2 o=vec2(cos(an),sin(an)*.75)*(.05+.05*hh.y)/d; float s=.0065/d; float D=length(p-o); lampAt+=(smoothstep(s,s*.7,D)*.8+exp(-D*D/(s*s*7.))*.55)*smoothstep(0.,.2,w)*smoothstep(1.,.86,w); }
        float qr=snow(a,r,90.,1.7,1.)+snow(a,r,46.,2.5,2.)*1.2+snow(a,r,150.,1.2,3.)*.7;
        float vis=inner*hole, al=vis*.93; vec3 bright=(vec3(1.7,.72,.22)*lampAt+vec3(.75,.86,1.)*qr*.9)*inner*smoothstep(14.35,13.3,uG);
        // thickness of the glass: two bright edges with split colors between them
        float ew=.012+.05*R, d1=(r-R)/ew; vec3 halo=vec3(exp(-pow(d1-.25,2.)*5.),exp(-d1*d1*5.),exp(-pow(d1+.25,2.)*5.))*vec3(1.,.85,.75)+vec3(.35,.8,.95)*exp(-pow(d1+2.2,2.)*2.)*.6; halo*=smoothstep(0.,.05,R)*(.55+.45*sin(a*2.+1.)*sin(a*3.));
        float qa=exp(-pow(d1+1.1,2.)*1.2)*.5*step(.01,R); al=max(al,qa); vec3 count=c*al+bright+halo*.9; float L=max(al,max(max(bright.r,bright.g),max(halo.r,halo.g)*.6)); gl_FragColor=vec4(count,clamp(L,0.,.95)); }`,
    blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor }));
  m.frustumCulled = false; m.renderOrder = 90; return { mesh: m, u };
}
