module.exports=async(p,shot)=>{const E=process.env,n=+(E.N||24);
 await p.evaluate(()=>{go(60);const d=Match._cur;d.fimC=0;d.cenas.camisa().then(()=>{d.fimC=1})});let k=0;
 for(let i=0;i<80;i++){await p.evaluate(n=>go(n),n);const s=await p.evaluate(()=>Match._cur.fimC||!Match._cur.cenas.dir2.active);if(s)break;if(i>=+(E.DE||0)&&i<+(E.ATE||99)){await shot('b'+String(k++).padStart(2,'0'))}}
 await p.waitForTimeout(300);console.log('quadros',k,await p.evaluate(()=>[Match._cur.fimC,JSON.stringify(Match._cur.cenas.result()),Match._cur.director.kind]))};
