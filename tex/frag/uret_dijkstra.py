#!/usr/bin/env python3
"""Bölüm 11 (Dijkstra) tablolarını ve şekillerini algoritmayı çalıştırarak üretir.

Kullanım: python3 frag/uret_dijkstra.py      -> frag/d11_*.tex dosyalarını yazar
Her sonuç, bütün basit yolları tek tek deneyen kaba kuvvet hesabıyla karşılaştırılır.
"""
import math
from pathlib import Path

HERE = Path(__file__).resolve().parent
INF = math.inf
ALFABE = 'ABCÇDEFGĞHIİJKLMNOÖPQRSŞTUÜVWXYZ'


def anahtar(v):
    return [ALFABE.index(c) for c in v] if not v.isdigit() else [int(v)]


class Graf:
    def __init__(self, s, kenarlar, oncelik='on', yonsuz=()):
        self.s, self.c = s, {}
        for a, b, w in kenarlar:
            self.c[a, b] = w
        for a, b, w in yonsuz:
            self.c[a, b] = self.c[b, a] = w
        self.V = sorted({x for e in self.c for x in e} | {s}, key=anahtar)
        self.oncelik = oncelik

    def tercih(self, dugumler):
        """Eşitlikte alınacak düğüm: 'on' alfabetik önde olan, 'son' sonda olan."""
        return (max if self.oncelik == 'son' else min)(dugumler, key=anahtar)

    def kaba_kuvvet(self):
        en = {v: INF for v in self.V}

        def gez(u, top, gorulen):
            en[u] = min(en[u], top)
            for (a, b), w in self.c.items():
                if a == u and b not in gorulen:
                    gez(b, top + w, gorulen | {b})
        gez(self.s, 0, {self.s})
        return en


def dijkstra(g, kural):
    """kural='tum': bütün geçicilerin en küçüğü (eşitse J'den).
       kural='J'  : yalnız J'nin en küçüğü; J boşsa bekleyenlerin en küçüğüne geri dönülür."""
    d = {v: INF for v in g.V}
    pred = {v: None for v in g.V}
    et = {v: 't' for v in g.V}
    d[g.s], et[g.s] = 0, 'p'
    i, adimlar = g.s, []
    while i is not None:
        J = [v for v in g.V if (i, v) in g.c and et[v] == 't']
        hesap = []
        for j in J:
            eski, aday = d[j], d[i] + g.c[i, j]
            if aday < eski:
                d[j], pred[j] = aday, i
            hesap.append((j, eski, d[i], g.c[i, j], d[j], aday < eski))
        bekleyen = [v for v in g.V if et[v] == 't' and d[v] < INF]
        geri = False
        if kural == 'J':
            havuz = J
            if not J and bekleyen:
                havuz, geri = bekleyen, True
        else:
            havuz = bekleyen
        k = None
        if havuz:
            m = min(d[v] for v in havuz)
            esit = [v for v in havuz if d[v] == m]
            k = g.tercih([v for v in esit if v in J] or esit)
        adimlar.append(dict(i=i, J=J, hesap=hesap, bekleyen=bekleyen, sec=k, geri=geri,
                            d=dict(d), et=dict(et), pred=dict(pred)))
        if k is not None:
            et[k] = 'p'
        i = k
    return adimlar, d, pred


def yol(pred, v):
    y = [v]
    while pred[y[-1]] is not None:
        y.append(pred[y[-1]])
    return y[::-1]


def tx(x):
    return r'\infty' if x == INF else str(x)


def yaz(ad, metin):
    (HERE / f'd11_{ad}.tex').write_text(metin.strip() + '\n', encoding='utf-8')


# ------------------------------------------------------------------ graflar
SLAYT = Graf('1', [('1', '2', 7), ('1', '3', 9), ('1', '6', 14), ('2', '3', 10), ('2', '4', 15),
                   ('3', '4', 11), ('3', '6', 2), ('6', '5', 9), ('4', '5', 6)])
SLAYT2 = Graf('1', [('1', '4', 10), ('1', '3', 30), ('1', '2', 20), ('2', '5', 30), ('2', '3', 40),
                    ('4', '3', 5), ('3', '4', 10), ('4', '5', 20), ('3', '5', 20)])
FARK = Graf('A', [('A', 'B', 1), ('A', 'C', 2), ('B', 'D', 10), ('C', 'D', 1)])
_b = {1: 'SQ', 2: 'RE', 3: 'NS', 4: 'AN', 5: 'TT', 6: 'AO', 7: 'ŞU', 8: 'ÜY', 9: 'XH', 10: 'PT'}
BUT = Graf('PSA', [(a if isinstance(a, str) else _b[a], b if isinstance(b, str) else _b[b], 1) for a, b in
                   [('PSA', 1), ('PSA', 2), ('PSA', 'JU'), ('PSA', 5), (1, 4), (1, 'JU'), (2, 6), (3, 2),
                    (4, 'JU'), ('JU', 5), ('JU', 8), (5, 2), (5, 9), (6, 3), (6, 5), (6, 10), (7, 4),
                    (7, 'JU'), (7, 8), (8, 5), (8, 9), (9, 6), (10, 9)]], 'son')
FOTO = Graf('Q', [(a, b, 1) for a, b in ['RO', 'RS', 'QO', 'OW', 'QW', 'QX', 'WP', 'WX', 'XP']], 'son',
            [('R', 'W', 1), ('S', 'W', 1), ('S', 'P', 1)])

# ------------------------------------------------------------------ doğrulama
SONUC = {}
for ad, g in dict(SLAYT=SLAYT, SLAYT2=SLAYT2, FARK=FARK, BUT=BUT, FOTO=FOTO).items():
    gercek = g.kaba_kuvvet()
    at, dt, pt = dijkstra(g, 'tum')
    aj, dj, pj = dijkstra(g, 'J')
    assert dt == gercek, ad
    for v in g.V:                                   # önceki zinciri gerçekten o maliyeti vermeli
        if dt[v] < INF:
            y = yol(pt, v)
            assert y[0] == g.s and sum(g.c[a, b] for a, b in zip(y, y[1:])) == dt[v]
    yanlis = {v: (dj[v], gercek[v]) for v in g.V if dj[v] != gercek[v]}
    SONUC[ad] = (at, dt, pt, aj, dj, pj, yanlis)
    print(f"{ad:7} tüm: {' '.join(a['i'] for a in at)}")
    print(f"{'':7} J  : {' '.join(a['i'] + ('*' if a['geri'] else '') for a in aj)}   yanlış: {yanlis or 'yok'}")
    print(f"{'':7} d={ {v: (x if x < INF else '∞') for v, x in dt.items()} }")
    print(f"{'':7} yollar: {', '.join('-'.join(yol(pt, v)) for v in g.V if dt[v] < INF and v != g.s)}")

# slayt 12-16 ile birebir aynı mı?
_a = SONUC['SLAYT'][3]
assert [a['i'] for a in _a][:5] == ['1', '2', '3', '6', '5']
assert [a['i'] for a in SONUC['SLAYT'][0]] == ['1', '2', '3', '6', '5', '4']
assert [a['J'] for a in _a[:4]] == [['2', '3', '6'], ['3', '4'], ['4', '6'], ['5']]
assert SONUC['SLAYT'][1] == {'1': 0, '2': 7, '3': 9, '4': 20, '5': 20, '6': 11}
assert SONUC['FARK'][6] == {'D': (11, 3)} and SONUC['FOTO'][6] == {'S': (3, 2)}
assert not SONUC['SLAYT'][6] and not SONUC['BUT'][6] and not SONUC['SLAYT2'][6]

# ------------------------------------------------------------------ çizim
OPT = (r'every node/.style={font=\small},g/.style={circle,draw,fill=white,minimum size=7mm,inner sep=1pt},'
       r'd/.style={g,fill=vurgu!18},q/.style={g,fill=yesil!30},c/.style={g,fill=turuncu!50,very thick},'
       r'yq/.style={q,densely dashed,very thick},w/.style={fill=white,inner sep=1.2pt,font=\footnotesize},'
       r'>=Stealth,semithick')
KON = {'6': (0, 3.5), '5': (3, 3.9), '4': (5.4, 2.5), '3': (2.3, 2.3), '1': (-.4, .7), '2': (2.3, 0)}
ETK = {'6': ('left', 1), '5': ('right', 1), '4': ('right', 1), '3': ('above right', -1), '1': ('left', 1), '2': ('right', 1)}


def etiket(d, et, pred):
    ek = f',\\,{pred}' if pred is not None else ''
    return f'$({tx(d)},{et}){ek}$'


def slayt_panel(st, renk, kalin=(), agac=(), i=None, degisen=()):
    L = [r'\begin{tikzpicture}[' + OPT + ']']
    for v, (x, y) in KON.items():
        L.append(rf'\node[{renk.get(v, "g")}] ({v}) at ({x},{y}) {{{v}}};')
    for (a, b), w in SLAYT.c.items():
        st_ = '->,ultra thick,vurgu' if (a, b) in kalin else '->,ultra thick,yesil' if (a, b) in agac else '->,gri!80'
        L.append(rf'\draw[{st_}] ({a})--node[w,text=black]{{{w}}}({b});')
    if st:
        for v in SLAYT.V:
            yer, _ = ETK[v]
            col = 'vurgu' if st['et'][v] == 'p' else 'ana'
            m = etiket(st['d'][v], st['et'][v], st['pred'][v])
            fnt = r'\small\bfseries' if v in degisen else r'\small'
            cer = ',draw=yesil,densely dashed,rounded corners=2pt,inner sep=2pt' if v in degisen else ''
            L.append(rf'\node[{yer}=1.2mm of {v},text={col},font={fnt}{cer}] {{{m}}};')
    L.append(r'\end{tikzpicture}')
    return r'\sigdir{' + '\n'.join(L) + '}'


yaz('soru', slayt_panel(None, {'1': 'c'}))
bas = dict(d={v: (0 if v == '1' else INF) for v in SLAYT.V}, et={v: ('p' if v == '1' else 't') for v in SLAYT.V},
           pred={v: None for v in SLAYT.V})
yaz('adim0', slayt_panel(bas, {'1': 'c'}))
at = SONUC['SLAYT'][0]
for n, a in enumerate(at[:4], 1):
    renk = {v: 'd' for v in SLAYT.V if a['et'][v] == 'p'}
    renk.update({j: 'yq' for j in a['J']})
    renk[a['i']] = 'c'
    yaz(f'adim{n}', slayt_panel(a, renk, kalin=[(a['i'], j) for j in a['J']],
                                degisen=[h[0] for h in a['hesap'] if h[5]]))
    satir = []
    for j, eski, di, c, yeni, _ in a['hesap']:
        satir.append(rf"d_{j}&=\min\{{d_{j},\ d_{a['i']}+c_{{{a['i']}{j}}}\}}=\min\{{{tx(eski)},\ {di}+{c}\}}=\mathbf{{{yeni}}}")
    yaz(f'hesap{n}', '\\[\\begin{aligned}\n' + '\\\\\n'.join(satir) + '\n\\end{aligned}\\]')
son = at[-1]
bitis = dict(son, et={v: 'p' for v in SLAYT.V})
yaz('bitis', slayt_panel(bitis, {v: 'd' for v in SLAYT.V}, agac=[(p, v) for v, p in son['pred'].items() if p]))

# tam etiket tablosu
L = [r'\begin{tabular}{c c l l l l l l c}', r'\toprule Adım & $i$ & $J$ & ' +
     ' & '.join(f'{v}' for v in SLAYT.V if v != '1') + r' & Seçilen\\\midrule']
hc = lambda st, v, k: (lambda m: rf'\textbf{{{m}}}' if k else m)(etiket(st['d'][v], st['et'][v], st['pred'][v]))
L.append('-- & -- & -- & ' + ' & '.join(etiket(INF, 't', None) for _ in range(5)) + r' & 1\\')
for n, a in enumerate(at, 1):
    J = r'$\{' + ', '.join(a['J']) + r'\}$' if a['J'] else r'$\varnothing$'
    deg = {h[0] for h in a['hesap'] if h[5]}
    hucre = []
    for v in SLAYT.V[1:]:
        st = etiket(a['d'][v], a['et'][v], a['pred'][v])
        hucre.append(rf'\vurg{{{st}}}' if v in deg else st)
    sec = a['sec'] or 'bitti'
    L.append(f"{n} & {a['i']} & {J} & " + ' & '.join(hucre) + rf' & {sec}\\')
yaz('tablo', '\n'.join(L + [r'\bottomrule', r'\end{tabular}']))

# sonuç tablosu
L = [r'\begin{tabular}{c c l c}', r'\toprule Hedef & Önceki zinciri (geriye) & En kısa yol & Maliyet\\\midrule']
d, p = SONUC['SLAYT'][1:3]
for v in SLAYT.V[1:]:
    y = yol(p, v)
    L.append(rf"{v} & ${r'\leftarrow '.join(y[::-1])}$ & {', '.join(y)} & {d[v]}\\")
yaz('yollar', '\n'.join(L + [r'\bottomrule', r'\end{tabular}']))


def iz_tablosu(ad, kural='tum'):
    a_ = SONUC[ad][0 if kural == 'tum' else 3]
    L = [r'\begin{tabularx}{\linewidth}{c l l X l l}',
         r'\toprule Adım & $i$ & $J$ & $J$ için yeni etiketler & Bekleyen diğer geçiciler & Seçilen\\\midrule']
    for n, a in enumerate(a_, 1):
        J = r'$\{' + r',\,'.join(rf'\text{{{v}}}' for v in a['J']) + r'\}$' if a['J'] else r'$\varnothing$'
        y = '; '.join(rf"$\text{{{h[0]}}}\,({h[4]},t),\,\text{{{a['pred'][h[0]]}}}$" + ('' if h[5] else ' (aynı)') for h in a['hesap']).replace('$; ', ';$ ') or '--'
        b = ', '.join(f"{v}~({a['d'][v]})" for v in a['bekleyen'] if v not in a['J']) or '--'
        sec = 'bitti' if a['sec'] is None else rf"\textbf{{{a['sec']}}}~({a['d'][a['sec']]})"
        L.append(rf"{n} & {a['i']} & {J} & {y} & {b} & {sec}\\")
    return '\n'.join(L + [r'\bottomrule', r'\end{tabularx}'])


def yol_tablosu(ad):
    g = dict(BUT=BUT, FOTO=FOTO, SLAYT2=SLAYT2)[ad]
    d, p = SONUC[ad][1:3]
    L = [r'\begin{tabular}{l c l l}', r'\toprule Hedef & Son etiket & Önceki & En kısa yol\\\midrule']
    for v in sorted((v for v in g.V if v != g.s), key=lambda v: (d[v], anahtar(v))):
        yo = ', '.join(yol(p, v)) if d[v] < INF else 'yol yok'
        L.append(rf"{v} & $({tx(d[v])},p)$ & {p[v] or '--'} & {yo}\\")
    return '\n'.join(L + [r'\bottomrule', r'\end{tabular}'])


for ad in ('BUT', 'FOTO', 'SLAYT2'):
    yaz(f'{ad.lower()}_iz', iz_tablosu(ad))
    yaz(f'{ad.lower()}_yol', yol_tablosu(ad))
yaz('foto_izJ', iz_tablosu('FOTO', 'J'))
yaz('but_izJ', iz_tablosu('BUT', 'J'))

# iki kural yan yana: A, B, C, D
P = {'A': (0, 1), 'B': (1.9, 2), 'C': (1.9, 0), 'D': (3.8, 1)}


def fark_panel(x0, agac, etk, baslik, alt, D):
    L = [rf'\begin{{scope}}[xshift={x0}cm]', rf'\node[font=\small\bfseries] at (1.9,3.35) {{{baslik}}};']
    for v, (x, y) in P.items():
        L.append(rf"\node[{'c' if v == 'A' else 'd'}] ({v}{x0}) at ({x},{y}) {{{v}}};")
    for (a, b), w in FARK.c.items():
        s = f'->,ultra thick,{D}' if (a, b) in agac else '->,gri!80'
        L.append(rf'\draw[{s}] ({a}{x0})--node[w,text=black]{{{w}}}({b}{x0});')
    for v, yer in dict(A='below', B='above', C='below', D='below').items():
        L.append(rf'\node[{yer}=.6mm of {v}{x0},text=vurgu] {{{etk[v]}}};')
    L += [rf'\node at (1.9,-1.35) {{{alt}}};', r'\end{scope}']
    return '\n'.join(L)


a1, d1, p1, a2, d2, p2, _ = SONUC['FARK']
tum = lambda d, p: {v: etiket(d[v], 'p', p[v]) for v in FARK.V}
sira = lambda a_: ', '.join(x['i'] for x in a_)
yaz('fark', r'\sigdir{\begin{tikzpicture}[' + OPT + ']\n' +
    fark_panel(0, [(p2[v], v) for v in 'BCD'], tum(d2, p2), "Yalnız $J$'den seçince", f'Sıra: {sira(a2)}', 'vurgu') + '\n' +
    fark_panel(7, [(p1[v], v) for v in 'BCD'], tum(d1, p1), 'Bütün geçicilerden seçince', f'Sıra: {sira(a1)}', 'yesil') +
    '\n' + r'\end{tikzpicture}}')

# sınav grafları
kelime = ('w/.style={draw,rounded corners=2pt,fill=ana!7,minimum width=11mm,minimum height=6.5mm,inner sep=2pt,'
          r'font=\small},s0/.style={w,fill=turuncu!50},yok/.style={w,fill=gri!15,draw=gri!60},>=Stealth,semithick')
pos = {'SQ': (0, 3.2), 'PSA': (2.6, 3.2), 'RE': (5.2, 3.2), 'NS': (7.8, 3.2), 'AN': (0, 1.6), 'JU': (2.6, 1.6),
       'TT': (5.2, 1.6), 'AO': (7.8, 1.6), 'ŞU': (0, 0), 'ÜY': (2.6, 0), 'XH': (5.2, 0), 'PT': (7.8, 0)}
agac = {(p, v) for v, p in SONUC['BUT'][2].items() if p}
for ad, ag in (('but_soru', set()), ('but_sonuc', agac)):
    L = [r'\begin{tikzpicture}[' + kelime + ']']
    L += [rf"\node[{'s0' if v == 'PSA' else 'yok' if v == 'ŞU' and ag else 'w'}] ({v}) at ({x},{y}) {{{v}}};" for v, (x, y) in pos.items()]
    L += [rf"\draw[{'->,ultra thick,yesil' if e in ag else '->,gri!60' if ag else '->'}] ({e[0]})--({e[1]});" for e in BUT.c]
    yaz(ad, r'\sigdir{' + '\n'.join(L + [r'\end{tikzpicture}']) + '}')
pos = {'R': (1.5, 2.6), 'O': (4.1, 2.6), 'S': (0, 1.3), 'W': (3, 1.3), 'Q': (5.8, 1.3), 'P': (1.9, 0), 'X': (4.3, 0)}
agac = {(p, v) for v, p in SONUC['FOTO'][2].items() if p}
yonsuz = {('R', 'W'), ('S', 'W'), ('S', 'P')}
for ad, ag in (('foto_soru', set()), ('foto_sonuc', agac)):
    L = [r'\begin{tikzpicture}[' + OPT + ']']
    L += [rf"\node[{'c' if v == 'Q' else 'g'}] ({v}) at ({x},{y}) {{{v}}};" for v, (x, y) in pos.items()]
    for a, b in FOTO.c:
        cift = (a, b) in yonsuz or (b, a) in yonsuz
        if (a, b) in ag:
            L.append(rf'\draw[->,ultra thick,yesil] ({a})--({b});')
        elif cift and ((b, a) in ag or (a, b) not in yonsuz):
            continue
        else:
            L.append(rf"\draw[{'-' if cift else '->'}{',gri!60' if ag else ''}] ({a})--({b});")
    yaz(ad, r'\sigdir{' + '\n'.join(L + [r'\end{tikzpicture}']) + '}')
pos = {'1': (0, 1.7), '4': (3.2, 3.4), '2': (1.4, 0), '3': (5, 0), '5': (7.2, 1.7)}
L = [r'\begin{tikzpicture}[' + OPT + ']']
L += [rf"\node[{'c' if v == '1' else 'g'}] ({v}) at ({x},{y}) {{{v}}};" for v, (x, y) in pos.items()]
for (a, b), w in SLAYT2.c.items():
    kiv = '[bend left=24]' if {a, b} == {'3', '4'} else ''
    yer = 'pos=.3,' if (a, b) in (('1', '3'), ('2', '5')) else ''
    L.append(rf'\draw[->] ({a}) to{kiv} node[{yer}w]{{{w}}} ({b});')
yaz('slayt2', r'\sigdir{' + '\n'.join(L + [r'\end{tikzpicture}']) + '}')
print('frag/d11_*.tex yazıldı:', len(list(HERE.glob('d11_*.tex'))))
