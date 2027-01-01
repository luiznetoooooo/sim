/* Historia2: mais cenas da carreira, montadas nos mesmos cenários de historia.js.
 * Cada cena declara roteiro, encenação (emprestada ou própria) e quando(C, h): devolve true quando deve passar. */
(() => {
  'use strict'; const H = window.Historia; if (!H) return; const CN = H.CENAS, P = Math.PI;
  const soma = (C, k) => (C.stats || []).reduce((a, s) => a + (s[k] || 0), 0), tec = o => 'tec:' + (o.tecnico || 'Técnico');
  const jogos = (C, n) => { try { return window.Career.fixtures(C, { clubId: C.clubId }).filter(f => f.played && f.score).slice(-n).map(f => Math.sign((f.score[0] - f.score[1]) * (f.home === C.clubId ? 1 : -1))); } catch (e) { return []; } };
  const de = (k, r, x) => Object.assign({}, CN[k], x, { roteiro: r });
  const TODOS = (K, b, h) => K.atores.forEach(a => { if (a.id[0] === 'c' && !a.senta) a.base = b; if (a.id !== 'me') a.humor = h; });

  // sala de casa fora da convocação: a TV fica desligada e o pai é filmado sentado
  const CASA = { planos: Object.assign({}, CN.convocacao.planos, { pai: [[-.3, 1.24, -1.3], [-.8, 1.1, .7], 30, [-.1, 0, .12]] }), monta(K, o) { CN.convocacao.monta(K, o); const x = K.tv._x; if (x) { x.fillStyle = '#10161b'; x.fillRect(0, 0, 1024, 576); x.fillStyle = '#1c262d'; x.beginPath(); x.moveTo(620, 0); x.lineTo(860, 0); x.lineTo(560, 576); x.lineTo(320, 576); x.fill(); K.tv.needsUpdate = true; } } };

  const N = {
    sub20: de('tecnico', o => [['', 'O técnico pediu para você subir antes do treino.', 'ini'], [tec(o), 'Chegou um e-mail hoje cedo. Eu imprimi, porque esse merece papel.', 'tec'], ['', `“Lista do Sub-20: ${o.nome}, do ${o.clube}.”`, 'me', { dur: 3.6, run: K => { K.a.me.humor = 'feliz'; } }],
      { q: 'me', t: 'A seleção Sub-20 quer você.', plano: 'me', op: [['Posso ligar para o meu pai daqui?', { fans: 3, mates: 2 }, 'Pode. E fala que o mérito também é dele.'], ['O que eu preciso fazer para ficar?', { coach: 5, xp: 30 }, 'O mesmo que faz aqui. Só que mais rápido e com menos tempo para pensar.'], ['Próxima parada, a principal.', { fans: 4, coach: -1 }, 'Calma. Primeiro arruma lugar na mala para a humildade.']], r: tec(o) },
      [tec(o), 'Lá todo mundo foi o melhor do seu bairro. Agora some.', 'fim']], { nome: 'Sub-20', quando: (C, h) => C.selj && C.selj.sub && !C.user.caps20 && !h.sub20 }),

    mundial20: de('vespera', o => [['', 'Concentração do Sub-20. Amanhã começa o Mundial.', 'ini'], ['col:Companheiro de quarto', 'Meu avô mandou um áudio de sete minutos. Não consegui passar do segundo sem chorar.', 'col'],
      { q: 'me', t: 'Um grupo e três mata-matas até a taça.', plano: 'me', op: [['Vamos buscar por ele também.', { mates: 6 }, 'Fechado. Você cruza, eu chego.'], ['Quem perder uma dividida paga o almoço.', { mates: 4, fans: 1 }, 'Então prepara a carteira.'], ['Dorme, que amanhã a gente corre.', { cond: 6 }, 'Chato. Mas certo.']], r: 'col:Companheiro de quarto' }, ['', 'Quatro jogos podem mudar uma vida.', 'fim']], { nome: 'Mundial Sub-20', quando: (C, h) => C.selj && C.selj.mund && C.selj.n === 4 && h.mundial20 !== C.season, marca: C => C.season }),

    campeao20: de('convocacao', o => [['', 'De volta para casa, com a medalha na mala.', 'ini'], ['irm:Irmão', 'Deixa eu segurar? Só um pouquinho. Tá, só mais um pouquinho.', 'fam'],
      { q: 'me', t: 'Campeão mundial Sub-20.', plano: 'me', op: [['Essa fica na casa de vocês.', { fans: 4, mates: 2 }, 'Vou pendurar ao lado do seu diploma da quinta série.'], ['É só o começo, pai.', { fans: 3, xp: 40 }, 'Eu sei. Eu vi você começar antes de todo mundo.'], ['Posso dormir até terça?', { cond: 10 }, 'Pode. Eu atendo o telefone.']], r: 'pai:Pai' }, ['', 'A lista da principal nunca pareceu tão perto.', 'fim', { run: K => K.atores.forEach(a => { a.humor = 'feliz'; }) }]], { ...CASA, nome: 'Campeão no Sub-20', quando: (C, h) => !h.campeao20 && (C.awards || []).some(a => a.title === 'Mundial Sub-20') }),

    primeirogol: de('estreia', o => [['', 'Depois do jogo, o vestiário ainda está molhado de festa.', 'ini'], [tec(o), 'Alguém guardou a bola do gol. Foi ideia do grupo, não minha.', 'tec'],
      { q: 'me', t: 'O primeiro gol como profissional.', plano: 'me', op: [['Essa bola vai para a minha mãe.', { fans: 4, mates: 2 }, 'Boa escolha. Mãe não perde bola.'], ['Assinem todos, por favor.', { mates: 7 }, 'Ouviram? Caneta para todo mundo!'], ['Guardem espaço para mais.', { fans: 5, mates: -1 }, 'Gostei. Agora prova no domingo.']], r: tec(o) }, ['', 'Um gol só acontece pela primeira vez uma vez.', 'todos', { run: K => TODOS(K, 'festa', 'grito') }]], { nome: 'O primeiro gol', quando: (C, h) => !h.primeirogol && C.apps < 60 && soma(C, 'goals') >= 1 }),

    salario: de('convocacao', o => [['', 'Caiu o primeiro salário.', 'ini'], ['pai:Pai', 'Guarda um pouco. Chuteira gasta, joelho também.', 'pai'],
      { q: 'me', t: 'O que fazer com ele?', plano: 'me', op: [['Pagar as contas da casa.', { fans: 2, mates: 2, xp: 20 }, 'Filho... Isso era para ser eu. Obrigado.'], ['Uma geladeira nova. A nossa canta.', { fans: 3 }, 'Ela não canta. Ela dá sinal de vida.'], ['Chuteiras para a escolinha do bairro.', { fans: 6, coach: 1 }, 'Você não esqueceu de onde veio. É isso que eu conto para os outros.']], r: 'pai:Pai' }, ['', 'Naquela noite, ninguém jantou com pressa.', 'fim', { run: K => K.atores.forEach(a => { a.humor = 'feliz'; }) }]], { ...CASA, nome: 'O primeiro salário', quando: (C, h) => !h.salario && C.apps >= 4 && C.apps < 40 && C.user.age <= 19 }),

    seca: de('vespera', o => [['', 'Três da manhã. O teto do hotel já foi decorado.', 'ini'], ['col:Capitão', `${o.C.seca || 6} jogos sem gol. Eu sei a conta porque já fiz a minha.`, 'col'],
      { q: 'me', t: 'O gol sumiu.', plano: 'me', op: [['O que você fez quando foi com você?', { mates: 4, xp: 40 }, 'Parei de procurar o gol e comecei a procurar o jogo. Ele volta pela porta dos fundos.'], ['Amanhã eu chuto de qualquer lugar.', { coach: -2, fans: 2 }, 'Chuta. Mas levanta a cabeça antes, que às vezes tem alguém livre.'], ['Vou treinar finalização sozinho.', { coach: 4, cond: -4 }, 'Sozinho, não. Eu pego as bolas.']], r: 'col:Capitão' }, ['', 'Lá fora, a cidade também não dorme.', 'fim']], { nome: 'A seca', quando: (C, h) => ['ST', 'LW', 'RW', 'CAM'].includes(C.user.pos) && (C.seca || 0) >= 6 && !C.user.injury && (!h.seca || h.seca !== C.season), marca: C => C.season }),

    cobranca: de('estreia', o => [['', 'Mais uma derrota. Ninguém liga o chuveiro.', 'ini'], [tec(o), 'Quatro jogos. Eu não quero desculpa, quero saber quem ainda está comigo.', 'tec', { run: K => TODOS(K, 'cruza', 'triste') }],
      { q: 'me', t: 'O silêncio pesa.', plano: 'me', op: [['Eu estou. E corro por quem não estiver.', { coach: 6, mates: -1 }, 'É desse barulho que eu estava precisando.'], ['O erro foi de todos. Inclusive meu.', { mates: 6, coach: 2 }, 'Alguém teve coragem de começar. Agora os outros.'], ['Ficar calado.', { coach: -2 }, 'Silêncio também é resposta.']], r: tec(o) }, ['', 'Domingo tem outro jogo. Sempre tem outro.', 'fim']], { nome: 'A cobrança', quando: (C, h) => h.cobranca !== C.season && C.apps > 8 && !C.user.injury && (q => q.length === 4 && q.every(x => x < 0))(jogos(C, 4)), marca: C => C.season }),

    capitao: de('estreia', o => [['', `${o.estadio}. Faltam vinte minutos.`, 'ini'], [tec(o), 'O capitão está fora hoje. Eu perguntei ao grupo quem deveria usar a faixa. Ninguém precisou votar.', 'tec'],
      { q: 'me', t: 'A braçadeira é sua.', plano: 'me', op: [['É uma honra, professor.', { coach: 6 }, 'Honra é o que você vai fazer com ela.'], ['Só aceito se todos gritarem comigo.', { mates: 8 }, 'Vocês ouviram o capitão!'], ['Prometo devolver com uma vitória.', { fans: 6 }, 'Não promete. Joga.']], r: tec(o) }, ['', 'Pela primeira vez, você vai ser o primeiro da fila.', 'todos', { run: K => TODOS(K, 'festa', 'grito') }]], { nome: 'A braçadeira', quando: (C, h) => !h.capitao && C.apps > 50 && C.rel.mates > 78 && C.rel.coach > 74 && !C.user.injury })
  };
  Object.assign(CN, N);
  const proxima = C => { const h = C.hist || {}; for (const k in N) { try { if (N[k].quando(C, h)) return k; } catch (e) { /* cena opcional */ } } return null; };
  window.Historia2 = { proxima, marca: (C, id) => (N[id] && N[id].marca ? N[id].marca(C) : null), lista: Object.keys(N).map(k => [k, N[k].nome]) };
})();
