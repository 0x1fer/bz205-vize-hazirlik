#!/usr/bin/env python3
"""03 Sıralama bölümünün şekil ve tablolarını üretir (frag/d03_*.tex).

Yedi algoritmayı hocanın/slaytın koduyla çalıştırır, işlemleri hocanın kuralıyla sayar,
sonuçları slaytla, 02_Vize_Cozumleri'nin frag dosyalarıyla ve T(n) formülleriyle karşılaştırır.
Çalıştırma: python3 frag/uret_siralama.py [--json dosya]
Akış diyagramları (d03_akis_*.tex) elle yazılmıştır, bu betik onlara dokunmaz.
"""
import json
import re
import sys
from collections import Counter
from itertools import permutations
from math import log2
from pathlib import Path

HERE = Path(__file__).resolve().parent
ALF = 'ABCÇDEFGĞHIİJKLMNOÖPQRSŞTUÜVWXYZ'
assert len(ALF) == 32


def yaz(ad, metin):
    (HERE / f'd03_{ad}.tex').write_text(metin.strip() + '\n', encoding='utf-8')


def buyuk(s):
    return s.replace('i', 'İ').replace('ı', 'I').upper()


def K(x):
    """Karşılaştırma anahtarı: sayı kendisi, kelime harf sıraları."""
    return x if isinstance(x, int) else tuple(ALF.index(h) for h in buyuk(x))


def L(s):
    return [int(x) if re.fullmatch(r'\d+', x) else x for x in re.split(r'[,\s]+', s.strip())]


# =============================================================== algoritmalar (c: satır sayacı, iz: adımlar)
def araya_sokma(D, c=None, iz=None):
    D, c, n = D[:], Counter() if c is None else c, len(D)
    c['for'] += 1
    i = 1
    while True:
        c['for'] += 1
        if not i < n:
            break
        ekle, once, bak = D[i], D[:], []
        c['ekle'] += 1
        k = i - 1
        c['k0'] += 1
        while True:
            c['kos'] += 2
            if k >= 0:
                bak.append((k, D[k], K(ekle) <= K(D[k])))
            if not (k >= 0 and K(ekle) <= K(D[k])):
                break
            D[k + 1] = D[k]
            c['kay'] += 1
            k -= 1
            c['k--'] += 1
        D[k + 1] = ekle
        c['yer'] += 1
        if iz is not None:
            iz.append(dict(i=i, ekle=ekle, once=once, bak=bak, yer=k + 1, D=D[:]))
        i += 1
        c['for'] += 1
    return D


def secmeli(D, c=None, iz=None):
    D, c, n = D[:], Counter() if c is None else c, len(D)
    c['for'] += 1
    i = 0
    while True:
        c['for'] += 1
        if not i < n - 1:
            break
        enk, index, once, bak = D[n - 1], n - 1, D[:], []
        c['bas'] += 2
        c['jfor'] += 1
        j = i
        while True:
            c['jfor'] += 1
            if not j < n - 1:
                break
            c['if'] += 1
            gir = K(D[j]) < K(enk)
            bak.append((j, D[j], enk, gir))
            if gir:
                enk, index = D[j], j
                c['yeni'] += 2
            j += 1
            c['jfor'] += 1
        D[index] = D[i]
        D[i] = enk
        c['degis'] += 2
        if iz is not None:
            iz.append(dict(i=i, bas=once[-1], once=once, bak=bak, index=index, enk=enk, D=D[:]))
        i += 1
        c['for'] += 1
    return D


def kabarcik(D, c=None, iz=None, dur=None):
    D, c, n = D[:], Counter() if c is None else c, len(D)
    c['for'] += 1
    h = 0
    while True:
        c['for'] += 1
        if not h < n - 1 or h == dur:
            break
        c['kfor'] += 1
        k, adim = 0, []
        while True:
            c['kfor'] += 1
            if not k < n - 1 - h:
                break
            c['if'] += 1
            once, gir = D[:], K(D[k]) > K(D[k + 1])
            if gir:
                D[k], D[k + 1] = D[k + 1], D[k]
                c['degis'] += 3
            adim.append((k, once, gir, D[:]))
            k += 1
            c['kfor'] += 1
        if iz is not None:
            iz.append(dict(h=h, adim=adim, D=D[:]))
        h += 1
        c['for'] += 1
    return D


def birlesmeli(D, c=None, iz=None):
    D, c = D[:], Counter() if c is None else c

    def birlestir(ilk, orta, son):
        i, j, G, adim = ilk, orta + 1, [], []
        sol, sag = D[ilk:orta + 1], D[orta + 1:son + 1]
        c['b6'] += 3
        while True:
            c['b7'] += 2
            if not (i <= orta and j <= son):
                break
            c['b8'] += 1
            if K(D[i]) <= K(D[j]):
                adim.append((i - ilk, j - orta - 1, 'sol', D[i], D[j]))
                G.append(D[i])
                i += 1
            else:
                adim.append((i - ilk, j - orta - 1, 'sag', D[i], D[j]))
                G.append(D[j])
                j += 1
            c['b89'] += 1
        for ad, a, son_ in (('b10', i, orta), ('b11', j, son)):
            while a <= son_:
                c[ad] += 2
                G.append(D[a])
                a += 1
            c[ad] += 1
        m = len(G)
        c['b12'] += 1 + (m + 1) + m + m
        D[ilk:son + 1] = G
        if iz is not None:
            iz.append(('birlestir', ilk, orta, son, sol, sag, G[:], adim))

    def sirala(ilk, son):
        c['a1'] += 1
        if ilk < son:
            orta = (ilk + son) // 2
            c['a2'] += 1
            if iz is not None:
                iz.append(('bol', ilk, orta, son, D[ilk:son + 1]))
            c['a34'] += 2
            sirala(ilk, orta)
            sirala(orta + 1, son)
            c['a5'] += 1
            birlestir(ilk, orta, son)
    if D:
        sirala(0, len(D) - 1)
    return D


def kumeleme(D, c=None, iz=None):
    D, c, n = D[:], Counter() if c is None else c, len(D)
    H, kenar = [], []

    def ekle(x):
        H.append(x)
        i, yol, once = len(H) - 1, [], H[:]
        c['e678'] += 3
        while True:
            c['e9'] += 2
            e = (i - 1) // 2
            if not (i > 0 and K(H[i]) > K(H[e])):
                break
            H[i], H[e] = H[e], H[i]
            c['e10'] += 5
            yol.append((e, i))
            i = e
        if iz is not None:
            iz.append(dict(tur='ekle', x=x, once=once, yol=yol, H=H[:]))

    def kopar():
        kok, son = H[0], H.pop()
        c['k15'] += 3
        if H:
            H[0] = son
        once, i, yol = H[:], 0, []
        while True:
            c['k18'] += 1
            if not 2 * i + 1 < len(H):
                break
            b = 2 * i + 1
            c['k19'] += 1
            c['k20'] += 2
            if 2 * i + 2 < len(H) and K(H[2 * i + 2]) > K(H[b]):
                b = 2 * i + 2
                c['k21'] += 1
            c['k22'] += 1
            if K(H[i]) >= K(H[b]):
                c['k23'] += 1
                break
            H[i], H[b] = H[b], H[i]
            c['k24'] += 4
            yol.append((i, b))
            i = b
        if iz is not None:
            iz.append(dict(tur='kopar', kok=kok, son=son, once=once, yol=yol, H=H[:], kenar=[kok] + kenar))
        return kok
    c['m1'] += 2 * n + 2
    for x in D:
        c['m2'] += 1
        ekle(x)
    c['m3'] += 2 * n + 2
    for _ in range(n):
        c['m4'] += 1
        c['m5'] += 1
        kenar.insert(0, kopar())
    return kenar


def hizli(D, kural='son', c=None, iz=None):
    D, c = D[:], Counter() if c is None else c

    def bol_son(ilk, son, p, adim):
        """Pivot p'de; [ilk..p) taranır, büyükler sağa geçer (hocanın üç adımı)."""
        pivot, i, kalan = D[p], ilk, []
        while True:
            c['b6'] += 1
            if not i < p:
                break
            c['b7'] += 1
            if K(D[i]) > K(pivot):
                once = D[:]
                D[p] = D[i]
                D[i] = D[p - 1]
                D[p - 1] = pivot
                p -= 1
                c['b8'] += 4
                adim.append(dict(yon='sag', once=once, i=i, p=p + 1, yp=p, x=once[i], kalan=kalan, D=D[:]))
                kalan = []
            else:
                kalan.append(D[i])
                i += 1
                c['b10'] += 1
        return p, kalan

    def bol_bas(p, son, adim):
        """Pivot p'de; (p..son] taranır, küçük ve eşitler sola geçer."""
        pivot, i, kalan = D[p], p + 1, []
        while True:
            c['b6'] += 1
            if not i <= son:
                break
            c['b7'] += 1
            if K(D[i]) <= K(pivot):
                once = D[:]
                D[p] = D[i]
                D[i] = D[p + 1]
                D[p + 1] = pivot
                p += 1
                c['b8'] += 4
                adim.append(dict(yon='sol', once=once, i=i, p=p - 1, yp=p, x=once[i], kalan=kalan, D=D[:]))
                kalan = []
            else:
                kalan.append(D[i])
            i += 1
            c['b10'] += 1
        return p, kalan

    def bolumle(ilk, son):
        once, adim = D[:], []
        c['b5'] += 3
        if kural == 'son':
            pivot = D[son]
            p, kalan = bol_son(ilk, son, son, adim)
        elif kural == 'bas':
            pivot = D[ilk]
            p, kalan = bol_bas(ilk, son, adim)
        else:
            c['b5'] += 1                                      # i = p+1 ataması
            orta = (ilk + son) // 2
            pivot = D[orta]
            p, k1 = bol_son(ilk, son, orta, adim)
            p, k2 = bol_bas(p, son, adim)
            kalan = k1 + k2
        c['b11'] += 1
        if iz is not None:
            iz.append(dict(ilk=ilk, son=son, pivot=pivot, once=once, adim=adim, kalan=kalan, p=p, D=D[:]))
        return p

    def sirala(ilk, son):
        c['a1'] += 1
        if ilk < son:
            c['a2'] += 1
            p = bolumle(ilk, son)
            c['a34'] += 2
            sirala(ilk, p - 1)
            sirala(p + 1, son)
    sirala(0, len(D) - 1)
    return D


def radiks(D, c=None, iz=None, ek='son'):
    """Sayıda başa 0, kelimede sona (slaytta başa) A eklenir. Kovalar kuyruktur."""
    c = Counter() if c is None else c
    sayi, n = isinstance(D[0], int), len(D)
    d = max(len(str(x)) for x in D)
    if sayi:
        S, alf = [str(x).zfill(d) for x in D], '0123456789'
    else:
        S, alf = [(x + 'A' * (d - len(x))) if ek == 'son' else ('A' * (d - len(x)) + x) for x in map(buyuk, D)], ALF
    esle, k = {}, len(alf)
    for s, x in zip(S, D):
        esle.setdefault(s, []).append(x)
    c['r1'] += 2 * n + 2
    c['r2'] += n
    c['r3'] += 2 * d + 2
    ilk = S[:]
    for h in range(d, 0, -1):
        kova = {a: [] for a in alf}
        c['r4'] += 2 * n + 2
        for s in S:
            kova[s[h - 1]].append(s)
            c['r5'] += 1
        c['r6'] += 1
        c['r7'] += 2 * k + 2
        S = []
        for a in alf:
            c['r8'] += len(kova[a]) + 1
            c['r9'] += len(kova[a])
            c['r10'] += len(kova[a])
            S += kova[a]
        if iz is not None:
            iz.append(dict(h=h, gecis=d - h + 1, kova={a: v for a, v in kova.items() if v}, S=S[:], ilk=ilk))
    return [esle[s].pop(0) for s in S]


ALG = {'insertion': araya_sokma, 'selection': secmeli, 'bubble': kabarcik, 'merge': birlesmeli, 'heap': kumeleme,
       'quick': hizli, 'radix': radiks}


def say(f, D, **kw):
    c = Counter()
    f(D, c=c, **kw)
    return sum(c.values()), c


def iz(f, D, **kw):
    z = []
    S = f(D, iz=z, **kw)
    # radikste VANA ile VAN eşitlemeden sonra aynı görünür, giriş sırası korunur; bu yüzden eşitlenmiş hali karşılaştırılır
    d = max(len(str(x)) for x in D)
    E = [K(x) if isinstance(x, int) or f is not radiks else K(x + 'A' * (d - len(x))) for x in S]
    assert E == sorted(E) and sorted(map(str, S)) == sorted(map(str, D)) or kw.get('ek') == 'bas' or 'dur' in kw, (f.__name__, D, S)
    return z


# =============================================================== formüllerin doğrulanması
lg = lambda n: round(log2(n))
F = {
    'insertion': (lambda n: 7 * n - 5, lambda n: 2 * n * n + 5 * n - 5),
    'selection': (lambda n: (3 * n * n + 13 * n - 12) // 2, lambda n: (5 * n * n + 11 * n - 12) // 2),
    'bubble': (lambda n: (3 * n * n + 5 * n - 4) // 2, lambda n: 3 * n * n + n - 2),
    'merge': (lambda n: 6 * n * lg(n) + 15 * n - 14, lambda n: 7 * n * lg(n) + 13 * n - 12),
}
EN = {}
for ad, (iyi, kotu) in F.items():
    for n in ((2, 4, 8) if ad == 'merge' else range(2, 8)):
        T = [say(ALG[ad], list(p))[0] for p in permutations(range(1, n + 1))]
        T.append(say(ALG[ad], [5] * n)[0])
        EN[ad, n] = min(T), max(T)
        assert min(T) == iyi(n), (ad, n, min(T), iyi(n))
        assert max(T) == kotu(n) if ad != 'selection' else max(T) <= kotu(n), (ad, n, max(T), kotu(n))
for n in range(2, 8):                                             # hızlı: en kötü iki kuralda, en iyi n = 2^h - 1
    T = [say(hizli, list(p))[0] for p in permutations(range(1, n + 1))]
    TB = [say(hizli, list(p), kural='bas')[0] for p in permutations(range(1, n + 1))]
    assert max(T) == 3 * n * n + 7 * n - 9 and 2 * max(TB) == 7 * n * n + 13 * n - 18, (n, max(T), max(TB))
    assert say(hizli, list(range(1, n + 1)))[0] == (3 * n * n + 17 * n) / 2 - 9 == say(hizli, [4] * n)[0]
    assert say(hizli, list(range(n, 0, -1)), kural='bas')[0] == max(TB) == say(hizli, [4] * n, kural='bas')[0]
    assert say(hizli, list(range(1, n + 1)), kural='bas')[0] == (3 * n * n + 17 * n) / 2 - 9
    assert say(hizli, list(range(2, n + 1)) + [1])[0] == max(T)
    if n in (3, 7):
        assert min(T) == (n + 1) * (9 * lg(n + 1) - 8) / 2
        ORT = [p for p in permutations(range(1, n + 1)) if all(a['p'] * 2 == a['ilk'] + a['son'] for a in iz(hizli, list(p), kural='bas'))]
        assert ORT and {say(hizli, list(p), kural='bas')[0] for p in ORT} == {5 * (n + 1) * (lg(n + 1) - 1) + 1}
        print('  pivot başta hep ortanca, örnek', ORT[0], 5 * (n + 1) * (lg(n + 1) - 1) + 1)
        print(f'hızlı n={n}: en az {min(T)} (pivot sonda), {min(TB)} (pivot başta)')
assert say(hizli, [1, 3, 2, 6, 5, 7, 4])[0] == 76
for n in range(2, 8):                                             # heap: formül üst sınır, HipEkle 5+7u, KokSil <= 4+10d
    for p in permutations(range(1, n + 1)):
        z = iz(kumeleme, list(p))
        T, c = say(kumeleme, list(p))
        u = sum(len(a['yol']) for a in z if a['tur'] == 'ekle')
        assert sum(v for k_, v in c.items() if k_[0] == 'e') == 5 * n + 7 * u
        assert sum(v for k_, v in c.items() if k_[0] == 'm') == 7 * n + 4 and T <= 17 * n * log2(n) + 16 * n + 4
for D in ([275, 87, 426, 61, 509, 170, 677, 503], L('QOAW HTR LMİ EÖR PTE QBE U IĞR XRZ XAEM')):
    n, d, k = len(D), max(len(str(x)) for x in D), 10 if isinstance(D[0], int) else 32
    T = say(radiks, D)[0]
    assert T == 6 * d * n + 3 * d * k + 7 * d + 3 * n + 4
    print('radiks', n, d, k, T)
print('T(n) formülleri doğrulandı; seçmelide gerçek en büyük / üst sınır:',
      {n: (EN['selection', n][1], F['selection'][1](n)) for n in range(3, 8)})
print('heap hepsi eşit n=8,16,32:', [say(kumeleme, [5] * n)[0] for n in (8, 16, 32)],
      ' ters sıralı:', [say(kumeleme, list(range(n, 0, -1)))[0] for n in (8, 16, 32)],
      ' sıralı:', [say(kumeleme, list(range(n)))[0] for n in (8, 16, 32)])

# =============================================================== veriler ve slaytla karşılaştırma
DERS = [7, 3, 5, 8, 2, 9, 4, 15, 6]
TAHTA = [7, 6, 4, 5]
HARF = list('ÖAWÜXĞQÇDT')
SLAYT_H = [3, 7, 8, 5, 2, 1, 9, 5, 4]
RSAYI = [275, 87, 426, 61, 509, 170, 677, 503]
RKEL = L('AHMET ALİ AYŞE VELİ SERKAN')
G20V = L('OWS TER NİL ÖRA ÜTE QAE ŞLK IRY XHZ TEM')
G20F = L('WS ER Nİ AÖ ÜT AJ ŞK ÜY XH IT')
B20 = L('SQ RE NS AN TT AO ŞU ÜY XH PT')
Y21V = L('QOAW HTR LMİ EÖR PTE QBE U IĞR XRZ XAEM')
Y21F = L('ĞWS TER NİL HRA ÜĞTE QAE Ş IRY XHZ HTEM')
G24V = L('REN QİM PER OTO TAŞ QANO PAS SARA ROL ROT PARA')
G26V = L('qura qurak öncü wak waaa üveyk xor peruk şal öbek')
BILV = L('VAKA VANA VANE VONA VAN VON VONG VAND VANI VONB')
B24R = L('qürk ünlem xor wan wana qork ötel özel pak şık qark')   # 2024-25 büt, öğrencinin hatırladığı (IMG-20260116-WA0020)
FFOTO = L('wan kar nam hut ilk kör ırk üst que can')

ZARA, ZSEC, ZKAB = iz(araya_sokma, DERS), iz(secmeli, DERS), iz(kabarcik, DERS)
assert [a['D'][:a['i'] + 1] for a in ZARA] == [
    [3, 7], [3, 5, 7], [3, 5, 7, 8], [2, 3, 5, 7, 8], [2, 3, 5, 7, 8, 9], [2, 3, 4, 5, 7, 8, 9],
    [2, 3, 4, 5, 7, 8, 9, 15], [2, 3, 4, 5, 6, 7, 8, 9, 15]]
assert [a['D'] for a in ZSEC] == [
    [2, 3, 5, 8, 7, 9, 4, 15, 6], [2, 3, 5, 8, 7, 9, 4, 15, 6], [2, 3, 4, 8, 7, 9, 5, 15, 6],
    [2, 3, 4, 5, 7, 9, 8, 15, 6], [2, 3, 4, 5, 6, 9, 8, 15, 7], [2, 3, 4, 5, 6, 7, 8, 15, 9],
    [2, 3, 4, 5, 6, 7, 8, 15, 9], [2, 3, 4, 5, 6, 7, 8, 9, 15]]
assert ZKAB[0]['D'] == [3, 5, 7, 2, 8, 4, 9, 6, 15] and ZKAB[1]['D'] == [3, 5, 2, 7, 4, 8, 6, 9, 15]
assert [a['D'] for a in iz(araya_sokma, TAHTA)] == [[6, 7, 4, 5], [4, 6, 7, 5], [4, 5, 6, 7]]
ZBIR = iz(birlesmeli, DERS)
assert sorted(b[4] for b in ZBIR if b[0] == 'bol') == sorted(
    [DERS, [7, 3, 5, 8, 2], [9, 4, 15, 6], [7, 3, 5], [8, 2], [9, 4], [15, 6], [7, 3]])
assert [b[6] for b in ZBIR if b[0] == 'birlestir'] == [
    [3, 7], [3, 5, 7], [2, 8], [2, 3, 5, 7, 8], [4, 9], [6, 15], [4, 6, 9, 15], sorted(DERS)]


def ic(H, i=0):
    """Hip dizisini slayt/02 yazımına çevirir: 15[9[7[3,6],2],8[5,4]]"""
    if i >= len(H):
        return ''
    a = [ic(H, j) for j in (2 * i + 1, 2 * i + 2) if j < len(H)]
    return str(H[i]) + ('[' + ','.join(a) + ']' if a else '')


ZKUM = iz(kumeleme, DERS)
assert ic([a for a in ZKUM if a['tur'] == 'ekle'][-1]['H']) == '15[9[7[3,6],2],8[5,4]]'
assert [ic(a['H']) for a in ZKUM if a['tur'] == 'kopar'] == [
    '9[7[6[3],2],8[5,4]]', '8[7[6,2],5[3,4]]', '7[6[4,2],5[3]]', '6[4[3,2],5]', '5[4[3],2]', '4[3,2]', '3[2]', '2', '']
ZHS = iz(hizli, SLAYT_H)
assert [a['D'] for a in ZHS[0]['adim']] == [
    [3, 5, 8, 5, 2, 1, 9, 4, 7], [3, 9, 8, 5, 2, 1, 4, 5, 7], [3, 1, 8, 5, 2, 4, 9, 5, 7],
    [3, 1, 2, 5, 4, 8, 9, 5, 7], [3, 1, 2, 4, 5, 8, 9, 5, 7]]
assert any(a['D'][4:] == [5, 5, 7, 9, 8] for a in ZHS)
SLAYT_O = [3, 5, 8, 5, 2, 1, 9, 5, 4]
ZHO = iz(hizli, SLAYT_O, kural='orta')
assert [a['D'][:6] for a in ZHO[0]['adim']] == [
    [5, 5, 8, 2, 3, 1], [8, 5, 2, 5, 3, 1], [5, 2, 8, 5, 3, 1], [2, 5, 8, 5, 3, 1], [1, 2, 8, 5, 3, 5]]
_s = [a for a in ZHO if (a['ilk'], a['son']) == (2, 8)][0]
print('ortadaki pivot, sağ parça:', _s['once'][2:], [a['D'][2:] for a in _s['adim']])
ZRS = iz(radiks, RSAYI)
assert [[int(s) for s in g['S']] for g in ZRS] == [
    [170, 61, 503, 275, 426, 87, 677, 509], [503, 509, 426, 61, 170, 275, 677, 87], sorted(RSAYI)]
assert radiks(RKEL, ek='bas') == L('ALİ AYŞE AHMET VELİ SERKAN') and radiks(RKEL) == L('AHMET ALİ AYŞE SERKAN VELİ')
print('slaytlarla karşılaştırma tamam')

# =============================================================== 02'deki çözümlerle karşılaştırma
FARK = []


def oku(ad):
    return (HERE / f'{ad}.tex').read_text(encoding='utf-8')


def temiz(s):
    s = re.sub(r'\\textbf\{\\color\{vurgu\}([^}]*)\}', r'\1', s)
    return [x.strip() for x in re.sub(r'\\textbf\{([^}]*)\}', r'\1', s).split(',')]


def kontrol(ad, benim, onun):
    ok = benim == onun
    print(f'  02 {ad:12} {"aynı" if ok else "FARKLI"}  ({len(onun)} adım)')
    if not ok:
        fark = next((i for i, (a, b) in enumerate(zip(benim, onun)) if a != b), min(len(benim), len(onun)))
        FARK.append((ad, fark, benim[fark:fark + 1], onun[fark:fark + 1]))


def forest(s):
    s = re.sub(r',\s*(yol|sec|yeni|tamam|adim=\S+)', '', s)
    s = re.sub(r'\s+', ' ', s).strip()
    s = re.sub(r'\s*\[\s*', '[', s).replace(' ]', ']')

    def oku_(i):
        j = i + 1
        while s[j] not in '[]':
            j += 1
        ad, i, alt = s[i + 1:j].strip(), j, []
        while s[i] == '[':
            a, i = oku_(i)
            alt.append(a)
        return ad + ('[' + ','.join(alt) + ']' if alt else ''), i + 1
    return oku_(0)[0]


for ad, D in (('v2020_q1a', G20V), ('b2020_q1a', B20), ('f2021y_q1a', Y21F)):
    onun = [forest(m) for m in re.findall(r'\\begin\{forest\}\s*ag\s*(.*?)\\end\{forest\}', oku(ad), re.S) if 'emptyset' not in m]
    kontrol(ad, [ic(a['H']) for a in iz(kumeleme, D) if a['H']], onun)
for ad, D, kural in (('v2020_q1b', G20V, 'son'), ('v2024_q2c', G24V, 'bas'), ('v2026_q3b', G26V, 'son'),
                     ('vbil_q1', BILV, 'son'), ('v2025_q1c', L('ARI DAL KAR PİR XOR GÜL YOL ZİL NAR JET'), 'son')):
    onun = [temiz(m) for m in re.findall(r'(?:sağına|soluna): \\; (.*?)\\par', oku(ad))]
    benim = [[str(x) for x in a['D'][z['ilk']:z['son'] + 1]] for z in iz(hizli, D, kural=kural) for a in z['adim']]
    kontrol(ad, benim, onun)
_t = re.findall(r'^\d+ & \[(.*?)\] (?:\[(.*?)\])?', oku('f2020_q1b'), re.M)
kontrol('f2020_q1b', [a['D'] for a in iz(secmeli, G20F)], [temiz(a) + (temiz(b) if b else []) for a, b in _t][:9])
_t = re.findall(r'^(\d+) & (\d+) & .*? & (.*?)\\\\', oku('v2021_q1a'), re.M)
kontrol('v2021_q1a', [a[3] for z in iz(kabarcik, Y21V) for a in z['adim']][:len(_t)], [temiz(x[2]) for x in _t])
print('     (v2021_q1a son satır: hareket', _t[-1][0], 'k', _t[-1][1], ')')
kontrol('v2021_q1b', [g['S'] for g in iz(radiks, Y21V)],
        [temiz(m) for m in re.findall(r'\\Rightarrow\$ (.*?)\\par', oku('v2021_q1b'))])
_t = oku('fbil_q3b')
_b = [' '.join(b[6]) for b in iz(birlesmeli, FFOTO) if b[0] == 'birlestir']
_eksik = [b for b in _b if b not in re.sub(r'\\textbf\{([^}]*)\}', r'\1', _t).replace(',', '')]
print('  02 fbil_q3b     ', 'aynı' if not _eksik else f'metinde bulunamayan birleşme: {_eksik}')
print('FARKLAR:', FARK or 'yok')

# =============================================================== çizim yardımcıları
RENK = dict(hc='fill=white', sr='fill=yesil!24', el='fill=turuncu!45,very thick', ky='fill=ana!18', kr='fill=vurgu!28,very thick',
            pv='fill=vurgu!30,very thick', sn='fill=gri!10,text=gri!75,draw=gri!50', yn='fill=yesil!48,very thick')
BASE = (r'every node/.style={font=\small},hu/.style={draw,minimum height=7mm,inner sep=0pt,text height=1.6ex,text depth=.35ex},'
        r'no/.style={font=\scriptsize,text=gri},nt/.style={font=\footnotesize,anchor=west,align=left},'
        r'et/.style={font=\footnotesize,text=gri,anchor=east},>={Stealth[length=2mm]},semithick')


def tex(x):
    return str(x)


def gen(D, az=.88):
    m = max(len(str(x)) for x in D)
    return az if m <= 2 else round(max(az, .235 * m + .28), 2)


def serit(D, stil, y=0, w=.88, ad='a', on='', not_='', idx=False, x0=0.0, bas=0, h=7, punto='', ara=()):
    """Dizi şeridi. stil: {indis: renk adı}; not_: sağdaki açıklama; ara: önünde boşluk bırakılan indisler."""
    S, x = [], x0
    for i, v in enumerate(D):
        if i in ara:
            x += .3
        S.append(rf"\node[hu,minimum width={w * 10:.1f}mm,minimum height={h}mm,{RENK[stil.get(i, 'hc')]}{punto}] "
                 rf"({ad}{i + bas}) at ({x:.2f},{y:.2f}) {{{'' if v is None else tex(v)}}};")
        if idx:
            S.append(rf'\node[no] at ({x:.2f},{y - h / 20 - .2:.2f}) {{{i + bas}}};')
        x += w
    if on:
        S.append(rf'\node[et] at ({x0 - w / 2 - .12:.2f},{y:.2f}) {{{on}}};')
    if not_:
        S.append(rf'\node[nt] at ({x - w / 2 + .12:.2f},{y:.2f}) {{{not_}}};')
    return '\n'.join(S)


def resim(govde, opt=BASE):
    if isinstance(govde, list):
        govde = '\n'.join(govde)
    return r'\sigdir{\begin{tikzpicture}[' + opt + ']\n' + govde + '\n\\end{tikzpicture}}'


def orta(x):
    return '\\begin{center}\n' + x + '\n\\end{center}'


def dz(D, vur=(), kalin=()):
    return ', '.join(rf'\vurg{{{x}}}' if i in vur else rf'\textbf{{{x}}}' if i in kalin else str(x) for i, x in enumerate(D))


def tablo(spec, bas, satirlar, tur='tabular', punto=r'\small'):
    a = {'tabular': rf'\begin{{tabular}}{{{spec}}}', 'tabularx': rf'\begin{{tabularx}}{{\linewidth}}{{{spec}}}'}[tur]
    return (rf'\begin{{center}}{punto}' + '\n' + a + r'\toprule ' + bas + r'\\\midrule' + '\n'
            + '\\\\\n'.join(satirlar) + rf'\\\bottomrule' + '\n' + rf'\end{{{tur}}}' + '\n\\end{center}')


def adim_blok(baslik, metin, sekil, yer=9):
    return rf'\par\needspace{{{yer}\baselineskip}}\noindent\textbf{{{baslik}}} {metin}' + '\n' + orta(sekil)


def sirali_kelime(xs):
    return ', '.join(map(str, xs))


# =============================================================== 1. araya sokma
yaz('ara_fikir', resim([
    serit([2, 3, 5, 7, 8, 9, 4, 15, 6], {**{i: 'sr' for i in range(6)}, 6: 'el'}, w=.9, idx=True, ara=(6,)),
    r'\node[font=\footnotesize,text=yesil] at (2.25,.62) {sıralı kısım};',
    r'\node[font=\footnotesize,text=gri] at (6.6,.62) {sırasız kısım};']))


def ara_sekil(a, w, alt=True):
    i, yer = a['i'], a['yer']
    ust = {j: 'sr' for j in range(i)}
    ust.update({j: 'ky' for j in range(yer, i)})
    ust[i] = 'el'
    altr = {j: 'sr' for j in range(i + 1)}
    altr[yer] = 'yn'
    S = [serit(a['once'], ust, w=w, ad='a', on='önce'), serit(a['D'], altr, y=-1.5, w=w, ad='b', on='sonra', idx=True)]
    for j in range(yer, i):
        S.append(rf'\draw[->,ana] (a{j}.south)--(b{j + 1}.north);')
    S.append(rf'\draw[->,vurgu,very thick] (a{i}.south)--(b{yer}.north);')
    return resim(S)


B = []
for a in ZARA:
    kay = [v for _, v, g in a['bak'] if g]
    dur_ = [v for _, v, g in a['bak'] if not g]
    m = rf'\texttt{{ekle = {a["ekle"]}}}. '
    if kay:
        m += ('Sondan başa bakıyoruz: ' + ' '.join(rf'${a["ekle"]}\le {v}{"," if q < len(kay) - 1 else "."}$' for q, v in enumerate(kay))
              + (rf' {"Hepsi" if len(kay) > 1 else "Bu eleman"} bir sağa kayar. '))
        m += (rf'${a["ekle"]}\le {dur_[0]}$ yanlış, burada durulur. ' if dur_ else
              r'Dizinin başına gelindi, $k=-1$ oldu. ')
        m += rf'{a["ekle"]}, açılan {a["yer"]} numaralı hücreye yazılır.'
    else:
        m += rf'${a["ekle"]}\le {dur_[0]}$ yanlış. Hiçbir eleman kaymaz, {a["ekle"]} yerinde kalır.'
    B.append(adim_blok(f'$i={a["i"]}$.', m, ara_sekil(a, .9)))
yaz('ara_adim', '\n'.join(B))


def ara_tablo(D):
    z = iz(araya_sokma, D)
    s = [rf'-- & -- & -- & {dz(D[:1], kalin=(0,))} $\mid$ {dz(D[1:])}']
    for a in z:
        kay = [str(v) for _, v, g in a['bak'] if g]
        i = a['i']
        s.append(rf"{i} & {a['ekle']} & {', '.join(kay) or 'yok'} & {dz(a['D'][:i + 1], vur=(a['yer'],))}"
                 + (rf" $\mid$ {dz(a['D'][i + 1:])}" if i + 1 < len(D) else ''))
    return tablo('c c l l', r'$i$ & \texttt{ekle} & Kayanlar & Dizi: sıralı $\mid$ sırasız', s, punto=r'\footnotesize')


yaz('ara_tablo', ara_tablo(DERS))
yaz('ara_harf', ara_tablo(HARF))
s = []
for a in iz(araya_sokma, TAHTA):
    for n_, (k, v, g) in enumerate(a['bak']):
        bas_ = rf"{a['i']} & {a['ekle']}" if n_ == 0 else ' & '
        D_ = a['once'][:]
        for q in range(n_ + (1 if g else 0)):
            D_[a['i'] - q] = a['once'][a['i'] - q - 1]
        is_ = rf"\texttt{{D[{k + 1}] = {v}}}" if g else rf"dur, \texttt{{D[{k + 1}] = {a['ekle']}}}"
        s.append(rf"{bas_} & {k} & ${a['ekle']}\le {v}$ {'evet' if g else 'hayır'} & {is_} & {dz(D_ if g else a['D'])}")
    if a['bak'][-1][2]:
        s.append(rf" &  & $-1$ & \texttt{{k >= 0}} hayır & dur, \texttt{{D[0] = {a['ekle']}}} & {dz(a['D'])}")
yaz('ara_tahta', tablo('c c c l l l', r'$i$ & \texttt{ekle} & $k$ & Koşul & Yapılan & Dizi', s, punto=r'\footnotesize'))


# --------------------------------------------------------------- satır satır sayım tabloları
def sayim(ad, satirlar, f, D, en=None, sutun='Ders dizisi', **kw):
    """satirlar: (kod, anahtarlar, en iyi, en kötü [, en iyi f, en kötü f]); son sütun gerçek sayım."""
    T, c = say(f, D, **kw)
    assert sum(sum(c[k_] for k_ in r[1]) for r in satirlar) == T, (ad, T, c)
    s = [rf'{r[0]} & {r[2]} & {r[3]} & {sum(c[k_] for k_ in r[1])}' for r in satirlar]
    govde = '\\\\\n'.join(s)
    yaz(ad, r'\begin{center}\small\begin{tabular}{l c c c}\toprule Satır & En iyi & En kötü & ' + sutun + r'\\\midrule' + '\n'
        + govde + '\\\\\n\\midrule $T(n)$ & ' + rf'$\mathbf{{{en[0]}}}$ & $\mathbf{{{en[1]}}}$ & \textbf{{{T}}}' + '\\\\\\bottomrule\n'
        + r'\end{tabular}\end{center}')
    return T


def satir_dogrula(f, n, D_iyi, D_kotu, form):
    """Her satırın en iyi/en kötü formülünü gerçek sayımla karşılaştırır."""
    for D, j in ((D_iyi, 0), (D_kotu, 1)):
        _, c = say(f, D)
        for anah, *ff in form:
            assert sum(c[k_] for k_ in anah) == ff[j](n), (f.__name__, n, anah, D)


for n in range(2, 12):
    art, az, es = list(range(n)), list(range(n, 0, -1)), [3] * n
    for kotu in (az, es):
        satir_dogrula(araya_sokma, n, art, kotu, [
            (['for'], lambda n: 2 * n, lambda n: 2 * n), (['ekle'], lambda n: n - 1, lambda n: n - 1),
            (['k0'], lambda n: n - 1, lambda n: n - 1), (['kos'], lambda n: 2 * (n - 1), lambda n: n * n + n - 2),
            (['k--'], lambda n: 0, lambda n: n * (n - 1) // 2), (['kay'], lambda n: 0, lambda n: n * (n - 1) // 2),
            (['yer'], lambda n: n - 1, lambda n: n - 1)])
    for iyi in (art, es):
        satir_dogrula(kabarcik, n, iyi, az, [
            (['for'], lambda n: 2 * n, lambda n: 2 * n), (['kfor'], lambda n: n * n + n - 2, lambda n: n * n + n - 2),
            (['if'], lambda n: n * (n - 1) // 2, lambda n: n * (n - 1) // 2),
            (['degis'], lambda n: 0, lambda n: 3 * n * (n - 1) // 2)])
    _, c = say(secmeli, es)
    assert (c['for'], c['bas'], c['jfor'], c['if'], c['yeni'], c['degis']) == (
        2 * n, 2 * (n - 1), n * n + n - 2, n * (n - 1) // 2, 0, 2 * (n - 1))
T_ARA = sayim('ara_sayim', [
    (r'\texttt{for (i=1; i<N; i++)}', ['for'], '$2n$', '$2n$'),
    (r'\texttt{ekle = D[i]}', ['ekle'], '$n-1$', '$n-1$'),
    (r'\texttt{k = i-1}', ['k0'], '$n-1$', '$n-1$'),
    (r'\texttt{k>=0 \&\& ekle<=D[k]}, 2 işlem', ['kos'], '$2(n-1)$', '$n^2+n-2$'),
    (r'\texttt{D[k+1] = D[k]}', ['kay'], '0', '$n(n-1)/2$'),
    (r'\texttt{k{-}{-}}', ['k--'], '0', '$n(n-1)/2$'),
    (r'\texttt{D[k+1] = ekle}', ['yer'], '$n-1$', '$n-1$')], araya_sokma, DERS, ('7n-5', '2n^2+5n-5'))

# =============================================================== 2. seçmeli


def sec_sekil(a, w):
    i, ix, n = a['i'], a['index'], len(a['D'])
    ust = {j: 'sr' for j in range(i)}
    ust[i] = 'ky'
    ust[ix] = 'kr'
    alt = {j: 'sr' for j in range(i)}
    alt[i] = 'yn'
    if ix != i:
        alt[ix] = 'ky'
    S = [serit(a['once'], ust, w=w, ad='a', on='önce'), serit(a['D'], alt, y=-1.5, w=w, ad='b', on='sonra', idx=True)]
    if ix != i:
        S += [rf'\draw[->,vurgu,very thick] (a{ix}.south)--(b{i}.north);', rf'\draw[->,ana] (a{i}.south)--(b{ix}.north);']
    else:
        S.append(rf'\draw[->,vurgu,very thick] (a{i}.south)--(b{i}.north);')
    return resim(S)


B = []
for a in ZSEC:
    yeni, i, n = [(j, v) for j, v, _, g in a['bak'] if g], a['i'], len(DERS)
    m = rf"Başlangıç kabulü sondaki: \texttt{{enkucuk = {a['bas']}}}, \texttt{{index = {n - 1}}}. "
    if yeni:
        m += (f"$j$ {i} ile {n - 2} arasında ilerlerken " if i < n - 2 else f'$j={i}$ için bakarken ') + \
            ', sonra '.join(rf'\textbf{{{v}}} (hücre {j})' for j, v in yeni) + ' daha küçük çıkıyor. '
    else:
        m += 'Bakılan elemanların hiçbiri daha küçük değil. '
    if a['index'] == i:
        m += rf"En küçük {a['enk']} zaten {i} numaralı hücrede, dizi değişmiyor."
    else:
        m += rf"En küçük {a['enk']}. \texttt{{D[{a['index']}] = {a['once'][i]}}} ve \texttt{{D[{i}] = {a['enk']}}} yapılır."
    B.append(adim_blok(f'$i={i}$.', m, sec_sekil(a, .9)))
yaz('sec_adim', '\n'.join(B))


def sec_tablo(D):
    s = [rf'-- & -- & -- & {dz(D)}']
    for a in iz(secmeli, D):
        i, ix = a['i'], a['index']
        s.append(rf"{i} & {a['enk']} & {'yerinde' if ix == i else rf'''{a['once'][i]} $;$ {a['enk']}'''} & "
                 rf"{dz(a['D'][:i + 1], kalin=(i,))} $\mid$ {dz(a['D'][i + 1:])}")
    return tablo('c l l l', r'$i$ & En küçük & Yer değişen & Dizi: sıralı $\mid$ sırasız', s, punto=r'\footnotesize')


yaz('sec_tablo', sec_tablo(DERS).replace(' $;$ ', r' $\leftrightarrow$ '))
s = []
for a in iz(secmeli, G20F):
    i, ix = a['i'], a['index']
    s.append(rf"{i} & {a['bas']} & {', '.join(rf'''\vurg{{{v}}}''' if g else str(v) for _, v, _, g in a['bak'])} & "
             rf"{a['enk']} & {'yerinde' if ix == i else rf'''{a['once'][i]} $\leftrightarrow$ {a['enk']}'''}")
yaz('sec_sinav1', tablo('c c l c l', r'$i$ & İlk \texttt{enkucuk} & Soldan sağa bakılanlar & En küçük & Değişim', s,
                        punto=r'\footnotesize'))
yaz('sec_sinav2', sec_tablo(G20F).replace(' $;$ ', r' $\leftrightarrow$ '))
T_SEC = sayim('sec_sayim', [
    (r'\texttt{for (i=0; i<N-1; i++)}', ['for'], '$2n$', '$2n$'),
    (r'\texttt{enkucuk = D[N-1]; index = N-1}', ['bas'], '$2(n-1)$', '$2(n-1)$'),
    (r'\texttt{for (j=i; j<N-1; j++)}', ['jfor'], '$n^2+n-2$', '$n^2+n-2$'),
    (r'\texttt{if (D[j]<enkucuk)}', ['if'], '$n(n-1)/2$', '$n(n-1)/2$'),
    (r'\texttt{enkucuk = D[j]; index = j}', ['yeni'], '0', '$n(n-1)$'),
    (r'\texttt{D[index] = D[i]; D[i] = enkucuk}', ['degis'], '$2(n-1)$', '$2(n-1)$')],
    secmeli, DERS, (r'\frac{3n^2+13n-12}{2}', r'\frac{5n^2+11n-12}{2}'))

# =============================================================== 3. kabarcık


def kab_sekil(z, n, w):
    S, y = [], 0
    for k, once, gir, _ in z['adim']:
        st = {j: 'sr' for j in range(n - z['h'], n)}
        st.update({k: 'el' if gir else 'ky', k + 1: 'el' if gir else 'ky'})
        a, b = once[k], once[k + 1]
        S.append(serit(once, st, y=y, w=w, ad=f'r{k}x', on=f'$k={k}$',
                       not_=rf'${a}>{b}$ {"evet, yer değiştir" if gir else "hayır, dokunma"}'))
        y -= .92
    st = {j: 'sr' for j in range(n - z['h'] - 1, n)}
    st[n - z['h'] - 1] = 'yn'
    S.append(serit(z['D'], st, y=y - .12, w=w, ad='s', on='sonuç', not_=f"{z['D'][n - z['h'] - 1]} yerini buldu", idx=True))
    return resim(S)


for h in (0, 1):
    yaz(f'kab_h{h}', orta(kab_sekil(ZKAB[h], 9, .82)))


def kab_ozet(D, dur=None, vurgu=True):
    s = [rf'-- & -- & {dz(D)}']
    n = len(D)
    for z in iz(kabarcik, D, **({'dur': dur} if dur else {})):
        d = [f'{o[k]} $\\leftrightarrow$ {o[k + 1]}' for k, o, g, _ in z['adim'] if g]
        s.append(rf"{z['h']} & {', '.join(d) or 'yok'} & {dz(z['D'][:n - z['h'] - 1])} $\mid$ "
                 rf"{dz(z['D'][n - z['h'] - 1:], kalin=(0,))}")
    return s


yaz('kab_tablo', tablo('c c l', r'\texttt{hareket} & Değişim & Hareket sonunda dizi: sırasız $\mid$ sıralı',
                       [r'-- & -- & ' + dz(DERS)] + [
                           rf"{z['h']} & {sum(g for _, _, g, _ in z['adim'])} & {dz(z['D'][:8 - z['h']])} $\mid$ {dz(z['D'][8 - z['h']:], kalin=(0,))}"
                           for z in ZKAB], punto=r'\footnotesize'))


def kab_sinav(D, dur=None):
    """Hareket başına: karşılaştırılan çiftler (değişen kalın) ve hareket sonu."""
    n, B_ = len(D), []
    for z in iz(kabarcik, D, **({'dur': dur} if dur else {})):
        c_ = ', '.join((rf'\vurg{{{o[k]}}}$\leftrightarrow$\vurg{{{o[k + 1]}}}' if g else rf'{o[k]}--{o[k + 1]}')
                       for k, o, g, _ in z['adim'])
        i = n - z['h'] - 1
        B_.append(rf"{z['h']} & {c_} & {dz(z['D'][:i])} $\mid$ {dz(z['D'][i:], kalin=(0,))}")
    return tablo(r'c >{\raggedright\arraybackslash}p{6.4cm} >{\raggedright\arraybackslash}p{6.9cm}',
                 r'\texttt{hareket} & Komşu karşılaştırmalar & Hareket sonunda dizi', B_, punto=r'\footnotesize')


yaz('kab_2020f', kab_sinav(G20F, 5))
yaz('kab_2021y', kab_sinav(Y21V))
Y21V_ERKEN = next(z['h'] for z in iz(kabarcik, Y21V) if not any(a[2] for a in z['adim']))
G20F_Z = iz(kabarcik, G20F, dur=5)
print('2021 kabarcık: ilk değişimsiz hareket', Y21V_ERKEN, '| 2020 final 5 hareket sonu', G20F_Z[-1]['D'])
T_KAB = sayim('kab_sayim', [
    (r'\texttt{for (hareket=0; hareket<N-1; hareket++)}', ['for'], '$2n$', '$2n$'),
    (r'\texttt{for (k=0; k<N-1-hareket; k++)}', ['kfor'], '$n^2+n-2$', '$n^2+n-2$'),
    (r'\texttt{if (D[k]>D[k+1])}', ['if'], '$n(n-1)/2$', '$n(n-1)/2$'),
    ('yer değiştirme, 3 atama', ['degis'], '0', '$3n(n-1)/2$')],
    kabarcik, DERS, (r'\frac{3n^2+5n-4}{2}', '3n^2+n-2'))

# =============================================================== 4. birleşmeli


def bir_duzey(D):
    """Bölünme ağacı: (ilk, son, derinlik) düğümleri."""
    out = []

    def git(a, b, d):
        out.append((a, b, d))
        if a < b:
            o = (a + b) // 2
            git(a, o, d + 1)
            git(o + 1, b, d + 1)
    git(0, len(D) - 1, 0)
    return out


def bir_agac(D, w, ters=False, pitch=None, dy=1.35, renk=True):
    """ters=False: bölme (yukarıdan aşağı). ters=True: birleştirme (tek elemanlardan sonuca, aşağı doğru)."""
    pitch = pitch or w + .24
    dug, der = bir_duzey(D), max(d for *_, d in bir_duzey(D))
    son = {}
    for b in iz(birlesmeli, D):
        if b[0] == 'birlestir':
            son[b[1], b[3]] = b[6]
    S, ad = [], lambda a, b: f'n{a}x{b}'
    for a, b, d in dug:
        m = b - a + 1
        x0 = (a + b) / 2 * pitch - (m - 1) * w / 2
        y = -(der - d if ters else d) * dy
        el = son.get((a, b), D[a:b + 1]) if ters else D[a:b + 1]
        orta_ = (a + b) // 2 - a
        st = {}
        for q in range(m):
            st[q] = ('yn' if d == 0 else 'sr' if m > 1 else 'hc') if ters else ('kr' if m > 1 and q == orta_ else 'hc')
        S.append(serit(el, st, y=y, w=w, ad=ad(a, b) + 'c', x0=x0, h=6.4))
        S.append(rf'\coordinate ({ad(a, b)}u) at ({(a + b) / 2 * pitch:.2f},{y + .32:.2f});')
        S.append(rf'\coordinate ({ad(a, b)}d) at ({(a + b) / 2 * pitch:.2f},{y - .32:.2f});')
    for a, b, d in dug:
        if a < b:
            o = (a + b) // 2
            for c_ in ((a, o), (o + 1, b)):
                S.append(rf'\draw[->,gri] ({ad(*c_)}d)--({ad(a, b)}u);' if ters
                         else rf'\draw[->,gri] ({ad(a, b)}d)--({ad(*c_)}u);')
    return resim(S)


def bir_pivot(D):
    s = []
    for a, b, d in sorted(bir_duzey(D), key=lambda t: (t[2], t[0])):
        if a < b:
            o = (a + b) // 2
            h = f'({a}+{b})/2 = {(a + b) / 2:g}'.replace('.', '{,}')
            s.append(rf'{a}--{b} & ${h.replace(" = ", "=")}' + (rf'\to {o}' if (a + b) % 2 else '')
                     + rf'$ & {D[o]} & [{dz(D[a:o + 1], kalin=(o - a,))}] $\mid$ [{dz(D[o + 1:b + 1])}]')
    return tablo('c l c l', r'İndisler & Pivot indisi & Pivot & Sol parça $\mid$ sağ parça', s, punto=r'\footnotesize')


yaz('bir_bol', orta(bir_agac(DERS, .8)))
yaz('bir_birles', orta(bir_agac(DERS, .8, ters=True)))
yaz('bir_pivot', bir_pivot(DERS))


def bir_son_sekil(b, w):
    _, ilk, o_, son, sol, sag, G, adim = b
    S, y, g = [], 0, []
    x1 = len(sol) * w + .45
    x2 = x1 + len(sag) * w + .75
    p = r',font=\scriptsize'
    S.append(rf'\node[no] at ({(len(sol) - 1) * w / 2:.2f},.5) {{sol parça}};\node[no] at ({x1 + (len(sag) - 1) * w / 2:.2f},.5) {{sağ parça}};'
             rf'\node[no] at ({x2 + (len(G) - 1) * w / 2:.2f},.5) {{geçici dizi G}};')
    durum = [(i, j, t) for i, j, t, *_ in adim]
    i, j = durum[-1][0] + (durum[-1][2] == 'sol'), durum[-1][1] + (durum[-1][2] == 'sag')
    durum.append((i, j, 'kalan'))
    for n_, (i, j, t) in enumerate(durum):
        ss = {q: 'sn' for q in range(i)}
        sg = {q: 'sn' for q in range(j)}
        if t != 'kalan':
            ss[i], sg[j] = ('yn' if t == 'sol' else 'el'), ('yn' if t == 'sag' else 'el')
            g.append(sol[i] if t == 'sol' else sag[j])
            gs = {q: 'sr' for q in range(len(g))}
            gs[len(g) - 1] = 'yn'
        else:
            k0 = len(g)
            ss.update({q: 'yn' for q in range(i, len(sol))})
            sg.update({q: 'yn' for q in range(j, len(sag))})
            g = g + sol[i:] + sag[j:]
            gs = {q: 'sr' if q < k0 else 'yn' for q in range(len(g))}
        S.append(serit(sol, ss, y=y, w=w, ad=f's{n_}x', h=5.4, punto=p))
        S.append(serit(sag, sg, y=y, w=w, ad=f't{n_}x', x0=x1, h=5.4, punto=p))
        S.append(serit(g + [None] * (len(G) - len(g)), gs, y=y, w=w, ad=f'g{n_}x', x0=x2, h=5.4, punto=p))
        S.append(rf'\draw[->,yesil] ({x1 + (len(sag) - 1) * w + w / 2 + .1:.2f},{y:.2f})--({x2 - w / 2 - .1:.2f},{y:.2f});')
        y -= .76
    assert g == G
    return resim(S)


yaz('bir_son', orta(bir_son_sekil([b for b in ZBIR if b[0] == 'birlestir'][-1], .58)))


def bir_adim_tablo(b):
    _, ilk, o_, son, sol, sag, G, adim = b
    s, g = [], []
    for i, j, t, a, b_ in adim:
        g.append(a if t == 'sol' else b_)
        s.append(rf"{a} ile {b_} & {g[-1]} & {'soldan' if t == 'sol' else 'sağdan'} & {dz(g, kalin=(len(g) - 1,))}")
    kal = G[len(g):]
    s.append(rf"bir parça bitti & {dz(kal)} & kalan aynen & {dz(G)}")
    return tablo('l l l l', r'Öndekiler & Küçük olan & Nereden & G', s, punto=r'\footnotesize')


yaz('bir_son_tablo', bir_adim_tablo([b for b in ZBIR if b[0] == 'birlestir'][-1]))


def bir_birlesme_tablo(D):
    s = []
    for b in iz(birlesmeli, D):
        if b[0] == 'birlestir':
            s.append(rf"{{}}[{dz(b[4])}] & [{dz(b[5])}] & {', '.join(f'{a}--{c_}' for _, _, _, a, c_ in b[7])} & [{dz(b[6])}]")
    return tablo(r'l l >{\raggedright\arraybackslash}p{3.6cm} l', r'Sol & Sağ & Karşılaştırılan öndekiler & Birleşmiş', s,
                 punto=r'\footnotesize')


yaz('bir_tum', bir_birlesme_tablo(DERS))
yaz('bir_foto_bol', orta(bir_agac(FFOTO, .92, pitch=1.1)))
yaz('bir_foto_birles', orta(bir_agac(FFOTO, .92, ters=True, pitch=1.1)))
yaz('bir_foto_pivot', bir_pivot(FFOTO))
yaz('bir_foto_tum', bir_birlesme_tablo(FFOTO).replace(r'\footnotesize', r'\scriptsize', 1).replace('3.6cm', '2.7cm'))


def iki_sutun(ad, baslik, satirlar, toplam):
    yaz(ad, r'\begin{center}\small\begin{tabular}{c l c}\toprule \# & ' + baslik + r' & Kaç kez\\\midrule' + '\n'
        + '\\\\\n'.join(satirlar) + r'\\' + '\n' + rf'\midrule & Toplam & $\mathbf{{{toplam}}}$\\\bottomrule' + '\n'
        + r'\end{tabular}\end{center}')


for n in range(2, 12):                                             # birleşmeli satırları
    for D in (list(range(n)), list(range(n, 0, -1)), [1, 5, 3, 7, 2, 6, 4, 8, 9, 0, 11][:n]):
        z = []
        c = Counter()
        birlesmeli(D, c, z)
        assert (c['a1'], c['a2'], c['a34'], c['a5']) == (2 * n - 1, n - 1, 2 * (n - 1), n - 1)
        bb = [b for b in z if b[0] == 'birlestir']
        assert sum(v for k_, v in c.items() if k_[0] == 'b') == sum(2 * len(b[7]) + 5 * len(b[6]) + 9 for b in bb)
T_BIR, _c = say(birlesmeli, DERS)
assert say(birlesmeli, [1, 5, 3, 7, 2, 6, 4, 8])[0] == F['merge'][1](8)

# =============================================================== 5. kümeleme


def hip(H, stil=None, takas=(), w=None, no=True, dy=1.05):
    """Hip ağacı; konumlar dizi indisinden gelir (sol/sağ çocuk yeri belli olur)."""
    if not H:
        return resim([r'\node[no] {ağaç boş};'])
    stil = stil or {}
    m = max(len(str(x)) for x in H)
    yuv = m <= 2
    w = w or (.82 if yuv else round(.225 * m + .36, 2))
    der = len(H).bit_length()
    sut = 2 ** (der - 1)
    yer = {}
    for i in range(len(H)):
        d = (i + 1).bit_length() - 1
        adim_ = sut / 2 ** d
        yer[i] = (((i + 1 - 2 ** d) + .5) * adim_ * w, -d * dy)
    sekil = 'circle,minimum size=6.6mm' if yuv else f'rounded corners=2pt,minimum height=5.8mm,minimum width={(w - .12) * 10:.1f}mm'
    S = []
    for i, x in enumerate(H):
        S.append(rf"\node[draw,inner sep=0pt,{sekil},{RENK[stil.get(i, 'hc')]}] (h{i}) at ({yer[i][0]:.2f},{yer[i][1]:.2f}) {{{x}}};")
        if no:
            S.append(rf'\node[font=\tiny,text=gri,inner sep=.5pt,anchor=south west] at ({yer[i][0] + (.25 if yuv else w / 2 - .2):.2f},'
                     rf'{yer[i][1] + .2:.2f}) {{{i}}};')
    kenar = {(a, b) for a, b in takas}
    for i in range(1, len(H)):
        e = (i - 1) // 2
        if (e, i) in kenar:
            S.append(rf'\draw[<->,vurgu,very thick] (h{e})--(h{i});')
        else:
            S.append(rf'\draw (h{e})--(h{i});')
    return resim(S)


def mp(x, gen_=.48):
    return rf'\begin{{minipage}}[t]{{{gen_}\linewidth}}\centering\small {x}\end{{minipage}}'


def kum_ekle_metin(a):
    if not a['yol']:
        if len(a['H']) == 1:
            return 'Ağaç boştu, kök oldu.'
        i = len(a['H']) - 1
        return rf"Ebeveyni {a['once'][(i - 1) // 2]} ondan küçük değil, yerinde kalır."
    H, t = a['once'][:], []
    for e, i in a['yol']:
        t.append(rf"{H[i]} $>$ {H[e]}")
        H[i], H[e] = H[e], H[i]
    m = ', sonra '.join(t) + ': '
    return m + (f'{len(t)} kez yer değiştirip köke çıkar.' if a['yol'][-1][0] == 0 and len(t) > 1 else
                'yer değiştirip köke çıkar.' if a['yol'][-1][0] == 0 else 'yer değiştirir, sonra durur.')


def kum_ekle_blok(z):
    B_ = []
    for n_, a in enumerate(z):
        i = len(a['once']) - 1
        bas_ = rf"{n_ + 1}. {a['x']} ekleniyor."
        if a['yol']:
            sol = hip(a['once'], {i: 'el'}, a['yol'])
            sag = hip(a['H'], {a['yol'][-1][0]: 'yn'})
            g = mp(r'\footnotesize sıradaki boş yere kondu\\[3pt]' + sol) + r'\hfill' + '\n' + mp(r'\footnotesize yer değiştirince\\[3pt]' + sag)
        else:
            g = hip(a['once'], {i: 'yn'})
        B_.append(rf'\par\needspace{{10\baselineskip}}\noindent\textbf{{{bas_}}} {kum_ekle_metin(a)}' + '\n' + orta(g))
    return '\n'.join(B_)


def kum_kopar_metin(a):
    if not a['H']:
        return rf"{a['kok']} koparıldı. Ağaç boşaldı."
    H, t = a['once'][:], []
    for e, i in a['yol']:
        s2 = 2 * e + 2 < len(H)
        t.append(rf"{H[2 * e + 1]} ile {H[2 * e + 2]} içinden büyük olan {H[i]}" if s2 else rf"tek çocuk {H[i]}")
        H[e], H[i] = H[i], H[e]
    m = rf"Sondaki {a['son']} köke geldi. "
    if t:
        t[0] = t[0][0].upper() + t[0][1:]
        m += ', sonra '.join(t) + (' yukarı çıkar.' if len(t) == 1 else ' sırayla yukarı çıkar.')
    else:
        m += 'Çocuklarından küçük değil, yerinde kalır.' if len(H) > 1 else 'Tek eleman kaldı.'
    return m


def kum_kopar_blok(z):
    B_ = []
    for n_, a in enumerate(z):
        kn = rf"Kenar: {dz(a['kenar'], vur=(0,))}"
        if a['yol']:
            sol = hip(a['once'], {0: 'el'}, a['yol'])
            sag = hip(a['H'], {a['yol'][-1][1]: 'yn'})
            g = orta(mp(r'\footnotesize sondaki köke geldi\\[3pt]' + sol) + r'\hfill' + '\n' + mp(r'\footnotesize aşağı indikten sonra\\[3pt]' + sag))
        else:
            g = orta(hip(a['H'], {0: 'yn'})) if a['H'] else ''
        B_.append(rf"\par\needspace{{10\baselineskip}}\noindent\textbf{{{n_ + 1}. Kök {a['kok']} koparılıyor.}} {kum_kopar_metin(a)} {kn}."
                  + '\n' + g)
    return '\n'.join(B_)


ZE, ZK = [a for a in ZKUM if a['tur'] == 'ekle'], [a for a in ZKUM if a['tur'] == 'kopar']
yaz('kum_ekle', kum_ekle_blok(ZE))
yaz('kum_kopar', kum_kopar_blok(ZK))
S = [serit(ZE[-1]['H'], {0: 'yn'}, w=.8, idx=True)]
yaz('kum_dizi', orta(hip(ZE[-1]['H'], {0: 'yn'})) + '\n' + orta(resim(S)))
yaz('kum_zigzag', orta(hip(list(range(1, 11)), no=False)))
yaz('kum_ozellik', '\\begin{center}\n' + ''.join(
    mp(t + r'\\[3pt]' + g) + ('\\hfill\n' if q % 2 == 0 else '\n\\par\\medskip\n') for q, (t, g) in enumerate((
        (r'$15>3$, $15>7$\\hip', hip([15, 3, 7], no=False)), (r'eşit de olur\\hip', hip([15, 3, 15], no=False)),
        (r'\vurg{$18>15$}\\hip değil', hip([15, 3, 18], {2: 'kr'}, no=False)),
        (r'yer değiştirince\\hip', hip([18, 3, 15], {0: 'yn'}, no=False))))) + '\\end{center}')


def kum_tablo(z):
    s = []
    for a in z:
        if a['tur'] == 'ekle':
            H, t = a['once'][:], []
            for e, i in a['yol']:
                t.append(rf"{H[i]} $\leftrightarrow$ {H[e]}")
                H[i], H[e] = H[e], H[i]
            s.append(rf"{a['x']} & {', '.join(t) or 'yok'} & {dz(a['H'])}")
    return s


yaz('kum_tablo_a', tablo('l l l', r'Eklenen & Yer değiştirme & Ağaç, seviye seviye', kum_tablo(ZKUM), punto=r'\footnotesize'))


def kum_tablo_b(z):
    s = []
    for a in z:
        if a['tur'] == 'kopar':
            H, t = a['once'][:], []
            for e, i in a['yol']:
                t.append(rf"{H[e]} $\leftrightarrow$ {H[i]}")
                H[i], H[e] = H[e], H[i]
            s.append(rf"{a['kok']} & {a['son'] if a['H'] else '--'} & {', '.join(t) or 'yok'} & {dz(a['H']) or 'boş'}")
    return s


yaz('kum_tablo_b', tablo('l l l l', r'Koparılan & Köke gelen & Yer değiştirme & Kalan ağaç', kum_tablo_b(ZKUM), punto=r'\footnotesize'))


def kum_sinav(ad, D):
    """Sınav çözümü: her ekleme ve koparmadan sonraki ağaç, üstünde kısa açıklama."""
    z = iz(kumeleme, D)
    E, B_ = [], []
    for n_, a in enumerate(a for a in z if a['tur'] == 'ekle'):
        H, t = a['once'][:], []
        for e, i in a['yol']:
            t.append(rf"{H[i]} $\leftrightarrow$ {H[e]}")
            H[i], H[e] = H[e], H[i]
        yer_ = a['yol'][-1][0] if a['yol'] else len(a['H']) - 1
        E.append(mp(rf"\textbf{{{n_ + 1}. {a['x']} eklendi}}\\ {', '.join(t) or 'değişim yok'}\\[3pt]" + hip(a['H'], {yer_: 'yn'}, no=False)))
    for n_, a in enumerate(a for a in z if a['tur'] == 'kopar'):
        if not a['H']:
            continue
        H, t = a['once'][:], []
        for e, i in a['yol']:
            t.append(rf"{H[e]} $\leftrightarrow$ {H[i]}")
            H[i], H[e] = H[e], H[i]
        yer_ = a['yol'][-1][1] if a['yol'] else 0
        B_.append(mp(rf"\textbf{{{n_ + 1}. {a['kok']} koparıldı}}, köke {a['son']}\\ {', '.join(t) or 'değişim yok'}\\[3pt]"
                     + hip(a['H'], {yer_: 'yn'}, no=False)))

    def ikiser(x):
        return '\\begin{center}\n' + '\n\\par\\medskip\n'.join('\n\\hfill\n'.join(x[i:i + 2]) for i in range(0, len(x), 2)) + '\n\\end{center}'
    yaz(f'kum_{ad}_a', ikiser(E))
    yaz(f'kum_{ad}_b', ikiser(B_) + '\n' + rf"Son kelime {z[-1]['kok']} de koparılır, ağaç boşalır. Koparma sırası: "
        + dz([a['kok'] for a in z if a['tur'] == 'kopar']) + r'.\par' + '\n\\textbf{Sonuç, küçükten büyüğe:} ' + dz(z[-1]['kenar']) + '.')
    T, _ = say(kumeleme, D)
    u, d = (sum(len(a['yol']) for a in z if a['tur'] == t) for t in ('ekle', 'kopar'))
    print(f'  heap {ad}: T={T}, yukarı {u}, aşağı {d}')
    return T


kum_sinav('2020v', G20V)
assert kum_sinav('2020b', B20) == 372
kum_sinav('2021f', Y21F)
T_KUM, _c = say(kumeleme, DERS)


def kum_sayim(D):
    _, c = say(kumeleme, D)
    r = [('1', r'\texttt{for (i=0; i<N; i++)}', ['m1'], '$2n+2$', '$2n+2$'),
         ('2', r'\texttt{HipEkle} çağrısı', ['m2'], '$n$', '$n$'),
         ('3', r'\texttt{for (k=N-1; k>=0; k{-}{-})}', ['m3'], '$2n+2$', '$2n+2$'),
         ('4', r'\texttt{D[k] = H[0]}', ['m4'], '$n$', '$n$'), ('5', r'\texttt{KokSil} çağrısı', ['m5'], '$n$', '$n$'), None,
         ('6--8', '3 atama', ['e678'], '$3n$', '$3n$'),
         ('9', r'\texttt{while}, iki kriter', ['e9'], '$2n$', r'$2n(\log_2n+1)$'),
         ('10--14', 'yukarı taşı, 5 atama', ['e10'], '0', r'$5n\log_2n$'), None,
         ('15--17', '3 atama', ['k15'], '$3n$', '$3n$'),
         ('18', r'\texttt{while (2*c+1 <= son)}', ['k18'], r'$n(\log_2n+1)$', r'$n(\log_2n+1)$'),
         ('19', r'\texttt{buyuk = 2*c+1}', ['k19'], r'$n\log_2n$', r'$n\log_2n$'),
         ('20', r'\texttt{if}, iki kriter', ['k20'], r'$2n\log_2n$', r'$2n\log_2n$'),
         ('21', r'\texttt{buyuk = 2*c+2}', ['k21'], '0', r'$n\log_2n$'),
         ('22', r'\texttt{if (H[c] >= H[buyuk])}', ['k22'], r'$n\log_2n$', r'$n\log_2n$'),
         ('23', r'\texttt{break}', ['k23'], '0', '0'),
         ('24--27', 'aşağı indir, 4 atama', ['k24'], r'$4n\log_2n$', r'$4n\log_2n$')]
    assert sum(sum(c[k_] for k_ in x[2]) for x in r if x) == sum(c.values())
    g, on = [], ''
    for x in r:
        if x is None:
            on = r'\midrule '
            continue
        g.append(on + f'{x[0]} & {x[1]} & {x[3]} & {x[4]} & {sum(c[k_] for k_ in x[2])}')
        on = ''
    yaz('kum_sayim', r'\begin{center}\footnotesize\begin{tabular}{c l c c c}\toprule \# & Satır & En iyi & En kötü & Ders dizisi\\\midrule' + '\n'
        + '\\\\\n'.join(g) + r'\\' + '\n' + rf'\midrule & $T(n)$ & $\mathbf{{9n\log_2n+16n+4}}$ & $\mathbf{{17n\log_2n+16n+4}}$ & \textbf{{{sum(c.values())}}}\\\bottomrule'
        + '\n' + r'\end{tabular}\end{center}')


kum_sayim(DERS)

# =============================================================== 6. hızlı


def hiz_not(a, pv):
    isr = (r'\le', '>') if a['yon'] == 'sag' else ('>', r'\le')
    t = ''
    if a['kalan']:
        t = rf"{', '.join(map(str, a['kalan']))} kalır\\"
    return t + rf"\textbf{{{a['x']}}} ${isr[1]}$ {pv}: {'sağa' if a['yon'] == 'sag' else 'sola'}"


def hiz_sekil(z, w, dy=1.32, not_=True):
    ilk, son, S, y = z['ilk'], z['son'], [], 0
    n = len(z['D'])
    dis = {j: 'sn' for j in range(n) if not ilk <= j <= son}
    for q, a in enumerate(z['adim']):
        st = dict(dis)
        i, p, yp = a['i'], a['p'], a['yp']
        st[p] = 'pv'
        if yp != i:
            st[yp] = 'ky'
        st[i] = 'el'
        S.append(serit(a['once'], st, y=y, w=w, ad=f'r{q}x', not_=hiz_not(a, z['pivot'])))
        alt = f'r{q + 1}x'
        S.append(('ok', q, i, p, yp, alt))
        y -= dy
    st = dict(dis)
    for j in range(ilk, son + 1):
        st[j] = 'hc'
    st[z['p']] = 'yn'
    kl = z['kalan']
    hep = z['pivot']
    nt = (rf"{', '.join(map(str, kl))} kalır\\" if kl else '') + rf'\textbf{{{hep}}} yerini buldu'
    S.append(serit(z['D'], st, y=y, w=w, ad=f"r{len(z['adim'])}x", idx=True, not_=nt))
    cik = [s_ for s_ in S if isinstance(s_, str)]
    for s_ in S:
        if not isinstance(s_, str):
            _, q, i, p, yp, alt = s_
            cik.append(rf'\draw[->,turuncu,very thick] (r{q}x{i}.south)--({alt}{p}.north);')
            if yp != i:
                cik.append(rf'\draw[->,ana] (r{q}x{yp}.south)--({alt}{i}.north);')
            cik.append(rf'\draw[->,vurgu,very thick] (r{q}x{p}.south)--({alt}{yp}.north);')
    return resim(cik)


def hiz_blok(D, kural, w=None, bas=0, dy=1.32):
    w, B_ = w or gen(D, .82), []
    for q, z in enumerate(iz(hizli, D, kural=kural)[bas:]):
        ilk, son, p = z['ilk'], z['son'], z['p']
        sol, sag = z['D'][ilk:p], z['D'][p + 1:son + 1]
        t = rf"Parça {ilk}--{son}: {dz(z['once'][ilk:son + 1])}. Pivot {'en sondaki' if kural == 'son' else 'en baştaki' if kural == 'bas' else 'ortadaki'} \vurg{{{z['pivot']}}}."
        t2 = (rf"Solunda [{dz(sol)}], sağında [{dz(sag)}] kaldı." if sol and sag else
              rf"Solunda eleman yok, sağında [{dz(sag)}] kaldı." if sag else rf"Sağında eleman yok, solunda [{dz(sol)}] kaldı.")
        B_.append(rf'\par\needspace{{{min(22, 7 + 3 * len(z["adim"]))}\baselineskip}}\noindent\textbf{{{q + 1 + bas}. bölümleme.}} {t}' + '\n'
                  + orta(hiz_sekil(z, w, dy)) + '\n' + t2)
    return '\n'.join(B_)


def hiz_agac(D, kural):
    """Pivot ağacı: her düğüm bir parça, pivot kırmızı."""
    ad = {(z['ilk'], z['son']): z for z in iz(hizli, D, kural=kural)}
    son_ = hizli(D, kural)

    def git(a, b):
        if a > b:
            return ''
        if a == b:
            return f'[{son_[a]},tamam]'
        z = ad[a, b]
        ic_ = z['once'][a:b + 1]
        px = {'son': len(ic_) - 1, 'bas': 0, 'orta': (a + b) // 2 - a}[kural]
        et_ = ', '.join(rf'\vurg{{{x}}}' if i == px else str(x) for i, x in enumerate(ic_))
        return '[{' + et_ + '}' + git(a, z['p'] - 1) + git(z['p'] + 1, b) + ']'
    return r'\sigdir{\begin{forest} for tree={draw,rounded corners=2pt,inner sep=3pt,font=\footnotesize,s sep=8pt,l sep=9pt,edge={thick}} ' \
        + git(0, len(D) - 1) + r' \end{forest}}'


yaz('hiz_son', hiz_blok(SLAYT_H, 'son'))
yaz('hiz_son_agac', orta(hiz_agac(SLAYT_H, 'son')))
yaz('hiz_bas', hiz_blok(SLAYT_H, 'bas'))
yaz('hiz_bas_agac', orta(hiz_agac(SLAYT_H, 'bas')))
yaz('hiz_orta', hiz_blok(SLAYT_O, 'orta'))


def hiz_tablo(D, kural, punto=r'\footnotesize'):
    s = []
    for q, z in enumerate(iz(hizli, D, kural=kural)):
        s.append(rf"{q + 1} & {z['ilk']}--{z['son']} & {z['pivot']} & {', '.join(str(a['x']) for a in z['adim']) or 'yok'} & {z['p']} & "
                 rf"{dz(z['D'], vur=(z['p'],))}")
    return tablo(r'c c c >{\raggedright\arraybackslash}p{3cm} c >{\raggedright\arraybackslash}p{6.2cm}',
                 r'\# & Parça & Pivot & ' + ('Sağa' if kural == 'son' else 'Sola') + r' geçenler & Yeri & Bölümlemeden sonra dizi', s, punto=punto)


yaz('hiz_son_tablo', hiz_tablo(SLAYT_H, 'son'))
yaz('hiz_bas_tablo', hiz_tablo(SLAYT_H, 'bas'))
for ad, D, kural in (('2020v', G20V, 'son'), ('2024v', G24V, 'bas'), ('2026v', G26V, 'son'), ('bilv', BILV, 'son')):
    yaz(f'hiz_{ad}', hiz_blok(D, kural, dy=1.2))
    yaz(f'hiz_{ad}_tablo', hiz_tablo(D, kural))
T_HIZ, _c = say(hizli, SLAYT_H)
T_HIB = say(hizli, SLAYT_H, kural='bas')[0]
_p = len(ZHS)
print(f"  hızlı slayt dizisi: T={T_HIZ}, bölümleme {_p}, çağrı {_c['a1']}, ana {_c['a1'] + _c['a2'] + _c['a34']}; pivot başta T={T_HIB}, bölümleme {len(iz(hizli, SLAYT_H, kural='bas'))}")
for n in range(2, 9):                                              # bölümleme formülleri: 3m+2+3s ve 3m+2+4s
    for D in (list(range(n)), list(range(n, 0, -1)), [3, 7, 8, 5, 2, 1, 9, 5, 4][:n]):
        for kural, kat in (('son', 3), ('bas', 4)):
            z, c = [], Counter()
            hizli(D, kural, c=c, iz=z)
            assert sum(v for k_, v in c.items() if k_[0] == 'b') == sum(
                3 * (a['son'] - a['ilk'] + 1) + 2 + kat * len(a['adim']) for a in z), (D, kural)
            assert c['a1'] + c['a2'] + c['a34'] == 5 * len(z) + 1

# =============================================================== 7. radiks


def isaret(s_, h):
    return rf"{s_[:h - 1]}\vurg{{{s_[h - 1]}}}{s_[h:]}"


def rad_sekil(g, alf, w):
    S, boy = [], max(len(v) for v in g['kova'].values())
    for j, a in enumerate(alf):
        x = j * (w + .14)
        S.append(rf'\draw[thick,gri] ({x - w / 2 - .03:.2f},{boy * .62 + .1:.2f})--({x - w / 2 - .03:.2f},0)--({x + w / 2 + .03:.2f},0)--({x + w / 2 + .03:.2f},{boy * .62 + .1:.2f});')
        S.append(rf'\node[font=\small\bfseries,text=vurgu] at ({x:.2f},-.28) {{{a}}};')
        for q, s_ in enumerate(g['kova'].get(a, [])):
            S.append(rf'\node[draw,fill=ana!12,minimum height=5mm,minimum width={(w - .08) * 10:.1f}mm,inner sep=0pt,font=\footnotesize] at ({x:.2f},{q * .6 + .32:.2f}) {{{isaret(s_, g["h"])}}};')
    return resim(S)


def rad_blok(z, alf, w, once):
    B_ = []
    for g in z:
        B_.append(rf"\par\needspace{{12\baselineskip}}\noindent\textbf{{{g['gecis']}. geçiş: sağdan {g['gecis']}. hane.}} Sırayla dağıtılacaklar: "
                  + ', '.join(isaret(s_, g['h']) for s_ in once) + '.\n' + orta(rad_sekil(g, alf or list(g['kova']), w))
                  + '\n' + r'Soldan sağa topla, her kovada alttakinden başla: ' + r'\textbf{' + ', '.join(g['S']) + '}.')
        once = g['S']
    return '\n'.join(B_)


yaz('rad_sayi', rad_blok(ZRS, '0123456789', .84, ZRS[0]['ilk']))


def rad_kova_tablo(g):
    return tablo('c l', 'Kova & İçindekiler, geliş sırasıyla', [f"{a} & {', '.join(isaret(s_, g['h']) for s_ in v)}" for a, v in g['kova'].items()])


ZRK, ZRB = iz(radiks, RKEL), iz(radiks, RKEL, ek='bas')
yaz('rad_kelime', rad_blok(ZRK, None, 1.62, ZRK[0]['ilk']))
s = [f"başlangıç & {', '.join(ZRB[0]['ilk'])} & {', '.join(ZRK[0]['ilk'])}"]
s += [f"{a['gecis']}. geçiş & {', '.join(a['S'])} & {', '.join(b['S'])}" for a, b in zip(ZRB, ZRK)]
s.append(rf"sonuç & \vurg{{{', '.join(radiks(RKEL, ek='bas'))}}} & \textbf{{{', '.join(radiks(RKEL))}}}")
yaz('rad_basson', tablo(r'l >{\raggedright\arraybackslash}p{6.6cm} >{\raggedright\arraybackslash}p{6.6cm}',
                        '& A başta (slayt) & A sonda (doğru)', s, punto=r'\footnotesize'))
Z21R = iz(radiks, Y21V)
yaz('rad_2021', rad_blok(Z21R, None, 1.32, Z21R[0]['ilk']))
Z24R = iz(radiks, B24R)
yaz('rad_2024b', rad_blok(Z24R, None, 1.6, Z24R[0]['ilk']))
assert say(radiks, B24R)[0] == 882                                  # bölüm metninde geçiyor
print('2024b radiks:', ', '.join(radiks(B24R)))
iki_sutun('rad_sayim', 'Satır', [
    r'1 & \texttt{for i}: $1+(n+1)+n$ & $2n+2$', r'2 & hane eşitleme & $n$', r'3 & \texttt{for h}: $1+(d+1)+d$ & $2d+2$',
    r'4 & \texttt{for i}, her geçişte $2n+2$ & $d(2n+2)$', r'5 & \texttt{enqueue}, her geçişte her eleman & $dn$', r'6 & \texttt{j = 0} & $d$',
    r'7 & \texttt{for c}, her geçişte $2k+2$ & $d(2k+2)$', r'8 & \texttt{while}, kova başına eleman $+1$ & $d(n+k)$',
    r'9 & \texttt{dequeue} & $dn$', r'10 & \texttt{j = j + 1} & $dn$'], '6dn+3dk+7d+3n+4')
for D in (RSAYI, Y21V, B24R, RKEL):                                    # radiks satırları tek tek
    _, c = say(radiks, D)
    n, d, k = len(D), max(len(str(x)) for x in D), 10 if isinstance(D[0], int) else 32
    assert [c[f'r{i}'] for i in range(1, 11)] == [2 * n + 2, n, 2 * d + 2, d * (2 * n + 2), d * n, d, d * (2 * k + 2), d * (n + k), d * n, d * n]

iki_sutun('bir_sayim_ana', 'Ana fonksiyon', [
    r'1 & \texttt{if (ilk < son)} & $2n-1$', r'2 & \texttt{orta = (ilk + son) / 2} & $n-1$', r'3, 4 & iki özyinelemeli çağrı & $2(n-1)$',
    r'5 & \texttt{Birlestir} çağrısı & $n-1$'], '6n-5')
iki_sutun('bir_sayim_bir', r'\texttt{Birlestir}, $m$ eleman', [
    r'6 & 3 atama & 3', r'7 & \texttt{while (i<=orta \&\& j<=son)}, 2 işlem & $2(k+1)$', r'8 & \texttt{if (D[i] <= D[j])} & $k$',
    r'8, 9 & \texttt{G[t++] = ...} & $k$', r'10 & \texttt{while (i<=orta)} ve gövdesi & $2r_1+1$',
    r'11 & \texttt{while (j<=son)} ve gövdesi & $2r_2+1$', r'12 & \texttt{for} ve gövdesi & $3m+2$'], '2k+5m+9')
iki_sutun('hiz_sayim_ana', 'Ana fonksiyon', [
    r'1 & \texttt{if (ilk < son)}, her çağrıda & $1+2P$', r'2 & \texttt{Bolumle} çağrısı & $P$', r'3, 4 & iki özyinelemeli çağrı & $2P$'], '5P+1')
iki_sutun('hiz_sayim_bol', r'\texttt{Bolumle}, $m$ eleman', [
    r'5 & 3 atama & 3', r'6 & \texttt{while (i < p)} & $m$', r'7 & \texttt{if (D[i] > pivot)} & $m-1$',
    r'8 & hocanın 3 adımı ve \texttt{p = p-1} & $4s$', r'10 & \texttt{i = i+1} & $m-1-s$', r'11 & \texttt{return p} & 1'], '3m+2+3s')
iki_sutun('hiz_sayim_bas', r'\texttt{Bolumle}, pivot başta', [
    r'5 & 3 atama & 3', r'6 & \texttt{while (i <= son)} & $m$', r'7 & \texttt{if (D[i] <= pivot)} & $m-1$',
    r'8 & hocanın 3 adımı ve \texttt{p = p+1} & $4s$', r'9 & \texttt{i = i+1} & $m-1$', r'10 & \texttt{return p} & 1'], '3m+2+4s')

# =============================================================== karşılaştırma: aynı dizide sayılan işlem
s = []
AD = {'insertion': 'Araya sokma', 'selection': 'Seçmeli', 'bubble': 'Kabarcık', 'merge': 'Birleşmeli', 'heap': 'Kümeleme',
      'quick': 'Hızlı, pivot sonda', 'radix': 'Radiks, 2 hane, 10 kova'}
D16 = [11, 3, 14, 6, 9, 16, 1, 12, 5, 8, 15, 2, 13, 7, 10, 4]
D64 = [(37 * i + 11) % 64 + 1 for i in range(64)]
assert sorted(D64) == list(range(1, 65)) and sorted(D16) == list(range(1, 17))
for k_, a_ in AD.items():
    s.append(f"{a_} & " + ' & '.join(str(say(ALG[k_], D)[0]) for D in (DERS, list(range(1, 65)), list(range(64, 0, -1)), D64)))
yaz('kar_say', tablo('l c c c c', 'Algoritma & Ders dizisi & 64, sıralı & 64, ters & 64, karışık', s))
assert (T_ARA, T_SEC, T_KAB, T_BIR, T_KUM, T_HIZ) == (114, 188, 184, 306, 303, 126)                    # bölüm metninde geçen sayılar
print('ders dizisi T:', dict(ara=T_ARA, sec=T_SEC, kab=T_KAB, bir=T_BIR, kum=T_KUM, hiz=say(hizli, DERS)[0]))
print('\n'.join(s))

# =============================================================== animasyon karşılaştırması için veri
if '--json' in sys.argv:
    ORN = {'ders': DERS, 'tahta': TAHTA, 'harf': HARF, 'slayth': SLAYT_H, 'slayto': SLAYT_O, 'g20v': G20V, 'g20f': G20F, 'b20': B20,
           'y21v': Y21V, 'y21f': Y21F, 'g24v': G24V, 'g26v': G26V, 'bilv': BILV, 'ffoto': FFOTO, 'b24r': B24R, 'rsayi': RSAYI, 'rkel': RKEL,
           'sirali': [1, 2, 3, 4, 5, 6, 7], 'ters': [7, 6, 5, 4, 3, 2, 1], 'esit': [5, 5, 5, 5, 5], 'eniyihiz': [1, 3, 2, 6, 5, 7, 4]}
    out = {}
    for ad, D in ORN.items():
        z = {}
        z['insertion'] = [a['D'] for a in iz(araya_sokma, D)]
        z['selection'] = [a['D'] for a in iz(secmeli, D)]
        z['bubble'] = [a['D'] for a in iz(kabarcik, D)]
        z['merge'] = [b[6] for b in iz(birlesmeli, D) if b[0] == 'birlestir']
        z['heap'] = [a['H'] for a in iz(kumeleme, D)]
        for kr in ('son', 'bas', 'orta'):
            z['quick_' + kr] = [a['D'] for b in iz(hizli, D, kural=kr) for a in b['adim']]
        z['radix'] = [g['S'] for g in iz(radiks, D)]
        T = {k_: say(f_, D)[0] for k_, f_ in ALG.items() if k_ != 'quick'}
        T.update({'quick_' + kr: say(hizli, D, kural=kr)[0] for kr in ('son', 'bas', 'orta')})
        out[ad] = dict(D=D, adim=z, T=T, sonuc=araya_sokma(D))
    Path(sys.argv[sys.argv.index('--json') + 1]).write_text(json.dumps(out, ensure_ascii=False), encoding='utf-8')
print('d03 dosyası:', len(list(HERE.glob('d03_*.tex'))))
