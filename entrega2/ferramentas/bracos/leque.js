global.window=global;global.self=global;global.atob=s=>Buffer.from(s,'base64').toString('binary');window.ASSETS={};require('/home/user/sim/futebol-arcade/js/assets/player-geo.js');
const THREE=require('/home/user/sim/futebol-arcade/js/lib/three.min.js');const fs=require('fs');
const src=fs.readFileSync(process.argv[2]||'/home/user/sim/futebol-arcade/js/players3d.js','utf8');const cut=(a,b)=>{const i=src.indexOf(a),j=src.indexOf(b,i);return src.slice(i,j)};
const A=ASSETS;const b=Buffer.from(A.playerGeo.bin,'base64');const D={man:A.playerGeo.man,geo:b.buffer.slice(b.byteOffset,b.byteOffset+b.length)};
const NB=22,HAND_L=9,HAND_R=13;let H,SH,Fgs=[];
eval(cut('  function part(','  // ---------- caimento').replace('function part','var part=function')+'\nvar FB = 30, HMAP = '+cut("[\n    '1Z",'  // formas')+cut('  var SHAPES','  function fingers(').replace("var Y = Fg[2]","Fgs.push(Fg);var Y = Fg[2]").replace("// X para o polegar, N para a palma","Fg.b=[X,Y,N];")+';H=hands(0);SH=SHN');
const ap=(R,o,p)=>new THREE.Vector3(...[0,1,2].map(j=>R[o+j]*p.x+R[o+3+j]*p.y+R[o+6+j]*p.z+R[o+9+j]));
for(const n of SH)for(const sd of [0]){const Fg=Fgs[sd],[X,Y,N]=Fg.b;console.log(n+' '+[0,1,2,3,4].map(f=>{const R=H.rel[n];return 'f'+f+' '+[0,1,2].map(i=>{const o=(sd*15+f*3+i)*12,d=ap(R,o,Fg[f][i+1]).sub(ap(R,o,Fg[f][i])).normalize();return [d.dot(X),d.dot(Y),d.dot(N)].map(v=>v.toFixed(2)).join(',')}).join(' / ')}).join(' | '))}
const Fg=Fgs[0],[X,Y,N]=Fg.b;console.log('repouso',Fg.map((F,f)=>'f'+f+' '+[0,1,2].map(i=>{const d=F[i+1].clone().sub(F[i]).normalize();return [d.dot(X),d.dot(Y),d.dot(N)].map(v=>v.toFixed(2)).join(',')}).join(' / ')+' comp '+[0,1,2].map(i=>(F[i+1].distanceTo(F[i])*1000).toFixed(0))+' raizX '+(F[0].clone().sub(Fg[2][0]).dot(X)*1000).toFixed(0)).join('\n'));
