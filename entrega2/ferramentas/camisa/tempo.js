const t0=performance.now();const ps=[];for(let i=0;i<22;i++){const p=Players3D.create({ref:{id:'z'+i,name:'A'+i,num:i+1,height:180,app:{sleeves:i%3?'curta':'longa'}},kit:{shirt:i<11?'#1f49b8':'#f0f0f0',shorts:'#fff',socks:'#111'},quality:'alta'});p._setLod(0);ps.push(p)}
return {ms:Math.round(performance.now()-t0),verts:ps[0].meshes[1].geometry.attributes.position.count,gl2:true}
