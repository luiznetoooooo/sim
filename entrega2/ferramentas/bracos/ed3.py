import sys; from ed1 import edita
edita(sys.argv[1],[
("    N[9].copy(N[8]); N[13].copy(N[12]);\n","    // o antebraço se desdobra no eixo do cotovelo: sem isso ele fica torcido para dentro (palma para trás)\n    [7, 11].forEach(b => { const f = new (T().Vector3)(J[b + 2][0] - J[b + 1][0], J[b + 2][1] - J[b + 1][1], J[b + 2][2] - J[b + 1][2]).normalize().applyQuaternion(N[b]); N[b + 1].setFromUnitVectors(f, dn).multiply(N[b]); N[b + 2].copy(N[b + 1]); });\n"),
("Z, sg * a[1]), X, -a[0])","Z, sg * (a[1] + 7.4)), X, -a[0])"),
("face: f => pl.face(f), set()","face: f => pl.face(f), hand: h => { pl._hand = h; }, set()"),
("const l = a.root.worldToLocal(tgt.clone()), i = HAND_R * 3;","a.hand('semi'); const l = a.root.worldToLocal(tgt.clone()), i = HAND_R * 3;"),
])
