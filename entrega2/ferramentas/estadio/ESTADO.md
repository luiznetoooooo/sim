# ESTADO: estádio (Entrega 2) — jogo válido em S/e2/jogo
Feito: torcida nova (js/assets/stadium-crowd.js, 21 pessoas x 16 poses), pessoas 3D da beira (stadium-people.js), js/stadium-props.js (bancos, técnicos, 4º árbitro, túnel, painel, fotógrafos, gandulas, câmeras, faixas), gramado novo + tufos, mureta/guarda-corpo/treliças, bandeirão, mosaico, papel, sinalizadores, feixes, céu, `pontos`, `esconde`, `festa`.
Medidas (jogo:noite, Chromium sem GPU): alta 485 mil tri / 133 calls; media 198 mil / 70; baixa 140 mil / 63.
Pronto. Falta só: medir no iPad real; cadeiras em volume, camarotes e telão novos e chuva não foram feitos.
Ferramentas: `O=pasta node shot.js ja5.json`; `node c.js novo jogo:noite`; `python gente.py atlas r de ate`; `python empacota.py saida.js`; `python baixo.py`; python = S/estadio/ve/bin/python. Edições por lib.py (Ed).
