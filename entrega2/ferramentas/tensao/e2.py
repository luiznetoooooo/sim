from ed import *
troca('js/engine.js',[
 ("ev(m, 'foul', p, { on: q.ref.name, text:","ev(m, 'foul', p, { on: q.ref.name, oid: q.ref.id, sev, text:"),
 ("function takeOff(m, p) {","/* Cartão fora do lance (confusão na cena): segundo amarelo tira do jogo e troca o cobrador. */\nfunction advertir(m, p) {\n  if (!p.onPitch) return; card(m, p, false); if (!p.gone) return;\n  takeOff(m, p); const r = m.restart; if (r) { if (r.taker === p) r.taker = null; r.userTakes = r.userTakes && r.taker != null; if (!r.taker) { r.taker = chooseTaker(m); r.userTakes = !!r.taker && userOn(m) === r.taker; } }\n}\nfunction takeOff(m, p) {"),
 ("createMatch, setTaker, step,","createMatch, setTaker, advertir, step,"),
])
troca('js/match.js',[
 ("const cenas = window.Scenes && opts.scenes !== false && st.scenes !== false ? Scenes.forMatch({","const cenas0 = window.Scenes && opts.scenes !== false && st.scenes !== false, ctxCenas = cenas0 && {"),
 ("prev.bz = m.ball.z; acc = 0; sync(1); } }) : null;\n    dbg.cenas = cenas;","prev.bz = m.ball.z; acc = 0; sync(1); }, juiz: referee ? { view: refP, model: referee } : null, som: k => { if (k === 'apito') audio.whistle([0.5]); } };\n    let cenas = cenas0 ? Scenes.forMatch(ctxCenas) : null; if (cenas && window.Scenes2 && !opts.drill) cenas = Scenes2.junta(cenas, ctxCenas);      // confusão, cartão e camisa (js/scenes2.js)\n    dbg.cenas = cenas;"),
 ("if (referee) { referee.root.visible =","if (referee && !(director.kind === 'cena' && cenas && cenas.juiz)) { referee.root.visible ="),
])
troca('index.html',[('<script defer data-boot src="js/moments.js"','<script defer data-boot src="js/scenes2.js" onload="bootStep(this,1)" onerror="bootStep(this,0)"></script>\n<script defer data-boot src="js/moments.js"')])
