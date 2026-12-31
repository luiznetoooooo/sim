shader_type spatial;
render_mode cull_disabled, specular_disabled, shadows_disabled;
uniform vec3 hit=vec3(0.); uniform float amt=0.;
varying vec2 uvw;
void vertex(){ vec3 q=(MODEL_MATRIX*vec4(VERTEX,1.)).xyz; float d=distance(q,hit); VERTEX.z+=-amt*exp(-d*d*.9)*.9; uvw=UV; }
void fragment(){ vec2 g=abs(fract(uvw)-.5),f=fwidth(uvw); vec2 a=smoothstep(vec2(.5)-f*.5-.07,vec2(.5)-.03,g); float l=max(a.x,a.y); float fd=clamp(max(f.x,f.y)*1.2,0.,1.);
  ALBEDO=vec3(.92); ALPHA=mix(l*.85,.22,fd); }
