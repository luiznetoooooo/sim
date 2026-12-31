cd /tmp/claude-0/s/508990973152/scratchpad/godot
timeout 58 $PWD/bin/Godot_v4.4.1-stable_linux.x86_64 --headless --path proj --export-release Web ../web/index.html 2>&1 | grep -iE "error" | head; cp web/index.pck pub/jogo.bin; python3 mkpage.py
