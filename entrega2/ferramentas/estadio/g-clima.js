module.exports=async(p,shot)=>{
 await p.evaluate(()=>{const d=Match._cur;window.cam=(a,l,f)=>{const c=d.camera;c.position.set(...a);c.lookAt(...l);c.fov=f||45;c.updateProjectionMatrix();c.updateMatrixWorld()};window.est=n=>{for(let i=0;i<n;i++)d.stadium.update(.05,d.vm)}});
 await shot('jogo');
 console.log(await p.evaluate(()=>{const d=Match._cur;const i=d.renderer.info;return JSON.stringify({geo:i.memory.geometries,tex:i.memory.textures,p:Object.keys(d.stadium.pontos),n:d.stadium.info})}));
 const E=async(n,f)=>{await p.evaluate(f);await shot(n)};
 await E('gol',()=>{d=Match._cur;d.stadium.onEvent({type:'goal',team:0,ball:{x:52,y:1,z:0}});est(130);cam([-24,3.5,6],[-55,5,-4],48)});
 await E('trave',()=>{est(500);d.stadium.onEvent({type:'post',team:0});est(9);cam([36,2.5,-22],[40,5,-45],40)});
 await E('goleada',()=>{const v=Object.create(d.vm);Object.defineProperty(v,'score',{value:[0,4]});Object.defineProperty(v,'minute',{value:88});for(let i=0;i<900;i++)d.stadium.update(.05,v);cam([0,12,30],[-6,7,-45],50)});
};
