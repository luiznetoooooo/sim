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
  input = {mx,mz /*mundo, |v|<=1*/, sprint, pass, through, lob, shootHeld, shootPower /*null ou 0..1 ao soltar*/, tackle, slide, call /*pedir a bola*/}
- m: {t, minute /*0..90+*/, half, phase:'kickoff|play|deadball|goal|halftime|fulltime', restart:{kind,team,x,z}|null, score, stats[2], teams[2],
  players[], ball:{x,y,z,vx,vy,vz,owner}, userPlayer, userRating, log[], finished}
- jogador em campo p: {ref,team,slot,pos,line,x,z,vx,vz,fx,fz /*direção do corpo*/, onPitch, isUser, energy,
  act:{name,t,dur}|null, hasBall, card}
  act.name ∈ pass, shoot, lob, header, control, tackle, slide, fall, dive_l, dive_r, catch, throwin, celebrate, sad . Locomoção (idle/jog/run/sprint) o render deduz da velocidade.
- log: {type:'goal|shot|save|post|foul|yellow|red|offside|corner|throwin|goalkick|freekick|penalty|sub|halftime|fulltime|chance', minute, team, name, id, assist, text}
- result(m) -> {score, stats:[{shots,sot,passes,passOk,poss /*0..100*/,tackles,corners,fouls,offsides,yellow,red}], events:log filtrado,
  players:[{id,team,name,rating,goals,assists,shots,sot,passes,passOk,tackles,saves,minutes,yellow,red}], user:{mesmos campos}|null}
- simulateToEnd(m): conclui rápido.

## Players3D (global)
- load() -> Promise ; create({ref, kit, isGK, quality}) -> {root:THREE.Group, update(p, m, dt, camera), dispose()}
- update posiciona root em (p.x,0,p.z), gira para (fx,fz), mistura animações por velocidade e toca p.act.
- app = {skin:0..5, hair:0..9 (estilo), hairColor:0..5, beard:0..3, boots:0..7, sleeves:'curta'|'longa'}
- createPreview(canvas, {ref,kit}) -> {set({ref,kit}), dispose()} : jogador girando em pose parada, para o menu.
## Stadium3D (global)
- build(scene, renderer, {home, away, quality, time:'dia|tarde|noite', capacity}) -> {update(dt, m), onEvent(e), dispose()} : gramado, linhas, gols/redes, arquibancada, torcida, luzes, placas, céu.
  Luzes da cena são deste módulo (direcional principal com castShadow em quality alta).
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
