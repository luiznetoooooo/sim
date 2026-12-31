shader_type spatial;
render_mode specular_disabled;
uniform sampler2D tex : source_color, repeat_enable, filter_linear_mipmap_anisotropic;
varying vec3 w;
void vertex(){ w=(MODEL_MATRIX*vec4(VERTEX,1.)).xyz; }
float cov(float d,float h,float a){a=max(a,.004);return clamp((min(d+a*.5,h)-max(d-a*.5,-h))/a,0.,1.);}
float seg(float v,float a,float b,float q){q=max(q,.004);return clamp((v-a)/q+.5,0.,1.)*clamp((b-v)/q+.5,0.,1.);}
float n2(vec2 p){ return textureLod(tex,p,5.).g*12.; }
void fragment(){
  vec2 p=w.xz, f=fwidth(p); float ax=abs(p.x); const float h=.06; float l=0.;
  l=max(l,cov(p.y,h,f.y)*seg(ax,-1.,34.06,f.x));
  l=max(l,cov(ax-34.,h,f.x)*seg(p.y,0.,105.,f.y));
  l=max(l,cov(p.y-52.5,h,f.y)*seg(ax,-1.,34.,f.x));
  l=max(l,cov(p.y-16.5,h,f.y)*seg(ax,-1.,20.22,f.x));
  l=max(l,cov(ax-20.16,h,f.x)*seg(p.y,0.,16.56,f.y));
  l=max(l,cov(p.y-5.5,h,f.y)*seg(ax,-1.,9.22,f.x));
  l=max(l,cov(ax-9.16,h,f.x)*seg(p.y,0.,5.56,f.y));
  vec2 s=p-vec2(0.,11.); float r=length(s); l=max(l,cov(r,.13,max(f.x,f.y))); l=max(l,cov(r-9.15,h,fwidth(r))*step(16.5,p.y));
  s=p-vec2(0.,52.5); r=length(s); l=max(l,cov(r-9.15,h,fwidth(r)));
  vec3 g1=texture(tex,p/1.35).rgb, g2=texture(tex,mat2(vec2(.8,.6),vec2(-.6,.8))*p/4.1).rgb;
  const vec3 gm=vec3(.0265,.0705,.0160);
  float far=length(w-CAMERA_POSITION_WORLD);
  vec3 det=mix(g1/gm,g2/gm,smoothstep(8.,45.,far)*.65+.12); det=mix(vec3(dot(det,vec3(.3,.6,.1))),det,.45); det=mix(vec3(1.),det,mix(.9,.5,smoothstep(10.,60.,far)));
  float ph=p.y/11., wd=max(fwidth(ph),.012), mow=clamp((abs(fract(ph)-.5)*2.-.5)/(wd*2.)+.5,0.,1.);
  vec3 c=mix(vec3(.036,.074,.022),vec3(.052,.098,.028),mow)*det;
  float wear=exp(-pow(length((p-vec2(0.,1.9))/vec2(5.2,2.4)),2.))*.7+exp(-dot(p-vec2(0.,11.),p-vec2(0.,11.))/2.)*.5;
  c=mix(c,vec3(.15,.115,.055)*det,clamp(wear,0.,.6));
  float out1=clamp((max(ax-38.5,-p.y-4.6))/.05+.5,0.,1.); c=mix(c,vec3(.16,.165,.17),out1);
  ALBEDO=mix(c,vec3(.80,.82,.78),l*.92); ROUGHNESS=1.;
}
