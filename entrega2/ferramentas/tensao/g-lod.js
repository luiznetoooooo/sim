module.exports=async(p,shot)=>{console.log(await p.evaluate(()=>{go(100);const d=Match._cur;d.m.score[0]=2;d.m.score[1]=1;go(6);return JSON.stringify([d.vm.score,d.vm.minute,d.m.minute])}));
await p.evaluate(()=>{const d=Match._cur,c=d.camera;c.position.set(0,75,95);c.fov=50;c.updateProjectionMatrix();c.lookAt(0,0,0);d.renderer.render(d.scene,c)});await shot('x0');
await p.evaluate(()=>{const d=Match._cur,c=d.camera;c.position.set(0,8,0);c.lookAt(70,18,0);d.renderer.render(d.scene,c)});await shot('x1')}
