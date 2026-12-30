init(W,H,false);const pl=Players3D.create({ref:{id:'u1',name:'LUIZ',num:10,height:180,app:{skin:3,hair:2,sleeves:'longa'}},kit:{},quality:'alta'});
const g=pl.meshes[0].geometry,p=g.attributes.position,u=g.attributes.uv,B={};for(let i=0;i<p.count;i++){const y=p.getY(i),b=Math.floor(y*5)/5;const U=u.getX(i),V=u.getY(i),k=b.toFixed(1);const q=B[k]||(B[k]=[9,9,-9,-9,0]);q[0]=Math.min(q[0],U);q[1]=Math.min(q[1],V);q[2]=Math.max(q[2],U);q[3]=Math.max(q[3],V);q[4]++}
return B
