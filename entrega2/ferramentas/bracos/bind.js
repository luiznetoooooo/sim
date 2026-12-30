window=globalThis;global.atob=s=>Buffer.from(s,'base64').toString('binary');window.ASSETS={};require('/home/user/sim/futebol-arcade/js/assets/player-geo.js');
const m=ASSETS.playerGeo.man;console.log(Object.keys(m),m.par);for(const J of m.joints)console.log([3,6,7,8,9,14,15].map(j=>j+':'+J[j].map(x=>x.toFixed(3))).join('  '));
