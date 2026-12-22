#!/usr/bin/env python3
"""Bölüm 12 (Hashing) tablolarını ve şekillerini algoritmaları çalıştırarak üretir.

Kullanım: python3 frag/uret_hashing.py      -> frag/d12_*.tex dosyalarını yazar
Sonuçlar 15 numaralı slaytın 12, 18, 20, 21 ve 23. sayfalarıyla karşılaştırılır.
"""
from pathlib import Path

HERE = Path(__file__).resolve().parent
SIL = 'DELETED'
AD = {'dog': 'Doğrusal', 'kar': 'Karesel', 'cift': 'Çift hashing'}


def yaz(ad, metin):
    (HERE / f'd12_{ad}.tex').write_text(metin.strip() + '\n', encoding='utf-8')


# ------------------------------------------------------------------ algoritmalar
def h2(k, R):
    return R - k % R


def f(yontem, i, k, R):
    return {'dog': i, 'kar': i * i, 'cift': i * h2(k, R) if R else 0}[yontem]


def sira(yontem, k, m, R, adet=None):
    """K anahtarının araştırma sırası: i = 0, 1, 2, ... için bakılan hücreler."""
    return [(k % m + f(yontem, i, k, R)) % m for i in range(m if adet is None else adet)]


def ekle(T, k, yontem, R):
    """Slayt 16-17: i = 0'dan m-1'e, ilk boş hücreye yerleştir. Bakılan hücreleri döndürür."""
    m, bak = len(T), []
    for L in sira(yontem, k, m, R):
        bak.append(L)
        if T[L] in (None, SIL):
            T[L] = k
            return bak, True
    return bak, False


def ara(T, k, yontem, R):
    m, bak = len(T), []
    for L in sira(yontem, k, m, R):
        bak.append(L)
        if T[L] == k:
            return bak, True
        if T[L] is None:
            return bak, False
    return bak, False


def coz(yontem, anahtarlar, m, R):
    T, adim = [None] * m, []
    for k in anahtarlar:
        once = T[:]
        bak, oldu = ekle(T, k, yontem, R)
        assert oldu, (yontem, k)
        adim.append(dict(k=k, once=once, bak=bak, T=T[:]))
    for a in adim:                                    # her anahtar aynı sıra izlenerek bulunmalı
        assert ara(T, a['k'], yontem, R) == (a['bak'], True)
    return adim


def zincir(anahtarlar, m, yer):
    T, adim = [[] for _ in range(m)], []
    for k in anahtarlar:
        T[k % m].insert(0 if yer == 'bas' else len(T[k % m]), k)
        adim.append((k, k % m, [z[:] for z in T]))
    assert sorted(x for z in T for x in z) == sorted(anahtarlar)
    return adim


def asal(n):
    return n > 1 and all(n % d for d in range(2, int(n ** .5) + 1))


# ------------------------------------------------------------------ slayttaki örnek ve doğrulama
ANAHTAR, M, R = [89, 18, 49, 58, 69], 10, 7
_ = None
SLAYT = {'dog': [49, 58, 69, _, _, _, _, _, 18, 89],                      # slayt 18
         'kar': [49, _, 58, 69, _, _, _, _, 18, 89],                      # slayt 20
         'cift': [69, _, _, 58, _, _, 49, _, 18, 89]}                     # slayt 23
ARA_SLAYT = {'dog': {58: [8, 9, 0, 1], 69: [9, 0, 1, 2]}, 'kar': {58: [8, 9, 2], 69: [9, 0, 3]},
             'cift': {49: [9, 6], 58: [8, 3], 69: [9, 0]}}                # slaytların sağındaki notlar
COZ = {y: coz(y, ANAHTAR, M, R) for y in AD}
for y in AD:
    assert COZ[y][-1]['T'] == SLAYT[y], y
    for a in COZ[y]:
        assert a['bak'] == ARA_SLAYT[y].get(a['k'], a['bak'])
    print(f"{AD[y]:13} {[(a['k'], a['bak']) for a in COZ[y]]}  toplam bakış {sum(len(a['bak']) for a in COZ[y])}")
assert [h2(k, R) for k in (49, 58, 69)] == [7, 5, 1]                      # slayt 23
assert sira('kar', 30, 101, 0, 4) == [30, 31, 34, 39] and sira('kar', 29, 101, 0, 4) == [29, 30, 33, 38]  # slayt 21
KARE = [i * i for i in range(10)]
ZBAS, ZSON = zincir(KARE, 10, 'bas'), zincir(KARE, 10, 'son')
assert ZBAS[-1][2] == [[0], [81, 1], [], [], [64, 4], [25], [36, 16], [], [], [49, 9]]                     # slayt 12
assert 100 % 12 == 4 and asal(701) and round(2000 / 701, 2) == 2.85                                       # slayt 9

# ------------------------------------------------------------------ açık adresleme şeritleri
HUC = (r'every node/.style={font=\small},h/.style={draw,minimum width=9.4mm,minimum height=7.5mm,inner sep=0pt,fill=white},'
       r'dolu/.style={h,fill=gri!18},bak/.style={h,fill=turuncu!45,very thick},yer/.style={h,fill=yesil!35,very thick},'
       r'sil/.style={h,fill=vurgu!14,densely dashed,thick,font=\scriptsize},no/.style={font=\scriptsize,text=gri},'
       r'ii/.style={font=\footnotesize,text=vurgu},>=Stealth,semithick')


def serit(T, bak=(), sonuc=None, y0=0, ad='', oklar=True):
    """T: hücreler; bak: bakılan hücreler sırayla; sonuc: son bakılan hücrenin rengi ('yer' veya 'bak')."""
    L = []
    for i, x in enumerate(T):
        st = 'sil' if x == SIL else 'dolu' if x is not None else 'h'
        if i in bak:
            st = sonuc if i == bak[-1] and sonuc else 'sil,very thick' if x == SIL else 'bak'
        L.append(rf"\node[{st}] ({ad}c{i}) at ({i * .98:.2f},{y0}) {{{'DEL' if x == SIL else '' if x is None else x}}};")
        L.append(rf'\node[no] at ({i * .98:.2f},{y0 - .6:.2f}) {{{i}}};')
    if oklar:
        for n, (a, b) in enumerate(zip(bak, bak[1:])):
            aci = 'bend left=55' if b > a else f'out=115,in=65,looseness={.55 if a - b > 5 else .8}'
            L.append(rf'\draw[->,vurgu] ({ad}c{a}.north) to[{aci}] ({ad}c{b}.north);')
        for n, b in enumerate(bak):
            L.append(rf'\node[ii] at ({b * .98:.2f},{y0 - 1:.2f}) {{$i={n}$}};')
    return '\n'.join(L)


def resim(govde, opt=HUC):
    return r'\sigdir{\begin{tikzpicture}[' + opt + ']\n' + govde + '\n\\end{tikzpicture}}'


def hesap(yontem, k, bak, once, m, R):
    """Her deneme için bir satır: formül, hücre, dolu/boş."""
    s = []
    for i, L in enumerate(bak):
        ek = {'dog': f'{i}', 'kar': f'{i}^2', 'cift': rf'{i}\cdot {h2(k, R) if R else 0}'}[yontem]
        dur = r'\textbf{boş, yerleştir}' if once[L] in (None, SIL) else f'dolu ({once[L]})'
        s.append(rf'i={i}:\quad & ({k % m}+{ek})\bmod {m}={L} && \text{{{dur}}}')
    return '\\[\\begin{aligned}\n' + '\\\\\n'.join(s) + '\n\\end{aligned}\\]'


for y in AD:
    for n, a in enumerate(COZ[y], 1):
        yaz(f'{y}_adim{n}', resim(serit(a['T'], a['bak'], 'yer')))
        yaz(f'{y}_hesap{n}', hesap(y, a['k'], a['bak'], a['once'], M, R))


def slayt_tablo(adimlar, m):
    """Slayttaki 'After 89, After 18, ...' tablosu (sütun başlığı +89, +18); o adımda yazılan anahtar kırmızı."""
    L = [r'\begin{tabular}{c ' + 'c ' * len(adimlar) + '}', r'\toprule Hücre & ' +
         ' & '.join(f"$+{a['k']}$" for a in adimlar) + r'\\\midrule']
    for i in range(m):
        h = [str(i)]
        for a in adimlar:
            x = a['T'][i]
            h.append('' if x is None else rf'\vurg{{{x}}}' if x == a['k'] else str(x))
        L.append(' & '.join(h) + r'\\')
    return '\n'.join(L + [r'\bottomrule', r'\end{tabular}'])


def cozum_tablo(yontem, adimlar, m, R):
    cift = yontem == 'cift'
    L = [r'\begin{tabular}{c c ' + ('c ' if cift else '') + 'l c c}', r'\toprule Anahtar & $h(K)$ & ' + ('$h_2(K)$ & ' if cift else '') +
         r'Bakılan hücreler & Yeri & Bakış\\\midrule']
    for a in adimlar:
        k = a['k']
        b = r'\to '.join(map(str, a['bak'][:-1] + [rf"\mathbf{{{a['bak'][-1]}}}"]))
        L.append(f"{k} & {k % m} & " + (f'{h2(k, R)} & ' if cift else '') + rf"${b}$ & {a['bak'][-1]} & {len(a['bak'])}\\")
    return '\n'.join(L + [r'\bottomrule', r'\end{tabular}'])


for y in AD:
    yaz(f'{y}_slayt', slayt_tablo(COZ[y], M))
    yaz(f'{y}_tablo', cozum_tablo(y, COZ[y], M, R))

# ------------------------------------------------------------------ arama ve silme
for y in AD:                                                              # 69'u ara, 79'u ara
    T = COZ[y][-1]['T']
    b, var = ara(T, 69, y, R)
    assert var
    yaz(f'{y}_ara69', resim(serit(T, b, 'yer')))
    b, var = ara(T, 79, y, R)
    assert not var
    yaz(f'{y}_ara79', resim(serit(T, b, 'bak')))
    print(f'{AD[y]:13} 79 aranırsa: {b} -> yok (boş hücre)')
assert ara(COZ['kar'][-1]['T'], 69, 'kar', R)[0] == [9, 0, 3]              # hoca, video 21 53:01


def sil_resmi(yontem, silinen, aranan):
    T = COZ[yontem][-1]['T'][:]
    j = T.index(silinen)
    yan, isa = T[:], T[:]
    yan[j], isa[j] = None, SIL
    b1, v1 = ara(yan, aranan, yontem, R)
    b2, v2 = ara(isa, aranan, yontem, R)
    assert not v1 and v2                                                  # boşaltınca kaybolur, bayrakla bulunur
    print(f'{AD[yontem]:13} {silinen} silinip {aranan} aranırsa: boşaltınca {b1} yok, DELETED ile {b2} var')
    yaz(f'{yontem}_sil', resim(
        rf'\node[anchor=west,font=\small\bfseries,text=vurgu] at (-.5,{2.05 if len(b1) > 1 else .95}) {{Yanlış: {j}. hücre boşaltıldı, {aranan} bulunamadı}};' + '\n' +
        serit(yan, b1, 'bak', ad='a') + '\n' +
        rf'\node[anchor=west,font=\small\bfseries,text=yesil] at (-.5,-1.75) {{Doğru: {j}. hücreye DELETED yazıldı, {aranan} bulundu}};' + '\n' +
        serit(isa, b2, 'yer', y0=-4.05, ad='b')))
    return T


sil_resmi('dog', 89, 49)
sil_resmi('kar', 49, 69)
sil_resmi('cift', 89, 69)

# ------------------------------------------------------------------ karşılaştırma
g = []
for n, y in enumerate(AD):
    T, y0 = COZ[y][-1]['T'], -1.45 * n
    g.append(rf'\node[anchor=east,font=\small\bfseries] at (-.7,{y0}) {{{AD[y]}}};')
    for i, x in enumerate(T):
        st = 'h' if x is None else 'yer' if x in (49, 58, 69) else 'dolu'
        g.append(rf"\node[{st}] at ({i * .98:.2f},{y0}) {{{'' if x is None else x}}};")
        g.append(rf'\node[no] at ({i * .98:.2f},{y0 - .55:.2f}) {{{i}}};')
yaz('karsilastir', resim('\n'.join(g)))
L = [r'\begin{tabular}{c l l l}', r'\toprule Anahtar & Doğrusal & Karesel & Çift hashing\\\midrule']
for n, k in enumerate(ANAHTAR):
    L.append(f'{k} & ' + ' & '.join('$' + r'\to '.join(map(str, COZ[y][n]['bak'])) + '$' for y in AD) + r'\\')
top = [sum(len(a['bak']) for a in COZ[y]) for y in AD]
assert top == [12, 10, 8]
L.append(r'\midrule Toplam bakış & ' + ' & '.join(rf'\textbf{{{t}}}' for t in top) + r'\\')
yaz('karsilastir_tablo', '\n'.join(L + [r'\bottomrule', r'\end{tabular}']))

# aynı ilk hücreye düşen üç anahtarın araştırma sırası (ikincil kümeleme)
L = [r'\begin{tabular}{c c l l}', r'\toprule Anahtar & İlk hücre & Karesel sıra & Çift hashing sırası\\\midrule']
for k in (89, 49, 69):
    L.append(f'{k} & {k % M} & ' + ' & '.join('$' + r',\ '.join(map(str, sira(y, k, M, R, 4))) + r',\dots$' for y in ('kar', 'cift')) + r'\\')
yaz('ikincil', '\n'.join(L + [r'\bottomrule', r'\end{tabular}']))
L = [r'\begin{tabular}{c c c c c}', r'\toprule İlk hücre & $i=0$ & $i=1$ & $i=2$ & $i=3$\\\midrule']
for k in (30, 29):
    L.append(f'{k} & ' + ' & '.join(map(str, sira('kar', k, 101, 0, 4))) + r'\\')
yaz('kar101', '\n'.join(L + [r'\bottomrule', r'\end{tabular}']))

# metinde geçen iddialar
s9 = sira('kar', 9, 10, 0)
assert s9[:6] == [9, 0, 3, 8, 5, 4] and set(range(10)) - set(s9) == {1, 2, 6, 7}
for m in (5, 7, 11, 13, 101):                                             # asal m: ilk (m+1)/2 deneme farklı hücre
    assert all(len(set(sira('kar', k, m, 0, (m + 1) // 2))) == (m + 1) // 2 for k in range(m))
assert set(sira('cift', 58, 10, 7)) == {8, 3} and set(sira('cift', 0, 10, 5)) == {0, 5}
for m in (11, 13, 101):                                                   # asal m, R < m asal: bütün hücreler gezilir
    for r in (3, 5, 7):
        assert all(len(set(sira('cift', k, m, r))) == m for k in range(500))
assert 7 + 4 % 7 == 11 and all(1 <= h2(k, 7) <= 7 for k in range(200))
print('m=10 karesel, 9\'dan başlayınca hiç bakılmayan hücreler:', sorted(set(range(10)) - set(s9)))

# ------------------------------------------------------------------ neden asal: 10'un katları
CIZ = (r'every node/.style={font=\small},kv/.style={draw,minimum width=8mm,minimum height=5.4mm,inner sep=0pt,fill=acik},'
       r'dg/.style={draw,rounded corners=2pt,minimum width=9.5mm,minimum height=4.9mm,inner sep=1pt,fill=ana!12},'
       r'yni/.style={dg,fill=yesil!35,very thick},ctk/.style={dg,fill=turuncu!45,very thick},nl/.style={font=\scriptsize,text=gri},>=Stealth,semithick')


def zincir_govde(T, x0=0, on='', yeni=(), renk='yni', baslik='', adlar=None, adim=1.35, genis=''):
    L = [rf'\node[font=\small\bfseries,anchor=west] at ({x0 - .4:.2f},.62) {{{baslik}}};'] if baslik else []
    for i, z in enumerate(T):
        yy = -.6 * i
        L.append(rf'\node[kv] ({on}k{i}) at ({x0},{yy:.2f}) {{{adlar[i] if adlar else i}}};')
        onceki = f'{on}k{i}'
        for n, v in enumerate(z):
            x = x0 + 1.35 + adim * n
            st = renk if v in yeni else 'dg'
            L.append(rf'\node[{st}{genis}] ({on}n{i}_{n}) at ({x:.2f},{yy:.2f}) {{{v}}};')
            L.append(rf'\draw[->] ({onceki}) -- ({on}n{i}_{n});')
            onceki = f'{on}n{i}_{n}'
        if not z:
            L.append(rf'\node[nl,anchor=west] at ({x0 + .55:.2f},{yy:.2f}) {{NULL}};')
    return '\n'.join(L)


KAT = [10, 20, 30, 40, 50, 60]
Z10, Z11 = zincir(KAT, 10, 'son')[-1][2], zincir(KAT, 11, 'son')[-1][2]
assert max(map(len, Z10)) == 6 and max(map(len, Z11)) == 1
yaz('asal', resim(zincir_govde(Z10, 0, 'a', KAT, 'ctk', '$m=10$: hepsi 0. kovada', adim=1.2) + '\n' +
                  zincir_govde(Z11, 10, 'b', KAT, 'yni', '$m=11$ (asal): dağıldı'), CIZ))

# hocanın 29 harf kovası (adlar bizim, kural hocanın)
ALFABE = 'ABCÇDEFGĞHIİJKLMNOÖPRSŞTUÜVYZ'
assert len(ALFABE) == 29 and asal(29)
isim = ['Ahmet', 'Ayşe', 'Burak', 'Can', 'Ali', 'Mehmet', 'Zeynep']
kova = [[] for _ in ALFABE]
for s in isim:
    kova[ALFABE.index(s[0])].append(s)
goster = ['A', 'B', 'C', 'M', 'Z']
g = [r'\node[draw,rounded corners=3pt,align=center,fill=turuncu!18,inner sep=5pt] (l) at (-6.6,-1.2) {' + r'\\ '.join(isim) + '};',
     r'\node[draw,very thick,align=center,fill=violet!10,minimum width=24mm,minimum height=13mm] (e) at (-3.1,-1.2) {hash fonksiyonu\\ (elek):\\ ilk harfe bak};']
g.append(zincir_govde([kova[ALFABE.index(c)] for c in goster], 0, 'h', adlar=goster, adim=1.55, genis=',minimum width=13mm'))
g.append(r'\draw[->,thick] (l) -- (e);' + '\n' + '\n'.join(rf'\draw[->,vurgu] (e.east) to[out=0,in=180] (hk{i}.west);' for i in range(len(goster))))
yaz('elek', resim('\n'.join(g), CIZ))

# ------------------------------------------------------------------ ayrı zincirleme
yaz('zin_adim1', resim(zincir_govde(ZBAS[5][2], yeni=KARE[:6]), CIZ))
yaz('zin_adim2', resim(zincir_govde(ZBAS[6][2], yeni=[36], renk='ctk'), CIZ))
yaz('zin_son', resim(zincir_govde(ZBAS[9][2], yeni=[36, 49, 64, 81]), CIZ))
L = [r'\begin{tabular}{c c c l}', r'\toprule Anahtar & $K\bmod 10$ & Kova boş mu? & Kovanın yeni zinciri\\\midrule']
for n, (k, b, T) in enumerate(ZBAS):
    eski = ZBAS[n - 1][2][b] if n else []
    L.append(rf"{k} & {b} & {'boş' if not eski else 'dolu, çarpışma'} & ${r'\to '.join([rf'\mathbf{{{T[b][0]}}}'] + list(map(str, T[b][1:])))}$\\")
yaz('zin_tablo', '\n'.join(L + [r'\bottomrule', r'\end{tabular}']))
bas = [z[:] for z in ZBAS[9][2]]
son = [z[:] for z in ZBAS[9][2]]
for k in (11, 77):
    bas[k % 10].insert(0, k)
    son[k % 10].append(k)
yaz('zin_fark', resim(zincir_govde(bas, 0, 'a', (11, 77), 'yni', 'Slayt: listenin başına') + '\n' +
                      zincir_govde(son, 6.8, 'b', (11, 77), 'ctk', 'Hoca: listenin sonuna'), CIZ))
assert bas[1] == [11, 81, 1] and son[1] == [81, 1, 11] and bas[7] == son[7] == [77]

# ------------------------------------------------------------------ metin anahtarları (slayt 10-11)
def metot1(s): return sum(map(ord, s))
def metot2(s): return ord(s[0]) + 27 * ord(s[1]) + 729 * ord(s[2])
def metot3(s): return sum(ord(s[len(s) - i - 1]) * 37 ** i for i in range(len(s)))


L = [r'\begin{tabular}{l c c c}', r'\toprule Anahtar & Metot 1 & Metot 2 & Metot 3\\\midrule']
for s in ('KAR', 'ARK'):
    L.append(rf"{s} & {metot1(s)} & {metot2(s)} $\to$ {metot2(s) % 10007} & {metot3(s)} $\to$ {metot3(s) % 10007}\\")
yaz('metin', '\n'.join(L + [r'\bottomrule', r'\end{tabular}']))
print('KAR:', [ord(c) for c in 'KAR'], metot1('KAR'), metot2('KAR'), metot3('KAR'))

# ------------------------------------------------------------------ alıştırmalar (çıkmış soru değil)
A1, A2 = [15, 8, 22, 10, 17, 4], [45, 34, 23, 7, 18, 12]
yaz('al1_bas', resim(zincir_govde(zincir(A1, 7, 'bas')[-1][2], 0, 'a', baslik='Başa ekleyince (slayt)') + '\n' +
                     zincir_govde(zincir(A1, 7, 'son')[-1][2], 7.4, 'b', baslik='Sona ekleyince (hoca)'), CIZ))
print('A1', zincir(A1, 7, 'bas')[-1][2], zincir(A1, 7, 'son')[-1][2])
ALC = {y: coz(y, A2, 11, 7) for y in AD}
for y in AD:
    yaz(f'al2_{y}', cozum_tablo(y, ALC[y], 11, 7))
    print('A2', AD[y], [(a['k'], a['bak']) for a in ALC[y]], ALC[y][-1]['T'], sum(len(a['bak']) for a in ALC[y]))
g = []
for n, y in enumerate(AD):
    y0 = -1.45 * n
    g.append(rf'\node[anchor=east,font=\small\bfseries] at (-.7,{y0}) {{{AD[y]}}};')
    for i, x in enumerate(ALC[y][-1]['T']):
        g.append(rf"\node[{'h' if x is None else 'dolu'}] at ({i * .98:.2f},{y0}) {{{'' if x is None else x}}};")
        g.append(rf'\node[no] at ({i * .98:.2f},{y0 - .55:.2f}) {{{i}}};')
yaz('al2_sonuc', resim('\n'.join(g)))
T = ALC['dog'][-1]['T'][:]
T[T.index(34)] = SIL
b12, v = ara(T, 12, 'dog', 7)
b56, v2 = ara(T, 56, 'dog', 7)
print('A3 34 silindi, 12:', b12, v, ' 56:', b56, v2)
assert v and not v2
yaz('al3', resim(serit(T, b12, 'yer')))

# ------------------------------------------------------------------ doğrusal eklemenin yürütme zamanı (hocanın sayımı)
def say(m, dolu):
    """Kod satırı -> kaç kez çalıştı. for: atama 1, kontrol ve artırma ayrı sayılır (Bölüm 2)."""
    c = {n: 0 for n in range(1, 8)}
    c[1] += 1
    i = 0
    c[2] += 1
    while True:
        c[2] += 1
        if not i < m:
            break
        c[3] += 1
        c[4] += 1
        if i >= dolu:
            c[5] += 1
            c[6] += 1
            return c
        i += 1
        c[2] += 1
    c[7] += 1
    return c


for m in (5, 10, 37):
    kotu, iyi = say(m, m), say(m, 0)
    assert kotu == {1: 1, 2: 2 * m + 2, 3: m, 4: m, 5: 0, 6: 0, 7: 1} and sum(kotu.values()) == 4 * m + 4
    assert iyi == {1: 1, 2: 2, 3: 1, 4: 1, 5: 1, 6: 1, 7: 0} and sum(iyi.values()) == 7
    assert max(sum(say(m, d).values()) for d in range(m + 1)) == 4 * m + 4

# ------------------------------------------------------------------ akış diyagramları
def akis(govde):
    return '\\begin{tikzpicture}[ak]\n' + govde.strip() + '\n\\end{tikzpicture}'


def akis_ekle(yontem):
    ilk = r'h = K mod m' + (r'\\ $h_2$ = R $-$ (K mod R)' if yontem == 'cift' else '')
    L_ = {'dog': 'L = (h + i) mod m', 'kar': r'L = (h + i$^2$) mod m', 'cift': r'L = (h + i $\cdot$ $h_2$) mod m'}[yontem]
    yok = 'Tablo dolu' if yontem == 'dog' else r'Boş yer\\ bulunamadı'
    return akis(rf'''
\node[basla] (b) {{Ekle(K)}};
\node[islem,below=of b,text width=40mm] (h) {{{ilk}}};
\node[dongu,below=9mm of h] (f) {{i = 0, 1, \dots, m$-$1}};
\node[islem,below=8mm of f,text width=40mm] (l) {{{L_}}};
\node[karar,below=7mm of l] (k) {{T[L] boş mu?}};
\node[islem,below=8mm of k,text width=40mm] (e) {{T[L] = K}};
\node[ekran,right=20mm of f] (y) {{{yok}}};
\node[dur,below=of e] (d) {{Bitir}};
\coordinate (R) at ($(l.west |- f.west)+(-9mm,0)$);
\draw[ok] (b)--(h); \draw[ok] (h)--(f); \draw[ok] (f)--node[right]{{Evet}}(l); \draw[ok] (l)--(k);
\draw[ok] (k)--node[right]{{Evet}}(e); \draw[ok] (e)--(d);
\draw[ok] (k.west)-|(R)--(f.west); \node[above left] at (k.west) {{Hayır}};
\draw[ok] (f)--node[above]{{Hayır}}(y); \draw[ok] (y.south)|-(d.east);''')


for y in AD:
    yaz(f'akis_{y}', akis_ekle(y))
yaz('akis_ara', akis(r'''
\node[basla] (b) {Ara(K)};
\node[islem,below=of b,text width=40mm] (h) {h = K mod m};
\node[dongu,below=9mm of h] (f) {i = 0, 1, \dots, m$-$1};
\node[islem,below=8mm of f,text width=40mm] (l) {L = (h + f(i)) mod m};
\node[karar,below=7mm of l] (k) {T[L] = K mi?};
\node[karar,below=9mm of k] (q) {T[L] boş mu?};
\node[ekran,right=22mm of k] (v) {K bulundu: L};
\node[ekran] (y) at (v |- q) {K tabloda yok};
\node[dur,right=12mm of y] (d) {Bitir};
\coordinate (R) at ($(l.west |- f.west)+(-9mm,0)$);
\draw[ok] (b)--(h); \draw[ok] (h)--(f); \draw[ok] (f)--node[right]{Evet}(l); \draw[ok] (l)--(k);
\draw[ok] (k)--node[above]{Evet}(v); \draw[ok] (k)--node[right]{Hayır}(q);
\draw[ok] (q)--node[above]{Evet}(y); \draw[ok] (q.west)-|(R)--(f.west); \node[above left] at (q.west) {Hayır};
\draw[ok] (v.east)-|(d.north); \draw[ok] (y)--(d);
\draw[ok] (f.east)--node[above,pos=.2]{Hayır}++(88mm,0)|-($(y.south)+(0,-6mm)$)-|(y.south);'''))
yaz('akis_sil', akis(r'''
\node[basla] (b) {Sil(K)};
\node[fonk,below=of b,text width=40mm] (a) {L = Ara(K)};
\node[karar,below=7mm of a] (k) {K bulundu mu?};
\node[islem,below=8mm of k,text width=40mm] (e) {T[L] = DELETED};
\node[ekran,right=18mm of k] (y) {K tabloda yok};
\node[dur,below=of e] (d) {Bitir};
\draw[ok] (b)--(a); \draw[ok] (a)--(k); \draw[ok] (k)--node[right]{Evet}(e); \draw[ok] (e)--(d);
\draw[ok] (k)--node[above]{Hayır}(y); \draw[ok] (y.south)|-(d.east);'''))
yaz('akis_zin_ekle', akis(r'''
\node[basla] (b) {ZincirEkle(K)};
\node[islem,below=of b,text width=46mm] (h) {b = K mod m\\ newNode$\to$data = K};
\node[karar,below=7mm of h] (k) {T[b] = NULL mi?};
\node[islem,below=9mm of k,text width=46mm] (e) {newNode$\to$next = NULL};
\node[islem,right=16mm of k,text width=46mm] (n) {newNode$\to$next = T[b]};
\node[islem,below=9mm of e,text width=46mm] (t) {T[b] = newNode};
\node[dur,below=of t] (d) {Bitir};
\draw[ok] (b)--(h); \draw[ok] (h)--(k); \draw[ok] (k)--node[right]{Evet}(e); \draw[ok] (e)--(t); \draw[ok] (t)--(d);
\draw[ok] (k)--node[above]{Hayır}(n); \draw[ok] (n.south)|-(t.east);'''))
yaz('akis_zin_sil', akis(r'''
\node[basla] (b) {ZincirSil(K)};
\node[islem,below=of b,text width=46mm] (h) {b = K mod m\\ prevNode = NULL\\ currNode = T[b]};
\node[karar,below=10mm of h] (w) {currNode var ve\\ data $\neq$ K ?};
\node[islem,below=9mm of w,text width=46mm] (g) {prevNode = currNode\\ currNode = currNode$\to$next};
\node[karar,right=20mm of w] (k) {currNode\\ = NULL mi?};
\node[ekran,right=14mm of k] (y) {K tabloda yok};
\node[karar,below=11mm of k] (p) {prevNode\\ = NULL mi?};
\node[islem,below=10mm of p,text width=40mm] (t) {T[b] = currNode$\to$next};
\node[islem,right=12mm of p,text width=46mm] (n) {prevNode$\to$next =\\ currNode$\to$next};
\node[islem,below=9mm of t,text width=40mm] (s) {delete currNode};
\node[dur,below=of s] (d) {Bitir};
\coordinate (R) at ($(g.west |- w.west)+(-7mm,0)$);
\coordinate (E) at ($(n.east)+(7mm,0)$);
\draw[ok] (b)--(h); \draw[ok] (h)--(w); \draw[ok] (w)--node[right]{Evet}(g);
\draw[ok] (g.south)--++(0,-3mm)-|(R)--(w.west);
\draw[ok] (w)--node[above]{Hayır}(k); \draw[ok] (k)--node[above]{Evet}(y); \draw[ok] (k)--node[right]{Hayır}(p);
\draw[ok] (p)--node[right]{Evet}(t); \draw[ok] (p)--node[above]{Hayır}(n); \draw[ok] (t)--(s); \draw[ok] (n.south)|-(s.east);
\draw[ok] (s)--(d); \draw[ok] (y.east)-|(E)|-(d.east);'''))
print('frag/d12_*.tex yazıldı:', len(list(HERE.glob('d12_*.tex'))))
