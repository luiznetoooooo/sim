from ed import *
edita('js/scenes.js',[
("const p = ctx.pontos && ctx.pontos() || {}; return { quarto: p.quarto || [0, 35.25], tecnico: (p.tecnico && p.tecnico[userTeam]) || [LADO * 9, 35.2], painel: p.painel || [0, 36.75] }; };",
 "const p = ctx.pontos && ctx.pontos() || {}, xz = (o, d) => (o && o.x != null ? [o.x, o.z] : d), e = p.entrevista && p.entrevista.painel; return { quarto: xz(p.quarto, [0, 35.25]), tecnico: xz(userTeam ? p.tecnicoVisitante : p.tecnico, [LADO * 9, 35.4]), painel: e ? [e.x, e.z] : [0, 36.75], proprio: !e }; };      // stadium.pontos, quando há\n  const TEC = userTeam ? 'tecnicoVisitante' : 'tecnico', esconde = (q, sim) => { if (ctx.esconde) ctx.esconde(q, sim); };"),
("function pessoa(id, nome = id) { const e","function pessoa(id, nome = id) { if (id === 'tecnico') esconde(TEC); if (id === 'quarto') esconde('quarto'); const e"),
("if (e) e.remove(); obj.some();","if (e) e.remove(); obj.some(); esconde(TEC, false); esconde('quarto', false);"),
("ROUPA('#1c2436')","ROUPA('#34435f')"),("ROUPA('#26324d')","ROUPA('#39496b')"),
("{ dur: 9, at: [mx - 2.5, 1.5, 33.6], look: [mx + 0.55, 1.35, 35.7], fov: 30, to: { at: [mx - 2.2, 1.5, 33.9] }, mao: 0.9 }","{ dur: 9, at: [mx + 3.7, 1.5, 33.7], look: [mx + 1.15, 1.32, 35.65], fov: 28, to: { at: [mx + 3.3, 1.5, 33.8] }, mao: 0.9 }"),
("caso === 'sai' ? 7.4 : 8.2","caso === 'sai' ? 7.9 : 8.2"),
("        passo = 5; E.view.calm","        passo = 5; Q.view.act = null; placa.visible = false; E.view.calm"),
("pa = obj.painel(), z = pz - 1.15; pa.visible = true;","pa = obj.painel(), z = pz - 0.95; pa.visible = P0().proprio;"),
])
edita('js/match.js',[("pontos: () => stadium.pontos,","pontos: () => stadium.pontos, esconde: (q, sim) => stadium.esconde && stadium.esconde(q, sim),")])
