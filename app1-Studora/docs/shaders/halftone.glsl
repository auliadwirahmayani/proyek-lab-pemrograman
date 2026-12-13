#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
/** @resolution */
uniform vec2 u_res;
/** @time */
uniform float u_time;
/** @mouse */
uniform vec2 u_mouse;
/**
 * @label Dasar
 * @color
 * @default #1E3FC7
*/
uniform vec3 u_base;
/**
 * @label Titik
 * @color
 * @default #5577F0
*/
uniform vec3 u_dot;
/**
 * @label Ukuran titik
 * @default 24
 * @range 6, 40
*/
uniform float u_size;
/**
 * @label Batas kanan teks (px)
 * @default 400
 * @range 0, 2000
*/
uniform float u_edge;
/**
 * @label Mode HP (0/1)
 * @default 0
 * @range 0, 1
*/
uniform float u_mobile;
float h(vec2 p){p=fract(p*vec2(0.1031,0.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
float ss(float e0,float e1,float x){float t=clamp((x-e0)/(e1-e0),0.0,1.0);return t*t*t*(t*(t*6.0-15.0)+10.0);}
float near(vec2 p,float r){return ss(r,0.0,length(p-u_mouse));}
void main(){vec2 p=gl_FragCoord.xy;vec2 c=mod(p,u_size)-u_size*0.5;vec2 uv=p/u_res;float mWide=ss(u_edge-200.0,u_edge+260.0,p.x)*smoothstep(u_res.y-46.0,u_res.y-96.0,p.y);float mNarrow=ss(u_res.x*0.38,u_res.x*0.8,p.x)*ss(u_res.y-88.0,u_res.y-24.0,p.y);float mask=mix(mWide,mNarrow,max(step(u_res.x,480.0),u_mobile));float wave=0.5+0.5*sin(u_time*2.6-uv.x*6.0+uv.y*2.5);float amt=clamp(mask*(0.2+wave*0.8)+near(p,170.0)*mask,0.0,1.0);float rad=u_size*0.5*amt;float d=smoothstep(rad,rad-1.5,length(c));gl_FragColor=vec4(mix(u_base,u_dot,d*mix(0.15,1.0,mask)),1.0);}