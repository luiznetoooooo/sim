// despeja a malha ajustada em tempo de carga (variante 0, manga curta e longa, 3 LODs) e as poses de todos os clipes
const A=ASSETS.playerAnim.clips,K=(ASSETS.keeperAnim||{clips:{}}).clips;const out={geo:{},pose:{},J:ASSETS.playerGeo.man.joints,par:ASSETS.playerGeo.man.par};
const kit={shirt:'#1f49b8',shirt2:'#ffffff',shorts:'#ffffff',socks:'#1f49b8'};
const VV=(window.VARS||[0]);
for(const long of [0,1])for(const v of VV){const mk=l=>Players3D.create({ref:{id:'u1',name:'L',num:1,height:180,isUser:true,app:{skin:3,hair:2,sleeves:long?'longa':'curta'}},kit,quality:'alta',look:l});
let pl=mk();const L=Object.assign({},pl.look,{variant:v,height:1,width:1});pl=mk(L);
for(const lod of [0,1,2]){pl._setLod(lod);const o={};pl.meshes.forEach(m=>{const g=m.geometry,n=m.userData.names.join('+');const a={};for(const k of ['position','normal','uv','skinIndex','skinWeight'])a[k]=Array.from(g.attributes[k].array);a.index=Array.from(g.index.array);o[n]=a});out.geo[(long?'long':'shirt')+lod+'_'+v]=o}
if(!long&&v===0){for(const src of [A,K])for(const c in src){out.pose[c]=[];const n=16;for(let i=0;i<n;i++){pl._raw(c,i/(src[c].loop?n:n-1),false);out.pose[c].push(Array.from(pl.meshes[0].skeleton.boneMatrices))}}}}
return fetch('/dump',{method:'POST',body:JSON.stringify(out)}).then(()=>'ok');
