#!/usr/bin/env python3
"""Bölüm 8 (farz edin ki) şekillerini, izleme ve işlem sayımı tablolarını kodu çalıştırarak üretir.

Kullanım: python3 frag/uret_farz.py            -> frag/d08_*.tex dosyalarını yazar
          python3 frag/uret_farz.py --json F   -> animasyonla karşılaştırma için her karenin durumunu F'ye yazar
Elle yazılanlar: d08_akis_{encok1,sehir}.tex

Motor (calis) her soru tipini aynı kalıpla çalıştırır: bir yapıyı gez, öğrenciyi ötekilerde ara, koşul uyarsa yaz.
viz/farz.js aynı kuralı ve aynı sayımı uygular; biri değişirse öteki de değişmeli (karsilastir_farz.mjs, 0 fark).

İşlem sayımı (hocanın kuralı): her deyim 1, for başlığı 1+(n+1)+n, && ve || 2 işlem, "Stack G" gibi tanımlar sayılmaz.
Yapıların kodu 04, 05, 06 ve 09'daki kodlardır (FindNode 4n+6, YigindaVarMi 7m+5, KuyruktaVarMi 5k+6).
"""
import json
import math
import random
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
random.seed(8)
yazilan = []


def yaz(ad, metin, satir_ici=False):
    (HERE / f'd08_{ad}.tex').write_text(metin.strip() + ('%\n' if satir_ici else '\n'), encoding='utf-8')
    yazilan.append(ad)


# ================================================================== 1. Ağaçlar
class D:
    def __init__(s, x):
        s.x, s.l, s.r, s.h = x, None, None, 1


def yuk(d):
    return d.h if d else 0


def tazele(d):
    d.h = max(yuk(d.l), yuk(d.r)) + 1
    return d


def saga(d):
    s = d.l
    d.l, s.r = s.r, d
    tazele(d)
    return tazele(s)


def sola(d):
    s = d.r
    d.r, s.l = s.l, d
    tazele(d)
    return tazele(s)


def avl_ekle(d, x):
    if not d:
        return D(x)
    if x < d.x:
        d.l = avl_ekle(d.l, x)
    else:
        d.r = avl_ekle(d.r, x)
    tazele(d)
    f = yuk(d.l) - yuk(d.r)
    if f == 2:
        if x >= d.l.x:
            d.l = sola(d.l)
        return saga(d)
    if f == -2:
        if x < d.r.x:
            d.r = saga(d.r)
        return sola(d)
    return d


def avl_kur(v):
    k = None
    for x in v:
        k = avl_ekle(k, x)
    return k


def ickok(d):
    return ickok(d.l) + [d.x] + ickok(d.r) if d else []


def bp_kur(v):
    """M=4, L=4 (yaprakta en çok 3 veri, bölünmede sola 2). En çok 4 yaprak, kökte en çok 3 anahtar."""
    yp = [[]]
    ana = []
    for x in v:
        i = sum(x >= a for a in ana)
        yp[i] = sorted(yp[i] + [x])
        if len(yp[i]) == 4:
            sol, sag = yp[i][:2], yp[i][2:]
            yp[i:i + 1] = [sol, sag]
            ana.insert(i, sag[0])
    assert len(yp) <= 4, 'kök bölünmesi gerekirdi, daha az öğrenci verin'
    return ana, yp


# ================================================================== 2. Motor
HARF = dict(liste='L', yigin='Y', kuyruk='K', avl='A', bplus='B')
KAP = dict(liste='bağlantılı liste', yigin='yığın', kuyruk='kuyruk', avl='AVL ağacı', bplus='B+ ağacı')


def kosul(t, o, var):
    a = HARF[t]
    return {'liste': f'{a}.FindNode({o}.no) ' + ('> 0' if var else '== 0'), 'yigin': f'YigindaVarMi({a}, {o}.no) == ' + ('true' if var else 'false'),
            'kuyruk': f'KuyruktaVarMi({a}, {o}.no) == ' + ('true' if var else 'false'), 'avl': f'{a}.Ara({o}.no) ' + ('!=' if var else '==') + ' NULL',
            'bplus': f'{a}.Ara({o}.no) ' + ('!=' if var else '==') + ' NULL'}[t]


def govde(kip, o, dig):
    """Döngünün içi. dig: aranacak yapıların türü. Dönen: satırlar; koşul satırının ve yazma satırının sırası."""
    if kip in ('hepsi', 'hicbiri', 'sonra'):
        var = [kip == 'hepsi'] * len(dig) if kip != 'sonra' else [False] * (len(dig) - 1) + [True]
        ks = [kosul(t, o, v) for t, v in zip(dig, var)]
        return ['if (' + ' && '.join(ks) + ')', f'    Yaz({o})']
    if kip in ('biri', 'tambiri'):
        ks = [f'v{i + 1} = ({kosul(t, o, True)})' for i, t in enumerate(dig)]
        return ks + ['if (v1 == true || v2 == true)' if kip == 'biri' else 'if (v1 != v2)', f'    Yaz({o})']
    if kip == 'say':
        k = ['s = 1']
        for t in dig:
            k += [f'if ({kosul(t, o, True)})', '    s = s + 1']
        return k + [f'Kaydet({o}, s)']
    if kip == 'say1':
        return [f'if ({kosul(dig[0], o, False)})', '    s = 1', f'    if ({kosul(dig[1], o, True)})', '        s = s + 1', f'    Kaydet({o}, s)']
    if kip == 'say2':
        return ['if (' + ' && '.join(kosul(t, o, False) for t in dig) + ')', f'    Kaydet({o}, 1)']
    raise ValueError(kip)


def kod(t, kip, dig):
    """Bir gezme döngüsünün kodu ve gövdenin ilk satır numarası"""
    a = HARF[t]
    o = 'd->ogr' if t in ('liste', 'avl') else 'o'
    g = govde(kip, o, dig)
    ic = ['    ' + s for s in g]
    if t == 'liste':
        return [f'd = {a}.head', 'while (d != NULL)'] + ic + ['    d = d->next'], 3
    if t == 'yigin':
        return [f'while ({a}.isEmpty() == false)', f'    o = {a}.pop();  G.push(o)'] + ic + ['while (G.isEmpty() == false)', f'    {a}.push(G.pop())'], 3
    if t == 'kuyruk':
        return [f's = {a}.size()' if kip[:3] != 'say' else f'n = {a}.size()', f"for (i = 0; i < {'s' if kip[:3] != 'say' else 'n'}; i++)", f'    o = {a}.dequeue()'] + ic + [f'    {a}.enqueue(o)'], 4
    if t == 'bplus':
        return [f'o = {a}.IlkOgrenci()', 'while (o != NULL)'] + ic + [f'    o = {a}.SonrakiOgrenci(o)'], 3
    return ['if (d == NULL)  return', 'Gez(d->sol)'] + g + ['Gez(d->sag)'], 3


SONYAZ = ['d = S.head', 'while (d != NULL)', '    if (d->s == enCok)', '        Yaz(d->ogr)', '    d = d->next']


def plan(tip, n):
    """(gezilen, kip, aranacaklar) listesi"""
    dig = lambda i: [j for j in range(n) if j != i]
    if tip == 'hepsi' or (n == 2 and tip in ('enaz2', 'tam2')):
        return [(0, 'hepsi', dig(0))]
    if tip == 'sadece':
        return [(0, 'hicbiri', dig(0))]
    if tip == 'tek':
        return [(i, 'hicbiri', dig(i)) for i in range(n)]
    if tip == 'enaz2':
        return [(0, 'biri', [1, 2]), (1, 'sonra', [0, 2])]
    if tip == 'tam2':
        return [(0, 'tambiri', [1, 2]), (1, 'sonra', [0, 2])]
    assert tip == 'encok' and n == 3
    return [(0, 'say', [1, 2]), (1, 'say1', [0, 2]), (2, 'say2', [0, 1])]


class Motor:
    def __init__(s, yapilar, adim=False):
        """yapilar: [(tür, [numaralar])], adim: aramanın her karşılaştırması ayrı kare"""
        s.t = [t for t, _ in yapilar]
        s.adim = adim
        s.y = []
        for t, v in yapilar:
            y = dict(t=t, v=list(v), G=[])
            if t == 'avl':
                y['kok'] = avl_kur(v)
                y['v'] = ickok(y['kok'])
            if t == 'bplus':
                y['ana'], y['yp'] = bp_kur(v)
                y['v'] = sum(y['yp'], [])
            s.y.append(y)
        s.T = s.agac = 0
        s.out, s.S, s.enc, s.kare = [], [], 0, []
        s.kk, s.el = '', None
        s.kisim = []
        s.iz = []

    def k(s, satir, mk=None):
        s.kare.append(dict(c=s.kk, l=satir, T=s.T, out=list(s.out), S=[list(x) for x in s.S], enc=s.enc, el=s.el,
                           y=[(list(y['v']), list(y['G'])) for y in s.y], mk=dict(mk or {})))

    # ---- arama
    def ara(s, j, no, satir):
        y = s.y[j]
        t0 = s.T
        yol, var, mk = [], False, {}
        g = lambda: s.k(satir, mk) if s.adim else None

        def isaret(x):
            mk[f'{j}:{x}'] = 'done' if x == no else 'cmp'
        if y['t'] == 'liste':
            s.T += 2
            for x in y['v']:
                s.T += 2
                yol.append(x)
                isaret(x)
                if x == no:
                    var = True
                    g()
                    break
                s.T += 2
                g()
            s.T += 2 if var else 4
        elif y['t'] == 'yigin':
            s.T += 1
            for _ in range(len(y['v'])):
                x = y['v'].pop()
                y['G'].append(x)
                s.T += 4 + (x == no)
                var |= x == no
                yol.append(x)
                isaret(x)
                g()
            s.T += 1
            while y['G']:
                y['v'].append(y['G'].pop())
                s.T += 3
            s.T += 2
        elif y['t'] == 'kuyruk':
            s.T += 3
            for _ in range(len(y['v'])):
                x = y['v'].pop(0)
                y['v'].append(x)
                s.T += 5 + (x == no)
                var |= x == no
                yol.append(x)
                isaret(x)
                g()
            s.T += 2
        elif y['t'] == 'avl':
            s.T += 1
            d = y['kok']
            while d:
                yol.append(d.x)
                isaret(d.x)
                if d.x == no:
                    s.T += 3
                    var = True
                    g()
                    break
                s.T += 4
                g()
                d = d.l if no < d.x else d.r
            s.T += 0 if var else 2
        else:
            s.T += 1
            i = 0
            if y['ana']:
                s.T += 2                       # while, i = 1
                while i < len(y['ana']) and no >= y['ana'][i]:
                    s.T += 3
                    i += 1
                s.T += 3                       # son kontrol, d = cocuk
                mk[f'{j}:k{min(i, len(y["ana"]) - 1)}'] = 'cmp'
                g()
            s.T += 2                           # yaprak mı, j = 1
            for x in y['yp'][i]:
                s.T += 2
                yol.append(x)
                isaret(x)
                if x == no:
                    var = True
                    s.T += 1
                    break
                s.T += 1
            s.T += 0 if var else 2
            g()
        if s.adim:
            s.k(satir, mk)
        else:
            s.k(satir, mk)
        if y['t'] in ('avl', 'bplus'):
            s.agac += s.T - t0
        s.iz[-1]['ara'].append((j, yol, var))
        return var

    def Yaz(s, no, satir):
        s.T += 1
        s.out.append(no)
        s.iz[-1]['yaz'] = True
        s.k(satir)

    def Kaydet(s, no, sy, satir):
        s.T += 15                              # çağrı 1, InsertNode(0) 13, if 1
        s.S.insert(0, [no, sy])
        if sy > s.enc:
            s.enc = sy
            s.T += 1
        s.iz[-1]['s'] = sy
        s.k(satir)

    # ---- döngünün içi
    def ic(s, kip, no, dig, b):
        if kip in ('hepsi', 'hicbiri', 'sonra'):
            s.T += len(dig)
            for u, j in enumerate(dig):
                iste = kip == 'hepsi' or (kip == 'sonra' and u == len(dig) - 1)
                if s.ara(j, no, b) != iste:
                    return
            s.Yaz(no, b + 1)
        elif kip in ('biri', 'tambiri'):
            v = []
            for u, j in enumerate(dig):
                s.T += 1
                v.append(s.ara(j, no, b + u))
            s.T += 2 if kip == 'biri' else 1
            s.k(b + 2)
            if (v[0] or v[1]) if kip == 'biri' else v[0] != v[1]:
                s.Yaz(no, b + 3)
        elif kip == 'say':
            s.T += 1
            sy = 1
            for u, j in enumerate(dig):
                s.T += 1
                if s.ara(j, no, b + 1 + 2 * u):
                    s.T += 1
                    sy += 1
            s.Kaydet(no, sy, b + 5)
        elif kip == 'say1':
            s.T += 1
            if s.ara(dig[0], no, b):
                return
            sy = 1
            s.T += 2
            if s.ara(dig[1], no, b + 2):
                sy = 2
                s.T += 1
            s.Kaydet(no, sy, b + 4)
        else:
            s.T += 2
            if s.ara(dig[0], no, b) or s.ara(dig[1], no, b):
                return
            s.Kaydet(no, 1, b + 1)

    # ---- gezme
    def gez(s, i, kip, dig, no_kisim):
        y = s.y[i]
        t = y['t']
        satirlar, b = kod(t, kip, [s.t[j] for j in dig])
        n = len(satirlar)
        s.kk = f'g{no_kisim}'
        bas, bas_agac = s.T, s.agac
        yeni = lambda x: s.iz.append(dict(kisim=no_kisim, no=x, ara=[], yaz=False, s=None))
        im = lambda x: {f'{i}:{x}': 'cur'}
        if t == 'liste':
            s.T += 1
            s.k(1)
            for x in list(y['v']):
                s.T += 1
                s.el = x
                yeni(x)
                s.k(2, im(x))
                s.ic(kip, x, dig, b)
                s.T += 1
            s.T += 1
            s.el = None
            s.k(2)
        elif t == 'yigin':
            while y['v']:
                x = y['v'].pop()
                y['G'].append(x)
                s.T += 3
                s.el = x
                yeni(x)
                s.k(2, im(x))
                s.ic(kip, x, dig, b)
                s.iz[-1]['durum'] = (list(y['v']), list(y['G']))
            s.T += 1
            s.el = None
            s.k(1)
            while y['G']:
                x = y['G'].pop()
                y['v'].append(x)
                s.T += 3
                s.k(n, im(x))
            s.T += 1
            s.k(n - 1)
        elif t == 'kuyruk':
            s.T += 2
            s.k(1)
            for _ in range(len(y['v'])):
                x = y['v'].pop(0)
                s.T += 2
                s.el = x
                yeni(x)
                s.k(3, im(x))
                s.ic(kip, x, dig, b)
                y['v'].append(x)
                s.T += 2
                s.el = None
                s.k(n, im(x))
                s.iz[-1]['durum'] = (list(y['v']), [])
            s.T += 1
            s.k(2)
        elif t == 'bplus':
            s.T += 1
            for x in list(y['v']):
                s.T += 1
                s.el = x
                yeni(x)
                s.k(2, im(x))
                s.ic(kip, x, dig, b)
                s.T += 1
            s.T += 1
            s.el = None
            s.k(2)
        else:
            def r(d):
                if not d:
                    s.T += 2
                    return
                s.T += 2                       # kontrol, Gez(sol)
                r(d.l)
                s.el = d.x
                yeni(d.x)
                s.k(2, im(d.x))
                s.ic(kip, d.x, dig, b)
                s.T += 1
                r(d.r)
            r(y['kok'])
            s.el = None
            s.k(1)
        s.kisim.append((s.T - bas, s.agac - bas_agac))

    def calis(s, tip):
        ilk = [list(y['v']) for y in s.y]
        s.kk = 'g0'
        if tip == 'encok':
            s.T += 1
        s.k(0)
        for q, (i, kip, dig) in enumerate(plan(tip, len(s.y))):
            s.gez(i, kip, dig, q)
        if tip == 'encok':
            s.kk = 'yaz'
            bas = s.T
            s.T += 1
            s.k(1)
            for no, sy in s.S:
                s.T += 2
                s.el = no
                s.k(3)
                if sy == s.enc:
                    s.T += 1
                    s.out.append(no)
                    s.k(4)
                s.T += 1
            s.T += 1
            s.el = None
            s.k(2)
            s.kisim.append((s.T - bas, 0))
        assert [y['v'] for y in s.y] == ilk and not any(y['G'] for y in s.y), 'yapı bozuldu'
        return s


def dogru(tip, kume):
    """Beklenen sonuç, öğrencinin kaç kümede olduğu sayılarak"""
    say = {x: sum(x in k for k in kume) for k in kume for x in k}
    n = len(kume)
    if tip == 'hepsi':
        return {x for x in say if say[x] == n}
    if tip == 'sadece':
        return {x for x in kume[0] if say[x] == 1}
    enc = max(say.values(), default=0)
    return {x for x in say if {'tek': say[x] == 1, 'enaz2': say[x] >= 2, 'tam2': say[x] == 2, 'encok': say[x] == enc}[tip]}


# ================================================================== 3. Denetim: rastgele sınıflar
dene = 0
for _ in range(4000):
    n = random.choice([2, 3])
    tur = random.sample(list(HARF), n)
    kume = [random.sample(range(10, 19), random.randrange(0, 8)) for _ in range(n)]
    for tip in ('hepsi', 'sadece', 'tek', 'enaz2', 'tam2') + (('encok',) if n == 3 else ()):
        m = Motor(list(zip(tur, kume)), random.random() < .5).calis(tip)
        assert len(m.out) == len(set(m.out)) and set(m.out) == dogru(tip, kume), (tip, tur, kume, m.out)
        dene += 1
print(f'motor: {dene} rastgele sınıfta sonuç doğru, kimse iki kez yazılmadı, yapılar bozulmadı')


# ---- T formülleri. Ağaçtaki aramalar (c log n) ayrı tutulur.
def boyut(tur, n, bas):
    return list(range(bas, bas + n))


def kisimT(tur, tip, kume):
    m = Motor(list(zip(tur, kume))).calis(tip)
    return [a - b for a, b in m.kisim], m


FORMUL = {}


def terim(harfler, *ts):
    """(katsayı, 'yn') terimlerinden hem fonksiyon hem TeX üretir; harf sırası yapıların sırasıdır"""
    def f(*b):
        d = dict(zip(harfler, b))
        return sum(k * math.prod(d[h] for h in m) for k, m in ts)
    f.ts = ts
    f.tex = '+'.join((str(k) if k != 1 or not m else '') + m for k, m in ts)
    return f


def topla(fs, ek=0):
    d = {}
    for f in fs:
        for k, m in f.ts:
            m = ''.join(sorted(m))
            d[m] = d.get(m, 0) + k
    d[''] = d.get('', 0) + ek
    sira = []
    for f in fs:
        for _, m in f.ts:
            if ''.join(sorted(m)) not in [''.join(sorted(x)) for x in sira] and m:
                sira.append(m)
    sira.sort(key=lambda m: -len(m))
    return [(d[''.join(sorted(m))], m) for m in sira] + [(d[''], '')]


def formul(ad, tur, tip, harf, *kisim, tam=True, agac='', ek=0):
    """Rastgele sınıflarda T <= formül mü, her kısım sınıra ulaşıyor mu? T'yi d08_T_<ad>.tex olarak yazar."""
    fs = [terim(harf, *k) for k in kisim]
    en = [False] * len(fs)
    for _ in range(3000):
        r = random.random()
        kume = [random.sample(range(10, 10 + random.choice([5, 9, 30])), random.randrange(1, 6)) for _ in tur]
        if r < .25:
            kume = [boyut(t, random.randrange(1, 6), 100 * j) for j, t in enumerate(tur)]
        elif r < .5:
            kume[1] = kume[0][:]
        ks, m = kisimT(tur, tip, kume)
        b = [len(k) for k in kume]
        for q, f in enumerate(fs):
            assert ks[q] <= f(*b), (ad, q, kume, ks[q], f(*b))
            en[q] |= ks[q] == f(*b)
        assert m.T - m.agac <= sum(f(*b) for f in fs) + ek
    assert all(en) or not tam, (ad, en)
    FORMUL[ad] = fs
    ts = topla(fs, ek)
    tx = '+'.join((str(k) if k != 1 or not h else '') + h for k, h in ts if k)
    i = tx.rfind('+')
    yaz(f'T_{ad}', tx if not agac else (tx[:i] + '+' + agac + tx[i:]), True)
    if len(fs) > 1:
        for q, f in enumerate(fs):
            yaz(f'T_{ad}{q + 1}', f.tex, True)


L_, Y_, K_, A_, B_ = 'liste', 'yigin', 'kuyruk', 'avl', 'bplus'
formul('ortak', [Y_, L_], 'hepsi', 'yn', [(4, 'yn'), (13, 'y'), (2, '')])
formul('ortakters', [L_, Y_], 'hepsi', 'ny', [(7, 'ny'), (9, 'n'), (2, '')])
formul('sadece', [K_, L_], 'sadece', 'mn', [(4, 'mn'), (12, 'm'), (3, '')])
formul('vize2020', [B_, L_], 'sadece', 'mn', [(4, 'mn'), (10, 'm'), (2, '')])
formul('final2020', [A_, L_], 'sadece', 'an', [(4, 'an'), (13, 'a'), (2, '')])
formul('but2020', [B_, L_, A_], 'sadece', 'bnd', [(4, 'bn'), (11, 'b'), (2, '')], agac=r'cb\log d')
formul('ornek6', [K_, L_], 'hepsi', 'pv', [(4, 'pv'), (11, 'p'), (3, '')])
formul('final2021', [B_, L_, Y_], 'hepsi', 'bvy', [(4, 'bv'), (7, 'by'), (16, 'b'), (2, '')], tam=False)
formul('foto', [L_, Y_, K_], 'hepsi', 'vyq', [(7, 'vy'), (5, 'vq'), (16, 'v'), (2, '')])
formul('vize2021', [Y_, A_], 'hepsi', 'fb', [(8, 'f'), (2, '')])
formul('uc', [Y_, A_, K_], 'hepsi', 'yak', [(5, 'yk'), (15, 'y'), (2, '')], agac=r'cy\log a')
formul('tek', [A_, Y_, L_], 'tek', 'ayl', [(4, 'al'), (7, 'ay'), (18, 'a'), (2, '')], [(4, 'yl'), (15, 'y'), (2, '')], [(7, 'ly'), (9, 'l'), (2, '')], agac=r'c(y+l)\log a')
formul('vize2026', [Y_, K_, B_], 'enaz2', 'mkf', [(5, 'mk'), (17, 'm'), (2, '')], [(7, 'km'), (11, 'k'), (3, '')], agac=r'c(m+k)\log f')
formul('vize2025', [L_, K_, A_], 'enaz2', 'lqa', [(5, 'lq'), (13, 'l'), (2, '')], [(4, 'ql'), (13, 'q'), (3, '')], agac=r'c(l+q)\log a')
formul('but2026', [Y_, K_, A_], 'enaz2', 'yka', [(5, 'yk'), (17, 'y'), (2, '')], [(7, 'ky'), (11, 'k'), (3, '')], agac=r'c(y+k)\log a')
formul('tam2', [K_, Y_, B_], 'tam2', 'kyb', [(7, 'ky'), (13, 'k'), (3, '')], [(5, 'yk'), (14, 'y'), (2, '')], agac=r'c(k+y)\log b')
formul('encok', [L_, Y_, B_], 'encok', 'gtb', [(7, 'gt'), (28, 'g'), (2, '')], [(4, 'tg'), (32, 't'), (2, '')], [(4, 'bg'), (7, 'bt'), (29, 'b'), (2, '')],
       [(4, 'g'), (4, 't'), (4, 'b'), (2, '')], agac=r'c(g+t)\log b', ek=1)
print(f'{len(FORMUL)} sorunun T sınırı tuttu (her kısım bir girdide sınıra ulaştı)')

if __name__ == '__main__' and '--dene' in sys.argv:
    sys.exit()

# ================================================================== 4. Bölümün küçük verisi
OGR = {12: ('Ada', 'Tunç', 'Kayseri'), 15: ('Can', 'Acar', 'Konya'), 18: ('Ece', 'Polat', 'Kayseri'), 21: ('Nil', 'Demir', 'Konya'),
       24: ('Efe', 'Kaya', 'Sivas'), 27: ('Naz', 'Şen', 'Konya'), 33: ('Oya', 'Usta', 'Kayseri')}
A = [12, 15, 18, 21]
B = [15, 27, 24, 21]
C = [21, 18, 33, 24]
assert {x: (x in A) + (x in B) + (x in C) for x in OGR} == {12: 1, 15: 2, 18: 2, 21: 3, 24: 2, 27: 1, 33: 1}
assert bp_kur(C) == ([24], [[18, 21], [24, 33]]) and ickok(avl_kur(C)) == [18, 21, 24, 33] and avl_kur(C).x == 21

yaz('ogrenciler', '\\begin{tabular}{c l c c c c}\n\\toprule No & Ad & A dersi & B dersi & C dersi & Kaç ders?\\\\\\midrule\n' + '\n'.join(
    f"{x} & {OGR[x][0]} & " + ' & '.join(r'\textcolor{yesil}{\textbf{var}}' if x in k else '--' for k in (A, B, C)) + f" & \\textbf{{{sum(x in k for k in (A, B, C))}}}\\\\" for x in OGR) + '\n\\bottomrule\n\\end{tabular}')

# ================================================================== 5. Çizim parçaları
RENK = {'cur': 'turuncu!45', 'cmp': 'yellow!45', 'done': 'yesil!30', None: 'acik', 'son': 'gri!12'}


class Ciz:
    def __init__(s):
        s.o = []

    def kutu(s, x, y, t, c=None, w=8, h=5.6, ek=''):
        s.o.append(f'\\node[draw,fill={RENK[c]},minimum width={w}mm,minimum height={h}mm{ek}] at ({x:g},{y:g}) {{{t}}};')

    def yazi(s, x, y, t, ek=''):
        s.o.append(f'\\node[{ek}] at ({x:g},{y:g}) {{{t}}};')

    def yigin(s, x, y, v, ad, mk={}, renk='ana', kap=4):
        h = kap * 6 + 1
        s.o.append(f'\\draw[very thick,{renk}] ({x - 5:g},{y + h:g})|-({x:g},{y:g})-|({x + 5:g},{y + h:g});')
        s.yazi(x, y - 3.4, ad, f'text={renk},font=\\footnotesize\\bfseries')
        for i, n in enumerate(v):
            s.kutu(x, y + 3.6 + 6 * i, n, mk.get(n))

    def kuyruk(s, x, y, v, mk={}, ad='K', bos=0):
        n = max(len(v), 1) + bos
        s.o.append(f'\\draw[thick,gri] ({x - 1:g},{y + 4:g})--({x + 9 * n:g},{y + 4:g}) ({x - 1:g},{y - 4:g})--({x + 9 * n:g},{y - 4:g});')
        for i, q in enumerate(v):
            s.kutu(x + 4 + 9 * i, y, q, mk.get(q))
        s.yazi(x - 3, y, 'ön', 'font=\\scriptsize,text=gri,anchor=east')
        s.yazi(x + 9 * n + 2, y, 'arka', 'font=\\scriptsize,text=gri,anchor=west')
        s.yazi(x + 4.5 * n, y - 7.4, ad, 'text=ana,font=\\footnotesize\\bfseries')

    def liste(s, x, y, v, mk={}, ad='L.head'):
        s.yazi(x, y, ad, 'font=\\scriptsize\\ttfamily,anchor=east')
        for i, q in enumerate(v):
            s.kutu(x + 9 + 13 * i, y, q, mk.get(q))
            s.o.append(f'\\draw[->] ({x + 1 + (13 * i if i == 0 else 13 * i - 0):g},{y:g})--({x + 5 + 13 * i:g},{y:g});')
        s.o.append(f'\\draw[->] ({x + 0.5 + 13 * len(v):g},{y:g})--({x + 5 + 13 * len(v):g},{y:g});')
        s.yazi(x + 5.5 + 13 * len(v), y, 'NULL', 'font=\\scriptsize\\ttfamily,anchor=west')

    def avl(s, x, y, kok, mk={}, ad='A', dx=9, dy=9):
        yer, sira = {}, ickok(kok)

        def r(d, k):
            if d:
                yer[d.x] = (x + dx * sira.index(d.x), y - dy * k)
                r(d.l, k + 1), r(d.r, k + 1)
        r(kok, 0)

        def ok(d):
            for c in (d.l, d.r):
                if c:
                    a, b = yer[d.x], yer[c.x]
                    e = ',very thick,turuncu' if d.x in mk and c.x in mk else ''
                    s.o.append(f'\\draw[thick{e}] ({a[0]:g},{a[1]:g})--({b[0]:g},{b[1]:g});')
                    ok(c)
        ok(kok)
        for q, (a, b) in yer.items():
            s.o.append(f'\\node[circle,draw,thick,fill={RENK[mk.get(q)]},minimum size=7mm] at ({a:g},{b:g}) {{{q}}};')
        s.yazi(x + dx * (len(sira) - 1) / 2, y - dy * (yuk(kok) - 1) - 6.6, ad, 'text=ana,font=\\footnotesize\\bfseries')

    def bplus(s, x, y, ana, yp, mk={}, ad='B'):
        gen = [8 * len(l) for l in yp]
        bas, x0 = [], x
        for g in gen:
            bas.append(x0)
            x0 += g + 5
        top = x + (x0 - 5 - x) / 2
        for i, a in enumerate(ana):
            s.kutu(top + 8 * (i - (len(ana) - 1) / 2), y, a, mk.get(f'k{i}'), ek=',very thick' if False else '')
        for i, l in enumerate(yp):
            bak = any(q in mk for q in l)
            s.o.append(f"\\draw[->,thick{',turuncu' if bak else ''}] ({top + 8 * (i - len(ana) / 2):g},{y - 2.8:g})--({bas[i] + gen[i] / 2:g},{y - 8.4:g});")
            for j, q in enumerate(l):
                s.kutu(bas[i] + 4 + 8 * j, y - 11.4, q, mk.get(q))
        s.yazi(top, y - 18, ad, 'text=ana,font=\\footnotesize\\bfseries')

    def tikz(s):
        return ('\\begin{tikzpicture}[x=1mm,y=1mm,>={Stealth[length=2mm]},every node/.style={font=\\footnotesize,inner sep=0pt}]\n' + '\n'.join(s.o) + '\n\\end{tikzpicture}')


# ---- öğrenciyi paketleme (video 8)
c = Ciz()
for i, (u, v) in enumerate((('no', '21'), ('ad', 'Nil'), ('soyad', 'Demir'))):
    c.kutu(16 * i, 0, v, None, 16, 7)
    c.yazi(16 * i, 6, f'\\texttt{{{u}}}', 'text=ana')
c.yazi(-22, 0, 'öğrenci \\texttt{o}:', '')
yaz('paket', c.tikz())

# ---- hocanın tahtası (video 16)
c = Ciz()
c.yazi(-2, 7, '\\textbf{Mat} (bağlantılı liste)', 'anchor=west,text=ana')
c.kutu(4, 0, '\\scriptsize head', None, 11, 6)
for i in range(4):
    c.kutu(20 + 15 * i, 0, f'Ö$_{i + 1}$', None, 9, 6)
    c.o.append(f'\\draw[->] ({9.8 if i == 0 else 10 + 15 * i - .3:g},0)--({15.3 + 15 * i:g},0);')
c.o.append('\\draw (69.7,0)--(75,0) (75,2.4)--(75,-2.4) (76.2,1.5)--(76.2,-1.5) (77.4,.7)--(77.4,-.7);')
c.yazi(15, -6, '\\scriptsize no, ad, soyad', 'text=turuncu,anchor=west')
c.yigin(10, -34, ['Ö$_1$', 'Ö$_2$', 'Ö$_3$'], '\\textbf{VYA} (yığın)', kap=3)
c.o.append('\\draw[->,vurgu,thick] (17,-22)--(44,-22) node[midway,above=1mm,font=\\scriptsize] {ikisinde de olan?};')
c.o.append('\\draw[thick] (48,-34) rectangle (70,-10);')
for i in range(4):
    c.o.append(f'\\draw[gri] (52,{-15 - 4.6 * i:g})--(66,{-15 - 4.6 * i:g});')
c.yazi(59, -37.4, '\\textbf{rapor} (ekrana)', 'text=yesil')
c.yazi(78, -20, '\\parbox{26mm}{\\raggedright Bittiğinde liste de yığın da \\textbf{aynı} kalacak.}', 'anchor=west')
yaz('tahta16', c.tikz())


# ---- halkalar: hangi öğrenci hangi derste
def halka(ad, sec, uc=True, adlar=('A', 'B', 'C')):
    o = []
    M = {'A': (0, 0), 'B': (17, 0), 'C': (8.5, -14.5)}
    yer = {12: (-4, 3), 27: (21, 3), 33: (8.5, -20), 15: (8.5, 4.5), 18: (.8, -8.6), 24: (16.2, -8.6), 21: (8.5, -4.6)}
    if not uc:
        M = {'A': (0, 0), 'B': (17, 0)}
        yer = {12: (-5, 5), 18: (-5, -5), 15: (8.5, 4.5), 21: (8.5, -4.5), 27: (22, 5), 24: (22, -5)}
    for i, (h, (x, y)) in enumerate(M.items()):
        o.append(f'\\draw[thick,{("ana", "turuncu", "yesil")[i]}] ({x},{y}) circle (12.4);')
    et = [((-13, 11), 'east', 'ana'), ((30, 11), 'west', 'turuncu'), ((21.5, -22), 'west', 'yesil')]
    for (p, an, r), t in zip(et[:len(M)], adlar):
        o.append(f'\\node[anchor={an},text={r},font=\\footnotesize\\bfseries,align=center] at ({p[0]},{p[1]}) {{{t}}};')
    for n, (x, y) in yer.items():
        o.append(f"\\node[circle,minimum size=6.4mm,{'draw=yesil,very thick,fill=yesil!28,font=' + chr(92) + 'footnotesize' + chr(92) + 'bfseries' if n in sec else 'text=gri'}] at ({x},{y}) {{{n}}};")
    yaz(ad, '\\begin{tikzpicture}[x=1mm,y=1mm,every node/.style={font=\\footnotesize,inner sep=0pt}]\n' + '\n'.join(o) + '\n\\end{tikzpicture}')


halka('halka', [])

# ---- beş yapıyı gezme
gor = lambda v: {x: 'cur' for x in v}


def sira(c, yerler):
    for i, (x, y) in enumerate(yerler):
        c.yazi(x, y, f'\\textbf{{{i + 1}}}', 'font=\\scriptsize,text=vurgu')


c = Ciz()
c.liste(0, 0, B)
sira(c, [(9 + 13 * i, 5.4) for i in range(4)])
yaz('gez_liste', c.tikz())

c = Ciz()
c.yigin(0, 0, A, 'Y')
c.yigin(16, 0, [], 'G', renk='turuncu')
c.o.append('\\draw[->,vurgu,thick] (0,26.5) to[bend left=50] (16,26.5);')
c.yazi(8, -8, 'başlangıç')
c.yigin(42, 0, A[:2], 'Y')
c.yigin(58, 0, A[:1:-1], 'G', gor([18]), 'turuncu')
c.yazi(50, -8, '21 ve 18\'e bakıldı')
c.yigin(84, 0, [], 'Y')
c.yigin(100, 0, A[::-1], 'G', renk='turuncu')
c.o.append('\\draw[->,yesil,thick] (100,26.5) to[bend right=50] (84,26.5);')
c.yazi(92, -8, 'hepsi bitti, sıra ters')
c.yigin(126, 0, A, 'Y')
c.yazi(126, -8, 'geri yüklendi')
yaz('gez_yigin', c.tikz())

c = Ciz()
for i in range(5):
    v = B[i % 4:] + B[:i % 4] if i < 4 else B
    x = 0 if i < 3 else 0
    c.kuyruk(66 * (i % 2), -17 * (i // 2), B[i:] + B[:i], {B[i - 1]: 'cur'} if i else {}, ad='başlangıç' if not i else f'{B[i - 1]} arkaya geçti' + (', tur bitti' if i == 4 else ''))
yaz('gez_kuyruk', c.tikz())

c = Ciz()
c.avl(0, 0, avl_kur(C), ad='içkök: 18, 21, 24, 33')
yaz('gez_avl', c.tikz())
c = Ciz()
c.avl(0, 0, avl_kur(C), {21: 'cmp', 33: 'cmp', 24: 'done'}, ad='24 var mı? 21, 33, \\textbf{24}: var')
c.avl(58, 0, avl_kur(C), {21: 'cmp', 18: 'cmp'}, ad='15 var mı? 21, 18, NULL: \\textbf{yok}')
yaz('ara_avl', c.tikz())
c = Ciz()
c.bplus(0, 0, *bp_kur(C), ad='yapraklar: 18, 21, 24, 33')
yaz('gez_bplus', c.tikz())
c = Ciz()
c.bplus(0, 0, *bp_kur(C), {'k0': 'cmp', 24: 'done'}, ad='24 var mı? 24 $\\ge$ 24, sağa: \\textbf{var}')
c.bplus(58, 0, *bp_kur(C), {'k0': 'cmp', 18: 'cmp', 21: 'cmp'}, ad='15 var mı? 15 $<$ 24, sola: \\textbf{yok}')
yaz('ara_bplus', c.tikz())


# ================================================================== 6. Tur tur şekiller ve izleme tabloları
AD = {'liste': 'liste', 'yigin': 'yığın', 'kuyruk': 'kuyruk', 'avl': 'AVL', 'bplus': 'B+'}


def turlar(on, yapilar, tip, adlar=None):
    """Tek döngülü soruda her tur için bir şekil: d08_<on><tur>.tex"""
    m = Motor(yapilar).calis(tip)
    ilk = [list(v) for _, v in yapilar]
    t0 = yapilar[0][0]
    for u, z in enumerate(m.iz):
        c = Ciz()
        no = z['no']
        x = 0
        if t0 == 'yigin':
            Y, G = z['durum']
            c.yigin(5, -12, Y, 'Y')
            c.yigin(20, -12, G, 'G', {no: 'cur'}, 'turuncu')
            x = 34
        elif t0 == 'kuyruk':
            kal = z['durum'][0][:-1]
            c.yazi(4, 7, '\\texttt{o}', 'text=turuncu')
            c.kutu(4, 0, no, 'cur')
            c.kuyruk(20, 0, kal, bos=1)
            c.o.append(f'\\draw[->,turuncu,densely dashed,thick] (4,-3.4)|-({20 + 9 * len(kal) + 4:g},-11)--({20 + 9 * len(kal) + 4:g},-4.4);')
            x = 66
        for j, yol, var in z['ara']:
            t, _ = yapilar[j]
            mk = {q: 'done' if q == no else 'cmp' for q in yol}
            if t == 'liste':
                c.liste(x + 10, 0, ilk[j], mk)
                x += 78
            elif t == 'kuyruk':
                c.kuyruk(x + 6, 0, ilk[j], mk)
                x += 60
            elif t == 'avl':
                c.avl(x + 4, 6, avl_kur(ilk[j]), mk)
                x += 44
            elif t == 'yigin':
                c.yigin(x + 5, -12, ilk[j], 'Y', mk)
                x += 20
        yaz(f'{on}{u + 1}', c.tikz())
    return m


def izle(ad, yapilar, tip, dersler, alan=None):
    """Her öğrenci için: nerede gezildi, nerede arandı, ne bulundu, yazıldı mı? alan: gezilen B+ ağacı ada (0) ya da soyada (1) göreyse"""
    m = Motor(yapilar)
    if alan is not None:
        assert yapilar[0][0] == 'bplus' and tip in ('hepsi', 'sadece')     # bu ağaçta yalnız gezilir, aranmaz
        m.y[0]['v'].sort(key=lambda x: OGR[x][alan])
    m.calis(tip)
    o = []
    es = {x: x for v in yapilar for x in v[1]}
    onceki = None
    pl = plan(tip, len(yapilar))
    for u, z in enumerate(m.iz):
        if onceki is not None and z['kisim'] != onceki:
            o.append('\\midrule')
        i = pl[z['kisim']][0]
        ar = []
        for j, yol, var in z['ara']:
            t = yapilar[j][0]
            ar.append(f"{dersler[j]}: " + (r'\textcolor{yesil}{\textbf{var}}' if var else r'\textcolor{vurgu}{yok}'))
        ilkmi = z['kisim'] != onceki
        onceki = z['kisim']
        son = ('' if z['s'] is None else f"s = {z['s']}, kaydet") if tip == 'encok' else (f"\\textbf{{{z['no']} yazılır}}" if z['yaz'] else 'yazılmaz')
        if tip == 'encok' and z['s'] is None:
            son = 'atla'
        o.append(f"{(dersler[i] + ' (' + AD[yapilar[i][0]] + ')') if ilkmi else ''} & {z['no']} & {', '.join(ar)} & {son}\\\\")
    yaz(ad, '\\begin{tabularx}{\\linewidth}{l c X l}\n\\toprule Gezilen & Öğrenci & Ötekilerde arama & Karar\\\\\\midrule\n' + '\n'.join(o) + '\n\\bottomrule\n\\end{tabularx}')
    yaz(ad + '_son', ', '.join(map(str, m.out)), True)
    return m


# Tip 1: ortak alan. Yığın VYA = A, liste Mat = B
m = turlar('t1_', [(Y_, A), (L_, B)], 'hepsi')
assert m.out == [21, 15]
izle('iz1', [(Y_, A), (L_, B)], 'hepsi', ['VYA', 'Mat'])
halka('halka1', m.out, False, ('VYA', 'Mat'))
m = izle('iz1ters', [(L_, B), (Y_, A)], 'hepsi', ['Mat', 'VYA'])
assert m.out == [15, 21]
# Tip 2: sadece. Kuyruk Matematik = A, liste İstatistik = B
m = turlar('t2_', [(K_, A), (L_, B)], 'sadece')
assert m.out == [12, 18]
izle('iz2', [(K_, A), (L_, B)], 'sadece', ['Matematik', 'İstatistik'])
halka('halka2', m.out, False, ('Matematik', 'İstatistik'))
# Tip 3: üç dersi de. Yığın Matematik = A, AVL Hayat Bilgisi = C, kuyruk Türkçe = B
m = turlar('t3_', [(Y_, A), (A_, C), (K_, B)], 'hepsi')
assert m.out == [21]
izle('iz3', [(Y_, A), (A_, C), (K_, B)], 'hepsi', ['Matematik', 'Hayat Bilgisi', 'Türkçe'])
halka('halka3', m.out, True, ('Mat.', 'Türkçe', 'Hayat B.'))
# Tip 4: sadece bir ders. AVL Lojik = C, yığın Olasılık = A, liste İngilizce = B
m = izle('iz4', [(A_, C), (Y_, A), (L_, B)], 'tek', ['Lojik', 'Olasılık', 'İngilizce'])
assert m.out == [33, 12, 27]
halka('halka4', m.out, True, ('Olasılık', 'İngilizce', 'Lojik'))
# Tip 5: en az iki. Yığın Müzik = A, kuyruk Matematik = B, B+ Fizik = C (ağaç gezilmez, yalnız aranır)
m = izle('iz5', [(Y_, A), (K_, B), (B_, C)], 'enaz2', ['Müzik', 'Matematik', 'Fizik'])
assert m.out == [21, 18, 15, 24]
halka('halka5', m.out, True, ('Müzik', 'Matematik', 'Fizik'))
izle('iz5b', [(L_, A), (K_, B), (A_, C)], 'enaz2', ['A dersi', 'B dersi', 'C dersi'])
# Tip 6: tam iki. Kuyruk Olasılık = B, yığın Lojik = A, B+ Felsefe = C
m = izle('iz6', [(K_, B), (Y_, A), (B_, C)], 'tam2', ['Olasılık', 'Lojik', 'Felsefe'])
assert m.out == [15, 24, 18]
halka('halka6', m.out, True, ('Lojik', 'Olasılık', 'Felsefe'))
# Tip 7: en çok. Liste Coğrafya = B, yığın Tarih = A, B+ Almanca = C
m = izle('iz7', [(L_, B), (Y_, A), (B_, C)], 'encok', ['Coğrafya', 'Tarih', 'Almanca'])
assert m.out == [21] and m.enc == 3
halka('halka7', m.out, True, ('Tarih', 'Coğrafya', 'Almanca'))
yaz('S7', '\\begin{tabular}{l ' + 'c' * len(m.S) + '}\n\\toprule Öğrenci & ' + ' & '.join(str(a) for a, _ in m.S) + '\\\\\nDers sayısı & ' + ' & '.join((f'\\textbf{{{b}}}' if b == m.enc else str(b)) for _, b in m.S) + '\\\\\\bottomrule\n\\end{tabular}')
A2, B2, C2 = [x for x in A if x != 21], [x for x in B if x != 21], [x for x in C if x != 21]
m = Motor([(L_, B2), (Y_, A2), (B_, C2)]).calis('encok')
assert m.enc == 2
yaz('encok_21siz', ', '.join(map(str, sorted(m.out))), True)
# Çıkmış sorular, aynı veriyle
assert izle('iz_fin20', [(A_, C), (L_, B)], 'sadece', ['Fizik', 'Programlama']).out == [18, 33]
assert izle('iz_but20', [(B_, C), (L_, B), (A_, A)], 'sadece', ['Ağlar', 'İstatistik', 'Dif. Denk.'], 1).out == [33]
assert izle('iz_fin21', [(B_, C), (L_, B), (Y_, A)], 'hepsi', ['Programlama', 'Ayrık Mat.', 'Matematik'], 0).out == [21]
assert izle('iz_foto', [(L_, B), (Y_, A), (K_, C)], 'hepsi', ['Veritabanı', 'Matematik', 'Programlama']).out == [21]


# ================================================================== 7. Yanlış kodlar gerçekten ne yazıyor?
def yanlis_else(gez, ara):
    """if (o.no != d->ogr.no) Yaz(o): her eşleşmeyen karşılaştırmada yazar"""
    return [x for x in gez for y in ara if x != y]


o = yanlis_else(A, B)
yaz('yanlis1', ', '.join(map(str, o)), True)
yaz('yanlis1_adet', str(len(o)), True)
yaz('yanlis1_ortak', ' ve '.join(f'{x} {o.count(x)} kez' for x in (15, 21)), True)


def yanlis_size(Y):
    """for (i = 1; i <= Y.size(); i++) { a = Y.pop(); ... }: boyut her turda yeniden sorulursa"""
    Y, bak, i = Y[:], [], 1
    iz = []
    while True:
        ok_ = i <= len(Y)
        iz.append((i, len(Y), ok_))
        if not ok_:
            return bak, iz
        bak.append(Y.pop())
        i += 1


bak, iz = yanlis_size(A)
assert bak == [21, 18]
yaz('yanlis2', '\\begin{tabular}{c c c c}\n\\toprule $i$ & \\texttt{Y.size()} & $i\\le$ boyut? & Çıkan\\\\\\midrule\n' + '\n'.join(
    f"{i} & {n} & {'evet' if k else r'\textcolor{vurgu}{hayır, dur}'} & {bak[j] if k else '--'}\\\\" for j, (i, n, k) in enumerate(iz)) + '\n\\bottomrule\n\\end{tabular}')


def yanlis_kendi(Y, no_sira):
    """Yığın gezilirken aynı yığında YigindaVarMi çağrılırsa: çıkan öğrenci artık Y'de değil"""
    Y = Y[:]
    s = []
    while Y:
        x = Y.pop()
        s.append((x, x in Y))
    return s


assert not any(v for _, v in yanlis_kendi(A, None))

# ---- hangi yapıyı gezmeli? ölçerek (kimse ortak değil)
sat = []
for n in (10, 100, 1000):
    y_, a_ = boyut(0, n, 0), boyut(0, n, 10 ** 6)
    r = [Motor([(Y_, y_), (A_, a_)]).calis('hepsi').T, None]
    if n <= 1000:
        r[1] = Motor([(A_, a_), (Y_, y_)]).calis('hepsi').T
    sat.append((n, *r))
bic = lambda x: f'{x:,}'.replace(',', '\\,')
yaz('hangisi', '\\begin{tabular}{r r r}\n\\toprule Öğrenci & Yığını gez, AVL\'de ara & AVL\'yi gez, yığında ara\\\\\\midrule\n' + '\n'.join(
    f'{bic(n)} & \\textbf{{{bic(a)}}} & {bic(b)}\\\\' for n, a, b in sat) + '\n\\bottomrule\n\\end{tabular}')
print('hangi yapı:', sat)

# Ara(no) AVL: en çok 4h+3
for n in range(1, 60):
    v = random.sample(range(0, 200, 2), n)
    m = Motor([(L_, []), (A_, v)])
    h = yuk(m.y[1]['kok'])
    en = 0
    for x in range(-1, 201):
        m.iz = [dict(ara=[])]
        t = m.T
        m.ara(1, x, 1)
        en = max(en, m.T - t)
    assert en == 4 * h + 3, (n, h, en)


# ---- hocanın tahtadaki kodu: iki for, boyutlar baştan alınmış
def tahta(Y, K, av):
    T = 2 + 1
    Z, out, agac = [], [], 0
    Y, K = Y[:], K[:]
    n, k = len(Y), len(K)
    for _ in range(n):
        T += 1
        a = Y.pop()
        Z.append(a)
        T += 2 + 1
        if a in av:
            T += 1
            for _ in range(k):
                T += 1
                b = K.pop(0)
                T += 2
                if a == b:
                    out.append(a)
                    T += 1
                K.append(b)
                T += 1 + 1
            T += 1
        T += 1
    T += 1
    while Z:
        T += 3
        Y.append(Z.pop())
    return T + 1, out, Y, K


T, out, Y, K = tahta(A, B, C)
assert out == [21] and Y == A and K == B
for _ in range(500):
    y_, k_, a_ = ([random.randrange(9) for _ in range(random.randrange(1, 6))] for _ in range(3))
    y_, k_, a_ = list(dict.fromkeys(y_)), list(dict.fromkeys(k_)), list(dict.fromkeys(a_))
    T, out, Y, K = tahta(y_, k_, a_)
    assert T <= 5 * len(y_) * len(k_) + 11 * len(y_) + 5 and Y == y_ and K == k_
assert tahta([1, 2], [1, 2, 3], [1, 2])[0] == 5 * 2 * 3 + 11 * 2 + 5
assert tahta([1, 2, 7], [1, 2, 3], [9])[0] == 8 * 3 + 5


# ================================================================== 8. İşlem sayımı tabloları (toplam, ölçülmüş formülle karşılaştırılır)
def sayim(ad, harf, kisim, satirlar):
    """satirlar: (satır no, iş, görünen toplam, terimler). Terimlerin toplamı FORMUL[ad][kisim] ile aynı olmalı."""
    d = {}
    for *_, ts in satirlar:
        for k, h in ts:
            h = ''.join(sorted(h))
            d[h] = d.get(h, 0) + k
    f = {}
    for k, h in FORMUL[ad][kisim].ts:
        h = ''.join(sorted(h))
        f[h] = f.get(h, 0) + k
    assert {k: v for k, v in d.items() if v} == {k: v for k, v in f.items() if v}, (ad, kisim, d, f)
    yaz(f'say_{ad}{kisim + 1 if len(FORMUL[ad]) > 1 else ""}', '\\begin{tabular}{l l l}\n\\toprule Satır & İş & En kötü\\\\\\midrule\n' + '\n'.join(f'{a} & {b} & ${c}$\\\\' for a, b, c, _ in satirlar) + '\n\\bottomrule\n\\end{tabular}')


sayim('ortak', 'yn', 0, [('1', 'Döngü kontrolü', 'y+1', [(1, 'y'), (1, '')]), ('2', '\\texttt{pop} ve \\texttt{push}', '2y', [(2, 'y')]), ('3', 'Karşılaştırma ve \\texttt{FindNode}', 'y(1+4n+6)', [(7, 'y'), (4, 'yn')]),
      ('4', 'Yazma (kimse ortak değil)', '0', []), ('5, 6', 'Geri yükleme', '3y+1', [(3, 'y'), (1, '')])])
sayim('sadece', 'mn', 0, [('1', 'Boyutu al', '1', [(1, '')]), ('2', '\\texttt{for} başlığı', '2m+2', [(2, 'm'), (2, '')]), ('3', '\\texttt{dequeue}', 'm', [(1, 'm')]), ('4', 'Karşılaştırma ve \\texttt{FindNode}', 'm(1+4n+6)', [(7, 'm'), (4, 'mn')]),
      ('5', 'Yazma', 'm', [(1, 'm')]), ('6', '\\texttt{enqueue}', 'm', [(1, 'm')])])
sayim('uc', 'yak', 0, [('1', 'Döngü kontrolü', 'y+1', [(1, 'y'), (1, '')]), ('2', '\\texttt{pop} ve \\texttt{push}', '2y', [(2, 'y')]), ('3', 'İki koşul', '2y', [(2, 'y')]), ('3', 'AVL\'de arama', r'c\,y\log a', []), ('3', 'Kuyrukta arama', 'y(5k+6)', [(5, 'yk'), (6, 'y')]),
      ('4', 'Yazma', 'y', [(1, 'y')]), ('5, 6', 'Geri yükleme', '3y+1', [(3, 'y'), (1, '')])])
sayim('tam2', 'kyb', 0, [('1', 'Boyutu al', '1', [(1, '')]), ('2', '\\texttt{for} başlığı', '2k+2', [(2, 'k'), (2, '')]), ('3', '\\texttt{dequeue}', 'k', [(1, 'k')]), ('4', 'Yığında arama', 'k(1+7y+5)', [(6, 'k'), (7, 'ky')]), ('5', 'B+\'ta arama', r'k+c\,k\log b', [(1, 'k')]),
      ('6, 7', 'Karşılaştırma, yazma', '2k', [(2, 'k')]), ('8', '\\texttt{enqueue}', 'k', [(1, 'k')])])
sayim('tam2', 'kyb', 1, [('9', 'Döngü kontrolü', 'y+1', [(1, 'y'), (1, '')]), ('10', '\\texttt{pop} ve \\texttt{push}', '2y', [(2, 'y')]), ('11', 'İki koşul', '2y', [(2, 'y')]), ('11', 'Kuyrukta arama', 'y(5k+5)', [(5, 'y'), (5, 'ky')]), ('11', 'B+\'ta arama', r'c\,y\log b', []),
      ('12', 'Yazma', 'y', [(1, 'y')]), ('13, 14', 'Geri yükleme', '3y+1', [(3, 'y'), (1, '')])])


# ================================================================== 9. Aynı şehirde oturanlar (2024-25 bütünleme) ve soyadı aynı olanlar
def esler(S, alan):
    """S'deki her öğrenci için aynı alanı taşıyan başka biri var mı?"""
    T, out = 1, []
    for d in S:
        T += 1 + 1 + 1
        bulundu = False
        for e in S:
            T += 1 + 2
            if e != d and OGR[e][alan] == OGR[d][alan]:
                bulundu = True
                T += 1
            T += 1
        T += 1 + 1
        if bulundu:
            out.append(d)
            T += 1
        T += 1
    return out, T + 1


m = Motor([(Y_, A), (K_, B), (B_, C)]).calis('enaz2')
S = m.out[::-1]                                   # InsertNode(0, o) başa ekler
out, T = esler(S, 2)
assert sorted(out) == [15, 21]
yaz('sehir_S', ', '.join(f'{x} ({OGR[x][2]})' for x in S), True)
yaz('sehir_son', ' ve '.join(map(str, out)), True)
izle('iz_but24', [(Y_, A), (K_, B), (B_, C)], 'enaz2', ['Kimya', 'Grafik', 'Tasarım'])
yaz('iz_but24', (HERE / 'd08_iz_but24.tex').read_text(encoding='utf-8').rstrip('%').rstrip().replace(' yazılır}', ' S\'ye}').replace('yazılmaz', 'atla'))
yaz('sehir_tab', '\\begin{tabular}{c c l l}\n\\toprule Öğrenci & Şehir & Listede aynı şehirden başka biri & Karar\\\\\\midrule\n' + '\n'.join(
    f"{x} & {OGR[x][2]} & {', '.join(str(e) for e in S if e != x and OGR[e][2] == OGR[x][2]) or 'yok'} & {'\\textbf{yazılır}' if x in out else 'yazılmaz'}\\\\" for x in S) + '\n\\bottomrule\n\\end{tabular}')
for p in range(1, 8):                              # herkes aynı şehirde: en kötü durum
    s_ = {x: OGR[x] for x in OGR}
    OGR.update({x: (OGR[x][0], OGR[x][1], 'Konya') for x in OGR})
    _, T = esler(list(OGR)[:p], 2)
    OGR.update(s_)
    assert T == (5 * p * p + 6 * p + 2 if p > 1 else 12), (p, T)   # bulundu = true en çok p-1 kez

# T: Yaz (1) yerine InsertNode(0, o) (13) çalışır, sonra S listesi ikinci kez taranır. p: en az iki ders alanlar
for _ in range(4000):
    kume = [random.sample(range(10, 10 + random.choice([6, 9, 14])), random.randrange(1, 7)) for _ in range(3)]
    OG = {x: random.choice('AAB') for x in range(10, 40)}
    m_ = Motor(list(zip((Y_, K_, B_), kume))).calis('enaz2')
    eski, OGR_ = OGR, {x: ('', '', OG[x]) for x in OG}
    OGR = OGR_
    _, t = esler(m_.out, 2)
    OGR = eski
    y, k, _b = map(len, kume)
    p = len(m_.out)
    assert p <= y + k and m_.T - m_.agac + 12 * p + t <= 12 * y * k + 17 * y + 11 * k + 5 + 12 * p + max(5 * p * p + 6 * p + 2, 12 if p == 1 else 0), (kume, p)


# ================================================================== 10. Akış diyagramları (gez, ara, yaz)
def akis(ad, basla, ilk, kosul_, ic, karar, yazk, ileri, son='Bitir', gn=44, dongu=False):
    """ic: (metin, fonk mu) listesi; ileri None ise yazmadan sonra doğrudan başa dönülür"""
    o = [r'\begin{tikzpicture}[ak]', f'\\node[basla] (b) {{{basla}}};']
    ust = 'b'
    if ilk:
        o.append(f'\\node[islem,below=of b,text width={gn}mm] (i) {{{ilk}}};\\draw[ok] (b)--(i);')
        ust = 'i'
    o.append(f"\\node[{'dongu' if dongu else 'karar'},below=of {ust}] (k) {{{kosul_}}};\\draw[ok] ({ust})--(k);")
    evet = '' if dongu else 'node[right]{Evet}'
    alt = 'k'
    for j, (g, fn) in enumerate(ic):
        o.append(f"\\node[{'fonk' if fn else 'islem'},below={'8mm' if j == 0 else '5mm'} of {alt},text width={gn}mm] (g{j}) {{{g}}};\\draw[ok] ({alt})--{evet if j == 0 else ''}(g{j});")
        alt = f'g{j}'
    o.append(f"\\node[karar,below={'9mm' if alt == 'k' else '5mm'} of {alt},aspect=2.8] (s) {{{karar}}};\\draw[ok] ({alt})--{evet if alt == 'k' else ''}(s);")
    o.append(f'\\node[{f"fonk,text width={gn}mm" if "Kaydet" in yazk or "InsertNode" in yazk else "ekran"},below=9mm of s] (y) {{{yazk}}};\\draw[ok] (s)--node[right]{{Evet}}(y);')
    if ileri:
        o.append(f'\\node[islem,below=8mm of y,text width={gn}mm] (n) {{{ileri}}};\\draw[ok] (y)--(n);')
        o.append(r'\node[fit=(k)(s)(n),inner sep=0pt] (F) {};\coordinate (R) at ($(F.east |- s.east)+(7mm,0)$);\draw[ok] (s.east)--node[above,pos=.4]{Hayır}(R)|-(n.east);')
        o.append(r'\coordinate (S) at ($(F.west)+(-6mm,0)$);\draw[ok] (n.west)-|(S |- k.west)--(k.west);')
    else:
        o.append(r'\node[fit=(k)(s)(y)' + ''.join(f'(g{j})' for j in range(len(ic))) + r',inner sep=0pt] (F) {};')
        o.append(r'\coordinate (J) at ($(y.south)+(0,-5mm)$);\coordinate (R) at ($(F.east |- s.east)+(7mm,0)$);\draw[thick] (y)--(J);\draw[thick] (s.east)--node[above,pos=.4]{Hayır}(R)|-(J);')
        o.append(r'\coordinate (S) at ($(F.west)+(-6mm,0)$);\draw[ok] (J)-|(S |- k.west)--(k.west);')
    o.append(f"\\node[{'dur' if son == 'Bitir' else 'islem,text width=40mm'},right=16mm of k] (d) {{{son}}};\\draw[ok] (k)--{'' if dongu else 'node[above]{Hayır}'}(d);")
    if son != 'Bitir':
        o.append(r'\node[dur,below=7mm of d] (z) {Bitir};\draw[ok] (d)--(z);')
    yaz(ad, '\n'.join(o + [r'\end{tikzpicture}']))


def akis_ickok(ad, isim, karar, yazk, ic=()):
    k = isim.split('(')[0]
    R = r'$\to$'
    yaz(ad, '\n'.join([r'\begin{tikzpicture}[ak]', f'\\node[basla] (b) {{{isim}}};', r'\node[karar,below=of b] (k) {d == NULL ?};\draw[ok] (b)--(k);',
        f'\\node[fonk,below=8mm of k,text width=36mm] (l) {{{k}(d{R}sol)}};\\draw[ok] (k)--node[right]{{Hayır}}(l);',
        f'\\node[karar,below=of l,aspect=2.8] (s) {{{karar}}};\\draw[ok] (l)--(s);', f'\\node[ekran,below=9mm of s] (y) {{{yazk}}};\\draw[ok] (s)--node[right]{{Evet}}(y);',
        f'\\node[fonk,below=8mm of y,text width=36mm] (r) {{{k}(d{R}sağ)}};\\draw[ok] (y)--(r);', r'\coordinate (R) at ($(s.east)+(6mm,0)$);\draw[ok] (s.east)--node[above]{Hayır}(R)|-(r.east);',
        r'\node[dur,below=of r] (d) {Bitir};\draw[ok] (r)--(d);', r'\coordinate (S) at ($(s.west)+(-7mm,0)$);\draw[ok] (k.west)--node[above]{Evet}(k.west -| S)|-(d.west);', r'\end{tikzpicture}']))


OK = r'$\to$'
N = r'\\ '
akis('akis_genel', 'Soru(yapılar)', 'gezilecek yapının\\\\ ilk öğrencisine konumlan', 'sırada öğrenci var mı ?', [('öğrenciyi al\\\\ (pop, dequeue, d$\\to$ogr)', 0), ('öteki yapılarda ara', 1)], 'istenen koşul sağlandı mı ?', 'Yaz(öğrenci)', 'sonraki öğrenciye geç\\\\ (enqueue, next)', son='boşalan yapıyı\\\\ geri yükle')
akis('akis_t1', 'IkiDersiAlanlar(vya, mat)', None, 'vya.isEmpty() == false ?', [('o = vya.pop()\\\\ G.push(o)', 0)], 'mat.FindNode(o.no) $>$ 0 ?', 'Yaz(o)', None, son='G boşalana kadar\\\\ vya.push(G.pop())')
akis('akis_t2', 'SadeceMatematik(mat, ist)', 's = mat.size()', 'i = 0;\\; i $<$ s;\\; i++', [('o = mat.dequeue()', 0)], 'ist.FindNode(o.no) == 0 ?', 'Yaz(o)', 'mat.enqueue(o)', dongu=True)
akis('akis_t3', 'UcDersiAlanlar(mat, hayat, turkce)', None, 'mat.isEmpty() == false ?', [('o = mat.pop()\\\\ G.push(o)', 0)], 'hayat.Ara(o.no) != NULL ve\\\\ KuyruktaVarMi(turkce, o.no)\\\\ == true ?', 'Yaz(o)', None, son='G boşalana kadar\\\\ mat.push(G.pop())')
akis_ickok('akis_t4a', 'LojikGez(d)', 'YigindaVarMi(olas, d$\\to$ogr.no)\\\\ == false ve\\\\ ing.FindNode(d$\\to$ogr.no) == 0 ?', 'Yaz(d$\\to$ogr)')
akis('akis_t4b', '2. kısım: Olasılık', None, 'olas.isEmpty() == false ?', [('o = olas.pop()\\\\ G.push(o)', 0)], 'lojik.Ara(o.no) == NULL ve\\\\ ing.FindNode(o.no) == 0 ?', 'Yaz(o)', None, son='G boşalana kadar\\\\ olas.push(G.pop())')
akis('akis_t4c', '3. kısım: İngilizce', 'd = ing.head', 'd != NULL ?', [], 'lojik.Ara(d$\\to$ogr.no) == NULL ve\\\\ YigindaVarMi(olas, d$\\to$ogr.no)\\\\ == false ?', 'Yaz(d$\\to$ogr)', 'd = d$\\to$next')
akis('akis_t5a', '1. kısım: Müzik', None, 'muzik.isEmpty() == false ?', [('o = muzik.pop()\\\\ G.push(o)', 0), ('v1 = KuyruktaVarMi(mat, o.no)', 1), ('v2 = (fizik.Ara(o.no) != NULL)', 1)], 'v1 == true veya v2 == true ?', 'Yaz(o)', None, son='G boşalana kadar\\\\ muzik.push(G.pop())', gn=64)
akis('akis_t5b', '2. kısım: Matematik', 's = mat.size()', 'i = 0;\\; i $<$ s;\\; i++', [('o = mat.dequeue()', 0)], 'YigindaVarMi(muzik, o.no) == false\\\\ ve fizik.Ara(o.no) != NULL ?', 'Yaz(o)', 'mat.enqueue(o)', dongu=True)
akis('akis_t6a', '1. kısım: Olasılık', 's = olas.size()', 'i = 0;\\; i $<$ s;\\; i++', [('o = olas.dequeue()', 0), ('v1 = YigindaVarMi(lojik, o.no)', 1), ('v2 = (felsefe.Ara(o.no) != NULL)', 1)], 'v1 != v2 ?', 'Yaz(o)', 'olas.enqueue(o)', gn=64, dongu=True)
akis('akis_t6b', '2. kısım: Lojik', None, 'lojik.isEmpty() == false ?', [('o = lojik.pop()\\\\ G.push(o)', 0)], 'KuyruktaVarMi(olas, o.no) == false\\\\ ve felsefe.Ara(o.no) != NULL ?', 'Yaz(o)', None, son='G boşalana kadar\\\\ lojik.push(G.pop())')
akis('akis_t7b', '2. kısım: Tarih', None, 'tarih.isEmpty() == false ?', [('o = tarih.pop()\\\\ G.push(o)', 0)], 'cog.FindNode(o.no) == 0 ?', 's = 1;\\; Almanca\'da varsa s = 2\\\\ Kaydet(o, s)', None, son='G boşalana kadar\\\\ tarih.push(G.pop())')
akis('akis_t7c', '3. kısım: Almanca', 'o = alm.IlkOgrenci()', 'o != NULL ?', [], 'cog.FindNode(o.no) == 0 ve\\\\ YigindaVarMi(tarih, o.no) == false ?', 'Kaydet(o, 1)', 'o = alm.SonrakiOgrenci(o)')
akis('akis_t7d', '4. kısım: S listesi', 'd = S.head', 'd != NULL ?', [], f'd{OK}s == enCok ?', f'Yaz(d{OK}ogr)', f'd = d{OK}next')
akis('akis_v25a', '1. kısım: A dersi', 'd = a.head', 'd != NULL ?', [(f'v1 = KuyruktaVarMi(b, d{OK}ogr.no)', 1), (f'v2 = (c.Ara(d{OK}ogr.no) != NULL)', 1)], 'v1 == true veya v2 == true ?', f'Yaz(d{OK}ogr)', f'd = d{OK}next', gn=64)
akis('akis_v25b', '2. kısım: B dersi', 's = b.size()', 'i = 0;\\; i $<$ s;\\; i++', [('o = b.dequeue()', 0)], 'a.FindNode(o.no) == 0 ve\\\\ c.Ara(o.no) != NULL ?', 'Yaz(o)', 'b.enqueue(o)', dongu=True)
akis('akis_sehira', '1. kısım: Kimya', None, 'kimya.isEmpty() == false ?', [('o = kimya.pop()\\\\ G.push(o)', 0), ('v1 = KuyruktaVarMi(grafik, o.no)', 1), ('v2 = (tasarim.Ara(o.no) != NULL)', 1)], 'v1 == true veya v2 == true ?', 'S.InsertNode(0, o)', None, son='G boşalana kadar\\\\ kimya.push(G.pop())', gn=64)

yaz('akis_t7a', '\n'.join([r'\begin{tikzpicture}[ak]', r'\node[basla] (b) {1. kısım: Coğrafya};', r'\node[islem,below=of b,text width=44mm] (i) {d = cog.head};\draw[ok] (b)--(i);',
    r'\node[karar,below=of i] (k) {d != NULL ?};\draw[ok] (i)--(k);', r'\node[islem,below=8mm of k,text width=44mm] (g) {s = 1};\draw[ok] (k)--node[right]{Evet}(g);',
    r'\node[karar,below=5mm of g,aspect=2.8] (s) {YigindaVarMi(tarih, d$\to$ogr.no)\\ == true ?};\draw[ok] (g)--(s);', r'\node[islem,right=14mm of s] (s1) {s = s + 1};\draw[ok] (s)--node[above]{Evet}(s1);',
    r'\node[karar,below=9mm of s,aspect=2.8] (u) {alm.Ara(d$\to$ogr.no)\\ != NULL ?};\draw[ok] (s)--node[right,pos=.4]{Hayır}(u);\draw[ok] (s1.south)|-($(u.north)+(0,3mm)$);',
    r'\node[islem] (u1) at (s1 |- u) {s = s + 1};\draw[ok] (u)--node[above]{Evet}(u1);', r'\node[fonk,below=9mm of u,text width=44mm] (y) {Kaydet(d$\to$ogr, s)};\draw[ok] (u)--node[right,pos=.4]{Hayır}(y);\draw[ok] (u1.south)|-($(y.north)+(0,3mm)$);',
    r'\node[islem,below=5mm of y,text width=44mm] (n) {d = d$\to$next};\draw[ok] (y)--(n);', r'\coordinate (S) at ($(s.west)+(-6mm,0)$);\draw[ok] (n.west)-|(S |- k.west)--(k.west);',
    r'\node[dur,right=16mm of k] (d) {Bitir};\draw[ok] (k)--node[above]{Hayır}(d);', r'\end{tikzpicture}']))
yaz('akis_sehirb', '\n'.join([r'\begin{tikzpicture}[ak]', r'\node[basla] (b) {3. kısım: S listesi};', r'\node[islem,below=of b,text width=40mm] (i) {d = S.head};\draw[ok] (b)--(i);',
    r'\node[karar,below=of i] (k) {d != NULL ?};\draw[ok] (i)--(k);', r'\node[islem,below=8mm of k,text width=40mm] (g) {bulundu = false\\ e = S.head};\draw[ok] (k)--node[right]{Evet}(g);',
    r'\node[karar,below=7mm of g] (m) {e != NULL ?};\draw[ok] (g)--(m);', r'\node[karar,below=9mm of m,aspect=2.8] (s) {e != d ve\\ e$\to$ogr.sehir == d$\to$ogr.sehir ?};\draw[ok] (m)--node[right]{Evet}(s);',
    r'\node[islem,below=9mm of s,text width=40mm] (y) {bulundu = true};\draw[ok] (s)--node[right]{Evet}(y);', r'\node[islem,below=6mm of y,text width=40mm] (n) {e = e$\to$next};\draw[ok] (y)--(n);',
    r'\coordinate (R) at ($(s.east)+(6mm,0)$);\draw[ok] (s.east)--node[above]{Hayır}(R)|-(n.east);', r'\coordinate (S) at ($(s.west)+(-6mm,0)$);\draw[ok] (n.west)-|(S |- m.west)--(m.west);',
    r'\node[karar,right=30mm of m] (q) {bulundu == true ?};\draw[ok] (m)--node[above]{Hayır}(q);', r'\node[ekran,below=9mm of q] (z) {Yaz(d$\to$ogr)};\draw[ok] (q)--node[right]{Evet}(z);',
    r'\node[islem,below=8mm of z] (v) {d = d$\to$next};\draw[ok] (z)--(v);', r'\coordinate (P) at ($(q.east)+(5mm,0)$);\draw[ok] (q.east)--node[above]{Hayır}(P)|-(v.east);',
    r'\coordinate (W) at ($(S |- n.south)+(-6mm,-4mm)$);\draw[ok] (v.south)|-(W)--(W |- k.west)--(k.west);',
    r'\node[dur,right=16mm of k] (d) {Bitir};\draw[ok] (k)--node[above]{Hayır}(d);', r'\end{tikzpicture}']))


# ================================================================== 11. Animasyonla karşılaştırma verisi
def kayit(k):
    j = lambda v: ','.join(map(str, v))
    return '|'.join([k['c'], str(k['l']), str(k['T']), j(k['out']), ' '.join(f'{a}:{b}' for a, b in k['S']), str(k['enc']), '' if k['el'] is None else str(k['el']),
                     '/'.join(j(v) + '+' + j(g) for v, g in k['y']), ' '.join(sorted(f'{a}={b}' for a, b in k['mk'].items()))])


if '--json' in sys.argv:
    J = []

    def ekle(yp, tip, adim):
        m = Motor(yp, adim).calis(tip)
        J.append(dict(yp=[[t, v] for t, v in yp], tip=tip, adim=adim, kod=[kod(yp[i][0], kip, [yp[j][0] for j in dig])[0] for i, kip, dig in plan(tip, len(yp))],
                      kare=[kayit(k) for k in m.kare]))
    for tip, yp in (('hepsi', [(Y_, A), (L_, B)]), ('hepsi', [(L_, B), (Y_, A)]), ('sadece', [(K_, A), (L_, B)]), ('hepsi', [(Y_, A), (A_, C), (K_, B)]), ('tek', [(A_, C), (Y_, A), (L_, B)]),
                    ('enaz2', [(Y_, A), (K_, B), (B_, C)]), ('tam2', [(K_, B), (Y_, A), (B_, C)]), ('encok', [(L_, B), (Y_, A), (B_, C)])):
        for ad in (True, False):
            ekle(yp, tip, ad)
    for _ in range(400):
        n = random.choice([2, 3])
        tur = random.sample(list(HARF), n)
        yp = [(t, random.sample(range(10, 20), random.randrange(0, 7))) for t in tur]
        ekle(yp, random.choice(['hepsi', 'sadece', 'tek', 'enaz2', 'tam2'] + (['encok'] if n == 3 else [])), random.random() < .5)
    Path(sys.argv[sys.argv.index('--json') + 1]).write_text(json.dumps(J, ensure_ascii=False), encoding='utf-8')
    print(f'{len(J)} örnek, {sum(len(x["kare"]) for x in J)} kare')
print(f'{len(yazilan)} parça yazıldı')
