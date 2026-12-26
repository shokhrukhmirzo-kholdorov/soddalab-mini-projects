// A compact form of the shared noise with the same result: 8 corners in two vec4, so shaders compile much faster
import { NOISE } from './utils.js';

const N3 = /* glsl */`vec4 h4(vec4 x,vec4 y,float z){ x=fract(x*.1031); y=fract(y*.1031); vec4 q=vec4(fract(z*.1031)); vec4 d=x*(q+31.32)+y*(y+31.32)+q*(x+31.32); return fract((x+y+2.*d)*(q+d)); }
float n3(vec3 p){ vec3 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); vec4 x=i.x+vec4(0.,1.,0.,1.),y=i.y+vec4(0.,0.,1.,1.); vec4 a=mix(h4(x,y,i.z),h4(x,y,i.z+1.),f.z); vec2 b=mix(a.xy,a.zw,f.y); return mix(b.x,b.y,f.x); }`;
export const FAST_NOISE = NOISE.replace(/float n3\(vec3 p\)\{[\s\S]*?f\.z\); \}/, () => N3);
// with the uniform uB=1: the loop is not unrolled
export const LOOP_NOISE = 'uniform int uB;\n' + FAST_NOISE.replace('i<4;i++', 'i<4*uB;i++');
