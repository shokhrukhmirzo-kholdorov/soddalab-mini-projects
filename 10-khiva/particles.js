// Particles: everything runs on the graphics card, the state depends only on uT
import * as THREE from 'three';
import { mulberry32, NOISE } from './utils.js';
import { KALTA, KHOJA, DOME, Z1, PLAN_W, PLAN_C } from './plan.js';

// kinds: 0 sparks of the trail, 1 sand rising from the plan lines, 2 grains of the buildings, 3 whirl around the minaret, 4 wind, 5 dust, 6 lamp glow, 7 glowing beads on the edges, 8 chimney smoke, 9 birds
export function buildParticles(U, { plan, N, geo, R, few }) {
  const r = mulberry32(4401), P = [], A = [], B = [], k = few ? .5 : 1;
  const q = (x, y, z, kind, a, b, c, t0 = 0, t1 = 0) => { P.push(x, y, z); A.push(kind, a, b, c); B.push(t0, t1); };
  for (let i = 0; i < 2600 * k; i++) q(0, 0, 0, 0, r(), r(), r(), -2.2 + r() * 7.2);
  const D = plan.image.data;
  for (let i = 0, n = 0; n < 9000 * k && i < 400000; i++) { const x = Math.floor(r() * N), y = Math.floor(r() * N); if (D[(y * N + x) * 4] > 26) continue; n++; q((x / N - .5) * PLAN_W + PLAN_C[0], 0, (y / N - .5) * PLAN_W + PLAN_C[1], 1, r(), r(), r(), r()); }
  const g = geo.attributes, V = g.position.count, p = g.position.array, u = g.aQ.array;
  for (let i = 0; i < 15000 * k; i++) { const v = Math.floor(r() * V), y = p[v * 3 + 1]; if (g.aK.array[v] === 9) continue; q(p[v * 3], y, p[v * 3 + 2], 2, r(), r(), r(), u[v * 3] + u[v * 3 + 1] * Math.min(.9, (y + .35) / (u[v * 3 + 2] + 2.7)), 0); }
  for (let i = 0; i < 22000 * k; i++) q(KALTA.x, 0, KALTA.z, 3, r(), r(), r());
  for (let i = 0; i < 1500 * k; i++) q(r(), r(), r(), 4, r(), r(), r());
  for (let i = 0; i < 230; i++) { const a = r() * 6.283, m = i < 46; q(m ? KALTA.x + Math.cos(a) * (KALTA.r + .8) : (r() - .5) * 32, .25, m ? KALTA.z + Math.sin(a) * (KALTA.r + .8) : -20 + r() * 31, 5, r(), r(), r(), m ? 7 + r() * 4 : 6 + r() * 6); }
  for (const c of R.lamps) q(c[0], c[1], c[2], 6, r(), r(), r());
  // beads on the edges: rings and upright lines that grow from the plan
  const bead = (x, y, z, H, t) => q(x + (r() - .5) * .05, y, z + (r() - .5) * .05, 7, r(), r(), r(), t + y / H * 1.1 + r() * .15);
  const tower = (x, z, r0, r1, H, rings, bars, t) => {
    const gap = few ? .32 : .17, rr = (y) => r0 + (r1 - r0) * y / H;
    for (const h of rings) { const y = h * H, n = Math.round(6.283 * rr(y) / gap); for (let i = 0; i < n; i++) { const a = i / n * 6.283; bead(x + Math.cos(a) * rr(y), y, z + Math.sin(a) * rr(y), H, t); } }
    for (let j = 0; j < bars; j++) for (let y = .1; y < H; y += gap * 1.15) { const a = (j + .5) / bars * 6.283; bead(x + Math.cos(a) * rr(y), y, z + Math.sin(a) * rr(y), H, t); }
  };
  for (const [x, z] of R.towers) tower(x, z, 1.08, .78, 3.2, [.06, .92, 1.], 7, 4.9 + (11 - z) * .03);
  for (const s of [-1, 1]) tower(s * 2.65, Z1 + .35, 1.1, .92, 3.7, [.06, .84, 1.], 7, 4.7);
  tower(KALTA.x, KALTA.z, KALTA.r + .05, KALTA.r * .72, KALTA.h * .86, [.02, .2, .45, .72, 1.], 14, 5); tower(KHOJA.x, KHOJA.z, KHOJA.r + .05, .62, KHOJA.h, [.01, .16, .34, .52, .7, .88, 1.], 7, 5.2);
  for (let j = 0; j < 10; j++) for (let i = 0; i < 26; i++) { const a = j / 10 * 6.283, e = i / 26 * 1.571, y = 2.2 + Math.sin(e) * DOME.r; bead(DOME.x + Math.cos(a) * Math.cos(e) * DOME.r, y, DOME.z + Math.sin(a) * Math.cos(e) * DOME.r, 4.5, 5.2); }
  for (let j = 1; j < R.wall.length; j++) { const [a, b] = R.wall[j - 1], [c, d] = R.wall[j], n = Math.round(Math.hypot(c - a, d - b) / (few ? .34 : .18)); for (let i = 0; i < n; i++) bead(a + (c - a) * i / n, 2.35, b + (d - b) * i / n, 2.35, 4.6 + (11 - b) * .03); for (let y = .2; y < 2.3; y += .2) bead(a, y, b, 2.35, 4.6 + (11 - b) * .03); }
  for (let i = 0; i < 130; i++) { const s = i / 130, z = Z1 + 1.05, a = s * 3.1416; if (i < 100) bead(i < 35 ? -1.8 : i < 65 ? -1.8 + (i - 35) * .12 : 1.8, i < 35 ? i * .107 : i < 65 ? 3.75 : (i - 65) * .107, z, 3.8, 4.6); bead(Math.cos(a) * .95, .4 + Math.max(0, Math.sin(a)) * 2.2, z, 3.8, 4.7); }
  R.houses.filter((u, i) => i % 6 === 0 && u.z > -14).slice(0, 14).forEach((u, i) => { for (let n = 0; n < 14; n++) q(u.x + u.w * .25, u.h + .3, u.z, 8, n / 14, r(), i / 14); });
  for (let i = 0; i < 26; i++) q(0, 0, 0, 9, r(), r(), r(), i < 15 ? 0 : 1);
  const G = new THREE.BufferGeometry(), f = (a, n) => new THREE.BufferAttribute(new Float32Array(a), n);
  G.setAttribute('position', f(P, 3)); G.setAttribute('aA', f(A, 4)); G.setAttribute('aB', f(B, 2));
  const m = new THREE.ShaderMaterial({
    uniforms: { ...U, uPx: { value: 900 }, uCam: { value: new THREE.Vector3() } }, transparent: true, depthWrite: false,
    blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
    vertexShader: /* glsl */`
      attribute vec4 aA; attribute vec2 aB; uniform float uT,uDusk,uHead,uPx,uTrail,uPile; uniform vec3 uCam,uSun; varying vec4 vC; varying float vSoft,vF;
      ${NOISE}
      float trailX(float z){ return -2.5*sin((z-12.)*.21)*smoothstep(12.,20.,z); }
      float bz(float T){ return T<0.?49.+1.2*T*T:max(11.,49.-38.*pow(T/5.,1.25)); }
      void main(){
        float k=aA.x,a=aA.y,b=aA.z,c=aA.w,al=0.,R=.02,cover=.55; vec3 p=position,col=vec3(1.,.55,.18); vSoft=0.; vF=fract(a*7.31+b*3.7)*6.2832;
        float decay=clamp((uT-19.6-(p.x+18.)/36.*1.35-c*.6)/2.9,0.,1.);
        if(k<.5){ float v=uT-aB.x, L=.5+a*1.3; if(v>12.) v-=24.; if(v>0.&&v<L){ float z=bz(aB.x); float s=b<.5?-1.:1.; p=vec3(trailX(z)+s*(.03+.14*c),0.,z);
            float yu=.55+1.7*a*a; p+=vec3(s*(.25+c*.9)*v,yu*v-1.55*v*v,(.5-b)*1.1*v+.5*v); p.y=max(p.y,.02)+.06; al=(1.-v/L); al*=al*1.25; R=.007+.018*c*c*c; col=mix(vec3(1.,.34,.07),vec3(1.,.52,.14),al); } }
        else if(k<1.5){ float t0=4.5+length(p.xz-vec2(0.,11.))/34.*2.5+aB.x*.4, d=1.5+a*1.7, v=uT-t0; float n=floor(v/d); if(v>0.&&t0+n*d<13.-b*3.){ v-=n*d; float e=v/d; p+=vec3(sin(v*2.+a*40.)*.13,v*(.12+.62*b*b),cos(v*2.3+b*30.)*.13); al=(1.-e)*smoothstep(0.,.08,e)*1.1*(.35+.65*c); R=.011+.020*c*c; } }
        else if(k<2.5){ float v=(uT-aB.x+1.1)/1.15; if(v>0.&&v<1.25&&uT<20.){ float e=clamp(1.-v,0.,1.),e2=e*e; float an=e2*(3.+a*3.); vec2 o=vec2(cos(an+a*50.),sin(an+a*50.))*e2*(.6+b*1.7); p.xz+=o; p.y=max(.05,p.y+(c-.7)*e2*1.6); al=smoothstep(0.,.25,v)*(1.-smoothstep(1.,1.25,v))*.9; R=.012+.02*c*c; col=mix(vec3(1.,.50,.15),vec3(.95,.60,.28),a); }
          else if(decay>0.&&decay<1.){ float e=decay; vec3 n=vec3(n3(p*.35+uT*.6),n3(p*.35+9.+uT*.5),n3(p*.35+21.))-.5; p+=vec3(e*(2.+8.*a)*(.35+e),e*(1.8+4.6*b)*(1.-e*.45)-e*e*p.y*.5,e*(.4+e)*(3.+17.*c))+n*e*6.; p.y=max(p.y,.05); al=smoothstep(0.,.06,e)*(1.-e*e)*(1.-smoothstep(23.2,23.95,uT))*1.9; R=.035+.085*c*c; cover=.5; col=mix(vec3(.85,.34,.08),vec3(1.,.58,.18),a*a)*1.25; } }
        else if(k<3.5){ float e=fract(a+uT*mix(.10,.2,b)); float ko=smoothstep(7.,9.2,uT)*(1.-smoothstep(14.,16.4,uT)), kr=${KALTA.r.toFixed(2)}, kh=${KALTA.h.toFixed(2)}; float an=a*6.2832*3.+e*9.+uT*.9, rr=kr+.3+.45*sin(e*9.+a*6.)+c*.5; float blow=0.,al2=0.;
            if(b>.52){ // a ribbon that winds up from the ground and flies off the top with the wind
              float bb=(b-.52)/.48*2.1+.9, s=floor(bb), y=bb-s-.5; e=fract(a+uT*.115+s*.33); an=e*10.5+s*2.1+uT*.55; float yu=smoothstep(.50,.95,e); rr=mix(kr+.28,kr-1.1,smoothstep(.36,.66,e))+(c-.5)*(.25+1.7*yu)+y*.5; p.y=e*kh*1.62+y*(.35+1.5*yu); blow=yu*yu; } else if(b<.12) p.y=e*kh*.95; else { // streams of sand that fall from the lip of the growing wall and spread over the pile
              float o1=clamp((uT-7.1)/6.4,0.,1.); o1=o1*o1*(3.-2.*o1)*.55+o1*.45; float lipY=min(mix(-.35,kh+2.4,o1),kh), id=floor(a*15.), h1=fract(sin(id*12.99)*43758.5), h2=fract(h1*57.3);
              float speed=mix(.42,.60,fract(a*317.)), q=fract(a*911.+uT*speed), t=q/.74, u=max(t-1.,0.)/.35; e=q; t=min(t,1.);
              float y0=lipY*(1.-t*t), sq=clamp(y0/kh,0.,1.), spread=(.018+.055*h2)*(1.+1.6*t)+.30*u;
              an=1.65+((id+.5+(h1-.5)*.8)/15.-.5)*3.9+(fract(a*5113.)+fract(a*2741.)-1.)*spread*2.+.03*sin(uT*3.+y0*2.+id); rr=kr-.66*pow(sq,1.15)+.05+.16*c*t+u*(1.0+1.2*c);
              p.y=y0+uPile*.68*exp(-pow(max(rr-kr+.1,0.)/.8,1.6))*step(.001,u)+.05+.10*u*(1.-u)*b;
              al2=smoothstep(7.4,8.6,uT)*(1.-smoothstep(13.4,15.2,uT))*smoothstep(0.,.05,q)*(1.-u)*(.45+.75*c)*(.35+.65*smoothstep(.12,.5,h2+.25*sin(uT*1.7+id)))*1.5; }
            p.x+=cos(an)*rr+blow*(4.2+2.5*c); p.z+=sin(an)*rr-blow*2.; al=ko*sin(e*3.1416)*(.5+.5*c)*1.7; R=.016+.030*c*c*c; cover=.85; col=mix(vec3(.80,.30,.06),vec3(1.,.54,.18),c); if(b>=.12&&b<=.52){ al=al2; R=.011+.019*c*c; col=mix(vec3(.72,.31,.08),vec3(1.,.60,.24),c); } }
        else if(k<4.5){ float sh=smoothstep(19.5,20.8,uT)*(1.-smoothstep(22.6,24.,uT))+.45*smoothstep(15.,17.,uT)*(1.-smoothstep(18.8,19.8,uT)); vec3 B=vec3(14.,5.,14.); vec3 w=vec3(uT*B.x*2./24.*(1.+floor(a*2.))+B.x*(1.+floor(b*2.))*smoothstep(21.,24.,uT),sin(uT*6.2832/24.*(2.+floor(b*3.))+c*6.)*.4,uT*B.z/24.*(b<.5?1.:-1.)); p=mod(p*B+w-uCam+vec3(7.,1.6,14.),B)-vec3(7.,1.6,14.)+uCam; float d=length(p-uCam); al=smoothstep(.8,2.2,d)*smoothstep(14.,8.,d)*(.10+.36*c*c)*(1.+4.*sh); R=(.006+.010*c)*(1.+.7*sh*a); cover=.9; col=mix(vec3(.62,.27,.07),vec3(1.,.50,.14),c); p.y=max(p.y,.03); }
        else if(k<5.5){ float d=2.2+a*1.6,v=uT-aB.x; float e=fract(v/d); float ko=smoothstep(0.,.5,v)*(1.-smoothstep(12.8,14.4,uT)); float bo=smoothstep(19.5,20.6,uT-(p.x+18.)/36.*1.6)*(1.-smoothstep(22.7,23.9,uT)); if(bo>0.){ ko=bo*1.25; p.x+=e*4.; p.z+=5.+e*30.*c*(.4+.6*smoothstep(20.,22.,uT)); p.y+=e*(1.2+2.2*b); } p.y+=e*(1.1+b); p.xz+=(vec2(a,c)-.5)*e*1.6; al=ko*sin(e*3.1416)*.105; R=(.75+1.35*e+b*.5)*(1.+.9*bo); cover=.9; vSoft=1.; col=mix(vec3(.60,.345,.165),mix(vec3(.36,.19,.12),mix(vec3(.13,.050,.022),vec3(.60,.22,.055),step(.45,c)*(.4+.6*b)),bo),max(uDusk,bo)); }
        else if(k>8.5){ float w=uT*(.55+.12*a)+a*6.2832+aB.x*2.4, q=4.5+3.5*b; p=vec3(1.5+cos(w)*q+sin(uT*.3)*1.5,9.5+3.*c+sin(w*2.+b*6.)*.5,-3.+sin(w)*q); al=smoothstep(13.2,14.4,uT)*(1.-smoothstep(20.2,21.4,uT)); R=.24; cover=1.; vSoft=3.+.9*(.5+.5*sin(uT*(9.+3.*c)+a*20.))*step(.2,fract(uT*.21+b)); col=vec3(.022,.014,.012); }
        else if(k>7.5){ float e=fract(a+uT*.11); p+=vec3(e*e*1.9+.12*sin(e*9.+c*30.),e*3.1,-e*.5); al=smoothstep(14.,15.6,uT)*(1.-smoothstep(19.2,20.,uT))*smoothstep(0.,.12,e)*(1.-e)*.17; R=.14+.62*e; cover=.75; vSoft=1.; col=vec3(.62,.44,.32); }
        else if(k>6.5){ float o=smoothstep(aB.x,aB.x+.12,uT), s=uT-aB.x; al=o*(1.-smoothstep(7.6+c*1.2,9.2+c*1.4,uT))*(.55+.55*b+1.2*exp(-max(s,0.)*3.))*(.8+.2*sin(uT*9.+a*60.)); R=.040+.030*b*b; cover=.8; al*=1.3; col=mix(vec3(1.,.30,.035),vec3(1.,.55,.14),b*.7+.3*exp(-max(s,0.)*3.)); }
        else { al=smoothstep(a*.6,a*.6+.3,smoothstep(11.8,15.4,uT))*(1.-smoothstep(19.4,20.2,uT-(p.x+18.)/36.*1.9)); al*=.62*(.9+.1*sin(uT*6.2832*(1.+floor(b*3.))+a*20.)); R=.26; vSoft=2.; col=vec3(1.,.50,.16); }
        vec4 mv=viewMatrix*vec4(p,1.); float z=max(-mv.z,.05), s=R*2.*uPx/z; if(vSoft<.5){ al*=min(1.,s*s/1.6); s=clamp(s,1.25,26.); al*=smoothstep(.25,1.2,z); } else { s=clamp(s,vSoft>2.5?5.:1.,uPx*.35); al*=smoothstep(1.5,5.,z); }
        if(k<4.5) al*=exp(-z*.012); vC=vec4(col*al*(vSoft>.5&&vSoft<1.5||vSoft>2.5?1.:1.3),al*cover); gl_PointSize=s; gl_Position=al<.004?vec4(0.,0.,-9.,1.):projectionMatrix*mv; }`,
    fragmentShader: /* glsl */`varying vec4 vC; varying float vSoft,vF; void main(){ vec2 q=gl_PointCoord-.5; float l=length(q)*2.; float a=vSoft>2.5?smoothstep(.10,.03,abs(q.y+.04-(abs(q.x)*(1.-abs(q.x)*1.3))*(vSoft-3.45)*1.6))*smoothstep(.5,.38,abs(q.x)):vSoft<.5?smoothstep(1.,.35,l):vSoft<1.5?pow(max(0.,1.-l*l),1.6)*(.6+.8*smoothstep(.3,.75,.5+.28*sin(dot(q,vec2(cos(vF),sin(vF)))*11.+vF*5.)*sin(dot(q,vec2(-sin(vF),cos(vF)))*9.+vF*9.)+.14*sin(dot(q,vec2(cos(vF*2.),sin(vF*2.)))*19.+vF))):exp(-l*l*22.)*1.4+exp(-l*l*5.)*.22*(1.-smoothstep(.7,1.,l)); if(a<.003) discard; gl_FragColor=vC*a;
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }` });
  const o = new THREE.Points(G, m); o.frustumCulled = false; o.renderOrder = 6; return o;
}
