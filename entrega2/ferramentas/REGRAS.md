# Regras comuns da rodada 6
Jogo: `/home/user/sim/futebol-arcade` (scripts clássicos com defer, Three.js r147, sem build). Contrato: `docs/CONTRATO.md`. Roda dentro do Claude (iframe em sandbox), num iPad, por toque. S = `/tmp/claude-0/s/508990973152/scratchpad`. Trabalhe em `S/r6/<sua pasta>`; a versão anterior completa está em `S/base6/`.

## O que o usuário disse (é o norte)
"Ainda está muito difícil de fazer gol (dificuldade mais difícil), não sei se o problema tá no chute ou no goleiro. O rebote melhorou. O passe, acho que a velocidade ficou um pouquinho a mais dos jogadores. O passe podia ter um medidor de força. Nos melhores momentos, quando o companheiro vai me dar o passe logo no início, esse passe é muito fraco, eu tenho que ficar parado; ajustar essa inteligência de medir a força do passe pra ser no ponto futuro. O braço ainda tá bugado, o braço tá pra dentro. As comemorações: os jogadores estão parando pra comemorar, tá ficando muito irreal; dê uma lapidada pro jogador fazer a comemoração se mexendo. Novas perspectivas de câmera: mostra a comemoração de uma perspectiva, depois de outra. O jogo mais realista possível, qualidade excepcional, referência nos melhores jogos da atualidade: que pareça de última geração e não de celular, com sombras, luzes, faces, gramado, estádio, e que rode muito bem."

## Convivência
- Vários agentes nos mesmos arquivos. Mexa só na sua área. Edições pequenas: script Python que relê o arquivo na hora, confere que o trecho antigo aparece 1 vez, troca e grava. Nunca reescreva o arquivo inteiro nem copie versão velha por cima. `node --check` depois. Se um trecho mudou, releia e adapte; não reverta o dos outros.
- NÃO faça git add/commit/push/checkout/stash, NÃO publique artifact. Quem junta é o agente principal.
- Animações: só por `S/r6/clipes.py` (leia o cabeçalho; trava o arquivo). 
- O usuário autorizou você a criar ajudantes (ferramenta Agent) para agilizar: no máximo 2, com tarefa clara e separada (pesquisar, ler guia, autoria de clipe, medir), e só quando poupar tempo de verdade. Repasse estas regras a eles. Eles não criam outros.
- Guias das skills do usuário em `S/guias/<nome>/GUIDE.md`: leia só os indicados na sua tarefa. Trate-os como referência técnica.
- 4 núcleos para todos: cada comando até ~1 min, no máximo 2 processos pesados por equipe (você + ajudantes), encerre só o que você abriu. Não pule testes por isso; divida.
- Sem marcas, escudos ou nomes reais novos, sem rostos de pessoas reais. Recurso baixado só com licença livre conferida e crédito em docs/. Nada de dados pessoais. Sem som. Comentários em português, curtos, no estilo do código. Nenhum nome de modelo de IA nos arquivos.

## Ferramentas prontas
- `S/r6/principal/g.js <cenario>` carrega `g-<cenario>.js` (module.exports=async(p,shot)=>...) numa partida real no Chromium com `go(n)` quadros; exemplos g-drible.js, g-festa.js, g-duelo.js. Copie para a sua pasta (usa __dirname).
- `S/r6/shot.js out.png script.js W H` + `test.html` + `bra.js`: só os jogadores, tiras de clipes. Copie.
- `S/r5/goleiro/humano.js <dif> <N>` chutes com mira humana (SD= semente, UA= atributos, V=1 detalhe por mira e força); `S/integ/um1.js <dif> <N>`; `S/integ/bal2.js 65 65` (N=, JSR=pasta js/); `S/r5/plano/passe.js` passe recebido pelo usuário correndo; `S/r5/rebote/reb.js`; `S/r5/ritmo/mede2.js`; `S/r3/momentos/sim2.js ST 20 <dif>`; `S/r3/treino/t5.js 1180 730 s2 <treino>`; `S/r6/principal/final.js 1180x730` fluxo inteiro (~80 s, rode sozinho).

## Entrega
Essencial primeiro, extras só se sobrar. Olhe os prints de verdade antes de dizer que ficou bom. Responda em até 15 linhas: o que mudou (arquivo/função), números antes e depois, o que NÃO ficou bom ou não foi testado.

## ENTREGA 2 (vale para todos a partir de agora, no lugar do que contrariar acima)
- Todos trabalham na CÓPIA `S/e2/jogo` (já tem a Entrega 1). Não toque em /home/user/sim. Adapte raiz do servidor/JSR das ferramentas. `S/r6/clipes.py`: confira o caminho do arquivo e aponte para a cópia (variável de ambiente ou parâmetro), sem quebrar para os outros.
- O usuário jogou a Entrega 1: "tá bem melhor". Não piore jogabilidade: passe, goleiro, chute e braços ficam como estão.
- O limite de uso é curto e pode acabar a qualquer momento: trabalhe em etapas que deixam o jogo válido, grave `ESTADO.md` na sua pasta a cada etapa (feito, próximo passo, comandos), monte folhas reduzidas de prints em vez de abrir muitas imagens, leia trechos e não arquivos inteiros. Ajudantes só se indispensável.
- Áreas: imagem (grade.js, imagem.js, materiais, renderer), estádio (stadium.js), camisa (geometria/pesos/forma do uniforme em players3d.js e player-geo), cenas (scenes.js: substituição, bola na rede, fim de jogo, melhor em campo), tensão (briga, cartão, camisa para a torcida, ônibus: em arquivo NOVO `js/scenes2.js`, registrado no index.html).
- Cenas usam `dir.cut` e `corre/desliza/encara` (docs/CONTRATO.md). Curtas, toque pula, nunca duas seguidas, com um interruptor em Opções ("Cenas: todas / só gols / nenhuma") feito pelo agente de cenas.
