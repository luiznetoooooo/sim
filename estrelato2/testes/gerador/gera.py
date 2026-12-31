import csv,collections,math,random,json
random.seed(7)
D='/home/user/salimt/football-datasets/datalake/transfermarkt/'
J='/home/user/sim/futebol-arcade/js/data/'
R=lambda f:csv.DictReader(open(D+f,encoding='utf-8',newline=''))
B={p['player_id']:p for p in R('player_profiles/player_profiles.csv')}
for i in [i for i,p in B.items() if p['player_name'].startswith('Diogo Jota (')]: del B[i]   # falecido em 2025
mv={r['player_id']:float(r['value'] or 0) for r in R('player_latest_market_value/player_latest_market_value.csv')}
N=collections.defaultdict(list)
for r in R('player_national_performances/player_national_performances.csv'):
    if r['career_state'].startswith(('CURR','RECE')): N[r['team_id']].append((r['player_id'],r['career_state'][0]=='C',int(float(r['matches'] or 0)),r['shirt_number']))
POS={'Goalkeeper':'GK','Centre-Back':'CB','Left-Back':'LB','Right-Back':'RB','Defensive Midfield':'CDM','Central Midfield':'CM','Attacking Midfield':'CAM','Left Midfield':'LM','Right Midfield':'RM','Left Winger':'LW','Right Winger':'RW','Centre-Forward':'ST','Second Striker':'CAM','Defender':'CB','Midfield':'CM','Attack':'ST','Sweeper':'CB'}
def pos(p): return POS.get(p['position'].split(' - ')[-1].strip(),'CM')
C3={'Brazil':'BRA','England':'ENG','Spain':'ESP','France':'FRA','Portugal':'POR','Netherlands':'NED','Germany':'GER','Italy':'ITA','Argentina':'ARG','Belgium':'BEL','Croatia':'CRO','Uruguay':'URU','Colombia':'COL','Morocco':'MAR','Senegal':'SEN','Japan':'JPN','Korea, South':'KOR','United States':'USA','Mexico':'MEX','Canada':'CAN','Switzerland':'SUI','Austria':'AUT','Norway':'NOR','Sweden':'SWE','Denmark':'DEN','Scotland':'SCO','Wales':'WAL','Türkiye':'TUR','Ecuador':'ECU','Paraguay':'PAR','Chile':'CHI','Peru':'PER','Venezuela':'VEN','Bolivia':'BOL','Nigeria':'NGA','Ghana':'GHA','Cote d\'Ivoire':'CIV','Algeria':'ALG','Egypt':'EGY','Tunisia':'TUN','DR Congo':'COD','Cape Verde':'CPV','South Africa':'RSA','Australia':'AUS','New Zealand':'NZL','Iran':'IRN','Iraq':'IRQ','Saudi Arabia':'KSA','Qatar':'QAT','Jordan':'JOR','Uzbekistan':'UZB','Czech Republic':'CZE','Bosnia-Herzegovina':'BIH','Haiti':'HAI','Curacao':'CUW','Panama':'PAN','Jamaica':'JAM','Costa Rica':'CRC','Serbia':'SRB','Poland':'POL','Ukraine':'UKR','Ireland':'IRL','Northern Ireland':'NIR','Cameroon':'CMR','Mali':'MLI','Greece':'GRE','Hungary':'HUN','Slovakia':'SVK','Slovenia':'SVN','Albania':'ALB','Kosovo':'KOS','Georgia':'GEO','Romania':'ROU','Guinea':'GUI','Iceland':'ISL','Gabon':'GAB','Burkina Faso':'BFA','Gambia':'GAM'}
ESC='SEN NGA GHA CIV COD HAI JAM CMR MLI GUI GAB BFA GAM CUW RSA'.split()
MIS='BRA FRA NED ENG BEL POR USA COL ECU PAN CPV CAN'.split()
MOR='MAR ALG EGY TUN IRN IRQ KSA QAT JOR MEX PER BOL PAR VEN CRC UZB TUR'.split()
def pele(cit):   # sorteio por país; quem aparece em aparencia.js usa o tom de lá
    if any(c in ESC for c in cit): w=[0,0,0,1,5,7]
    elif cit and cit[0] in MIS: w=[2,4,2,2,3,3]
    elif cit and cit[0] in MOR: w=[0,3,7,3,0,0]
    elif cit and cit[0] in('JPN','KOR'): w=[4,5,0,0,0,0]
    else: w=[5,6,1,0,0,0]
    return random.choices(range(6),w)[0]
def age(p): 
    d=p['date_of_birth']; return 2026-int(d[:4])-(1 if d[5:7]>'01' else 0) if d else 25
def ovr(i,base=60):
    v=mv.get(i,0); a=age(B[i])
    if v<=0: return base
    o=67+10*(math.log10(v)-6)
    if a>28: o+=min(8,(a-28)*.95)
    if a<22: o-=(22-a)*1.1
    if v>=1.1e8: o+=1.5
    return max(48,min(93,o))
def cits(p): return [C3.get(c.strip()) for c in p['citizenship'].split('  ') if C3.get(c.strip())]
def nome(p):
    n=p['player_name'].rsplit(' (',1)[0].strip(); return n
def linha(i,nat,num=0,base=60):
    p=B[i];h=float(p['height'] or 0); c=cits(p)
    return [nome(p),pos(p),age(p),round(ovr(i,base)),num,1 if p['foot']=='left' else 0,int(h) if 150<h<215 else 0,pele(c or [nat]),nat]
exec(open('/tmp/claude-0/s/508990973152/scratchpad/r9/tabelas.py').read())
# ---------- clubes ----------
T=list(R('team_competitions_seasons/team_competitions_seasons.csv'));cid={}
for t in T:
    if t['season_id']=='2025' and t['competition_id'] in('GB1','GB2','ES1','ES2'): cid[t['team_name']]=(t['club_id'],t['competition_id'])
el=collections.defaultdict(list)
for i,p in B.items():
    if p['current_club_id'] in {c for c,_ in cid.values()}: el[p['current_club_id']].append(i)
comsel={i for l in N.values() for i,_,_,_ in l}
out={};usados=set()
for d,cs in CLUBES.items():
    out[d]=[]
    for c in cs:
        assert c[0] in cid,(d,c[0]); L=el[cid[c[0]][0]]; o=sorted((ovr(i,0) for i in L),reverse=True); base=o[len(o)//2]-5
        rows=[]
        for i in L:
            cc=cits(B[i]); rows.append(linha(i,cc[0] if cc else 'XXX',0,base))
        rows.sort(key=lambda r:-r[3]); xi=sum(r[3] for r in rows[:11])/11
        out[d].append(c[1:]+[rows]); print(d,c[1],len(rows),round(xi,1),end='; ')
    print();
    faltam=[n for n,(i,k) in cid.items() if k=={'ING':'GB1','ING2':'GB2','ESP':'ES1','ESP2':'ES2'}[d] and n not in [c[0] for c in cs]]; assert not faltam,faltam
# ---------- seleções ----------
NEED={'GK':3,'CB':4,'LB':2,'RB':2,'CDM':2,'CM':3,'CAM':2,'LW':2,'RW':2,'ST':3}
VZ={'LM':'LW','RM':'RW'}
ja=set(); sel=[]
inv={v:k for k,v in C3.items()}
fut={i:t for t,l in N.items() for i,cur,m,_ in l if m>0 and t in {s[1] for s in SELS if s[1]}}
for s in SELS:
    code,tid=s[0],s[1]; pais=inv[code]
    L={i:num for i,cur,m,num in N.get(tid,[]) if i in B and (cur or m>7) and age(B[i])<=39 and mv.get(i,0)>=(0 if cur else 1) and pais in B[i]['citizenship']}
    extra=[i for i,p in B.items() if p['citizenship'].startswith(pais) and i not in L and fut.get(i,tid)==tid and p['current_club_name'] not in('Retired','','Without Club') and age(p)<=36 and mv.get(i,0)>0]
    extra.sort(key=lambda i:-mv.get(i,0))
    rec=[i for i,cur,m,num in N.get(tid,[]) if i in B and not cur and age(B[i])<=35 and pais in B[i]['citizenship']]; rec.sort(key=lambda i:-mv.get(i,0))
    L.update({i:0 for i in extra if mv.get(i,0)>=2.5e7 and i not in comsel})
    cand=sorted(L,key=lambda i:-ovr(i,62)); cnt=collections.Counter(); esc=[]
    def poe(i,lim):
        q=VZ.get(pos(B[i]),pos(B[i]))
        if cnt[q]>=lim(q): return
        cnt[q]+=1; esc.append(i)
    for i in cand: poe(i,lambda q:NEED[q]+(0 if q=='GK' else 1))
    for i in rec+extra[:200]:
        if i not in esc: poe(i,lambda q:NEED[q])
    rows=[linha(i,code,0,60) for i in esc]
    tem={r[0] for r in rows}; ch=lambda n:n.replace('Al-','').split()[-1].lower()
    for n,q,a,o in MAIS.get(code,[]):
        if any(ch(n)==ch(t) and n[0]==t[0] for t in tem): continue
        if cnt[q]>=NEED[q]+1:
            fr=min((r for r in rows if r[1]==q),key=lambda r:r[3])
            if fr[3]>=o: continue
            rows.remove(fr); cnt[q]-=1
        cnt[q]+=1; rows.append([n,q,a,o,0,1 if q in('LB','LW') else 0,0,pele([code]),code])
    for q,n in NEED.items():
        while cnt[q]<n:
            med=sorted(r[3] for r in rows)[len(rows)//2]; cnt[q]+=1; f,l=NOMES[GR.get(code,'AR')]
            rows.append([random.choice(f)+' '+random.choice(l),q,random.randint(21,31),med-random.randint(0,5),0,1 if q[0]=='L' else 0,0,pele([code]),code,1])
    rows.sort(key=lambda r:-r[3]); xi=round(sum(r[3] for r in rows[:14])/14,1); f=sum(len(r)>9 for r in rows)
    print(code,len(rows),xi,'fict',f,[r[0] for r in rows[:3]],end=' | '); sel.append([code]+s[2:]+[rows])
j=lambda o:json.dumps(o,ensure_ascii=False,separators=(',',':'))
cab='Elencos: Transfermarkt, foto de setembro de 2025 (temporada 25/26), via github.com/salimt/football-datasets. A nota é estimativa do jogo a partir do valor de mercado e da idade.'
open(J+'europa.js','w').write('/* Inglaterra e Espanha, 1ª e 2ª divisões: clubes e jogadores reais. '+cab+'\n * clube: [nome, sigla, cidade, estádio, capacidade, força, cor 1, cor 2, desenho, jogadores]; jogador: [nome, posição, idade em 2026, nota, número, canhoto, altura, pele sorteada, país] */\nwindow.EUROPA = {\n'+',\n'.join('  %s: [\n    %s]'%(d,',\n    '.join(j(c) for c in L)) for d,L in out.items())+'\n};\n')
open(J+'selecoes.js','w').write('/* Seleções. '+cab+' O décimo campo 1 marca jogador inventado, usado só onde a fonte não tinha gente suficiente.\n * [código, nome, sigla, cidade, estádio, capacidade, cor 1, cor 2, desenho, continente, jogadores] */\nwindow.SELECOES = [\n  '+',\n  '.join(j(c) for c in sel)+'\n];\n'+COPA)
