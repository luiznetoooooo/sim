#!/bin/bash
# Cópia de segurança do trabalho em andamento na branch futebol-arcade-wip, sem mexer na árvore nem no índice do repositório
S=/tmp/claude-0/s/508990973152/scratchpad; cd /home/user/sim || exit 1
export GIT_INDEX_FILE=$S/r6/wip.index; rm -f "$GIT_INDEX_FILE"
P=$(git rev-parse -q --verify refs/heads/futebol-arcade-wip || git rev-parse HEAD)
git read-tree HEAD && git add -A futebol-arcade
guarda() { H=$(git hash-object -w "$1"); git update-index --add --cacheinfo 100644,$H,"$2"; }
if [ -d $S/e2/jogo ]; then (cd $S/e2/jogo; find . -type f -not -path './js/lib/*' -printf '%P\n') | while read -r f; do guarda "$S/e2/jogo/$f" "entrega2/jogo/$f"; done; fi
find $S/r6 -maxdepth 2 -type f \( -name '*.md' -o -name '*.py' -o -name '*.js' -o -name '*.sh' \) -size -300k -printf '%P\n' | while read -r f; do guarda "$S/r6/$f" "entrega2/ferramentas/$f"; done
C=$(printf 'Cópia de segurança do trabalho em andamento\n\nCo-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>\nClaude-Session: https://claude.ai/code/session_01GY1TpsRgT58e8spT5zBk6P\n' | git commit-tree "$(git write-tree)" -p "$P")
git update-ref refs/heads/futebol-arcade-wip "$C" && git push -q origin futebol-arcade-wip && echo "guardado $C"; rm -f "$GIT_INDEX_FILE"
