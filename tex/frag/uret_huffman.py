#!/usr/bin/env python3
"""Bölüm 13 (Huffman kodlama) tablolarını ve ağaçlarını algoritmayı çalıştırarak üretir.

Kullanım: python3 frag/uret_huffman.py      -> frag/d13_*.tex dosyalarını yazar
Sonuçlar 16 numaralı slaytın 4, 6, 7, 8, 12-18 ve 19. sayfalarıyla karşılaştırılır.

Bütün örneklerde tek kural:
  1. Bekleyen ağaçlar ağırlığa göre sıralı durur. Eşit frekanslı karakterler frekans tablosundaki sıradadır.
  2. Yeni ağaç, ağırlığı kendisine eşit olanların arkasına girer.
  3. İlk çıkan ağaç sola (0), ikinci çıkan sağa (1) konur.
"""
import random
from functools import lru_cache
from math import ceil, log2
from pathlib import Path

HERE = Path(__file__).resolve().parent
yazilan = []


def yaz(ad, metin, satir_ici=False):
    # satır içinde kullanılan parçanın sonundaki %, noktadan önce boşluk kalmasını önler
    (HERE / f'd13_{ad}.tex').write_text(metin.strip() + ('%\n' if satir_ici else '\n'), encoding='utf-8')
    yazilan.append(ad)


# ------------------------------------------------------------------ algoritma
class Dugum:
    def __init__(self, ad, agirlik, sol=None, sag=None):
        self.ad, self.w, self.sol, self.sag = ad, agirlik, sol, sag

    @property
    def yaprak(self):
        return self.sol is None and self.sag is None


# Türk alfabesi, büyük harf küçüğün hemen önünde; boşluk ve yeni satır en sonda
ALFABE = 'AaBbCcÇçDdEeFfGgĞğHhIıİiJjKkLlMmNnOoÖöPpRrSsŞşTtUuÜüVvYyZz'
ADI = {' ': 'sp', '\n': 'nl'}


def tablo(metin):
    """Adım 1: frekans tablosu. Alfabetik sıra, boşluk en sonda."""
    f = {}
    for c in metin:
        f[c] = f.get(c, 0) + 1
    return [(ADI.get(c, c), f[c]) for c in sorted(f, key=lambda c: (ALFABE.index(c) if c in ALFABE else 999, c))]


def ekle(Q, T, one=False):
    """Sıralı listeye ekle: eşitlerin arkasına (one=True: önüne). Kaç ağaca bakıldığını döndürür."""
    i = 0
    while i < len(Q) and (Q[i].w < T.w or (Q[i].w == T.w and not one)):
        i += 1
    Q.insert(i, T)
    return min(i + 1, len(Q) - 1)


def slayt_yeri(A, B, sira):
    """Slayt 12-17'deki sol/sağ seçimi (yalnız ilk örneği slaytla karşılaştırmak için)."""
    if A.yaprak and B.yaprak:
        return (A, B) if sira[A.ad] < sira[B.ad] else (B, A)
    if A.yaprak != B.yaprak:
        return (B, A) if A.yaprak else (A, B)
    return (A, B) if A.w > B.w else (B, A)


def huffman(frekans, one=False, slayt=False):
    """Adım 2-5. Adımların listesi: önceki sıra, sol, sağ, yeni ağaç, sonraki sıra."""
    Q, adim, sira = [], [], {k: i for i, (k, _) in enumerate(frekans)}
    for k, f in frekans:
        ekle(Q, Dugum(k, f))
    ilk = Q[:]
    while len(Q) > 1:
        once = Q[:]
        A, B = Q.pop(0), Q.pop(0)
        if slayt:
            A, B = slayt_yeri(A, B, sira)
        T = Dugum(f'T{len(adim) + 1}', A.w + B.w, A, B)
        ekle(Q, T, one)
        adim.append(dict(once=once, A=A, B=B, T=T, sonra=Q[:]))
    return ilk, adim, Q[0]


def kodlar(d, yol=''):
    """Adım 6: sol 0, sağ 1."""
    if d.yaprak:
        return {d.ad: yol}
    return {**(kodlar(d.sol, yol + '0') if d.sol else {}), **(kodlar(d.sag, yol + '1') if d.sag else {})}


def toplam(frekans, K):
    return sum(f * len(K[k]) for k, f in frekans)


def kodla(metin, K):
    return ''.join(K[ADI.get(c, c)] for c in metin)


def coz(kok, bitler):
    """Kod çözme: 0'da sola, 1'de sağa; yaprakta yaz ve köke dön."""
    d, cikti, iz = kok, [], []
    for n, b in enumerate(bitler, 1):
        d = d.sol if b == '0' else d.sag
        assert d is not None, 'geçersiz kod'
        iz.append((n, b, d))
        if d.yaprak:
            cikti.append(d.ad)
            d = kok
    assert d is kok, 'yarım kod'
    return cikti, iz


def onek_yok(K):
    v = list(K.values())
    return not any(i != j and b.startswith(a) for i, a in enumerate(v) for j, b in enumerate(v))


def en_az_bit(frekanslar):
    """Bağımsız yol: Huffman'ı kullanmadan, bütün tam ikili ağaçların yaprak derinliklerini dener."""
    f = tuple(sorted(frekanslar, reverse=True))

    @lru_cache(None)
    def ara(i, uc):                       # i karakter yerleşti, bu derinlikte uc düğüm açık
        kalan = len(f) - i
        if uc == kalan:
            return 0 if kalan == 0 else sum(f[i:])   # hepsi burada yaprak (bu seviyenin maliyeti)
        if uc == 0 or uc > kalan:
            return float('inf')
        # y tanesi yaprak olur, kalanı ikiye ayrılır; bu seviye her yerleşmemiş karaktere 1 bit ekler
        return sum(f[i:]) + min(ara(i + y, 2 * (uc - y)) for y in range(uc))
    return ara(0, 2)


def dogrula(ad, frekans, metin=None):
    ilk, adim, kok = huffman(frekans)
    K = kodlar(kok)
    t = toplam(frekans, K)
    assert kok.w == sum(f for _, f in frekans) and len(adim) == len(frekans) - 1
    assert onek_yok(K) and t == sum(a['T'].w for a in adim) == en_az_bit([f for _, f in frekans])
    for a in adim:                        # her adımda gerçekten en küçük iki ağırlık seçildi
        assert sorted([a['A'].w, a['B'].w]) == sorted(x.w for x in a['once'])[:2]
    metin = metin or ''.join({'sp': ' ', 'nl': '\n'}.get(k, k) * f for k, f in frekans)
    assert coz(kok, kodla(metin, K))[0] == [ADI.get(c, c) for c in metin]
    assert len(kodla(metin, K)) == t
    for one, sl in ((True, False), (False, True), (True, True)):
        assert toplam(frekans, kodlar(huffman(frekans, one, sl)[2])) == t
    for _ in range(400):                  # rastgele eşitlik ve sol/sağ seçimi: toplam bit hiç değişmiyor
        Q = [Dugum(k, f) for k, f in frekans]
        while len(Q) > 1:
            random.shuffle(Q)
            Q.sort(key=lambda d: d.w)
            A, B = Q.pop(0), Q.pop(0)
            Q.append(Dugum('', A.w + B.w, A, B))
        assert toplam(frekans, kodlar(Q[0])) == t
    sabit = ceil(log2(len(frekans)))
    print(f'{ad:10} {len(frekans)} karakter, {kok.w} harf, sabit {sabit}x{kok.w}={sabit * kok.w}, Huffman {t}  {K}')
    return dict(ilk=ilk, adim=adim, kok=kok, K=K, top=t, f=frekans, metin=metin, sabit=sabit * kok.w, k=sabit)


# ------------------------------------------------------------------ çizim
STIL = (r'every node/.style={font=\footnotesize},ic/.style={circle,draw,fill=ana!10,minimum size=6.4mm,inner sep=0pt,font=\scriptsize},'
        r'ha/.style={circle,draw,fill=turuncu!14,minimum size=6.4mm,inner sep=0pt},yic/.style={ic,fill=yesil!32,very thick},'
        r'yha/.style={ha,fill=yesil!14,thick},sic/.style={ic,fill=turuncu!50,very thick},'
        r'sha/.style={ha,fill=turuncu!50,very thick},ag/.style={font=\scriptsize,text=vurgu,inner sep=0.6pt},'
        r'bit/.style={font=\scriptsize,text=ana,fill=white,inner sep=0.8pt},thick')


def yerlesim(d, x0, dx, D, yy=0):
    """Yapraklar soldan sağa eşit aralıklı, iç düğüm çocuklarının ortasında (animasyonla aynı yerleşim)."""
    P = {}

    def git(n, der):
        nonlocal x0
        if n.yaprak:
            x, x0 = x0, x0 + dx
        else:
            xs = [git(c, der + 1) for c in (n.sol, n.sag) if c]
            x = sum(xs) / len(xs) if len(xs) == 2 else xs[0] + (dx / 2 if n.sol else -dx / 2)
        P[n] = (x, yy - D * der)
        return x
    git(d, 0)
    return P, x0


def agac(kokler, yeni=(), secili=(), bit=False, dx=.78, D=1.0, agirlik=True, bosluk=.22, yol=(), ad=True, on='n'):
    L, x0, no = [], 0, {}
    for kok in kokler:
        P, x0 = yerlesim(kok, x0, dx, D)
        x0 += bosluk
        yk = kok in yeni
        solda = {n.sol for n in P if n.sol}
        for n, (x, y) in P.items():
            no[n] = f'{on}{len(no)}'
            on_ek = 's' if kok in secili or n in yol else 'y' if yk else ''
            st = on_ek + ('ha' if n.yaprak else 'ic')
            L.append(rf"\node[{st}] ({no[n]}) at ({x:.2f},{y:.2f}) {{{n.ad if ad or n.yaprak else ''}}};")
            if agirlik:
                if n.yaprak:
                    L.append(rf'\node[ag,anchor=north] at ({no[n]}.south) {{{n.w}}};')
                elif n in solda:      # sol çocuk: üstteki kenarla çakışmasın diye dış tarafa
                    L.append(rf'\node[ag,anchor=south east] at ({no[n]}.140) {{{n.w}}};')
                else:
                    L.append(rf'\node[ag,anchor=south west] at ({no[n]}.40) {{{n.w}}};')
        for n in P:
            for c, b in ((n.sol, 0), (n.sag, 1)):
                if c:
                    renk = 'vurgu,very thick' if c in yol else 'yesil' if yk and not bit else ''
                    L.append(rf'\draw[{renk}] ({no[n]})--' + (rf'node[bit]{{{b}}}' if bit else '') + f'({no[c]});')
    return r'\sigdir{\begin{tikzpicture}[' + STIL + ']\n' + '\n'.join(L) + '\n\\end{tikzpicture}}'


def liste(Q, kalin=2):
    """Bekleyen ağaçlar: ad:ağırlık. İlk ikisi (seçilecekler) kalın."""
    return ', '.join(rf'\textbf{{{d.ad}:{d.w}}}' if i < kalin else f'{d.ad}:{d.w}' for i, d in enumerate(Q))


def adim_tablo(S):
    L = [r'\begin{tabularx}{\linewidth}{c X c c l}',
         r'\toprule Adım & Bekleyen ağaçlar & Sol & Sağ & Yeni\\\midrule']
    for i, a in enumerate(S['adim'], 1):
        L.append(f"{i} & {liste(a['once'])} & {a['A'].ad} & {a['B'].ad} & ${{T_{{{i}}}={a['T'].w}}}$\\\\")
    L.append(rf"son & {liste(S['adim'][-1]['sonra'], 0)} & & & bitti\\")
    return '\n'.join(L + [r'\bottomrule', r'\end{tabularx}'])


def kod_tablo(S, ek=None, ek_ad=''):
    L = [r'\begin{tabular}{c c l c c' + (' l' if ek else '') + '}',
         r'\toprule Karakter & Frekans & Kod & Uzunluk & Toplam bit' + (f' & {ek_ad}' if ek else '') + r'\\\midrule']
    for k, f in S['f']:
        c = S['K'][k]
        L.append(rf'{k} & {f} & \texttt{{{c}}} & {len(c)} & {f * len(c)}' + (rf' & \texttt{{{ek[k]}}}' if ek else '') + r'\\')
    L.append(rf"\midrule Toplam & {S['kok'].w} & & & \textbf{{{S['top']}}}" + (' & ' if ek else '') + r'\\')
    return '\n'.join(L + [r'\bottomrule', r'\end{tabular}'])


def frekans_tablo(f, parca=20):
    """Slayt 19'daki gibi yatay: karakterler üstte, frekanslar altta."""
    L = []
    for i in range(0, len(f), parca):
        p = f[i:i + parca]
        L.append(r'\begin{tabular}{l ' + 'c ' * len(p) + '}\n' + r'\toprule Karakter & ' + ' & '.join(k for k, _ in p) +
                 r'\\' + '\nFrekans & ' + ' & '.join(str(n) for _, n in p) + r'\\\bottomrule' + '\n' + r'\end{tabular}')
    return '\n\n'.join(L)


def bit_dizisi(metin, K, satir=9):
    """Kodlanmış metin: her karakterin kodu ayrı grup."""
    p = [rf'\texttt{{{K[ADI.get(c, c)]}}}' for c in metin]
    return ' '.join(p)


# ------------------------------------------------------------------ slayt 4, 6, 7, 8
S4 = [('a', 10), ('e', 15), ('i', 12), ('s', 3), ('t', 4), ('sp', 13), ('nl', 1)]
F4 = dict(S4)
SABIT = {'a': '000', 'e': '001', 'i': '010', 's': '011', 't': '100', 'sp': '101', 'nl': '110'}     # slayt 4
EN_IYI = {'a': '001', 'e': '01', 'i': '10', 's': '00000', 't': '0001', 'sp': '11', 'nl': '00001'}  # slayt 8, 18


def koddan(K, F):
    kok = Dugum('', 0)
    for k, c in K.items():
        d = kok
        for b in c[:-1]:
            y = 'sol' if b == '0' else 'sag'
            if getattr(d, y) is None:
                setattr(d, y, Dugum('', 0))
            d = getattr(d, y)
        setattr(d, 'sol' if c[-1] == '0' else 'sag', Dugum(k, F[k]))

    def topla(d):
        if not d.yaprak:
            d.w = sum(topla(c) for c in (d.sol, d.sag) if c)
        return d.w
    topla(kok)
    return kok


SEVIYE = dict(SABIT, nl='11')                                                                      # slayt 7
A6, A7, A8 = (koddan(K, F4) for K in (SABIT, SEVIYE, EN_IYI))
assert kodlar(A6) == SABIT and kodlar(A7) == SEVIYE and kodlar(A8) == EN_IYI
assert sum(F4.values()) == 58 and [toplam(S4, K) for K in (SABIT, SEVIYE, EN_IYI)] == [174, 173, 146]
assert onek_yok(SABIT) and onek_yok(SEVIYE) and onek_yok(EN_IYI)
yaz('s6', agac([A6], bit=True, agirlik=False, dx=1.0, D=1.05, ad=False))
yaz('s7', agac([A7], bit=True, agirlik=False, dx=1.0, D=1.05, ad=False))
yaz('s8', agac([A8], bit=True, agirlik=False, dx=1.0, D=.95, ad=False))
yaz('s6_yol', agac([A6], bit=True, agirlik=False, dx=1.0, D=1.05, ad=False, yol=[A6.sol, A6.sol.sag, A6.sol.sag.sag]))
L = [r'\begin{tabular}{c c c c}', r'\toprule Karakter & Kod & Frekans & Toplam bit\\\midrule']
L += [rf'{k} & \texttt{{{SABIT[k]}}} & {f} & {3 * f}\\' for k, f in S4]
yaz('sabit', '\n'.join(L + [r'\midrule Toplam & & 58 & \textbf{174}\\\bottomrule', r'\end{tabular}']))
# slaytta metin yok, yalnız frekanslar var: aynı frekansları veren örnek metin (bizim)
METIN58 = 'site ise ata et asit eee iii aaa eee iii aaaa eee iii eee\n'
assert len(METIN58) == 58 and dict(tablo(METIN58)) == F4
assert [sum(len(K[ADI.get(c, c)]) for c in METIN58) for K in (SABIT, EN_IYI)] == [174, 146]
L = [r'\begin{tabular}{c l ' + 'c ' * len(S4) + '}', r'\toprule Sıra & Metin & ' + ' & '.join(k for k, _ in S4) + r'\\\midrule']
for i in range(0, 58, 20):
    p = METIN58[i:i + 20]
    g = r'\texttt{' + p.rstrip('\n').replace(' ', r'\_') + '}' + (r' \textbf{nl}' if p.endswith('\n') else '')
    say = [sum(ADI.get(c, c) == k for c in p) for k, _ in S4]
    L.append(rf"{i + 1}--{i + len(p)} & {g} & {' & '.join(map(str, say))}\\")
yaz('metin58', '\n'.join(L + [r'\midrule Toplam & 58 karakter & ' + ' & '.join(rf'\textbf{{{f}}}' for _, f in S4) + r'\\\bottomrule', r'\end{tabular}']))
L = [r'\begin{tabular}{c c l c l c c}', r'\toprule Karakter & Frekans & Sabit & Bit & Slayt 8 & Bit & Fark\\\midrule']
fark = []
for k, f in S4:
    x, y = f * 3, f * len(EN_IYI[k])
    fark.append(x - y)
    L.append(rf"{k} & {f} & \texttt{{{SABIT[k]}}} & {x} & \texttt{{{EN_IYI[k]}}} & {y} & ${x - y:+d}$\\".replace('$+0$', '$0$'))
assert fark == [0, 15, 12, -6, -4, 13, -2] and sum(fark) == 28                # tahtadaki farklar
yaz('s8_tablo', '\n'.join(L + [r'\midrule Toplam & 58 & & 174 & & \textbf{146} & $+28$\\\bottomrule', r'\end{tabular}']))

# kod çözme, slayt 7
BIT7 = '0100111100010110001000111'
cikti, iz = coz(A7, BIT7)
assert cikti == ['i', 's', 'nl', 'a', 'sp', 't', 'i', 'e', 'nl'] and len(BIT7) == 25
L = [r'\begin{tabular}{c l l c}', r'\toprule Sıra & Okunan bitler & Ağaçtaki yol & Karakter\\\midrule']
par, bas = [], 0
for n, b, d in iz:
    if d.yaprak:
        g = BIT7[bas:n]
        par.append(g)
        L.append(rf"{len(par)} & \texttt{{{g}}} & {', '.join('sol' if q == '0' else 'sağ' for q in g)} & \textbf{{{d.ad}}}\\")
        bas = n
assert ''.join(par) == BIT7
yaz('coz7', '\n'.join(L + [r'\bottomrule', r'\end{tabular}']))
yaz('coz7_parca', ' '.join(rf'\texttt{{{g}}}' for g in par), True)
yaz('coz7_yol', agac([A7], bit=True, agirlik=False, dx=1.0, D=1.05, ad=False, yol=[A7.sol, A7.sol.sag, A7.sol.sag.sol]))
print('slayt 7 dizisi:', ' '.join(par), cikti)
yanlis = []                                                                    # aynı dizi slayt 8 ağacıyla okunursa
d = A8
for b in BIT7:
    d = d.sol if b == '0' else d.sag
    if d.yaprak:
        yanlis.append(d.ad)
        d = A8
print('  aynı dizi slayt 8 ağacıyla:', yanlis, 'yarım kaldı' if d is not A8 else '')
assert yanlis[:3] == ['e', 'a', 'sp']

# ------------------------------------------------------------------ slayt 10-18 örneği
O1 = dogrula('slayt 10', S4)
assert [a['T'].w for a in O1['adim']] == [4, 8, 18, 25, 33, 58]                # T1..T6
SLAYT_CIFT = [{'s', 'nl'}, {'T1', 't'}, {'T2', 'a'}, {'i', 'sp'}, {'e', 'T3'}, {'T4', 'T5'}]
assert [{a['A'].ad, a['B'].ad} for a in O1['adim']] == SLAYT_CIFT and O1['top'] == 146
O1s = huffman(S4, slayt=True)
assert kodlar(O1s[2]) == EN_IYI                                                # slayttaki yerleşimle slaytın kodları
assert {k: len(c) for k, c in O1['K'].items()} == {k: len(c) for k, c in EN_IYI.items()}
yaz('o1_ilk', agac(O1['ilk']))
for i, a in enumerate(O1['adim'], 1):
    yaz(f'o1_adim{i}', agac(a['sonra'], yeni=[a['T']], bit=i == 6, dx=.86 if i < 6 else 1.0))
    yaz(f'o1_sira{i}', liste(a['once']), True)
yaz('o1_tablo', adim_tablo(O1))
yaz('o1_kod', kod_tablo(O1, EN_IYI, 'Slaytın kodu'))
yaz('o1_slayt', agac([O1s[2]], bit=True, dx=1.0))

# ------------------------------------------------------------------ slayt 19 örneği
METIN2 = 'veri yapıları ve algoritmalar'
S19 = [('g', 1), ('m', 1), ('o', 1), ('p', 1), ('t', 1), ('y', 1), ('e', 2), ('i', 2), ('ı', 2), ('v', 2), ('l', 3), ('sp', 3), ('r', 4), ('a', 5)]
assert dict(tablo(METIN2)) == dict(S19)
O2 = dogrula('slayt 19', S19, METIN2)
TAHTA = {'g': '11000', 't': '0000', 'y': '0001', 'e': '1000', 'l': '001', 'sp': '010', 'r': '011', 'a': '111'}   # ders fotoğrafı
assert all(O2['K'][k] == c for k, c in TAHTA.items()) and (O2['sabit'], O2['top']) == (116, 105)
yaz('o2_frekans', frekans_tablo(S19, 14))
yaz('o2_tablo', adim_tablo(O2))
yaz('o2_kod', kod_tablo(O2))
yaz('o2_bit', bit_dizisi(METIN2, O2['K']))


def orman(S, kac, yeni, **kw):
    """kac. birleştirmeden sonraki sıra; yeni: bu şekilde yeşil gösterilecek adımların numaraları."""
    return agac(S['adim'][kac - 1]['sonra'], yeni=[S['adim'][i - 1]['T'] for i in yeni], **kw)


yaz('o2_ilk', agac(O2['ilk'], dx=.72, bosluk=.08))
for n, (kac, yeni) in enumerate([(3, (1, 2, 3)), (6, (4, 5, 6)), (8, (7, 8)), (10, (9, 10)), (12, (11, 12))], 1):
    yaz(f'o2_orman{n}', orman(O2, kac, yeni, dx=.7, bosluk=.06, D=.95))
yaz('o2_son', agac([O2['kok']], yeni=[O2['kok']], bit=True, dx=.74, D=1.05))
art = sum(f for k, f in S19 if len(O2['K'][k]) == 3), sum(f for k, f in S19 if len(O2['K'][k]) == 5)
assert art == (15, 4) and 116 - 15 + 4 == 105

# yeni ağacı hep sıradaki karakterle birleştirme hatası (ağırlığa bakılmadan)
HATA = [2, 3, 4, 5, 6, 4, 6, 8, 14, 17, 20, 24, 29]
g = Dugum('', 2, Dugum('g', 1), Dugum('m', 1))
for k in 'opty':
    g = Dugum('', g.w + 1, g, Dugum(k, 1))
h = Dugum('', 4, Dugum('e', 2), Dugum('i', 2))
for k in 'ıv':
    h = Dugum('', h.w + 2, h, Dugum(k, 2))
g = Dugum('', 14, g, h)
for k, f in (('l', 3), ('sp', 3), ('r', 4), ('a', 5)):
    g = Dugum('', g.w + f, g, Dugum(k, f))
assert g.w == 29 and toplam(S19, kodlar(g)) == sum(HATA) == 142
print('ağırlığa bakmadan birleştirme hatası:', sum(HATA), 'bit (doğrusu 105)')

# ------------------------------------------------------------------ eşitlik: masası
S5 = tablo('masası')
O5 = dogrula('masası', S5, 'masası')
O5b = huffman(S5, one=True)
K5b = kodlar(O5b[2])
assert O5['top'] == toplam(S5, K5b) == 12 and sorted(map(len, O5['K'].values())) == [2, 2, 2, 2] and sorted(map(len, K5b.values())) == [1, 2, 3, 3]
print('  öteki seçim:', K5b)
yaz('es_kural', agac([O5['kok']], yeni=[O5['kok']], bit=True, dx=1.0))
yaz('es_oteki', agac([O5b[2]], secili=[O5b[2]], bit=True, dx=1.0))
L = [r'\begin{tabular}{c c l c l c}', r'\toprule Karakter & Frekans & Arkaya koyunca & Bit & Öne koyunca & Bit\\\midrule']
L += [rf"{k} & {f} & \texttt{{{O5['K'][k]}}} & {f * len(O5['K'][k])} & \texttt{{{K5b[k]}}} & {f * len(K5b[k])}\\" for k, f in S5]
yaz('es_tablo', '\n'.join(L + [r'\midrule Toplam & 6 & & \textbf{12} & & \textbf{12}\\\bottomrule', r'\end{tabular}']))

# ------------------------------------------------------------------ çıkmış soru: Hızlı Arabalarımız
CIK = 'Hızlı Arabalarımız'
F1, F2, F3 = tablo(CIK), tablo(CIK.replace('H', 'h').replace('A', 'a')), tablo('hızlı arabalar')
C1, C2, C3 = dogrula('H/h ayrı', F1, CIK), dogrula('H/h aynı', F2, 'hızlı arabalarımız'), dogrula('kısa', F3, 'hızlı arabalar')
assert C1['kok'].w == C2['kok'].w == 18 and C3['kok'].w == 14 and dict(F1)['sp'] == 1
yaz('c1_frekans', frekans_tablo(F1))
yaz('c1_tablo', adim_tablo(C1))
yaz('c1_kod', kod_tablo(C1))
yaz('c1_bit', bit_dizisi(CIK, C1['K']))
yaz('c1_ilk', agac(C1['ilk']))
print('C1 adımlar:', [(a['A'].ad, a['B'].ad, a['T'].w) for a in C1['adim']])
for n, (kac, yeni) in enumerate([(3, (1, 2, 3)), (5, (4, 5)), (7, (6, 7)), (8, (8,))], 1):
    yaz(f'c1_orman{n}', orman(C1, kac, yeni))
yaz('c1_son', agac([C1['kok']], yeni=[C1['kok']], bit=True, dx=.92, D=1.05))
yaz('c2_frekans', frekans_tablo(F2))
yaz('c2_tablo', adim_tablo(C2))
yaz('c2_son', agac([C2['kok']], yeni=[C2['kok']], bit=True, dx=.92, D=1.05))
yaz('c2_kod', kod_tablo(C2))
L = [r'\begin{tabular}{l c c c c}', r'\toprule Metin & Uzunluk & Farklı karakter & Sabit kod & Huffman\\\midrule']
for ad, S in (('Hızlı Arabalarımız (H, A ayrı)', C1), ('hızlı arabalarımız (hepsi küçük)', C2), ('hızlı arabalar', C3)):
    L.append(rf"{ad} & {S['kok'].w} & {len(S['f'])} & ${S['kok'].w}\cdot{S['k']}={S['sabit']}$ & \textbf{{{S['top']}}}\\")
yaz('c_karsi', '\n'.join(L + [r'\bottomrule', r'\end{tabular}']))

# ------------------------------------------------------------------ alıştırmalar (çıkmış soru değil)
AL1 = [('A', 5), ('B', 9), ('C', 12), ('D', 13), ('E', 16), ('F', 45)]
E1 = dogrula('alıştırma1', AL1)
yaz('al1_tablo', adim_tablo(E1))
yaz('al1_son', agac([E1['kok']], yeni=[E1['kok']], bit=True, dx=1.0))
yaz('al1_kod', kod_tablo(E1))
E2 = dogrula('kara kartal', tablo('kara kartal'), 'kara kartal')
yaz('al2_frekans', frekans_tablo(E2['f']))
yaz('al2_tablo', adim_tablo(E2))
yaz('al2_son', agac([E2['kok']], yeni=[E2['kok']], bit=True, dx=1.0))
yaz('al2_kod', kod_tablo(E2))
yaz('al2_bit', bit_dizisi('kara kartal', E2['K']), True)
K3 = {'A': '0', 'L': '10', 'K': '110', 'R': '111'}
A3 = koddan(K3, dict.fromkeys(K3, 1))
B3 = kodla('KARLA', K3)
assert ''.join(coz(A3, B3)[0]) == 'KARLA'
yaz('al3_agac', agac([A3], bit=True, agirlik=False, dx=1.0, ad=False))
yaz('al3_bit', rf'\texttt{{{B3}}}', True)
print('alıştırma 3:', B3, [K3[c] for c in 'KARLA'])
assert not onek_yok({'x': '1', 'y': '10', 'z': '0'}) and onek_yok({'x': '00', 'y': '01', 'z': '1'})

# ------------------------------------------------------------------ karmaşıklık: satır satır sayım
def say(frekans):
    """Kaba kodun 1-14. satırları kaç kez çalışır (Bölüm 2 kuralları); listeye eklerken kaç ağaca bakılır."""
    n, k = sum(f for _, f in frekans), len(frekans)
    c = {i: 0 for i in range(1, 15)}
    c[1] = 3 * n + 2                      # FrekansBul: for 2n+2, gövde n
    c[2] = 1
    c[3] = 2 * k + 2
    Q, bakis, enq, deq = [], 0, 0, 0
    for a, f in frekans:
        bakis += ekle(Q, Dugum(a, f))
        c[4] += 1
        enq += 1
    while True:
        c[5] += 1
        if not len(Q) > 1:
            break
        A, B = Q.pop(0), Q.pop(0)
        c[6] += 1; c[7] += 1; deq += 2
        T = Dugum('', A.w + B.w, A, B)
        c[8] += 1; c[9] += 1
        bakis += ekle(Q, T)
        c[10] += 1; enq += 1
    c[11] += 1; deq += 1

    def gez(d):
        c[12] += 1
        if not d.yaprak:
            gez(d.sol); gez(d.sag)
    gez(Q.pop())
    c[13], c[14] = 2 * n + 2, n
    assert c == {1: 3 * n + 2, 2: 1, 3: 2 * k + 2, 4: k, 5: k, 6: k - 1, 7: k - 1, 8: k - 1, 9: k - 1, 10: k - 1, 11: 1,
                 12: 2 * k - 1, 13: 2 * n + 2, 14: n} and enq == deq == 2 * k - 1
    return bakis, sum(c.values())


for k in (2, 5, 9, 14, 40):
    kotu = say([(str(i), 7) for i in range(k)])[0]                            # hepsi eşit: hep sona eklenir
    iyi = say([(str(i), 2 ** (k - i)) for i in range(k)])[0]                  # hep başa eklenir
    assert kotu == (k - 1) ** 2, (k, kotu)
    assert iyi == (k - 1) + max(0, k - 2), (k, iyi)
    for _ in range(200):
        r = say([(str(i), random.randint(1, 60)) for i in range(k)])
        assert iyi <= r[0] <= kotu
    n = 7 * k
    assert say([(str(i), 7) for i in range(k)])[1] == 6 * n + 11 * k + 2

# ------------------------------------------------------------------ akış diyagramları
def akis(govde):
    return '\\begin{tikzpicture}[ak]\n' + govde.strip() + '\n\\end{tikzpicture}'


yaz('akis_kur', akis(r'''
\node[basla] (b) {HuffmanAgaci(metin)};
\node[fonk,below=of b,text width=44mm] (f) {f = FrekansBul(metin)};
\node[islem,below=5mm of f,text width=44mm] (q0) {Q = boş öncelikli kuyruk};
\node[dongu,below=8mm of q0] (d1) {her farklı karakter c};
\node[islem,below=8mm of d1,text width=44mm] (e) {tek düğümlü ağaç yap:\\ karakter c, ağırlık f[c]\\ Q'ya ekle};
\node[karar] (w) at ($(d1.east)+(48mm,-19mm)$) {Q'da birden çok\\ ağaç var mı?};
\node[islem,below=9mm of w,text width=50mm] (m) {A = Q'dan en küçüğü çıkar\\ B = Q'dan en küçüğü çıkar};
\node[islem,below=6mm of m,text width=50mm] (t) {T.sol = A,\; T.sağ = B\\ T.ağırlık = A.ağırlık + B.ağırlık};
\node[islem,below=6mm of t,text width=50mm] (q) {T'yi Q'ya ekle};
\node[islem,above right=2mm and 10mm of w,text width=36mm] (k) {kök = Q'da kalan ağaç};
\node[dur,above=8mm of k] (s) {kök'ü döndür};
\coordinate (R) at ($(e.west |- d1.west)+(-5mm,0)$);
\coordinate (R2) at ($(q.west |- w.west)+(-5mm,0)$);
\draw[ok] (b)--(f); \draw[ok] (f)--(q0); \draw[ok] (q0)--(d1); \draw[ok] (d1)--node[right]{Evet}(e);
\draw[ok] (e.south)--++(0,-3mm)-|(R)--(d1.west);
\draw[ok] (d1.east)-|node[above,pos=.25]{Hayır}(w.north);
\draw[ok] (w)--node[right]{Evet}(m); \draw[ok] (m)--(t); \draw[ok] (t)--(q);
\draw[ok] (q.south)--++(0,-3mm)-|(R2)--(w.west);
\draw[ok] (w.east)-|node[below,pos=.25]{Hayır}(k.south); \draw[ok] (k)--(s);'''))
yaz('akis_yaz', akis(r'''
\node[basla] (b) {Kodla(metin)};
\node[fonk,below=of b,text width=44mm] (h) {kök = HuffmanAgaci(metin)};
\node[fonk,below=5mm of h,text width=44mm] (k) {KodYaz(kök, boş kod)};
\node[dongu,below=8mm of k] (d) {metindeki her karakter c};
\node[ekran,below=8mm of d] (y) {kod[c]'yi yaz};
\node[dur,right=20mm of d] (s) {Bitir};
\draw[ok] (b)--(h); \draw[ok] (h)--(k); \draw[ok] (k)--(d); \draw[ok] (d)--node[right]{Evet}(y);
\draw[ok] (y.south)--++(0,-3mm)-|($(d.west)+(-5mm,0)$)--(d.west); \draw[ok] (d)--node[above]{Hayır}(s);'''))
yaz('akis_kod', akis(r'''
\node[basla] (b) {KodYaz(d, yol)};
\node[karar,below=8mm of b] (k) {d yaprak mı?};
\node[islem,below=9mm of k,text width=46mm] (y) {kod[d.karakter] = yol};
\node[fonk,right=20mm of k,text width=46mm] (l) {KodYaz(d.sol, yol + ``0'')};
\node[fonk,below=7mm of l,text width=46mm] (r) {KodYaz(d.sağ, yol + ``1'')};
\node[dur,below=of y] (s) {Dön};
\draw[ok] (b)--(k); \draw[ok] (k)--node[right]{Evet}(y); \draw[ok] (y)--(s);
\draw[ok] (k)--node[above]{Hayır}(l); \draw[ok] (l)--(r); \draw[ok] (r.south)|-(s.east);'''))
yaz('akis_coz', akis(r'''
\node[basla] (b) {KodCoz(kök, bitler)};
\node[islem,below=of b,text width=30mm] (i) {d = kök};
\node[dongu,below=8mm of i] (f) {bitlerdeki her b};
\node[karar,below=8mm of f] (k) {b = 0 mı?};
\node[islem,below left=9mm and 7mm of k,text width=24mm] (l) {d = d.sol};
\node[islem,below right=9mm and 7mm of k,text width=24mm] (r) {d = d.sağ};
\node[karar,below=25mm of k] (q) {d yaprak mı?};
\node[ekran,below=8mm of q] (y) {d.karakter'i yaz};
\node[islem,below=6mm of y,text width=30mm] (z) {d = kök};
\node[dur,right=26mm of f] (s) {Bitir};
\coordinate (R) at ($(l.west |- f.west)+(-7mm,0)$);
\draw[ok] (b)--(i); \draw[ok] (i)--(f); \draw[ok] (f)--node[right]{Evet}(k); \draw[ok] (f)--node[above]{Hayır}(s);
\draw[ok] (k.west)-|node[above,pos=.25]{Evet}(l.north); \draw[ok] (k.east)-|node[above,pos=.25]{Hayır}(r.north);
\draw[ok] (l.south)--++(0,-3mm)-|(q.north); \draw[ok] (r.south)--++(0,-3mm)-|(q.north);
\draw[ok] (q)--node[right]{Evet}(y); \draw[ok] (y)--(z);
\draw[ok] (q.west)--node[above,pos=.2]{Hayır}(q.west -| R)--(R)--(f.west);
\draw[thick] (z.west)-|(q.west -| R);'''))

print('frag/d13_*.tex yazıldı:', len(yazilan))
