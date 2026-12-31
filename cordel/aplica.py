#!/usr/bin/env python3
"""Monta o teste cordel: mesmo treino de ../arcade, com corpos e estádio em xilogravura.
Uso: python3 aplica.py pasta  (primeiro roda ../arcade/aplica.py na mesma pasta)"""
import os, re, shutil, subprocess, sys
A = os.path.dirname(os.path.abspath(__file__)); D = sys.argv[1]
subprocess.run([sys.executable, os.path.join(A, '..', 'arcade', 'aplica.py'), D], check=True)
def ed(f, prs):
    p = os.path.join(D, f); s = open(p, encoding='utf-8').read()
    for a, b in prs:
        assert s.count(a) == 1, (f, s.count(a), a[:80]); s = s.replace(a, b)
    open(p, 'w', encoding='utf-8').write(s)
ed('js/players3d.js', [("root: root, look: L, meshes: meshes,", "root: root, look: L, meshes: meshes, _J: J,")])
ed('js/match.js', [
  ("antialias: !(NV.hdr && Imagem.hdrOk())", "antialias: true"),
  ("      im.render(scene, camera);\n", "      renderer.render(scene, camera);\n"),
  ("let r = Math.min(ratio0, im.hdr ? 9 : Math.sqrt(NV.px / (size.w * size.h))); if (!im.hdr) r *= perf.esc;", "let r = Math.min(window.devicePixelRatio || 1, 2) * perf.esc;"),
  ("models.set(v, k); scene.add(k.root); }", "Cordel.veste(k, v); models.set(v, k); scene.add(k.root); }"),
  ("const ball = createBall(scene, st.quality), marks", "const ball = createBall(scene, st.quality); stadium.bola(ball.mesh); const marks"),
])
ed('js/arcade.js', [
  ("const D = [['Fácil', 0]", "let vs = Math.random() * 6 | 0; const ES = Object.entries(Cordel.TEMAS).map(([k, t]) => [t.nome, k]); let est = 0; const veste = () => { Cordel.tema = ES[est][1]; document.documentElement.dataset.estilo = ES[est][1]; };\nconst D = [['Fácil', 0]"),
  ("acaba(true, 'GOL!')", "acaba(true, Cordel.tema.gols[vs++ % Cordel.tema.gols.length])"),
  ("S.wait = ok ? 1.9 : 1.1", "S.wait = ok ? 2.9 : 1.1"),
  ("e.className = 'tr-flash on ' + (good ? 'ok' : 'no'); clearTimeout(ft); ft = setTimeout(() => { e.className = 'tr-flash'; }, 1200)", "e.className = 'tr-flash on ' + (good ? 'ok verso' : 'no'); clearTimeout(ft); ft = setTimeout(() => { e.className = 'tr-flash'; }, good ? 2500 : 1200)"),
  ("${gr('Gráfico', Q, qual)}", "${gr('Estilo', ES, est)}"), ("${n === 'Gráfico' ? 'q' : 'd'}", "${n === 'Estilo' ? 'e' : 'd'}"), ("else if (b.dataset.q) { qual = +b.dataset.q; menu(); }", "else if (b.dataset.e) { est = +b.dataset.e; menu(); }"), ("function menu(msg) {", "function menu(msg) {\n  veste();"), ("quality: Q[qual][1]", "quality: 'media'"),
  ("<h1>Teste<b>arcade</b></h1>", "<h1>Três<b>estilos</b></h1>"), ("label: 'Teste arcade'", "label: 'Três estilos'"),
])
p = os.path.join(D, 'index.html'); s = open(p, encoding='utf-8').read()
s = s.replace('<title>Teste arcade</title>', '<title>Três estilos de futebol</title>'); s = re.sub(r'claude:search" content="[^"]*"', 'claude:search" content="Teste curto de futebol 3D com três visuais para escolher, xilogravura de cordel, massinha e neon de rua: um atacante contra um marcador e o goleiro, em dez ataques, com torcida animada e frases a cada gol."', s)
s = re.sub(r'<script[^>]*js/(stadium-props|stadium|assets/stadium-\w+|assets/player-head)\.js[^>]*></script>\n', '', s)
b = lambda f: f'<script defer data-boot src="js/{f}.js" onload="bootStep(this,1)" onerror="bootStep(this,0)"></script>\n'
s = s.replace('<script defer data-boot src="js/camera.js"', b('cordel') + b('cordel-campo') + '<script defer data-boot src="js/camera.js"').replace('href="css/arcade.css">', 'href="css/arcade.css">\n<link rel="stylesheet" href="css/cordel.css">')
open(p, 'w', encoding='utf-8').write(s)
for f in ('js/cordel.js', 'js/cordel-campo.js', 'css/cordel.css'): shutil.copy(os.path.join(A, f), os.path.join(D, f))
