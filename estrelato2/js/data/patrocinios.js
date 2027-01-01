/* Patrocínios do jogo. TODAS as marcas são fictícias. Para trocar uma marca, mude só este arquivo.
 * Placas do campo, painéis de entrevista e cenas de premiação leem daqui.
 * [nome, slogan, cor do fundo, cor da letra, nome curto para os painéis] */
window.PATROCINIOS = {
  marcas: [
    ['ZUMBRA', 'ENERGÉTICO', '#101014', '#d7ff1e', 'ZUMBRA'], ['BANCO LUMIVO', 'a sua conta em campo', '#4b1fa8', '#ffffff', 'LUMIVO'],
    ['TINTAS COLORÊ', '', '#f4f4f2', '#e0352b', 'COLORÊ'], ['VOAVIA', 'LINHAS AÉREAS', '#0b3f8f', '#ffd23c', 'VOAVIA'],
    ['PNEUS RODAGÁS', '', '#f2b705', '#161616', 'RODAGÁS'], ['MERCADO PITANGUÁ', 'tem de tudo', '#0c7a43', '#ffffff', 'PITANGUÁ'],
    ['FIBRALUX', 'INTERNET', '#0a0f2c', '#38d6ff', 'FIBRALUX'], ['CAFÉ BRAVILHO', 'torrado no capricho', '#4a2412', '#ffe2b0', 'BRAVILHO'],
    ['GUARANÁ TUPÃ', '', '#0a5a34', '#ffd23c', 'TUPÃ'], ['SEGUROS ÂNCORA', '', '#12324f', '#f6ead0', 'ÂNCORA'],
    ['MOTOS CARCARÁ', '', '#b3201c', '#ffffff', 'CARCARÁ'], ['CIMENTO JEQUITI', '', '#8a8377', '#17120e', 'JEQUITI'],
    ['LEITE SERRANO', '', '#f6f3e6', '#1f5fb8', 'SERRANO'], ['TELEFONIA ALÔA', '', '#e4007c', '#ffffff', 'ALÔA'],
    ['FARMÁCIAS BEMVIVA', '', '#00857a', '#ffffff', 'BEMVIVA'], ['BISCOITOS XODÓ', '', '#ef7a1f', '#fff6dc', 'XODÓ'],
    ['CHUTEIRAS RAIANA', '', '#17120e', '#ff7a3c', 'RAIANA'], ['POSTO ESTRADÃO', '', '#1f7a3a', '#ffe24a', 'ESTRADÃO'],
    ['CALÇADOS PINOTE', '', '#5b2a86', '#ffd1f0', 'PINOTE'], ['ÁGUA NASCENTE', '', '#bfe6f5', '#0b4a7a', 'NASCENTE'],
    ['CONSTRUTORA TAIPA', '', '#a5522a', '#ffefd6', 'TAIPA'], ['SORVETES GAROA', '', '#f7b6c8', '#7a1f3d', 'GAROA'],
    ['RÁDIO SERTANIA', '', '#d8a21b', '#2a1608', 'SERTANIA'], ['FRIGORÍFICO PAMPA', '', '#6b1420', '#ffe9c9', 'PAMPA'],
  ],
  painel: [0, 1, 3, 6, 7, 5],
  /* Troca as seis marcas em uso. chaves: [clube, competição, lugar]. O clube traz duas, a competição duas, o lugar duas. */
  usa(chaves) {
    const P = window.PATROCINIOS, n = P.marcas.length, L = [], h = s => { let x = 2166136261; for (const c of String(s || 'x')) x = Math.imul(x ^ c.charCodeAt(0), 16777619) >>> 0; return x; };
    for (const [i, c] of [0, 1, 2].map(i => [i, chaves[i]])) { let k = h(i + '|' + (c || '')); for (let q = 0; q < 2; q++) { while (L.includes(k % n)) k++; L.push(k % n); k = (k >>> 5) + 7 * q + 3; } }
    P.painel = [L[0], L[2], L[4], L[1], L[3], L[5]]; return P;
  }
};
