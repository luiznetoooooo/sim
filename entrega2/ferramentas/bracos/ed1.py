import sys,subprocess,os
def edita(F,pares):
    s=open(F).read()
    for a,b in pares:
        assert s.count(a)==1,(s.count(a),a[:80]); s=s.replace(a,b)
    t=F+'.brtmp.js'; open(t,'w').write(s); subprocess.run(['node','--check',t],check=True); os.replace(t,F); print('ok',F)
P=[
("m = r.clone().addScaledVector(p2.clone().sub(r).normalize(), f ? -0.02 : -0.034); Fg.push(f ? [m, p2, p3, tp] : [m, r, p2, tp]); }\n      var Y = Fg[2][0].clone().sub(W).normalize(), X = Fg[1][0].clone().sub(Fg[4][0]), N; X.addScaledVector(Y, -X.dot(Y)).normalize(); N = new THREE.Vector3().crossVectors(X, Y); if (N.dot(Fg[2][3].clone().sub(Fg[2][0])) < 0) N.negate(); // X para o polegar, N para a palma",
 "m = r.clone().addScaledVector(p2.clone().sub(r).normalize(), f ? 0 : -0.034); Fg.push(f ? [m, p2, p3, tp] : [m, r, p2, tp]); }\n      var Y = Fg[2][0].clone().sub(W).normalize(), X = Fg[1][0].clone().sub(Fg[4][0]), N; X.addScaledVector(Y, -X.dot(Y)).normalize(); N = new THREE.Vector3().crossVectors(X, Y); if (N.dot(Fg[2][3].clone().sub(Fg[2][0])) < 0) N.negate(); // X para o polegar, N para a palma\n      for (f = 1; f < 5; f++) alinha(sd, f, Fg[f], X, Y, N);"),
("    SHN.forEach(function (n) { H.rel[n] = new Float32Array(FB * 12); });\n",
 "    // a média dos vértices erra o centro de lado e os dedos saíam em leque: o lado de cada junta vem da reta que passa pelo dedo inteiro\n    function alinha(sd, f, B, X, Y, N) {\n      var n = 0, a = 0, b = 0, c = 0, d = 0, L = HL[f]; for (var k = 0; k < p.n; k++) { if ((p.p[k * 3] > 0) !== (sd === 0) || HMAP[0].charCodeAt(k * 2) - 48 !== f) continue; var s = hs(HMAP[0].charCodeAt(k * 2 + 1)); if (s < -0.01) continue; var x = p.p[k * 3] * q * X.x + (p.p[k * 3 + 1] * q + 0.9) * X.y + p.p[k * 3 + 2] * q * X.z; n++; a += s; b += x; c += s * s; d += s * x; }\n      var g = (n * d - a * b) / (n * c - a * a), h = (b - g * a) / n; B[0].addScaledVector(Y, -0.018).addScaledVector(N, -0.006); [-0.02, L * 0.32, L * 0.67, L * 0.95].forEach(function (s, i) { B[i].addScaledVector(X, h + g * s - B[i].dot(X)); });\n    }\n    SHN.forEach(function (n) { H.rel[n] = new Float32Array(FB * 12); });\n"),
("relaxada: { d: [[16, 26, 12], [22, 32, 15], [27, 36, 17], [31, 36, 17]], ab: 0.14, pol: [0.42, 0.82, 0.40, 14] },",
 "relaxada: { d: [[18, 24, 10], [24, 28, 12], [28, 31, 13], [31, 32, 13]], ab: 0.3, pol: [0.36, 0.86, 0.36, 14] },\n    solta: { d: [[36, 50, 22], [42, 54, 24], [47, 57, 25], [52, 56, 24]], ab: 0.2, pol: [0.14, 0.84, 0.52, 22] },   // trote: punho frouxo"),
("return tr === 'burst' || (v > 5.6 && !back) ? 'semi' : tr === 'brake' ? 'aberta' : 'relaxada';","return tr === 'burst' || (v > 6.2 && !back) ? 'semi' : tr === 'brake' ? 'relaxada' : v > 2.6 && !back ? 'solta' : 'relaxada';"),
]
if __name__=='__main__': edita(sys.argv[1],P)
