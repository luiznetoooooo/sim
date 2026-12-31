# Contrato técnico (v2) — leia inteiro antes de escrever código

Jogo web "Rumo ao Estrelato": carreira de UM jogador (inspirado no Become a Legend / Rumo ao Estrelato do PES 2021).
Celular na **HORIZONTAL** (referência 844x390 CSS px, também 1280x720), toque + teclado. Textos em pt-BR.
Raiz: /home/user/sim/futebol-arcade . Scripts clássicos (sem bundler, sem módulos ES), código legível, um global por arquivo.
Roda em iframe sandbox do claude.ai: sem rede externa, sem alert/confirm/prompt, sem service worker.
Binários (glb, texturas, mocap) NÃO podem ser baixados em runtime: vão embutidos em base64 em `js/assets/*.js`
(`window.ASSETS = window.ASSETS || {}; ASSETS.nome = "..."`). Fontes: woff2 próprios em `fonts/` (via npm @fontsource).
Three.js: r147 UMD em `js/lib/three.min.js` (global THREE) + `js/lib/GLTFLoader.js`, `js/lib/SkeletonUtils.js` (já lá).
Só assets CC0/domínio público/licença livre para redistribuir. Registre origem e licença em `docs/CREDITOS-<area>.md`.
Nada de escudos, logos de clubes/CBF/Konami/patrocinadores. Nomes e cores podem.

## Donos dos arquivos (NÃO edite arquivo de outro; NÃO faça commit/push; NÃO publique)
| Agente | Arquivos |
|---|---|
| dados-ab | js/data/serie-a.js, js/data/serie-b.js |
| dados-cd | js/data/serie-c.js, js/data/serie-d.js |
| motor | js/engine.js |
| modelos | js/players3d.js, js/assets/player-*.js |
| estadio | js/stadium.js, js/assets/stadium-*.js |
| partida | js/match.js, js/camera.js, js/hud.js, css/match.css |
| carreira | js/career.js |
| menu | js/app.js, css/style.css, index.html, fonts/ |
| coordenador | js/save.js, js/lib/, docs/CONTRATO.md |
Arquivos antigos (v1) existem como referência; reescreva os seus à vontade. js/render.js será apagado.
Testes/demos/temporários: só em /tmp/claude-0/s/508990973152/scratchpad/<seu-agente>/ .
Navegador: `require('playwright')`, chromium.launch({args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']}).
WebGL aqui é por software (lento): isso não mede fps real. OLHE seus prints com Read e itere até ficar bom.

## Coordenadas
Metros. X = comprimento (gols em ±52.5), Z = largura (±34), Y = altura. Time 0 ataca +X no 1º tempo e continua +X no 2º (não troca lado).

## Dados: window.BR_DATA.A / .B / .C / .D
{ id:'A', name:'Brasileirão Série A', season:2026, asOf:'AAAA-MM', clubs:[ {
  id:'flamengo', name:'Flamengo', short:'FLA', city:'Rio de Janeiro', uf:'RJ', stadium:'Maracanã', capacity:78838,
  rep: 0..100 (força/reputação), coach:'Nome',
  kits:[ {shirt:'#c8102e', shirt2:'#000000', pattern:'solid|stripes|hoops|half|sash|sleeves', shorts:'#fff', socks:'#...', num:'#fff'}, {…reserva} ],
  gkKit:{shirt:'#...', shorts:'#...', socks:'#...', num:'#...'},
  realSquad:true|false,
  players:[ {name:'Nome conhecido', num:10, pos:'CAM', age:29, nat:'BRA', ovr:80, foot:'R'|'L', height:178, skin:0..5 (opcional)} ] } ] }
Posições: GK CB LB RB CDM CM CAM LM RM LW RW ST. Elenco vazio/incompleto é completado pela carreira com nomes gerados.
Atributos (0..99): pace shoot pass dribble defend physical. Carreira gera attrs a partir de ovr+pos; motor.overallOf faz o inverso.

## Engine (global Engine; também module.exports)
- constantes: FORMS (inclui 4-4-2, 4-3-3, 4-2-3-1, 3-5-2; cada slot [pos,f,g]), LINE, ATTRS, FX, FZ, DT, overallOf(pos,attrs)
- teamSpec = {name, short, kit, formation, lineup:[11 playerRef na ordem dos slots], bench:[playerRef], coach}
- playerRef = {id,name,num,pos,attrs,ovr,height,foot,app,isUser}
- createMatch(home, away, {halfDur /*s reais por tempo*/, userTeam, difficulty:0..4, live:bool, subs:true, userSubIn: minuto|null}) -> m
- step(m, dt); setInput(m, input) (só live)
  input = {mx,mz /*mundo, |v|<=1*/, sprint, pass, through, lob, shootHeld, shootPower /*null ou 0..1 ao soltar*/, tackle, slide, call /*pedir a bola*/,
    passPower /*junto de pass/through/lob: null = automático (toque rápido), 0..1 = força ao soltar*/, passHold /*s com o dedo no botão, adianta a preparação até 0,08*/,
    passKind, passLoad /*passe sendo carregado agora: qual e 0..1; só para m.passHint*/}
  passPreview(m, kind, força) -> {bx,bz,x,z,y,target,chao:true} | null   ponto de chegada do passe carregado
  passeEm(m) -> {x,z,v,safe..} | null e afina(m): bola já a caminho do usuário refeita para o ponto futuro (só entre cortes; js/moments.js)
- m: {t, minute /*0..90+*/, half, phase:'kickoff|play|deadball|goal|halftime|fulltime', restart:{kind,team,x,z}|null, score, stats[2], teams[2],
  players[], ball:{x,y,z,vx,vy,vz,owner}, userPlayer, userRating, log[], finished}
- jogador em campo p: {ref,team,slot,pos,line,x,z,vx,vz,fx,fz /*direção do corpo*/, onPitch, isUser, energy,
  act:{name,t,dur}|null, hasBall, card}
  act.name ∈ pass, shoot, lob, header, control, peito, coxa, dom_alto, sola, dom_lado, tackle, slide, fall, dive_l, dive_r, save, punch, catch, throwin, celebrate, sad . Locomoção (idle/jog/run/sprint) o render deduz da velocidade.
- log: {type:'goal|shot|save|post|foul|yellow|red|offside|corner|throwin|goalkick|freekick|penalty|sub|halftime|fulltime|chance', minute, team, name, id, assist, text}
- result(m) -> {score, stats:[{shots,sot,passes,passOk,poss /*0..100*/,tackles,corners,fouls,offsides,yellow,red}], events:log filtrado,
  players:[{id,team,name,rating,goals,assists,shots,sot,passes,passOk,tackles,saves,minutes,yellow,red}], user:{mesmos campos}|null}
- simulateToEnd(m): conclui rápido.

## Rating (global; também module.exports) — js/rating.js, carregado antes de engine.js
- Tabela única da nota por posição (TABLE: valor do lance x peso). Motor, simulação e Melhores momentos usam a mesma; não some nota por fora dela.
- No motor: rate(m, p, delta, texto, chave?) procura a chave pelo texto (Rating.keyOf); texto novo vale peso 1 até entrar em TABLE ou KEY. p.why guarda o acumulado.
- fromStats(pos, stats, {gf, ga, min, bonus, noise}) -> {rating, why} para partida sem motor ao vivo.
- whyList(why, max) -> [{key, text, n, delta}] ; focus(pos) -> o que mais pesa na posição. result().players[] e user trazem também intercepts, cuts, key, lost e why.
- CAL.live / CAL.sim: [ajuste por 90 min, ganho] por grupo de posição, medidos para média 6,65 e desvio 0,85.

## Players3D (global)
- load() -> Promise ; create({ref, kit, isGK, quality}) -> {root:THREE.Group, update(p, m, dt, camera), dispose()}
- update posiciona root em (p.x,0,p.z), gira para (fx,fz), mistura animações por velocidade e toca p.act.
- app = {skin:0..5, hair:0..9 (estilo), hairColor:0..5, beard:0..3, boots:0..7, sleeves:'curta'|'longa'}
- createPreview(canvas, {ref,kit}) -> {set({ref,kit}), dispose()} : jogador girando em pose parada, para o menu.
- Clipes de cena (cenas, entrevista). Uso: `p.act = {name, t, dur}`; quem anima avança `t` (só importa nos que não são laço).
  Laço, corpo inteiro: `talk` (em pé falando com as mãos), `sit` (sentado, altura do assento ~0,45 m), `sit_talk` (sentado falando), `listen` (em pé, braços cruzados).
  Laço, só tronco e braços, pernas seguem a velocidade (parado ou andando): `wave` (acena), `clap` (aplaude), `hold` (bola nas mãos à frente da barriga), `hold_side` (bola debaixo do braço direito), `ask` (pede a bola, mão no peito e braço aberto).
  Uma vez: `point` (aponta à frente, 1,2 s), `shake` (aperto de mão, 1,4 s), `place` (abaixa e põe a bola no chão, 1,4 s; solta em t/dur = 0,55), `pickup` (pega a bola do chão, 1,4 s; pega em 0,45).
  `p.calm = true` usa a caminhada calma de passeio; velocidade natural 1,2 m/s. `p.seat = metros` sobe ou desce o quadril do sentado.
  `api.bone(nome)` -> Vector3 mundial de 'head','handL','handR','footL','footR','hips' após o update: use para prender bola e microfone.
  `api.face({talk, mood})` -> boca e expressão (só no LOD 0): talk 0..1, null = automático; mood 'grito'|'feliz'|'triste'|'esforco'|'folego'|null, undefined = pela ação. Pisca sozinho. Nas cenas, `view.closeup` garante o LOD 0 até 6 m e quem tem a legenda (`say.who` ou `say.actor`) mexe a boca.
- Domínios (r5): `peito` (bola a 1,2–1,66 m), `coxa` (0,96–1,24), `dom_alto` (pé alto, 0,55–0,84), `sola` (rasteira, parado), `dom_lado` (por dentro, saindo para o lado) e `control`. Alturas para 1,80 m; tabela `DOM` no motor.
  O motor planeja o toque em `p.dom = {name, t, x, z, bx, bz, y, dy, cx, cz, at, go}` (prepDom/moveDom) e começa a ação `at` s antes; o toque cai em `ACT[nome].at` do clipe. `act.k = {dy: salto extra (m), mir: sai para a direita}`. Depois do toque a bola já é do jogador e desce por gravidade.
- Contrato de fase mantido: `p.gph` (passada, 0 = pé esquerdo mais à frente) e `at` em ACT (contato do motor -> fase do clipe).
## Stadium3D (global)
- build(scene, renderer, {home, away, quality, time:'dia|tarde|noite', capacity, competition?, label?, decisive?}) -> {update(dt, m), onEvent(e), dispose(), pontos, esconde, festa, wave} : gramado, linhas, gols/redes, arquibancada, torcida, luzes, placas, céu.
  Luzes da cena são deste módulo (direcional principal com castShadow em quality alta).
  Decisão (mosaico, papel picado, sinalizadores): `decisive:true` ou competition/label com final, semifinal, decisão ou clássico.
- `stadium.pontos`: onde encenar na beira do campo. Cada ponto é {x, z, y, fx, fz} (fx, fz = para onde olha); vale para qualquer tamanho de estádio. O banco fica do lado z positivo; o da casa em x negativo.
  `banco[]` e `bancoVisitante[]` (assentos, y = altura do piso), `tecnico`, `tecnicoVisitante`, `sub` e `subVisitante` (quem espera para entrar), `quarto` (4º árbitro com a placa; `quarto.mesa`), `tunel`, `entrevista` (`entrevista.painel` {x, z, w, h}, câmera em z menor), `torcidaCasa` e `torcidaVisitante` (na grama, junto às placas; `.arquibancada` = ponto da torcida para onde jogar a camisa), `limite.z` (até onde a câmera cabe em frente aos bancos).
- `stadium.esconde(quem, sim = true)`: tira de cena a figura parada quando a cena põe um Players3D no lugar; false devolve. quem: 'tecnico', 'tecnicoVisitante', 'banco', 'bancoVisitante', 'quarto'.
- `stadium.festa({bandeirao, mosaico, papel, sinalizador, fumaca})`: segundos de cada efeito. onEvent já cuida de gol, defesa, trave e fim de jogo; com 3 gols ou mais de desvantagem em casa, a torcida sai a partir dos 65 min.
- `js/stadium-props.js` (StadiumProps.build(cx)) monta a beira do campo; sem ele ou sem os assets, o estádio abre do mesmo jeito, sem esses itens.
## CameraRig (global)
- create(camera) -> {mode, setMode(id), update(dt, m), basis() -> {fwd:{x,z}, right:{x,z}}} ; setFree(bool), free, orbit(dx, dy, zoom), orbitEnd() ; MODES=[{id,label}], o primeiro é o padrão ('bola')
## HUD (global): mount(rootEl, {m,home,away,competition,settings}) -> {update(m,dt), event(e), input(), destroy()}
## Match (global)
- start({home, away, userTeam, userSubIn, venue:{stadium,capacity,time}, competition, settings}) -> Promise<{result, aborted}>
  cria renderer em tela cheia, laço, pausa, intervalo, fim. settings = {matchMinutes, difficulty, camera, quality:'baixa|media|alta', sound:bool, side:'direita'|'esquerda'}
  matchMinutes = minutos reais da partida inteira (halfDur = matchMinutes*30 s).

## Career (global; também module.exports) — C é JSON puro
- newCareer({name, pos, foot, height, app, country, division, clubId, settings}) -> C  | startOffers({division,pos}) -> [{clubId,...}]
- C.settings como acima; C.user {id,name,pos,foot,height,app,num,ovr,attrs,age,value,energy,form,condition}; C.clubId; C.season; C.week; C.date
- C.rel = {coach, fans, mates} 0..100
- clubById(C,id), squad(C,clubId), table(C, division), fixtures(C, {clubId?, division?}), nextFixture(C), topScorers(C,division)
- selection(C, fixture) -> {status:'titular'|'banco'|'fora', reason /*fala do técnico*/, competition:[{player,score}], subInMinute, formation, lineup, bench}  (o TÉCNICO decide; o jogador NUNCA escolhe)
- matchSpec(C, fixture) -> argumento pronto para Match.start (sem settings)
- applyResult(C, fixture, result) -> relatório {rating, xp, attrGains, relDelta:{coach,fans,mates}, money, news:[], objectives:[]} ; também simula os demais jogos da rodada e avança o calendário
- simulateMatch(C, fixture) -> result (sem jogar, via modelo estatístico rápido)
- training: trainingPlans(), setTraining(C, plan), train(C, drillId) -> {msg, gains}
- upgrades: spendPoint(C, attr) ; C.user.points
- offers(C), acceptOffer(C,id), rejectOffer(C,id), requestTransfer(C) ; availableNumbers(C), requestNumber(C,n) -> {ok,msg}
- talk(C, choiceId) conversas com técnico/imprensa: pendingTalks(C) -> [{id,who,text,choices:[{id,text}]}]
- news(C), objectives(C), career stats: C.stats (por temporada), awards(C)
- endSeason tratado dentro de applyResult: relatório.seasonEnd = {...} ; acesso/rebaixamento entre A-B-C-D
## Save (global): await Save.load() -> C|null ; Save.save(C) ; Save.clear()
## Ordem no index.html
lib/three, lib/GLTFLoader, lib/SkeletonUtils, data/serie-a..d, assets/*, save, engine, career, players3d, stadium, camera, hud, match, app

## Scenes (global; js/scenes.js + css/scenes.css) — cutscenes
- `Scenes.mount(host, {quality, bg, lights:true})` -> {scene, camera, renderer, dir, dispose()} : palco próprio FORA da partida (canvas dentro de host + laço). Ex.: entrevista, ônibus. Chame `await Players3D.load()` antes. `lights:false` para luz própria.
- `Scenes.director({scene, camera, host})` -> dir : só o diretor, para quem já tem cena e laço (a partida usa assim; chame `dir.update(dt)` por quadro).
- `dir.actor(id, spec)` -> ator. spec = {ref, kit, isGK, quality, x, z, face:[fx,fz]} cria o modelo; {view, model} empresta um que já existe.
  Ator: `place(x,z,fx,fz)`, `walk(x,z,vel=1.5)`, `face(x,z)` (vira para o ponto), `look([x,y,z]|id|null)`, `act(nome,dur)`, `hold(nome,fase 0..1)` (pose congelada; `hold(null)` solta; 'catch' em 1 = braços segurando a bola), `hands()` -> Vector3 entre as mãos, `show(bool)`, `x`,`z`,`model`.
- `await dir.play(batidas, {skip:true})` -> {skipped, choice} ; `choice` = id da última pergunta. Batida:
  `{dur, run(dir), cam, say:{who,text}, ask:{title, options:[{id,text,sub?}], auto:s, def:id}, tick(dir,t)}`
  `cam` fixa: {at:[x,y,z], look:[x,y,z]|id, fov, to:{at,look,fov}} (move durante `dur`). `cam` de ator: {on:id, ang:graus a partir da frente, dist, h, lookH=1.55, fov=30, spin:graus/s}. Sem `cam`, mantém a anterior.
  `ask` espera a resposta (ou `auto` s) e ignora `dur`. Batida pode ser função `(dir, ultimaEscolha) => batida | [batidas] | null`, resolvida na hora: use para ramificar.
  Toque fora dos botões ou Enter pula até a próxima pergunta (ou o fim); `run` das batidas puladas ainda roda.
- **Corrida com peso** (r6): `a.corre(alvo, {vel, ac, fr, curva, espera, slot})`: alvo = `[[x,z],...]` (caminho em curva), `[x,z]` ou id de ator + `slot:[frente, direita]` para correr ao lado dele. `a.ritmo(vel, ac)` muda o passo, `a.desliza(atrito)` escorrega, `a.encara(ponto|id)` vira o corpo andando devagar, `a.embala(vx, vz)` já entra correndo, `a.futuro(s)` prevê a posição. `a.peso` alto = os outros desviam; `a.raio` menor = pode abraçar; `a.perto = true` = rosto em detalhe.
- **Sequência de planos** (r6): `dir.cut([planos], alvo)` ou, na batida, `{dur, cut:[planos], alvo}`. Alvo = id ou `[ids]`. Plano = nome de `Scenes.PLANOS` ('frente', 'baixa', 'lateral', 'costas', 'rosto', 'medio', 'orbita', 'grua', 'reacao') ou `{p, dur, alvo, ...ajustes}`, ou fixo `{at, look, fov, to, dur}`.
  Ajustes: `ang` (0 = de frente, 90 = de lado, 180 = por trás), `dist`, `h`, `lookH`, `fov`, `mola` (peso em s), `mao` (tremor), `gira`/`sobe`/`avanca` por segundo, `alem` (olha adiante do alvo), `neutro` (não prende o lado).
  O diretor escolhe lado, ângulo e distância: mantém o lado entre cortes (180°), exige mudança real de ângulo ou tamanho, evita placas, rede e gente na frente, e a câmera sobe se alguém tapar. O corte cai na pisada depois de `dur`, ou no acento: `dir.marca()` (aceita antecipar 0,45 s) e `dir.marca(true)` (corta já). O último plano fica até o fim da batida. `dir.foco` = ponto olhado (foco da lente); `dir.lado` = lado da câmera (+1 = direita de quem corre).
  Ex.: `dir.play([{ dur: 5, cut: ['frente', { p: 'rosto', dur: 1.4 }, 'grua'], alvo: 'eu', run() { eu.corre([[30, 0], [44, 20], [30, 32]], { vel: 6 }); } }])`.
- **Gol**: `cenas.goal(quem, depois, {festa})` atende todos os gols (longa para o usuário, curta para os outros). Tabela `FESTAS` em scenes.js. Gestos sobre a corrida: `fe_punho fe_dedo fe_orelha fe_chama fe_aviao fe_ceu fe_escudo fe_ombro fe_ombro2`; corpo inteiro: `fe_salto fe_joelho fe_ergue fe_pulinho fe_abraco gk_chao`. `act.ph0` e `act.rt` = fase inicial e ritmo do gesto.
- Partida: `Scenes.forMatch(ctx)` monta entrada em campo, pênalti (pedir para bater) e comemoração do usuário. `opts.scenes === false` ou `settings.scenes === false` desliga. `Engine.setTaker(m, p)` troca o cobrador. `opts.rel` = {coach, fans, mates}. `result.penAsk` = {asked, got, taken, scored}.

## Cenas de jogo (js/scenes.js, dentro de forMatch)
- Gatilhos: `event('sub')` -> substituição (usuário saindo, entrando com o técnico, ou curta para companheiro); chute perigoso do time do usuário que não entra -> quase gol + técnico; gol a partir dos 70' ainda perdendo (até 2) ou empatando -> `resgate` (busca a bola na rede) no lugar da festa; `cenas.fim(result)` antes do painel final -> vitória, empate, derrota, e na mesma sequência prêmio de melhor em campo (usuário) ou título.
- Opções: `settings.scenes` = 'todas' | 'gols' | 'nenhuma' (false desliga tudo, inclusive a conversa do pênalti). Em Melhores momentos só entram gol e fim de jogo.
- `cenas.K` para outras cenas: `pode(tipo, livre)` e `conta(tipo)` (máximo por partida e 45 s de intervalo), `pessoa('tecnico'|'quarto'|'premio')`, `atleta(id, jogador)`, `resto(x, z, raio)` (os demais seguem andando longe do quadro), `para(a, x, z)`, `gesto(a, nome, dur)`, `cumprimenta(a, b, 'bate'|'aperta')` (palmas coladas; ficar a ~0,84 m, 0,2 m para o lado), `prende(obj, a, 'duas'|'direita'|'braco')` (usar em `pos`), `tarja(html)`, `limpa()`.
- Batida ganhou `pos(dir, t, dt)`: roda depois da pose do quadro (objetos nas mãos), e `lado` (+1 = câmera à direita de quem corre). `walk(x, z, vel, k)`: k = freada na chegada.
- Clipes novos em ACT: placa, trofeu, trofeu_alto, taca, entrega, recebe, bate_mao, abraco, bola_vamos, vamos, palmas_alto, maos_cabeca, maos_joelho, maos_cintura, senta_chao, reclama, aquece. `kit.calca` pinta a perna (agasalho da comissão).
- `matchSpec().decide` = {nome, vantagem, empate} | null: a partida pode dar o título (final ou liga já matemática).

## Scenes2 (js/scenes2.js): briga, cartão e camisa
`Scenes2.junta(cenas, ctx)` embrulha o objeto de Scenes.forMatch (mesma API; `K.pode/conta` valem para as duas). `cenas.briga({on, por, sev})` (confusão depois da falta), `cenas.advertencia({p, red, dois})` (cartão), `cenas.camisa()` (camisa para a torcida; entra no lugar de `fim` quando o usuário fez o gol que decidiu). `cenas.dir2` = diretor dessas cenas.
- Corpo: `view.maos = {L, R: {p: () => Vector3, n: palma, d: dedos, cot: cotovelo, v}}` prende a mão a um ponto do mundo; `view.jeito = {tronco, cabeca}` em graus; `view.dedos` = forma da mão. `model.joint(j, out, [dx,dy,dz])` dá um ponto do corpo do outro. `ator.guia = (dt, v) => {}` = movimento próprio.
- Motor: `Engine.advertir(m, p)` dá amarelo fora do lance (o segundo expulsa). `result.penAsk.briga = {papel, escolha: 'encarar'|'deixar', cartao, expulso}` e `penAsk.camisa` entram em Career.applyResult.

## Imagem: luz, cor e etapa final (js/grade.js, js/imagem.js)
- `Grade.apply(renderer, "dia"|"tarde"|"noite"|"estudio"|exposição)` define a curva de tom própria e a exposição (Grade.EXP). Stadium3D já chama. Cenário sem estádio: Grade.apply + Grade.lights(cena) + `Imagem.estudio(renderer, cena)` (reflexo; descarte o retorno no fim). Não trocar toneMapping direto.
- `Imagem.create(renderer, {look, quality})` -> {render(scene, camera), ajusta(), escala(e), dof(dist, força), rastro(k), corte(), aquece(scene, camera), dispose()}. Na partida o renderer desenha num alvo linear HDR com MSAA e a curva de tom roda na composição. Baixa, ou aparelho sem meia precisão: direto na tela.
- O que o estádio segue: luzes, exposição e ambiente ficam em `buildLights` (dono: imagem). Cores de shader em espaço linear, SEM curva própria; ShaderMaterial termina com `<tonemapping_fragment>` e `<encodings_fragment>`. Brilho acima de ~1,6 linear entra no brilho dos refletores: LED e placa até 1,2, lâmpada 4 ou mais. Não usar toneMapped:false para "acender" algo.
- `scene.userData.luz` = {look, solEm(x, z), mapa, sombras:[[dx, dy, dz, força]]}: direção até cada luz. `Imagem.sombras(scene)` projeta com isso as sombras dos jogadores (4 à noite; a do sol na média e na baixa) e o contato nos pés, numa chamada de desenho. O gramado fica em y = 0, escreve profundidade e, à noite, não recebe o mapa de sombra (receiveShadow falso). O que ficar rente ao chão (tufos, tinta) usa renderOrder 0.
- `stadium.setShadowFocus(x, z, r = 30)`: r menor = sombra mais nítida num close.
- Níveis: settings.quality 'auto' | 'baixa' | 'media' | 'alta' | 'ultra'. `Imagem.nivel(q)` resolve 'auto' por medição (guardada no aparelho). Stadium3D e Players3D recebem o nível já resolvido, 'ultra' inclusive.
- Materiais do jogador: `Imagem.pele`, `Imagem.cabelo`, `Imagem.pano` (onBeforeCompile, encadeia com o shader do uniforme). `Players3D.vivos` = jogadores montados; `api.sombra(bool)` liga a mancha antiga (usada onde não há Imagem.sombras).

## Interview (js/interview.js)
`Interview.play({root, ref, kit, questions, say(id), low}) -> Promise<{answered, skipped}>`: cena 3D da zona mista. `questions` = `Career.pendingTalks(C)` com `role === 'imprensa'`; `say` = `Career.talk(C, id)`. O app abre depois do pós-jogo e pela mensagem da imprensa no início. Pular deixa as perguntas pendentes até a próxima rodada. `palco` = 'mista' | 'campo' | 'coletiva' (vem em cada conversa). `say` pode devolver `reply` (reação do repórter) ou `follow` (nova pergunta). O banco fica em `js/data/perguntas.js`; `C.perg` guarda as últimas 45 usadas.
`matchSpec.memoria` (`C.cenasMem`) guarda as últimas comemorações; em final, `decide.empate` já traz quem leva nos pênaltis (`C.penFin`).

## Entrega 3, jogo
- `setInput`: `skill` (toque) = drible pelo analógico (`SKILL` em engine.js; `p.sk` = drible em curso); `shootTipo` = `normal` | `colocado` | `rasteiro`, junto de `shootPower`. `shotPreview(m, força, tipo)`.
- `Engine.promete(m, true, espera)`: o time do usuário deve o passe a ele por até 7 s (`m.promessa`); quem tem a bola não chuta. `setLive(m, false)` limpa.
- Melhores momentos: `mom.call` monta cartão e marcas; `mom.conta(real)` devolve true enquanto a partida espera; `mom.pula()`; `mom.guia(real)` some com as marcas.
