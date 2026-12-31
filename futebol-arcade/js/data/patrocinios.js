/* Patrocínios do jogo. TODAS as marcas são fictícias. Para trocar uma marca, mude só este arquivo:
 * placas do campo, painéis de entrevista, cenas, camisas e nomes de copa leem daqui.
 * [nome, slogan, cor do fundo, cor da letra, nome curto para a camisa] */
window.PATROCINIOS = {
  marcas: [
    ['ZUMBRA', 'ENERGÉTICO', '#101014', '#d7ff1e', 'ZUMBRA'], ['BANCO LUMIVO', 'a sua conta em campo', '#4b1fa8', '#ffffff', 'LUMIVO'],
    ['TINTAS COLORÊ', '', '#f4f4f2', '#e0352b', 'COLORÊ'], ['VOAVIA', 'LINHAS AÉREAS', '#0b3f8f', '#ffd23c', 'VOAVIA'],
    ['PNEUS RODAGÁS', '', '#f2b705', '#161616', 'RODAGÁS'], ['MERCADO PITANGUÁ', 'tem de tudo', '#0c7a43', '#ffffff', 'PITANGUÁ'],
    ['FIBRALUX', 'INTERNET', '#0a0f2c', '#38d6ff', 'FIBRALUX'], ['CAFÉ BRAVILHO', 'torrado no capricho', '#4a2412', '#ffe2b0', 'BRAVILHO'],
  ],
  painel: [0, 1, 3, 6, 7, 5],                 // marcas dos painéis de entrevista e premiação
  camisa: {},                                 // patrocínio fixo de um clube: { idDoClube: índice da marca }. Sem isso, sorteia um para sempre
};
