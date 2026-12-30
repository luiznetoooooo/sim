from ed import *
nc=open('novo_cenas.js').read(); no=open('novo_obj.js').read()
edita('js/scenes.js',[
("/* ---------- Cenas da partida ---------- */\n", no+"/* Outras cenas de partida (js/scenes2.js): Scenes.registra(K => ({ check(forward), event(e), dispose() })). */\nconst REGISTRO = [], registra = f => { REGISTRO.push(f); };\n\n/* ---------- Cenas da partida ---------- */\n"),
("walk(x, z, vel = 1.5) { to = { x, z, vel }; turn = mov = null; return a; },","walk(x, z, vel = 1.5, k = 2.2) { to = { x, z, vel, k }; turn = mov = encara = null; return a; },      // k: quanto freia ao chegar"),
("Math.min(to.vel, 0.5 + d * 2.2)","Math.min(to.vel, 0.5 + d * to.k)"),
("      if (run && reel) quadro(dt); else if (run) shoot(run.cam, run.ct, run.cd);\n    },","      if (run && run.b && run.b.pos) run.b.pos(dir, run.t, dt);                           // objetos nas mãos, já com a pose deste quadro\n      if (run && reel) quadro(dt); else if (run) shoot(run.cam, run.ct, run.cd);\n    },"),
("  /* Entrada em campo: as duas filas saem do túnel */\n", nc+"\n  /* Entrada em campo: as duas filas saem do túnel */\n"),
("    if (!who || dead) return false;\n    begin();","    if (!who || dead || modo === 'nenhuma') return false;\n    if (temPressa(who)) return resgate(who, after);\n    begin();"),
("    dir, pen, entrance, goal,\n","    dir, pen, entrance: modo === 'todas' ? entrance : () => Promise.resolve(), goal, fim, K,\n"),
("    check(forward) {\n      if (dir.active || forward) return dir.active;\n","    check(forward) {\n      forward0 = forward; if (dir.active || forward) { fila = null; return dir.active; }\n"),
("r.team === u.team) return penalty(r);\n      return false;\n","""r.team === u.team) return penalty(r);
      if (fila) { const e = fila; fila = null; if (m.phase !== 'goal' && substituicao(e)) return true; }
      if (lance && m.phase === 'deadball' && r && r.kind !== 'penalty' && !r.userTakes) { const q = lance; lance = null; if (m.t - q.t < 6 && quase(q)) return true; }
      for (const x of extras) if (x.check && x.check(forward)) return true;
      return false;
"""),
("    event(e) { if (armed","""    event(e) {
      if (e.type === 'sub' && (!fila || fila.inId !== (m.userPlayer && m.userPlayer.ref.id) && fila.outId !== (m.userPlayer && m.userPlayer.ref.id))) fila = e;
      if (e.type === 'goal') lance = null; else if (e.type === 'shot' && e.team === userTeam) { const p = m.players.find(q => q.ref.id === e.id); lance = p && e.xg > 0.2 ? { p, t: m.t, xg: e.xg } : null; } else if (e.type === 'post' && lance) lance.xg = 1;
      for (const x of extras) if (x.event) x.event(e);
      if (armed"""),
("    dispose() { dead = true; dir.dispose(); borrowed.clear(); }","    dispose() { dead = true; for (const x of extras) if (x.dispose) x.dispose(); dir.dispose(); borrowed.clear(); obj.dispose(); for (const k in elenco) elenco[k].model.dispose(); }"),
("return { director, mount, forMatch, yieldChance, PLANOS };","return { director, mount, forMatch, yieldChance, PLANOS, registra };"),
])
edita('js/match.js',[
("st.scenes !== false ? Scenes.forMatch({ m, vm, scene,","st.scenes !== false ? Scenes.forMatch({ m, vm, modo: { gols: 'gols', nenhuma: 'nenhuma' }[st.scenes] || 'todas', momentos: !!mom || !!opts.drill, quality: st.quality, pontos: () => stadium.pontos, titulo: s => tituloDe(opts, userTeam, s), scene,"),
("      await hud.panel('fulltime', result);","""      if (cenas && !quit && !forward && !opts.drill) { try { await cenas.fim(result); } catch (e) { console.error(e); } if (over) return; director.kind = 'fim'; hud.setCinema('ambiente'); rig.cinema({ kind: 'ambiente' }); }
      await hud.panel('fulltime', result);"""),
("/* ---------- Partida ---------- */\nasync function start","""/* O placar final dá o título ao time do usuário? opts.decide = {nome, vantagem, empate} vem da carreira. */
function tituloDe(opts, team, s) { const d = opts.decide; if (!d) return null; const g = s[team] - s[1 - team] + (d.vantagem || 0); return g > 0 || !g && d.empate ? d.nome : null; }

/* ---------- Partida ---------- */
async function start"""),
])
p=R+'css/scenes.css'; t=open(p).read()
if '.sc-tarja' not in t:
    t=t.replace(".sc-ask { position","""/* tarja de transmissão das cenas de jogo */
.sc-tarja { position: absolute; left: calc(26 * var(--u, 1px)); bottom: calc(9% + 18 * var(--u, 1px)); padding: calc(8 * var(--u, 1px)) calc(18 * var(--u, 1px)) calc(8 * var(--u, 1px)) calc(14 * var(--u, 1px)); background: rgba(7, 32, 21, .92); border-left: calc(5 * var(--u, 1px)) solid #ffd21f; font-size: calc(18 * var(--u, 1px)); line-height: 1.32; animation: sc-tarja .32s cubic-bezier(.2, .8, .2, 1); }
.sc-tarja b { font-weight: 800; } .sc-tarja em { font-style: normal; font-weight: 650; font-size: .82em; opacity: .85; margin-left: .55em; }
.sc-tarja i { display: inline-block; width: 0; height: 0; margin-right: .55em; border: .34em solid transparent; } .sc-tarja i.in { border-bottom-color: #3cf07a; border-top-width: 0; border-bottom-width: .52em; } .sc-tarja i.out { border-top-color: #ff5242; border-bottom-width: 0; border-top-width: .52em; }
.sc-tarja.craque small { display: block; color: #ffd21f; font-size: .72em; font-weight: 750; } .sc-tarja.craque b { display: block; font-size: 1.28em; line-height: 1.15; } .sc-tarja.craque em { margin: 0; }
.sc-say ~ .sc-tarja { z-index: 1; }
@keyframes sc-tarja { from { transform: translateX(-24px); opacity: 0; } }
.sc-ask { position""",1); open(p,'w').write(t)
