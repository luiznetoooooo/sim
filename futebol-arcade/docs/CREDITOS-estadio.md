# Créditos — estádio

- **js/assets/stadium-tex.js** (textura de grama 1024²): renderização própria feita offline no Blender (bpy/Cycles).
  - Corpos dos torcedores: malha base, alvos morfológicos, esqueleto e pesos do **MakeHuman** (github.com/makehumancommunity/makehuman), assets liberados em **CC0 1.0** (ver LICENSE.ASSETS.md do projeto). Roupas, cabelos, poses e acessórios foram gerados por código a partir dessa malha.
  - Grama: folhas geradas proceduralmente, sem fonte externa.
- **js/stadium.js**: geometria, gramado, redes, céu, placas e telão procedurais, sem assets de terceiros.
- Os anunciantes das placas (Zumbra, Banco Lumivo, Tintas Colorê, Voavia, Pneus Rodagás, Mercado Pitanguá, Fibralux, Café Bravilho) foram inventados para o jogo; não houve busca de registro de marca.
- **js/assets/stadium-crowd.js** (2 atlas de torcedores 2048² com 21 pessoas e 16 poses, e 2 máscaras 1024²) e **js/assets/stadium-people.js** (15 pessoas 3D em 2 níveis de detalhe): renderizações e modelos próprios feitos no Blender, com a mesma base humana dos torcedores anteriores. Substituem o atlas antigo que ficava em stadium-tex.js, que agora só guarda a grama.
- **js/stadium-props.js**: bancos, túnel, painel, faixas e objetos procedurais. Frases e anunciantes fictícios.
