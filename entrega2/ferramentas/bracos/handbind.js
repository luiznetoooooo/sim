window=globalThis;global.atob=s=>Buffer.from(s,'base64').toString('binary');window.ASSETS={};require('/home/user/sim/futebol-arcade/js/assets/player-geo.js');
const m=ASSETS.playerGeo.man,bin=Buffer.from(ASSETS.playerGeo.bin,'base64'),src=require('fs').readFileSync('/home/user/sim/futebol-arcade/js/players3d.js','utf8');
const H0=/HMAP = \[\s*'([^']+)'/.exec(src)[1],HL=[0.043,0.059,0.064,0.056,0.044],hs=ch=>(ch-(ch>96?71:65))*.004-.09;
const e=m.meshes.hands[0],n=e.n,q=m.q/32767,out=[];
const sub=(a,b)=>a.map((x,i)=>x-b[i]),dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],nz=a=>{const l=Math.hypot(...a);return a.map(x=>x/l)},cr=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
for(let V=0;V<m.joints.length;V++){const P=new Int16Array(bin.buffer.slice(bin.byteOffset+e.p+V*n*6,bin.byteOffset+e.p+V*n*6+n*6));const J=m.joints[V],r=[];
for(let sd=0;sd<2;sd++){const mean=(f,a,b)=>{let c=[0,0,0],k=0;for(let i=0;i<n;i++){if((P[i*3]>0)!==(sd===0)||H0.charCodeAt(i*2)-48!==f)continue;const s=hs(H0.charCodeAt(i*2+1));if(s<a||s>b)continue;c[0]+=P[i*3]*q;c[1]+=P[i*3+1]*q+.9;c[2]+=P[i*3+2]*q;k++}return c.map(x=>x/k)};
const W=J[sd?13:9];const root=[1,2,3,4].map(f=>mean(f,-.007,.007)),tip=[0,1,2,3,4].map(f=>mean(f,HL[f]*.88,1));
const Y=nz(sub(root[1],W));let X=sub(root[0],root[3]);X=nz(sub(X,Y.map(v=>v*dot(X,Y))));let N=cr(X,Y);if(dot(N,sub(tip[2],root[1]))<0)N=N.map(v=>-v);r.push({W,Y,X,N,mid:root[1],tip:tip[2]})}
out.push(r)}
require('fs').writeFileSync('hand.json',JSON.stringify({J:m.joints,par:m.par,H:out}));console.log(out.map(r=>r.map(h=>'dedos '+h.Y.map(x=>x.toFixed(2))+' polegar '+h.X.map(x=>x.toFixed(2))+' palma '+h.N.map(x=>x.toFixed(2))).join(' | ')).join('\n'));
