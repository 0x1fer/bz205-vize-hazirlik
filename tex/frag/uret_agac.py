#!/usr/bin/env python3
"""Bölüm 6 (ikili ağaçlar, ikili arama ağaçları) şekillerini ve tablolarını algoritmayı çalıştırarak üretir.

Kullanım: python3 frag/uret_agac.py           -> frag/d06_*.tex dosyalarını yazar
          python3 frag/uret_agac.py --json F  -> animasyonla karşılaştırma için her adımı F'ye yazar
Akış diyagramları (d06_akis_*.tex) elle yazılmıştır, bu betik onlara dokunmaz.

Kurallar (video 12 ve 13, slayt 5-bst_tr):
  Arama ağacı : solda küçükler, sağda büyükler, her düğümde. Eşit değer sağa.
  Silme       : yaprak -> sil; tek çocuk -> çocuk dedeye; iki çocuk -> sağ alt ağacın en küçüğü yerine.
  Yükseklik   : kenar sayısı, yaprak 0 (slayt sayfa 5).
  İşlem sayımı: her satır 1 işlem, && ile bağlı iki koşul 2 işlem (bölüm 2'deki kural).
tree.js içindeki iaa ve gezme aynı kuralları uygular; biri değişirse öteki de değişmeli.
"""
import itertools
import json
import re
import sys
from collections import Counter
from math import ceil, log2
from pathlib import Path

HERE = Path(__file__).resolve().parent
yazilan = []


def yaz(ad, metin, satir_ici=False):
    (HERE / f'd06_{ad}.tex').write_text(metin.strip() + ('%\n' if satir_ici else '\n'), encoding='utf-8')
    yazilan.append(ad)


# ------------------------------------------------------------------ değerler ve düğüm
ALFABE = 'A B C Ç D E F G Ğ H I İ J K L M N O Ö P Q R S Ş T U Ü V W X Y Z'.split()


def sira(t):
    t = str(t)
    return (0, float(t)) if re.fullmatch(r'\d+(\.\d+)?', t) else (1, [ALFABE.index(c) for c in t])


class D:
    say = 0

    def __init__(self, t, l=None, r=None):
        D.say += 1
        self.no, self.t, self.l, self.r = D.say, str(t), l, r

    def __str__(self):
        if not self.l and not self.r:
            return self.t
        return f"{self.t}({self.l or '-'},{self.r or '-'})"


def kopya(d):
    if d is None:
        return None
    y = D(d.t, kopya(d.l), kopya(d.r))
    y.no = d.no
    return y


def hepsi(d):
    return [] if d is None else hepsi(d.l) + [d] + hepsi(d.r)


def yuk(d):
    return -1 if d is None else 1 + max(yuk(d.l), yuk(d.r))


def oku(s):
    """'15(6(3,7),18)' yazımını ağaca çevirir, çocuksuz '-' boş yerdir."""
    m = re.match(r'([^(),]+)', s)
    ad, s = m[1], s[m.end():]
    if ad == '-' and not s.startswith('('):
        return None, s
    d = D(ad)
    if s.startswith('('):
        d.l, s = oku(s[1:])
        d.r, s = oku(s[1:])
        s = s[1:]
    return d, s


def agac(s):
    return oku(s.replace(' ', ''))[0]


# ------------------------------------------------------------------ arama ağacı işlemleri; olay = animasyonla ortak adım kaydı
class Agac:
    def __init__(self, degerler=()):
        self.kok, self.olay = None, []
        for x in degerler:
            self.ekle(x)

    def _bak(self, x, d):
        yon = 'sol' if sira(x) < sira(d.t) else 'sag'
        self.olay.append(['bak', d.t, yon])
        return yon

    def ekle(self, x):
        """Eklenen düğümü ve [(düğüm, yön)] yolunu döndürür."""
        x, yol, yeni = str(x), [], D(x)
        d = self.kok
        while d:
            yon = self._bak(x, d)
            yol.append((d, yon))
            d = d.l if yon == 'sol' else d.r
        if not yol:
            self.kok = yeni
        elif yol[-1][1] == 'sol':
            yol[-1][0].l = yeni
        else:
            yol[-1][0].r = yeni
        self.olay.append(['ekle', str(self.kok)])
        return yeni, yol

    def ara(self, x):
        yol, d = [], self.kok
        while d:
            if sira(x) == sira(d.t):
                self.olay.append(['var', d.t])
                return d, yol
            yon = self._bak(x, d)
            yol.append((d, yon))
            d = d.l if yon == 'sol' else d.r
        self.olay.append(['yok', str(x)])
        return None, yol

    def uc(self, yan='l'):
        d, yol = self.kok, []
        while getattr(d, yan):
            self.olay.append(['git', d.t])
            yol.append(d)
            d = getattr(d, yan)
        self.olay.append(['uc', d.t])
        return d, yol

    def sil(self, x):
        """Silmenin bilgilerini sözlük olarak döndürür: durum, yerine geçen, eski yerin durumu, sarı yol."""
        x, yol, d = str(x), [], self.kok
        while d and sira(x) != sira(d.t):
            yon = self._bak(x, d)
            yol.append((d, yon))
            d = d.l if yon == 'sol' else d.r
        if d is None:
            self.olay.append(['yok', x])
            return dict(durum=0, yol=yol)
        once = kopya(self.kok)
        bilgi = dict(d=d, yol=yol, once=once)

        def bagla(eski, yeni):
            for p in hepsi(self.kok):
                if p.l is eski:
                    p.l = yeni
                    return
                if p.r is eski:
                    p.r = yeni
                    return
            self.kok = yeni

        if d.l and d.r:
            self.olay.append(['durum', 3])
            m, iz = d.r, []
            while m.l:
                self.olay.append(['git', m.t])
                iz.append(m)
                m = m.l
            self.olay.append(['uc', m.t])
            bilgi.update(durum=3, m=m.t, mno=m.no, iz=[k.no for k in iz], alt=2 if m.r else 1, torun=m.r.t if m.r else None,
                         tno=m.r.no if m.r else None)
            d.t = m.t
            bilgi['ara'] = kopya(self.kok)
            self.olay.append(['yaz', str(self.kok)])
            bagla(m, m.r)
        else:
            c = d.l or d.r
            self.olay.append(['durum', 2 if c else 1])
            bilgi.update(durum=2 if c else 1, c=c.t if c else None, tno=c.no if c else None)
            bagla(d, c)
        self.olay.append(['sil', str(self.kok) if self.kok else '-'])
        return bilgi

    def silkok(self):
        return self.sil(self.kok.t)


# ------------------------------------------------------------------ gezmeler: her satır bir çağrının kesintisiz yaptığı iş
SIRA = {'once': 'YLR', 'ic': 'LYR', 'sonra': 'LRY'}
FONK = {'once': 'preorder', 'ic': 'inorder', 'sonra': 'postorder'}
AD = {'once': 'Öncekök', 'ic': 'İçkök', 'sonra': 'Sonrakök'}


def gez(kok, tur):
    """[(düğüm, derinlik, açıklama, o ana kadar yazılanlar)]"""
    satir, cikti = [], []

    def cag(d, der):
        soz = []

        def bitir():
            t = ', '.join(soz)
            satir.append((d, der, t[0].upper().replace('I', 'İ') + t[1:] if t[0] == 'i' else t[0].upper() + t[1:], list(cikti)))
            soz.clear()

        if not d.l and not d.r:
            cikti.append(d)
            soz.append('çocuğu yok, yaz')
            return bitir()
        for i, k in enumerate(SIRA[tur]):
            if k == 'Y':
                cikti.append(d)
                soz.append('yaz')
            else:
                c, yan = (d.l, 'sol') if k == 'L' else (d.r, 'sağ')
                if c:
                    soz.append(f'{yan}a in')
                    bitir()
                    cag(c, der + 1)
                    soz.append(f'{yan} bitti')
                else:
                    soz.append(f'{yan}ı yok' if yan == 'sağ' else 'solu yok')
        if not soz[-1] == 'yaz':
            soz.append('geri dön')
        bitir()

    if kok:
        cag(kok, 0)
    return satir, cikti


def dizi(kok, tur):
    return [d.t for d in gez(kok, tur)[1]]


# ------------------------------------------------------------------ ifade ağaçları
ISLEM = set('+-*/x')


def sonekten(simge, adim=None):
    s = []
    for t in simge:
        if t in ISLEM:
            r, l = s.pop(), s.pop()
            s.append(D(t, l, r))
        else:
            s.append(D(t))
        if adim is not None:
            adim.append((t, [kopya(k) for k in s], s[-1].no))
    assert len(s) == 1
    return s[0]


def onekten(simge, adim=None):
    """Simge ilk boş yere konur: önce solun dibi, sonra en yakın boş sağ."""
    kok, acik = None, []
    for t in simge:
        d = D(t)
        yer = 'kök'
        if kok is None:
            kok = d
        else:
            p = acik[-1]
            if p.l is None:
                p.l, yer = d, (p.t, 'solu')
            else:
                p.r, yer = d, (p.t, 'sağı')
                acik.pop()
        if t in ISLEM:
            acik.append(d)
        if adim is not None:
            adim.append((t, kopya(kok), d.no, yer))
    assert not acik
    return kok


def ifade(d, par=True):
    if not d.l:
        return d.t
    f = lambda c: f'({ifade(c, par)})' if par and c.l else ifade(c, par)
    return f'{f(d.l)}{d.t}{f(d.r)}'


def hesap(d):
    if not d.l:
        return float(d.t)
    a, b = hesap(d.l), hesap(d.r)
    return {'+': a + b, '-': a - b, '*': a * b, 'x': a * b, '/': a / b if b else 0}[d.t]


# ------------------------------------------------------------------ LaTeX
def isr(t):
    return {'-': '$-$', 'x': r'$\times$'}.get(t, t)


def cizim(kok, stil=None, ek='ag'):
    """stil: düğüm no -> forest seçenekleri"""
    stil = stil or {}

    def f(d):
        if d is None:
            return '[,phantom]'
        s = ''.join(',' + k for k in [stil.get(d.no, '')] if k)
        alt = '' if not (d.l or d.r) else ' ' + f(d.l) + ' ' + f(d.r)
        ad = isr(d.t)
        return f'[{ad}{s}{alt}]'

    return rf'\begin{{forest}} {ek} {f(kok)} \end{{forest}}'


def olc(s, k):
    return rf'\sigdir{{\scalebox{{{k}}}{{{s}}}}}' if k != 1 else rf'\sigdir{{{s}}}'


def izgara(kare, sutun=3, k=.72):
    """kare: (başlık, açıklama, şekil)"""
    w = {2: .48, 3: .32, 4: .24}[sutun]
    o = []
    for i in range(0, len(kare), sutun):
        g = []
        for b, a, s in kare[i:i + sutun]:
            ac = rf'\\ {{\scriptsize {a}}}' if a else ''
            g.append(rf'\begin{{minipage}}[t]{{{w}\linewidth}}\centering\small {b}{ac}\\[3pt]{olc(s, k)}\end{{minipage}}')
        bos = sutun - len(g)
        g += [rf'\begin{{minipage}}[t]{{{w}\linewidth}}\mbox{{}}\end{{minipage}}'] * (bos if i else 0)
        o.append('\\hfill\n'.join(g) + '\n\\par\\medskip')
    return '\\begin{center}\n' + '\n'.join(o) + '\n\\end{center}'


def ikili(kare, k=.85):
    return izgara(kare, 2, k)


def yolst(yol, **ek):
    return {(d[0] if isinstance(d, tuple) else d).no: 'yol' for d in yol}


def karsi(x, yol):
    """'15 $<$ 18 sola' biçiminde karşılaştırmalar"""
    o = []
    for d, yon in yol:
        im = '$<$' if yon == 'sol' else '$=$' if sira(x) == sira(d.t) else '$>$'
        o.append(f"{x} {im} {d.t} {'sola' if yon == 'sol' else 'sağa'}")
    return ', '.join(o)


def yeri(yol):
    return 'kök' if not yol else f"{yol[-1][0].t}'{ek(yol[-1][0].t, 'in')} {'solu' if yol[-1][1] == 'sol' else 'sağı'}"


BIR = 'sıfır bir iki üç dört beş altı yedi sekiz dokuz'.split()
ON = ' on yirmi otuz kırk elli altmış yetmiş seksen doksan'.split(' ')
HARF = dict(A='a', E='e', I='ı', İ='i', O='o', Ö='ö', U='u', Ü='ü', K='ke', Q='ku', X='iks', V='ve', W='ve')


def ek(w, tur):
    if re.fullmatch(r'\d+', w):
        n = int(w)
        s = BIR[n % 10] if n % 10 or n == 0 else ON[n % 100 // 10]
    elif len(w) == 1:
        s = HARF.get(w, 'te')
    else:
        s = w.replace('I', 'ı').replace('İ', 'i').lower()
    un = [c for c in s if c in 'aeıioöuü'] or ['e']
    v, son = un[-1], s[-1] in 'aeıioöuü'
    d = {'a': 'ı', 'ı': 'ı', 'o': 'u', 'u': 'u', 'e': 'i', 'i': 'i', 'ö': 'ü', 'ü': 'ü'}[v]
    return {'in': ('n' if son else '') + d + 'n', 'i': ('y' if son else '') + d, 'e': ('y' if son else '') + ('a' if v in 'aıou' else 'e')}[tur]


def ekleme(on, degerler, sutun=3, k=.72, bas=None):
    """Her eklemenin şekli ve tam çözüm tablosu"""
    a = Agac() if bas is None else bas
    kare, tab = [], []
    for i, x in enumerate(degerler, 1):
        yeni, yol = a.ekle(x)
        st = yolst(yol)
        st[yeni.no] = 'yeni'
        kare.append((rf'\textbf{{{i}. {x}}}', yeri(yol), cizim(a.kok, st)))
        tab.append(f"{i} & {x} & {karsi(x, yol) or 'ağaç boş'} & {yeri(yol)}\\\\")
    yaz(on + '_adim', izgara(kare, sutun, k))
    yaz(on + '_tablo', '\\begin{tabularx}{\\linewidth}{r l X l}\n\\toprule & Eklenen & Karşılaştırmalar & Yeri\\\\\\midrule\n' + '\n'.join(tab) + '\n\\bottomrule\\end{tabularx}')
    return a


def silme_ac(x, b):
    if b['durum'] == 1:
        return 'Yaprak, doğrudan silinir.'
    if b['durum'] == 2:
        ust = f"{b['yol'][-1][0].t}'{ek(b['yol'][-1][0].t, 'e')} bağlanır" if b['yol'] else 'kök olur'
        return f"Tek çocuğu {b['c']}, {ust}."
    s = f"İki çocuğu var. Sağın en küçüğü {b['m']} yerine geçer."
    s += f" {b['m']} eski yerinde yapraktı, silinir." if b['alt'] == 1 else f" {b['m']}'{ek(b['m'], 'in')} tek çocuğu {b['torun']}, bir üste bağlanır."
    return s


def silme(on, a, x, k=.8):
    """Önce ve sonra yan yana; üç durumun hepsi"""
    b = a.sil(x)
    st = yolst(b['yol'])
    st[b['d'].no] = 'sec'
    if b['durum'] == 3:
        for n in b['iz']:
            st[n] = 'yol'
        st[b['mno']] = 'yeni'
    sn = {}
    if b['durum'] == 3:
        sn[b['d'].no] = 'yeni'
    if b.get('tno'):
        sn[b['tno']] = 'yeni'
    yaz(on, ikili([(rf'\textbf{{Önce}}: {x} silinecek', '', cizim(b['once'], st)), (rf'\textbf{{Sonra}}', '', cizim(a.kok, sn))], k))
    return b


def gez_sekil(kok, tur, k=1):
    st = {d.no: f'adim={i}' for i, d in enumerate(gez(kok, tur)[1], 1)}
    return cizim(kok, st, 'ag, for tree={s sep=12pt}')


def gez_tablo(kok, tur):
    o = []
    for i, (d, der, soz, cik) in enumerate(gez(kok, tur)[0], 1):
        ic = r'\quad ' * der
        soz = soz.replace('yaz', r'\textbf{yaz}').replace('Yaz', r'\textbf{Yaz}')
        o.append(f"{i} & {{}}{ic}{isr(d.t)} & {soz} & {' '.join(isr(c.t) for c in cik)}\\\\")
    return '\\begin{tabular}{r l l l}\n\\toprule & Düğüm & Yapılan & Yazılanlar\\\\\\midrule\n' + '\n'.join(o) + '\n\\bottomrule\\end{tabular}'


def tt(liste):
    return r'\texttt{' + ' '.join(t.replace('-', '{-}') for t in liste) + '}'


# ================================================================== işlem sayımı: kodu satır satır yürüten sayaçlar
def say_find(x, t, c):
    c[1] += 1
    if t is None:
        c[2] += 1
        return None
    c[3] += 1
    if sira(x) < sira(t.t):
        c[4] += 1
        return say_find(x, t.l, c)
    c[5] += 1
    if sira(t.t) < sira(x):
        c[6] += 1
        return say_find(x, t.r, c)
    c[8] += 1
    return t


def say_min(t, c):
    c[1] += 1
    if t is None:
        c[2] += 1
        return None
    c[3] += 1
    if t.l is None:
        c[4] += 1
        return t
    c[5] += 1
    return say_min(t.l, c)


def say_insert(x, t, c):
    c[1] += 1
    if t is None:
        c[2] += 1
        return D(x)
    c[3] += 1
    if sira(x) < sira(t.t):
        c[4] += 1
        t.l = say_insert(x, t.l, c)
    else:
        c[6] += 1
        t.r = say_insert(x, t.r, c)
    c[7] += 1
    return t


def say_remove(x, t, c):
    c[1] += 1
    if t is None:
        c[2] += 1
        return None
    c[3] += 1
    if sira(x) < sira(t.t):
        c[4] += 1
        t.l = say_remove(x, t.l, c)
        c[22] += 1
        return t
    c[5] += 1
    if sira(x) > sira(t.t):
        c[6] += 1
        t.r = say_remove(x, t.r, c)
        c[22] += 1
        return t
    c[7] += 2
    if t.l is None and t.r is None:
        c[8] += 1
        c[9] += 1
        return None
    c[10] += 1
    if t.l is None:
        for i in (11, 12, 13):
            c[i] += 1
        return t.r
    c[14] += 1
    if t.r is None:
        for i in (15, 16, 17):
            c[i] += 1
        return t.l
    c[19] += 1
    m = say_min(t.r, c2 := Counter())
    c['min'] += sum(c2.values())
    c[20] += 1
    t.t = m.t
    c[21] += 1
    t.r = say_remove(m.t, t.r, c)
    c[22] += 1
    return t


def say_gez(t, c):
    c[1] += 1
    if t is not None:
        c[2] += 1
        c[3] += 1
        say_gez(t.l, c)
        c[4] += 1
        say_gez(t.r, c)


def sayim():
    """Bütün küçük ağaçlarda çalıştırıp formülleri dener."""
    mx = {k: Counter() for k in ('find', 'min', 'insert', 'remove')}
    mn = {k: {} for k in mx}
    for n in range(1, 8):
        gorulen = set()
        for p in itertools.permutations(range(1, n + 1)):
            a = Agac([2 * i for i in p])
            if str(a.kok) in gorulen:
                continue
            gorulen.add(str(a.kok))
            h = yuk(a.kok)

            def kay(ad, c):
                s = sum(c.values())
                mx[ad][h] = max(mx[ad][h], s)
                mn[ad][h] = min(mn[ad].get(h, 10**9), s)

            for x in range(1, 2 * n + 2):
                c = Counter()
                d = say_find(x, a.kok, c)
                assert (d is not None) == (x % 2 == 0)
                kay('find', c)
                c = Counter()
                r = say_insert(x, kopya(a.kok), c)
                b = Agac()
                b.kok = kopya(a.kok)
                b.ekle(x)
                assert str(r) == str(b.kok)
                kay('insert', c)
                c = Counter()
                r = say_remove(x, kopya(a.kok), c)
                b = Agac()
                b.kok = kopya(a.kok)
                b.sil(x)
                assert str(r) == str(b.kok), (str(a.kok), x, str(r), str(b.kok))
                kay('remove', c)
            c = Counter()
            say_min(a.kok, c)
            kay('min', c)
            c = Counter()
            say_gez(a.kok, c)
            assert sum(c.values()) == 5 * n + 1
    for h in range(1, 7):
        assert mx['find'][h] == 4 * h + 6, (h, mx['find'][h])
        assert mx['insert'][h] == 4 * h + 6
        assert mx['min'][h] == 3 * h + 3
        # iki çocuklu kök için h + 2 düğüm gerekir, 7 düğümle h en çok 5 olur
        assert h > 5 or mx['remove'][h] == 7 * h + 14, (h, mx['remove'][h])
        assert mn['find'][h] == 4 and mn['insert'][h] in (6, 10, 14, 18) and mn['min'][h] == 3, (h, mn['insert'][h])
    print('sayım: find 4h+6, insert 4h+6, findMin 3h+3, remove 7h+14, gezme 5n+1; en iyi', {k: {h: v[h] for h in sorted(v)} for k, v in mn.items()})


def satir_tablolari():
    """Satır satır formüller. Her satır sayaçla h = 2..8 için denenir."""
    def ip(n):                       # hep sağa inen ağaç
        k = None
        for i in range(n, 0, -1):
            k = D(2 * i, None, k)
        return k

    def kotu(h):                               # kök iki çocuklu, sağın en küçüğü en dipte
        z = None
        for i in range(h):
            z = D(10 + 2 * i, z)             # 10 en dipte, kök en büyük
        return D(5, D(1), z)

    def bol(ad, kod, senaryo):
        """kod: [(satır, açıklama, [(formül metni, işlev), ...])]; senaryo: [(başlık, sayaç üreten)]"""
        for j, (_, f) in enumerate(senaryo):
            for h in range(2, 9):
                c = f(h)
                for sat, _, fs in kod:
                    assert c[sat] == fs[j][1](h), (ad, sat, j, h, c[sat], fs[j][1](h))
                assert sum(c.values()) == sum(fs[j][1](h) for _, _, fs in kod), (ad, j, h, c)

        def dogru(fs):                         # toplamı a h + b biçiminde yaz
            t = lambda h: sum(f(h) for f in fs)
            a, b = t(1) - t(0), t(0)
            assert all(t(h) == a * h + b for h in range(9))
            return str(b) if not a else f'{a}h' + (f'+{b}' if b else '')

        n = len(senaryo)
        o = [f"{'' if sat == 'min' else sat} & {ac} & " + ' & '.join(f'${m}$' for m, _ in fs) + r'\\' for sat, ac, fs in kod]
        top = ' & '.join('$' + dogru([fs[j][1] for _, _, fs in kod]) + '$' for j in range(n))
        yaz(ad, '\\begin{tabular}{c l' + ' r' * n + '}\n\\toprule Satır & İşlem & ' + ' & '.join(b for b, _ in senaryo) + '\\\\\\midrule\n' + '\n'.join(o)
            + '\\midrule\n & \\textbf{Toplam} & ' + top + '\\\\\\bottomrule\n\\end{tabular}')

    def c_(f, *a):
        c = Counter()
        f(*a, c)
        return c

    S = lambda k: (str(k), lambda h: k)
    H = lambda a, b: ((f'{a}h' if a > 1 else 'h') + (f'+{b}' if b > 0 else str(b) if b else ''), lambda h: a * h + b)
    bol('say_ara', [(1, 't boş mu?', [S(1), H(1, 2)]), (2, 'return NULL', [S(0), S(1)]), (3, 'x küçük mü?', [S(1), H(1, 1)]), (4, 'sola çağrı', [S(0), S(0)]),
                    (5, 'x büyük mü?', [S(1), H(1, 1)]), (6, 'sağa çağrı', [S(0), H(1, 1)]), (8, 'return t', [S(1), S(0)])],
        [('En iyi', lambda h: c_(say_find, 2, ip(h + 1))), ('En kötü', lambda h: c_(say_find, 99, ip(h + 1)))])
    bol('say_ekle', [(1, 't boş mu?', [S(2), H(1, 2)]), (2, 'yeni düğüm, return', [S(1), S(1)]), (3, 'x küçük mü?', [S(1), H(1, 1)]), (4, 'sola çağrı, bağla', [S(1), S(0)]),
                     (6, 'sağa çağrı, bağla', [S(0), H(1, 1)]), (7, 'return t', [S(1), H(1, 1)])],
        [('En iyi', lambda h: c_(say_insert, 1, ip(h + 1))), ('En kötü', lambda h: c_(say_insert, 99, ip(h + 1)))])
    bol('say_sil', [(1, 't boş mu?', [S(1), H(1, 1)]), (3, 'x küçük mü?', [S(1), H(1, 1)]), (4, 'sola çağrı, bağla', [S(0), H(1, -1)]), (5, 'x büyük mü?', [S(1), S(2)]),
                    (7, 'iki çocuk da boş mu? (iki koşul)', [S(2), S(4)]), (8, 'delete t', [S(0), S(1)]), (9, 'return NULL', [S(0), S(1)]), (10, 'solu boş mu?', [S(1), S(1)]),
                    (11, 'c = t\'nin sağı', [S(1), S(0)]), (12, 'delete t', [S(1), S(0)]), (13, 'return c', [S(1), S(0)]), (14, 'sağı boş mu?', [S(0), S(1)]), (19, 'findMin çağrısı, m\'ye ata', [S(0), S(1)]),
                    ('min', 'findMin\'in içi', [S(0), H(3, 0)]), (20, 'm\'nin değerini yaz', [S(0), S(1)]), (21, 'm\'yi eski yerinden sil', [S(0), S(1)]), (22, 'return t', [S(0), H(1, 0)])],
        [('En iyi', lambda h: c_(say_remove, 2, ip(h + 1))), ('En kötü', lambda h: c_(say_remove, 5, kotu(h)))])


# ================================================================== şekiller
def genel():
    # liste ile ağaç
    o = [f'{n} & {n} & {ceil(log2(n + 1))}\\\\' for n in (7, 15, 1023)] + [r'1\,048\,575 & 1\,048\,575 & 20\\']
    assert ceil(log2(1048576)) == 20
    yaz('kat', '\\begin{tabular}{r r r}\n\\toprule Eleman sayısı & Listede en çok & Düzgün ağaçta en çok\\\\\\midrule\n' + '\n'.join(o) + '\n\\bottomrule\\end{tabular}')
    a = Agac([8, 4, 12, 2, 6, 10, 14, 1, 3, 5, 7, 9, 11, 13, 15])
    d, yol = a.ara(11)
    st = yolst(yol)
    st[d.no] = 'yeni'
    yaz('fikir', cizim(a.kok, st))
    assert len(yol) == 3

    # slayt 4: genel ağaç, derinlik ve yükseklik
    T = {'A': 'BCDEFG', 'D': 'H', 'E': 'IJ', 'F': 'KLM', 'G': 'N', 'J': 'PQ'}
    der, yk = {}, {}

    def gz(n, k):
        der[n] = k
        yk[n] = max([1 + gz(c, k + 1) for c in T.get(n, '')], default=0)
        return yk[n]

    gz('A', 0)

    def f(n, et):
        return f'[{n}{et(n)}' + ''.join(f(c, et) for c in T.get(n, '')) + ']'

    bas = r'\begin{forest} ag, for tree={s sep=11pt} '
    yaz('slayt4', bas + f('A', lambda n: ',yol' if n == 'A' else ',yeni' if n not in T else '') + r' \end{forest}')
    yaz('derinlik', bas + f('A', lambda n: f',adim={der[n]}') + r' \end{forest}')
    yaz('yukseklik', bas + f('A', lambda n: f',adim={yk[n]}') + r' \end{forest}')
    sec = 'AEJPDB'
    yaz('dy_tablo', '\\begin{tabular}{l' + ' c' * len(sec) + '}\n\\toprule Düğüm & ' + ' & '.join(sec) + '\\\\\\midrule\nDerinlik & ' + ' & '.join(str(der[c]) for c in sec)
        + '\\\\\nYükseklik & ' + ' & '.join(str(yk[c]) for c in sec) + '\\\\\\bottomrule\n\\end{tabular}')
    assert yk['A'] == 3 and max(der.values()) == 3

    # UNIX dizini, sayfa 16: klasör = 1 + çocukların boyu
    U = ('/usr', [('mark', [('book', [('ch1.r', 3), ('ch2.r', 2), ('ch3.r', 4)]), ('course', [('cop3530', [('fall98', [('syl.r', 1)]), ('spr99', [('syl.r', 5)]), ('sum99', [('syl.r', 2)])])]), ('junk', 6)]),
                  ('alex', [('junk', 8)]),
                  ('bill', [('work', []), ('course', [('cop3212', [('fall98', [('grades', 3), ('prog1.r', 4), ('prog2.r', 1)]), ('fall99', [('prog2.r', 2), ('prog1.r', 7), ('grades', 9)])])])])])
    liste = []

    def boy(n):
        ad, c = n
        b = c if isinstance(c, int) else 1 + sum(boy(k) for k in c)
        liste.append((ad, b))
        return b

    boy(U)
    slayt = [3, 2, 4, 10, 1, 2, 5, 6, 2, 3, 12, 13, 6, 30, 8, 9, 1, 3, 4, 1, 9, 2, 7, 9, 19, 29, 30, 32, 72]
    assert [b for _, b in liste] == slayt, liste

    def boyf(n):
        ad, c = n
        b = c if isinstance(c, int) else None
        if b is None:
            i = next(i for i, x in enumerate(boylar) if x[0] is n)
            b = boylar[i][1]
        return f'[{{{ad}\\\\{b}}}' + ('' if isinstance(c, int) else ''.join(boyf(k) for k in c)) + ']'

    boylar = []

    def topla(n):
        ad, c = n
        b = c if isinstance(c, int) else 1 + sum(topla(k) for k in c)
        boylar.append((n, b))
        return b

    topla(U)
    yaz('unix_boy', r'\begin{forest} kag, for tree={font=\scriptsize\ttfamily,align=center,s sep=3pt} ' + boyf(U[1][0]) + r' \end{forest}')


def ifadeler():
    S = 'a b c * + d e * f + g * +'.split()
    k = sonekten(S)
    assert ''.join(dizi(k, 'once')) == '++a*bc*+*defg' and ''.join(dizi(k, 'ic')) == 'a+b*c+d*e+f*g' and ''.join(dizi(k, 'sonra')) == ''.join(S)
    yaz('ifade_renk', cizim(k, {d.no: 'yeni' if not d.l else 'yol' for d in hepsi(k)}))
    y = agac('5(4,*)')
    yaz('yanlis', cizim(y, {y.no: 'sec', y.r.no: 'sec'}))
    a, b = agac('/(5,+(3,4))'), agac('/(+(3,4),5)')
    yaz('bolme', ikili([(r'\textbf{5 solda}', '$5/(3+4)$', cizim(a)), (r'\textbf{5 sağda}', '$(3+4)/5$', cizim(b))], .9))

    # ağaçtan eşitlik (slayt 9)
    e = agac('+(-(+(4,*(3,7)),/(5,+(3,4))),6)')
    assert ifade(e) == '((4+(3*7))-(5/(3+4)))+6'
    yaz('esit', cizim(e))
    eksi, kare = e.l, []
    for n, (alt, ad) in enumerate([(eksi.l, 'Eksinin solu'), (eksi.r, 'Eksinin sağı'), (eksi, 'Kökün solu'), (e, 'Kök')], 1):
        ic = {x.no: 'yeni' for x in hepsi(alt)}
        kare.append((rf'\textbf{{{n}. {ad}}}', f'${ifade(alt)}$', cizim(e, ic)))
    yaz('esit_adim', ikili(kare, .8))
    assert hesap(e) == 25 - 5 / 7 + 6

    # eşitlikten ağaç (slayt 10): ((a+b)+c*(d+e)+f)*(g+h)
    P = [('1', '+(a,b)', '(a+b)', 'parantez'), ('2', '+(d,e)', '(d+e)', 'parantez'), ('3', '+(g,h)', '(g+h)', 'parantez'),
         ('4', '*(c,+(d,e))', 'c*(d+e)', 'çarpma önce'), ('5.1', '+(+(a,b),*(c,+(d,e)))', '(a+b)+c*(d+e)', 'dış parantez, soldan'),
         ('5.2', '+(+(+(a,b),*(c,+(d,e))),f)', '(a+b)+c*(d+e)+f', 'f eklenir'), ('6', '*(+(+(+(a,b),*(c,+(d,e))),f),+(g,h))', '(\\dots)*(g+h)', 'iki taraf çarpılır')]
    kare = []
    for no, s, i, neden in P:
        d = agac(s)
        kare.append((rf'\textbf{{Adım {no}}}: ${i}$', neden, cizim(d, {d.no: 'yeni'})))
    yaz('kur_adim', izgara(kare, 3, .74))
    son = agac(P[-1][1])
    assert ''.join(dizi(son, 'ic')) == 'a+b+c*d+e+f*g+h'
    ad = dict(zip([d.no for d in [son, son.r, son.l, son.l.l, son.l.l.l, son.l.l.r, son.l.l.r.r]], ['6', '3', '5.2', '5.1', '1', '4', '2']))
    yaz('kur_son', cizim(son, {n: f'adim={v}' for n, v in ad.items()}))

    # küçük ağaçta özyineleme
    kc = agac('+(a,*(b,c))')
    for t in SIRA:
        yaz('kucuk_iz_' + t, gez_tablo(kc, t))
        yaz('slayt_' + t, gez_sekil(k, t))
    yaz('kucuk_uc', izgara([(rf'\textbf{{{AD[t]}}}', {'once': 'kök, sol, sağ', 'ic': 'sol, kök, sağ', 'sonra': 'sol, sağ, kök'}[t] + r'\\ ' + tt(dizi(kc, t)), gez_sekil(kc, t)) for t in SIRA], 3, .95))

    # sonekten ağaç: yalnız işaret gelince şekil
    adim = []
    sonekten(S, adim)
    kare, sat, n = [], [], 0
    for i, (t, yigin, no) in enumerate(adim, 1):
        if t in ISLEM:
            n += 1
            ust = yigin[-1]
            kare.append((rf'\textbf{{Adım {n}}}: {t} okundu', f'${ifade(ust)}$', cizim(ust, {no: 'yeni'})))
        is_ = 'yaprak yap, yığına koy' if t not in ISLEM else f'son iki parçayı bağla: ${ifade(yigin[-1])}$'
        sat.append(f"{t} & {is_} & {', '.join('$' + ifade(y) + '$' for y in yigin)}\\\\")
    assert n == 6
    yaz('sonek_adim', izgara(kare, 3, .74))
    yaz('sonek_tablo', '\\begin{tabularx}{\\linewidth}{c l X}\n\\toprule Okunan & Yapılan & Yığın (alt $\\to$ tepe)\\\\\\midrule\n' + '\n'.join(sat) + '\n\\bottomrule\\end{tabularx}')

    # önekten ağaç
    O = '+ + a * b c * + * d e f g'.split()
    adim = []
    o = onekten(O, adim)
    assert str(o) == str(k)
    sat = [f"{i} & {t} & {'kök' if y == 'kök' else f'{y[0]} düğümünün {y[1]}'}\\\\" for i, (t, _, _, y) in enumerate(adim, 1)]
    yaz('onek_tablo', '\\begin{tabular}{r c l}\n\\toprule & Okunan & Konduğu yer\\\\\\midrule\n' + '\n'.join(sat) + '\n\\bottomrule\\end{tabular}')
    kare = [(rf'\textbf{{{i}. simge}}: {isr(adim[i - 1][0])}', '', cizim(adim[i - 1][1], {adim[i - 1][2]: 'yeni'})) for i in (2, 4, 6, 9, 11, 13)]
    yaz('onek_adim', izgara(kare, 3, .74))


def arama_agaci():
    yaz('hangisi', ikili([(r'\textbf{Arama ağacıdır}', '', cizim(agac('6(2(1,4(3,-)),8)'))),
                          (r'\textbf{Arama ağacı değildir}', '7, 6\'nın solunda ama 6\'dan büyük', cizim((q := agac('6(2(1,4(3,7)),8)')), {q.no: 'yol', q.l.r.r.no: 'sec'}))], .9))
    a, b = Agac([5, 3, 7, 2, 4, 8]), Agac([2, 3, 7, 5, 8, 4])
    assert str(a.kok) == '5(3(2,4),7(-,8))' and str(b.kok) == '2(-,3(-,7(5(4,-),8)))' and dizi(a.kok, 'ic') == dizi(b.kok, 'ic')
    yaz('iki', ikili([(r'\textbf{Tercih edilen}', f'yükseklik {yuk(a.kok)}', cizim(a.kok)), (r'\textbf{İstenmeyen}', f'yükseklik {yuk(b.kok)}', cizim(b.kok))], .85))

    # arama (slayt 25)
    a = Agac([15, 6, 18, 3, 7, 17, 20, 2, 4, 13, 9, 14])
    for x, ad in ((9, 'ara9'), (8, 'ara8')):
        d, yol = a.ara(x)
        st = yolst(yol)
        if d:
            st[d.no] = 'yeni'
        yaz(ad, cizim(a.kok, st))
        sat = [f"{i} & {x} ile {p.t} & {x} $%s$ {p.t} & {'sola in, sağ taraf elendi' if y == 'sol' else 'sağa in, sol taraf elendi'}\\\\" % ('<' if y == 'sol' else '>') for i, (p, y) in enumerate(yol, 1)]
        sat.append(f"{len(yol) + 1} & {x} ile {d.t} & eşit & \\textbf{{bulundu}}\\\\" if d else f"{len(yol) + 1} & NULL & bakacak düğüm kalmadı & \\textbf{{ağaçta yok}}\\\\")
        yaz(ad + '_tablo', '\\begin{tabular}{r l l l}\n\\toprule Adım & Karşılaştırma & Sonuç & Yapılan\\\\\\midrule\n' + '\n'.join(sat) + '\n\\bottomrule\\end{tabular}')
    # içkök ve uçlar (slayt 27)
    a = Agac([15, 6, 18, 3, 7, 17, 20, 2, 4, 13, 9])
    assert dizi(a.kok, 'ic') == '2 3 4 6 7 9 13 15 17 18 20'.split()
    yaz('icsira', gez_sekil(a.kok, 'ic'))
    kare = []
    for yan, ad in (('l', 'En küçük'), ('r', 'En büyük')):
        d, yol = a.uc(yan)
        st = yolst(yol)
        st[d.no] = 'yeni'
        kare.append((rf'\textbf{{{ad}: {d.t}}}', ' $\\to$ '.join(p.t for p in yol + [d]), cizim(a.kok, st)))
    yaz('uclar', ikili(kare, .85))

    # ekleme (slayt 29)
    a = Agac([12, 5, 18, 2, 9, 15, 19, 17])
    o = cizim(a.kok)
    y, yol = a.ekle(13)
    st = yolst(yol)
    st[y.no] = 'yeni'
    assert str(a.kok) == '12(5(2,9),18(15(13,17),19))'
    yaz('ekle13', ikili([(r'\textbf{Önce}', '', o), (r'\textbf{Sonra}', karsi(13, yol), cizim(a.kok, st))], .9))


def silmeler():
    T = '6(2(1,4(3,-)),8)'
    def A(s):
        a = Agac()
        a.kok = agac(s)
        return a
    assert silme('sil1', a := A(T), 3)['durum'] == 1 and str(a.kok) == '6(2(1,4),8)'
    assert silme('sil2', a := A(T), 4)['durum'] == 2 and str(a.kok) == '6(2(1,3),8)'
    assert silme('sil2b', a := A('6(2(1,4(3(-,3.5),-)),8)'), 4)['durum'] == 2 and str(a.kok) == '6(2(1,3(-,3.5)),8)'
    a = A('6(2(1,5(3(-,4),-)),8)')
    b = a.sil(2)
    assert str(a.kok) == '6(3(1,5(4,-)),8)' and b['alt'] == 2
    st = {b['d'].no: 'sec', b['mno']: 'yeni', **{n: 'yol' for n in b['iz']}}
    yaz('sil3', izgara([(r'\textbf{1. Bul}', 'sağ alt ağaçta en sola: 5, 3', cizim(b['once'], st)),
                        (r'\textbf{2. Yerine yaz}', '3, 2\'nin yerine yazıldı', cizim(b['ara'], {b['d'].no: 'yeni', b['mno']: 'sec'})),
                        (r'\textbf{3. Eskisini sil}', '3\'ün çocuğu 4, 5\'e bağlandı', cizim(a.kok, {b['d'].no: 'yeni', b['tno']: 'yeni'}))], 3, .9))
    # kök silme, sağın en küçüğü kökün hemen sağında
    b = silme('sil3b', a := A('6(3(1,5),8(-,9))'), 6)
    assert b['durum'] == 3 and str(a.kok) == '8(3(1,5),9)'


def ornekler():
    a = ekleme('ders', [3, 2, 1, 4, 5, 6, 7, 16, 15, 14])
    assert str(a.kok) == '3(2(1,-),4(-,5(-,6(-,7(-,16(15(14,-),-))))))' and yuk(a.kok) == 7
    a = ekleme('odev', [18, 5, 15, 3, 12, 9, 6, 8, 4, 13])
    assert str(a.kok) == '18(5(3(-,4),15(12(9(6(-,8),-),13),-)),-)' and yuk(a.kok) == 6
    yaz('odev_gez', '\\begin{tabular}{l l}\n\\toprule Gezme & Sıra\\\\\\midrule\n' + '\n'.join(f"{AD[t]} & {' '.join(dizi(a.kok, t))}\\\\" for t in SIRA) + '\n\\bottomrule\\end{tabular}')
    yaz('odev_uc', izgara([(rf'\textbf{{{AD[t]}}}', '', gez_sekil(a.kok, t)) for t in SIRA], 3, .9))
    for x, d in ((4, 1), (5, 3), (18, 2)):
        b = silme(f'odev_sil{x}', a, x, .78)
        assert b['durum'] == d
    print('ödev silme sonu', a.kok)

    # hocanın harfleri (video 12, 45:43 ve 46:52)
    a = Agac('KGSAHMT')
    yaz('harf_hoca', cizim(a.kok))
    assert str(a.kok) == 'K(G(A,H),S(M,T))'
    a = ekleme('harf', list('KZQÜARĞWX'))
    yaz('harf_ic', ' '.join(dizi(a.kok, 'ic')), True)
    print('harf', a.kok)
    a = ekleme('kelime', 'KAR MOR BAL ŞEN ÜZÜM TEK CAN ÖZ'.split())
    b = silme('kelime_sil', a, a.kok.t)
    assert b['m'] == 'MOR' and b['alt'] == 2
    y, yol = a.ekle('DAL')
    st = yolst(yol)
    st[y.no] = 'yeni'
    yaz('kelime_dal', cizim(a.kok, st))
    yaz('kelime_ic', ' '.join(dizi(a.kok, 'ic')), True)


def forest_oku(s):
    """02'deki forest metinlerinden ağaç: karşılaştırma için"""
    s = re.sub(r'\\begin\{forest\} ag\s*|\s*\\end\{forest\}|\$', '', s).replace('\\times', 'x').strip()

    def f(i):
        m = re.compile(r'\[([^\[\],]*)([^\[\]]*)').match(s, i)
        i, c = m.end(), []
        while True:
            while s[i] == ' ':
                i += 1
            if s[i] == ']':
                break
            k, i = f(i)
            c.append(k)
        if not m[1].strip():
            return None, i + 1
        c += [None] * (2 - len(c))
        return D(m[1].strip(), *c), i + 1

    return str(f(0)[0])


def eski(ad):
    return [forest_oku(m) for m in re.findall(r'\\begin\{forest\}.*?\\end\{forest\}', (HERE / f'{ad}.tex').read_text(encoding='utf-8'))]


def sinavlar():
    fark = []
    # 2020 güz vize 2, hocanın dediği gibi ikili arama ağacı olarak
    a = ekleme('g20', 'OWS TER NİL ÖRA ÜTE QAE ŞLK IRY XHZ TEM'.split())
    yaz('g20_sonra', gez_sekil(a.kok, 'sonra'))
    yaz('g20_dizi', ', '.join(dizi(a.kok, 'sonra')), True)
    for i in (1, 2):
        x = a.kok.t
        b = silme(f'g20_sil{i}', a, x, .78)
        yaz(f'g20_ac{i}', f'{x}: ' + silme_ac(x, b), True)
        print('2020 silme', x, silme_ac(x, b), a.kok)

    # 2021 yaz vize 2
    W = 'QOAW HTR LMİ EÖR PTE QBE U IĞR XRZ XAEM'.split()
    adim = []
    b = Agac()
    for x in W:
        b.ekle(x)
        adim.append(str(b.kok))
    tam = kopya(b.kok)
    a = ekleme('y21', W)
    for i in (1, 2):
        x = a.kok.t
        r = silme(f'y21_sil{i}', a, x, .78)
        yaz(f'y21_ac{i}', f'{x}: ' + silme_ac(x, r), True)
        adim.append(str(a.kok))
    kare = []
    for x in ('EQN', 'HM', 'GZT'):
        y, yol = a.ekle(x)
        st = yolst(yol)
        st[y.no] = 'yeni'
        kare.append((rf'\textbf{{{x}}}', karsi(x, yol), cizim(a.kok, st)))
        adim.append(str(a.kok))
    yaz('y21_c', ikili(kare, .78))
    e = eski('v2021_q2')
    fark.append(('v2021_q2', e == adim, len(e)))
    # öğrenci çözümü: solun en büyüğü alınmış
    s = Agac()
    s.kok = tam
    for x, m in (('QOAW', 'QBE'), ('QBE', 'PTE')):
        assert s.kok.t == x and s.ara(m)[0] is not None and max(dizi(s.kok.l, 'ic'), key=sira) == m
        s.sil(m)
        s.kok.t = m
    print('2021 öğrenci (solun en büyüğü):', s.kok)

    # 2021 yaz vize 3 ve hocanın örnek sorusu 5
    for ad, ifd, sonuc in (('y21i', '0 5 1 x + 2 5 4 - + 5 x -', -10), ('orn5', '5 6 8 * + 7 6 2 / - 3 * -', 41)):
        k = sonekten(ifd.split())
        assert hesap(k) == sonuc
        t = 'once' if ad == 'y21i' else 'ic'
        yaz(f'{ad}_{t}', ' '.join(isr(x) for x in dizi(k, t)), True)
        yaz(f'{ad}_{t}_s', gez_sekil(k, t))
        if ad == 'y21i':
            e = eski('v2021_q3')
            fark.append(('v2021_q3', e[0] == str(k), 1))
            adm = []
            sonekten(ifd.split(), adm)
            kare = [(rf'\textbf{{{isr(t)} okundu}}', '$' + ifade(y[-1]).replace('x', r'\times ') + '$', cizim(y[-1], {no: 'yeni'})) for t, y, no in adm if t in ISLEM]
            yaz('y21i_adim', izgara(kare, 3, .74))
        else:
            yaz(ad + '_esit', '$' + ifade(k) + '$', True)
            e = eski('ornek_postfix')
            fark.append(('ornek_postfix', e[0] == str(k).replace('*', 'x'), len(e)))
    k = sonekten('1 1 1 x + 0 8 7 - + 2 x -'.split())
    print('2021 öğrenci ifadesi: önek', dizi(k, 'once'), 'sonuç', hesap(k), '| sonek ters:', '1 1 1 x + 0 8 7 - + 2 x -'.split()[::-1])

    a = Agac('KAR MOR BAL ŞEN ÜZÜM TEK CAN ÖZ'.split())
    e = eski('k_bst')
    a.silkok()
    s1 = str(a.kok)
    a.ekle('DAL')
    fark.append(('k_bst', e[-2:] == [s1, str(a.kok)], len(e)))
    for f in fark:
        print('02 ile karşılaştırma', *f)
        assert f[1], f


def alistirma():
    O = '- * + 7 2 5 / 8 4'.split()
    k = onekten(O)
    yaz('al1', cizim(k))
    yaz('al1_son', ' '.join(isr(t) for t in dizi(k, 'sonra')), True)
    yaz('al1_esit', '$' + ifade(k) + '$', True)
    yaz('al1_deger', f'{hesap(k):g}', True)
    a = Agac([50, 30, 70, 20, 40, 60, 80, 65])
    yaz('al2', cizim(a.kok))
    for x, d in ((20, 1), (30, 2), (50, 3)):
        b = silme(f'al2_{x}', a, x, .85)
        assert b['durum'] == d
        yaz(f'al2_ac{x}', silme_ac(x, b), True)
    print('alıştırma', a.kok, hesap(k))


# ================================================================== animasyonla karşılaştırma verisi
def json_yaz(dosya):
    V = []

    def iaa(veri):
        a = Agac()
        for p in veri.split(';'):
            ad, _, d = p.partition(':')
            if not _ and re.match(r'^(enk|enb|once|ic|sonra|silkok)$', p):
                ad, d = p, ''
            elif not _:
                ad, d = 'ekle', p
            for x in ([y.strip() for y in d.split(',')] if d else [None]):
                if ad == 'kur':
                    a.ekle(x)
                    a.olay.pop()
                    while a.olay and a.olay[-1][0] == 'bak':
                        a.olay.pop()
                elif ad in ('ekle', 'sil', 'ara'):
                    getattr(a, ad)(x)
                elif ad == 'silkok':
                    if a.kok:
                        a.silkok()
                elif ad in ('enk', 'enb'):
                    a.uc('l' if ad == 'enk' else 'r')
                else:
                    a.olay += [['gez', d.t, s, ' '.join(c.t for c in o)] for d, _, s, o in gez(a.kok, ad)[0]]
        V.append(dict(tur='iaa', veri=veri, adim=a.olay))

    tex = (HERE.parent / 'konu/06_agac.tex').read_text(encoding='utf-8')
    for t, v in re.findall(r'\\viz\{(iaa|gezme)\}\{([^}]*)\}', tex):
        if t == 'iaa':
            iaa(v)
    iaa('3,2,1,4,5,6,7,16,15,14;ara:14,99;enk;enb;once;ic;sonra')
    iaa('18,5,15,3,12,9,6,8,4,13;sil:4,5,18,77;once;ic;sonra')
    iaa('5,5,3,5;sil:5,5;ic')
    iaa('kur:15,6,18,3,7,17,20,2,4,13,9,14;ara:9,8;enk;enb')
    import random
    random.seed(6)
    for n in range(60):
        L = [str(random.randint(1, 40)) for _ in range(random.randint(2, 14))] if n % 2 else [''.join(random.choice(ALFABE) for _ in range(random.randint(1, 3))) for _ in range(random.randint(2, 11))]
        iaa(','.join(L) + ';sil:' + ','.join(random.sample(L, min(len(L) - 1, 4))) + ';silkok;once;ic;sonra')
    for tur, v in [('sonek', 'a b c * + d e * f + g * +'), ('sonek', '0 5 1 x + 2 5 4 - + 5 x -'), ('sonek', '5 6 8 * + 7 6 2 / - 3 * -'), ('onek', '+ + a * b c * + * d e f g'), ('onek', '- * + 7 2 5 / 8 4')]:
        adim, s = [], v.split()
        k = sonekten(s, adim) if tur == 'sonek' else onekten(s, adim)
        ol = [['kur', t, ' '.join(map(str, y)) if isinstance(y, list) else str(y)] for t, y, *_ in adim]
        for g in SIRA:
            ol += [['gez', d.t, x, ' '.join(c.t for c in o)] for d, _, x, o in gez(k, g)[0]]
        V.append(dict(tur='gezme', veri=('' if tur == 'sonek' else 'onek:') + v + ';once;ic;sonra', adim=ol))
    Path(dosya).write_text(json.dumps(V, ensure_ascii=False), encoding='utf-8')
    print(len(V), 'örnek yazıldı')


if __name__ == '__main__':
    if '--json' in sys.argv:
        json_yaz(sys.argv[sys.argv.index('--json') + 1])
    else:
        sayim()
        satir_tablolari()
        genel()
        ifadeler()
        arama_agaci()
        silmeler()
        ornekler()
        sinavlar()
        alistirma()
        print(len(yazilan), 'dosya yazıldı')
