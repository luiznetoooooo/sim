shader_type spatial;
render_mode cull_disabled, specular_disabled;
uniform sampler2D tex : source_color, filter_linear_mipmap;
uniform sampler2D mask : filter_linear_mipmap;
uniform float festa=0.;
varying flat vec3 cor; varying vec2 cell;
void vertex(){
  float r=INSTANCE_CUSTOM.x, t=TIME*(1.6+r)+r*40.;
  float fr=INSTANCE_CUSTOM.y; // linha do atlas em repouso
  float up=step(r,festa); float row=mix(fr,5.+step(.5,fract(r*7.))*1.,up);
  VERTEX.y+=up*max(0.,sin(t*4.))*.22;
  cell=(vec2(floor(INSTANCE_CUSTOM.z*16.),row)+UV)/vec2(16.,8.); cor=COLOR.rgb;
}
void fragment(){
  vec4 c=texture(tex,cell); if(c.a<.5) discard;
  float m=texture(mask,cell).r; ALBEDO=mix(c.rgb,c.rgb*cor*1.5,m); ROUGHNESS=1.; NORMAL=normalize((VIEW_MATRIX*vec4(0.,.5,.8,0.)).xyz);
}
