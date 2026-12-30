window.INS=()=>{const V=THREE.Vector3,J=[];for(let i=0;i<22;i++)J.push(new V());window.RES={};window.SHOT=[];const X=new V,Y=new V,Z=new V,h=new V,t=new V;
const sig=p=>{const S=p._S;return S.actN||S.tr||(S.wb>.4?'back':S.ws>.4?'side':S.v<.4?'idle':S.v<2.3?'walk':S.v<4.1?'jog':S.v<6?'jog2':'sprint')};
window.MED=(p,v,dt,o)=>{if(o.isGK)return;const st=p._m||(p._m={u:[new V,new V],f:[new V,new V],n:0,fr:-1,acc:0});st.acc+=dt;if(p._S.frame===st.fr)return;
 for(const i of [0,3,4,7,8,9,11,12,13,14,15,18,19])p.joint(i,J[i]);
 X.copy(J[7]).sub(J[11]).normalize();Y.copy(J[4]).sub(J[0]).normalize();Z.crossVectors(X,Y).normalize();Y.crossVectors(Z,X);
 const k=sig(p),r=RES[k]||(RES[k]={n:0,tor:0,ant:0,cox:0,cruz:0,vmax:0,v:[],emin:180,emax:0,abr:0,pior:0});const L=p.look.height;
 const wasN=st.k&&st.k!==k;st.k=k;
 for(let s=0;s<2;s++){const a=s?11:7,sg=s?-1:1;r.n++;
  const loc=w=>{h.copy(w).sub(J[0]).divideScalar(L);return [h.dot(X),h.dot(Y),h.dot(Z)]};
  t.copy(J[a+2]).sub(J[a+1]).multiplyScalar(1.36).add(J[a+1]);const H=loc(t),hw=t.clone();t.copy(J[a+1]).add(J[a+2]).multiplyScalar(.5);const M=loc(t);
  const el=q=>q[1]<-.05||q[1]>.5?9:Math.hypot(q[0]/(.155+.02),(q[2]-.01)/(.115+.02));
  const eH=el(H),eM=el(M);if(eH<1)r.tor++;if(eM<1)r.ant++;
  const pr=Math.min(eH,eM);if(pr<.8)SHOT.push([k,v.ref.name,pr]);
  if(H[0]*sg<-.02)r.cruz++;
  const A=J[s?18:14],B=J[s?19:15];const ab=B.clone().sub(A),tt=Math.max(0,Math.min(1,hw.clone().sub(A).dot(ab)/ab.lengthSq()));const dd=hw.distanceTo(ab.multiplyScalar(tt).add(A))/L;if(dd<.095)r.cox++;
  const u=J[a+1].clone().sub(J[a]).normalize(),f=J[a+2].clone().sub(J[a+1]).normalize();const e=u.angleTo(f)*57.3;r.emin=Math.min(r.emin,e);r.emax=Math.max(r.emax,e);
  const uu=new V(u.dot(X),u.dot(Y),u.dot(Z)),ff=new V(f.dot(X),f.dot(Y),f.dot(Z));r.abr+=Math.asin(Math.max(-1,Math.min(1,uu.x*sg)))*57.3;
  if(st.n>0&&st.acc>0){const w=Math.max(uu.angleTo(st.u[s]),ff.angleTo(st.f[s]))*57.3/(st.acc*60);r.v.push(w);if(w>r.vmax)r.vmax=w;if(w>26)(window.JU=window.JU||[]).push(k+(wasN?'*':'')+' '+(p._S.actPh||0).toFixed(2)+' '+w.toFixed(0)+(s?'D':'E')+' ac'+st.acc.toFixed(3))}
  st.u[s].copy(uu);st.f[s].copy(ff)}
 st.n++;st.fr=p._S.frame;st.acc=0};
window.REL=()=>Object.entries(RES).sort((a,b)=>b[1].n-a[1].n).map(([k,r])=>{r.v.sort((a,b)=>a-b);const pc=x=>(100*x/r.n).toFixed(1).padStart(5);return `${k.padEnd(10)} n=${String(r.n).padStart(6)} mao/tronco%${pc(r.tor)} anteb%${pc(r.ant)} mao/coxa%${pc(r.cox)} cruza%${pc(r.cruz)} cotov[${r.emin.toFixed(0)},${r.emax.toFixed(0)}] abd ${(r.abr/r.n).toFixed(0)} grau/q p99 ${(r.v[Math.floor(r.v.length*.99)]||0).toFixed(1)} max ${r.vmax.toFixed(1)}`}).join('\n')};
