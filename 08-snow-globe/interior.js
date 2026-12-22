// Inside the shop (in coordinates of the globe): walnut wall, shelves, warm lamps, wooden counter
import * as THREE from 'three';

export function interior() {
  const u = { uA: { value: 1 }, uK: { value: new THREE.Vector3() }, uL: { value: [[-1.55, 2.55, -1.6, .20], [1.6, 2.35, -1.2, .20], [-.55, 3.1, -3, .16], [.8, 3.0, -3.2, .15], [-2.6, 1.2, -3, .17], [2.65, .9, -3, .17], [-3.4, 2.6, -2.5, .2], [3.5, 2.4, -2.5, .2]].map((a) => new THREE.Vector4(...a)) } };
  const box = new THREE.Mesh(new THREE.BoxGeometry(10, 6.44, 7.1).translate(0, .78, -.45), new THREE.ShaderMaterial({ side: THREE.BackSide, transparent: true, depthWrite: false, fog: false, uniforms: u,
    vertexShader: 'varying vec3 vP,vN; void main(){ vP=position; vN=normal; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `varying vec3 vP,vN; uniform float uA; uniform vec3 uK; uniform vec4 uL[8];
      float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);} float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
      void main(){ vec3 c; if(vN.y<-.5){ float t=n(vec2(vP.x*1.3,vP.z*9.))*.6+n(vec2(vP.x*3.,vP.z*26.))*.4; float tx=fract(vP.z*1.1); c=vec3(.17,.075,.030)*(.45+.8*t)*(.5+.5*smoothstep(0.,.05,tx)); float r=length(vP.xz); c*=mix(.18,1.,smoothstep(1.55,2.7,r)); c+=vec3(.95,.45,.14)*.11*exp(-pow(r-2.5,2.)*1.6)*(.5+t); }
        else { vec2 p=vec2(abs(vN.x)>.5?vP.z:vP.x,vP.y); float t=n(vec2(p.x*9.,p.y*.8))*.6+n(vec2(p.x*30.,p.y*2.))*.4; c=vec3(.085,.036,.017)*(.5+.8*t)*(.6+.4*smoothstep(0.,.05,fract(p.x*1.6)));
          float y=(p.y+1.5)/1.55, j=floor(y), f=fract(y); vec2 q=vec2(p.x*3.2+j*1.7,f); float b=floor(q.x), hh=.22+.5*h(vec2(b,j)); float has=step(.22,h(vec2(b,j+9.))); float m=smoothstep(.02,.10,fract(q.x))*smoothstep(.98,.90,fract(q.x))*smoothstep(hh,hh-.05,f)*has*step(-1.6,p.y)*step(p.y,3.1); vec3 rg=mix(vec3(.23,.045,.03),mix(vec3(.05,.10,.075),vec3(.26,.15,.06),h(vec2(b,j+4.))),h(vec2(b,j+2.)));
          c=mix(c,rg*(.5+.7*f/hh)*.75,m*.9); c=mix(c,vec3(.17,.075,.03),smoothstep(.95,.965,f)*step(-1.6,p.y)); c+=vec3(.9,.42,.13)*.10*smoothstep(.35,.95,f); c*=.55+.45*smoothstep(-2.4,1.5,p.y); }
        vec3 d=normalize(vP-uK); for(int i=0;i<8;i++){ vec3 e=uL[i].xyz-uK; float s=dot(e,d); vec3 a=e-d*s; float r=length(a), R=uL[i].w; c+=vec3(1.,.56,.20)*(1.25*smoothstep(R,R*.78,r)*(.75+.35*smoothstep(R*.3,R,r))+.30*exp(-r*r/(R*R*9.))); float ip=smoothstep(.022,.010,abs(a.x))*step(0.,-a.y); c=mix(c,vec3(.02,.01,.006),ip*.6*step(R,-a.y)); }
        gl_FragColor=vec4(c,uA); }` }));
  box.renderOrder = -11; const group = new THREE.Group(); group.add(box);
  return { group, update(power, kam) { group.visible = power > .001; u.uA.value = power; group.worldToLocal(u.uK.value.copy(kam)); } };
}
