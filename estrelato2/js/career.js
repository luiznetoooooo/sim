/* Career v2 - Rumo ao Estrelato (lógica pura, sem DOM). Global `Career`; também module.exports.
 * C é JSON puro. Quem escala é o TÉCNICO: o jogador nunca escolhe ser titular.
 *
 * ===== API DO CONTRATO: FORMAS DE RETORNO =====
 * newCareer({name,pos,foot,height,app,country,division,clubId,settings}) -> C
 * startOffers({division,pos}) -> [{id,clubId,name,short,city,uf,division,divisionName,rep,level,stadium,capacity,coach,kit,role,
 *     salary,years,num,rivals:[{name,pos,ovr}],text}]
 * C.user {id:'user',name,pos,foot,height,app,num,ovr,attrs,age,nat,value,salary,money,energy 0..100,form -3..3,condition 0..100 (ritmo de jogo),
 *     points,xp,injury:{name,until}|null,yellows,suspended,caps,capGoals}
 * C.rel {coach,fans,mates}; C.contract {clubId,until,salary}; C.loan {from,until}|null; C.date 'AAAA-MM-DD'; C.week
 * fixture = {id,comp:'A'|'B'|'C'|'D'|'CUP'|'EST',competition,season,round,label,phase,leg,date,home,away,homeName,awayName,
 *     homeShort,awayShort,played,score:[h,a]|null,pens:[h,a]|null,isUser,userHome,importance 0..1}
 * clubById(C,id) -> {id,name,short,city,uf,stadium,capacity,kits,gkKit,rep,coach,division,level,formation,realSquad,fictional}
 * squad(C,clubId) -> [playerRef + {age,nat,value,fictional,out:'Lesionado'|'Suspenso'|null}] ordenado por posição
 * table(C,division,groupId?) -> [{pos,clubId,name,short,p,w,d,l,gf,ga,gd,pts,form:['V','E','D'],zone,isUser}]
 *     zone: 'titulo'|'libertadores'|'sulamericana'|'acesso'|'playoff'|'classifica'|'rebaixamento'|null . Série D: grupo do usuário por padrão.
 * fixtures(C,{clubId?,division?,played?}) -> [fixture] por data ; nextFixture(C) -> fixture|null
 * topScorers(C,division) -> [{id,name,club,clubId,goals,assists,isUser}]
 * selection(C,fixture) -> {status:'titular'|'banco'|'fora',reason,coach,competition:[{player,score,isUser,starter}],subInMinute,formation,lineup,bench,slotPos}
 * matchSpec(C,fixture) -> {home,away,userTeam,userSubIn,userOut,venue:{stadium,capacity,time},competition,label,fixtureId}
 *     teamSpec tem extras: gkKit, short, clubId, userTrust 0..1 (confiança dos companheiros: passam mais a bola)
 *     userOut=true (lesão/suspensão/fora): use simulateMatch.
 * applyResult(C,fixture,result) -> {rating,xp,points,attrGains,relDelta:{coach,fans,mates},money,news:[],objectives:[{text,done,reward}],
 *     injury,suspension,shootout:[h,a]|null,offers:[],calledUp,seasonEnd:null|{season,division,position,label,champion,promoted,relegated,
 *     newDivision,awards:[],stats,champions:{A,B,C,D,CUP},up:{},down:{},ovrFrom,ovrTo,age}, next:fixture}
 * trainingPlans() -> [{id,name,text,attrs:[]}] ; drills via drills(C) -> [{id,name,attr,energy,text}] ; train -> {ok,msg,gains,grade} ; C.trainingLeft
 * offers(C) -> [{id,type:'transferencia'|'emprestimo'|'renovacao',clubId,name,short,division,divisionName,rep,role,salary,years,fee,num,expires,text}]
 * availableNumbers(C) -> [n livres] ; requestNumber(C,n) -> {ok,msg}
 * pendingTalks(C) -> [{id,who:'Técnico'|...,role:'tecnico'|'imprensa'|'torcida'|'companheiros'|'agente',text,choices:[{id,text}]}] ; talk -> {ok,msg,relDelta}
 * news(C) -> [{date,type,title,text}] (mais nova primeiro)
 * objectives(C) -> [{id,scope:'jogo'|'temporada',text,progress,target,done,reward}]
 * C.stats -> [{season,clubId,club,division,games,starts,minutes,goals,assists,avg,ratingSum,motm,yellow,red,saves,cleanSheets,passes,passOk,tackles,shots}]
 * awards(C) -> [{season,title,detail,icon}]
 *
 * ===== EXTRAS =====
 * migrate(C)->C|null (v1 é descartado); leagues()->[{id,name,clubs}]; groups(C,division)->[{id,label,rows}]; knockouts(C,comp)->[{key,label,ties}]
 * roundGames(C,comp,round)->[fixture]; careerTotals(C); numberList(C)->[{n,free,owner}]; attrCost(C,attr); potentialLabel(C)
 * formArrow(C)->0..4 (péssima..ótima); relLabels(C)->{coach,fans,mates} texto; windowInfo(C)->{open,name,from,to}
 * seasonSummary(C)->{position,label}; shop(C)->[{id,name,price,text}], buy(C,id); setAppearance(C,app); setSettings(C,s); setName(C,name)
 * ATTR_LABEL, POS_LABEL, DIV_NAME, POSITIONS
 *
 * ===== REGULAMENTOS (2026, ver docs/PESQUISA-carreira.md) =====
 * A: 38 rodadas, caem 4. B: 38 rodadas, sobem 2 + 2 dos playoffs (3x6, 4x5), caem 4.
 * C: turno único, 8 -> 2 quadrangulares -> final; sobem 4, caem 2 (20 clubes em 2026, 24 em 2027; 28 em 2 grupos a partir de 2028, caem 6).
 * D: 96 clubes, 16 grupos de 6 -> mata-mata de 64; sobem 4 semifinalistas + 2 do playoff das quartas.
 * Simplificações: vagas da D não passam pelos estaduais (clubes que faltam entram de uma lista de reserva); Copa do Brasil com 64 clubes, em que o
 * clube do usuário sempre entra; clube do usuário eliminado cedo na D disputa uma copa estadual de 8 clubes (EST) para seguir jogando. */
var Career = (() => {
'use strict';
const inNode = typeof module !== 'undefined' && module.exports;
let ENG = null;
function eng() {
  if (ENG) return ENG;
  if (typeof Engine !== 'undefined') ENG = Engine;
  else if (inNode) { try { ENG = require('./engine.js'); } catch (e) { ENG = null; } }
  return ENG || {};
}

const NOTA = typeof Rating !== 'undefined' ? Rating : require('./rating.js');   // tabela de nota por posição

/* ---------- Constantes ---------- */
const V = 2;
const ATTRS = ['pace', 'shoot', 'pass', 'dribble', 'defend', 'physical'];
const ATTR_LABEL = { pace: 'Velocidade', shoot: 'Finalização', pass: 'Passe', dribble: 'Drible', defend: 'Defesa', physical: 'Físico' };
const POSITIONS = ['GK', 'CB', 'LB', 'RB', 'CDM', 'CM', 'CAM', 'LM', 'RM', 'LW', 'RW', 'ST'];
const POS_LABEL = { GK: 'Goleiro', CB: 'Zagueiro', LB: 'Lateral-esquerdo', RB: 'Lateral-direito', CDM: 'Volante', CM: 'Meia central', CAM: 'Meia-atacante',
  LM: 'Meia-esquerda', RM: 'Meia-direita', LW: 'Ponta-esquerda', RW: 'Ponta-direita', ST: 'Centroavante' };
const DIVS = ['A', 'B', 'C', 'D'], EUR = ['ING', 'ING2', 'ESP', 'ESP2', 'ITA', 'ITA2', 'GER', 'GER2', 'FRA', 'FRA2', 'POR', 'POR2', 'NED', 'NED2', 'ARG', 'ARG2'], TODAS = DIVS.concat(EUR), grupoDe = d => DIVS.includes(d) ? 'BR' : d.slice(0, 3);
const DIV_NAME = { A: 'Brasileirão Série A', B: 'Brasileirão Série B', C: 'Brasileirão Série C', D: 'Brasileirão Série D', CUP: 'Copa do Brasil', EST: 'Copa Estadual', LIB: 'Libertadores', SUL: 'Sul-Americana', INT: 'Exterior', ING: 'Premier League', ING2: 'Championship', ESP: 'La Liga', ESP2: 'LaLiga 2', ITA: 'Serie A da Itália', GER: 'Bundesliga', FRA: 'Ligue 1', POR: 'Liga Portugal', ITA2: 'Serie B da Itália', GER2: '2. Bundesliga', FRA2: 'Ligue 2', POR2: 'Liga Portugal 2', NED: 'Eredivisie', NED2: 'Eerste Divisie', ARG: 'Liga Argentina', ARG2: 'Primera Nacional', UCL: 'Liga dos Campeões', UEL: 'Europa League', UECL: 'Conference League', UF: 'Estadual', SEL: 'Seleção', CDM: 'Copa do Mundo' };
const nomeia = () => { for (const q of [COPAS, SUPERS]) for (const k in q) DIV_NAME[k] = q[k][0]; };
const VAGAS = { ING: 5, ESP: 4, ITA: 4, GER: 4, FRA: 3, POR: 2, NED: 2 }, temSegunda = d => EUR.includes(d + '2'), timeB = id => /^Jong | B$|^Celta Fortuna$/.test((DB().by[id] || {}).name || ''); // vagas na Liga dos Campeões; as duas seguintes vão à Europa League e a outra à Conference
const jogosLiga = (d, n) => d === 'ARG' ? n - 1 : 2 * (n - 1); // na Argentina são 30 clubes em turno único
const CONT = ['LIB', 'SUL', 'UCL', 'UEL', 'UECL'],
  // copas nacionais de fora [nome, liga] e supercopas [nome, título de cada lado]
  COPAS = { CIN: ['Copa da Inglaterra', 'ING'], CES: ['Copa do Rei', 'ESP'], CIT: ['Copa da Itália', 'ITA'], CAL: ['Copa da Alemanha', 'GER'], CFR: ['Copa da França', 'FRA'], CPT: ['Taça de Portugal', 'POR'], CHO: ['Copa da Holanda', 'NED'], CAR: ['Copa Argentina', 'ARG'] },
  SUPERS = { SBR: ['Supercopa do Brasil', 'A', 'CUP'], SIN: ['Supercopa da Inglaterra', 'ING', 'CIN'], SES: ['Supercopa da Espanha', 'ESP', 'CES'], SIT: ['Supercopa da Itália', 'ITA', 'CIT'], SAL: ['Supercopa da Alemanha', 'GER', 'CAL'], SFR: ['Supercopa da França', 'FRA', 'CFR'], SPT: ['Supercopa de Portugal', 'POR', 'CPT'], SHO: ['Supercopa da Holanda', 'NED', 'CHO'], SAR: ['Supercopa Argentina', 'ARG', 'CAR'], REC: ['Recopa Sul-Americana', 'LIB', 'SUL'], SUE: ['Supercopa da Europa', 'UCL', 'UEL'] },
  MATA = ['CUP', 'UF'].concat(Object.keys(COPAS), Object.keys(SUPERS)), PAIS = { NED: 'Holanda', TUR: 'Turquia', BEL: 'Bélgica', SCO: 'Escócia', GRE: 'Grécia', AUT: 'Áustria', SUI: 'Suíça', DEN: 'Dinamarca', UKR: 'Ucrânia', CZE: 'Tchéquia', POL: 'Polônia', ARG: 'Argentina', URU: 'Uruguai', CHI: 'Chile', PAR: 'Paraguai', COL: 'Colômbia', ECU: 'Equador', PER: 'Peru', BOL: 'Bolívia', VEN: 'Venezuela', ING: 'Inglaterra', ESP: 'Espanha', ITA: 'Itália', GER: 'Alemanha', FRA: 'França', POR: 'Portugal' };
const FIRST_EN = 'Jack Harry Oliver George Charlie Thomas James William Jacob Alfie Oscar Leo Archie Joshua Ethan Samuel Daniel Benjamin Lewis Callum Connor Kieran Reece Jordan Marcus Aaron Dominic Tyler Ryan Nathan'.split(' '), LAST_EN = 'Ashworth Barlow Carter Dawson Ellis Fletcher Gibson Hartley Ingram Jennings Knowles Lawton Marsden Norris Osborne Pickering Radford Sheldon Thornton Underhill Vickers Walton Yardley Bradshaw Holloway Whitaker Prescott Langley Mercer Tindall'.split(' ');
const UFN = { SP: 'Paulistão', RJ: 'Carioca', MG: 'Mineiro', RS: 'Gauchão', PR: 'Paranaense', SC: 'Catarinense', BA: 'Baianão', PE: 'Pernambucano', CE: 'Cearense', GO: 'Goianão', PA: 'Parazão', AM: 'Amazonense', MT: 'Mato-Grossense', MS: 'Sul-Mato-Grossense', ES: 'Capixaba', DF: 'Candangão', AL: 'Alagoano', SE: 'Sergipano', PB: 'Paraibano', RN: 'Potiguar', PI: 'Piauiense', MA: 'Maranhense', TO: 'Tocantinense', RO: 'Rondoniense', AC: 'Acreano', RR: 'Roraimense', AP: 'Amapaense' };
const FIRST_ES = 'Santiago Mateo Nicolás Joaquín Facundo Franco Tomás Agustín Emiliano Gonzalo Matías Sebastián Juan Diego Cristian Luis Jhon Brayan Kevin Ángel Álvaro Iván Maximiliano Lautaro Ezequiel Rodrigo Federico Leandro Esteban Marcos'.split(' '), LAST_ES = 'González Rodríguez Fernández López Martínez Sánchez Romero Díaz Torres Ruiz Benítez Acosta Medina Herrera Aguirre Giménez Cabrera Rojas Vargas Quintero Mosquera Caicedo Paredes Villalba Ortiz Sosa Ferreyra Molina Castillo Ibarra Bravo Fuentes Salazar Zambrano'.split(' ');
const DIV_SIZE = { A: 20, B: 20, C: 20, D: 96 };
const DIV_LEVEL = { A: 75, B: 68, C: 63, D: 57, INT: 74, ING: 82, ING2: 73, ESP: 78, ESP2: 69, ITA: 79, GER: 79, FRA: 76, POR: 71, ITA2: 68, GER2: 68, FRA2: 66, POR2: 63, NED: 70, NED2: 61, ARG: 68, ARG2: 61 };
const FORMS_FALLBACK = {
  '4-4-2': ['GK', 'LB', 'CB', 'CB', 'RB', 'LM', 'CM', 'CM', 'RM', 'ST', 'ST'],
  '4-3-3': ['GK', 'LB', 'CB', 'CB', 'RB', 'CM', 'CDM', 'CM', 'LW', 'ST', 'RW'],
  '4-2-3-1': ['GK', 'LB', 'CB', 'CB', 'RB', 'CDM', 'CDM', 'LM', 'CAM', 'RM', 'ST'],
  '3-5-2': ['GK', 'CB', 'CB', 'CB', 'LM', 'CM', 'CDM', 'CM', 'RM', 'ST', 'ST']
};
const W_ROLE = {
  GK: [.05, 0, .1, .05, .6, .2], CB: [.15, .03, .12, .05, .45, .2], LB: [.2, .05, .15, .1, .35, .15], RB: [.2, .05, .15, .1, .35, .15],
  CDM: [.12, .05, .2, .1, .38, .15], CM: [.15, .12, .25, .15, .2, .13], CAM: [.15, .18, .25, .22, .05, .15], LM: [.22, .1, .2, .2, .2, .08],
  RM: [.22, .1, .2, .2, .2, .08], LW: [.25, .2, .12, .28, .03, .12], RW: [.25, .2, .12, .28, .03, .12], ST: [.2, .3, .08, .2, .03, .19]
};
// quanto cada posição rende improvisada no slot
const FIT = {
  GK: { GK: 1 }, CB: { CB: 1, CDM: .91, LB: .9, RB: .9 }, LB: { LB: 1, LM: .94, RB: .92, CB: .9 }, RB: { RB: 1, RM: .94, LB: .92, CB: .9 },
  CDM: { CDM: 1, CM: .97, CB: .91 }, CM: { CM: 1, CDM: .97, CAM: .96, LM: .92, RM: .92 }, CAM: { CAM: 1, CM: .96, LW: .95, RW: .95, ST: .92, LM: .94, RM: .94 },
  LM: { LM: 1, LW: .98, RM: .95, RW: .95, CAM: .94, LB: .92, CM: .92 }, RM: { RM: 1, RW: .98, LM: .95, LW: .95, CAM: .94, RB: .92, CM: .92 },
  LW: { LW: 1, LM: .98, RW: .97, ST: .94, CAM: .94, RM: .93 }, RW: { RW: 1, RM: .98, LW: .97, ST: .94, CAM: .94, LM: .93 }, ST: { ST: 1, LW: .93, RW: .93, CAM: .93 }
};
const OFFS = { // perfil típico por posição, antes de ajustar ao overall
  GK: [-22, -45, -8, -28, 6, 2], CB: [-6, -25, -8, -14, 5, 6], LB: [6, -14, 0, 1, 1, -1], RB: [6, -14, 0, 1, 1, -1], CDM: [-4, -11, 2, -3, 4, 4],
  CM: [-2, -5, 5, 2, -4, 0], CAM: [0, 0, 5, 5, -22, -6], LM: [6, -3, 1, 4, -8, -4], RM: [6, -3, 1, 4, -8, -4], LW: [7, 0, -2, 6, -28, -6],
  RW: [7, 0, -2, 6, -28, -6], ST: [2, 6, -8, 0, -32, 2]
};
const GOALW = { GK: 0, CB: 1.2, LB: .9, RB: .9, CDM: 1.4, CM: 2.6, CAM: 5, LM: 4, RM: 4, LW: 6.5, RW: 6.5, ST: 11 };
const ASSTW = { GK: .1, CB: .7, LB: 3, RB: 3, CDM: 2, CM: 4.5, CAM: 7, LM: 6, RM: 6, LW: 6, RW: 6, ST: 4 };
const NEED = { GK: 3, CB: 4, LB: 2, RB: 2, CDM: 3, CM: 3, CAM: 2, LW: 2, RW: 2, ST: 3 };
const PREF_NUM = { GK: [1, 12, 22], CB: [3, 4, 13, 14], LB: [6, 16, 36], RB: [2, 22, 23], CDM: [5, 15, 25], CM: [8, 18, 28], CAM: [10, 20, 30], LM: [11, 17, 21],
  RM: [7, 17, 27], LW: [11, 21, 31], RW: [7, 17, 37], ST: [9, 19, 29, 99] };
const FIRST = 'Lucas Matheus Gabriel Rafael Bruno Diego Thiago Felipe Caio Rodrigo Vitor Gustavo Leandro Renan Igor Marcelo Eduardo Samuel Davi Pedro Hugo André Júlio Ricardo Daniel Enzo Otávio Wesley Jefferson Alan Kaique Yuri João Luan Murilo Nathan Emerson Everton Marlon Patrick Ruan Wallace Douglas Cauã Breno Vinícius Robson Denílson Geovane Ítalo'.split(' ');
const LAST = 'Silva Souza Costa Santos Oliveira Pereira Rocha Almeida Nascimento Lima Araújo Ribeiro Carvalho Gomes Martins Barbosa Moreira Teixeira Mendes Cardoso Freitas Dias Pinto Vieira Baiano Paulista Goiano Mineiro Júnior Neto Ferraz Batista Moura Tavares Peixoto Cunha Brito Fonseca Sales Queiroz Paixão Macedo'.split(' ');
// clubes usados só para completar divisões (nomes e cidades reais; elencos fictícios)
const SPARE = [['Juventus-SP', 'JUV', 'São Paulo', 'SP', '#7b1230'], ['Bangu', 'BAN', 'Rio de Janeiro', 'RJ', '#c8102e'], ['América-RJ', 'AME', 'Rio de Janeiro', 'RJ', '#d50000'], ['Olaria', 'OLA', 'Rio de Janeiro', 'RJ', '#1f4fa3'],
  ['Marília', 'MAR', 'Marília', 'SP', '#1b75bb'], ['São Bento', 'SBE', 'Sorocaba', 'SP', '#1a4fa0'], ['Comercial-SP', 'COM', 'Ribeirão Preto', 'SP', '#111111'], ['Rio Branco-SP', 'RBR', 'Americana', 'SP', '#111111'],
  ['União São João', 'USJ', 'Araras', 'SP', '#0b7a3b'], ['Paulista', 'PAU', 'Jundiaí', 'SP', '#b5121b'], ['Pelotas', 'PEL', 'Pelotas', 'RS', '#1d4ea2'], ['Veranópolis', 'VER', 'Veranópolis', 'RS', '#1c3f94'],
  ['Passo Fundo', 'PFU', 'Passo Fundo', 'RS', '#c8102e'], ['Metropolitano', 'MET', 'Blumenau', 'SC', '#0a7d3f'], ['Camboriú', 'CAM', 'Camboriú', 'SC', '#e87722'], ['Hercílio Luz', 'HLZ', 'Tubarão', 'SC', '#c8102e'],
  ['Rio Branco-PR', 'RBP', 'Paranaguá', 'PR', '#c8102e'], ['Paraná Clube', 'PRC', 'Curitiba', 'PR', '#1b3f94'], ['Villa Nova-MG', 'VNO', 'Nova Lima', 'MG', '#c8102e'], ['Uberaba', 'UBE', 'Uberaba', 'MG', '#c8102e'],
  ['Caldense', 'CAL', 'Poços de Caldas', 'MG', '#0a7d3f'], ['Democrata-GV', 'DEM', 'Governador Valadares', 'MG', '#111111'], ['Desportiva Ferroviária', 'DES', 'Cariacica', 'ES', '#7b1230'], ['Vitória-ES', 'VTE', 'Vitória', 'ES', '#1b75bb'],
  ['Galícia', 'GAL', 'Salvador', 'BA', '#1b75bb'], ['Fluminense de Feira', 'FLF', 'Feira de Santana', 'BA', '#0a7d3f'], ['Vitória da Conquista', 'VCO', 'Vitória da Conquista', 'BA', '#0a7d3f'], ['Bahia de Feira', 'BAF', 'Feira de Santana', 'BA', '#1b3f94'],
  ['Estanciano', 'ESC', 'Estância', 'SE', '#f2c500'], ['CEOV', 'CEO', 'Várzea Grande', 'MT', '#c8102e'], ['Murici', 'MUR', 'Murici', 'AL', '#0a7d3f'], ['Coruripe', 'CRP', 'Coruripe', 'AL', '#0a7d3f'],
  ['Central', 'CEN', 'Caruaru', 'PE', '#111111'], ['Salgueiro', 'SAL', 'Salgueiro', 'PE', '#c8102e'], ['Campinense', 'CPN', 'Campina Grande', 'PB', '#c8102e'], ['Nacional de Patos', 'NPT', 'Patos', 'PB', '#0a7d3f'],
  ['Baraúnas', 'BRN', 'Mossoró', 'RN', '#c8102e'], ['Potiguar', 'POT', 'Mossoró', 'RN', '#c8102e'], ['Icasa', 'ICA', 'Juazeiro do Norte', 'CE', '#0a7d3f'], ['Guarany de Sobral', 'GUS', 'Sobral', 'CE', '#c8102e'],
  ['Parnahyba', 'PAR', 'Parnaíba', 'PI', '#1b3f94'], ['River-PI', 'RIV', 'Teresina', 'PI', '#c8102e'], ['Moto Club', 'MOT', 'São Luís', 'MA', '#c8102e'], ['Cametá', 'CMT', 'Cametá', 'PA', '#c8102e'],
  ['São Raimundo-PA', 'SRP', 'Santarém', 'PA', '#111111'], ['São Francisco-PA', 'SFR', 'Santarém', 'PA', '#1b75bb'], ['Princesa do Solimões', 'PRI', 'Manacapuru', 'AM', '#c8102e'], ['Fast Clube', 'FAS', 'Manaus', 'AM', '#1b3f94'],
  ['Atlético Acreano', 'ATC', 'Rio Branco', 'AC', '#1b75bb'], ['Ji-Paraná', 'JIP', 'Ji-Paraná', 'RO', '#1b3f94'], ['Vilhenense', 'VIL', 'Vilhena', 'RO', '#c8102e'], ['Ypiranga-AP', 'YAP', 'Macapá', 'AP', '#1b3f94'],
  ['Interporto', 'INT', 'Porto Nacional', 'TO', '#c8102e'], ['Palmas', 'PAL', 'Palmas', 'TO', '#1b3f94'], ['Gurupi', 'GUR', 'Gurupi', 'TO', '#1b75bb'], ['Sobradinho', 'SOB', 'Sobradinho', 'DF', '#111111'],
  ['Taguatinga', 'TAG', 'Taguatinga', 'DF', '#1b75bb'], ['Itumbiara', 'ITU', 'Itumbiara', 'GO', '#1b75bb'], ['Comercial-MS', 'CMS', 'Campo Grande', 'MS', '#c8102e'], ['Cene', 'CNE', 'Campo Grande', 'MS', '#f2c500']];
const REGION = { SP: 1, RJ: 1, MG: 1, ES: 1, PR: 2, SC: 2, RS: 2, GO: 3, DF: 3, MT: 3, MS: 3, TO: 3, BA: 4, SE: 4, AL: 4, PE: 4, PB: 5, RN: 5, CE: 5, PI: 5, MA: 5, PA: 6, AM: 6, AP: 6, AC: 7, RO: 7, RR: 6 };

/* ---------- Utilidades ---------- */
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const r1 = v => Math.round(v * 10) / 10;
const norm = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]/g, '');
function hash(s) { let h = 2166136261; s = String(s); for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } h ^= h >>> 15; h = Math.imul(h, 2246822507); h ^= h >>> 13; return h >>> 0; }
const h01 = s => hash(s) / 4294967296;
let cur = { rng: 12345 };                               // carreira corrente: dona do gerador aleatório (reprodutível e salvo em C.rng)
function rand() { let t = (cur.rng = (cur.rng + 0x6D2B79F5) | 0); t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }
const use = C => { cur = C; return C; };
const rnd = (a, b) => a + rand() * (b - a);
const ri = (a, b) => Math.floor(rnd(a, b + 1));
const pick = a => a[Math.floor(rand() * a.length)];
const gauss = () => (rand() + rand() + rand() + rand() - 2) * 1.73;   // ~N(0,1)
function poisson(l) { const L = Math.exp(-l); let k = 0, p = 1; do { k++; p *= rand(); } while (p > L && k < 12); return k - 1; }
function weighted(items, w) { let s = 0; for (const it of items) s += Math.max(0, w(it)); let x = rand() * s; for (const it of items) { x -= Math.max(0, w(it)); if (x <= 0) return it; } return items[items.length - 1]; }
const DAY = 864e5;
const dn = iso => Math.round(Date.parse(iso + 'T00:00:00Z') / DAY);
const iso = n => new Date(n * DAY).toISOString().slice(0, 10);
const wd = n => (((n + 4) % 7) + 7) % 7;                                // 0 = domingo
const onWd = (y, md, w) => { const n = dn(y + '-' + md); let d = w - wd(n); if (d > 3) d -= 7; if (d < -3) d += 7; return n + d; };
const money = v => 'R$ ' + (v >= 1e6 ? (v / 1e6).toFixed(1).replace('.', ',') + ' mi' : v >= 1e3 ? Math.round(v / 1e3) + ' mil' : Math.round(v));
const fmtDate = d => d.slice(8, 10) + '/' + d.slice(5, 7);
const round2sig = v => { const m = Math.pow(10, Math.max(0, Math.floor(Math.log10(Math.max(1, v))) - 1)); return Math.round(v / m) * m; };

function overall(pos, a) {
  const e = eng();
  if (e.overallOf) { const v = e.overallOf(pos, a); if (v >= 0) return Math.round(v); }
  let s = 0; ATTRS.forEach((k, i) => { s += W_ROLE[pos][i] * a[k]; }); return Math.round(s);
}
// Atributos coerentes com overall + posição, determinísticos por id (por isso não são salvos)
function attrsFor(id, pos, ovr) {
  const o = OFFS[pos], a = {}; let base = ovr;
  const nz = ATTRS.map((k, i) => (h01(id + k) - .5) * 12);
  for (let it = 0; it < 7; it++) {
    ATTRS.forEach((k, i) => { a[k] = Math.round(clamp(base + o[i] + nz[i], 12, 99)); });
    const d = ovr - overall(pos, a); if (!d) break; base += d;
  }
  return a;
}
function forms() { const F = eng().FORMS; if (!F) return FORMS_FALLBACK; const o = {}; for (const k in F) if (Array.isArray(F[k])) o[k] = F[k].map(s => s[0]); return o; }

/* ---------- Base estática (BR_DATA) ---------- */
let DBC = null;
function rawData() {
  const g = typeof window !== 'undefined' ? window : globalThis;
  if (g.BR_DATA) return g.BR_DATA;
  if (inNode) {
    const box = {}; box.window = box;
    try {
      const fs = require('fs'), path = require('path'), vm = require('vm'); vm.createContext(box);
      for (const l of ['a', 'b', 'c', 'd']) { const f = path.join(__dirname, 'data', 'serie-' + l + '.js'); if (fs.existsSync(f)) { try { vm.runInContext(fs.readFileSync(f, 'utf8'), box); } catch (e) { /* arquivo em edição */ } } }
    } catch (e) { /* sem fs */ }
    return box.BR_DATA || {};
  }
  return {};
}
function spareClub(s, div) {
  const id = 'r-' + norm(s[0]);
  return { id, name: s[0], short: s[1], city: s[2], uf: s[3], stadium: 'Estádio Municipal', capacity: 6000, rep: 14 + hash(id) % 14, coach: null, realSquad: false, players: [], fictional: false,
    kits: [{ shirt: s[4], shirt2: '#ffffff', pattern: 'solid', shorts: '#ffffff', socks: s[4], num: '#ffffff' }, { shirt: '#ffffff', shirt2: s[4], pattern: 'solid', shorts: s[4], socks: '#ffffff', num: s[4] }],
    gkKit: { shirt: '#f2c500', shorts: '#111111', socks: '#f2c500', num: '#111111' }, div };
}
function DB() {
  if (DBC) return DBC;
  const raw = rawData(), by = {}, div = {}, names = new Set();
  let spares = SPARE.map(s => spareClub(s, 'D'));
  spares.forEach(s => { by[s.id] = s; });
  for (const d of DIVS) {
    div[d] = [];
    for (const c of (raw[d] && raw[d].clubs) || []) {
      if (!c || !c.id || (by[c.id] && !c.id.startsWith('r-')) || div[d].length >= DIV_SIZE[d]) continue;
      const k = Object.assign({ short: String(c.name).slice(0, 3).toUpperCase(), uf: '', city: '', stadium: 'Estádio', capacity: 8000, players: [] }, c, { div: d });
      k.rep = c.rep > 0 ? c.rep : { A: 72, B: 55, C: 40, D: 25 }[d];
      if (!k.kits || !k.kits.length) k.kits = spareClub([k.name, k.short, '', '', '#1b3f94']).kits;
      if (!k.kits[1]) k.kits = [k.kits[0], spareClub([k.name, k.short, '', '', k.kits[0].shirt || '#1b3f94']).kits[1]];
      if (!k.gkKit) k.gkKit = spares[0].gkKit;
      by[c.id] = k; div[d].push(k); names.add(norm(k.name));
    }
  }
  spares = spares.filter(s => !names.has(norm(s.name)));
  let n = 0;
  const fic = d => { n++; const c = spareClub(['Esporte Clube ' + LAST[n % LAST.length] + ' ' + (Math.floor(n / LAST.length) + 1), 'E' + String(n).padStart(2, '0'), 'Interior', Object.keys(REGION)[n % 27], ['#1b3f94', '#c8102e', '#0a7d3f', '#111111', '#f2c500'][n % 5]], d); c.fictional = true; by[c.id] = c; return c; };
  for (const d of DIVS) while (div[d].length < DIV_SIZE[d]) {   // completa divisões ausentes/incompletas
    let c = d === 'D' ? spares.shift() : null;
    if (!c) c = fic(d);
    c.div = d; if (d !== 'D') c.rep = { A: 66, B: 52, C: 38 }[d] + hash(c.id) % 14;
    div[d].push(c);
  }
  const claro = h => rgb(h).reduce((a, b) => a + b) > 480;
  // [nome, sigla, cidade, país, estádio, capacidade, força, cor 1, cor 2, desenho]
  const fora = (e, d, id) => { const k = spareClub([e[0], e[1], e[2], PAIS[e[3]] || e[3], e[7]], d); k.id = id; k.pais = e[3]; k.stadium = e[4]; k.capacity = +e[5]; k.rep = +e[6]; k.kits[0].shirt2 = e[8]; k.kits[0].pattern = e[9]; k.kits[0].num = claro(e[7]) ? (claro(e[8]) ? '#111111' : e[8]) : '#ffffff'; k.kits[0].shorts = claro(e[7]) ? (claro(e[8]) ? '#111111' : e[8]) : e[7]; k.kits[0].socks = e[7];
    k.kits[1] = claro(e[7]) ? { shirt: claro(e[8]) ? '#1b2a4a' : e[8], shirt2: e[7], pattern: 'solid', shorts: claro(e[8]) ? '#1b2a4a' : e[8], socks: claro(e[8]) ? '#1b2a4a' : e[8], num: '#ffffff' } : { shirt: '#ffffff', shirt2: e[7], pattern: 'solid', shorts: '#ffffff', socks: '#ffffff', num: e[7] }; by[k.id] = k; return k; };
  const W = typeof window !== 'undefined' ? window : {}, ext = (W.CONTINENTAL || []).map(e => fora(e, 'INT', 'x-' + norm(e[0])));
  const gente = L => (L || []).map(r => ({ name: r[0], pos: r[1], age: r[2], ovr: r[3], num: r[4], foot: r[5] ? 'L' : 'R', height: r[6], skin: r[7], nat: r[8], fictional: !!r[9] }));
  // quem aparece nas duas bases (transferido na virada do ano) fica só no clube brasileiro, que é a lista mais nova
  const daqui = {}; for (const d of DIVS) for (const k of div[d]) for (const p of k.players || []) (daqui[p.name] = daqui[p.name] || []).push(p); const repetido = p => (daqui[p.name] || []).some(q => q.height === p.height && (q.nat || 'BRA') === (p.nat || 'BRA') && Math.abs(q.age - p.age) < 2);
  for (const d of EUR) div[d] = ((W.EUROPA || {})[d] || []).map(e => { const k = fora([e[0], e[1], e[2], d.slice(0, 3)].concat(e.slice(3, 9)), d, 'e-' + norm(e[0])); k.players = gente(e[9]).filter(p => !repetido(p)); return k; });
  for (const d in W.EUROPA_ANTIGOS || {}) for (const e of W.EUROPA_ANTIGOS[d]) if (!by['e-' + norm(e[0])]) fora([e[0], e[1], e[2], d.slice(0, 3)].concat(e.slice(3, 9)), d, 'e-' + norm(e[0])); // caíram para fora das ligas do jogo: ficam só para as carreiras que já os tinham
  const extUE = (W.FORA_UE || []).map(e => { const k = fora(e.slice(0, 3).concat(e[9], e.slice(3, 9)), 'INT', 'x-' + norm(e[0])); k.players = gente(e[10]); return k; }); // convidados da Europa League e da Conference
  const sel = (W.SELECOES || []).map(e => { const o = e[10].map(r => r[3]).sort((x, y) => y - x).slice(0, 14), k = fora([e[1], e[2], e[3], e[0], e[4], e[5], Math.round(o.reduce((x, y) => x + y, 0) / o.length), e[6], e[7], e[8]], 'SEL', 'n-' + e[0].toLowerCase()); k.pais = e[0]; k.nomePais = e[1]; k.cont = e[9]; k.players = gente(e[10]); return k; });
  if (sel[0]) { Object.assign(sel[0].kits[0], { shorts: '#1f4fc4', socks: '#ffffff', num: '#0b7a3b' }); sel[0].kits[1] = { shirt: '#1f4fc4', shirt2: '#ffffff', pattern: 'solid', shorts: '#ffffff', socks: '#1f4fc4', num: '#ffffff' }; sel[0].uf = 'RJ'; }
  const livres = W.VIRADA27 ? virada27(W.VIRADA27, by, div, spares) : [];
  while (spares.length < 10) spares.push(fic('D'));                // a Série C cresce até 2028: a D precisa de 8 clubes novos
  if (W.Editar) W.Editar.clubes(by);
  DBC = { by, div, spares, livres, ext, extUE, sel, season: W.VIRADA27 ? 2027 : (raw.A && raw.A.season) || (raw.B && raw.B.season) || 2026, format: { C: raw.C && raw.C.format, D: raw.D && raw.D.format } };
  return DBC;
}
/* Janeiro de 2027 (data/virada27.js): divisões novas, volta de empréstimo, transferências e fim de contrato. Carreiras antigas têm os próprios elencos no save e não mudam. */
function virada27(V, by, div, spares) {
  for (const q of V.novos) { const k = spareClub(q.slice(0, 5), 'D'); k.stadium = q[5]; k.capacity = q[6]; by[k.id] = k; }
  const era = DIVS.flatMap(d => div[d]), sobe = { A: 72, B: 55, C: 40, D: 25 };
  for (const d of DIVS) div[d] = V.div[d].map(id => by[id]).filter(Boolean).map(k => { if (k.div !== d) k.rep = Math.round((k.rep * 2 + sobe[d]) / 3); k.div = d; k.group = k.grupo = null; return k; });
  const dentro = new Set(DIVS.flatMap(d => div[d])), fica = era.filter(k => !dentro.has(k)).concat(spares.filter(k => !dentro.has(k))); spares.length = 0; spares.push(...fica);
  const livres = [], vai = [];
  for (const id in V.mov) { const k = by[id], m = V.mov[id]; if (!k) continue; k.players = k.players.filter(p => { const d = m[p.name]; if (d === undefined) return true; if (d === -1) livres.push(Object.assign({ de: k.name }, p)); else if (d && by[d]) vai.push([d, p]); return false; }); }
  for (const [d, p] of vai) { const k = by[d]; if (!(k.players || []).some(x => x.name === p.name)) (k.players = k.players || []).push(Object.assign({}, p, k.players.some(x => x.num === p.num) ? { num: 0 } : {})); }
  for (const id in by) { const L = by[id].players; if (V.mov[id] && L && L.length > 37) { const c = L.slice().sort((a, b) => a.ovr - b.ovr).filter(p => p.pos !== 'GK').slice(0, L.length - 37); by[id].players = L.filter(p => !c.includes(p)); } }
  return livres.sort((a, b) => b.ovr - a.ovr);
}
function livresReais() { return DB().livres.map((p, i) => { const pos = POSITIONS.includes(p.pos) ? p.pos : 'CM'; return ['lv:' + i, p.name, p.num || PREF_NUM[pos][0], POSITIONS.indexOf(pos), p.age || 27, p.ovr || 58, potFor(p.ovr || 58, p.age || 27), p.foot === 'L' ? 1 : 0, p.height > 150 ? p.height : HGT[pos], p.skin >= 0 ? p.skin : hash('lv' + i) % 6, p.nat && p.nat !== 'BRA' ? p.nat : 0, 0]; }); }
function lvFromRep(rep, d) { return clamp(({ A: 57, B: 53, C: 51, D: 50, INT: 55, ING: 57, ESP: 55, ITA: 56, GER: 56, FRA: 55, POR: 51 }[d.slice(0, 3)] || 51) + rep * ({ A: .25, B: .26, C: .27, D: .3, INT: .25, ING: .29, ESP: .29, ITA: .29, GER: .29, FRA: .29, POR: .31 }[d.slice(0, 3)] || .25), 48, 86); }

/* ---------- Jogadores: linha compacta ---------- */
// [id, nome, num, posIdx, idade, ovr, pot, canhoto, altura, pele, nat|0, fictício]
const I = { id: 0, name: 1, num: 2, pos: 3, age: 4, ovr: 5, pot: 6, left: 7, h: 8, skin: 9, nat: 10, fic: 11 };
const HGT = { GK: 189, CB: 187, LB: 177, RB: 177, CDM: 182, CM: 179, CAM: 176, LM: 175, RM: 175, LW: 175, RW: 175, ST: 183 };
const posOf = r => POSITIONS[r[3]];
function genName() { const a = pick(FIRST); return rand() < .22 ? a + ' ' + pick(FIRST) : a + ' ' + pick(LAST); }
function potFor(ovr, age) { return Math.round(clamp(age >= 26 ? ovr + 1 : ovr + (27 - age) * (.4 + rand() * 1.5), ovr, 93)); }
function genPlayer(id, pos, ovr, age, num) {
  ovr = Math.round(clamp(ovr, 40, 92)); age = age || Math.round(clamp(25 + gauss() * 4.5, 17, 37));
  return [id, genName(), num, POSITIONS.indexOf(pos), age, ovr, potFor(ovr, age), pos[0] === 'L' ? 1 : rand() < .2 ? 1 : 0, Math.round(HGT[pos] + gauss() * 4), Math.floor(rand() * 6), 0, 1];
}
function freeNum(used, pos, want) {
  if (want && !used.has(want)) return want;
  for (const n of PREF_NUM[pos] || []) if (!used.has(n)) return n;
  for (let n = 12; n < 100; n++) if (!used.has(n)) return n;
  for (let n = 2; n < 12; n++) if (!used.has(n)) return n; return 99;
}
function fillSquad(C, rows, clubId, level) { // garante cobertura por posição
  const used = new Set(rows.map(r => r[2]).filter(Boolean)), cnt = {};
  rows.forEach(r => { const p = posOf(r); cnt[p] = (cnt[p] || 0) + 1; });
  const near = { LW: ['LM'], RW: ['RM'], CDM: ['CM'], CM: ['CDM'], CAM: ['CM'] };
  for (const pos in NEED) {
    let have = (cnt[pos] || 0); for (const q of near[pos] || []) have += Math.max(0, (cnt[q] || 0) - (NEED[q] || 0));
    for (let i = have; i < NEED[pos] && rows.length < 40; i++) { const n = freeNum(used, pos); used.add(n); rows.push(genPlayer('g' + (C.uid++), pos, level - 1 - i * 3 + gauss() * 2.5, 0, n)); }
  }
  return rows;
}
function initRows(C, k) {
  const rows = [], used = new Set(), src = k.players || [], known = src.map(p => p.ovr).filter(o => o > 0).sort((a, b) => b - a).slice(0, 11);
  const lv = known.length >= 9 ? known.reduce((a, b) => a + b, 0) / known.length : lvFromRep(k.rep, k.div);
  const dy = Math.max(0, (C.season || DB().season) - DB().season);   // elenco real que entra depois de 2026 já chega mais velho
  src.forEach((p, i) => {
    if (!p || !p.name || rows.length >= 38 || (dy && p.age + dy > 37)) return;
    const pos = POSITIONS.includes(p.pos) ? p.pos : p.pos === 'CF' ? 'ST' : 'CM', age = (p.age > 14 ? p.age : 25) + dy;
    const ovr = Math.round(clamp(p.ovr > 0 ? p.ovr : lv - 2 + gauss() * 3, 35, 94));
    let n = p.num > 0 && p.num < 100 && !used.has(p.num) ? p.num : 0; if (n) used.add(n);
    rows.push([k.id + ':' + i, p.name, n, POSITIONS.indexOf(pos), age, ovr, potFor(ovr, age), p.foot === 'L' ? 1 : 0, p.height > 150 ? p.height : Math.round(HGT[pos] + gauss() * 4),
      p.skin >= 0 ? p.skin : hash(k.id + i) % 6, p.nat && p.nat !== 'BRA' ? p.nat : 0, p.fictional ? 1 : 0]);
    const ed = typeof window !== 'undefined' && window.Editar && window.Editar.de(p.name); if (ed && ed.ovr) { const w = rows[rows.length - 1]; w[5] = ed.ovr; w[6] = Math.max(w[6], ed.ovr); }
  });
  rows.forEach(r => { if (!r[2]) { r[2] = freeNum(used, posOf(r)); used.add(r[2]); } });
  return fillSquad(C, rows, k.id, lv);
}

/* ---------- Cache de execução (não salvo) ---------- */
const RT = new WeakMap();
function rt(C) { let r = RT.get(C); if (!r) { r = { xi: {}, attrs: {}, idx: null }; RT.set(C, r); } return r; }
function dirty(C, ...ids) { const r = rt(C); if (!ids.length) r.xi = {}; else ids.forEach(i => delete r.xi[i]); r.idx = null; }
function pIndex(C) { const r = rt(C); if (!r.idx) { r.idx = new Map(); for (const id in C.sq) for (const p of C.sq[id]) r.idx.set(p[0], [p, id]); } return r.idx; }
// sem dado próprio, o visual sai de sorteio com as proporções que se vê em campo: cabelo curto e degradê na maioria, comprido é raro
const estilo = (sk, h) => { const L = sk >= 4 ? [1, 1, 1, 1, 0, 11, 11, 12, 12, 13, 6, 7, 14, 10, 2, 0] : sk >= 2 ? [1, 1, 1, 2, 2, 2, 3, 3, 12, 11, 0, 4, 10, 2, 5, 1] : [2, 2, 2, 3, 3, 3, 4, 5, 1, 1, 5, 4, 2, 0, 9, 8]; return L[h % 16]; };
const corCab = (sk, age, h) => (age >= 36 && h % 4 === 0 ? 5 : sk >= 3 ? (h % 19 === 0 ? 6 : h % 23 === 0 ? 4 : 0) : sk === 2 ? [0, 0, 0, 1, 1, 2, 0, 4][h % 8] : [0, 1, 1, 2, 2, 3, 1, 4][h % 8]);
function refOf(C, row) {
  const x = refCru(C, row), ed = typeof window !== 'undefined' && window.Editar && window.Editar.de(row[1]); delete x._; if (ed) { if (ed.nome) x.name = ed.nome; if (ed.app) Object.assign(x.app, ed.app); } return x;
}
/* aparência de um jogador do mundo pelo nome, para as cenas */
function visual(C, nome) { for (const [r] of pIndex(C).values()) if (r[1] === nome) { const x = refOf(C, r); return { app: x.app, h: x.height }; } const a = typeof window !== 'undefined' && window.APARENCIA && window.APARENCIA[nome]; return a ? { app: { skin: a[0], hair: a[1], hairColor: a[2], beard: a[3], forma: a[4] || '', traco: a[5] } } : null; }
function refCru(C, row) {
  const c = C ? rt(C).attrs : {}, pos = posOf(row); let a = c[row[0]];
  if (!a || a.o !== row[5]) a = c[row[0]] = { o: row[5], v: attrsFor(row[0], pos, row[5]) };
  const h = hash(row[0]);
  const ap = typeof window !== 'undefined' && window.APARENCIA && !row[11] && window.APARENCIA[row[1]];
  return { id: row[0], name: row[1], num: row[2], pos, attrs: Object.assign({}, a.v), ovr: row[5], height: row[8], foot: row[7] ? 'L' : 'R', age: row[4], nat: row[10] || 'BRA', fictional: !!row[11], isUser: false,
    _: 0, app: { skin: ap ? ap[0] : row[9], hair: ap ? ap[1] : estilo(row[9], h), hairColor: ap ? ap[2] : corCab(row[9], row[4], h >>> 4), beard: ap ? ap[3] : row[4] < 20 ? (h >>> 8) % 2 : [0, 1, 1, 3, 3, 2, 1, 3][(h >>> 8) % 8], boots: (h >>> 12) % 8, sleeves: (h >>> 16) % 6 ? 'curta' : 'longa', forma: ap && ap[4] || '', traco: ap && ap[5] || null } };
}
function userRef(C) { const u = C.user; return { id: u.id, name: u.name, num: u.num, pos: u.pos, attrs: Object.assign({}, u.attrs), ovr: u.ovr, height: u.height, foot: u.foot, age: u.age, nat: u.nat, app: Object.assign({}, u.app), isUser: true, energy: u.energy, form: u.form }; }

// Monta o onze: pares (slot, jogador) em ordem de nota
function assign(slots, cand) { // cand: [{p(posição),s(nota)}]
  const pairs = [];
  slots.forEach((sp, i) => { for (let j = 0; j < cand.length; j++) { const f = (FIT[sp] && FIT[sp][cand[j].p]) || (sp === 'GK' || cand[j].p === 'GK' ? .3 : .8); pairs.push([cand[j].s * f + (f === 1 ? .01 : 0), i, j]); } });
  pairs.sort((a, b) => b[0] - a[0]);
  const out = new Array(slots.length).fill(-1), used = new Set(), val = []; let n = 0;
  for (const [v, i, j] of pairs) if (out[i] < 0 && !used.has(j)) { out[i] = j; used.add(j); val[i] = v; if (++n === slots.length) break; }
  return { out, val, sum: val.reduce((a, b) => a + (b || 0), 0) };
}
// modo Técnico: o onze é o que a pessoa escalou (C.tec.xi, um id por posição); quem está fora ou vazio é completado pelo melhor disponível
function onzeTec(C) {
  const T = C.tec, F = forms(), slots = F[T.f] || F['4-3-3'], id = C.clubId, L = C.sq[id].filter(p => !outInfo(C, p[0])), out = new Array(11).fill(null), us = new Set(); C.clubs[id].f = T.f;
  (T.xi || []).forEach((q, i) => { const p = i < 11 && q && L.find(x => x[0] === q); if (p && !us.has(p)) { out[i] = p; us.add(p); } });
  const vz = []; out.forEach((p, i) => { if (!p) vz.push(i); }); if (vz.length) { const rs = L.filter(p => !us.has(p)), a = assign(vz.map(i => slots[i]), rs.map(p => ({ p: posOf(p), s: p[5] + ((T.en || {})[p[0]] == null ? 0 : (T.en[p[0]] - 90) * .12) }))); vz.forEach((i, j) => { out[i] = rs[a.out[j]] || C.sq[id].find(p => !us.has(p) && !out.includes(p)); }); }
  return { rows: out, slots, avg: out.reduce((q, p, i) => q + p[5] * ((FIT[slots[i]] || {})[posOf(p)] || .5), 0) / 11 };
}
function xiOf(C, id) { // onze-base de um clube (sem o usuário)
  const r = rt(C); if (r.xi[id]) return r.xi[id]; if (C.tec && id === C.clubId) return (r.xi[id] = onzeTec(C));
  const F = forms(), rows = C.sq[id], cl = C.clubs[id], cand = rows.map(p => ({ p: posOf(p), s: p[5] }));
  if (!cl.f || !F[cl.f]) { let b = -1; for (const f in F) { const s = assign(F[f], cand).sum + h01(id + f) * 14; if (s > b) { b = s; cl.f = f; } } }
  const a = assign(F[cl.f], cand);
  return (r.xi[id] = { rows: a.out.map(j => rows[j]), slots: F[cl.f], avg: a.sum / 11 });
}

/* ---------- Competições ---------- */
function roundRobin(ids, dbl) {
  const a = ids.slice(); if (a.length % 2) a.push(null); const n = a.length, R = [];
  for (let r = 0; r < n - 1; r++) { const g = []; for (let i = 0; i < n / 2; i++) { const x = a[i], y = a[n - 1 - i]; if (x && y) g.push((i ? i % 2 : r % 2) ? [y, x] : [x, y]); } R.push(g); a.splice(1, 0, a.pop()); }
  return dbl ? R.concat(R.map(g => g.map(([h, w]) => [w, h]))) : R;
}
const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const CUPD = ['03-11', '04-22', '05-13', '05-27', '08-05', '08-26', '10-21', '11-04', '12-06'];
function leagueDates(y, from, to, n, w) { // fins de semana; completa com quartas espalhadas
  const s = dn(y + '-' + from), e = dn(y + '-' + to), pause = y === 2026 ? ['06-10', '07-18'] : y === 2027 ? ['06-14', '07-24'] : y % 4 === 2 ? ['06-10', '07-20'] : null;
  const big = n > 30, blocked = d => big && from < '02' && pause && d > dn(y + '-' + pause[0]) && d < dn(y + '-' + pause[1]);
  const cup = new Set(CUPD.map(c => Math.floor((onWd(y, c, 3) + 3) / 7))), we = [], mid = [];
  for (let d = s; d <= e; d++) { if (blocked(d)) continue; if (wd(d) === w) we.push(d); else if (wd(d) === 3 && d > s + 5 && !cup.has(Math.floor((d + 3) / 7))) mid.push(d); }
  if (we.length >= n) return we.slice(0, n);
  const need = n - we.length, m = []; for (let i = 0; i < need; i++) m.push(mid[Math.floor((i + .5) * mid.length / need)]);
  return we.concat(m).sort((a, b) => a - b);
}
const mkRound = (d, l, p, g, leg) => ({ d: iso(d), l, p, leg: leg || 0, g: g.map(x => [x[0], x[1], null, null]) });
function addLeague(cp, y, groups, dbl, phase, dates, lab) {
  const rr = groups.map(g => roundRobin(g, dbl)), n = Math.max(...rr.map(r => r.length));
  for (let i = 0; i < n; i++) cp.rounds.push(mkRound(dates[i], (lab || 'Rodada ') + (i + 1), phase, rr.flatMap(r => r[i] || [])));
}
function addKO(cp, key, label, pairs, dates) { // pairs: [melhor, pior]; volta na casa do melhor
  if (dates.length === 1) cp.rounds.push(mkRound(dates[0], label, key, pairs.map(([a, b]) => key === 'final' ? [a, b] : [b, a])));
  else { cp.rounds.push(mkRound(dates[0], label + ' (ida)', key, pairs.map(([a, b]) => [b, a]), 1)); cp.rounds.push(mkRound(dates[1], label + ' (volta)', key, pairs, 2)); }
}
function koResult(cp, key) { // [{w,l,home,away,agg}]
  const rs = cp.rounds.filter(r => r.p === key); if (!rs.length) return [];
  const last = rs[rs.length - 1], first = rs.length > 1 ? rs[0] : null;
  return last.g.map((g, i) => { const f = first && first.g[i]; const a = g[2] + (f ? f[3] : 0), b = g[3] + (f ? f[2] : 0);
    if (g[2] == null) return { home: g[0], away: g[1], w: null, l: null, legs: first ? [f, g] : [g] };
    const hw = a !== b ? a > b : g[4] ? g[4][0] > g[4][1] : true; return { w: hw ? g[0] : g[1], l: hw ? g[1] : g[0], home: g[0], away: g[1], agg: [a, b], pens: g[4] || null, legs: first ? [f, g] : [g] }; });
}
const repDe = (C, id) => (C.clubs[id] || DB().by[id]).rep;
function standings(C, cp, ids, phase) {
  const t = {}; ids.forEach(id => { t[id] = { clubId: id, p: 0, w: 0, d: 0, l: 0, gf: 0, ga: 0, gd: 0, pts: 0, form: [] }; });
  for (const r of cp.rounds) { if (phase && r.p !== phase) continue; for (const g of r.g) { if (g[2] == null) continue; const h = t[g[0]], a = t[g[1]]; if (!h || !a) continue;
    h.p++; a.p++; h.gf += g[2]; h.ga += g[3]; a.gf += g[3]; a.ga += g[2];
    if (g[2] > g[3]) { h.w++; h.pts += 3; a.l++; h.form.push('V'); a.form.push('D'); } else if (g[2] < g[3]) { a.w++; a.pts += 3; h.l++; a.form.push('V'); h.form.push('D'); } else { h.d++; a.d++; h.pts++; a.pts++; h.form.push('E'); a.form.push('E'); } } }
  const rows = Object.values(t); rows.forEach(r => { r.gd = r.gf - r.ga; r.form = r.form.slice(-5); });
  return rows.sort((a, b) => b.pts - a.pts || b.w - a.w || b.gd - a.gd || b.gf - a.gf || repDe(C, b.clubId) - repDe(C, a.clubId));
}
const mainPhase = { A: 'liga', B: 'liga', C: 'liga', D: 'grupos', EST: 'liga', LIB: 'grupos', SUL: 'grupos', ING: 'liga', ING2: 'liga', ESP: 'liga', ESP2: 'liga', ITA: 'liga', GER: 'liga', FRA: 'liga', POR: 'liga', UCL: 'grupos', UEL: 'grupos', UECL: 'grupos', CDM: 'grupos' }; EUR.forEach(d => mainPhase[d] = 'liga');
function rankOf(C, cp, ids) { return standings(C, cp, ids, null).map(r => r.clubId); }

function buildSeason(C) {
  const y = C.season, dv = d => shuffle(Object.keys(C.clubs).filter(id => C.clubs[id].div === d));
  C.comps = {}; C.sc = { A: {}, B: {}, C: {}, D: {}, CUP: {}, EST: {}, LIB: {}, SUL: {}, ING: {}, ING2: {}, ESP: {}, ESP2: {}, ITA: {}, GER: {}, FRA: {}, POR: {}, UCL: {}, UF: {}, CDM: {} }; for (const k of EUR.concat(CONT)) C.sc[k] = {};
  const mk = k => (C.comps[k] = { stage: mainPhase[k] || 'r64', rounds: [], groups: null, done: false, up: [], down: [], champ: null });
  const A = dv('A'), B = dv('B'), Cc = dv('C'), D = dv('D');
  addLeague(mk('A'), y, [A], true, 'liga', leagueDates(y, '01-28', '12-02', 2 * (A.length - 1), 0));
  addLeague(mk('B'), y, [B], true, 'liga', leagueDates(y, '03-21', '11-14', 2 * (B.length - 1), 6));
  const c = mk('C');
  if (Cc.length <= 24) { c.groups = [Cc]; addLeague(c, y, [Cc], false, 'liga', leagueDates(y, '04-04', Cc.length > 20 ? '08-23' : '08-16', Cc.length - 1, 0)); }
  else { const s = Cc.slice().sort((a, b) => (REGION[DB().by[a].uf] || 9) - (REGION[DB().by[b].uf] || 9)), h = Math.ceil(s.length / 2); c.groups = [s.slice(0, h), s.slice(h)]; addLeague(c, y, c.groups, true, 'liga', leagueDates(y, '04-04', '08-23', 2 * (h - 1), 0)); }
  const d = mk('D'); d.groups = groupsD(C, D); addLeague(d, y, d.groups, true, 'grupos', leagueDates(y, '04-04', '06-14', 10, 0));
  // Copa do Brasil simplificada: 64 clubes
  const by = ids => ids.slice().sort((a, b) => C.clubs[b].rep - C.clubs[a].rep);
  let q = by(A).concat(by(B), by(Cc)).slice(0, 52); q = q.concat(by(D).slice(0, 64 - q.length)); const br = DIVS.includes(C.clubs[C.clubId].div); if (br && !q.includes(C.clubId)) q[63] = C.clubId;
  const cu = mk('CUP'); q = q.sort((a, b) => C.clubs[b].rep - C.clubs[a].rep); const lo = shuffle(q.slice(32));
  abreEuropa(C); buildCont(C, y, mk);
  EUR.forEach((k, i) => { const L = dv(k); if (L.length > 3) addLeague(mk(k), y, [L], k !== 'ARG', 'liga', leagueDates(y, '01-25', k.length > 3 ? '11-08' : '11-29', jogosLiga(k, L.length), 6)); });
  buildUE(C, y, mk);
  copasFora(C, y, mk);
  if (br) estadual(C, y, mk);
  C.cdm = null; if (y % 4 === 2) buildCDM(C, y);
  addKO(cu, 'r64', '1ª fase', q.slice(0, 32).map((x, i) => [x, lo[i]]), [onWd(y, CUPD[0], 3)]);
}
/* Libertadores e Sul-Americana: 6 brasileiros e 18 de fora em seis grupos; passam os dois primeiros e os quatro melhores terceiros.
 * Vaga pela Série A do ano anterior (C.cont); na primeira temporada, pela força dos clubes. */
const CONTD = ['04-08', '04-15', '04-29', '05-06', '05-20', '06-03'];
function buildCont(C, y, mk) {
  const X = (DB().ext || []).filter(e => e.pais !== 'ARG'), ar = divIds(C, 'ARG').sort((a, b) => C.clubs[b].rep - C.clubs[a].rep); if (X.length < 20 || ar.length < 18) return;
  for (const e of DB().ext) if (e.pais === 'ARG' && C.clubs[e.id]) { delete C.clubs[e.id]; delete C.sq[e.id]; } // agora a Argentina tem liga própria, com elenco real
  for (const e of X) if (!C.clubs[e.id]) { const lv = lvFromRep(e.rep, 'INT'); C.clubs[e.id] = { div: 'INT', rep: e.rep, lv, f: null, coach: pick(FIRST_ES) + ' ' + pick(LAST_ES) }; C.sq[e.id] = fillSquad(C, [], e.id, lv + 3); batiza(C, e.id); }
  const A = divIds(C, 'A').sort((a, b) => C.clubs[b].rep - C.clubs[a].rep), ok = l => l && l.length === 6 && l.every(id => C.clubs[id]), L = ok(C.cont && C.cont.LIB) ? C.cont.LIB : A.slice(0, 6), S = ok(C.cont && C.cont.SUL) ? C.cont.SUL : A.filter(id => !L.includes(id)).slice(0, 6);
  const AR = ((C.cont && C.cont.ARG) || []).filter(id => C.clubs[id]), vAR = AR.length >= 10 ? AR : ar, nA = Math.max(5, Math.ceil((36 - X.length) / 2));
  const f = X.map(e => e.id).sort((a, b) => C.clubs[b].rep + h01(b + y) * 12 - C.clubs[a].rep - h01(a + y) * 12);
  const corte = 18 - nA; [['LIB', L, vAR.slice(0, nA).concat(f.slice(0, corte))], ['SUL', S, vAR.slice(nA, 2 * nA).concat(f.slice(corte, 2 * corte))]].forEach(([k, br, fo]) => { fo.sort((a, b) => C.clubs[b].rep - C.clubs[a].rep);
    const cp = mk(k), pot = [shuffle(br), shuffle(fo.slice(0, 6)), shuffle(fo.slice(6, 12)), shuffle(fo.slice(12))]; cp.groups = br.map((_, i) => pot.map(p => p[i]));
    addLeague(cp, y, cp.groups, true, 'grupos', CONTD.map(d => onWd(y, d, 3)));
  });
}
/* Liga dos Campeões: 24 clubes de seis países em seis grupos; segue o formato e as datas da Libertadores.
 * Vaga pela liga do ano anterior (C.cont.UCL); na primeira temporada, pela força dos clubes. */
/* Copas nacionais: 32 clubes das duas divisões em jogo único. Supercopas: campeão da liga contra o da copa (ou o vice), no começo do ano. */
function copasFora(C, y, mk) {
  for (const k in COPAS) { const d = COPAS[k][1], f = a => divIds(C, a).filter(id => !timeB(id)).sort((x, z) => C.clubs[z].rep - C.clubs[x].rep); let q = f(d).slice(0, 32); q = q.concat(f(d + '2').slice(0, 32 - q.length)); if (q.length < 32) continue;
    const meu = C.clubId; if (!q.includes(meu) && [d, d + '2'].includes(C.clubs[meu].div) && !timeB(meu)) q[31] = meu; C.sc[k] = {}; const lo = shuffle(q.slice(16)); addKO(mk(k), 'cr32', 'Primeira fase', q.slice(0, 16).map((x, i) => [x, lo[i]]), [onWd(y, CUPD[0], 3)]); C.comps[k].stage = 'cr32'; }
  const ocup = {}; for (const k in C.comps) for (const r of C.comps[k].rounds) for (const g of r.g) for (const t of [0, 1]) (ocup[g[t]] = ocup[g[t]] || new Set()).add(dn(r.d));
  const livre = (ids, md) => { for (let d = dn(y + '-' + md); d < dn(y + '-06-30'); d++) if ([2, 3, 4].includes(wd(d)) && ids.every(i => ![-2, -1, 0, 1, 2].some(n => (ocup[i] || new Set()).has(d + n)))) return d; return null; };
  for (const k in SUPERS) { const p = (C.sup || {})[k]; if (!p || p[0] === p[1] || !p.every(i => C.clubs[i])) continue; const d = ['REC', 'SUE'].includes(k) ? livre(p, '02-10') : onWd(y, k === 'SBR' ? '01-24' : '01-20', k === 'SBR' ? 0 : 3); if (!d) continue; C.sc[k] = {}; addKO(mk(k), 'final', 'Final', [p], [d]); C.comps[k].stage = 'final'; }
}
function vagasUE(ordem) { const o = { UCL: [], UEL: [], UECL: [] }; for (const d in VAGAS) { const q = ordem(d), v = VAGAS[d]; o.UCL.push(...q.slice(0, v)); o.UEL.push(...q.slice(v, v + 2)); o.UECL.push(...q.slice(v + 2, v + 3)); } return o; }
function buildUE(C, y, mk) { // Europa League e Conference completam os 24 com convidados de outros países, todos com elenco real
  for (const k of DB().extUE || []) if (!C.clubs[k.id]) poeEuropa(C, k, 'INT');
  const cf = C.cont || {}, ok = (l, n) => l && l.length === n && l.every(id => C.clubs[id]), v = ok(cf.UCL, 24) && ok(cf.UEL, 14) && ok(cf.UECL, 7) ? cf : vagasUE(d => divIds(C, d).sort((a, b) => C.clubs[b].rep - C.clubs[a].rep));
  const g = (DB().extUE || []).map(k => k.id).sort((a, b) => C.clubs[b].rep + h01(b + y) * 10 - C.clubs[a].rep - h01(a + y) * 10);
  buildUCL(C, y, mk, 'UCL', v.UCL.slice()); if (g.length >= 27) { buildUCL(C, y, mk, 'UEL', v.UEL.concat(g.slice(0, 10))); buildUCL(C, y, mk, 'UECL', v.UECL.concat(g.slice(10, 27))); }
}
function buildUCL(C, y, mk, kk, q) {
  if (q.length < 24) return;
  q.sort((a, b) => C.clubs[b].rep - C.clubs[a].rep); const pais = id => (DB().by[id] || {}).pais, cp = mk(kk); let bom = null, nota = 99;
  for (let t = 0; t < 60 && nota; t++) { const pot = [0, 6, 12, 18].map(i => shuffle(q.slice(i, i + 6))), g = pot[0].map((_, i) => pot.map(p => p[i])), n = g.reduce((s, x) => s + 4 - new Set(x.map(pais)).size, 0); if (n < nota) { nota = n; bom = g; } } // evita dois do mesmo país no grupo
  cp.groups = bom; addLeague(cp, y, cp.groups, true, 'grupos', CONTD.map(d => onWd(y, d, 3)));
}
function abreEuropa(C) { // clubes da Inglaterra e da Espanha, com elenco real, entram na carreira uma vez só
  const vazias = EUR.filter(d => !divIds(C, d).length); // liga que a carreira já tem não recebe clube a mais
  for (const d of vazias) for (const k of DB().div[d] || []) if (!C.clubs[k.id]) poeEuropa(C, k, d);
}
function poeEuropa(C, k, d) { C.clubs[k.id] = { div: d, rep: k.rep, lv: 0, f: null, coach: nomeDe(k.pais) }; C.sq[k.id] = initRows(C, k); batiza(C, k.id); C.clubs[k.id].lv = r1(xiOf(C, k.id).avg); }
function estadual(C, y, mk) { // mata-mata de janeiro com oito clubes do estado (ou da região, se faltar)
  const by = DB().by, me = by[C.clubId], uf = me.uf, br = Object.keys(C.clubs).filter(id => id !== C.clubId && DIVS.includes(C.clubs[id].div)), f = id => (by[id].uf === uf ? 1000 : REGION[by[id].uf] === REGION[uf] ? 300 : 0) + C.clubs[id].rep, L = br.sort((a, b) => f(b) - f(a)).slice(0, 7).concat(C.clubId).sort((a, b) => C.clubs[b].rep - C.clubs[a].rep);
  if (L.length < 8) return; const cp = mk('UF'); cp.stage = 'qf'; cp.name = UFN[uf] || 'Estadual'; addKO(cp, 'qf', 'Quartas de final', [0, 1, 2, 3].map(i => [L[i], L[7 - i]]), [onWd(y, '01-10', 6)]);
}
const LATINO = 'ESP ARG URU COL ECU PAR CHI PER VEN BOL MEX PAN CRC', nomeDe = p => p && window_NOMES(p) ? window_NOMES(p) : p === 'ING' ? pick(FIRST_EN) + ' ' + pick(LAST_EN) : p && p !== 'BRA' ? pick(FIRST_ES) + ' ' + pick(LAST_ES) : genName();
function window_NOMES(p) { // sobrenome comum na própria seleção: mistura nomes reais do país para os inventados
  if (p === 'ING' || p === 'ENG' || LATINO.includes(p)) return p === 'ENG' ? pick(FIRST_EN) + ' ' + pick(LAST_EN) : null;
  const k = p !== 'BRA' && DB().by['n-' + p.toLowerCase()], L = k ? k.players.filter(x => x.name.includes(' ')) : []; if (L.length < 8) return null;
  return pick(L).name.split(' ')[0] + ' ' + pick(L).name.split(' ').slice(1).join(' ');
}
function batiza(C, id) { const p = DB().by[id].pais; for (const r of C.sq[id]) if (r[11] && !r[10]) { r[1] = nomeDe(p); r[10] = p; } dirty(C, id); }
function groupsD(C, ids) {
  const by = DB().by, g = {}; ids.forEach(id => { const k = by[id].group || by[id].grupo; if (k && C.season === DB().season) (g[k] = g[k] || []).push(id); });
  const fg = C.season === DB().season && DB().format.D && DB().format.D.groups;   // também aceita format.groups = [[ids]] ou {A1:[ids]} ou [{clubs:[ids]}]
  if (fg && typeof fg === 'object') { const L = (Array.isArray(fg) ? fg : Object.values(fg)).map(x => (Array.isArray(x) ? x : (x && (x.clubs || x.ids)) || []).map(z => (z && z.id) || z)), flat = L.flat(); if (L.length === 16 && L.every(x => x.length === 6) && new Set(flat).size === 96 && flat.every(id => ids.includes(id))) return L; }
  const ks = Object.keys(g).sort((a, b) => String(a).localeCompare(String(b), 'pt', { numeric: true }));
  if (ks.length === 16 && ks.every(k => g[k].length === 6)) return ks.map(k => g[k]);
  const order = { 7: 0, 6: 1, 5: 2, 4: 3, 3: 4, 1: 5, 2: 6 }, s = ids.slice().sort((a, b) => (order[REGION[by[a].uf]] ?? 9) - (order[REGION[by[b].uf]] ?? 9) || by[a].uf.localeCompare(by[b].uf) || (a < b ? -1 : 1));
  // blocos regionais de 12 embaralhados em 2 grupos: evita chave com um só estado
  const out = []; for (let i = 0; i < s.length; i += 12) { const b = s.slice(i, i + 12); out.push(b.filter((_, j) => j % 2 === 0), b.filter((_, j) => j % 2)); }
  return out;
}
function stageDone(C, k) { // avança a competição quando todas as rodadas geradas acabaram
  const cp = C.comps[k], y = C.season, wkd = (md, w) => onWd(y, md, w), all = ids => rankOf(C, cp, ids);
  const seedPairs = ids => { const r = all(ids), o = []; for (let i = 0; i < r.length / 2; i++) o.push([r[i], r[r.length - 1 - i]]); return o; };
  const wins = key => koResult(cp, key).map(t => t.w), lose = key => koResult(cp, key).map(t => t.l);
  if (k === 'UF') { const s = cp.stage; if (s === 'final') { cp.champ = wins('final')[0]; cp.done = true; } else { addKO(cp, s === 'qf' ? 'sf' : 'final', s === 'qf' ? 'Semifinal' : 'Final', seedPairs(wins(s)), [wkd(s === 'qf' ? '01-15' : '01-20', s === 'qf' ? 4 : 2)]); cp.stage = s === 'qf' ? 'sf' : 'final'; } return; }
  if (k === 'CDM') return stageCDM(C, cp);
  if (SUPERS[k]) { cp.champ = wins('final')[0]; cp.done = true; return; }
  if (COPAS[k]) { const s = cp.stage, nx = { cr32: ['r16', 'Oitavas de final', 1], r16: ['qf', 'Quartas de final', 3], qf: ['sf', 'Semifinal', 5], sf: ['final', 'Final', 8] }[s]; if (!nx) { cp.champ = wins('final')[0]; cp.done = true; return; } const w = shuffle(wins(s)), P = []; for (let i = 0; i < w.length; i += 2) P.push(C.clubs[w[i]].rep >= C.clubs[w[i + 1]].rep ? [w[i], w[i + 1]] : [w[i + 1], w[i]]); addKO(cp, nx[0], nx[1], P, [onWd(y, CUPD[nx[2]], nx[2] === 8 ? 0 : 3)]); cp.stage = nx[0]; return; }
  if (k.length > 3 && EUR.includes(k)) { // dois sobem direto; do 3º ao 6º disputam a última vaga. Time B não sobe.
    if (cp.stage === 'liga') { const t = standings(C, cp, divIds(C, k), 'liga').map(x => x.clubId), r = t.filter(id => !timeB(id)); cp.champ = t[0]; cp.up = r.slice(0, 2); addKO(cp, 'sf', 'Playoff: semifinal', [[r[2], r[5]], [r[3], r[4]]], [wkd('11-14', 6), wkd('11-21', 6)]); cp.stage = 'sf'; }
    else if (cp.stage === 'sf') { addKO(cp, 'final', 'Playoff: final', seedPairs(wins('sf')), [wkd('11-28', 6)]); cp.stage = 'final'; }
    else { cp.up = cp.up.concat(wins('final')); cp.done = true; } return;
  }
  if (k === 'A' || k === 'EST' || EUR.includes(k)) { const r = standings(C, cp, cp.groups ? cp.groups[0] : divIds(C, k)); cp.champ = r[0].clubId; if (k === 'A') cp.down = r.slice(-4).map(x => x.clubId); if (temSegunda(k)) cp.down = r.slice(-3).map(x => x.clubId); cp.done = true; }
  else if (k === 'B') {
    if (cp.stage === 'liga') { const r = standings(C, cp, divIds(C, 'B'), 'liga').map(x => x.clubId); cp.champ = r[0]; cp.up = r.slice(0, 2); cp.down = r.slice(-4); addKO(cp, 'po', 'Playoff de acesso', [[r[2], r[5]], [r[3], r[4]]], [wkd('11-21', 6), wkd('11-28', 6)]); cp.stage = 'po'; }
    else { cp.up = cp.up.concat(wins('po')); cp.done = true; }
  } else if (k === 'C') {
    if (cp.stage === 'liga') {
      let q; if (cp.groups.length === 1) { const r = standings(C, cp, cp.groups[0], 'liga').map(x => x.clubId); cp.down = r.slice(-2); q = [[r[0], r[3], r[4], r[7]], [r[1], r[2], r[5], r[6]]]; }
      else { const [a, b] = cp.groups.map(g => standings(C, cp, g, 'liga').map(x => x.clubId)); cp.down = a.slice(-3).concat(b.slice(-3)); q = [[a[0], b[1], a[2], b[3]], [b[0], a[1], b[2], a[3]]]; }
      cp.quad = q; addLeague(cp, y, q, true, 'quad', leagueDates(y, '08-28', '10-11', 6, 0), 'Quadrangular - rodada '); cp.stage = 'quad';
    } else if (cp.stage === 'quad') { const t = cp.quad.map(g => standings(C, cp, g, 'quad').map(x => x.clubId)); cp.up = [t[0][0], t[1][0], t[0][1], t[1][1]]; addKO(cp, 'final', 'Final', seedPairs([t[0][0], t[1][0]]), [wkd('10-18', 0), wkd('10-25', 0)]); cp.stage = 'final'; }
    else { cp.champ = wins('final')[0]; cp.done = true; }
  } else if (k === 'D') {
    const s = cp.stage, go = (key, label, pairs, a, b) => { addKO(cp, key, label, pairs, [wkd(a, 6), wkd(b, 0)]); cp.stage = key; };
    if (s === 'grupos') { const t = cp.groups.map(g => standings(C, cp, g, 'grupos').map(x => x.clubId)), P = []; for (let i = 0; i < t.length; i += 2) { const a = t[i], b = t[i + 1]; P.push([a[0], b[3]], [b[1], a[2]], [b[0], a[3]], [a[1], b[2]]); } go('r64', '2ª fase', P, '06-20', '06-28'); }
    else if (s === 'r64' || s === 'r32') { const w = wins(s), P = [], rk = all(w), pr = x => rk.indexOf(x); for (let i = 0; i < w.length; i += 2) P.push(pr(w[i]) < pr(w[i + 1]) ? [w[i], w[i + 1]] : [w[i + 1], w[i]]); if (s === 'r64') go('r32', '3ª fase', P, '07-04', '07-12'); else go('r16', 'Oitavas de final', P, '07-18', '07-26'); }
    else if (s === 'r16') go('qf', 'Quartas de final', seedPairs(wins('r16')), '08-01', '08-09');
    else if (s === 'qf') { cp.up = wins('qf'); const l = seedPairs(lose('qf')); go('sf', 'Semifinal', seedPairs(wins('qf')), '08-22', '08-30'); addKO(cp, 'po', 'Playoff de acesso', l, [wkd('08-22', 6), wkd('08-30', 0)]); }
    else if (s === 'sf') { cp.up = cp.up.concat(wins('po')); go('final', 'Final', seedPairs(wins('sf')), '09-05', '09-13'); }
    else { cp.champ = wins('final')[0]; cp.done = true; }
  } else if (CONT.includes(k)) {
    const s = cp.stage, pr = l => l.map(([a, b]) => C.clubs[a].rep >= C.clubs[b].rep ? [a, b] : [b, a]), go = (key, label, P, a, b) => { addKO(cp, key, label, P, b ? [wkd(a, 3), wkd(b, 3)] : [wkd(a, 3)]); cp.stage = key; };
    if (s === 'grupos') { const t = cp.groups.map(g => standings(C, cp, g, 'grupos')), v = (a, b) => b.pts - a.pts || b.gd - a.gd || b.gf - a.gf, p1 = t.map(g => g[0]).sort(v), p2 = t.map(g => g[1]).sort(v), p3 = t.map(g => g[2]).sort(v).slice(0, 4), q = p1.concat(p2, p3).map(r => r.clubId); go('r16', 'Oitavas de final', q.slice(0, 8).map((x, i) => [x, q[15 - i]]), '08-12', '08-19'); }
    else if (s === 'r16') go('qf', 'Quartas de final', pr(seedPairs(wins('r16'))), '09-09', '09-16');
    else if (s === 'qf') go('sf', 'Semifinal', pr(seedPairs(wins('qf'))), '10-07', '10-14');
    else if (s === 'sf') go('final', 'Final', pr([wins('sf')]), '11-25');
    else { cp.champ = wins('final')[0]; cp.done = true; }
  } else if (k === 'CUP') {
    const s = cp.stage, nx = { r64: ['r32', '2ª fase', 1], r32: ['r16', 'Oitavas de final', 2, 3], r16: ['qf', 'Quartas de final', 4, 5], qf: ['sf', 'Semifinal', 6, 7], sf: ['final', 'Final', 8] }[s];
    if (!nx) { cp.champ = wins('final')[0]; cp.done = true; return; }
    const w = shuffle(wins(s)), P = []; for (let i = 0; i < w.length; i += 2) P.push(C.clubs[w[i]].rep >= C.clubs[w[i + 1]].rep ? [w[i], w[i + 1]] : [w[i + 1], w[i]]);
    addKO(cp, nx[0], nx[1], P, nx.slice(2).map(i => onWd(y, CUPD[i], i === 8 ? 0 : 3))); cp.stage = nx[0];
  }
}
const divIds = (C, d) => Object.keys(C.clubs).filter(id => C.clubs[id].div === d);
function startEST(C) { // copa estadual para o clube do usuário eliminado cedo na Série D
  const by = DB().by, me = by[C.clubId], alive = new Set(C.comps.D.rounds.filter(r => r.g.some(g => g[2] == null)).flatMap(r => r.g.flatMap(g => [g[0], g[1]])));
  const near = divIds(C, 'D').filter(id => id !== C.clubId && !alive.has(id)).sort((a, b) => ((by[b].uf === me.uf) * 2 + (REGION[by[b].uf] === REGION[me.uf])) - ((by[a].uf === me.uf) * 2 + (REGION[by[a].uf] === REGION[me.uf])) || hash(a + C.season) - hash(b + C.season)).slice(0, 7);
  if (near.length < 7) return false;
  const ids = shuffle([C.clubId].concat(near)), s = Math.max(dn(C.lastPlayed || C.date) + 12, dn(C.season + '-07-05')), dates = []; for (let d = s; dates.length < 7; d++) if (wd(d) === 0) dates.push(d);
  C.comps.EST = { stage: 'liga', rounds: [], groups: [ids], done: false, up: [], down: [], champ: null, name: 'Copa ' + (me.uf || 'Estadual') }; addLeague(C.comps.EST, C.season, [ids], false, 'liga', dates);
  return true;
}

function compName(C, k) { return (k === 'EST' || k === 'UF') && C.comps[k] ? C.comps[k].name : DIV_NAME[k]; }
function viewFx(C, k, ri0, gi) {
  const r = C.comps[k].rounds[ri0], g = r.g[gi], by = DB().by, u = k === 'CDM' ? natId(C) : C.clubId, n = C.comps[k].rounds.length;
  const ko = !['liga', 'grupos', 'quad'].includes(r.p);
  return { id: k + '|' + ri0 + '|' + gi, comp: k, division: k, competition: compName(C, k), season: C.season, round: ri0 + 1, label: r.l, phase: r.p, leg: r.leg, date: r.d, home: g[0], away: g[1],
    homeName: by[g[0]].name, awayName: by[g[1]].name, homeShort: by[g[0]].short, awayShort: by[g[1]].short, played: g[2] != null, score: g[2] != null ? [g[2], g[3]] : null, pens: g[4] || null,
    isUser: g[0] === u || g[1] === u, userHome: g[0] === u, importance: r1(k === 'UF' ? (r.p === 'final' ? .85 : .5) : r.p === 'final' ? 1 : ko ? .85 : r.p === 'quad' ? .85 : k === 'EST' ? .3 : k === 'UF' ? .5 : CONT.includes(k) || k === 'CDM' ? .8 : clamp(.45 + .35 * ri0 / Math.max(10, n), .45, .8)) };
}
function eachUserFx(C, clubId, fn) { for (const k in C.comps) C.comps[k].rounds.forEach((r, i) => { for (let j = 0; j < r.g.length; j++) if (r.g[j][0] === clubId || r.g[j][1] === clubId) fn(k, i, j, r); }); }
function fixtures(C, o) {
  o = o || {}; const out = [], cid = o.clubId || (!o.division ? C.clubId : null);
  if (cid) eachUserFx(C, cid, (k, i, j) => { if (!o.division || o.division === k) out.push(viewFx(C, k, i, j)); });
  else if (C.comps[o.division]) C.comps[o.division].rounds.forEach((r, i) => r.g.forEach((g, j) => out.push(viewFx(C, o.division, i, j))));
  if (cid === C.clubId && cid && naCopa(C) && !o.division) C.comps.CDM.rounds.forEach((r, i) => r.g.forEach((g, j) => { if (g.includes(natId(C))) out.push(viewFx(C, 'CDM', i, j)); }));
  const f = o.played == null ? out : out.filter(x => x.played === o.played);
  return f.sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));
}
function nextFixture(C) { let b = null; eachUserFx(C, C.clubId, (k, i, j, r) => { if (r.g[j][2] == null && (!b || r.d < b[3])) b = [k, i, j, r.d]; }); if (naCopa(C)) C.comps.CDM.rounds.forEach((r, i) => r.g.forEach((g, j) => { if (g[2] == null && g.includes(natId(C)) && (!b || r.d < b[3])) b = ['CDM', i, j, r.d]; })); return b ? viewFx(C, b[0], b[1], b[2]) : null; }
const gameOf = (C, id) => { const [k, i, j] = String(id).split('|'); const r = C.comps[k] && C.comps[k].rounds[+i]; return r && r.g[+j] ? { k, r, g: r.g[+j], i: +i, j: +j } : null; };

/* ---------- Simulação estatística ---------- */
function lambdas(a, b) { const d = clamp(a - b, -16, 16); return [1.38 * Math.exp(d * .088), 1 * Math.exp(-d * .088)]; }
const gols = l => { let n = poisson(Math.min(l, 3.1)); while (n > 5 && rand() < .6) n--; return n; };      // goleada acontece, 8 a 0 quase nunca
let RDIA = null; // rodada em curso: guarda gols e passes para a seleção da rodada
function rodada(C, k, d) { const R = C.rod = C.rod || {}; if (!R[k] || R[k].d !== d) R[k] = { d, s: {} }; RDIA = R[k]; return RDIA; }
function addGoal(C, k, id, i) { const s = C.sc[k]; (s[id] = s[id] || [0, 0])[i]++; if (RDIA) { const q = RDIA.s; (q[id] = q[id] || [0, 0])[i]++; } }
function penalties(a, b) { let x = 0, y = 0; const p = d => .75 + clamp(d * .005, -.05, .05); for (let i = 0; i < 5; i++) { if (rand() < p(a - b)) x++; if (rand() < p(b - a)) y++; } while (x === y) { if (rand() < .74) x++; if (rand() < .74) y++; } return [x, y]; }
function settleKO(C, k, r, j, pf) { // pênaltis quando o confronto termina empatado
  const g = r.g[j]; if (['liga', 'grupos', 'quad'].includes(r.p) || r.leg === 1) return null;
  let a = g[2], b = g[3]; if (r.leg === 2) { const f = C.comps[k].rounds.find(x => x.p === r.p && x.leg === 1).g[j]; a += f[3]; b += f[2]; }
  if (a !== b) return null; g[4] = pf || penalties(xiOf(C, g[0]).avg, xiOf(C, g[1]).avg); return g[4];
}
const LIGAR = ['A', 'B', 'C', 'D', 'ING', 'ESP', 'ITA', 'GER', 'FRA', 'POR', 'NED', 'ARG'];
function quickGame(C, k, r, j) {
  if (k === 'CDM' && !C.sq[r.g[j][0]]) return comNac(C, [r.g[j][0], r.g[j][1]], false, () => quickGame(C, k, r, j));
  RDIA = null; if (LIGAR.includes(k)) rodada(C, k, r.d);
  const g = r.g[j], H = xiOf(C, g[0]), A = xiOf(C, g[1]), [lh, la] = k === 'CDM' ? [H.avg - A.avg, A.avg - H.avg].map(d => 1.22 * Math.exp(clamp(d, -16, 16) * .088)) : lambdas(H.avg, A.avg); g[2] = gols(lh); g[3] = gols(la);
  for (const [t, n] of [[H, g[2]], [A, g[3]]]) for (let i = 0; i < n; i++) {
    const s = weighted(t.rows, p => GOALW[posOf(p)] * Math.exp((p[5] - t.avg) * .07)); addGoal(C, k, s[0], 0);
    if (rand() < .72) { const q = weighted(t.rows, p => p === s ? 0 : ASSTW[posOf(p)] * Math.exp((p[5] - t.avg) * .05)); addGoal(C, k, q[0], 1); }
  }
  settleKO(C, k, r, j);
}

/* ---------- Escalação: decisão do técnico ---------- */
function outInfo(C, id) { const o = C.out[id]; return o && o[1] > 0 ? (o[0] === 'S' ? 'Suspenso' : 'Lesionado') : null; }
function recentAvg(C, n) { const l = C.last.slice(-(n || 5)); return l.length ? l.reduce((a, b) => a + b, 0) / l.length : 6.5; }
function userScore(C, fx) { // nota do técnico para o usuário, na escala do overall
  const u = C.user, apps = C.apps, imp = fx ? fx.importance : .5;
  const p = { form: u.form * .8, notas: C.last.length ? clamp((recentAvg(C) - 6.45) * 3, -4, 4.5) * Math.min(1, C.last.length / 3) : 0, tecnico: (C.rel.coach - 50) * .09, treino: Math.min(1.8, C.trainWeek || 0),
    energia: -Math.max(0, 72 - u.energy) * .16, ritmo: (u.condition - 60) * .02, novato: -4.5 * Math.max(0, 1 - apps / 7), jogo: imp > .8 && apps < 15 ? -1.2 : 0, papel: C.role === 'titular' ? 1.5 : 0 };
  let s = u.ovr; for (const k in p) s += p[k]; return { s, p };
}
const say = (list, seed) => list[hash(seed) % list.length];
function selection(C, fx) {
  if (daSel(C, fx)) return comSel(C, fx, () => selection(C, fx));
  if (C.tec) { const x = xiOf(C, C.clubId), B = C.sq[C.clubId].filter(p => !x.rows.includes(p) && !outInfo(C, p[0])).sort((a, b) => b[5] - a[5]), g = B.filter(p => p[3] === 0).slice(0, 1); return { status: 'fora', reason: '', coach: C.tec.nome, competition: [], subInMinute: null, formation: C.tec.f, lineup: x.rows.map(p => refOf(C, p)), bench: g.concat(B.filter(p => p[3] !== 0).slice(0, 11)).map(p => refOf(C, p)), slotPos: C.user.pos, gap: 0, factors: {} }; }
  fx = fx || nextFixture(C); const u = C.user, id = C.clubId, cl = C.clubs[id], F = forms(), base = xiOf(C, id), slots = base.slots, key = C.season + (fx ? fx.id : '');
  const nm = coachName(C, id), US = userScore(C, fx);
  const cand = C.sq[id].filter(p => !outInfo(C, p[0])).map(p => ({ id: p[0], p: posOf(p), row: p, s: p[5] + (h01(p[0] + key) - .5) * 5 + (fx && fx.importance > .8 && p[4] > 28 ? .8 : 0) }));
  const ban = u.injury ? 'lesao' : u.suspended > 0 ? 'susp' : u.energy < 32 ? 'energia' : C.rel.coach < 14 ? 'relacao' : null;
  const me = { id: 'user', p: u.pos, s: US.s, user: true }; if (!ban) cand.push(me);
  const a = assign(slots, cand), line = a.out.map(j => cand[j]); let status, slotPos = u.pos, gap = 0;
  const inXI = line.indexOf(me);
  const fits = c => Math.max(...slots.map(sp => (FIT[sp][c.p] || 0) >= .93 && (FIT[sp][u.pos] || 0) >= .93 ? FIT[sp][c.p] : 0));
  const rivals = cand.concat(ban ? [me] : []).filter(c => c.user || fits(c) > 0).sort((x, y) => y.s - x.s);
  const rest = cand.filter(c => !line.includes(c)).sort((x, y) => (y.s + (y.user ? 40 : 0)) - (x.s + (x.user ? 40 : 0)));
  const gks = rest.filter(c => c.p === 'GK').slice(0, u.pos === 'GK' && !ban && inXI < 0 ? 1 : 1), bench = gks.concat(rest.filter(c => c.p !== 'GK')).slice(0, 12);
  if (ban) status = 'fora'; else if (inXI >= 0) { status = 'titular'; slotPos = slots[inXI]; } else { status = 'banco'; if (!bench.includes(me)) bench[bench.length - 1] = me; }
  const st = line.filter(c => !c.user && fits(c) > 0).sort((x, y) => x.s - y.s)[0]; if (st) gap = st.s - US.s;
  const R = c => c.user ? userRef(C) : refOf(C, c.row), rival = st ? st.row[1] : (rivals.find(c => !c.user) || { row: [0, 'o titular'] }).row[1];
  let sub = null; if (status === 'banco') sub = Math.round(clamp(55 + gap * 1.2 - (C.rel.coach - 50) * .16 - (fx && fx.importance < .4 ? 8 : 0) + (h01(key + 'm') - .5) * 8, 46, 72));
  const P = US.p, sd = key + status; let reason;
  if (ban === 'lesao') reason = `Você está com ${u.injury.name.toLowerCase()}. Trate direito: a previsão de volta é ${fmtDate(u.injury.until)}.`;
  else if (ban === 'susp') reason = 'Você está suspenso. Assista ao jogo e volte com a cabeça no lugar.';
  else if (ban === 'energia') reason = 'O departamento médico pediu para te poupar: seu desgaste está alto demais.';
  else if (ban === 'relacao') reason = 'Do jeito que está a nossa relação, você não foi relacionado. Mostre outra postura nos treinos.';
  else if (status === 'titular') reason = C.apps < 1 ? 'Chegou a sua hora. Você começa jogando: faça o simples.' : P.notas > 1.8 ? say([`Suas últimas atuações falam por você. A vaga é sua.`, `Com média ${r1(recentAvg(C)).toFixed(1).replace('.', ',')}, não tenho como te tirar do time.`], sd)
    : P.tecnico > 2.5 ? say(['Confio em você. Começa jogando.', 'Você entende o que eu peço. Titular hoje.'], sd) : P.treino >= 1.2 ? 'Treinou muito bem na semana e ganhou a vaga.' : gap > -1.5 ? `Está parelho com ${rival}, mas hoje eu começo com você.` : say(['Preciso do seu futebol desde o começo.', 'Você está no time. Mantenha o nível.'], sd);
  else reason = P.energia < -2 ? `Você está desgastado. Começa no banco e entra no segundo tempo.` : C.apps < 6 ? say([`${rival} está na frente por enquanto. Fique pronto: quero te ver em campo no segundo tempo.`, 'Você acabou de chegar. Vai ganhar minutos aos poucos.', `Paciência, garoto. ${rival} começa e você entra durante o jogo.`], sd)
    : P.notas < -1.5 ? say(['Suas últimas partidas ficaram abaixo do que eu espero. Hoje você começa no banco.', 'Preciso de mais regularidade. Reaja quando entrar.'], sd) : P.tecnico < -2 ? 'Ainda não me convenceu no dia a dia. Hoje fica no banco.' : fx && fx.importance > .8 && P.jogo < 0 ? 'Jogo grande: vou com os mais experientes.'
    : gap < 2 ? `Foi por detalhe. ${rival} começa, mas a disputa está aberta.` : say([`${rival} vive momento melhor. Trabalhe para virar esse jogo.`, `Hoje a escolha é ${rival}. Você é a primeira opção no banco.`], sd);
  return { status, reason, coach: nm, competition: rivals.slice(0, 5).concat(rivals.slice(0, 5).includes(me) ? [] : [me]).map(c => ({ player: R(c), score: r1(clamp(c.s, 1, 99)), isUser: !!c.user, starter: line.includes(c) })),
    subInMinute: sub, formation: cl.f, lineup: line.map(R), bench: bench.map(R), slotPos, gap: r1(gap), factors: P };
}
function coachName(C, id) { return C.clubs[id].coach || DB().by[id].coach || (FIRST[hash(id + 'c') % FIRST.length] + ' ' + LAST[hash(id + 'cc') % LAST.length]); }

function rgb(h) { h = String(h || '#888').replace('#', ''); if (h.length === 3) h = h.replace(/./g, '$&$&'); const n = parseInt(h, 16) || 0; return [n >> 16 & 255, n >> 8 & 255, n & 255]; }
const cdist = (a, b) => { a = rgb(a); b = rgb(b); return Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]); };
function userTrust(C) { return Math.round(clamp(.15 + C.rel.mates * .0065 + (C.user.ovr - xiOf(C, C.clubId).avg) * .015, 0, 1) * 100) / 100; }
function teamSpec(C, id, sel, kit) {
  const k = DB().by[id], x = xiOf(C, id);
  if (sel) return { name: k.name, short: k.short, clubId: id, kit, gkKit: k.gkKit, formation: sel.formation, lineup: sel.lineup, bench: sel.bench, coach: coachName(C, id), userTrust: userTrust(C) };
  const inX = new Set(x.rows), rest = C.sq[id].filter(p => !inX.has(p)).sort((a, b) => b[5] - a[5]), gk = rest.filter(p => p[3] === 0).slice(0, 1);
  return { name: k.name, short: k.short, clubId: id, kit, gkKit: k.gkKit, formation: C.clubs[id].f, lineup: x.rows.map(p => refOf(C, p)), bench: gk.concat(rest.filter(p => p[3] !== 0).slice(0, 11)).map(p => refOf(C, p)), coach: coachName(C, id), userTrust: .5 };
}
/* Esta partida pode dar o título? {nome, vantagem (gols da ida), empate (o empate basta)} ou null. */
function decideTitulo(C, fx) {
  const G = gameOf(C, fx.id); if (!G || G.g[2] != null) return null; const { k, r, g, j } = G, me = k === 'CDM' ? natId(C) : C.clubId, cp = C.comps[k], ut = g[0] === me ? 0 : 1, nome = k === 'CUP' ? 'Copa do Brasil' : k === 'UF' ? cp.name : DIV_NAME[k] || cp.name || '';
  if (r.p === 'final' && !(k.length > 3)) { if (r.leg === 1) return null; let v = 0; if (r.leg === 2) { const f = cp.rounds.find(x => x.p === 'final' && x.leg === 1).g[j], a = f[0] === me ? 0 : 1; v = f[2 + a] - f[3 - a]; } 
    // se der empate no agregado, a cena do apito final já precisa saber quem leva nos pênaltis: a disputa fica sorteada aqui
    if (!C.penFin || C.penFin.id !== fx.id) C.penFin = { id: fx.id, p: penalties(xiOf(C, g[0]).avg, xiOf(C, g[1]).avg) }; const q = C.penFin.p; return { nome, vantagem: v, empate: q[ut] > q[1 - ut], penaltis: true }; }
  if (r.p !== 'liga' || !(k === 'A' || k === 'B' || EUR.includes(k))) return null;
  const T = standings(C, cp, divIds(C, k), r.p), eu = T.find(t => t.clubId === me), tot = (T.length - 1) * 2; if (!eu) return null; const teto = Math.max(...T.filter(t => t !== eu).map(t => t.pts + 3 * (tot - t.p)));
  return eu.pts <= teto && eu.pts + 3 > teto ? { nome, vantagem: 0, empate: eu.pts + 1 > teto } : null;
}
/* Uniformes do jogo: os dois times, os dois goleiros e o juiz sempre bem diferentes para o olho (distância em Lab).
 * Camisa de duas cores conta pela média (o que se vê de longe) e pela cor mais parecida com a do outro. */
const labC = {};
function lab(h) { if (labC[h]) return labC[h]; const l = rgb(h).map(v => { v /= 255; return v > .04045 ? Math.pow((v + .055) / 1.055, 2.4) : v / 12.92; }), f = t => t > .008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116;
  const x = f((.4124 * l[0] + .3576 * l[1] + .1805 * l[2]) / .9505), y = f(.2126 * l[0] + .7152 * l[1] + .0722 * l[2]), z = f((.0193 * l[0] + .1192 * l[1] + .9505 * l[2]) / 1.089); return (labC[h] = [116 * y - 16, 500 * (x - y), 200 * (y - z)]); }
const dLab = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]);
const coresDe = k => { const a = lab(k.shirt); return k.shirt2 && k.pattern && !['solid', 'sleeves'].includes(k.pattern) ? [a, lab(k.shirt2)] : [a]; };
const mediaDe = c => c.length > 1 ? c[0].map((v, i) => (v + c[1][i]) / 2) : c[0];
function difKit(p, q) { const a = coresDe(p), b = coresDe(q); let m = 1e9; for (const x of a) for (const y of b) m = Math.min(m, dLab(x, y)); return .55 * dLab(mediaDe(a), mediaDe(b)) + .35 * m + .1 * dLab(lab(p.shorts || p.shirt), lab(q.shorts || q.shirt)); }
const liso = (c, n, s = c) => ({ shirt: c, shirt2: n, pattern: 'solid', shorts: s, socks: c, num: n });
const RESERVAS = [liso('#f4f5f7', '#15181d'), liso('#15171c', '#f4f5f7'), liso('#f2c81e', '#15181d', '#15181d'), liso('#7cc4ee', '#10243d'), liso('#c4202b', '#ffffff')];
const GOLEIROS = [liso('#f2c81e', '#15181d'), liso('#1fa35a', '#ffffff'), liso('#ef7a1f', '#15181d'), liso('#8a5bd0', '#ffffff'), liso('#e86aa6', '#15181d'), liso('#5cc7e8', '#10243d'), liso('#8c9096', '#111111')];
const JUIZES = [null, liso('#17191d', '#ffffff'), liso('#e2483d', '#111111', '#17191d'), liso('#35b6d6', '#111111', '#17191d'), liso('#7ad03a', '#111111', '#17191d')], JUIZ0 = liso('#f2d21b', '#111111', '#111111');
function uniformes(h, a) {
  const hk = h.kits[0], longe = (k, L) => Math.min(...L.map(x => difKit(k, x))), melhor = (L, C) => L.reduce((p, q) => longe(q, C) > longe(p, C) ? q : p), acha = (L, C, min) => L.find(k => longe(k, C) >= min) || melhor(L, C);
  const ak = acha([...a.kits, ...RESERVAS], [hk], 54), hg = acha([h.gkKit, ...GOLEIROS], [hk, ak], 34), ag = acha([a.gkKit, ...GOLEIROS], [hk, ak, hg], 30), j = acha(JUIZES.map(k => k || JUIZ0), [hk, ak], 34);
  return { hk, ak, hg, ag, juiz: j === JUIZ0 ? null : j };
}
function matchSpec(C, fx) {
  if (daSel(C, fx)) return comSel(C, fx, () => matchSpec(C, fx));
  fx = fx || nextFixture(C); const ut = fx.home === C.clubId ? 0 : fx.away === C.clubId ? 1 : -1, sel = ut >= 0 ? selection(C, fx) : null, h = DB().by[fx.home], a = DB().by[fx.away];
  const { hk, ak, hg, ag, juiz } = uniformes(h, a);
  const w = wd(dn(fx.date)), t = h01(fx.id + fx.date);
  return { home: { ...teamSpec(C, fx.home, ut === 0 ? sel : null, hk), gkKit: hg }, away: { ...teamSpec(C, fx.away, ut === 1 ? sel : null, ak), gkKit: ag }, refKit: juiz, userTeam: ut, userSubIn: sel && sel.status === 'banco' ? sel.subInMinute : null, userOut: !sel || sel.status === 'fora',
    venue: { stadium: h.stadium, capacity: h.capacity, uf: h.uf, city: h.city, time: w === 3 ? 'noite' : t < .3 ? 'dia' : t < .65 ? 'tarde' : 'noite' }, competition: fx.competition, label: fx.label, fixtureId: fx.id, decide: ut >= 0 ? decideTitulo(C, fx) : null, memoria: C.cenasMem = C.cenasMem || {}, rel: { coach: C.rel.coach, fans: C.rel.fans, mates: C.rel.mates } };
}

// por 90 min: desarmes, interceptações, cortes, passes decisivos, passes para a frente, bolas perdidas
const SIMDEF = { GK: [0, .3, .5, 0, .5, .1], CB: [2.2, 2, 2.6, .1, 3, .5], FB: [2.1, 1.7, 1.1, .5, 3, 1], DM: [2.6, 1.9, .8, .4, 4, 1], CM: [1.7, 1.2, .3, .8, 4, 1.2], AM: [.9, .7, .1, 1.3, 2.6, 1.6], WG: [1, .7, .15, 1.1, 1.8, 1.9], ST: [.5, .4, .2, .6, .8, 1.8] };
// o = { fase: [mandante, visitante] de -1 a 1, dif: 0 a 4 }: a fase dos times e a dificuldade também pesam quando o usuário simula
function simulateMatch(C, fx, o) {
  if (daSel(C, fx)) { use(C); return comSel(C, fx, () => simulateMatch(C, fx, o)); }
  use(C); fx = fx || nextFixture(C); const ut = fx.home === C.clubId ? 0 : fx.away === C.clubId ? 1 : -1, sel = ut >= 0 ? selection(C, fx) : null;
  const T = [0, 1].map(t => { const id = t ? fx.away : fx.home; let L = t === ut ? sel.lineup : xiOf(C, id).rows.map(p => refOf(C, p)); L = L.map(p => ({ p, min: 90, from: 0 }));
    if (t === ut && sel.status === 'banco') { const s = L.filter(x => x.p.pos !== 'GK' || C.user.pos === 'GK').sort((x, y) => ((y.p.pos === C.user.pos) - (x.p.pos === C.user.pos)) || x.p.ovr - y.p.ovr)[0]; s.min = sel.subInMinute; L.push({ p: sel.bench.find(b => b.isUser), min: 90 - sel.subInMinute, from: sel.subInMinute }); }
    return { L, avg: L.reduce((s, x) => s + x.p.ovr * x.min, 0) / 990 }; });
  const F = (o && o.fase) || [0, 0], dd = (F[0] - F[1]) * 2 + (ut < 0 || !o || o.dif == null ? 0 : (1 - o.dif) * 1.3 * (ut ? -1 : 1)), lam = lambdas(T[0].avg + dd, T[1].avg), score = lam.map(l => gols(l)), events = [], R = {};
  T.forEach((t, ti) => t.L.forEach(x => { R[x.p.id] = { id: x.p.id, team: ti, name: x.p.name, rating: 0, goals: 0, assists: 0, shots: 0, sot: 0, passes: 0, passOk: 0, tackles: 0, intercepts: 0, cuts: 0, key: 0, passFwd: 0, lost: 0, saves: 0, minutes: x.min, yellow: 0, red: 0 }; }));
  score.forEach((n, ti) => { const t = T[ti]; for (let i = 0; i < n; i++) { const mn = ri(1, 90), on = t.L.filter(x => mn >= x.from && mn <= x.from + x.min + 1), f = x => Math.exp((x.p.ovr - t.avg) * .06) * (x.p.isUser ? 1.1 + C.user.form * .06 : 1);
    const s = weighted(on, x => GOALW[x.p.pos] * f(x)), as = rand() < .72 ? weighted(on, x => x === s ? 0 : ASSTW[x.p.pos] * f(x)) : null; R[s.p.id].goals++; if (as) R[as.p.id].assists++;
    events.push({ type: 'goal', minute: mn, team: ti, name: s.p.name, id: s.p.id, assist: as ? as.p.name : null, text: `Gol de ${s.p.name}` + (as ? `, passe de ${as.p.name}` : '') }); } });
  const poss = Math.round(clamp(50 + (T[0].avg - T[1].avg) * 1.1 + 2 + gauss() * 5, 28, 72));
  const stats = T.map((t, ti) => { const S = { shots: 0, sot: 0, passes: 0, passOk: 0, poss: ti ? 100 - poss : poss, tackles: 0, corners: poisson(4.8), fouls: ri(8, 18), offsides: poisson(1.8), yellow: 0, red: 0 };
    const opp = T[1 - ti].avg;
    t.L.forEach(x => { const r = R[x.p.id], p = x.p, sh = x.min / 90, L = p.pos, q = p.ovr; r.shots = r.goals + poisson(GOALW[L] * .22 * sh); r.sot = r.goals + Math.min(r.shots - r.goals, poisson((r.shots - r.goals) * .35));
      r.passes = Math.round(({ GK: 24, CB: 48, CDM: 50, CM: 48, ST: 20 }[L] || 36) * sh * S.poss / 50 * rnd(.8, 1.2)); r.passOk = Math.round(r.passes * clamp(.6 + (p.attrs.pass) * .0033 + gauss() * .04, .5, .96));
      const skD = Math.exp((p.attrs.defend - opp) * .012), skP = Math.exp((p.attrs.pass - opp) * .012), DEF = SIMDEF[NOTA.group(L)];   // lances acompanham o atributo de quem joga
      r.tackles = poisson(DEF[0] * sh * skD); r.intercepts = poisson(DEF[1] * sh * skD); r.cuts = poisson(DEF[2] * sh * skD); r.key = r.assists + poisson(DEF[3] * sh * skP); r.passFwd = Math.min(Math.max(0, r.passOk - r.key), poisson(DEF[4] * sh * skP)); r.lost = poisson(DEF[5] * sh);
      r.saves = L === 'GK' ? poisson(2.8) : 0;
      if (rand() < .13 * sh) { r.yellow = 1; S.yellow++; events.push({ type: 'yellow', minute: ri(x.from + 5, 90), team: ti, name: p.name, id: p.id, text: `Cartão amarelo para ${p.name}` }); } else if (rand() < .004 * sh) { r.red = 1; S.red++; events.push({ type: 'red', minute: ri(Math.max(30, x.from), 90), team: ti, name: p.name, id: p.id, text: `${p.name} foi expulso` }); }
      const nt = NOTA.fromStats(L, r, { gf: score[ti], ga: score[1 - ti], min: x.min, bonus: (q - opp) * .02 + (p.isUser ? C.user.form * .06 : 0), noise: gauss() * .2 }); r.rating = nt.rating; if (p.isUser) r.why = NOTA.whyList(nt.why); S.shots += r.shots; S.sot += r.sot; S.passes += r.passes; S.passOk += r.passOk; S.tackles += r.tackles; });
    return S; });
  if (ut >= 0 && sel.status === 'banco') events.push({ type: 'sub', minute: sel.subInMinute, team: ut, name: C.user.name, id: 'user', text: `${C.user.name} entra em campo` });
  events.sort((a, b) => a.minute - b.minute);
  return { score, stats, events, players: Object.values(R), user: ut >= 0 && R.user ? Object.assign({}, R.user) : null, simulated: true };
}

/* ---------- Objetivos ---------- */
const OBJ = {
  rating: { t: n => `Terminar com nota ${n.toFixed(1).replace('.', ',')} ou mais`, f: (u, n) => u.rating >= n, r: 8 }, goal: { t: () => 'Marcar um gol', f: u => u.goals >= 1, r: 12 }, assist: { t: () => 'Dar uma assistência', f: u => u.assists >= 1, r: 12 },
  part: { t: () => 'Participar de um gol (gol ou assistência)', f: u => u.goals + u.assists >= 1, r: 10 }, sot: { t: n => n === 1 ? 'Acertar uma finalização no alvo' : `Acertar ${n} finalizações no alvo`, f: (u, n) => u.sot >= n, r: 8 }, pass: { t: n => `Acertar ${n}% dos passes`, f: (u, n) => u.passes >= 5 && u.passOk / u.passes * 100 >= n, r: 8 },
  cuts: { t: n => n === 1 ? 'Fazer uma interceptação ou corte' : `Somar ${n} interceptações ou cortes`, f: (u, n) => (u.intercepts || 0) + (u.cuts || 0) >= n, r: 8 }, key: { t: n => n === 1 ? 'Dar um passe decisivo' : `Dar ${n} passes decisivos`, f: (u, n) => (u.key || 0) >= n, r: 9 },
  tack: { t: n => n === 1 ? 'Fazer um desarme' : `Fazer ${n} desarmes`, f: (u, n) => u.tackles >= n, r: 8 }, clean: { t: () => 'Não sofrer gols', f: (u, n, x) => x.ga === 0, r: 10 }, save: { t: n => n === 1 ? 'Fazer uma defesa' : `Fazer ${n} defesas`, f: (u, n) => (u.saves || 0) >= n, r: 9 }, card: { t: () => 'Não levar cartão', f: u => !u.yellow && !u.red, r: 4 }, win: { t: () => 'Ajudar o time a vencer', f: (u, n, x) => x.gf > x.ga, r: 7 }
};
function matchObjectives(C, fx, sel) {
  if (!fx) return []; sel = sel || selection(C, fx); if (sel.status === 'fora') return [];
  const p = C.user.pos, st = sel.status === 'titular', s = fx.id + C.season, o = [];
  o.push(['rating', st ? 6.8 + (hash(s) % 3) * .2 : 6.4]);
  if (p === 'GK') o.push(hash(s + 1) % 2 && st ? ['clean', 1] : ['save', st ? 3 : 1]); else if (['CB', 'LB', 'RB', 'CDM'].includes(p)) o.push(st ? [['clean', 1], ['cuts', p === 'CB' ? 3 : 2], p === 'CB' ? ['tack', 1] : ['key', 1]][hash(s + 1) % 3] : [['cuts', 1], ['tack', 1]][hash(s + 1) % 2]);
  else if (p === 'CM') o.push(st ? [['key', 1], ['cuts', 1], ['part', 1]][hash(s + 1) % 3] : ['pass', 75]);
  else if (p === 'ST') o.push(st ? [['goal', 1], ['sot', 2]][hash(s + 1) % 2] : [['sot', 1], ['pass', 70]][hash(s + 1) % 2]); else o.push(st ? [['part', 1], ['key', 1], ['sot', p === 'CAM' ? 1 : 2]][hash(s + 1) % 3] : ['pass', 75]);
  o.push([['pass', 78], ['win', 1], ['card', 1]][hash(s + 2) % 3]);
  return o.map(([k, n], i) => ({ id: 'j' + i, key: k, scope: 'jogo', target: n, progress: 0, text: OBJ[k].t(n), done: false, reward: OBJ[k].r }));
}
function expectedRank(C, id) { const d = C.clubs[id].div, l = divIds(C, d).sort((a, b) => C.clubs[b].rep - C.clubs[a].rep); return (l.indexOf(id) + 1) / l.length; }
function setSeasonObjectives(C) {
  const d = C.clubs[C.clubId].div, r = expectedRank(C, C.clubId), p = C.user.pos, big = d !== 'D', L = [];
  const n = divIds(C, d).length;
  if (EUR.includes(d)) { if (d.length > 3) L.push(r < .4 ? ['pos', 6, 'Chegar ao playoff de acesso (até 6º)'] : ['pos', n - 6, `Fazer uma campanha segura (até ${n - 6}º)`]); else L.push(r < .15 ? ['pos', 2, 'Brigar pelo título (até 2º lugar)'] : r < .4 ? ['pos', 6, 'Terminar entre os 6 primeiros'] : r < .7 ? ['pos', n * .6 | 0, `Terminar no meio da tabela (até ${n * .6 | 0}º)`] : temSegunda(d) ? ['pos', n - 3, `Escapar do rebaixamento (até ${n - 3}º)`] : ['pos', n - 3, `Fazer uma campanha segura (até ${n - 3}º)`]); }
  else if (d === 'A') L.push(r < .15 ? ['pos', 2, 'Brigar pelo título (até 2º lugar)'] : r < .4 ? ['pos', 6, 'Terminar entre os 6 primeiros'] : r < .7 ? ['pos', 12, 'Terminar na primeira metade (até 12º)'] : ['pos', 16, 'Escapar do rebaixamento (até 16º)']);
  else if (d === 'B') L.push(r < .4 ? ['pos', 6, 'Chegar ao G6 e brigar pelo acesso'] : ['pos', 16, 'Escapar do rebaixamento (até 16º)']); else if (d === 'C') L.push(r < .5 ? ['pos', 8, 'Passar à segunda fase (até 8º)'] : ['pos', Math.max(12, divIds(C, 'C').length - 6), 'Fazer uma campanha segura']); else L.push(['pos', 4, 'Passar da fase de grupos (até 4º)']);
  L.push(['games', big ? 22 : 9, `Jogar ${big ? 22 : 9} partidas`]);
  const ga = { ST: 12, LW: 9, RW: 9, CAM: 9, LM: 7, RM: 7, CM: 5 }[p]; if (ga) { const n = big ? ga : Math.ceil(ga / 2); L.push(['ga', n, `Somar ${n} gols e assistências`]); } else L.push(['avg', 6.8, 'Terminar com média 6,8 ou mais']);
  C.sobj = L.map(([k, t, x], i) => ({ id: 's' + i, key: k, target: t, text: x, reward: 60 }));
}
function curStats(C) { return C.stats[C.stats.length - 1]; }
function seasonTotals(C, s) { const o = { games: 0, goals: 0, assists: 0, ratingSum: 0 }; C.stats.forEach(r => { if (r.season === (s || C.season)) for (const k in o) o[k] += r[k]; }); o.avg = o.games ? r1(o.ratingSum / o.games) : 0; return o; }
function sobjState(C) { const t = seasonTotals(C); return C.sobj.map(o => { const v = o.key === 'pos' ? (myRow(C) || {}).pos || 99 : o.key === 'games' ? t.games : o.key === 'ga' ? t.goals + t.assists : t.avg; return { id: o.id, scope: 'temporada', key: o.key, text: o.text, target: o.target, progress: v, reward: o.reward, done: o.key === 'pos' ? v <= o.target : v >= o.target }; }); }
function objectives(C) { return matchObjectives(C, nextFixture(C)).concat(sobjState(C)); }

/* ---------- Usuário: treino, pontos, valor ---------- */
const PLANS = [{ id: 'equilibrado', name: 'Equilibrado', text: 'Evolui um pouco de tudo.', attrs: ATTRS }, { id: 'finalizacao', name: 'Finalização', text: 'Chutes, cabeceio e posicionamento na área.', attrs: ['shoot', 'dribble'] }, { id: 'criacao', name: 'Criação', text: 'Passe, visão e controle.', attrs: ['pass', 'dribble'] },
  { id: 'velocidade', name: 'Velocidade', text: 'Arranque e mudança de direção.', attrs: ['pace', 'dribble'] }, { id: 'defesa', name: 'Defesa', text: 'Desarme, marcação e antecipação.', attrs: ['defend', 'physical'] }, { id: 'fisico', name: 'Físico', text: 'Choque, impulsão e fôlego.', attrs: ['physical', 'pace'] },
  { id: 'recuperacao', name: 'Recuperação', text: 'Treino leve: recupera energia mais rápido.', attrs: [] }];
const DRILLS = [{ id: 'chute', name: 'Finalização', attr: 'shoot', energy: 7, text: 'Cinco chutes contra o goleiro.' }, { id: 'passe', name: 'Passe no alvo', attr: 'pass', energy: 5, text: 'Ache o companheiro marcado, rápido.' }, { id: 'drible', name: 'Cones', attr: 'dribble', energy: 7, text: 'Conduza entre os cones contra o relógio.' },
  { id: 'arranque', name: 'Arranque', attr: 'pace', energy: 9, text: 'Bola dominada em velocidade máxima.' }, { id: 'desarme', name: 'Desarme', attr: 'defend', energy: 7, text: 'Pare o atacante no mano a mano.' }, { id: 'falta', name: 'Cobrança de falta', attr: 'shoot', energy: 5, text: 'Barreira, goleiro e a bola parada.' }, { id: 'forca', name: 'Academia', attr: 'physical', energy: 8, text: 'Força e estabilidade, sem bola.' }];
const keyAttrs = pos => ATTRS.slice().sort((a, b) => W_ROLE[pos][ATTRS.indexOf(b)] - W_ROLE[pos][ATTRS.indexOf(a)]);
function growthMul(C) { const u = C.user, a = u.age, f = a <= 19 ? 1.35 : a <= 22 ? 1.15 : a <= 25 ? .9 : a <= 28 ? .6 : a <= 31 ? .35 : .15; return f * (u.ovr >= u.pot ? .25 : u.ovr >= u.pot - 3 ? .6 : 1); }
function gainAttr(C, k, amt, out) { const u = C.user; if (u.attrs[k] >= 99) return; amt *= u.attrs[k] > 85 ? .4 : u.attrs[k] > 75 ? .7 : 1; u.prog[k] = (u.prog[k] || 0) + amt; while (u.prog[k] >= 1 && u.attrs[k] < 99) { u.prog[k]--; u.attrs[k]++; if (out) out[k] = (out[k] || 0) + 1; } }
/* Evolução sem pontos: o XP vira progresso sozinho. Uma parte vai para o foco do treino, outra para o que o jogador fez em campo. x = números da partida (ou nada). */
const xpPor = u => 92 + Math.max(0, u.age - 22) * 6;
function pesoEvo(C, x) {
  const u = C.user, pl = PLANS.find(p => p.id === C.plan) || PLANS[0], W = W_ROLE[u.pos] || W_ROLE.CM, f = {}, c = {}; let sf = 0, sc = 0;
  ATTRS.forEach((k, i) => { f[k] = pl.id === 'equilibrado' || !pl.attrs.length ? W[i] + .04 : pl.attrs.includes(k) ? (pl.attrs[0] === k ? 1.5 : 1) : 0; sf += f[k]; });
  if (x) { const v = { shoot: (x.goals || 0) * 1.6 + (x.sot || 0) * .5 + (x.shots || 0) * .15, pass: (x.assists || 0) * 1.5 + (x.key || 0) * .5 + (x.passOk || 0) * .03, dribble: (x.dribbles || 0) * .45 + .25, defend: (x.tackles || 0) * .45 + (x.intercepts || 0) * .35 + (x.cuts || 0) * .2, physical: (x.minutes || 90) / 180, pace: (x.minutes || 90) / 200 }; ATTRS.forEach((k, i) => { c[k] = (v[k] || 0) * (.35 + W[i] * 2); sc += c[k]; }); }
  const q = sc ? .5 : 0, o = {}; ATTRS.forEach(k => { o[k] = (1 - q) * f[k] / (sf || 1) + (sc ? q * c[k] / sc : 0); }); return o;
}
function evolui(C, g, out, x) {
  const u = C.user, n = xpPor(u); let pts = ((g || 0) + (u.xp || 0) + (u.points || 0) * n) / n * (C.adm && C.adm.pontos ? 10 : 1); u.xp = 0; u.points = 0; if (!(pts > 0)) return; const w = pesoEvo(C, x);
  while (pts > 1e-4) { const d = Math.min(1, pts); pts -= d; for (const k of ATTRS) { if (!w[k] || u.attrs[k] >= 99) continue; u.prog[k] = (u.prog[k] || 0) + d * w[k] / attrCost(C, k); while (u.prog[k] >= 1 && u.attrs[k] < 99) { u.prog[k]--; u.attrs[k]++; if (out) out[k] = (out[k] || 0) + 1; } } refreshUser(C); }
}
function refreshUser(C) { const u = C.user; u.ovr = overall(u.pos, u.attrs); u.value = valueOf(u.ovr, u.age, C.rel ? C.rel.fans : 50, C.last ? recentAvg(C) : 6.5); return u.ovr; }
function valueOf(ovr, age, fans, avg) { let v = 1.2e5 * Math.exp((ovr - 50) * .18); v *= age < 21 ? 1.7 : age < 24 ? 1.4 : age < 28 ? 1.1 : age < 31 ? .8 : age < 34 ? .4 : .15; v *= .85 + (fans || 50) * .003 + clamp(((avg || 6.5) - 6.5) * .2, -.2, .3); return round2sig(clamp(v, 5e4, 9e8)); }
function salaryFor(ovr, div) { return round2sig(1700 * Math.exp((ovr - 50) * .155) * { A: 1.7, B: 1.15, C: .9, D: .8, ING: 4.5, ING2: 2, ESP: 3.6, ESP2: 1.4, ITA: 3.3, GER: 3.4, FRA: 2.9, POR: 1.7, ITA2: 2, GER2: 2.1, FRA2: 1.6, POR2: 1.1, NED: 2.8, NED2: 1.3, ARG: 2.1, ARG2: 1, INT: 1.8 }[div]); }
function trainingPlans() { return PLANS.map(p => Object.assign({}, p, { attrs: p.attrs.slice() })); }
function drills(C) { return DRILLS.map(d => Object.assign({}, d, { key: C ? keyAttrs(C.user.pos).slice(0, 3).includes(d.attr) : false })); }
function setTraining(C, plan) { const id = plan && plan.id || plan; const p = PLANS.find(x => x.id === id); if (!p) return { ok: false, msg: 'Foco inválido.' }; C.plan = p.id; return { ok: true, msg: `Foco da semana: ${p.name}.` }; }
// score (0 a 1) = desempenho no exercício jogado; sem ele é o treino rápido, que rende menos (a academia não é jogável e rende inteira)
function train(C, id, score) {
  use(C); const u = C.user, d = DRILLS.find(x => x.id === id || x.attr === id), g = {}; if (!d) return { ok: false, msg: 'Exercício inválido.', gains: g };
  if (u.injury) return { ok: false, msg: 'Você está lesionado e só pode fazer fisioterapia.', gains: g }; if (C.trainingLeft <= 0) return { ok: false, msg: 'Sem sessões até o próximo jogo.', gains: g }; if (u.energy < 25) return { ok: false, msg: 'Você está exausto. Descanse antes de treinar.', gains: g };
  C.dn = C.dn || {}; C.dn.treino = (C.dn.treino || 0) + 1; C.trainingLeft--; u.energy = Math.max(0, r1(u.energy - d.energy)); const played = score != null, q = played ? clamp(score, 0, 1) : clamp(.55 + gauss() * .22 + (u.energy - 60) * .003 + (C.rel.mates - 50) * .001, .1, 1), grade = q > .85 ? 'A' : q > .65 ? 'B' : q > .4 ? 'C' : 'D';
  gainAttr(C, d.attr, .075 * growthMul(C) * (.5 + q) * (played || d.id === 'forca' ? 1 : .6), g);
  const best = C.drillBest || (C.drillBest = {}), record = played && best[d.id] != null && q > best[d.id]; if (played) best[d.id] = Math.max(best[d.id] || 0, q);
  refreshUser(C); C.trainWeek = r1((C.trainWeek || 0) + (q > .65 ? .9 : q > .4 ? .5 : .1)); const dc = q > .65 ? .4 : q < .3 ? -.5 : .1; C.rel.coach = clamp(r1(C.rel.coach + dc), 0, 100);
  const up = Object.keys(g).map(k => `+${g[k]} ${ATTR_LABEL[k]}`).join(', '); return { ok: true, msg: `${d.name}: conceito ${grade}.` + (up ? ` ${up}!` : grade === 'A' ? ' O técnico gostou.' : grade === 'D' ? ' O técnico esperava mais.' : ''), gains: g, grade, attr: d.attr, record, progress: Math.round(u.prog[d.attr] * 100) };
}
function attrCost(C, k) { const v = C.user.attrs[k], c = v < 70 ? 1 : v < 80 ? 2 : v < 88 ? 3 : v < 94 ? 5 : 7; return C.user.ovr >= C.user.pot ? c * 2 : c; }
function spendPoint(C, k) { const u = C.user; if (!ATTRS.includes(k)) return { ok: false, msg: 'Atributo inválido.' }; if (u.attrs[k] >= 99) return { ok: false, msg: 'Atributo no máximo.' }; const c = C.adm && C.adm.pontos ? 0 : attrCost(C, k); if (u.points < c) return { ok: false, msg: `Faltam ${c - u.points} ponto(s).`, cost: c }; u.points -= c; u.attrs[k]++; refreshUser(C); return { ok: true, msg: `+1 ${ATTR_LABEL[k]}`, cost: c, ovr: u.ovr }; }
function potentialLabel(C) { const p = C.user.pot; return p >= 90 ? 'Potencial de craque mundial' : p >= 85 ? 'Potencial de seleção' : p >= 79 ? 'Potencial de Série A' : 'Potencial de bom profissional'; }
function formArrow(C) { const f = C.user.form; return f > 1.6 ? 4 : f > .5 ? 3 : f > -.5 ? 2 : f > -1.6 ? 1 : 0; }
function relLabels(C) { const L = (v, a) => a[v < 20 ? 0 : v < 40 ? 1 : v < 62 ? 2 : v < 82 ? 3 : 4]; return { coach: L(C.rel.coach, ['Rompida', 'Desconfiado', 'Observando', 'Confia em você', 'Homem de confiança']), fans: L(C.rel.fans, ['Vaias', 'Cobrança', 'Neutra', 'Apoio', 'Ídolo']), mates: L(C.rel.mates, ['Isolado', 'Distante', 'Integrado', 'Querido', 'Líder do grupo']) }; }
function rel(C, d) { const o = {}; for (const k of ['coach', 'fans', 'mates']) { const v = d[k] || 0, b = C.rel[k]; let x = v > 0 ? v * clamp(1.25 - b / 110, .3, 1.1) : v; C.rel[k] = r1(clamp(b + x, 0, 100)); o[k] = r1(C.rel[k] - b); } return o; }
function addNews(C, type, title, text, rep) { const n = { date: C.date, type, title, text: text || '' }; C.news.unshift(n); if (C.news.length > 40) C.news.length = 40; if (rep) rep.push(n); return n; }
function award(C, title, detail, icon) { const a = { season: C.season, title, detail: detail || '', icon: icon || 'trofeu' }; C.awards.push(a); return a; }

/* ---------- Mercado ---------- */
function windowInfo(C, date) { const y = C.season, d = date || C.date, W = [[y + '-01-05', y + '-03-03', 'Primeira janela'], [y + '-07-20', y + '-09-11', 'Segunda janela']], w = W.find(x => d >= x[0] && d <= x[1]), n = w || W.find(x => d < x[0]) || [(y + 1) + '-01-05', (y + 1) + '-03-03', 'Primeira janela']; return { open: !!w, name: n[2], from: n[0], to: n[1] }; }
function roleFor(gap) { return gap >= 1 ? 'titular' : gap >= -4 ? 'rodizio' : 'promessa'; }
const Ag = () => (typeof window !== 'undefined' && window.Agente) || null;
const ROLE_TXT = { titular: 'Chega para ser titular', rodizio: 'Vai disputar posição', promessa: 'Aposta para o futuro' };
function mkOffer(C, id, type) {
  const u = C.user, k = DB().by[id], c = C.clubs[id], gap = u.ovr - xiOf(C, id).avg, role = roleFor(gap), used = new Set(C.sq[id].map(p => p[2])), sal = Math.max(salaryFor(u.ovr, c.div) * rnd(.9, 1.25), type === 'emprestimo' ? u.salary : 0);
  const w = windowInfo(C), pronta = o => (Ag() && !C.tec ? Ag().arruma(C, o) : o); return pronta({ id: 'o' + (C.uid++), type, clubId: id, name: k.name, short: k.short, division: c.div, divisionName: DIV_NAME[c.div], rep: Math.round(c.rep), role, roleText: ROLE_TXT[role], salary: round2sig(sal), years: type === 'emprestimo' ? 1 : ri(2, 4), fee: type === 'transferencia' ? round2sig(u.value * rnd(.85, 1.35)) : 0, num: freeNum(used, u.pos, u.num), expires: w.open ? w.to : C.date,
    text: type === 'emprestimo' ? `${k.name} quer você por empréstimo até o fim da temporada, com promessa de minutos.` : `${k.name} apresentou proposta. ${ROLE_TXT[role]}.` });
}
function genOffers(C, n, type) {
  const u = C.user, t = seasonTotals(C), perf = t.games > 4 ? clamp((t.avg - 6.6) * 3, -3, 4) : 0, eff = u.ovr + perf + (u.age < 22 ? 2 : 0) + (C.rel.fans - 50) * .02, cr = C.clubs[C.clubId].rep, have = new Set(C.offers.map(o => o.clubId).concat(C.clubId, C.loan ? C.loan.from : []));
  const fim = C.date.slice(5) > '07', joga = id => { let n = 0; eachUserFx(C, id, (k, i, j, r) => { if (r.g[j][2] == null) n++; }); return n > 0; };   // no segundo semestre, clube já eliminado de tudo não contrata
  const L = Object.keys(C.clubs).filter(id => { if (have.has(id) || C.clubs[id].div === 'INT' || fim && !joga(id)) return false; const g = eff - xiOf(C, id).avg; return type === 'emprestimo' ? g > -1 && g < 8 && C.clubs[id].rep <= cr : g > (EUR.includes(C.clubs[id].div) ? -4 : -5.5) && (g < 5 || C.clubs[id].rep >= 72) && C.clubs[id].rep >= cr - (C.wantOut ? 25 : 8); });
  const out = []; for (let i = 0; i < n && L.length; i++) { const id = weighted(L, x => Math.pow(C.clubs[x].rep, 1.6)); L.splice(L.indexOf(id), 1); const o = mkOffer(C, id, type || 'transferencia'); C.offers.push(o); out.push(o); }
  return out;
}
function offers(C) { return C.offers.slice(); }
function rejectOffer(C, id) { const i = C.offers.findIndex(o => o.id === id); if (i < 0) return { ok: false, msg: 'Proposta não encontrada.' }; const o = C.offers.splice(i, 1)[0]; let d = {}; if (o.type === 'transferencia' && o.rep > C.clubs[C.clubId].rep) d = rel(C, { fans: 2, coach: 1 }); return { ok: true, msg: `Você recusou a proposta: ${o.name}.` + (d.fans ? ' A torcida gostou da fidelidade.' : ''), relDelta: d }; }
function newStatRow(C) { C.stats.push({ season: C.season, clubId: C.clubId, club: DB().by[C.clubId].name, division: C.clubs[C.clubId].div, games: 0, starts: 0, minutes: 0, goals: 0, assists: 0, avg: 0, ratingSum: 0, motm: 0, yellow: 0, red: 0, saves: 0, cleanSheets: 0, passes: 0, passOk: 0, tackles: 0, shots: 0 }); }
function moveUser(C, id, num) { const old = C.clubId; C.clubId = id; const used = new Set(C.sq[id].map(p => p[2])); C.user.num = freeNum(used, C.user.pos, num || C.user.num); C.out = {}; C.last = C.last.slice(-3); C.apps = 0; C.benchRun = 0; C.numAsk = []; if (curStats(C).games) newStatRow(C); else { C.stats.pop(); newStatRow(C); } dirty(C, old, id); setSeasonObjectives(C); C.talks = []; }
function acceptOffer(C, id) {
  use(C); const o = C.offers.find(x => x.id === id); if (!o) return { ok: false, msg: 'Proposta não encontrada.' };
  const bo = o.bo || null; if (o.type === 'renovacao') { C.bo = bo; C.contract = { clubId: C.clubId, until: C.season + o.years, salary: o.salary }; C.user.salary = o.salary; C.user.money += o.luvas || 0; C.offers = C.offers.filter(x => x !== o); const d = rel(C, { coach: 3, fans: 4, mates: 1 }); addNews(C, 'mercado', `${C.user.name} renova com o ${o.name}`, `Novo contrato até o fim de ${C.contract.until}.`); return { ok: true, msg: `Contrato renovado até ${C.contract.until}.`, relDelta: d }; }
  if (!windowInfo(C).open) return { ok: false, msg: 'A janela de transferências está fechada.' };
  C.bo = bo; const from = DB().by[C.clubId].name; if (o.type === 'emprestimo') C.loan = { from: C.loan ? C.loan.from : C.clubId, until: C.season }; else { C.loan = null; C.contract = { clubId: o.clubId, until: C.season + o.years - (C.date.slice(5) < '07' ? 1 : 0), salary: o.salary }; }
  C.user.salary = o.salary; C.user.money += o.luvas != null ? o.luvas : o.type === 'transferencia' ? Math.round(o.salary * 3) : 0; moveUser(C, o.clubId, o.num); C.role = o.role; C.wantOut = null; C.offers = [];
  C.rel = { coach: o.role === 'titular' ? 58 : o.role === 'rodizio' ? 50 : 44, fans: o.role === 'titular' ? 55 : 47, mates: 44 }; if (o.fee > 3e7) C.rel.fans += 5;
  const t = addNews(C, 'mercado', `${C.user.name} é do ${o.name}`, o.type === 'emprestimo' ? `Empréstimo do ${from} até dezembro.` : `Saiu do ${from} por ${money(o.fee)}.`), se = advance(C); return { ok: true, msg: `Você agora joga no ${o.name}. Camisa ${C.user.num}.`, news: [t], seasonEnd: se, next: nextFixture(C) };
}
function requestTransfer(C) { use(C); if (C.wantOut) return { ok: false, msg: 'Seu pedido já está com a diretoria.' }; if (C.loan) return { ok: false, msg: 'Você está emprestado: resolva com o clube de origem no fim da temporada.' }; C.wantOut = C.date; const d = rel(C, { coach: -12, fans: -10, mates: -5 }); addNews(C, 'mercado', `${C.user.name} pede para sair`, 'O agente procura interessados.'); const w = windowInfo(C); let n = 0; if (w.open) n = genOffers(C, 1 + (rand() < .5 ? 1 : 0)).length; return { ok: true, msg: w.open ? (n ? 'Pedido feito. Já chegaram propostas.' : 'Pedido feito. Ainda sem interessados.') : `Pedido feito. A próxima janela abre em ${fmtDate(w.from)}.`, relDelta: d }; }
function numberList(C) { const o = {}; C.sq[C.clubId].forEach(p => { o[p[2]] = p[1]; }); const L = []; for (let n = 1; n < 100; n++) L.push({ n, free: !o[n] && n !== C.user.num, owner: n === C.user.num ? C.user.name : o[n] || null, mine: n === C.user.num }); return L; }
function availableNumbers(C) { return numberList(C).filter(x => x.free).map(x => x.n); }
function requestNumber(C, n) {
  use(C); n = +n; const u = C.user; if (!(n >= 1 && n <= 99) || n % 1) return { ok: false, msg: 'Número inválido.' }; if (n === u.num) return { ok: false, msg: 'Você já usa esse número.' };
  const own = C.sq[C.clubId].find(p => p[2] === n); if (!own) { u.num = n; return { ok: true, msg: `A camisa ${n} é sua.` }; }
  if (C.numAsk.includes(own[0])) return { ok: false, msg: `${own[1]} já recusou nesta temporada.` };
  const pr = clamp(.12 + (C.rel.mates - 45) * .008 + (u.ovr - own[5]) * .03 - ([1, 10, 9, 7].includes(n) ? .12 : 0) - (own[4] > 30 ? .1 : 0), .02, .9);
  if (rand() < pr) { own[2] = u.num; u.num = n; const d = rel(C, { mates: -.5 }); return { ok: true, msg: `${own[1]} aceitou trocar. A camisa ${n} é sua e ele fica com a ${own[2]}.`, relDelta: d }; }
  C.numAsk.push(own[0]); const d = rel(C, { mates: -1.5 }); return { ok: false, msg: `${own[1]} não abre mão da camisa ${n}.`, relDelta: d };
}

/* ---------- Conversas ---------- */
const TALKS = {
  banco: { who: 'coach', text: () => 'Sei que você quer jogar mais. Por que eu deveria te colocar no time?', ch: [['Vou ganhar a vaga no treino.', { coach: 4, tr: 1 }, 'O técnico gostou da resposta e deu uma sessão extra de treino.'], ['Meus números mostram que mereço.', C => recentAvg(C) >= 7 ? { coach: 3, fans: 1 } : { coach: -5 }, C => recentAvg(C) >= 7 ? 'Ele concordou: seus números ajudam.' : 'Ele olhou suas notas e não concordou.'], ['Respeito a sua escolha.', { coach: 2, mates: 1 }, 'Postura de grupo.']] },
  fase: { who: 'coach', text: () => 'Suas últimas partidas ficaram abaixo do esperado. O que está acontecendo?', ch: [['A culpa é minha. Vou reagir.', { coach: 3, form: .4 }, 'Ele deu um voto de confiança.'], ['A bola não chega em mim.', { coach: -2, mates: -5 }, 'Os companheiros souberam e não gostaram.'], ['Preciso descansar.', { energy: 15, coach: -1 }, 'Você ganhou uma folga.']] },
  titular: { who: 'coach', text: () => 'Você virou peça importante. Quero mais liderança dentro de campo.', ch: [['Pode contar comigo.', { coach: 3, mates: 1 }, 'O técnico confia em você.'], ['Quero ser o batedor das faltas.', { coach: 1, fans: 2, mates: -1 }, 'Ele vai pensar no assunto.'], ['Prefiro só jogar o meu futebol.', { coach: -2, form: .3 }, 'Ele respeitou, mas esperava mais.']] },
  vermelho: { who: 'coach', text: () => 'Aquela expulsão nos custou caro. O que você tem a dizer?', ch: [['Errei. Não vai se repetir.', { coach: 4, mates: 2 }, 'Assunto encerrado.'], ['O árbitro exagerou.', { coach: -2, fans: 2 }, 'Ele esperava um pedido de desculpas.']] },
  briga: { who: 'coach', text: () => 'Vi a confusão no jogo. Empurra-empurra não ganha partida. O que aconteceu?', ch: [['Perdi a cabeça. Não repito.', { coach: 3 }, 'Ele aceitou o pedido de desculpas.'], ['Não deixo ninguém mexer com o time.', { mates: 3, fans: 2, coach: -2 }, 'O vestiário gostou. O técnico, nem tanto.'], ['Ele começou. Eu só respondi.', { coach: -1, fans: 1 }, 'Ele pediu mais frieza da próxima vez.']] },
  isolado: { who: 'mates', text: () => 'O pessoal acha você distante. Vem no churrasco de domingo?', ch: [['Claro, eu levo a carne.', { mates: 8, energy: -6, money: -800 }, 'O grupo te recebeu bem.'], ['Prefiro descansar.', { mates: -3, energy: 6 }, 'Eles entenderam, mais ou menos.'], ['Vou soltar mais a bola no jogo.', { mates: 4 }, 'Eles vão cobrar a promessa.']] },
  festa: { who: 'mates', text: () => 'Tem festa hoje à noite. Só umas horinhas. Bora?', ch: [['Bora!', C => h01(C.date + C.apps) < .35 ? { mates: 5, energy: -14, coach: -6, fans: -2 } : { mates: 5, energy: -14 }, C => h01(C.date + C.apps) < .35 ? 'Vazou foto na internet e o técnico viu.' : 'Noite divertida, mas você acordou cansado.'], ['Hoje não. Tem jogo chegando.', { mates: -1, coach: 2 }, 'O técnico soube e aprovou.']] },
  protesto: { who: 'fans', text: () => 'Um grupo de torcedores espera na saída do treino e cobra mais raça.', ch: [['Parar e conversar com eles.', { fans: 6, energy: -3 }, 'O gesto acalmou o ambiente.'], ['Ir embora sem falar.', { fans: -4 }, 'O vídeo correu as redes.'], ['Prometer um gol no próximo jogo.', { fans: 4, promise: 1 }, 'Agora é cumprir a promessa.']] },
  idolo: { who: 'fans', text: () => 'A torcida fez um mosaico com o seu nome. Como você responde?', ch: [['Doar ingressos a uma escola do bairro.', { fans: 5, money: -5000 }, 'Seu gesto emocionou a cidade.'], ['Agradecer nas redes sociais.', { fans: 2 }, 'Milhares de curtidas.'], ['Beijar o escudo no próximo gol.', { fans: 4, rumor: -1 }, 'A torcida já ensaia a música.']] },
  patrocinio: { who: 'agent', text: C => `Uma marca de chuteiras oferece ${money(C.user.salary * 2)} por uma campanha. A gravação toma um dia de treino.`, ch: [['Aceitar.', C => ({ money: C.user.salary * 2, coach: -2, tr: -1 }), 'Dinheiro na conta, mas você perdeu uma sessão de treino.'], ['Recusar e treinar.', { coach: 3 }, 'O técnico elogiou o foco.']] }
};
const WHO = { coach: ['Técnico', 'tecnico'], press: ['Imprensa', 'imprensa'], mates: ['Companheiros', 'companheiros'], fans: ['Torcida', 'torcida'], agent: ['Seu agente', 'agente'] };
const dec = v => (Math.round(v * 10) / 10).toFixed(1).replace('.', ',');
/* Imprensa: as perguntas ficam em js/data/perguntas.js. Chave da conversa: 'p:gol3', ou 'p:gol3>2' na pergunta de seguimento. */
const IMP = typeof PERGUNTAS !== 'undefined' ? PERGUNTAS : require('./data/perguntas.js');
function talkOf(C, t) {
  if (t.k.slice(0, 2) !== 'p:') return TALKS[t.k] || null;
  const [a, i] = t.k.slice(2).split('>'), q = IMP.P[a], f = q && i != null ? q[2 + +i][4] : q && q.slice(1); if (!f) return null;
  const d = t.d || {}, o = C.offers.find(x => x.type !== 'renovacao'), n = nextFixture(C), rv = n && DB().by[n.home === C.clubId ? n.away : n.home], x = { eu: C.user.name, clube: d.clube || DB().by[C.clubId].name, prox: rv && rv.name, proposta: o && o.name }, z = s => (s ? IMP.texto(s, d, x) : null);
  return { who: 'press', text: () => z(f[0]), ch: f.slice(1).map(c => [z(c[0]), c[1], z(c[2]), z(c[3]), c[4]]), z };
}
/* Cenário da entrevista: o assunto escolhe, mas nunca o mesmo da última vez. */
const PALCO = { campo: ['titulo', 'titulopen', 'tres', 'dois', 'gol', 'melhor', 'classicovit', 'bancogol', 'penok', 'goleada', 'fimjejum', 'golperde', 'empate', 'classicoemp', 'assist', 'defesas'], coletiva: ['crise', 'proposta', 'transf', 'tecnico', 'tecnovo', 'rebaix', 'surra', 'finalperd', 'jejum', 'vermelho', 'vaia', 'estreia', 'topo', 'melhor', 'torcidabem'] };
function palco(C, a) { const u = C.palcos = C.palcos || [], op = ['mista', 'porta', 'ct', 'estudio'].concat(['campo', 'coletiva'].filter(k => PALCO[k].includes(a))), L = op.filter(k => !u.includes(k)), k = pick(L.length ? L : op.filter(x => x !== u[u.length - 1])); u.push(k); if (u.length > 3) u.shift(); return (C.palco = k); }
/* Entrevista depois do jogo: assunto mais forte primeiro, depois outro bem diferente. Não acontece em toda rodada e
 * não repete pergunta enquanto houver outra guardada (C.perg lembra as últimas 45). */
function press(C, c) {
  const x = c.x; if (!x) return;
  const l3 = fixtures(C, { played: true }).slice(-3), W = f => (f.userHome ? f.score[0] - f.score[1] : f.score[1] - f.score[0]), gap = C.week - (C.pressWk == null ? -9 : C.pressWk), L = [], P = IMP.P, M = C.perg = C.perg || [], u = C.user, pa = c.pa || {}, me = DB().by[C.clubId], op = c.opp ? DB().by[c.opp] : {}, zaga = ['GK', 'CB', 'LB', 'RB'].includes(u.pos), seq = s => l3.length === 3 && l3.every(f => W(f) * s > 0), tb = c.fim ? null : myRow(C), n = tb && table(C, C.clubs[C.clubId].div).length, div = C.clubs[C.clubId].div;
  const rival = !!(op.name && (norm(op.city || '') === norm(me.city || '') && me.city || op.uf === me.uf && op.rep >= 62 && me.rep >= 62));
  const put = (se, a, big) => { if (!se) return; const l = Object.keys(P).filter(k => P[k][0] === a && !M.includes(k)); if (l.length) L.push([pick(l), a, big ? 1 : 0]); };
  put(c.titulo && !c.pen, 'titulo', 1); put(c.titulo && c.pen, 'titulopen', 1); put(c.finalperd, 'finalperd', 1);
  put(x.goals >= 3, 'tres', 1); put(x.red, 'vermelho', 1); put(c.lesao, 'lesao', 1); put(pa.taken && !pa.scored, 'penperd', 1); put(pa.briga, 'briga', 1); put(C.apps === 1, 'estreia', 1); put(c.volta, 'volta', 1);
  put(rival, c.w > 0 ? 'classicovit' : c.w < 0 ? 'classicoder' : 'classicoemp', 1); put(c.motm, 'melhor', 1); put(!c.fim && C.offers.some(o => o.type !== 'renovacao'), 'proposta', 1); put(c.w < 0 && seq(-1), 'crise', 1); put(c.ga - c.gf >= 3, 'surra', 1); put(c.gf - c.ga >= 3, 'goleada', 1); put(C.coachSince === C.week - 1 && C.week > 2, 'tecnovo', 1);
  put(x.goals && c.banco, 'bancogol'); put(x.goals && c.seca0 >= 4 && !zaga, 'fimjejum', 1); put(pa.taken && pa.scored, 'penok'); put(x.goals === 2, 'dois'); put(x.goals && c.w > 0, 'gol'); put(x.goals && c.w <= 0, 'golperde');
  put(tb && C.week > 8 && div !== 'D' && tb.pos > n - 4, 'rebaix'); put(C.seca >= 4 && !zaga, 'jejum'); put(C.benchRun >= 2, 'reserva'); put(c.R < 5.9, 'ruim'); put(c.w > 0 && seq(1), 'sequencia'); put(u.pos === 'GK' && x.saves >= 4, 'defesas'); put(x.assists, 'assist'); put(zaga && !c.ga, 'semgol'); put(C.rel.fans < 32, 'vaia'); put(x.yellow, 'amarelo');
  if (!L.length ? gap < 3 || rand() > .5 : L[0][2] ? gap < 2 && !c.titulo : gap < 2 || rand() > .6) return;
  const R = []; { const f = L; L.length || put(1, c.w > 0 ? 'vitoria' : c.w < 0 ? 'derrota' : 'empate'); R.push(...f.splice(0)); }
  put(1, c.w > 0 ? 'vitoria' : c.w < 0 ? 'derrota' : 'empate'); if (!c.fim) { put(C.buzz > 0, 'transf'); put(C.rel.fans > 72, 'torcidabem'); put(tb && C.week > 8 && tb.pos <= 4, 'topo'); put(1, 'tecnico'); put(1, 'proximo'); } put(1, 'geral');
  const um = R[0] || L[0]; if (!um) return; const GOL = ['tres', 'dois', 'gol', 'golperde', 'bancogol', 'fimjejum', 'melhor', 'penok'], RUIM = ['crise', 'surra', 'derrota', 'classicoder', 'ruim', 'finalperd', 'penperd', 'vermelho', 'lesao'], fam = a => (GOL.includes(a) ? 'gol' : RUIM.includes(a) ? 'ruim' : /^titulo/.test(a) ? 'titulo' : a), pesado = fam(um[1]) === 'ruim' || um[1] === 'rebaix';
  const cand = R.slice(1).concat(L).filter(q => fam(q[1]) !== fam(um[1]) && !(q[1] === 'geral' && pesado) && !(fam(um[1]) === 'titulo' && (q[1] === 'proximo' || fam(q[1]) === 'ruim')) && !(c.finalperd && ['empate', 'proximo', 'goleada'].includes(q[1]))), dois = cand.length ? cand[rand() < .6 ? 0 : Math.floor(rand() * cand.length)] : null;
  const d = { opn: c.opn, R: c.R, goals: x.goals, gf: c.gf, ga: c.ga, w: c.w, seca: x.goals ? c.seca0 : C.seca, clube: me.name, palco: palco(C, um[1]) };
  C.pressWk = C.week; C.talks = C.talks.filter(t => t.k.slice(0, 2) !== 'p:');
  [um, dois].forEach(q => { if (q) { M.push(q[0]); C.talks.push({ id: 't' + (C.uid++), k: 'p:' + q[0], w: C.week, d }); } }); if (M.length > 45) M.splice(0, M.length - 45);
}
function addTalk(C, k) { if (!TALKS[k] || C.talks.length >= 3 || C.talks.some(t => t.k === k) || (C.talkCd[k] || 0) > C.week) return; C.talkCd[k] = C.week + 8; C.talks.push({ id: 't' + (C.uid++), k, w: C.week }); }
const talkOut = (C, t, T) => ({ id: t.id, who: T.who === 'coach' ? coachName(C, C.clubId) : WHO[T.who][0], role: WHO[T.who][1], topic: t.k, week: t.w, palco: (t.d || {}).palco || null, text: T.text(C, t.d || {}), choices: T.ch.map((c, i) => ({ id: t.id + ':' + i, text: c[0] })) });
function pendingTalks(C) { return C.talks.map(t => { const T = talkOf(C, t); return T && talkOut(C, t, T); }).filter(Boolean); }
function talk(C, cid) {
  use(C); const [tid, i] = String(cid).split(':'), t = C.talks.find(x => x.id === tid), T = t && talkOf(C, t), c = T && T.ch[+i]; if (!c) return { ok: false, msg: 'Essa conversa já acabou.', relDelta: {} };
  const e = typeof c[1] === 'function' ? c[1](C) : c[1], msg = typeof c[2] === 'function' ? c[2](C) : c[2], u = C.user, d = rel(C, e); u.energy = clamp(u.energy + (e.energy || 0), 0, 100); u.form = clamp(u.form + (e.form || 0), -3, 3); u.money = Math.max(0, u.money + (e.money || 0)); C.trainingLeft = Math.max(0, C.trainingLeft + (e.tr || 0)); if (e.rumor) C.buzz = clamp((C.buzz || 0) + e.rumor, 0, 3); if (e.promise) C.promise = 1;
  const hl = typeof c[3] === 'function' ? c[3](C, t.d || {}) : c[3], nw = hl ? addNews(C, 'entrevista', hl, msg) : null;
  let follow = null, reply = null;                            // imprensa: o repórter reage ou emenda outra pergunta
  if (T.z && typeof c[4] === 'string') reply = T.z(c[4]); else if (T.z && c[4]) { const f = { id: 't' + (C.uid++), k: t.k + '>' + i, w: t.w, d: t.d }; C.talks.push(f); follow = talkOut(C, f, talkOf(C, f)); }
  C.talks = C.talks.filter(x => x !== t); return { ok: true, msg, relDelta: d, news: nw, promise: !!e.promise, reply, follow };
}

/* ---------- Loja simples (uso do salário) ---------- */
function shop(C) { const s = Math.max(1500, C.user.salary); return [{ id: 'fisio', name: 'Fisioterapeuta particular', price: round2sig(s * .4), text: 'Recupera 25 de energia.' }, { id: 'personal', name: 'Treinador particular', price: round2sig(s * .7), text: 'Mais uma sessão de treino antes do próximo jogo.' }, { id: 'jantar', name: 'Jantar com o elenco', price: round2sig(s * .5), text: 'Melhora a relação com os companheiros.' }, { id: 'projeto', name: 'Projeto social', price: round2sig(s * .8), text: 'Aproxima você da torcida.' }]; }
function buy(C, id) { const it = shop(C).find(x => x.id === id), u = C.user; if (!it) return { ok: false, msg: 'Item inválido.' }; if ((C.bought || []).includes(id)) return { ok: false, msg: 'Disponível de novo depois do próximo jogo.' }; if (u.money < it.price) return { ok: false, msg: `Faltam ${money(it.price - u.money)}.` }; u.money -= it.price; (C.bought = C.bought || []).push(id); let d = {}; if (id === 'fisio') u.energy = Math.min(100, u.energy + 25); if (id === 'personal') C.trainingLeft++; if (id === 'jantar') d = rel(C, { mates: 5 }); if (id === 'projeto') d = rel(C, { fans: 5 }); return { ok: true, msg: it.name + ': feito.', relDelta: d }; }

/* ---------- Calendário ---------- */
function advance(C) { // joga o que falta até a próxima partida do usuário; devolve resumo se a temporada acabou
  for (let guard = 0; guard < 600; guard++) {
    let b = null; for (const k in C.comps) { const cp = C.comps[k]; if (cp.done) continue; const i = cp.rounds.findIndex(r => r.g.some(g => g[2] == null)); if (i < 0) { stageDone(C, k); b = 0; break; }
      cp.rounds.forEach((r, j) => { if (j >= i && (!b || r.d < b[2]) && r.g.some(g => g[2] == null)) b = [k, j, r.d]; }); }
    if (b === 0) continue;
    if (!b) return endSeason(C);
    if (C.clubs[C.clubId].div === 'D' && !C.comps.EST && C.comps.D.stage !== 'grupos' && !nextFixture(C) && dn(C.date) < dn(C.season + '-08-10')) startEST(C) && addNews(C, 'clube', `${DB().by[C.clubId].name} disputa a ${C.comps.EST.name}`, 'O clube segue em atividade no segundo semestre.');
    if (b[0] === 'CDM' && !C.cdm) convocaCopa(C);
    const r = C.comps[b[0]].rounds[b[1]], eu = b[0] === 'CDM' ? naCopa(C) ? natId(C) : 0 : C.clubId, mine = r.g.findIndex(g => g[2] == null && (g[0] === eu || g[1] === eu));
    if (mine >= 0) { C.date = iso(Math.max(dn(C.date), dn(r.d) - 3)); return null; }
    for (let j = 0; j < r.g.length; j++) if (r.g[j][2] == null) quickGame(C, b[0], r, j);
    if (r.d > C.date) C.date = r.d;
  }
  return null;
}
const INJ = [['Pancada no tornozelo', 7, 10], ['Desconforto muscular', 8, 16], ['Entorse leve', 14, 25], ['Estiramento na coxa', 21, 40]];

function applyResult(C, fx, res) {
  use(C); if (fx && fx.comp === 'SEL') return selResult(C, fx, res); if (fx && fx.comp === 'CDM') return copaResult(C, fx, res);
  fx = fx && fx.id ? fx : nextFixture(C); const G = gameOf(C, fx.id), rep = { rating: null, xp: 0, points: 0, attrGains: {}, relDelta: { coach: 0, fans: 0, mates: 0 }, money: 0, news: [], objectives: [], injury: null, suspension: null, shootout: null, offers: [], calledUp: null, seasonEnd: null, next: null };
  if (!G || G.g[2] != null) { rep.next = nextFixture(C); return rep; }
  if (!C.lastPlayed) advance(C);                          // começo de temporada: põe as outras divisões em dia
  const u = C.user, k = G.k, ut = G.g[0] === C.clubId ? 0 : 1, sel = selection(C, fx), objs = matchObjectives(C, fx, sel), prev = dn(C.lastPlayed || C.date), today = dn(G.r.d), dec0 = decideTitulo(C, fx), seca0 = C.seca || 0, volta = !!C.parado;
  C.date = G.r.d; G.g[2] = Math.max(0, res.score[0] | 0); G.g[3] = Math.max(0, res.score[1] | 0); rep.shootout = settleKO(C, k, G.r, G.j, C.penFin && C.penFin.id === fx.id ? C.penFin.p : null);
  const gf = G.g[2 + ut], ga = G.g[3 - ut], opp = ut ? G.g[0] : G.g[1], opn = DB().by[opp].name;
  RDIA = null; if (LIGAR.includes(k)) { const q = rodada(C, k, G.r.d); if (res.user && !(res.user.minutes === 0)) q.u = r1(clamp(+res.user.rating || 6.3, 0, 10)); }
  for (const p of res.players || []) { const id = p.id === u.id || p.isUser ? 'user' : p.id; for (let i = 0; i < (p.goals || 0); i++) addGoal(C, k, id, 0); for (let i = 0; i < (p.assists || 0); i++) addGoal(C, k, id, 1); }
  const x = res.user && (res.user.minutes == null || res.user.minutes > 0) ? Object.assign({ rating: 6.3, goals: 0, assists: 0, shots: 0, sot: 0, passes: 0, passOk: 0, tackles: 0, saves: 0, minutes: 90, yellow: 0, red: 0 }, res.user) : null;
  const S = curStats(C), D = { coach: 0, fans: 0, mates: 0 }, wasSusp = u.suspended > 0, Lg = typeof window !== 'undefined' && window.Legado;
  // fora de combate dos companheiros e do usuário
  for (const id in C.out) if (--C.out[id][1] <= 0) delete C.out[id]; if (wasSusp) u.suspended--;
  if (x) {
    x.rating = r1(clamp(+x.rating || 6.3, 0, 10)); const mf = clamp(x.minutes / 60, .3, 1), R = x.rating; rep.rating = R; C.last.push(R); if (C.last.length > 10) C.last.shift(); C.apps++;
    if (CONT.includes(k)) C.contG = (C.contG || 0) + 1;
    S.games++; if (sel.status === 'titular') S.starts++; S.minutes += Math.round(x.minutes); S.goals += x.goals; S.assists += x.assists; S.ratingSum = r1(S.ratingSum + R); S.avg = Math.round(S.ratingSum / S.games * 100) / 100; S.yellow += +x.yellow; S.red += +x.red; S.saves += x.saves; S.passes += x.passes; S.passOk += x.passOk; S.tackles += x.tackles; S.shots += x.shots; S.sot = (S.sot || 0) + (x.sot || 0); S.dribbles = (S.dribbles || 0) + (x.dribbles || 0); if (!ga && ['GK', 'CB', 'LB', 'RB'].includes(u.pos)) S.cleanSheets++;
    const best = Math.max(0, ...(res.players || []).filter(p => p.id !== u.id && !p.isUser).map(p => p.rating || 0)); if (R >= 7 && R > best) { S.motm = (S.motm || 0) + 1; rep.motm = true; D.fans += 2; }
    // objetivos
    for (const o of objs) { o.done = !!OBJ[o.key].f(x, o.target, { gf, ga }); if (o.done) { rep.xp += o.reward; D.coach += .7; } else D.coach -= .4; rep.objectives.push({ text: o.text, done: o.done, reward: o.reward }); }
    // relações
    const acc = x.passes > 4 ? x.passOk / x.passes : .75, w = Math.sign(gf - ga);
    const ref = sel.status === 'banco' ? 6.25 : 6.5;                   // de quem entra no segundo tempo se cobra menos
    D.coach += (R - ref) * 2.3 * mf - x.yellow * .4 - x.red * 6 + w * .3; D.fans += (R - ref) * 1.6 * mf + x.goals * 1.6 + x.assists * .8 + w * .5 - x.red * 4; D.mates += (acc - .74) * 7 * mf + x.assists * 1.8 + w * .4 + (R - 6.6) * .5 - x.red * 5 - (x.shots >= 5 && x.goals === 0 ? 1.5 : 0) + .25;
    if (C.promise) { D.fans += x.goals ? 4 : -4; C.promise = 0; }
    const pa = res.penAsk; if (pa && pa.asked) { if (!pa.got) D.mates -= .8; else if (pa.scored) { D.mates += 1; D.fans += 1.5; } else if (pa.taken) { D.mates -= 2; D.coach -= 1.5; D.fans -= 1.5; } }   // pediu para bater o pênalti
    const bg = pa && pa.briga; if (bg) { if (bg.escolha === 'encarar') { D.fans += 1.8; D.mates += 1.4; D.coach -= bg.expulso ? 3 : 1.8; addTalk(C, 'briga'); } else { D.coach += .8; D.fans -= .6; D.mates -= .5; } }   // confusão depois da falta
    if (pa && pa.camisa) D.fans += 1.2;
    // evolução
    rep.xp += Math.round(Math.max(0, R - 5.4) * 13 * mf * (R >= 8 ? 1.2 : 1)); if (fx.comp === 'D' || fx.comp === 'EST') rep.xp = Math.round(rep.xp * 1.45); evolui(C, rep.xp, rep.attrGains, x);
    u.form = r1(clamp(u.form * .68 + clamp((R - 6.7) * 1.25, -1.6, 1.8) * mf, -3, 3)); u.energy = clamp(u.energy - x.minutes / 90 * (38 - u.attrs.physical * .15), 0, 100); u.condition = clamp(u.condition + x.minutes / 90 * 14, 0, 100);
    C.benchRun = sel.status === 'banco' ? C.benchRun + 1 : 0; C.startRun = sel.status === 'titular' ? (C.startRun || 0) + 1 : 0;
    // cartões
    if (x.red) { u.suspended = 1; rep.suspension = 'Cartão vermelho: 1 jogo de suspensão.'; addTalk(C, 'vermelho'); } else if (x.yellow) { u.yellows += +x.yellow; if (u.yellows >= 3) { u.yellows = 0; u.suspended = 1; rep.suspension = 'Terceiro amarelo: 1 jogo de suspensão.'; } }
    // lesão
    if (!u.injury && res.lesao != null || !u.injury && rand() < (.012 + Math.max(0, 55 - u.energy) * .0011) * mf + (u.age > 31 ? .008 : 0)) { const q = INJ[res.lesao != null ? res.lesao : Math.min(3, Math.floor(rand() * rand() * 5))]; u.injury = { name: q[0], until: iso(today + ri(q[1], q[2])) }; rep.injury = Object.assign({}, u.injury); addNews(C, 'lesao', `${u.name} vira desfalque`, `${q[0]}. Volta prevista: ${fmtDate(u.injury.until)}.`, rep.news); }
    if (x.goals >= 3) { addNews(C, 'destaque', `Três gols! ${u.name} decide contra o ${opn}`, `Placar final: ${G.g[2]} a ${G.g[3]}.`, rep.news); award(C, 'Hat-trick', `contra o ${opn}`, 'bola'); } else if (R >= 8.5) addNews(C, 'destaque', `${u.name} brilha contra o ${opn}`, `Nota ${String(R).replace('.', ',')}${x.goals ? `, com ${x.goals} gol(s)` : ''}.`, rep.news);
    if (S.goals && x.goals && C.stats.reduce((a, s) => a + s.goals, 0) === x.goals) addNews(C, 'marco', `Primeiro gol de ${u.name} como profissional`, `Foi contra o ${opn}.`, rep.news);
    // conversas
    if (C.benchRun >= 4) addTalk(C, 'banco'); if (C.last.length >= 3 && recentAvg(C, 3) < 6.1) addTalk(C, 'fase'); if (C.startRun === 5) addTalk(C, 'titular');
    if (Lg) Lg.jogo(C, { opp, gf, ga, x });
  } else { if (Lg) Lg.jogo(C, { opp, gf, ga, x: null }); u.condition = clamp(u.condition - 5, 20, 100); u.form = r1(u.form * .8); if (!u.injury && !wasSusp) D.coach += .8; }
  if (C.rel.mates < 30) addTalk(C, 'isolado'); if (C.rel.fans < 25) addTalk(C, 'protesto'); if (C.rel.fans > 80) addTalk(C, 'idolo'); if (rand() < .05) addTalk(C, 'festa'); if (rand() < .025) addTalk(C, 'patrocinio');
  for (const q of ['coach', 'fans', 'mates']) D[q] -= (C.rel[q] - 50) * .022;     // sem novidade, tudo volta devagar ao neutro
  rep.relDelta = rel(C, D);
  // desfalques dos companheiros
  if (!C.tec) for (const p of C.sq[C.clubId]) if (!C.out[p[0]]) { const z = rand(); if (z < .009) C.out[p[0]] = ['L', ri(1, 5)]; else if (z < .017) C.out[p[0]] = ['S', 1]; }
  // treino da semana
  const days = clamp(today - prev, 2, 21), pl = PLANS.find(p => p.id === C.plan) || PLANS[0], amt = .06 * growthMul(C) * Math.min(2, days / 7); if (!u.injury) for (const a of pl.attrs) gainAttr(C, a, amt * (pl.attrs.length > 2 ? .42 : 1), rep.attrGains);
  rep.money = Math.round(u.salary * days / 30 + (x ? (x.goals * .06 + x.assists * .03 + (gf > ga ? .04 : 0)) * u.salary : 0)); if (Ag() && !C.tec) { const tinha = C.ptO, q = Ag().jogo(C, x, ga, rep.money); rep.money = q.money; if (C.ptO && !tinha) addNews(C, 'mercado', `${C.ptO.m} quer ${u.name}`, 'A proposta de patrocínio está em Jogador, Contrato, Patrocínios.', rep.news); } u.money += rep.money; C.week++; C.lastPlayed = G.r.d;
  if (x) { C.seca = x.goals ? 0 : seca0 + 1; C.parado = 0; } else if (u.injury) C.parado = 1;
  C.talks = C.talks.filter(t => C.week - t.w <= (t.k.slice(0, 2) === 'p:' || !TALKS[t.k] ? 0 : 4)); C.trainingLeft = 2; C.trainWeek = 0; C.bought = [];
  coachWatch(C, rep); refreshUser(C); C.ganhos = rep.attrGains;
  rep.chapters = checkChapters(C); for (const c of rep.chapters) { rep.xp = (rep.xp || 0) + c.xp; evolui(C, c.xp, rep.attrGains); }
  rep.achievements = checkAchievements(C); if (rep.achievements.length) { const g = rep.achievements.reduce((n, a) => n + a.xp, 0); rep.xp = (rep.xp || 0) + g; evolui(C, g, rep.attrGains); }
  // avanço
  const w0 = C.date, se = advance(C); if (se) { rep.seasonEnd = se; rep.news.push(...se.news); }
  const nx = nextFixture(C), gap = nx ? Math.max(1, dn(nx.date) - today) : 30; u.energy = r1(clamp(u.energy + gap * (C.plan === 'recuperacao' ? 9 : 6.8), 0, 100)); if (gap > 14) u.condition = clamp(u.condition - (gap - 14) * .4, 35, 100);
  if (u.injury && nx && nx.date >= u.injury.until) { u.injury = null; u.condition = clamp(u.condition - 15, 25, 100); addNews(C, 'lesao', `${u.name} está liberado`, 'O departamento médico deu alta.', rep.news); }
  if (!se) { market(C, rep, w0); if (x) callUp(C, rep, w0); if (C.cdm && C.cdm.novo) { C.cdm.novo = false; rep.calledUp = { team: 'Copa do Mundo', games: 3, goals: 0 }; } }
  { const sg = dec0 ? gf - ga + dec0.vantagem : 0, tit = !!dec0 && (sg > 0 || !sg && dec0.empate), fin = !!(dec0 && dec0.penaltis); if (!se || tit || fin) press(C, { x, R: rep.rating, gf, ga, w: Math.sign(gf - ga), opn, opp, motm: rep.motm, lesao: rep.injury, pa: res.penAsk, banco: sel.status === 'banco', seca0, volta, titulo: tit, pen: tit && fin && !sg, finalperd: fin && !tit, fim: !!se }); }
  refreshUser(C); rep.next = nx; return rep;
}
function coachWatch(C, rep) { if (C.tec) return; // técnico pode cair
  const l = fixtures(C, { played: true }).filter(f => !MATA.includes(f.comp)).slice(-6); if (l.length < 6 || (C.coachSince || 0) > C.week - 8) return;
  const pts = l.reduce((s, f) => { const d = f.userHome ? f.score[0] - f.score[1] : f.score[1] - f.score[0]; return s + (d > 0 ? 3 : d === 0 ? 1 : 0); }, 0);
  if (pts <= 3 && rand() < .35) { const old = coachName(C, C.clubId), nw = nomeDe(DB().by[C.clubId].pais); C.clubs[C.clubId].coach = nw; C.clubs[C.clubId].f = null; dirty(C, C.clubId); C.coachSince = C.week; C.rel.coach = r1(50 + (C.rel.coach - 50) * .25); C.role = null; addNews(C, 'clube', `${nw} assume o ${DB().by[C.clubId].name}`, `${old} deixou o cargo após a má fase. Todos começam do zero com o novo técnico.`, rep.news); }
}
function market(C, rep) {
  const w = windowInfo(C), u = C.user; C.offers = C.offers.filter(o => o.type === 'renovacao' ? o.expires >= C.date : w.open && o.expires >= C.date);
  const t = seasonTotals(C); let L = [];
  if (w.open && C.offers.length < 4) { const p = clamp(.05 + (C.wantOut ? .5 : 0) + (C.buzz || 0) * .1 + (t.games > 4 ? (t.avg - 6.8) * .35 : 0) + (u.ovr - xiOf(C, C.clubId).avg) * .02 + (C.rel.fans - 50) * .002, .02, .8); if (rand() < p && !C.loan) L = genOffers(C, 1);
    if (!C.loan && !L.length && (C.rel.coach < 42 || C.benchRun >= 8) && u.age < 24 && rand() < .22) L = genOffers(C, 1, 'emprestimo'); if (L.length) { L.forEach(o => addNews(C, 'mercado', `${o.name} quer ${u.name}`, o.text, rep.news)); } }
  if (!C.loan && C.contract.until <= C.season && C.date.slice(5) > '06-01' && !C.renewed && C.rel.coach > 30 && !C.wantOut) { C.renewed = 1; const o = mkOffer(C, C.clubId, 'renovacao'); o.salary = round2sig(Math.max(u.salary * 1.05, o.salary)); o.expires = C.season + '-12-31'; o.text = `O ${o.name} quer renovar por ${o.years} anos.`; C.offers.push(o); L.push(o); addNews(C, 'mercado', 'Clube abre conversa por renovação', o.text, rep.news); }
  rep.offers = L.slice();
}
const natId = C => 'n-' + String(C.user.nat || 'BRA').toLowerCase(), naCopa = C => !!(C.cdm && C.cdm.on && C.comps.CDM);
const natDe = r => (r[10] === 'ING' ? 'ENG' : r[10] || 'BRA'), nomeSel = C => { const k = DB().by[natId(C)]; return k.id === 'n-bra' ? 'Seleção Brasileira' : 'Seleção: ' + k.name; };
const cotaSel = C => { const k = DB().by[natId(C)]; return k ? k.rep - 3.5 : 99; };   // nota mínima para ser lembrado pela seleção principal do seu país
function callUp(C, rep, d0) { // seleção: convocações em datas-Fifa
  const u = C.user, y = C.season, W = ['03-23', '06-08', '09-07', '10-05', '11-09'].filter(x => x !== '06-08' || !C.comps.CDM).map(x => y + '-' + x), hit = W.find(x => x >= d0 && x <= C.date) || (C.date < d0 ? null : W.find(x => dn(x) - dn(C.date) >= 0 && dn(x) - dn(C.date) < 3)); if (!hit || C.capDate === hit || u.injury || !DB().by[natId(C)]) return;
  const av = recentAvg(C, 8), c = cotaSel(C), main0 = u.ovr + (av - 6.8) * 3 >= c, e20 = u.age <= 20, falta = e20 && (u.caps20 || 0) < 2 && !u.caps && u.ovr < c + 3, sub = e20 && !u.caps && (!main0 || falta) && u.ovr + (av - 6.8) * 3 >= c - 20, main = main0 && !sub, mund = sub && C.season % 2 === 1 && hit.slice(5) === '06-08'; if (!main && !sub) return; C.capDate = hit;
  if (C.selj) while (C.selj) { const f = selFixture(C); if (!f) break; selResult(C, f, simulateMatch(C, f)); }   // data anterior que ficou sem jogar
  const g = mund ? 4 : ri(1, 2); rep.calledUp = { team: main ? nomeSel(C) : 'Seleção Sub-20', games: g, goals: 0 }; C.selj = { n: g, sub: !main, d: hit, k: ri(1, 1e6) }; if (mund) C.selj.mund = 1;
  rel(C, { fans: main ? 4 : 2, coach: 1.5 }); addNews(C, 'selecao', `${u.name} é convocado: ${rep.calledUp.team}`, mund ? 'É o Mundial Sub-20: um jogo de grupo e depois o mata-mata.' : g > 1 ? 'São dois jogos na data Fifa.' : 'É um jogo na data Fifa.', rep.news);
}
/* Jogo da seleção: fora do calendário dos clubes. O elenco é montado na hora e não vai para o salvamento. */
function selFixture(C) {
  const q = C.selj, S = DB().sel, eu = DB().by[natId(C)]; if (!q || !S || !eu) return null; if (C.user.injury || q.n < 1) { C.selj = null; return null; }
  let L = S.filter(k => k.cont === eu.cont && k !== eu); if (L.length < 4 || q.sub === undefined) L = S.filter(k => k !== eu);
  const copa = C.season % 4 === 2 && C.date < C.season + '-06', adv = (copa ? S.filter(k => k !== eu) : L)[hash('sel' + q.k + q.n) % (copa ? S.length - 1 : L.length)], casa = (q.k + q.n) % 2, h = casa ? eu : adv, a = casa ? adv : eu;
  // a partida cai entre hoje e o próximo jogo do clube; o Mundial Sub-20 dura doze dias, então só foge do mesmo dia
  const nx = nextFixture(C), hoje = dn(C.date); let dia = dn(q.d) + (q.mund ? (4 - q.n) * 3 : q.n > 1 ? 1 : 5); if (q.mund) { const L = fixtures(C, { played: false }); dia += Math.max(0, hoje - dn(q.d)); while (L.some(f => f.date === iso(dia))) dia++; } else { const ult = nx ? dn(nx.date) - Math.min(q.n, 2) : 1e9; dia = clamp(dia, Math.min(hoje + (q.n > 1 ? 0 : 1), ult), ult); }
  return { id: 'SEL|' + q.k + '|' + q.n, comp: 'SEL', division: 'SEL', competition: q.sub ? 'Seleção Sub-20' : 'Seleção', season: C.season, round: 1, label: copa ? 'Amistoso' : q.mund ? ['Final do Mundial Sub-20', 'Semifinal do Mundial Sub-20', 'Quartas do Mundial Sub-20', 'Mundial Sub-20, grupo'][q.n - 1] : q.sub ? 'Torneio Sub-20' : 'Eliminatórias', phase: 'liga', leg: null, date: iso(dia), home: h.id, away: a.id, homeName: h.name, awayName: a.name, homeShort: h.short, awayShort: a.short, played: false, score: null, pens: null, isUser: true, userHome: !!casa, importance: .7 };
}
/* Elenco de uma seleção no ano da carreira: a lista real envelhecida, mais quem joga nos clubes da carreira e nasceu lá. */
function nacRows(C, id, sub) {
  const R = rt(C), y = C.season, key = id + (sub ? 'j' : '') + y; R.nac = R.nac || {}; if (R.nac[key]) return R.nac[key].map(p => p.slice());
  const k = DB().by[id], dy = Math.max(0, y - DB().season), sv = cur; cur = { rng: hash(id + y + (C.uid0 || 0)), uid: 1 };
  try {
    if (!R.pais || R.paisY !== y) { R.pais = {}; R.paisY = y; for (const c in C.sq) if (c.slice(0, 2) !== 'n-') for (const p of C.sq[c]) (R.pais[natDe(p)] = R.pais[natDe(p)] || []).push([p, (DIVS.includes(C.clubs[c].div) ? 5 : 0) + (p[11] ? C.clubs[c].div === 'INT' ? 9 : 2 : 0)]); }
    const vis = new Set(), pool = [], poe = (p, d) => { const n = norm(p[1]); if (vis.has(n) || (sub && p[4] > 20)) return; vis.add(n); pool.push([p, p[5] - d]); };
    for (const [p, d] of R.pais[k.pais] || []) poe(p, d);
    k.players.forEach((q, i) => { const a = q.age + dy, z = h01(q.name); if (a > (q.pos === 'GK' ? 39 : 36)) return; let o = q.ovr; for (let t = q.age; t < a; t++) o += t < 22 ? .8 + z * 2 : t < 25 ? z * 1.6 : t < 30 ? 0 : -.6 - z; poe([id + ':' + i, q.name, 0, POSITIONS.indexOf(q.pos), a, Math.round(clamp(o, 45, 93)), Math.round(clamp(o, 45, 93)), q.foot === 'L' ? 1 : 0, q.height > 150 ? q.height : HGT[q.pos] + Math.round(z * 8 - 4), q.skin, q.nat && q.nat !== 'BRA' ? q.nat : 0, q.fictional ? 1 : 0], 0); });
    pool.sort((a, b) => b[1] - a[1]); const cnt = {}, used = new Set(), rows = [], usa = id === natId(C) ? C.user.num : 0; if (usa) used.add(usa);
    for (const [p] of pool) { const q = posOf(p); if ((cnt[q] = (cnt[q] || 0) + 1) > (NEED[q] || 1)) continue; const c = p.slice(); if (id === natId(C) && C.modo === 'copa' && c[1] === C.estrela) { cnt[q]--; continue; } c[2] = freeNum(used, q); used.add(c[2]); rows.push(c); }
    const n0 = rows.length; fillSquad(C, rows, id, k.rep - 4 - (sub ? 13 : 0)); rows.forEach((p, i) => { if (i >= n0) { p[0] = id + 'g' + i; p[1] = nomeDe(k.pais); p[10] = k.pais === 'BRA' ? 0 : k.pais; p[9] = (k.players[i % k.players.length] || { skin: 2 }).skin; } });
    R.nac[key] = rows; return rows.map(p => p.slice());
  } finally { cur = sv; }
}
function comNac(C, ids, sub, fn) { // põe as seleções em campo só durante a conta; nada disso vai para o salvamento
  ids = ids.filter(id => !C.sq[id]); const by = DB().by;
  try { const R = ids.map(id => nacRows(C, id, sub)); ids.forEach((id, i) => { C.clubs[id] = { div: 'SEL', rep: by[id].rep, lv: by[id].rep, f: null, coach: tecSel(id) }; C.sq[id] = R[i]; }); dirty(C, ...ids); return fn(); }
  finally { ids.forEach(id => { delete C.clubs[id]; delete C.sq[id]; }); dirty(C, ...ids); }
}
const tecSel = id => { const sv = cur; cur = { rng: hash('tec' + id), uid: 1 }; try { return nomeDe(DB().by[id].pais); } finally { cur = sv; } };
function comSel(C, fx, fn) { // o usuário veste a camisa do seu país
  const old = C.clubId, out = C.out; return comNac(C, [fx.home, fx.away], fx.competition === 'Seleção Sub-20', () => { try { C.clubId = natId(C); C.out = {}; return fn(); } finally { C.clubId = old; C.out = out; } });
}
/* ---------- Copa do Mundo ---------- */
const CDMD = { g: ['06-14', '06-20', '06-26'], cr32: '07-01', r16: '07-05', qf: '07-10', sf: '07-15', final: '07-19' };
function buildCDM(C, y) {
  const by = DB().by, S = DB().sel; if (S.length < 48) return; const g26 = typeof window !== 'undefined' && window.COPA26; let G;
  if (y === 2026 && g26) G = g26.map(g => g.map(c => 'n-' + c.toLowerCase()));
  else { // vagas por continente e quatro potes por força
    const f = {}; S.forEach(k => { f[k.id] = k.rep + gauss() * 2 + (k.id === natId(C) ? 50 : 0); }); const L = []; for (const [c, n] of [['EU', 16], ['AF', 10], ['AS', 8], ['NA', 6], ['SA', 7], ['OC', 1]]) L.push(...S.filter(k => k.cont === c).sort((a, b) => f[b.id] - f[a.id]).slice(0, n).map(k => k.id));
    L.sort((a, b) => by[b].rep - by[a].rep); let best = 99; for (let t = 0; t < 60 && best; t++) { const P = [0, 1, 2, 3].map(i => shuffle(L.slice(i * 12, i * 12 + 12))), H = P[0].map((_, i) => P.map(p => p[i])), ruim = H.reduce((n, g) => { const q = {}; g.forEach(id => { q[by[id].cont] = (q[by[id].cont] || 0) + 1; }); return n + Object.keys(q).filter(c => q[c] > (c === 'EU' ? 2 : 1)).length; }, 0); if (ruim < best) { best = ruim; G = H; } }
  }
  const cp = C.comps.CDM = { stage: 'grupos', rounds: [], groups: G, done: false, up: [], down: [], champ: null }; addLeague(cp, y, G, false, 'grupos', CDMD.g.map(d => dn(y + '-' + d))); C.sc.CDM = {};
}
function stageCDM(C, cp) {
  const y = C.season, wins = k => koResult(cp, k).map(t => t.w), go = (k, l, P) => { addKO(cp, k, l, P, [dn(y + '-' + CDMD[k])]); cp.stage = k; }, par = w => { const P = []; for (let i = 0; i < w.length; i += 2) P.push([w[i], w[i + 1]]); return P; };
  if (cp.stage === 'grupos') { // passam os dois primeiros e os oito melhores terceiros; ninguém reencontra o próprio grupo de cara
    const v = (a, b) => b.pts - a.pts || b.gd - a.gd || b.gf - a.gf || repDe(C, b.clubId) - repDe(C, a.clubId), t = cp.groups.map(g => standings(C, cp, g, 'grupos')), q = [0, 1, 2].flatMap(p => t.map(g => g[p]).sort(v).slice(0, p === 2 ? 8 : 12)).map(r => r.clubId), gr = id => cp.groups.findIndex(g => g.includes(id));
    const A = q.slice(0, 16), B = q.slice(16).reverse(); for (let i = 0; i < 16; i++) if (gr(A[i]) === gr(B[i])) { const j = B.findIndex((x, j) => gr(x) !== gr(A[i]) && gr(B[i]) !== gr(A[j])); if (j >= 0) [B[i], B[j]] = [B[j], B[i]]; }
    go('cr32', 'Segunda fase', [0, 15, 7, 8, 3, 12, 4, 11, 1, 14, 6, 9, 2, 13, 5, 10].map(i => [A[i], B[i]]));
  } else if (cp.stage === 'final') { cp.champ = wins('final')[0]; cp.done = true; const k = DB().by[cp.champ]; addNews(C, 'selecao', `${k.name} é campeã do mundo`, cp.champ === natId(C) && naCopa(C) ? `${C.user.name} levanta a taça.` : ''); if (cp.champ === natId(C) && naCopa(C)) { award(C, 'Campeão do mundo', k.name, 'brasil'); rel(C, { fans: 12, coach: 4, mates: 4 }); } }
  else { const n = { cr32: ['r16', 'Oitavas de final'], r16: ['qf', 'Quartas de final'], qf: ['sf', 'Semifinal'], sf: ['final', 'Final'] }[cp.stage]; go(n[0], n[1], par(wins(cp.stage))); }
}
function convocaCopa(C) {
  const u = C.user, on = C.comps.CDM.groups.flat().includes(natId(C)) && !u.injury && u.ovr + (recentAvg(C, 8) - 6.8) * 3 >= cotaSel(C); C.cdm = { on, novo: on };
  if (on) { rel(C, { fans: 5, coach: 2 }); addNews(C, 'selecao', `${u.name} vai à Copa do Mundo`, `${nomeSel(C)} divulga a lista final.`); }
}
function copaResult(C, fx, res) { // jogo da Copa: grava o placar na tabela e segue como jogo de seleção
  const G = gameOf(C, fx.id); if (!G || G.g[2] != null) return { news: [], objectives: [], offers: [], next: nextFixture(C) }; const eu = natId(C);
  C.date = G.r.d; G.g[2] = Math.max(0, res.score[0] | 0); G.g[3] = Math.max(0, res.score[1] | 0); const pf = C.penFin && C.penFin.id === fx.id ? C.penFin.p : null, so = comNac(C, [G.g[0], G.g[1]], false, () => settleKO(C, 'CDM', G.r, G.j, pf));
  for (const p of res.players || []) { const id = p.isUser || p.id === C.user.id ? 'user' : p.id; for (let i = 0; i < (p.goals || 0); i++) addGoal(C, 'CDM', id, 0); for (let i = 0; i < (p.assists || 0); i++) addGoal(C, 'CDM', id, 1); }
  const rep = selResult(C, fx, res); rep.shootout = so; C.user.energy = C.modo === 'copa' ? 100 : Math.min(100, C.user.energy + 14); if (C.modo === 'copa') { andaCopa(C); rep.next = nextFixture(C); return rep; }
  const se = advance(C); if (se) { rep.seasonEnd = se; rep.news.push(...se.news); } rep.next = nextFixture(C); return rep;
}
/* Modo Copa da tela inicial: só o torneio, sem carreira. quem: {nome} de um jogador do país ou {user} já criado. */
function novaCopa(o) {
  const sel = DB().by[o.sel], base = newCareer({ name: 'x', nat: sel.pais, seed: o.seed != null ? o.seed : (Date.now() ^ Math.floor(Math.random() * 2e9)) | 0 }), C = Object.assign(base, { modo: 'copa', estrela: o.nome || null, clubs: {}, sq: {}, comps: {}, sc: {}, season: 2026, date: '2026-06-10', cdm: { on: true }, news: [], awards: [], v27: 0, cont: null, livre: null }); use(C); C.uid0 = C.rng; RT.delete(C);
  if (o.user) C.user = Object.assign(JSON.parse(JSON.stringify(o.user)), { nat: sel.pais, injury: null, suspended: 0, energy: 100, ovr: Math.max(o.user.ovr, sel.rep - 2) }), C.user.attrs = o.user.ovr >= sel.rep - 2 ? C.user.attrs : attrsFor('user' + o.user.name, o.user.pos, C.user.ovr);
  else { const i = sel.players.findIndex(p => p.name === o.nome), p = sel.players[i], x = refOf(C, [sel.id + ':' + i, p.name, 0, POSITIONS.indexOf(p.pos), p.age, p.ovr, p.ovr, p.foot === 'L' ? 1 : 0, p.height || HGT[p.pos], p.skin, p.nat, 0]); Object.assign(C.user, { name: x.name, pos: x.pos, foot: x.foot, height: x.height, app: x.app, attrs: x.attrs, ovr: x.ovr, pot: x.ovr, age: x.age }); }
  C.user.energy = 100; C.user.condition = 90; C.user.num = PREF_NUM[C.user.pos][0]; C.rel = { coach: 72, fans: 65, mates: 65 }; C.apps = 20; buildCDM(C, 2026); return C;
}
function andaCopa(C) { // simula até o próximo jogo do usuário ou até o fim do torneio
  use(C); const cp = C.comps.CDM, eu = natId(C); for (let t = 0; t < 40 && !cp.done; t++) { const r = cp.rounds.find(r => r.g.some(g => g[2] == null)); if (!r) { stageCDM(C, cp); continue; } if (r.g.some(g => g[2] == null && g.includes(eu))) { C.date = r.d; return; } r.g.forEach((g, j) => { if (g[2] == null) quickGame(C, 'CDM', r, j); }); }
}
const daSel = (C, fx) => fx && (fx.comp === 'SEL' || fx.comp === 'CDM') && C.clubId !== natId(C);
function selResult(C, fx, res) {
  const u = C.user, x = res.user && (res.user.minutes == null || res.user.minutes > 0) ? res.user : null, ut = fx.home === natId(C) ? 0 : 1, gf = res.score[ut] | 0, ga = res.score[1 - ut] | 0, sub = fx.competition === 'Seleção Sub-20', opn = ut ? fx.homeName : fx.awayName;
  const rep = { rating: null, xp: 0, points: 0, attrGains: {}, relDelta: {}, money: 0, news: [], objectives: [], injury: null, suspension: null, shootout: null, offers: [], calledUp: null, seasonEnd: null, next: null };
  if (fx.comp === 'SEL' && C.selj) { const q = C.selj, et = q.n; q.n--;
    if (q.mund && et < 4) { const pen = gf === ga, pas = gf > ga || (pen && rand() < .5); if (pen) { rep.shootout = null; addNews(C, 'selecao', pas ? 'Vaga nos pênaltis' : 'Queda nos pênaltis', `O Sub-20 ${pas ? 'passou por' : 'parou em'}: ${opn}.`, rep.news); } if (!pas) { q.n = 0; if (!pen) addNews(C, 'selecao', 'Fim do sonho no Mundial Sub-20', `Derrota por ${ga} a ${gf} para: ${opn}.`, rep.news); } else if (et === 1) { rep.titulo20 = 1; award(C, 'Mundial Sub-20', 'Campeão com a seleção', 'taca'); rel(C, { fans: 6 }); addNews(C, 'selecao', `${u.name} é campeão mundial Sub-20`, 'A nova geração já tem taça.', rep.news); } }
    if (q.n < 1) C.selj = null; }
  if (x) { const R = rep.rating = r1(clamp(+x.rating || 6.3, 0, 10)); if (sub) { u.caps20 = (u.caps20 || 0) + 1; u.gols20 = (u.gols20 || 0) + (x.goals || 0); if (u.caps20 === 1) award(C, 'Estreia no Sub-20', nomeSel(C), 'brasil'); } else { u.caps++; u.capGoals += x.goals || 0; if (u.caps === 1) award(C, 'Primeira convocação', nomeSel(C), 'brasil'); }
    rep.xp = Math.round(12 + Math.max(0, R - 5.4) * 13); evolui(C, rep.xp, rep.attrGains, x); u.energy = r1(clamp(u.energy - (x.minutes == null ? 90 : x.minutes) / 90 * 12, 0, 100));
    rep.relDelta = rel(C, { fans: (R - 6.3) * 1.5 + (x.goals || 0) * 1.5 }); if (x.goals) addNews(C, 'selecao', `${u.name} marca ${fx.comp === 'CDM' ? 'na Copa do Mundo' : 'pela seleção'}`, `Foi ${gf} a ${ga} contra: ${opn}.`, rep.news); }
  rep.chapters = checkChapters(C); for (const c of rep.chapters) { rep.xp += c.xp; evolui(C, c.xp, rep.attrGains); }
  C.ganhos = rep.attrGains; refreshUser(C); rep.next = nextFixture(C); return rep;
}

/* ---------- Virada de temporada ---------- */
function endSeason(C) {
  const by = DB().by, me = C.clubId, div = C.clubs[me].div, u = C.user, cs = C.comps, news = [], N = (t, a, b) => addNews(C, t, a, b, news), from = u.ovr; C.date = C.season + '-12-10';
  const st0 = C.stats.filter(s => s.season === C.season).reduce((a, s) => [a[0] + s.starts, a[1] + s.games], [0, 0]); C.starts0 = st0[1] ? st0[0] / st0[1] : 0;
  const sum = seasonSummary(C), up = {}, down = {}, champions = {}; TODAS.forEach(d => { if (!cs[d]) { up[d] = []; down[d] = []; return; } up[d] = cs[d].up.slice(); down[d] = cs[d].down.slice(); champions[d] = cs[d].champ; }); champions.CUP = cs.CUP.champ; for (const k of CONT) if (cs[k]) champions[k] = cs[k].champ;
  if (cs.CDM) champions.CDM = cs.CDM.champ;
  { const q = standings(C, cs.A, divIds(C, 'A')).map(r => r.clubId), cp = champions.CUP; if (cp && C.clubs[cp].div === 'A' && !down.A.includes(cp) && q.indexOf(cp) > 5) { q.splice(q.indexOf(cp), 1); q.splice(5, 0, cp); } C.cont = { LIB: q.slice(0, 6), SUL: q.slice(6, 12), ARG: cs.ARG ? standings(C, cs.ARG, divIds(C, 'ARG')).map(r => r.clubId) : null }; Object.assign(C.cont, vagasUE(d => cs[d] ? standings(C, cs[d], divIds(C, d)).map(r => r.clubId) : [])); }
  for (const k of MATA) if (cs[k] && (COPAS[k] || SUPERS[k])) champions[k] = cs[k].champ;
  C.sup = {}; for (const k in SUPERS) { const [, a, b] = SUPERS[k], x = champions[a]; let z = champions[b]; if (x && z === x && cs[a] && !CONT.includes(a)) z = standings(C, cs[a], divIds(C, a)).map(r => r.clubId).find(i => i !== x); if (x && z && x !== z) C.sup[k] = [x, z]; }
  if (cs.EST) champions.EST = cs.EST.champ; if (cs.UF) champions.UF = cs.UF.champ;
  const T = seasonTotals(C), aw = [], A = (a, b, i) => aw.push(award(C, a, b, i)), mainGames = fixtures(C, { clubId: me, division: div, played: true }).length, reg = T.games >= mainGames * .5;
  if (T.games) { if (champions[div] === me) A('Campeão', DIV_NAME[div]); if (champions.CUP === me) A('Campeão', 'Copa do Brasil'); for (const k of CONT) if (champions[k] === me) A('Campeão', DIV_NAME[k]); for (const k of MATA) if (champions[k] === me && (COPAS[k] || SUPERS[k])) A('Campeão', DIV_NAME[k]); if (champions.EST === me) A('Campeão', cs.EST.name); if (champions.UF === me) A('Campeão', cs.UF.name); if (up[div].includes(me) && champions[div] !== me) A('Acesso', DIV_NAME[div], 'acesso'); }
  const sc = topScorers(C, div, 5), lead = sc[0]; if (sc.some(s => s.isUser && s.goals === lead.goals && s.goals > 0)) A('Artilheiro', `${lead.goals} gols na ${DIV_NAME[div]}`, 'chuteira');
  if (reg && T.avg >= 7.8) A('Melhor jogador', DIV_NAME[div], 'bola'); if (reg && T.avg >= 7.35) A('Seleção do campeonato', `${DIV_NAME[div]}, média ${String(T.avg).replace('.', ',')}`, 'estrela'); if (reg && u.age <= 21 && T.avg >= 6.95 && !C.awards.some(a => a.title === 'Revelação')) A('Revelação', DIV_NAME[div], 'estrela');
  /* Bola de Ouro: os dez melhores do mundo por força do jogador, campanha e títulos. Entra quem joga na elite (Série A, Premier League, La Liga). */
  if (reg && ['A', 'ING', 'ESP', 'ITA', 'GER', 'FRA'].includes(div)) {
    const nota = u.ovr + (T.avg - 7) * 7 + Math.min(6, T.goals / 9) + aw.filter(a => a.title === 'Campeão').length * 1.5 + (champions.CDM && champions.CDM === natId(C) ? 4 : 0), L = [];
    for (const d of ['ING', 'ESP', 'ITA', 'GER', 'FRA', 'A']) for (const id of divIds(C, d)) for (const r of C.sq[id] || []) if (r[5] >= 84) L.push([r[1], r[5] + h01('bo' + C.season + r[0]) * 7 - (d === 'A' ? 2 : 0), by[id].name]);
    L.push([u.name, nota, by[me].name, 1]); L.sort((a, b) => b[1] - a[1]); const pos = L.findIndex(x => x[3]) + 1;
    if (pos <= 10) { C.gala = { ano: C.season, pos, top: L.slice(0, 10).map(x => [x[0], x[2]]), venceu: pos === 1 }; if (pos === 1) { A('Bola de Ouro', 'Melhor jogador do mundo', 'bola'); N('selecao', `${u.name} ganha a Bola de Ouro`, 'O melhor jogador do mundo na temporada.'); } else N('selecao', `${u.name} é ${pos}º na Bola de Ouro`, `${L[0][0]}, do ${L[0][2]}, ficou com o prêmio.`); }
  }
  const ob = sobjState(C).map(o => { if (o.done) evolui(C, xpPor(u)); return o; }), nd = ob.filter(o => o.done).length; rel(C, { coach: (nd - 1) * 3, fans: up[div].includes(me) || champions[div] === me ? 10 : down[div].includes(me) ? -10 : 0, mates: 1 });
  if (div !== 'A' && champions.A) N('campeonato', `${by[champions.A].name} é campeão brasileiro`, `Rebaixados da Série A: ${down.A.map(i => by[i].name).join(', ')}.`); else N('campeonato', `${by[champions.A].name} é campeão da Série A`, '');
  const res = { season: C.season, division: div, clubId: me, position: sum.position, label: sum.label, champion: champions[div] === me, promoted: up[div].includes(me), relegated: down[div].includes(me), awards: aw, stats: Object.assign({}, T), objectives: ob, champions, up, down, topScorer: lead || null, ovrFrom: C.seasonOvr || from, ovrTo: 0, news };
  if (res.promoted) N('clube', `${by[me].name} sobe de divisão`, 'A cidade está em festa.'); if (res.relegated) N('clube', `${by[me].name} é rebaixado`, 'O elenco deve mudar bastante.');
  C.past.push({ season: C.season, champions: Object.assign({}, champions), club: me, division: div, label: sum.label, ovr: u.ovr, avg: T.avg });
  const Lg = typeof window !== 'undefined' && window.Legado; if (Lg) Lg.ano(C, ['A', 'ING', 'ESP', 'ITA', 'GER', 'FRA'].filter(d => cs[d]).map(d => { const t = topScorers(C, d, 1)[0]; return t && [t.name, DIV_NAME[d], t.goals]; }).filter(Boolean));
  // acesso e rebaixamento
  const mv = (ids, d, dr) => ids.forEach(id => { const c = C.clubs[id]; c.div = d; c.rep = clamp(c.rep + dr, 8, 97); c.lv = clamp(c.lv + (dr > 0 ? 2 : -1.6), 48, 86); });
  mv(down.A, 'B', -4); mv(up.B, 'A', 5); mv(down.B, 'C', -4); mv(up.C, 'B', 5); mv(down.C, 'D', -4); mv(up.D, 'C', 5); for (const d of EUR.filter(temSegunda)) if (up[d + '2'].length === 3 && down[d].length === 3) { mv(down[d], d + '2', -4); mv(up[d + '2'], d, 5); } if (champions.A) C.clubs[champions.A].rep = clamp(C.clubs[champions.A].rep + 2, 8, 97);
  for (const s of DB().spares) { if (divIds(C, 'D').length >= 96) break; if (!C.clubs[s.id]) { C.clubs[s.id] = { div: 'D', rep: s.rep, lv: lvFromRep(s.rep, 'D'), f: null, coach: null }; C.sq[s.id] = fillSquad(C, [], s.id, C.clubs[s.id].lv); } }
  // usuário envelhece
  C.season++; C.date = C.season + '-01-06'; u.age++; if (reg && T.avg >= 7.2) u.pot = Math.min(95, u.pot + (T.avg >= 7.6 ? 2 : 1)); else if (T.games < 8 && u.age > 21) u.pot = Math.max(u.ovr, u.pot - 1);
  if (u.age >= 31) { const f = u.age - 30; ['pace', 'physical', 'dribble'].forEach((k, i) => { u.attrs[k] = Math.max(20, u.attrs[k] - Math.round(rnd(.2, .7) * Math.min(5, f) * (i === 2 ? .5 : 1))); }); }
  if (C.v27 || C.season === 2027) devolveEmprestados(C, me);
  if (Ag() && !C.tec) { const q = Ag().ano(C, C.season - 1); if (q.v) N('mercado', 'Metas de patrocínio cumpridas', `${q.L.length > 1 ? q.L.slice(0, -1).join(', ') + ' e ' + q.L[q.L.length - 1] : q.L[0]} ${q.L.length > 1 ? 'pagaram' : 'pagou'} ${money(q.v)} de bônus.`); }
  refreshUser(C); const exj0 = (C.exj || []).length; evolveClubs(C, me);
  if (Lg && C.exj) { const P = C.exj.slice(exj0).slice(0, 5), V = C.exj.filter(x => x[3] === C.season).slice(0, 3); if (P.length) N('mercado', P.length > 1 ? `${P[0][0]} e mais ${P.length - 1} penduram as chuteiras` : `${P[0][0]} pendura as chuteiras`, `Encerram a carreira: ${P.map(x => `${x[0]} (${x[1]})`).join(', ')}.`); for (const x of V) N('mercado', `${x[0]} agora é técnico`, `O ex-jogador assume o comando do ${by[x[5]].name}.`); C.exj = C.exj.filter(x => !x[3] || x[3] === C.season).slice(-40); }
  // contrato e empréstimo
  if (C.loan) { const back = C.loan.from, o = by[back].name; C.loan = null; C.clubId = back; C.user.num = freeNum(new Set(C.sq[back].map(p => p[2])), u.pos, u.num); C.rel = { coach: clamp(46 + (T.avg - 6.6) * 12, 30, 65), fans: 48, mates: 46 }; C.apps = Math.min(C.apps, 6); u.salary = C.contract.salary; N('mercado', `${u.name} volta ao ${o}`, 'Fim do empréstimo.'); }
  if (C.contract.until < C.season) { C.contract.until = C.season; u.salary = C.contract.salary = round2sig(Math.max(u.salary, salaryFor(u.ovr, C.clubs[C.clubId].div) * .8)); N('mercado', 'Vínculo prorrogado por um ano', 'Sem novo acordo, valeu a cláusula de extensão.'); }
  C.apps = Math.min(C.apps, 30); C.role = null; C.renewed = 0; C.offers = []; C.talks = []; C.out = {}; C.numAsk = []; u.injury = null; u.suspended = 0; u.yellows = 0; u.energy = 100; u.form = r1(u.form * .4); u.condition = 60; C.lastPlayed = null; C.capDate = null; C.selj = null; C.cdm = null; C.penFin = null; C.trainingLeft = 2; C.trainWeek = 0; C.coachSince = 0;
  C.rel.coach = r1(50 + (C.rel.coach - 50) * .85); newStatRow(C); buildSeason(C); setSeasonObjectives(C); C.seasonOvr = u.ovr;
  const pr = clamp(.35 + (T.avg - 6.8) * .6 + (C.wantOut ? .4 : 0), .1, 1); if (rand() < pr) genOffers(C, T.avg >= 7.2 ? 3 : ri(1, 2)); if (u.age < 24 && !C.loan && (C.rel.coach < 42 || C.starts0 < .3)) genOffers(C, 1, 'emprestimo'); C.offers.forEach(o => N('mercado', `${o.name} quer ${u.name}`, o.text));
  C.date = C.season + '-01-06'; res.newDivision = C.clubs[C.clubId].div; res.ovrTo = u.ovr; res.age = u.age; res.offers = C.offers.slice(); return res; // a pré-temporada fica em janeiro, com a janela aberta; os jogos anteriores ao do usuário rodam no próximo applyResult
}
/* Empréstimos reais de 2026 (data/contratos.js): no fim do ano cada jogador volta ao clube dono. O clube do treinador é tratado em gestor-negocios.js. */
function devolveEmprestados(C, me) {
  const W = typeof window !== 'undefined' ? window : globalThis, D = (C.v27 ? (W.VIRADA27 || {}).ct : W.CONTRATOS) || {}, volta = [];
  for (const cid in D) { if (!C.sq[cid] || (C.tec && cid === me)) continue; for (const n in D[cid]) { const k = D[cid][n]; if (k.length < 2 || k[0] !== C.season - 1) continue; const r = C.sq[cid].find(p => p[1] === n); if (!r) continue; if (k[1] && !C.sq[k[1]]) continue;
    if (k[1] && !(C.tec && k[1] === me)) { const q = posOf(r); if (C.sq[k[1]].filter(p => posOf(p) === q && p[5] >= r[5]).length > (NEED[q] || 2)) continue; } // sem espaço no dono: fica em definitivo onde está
    C.sq[cid] = C.sq[cid].filter(p => p !== r); if (!k[1]) continue; const L = C.sq[k[1]], u = new Set(L.map(p => p[2])); if (k[1] === me && !C.tec) u.add(C.user.num); r[2] = freeNum(u, posOf(r), r[2]); L.push(r); if (k[1] === me) volta.push(n); } }
  if (C.tec) C.tec.voltaReal = volta; dirty(C);
}
function evolveClubs(C, me) {
  const ids = Object.keys(C.clubs), pool = {}, sobra = [];
  for (const id of ids) { const c = C.clubs[id], keep = []; c.lv += (DIV_LEVEL[c.div] - c.lv) * .06; if (c.coach || rand() < .3) c.coach = rand() < .6 ? c.coach : (!(C.tec && id === me) && rand() < .12 && typeof window !== 'undefined' && window.Legado && window.Legado.tecnico(C, id)) || nomeDe(DB().by[id].pais); c.f = rand() < .3 ? null : c.f;
    if (C.tec && id === me) { C.sq[id].forEach(p => { p[4]++; }); continue; }
    for (const p of C.sq[id]) { p[4]++; const a = p[4]; if ((a >= 40) || (a >= 35 && rand() < (a - 33) * .16)) { if (typeof window !== 'undefined' && window.Legado) window.Legado.parou(C, p, id); continue; }
      if (a <= 24) p[5] = Math.min(p[6], p[5] + ri(0, 3)); else if (a <= 28) p[5] = clamp(p[5] + ri(-1, 1), 40, Math.max(p[5], p[6])); else if (a <= 31) p[5] -= ri(0, 1); else p[5] -= ri(0, 3); if (p[5] < 40) continue; keep.push(p); }
    C.sq[id] = keep; }
  dirty(C); for (const id of ids) for (const p of C.sq[id]) (pool[posOf(p)] = pool[posOf(p)] || []).push([p, id]);
  const order = ids.slice().sort((a, b) => C.clubs[b].lv - C.clubs[a].lv);
  for (const id of order) { const c = C.clubs[id], rows = C.sq[id]; if (C.tec && id === me) continue; fillSquad(C, rows, id, c.lv - 1); dirty(C, id);
    for (let t = 0; t < (C.tec && id === me ? 0 : 5); t++) { const x = xiOf(C, id); if (x.avg >= c.lv - .4) break; let w = 0; x.rows.forEach((p, i) => { if (p[5] < x.rows[w][5]) w = i; }); const pos = posOf(x.rows[w]), min = x.rows[w][5] + 2;
      let hit = null; const L = pool[pos] || []; for (let q = 0; q < 25 && L.length; q++) { const z = L[Math.floor(rand() * L.length)]; if (z[1] !== id && !(C.tec && z[1] === me) && grupoDe(C.clubs[z[1]].div) === grupoDe(c.div) && z[0][5] >= min && z[0][5] <= c.lv + 7 && C.clubs[z[1]].lv < c.lv - 1 && C.sq[z[1]].length > 21) { hit = z; break; } }
      const used = new Set(rows.map(p => p[2])); if (id === me) used.add(C.user.num);
      if (hit) { const o = hit[1]; C.sq[o] = C.sq[o].filter(p => p !== hit[0]); dirty(C, o); hit[1] = id; hit[0][2] = freeNum(used, pos, hit[0][2]); rows.push(hit[0]); } else rows.push(genPlayer('g' + (C.uid++), pos, Math.max(min, c.lv + 1 + gauss() * 2), ri(21, 28), freeNum(used, pos)));
      dirty(C, id); }
    // base: dois jovens por ano; dispensa excedentes
    const used = new Set(rows.map(p => p[2])); if (id === me) used.add(C.user.num); for (let j = 0; j < 2; j++) { const pos = pick(POSITIONS.filter(p => p !== 'LM' && p !== 'RM')), n = freeNum(used, pos); used.add(n); rows.push(genPlayer('g' + (C.uid++), pos, c.lv - ri(7, 13), ri(17, 19), n)); }
    if (rows.length > 28) { const cnt = {}; rows.sort((a, b) => (b[5] + (b[4] < 22 ? 6 : 0)) - (a[5] + (a[4] < 22 ? 6 : 0))); const fica = C.sq[id] = rows.filter(p => { const q = posOf(p); cnt[q] = (cnt[q] || 0) + 1; return cnt[q] <= (NEED[q] || 2) + 1; }).slice(0, 30), fs = new Set(fica); for (const p of rows) if (!fs.has(p) && !p[11] && p[0][0] !== 'g') sobra.push([p, id]); }
  }
  // quem sobrou no corte procura um clube do mesmo nível em vez de sumir do jogo
  if (C.livre) { if (!C.tec) for (const p of C.livre) { p[4]++; if (p[4] < 37) sobra.push([p, '']); } C.livre = null; } // quem ficou livre em janeiro acerta com alguém até a temporada seguinte
  sobra.sort((a, b) => b[0][5] - a[0][5]); const pv = ids.map(i => [C.clubs[i].lv, i]).sort((a, b) => a[0] - b[0]);
  for (const [p, de] of sobra) { const q = posOf(p), L = pv.filter(x => Math.abs(x[0] - p[5]) <= 6), i0 = Math.floor(rand() * L.length); for (let t = 0; t < L.length; t++) { const id = L[(i0 + t) % L.length][1], sq = C.sq[id]; if (id === de || (C.tec && id === me) || sq.length >= 30 || sq.filter(x => posOf(x) === q).length > (NEED[q] || 2)) continue; const u = new Set(sq.map(x => x[2])); if (id === me) u.add(C.user.num); p[2] = freeNum(u, q, p[2]); sq.push(p); break; } }
  for (const id of ids) { if (C.tec && id === me) continue; fillSquad(C, C.sq[id], id, C.clubs[id].lv - 1); if (!DIVS.includes(C.clubs[id].div)) batiza(C, id); } dirty(C); rt(C).attrs = {};
  for (const id of ids) { const u = new Set(); for (const p of C.sq[id]) { if (u.has(p[2])) p[2] = freeNum(new Set(C.sq[id].map(x => x[2])), posOf(p)); u.add(p[2]); } }
  // o número do usuário não pode duplicar
  const own = C.sq[C.clubId].find(p => p[2] === C.user.num); if (own) own[2] = freeNum(new Set(C.sq[C.clubId].map(p => p[2])), posOf(own));
}

/* ---------- Consultas ---------- */
function clubById(C, id) { const k = DB().by[id], c = C && C.clubs[id]; if (!k) return null; const { players, div, ...s } = k; return Object.assign({}, s, { rep: Math.round(c ? c.rep : k.rep), division: c ? c.div : k.div, divisionName: DIV_NAME[c ? c.div : k.div], coach: C && c ? coachName(C, id) : k.coach, level: c ? Math.round(xiOf(C, id).avg) : null, formation: c ? (xiOf(C, id), c.f) : null, fictional: !!k.fictional }); }
function squad(C, id) { id = id || C.clubId; const L = (C.sq[id] || []).map(p => Object.assign(refOf(C, p), { value: valueOf(p[5], p[4], 50, 6.6), out: id === C.clubId ? outInfo(C, p[0]) : null })); if (id === C.clubId) L.push(Object.assign(userRef(C), { value: C.user.value, out: C.user.injury ? 'Lesionado' : C.user.suspended ? 'Suspenso' : null })); return L.sort((a, b) => POSITIONS.indexOf(a.pos) - POSITIONS.indexOf(b.pos) || b.ovr - a.ovr); }
function zoneOf(C, k, i, n, ph) { if (k === 'CDM') return i < 2 ? 'classifica' : i === 2 ? 'playoff' : null; if (k.length > 3 && EUR.includes(k)) return i < 2 ? 'acesso' : i < 6 ? 'playoff' : null; if (EUR.includes(k)) return i === 0 ? 'titulo' : k === 'ARG' ? (i < 5 ? 'libertadores' : i < 10 ? 'sulamericana' : i >= n - 3 ? 'rebaixamento' : null) : i < VAGAS[k] ? 'campeoes' : i < VAGAS[k] + 2 ? 'europa' : i < VAGAS[k] + 3 ? 'conference' : temSegunda(k) && i >= n - 3 ? 'rebaixamento' : null; if (k === 'A') return i === 0 ? 'titulo' : i < 6 ? 'libertadores' : i < 12 ? 'sulamericana' : i >= n - 4 ? 'rebaixamento' : null; if (k === 'B') return i < 2 ? 'acesso' : i < 6 ? 'playoff' : i >= n - 4 ? 'rebaixamento' : null; if (k === 'C') return ph === 'quad' ? (i < 2 ? 'acesso' : null) : C.comps.C.groups.length > 1 ? (i < 4 ? 'classifica' : i >= n - 3 ? 'rebaixamento' : null) : i < 8 ? 'classifica' : i >= n - 2 ? 'rebaixamento' : null; if (k === 'D') return i < 4 ? 'classifica' : null; if (CONT.includes(k)) return i < 2 ? 'classifica' : null; return i === 0 ? 'titulo' : null; }
function rowsView(C, k, ids, ph) { const by = DB().by; return standings(C, C.comps[k], ids, ph).map((r, i) => Object.assign({ pos: i + 1, name: by[r.clubId].name, short: by[r.clubId].short }, r, { zone: zoneOf(C, k, i, ids.length, ph), isUser: r.clubId === C.clubId || r.clubId === natId(C) })); }
function groups(C, k) { k = k || C.clubs[C.clubId].div; const cp = C.comps[k]; if (!cp || MATA.includes(k)) return []; if (CONT.includes(k) || k === 'CDM') return cp.groups.map((g, i) => ({ id: 'G' + i, label: 'Grupo ' + 'ABCDEFGHIJKL'[i], rows: rowsView(C, k, g, 'grupos') })); const L = [], ph = mainPhase[k]; if (cp.quad) cp.quad.forEach((g, i) => L.push({ id: 'Q' + i, label: 'Quadrangular ' + 'BC'[i], rows: rowsView(C, 'C', g, 'quad') })); const gs = cp.groups || [divIds(C, k)]; gs.forEach((g, i) => L.push({ id: 'G' + i, label: gs.length > 1 ? 'Grupo ' + (k === 'D' ? 'A' + (i + 1) : 'AB'[i]) : k === 'C' ? 'Primeira fase' : 'Classificação', rows: rowsView(C, k, g, ph) })); return L; }
function table(C, k, gid) { k = k || C.clubs[C.clubId].div; const G = groups(C, k); if (!G.length) return []; if (gid) { const g = G.find(x => x.id === gid); return g ? g.rows : []; } const main = G.filter(g => g.id[0] === 'G'); return (main.find(g => g.rows.some(r => r.isUser)) || main[0]).rows; }
function myRow(C) { return table(C, C.clubs[C.clubId].div).find(r => r.isUser) || null; }
const PHASE = { cr32: 'segunda fase', r64: '2ª fase', r32: '3ª fase', r16: 'oitavas de final', qf: 'quartas de final', sf: 'semifinal', po: 'playoff de acesso', final: 'final', quad: 'quadrangular' };
function seasonSummary(C) { const d = C.clubs[C.clubId].div, cp = C.comps[d], r = myRow(C), pos = r ? r.pos : null; if (cp.champ === C.clubId) return { position: 1, label: 'Campeão' }; let ko = null; cp.rounds.forEach(x => { if (x.p !== mainPhase[d] && x.g.some(g => g[0] === C.clubId || g[1] === C.clubId)) ko = x.p; }); return { position: pos, label: ko ? 'Chegou: ' + PHASE[ko] : pos + 'º lugar' + (d === 'D' ? ' no grupo' : '') }; }
function knockouts(C, k) { const cp = C.comps[k]; if (!cp) return []; const by = DB().by, keys = [...new Set(cp.rounds.map(r => r.p))].filter(p => !['liga', 'grupos', 'quad'].includes(p)); return keys.map(p => ({ key: p, label: cp.rounds.find(r => r.p === p).l.replace(/ \(.*/, ''), ties: koResult(cp, p).map(t => ({ home: t.home, away: t.away, homeName: by[t.home].name, awayName: by[t.away].name, agg: t.agg || null, pens: t.pens || null, winner: t.w, isUser: [C.clubId, natId(C)].some(m => t.home === m || t.away === m), legs: t.legs.map(g => ({ home: g[0], away: g[1], score: g[2] == null ? null : [g[2], g[3]] })) })) })); }
function roundGames(C, k, n) { const r = C.comps[k] && C.comps[k].rounds[n - 1]; return r ? r.g.map((g, j) => viewFx(C, k, n - 1, j)) : []; }
function topScorers(C, k, n) {  k = k || C.clubs[C.clubId].div; if (k === 'CDM' && !C.sq['n-bra']) return C.comps.CDM ? comNac(C, C.comps.CDM.groups.flat(), false, () => topScorers(C, k, n)) : []; const idx = pIndex(C), by = DB().by, S = C.sc[k] || {}; return Object.keys(S).map(id => { const h = id === 'user' ? [[0, C.user.name], k === 'CDM' ? natId(C) : C.clubId] : idx.get(id); const ed = h && typeof window !== 'undefined' && window.Editar && window.Editar.de(h[0][1]); return h && { id, name: (ed && ed.nome) || h[0][1], club: by[h[1]].name, short: by[h[1]].short, clubId: h[1], goals: S[id][0], assists: S[id][1], isUser: id === 'user' }; }).filter(Boolean).sort((a, b) => b.goals - a.goals || b.assists - a.assists).slice(0, n || 20); }
/* Conquistas: metas da carreira inteira em quatro níveis. C.conq guarda o nível já pago; carreira antiga entra com o que
 * já fez marcado, sem prêmio retroativo (migrate). [id, nome, o que conta, metas, valor atual] */
const NIVEL = ['Bronze', 'Prata', 'Ouro', 'Lenda'], CONQ_XP = [30, 60, 110, 200];
const CONQ = [
  ['gols', 'Faro de gol', 'gols marcados', [1, 25, 100, 300], t => t.goals],
  ['assist', 'Garçom', 'assistências', [1, 15, 60, 180], t => t.assists],
  ['jogos', 'Rodagem', 'jogos disputados', [10, 50, 150, 400], t => t.games],
  ['titular', 'Dono da posição', 'jogos como titular', [5, 30, 100, 300], t => t.starts],
  ['craque', 'Craque do jogo', 'vezes o melhor em campo', [1, 10, 40, 120], t => t.motm],
  ['hat', 'Bola para casa', 'jogos com três gols ou mais', [1, 3, 10, 25], (t, C) => C.awards.filter(a => a.title === 'Hat-trick').length],
  ['desarme', 'Ladrão de bola', 'desarmes', [10, 75, 250, 700], (t, C) => C.stats.reduce((n, s) => n + (s.tackles || 0), 0)],
  ['passe', 'Maestro', 'passes certos', [100, 800, 3000, 9000], (t, C) => C.stats.reduce((n, s) => n + (s.passOk || 0), 0)],
  ['titulo', 'Mão na taça', 'títulos', [1, 3, 6, 10], t => t.titles],
  ['selecao', 'Camisa da seleção', 'jogos pela seleção', [1, 10, 40, 100], t => t.caps],
  ['geral', 'Evolução', 'de nota geral', [65, 74, 82, 90], (t, C) => C.user.ovr],
  ['torcida', 'Ídolo', 'de carinho da torcida', [60, 75, 88, 96], (t, C) => Math.floor(C.rel.fans)]
];
/* História: capítulos da carreira, em ordem. Cada um dá XP uma vez; alguns liberam uma chuteira exclusiva (índice em BOOTS). C.cap = ids já pagos. */
const CAPS = [
  ['estreia', 'A estreia', 'Entre em campo pela primeira vez', 40, 0, (t) => [t.games, 1]],
  ['gol', 'O primeiro brilho', 'Participe de um gol, ou termine sem sofrer se você defende', 50, 0, (t, C) => [t.goals + t.assists + soma(C, 'cleanSheets'), 1]],
  ['vaga', 'A vaga é minha', 'Comece cinco jogos como titular', 70, 12, t => [t.starts, 5]],
  ['nome', 'Um nome na boca do povo', 'Seja o craque do jogo três vezes', 80, 0, t => [t.motm, 3]],
  ['elite', 'Entre os grandes', 'Jogue por um clube da primeira divisão', 90, 0, (t, C) => [C.stats.some(s => (s.division === 'A' || EUR.includes(s.division) && s.division.length < 4) && s.games > 0) ? 1 : 0, 1]],
  ['noite', 'Noite continental', 'Dispute Libertadores, Sul-Americana ou Liga dos Campeões', 110, 13, (t, C) => [C.contG || 0, 1]],
  ['taca', 'A primeira taça', 'Seja campeão', 130, 14, t => [t.titles, 1]],
  ['amarela', 'A camisa amarela', 'Jogue pela seleção principal', 150, 0, t => [t.caps, 1]],
  ['lenda', 'Lenda', 'Chegue a 88 de geral com três títulos', 250, 15, (t, C) => [Math.min(C.user.ovr / 88, t.titles / 3) * 100 | 0, 100]]
];
function chapters(C) { const t = careerTotals(C), pg = C.cap || []; let livre = true; return CAPS.map(c => { const [v, n] = c[5](t, C), done = pg.includes(c[0]), now = !done && livre; if (now) livre = false; return { id: c[0], name: c[1], text: c[2], xp: c[3], boots: c[4] || null, value: Math.min(+v || 0, n), target: n, done, now }; }); }
function checkChapters(C, quieto) { const t = careerTotals(C), out = []; C.cap = C.cap || []; for (const c of CAPS) { const [v, n] = c[5](t, C); if (C.cap.includes(c[0]) || !(v >= n)) continue; C.cap.push(c[0]); if (!quieto) out.push({ name: c[1], xp: c[3], boots: c[4] || null }); } return out; }
const bootsLocked = C => C.adm && C.adm.chut ? [] : CAPS.filter(c => c[4] && !(C.cap || []).includes(c[0])).map(c => c[4]);
function achievements(C) {
  const t = careerTotals(C);
  return CONQ.map(q => { const v = +q[4](t, C) || 0, n = Math.max((C.conq || {})[q[0]] || 0, q[3].filter(m => v >= m).length); return { id: q[0], name: q[1], what: q[2], value: v, tier: n, tierName: n ? NIVEL[n - 1] : '', next: q[3][n] || null, xp: CONQ_XP[n] || 0 }; });
}
function ganhaXp(C, g) { const out = {}; evolui(C, g, out); return out; }
/* Desafios: três por ciclo de quatro rodadas (C.des), medidos pela diferença dos totais da carreira. Dois saem da posição, um é de treino ou presença.
 * challenges(C) -> {left, list:[{k,text,value,target,xp,money,done,paid}], bonus:{done,paid}} ; claimChallenge(C,k) paga; k 'bonus' paga bonus.xp */
const soma = (C, k) => C.stats.reduce((n, s) => n + (s[k] || 0), 0);
const DESAF = {
  gol: [n => n > 1 ? `Marcar ${n} gols` : 'Marcar um gol', C => soma(C, 'goals')],
  part: [n => `Participar de ${n} gols`, C => soma(C, 'goals') + soma(C, 'assists')],
  assist: [n => n > 1 ? `Dar ${n} assistências` : 'Dar uma assistência', C => soma(C, 'assists')],
  desarme: [n => `Fazer ${n} desarmes`, C => soma(C, 'tackles')],
  passe: [n => `Acertar ${n} passes`, C => soma(C, 'passOk')],
  jogos: [n => `Jogar ${n} partidas`, C => soma(C, 'games')],
  treino: [n => `Fazer ${n} treinos`, C => (C.dn || {}).treino || 0]
};
function novoCiclo(C) {
  const p = C.user.pos, r = h01('des' + C.season + C.week + C.user.name), atk = ['ST', 'LW', 'RW', 'CAM'].includes(p), def = ['CB', 'LB', 'RB', 'CDM'].includes(p);
  const jogo = atk ? [['gol', 2], ['part', 3], ['assist', 1], ['passe', 40]] : def ? [['desarme', 5], ['passe', 50], ['part', 1]] : p === 'GK' ? [['passe', 40], ['jogos', 4]] : [['part', 2], ['passe', 50], ['desarme', 4], ['assist', 1]];
  const i = Math.floor(r * jogo.length), extra = [['treino', 4], ['jogos', 3]][h01('x' + r) < .5 ? 0 : 1], L = [jogo[i], jogo[(i + 1) % jogo.length], extra[0] === 'jogos' && p === 'GK' ? ['treino', 4] : extra], sal = C.user.salary || 0;
  C.des = { w: C.week, s: C.season, list: L.map(([k, n], j) => ({ k, n, base: DESAF[k][1](C), xp: j < 2 ? 30 : 20, money: Math.round(sal * (j < 2 ? .15 : .1) / 100) * 100, paid: false })), bonus: false };
}
function challenges(C) {
  if (!C.des || C.des.s !== C.season || C.week - C.des.w >= 4 || C.week < C.des.w) novoCiclo(C);
  const list = C.des.list.map(d => { const v = clamp(DESAF[d.k][1](C) - d.base, 0, d.n); return { k: d.k, text: DESAF[d.k][0](d.n), value: v, target: d.n, xp: d.xp, money: d.money, done: v >= d.n, paid: d.paid }; });
  return { left: 4 - (C.week - C.des.w), list, bonus: { done: list.every(x => x.done), paid: C.des.bonus, xp: xpPor(C.user) } };
}
function claimChallenge(C, k) {
  const v = challenges(C);
  if (k === 'bonus') { if (!v.bonus.done || v.bonus.paid) return { ok: false }; C.des.bonus = true; const g = xpPor(C.user); return { ok: true, xp: g, gains: ganhaXp(C, g) }; }
  const x = v.list.find(q => q.k === k); if (!x || !x.done || x.paid) return { ok: false };
  C.des.list.find(q => q.k === k).paid = true; C.user.money += x.money; return { ok: true, xp: x.xp, money: x.money, gains: ganhaXp(C, x.xp) };
}
function checkAchievements(C, quieto) { // devolve as que subiram de nível agora
  const old = C.conq || {}, out = [], now = {}; for (const a of achievements(C)) { now[a.id] = a.tier; for (let n = old[a.id] || 0; n < a.tier; n++) out.push({ id: a.id, name: a.name, tier: NIVEL[n], xp: CONQ_XP[n] }); }
  C.conq = now; return quieto ? [] : out;
}
function careerTotals(C) { const o = { games: 0, starts: 0, minutes: 0, goals: 0, assists: 0, motm: 0, yellow: 0, red: 0, ratingSum: 0 }; C.stats.forEach(s => { for (const k in o) o[k] += s[k] || 0; }); o.avg = o.games ? Math.round(o.ratingSum / o.games * 100) / 100 : 0; o.titles = C.awards.filter(a => a.title === 'Campeão').length; o.caps = C.user.caps; o.capGoals = C.user.capGoals; return o; }
function topAssists(C, k, n) { return topScorers(C, k, 1e4).filter(x => x.assists).sort((a, b) => b.assists - a.assists || b.goals - a.goals).slice(0, n || 20); }
/* Seleção da última rodada: 4-3-3 com as maiores notas. A nota do usuário é a do jogo; a dos outros sai de gols, passes, placar e defesa sem sofrer gol. */
function selecaoRodada(C, k) {
  const R = C.rod && C.rod[k], cp = C.comps[k]; if (!R || !cp) return null; const L = [];
  for (const r of cp.rounds) if (r.d === R.d) for (const g of r.g) if (g[2] != null) for (const t of [0, 1]) {
    const gf = g[2 + t], ga = g[3 - t], x = xiOf(C, g[t]); for (const p of x.rows) { const q = R.s[p[0]] || [0, 0], ps = posOf(p), def = ['GK', 'CB', 'LB', 'RB', 'CDM'].includes(ps); L.push({ id: p[0], name: p[1], pos: ps, clubId: g[t], goals: q[0], assists: q[1], nota: 6.2 + clamp(gf - ga, -3, 3) * .22 + q[0] * 1.05 + q[1] * .6 + (def ? (ga ? -.18 * ga : .7) : 0) + (p[5] - x.avg) * .03 + h01('rd' + R.d + p[0]) * .9 }); }
    if (R.u && g[t] === C.clubId) { const q = R.s.user || [0, 0]; L.push({ id: 'user', isUser: true, name: C.user.name, pos: C.user.pos, clubId: g[t], goals: q[0], assists: q[1], nota: R.u }); }
  }
  if (L.length < 22) return null; L.forEach(o => { o.nota = r1(clamp(o.nota, 4, 10)); }); L.sort((a, b) => b.nota - a.nota); const usa = new Set();
  const pega = (ps, n) => { const o = L.filter(x => ps.includes(x.pos) && !usa.has(x.id)).slice(0, n); o.forEach(x => usa.add(x.id)); return o; };
  const gol = pega(['GK'], 1), zag = pega(['CB'], 2), le = pega(['LB'], 1), ld = pega(['RB'], 1), meio = pega(['CDM', 'CM', 'CAM', 'LM', 'RM'], 3), atq = pega(['ST', 'LW', 'RW'], 3), out = [gol, le.concat(zag, ld), meio, atq];
  return { data: R.d, linhas: out, craque: out.flat().sort((a, b) => b.nota - a.nota)[0] };
}
/* Mudança de posição: uma por temporada, para onde o jogador já rende bem, com o aval do técnico. */
function posicoes(C) { const u = C.user; return u.pos === 'GK' ? [] : POSITIONS.filter(p => p !== 'GK' && p !== u.pos && (FIT[p][u.pos] || 0) >= .9).map(p => ({ pos: p, ovr: overall(p, u.attrs) })).sort((a, b) => b.ovr - a.ovr); }
function negocia(C, id, p) { use(C); const o = C.offers.find(x => x.id === id); return o && Ag() ? (p ? Ag().negocia(C, o, p, rand) : Ag().mesa(C, o, rand)) : { ok: false, msg: 'Proposta não encontrada.' }; }
/* você chama o clube para conversar: uma vez por temporada */
function pedeRenovar(C) {
  use(C); const t = seasonTotals(C), n = s => ({ ok: false, msg: s }); if (C.loan) return n('Você está emprestado: isso se resolve com o clube de origem.'); if (C.wantOut) return n('Você pediu para sair. O clube não quer conversa agora.');
  const ja = C.offers.find(o => o.type === 'renovacao'); if (ja) return { ok: true, id: ja.id, msg: 'O clube já tem uma oferta para você.' }; if (C.renAsk === C.season || C.renewed) return n('Vocês já conversaram nesta temporada.'); if (t.games < 8) return n('Jogue pelo menos 8 partidas na temporada antes de pedir.');
  C.renAsk = C.season; if (C.rel.coach < 42 || t.avg < 6.4) return n('A diretoria ouviu e disse que ainda não é a hora.');
  const o = mkOffer(C, C.clubId, 'renovacao'); o.salary = round2sig(Math.max(C.user.salary * 1.02, o.salary)); o.years = Math.max(o.years, Math.min(5, C.contract.until - C.season + 1)); o.expires = iso(dn(C.date) + 21); o.text = `O ${o.name} topou rever o seu contrato.`; C.offers.push(o); return { ok: true, id: o.id, msg: 'O clube aceitou conversar.' };
}
function mudaPos(C, p) { const u = C.user; if (!posicoes(C).some(x => x.pos === p)) return { ok: false, msg: 'Essa posição não combina com o seu jogo.' }; if (C.posT === C.season) return { ok: false, msg: 'Você já mudou de posição nesta temporada.' }; if (C.rel.coach < 40) return { ok: false, msg: 'O técnico não topa agora. Melhore a relação com ele.' }; use(C); C.posT = C.season; u.pos = p; u.condition = clamp(u.condition - 15, 10, 100); refreshUser(C); dirty(C); addNews(C, 'clube', `${u.name} muda de posição`, `Agora joga como ${POS_LABEL[p].toLowerCase()}.`); return { ok: true, msg: `Você agora é ${POS_LABEL[p].toLowerCase()}.` }; }
const news = C => C.news.slice(); const awards = C => C.awards.slice().reverse();
/* Nomes das taças que o clube (e a seleção) disputa nesta temporada, para a estante. */
const tacas = C => [C.clubs[C.clubId].div, 'EST'].concat(MATA, CONT, 'CDM').filter(k => C.comps[k] && (k === C.clubs[C.clubId].div || k === 'CDM' || C.comps[k].rounds.some(r => r.g.some(g => g[0] === C.clubId || g[1] === C.clubId)))).map(k => k === 'UF' || k === 'EST' ? C.comps[k].name : DIV_NAME[k] || C.comps[k].name);
function leagues() { const d = DB(); return DIVS.map(x => ({ id: x, name: DIV_NAME[x], clubs: d.div[x].length, real: d.div[x].filter(c => c.realSquad).length })); }

/* ---------- Início ---------- */
const START = { A: 63, B: 60, C: 58, D: 55, ING: 70, ING2: 64, ESP: 69, ESP2: 62, ITA: 69, GER: 69, FRA: 67, POR: 64, ITA2: 61, GER2: 61, FRA2: 60, POR2: 58, NED: 64, NED2: 57, ARG: 62, ARG2: 56 };
function startOffers(o) {
  o = o || {}; const d = TODAS.includes(o.division) && DB().div[o.division].length ? o.division : 'D', pos = POSITIONS.includes(o.pos) ? o.pos : 'ST', L = DB().div[d].slice().sort((a, b) => b.rep - a.rep), sv = cur; cur = { rng: hash(d + pos), uid: 1 };
  const n = L.length, want = o.want || [.12, .35, .55, .72, .88], seen = new Set(), out = [];
  for (const w of want) { let i = Math.min(n - 1, Math.round(w * n) + ri(-1, 1)); i = Math.max(0, i); while (seen.has(i)) i = (i + 1) % n; seen.add(i); const k = L[i], rows = (k.players || []).filter(p => p.ovr > 0).slice().sort((a, b) => b.ovr - a.ovr).slice(0, 11), lv = rows.length > 8 ? rows.reduce((a, b) => a + b.ovr, 0) / rows.length : lvFromRep(k.rep, d);
    const rv = (k.players || []).filter(p => FIT[pos][p.pos] >= .96).sort((a, b) => (b.ovr || 0) - (a.ovr || 0)).slice(0, 3), role = START[d] - lv > -6 ? 'rodizio' : 'promessa', used = new Set((k.players || []).map(p => p.num));
    out.push({ id: k.id, clubId: k.id, name: k.name, short: k.short, city: k.city, uf: k.uf, division: d, divisionName: DIV_NAME[d], rep: k.rep, level: Math.round(lv), stadium: k.stadium, capacity: k.capacity, coach: k.coach || coachName({ clubs: { [k.id]: {} } }, k.id), kit: k.kits[0], role, roleText: ROLE_TXT[role], salary: round2sig(salaryFor(START[d], d)), years: 3, num: freeNum(used, pos), rivals: rv.map(p => ({ name: p.name, pos: p.pos, ovr: p.ovr })),
      text: lv - START[d] > 12 ? 'Clube grande: vai ser difícil conquistar espaço no começo.' : lv - START[d] > 7 ? 'Concorrência forte, mas dá para brigar por minutos.' : 'Bom lugar para ganhar minutos cedo.' }); }
  cur = sv; return out;
}
/* Nota da peneira (0 a 10) -> divisão e clube que chamam o garoto. O jogador não escolhe. */
function avalia(o) {
  const n = clamp(+o.nota || 0, 0, 10), F = o.liga === 'BR' || !o.liga ? [['D', 0, 4.6], ['C', 4.6, 6.6], ['B', 6.6, 8.5], ['A', 8.5, 10]] : temSegunda(o.liga) ? [[o.liga + '2', 0, 7.2], [o.liga, 7.2, 10]] : [[o.liga, 0, 10]], L = F.filter(f => DB().div[f[0]] && DB().div[f[0]].length), f = L.find(x => n < x[2]) || L[L.length - 1];
  const q = clamp((n - f[1]) / (f[2] - f[1]), 0, 1), r = startOffers({ division: f[0], pos: o.pos, want: [clamp(.93 - q * .8 + ((hash(String(o.nome)) % 100) / 100 - .5) * .14, .02, .97)] })[0]; return Object.assign({ nota: n }, r);
}
function newCareer(o) {
  o = o || {}; const db = DB(); let d = TODAS.includes(o.division) && db.div[o.division].length ? o.division : 'D'; const pos = POSITIONS.includes(o.pos) ? o.pos : 'ST'; let cid = o.clubId && db.by[o.clubId] ? o.clubId : null; if (cid && !TODAS.some(x => db.div[x].some(c => c.id === cid && (d = x)))) cid = null; if (!cid) cid = startOffers({ division: d, pos })[3].clubId;
  const C = { v: V, rng: o.seed != null ? o.seed | 0 : (Date.now() ^ Math.floor(Math.random() * 2e9)) | 0, uid: 1, country: o.country || 'BRA', eu: 1, el26: 1, season: db.season, week: 1, date: db.season + '-01-06', clubId: cid, clubs: {}, sq: {}, comps: {}, sc: {}, settings: Object.assign({ matchMinutes: 6, difficulty: 2, camera: null, quality: 'media', sound: true, side: 'direita' }, o.settings),
    rel: { coach: 45, fans: 45, mates: 45 }, role: null, loan: null, wantOut: null, buzz: 0, offers: [], talks: [], talkCd: {}, news: [], awards: [], stats: [], past: [], sobj: [], out: {}, last: [], apps: 0, benchRun: 0, startRun: 0, plan: 'equilibrado', trainingLeft: 2, trainWeek: 0, numAsk: [], lastPlayed: null };
  use(C); for (const x of DIVS) for (const k of db.div[x]) { C.clubs[k.id] = { div: x, rep: k.rep, lv: 0, f: null, coach: null }; C.sq[k.id] = initRows(C, k); C.clubs[k.id].lv = r1(xiOf(C, k.id).avg); }
  abreEuropa(C);
  const sov = clamp(START[d] + Math.round((C.clubs[cid].lv - DIV_LEVEL[d]) * .2) + (o.nota != null ? Math.round((clamp(o.nota, 0, 10) - 5) * .5) : 0), 53, 72), name = String(o.name || 'Novato').trim().slice(0, 24) || 'Novato', at = attrsFor('user' + name, pos, sov);
  C.user = { id: 'user', name, pos, foot: o.foot === 'L' ? 'L' : 'R', height: clamp(+o.height || HGT[pos], 155, 205), app: Object.assign({ skin: 2, hair: 1, hairColor: 0, beard: 0, boots: 0, sleeves: 'curta' }, o.app), nat: o.nat || 'BRA', num: 0, ovr: sov, pot: ri(83, 90), attrs: at, prog: {}, age: 17, value: 0, salary: salaryFor(sov, d), money: 5000, energy: 100, form: 0, condition: 55, points: 0, xp: 0, injury: null, yellows: 0, suspended: 0, caps: 0, capGoals: 0 };
  if (db.season === 2027) { C.v27 = 1; C.cont = JSON.parse(JSON.stringify(window.VIRADA27.cont)); C.livre = livresReais(); C.sup = { SBR: ['flamengo', 'palmeiras'], REC: ['palmeiras', 'e-bocajuniors'] }; }
  C.user.num = freeNum(new Set(C.sq[cid].map(p => p[2])), pos); C.contract = { clubId: cid, until: C.season + 2, salary: C.user.salary }; refreshUser(C); C.seasonOvr = C.user.ovr; newStatRow(C); buildSeason(C); setSeasonObjectives(C);
  addNews(C, 'clube', `${name} assina com o ${db.by[cid].name}`, `O ${POS_LABEL[pos].toLowerCase()} de 17 anos é a aposta da base para ${C.season}.`); if (C.livre) addNews(C, 'mercado', 'Contratos terminam e craques ficam livres', `${db.livres.slice(0, 6).map(p => `${p.name} (ex-${p.de})`).join(', ')} e outros ${db.livres.length - 6} jogadores começam o ano sem clube.`); return C;
}
function poeReais(C) { // carreira começada antes dos elencos reais da Europa: troca os inventados e abre as segundas divisões na próxima temporada
  C.eu = 1; use(C); for (const d of EUR) for (const k of DB().div[d]) { const c = C.clubs[k.id]; if (!c) continue; C.sq[k.id] = initRows(C, k); batiza(C, k.id); c.f = null; c.lv = r1(xiOf(C, k.id).avg); if (k.id === C.clubId) { const L = C.sq[k.id], x = L.find(p => p[2] === C.user.num); if (x) { x[2] = 0; x[2] = freeNum(new Set(L.map(p => p[2]).concat(C.user.num)), posOf(x)); } C.out = {}; } }
  dirty(C); if (C.season % 4 === 2 && !C.comps.CDM && C.date < C.season + '-06-10') buildCDM(C, C.season);
}
/* Carreira começada antes das ligas novas: os clubes e o campeonato entram na temporada em curso, com as rodadas que já passaram simuladas. */
function abreLigas(C) {
  const novas = EUR.filter(d => C.comps.A && !C.comps[d] && (DB().div[d] || []).length > 3 && !divIds(C, d).length); if (!novas.length) return; use(C);
  for (const d of novas) {
    for (const k of DB().div[d]) poeEuropa(C, k, d);
    const cp = C.comps[d] = { stage: 'liga', rounds: [], groups: null, done: false, up: [], down: [], champ: null }, L = shuffle(divIds(C, d)); C.sc[d] = {};
    addLeague(cp, C.season, [L], d !== 'ARG', 'liga', leagueDates(C.season, '01-25', d.length > 3 ? '11-08' : '11-29', jogosLiga(d, L.length), 6));
    for (const r of cp.rounds) if (r.d <= C.date) r.g.forEach((g, j) => quickGame(C, d, r, j));
  }
  for (const k of CONT) C.sc[k] = C.sc[k] || {}; dirty(C);
}
function migrate(C) { if (!C || typeof C !== 'object' || C.v !== V || !C.user || !C.comps || !C.clubs) return null; for (const id in C.clubs) if (!DB().by[id]) return null; if (!C.eu) poeReais(C); abreLigas(C); if (C.clubs[C.clubId] && EUR.includes(C.clubs[C.clubId].div) && (C.sobj || []).some(o => /^Passar da fase de grupos/.test(o.text))) setSeasonObjectives(C); if (!C.conq) checkAchievements(C, true); if (!C.cap) checkChapters(C, true); C.settings = C.settings || {}; ['talks', 'offers', 'news', 'awards', 'past', 'numAsk', 'last'].forEach(k => { C[k] = C[k] || []; }); C.out = C.out || {}; C.talkCd = C.talkCd || {}; return C; }
/* Carreira começada com elencos de 2025: troca os jogadores dos clubes de fora pelos atuais. Ligas, tabela, jogador e, no modo treinador, o próprio clube ficam como estão. */
function novosElencos(C) {
  use(C); const ch = r => r[1] + '|' + r[8], meu = C.tec ? C.clubId : null, D = DB(), alvo = EUR.flatMap(d => D.div[d] || []).concat(D.extUE || []).filter(k => C.clubs[k.id] && C.sq[k.id] && k.id !== meu), tr = new Set(alvo.map(k => k.id));
  const ids = new Map(), presos = new Set(), atuais = new Set(); let n = 0, mud = 0;
  for (const id in C.sq) if (!id.startsWith('n-')) for (const r of C.sq[id]) { const euro = tr.has(id) || (D.by[id] && D.by[id].pais && id !== meu); if (euro) { if (!r[11] && !ids.has(ch(r))) ids.set(ch(r), [r[0], id]); } else presos.add(ch(r)); }
  if (C.tec) for (const r of ((C.tec.empr || []).map(x => x.r)).concat((C.tec.base && C.tec.base.sub) || [])) if (r) presos.add(ch(r)); // emprestados e base continuam do treinador
  for (const k of alvo) {
    const L = initRows(C, k).filter(r => r[11] || !presos.has(ch(r)));
    for (const r of L) { if (r[11]) continue; const v = ids.get(ch(r)); atuais.add(ch(r)); if (v) { if (v[1] !== k.id) mud++; r[0] = v[0]; ids.delete(ch(r)); } else { r[0] = 'el' + (C.uid++); mud++; } n++; }
    C.sq[k.id] = fillSquad(C, L, k.id, k.rep * .25 + 52); batiza(C, k.id);
    if (k.id === C.clubId) { const x = L.find(p => p[2] === C.user.num); if (x) { x[2] = 0; x[2] = freeNum(new Set(L.map(p => p[2]).concat(C.user.num)), posOf(x)); } }
  }
  for (const id in C.sq) { const k = D.by[id]; if (!k || !k.pais || tr.has(id) || id === meu || k.id.startsWith('n-')) continue; const L = C.sq[id].filter(r => r[11] || !atuais.has(ch(r))); if (L.length !== C.sq[id].length) { C.sq[id] = fillSquad(C, L, id, C.clubs[id].lv || 60); batiza(C, id); } }
  dirty(C); for (const id in C.sq) if (C.clubs[id] && (tr.has(id) || (D.by[id] && D.by[id].pais))) C.clubs[id].lv = r1(xiOf(C, id).avg);
  const ix = pIndex(C); for (const id in C.out) if (id !== 'user' && !ix.has(id)) delete C.out[id];
  C.el26 = 1; refreshUser(C); return { ok: true, jogadores: n, mudancas: mud };
}
function setAppearance(C, app) { Object.assign(C.user.app, app); return { ok: true, msg: 'Aparência atualizada.' }; }
function setSettings(C, s) { Object.assign(C.settings, s); return C.settings; }
function setName(C, n) { n = String(n || '').trim().slice(0, 24); if (n.length < 2) return { ok: false, msg: 'Nome muito curto.' }; C.user.name = n; return { ok: true, msg: 'Nome atualizado.' }; }

nomeia();
return { negocia, pedeRenovar, MATA, COPAS, SUPERS, topAssists, selecaoRodada, posicoes, mudaPos, livresReais: C => C.livre || [], novosElencos, selFixture, natId, novaCopa, andaCopa, elencoSel: id => DB().by[id].players, selecoes: () => DB().sel.map(k => ({ id: k.id, pais: k.pais, name: k.name, rep: k.rep, cont: k.cont, kit: k.kits[0] })), elenco: id => (DB().by[id].players || []).filter(p => !p.fictional), timesDe: d => (d === 'SEL' ? DB().sel : DB().div[d] || []).map(k => ({ id: k.id, name: k.name })),
  ficha: (id, n) => { const L = DB().by[id].players, i = L.findIndex(p => p.name === n), p = L[i]; return refOf(null, [id + ':' + i, p.name, p.num || PREF_NUM[POSITIONS.includes(p.pos) ? p.pos : 'CM'][0], Math.max(0, POSITIONS.indexOf(p.pos)), p.age || 25, p.ovr || 60, p.ovr || 60, p.foot === 'L' ? 1 : 0, p.height || HGT[p.pos] || 180, p.skin >= 0 ? p.skin : hash(id + i) % 6, p.nat || 0, 0]); },
  valor: (o, a) => valueOf(o, a, 50, 6.6), windowInfoDe: windowInfo, encaixe: (sl, pos) => (FIT[sl] || {})[pos] || .3, formas: forms, tecTime: (C, id) => { const x = xiOf(C, id); return { avg: x.avg, slots: x.slots, rows: x.rows, refs: x.rows.map(p => refOf(C, p)) }; }, tecMuda: (C, id) => { use(C); moveUser(C, id); C.contract = { clubId: id, until: 2999, salary: 0 }; dirty(C); }, sujou: C => dirty(C), refDe: refOf,
  editou: (C, n, o) => { for (const id in C.sq) for (const r of C.sq[id]) if (r[1] === n) { r[5] = o; r[6] = Math.max(r[6], o); } dirty(C); }, natNome: c => (DB().by['n-' + String(c).toLowerCase()] || {}).name || '', chapters, bootsLocked, challenges, claimChallenge, clubsIn: d => (DB().div[d] || []).map(c => ({ id: c.id, name: c.name })), clubDiv: id => TODAS.find(d => DB().div[d].some(c => c.id === id)) || null, achievements, V, ATTRS, ATTR_LABEL, POSITIONS, POS_LABEL, DIV_NAME, newCareer, startOffers, avalia, xpPor, pesoEvo, evolui, migrate, leagues, clubById, squad, table, groups, knockouts, fixtures, nextFixture, roundGames, topScorers, selection, matchSpec, applyResult, simulateMatch,
  trainingPlans, setTraining, drills, train, attrCost, spendPoint, offers, acceptOffer, rejectOffer, requestTransfer, availableNumbers, numberList, requestNumber, talk, pendingTalks, news, objectives, awards, tacas, careerTotals, seasonSummary, windowInfo, formArrow, relLabels, potentialLabel, shop, buy, setAppearance, setSettings, setName, userTrust,
  /* usados só pelo Menu ADM (js/adm.js) */
  geraJog: (C, id, pos, ovr, age, num, pais) => { use(C); const p = genPlayer(id, pos, ovr, age, num); if (pais && pais !== 'BRA') { p[1] = nomeDe(pais); p[10] = pais; } return p; }, nomeNovo: (C, pais) => { use(C); return nomeDe(pais); }, atributosDe: attrsFor, numeroLivre: freeNum, paisDe: id => (DB().by[id] || {}).pais || 'BRA', salarioDe: salaryFor, paises: () => DB().sel.map(k => [k.pais, k.name]), DIVISOES: TODAS, tecnicoDe: coachName, zona: zoneOf,
  visual, admAtualiza: C => { use(C); refreshUser(C); }, admVai: (C, id) => { use(C); C.loan = null; C.selj = null; C.contract = { clubId: id, until: C.season + 3, salary: C.user.salary }; moveUser(C, id); C.offers = []; C.wantOut = null; C.role = 'titular'; return advance(C); },
  admConvoca: (C, sub) => { use(C); C.selj = { n: 2, sub: !!sub, d: C.date, k: ri(1, 1e6) }; if (selFixture(C)) return true; C.selj = null; return false; }, admPropostas: C => { use(C); const n = C.offers.length; genOffers(C, 3, 'transferencia'); return C.offers.length - n; },
  money, _reset() { DBC = null; ENG = null; } };
})();
if (typeof window !== 'undefined') window.Career = Career;
if (typeof module !== 'undefined' && module.exports) module.exports = Career;
