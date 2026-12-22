#!/usr/bin/env python3
"""Bölüm 9 (B+ ağaçları) şekillerini, tablolarını ve sınav çözümlerini algoritmayı çalıştırarak üretir.

Kullanım: python3 frag/uret_bplus.py           -> frag/d09_*.tex dosyalarını yazar
          python3 frag/uret_bplus.py --json F  -> animasyonla karşılaştırma için her adımın ağacını F'ye yazar
Akış diyagramları (d09_akis_*.tex) elle yazılmıştır, bu betik onlara dokunmaz.

Hocanın kuralları (video 15, 17, 18; slayt 9 ve 10):
  İç düğüm : en çok M-1, en az tavan(M/2)-1 anahtar. Kökte en az 1.
  Yaprak   : en çok L-1, en az tavan(L/2)-1 veri. Kök yapraksa alt sınır yok.
  Arama    : x >= anahtar ise sağa. Tekrar eden veri de sağa gider.
  Yaprak bölme   : sola taban(L/2), sağa kalan; sağın en küçüğü yukarı KOPYALANIR.
  İç düğüm bölme : sola tavan(M/2)-1 anahtar, sıradaki yukarı TAŞINIR, sağa kalan.
  Silme    : silinen değer üstte anahtarsa yerine sağ alt ağacın yeni en küçüğü yazılır.
             Eksik düğüm SAĞ kardeşine, ailenin en sağındaysa SOL kardeşine bakar.
             Kardeşte fazla varsa birleştir-böl (eksik olana en az sayı kadar), yoksa birleştir.

Ağaç yazımı: anahtarlar(çocuk,çocuk,...)  yaprak: boşlukla ayrılmış veri.  ?A: içi verilmemiş alt ağaç.
"""
import json
import random
import re
import sys
from math import ceil, log
from pathlib import Path

HERE = Path(__file__).resolve().parent
yazilan = []


def yaz(ad, metin, satir_ici=False):
    (HERE / f'd09_{ad}.tex').write_text(metin.strip() + ('%\n' if satir_ici else '\n'), encoding='utf-8')
    yazilan.append(ad)


# ------------------------------------------------------------------ değerler
ALFABE = 'A B C Ç D E F G Ğ H I İ J K L M N O Ö P Q R S Ş T U Ü V W X Y Z'.split()


def sira(t):
    return (0, int(t)) if re.fullmatch(r'\d+', t) else (1, [ALFABE.index(c) for c in t])


class Veri:
    """Bir değer. Aynı yazıya sahip iki veri (G ve G) ayrı nesnedir."""

    def __init__(self, t):
        self.t, self.k = t, sira(t)

    def kopya(self):
        return Veri(self.t)

    def __repr__(self):
        return self.t


# ------------------------------------------------------------------ ağaç
class Dugum:
    say = 0

    def __init__(self, yaprak, d, cocuk=None, kapali=False):
        Dugum.say += 1
        self.no, self.yaprak, self.d, self.cocuk, self.kapali = Dugum.say, yaprak, d, cocuk or [], kapali

    def __str__(self):
        s = ' '.join(v.t for v in self.d)
        if self.kapali:
            return '?' + s
        return s if self.yaprak else s + '(' + ','.join(map(str, self.cocuk)) + ')'


def oku(s):
    """Ağaç yazımını düğümlere çevirir."""
    s = s.strip()
    if s.startswith('?'):
        v = Veri('A')
        v.t = s[1:]
        return Dugum(True, [v], kapali=True)
    if '(' not in s:
        return Dugum(True, [Veri(t) for t in s.split()])
    i = s.index('(')
    ic, parca, der, bas = s[i + 1:-1], [], 0, 0
    for j, c in enumerate(ic):
        der += (c == '(') - (c == ')')
        if c == ',' and der == 0:
            parca.append(ic[bas:j])
            bas = j + 1
    parca.append(ic[bas:])
    return Dugum(False, [Veri(t) for t in s[:i].split()], [oku(p) for p in parca])


class BArti:
    def __init__(self, M, L, agac=None):
        self.M, self.L = M, L
        self.kok = oku(agac) if agac else Dugum(True, [])
        self.saf = agac is None          # boş başlayan ağaçta anahtar = sağ alt ağacın en küçüğü
        self.iz = []                     # adım adım kareler
        self.karsilastirma = 0
        self.veri = sorted(v.t for v in self.veriler())
        self.denetle()

    # sınırlar
    enCokIc = property(lambda s: s.M - 1)
    enAzIc = property(lambda s: ceil(s.M / 2) - 1)
    enCokYap = property(lambda s: s.L - 1)
    enAzYap = property(lambda s: ceil(s.L / 2) - 1)

    def yapraklar(self, n=None):
        n = n or self.kok
        return [n] if n.yaprak else [y for c in n.cocuk for y in self.yapraklar(c)]

    def veriler(self):
        return [v for y in self.yapraklar() if not y.kapali for v in y.d]

    def yukseklik(self, n=None):
        # içi verilmemiş üçgenler sayılmaz, derinlik bilinen koldan ölçülür
        n = n or self.kok
        if n.yaprak:
            return -1 if n.kapali else 0
        h = max(self.yukseklik(c) for c in n.cocuk)
        return -1 if h < 0 else 1 + h

    def denetle(self):
        """Her adımdan sonra: en az / en çok, sıralama, ayırıcı anahtarlar, eşit derinlik, verinin tamlığı."""
        derinlik = set()

        def gez(n, h, kokmu):
            if n.kapali:
                return None, None
            k = [v.k for v in n.d]
            assert k == sorted(k), f'sıra bozuk: {n}'
            if n.yaprak:
                derinlik.add(h)
                assert len(n.d) <= self.enCokYap and (kokmu or len(n.d) >= self.enAzYap), f'yaprak sınırı: {n}'
                return (k[0], k[-1]) if k else (None, None)
            assert len(n.cocuk) == len(n.d) + 1, f'çocuk sayısı: {n}'
            assert (1 if kokmu else self.enAzIc) <= len(n.d) <= self.enCokIc, f'iç düğüm sınırı: {n}'
            uc = [gez(c, h + 1, False) for c in n.cocuk]
            for i, a in enumerate(k):
                if uc[i][1] is not None:
                    assert uc[i][1] <= a, f'anahtar solundan küçük: {n}'
                if uc[i + 1][0] is not None:
                    assert uc[i + 1][0] >= a, f'anahtar sağından büyük: {n}'
                    if self.saf:
                        assert uc[i + 1][0] == a, f'anahtar sağın en küçüğü değil: {n}'
            return uc[0][0], uc[-1][1]

        gez(self.kok, 0, True)
        assert len(derinlik) <= 1, 'yapraklar aynı derinlikte değil'
        assert sorted(v.t for v in self.veriler()) == self.veri, 'veri eksik ya da fazla'

    # kare: {tur, ağaç yazısı, forest, metin}
    def kare(self, tur, metin, dugum=None, hucre=()):
        self.iz.append(dict(tur=tur, agac=str(self.kok), forest=self.forest(dugum or {}, hucre), metin=metin,
                            h=self.yukseklik()))

    def forest(self, dugum=None, hucre=(), ek='', son=''):
        dugum, hucre = dugum or {}, {id(v) for v in hucre}
        renk = lambda v: f'\\textcolor{{yesil}}{{\\textbf{{{v.t}}}}}' if id(v) in hucre else v.t

        def ciz(n):
            st = dugum.get(n.no, '')
            if n.kapali:
                return f'[{n.d[0].t},ucgen=\\phantom{{0}},inner sep=0pt]'
            if n.yaprak:
                ic = '\\\\'.join(renk(v) for v in n.d) or '$\\emptyset$'
                return f'[{{{ic}}},yaprak,dikey{"," + st if st else ""}]'
            ic = '\\bpa '.join(renk(v) for v in n.d) or '$\\emptyset$'
            return f'[{{{ic}}},{st or "icdugum"}{"".join(ciz(c) for c in n.cocuk)}]'

        return ('\\begin{forest} bpb,for tree={anchor=north,parent anchor=south,child anchor=north}' + ek + '\n'
                + ciz(self.kok) + son + '\n\\end{forest}')

    # ---- iniş (arama ile ortak)
    def in_(self, x):
        yol, d = [], self.kok
        while not d.yaprak:
            i = 0
            while i < len(d.d):
                self.karsilastirma += 1
                if x.k < d.d[i].k:
                    break
                i += 1
            yol.append((d, i))
            d = d.cocuk[i]
        if d.kapali:
            raise ValueError(f'{x} içi verilmemiş {d.d[0].t} alt ağacına düşüyor')
        return yol, d

    def ara(self, t):
        x = Veri(t)
        yol, d = self.in_(x)
        var = any(v.k == x.k for v in d.d)
        isaret = {n.no: 'yol' for n, _ in yol}
        isaret[d.no] = 'yeni' if var else 'sec'
        self.kare('ara', '', isaret, [v for v in d.d if v.k == x.k])
        return var, [i + 1 for _, i in yol], d

    # ---- ekleme
    def ekle(self, t):
        x = Veri(t)
        yol, d = self.in_(x)
        self.veri = sorted(self.veri + [t])
        ozet = dict(islem='ekle', x=t, tekrar=any(v.k == x.k for v in d.d), bol=[], kokbol=False)
        i = 0
        while i < len(d.d) and d.d[i].k <= x.k:
            i += 1
        d.d.insert(i, x)
        ozet['yaprak'] = [v.t for v in d.d]
        if len(d.d) <= self.enCokYap:
            self.kare('ekle', '', {d.no: 'yeni'}, [x])
            self.denetle()
            return ozet
        self.kare('tasma', '', {d.no: 'sec'}, [x])
        k = self.L // 2
        sag = Dugum(True, d.d[k:])
        d.d = d.d[:k]
        y = sag.d[0].kopya()
        ozet['bol'].append(('yaprak', [v.t for v in d.d], y.t, [v.t for v in sag.d]))
        while yol:
            sol, (d, i) = d, yol.pop()
            d.d.insert(i, y)
            d.cocuk.insert(i + 1, sag)
            dolu = len(d.d) > self.enCokIc
            isaret = {sol.no: 'yeni', sag.no: 'yeni'}
            if dolu:
                isaret[d.no] = 'sec'
            self.kare('bol', '', isaret, [y])
            if not dolu:
                self.denetle()
                return ozet
            k = ceil(self.M / 2) - 1
            y = d.d[k]
            sag = Dugum(False, d.d[k + 1:], d.cocuk[k + 1:])
            d.d, d.cocuk = d.d[:k], d.cocuk[:k + 1]
            ozet['bol'].append(('ic', [v.t for v in d.d], y.t, [v.t for v in sag.d]))
        self.kok = Dugum(False, [y], [d, sag])
        ozet['kokbol'] = True
        self.kare('bol', '', {d.no: 'yeni', sag.no: 'yeni', self.kok.no: 'yeni'}, [y])
        self.denetle()
        return ozet

    # ---- silme
    def enkucuk(self, n):
        while not n.yaprak:
            n = n.cocuk[0]
        return None if n.kapali or not n.d else n.d[0]

    def yenile(self, yol, x):
        """Silinen değer üst düğümlerde anahtarsa yerine sağındaki alt ağacın yeni en küçüğünü yazar."""
        degisen = []
        for n, _ in yol:
            for i, a in enumerate(n.d):
                if a.k == x.k and i + 1 < len(n.cocuk):
                    m = self.enkucuk(n.cocuk[i + 1])
                    if m and m.k != x.k:
                        n.d[i] = m.kopya()
                        degisen.append((n, n.d[i]))
        return degisen

    def sil(self, t):
        x = Veri(t)
        yol, d = self.in_(x)
        yer = [i for i, v in enumerate(d.d) if v.k == x.k]
        assert yer, f'{t} ağaçta yok'
        d.d.pop(yer[0])
        self.veri.remove(t)
        ozet = dict(islem='sil', x=t, kalan=[v.t for v in d.d], anahtar=[], duzelt=[], kokdustu=False)
        ustte = any(a.k == x.k for n, _ in yol for a in n.d)
        dg = self.yenile(yol, x) if d.d else []
        eksik = len(d.d) < self.enAzYap and d is not self.kok
        self.kare('silindi', '', {d.no: 'sec' if eksik else 'yeni'}, [v for _, v in dg])
        ozet['anahtar'] = [v.t for _, v in dg]
        while yol and len(d.d) < (self.enAzYap if d.yaprak else self.enAzIc):
            aile, i = yol.pop()
            enaz = self.enAzYap if d.yaprak else self.enAzIc
            sagla = i + 1 < len(aile.cocuk)
            j = i if sagla else i - 1                # aradaki anahtarın yeri
            k = aile.cocuk[i + 1] if sagla else aile.cocuk[i - 1]
            assert not k.kapali, 'kardeşin içi verilmemiş'
            sol, sag = (d, k) if sagla else (k, d)
            once = ([v.t for v in sol.d], aile.d[j].t, [v.t for v in sag.d])
            kayit = dict(tur='yaprak' if d.yaprak else 'ic', yon='sağ' if sagla else 'sol', once=once,
                         kalan=len(d.d), enaz=enaz)
            if len(d.d) + len(k.d) >= 2 * enaz:
                # birleştir-böl: eksik olana tam en az sayı kadar
                if d.yaprak:
                    hepsi = sol.d + sag.d
                    b = enaz if sagla else len(hepsi) - enaz
                    sol.d, sag.d = hepsi[:b], hepsi[b:]
                    aile.d[j] = sag.d[0].kopya()
                else:
                    hepsi, cocuk = sol.d + [aile.d[j]] + sag.d, sol.cocuk + sag.cocuk
                    b = enaz if sagla else len(hepsi) - 1 - enaz
                    sol.d, aile.d[j], sag.d = hepsi[:b], hepsi[b], hepsi[b + 1:]
                    sol.cocuk, sag.cocuk = cocuk[:b + 1], cocuk[b + 1:]
                kayit.update(is_='bol', sonra=([v.t for v in sol.d], aile.d[j].t, [v.t for v in sag.d]))
                ozet['duzelt'].append(kayit)
                isaret = {sol.no: 'yeni', sag.no: 'yeni'}
                yeni = [aile.d[j]]
            else:
                if d.yaprak:
                    sol.d = sol.d + sag.d
                else:
                    sol.d, sol.cocuk = sol.d + [aile.d[j]] + sag.d, sol.cocuk + sag.cocuk
                aile.d.pop(j)
                aile.cocuk.remove(sag)
                kayit.update(is_='birles', sonra=[v.t for v in sol.d])
                ozet['duzelt'].append(kayit)
                isaret, yeni = {sol.no: 'yeni'}, []
            if kayit['tur'] == 'yaprak' and ustte:
                # yaprak bir an boş kaldıysa anahtar ancak şimdi yenilenebilir
                ek = self.yenile(yol + [(aile, 0)], x)
                yeni += [v for _, v in ek]
                ozet['anahtar'] += [v.t for _, v in ek]
            bitti = kayit['is_'] == 'bol'
            if not bitti and aile is self.kok and not aile.d:
                self.kok = sol
                ozet['kokdustu'] = True
                bitti = True
            if not bitti and yol and len(aile.d) < self.enAzIc:
                isaret[aile.no] = 'sec'
            self.kare(kayit['is_'], '', isaret, yeni)
            if bitti:
                break
            d = aile
        self.denetle()
        return ozet


# ------------------------------------------------------------------ açıklama cümleleri
kume = lambda l: '[' + ', '.join(l) + ']' if l else '$\\emptyset$'


def acikla_ekle(b, o):
    s = []
    if not o['bol']:
        return f"{kume(o['yaprak'])}. Yer var, \\textbf{{direkt eklendi}}."
    s.append(f"{kume(o['yaprak'])}: {len(o['yaprak'])} veri, en çok {b.enCokYap} olabilir. \\textbf{{Yaprak bölünür:}} ")
    for tur, sol, y, sag in o['bol']:
        if tur == 'yaprak':
            s.append(f"solda {len(sol)} {kume(sol)}, sağda {len(sag)} {kume(sag)}. {y} yukarı \\emph{{kopyalanır}}. ")
        else:
            s.append(f"Üstteki iç düğüm {kume(sol + [y] + sag)}: {b.M} anahtar, en çok {b.enCokIc} olabilir. "
                     f"\\textbf{{İç düğüm bölünür:}} solda {kume(sol)}, sağda {kume(sag)}, {y} yukarı \\emph{{taşınır}}. ")
    if o['kokbol']:
        s.append(f"Bölünen kök olduğu için [{o['bol'][-1][2]}] \\textbf{{yeni kök}} olur.")
    return ''.join(s).strip()


def acikla_sil(b, o):
    s = [f"Yaprakta {kume(o['kalan'])} kaldı. " if o['kalan'] else 'Yaprak boş kaldı. ']
    if not o['duzelt']:
        s.append(f"En az {b.enAzYap} veri şartı sağlanıyor, \\textbf{{direkt silindi}}. ")
    if o['anahtar'] and not (o['duzelt'] and not o['kalan']):
        s.append(f"Üstte anahtar olan {o['x']} yerine {o['anahtar'][0]} yazıldı. ")
    for k in o['duzelt']:
        if k['tur'] == 'yaprak':
            s.append(f"En az {k['enaz']} olmalı, eksik. {k['yon'].capitalize()} kardeş {kume(k['once'][2 if k['yon'] == 'sağ' else 0])}. ")
            if k['is_'] == 'bol':
                s.append(f"\\textbf{{Birleştir-böl:}} {kume(k['sonra'][0])} ve {kume(k['sonra'][2])}, aradaki anahtar {k['sonra'][1]}. ")
            else:
                s.append(f"Kardeşte fazla yok. \\textbf{{Yapraklar birleşir:}} {kume(k['sonra'])}, aradaki {k['once'][1]} anahtarı silinir. ")
        else:
            s.append(f"Üstteki iç düğümde {k['kalan'] or 'hiç'} anahtar kaldı, en az {k['enaz']} olmalı. ")
            if k['is_'] == 'bol':
                s.append(f"{k['yon'].capitalize()} aile {kume(k['once'][2 if k['yon'] == 'sağ' else 0])}, fazlası var. \\textbf{{Bir çocuk alınır:}} "
                         f"üstteki {k['once'][1]} aşağı iner, {k['sonra'][1]} yukarı çıkar. ")
            else:
                s.append(f"{k['yon'].capitalize()} ailede fazla yok. \\textbf{{Aileler birleşir:}} üstteki {k['once'][1]} aşağı iner, {kume(k['sonra'])} olur. ")
    if o['anahtar'] and o['duzelt'] and not o['kalan']:
        s.append(f"Üstte anahtar olan {o['x']} yerine {o['anahtar'][0]} yazıldı. ")
    if o['kokdustu']:
        s.append('Kökte anahtar kalmadı, kök silinir ve \\textbf{yükseklik 1 azalır}. ')
    return ''.join(s).strip()


def orta(forest):
    return '\\begin{center}\\sigdir{' + forest + '}\\end{center}'


def cozum(ad, b, islemler, ilk=True):
    """Sınav çözümü: bölünme olmayan art arda eklemeler tek şekilde toplanır, her yapı değişikliği ayrı şekil olur."""
    out, grup, ozetler = [], [], []
    if ilk:
        out.append('\\textbf{Başlangıç}\n' + orta(b.forest()))

    def bosalt():
        if grup:
            out.append('\\par\\needspace{9\\baselineskip}\n' + '\\par\n'.join(m for m, _ in grup) + '\n' + orta(grup[-1][1]))
            grup.clear()

    yeniler = []
    for is_, x in islemler:
        n = len(b.iz)
        o = getattr(b, is_)(x)
        ozetler.append(o)
        metin = f"\\textbf{{{x} {is_}.}} " + (acikla_ekle(b, o) if is_ == 'ekle' else acikla_sil(b, o))
        if is_ == 'ekle' and not o['bol']:
            yeniler.append(x)
            v = [v for v in b.veriler() if v.t in yeniler]
            grup.append((metin, b.forest({}, v)))
        else:
            bosalt()
            yeniler = []
            # silmede hem yaprak hem aile düzeltildiyse iki hali de çiz
            sekil = [k['forest'] for k in b.iz[n:] if k['tur'] != 'silindi'] if is_ == 'sil' else []
            out.append('\\par\\needspace{9\\baselineskip}\n' + metin + '\n'
                       + '\n'.join(map(orta, sekil or [b.iz[-1]['forest']])))
    bosalt()
    yaz(ad, '\n'.join(out))
    return ozetler


JSON = []


def kaydet(ad, M, L, agac, islemler):
    """Animasyonla karşılaştırmak için: aynı işlemleri temiz ağaçta çalıştır, her işlemden sonraki ağacı yaz."""
    b = BArti(M, L, agac)
    adim = []
    for is_, x in islemler:
        n = len(b.iz)
        getattr(b, is_)(x)
        adim.append(dict(islem=is_, x=x, kareler=[k['agac'] for k in b.iz[n:]], son=str(b.kok), h=b.yukseklik()))
    JSON.append(dict(ad=ad, M=M, L=L, agac=agac, adim=adim))
    return b


# ================================================================== 1. Fikir
def kat(n, c):
    """c çocuklu ağaçta n veriye inmek için gereken adım: c'nin kaçıncı kuvveti n'ye ulaşır?"""
    k = 0
    while c ** k < n:
        k += 1
    return k


assert [kat(16, c) for c in (2, 4, 16)] == [4, 2, 1]           # video 15, tahta
assert kat(2 ** 20, 2) == 20 and log(2 ** 20, 20) < 5 and kat(2 ** 20, 20) == 5   # slayt 9, s. 2-3
r = ['\\begin{tabular}{r r r r}', '\\toprule Bir düğümün çocuğu & 16 veri & 1000 veri & $2^{20}$ veri\\\\\\midrule']
for c in (2, 4, 20, 100):
    r.append(f'{c} & {kat(16, c)} & {kat(1000, c)} & \\textbf{{{kat(2 ** 20, c)}}}\\\\')
yaz('kat', '\n'.join(r).rstrip() + '\\bottomrule\n\\end{tabular}')

# ================================================================== 2. Sınırlar
r = ['\\begin{tabular}{c | c c | c c}',
     '\\toprule & \\multicolumn{2}{c|}{İç düğümde anahtar} & \\multicolumn{2}{c}{Yaprakta veri}\\\\',
     '$M$ ya da $L$ & en az & en çok & en az & en çok\\\\\\midrule']
for n in range(3, 11):
    b = BArti(n, n)
    r.append(f'\\textbf{{{n}}} & {b.enAzIc} & {b.enCokIc} & {b.enAzYap} & {b.enCokYap}\\\\')
yaz('sinir', '\n'.join(r) + '\\bottomrule\n\\end{tabular}')

# bölmede kaç sola, kaç sağa: algoritmayı çalıştırıp say
r = ['\\begin{tabular}{c | c c | c c c}',
     '\\toprule & \\multicolumn{2}{c|}{Yaprak ($L$ veri)} & \\multicolumn{3}{c}{İç düğüm ($M$ anahtar)}\\\\',
     '$M$ ya da $L$ & sola & sağa & sola & yukarı & sağa\\\\\\midrule']
for n in range(3, 9):
    b = BArti(n, n)
    yb = ib = None
    for i in range(1, 400):
        for tur, sol, y, sag in b.ekle(str(i))['bol']:
            if tur == 'yaprak':
                yb = (len(sol), len(sag))
            else:
                ib = (len(sol), len(sag))
    assert yb == (n // 2, ceil(n / 2)) and ib == (ceil(n / 2) - 1, n // 2)
    r.append(f'\\textbf{{{n}}} & {yb[0]} & {yb[1]} & {ib[0]} & 1 & {ib[1]}\\\\')
yaz('bolme', '\n'.join(r) + '\\bottomrule\n\\end{tabular}')

# ================================================================== 3. Slayttaki ağaçlar
S5 = ('41 66 87(8 18 26 35(2 4 6,8 10 12 14 16,18 20 22 24,26 28 30 31 32,35 36 37 38 39),'
      '48 51 54(41 42 44 46,48 49 50,51 52 53,54 56 58 59),'
      '72 78 83(66 68 69 70,72 73 74 76,78 79 81,83 84 85),92 97(87 89 90,92 93 95,97 98 99))')
b = BArti(5, 6, S5)
b.saf = True
b.denetle()
f = b.forest()
# RAM ile disk arasındaki kesik çizgi: ilk ve son yaprağa ad ver
i, j = f.index('[{2\\\\4'), f.rindex('[{97\\\\')
f = f[:j] + f[j:].replace('yaprak,dikey', 'yaprak,dikey,name=sonY', 1)
f = f[:i] + f[i:].replace('yaprak,dikey', 'yaprak,dikey,name=ilkY', 1)
f = f.replace('\\end{forest}', '\\draw[dashed,thick,vurgu] ([yshift=2.5mm]ilkY.north west)--([yshift=2.5mm]sonY.north east);\n'
              '\\node[font=\\footnotesize\\bfseries,text=ana,anchor=west] at ([yshift=16mm]ilkY.north west) {RAM};\n'
              '\\node[font=\\footnotesize\\bfseries,text=turuncu,anchor=west] at ([yshift=-27mm]ilkY.north west) {Disk};\n\\end{forest}')
yaz('slayt5', f)

T0 = 'Q(D J N(A B,D E F,J K L,N P),U Y(Q R S,U V,Y Z))'
b = BArti(4, 4, T0)
b.saf = True
b.denetle()
yaz('slayt6', b.forest())
for t, bekle, yol in (('K', True, [1, 3]), ('X', False, [2, 2]), ('Q', True, [2, 1])):
    var, y, d = b.ara(t)
    assert (var, y) == (bekle, yol), t
    yaz(f'ara_{t}', b.iz[-1]['forest'])

# ekleme: üç durum (slayt 13-21)
b = BArti(4, 4, T0)
b.saf = True
o = b.ekle('O')
assert not o['bol'] and str(b.kok) == 'Q(D J N(A B,D E F,J K L,N O P),U Y(Q R S,U V,Y Z))'
yaz('durum1', b.iz[-1]['forest'])
o = b.ekle('T')
assert o['bol'] == [('yaprak', ['Q', 'R'], 'S', ['S', 'T'])]
assert str(b.kok) == 'Q(D J N(A B,D E F,J K L,N O P),S U Y(Q R,S T,U V,Y Z))'
yaz('durum2a', b.iz[-2]['forest'])
yaz('durum2b', b.iz[-1]['forest'])
o = b.ekle('M')
assert o['bol'] == [('yaprak', ['J', 'K'], 'L', ['L', 'M']), ('ic', ['D'], 'J', ['L', 'N'])]
assert str(b.kok) == 'J Q(D(A B,D E F),L N(J K,L M,N O P),S U Y(Q R,S T,U V,Y Z))'      # slayt 21
for ek, k in zip('abc', b.iz[-3:]):
    yaz(f'durum3{ek}', k['forest'])

# kopyalama ile taşıma yan yana (M'nin eklenmesindeki iki bölme)
kucuk = '\\begin{forest} bpb,for tree={anchor=north,parent anchor=south,child anchor=north}\n%s\n\\end{forest}'
yaz('kopya', kucuk % '[{\\textcolor{yesil}{\\textbf{L}}},icdugum[{J\\\\K},yaprak,dikey][{\\textcolor{yesil}{\\textbf{L}}\\\\M},yaprak,dikey,yeni]]')
yaz('tasima', kucuk % '[{\\textcolor{yesil}{\\textbf{J}}},yeni[{D},icdugum][{L\\bpa N},icdugum]]')

# ================================================================== 4. Slayt 23: F,G,A,Q,K,L,M,G,K,X
DIZI = 'F G A Q K L M G K X'.split()
BEKLE = ['F', 'F G', 'A F G', 'G(A F,G Q)', 'G(A F,G K Q)', 'G L(A F,G K,L Q)', 'G L(A F,G K,L M Q)',
         'G L(A F,G G K,L M Q)', 'G K L(A F,G G,K K,L M Q)', 'K(G(A F,G G),L Q(K K,L M,Q X))']   # video 17, tahta
b = BArti(4, 4)
r = ['\\begin{tabularx}{\\linewidth}{r c l X l}',
     '\\toprule & Gelen & Yaprak & Ne oldu? & Kök\\\\\\midrule']
for i, (x, bek) in enumerate(zip(DIZI, BEKLE), 1):
    n = len(b.iz)
    o = b.ekle(x)
    assert str(b.kok) == bek, (x, str(b.kok))
    for ek, k in zip('abc', b.iz[n:]):
        yaz(f'ek{i}{ek}', k['forest'])
    if not o['bol']:
        ne = 'Yer var, direkt eklendi' + (' (eşit olan sağa)' if o['tekrar'] else '')
    else:
        _, sol, y, sag = o['bol'][0]
        ne = f"Yaprak bölündü: {' '.join(sol)} $\\mid$ {' '.join(sag)}, {y} kopyalandı"
        if len(o['bol']) > 1:
            _, sol, y, sag = o['bol'][1]
            ne += f"; iç düğüm bölündü: {' '.join(sol)} $\\mid$ {' '.join(sag)}, {y} taşındı"
        if o['kokbol']:
            ne += ', yeni kök oldu'
    kok = ' $\\mid$ '.join(v.t for v in b.kok.d) if not b.kok.yaprak else 'kök yaprak'
    r.append(f"{i} & \\textbf{{{x}}} & {' '.join(o['yaprak'])} & {ne} & {kok}\\\\")
yaz('ek_tablo', '\n'.join(r) + '\\bottomrule\n\\end{tabularx}')
kaydet('slayt23', 4, 4, None, [('ekle', x) for x in DIZI])

# ================================================================== 5. Slayt silme örneği
S0 = '7 15(3 5(1 2,3 4,5 6),9 12(7 8,9 10 11,12 13 14),18 20 22(15 16 17,18 19,20 21,22 23))'
BEKLE = {'15': '7 16(3 5(1 2,3 4,5 6),9 12(7 8,9 10 11,12 13 14),18 20 22(16 17,18 19,20 21,22 23))',
         '9': '7 16(3 5(1 2,3 4,5 6),10 12(7 8,10 11,12 13 14),18 20 22(16 17,18 19,20 21,22 23))',
         '10': '7 16(3 5(1 2,3 4,5 6),11 13(7 8,11 12,13 14),18 20 22(16 17,18 19,20 21,22 23))',
         '12': '7 18(3 5(1 2,3 4,5 6),11 16(7 8,11 13 14,16 17),20 22(18 19,20 21,22 23))',
         '5': '18(3 7 11 16(1 2,3 4 6,7 8,11 13 14,16 17),20 22(18 19,20 21,22 23))'}
b = BArti(5, 5, S0)
b.saf = True
b.denetle()
yaz('sil_ilk', b.forest())
r = ['\\begin{tabularx}{\\linewidth}{c l l X}',
     '\\toprule Sil & Yaprakta kalan & Durum & Ne yapıldı?\\\\\\midrule']
for x, bek in BEKLE.items():
    n = len(b.iz)
    o = b.sil(x)
    assert str(b.kok) == bek, (x, str(b.kok))
    for ek, k in zip('abcd', b.iz[n:]):
        yaz(f'sil{x}{ek}', k['forest'])
    durum = '2 veri, yeterli' if not o['duzelt'] else '1 veri, eksik'
    assert len(o['kalan']) == (1 if o['duzelt'] else 2)
    ne = []
    if o['anahtar']:
        ne.append(f"Anahtar {x} yerine {o['anahtar'][0]}")
    for k in o['duzelt']:
        if k['tur'] == 'yaprak':
            ne.append(f"{k['yon'].capitalize()} yaprakla " + (
                f"birleştir-böl: {' '.join(k['sonra'][0])} $\\mid$ {' '.join(k['sonra'][2])}, anahtar {k['sonra'][1]}" if k['is_'] == 'bol'
                else f"birleşti: {' '.join(k['sonra'])}, anahtar {k['once'][1]} silindi"))
        else:
            ne.append(f"{k['yon'].capitalize()} aile" + (
                f"den bir çocuk alındı: {k['once'][1]} indi, {k['sonra'][1]} çıktı" if k['is_'] == 'bol'
                else f" ile birleşti: {k['once'][1]} indi, {' '.join(k['sonra'])}"))
    r.append(f"\\textbf{{{x}}} & {' '.join(o['kalan'])} & {durum} & {'. '.join(ne)}.\\\\")
yaz('sil_tablo', '\n'.join(r) + '\\bottomrule\n\\end{tabularx}')
kaydet('silme', 5, 5, S0, [('sil', x) for x in BEKLE])

# ================================================================== 6. Çıkmış sorular
E = lambda s: [('ekle', x) for x in s.split()]
S = lambda s: [('sil', x) for x in s.split()]
G20 = 'GÜN PEN(AST AZ CEK,HUN KOR LA ÖZ,QR ROL ÜYE VA)'
B20 = 'ODA PÜS(KAL KİL MA NET,ORA ÖN PAT POR,QR ROL VA WON)'
FOTO = '10 20 30 80(?A,?B,?C,35 42 50 65(30 31,36 38,42 43,51 52 56 60,68 69 70 79),90 98(81 82,94 95 96 97,98 99 100 105))'
sinav = {}


def sinav_coz(ad, M, L, agac, bolumler):
    b = BArti(M, L, agac)
    for ek, isl in bolumler:
        cozum(f'{ad}_{ek}', b, isl, ilk=False)
        sinav[f'{ad}_{ek}'] = str(b.kok)
    yaz(f'{ad}_son', b.forest())
    kaydet(ad, M, L, agac, [i for _, isl in bolumler for i in isl])
    return b


for ad, a, L in (('g20', G20, 5), ('b20', B20, 5), ('foto', FOTO, 5)):
    yaz(f'{ad}_soru', BArti(5 if ad == 'foto' else 4, L, a).forest())
sinav_coz('g20', 4, 5, G20, [('a', E('WS ER Nİ AÖ ÜT AJ ŞK ÜY XH IT')), ('b', S('QR ROL')), ('c', S('ÜYE VA'))])
sinav_coz('b20', 4, 5, B20, [('a', E('SQ RE NS AN TT AO ŞU ÜY XH PT')), ('b', S('ORA ÖN')), ('c', S('PAT POR'))])
sinav_coz('y21', 4, 5, None, [('a', E('ĞWS TER NİL HRA ÜĞTE QAE Ş IRY XHZ HTEM')), ('b', S('IRY XHZ HTEM'))])
sinav_coz('torq', 4, 4, None, [('a', E('TORQ QIRK ŞEN ŞEK TAŞ WERA QİLER ÜST YÖN QİL ÜN DÜN')), ('b', S('ŞEN ŞEK TAŞ'))])
fa = sinav_coz('foto_ek', 5, 5, FOTO, [('a', E('92 72'))])
fs = sinav_coz('foto_sil', 5, 5, FOTO, [('b', S('94 95 96 97 98 99'))])

# öğrencinin el yazısı bütünleme çözümü ("Gz Btnleme B+.pdf")
assert sinav['b20_a'] == ('ODA SQ(MA(AN AO KAL KİL,MA NET NS),PAT PÜS(ORA ÖN,PAT POR PT,QR RE ROL),'
                          'TT VA(SQ ŞU,TT ÜY,VA WON XH))'), sinav['b20_a']
assert sinav['b20_c'] == 'ODA SQ(MA(AN AO KAL KİL,MA NET NS),RE(PT QR,RE ROL),TT VA(SQ ŞU,TT ÜY,VA WON XH))', sinav['b20_c']

# c) yüksekliği artıran sayılar: tek tek dene
ilk_h = BArti(5, 5, FOTO).yukseklik()
artan, bilinmez = [], 0
var = {v.t for v in BArti(5, 5, FOTO).veriler()}
for n in range(30, 121):
    if str(n) in var:
        continue
    b = BArti(5, 5, FOTO)
    b.ekle(str(n))
    if b.yukseklik() > ilk_h:
        artan.append(n)
assert artan == [n for n in range(50, 80) if str(n) not in var], artan

# ================================================================== 7. 02'deki mevcut çözümlerle karşılaştırma
def forest_oku(t):
    """02'nin frag dosyalarındaki [{A | B},icdugum ...] yazımını bu betiğin yazımına çevirir."""
    t = t.replace('\\,$\\mid$\\,', ' ')
    yer = 0

    def dugum():
        nonlocal yer
        m = re.compile(r'\s*\[\{([^}]*)\}(?:,(\w+))?').match(t, yer)
        ad, yer = m.group(1), m.end()
        cocuk = []
        while re.compile(r'\s*\[').match(t, yer):
            cocuk.append(dugum())
        yer = re.compile(r'\s*\]').match(t, yer).end()
        return ad + ('(' + ','.join(cocuk) + ')' if cocuk else '')

    return dugum()


def karsi02(ad, M, L):
    s = (HERE / f'{ad}.tex').read_text(encoding='utf-8')
    agac = [forest_oku(m) for m in re.findall(r'\\begin\{forest\} bp (.*?) \\end\{forest\}', s)]
    isl = [(i, x) for x, i in re.findall(r'\\textbf\{(\S+) (ekle|sil)\}', s)]
    ilk = None if 'emptyset' in agac[0] else agac[0]
    b = BArti(M, L, ilk)
    assert len(isl) == len(agac) - 1
    fark = 0
    for (i, x), a in zip(isl, agac[1:]):
        getattr(b, i)(x)
        if str(b.kok) != a:
            fark += 1
            print(f'  FARK {ad} {x} {i}: betik {b.kok}  |  02: {a}')
    kaydet(ad, M, L, ilk, isl)
    print(f'02/{ad}: {len(isl)} adım karşılaştırıldı, {fark} fark')


karsi02('v2020_q3', 4, 5)
karsi02('v2024_q3', 4, 4)

# ================================================================== 8. Alıştırmalar
al = BArti(5, 5)
for x in '5 10 15 20 25 30 35 40'.split():
    al.ekle(x)
yaz('al_ilk', al.forest())
o = cozum('al_coz', al, S('10 40 30 35 25'), ilk=False)
al_ozet = [(x['x'], [(k['tur'], k['yon'], k['is_']) for k in x['duzelt']], x['kokdustu']) for x in o]
kaydet('alistirma', 5, 5, None, E('5 10 15 20 25 30 35 40') + S('10 40 30 35 25'))

# ================================================================== 9. Rastgele denetim
random.seed(9)
adet = 0
for M in range(3, 9):
    for L in range(3, 9):
        for tur in range(25):
            b, icinde = BArti(M, L), []
            for _ in range(90):
                if icinde and random.random() < .42:
                    x = random.choice(icinde)
                    icinde.remove(x)
                    b.sil(x)
                else:
                    x = str(random.randrange(1000))
                    if x in icinde:
                        continue
                    icinde.append(x)
                    b.ekle(x)
                adet += 1
                # iniş maliyeti: her iç düğümde en çok M-1 karşılaştırma
                b.karsilastirma = 0
                b.ara(x)
                assert b.karsilastirma <= b.yukseklik() * (M - 1)
            for x in icinde[:]:
                b.sil(x)
                adet += 1
            assert str(b.kok) == ''
# animasyon için küçük bir rastgele küme
for M, L in ((3, 3), (3, 5), (4, 4), (4, 5), (5, 4), (5, 5), (6, 7), (8, 8)):
    icinde, isl = [], []
    for _ in range(45):
        if icinde and random.random() < .4:
            x = random.choice(icinde)
            icinde.remove(x)
            isl.append(('sil', x))
        else:
            x = str(random.randrange(100))
            if x not in icinde:
                icinde.append(x)
                isl.append(('ekle', x))
    kaydet(f'rastgele_{M}_{L}', M, L, None, isl + [('sil', x) for x in icinde])

if '--json' in sys.argv:
    Path(sys.argv[sys.argv.index('--json') + 1]).write_text(json.dumps(JSON, ensure_ascii=False), encoding='utf-8')
print(f'{len(yazilan)} parça yazıldı, {adet} rastgele adım denetlendi.')
if '-v' in sys.argv:
    for k, v in sinav.items():
        print(k, v)
    print('yükseklik artıran:', artan)
    print('alıştırma:', al_ozet, al.kok)
