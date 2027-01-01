# Créditos — modelos 3D dos jogadores

Arquivos: `js/players3d.js`, `js/assets/player-geo.js`, `js/assets/player-tex.js`, `js/assets/player-anim.js`.

| Item | Origem | Licença |
|---|---|---|
| Malha do corpo, alvos de proporção/rosto, pesos, olho | MakeHuman — github.com/makehumancommunity/makehuman (`makehuman/data`) | CC0 1.0 (`LICENSE.ASSETS.md`) |
| Formas do rosto em `js/assets/player-face.js`: boca aberta, fala, sorriso, esforço, tristeza, piscar, interior da boca, dentes e língua | MakeHuman — alvos de expressão (`makehuman/data/targets/expression`) e malha base | CC0 1.0 (`LICENSE.ASSETS.md`) |
| Peles, cabelos (short01-04, ponytail01, long01), sobrancelhas, cílios, camiseta/calça/tênis que serviram de base ao uniforme | Assets de sistema do MakeHuman, copiados do espelho github.com/dmaugis/makehuman-py3-assets | CC0 1.0 (ver nota) |
| Corridas (jog, jog2, parte do sprint), caminhada e chutes/passes (35_01, 35_17, 16_45, 09_05, 10_01, 10_02, 10_03, 10_05, 11_01) | CMU Graphics Lab Motion Capture Database (mocap.cs.cmu.edu), versão BVH de Bruce Hahne — github.com/una-dinosauria/cmu-mocap | Uso livre, inclusive comercial, sem restrição |
| Passo lateral, corrida de costas, freada e arrancada (102_27, 143_39, 143_02, 143_03) | CMU Graphics Lab Motion Capture Database, mesma versão BVH | Uso livre, inclusive comercial, sem restrição |
| Falando em pé, sentado, sentado falando, caminhada calma | Universal Animation Library (Standard), de Quaternius | CC0 1.0 |
| Acenar, aplaudir, segurar bola, pedir a bola, apontar, aperto de mão, pôr e pegar a bola, braços cruzados | Criação própria (procedural) | do projeto |
| Parado (Idle) e parte do sprint | Universal Animation Library (Standard), de Quaternius — github.com/J-Ponzo/gltf-universal-animation-library | CC0 1.0 |
| Black power, tranças nagô, barbas, textura das chuteiras, luvas, golas/punhos, carrinho, mergulho, queda, cabeceio, domínio, desarme, lateral, comemorações | Criação própria (procedural) | do projeto |
| Moicano, topo reto, cachos com degradê, twists, dreads, coque, faixa, munhequeira, tatuagens, segunda pele, bigode/queixo/contorno | Criação própria (procedural, sobre a malha CC0) | do projeto |
| three.js r147 | github.com/mrdoob/three.js | MIT |
| Clipes de goleiro (`js/assets/keeper-anim.js`) | criados para este jogo, quadro a quadro | autoral |

**Nota (assets de sistema do MakeHuman):** o espelho usado é antigo e os cabeçalhos dos arquivos ainda citam AGPLv3.
O projeto MakeHuman relicenciou os assets empacotados (texturas, roupas MHCLO, malha, alvos) para CC0:
ver `LICENSE.md`, seção C, no repositório oficial atual. As próprias texturas trazem o selo CC0/"Public domain".

Agradecimento pedido pela CMU: "The data used in this project was obtained from mocap.cs.cmu.edu.
The database was created with funding from NSF EIA-0196217."

Processamento: variantes de rosto/corpo, simulação de tecido da camisa e do calção no Blender (bpy), redução em 3 LODs,
retarget para esqueleto de 22 ossos. As texturas originais de tênis (com marcas reais) NÃO foram usadas.
Ossos: hips, spine1, spine2, chest, neck, head, clav/arm/fore/hand (L,R), thigh/shin/foot/toe (L,R).

Caimento da camisa por pose (`js/assets/player-cloth.js`): simulação de tecido própria sobre o corpo do MakeHuman (CC0), sem recurso externo novo.

## Movimentos novos (v26)
- **CMU Graphics Lab Motion Capture Database** (mocap.cs.cmu.edu; conversão BVH em una-dinosauria/cmu-mocap): 26 movimentos de chute, lançamento, cabeceio, corrida, freada, arrancada, virada, marcação, queda, mancar e acrobacia. Arquivos usados incluem 74_05, 74_03, 10_06, 143_06, 118_12, 124_11, 127_23, 139_16 e 102_25. Os dados podem entrar em produtos, mas não ser revendidos como dados. Crédito pedido: "The data used in this project was obtained from mocap.cs.cmu.edu. The database was created with funding from NSF EIA-0196217."
- **FreeMotionPack1**, J-Beardmore (github.com/J-Beardmore/FreeMotionPack1), CC0 1.0: 9 gestos (`re_*`, `fe_soco`, `fe_soco2`, `fe_dupla`).

## Mocap Pack 5 (Anderson Rohr)
21 movimentos de futebol (condução, embaixadinha, lateral, chutes, pênaltis, comemorações, goleiro, marcação e cartões), https://andersonrohr.gumroad.com/l/mocap_pack5. Uso pessoal e comercial em jogos; proibida a redistribuição avulsa. Por isso `js/assets/player-pack.js` fica fora do repositório; sem ele o jogo usa os movimentos antigos.

- **Empréstimos dos jogadores** (`js/data/contratos.js`): páginas dos clubes na Wikipédia em inglês, dezembro de 2026, CC BY-SA 4.0, com adaptações. Fim de contrato: bases públicas derivadas do Transfermarkt (salimt/football-datasets e dcaribou/transfermarkt-datasets).
