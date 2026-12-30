from lib import *
e=Ed()
e.r("quad[(s.up ? 4 : 0) + Math.abs(s.x) / 62 > Math.abs(s.z) / 43 ? (s.x > 0 ? 0 : 1) : (s.z > 0 ? 2 : 3)]","quad[(s.up ? 4 : 0) + (Math.abs(s.x) / 62 > Math.abs(s.z) / 43 ? (s.x > 0 ? 0 : 1) : (s.z > 0 ? 2 : 3))]")
e.r(".625*(iPos.y-uMosY.x)/(uMosY.y-uMosY.x))",".18+.27*(iPos.y-uMosY.x)/(uMosY.y-uMosY.x))")
e.r("gl_FragColor=vec4(max(c,0.)*1.45,1.);","gl_FragColor=vec4(max(c,0.)*uG,1.);")
e.r("uniform float uC,uT,uN;varying vec3 d;","uniform float uC,uT,uN,uG;varying vec3 d;")
e.r("uN: { value: cx.time === 'noite' ? 1 : 0 } },\n    vertexShader: 'varying vec3 d;void main(){d=position;vec4 p=","uN: { value: cx.time === 'noite' ? 1 : 0 }, uG: { value: cx.time === 'tarde' ? 1.18 : 1.4 } },\n    vertexShader: 'varying vec3 d;void main(){d=position;vec4 p=")
# céu: cirros finos, brilho do sol no horizonte, estrelas e clarão da cidade à noite
e.r("c=mix(vec3(dot(c,vec3(.3,.55,.15))),c,uN>.5","""float ci=texture2D(tN,vec2(u.x*2.2+u.y*.6,u.y*.45)).g;c=mix(c,uS*1.05,smoothstep(.50,.78,ci)*.34*uC*(1.-uN)*smoothstep(.04,.3,y)*(1.-k));
      if(uN<.5)c+=uS*pow(s,3.)*exp(-y*5.)*.20;else{c+=vec3(.055,.038,.022)*exp(-y*9.);vec2 g=n.xz/(n.y+.4)*90.,f=fract(g)-.5;float e=fract(sin(dot(floor(g),vec2(12.9,78.2)))*43758.5);c+=vec3(.75,.85,1.)*step(.985,e)*smoothstep(.09,.0,length(f))*.5*smoothstep(.1,.5,y)*(1.-k);}
      c=mix(vec3(dot(c,vec3(.3,.55,.15))),c,uN>.5""")
e.ok()
e=Ed(F.replace('stadium.js','match.js'))
e.r("time: venue.time || 'noite', capacity: venue.capacity || 30000 });","time: venue.time || 'noite', capacity: venue.capacity || 30000, competition: opts.competition, label: opts.label });")
e.ok()
