from ed import troca, R
s=open(R+'js/engine.js').read()
i=s.index("        const cx = m.tm[g.team].dir * (FX - 7), cz ="); j=s.index("      if (hyp(p.vx, p.vz) > .5) turnBody(p, p.vx, p.vz, 8, h);",i)
novo='''        const d = m.tm[g.team].dir, sz = g.p.z >= 0 ? 1 : -1;
        if (p === g.p && !g.own) {                                      // corre até perto da bandeirinha e segue em curva pela lateral, trocando de gesto sem parar
          if (p.z * sz > FZ - 9) p.festC = m.t0g;
          if (p.festC === m.t0g) moveTo(p, d * 18, sz * (FZ - 2.5), 4.6, h); else moveTo(p, d * (FX - 6), sz * (FZ - 4), 6.4, h);
          if (m.pt < 2.2 && p.fest !== m.t0g) { p.fest = m.t0g; p.act = { name: FEST[m.fest], t: 0, dur: 9 }; }
        } else {                                                        // companheiros alcançam e correm junto, cada um no seu lugar
          const c = Math.cos(p.slot * 1.9) * 1.7 - d * .4, s = Math.sin(p.slot * 1.9) * 1.7, l = hyp(p.x - g.p.x, p.z - g.p.z);
          if (4.2 - m.pt > (p.slot % 4) * .2) moveTo(p, g.p.x + g.p.vx * .35 + c, g.p.z + g.p.vz * .35 + s, 6.9, h);
          if (l < 6 + p.slot % 3 && !p.act) p.act = { name: FEST[(p.slot + (m.fest || 0)) % 5], t: 0, dur: 9 };
        }
      } else if (p.line !== 'G' && 4.2 - m.pt > .4 + (p.slot % 5) * .3) moveTo(p, -m.tm[1 - p.team].dir * 10, p.z * .6, 1 + (p.slot % 4) * .12, h);   // quem sofreu volta andando
      else accel(p, 0, 0, h, .6);
'''
troca('js/engine.js',[(s[i:j],novo),
("const FEST = ['fe_joelho', 'fe_soco', 'fe_escudo', 'fe_vibra', 'fe_ceu'];   // comemorações do autor do gol","const FEST = ['fe_punho', 'fe_chama', 'fe_escudo', 'fe_aviao', 'fe_dedo'];   // gestos por cima da corrida")])
