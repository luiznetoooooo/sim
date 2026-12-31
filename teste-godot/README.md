# Teste na Godot 4.4.1

Teste pequeno, separado do jogo principal, para comparar a engine: um jogador, a bola, o chute, um goleiro e um estádio.

- `projeto/`: projeto da Godot (renderizador Compatibility, exportação web sem threads). Tudo é montado por `main.gd`.
- `ferramentas/`: scripts usados na sessão para exportar os modelos do jogo em GLB e gerar a página. Os caminhos são os da sessão.
- O motor (43,7 MB) vai comprimido em gzip, porque o limite do artifact é 32 MB por arquivo, e a página o descompacta ao abrir.

Modelos, animações e texturas vêm de `futebol-arcade/` (créditos em `futebol-arcade/docs/`). Godot: licença MIT. Fonte Anybody: OFL.
