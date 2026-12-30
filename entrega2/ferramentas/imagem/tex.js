// extrai texturas do atlas para olhar
const {chromium}=require('/opt/node22/lib/node_modules/playwright');const fs=require('fs');
global.window={};const s=fs.readFileSync(process.argv[2]+'/js/assets/player-tex.js','utf8');new Function('window','var ASSETS=window.ASSETS=window.ASSETS||{};'+s)(window);
for(const k in window.ASSETS.playerTex){const v=window.ASSETS.playerTex[k];console.log(k,v.length,v.slice(5,20));fs.writeFileSync(__dirname+'/out/t_'+k+'.'+v.slice(11,14),Buffer.from(v.split(',')[1],'base64'))}
