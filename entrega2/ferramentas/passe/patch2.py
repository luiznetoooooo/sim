import sys,os
R='/home/user/sim/futebol-arcade/'
F={}
def f(n):
    if n not in F: F[n]=open(R+n,encoding='utf8').read()
    return F[n]
def r(n,a,b):
    s=f(n); c=s.count(a)
    if c!=1: sys.exit('%s %dx: %r'%(n,c,a[:100]))
    F[n]=s.replace(a,b)
E='js/engine.js'
# --- motor: força do passe
r(E,"""  const q = (kind, power) => { m.uq = { kind, power, t: .75, t0: m.t }; if (!m.ball.owner) m.utk = null; };
  if (i.pass && !o.pass) q('pass');
  if (i.through && !o.through) q('through');
  if (i.lob && !o.lob) q('lob');
""","""  const q = (kind, power, adv) => { m.uq = { kind, power, adv, t: .75, t0: m.t }; if (!m.ball.owner) m.utk = null; };
  const pf = i.passPower == null || !isFinite(i.passPower) ? null : clamp(i.passPower, 0, 1), pre = clamp(i.passHold || 0, 0, .08);     // o tempo com o dedo no botão já conta como preparação
  if (i.pass && !o.pass) q('pass', pf, pre);
  if (i.through && !o.through) q('through', pf, pre);
  if (i.lob && !o.lob) q('lob', pf, pre);
""")
r(E,"o.target = bestMate(m, p, q.kind, ax, az, m.passHint); }","o.target = bestMate(m, p, q.kind, ax, az, m.passHint, q.power); }")
r(E,"    m.uq = null; startKick(m, p, q.kind, opt()); return;\n  }\n  if (m.free","    m.uq = null; startKick(m, p, q.kind, opt()); if (q.adv) p.act.t = q.adv; return;\n  }\n  if (m.free")
r(E,"startKick(m, p, q.kind === 'shoot' ? 'lob' : q.kind, {}); }","startKick(m, p, q.kind === 'shoot' ? 'lob' : q.kind, { power: q.kind === 'shoot' ? null : q.power }); }")
r(E,"m.passHint = f ? bestMate(m, p, 'pass', i.mx / ml, i.mz / ml, m.passHint) : bestMate(m, p, 'pass', p.fx, p.fz, m.passHint); }",
"const kd = i.passLoad != null && i.passKind || 'pass'; m.passHint = f ? bestMate(m, p, kd, i.mx / ml, i.mz / ml, m.passHint, i.passLoad) : bestMate(m, p, kd, p.fx, p.fz, m.passHint, i.passLoad); }")
# lançamento e enfiada: ponto num só lugar, usado pela bola e pela prévia
r(E,"""      const w = wish(m, q), wx = w[0] * .8, wz = w[1] * .8;
      for (let i = 0; i < 3; i++) { const t = lobTime(hyp(tx - b.x, tz - b.z)); tx = q.x + runTo(q.vx, wx, t); tz = q.z + runTo(q.vz, wz, t); }
      q.mw = [wx, wz];
    }
    if (k.power != null) { // força: cai mais curto ou mais longo na mesma linha
      const D0 = hyp(tx - b.x, tz - b.z) || 1, D1 = clamp(LOB_D(k.power), D0 - 7, D0 + 9); tx = b.x + (tx - b.x) / D0 * D1; tz = b.z + (tz - b.z) / D0 * D1;
    }""","""      const s = lobSpot(m, q, k.power); tx = s.x; tz = s.z; q.mw = [s.wx, s.wz];
    }""")
r(E,"function doLob(m, p, k) {","""function lobSpot(m, q, pw) {
  const b = m.ball, w = wish(m, q), wx = w[0] * .8, wz = w[1] * .8;
  let x = q.x, z = q.z;
  for (let i = 0; i < 3; i++) { const t = lobTime(hyp(x - b.x, z - b.z)); x = q.x + runTo(q.vx, wx, t); z = q.z + runTo(q.vz, wz, t); }
  if (pw != null) { // força: cai mais curto ou mais longo na mesma linha
    const D0 = hyp(x - b.x, z - b.z) || 1, D1 = clamp(LOB_D(pw), D0 - 7, D0 + 9); x = b.x + (x - b.x) / D0 * D1; z = b.z + (z - b.z) / D0 * D1;
  }
  return { x, z, wx, wz };
}
function doLob(m, p, k) {""")
s=f(E); a=s.index("  // direção da corrida: o embalo do companheiro misturado com o gol"); z=s.index("  const s = throughSpot(m, p, q, hx, hz, k.power);",a)
F[E]=s[:a]+"  const [hx, hz] = runDir(m, p, q);\n"+s[z:]
r(E,"function doThrough(m, p, k) {","""function runDir(m, p, q) { // direção da corrida: o embalo e a intenção do companheiro misturados com o gol
  const T = m.tm[p.team], w = wish(m, q);
  let hx = T.dir * 7 + (q.vx + w[0]) * .5, hz = (q.vz + w[1]) * .4 - Math.sign(q.z) * (Math.abs(q.z) < 18 ? 1 : 0);
  if (q === userOn(m) && hyp(w[0], w[1]) > 3) { hx = w[0] + T.dir * 1.5; hz = w[1]; }         // o usuário já mostrou para onde corre
  const l = hyp(hx, hz) || 1;
  return [hx / l, hz / l];
}
function doThrough(m, p, k) {""")
r(E,"// Prévia para a tela: ponto mirado enquanto","""// Prévia do passe com o botão segurado: até onde a bola vai com esta força e quem recebe
function passPreview(m, kind, pw) {
  const p = userOn(m), b = m.ball;
  if (!p || b.owner !== p && !(m.restart && m.restart.userTakes && m.restart.ready) || m.restart && m.restart.kind === 'throwin') return null;
  const [ax, az] = aimOf(p, m.input), q = bestMate(m, p, kind, ax, az, m.passHint, pw);
  let s = null;
  if (q) s = kind === 'lob' ? lobSpot(m, q, pw) : kind === 'through' && throughSpot(m, p, q, ...runDir(m, p, q), pw) || passSpot(m, p.team, q, passArrK(pw));
  else { const L = kind === 'lob' ? LOB_D(pw) : PASS_D(pw); s = { x: b.x + ax * L, z: b.z + az * L }; }
  return { bx: b.x, bz: b.z, x: s.x, z: s.z, y: .03, target: q, chao: true };
}
// Prévia para a tela: ponto mirado enquanto""")
r(E,"arr = pw == null ? 1 : .62 + pw * .85;     // força escolhida no botão: fraca no pé, forte rompe linhas","arr = passArrK(pw);")
r(E,"const PASS_D = w =>","const passArrK = w => (w == null ? 1 : .62 + w * .85);         // força escolhida no botão: fraca no pé, forte rompe linhas\nconst PASS_D = w =>")
r(E,"setInput, shotPreview, setLive","setInput, shotPreview, passPreview, setLive")
# --- melhores momentos
M='js/moments.js'
r(M,"      if (dist > 4) return { q:","      const bola = dist > 6 ? Engine.passeEm(m) : null;       // só abre o lance se dá para fazer dela uma bola boa, na corrida\n      if (bola && bola.safe > .78) return { q:")
r(M,"s.log = m.log.length;\n","s.log = m.log.length; if (s.kind === 'passe') Engine.afina(m);      // ainda fora da tela: a bola passa a ir para o ponto futuro\n")
# --- entrada
T='js/match.js'
r(T,"slide: false, call: false, shootPower: null };","slide: false, call: false, shootPower: null, passPower: null, passHold: 0 };")
r(T,"      if (i.shootPower !== null) pending.shootPower = i.shootPower;","      if (i.shootPower !== null) pending.shootPower = i.shootPower;\n      if (i.pass || i.through || i.lob) { pending.passPower = i.passPower; pending.passHold = i.passHold; }")
r(T,"shootHeld: i.shootHeld, tackle: i.tackle };","shootHeld: i.shootHeld, tackle: i.tackle, passKind: i.passKind, passLoad: i.passLoad };")
r(T,"pending.shootPower = null; };","pending.shootPower = pending.passPower = null; pending.passHold = 0; };")
r(T,"    aim: k => Engine.shotPreview(m, k),","    aim: k => Engine.shotPreview(m, k), aimPass: (kind, k) => Engine.passPreview(m, kind, k),")
H='js/hud.js'
r(H,"const SHOOT_T = 0.85;","const SHOOT_T = 0.85;\nconst TAP_T = 0.18, PASS_T = 0.62;                 // passe: toque rápido é automático; segurar enche a barra em mais 0,62 s\nconst isPass = a => a === 'pass' || a === 'through' || a === 'lob';")
r(H,"let shootT = 0, shootRelease = null,","let passAct = '', passT0 = 0, passOut = null;      // passe sendo carregado e a última força solta\n  let shootT = 0, shootRelease = null,")
r(H,"""    if (act === 'shoot') { if (held.shoot === 1) shootT = 0; } else if (act !== 'sprint') edge[act] = true;
  }
""","""    if (act === 'shoot') { if (held.shoot === 1) shootT = 0; }
    else if (isPass(act)) { if (held[act] === 1) { if (passAct) sendPass(); passAct = act; passT0 = performance.now(); } }
    else if (act !== 'sprint') edge[act] = true;
  }
  const passLoad = () => { const t = (performance.now() - passT0) / 1000; return t < TAP_T ? null : clamp((t - TAP_T) / PASS_T, 0, 1); };
  function sendPass() { edge[passAct] = true; passOut = { power: passLoad(), hold: (performance.now() - passT0) / 1000 }; passAct = ''; }
""")
r(H,"    held[act]--;\n","    held[act]--;\n    if (act === passAct && !held[act]) { if (cancel) passAct = ''; else sendPass(); }\n")
r(H,"shootT = 0; shootRelease = null; stick.id = null;","shootT = 0; shootRelease = null; passAct = ''; passOut = null; stick.id = null;")
r(H,"    if (c === context) return;\n    context = c;\n","    if (c === context) return;\n    context = c; if (c === 'ours' || c === 'theirs') passAct = '';           // perdeu a bola carregando o passe: esquece a força\n")
r(H,"shootHeld: !!held.shoot, shootPower: shootRelease\n    };","shootHeld: !!held.shoot, shootPower: shootRelease,\n      passPower: passOut ? passOut.power : null, passHold: passOut ? passOut.hold : 0, passKind: passAct || null, passLoad: passAct ? passLoad() : null\n    };")
r(H,"    shootRelease = null;\n    return out;","    shootRelease = null; passOut = null;\n    return out;")
r(H,"    const k = held.shoot ? clamp(shootT / SHOOT_T, 0, 1) : 0;\n","    const pk = passAct && !held.shoot ? passLoad() || 0 : 0, k = held.shoot ? clamp(shootT / SHOOT_T, 0, 1) : pk;\n    for (const n of ['c', 'd']) btns[n].ring.style.strokeDashoffset = 295 * (1 - (btns[n].act === passAct ? pk : 0));\n")
r(H,"(btns.b.act === 'shoot' ? k : 0));","(btns.b.act === 'shoot' && !pk ? k : 0));")
r(H,"clamp((m.callT || 0) / 2.6, 0, 1) : 0));","clamp((m.callT || 0) / 2.6, 0, 1) : btns.a.act === passAct ? pk : 0));")
r(H,"power.classList.toggle('hot', k > 0.82);","power.classList.toggle('hot', !pk && k > 0.82); power.classList.toggle('passe', pk > 0);")
r(H,"    drawAim(m, p, cinema ? 0 : k);","    drawAim(m, p, cinema ? 0 : k, pk);")
r(H,"  function drawAim(m, p, k) {\n    const a = k > 0 && p && ctx.aim ? ctx.aim(k) : null;","  function drawAim(m, p, k, pk) {\n    const a = k > 0 && p && ctx.aim ? (pk ? ctx.aimPass && ctx.aimPass(passAct, pk) : ctx.aim(k)) : null;")
r(H,"    aimLine.classList.toggle('on', line);","    aimDot.classList.toggle('chao', !!(a && a.chao)); aimLine.classList.toggle('on', line);")
r(H,"q1 = at(Math.min(l, 4.6));","q1 = at(Math.min(l, a.chao ? 9 : 4.6));")
C='css/match.css'
r(C,".m-power.hot i { background: #e8582f; }",".m-power.hot i { background: #e8582f; } .m-power.passe i { background: linear-gradient(90deg, #bfe9cf, #38d27c); }\n.m-aimdot.chao { border-color: #7dfbae; height: calc(9 * var(--u)); width: calc(20 * var(--u)); margin: calc(-4.5 * var(--u)) 0 0 calc(-10 * var(--u)); }      /* ponto do passe, deitado no gramado */")
D='docs/CONTRATO.md'
r(D,"shootPower /*null ou 0..1 ao soltar*/, tackle, slide, call /*pedir a bola*/}","shootPower /*null ou 0..1 ao soltar*/, tackle, slide, call /*pedir a bola*/,\n    passPower /*junto de pass/through/lob: null = automático (toque rápido), 0..1 = força ao soltar*/, passHold /*s com o dedo no botão, adianta a preparação até 0,08*/,\n    passKind, passLoad /*passe sendo carregado agora: qual e 0..1; só para m.passHint*/}\n  passPreview(m, kind, força) -> {bx,bz,x,z,y,target,chao:true} | null   ponto de chegada do passe carregado\n  passeEm(m) -> {x,z,v,safe..} | null e afina(m): bola já a caminho do usuário refeita para o ponto futuro (só entre cortes; js/moments.js)")
for n,s in F.items():
    if n.endswith('.js'):
        t='/tmp/claude-0/s/508990973152/scratchpad/r6/passe/_t.js'; open(t,'w',encoding='utf8').write(s)
        if os.system('node --check '+t): sys.exit('sintaxe '+n)
# motor primeiro: os outros dependem dele
for n in [E,'js/match.js','js/hud.js','js/moments.js',C,D]:
    t=R+n+'.tmpp'; open(t,'w',encoding='utf8').write(F[n]); os.replace(t,R+n)
print('ok')
