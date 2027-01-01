# monta o teste exagerado: python3 aplica.py PASTA (copia ../estrelato2 e acrescenta exagero.js)
import sys,shutil,os
A=os.path.dirname(os.path.abspath(__file__));D=sys.argv[1]
if os.path.exists(D): shutil.rmtree(D)
shutil.copytree(A+'/../estrelato2',D,ignore=shutil.ignore_patterns('docs'));shutil.copy(A+'/exagero.js',D+'/js/exagero.js')
def ed(f,*prs):
    s=open(D+'/'+f,encoding='utf-8').read()
    for a,b in prs: assert s.count(a)==1,(f,s.count(a),a[:70]); s=s.replace(a,b)
    open(D+'/'+f,'w',encoding='utf-8').write(s)
ed('js/players3d.js',("      // goleiro atento: base baixa parado","      if (!isGK && window.Exagero) Exagero.corpo(p, S, P, v, dt, preRot);\n      // goleiro atento: base baixa parado"))
ed('js/match.js',
 ("      if (clima) clima.update(viewDt, camera,","      (exag = exag || Exagero.cria(scene, { passo: audio.passo, toque: audio.toque, drible: audio.drible, arranca: audio.arranca }))(vm, models, vb, viewDt, director.kind === 'jogo' && !paused, m.t);\n      if (clima) clima.update(viewDt, camera,"),
 ("    let lastOwnerSpeed = 0;","    let lastOwnerSpeed = 0, exag = null;"),
 # ritmo do jogo com a bola rolando: jogadores, bola e animações juntos (1 = ritmo do jogo principal)
 ("acc += real * (forward ? 14 : 1);","acc += real * (forward ? 14 : RITMO);"),
 ("      let viewDt = paused ? 0 : real;","      const RITMO = 0.87; let viewDt = paused ? 0 : director.kind === 'jogo' ? real * RITMO : real;"),
 ("    net() { burst(","    passo(k, l) { tone(l ? 104 : 92, 46, .07, .1 + .2 * k); burst(.05, 900 + 300 * k, 420, .09 + .17 * k, 'bandpass', .8); },\n    toque() { tone(330, 150, .06, .26, 0, 'triangle'); burst(.03, 2400, 1500, .12); },\n    drible() { burst(.26, 500, 3600, .5, 'bandpass', 1.6); tone(190, 520, .16, .16, 0, 'triangle'); burst(.09, 1500, 500, .3, 'bandpass', .9, .12); },\n    arranca() { burst(.42, 380, 1900, .38, 'bandpass', 1.1); tone(70, 130, .2, .24); },\n    net() { burst("))
ed('js/app.js',
 ("""<h1 class="open-title">Rumo ao<b>Estrelato</b>${DRIPS}</h1>""","""<h1 class="open-title">Teste<b>Exagerado</b>${DRIPS}</h1>"""),
 ("function vOpen() {\n","function vOpen() {\n  S.saved = null; S.teste = true;\n"))
s=open(D+'/js/app.js',encoding='utf-8').read();i=s.index('<div class="modos">');j=s.index("</section>`, 'open');",i)
s=s[:i]+"""<div class="modos"><button class="modo est" data-a="exag" style="grid-column:1/-1"><b>Jogar</b><span>Partida curta. Corra, drible e ouça os passos.</span><em>Começar</em>${NAVI.player}</button></div>
  """+s[j:]
s=s.replace("act.cont = () =>","""act.exag = async () => {
  if (playing) return; playing = true; const K = mod.Career, o = K.startOffers({ division: 'A', pos: 'ST' })[0], C = K.newCareer({ name: 'Você', pos: 'ST', foot: 'R', height: 180, app: { skin: 3, hair: 2, hairColor: 0, beard: 1, boots: 3, sleeves: 'curta' }, country: 'BRA', nat: 'BRA', division: 'A', clubId: o.clubId });
  for (const k in C.user.attrs) C.user.attrs[k] = 84; C.rel.coach = 99; const sp = K.matchSpec(C, K.nextFixture(C)), T = sp.userTeam === 1 ? sp.away : sp.home;
  if (!T.lineup.some(x => x.isUser)) { const i = T.bench.findIndex(x => x.isUser), q = T.bench[i]; let k = T.lineup.findIndex(x => x.pos === 'ST'); if (k < 0) k = 10; T.bench[i] = T.lineup[k]; T.lineup[k] = q; }
  await cortina(() => { hero.drop(); app().classList.add('off'); inMatch = true; layout(); });
  try { await mod.Match.start(Object.assign({}, sp, { userSubIn: null, userOut: false, skipIntro: true, settings: Object.assign({}, DEFAULTS, { matchMinutes: 6, difficulty: 0, fps: true, clima: 'seco', scenes: 'gols' }) })); } catch (e) { errors.push('teste ' + e.message); }
  playing = inMatch = false; app().classList.remove('off'); app().dataset.view = ''; layout(); vOpen();
};
act.cont = () =>""",1);open(D+'/js/app.js','w',encoding='utf-8').write(s)
h=open(D+'/index.html',encoding='utf-8').read();h=h.replace('<script defer data-boot src="js/match.js"','<script defer data-boot src="js/exagero.js" onload="bootStep(this,1)" onerror="bootStep(this,0)"></script>\n<script defer data-boot src="js/match.js"')
import re;h=re.sub('<title>.*?</title>','<title>Teste exagerado: corrida e drible</title>',h);h=re.sub(r'(<meta name="claude:search" content=")[^"]*','\\1Teste separado do Rumo ao Estrelato com corrida, drible e sons exagerados.',h);open(D+'/index.html','w',encoding='utf-8').write(h)
