/* Rede social da carreira (aba Notícias). Global `Social`; também module.exports.
 *   Social.html(C)    -> HTML do feed, dentro de <div class="sn">
 *   Social.act(C, v)  -> trata data-a="sn"; true quando a tela precisa ser redesenhada
 *   Social.sync(C)    -> guarda nota/gols do último jogo e a variação de seguidores. html() já chama;
 *                        chamar também logo depois de Career.applyResult deixa o feed mais preciso.
 * A rede se chama Arquiba (nome fictício). As fotos dos posts são renderizadas aqui com os modelos de Players3D,
 * uma por vez, depois que o HTML entra na página; ficam só na memória. Sem WebGL, entra a arte com a camisa.
 * Nada é sorteado: cada postagem sai de um hash do fato que a gerou, então não muda ao redesenhar.
 * Todas as contas são fictícias. Em C.social ficam só curtidas, respostas e um resumo curto dos jogos. */
var Social = (() => {
'use strict';
const inNode = typeof module !== 'undefined' && module.exports;
let K0 = null;
function K() { if (K0) return K0; if (typeof Career !== 'undefined') K0 = Career; else if (inNode) K0 = require('./career.js'); return K0; }

/* ---------- utilidades ---------- */
const DAY = 864e5, clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const esc = v => String(v == null ? '' : v).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const hash = s => { let h = 2166136261; s = String(s); for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } h ^= h >>> 15; h = Math.imul(h, 2246822507); return (h ^ (h >>> 13)) >>> 0; };
const h01 = s => hash(s) / 4294967296;
const slug = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]/g, '');
const ms = d => { const t = Date.parse(String(d).slice(0, 10) + 'T00:00:00Z'); return isNaN(t) ? 0 : t; };
const nota = v => (+v).toFixed(1).replace('.', ',');
const cap = s => s.charAt(0).toUpperCase() + s.slice(1);
const pl = (n, a, b) => n + ' ' + (n === 1 ? a : b);
const WD = ['domingo', 'segunda-feira', 'terça-feira', 'quarta-feira', 'quinta-feira', 'sexta-feira', 'sábado'];
const wday = d => WD[new Date(ms(d)).getUTCDay()];
const noDia = d => (/^(dom|sáb)/.test(wday(d)) ? 'no ' : 'na ') + wday(d);
function short(n) { n = Math.max(0, Math.round(n)); if (n >= 1e6) return (n / 1e6).toFixed(n >= 1e7 ? 0 : 1).replace('.', ',').replace(',0', '') + ' mi'; if (n >= 1e4) return Math.round(n / 1e3) + ' mil'; if (n >= 1e3) return (n / 1e3).toFixed(1).replace('.', ',').replace(',0', '') + ' mil'; return String(n); }

/* ---------- gramática dos clubes ---------- */
const FEM = new Set(['chapecoense', 'pontepreta', 'ferroviaria', 'aparecidense', 'tunaluso', 'juazeirense', 'tombense', 'portuguesa', 'portuguesarj', 'interdelimeira', 'caldense', 'desportivaferroviaria', 'abecat']);
const fem = n => FEM.has(slug(n));
function gram(name) { const f = fem(name); return { n: name, o: (f ? 'a ' : 'o ') + name, O: (f ? 'A ' : 'O ') + name, d: (f ? 'da ' : 'do ') + name, e: (f ? 'na ' : 'no ') + name, a: (f ? 'à ' : 'ao ') + name, p: (f ? 'pela ' : 'pelo ') + name }; }
/* Manchetes prontas de career.js usam sempre "o": acerta o artigo quando o clube é feminino. */
function fixText(t, names) {
  t = String(t || '');
  for (const n of names) if (fem(n) && t.includes(n)) for (const [a, b] of [['do', 'da'], ['no', 'na'], ['ao', 'à'], ['pelo', 'pela'], ['o', 'a'], ['O', 'A']]) t = t.split(' ' + a + ' ' + n).join(' ' + b + ' ' + n).replace(new RegExp('^' + a + ' ' + n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')), b + ' ' + n);
  return t.replace(/(\d+) (jogo|gol)\(s\)/g, (_, k, w) => pl(+k, w, w + 's'));
}

/* ---------- fotos (fila preguiçosa; ver estúdio no fim do arquivo) ---------- */
const PH = {}, SHOT = {};               // especificação e imagem pronta por chave
function phKey(o) { const u = o.ref || {}, key = 'p' + hash([o.k, u.id, u.num, u.name, u.height, JSON.stringify(u.app || 0), JSON.stringify(o.kit), JSON.stringify(o.op || 0), o.seed || 0].join('|')).toString(36); PH[key] = o; return key; }
const phImg = (key, cl) => `<img class="ph ${cl || ''}" data-ph="${key}" alt="" decoding="async"${SHOT[key] ? ` src="${SHOT[key]}"` : ''}>`;

/* ---------- contas fictícias ---------- */
const PRESS = { id: 'jornal', name: 'Correio do Gramado', user: 'correiodogramado', kind: 'press', ok: 1, ini: 'CG', bg: '#1c3f94' };
const PUNDIT = { id: 'coment', name: 'Nando Prancheta', user: 'nandoprancheta', kind: 'press', ok: 1, ini: 'NP', bg: '#7a2fa0' };
const FANS = [['Bia da Arquibancada', 'biadaarquiba'], ['Seu Osvaldo', 'osvaldo.radinho'], ['Dani Portão 4', 'daniportao4'], ['Léo Bandeirão', 'leobandeirao'], ['Tia Neide', 'neide.dobolo'], ['Juca do Tambor', 'jucatambor'], ['Rafa Setor Leste', 'rafasetorleste'], ['Vô Tonho', 'votonho58'],
  ['Carol Escanteio', 'carolescanteio'], ['Beto Resenha', 'betoresenha'], ['Mari Meia Cancha', 'marimeiacancha'], ['Zeca do Pastel', 'zecadopastel'], ['Lu na Geral', 'lunageral'], ['Tuca Impedido', 'tucaimpedido'], ['Nina Contra-ataque', 'ninacontra'], ['Dudu da Kombi', 'dudukombi'], ['Gabi Chute Forte', 'gabichuteforte'], ['Seu Moacir', 'moacir.do.bar'], ['Rê Camisa 12', 'recamisa12'], ['Paulinha Zona Mista', 'paulinhazm']];
const FBG = ['#c2410c', '#0e7490', '#7c3aed', '#b91c5c', '#1d4ed8', '#92600a', '#0f766e', '#9f1239'];
const ini = n => { const p = String(n).replace(/[^\p{L}\d ]/gu, ' ').trim().split(/\s+/).filter(w => !/^(da|do|de|na|no)$/i.test(w)); return ((p[0] || '?')[0] + (p[1] ? p[1][0] : '')).toUpperCase(); };
function fanAcc(i) { const f = FANS[i % FANS.length]; return { id: 'f' + (i % FANS.length), name: f[0], user: f[1], kind: 'fan', ini: ini(f[0]), bg: FBG[hash(f[1]) % FBG.length] }; }
const kitOf = c => (c && c.kits && c.kits[0]) || {};
const clubAcc = c => ({ id: 'c-' + c.id, name: c.name, user: slug(c.name) + '.clube', kind: 'club', ok: 1, kit: kitOf(c) });
const userAcc = (C, c) => ({ id: 'user', name: C.user.name, user: (slug(C.user.name) || 'camisa') + C.user.num, kind: 'me', ok: 1, kit: kitOf(c), num: C.user.num, face: phKey({ k: 'rosto', ref: C.user, kit: kitOf(c) }) });
const mateAcc = (p, c) => ({ id: 'p-' + p.id, name: p.name, user: slug(p.name) + (p.num || ''), kind: 'mate', ok: 1, kit: kitOf(c), num: p.num });

/* ---------- modelos de texto ----------
 * x: { N nome, n camisa, me/op gramática dos clubes, gf, ga, sc placar, r nota, g gols, a assistências, day, st estádio, pos posição, rd rodada } */
const T = {
  clubWin: [x => `Fim de jogo e vitória ${x.me.d}! ${x.sc} contra ${x.op.o}. Obrigado pela força, torcida.`, x => `Três pontos na conta. ${x.me.O} vence ${x.op.o} por ${x.sc}.`, x => `Apito final! ${x.sc}. Vitória para comemorar em família.`, x => `Trabalho, entrega e resultado. ${x.me.O} bate ${x.op.o}: ${x.sc}.`, x => `É vitória ${x.me.d}! O time volta para casa com ${x.sc} no placar.`, x => `Que noite para a nossa gente. ${x.sc} em cima ${x.op.d}.`],
  clubDraw: [x => `Fim de jogo. ${x.me.O} e ${x.op.o} ficam no ${x.sc}.`, x => `Tudo igual: ${x.sc}. Seguimos trabalhando.`, x => `Um ponto na tabela. Empate em ${x.sc} com ${x.op.o}.`, x => `Jogo encerrado, ${x.sc}. Obrigado a quem apoiou até o fim.`, x => `Igualdade no placar contra ${x.op.o}. Foco na próxima.`],
  clubLoss: [x => `Fim de jogo. ${x.op.O} vence por ${x.sl}. Vamos levantar a cabeça.`, x => `Não foi o resultado que queríamos. ${x.sl} para ${x.op.o}.`, x => `Apito final com derrota: ${x.sl}. A resposta vem no trabalho.`, x => `Resultado adverso contra ${x.op.o}. Obrigado a cada torcedor que esteve com a gente.`, x => `Hoje não deu. Seguimos juntos, na boa e na ruim.`],
  pressWin: [x => `${x.me.O} vence ${x.op.o} por ${x.sc} e soma pontos importantes. Leia a análise completa.`, x => `Vitória segura ou sufoco? Os números de ${x.me.n} ${x.sc} ${x.op.n}.`, x => `Deu ${x.me.n}: ${x.sc} contra ${x.op.o}. Veja quem se destacou.`, x => `${x.me.O} aproveita as chances e supera ${x.op.o}.`, x => `Resultado de peso: ${x.me.n} ${x.sc} ${x.op.n}.`],
  pressDraw: [x => `${x.me.O} e ${x.op.o} empatam em ${x.sc} em jogo equilibrado.`, x => `Ninguém saiu satisfeito: ${x.sc} entre ${x.me.n} e ${x.op.n}.`, x => `Empate em ${x.sc} deixa tudo como estava na briga por posições.`, x => `Muita disputa no meio e pontos divididos entre ${x.me.n} e ${x.op.n}.`],
  pressLoss: [x => `${x.op.O} leva a melhor sobre ${x.me.o}: ${x.sl}.`, x => `${x.me.O} perde para ${x.op.o} e vê a pressão aumentar.`, x => `Erros custam caro e ${x.me.o} sai de campo sem pontuar.`, x => `${x.op.n} ${x.sl} ${x.me.n}: o que deu errado?`, x => `Rodada difícil para ${x.me.o} contra ${x.op.o}.`],
  pressStar: [x => `${x.N} foi o nome do jogo contra ${x.op.o}. Nota ${x.r}${x.fez}.`, x => `Atuação de gala de ${x.N}: nota ${x.r} do Correio${x.fez}.`, x => `Quem segura ${x.N}? Camisa ${x.n} leva ${x.r} e sai sob aplausos.`, x => `${x.N} decide de novo e ganha nota ${x.r} da nossa equipe.`],
  pundStar: [x => `Anotem na prancheta: ${x.N} entende o jogo um segundo antes dos outros. Nota ${x.r} foi até pouco.`, x => `Olhem a movimentação de ${x.N} sem a bola. É ali que o jogo contra ${x.op.o} se resolve.`, x => `Já vi muita promessa. Poucas jogam com a calma de ${x.N}.`, x => `${x.N} teve ${x.r}. Se mantiver o nível, essa divisão fica pequena.`],
  pundGood: [x => `Partida madura de ${x.N}. Não apareceu em todo lance, mas quase não errou. Nota ${x.r}.`, x => `${x.N} fez o simples muito bem contra ${x.op.o}. É assim que se ganha confiança.`, x => `Gostei de ${x.N}. Falta arriscar mais no último terço.`, x => `Nota ${x.r} para ${x.N}. Regularidade vale mais que lance de efeito.`],
  pundOk: [x => `${x.N} ficou no meio do caminho: correu, ajudou, mas faltou decidir. Nota ${x.r}.`, x => `Jogo discreto de ${x.N}. O espaço estava entre as linhas e pouca gente viu.`, x => `Dá para cobrar mais de ${x.N}. Potencial tem de sobra. Nota ${x.r}.`, x => `Contra ${x.op.o} faltou ${x.N} pedir mais a bola.`],
  pundBad: [x => `Dia apagado de ${x.N}. Acontece. O que importa é a resposta no próximo jogo. Nota ${x.r}.`, x => `${x.N} sentiu a marcação ${x.op.d}. Precisa soltar a bola mais rápido.`, x => `Nota ${x.r} para ${x.N}. Banco, treino e cabeça no lugar resolvem.`, x => `Não crucifiquem ${x.N}. Mas que foi mal hoje, foi.`],
  pundTeam: [x => `O placar de ${x.sg} contra ${x.op.o} conta só metade da história. A outra metade está no meio-campo.`, x => `Prancheta aberta: ${x.me.o} precisa de mais gente chegando na área.`, x => `Contra ${x.op.o}, o jogo mudou quando as linhas subiram dez metros.`, x => `Quem controlou a segunda bola controlou ${x.me.n} e ${x.op.n}. Revejam o lance do escanteio.`, () => `Laterais altos, volante preso, espaço nas costas. Já vi esse filme.`, x => `Gostei da pressão ${x.me.d} na saída de bola. Só não dá para sustentar por noventa minutos.`, () => `Três trocas de passe rápidas valem mais que trinta para o lado.`, x => `Futebol é detalhe. Um rebote mal afastado e a rodada muda de cara.`],
  fanStar: [x => `${x.N} joga demais! Que partida, que partida!`, x => `Podem renovar o contrato de ${x.N} por mais uns vinte anos, por favor.`, x => `Nota ${x.r}?? Cadê o resto? Isso foi 10 fácil.`, x => `Fui ao jogo pelo pastel e saí com autógrafo de ${x.N} na alma.`, x => `Já mandei fazer a camisa ${x.n}. Minha avó também quer uma.`, x => `Hoje ${x.N} colocou ${x.op.o} no bolso.`, x => `Guardem este post: ${x.N} vai longe.`, x => `Meu vizinho torce ${x.op.p} e desligou o wi-fi de tanta raiva. Obrigado, ${x.N}.`],
  fanGoal: [x => `GOOOOL de ${x.N}! Perdi a voz e não me arrependo.`, x => `Gol de ${x.N} e eu abracei três desconhecidos. Futebol é isso.`, x => `Revendo o gol de ${x.N} pela décima vez. Ainda arrepia.`, x => `${x.N} na rede. Pode tocar o hino da cidade.`, x => `Quando ${x.N} pegou na bola eu já levantei. Instinto de torcedor.`, x => `O cachorro da rua inteira latiu com meu grito no gol de ${x.N}.`],
  fanGood: [x => `Bom jogo de ${x.N}. É esse nível que a gente quer toda rodada.`, x => `${x.N} correu por dois. Raça não se ensina.`, x => `Tô gostando de ver ${x.N}. Humildade e bola no pé.`, x => `Menos holofote e mais bola: assim que se faz, ${x.N}.`, x => `Camisa ${x.n} jogou o fino. Segue assim.`, x => `Se todo mundo tivesse a vontade de ${x.N}, a gente brigava lá em cima.`],
  fanOk: [x => `${x.N} foi bem no básico. Quero ver chamar a responsabilidade.`, x => `Jogo morno de ${x.N}. Domingo que vem tem mais.`, x => `Nem brilhou, nem comprometeu. Nota ${x.r} tá justa.`, x => `Calma com ${x.N}, gente. Time se constrói com tempo.`, x => `Faltou um chute, uma tabela, um atrevimento. Vamos soltar esse futebol, ${x.N}!`],
  fanBad: [x => `${x.N}, meu parceiro, hoje a bola tava queimando no pé, hein?`, x => `Procura-se o futebol de ${x.N}. Visto pela última vez na rodada passada.`, x => `Nota ${x.r}... Bora treinar que a gente ainda acredita.`, x => `Hoje ${x.N} e a bola estavam brigados. Façam as pazes até a próxima.`, x => `Cobro porque sei que ${x.N} pode muito mais que isso.`, x => `Dia ruim todo mundo tem. Só não pode virar costume, ${x.N}.`],
  fanWin: [x => `${x.sc} e eu já tô vendo passagem para a final.`, x => `Segunda-feira de camisa ${x.me.d} no trabalho. Sem discussão.`, x => `Vitória é vitória. Quem quiser espetáculo que vá ao circo.`, x => `Minha pressão subiu, mas os três pontos também.`, x => `Que orgulho desse time! ${x.op.O} nem viu a cor da bola no fim.`, x => `Bolo de cenoura liberado para todo mundo. Ganhamos!`, x => `Eu avisei no grupo da família: hoje era nosso.`],
  fanDraw: [x => `Empate com gosto de quê? Ainda tô decidindo.`, x => `${x.sc}. Um ponto é um ponto, mas dava para ganhar.`, x => `Metade do bar reclamou, metade comemorou. Resumo do empate.`, x => `Se a bola na trave valesse meio gol, a gente era líder.`, x => `Empate fora de hora. Bora reagir na próxima.`],
  fanLoss: [x => `Vou desligar o celular e plantar umas couves. Até a próxima rodada.`, x => `Perder para ${x.op.o} dói mais na hora do cafezinho no trabalho.`, x => `Tristeza tem nome e placar: ${x.sl}.`, x => `Acabou o jogo e acabou meu apetite. Vamos reagir, time!`, x => `Apoio sempre, mas hoje faltou vontade.`, x => `Meu radinho pediu demissão depois dessa.`, x => `Derrota faz parte. Desistir, não. Semana que vem tô lá de novo.`],
  rivalWin: [x => `Obrigado pela visita, ${x.me.n}. Voltem sempre.`, x => `Alguém avisa ${x.me.a} que o jogo já acabou? ${x.sl} para nós.`, x => `Dormindo feliz hoje. ${x.op.n} ${x.sl}.`, x => `Respeito a camisa ${x.me.d}, mas hoje foi aula nossa.`],
  rivalLoss: [x => `Parabéns ${x.me.a}. Mas no returno a conversa é outra.`, x => `Perdemos, tudo bem. Só parem de cantar na minha janela.`, x => `${x.N} acabou com o meu fim de semana. Reconheço, joga muita bola.`, x => `Alguém marca o camisa ${x.n}? Pergunto para um time inteiro.`],
  mateWin: [() => `Vitória do grupo. Parabéns a todos pela entrega.`, x => `Três pontos importantes. Descansar e pensar no próximo.`, () => `Feliz demais com o resultado. Obrigado pelo apoio, torcida!`, () => `Trabalho recompensado hoje. Seguimos firmes.`, x => `Grande jogo da equipe contra ${x.op.o}. Vamos juntos!`],
  mateStar: [x => `Que partida, ${x.N}! Parabéns pelo jogo.`, x => `Jogar ao lado de ${x.N} facilita. Vamos por mais!`, x => `Boa, ${x.N}! O treino da semana apareceu no jogo.`],
  mateLoss: [() => `Hoje não deu. Cabeça erguida e trabalho.`, () => `Obrigado a quem apoiou até o fim. Vamos buscar no próximo jogo.`, () => `Derrota dói, mas o grupo é forte. Semana de muito treino.`],
  mateTrain: [x => `Mais um dia de trabalho. Foco no jogo contra ${x.op.o}.`, () => `Treino bom hoje, intensidade lá em cima.`, () => `Semana cheia para ajustar os detalhes. Bora!`, x => `Preparação forte para ${wdPrep(x)}.`, () => `Finalização, passe curto e muita risada no treino. Grupo unido.`],
  meStar: [x => `Noite para guardar na memória. Obrigado, torcida ${x.me.d}!`, x => `Que sensação! Esse resultado é de todo o grupo.`, () => `Trabalho, fé e bola no pé. Seguimos!`, x => `Sem palavras para o apoio de vocês. Vamos por mais!`],
  meGoal: [x => `Gol marcado e abraço em cada um de vocês. Vamos, ${x.me.n}!`, () => `Esse gol vai para a minha família.`, () => `Balançar a rede com essa torcida é outra coisa.`, () => `Mais um para a conta. Obrigado a quem me achou na área.`],
  meGood: [() => `Feliz com o desempenho. Dá para melhorar ainda mais.`, () => `Bom jogo do time. Descansar e voltar a treinar.`, () => `Passo a passo. Obrigado pelo carinho de sempre.`],
  meBad: [() => `Hoje fiquei devendo. Amanhã cedo já tem treino.`, () => `Não foi o meu melhor dia. Vou trabalhar para responder em campo.`, () => `Obrigado a quem apoia também nos dias difíceis.`],
  nextClub: [x => `Próximo desafio: ${x.op.n}, ${x.dia}. ${x.home ? `Vem com a gente ${x.em}!` : 'Vamos juntos fora de casa!'}`, x => `Agenda ${x.me.d}: ${x.dia} tem ${x.op.n} pela frente. Conta com a sua torcida.`, x => `${x.home ? 'Casa cheia?' : 'Pé na estrada!'} ${cap(x.dia)} o adversário é ${x.op.o}.`, x => `Marque na agenda: ${x.me.n} e ${x.op.n}, ${x.dia}.`],
  nextFan: [x => `${x.op.n} ${x.dia}. Já separei a camisa da sorte e não lavo por nada.`, x => `Contando as horas para o jogo contra ${x.op.o}.`, x => `Palpite para ${x.op.n}: 2 a 0, um de ${x.N}. Podem anotar.`, x => `Alguém tem carona ${x.home ? 'para o estádio' : 'para o jogo fora'} ${x.dia}?`, x => `Escala ${x.N} contra ${x.op.o}, professor!`],
  nextPund: [x => `Olho no jogo contra ${x.op.o}: quem ganhar o segundo lance ganha a partida.`, x => `Pergunta da semana: ${x.N} começa jogando contra ${x.op.o}?`, x => `${x.op.O} costuma apertar no começo. ${x.me.O} precisa sobreviver aos primeiros quinze minutos.`, x => `Jogo de paciência ${x.dia}. Quem se desesperar perde.`],
  fansHigh: [x => `A arquibancada já tem música nova para ${x.N}. Esperem até ouvir.`, x => `${x.N} é da casa. Quem mexer com camisa ${x.n} mexe com a gente.`, x => `Meu filho pediu o corte de cabelo de ${x.N}. O barbeiro já sabe de cor.`],
  fansLow: [x => `Queria ver ${x.N} com mais sangue no olho. A torcida sente quando falta.`, x => `Paciência tem limite, mas o apoio ainda está aqui. Mostra serviço, ${x.N}.`, x => `Menos promessa e mais bola, ${x.N}. A gente quer torcer por você.`],
  newClub: [x => `Boas-vindas, ${x.N}! Reforço confirmado para a camisa ${x.n}.`, x => `Está anunciado: ${x.N} veste ${x.me.n}. Boa sorte nessa caminhada!`, x => `A família cresceu. ${x.N} chega com a camisa ${x.n}.`],
  newFan: [x => `Chegou ${x.N}! Já quero ver em campo na estreia.`, x => `Nunca vi jogar, mas já considero ídolo. Vamos, ${x.N}!`, x => `Boas-vindas, ${x.N}! Aqui se joga com raça e se come churrasco depois.`, x => `Camisa ${x.n} pesa, hein? Confio.`, x => `Que a sorte de ${x.N} seja a nossa. Seja feliz aqui!`],
  newMate: [x => `Boas-vindas, ${x.N}! Conte com o grupo.`, x => `Boa sorte, ${x.N}. Vamos trabalhar juntos por grandes coisas.`, x => `Que bom ter você no vestiário, ${x.N}!`],
  newPund: [x => `${x.N} chega ${x.me.a} com muito a provar. Gosto do perfil, quero ver na hora do aperto.`, x => `Contratação interessante. ${x.N} pode crescer rápido se tiver minutos.`],
  newMe: [x => `Um sonho vestir a camisa ${x.me.d}. Prometo entrega em cada bola. Vamos!`, x => `Começa um novo capítulo. Obrigado pela recepção, torcida ${x.me.d}.`],
  goalRace: [x => `Artilharia: ${x.N} aparece em ${x.pos}º lugar, com ${x.gols}.`, x => `Briga boa na artilharia! ${x.N} soma ${x.gols} e está em ${x.pos}º.`]
};
const wdPrep = x => 'o jogo ' + x.dia.replace(/^no dia /, 'do dia ').replace(/^(no|na) /, 'de ').replace(/^hoje$/, 'de hoje');
const C_POS = ['Falou tudo!', 'Assino embaixo.', 'É disso que eu gosto!', 'Que fase!', 'Orgulho desse time.', 'Quem não acredita que assista de novo.', 'Tô arrepiado até agora.', 'Vamos, vamos, vamos!', 'Print guardado para o fim do ano.', 'Domingo tem mais.', 'Bora encher o estádio!', 'O pai do ano é quem levou os filhos nesse jogo.'];
const C_NEG = ['Calma que o campeonato é longo.', 'Faltou caprichar no último passe.', 'Eu ainda acredito.', 'Treino, treino e treino.', 'Cobrar sim, abandonar nunca.', 'Alguém segura meu pai, ele tá no portão do CT.', 'Semana que vem a gente conversa.', 'O juiz também não ajudou, vamos combinar.', 'Respira fundo e vai.', 'Dói, mas passa.'];
const C_NEU = ['Quero ver no próximo jogo.', 'Tô de olho.', 'Interessante, hein?', 'Contagem regressiva por aqui.', 'Chegando para ler os comentários.', 'Alguém vai no jogo?', 'Aqui em casa só se fala nisso.', 'Vamos que vamos.', 'Que venha a próxima rodada.', 'Já ativei as notificações.', 'Tava esperando esse post.', 'Salvei para mostrar ao meu irmão.'];
const REPLY = {
  praise: [['Valeu pelo carinho! Seguimos juntos.', 'Respondeu! Vou emoldurar.'], ['O mérito é do grupo todo.', 'Humildade é tudo. Craque!'], ['Tem muito mais por vir.', 'É isso que a gente quer ouvir!']],
  blame: [['Pode cobrar. Vou responder em campo.', 'Gostei da atitude. Tamo junto.'], ['Obrigado por apoiar mesmo assim.', 'Sempre, na boa e na ruim.'], ['Trabalhando em dobro nesta semana.', 'Assim que se fala!']],
  neutral: [['Bora! Conto com vocês.', 'Pode contar!'], ['Foco total no próximo jogo.', 'É esse o espírito.'], ['Obrigado pela força!', 'Tamo junto sempre.']],
  rival: [['Respeito. Nos vemos no próximo jogo.', 'Fechado. Respeito sempre.'], ['Faz parte do futebol!', 'Isso aí, sem mágoa.']]
};

/* ---------- estado mínimo salvo ---------- */
function st(C) { const s = C.social && typeof C.social === 'object' ? C.social : (C.social = {}); s.l = Array.isArray(s.l) ? s.l : []; s.r = s.r && typeof s.r === 'object' ? s.r : {}; s.g = Array.isArray(s.g) ? s.g : []; return s; }
function tot(C) { const o = { n: 0, g: 0, a: 0, r: 0 }; (C.stats || []).forEach(s => { o.n += s.games || 0; o.g += s.goals || 0; o.a += s.assists || 0; o.r += s.ratingSum || 0; }); return o; }
const clubFans = rep => 7000 * Math.exp((clamp(rep || 30, 10, 97) - 25) * .101);
function followers(C) {
  const c = K().clubById(C, C.clubId) || {}, u = C.user, t = tot(C), k = { A: 3, B: 1.6, C: 1, D: .7 }[c.division] || 1, l = (C.last || []).slice(-5), fm = l.length ? l.reduce((a, b) => a + b, 0) / l.length : 6.4;
  return Math.round(clubFans(c.rep) * .02 * (.25 + clamp(C.rel.fans, 0, 100) / 55) * clamp(1 + (fm - 6.5) * .18, .6, 1.5) + 700 * Math.exp((u.ovr - 52) * .17) + (t.g * 260 + t.a * 120 + t.n * 45) * k + (u.caps || 0) * 45000);
}
function playedOf(C) { return K().fixtures(C, { clubId: C.clubId, played: true }).filter(f => f.score); }
const fid = f => f.season + '.' + String(f.id).replace(/\|/g, '.');
function sync(C) {
  const s = st(C), t = tot(C), P = playedOf(C), key = C.season + ':' + C.clubId + ':' + P.length, now = followers(C);
  if (s.k === key) return s;
  const [ps, pc, pn] = String(s.k || '').split(':'), last = P[P.length - 1];
  if (last && s.t) {
    if (ps === String(C.season) && pc === C.clubId && P.length - pn === 1) { const m = t.n - s.t[0]; s.g.push([fid(last), m ? Math.round((t.r - s.t[3]) * 10) / 10 : 0, t.g - s.t[1], t.a - s.t[2]]); }
  } else if (last && !s.t && (C.last || []).length) {        // carreira que já existia: alinha as notas quando nenhum jogo ficou de fora
    const cur = C.stats[C.stats.length - 1] || {}; if (cur.games === P.length) C.last.slice(-Math.min(P.length, 6)).forEach((r, i, a) => s.g.push([fid(P[P.length - a.length + i]), r, null, null]));
  }
  if (s.g.length > 14) s.g = s.g.slice(-14);
  s.df = s.f != null && s.t && t.n + P.length ? now - s.f : 0; s.f = now; s.t = [t.n, t.g, t.a, Math.round(t.r * 10) / 10]; s.k = key;
  return s;
}

/* ---------- montagem do feed ---------- */
function build(C) {
  const s = sync(C), k = K(), u = C.user, me = k.clubById(C, C.clubId), meA = clubAcc(me), my = userAcc(C, me), M = gram(me.name), now = ms(C.date) + 11 * 36e5, seed = u.name + me.id;
  const out = [], F = clubFans(me.rep), fol = followers(C), names = Object.keys(C.clubs).map(id => (k.clubById(C, id) || {}).name).filter(Boolean);
  const squad = k.squad(C, C.clubId).filter(p => !p.isUser && p.id !== u.id && !p.out).sort((a, b) => b.ovr - a.ovr).slice(0, 14), mate = i => (squad.length ? mateAcc(squad[i % squad.length], me) : null);
  const kit = kitOf(me), pals = [squad[1] || squad[0], squad[4] || squad[0]].filter(Boolean), foto = (key, over, cl) => id => photo(id, key, over, cl);
  const say = (list, n, x) => T[list][(hash(seed + list) + n) % T[list].length](x);
  const reach = { club: F * .03, press: 2600 + F * .011, fan: 60 + F * .0006, me: fol * .11, mate: 300 + F * .006 };
  function add(id, acc, t, text, o) {
    if (!acc || t > now) return; o = o || {}; const z = h01(id), heat = o.heat || 1, L = Math.max(3, Math.round((o.reach || reach[acc.kind]) * (.55 + z * .9) * heat));
    out.push({ id, acc, t, text, likes: L, com: Math.max(2, Math.round(L * (.02 + h01(id + 'c') * .05))), mood: o.mood || 0, media: typeof o.media === 'function' ? o.media(id) : o.media || '', st: o.st, kind: o.kind || acc.kind, rp: o.rp || (o.mood > 0 ? 'praise' : o.mood < 0 ? 'blame' : 'neutral') });
  }
  const H = 36e5;
  /* partidas */
  const P = playedOf(C), n0 = Math.max(0, P.length - 7), rec = {}; s.g.forEach(g => { rec[g[0]] = g; });
  const nf = k.nextFixture(C);
  P.forEach((f, i) => {
    if (i < n0) return;
    const at = f.home === me.id ? 0 : 1, op = k.clubById(C, at ? f.home : f.away) || { name: at ? f.homeName : f.awayName, id: 'x' }, gf = f.score[at], ga = f.score[1 - at], id = 'm' + fid(f), e = rec[fid(f)], r = e && e[1] ? e[1] : null;
    let w = Math.sign(gf - ga); if (!w && f.pens) w = Math.sign(f.pens[at] - f.pens[1 - at]) || 0;
    const g = (r && e[2]) || 0, a = (r && e[3]) || 0, t = ms(f.date) + 21 * H, fresh = P.length - 1 - i;
    const x = { N: u.name, n: u.num, me: M, op: gram(op.name), gf, ga, sc: `${gf} a ${ga}`, sl: `${ga} a ${gf}`, sg: `${Math.max(gf, ga)} a ${Math.min(gf, ga)}`, r: r ? nota(r) : '', g, a, fez: g ? `, com ${pl(g, 'gol', 'gols')}` : a ? `, com ${pl(a, 'assistência', 'assistências')}` : '' };
    const res = f.pens && gf === ga ? 'Draw' : w > 0 ? 'Win' : w < 0 ? 'Loss' : 'Draw', big = 1 + Math.min(.9, Math.abs(gf - ga) * .18);
    add(id + 'c', meA, t + .1 * H, say('club' + res, i, x) + (f.pens ? ` Nos pênaltis, ${f.pens[at]} a ${f.pens[1 - at]}.` : ''), { heat: res === 'Win' ? 1.5 * big : res === 'Draw' ? .8 : .7, mood: res === 'Win' ? 1 : res === 'Loss' ? -1 : 0, media: foto(phKey({ k: { Win: 'festa', Draw: 'disputa', Loss: 'lamento' }[res], ref: u, kit, op: kitOf(op), pals, seed: i % 3 }), score(C, f), 'pl'), st: ['Jogo', x.sg.replace(' a ', ' × ')] });
    const q = r == null ? null : r >= 8 ? 'Star' : r >= 7 ? 'Good' : r >= 6 ? 'Ok' : 'Bad';
    if (r == null || q !== 'Star' || fresh < 2) if (fresh < 5 && (r == null || i % 2 === 0 || q === 'Star')) add(id + 'j', PRESS, t + 1.4 * H, q === 'Star' ? say('pressStar', i, x) : say('press' + res, i, x), { mood: q === 'Star' ? 1 : 0, heat: q === 'Star' ? 1.6 : 1, media: r != null ? foto(phKey({ k: g ? 'gol' : 'arrancada', ref: u, kit, op: kitOf(op), seed: i % 3 }), rate(u, r, g, a, M, x.op), 'pl') : '', st: r != null ? ['Nota ' + nota(r), g ? pl(g, 'gol', 'gols') : 'Sua atuação'] : null });
    if (fresh < 4) add(id + 'n', PUNDIT, t + 13 * H, say(q ? 'pund' + q : 'pundTeam', i, x), { mood: q === 'Star' || q === 'Good' ? 1 : q === 'Bad' ? -1 : 0, media: board(id, kit, kitOf(op)) });
    if (q) add(id + 'f1', fanAcc(hash(id) % 97), t + .6 * H, g ? say('fanGoal', i, x) : say('fan' + q, i, x), { mood: g || r >= 7 ? 1 : r < 6 ? -1 : 0, heat: g || r >= 8 ? 2 : 1 });
    if (!q || fresh < 4) add(id + 'f2', fanAcc(hash(id) % 97 + 7), t + 2.3 * H, say('fan' + res, i, x), { mood: res === 'Win' ? 1 : res === 'Loss' ? -1 : 0 });
    if (q && g && fresh < 3) add(id + 'f3', fanAcc(hash(id) % 97 + 13), t + 4 * H, say('fan' + (r >= 7 ? 'Star' : 'Good'), i, Object.assign({}, x)), { mood: 1, heat: 1.3 });
    if (fresh < 5 && w && (i % 2 || Math.abs(gf - ga) > 2)) {
      const rl = w < 0 ? 'rivalWin' : 'rivalLoss', all = T[rl], okN = q === 'Star' || g, pickIx = w < 0 || okN ? i % all.length : i % 2, fa = fanAcc(hash(id) % 97 + 4);
      add(id + 'r', Object.assign({}, fa, { id: fa.id + op.id, kit: kitOf(op), ini: '' }), t + 3.1 * H, all[pickIx](x), { rp: 'rival', heat: .8 });
    }
    const mt = mate(hash(id) % 53); if (fresh < 6 && w && i % 2 === 0) add(id + 'p', mt, t + 5 * H, q === 'Star' && w > 0 ? say('mateStar', i, x) : say(w > 0 ? 'mateWin' : 'mateLoss', i, x), { mood: w > 0 ? 1 : 0 });
    if (q && q !== 'Ok' && fresh < 5) add(id + 'u', my, t + 2.8 * H, g && r >= 6 ? say('meGoal', i, x) : say(q === 'Bad' ? 'meBad' : 'me' + q, i, x), { mood: q === 'Bad' ? -1 : 1, heat: q === 'Star' ? 1.8 : 1, media: fresh < 3 ? foto(phKey({ k: g ? 'comemora' : 'retrato', ref: u, kit, seed: 1 })) : '' });
    /* tabela a cada três jogos */
    if (fresh === 0 && (f.comp === me.division)) {
      const tb = k.table(C, me.division), ix = tb.findIndex(z => z.clubId === me.id);
      if (ix >= 0) add(id + 't', PRESS, t + 15 * H, `${M.O} fecha a rodada em ${ix + 1}º lugar, com ${pl(tb[ix].pts, 'ponto', 'pontos')}. Veja como ficou.`, { media: mini(C, tb, ix) });
      const sc = k.topScorers(C, me.division), si = sc.findIndex(z => z.isUser); if (si >= 0 && si < 12 && sc[si].goals > 1) add(id + 'a', PRESS, t + 17 * H, say('goalRace', i, Object.assign(x, { pos: si + 1, gols: pl(sc[si].goals, 'gol', 'gols') })), { mood: 1 });
    }
  });
  /* próxima partida e semana de treino */
  if (nf) {
    const home = nf.home === me.id, op = k.clubById(C, home ? nf.away : nf.home) || { name: home ? nf.awayName : nf.homeName }, gap = (ms(nf.date) - ms(C.date)) / DAY, prev = P.length ? ms(P[P.length - 1].date) : ms(C.date) - 3 * DAY;
    const x = { N: u.name, n: u.num, me: M, op: gram(op.name), home, dia: gap < .5 ? 'hoje' : gap < 7 ? noDia(nf.date) : `no dia ${+nf.date.slice(8)}/${+nf.date.slice(5, 7)}`, em: me.stadium ? (/^(arena|vila|fonte|ressacada|ilha|curuz)/i.test(me.stadium) ? 'na ' : 'no ') + me.stadium : 'em casa' };
    const base = !P.length ? now - 7 * H : gap < .5 ? now - 1 * H : Math.min(now - 1 * H, Math.max(prev + 40 * H, ms(nf.date) - 20 * H)), id = 'n' + fid(nf), i = P.length;
    add(id + 'c', meA, base, say('nextClub', i, x), { media: versus(C, nf), st: ['Próximo', x.op.n] });
    if (P.length) add(id + 'f', fanAcc(hash(id) % 97 + 2), base - 3 * H, say('nextFan', i, x), { media: poll(s, id + 'f', gram(op.name).n, me) });
    if (P.length) { add(id + 'n', PUNDIT, base - 6 * H, say('nextPund', i, x), { media: board(id, kit, kitOf(op)) }); }
    if (P.length) add(id + 'p', mate(hash(id) % 31 + 3), base - 11 * H, say('mateTrain', i, x), { media: squad.length ? foto(phKey({ k: 'treino', ref: squad[(hash(id) % 31 + 3) % squad.length], kit, seed: 0 })) : '', st: ['Treino', 'Hoje no CT'] });
    if (C.rel.fans >= 72) add(id + 'h', fanAcc(hash(id) % 97 + 9), base - 8 * H, say('fansHigh', i, x), { mood: 1, heat: 2 });
    else if (C.rel.fans < 32 && P.length) add(id + 'h', fanAcc(hash(id) % 97 + 9), base - 8 * H, say('fansLow', i, x), { mood: -1 });
  }
  /* fatos da carreira */
  k.news(C).slice(0, 22).forEach((n, i, all) => {
    const nm = u.name, sign = /assina com| é do /.test(n.title) && n.title.indexOf(nm) === 0, id = 'w' + n.date + hash(n.title).toString(36), t = ms(n.date) + (9 + h01(id) * 1.6) * H;
    let mood = { destaque: 1, marco: 1, selecao: 1 }[n.type] || 0; if (/rebaixado|desfalque|para sair/.test(n.title)) mood = -1; if (/sobe de divisão|liberado|renova/.test(n.title)) mood = 1;
    if (all.findIndex(o => o.date === n.date && o.title === n.title) !== i) return;
    const cl = names.find(z => new RegExp('(com|é d)[oa]? ?[oa]? ?' + z.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '$').test(n.title)), who = sign && names.filter(z => n.title.endsWith(' ' + z)).sort((a, b) => b.length - a.length)[0];
    if (sign) {
      const c = Object.keys(C.clubs).map(q => k.clubById(C, q)).find(q => q && q.name === (who || cl)) || me, x = { N: nm, n: u.num, me: gram(c.name) }, here = c.id === me.id;
      add(id + 'c', clubAcc(c), t - 1.5 * H, here ? say('newClub', 0, x) : T.newClub[1](x), { mood: 1, heat: 1.4, media: here ? foto(phKey({ k: 'retrato', ref: u, kit: kitOf(c), seed: 0 }), signing(u, c, here), 'pl') : signing(u, c, here), st: here ? ['Reforço', c.name] : null });
      add(id + 'j', PRESS, t - 1 * H, fixText(`${n.title}. ${n.text}`, names), {});
      [0, 1, 2].slice(0, here ? 3 : 1).forEach(j => add(id + 'f' + j, fanAcc(hash(id) % 97 + j * 3), t - (.8 - j * .3) * H, say('newFan', j, x), { mood: 1 }));
      if (here) { [0, 1].forEach(j => add(id + 'p' + j, mate(j + 1), t - (.7 - j * .3) * H, say('newMate', j, x), { mood: 1 })); add(id + 'n', PUNDIT, t - .3 * H, say('newPund', 0, x), {}); }
      add(id + 'u', my, t - .5 * H, say('newMe', 0, x), { mood: 1, heat: 1.6 });
    } else {
      add(id, PRESS, t, fixText(/[.!?]$/.test(n.title) || !n.text ? n.title + (n.text ? ' ' + n.text : /[.!?]$/.test(n.title) ? '' : '.') : `${n.title}. ${n.text}`, names), { mood, heat: mood > 0 ? 1.5 : 1 });
      const R = { lesao: /liberado/.test(n.title) ? 'Notícia boa! Volta logo a jogar, ' + nm + '.' : `Força, ${nm}! A gente espera o tempo que precisar.`, selecao: `É nosso e é da seleção! Orgulho demais, ${nm}.`, marco: `Eu vi o primeiro gol de ${nm}. Vou contar para os netos.`, mercado: / quer /.test(n.title) ? `Nem pensar! ${nm} fica, pelo amor da minha paz.` : /renova/.test(n.title) ? `Renovou! Hoje tem festa no bairro.` : '', clube: /sobe de divisão/.test(n.title) ? 'SUBIMOS! Pode chorar, eu também tô chorando.' : /rebaixado/.test(n.title) ? 'Caímos, mas a arquibancada vai junto. Ano que vem a gente volta.' : / assume /.test(n.title) ? 'Boa sorte ao novo comando. Que venha com ideias boas.' : '' }[n.type];
      if (R) add(id + 'f', fanAcc(hash(id) % 97), t + 1.1 * H, R, { mood, rp: mood < 0 ? 'neutral' : undefined, heat: 1.2 });
    }
  });
  (C.awards || []).filter(a => a.season >= C.season - 1).slice(-5).forEach(a => { if (a.title === 'Hat-trick' || a.season === C.season) return; add('p' + a.season + hash(a.title + a.detail).toString(36), meA, ms(a.season + '-12-11') + 15 * H, `Prêmio para ${u.name}: ${a.title}${a.detail ? ', ' + a.detail : ''}. Parabéns!`, { mood: 1, heat: 1.7 }); });
  const seen = new Set();
  return { s, fol, me, my, M, nf, P, posts: out.filter(p => !seen.has(p.id) && seen.add(p.id)).sort((a, b) => b.t - a.t || (a.id < b.id ? 1 : -1)).slice(0, 48), now };
}

/* ---------- desenho ---------- */
let kid = 0;
function kitSVG(kit, num) {
  kit = kit || {}; const a = kit.shirt || '#cfc4a8', b = kit.shirt2 || a, id = 'sk' + (++kid), body = 'M16 7l6-3c2 3 14 3 16 0l6 3 12 9-7 11-6-4v31H17V23l-6 4L4 16z';
  const p = { stripes: '<path d="M9 0h5v60H9zM18 0h5v60h-5zM28 0h5v60h-5zM38 0h5v60h-5zM48 0h5v60h-5z"/>', hoops: '<path d="M0 13h60v6.5H0zM0 26h60v6.5H0zM0 39h60v6.5H0zM0 52h60v6.5H0z"/>', half: '<path d="M30 0h30v60H30z"/>', sash: '<path d="M12 4l9-4 28 48v12h-6z"/>', sleeves: '<path d="M0 0h17v60H0zM43 0h17v60H43z"/>' }[kit.pattern] || '<path d="M22 3c2 4 14 4 16 0l3 1c-3 7-19 7-22 0z"/>';
  return `<svg class="sk" viewBox="0 0 60 58" aria-hidden="true"><clipPath id="${id}"><path d="${body}"/></clipPath><g clip-path="url(#${id})"><path d="M0 0h60v60H0z" fill="${esc(a)}"/><g fill="${esc(b)}">${p}</g></g><path d="${body}" fill="none" stroke="#000" stroke-opacity=".4" stroke-width="1.4"/>${num != null ? `<text x="30" y="43" text-anchor="middle" font-size="22" font-weight="850" fill="${esc(kit.num || '#fff')}" stroke="${esc(a)}" stroke-width="3" paint-order="stroke">${esc(num)}</text>` : ''}</svg>`;
}
const ic = p => `<svg class="si" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${p}</svg>`;
const I = { heart: ic('<path d="M12 20.500C5.500 16 3 12.500 3 9a4.700 4.700 0 0 1 9-2 4.700 4.700 0 0 1 9 2c0 3.500-2.500 7-9 11.500z"/>'), talk: ic('<path d="M4 5h16v11H11l-5 4v-4H4z"/>'), up: ic('<path d="M4 17l6-6 4 4 6-8M15 7h5v5"/>'), down: ic('<path d="M4 7l6 6 4-4 6 8M15 17h5v-5"/>') };
const SEAL = '<svg class="seal" viewBox="0 0 24 24" role="img" aria-label="Conta oficial"><path fill="currentColor" d="M12 1.500l2.900 2.200 3.600-.200 1 3.500 3 2-1.300 3.400 1.300 3.300-3 2-1 3.500-3.600-.200L12 23l-2.900-2.300-3.600.300-1-3.500-3-2 1.300-3.300L1.500 9l3-2 1-3.500 3.600.200z"/><path d="M7.500 12.300l3 3 6-6.300" fill="none" stroke="#07301c" stroke-width="2.600"/></svg>';
const cls = k => (k === 'me' ? 'eu' : k);          // 'me' é reservado ao app.js (rola a lista até ele)
const avatar = (a, cl) => `<span class="av ${cl || ''} ${cls(a.kind)}" ${a.kit ? '' : `style="--c:${a.bg}"`}>${a.face ? kitSVG(a.kit, a.num) + phImg(a.face) : a.kit ? kitSVG(a.kit, a.num) : `<b>${esc(a.ini)}</b>`}</span>`;
function ago(t, now) { const d = now - t; if (d < 36e5) return 'agora'; if (d < DAY) return 'há ' + Math.floor(d / 36e5) + ' h'; const n = Math.floor(d / DAY); return n < 7 ? 'há ' + pl(n, 'dia', 'dias') : n < 35 ? 'há ' + pl(Math.floor(n / 7), 'semana', 'semanas') : n < 365 ? 'há ' + pl(Math.max(1, Math.floor(n / 30)), 'mês', 'meses') : 'há ' + pl(Math.floor(n / 365), 'ano', 'anos'); }
function score(C, f) {
  const h = K().clubById(C, f.home), a = K().clubById(C, f.away);
  return `<div class="md q-sc"><span class="t">${kitSVG(kitOf(h))}<b>${esc(f.homeName)}</b></span><span class="n">${f.score[0]}<i>×</i>${f.score[1]}</span><span class="t">${kitSVG(kitOf(a))}<b>${esc(f.awayName)}</b></span><small>${esc(f.competition)}, ${esc(f.label)}</small></div>`;
}
function versus(C, f) {
  const h = K().clubById(C, f.home), a = K().clubById(C, f.away);
  return `<div class="md q-sc q-du"><span class="t">${kitSVG(kitOf(h))}<b>${esc(f.homeName)}</b></span><span class="n"><i>×</i></span><span class="t">${kitSVG(kitOf(a))}<b>${esc(f.awayName)}</b></span><small>${cap(wday(f.date))}, ${f.date.slice(8)}/${f.date.slice(5, 7)}${h && h.stadium ? ', ' + esc(h.stadium) : ''}</small></div>`;
}
function rate(u, r, g, a, M, op) {
  const q = r >= 7.5 ? 'hi' : r >= 6 ? 'mid' : 'lo', d = [g ? pl(g, 'gol', 'gols') : '', a ? pl(a, 'assistência', 'assistências') : ''].filter(Boolean).join(', ');
  return `<div class="md q-rt ${q}"><span class="big">${nota(r)}</span><div><b>${esc(u.name)}</b><span>${d ? d + ' contra ' : 'Nota contra '}${esc(op.o)}</span><i style="--v:${clamp(r / 10, 0, 1)}"></i></div></div>`;
}
/* foto com o que vai por cima dela (placar, nota, reforço) */
const photo = (id, key, over, cl) => `<div class="q-fx ${cl || ''}" data-a="sn" data-v="d~${esc(id)}"><span class="fb">${kitSVG(PH[key].kit, (PH[key].ref || {}).num)}</span>${phImg(key)}<svg class="q-fh" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 20.500C5.500 16 3 12.500 3 9a4.700 4.700 0 0 1 9-2 4.700 4.700 0 0 1 9 2c0 3.500-2.500 7-9 11.500z"/></svg>${over || ''}</div>`;
/* prancheta do comentarista: riscos de caneta sobre um campinho */
function board(id, a, b) {
  const h = n => h01(id + n), me = [], op = [], near = Math.abs(parseInt((a.shirt || '#fff').slice(1, 3), 16) - parseInt((b.shirt || '#fff').slice(1, 3), 16)) + Math.abs(parseInt((a.shirt || '#fff').slice(3, 5), 16) - parseInt((b.shirt || '#fff').slice(3, 5), 16)) + Math.abs(parseInt((a.shirt || '#fff').slice(5, 7), 16) - parseInt((b.shirt || '#fff').slice(5, 7), 16)) < 130, dot = (x, y, k) => `<circle cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" r="6.5" fill="${esc(k.shirt || '#fff')}" stroke="#fff" stroke-width="2"/>`;
  [[70, 85], [95, 35], [95, 135], [150, 60], [150, 112], [205, 30], [210, 140], [225, 85]].forEach((p, i) => me.push([p[0] + h(i) * 24, p[1] + (h('y' + i) - .5) * 18]));
  [[180, 86], [240, 45], [240, 125], [275, 70], [275, 102], [128, 86]].forEach((p, i) => op.push([p[0] + h('a' + i) * 18, p[1] + (h('b' + i) - .5) * 16]));
  const i = 3 + hash(id) % 2, p = me[i], q = me[i === 3 ? 5 : 6], z = me[7], w = i === 3 ? 26 : 144;
  return `<svg class="md q-bo" viewBox="0 0 340 170" role="img" aria-label="Prancheta com a jogada desenhada"><g fill="none" stroke="#fff" stroke-opacity=".5" stroke-width="2"><path d="M12 10h316v150H12zM170 10v150M12 50h42v70H12M328 50h-42v70h42"/><circle cx="170" cy="85" r="24"/></g>${op.map(o => dot(o[0], o[1], near ? { shirt: '#12131c' } : b)).join('')}${me.map(o => dot(o[0], o[1], a)).join('')}
    <g fill="none" stroke="#ffd84a" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"><path d="M${p[0] + 9} ${p[1]}Q${(p[0] + q[0]) / 2} ${w} ${q[0] - 11} ${q[1]}m-9 -7l9 7-10 6"/><path d="M${q[0] + 10} ${q[1]}Q292 ${w} 306 ${85 + (w < 85 ? -12 : 12)}m-10 ${w < 85 ? -6 : 0}l10 ${w < 85 ? 6 : 0}  1 -11" stroke-dasharray="9 9"/><ellipse cx="${z[0]}" cy="${z[1]}" rx="15" ry="13" stroke="#ff4f6d"/></g></svg>`;
}
/* enquete: o voto usa o mesmo mapa das respostas (C.social.r) */
function poll(s, id, op, me) {
  const k = id + 'q', v = s.r[k], n = [34 + hash(k) % 30, 14 + hash(k + 1) % 12]; n.push(100 - n[0] - n[1]); if (v != null) { const j = [1, 2].map(z => (v + z) % 3).sort((a, b) => n[b] - n[a])[0]; n[v]++; n[j]--; }
  return `<div class="md q-pq"><b>Quem leva essa?</b>${[me.name, 'Empate', op].map((t, i) => `<button data-a="sn" data-v="r~${esc(k)}~${i}" class="${v == null ? '' : 'dn'} ${v === i ? 'on' : ''}" ${v == null ? '' : `disabled style="--v:${n[i]}%"`}><span>${esc(t)}</span>${v == null ? '' : `<b>${n[i]}%</b>`}</button>`).join('')}<small>${short(180 + hash(k) % 5200 + (v == null ? 0 : 1))} votos</small></div>`;
}
const signing = (u, c, here) => `<div class="md q-rf" style="--k:${esc(kitOf(c).shirt || '#0a3f25')}">${kitSVG(kitOf(c), here ? u.num : null)}<div><small>Reforço confirmado</small><b>${esc(u.name)}</b><span>${esc(c.name)}</span></div></div>`;
function mini(C, tb, ix) { const a = clamp(ix - 2, 0, Math.max(0, tb.length - 5)); return `<ol class="md q-tb">${tb.slice(a, a + 5).map((r, i) => `<li class="${a + i === ix ? 'on' : ''}"><i>${a + i + 1}</i>${kitSVG(kitOf(K().clubById(C, r.clubId)))}<span>${esc(r.name)}</span><b>${r.pts}</b></li>`).join('')}</ol>`; }

const FIL = [['all', 'Para você'], ['club', 'Clube'], ['fan', 'Torcida'], ['press', 'Imprensa'], ['mate', 'Elenco']];
const ui = { f: 'all', open: null, pop: null, who: null, st: null, seen: new Set(), tap: [0, ''] };
const LOGO = '<svg class="lg" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M2 20v-4h5v-4h5V8h5V4h5v16z"/><circle cx="4.500" cy="12.500" r="1.800" fill="currentColor"/><circle cx="9.500" cy="8.500" r="1.800" fill="currentColor"/><circle cx="14.500" cy="4.500" r="1.800" fill="currentColor"/></svg>';
const inFil = (p, f) => f === 'all' || p.kind === f || (f === 'mate' && p.kind === 'me');
function comments(C, B, p) {
  const s = B.s, L = p.mood > 0 ? C_POS : p.mood < 0 ? C_NEG : C_NEU, h = hash(p.id), n = 2 + h % 2, used = p.acc.id, l = [];
  for (let i = 0; i < n; i++) { let a = fanAcc(h % 89 + i * 7 + 1); if (a.id === used) a = fanAcc(h % 89 + i * 7 + 2); l.push([a, i === n - 1 && L !== C_NEU ? C_NEU[(h >>> 5) % C_NEU.length] : L[((h >>> 3) + i * 3) % L.length]]); }
  const mine = p.kind === 'me', opts = REPLY[p.rp] || REPLY.neutral, r = s.r[p.id];
  if (r != null && opts[r]) { l.push([B.my, opts[r][0]]); l.push([mine || p.kind === 'club' || p.kind === 'press' ? fanAcc(h % 89 + 3) : p.kind === 'mate' ? fanAcc(h % 89 + 4) : p.acc, opts[r][1]]); }
  return `<div class="q-cm">${l.map(([a, t]) => `<div class="c ${cls(a.kind)}">${avatar(a, 's')}<p><b>${esc(a.name)}</b>${esc(t)}</p></div>`).join('')}${r == null ? `<div class="q-rp"><span>Responder como ${esc(C.user.name)}</span>${opts.map((o, i) => `<button data-a="sn" data-v="r~${esc(p.id)}~${i}">${esc(o[0])}</button>`).join('')}</div>` : ''}</div>`;
}
function card(C, B, p) {
  const on = B.s.l.includes(p.id), op = ui.open === p.id, a = p.acc, extra = B.s.r[p.id] != null ? 2 : 0;
  return `<article class="po ${cls(p.kind)} ${ui.pop === p.id ? 'boom' : ''}">${avatar(a)}<div class="bd"><header><b>${esc(a.name)}</b>${a.ok ? SEAL : ''}<span>@${esc(a.user)}</span><time>${ago(p.t, B.now)}</time></header><p class="tx">${esc(p.text)}</p>${p.media}
    <footer><button class="lk ${ui.pop === p.id ? 'pop' : ''}" data-a="sn" data-v="l~${esc(p.id)}" aria-pressed="${on}" aria-label="Curtir">${I.heart}<b>${short(p.likes + (on ? 1 : 0))}</b></button><button class="ct" data-a="sn" data-v="o~${esc(p.id)}" aria-expanded="${op}" aria-label="Comentários">${I.talk}<b>${short(p.com + extra)}</b></button></footer>${op ? comments(C, B, p) : ''}</div></article>`;
}
function topics(C, B) {
  const F = clubFans(B.me.rep), L = [], add = (t, d, n) => { if (!L.some(x => x[0] === t)) L.push([t, d, n]); }, l = B.P[B.P.length - 1];
  add(C.user.name, 'Futebol', B.fol * .4 + 200);
  if (l) { const at = l.home === B.me.id ? 0 : 1; add(`${l.homeName} ${l.score[0]} a ${l.score[1]} ${l.awayName}`, l.label, F * .02); add(at ? l.homeName : l.awayName, 'Último adversário', F * .009); }
  if (B.nf) add(B.nf.home === B.me.id ? B.nf.awayName : B.nf.homeName, 'Próximo jogo', F * .012);
  const s = K().topScorers(C, B.me.division)[0]; if (s) add(s.name, 'Artilharia', F * .01); add(B.me.coach || 'Comissão técnica', 'Técnico', F * .007); add('Janela de transferências', 'Mercado', F * .006);
  return L.slice(0, 5).map((x, i) => `<li><i>${i + 1}</i><div><small>${esc(x[1])}</small><b>${esc(x[0])}</b><span>${short(Math.max(40, x[2]))} postagens</span></div></li>`).join('');
}
/* destaques: um por assunto, tirados das próprias postagens */
function stories(B) { const L = [], got = new Set(); B.posts.forEach(p => { if (p.st && L.length < 6 && !got.has(p.st[0].split(' ')[0])) { got.add(p.st[0].split(' ')[0]); L.push(p); } }); return L; }
const thumb = p => { const m = /data-ph="(\w+)"/.exec(p.media); return m ? avatar(p.acc).replace('</span>', phImg(m[1], PH[m[1]].k === 'retrato' && !PH[m[1]].seed ? 'dir' : '') + '</span>') : avatar(p.acc); };
function viewer(B, L) {
  const i = ui.st, p = L[i]; if (!p) { ui.st = null; return ''; } ui.seen.add(p.id);
  return `<div class="q-vw" role="dialog" aria-label="Destaque"><div class="q-vc"><div class="q-vb">${L.map((_, j) => `<i class="${j < i ? 'ok' : j === i ? 'now' : ''}"></i>`).join('')}</div><header>${avatar(p.acc, 's')}<b>${esc(p.acc.name)}</b><time>${ago(p.t, B.now)}</time></header><div class="q-vm">${p.media.replace(/ data-a="sn" data-v="d~[^"]*"/, '')}</div><p>${esc(p.text)}</p></div>
    <button class="q-vz l" data-a="sn" data-v="s~${i - 1}" aria-label="Anterior"></button><button class="q-vz r" data-a="sn" data-v="s~${i + 1}" aria-label="Próximo"></button><button class="q-vx" data-a="sn" data-v="s~-1" aria-label="Fechar">${ic('<path d="M6 6l12 12M18 6L6 18"/>')}</button></div>`;
}
function html(C) {
  const B = build(C), d = B.s.df || 0, list = B.posts.filter(p => inFil(p, ui.f)), t = tot(C), who = C.user.id + C.user.name;
  if (ui.who !== who) { ui.who = who; ui.f = 'all'; ui.open = null; ui.st = null; return html(C); }
  const L = stories(B), row = ui.f === 'all' && L.length ? `<div class="q-ss">${L.map((p, i) => `<button data-a="sn" data-v="s~${i}" class="${ui.seen.has(p.id) ? 'seen' : ''}">${thumb(p)}<b>${esc(p.st[0])}</b><span>${esc(p.st[1])}</span></button>`).join('')}</div>` : '';
  const H = `<div class="sn"><div class="q-hd"><h2>${LOGO}Arquiba</h2><nav class="fl" role="group" aria-label="Filtrar postagens">${FIL.map(([k, l]) => `<button data-a="sn" data-v="f~${k}" aria-pressed="${ui.f === k}">${l}</button>`).join('')}</nav></div><div class="fd"><div class="scroll" data-k="sn-feed">${row}${list.length ? list.map(p => card(C, B, p)).join('') : '<p class="none">Ninguém postou por aqui ainda. Volte depois do próximo jogo.</p>'}</div></div>
    <aside class="sd scroll" data-k="sn-side"><section class="q-pf"><div class="ban">${kitSVG(B.my.kit)}${kitSVG(B.my.kit)}${kitSVG(B.my.kit)}</div>${avatar(B.my, 'l')}<h3>${esc(B.my.name)}${SEAL}</h3><p>@${esc(B.my.user)}</p>
      <dl><div class="mn"><dt>Seguidores</dt><dd>${short(B.fol)}</dd></div><div><dt>Seguindo</dt><dd>${60 + hash(who) % 240}</dd></div><div><dt>Gols</dt><dd>${t.g}</dd></div></dl>${Math.abs(d) >= 1 ? `<p class="df ${d > 0 ? 'up' : 'dn'}">${d > 0 ? I.up : I.down}<b>${d > 0 ? '+' : '−'}${short(Math.abs(d))}</b> desde o último jogo</p>` : ''}</section>
      <section class="q-tp"><h3>Assuntos do momento</h3><ol>${topics(C, B)}</ol></section></aside>${ui.st != null ? viewer(B, L) : ''}</div>`;
  ui.pop = null; wake(); return H;
}
function act(C, v) {
  const [a, id, n] = String(v || '').split('~'), s = st(C);
  if (a === 'f') { if (!FIL.some(f => f[0] === id)) return false; ui.f = id; ui.open = null; return true; }
  if (a === 'o') { ui.open = ui.open === id ? null : id; return true; }
  if (a === 'l') { const i = s.l.indexOf(id); if (i >= 0) s.l.splice(i, 1); else { s.l.push(id); ui.pop = id; if (s.l.length > 60) s.l.shift(); } return true; }
  if (a === 'd') { const t = Date.now(), dbl = ui.tap[1] === id && t - ui.tap[0] < 420; ui.tap = dbl ? [0, ''] : [t, id]; if (!dbl) return false; if (!s.l.includes(id)) { s.l.push(id); if (s.l.length > 60) s.l.shift(); } ui.pop = id; return true; }
  if (a === 's') { ui.st = +id >= 0 && +id < 6 ? +id : null; return true; }
  if (a === 'r') { if (s.r[id] != null || !(+n >= 0)) return false; s.r[id] = +n; const k = Object.keys(s.r); while (k.length > 40) delete s.r[k.shift()]; return true; }
  return false;
}

/* ---------- estúdio: fotos com os jogadores do jogo ---------- */
let busy = false, lab = null, dead = false;
function wake() { if (typeof document === 'undefined' || dead) return; setTimeout(work, 30); }
const want = () => [...document.querySelectorAll('.sn img[data-ph]')].filter(i => !i.getAttribute('src'));
function work() {
  if (busy || dead) return;
  const P = window.Players3D, q = want(); if (!q.length || !P || !P._data || !window.THREE) { if (lab) close(); return; }
  const box = document.querySelector('.sn .fd > .scroll'), vh = box ? box.getBoundingClientRect() : null, near = i => { const b = i.getBoundingClientRect(); return i.closest('.q-vw') ? -1 : vh ? Math.abs((b.top + b.bottom) / 2 - (vh.top + vh.bottom) / 2) : 0; };
  const key = q.sort((a, b) => near(a) - near(b))[0].dataset.ph; busy = true;
  P.load().then(() => { SHOT[key] = snap(PH[key]); document.querySelectorAll(`img[data-ph="${key}"]`).forEach(i => { i.src = SHOT[key]; }); })
    .catch(e => { dead = true; close(); if (window.console) console.warn('Arquiba: sem fotos,', e.message); })
    .then(() => { busy = false; if (!dead) setTimeout(work, 40); });
}
function close() { if (!lab) return; const R = lab.R; lab.tex.forEach(t => t.dispose()); R.dispose(); const x = R.getContext().getExtension('WEBGL_lose_context'); if (x) x.loseContext(); lab = null; }
function open() {
  const R = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); R.outputEncoding = THREE.sRGBEncoding; R.toneMapping = THREE.ACESFilmicToneMapping; R.toneMappingExposure = 1.02; R.setPixelRatio(1);
  lab = { R, tex: [] };
}
function paint(w, h, fn) { const c = document.createElement('canvas'); c.width = w; c.height = h; fn(c.getContext('2d')); const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; lab.tex.push(t); return t; }
function snap(o) {
  if (!lab) open();
  const T = THREE, P = window.Players3D, R = lab.R, close_ = o.k === 'rosto' || o.k === 'retrato', W = o.k === 'rosto' ? 200 : 800, H = o.k === 'rosto' ? 200 : 400, S = new T.Scene(), cam = new T.PerspectiveCamera(26, W / H, .1, 80), made = [], junk = [], kit = o.kit || {}, sd = o.seed || 0;
  R.setSize(W, H, false);
  const mesh = (g, m) => { junk.push(g, m); const x = new T.Mesh(g, m); S.add(x); return x; };
  const put = (ref, k, clip, ph, x, z, ry, y, mir) => { const p = P.create({ ref, kit: k, quality: 'media' }); made.push(p); if (p._setLod) p._setLod(0); const G = Array.from(p._raw(clip, ph, !!mir).slice(0, 66)); p.root.position.set(x, y || 0, z); p.root.rotation.y = ry; S.add(p.root); return { G, x, z, ry, y: y || 0 }; };
  const rival = n => ({ id: 'rv' + n + sd, name: '', num: 2 + (sd * 3 + n * 2) % 9 });
  const at = (b, j, f) => { const g = b.G, x = g[j * 3], z = g[j * 3 + 2] + (f || 0), c = Math.cos(b.ry), s = Math.sin(b.ry); return [b.x + x * c + z * s, g[j * 3 + 1] + b.y, b.z - x * s + z * c]; };
  const ball = (x, y, z) => { const m = mesh(new T.SphereGeometry(.11, 24, 18), new T.MeshStandardMaterial({ map: paint(256, 128, c => { c.fillStyle = '#fbfbf8'; c.fillRect(0, 0, 256, 128); c.fillStyle = '#20242c'; for (let i = 0; i < 12; i++) { c.beginPath(); c.arc(20 + (i % 4) * 64 + (i > 3 && i < 8 ? 32 : 0), 24 + (i / 4 | 0) * 40, 10, 0, 7); c.fill(); } }), roughness: .5 })); m.position.set(x, y, z); };
  S.add(new T.HemisphereLight(0xffffff, 0x5a6a55, .5)); const key = new T.DirectionalLight(0xfff0d8, 1.1); key.position.set(3, 4.5, 5); S.add(key); const rim = new T.DirectionalLight(0xdce8ff, 1); rim.position.set(-4, 4, -4); S.add(rim);
  const treino = o.k === 'treino', triste = o.k === 'lamento', c1 = kit.shirt || '#1f49b8', c2 = kit.shirt2 || '#ffffff', r = n => h01(n + 'x' + sd + o.k);
  if (close_) S.background = paint(256, 128, c => { c.fillStyle = c1; c.fillRect(0, 0, 256, 128); c.fillStyle = 'rgba(0,0,0,.30)'; c.fillRect(0, 0, 256, 128); c.fillStyle = c2; c.globalAlpha = .22; for (let i = -2; i < 9; i++) { c.beginPath(); c.moveTo(i * 40, 128); c.lineTo(i * 40 + 18, 128); c.lineTo(i * 40 + 82, 0); c.lineTo(i * 40 + 64, 0); c.fill(); } });
  else {
    S.background = new T.Color(treino ? '#a9cbe6' : triste ? '#2a3550' : '#1b2442');
    const bk = mesh(new T.PlaneGeometry(56, 12), new T.MeshBasicMaterial({ toneMapped: false, map: paint(560, 120, c => {      // baixa resolução de propósito: fica desfocado como fundo de foto
      if (treino) { c.fillStyle = '#a9cbe6'; c.fillRect(0, 0, 560, 120); for (let i = 0; i < 60; i++) { c.fillStyle = ['#2f6b3c', '#3b7d46', '#275a35'][i % 3]; c.beginPath(); c.arc(i * 10, 84 + r(i) * 10, 13 + r('a' + i) * 14, 0, 7); c.fill(); } c.fillStyle = '#e9ecee'; c.fillRect(0, 104, 560, 16); return; }
      c.fillStyle = triste ? '#3b4560' : '#39406a'; c.fillRect(0, 0, 560, 120);
      for (let i = 0; i < 2600; i++) { c.fillStyle = [c1, c1, c2, '#d9a57e', '#7d5138', '#dcdce2', '#23283f', '#39406a'][Math.floor(h01('t' + i) * 8)]; c.globalAlpha = triste ? .5 : .9; c.beginPath(); c.arc(h01('u' + i) * 560, 14 + (i % 22) * 4.2, 1.5 + h01('v' + i) * 1.1, 0, 7); c.fill(); }
      c.globalAlpha = 1; for (let i = 0; i < 7; i++) { const g = c.createRadialGradient(40 + i * 80, 6, 1, 40 + i * 80, 6, 20); g.addColorStop(0, '#fff'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(i * 80, 0, 80, 28); }
      for (let i = 0; i < 8; i++) { c.fillStyle = [c1, '#f5f5f0', '#ffcf2e', '#d8344f'][i % 4]; c.fillRect(i * 70, 106, 70, 14); } }) })); bk.position.set(0, 5.6, -15);
    const g = mesh(new T.PlaneGeometry(60, 34), new T.MeshStandardMaterial({ roughness: 1, map: paint(512, 256, c => { for (let i = 0; i < 12; i++) { c.fillStyle = i % 2 ? '#23672c' : '#2b7434'; c.fillRect(i * 43, 0, 43, 256); } }) })); g.rotation.x = -Math.PI / 2;
  }
  const u = o.ref, op = o.op || { shirt: '#eee' }, pal = o.pals || [];
  if (close_) { put(u, kit, 'pose', 0, 0, 0, o.k === 'rosto' ? .18 : -.42); const f = o.k === 'rosto', hh = (u.height || 180) / 180; const dx = f || sd ? 0 : -.62; cam.position.set(dx, 1.62 * hh, f ? 1.35 : 2.5); cam.lookAt(dx, (f ? 1.63 : 1.36) * hh, 0); if (!f) cam.fov = 24; }
  else if (o.k === 'gol') { const b = put(u, kit, 'shoot', .54, 0, 0, .75 + sd * .12), p = at(b, 20, .3); ball(p[0], Math.max(.12, p[1] + .05), p[2]); put(rival(1), op, 'jog2', .3, -1.5, -1.3, .9); if (sd) put(rival(2), op, 'jog', .7, 2.3, -3, -.6); cam.position.set(.7, .7, 4.7); cam.lookAt(.35, .72, 0); }
  else if (o.k === 'arrancada' || o.k === 'disputa') { const d = o.k === 'disputa', b = put(u, kit, 'sprint', .02, 0, .1, .85), p = at(b, 16, .32); ball(p[0], .11, p[2]); put(rival(1), op, d ? 'sprint' : 'jog2', .45, d ? -.75 : -1.7, d ? -.45 : -1.6, .8); if (!d) put(rival(3), op, 'jog', .2, 2.6, -3.4, -.4); cam.position.set(.45, .75, 4.7); cam.lookAt(.1, .62, 0); }
  else if (o.k === 'festa' || o.k === 'comemora') { put(u, kit, 'cele1', .5, 0, .35, .1, .16); if (o.k === 'festa') { pal.forEach((m, i) => put(m, kit, i ? 'cele2' : 'cele3', .4, i ? .98 : -1.02, -.35, i ? -.4 : .4, i ? .06 : 0)); } cam.position.set(0, 1.05, o.k === 'festa' ? 5.7 : 5); cam.lookAt(0, o.k === 'festa' ? 1 : 1.22, 0); }
  else if (triste) { put(u, kit, 'sad1', .3, -.35, .4, .35); put(rival(1), op, 'cele1', .5, 1.7, -3.2, -.2, .1); put(rival(2), op, 'cele3', .5, 2.6, -3.5, -.5); cam.position.set(.35, 1.2, 4.6); cam.lookAt(.15, .85, 0); }
  else { const b = put(u, kit, 'jog', .0, 0, 0, .8), p = at(b, 16, .3); ball(p[0], .11, p[2]); for (let i = 0; i < 5; i++) { const c = mesh(new T.ConeGeometry(.13, .32, 16), new T.MeshStandardMaterial({ color: '#d8430a', roughness: .7 })); c.position.set(-1.9 + i * 1.15, .16, -.9 + (i % 2) * 1.5); } cam.position.set(.4, .9, 4.6); cam.lookAt(.1, .88, 0); }
  cam.updateProjectionMatrix(); let url; try { R.render(S, cam); url = R.domElement.toDataURL('image/jpeg', .84); } finally { made.forEach(p => p.dispose()); junk.forEach(x => x.dispose()); lab.tex.forEach(t => t.dispose()); lab.tex = []; }
  const ks = Object.keys(SHOT); if (ks.length > 40) { delete SHOT[ks[0]]; } return url;
}
return { html, act, sync, followers, _build: build, _fix: fixText };
})();
if (typeof module !== 'undefined' && module.exports) module.exports = Social;
if (typeof window !== 'undefined') window.Social = Social;
