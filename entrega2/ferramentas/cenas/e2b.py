from ed import *
edita('js/match.js',[
("st.scenes !== false, ctxCenas = cenas0 && { m,","st.scenes !== false, ctxCenas = cenas0 && { m, modo: { gols: 'gols', nenhuma: 'nenhuma' }[st.scenes] || 'todas', momentos: !!mom || !!opts.drill, quality: st.quality, pontos: () => stadium.pontos, titulo: s => tituloDe(opts, userTeam, s),"),
("      await hud.panel('fulltime', result);","""      if (cenas && cenas.fim && !quit && !forward && !opts.drill) { try { await cenas.fim(result); } catch (e) { console.error(e); } if (over) return; director.kind = 'fim'; hud.setCinema('ambiente'); rig.cinema({ kind: 'ambiente' }); }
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

edita('js/scenes.js',[("    if (temPressa(who)) return resgate(who, after);\n    begin();","    if (temPressa(who)) return resgate(who, after);\n    begin(); ultima = m.t;")])

edita('js/scenes.js',[
("/* Outras cenas de partida (js/scenes2.js): Scenes.registra(K => ({ check(forward), event(e), dispose() })). */\nconst REGISTRO = [], registra = f => { REGISTRO.push(f); };\n\n",""),
(", PLANOS, registra };",", PLANOS };"),
("   * K é o que js/scenes2.js recebe por Scenes.registra(K => ({ check, event, dispose })). */","   * K sai em cenas.K para js/scenes2.js: pode/conta (intervalo e máximo por partida), pessoa, atleta, prende, tarja... */"),
("      for (const x of extras) if (x.check && x.check(forward)) return true;\n",""),
("      for (const x of extras) if (x.event) x.event(e);\n",""),
("for (const x of extras) if (x.dispose) x.dispose(); ",""),
("\n  for (const f of REGISTRO) { try { const x = f(K); if (x) extras.push(x); } catch (e) { console.warn('cenas extras', e); } }",""),
(", forward0 = false; const extras = [];",", forward0 = false;"),
])
