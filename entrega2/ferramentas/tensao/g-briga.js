// briga: EU=v|a|n  ESC=encarar|deixar  MEU=1  X,Z posição  N passo
module.exports=async(p,shot)=>{
 const E=process.env, n=+(E.N||24);
 await p.evaluate(({EU,MEU,X,Z,CARD,JA})=>{const d=Match._cur,m=d.m;go(120);const u=m.userPlayer,F=m.players.filter(q=>q.onPitch&&q.ref.pos!=='GK'),ad=F.find(q=>q.team!==u.team&&q.line==='D'),cp=F.find(q=>q.team===u.team&&q!==u);
  const on=EU==='v'?u:EU==='a'?ad:cp,por=EU==='a'?u:ad;u.x=X-8;u.z=Z+6;on.x=X;on.z=Z;on.fx=1;on.fz=0;por.x=X+.8;por.z=Z+.5;if(JA)u.card='yellow',u.st.yellow=1;
  F.forEach((q,i)=>{if(q!==on&&q!==por){const h=i*2.4;q.x=X+Math.cos(h)*(7+i*1.1);q.z=Math.max(-32,Math.min(32,Z+Math.sin(h)*(7+i)))}});d.cenas.briga({on,por,sev:.95},{meu:!!MEU});go(1)},{EU:E.EU||'v',MEU:+(E.MEU||0),X:+(E.X||12),Z:+(E.Z||14),JA:E.JA});
 let i=0,k=0,esp=0;for(;i<220;i++){const s=await p.evaluate(()=>({k:Match._cur.director.kind,ask:!!document.querySelector('.sc-ops')}));if(s.k!=='cena')break;
  if(i>=+(E.DE||0)&&i<+(E.ATE||99))await shot('b'+String(k++).padStart(2,'0'));
  if(s.ask&&++esp>=2){esp=-99;await p.evaluate(id=>document.querySelector(`.sc-ops [data-id=${id}]`).click(),E.ESC||'encarar')}
  await p.evaluate(n=>go(n),n)}
 console.log('quadros',k,JSON.stringify(await p.evaluate(()=>({r:Match._cur.cenas.result(),l:Match._cur.m.log.slice(-3).map(e=>e.type+' '+e.name),fase:Match._cur.m.phase}))));
};
