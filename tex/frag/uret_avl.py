#!/usr/bin/env python3
"""Bölüm 7 (AVL ağaçları) şekillerini ve tablolarını algoritmayı çalıştırarak üretir.

Kullanım: python3 frag/uret_avl.py           -> frag/d07_*.tex dosyalarını yazar, slaytlar ve 02 ile karşılaştırır
          python3 frag/uret_avl.py --json F  -> animasyonla karşılaştırma için her adımı F'ye yazar
Akış diyagramları (d07_akis_*.tex) elle yazılmıştır, bu betik onlara dokunmaz.

Kurallar (video 13 ve 14, slayt 7-avl-tree_tr ve 8-avl-tree2_tr):
  Yükseklik : düğüm sayısı, yaprak 1, boş 0 (slayt 3). Bölüm 6'da kenar sayılıyordu (yaprak 0).
  Ekle/sil  : ikili arama ağacındaki gibi; eşit değer sağa, silmede sağ alt ağacın en küçüğü.
  Denge     : değişen yerden köke doğru, farkın 2 olduğu ilk düğüm X.
  Dönüş     : sol-sol sağa, sağ-sağ sola, sol-sağ önce sola sonra sağa, sağ-sol önce sağa sonra sola.
  Eşitlik   : silmede iki yan eşit uzunsa çift dönüş (video 14, 38:23). Çift dönüş dengeyi kuramıyorsa tek dönüş.
  Silmede dönüşten sonra köke kadar kontrol sürer.
tree.js içindeki avl aynı kuralları uygular; biri değişirse öteki de değişmeli.
"""
import json
import re
import sys
from collections import Counter
from functools import lru_cache
from pathlib import Path

from uret_agac import ALFABE, BIR, D, HARF, ON, SIRA, agac, forest_oku, gez, hepsi, kopya, olc

HERE = Path(__file__).resolve().parent
yazilan = []


def yaz(ad, metin, satir_ici=False):
    (HERE / f'd07_{ad}.tex').write_text(metin.strip() + ('%\n' if satir_ici else '\n'), encoding='utf-8')
    yazilan.append(ad)


# ------------------------------------------------------------------ değerler, ekler
def buyut(t):
    return str(t).replace('i', 'İ').replace('ı', 'I').upper()


@lru_cache(None)
def sira(t):
    t = str(t)
    return (0, float(t)) if re.fullmatch(r'\d+(\.\d+)?', t) else (1, [ALFABE.index(c) for c in buyut(t)])


def ek(w, tur):
    """Kesme işaretiyle birlikte ek: ek('5', 'den') -> 5'ten"""
    if re.fullmatch(r'[\d.]+', w):
        n = int(w.split('.')[-1])
        s = BIR[n % 10] if n % 10 or n == 0 else ON[n % 100 // 10]
    else:
        s = w.replace('I', 'ı').replace('İ', 'i').lower()
        if not any(c in 'aeıioöuü' for c in s) or len(s) == 1:
            s = 'he' if w[-1] in 'Hh' else HARF.get(w[-1], 'te')
    v = [c for c in s if c in 'aeıioöuü'][-1]
    unlu, kalin = s[-1] in 'aeıioöuü', v in 'aıou'
    dar = {'a': 'ı', 'ı': 'ı', 'o': 'u', 'u': 'u', 'e': 'i', 'i': 'i', 'ö': 'ü', 'ü': 'ü'}[v]
    t = 't' if s[-1] in 'fstkçşhp' else 'd'
    a = 'a' if kalin else 'e'
    return w + "'" + {'in': ('n' if unlu else '') + dar + 'n', 'i': ('y' if unlu else '') + dar, 'e': ('y' if unlu else '') + a,
                      'de': t + a, 'den': t + a + 'n'}[tur]


# ------------------------------------------------------------------ AVL
def h(d):
    return 0 if d is None else 1 + max(h(d.l), h(d.r))


def dengeli(d):
    def f(d):                                      # yükseklik, denge bozuksa -1
        if d is None:
            return 0
        a, b = f(d.l), f(d.r)
        return -1 if a < 0 or b < 0 or abs(a - b) > 1 else 1 + max(a, b)
    return f(d) >= 0


def sagaD(x):
    y = x.l
    x.l, y.r = y.r, x
    return y


def solaD(x):
    y = x.r
    x.r, y.l = y.l, x
    return y


ALT = {'sol-sol': 'A B C', 'sağ-sağ': 'A B C', 'sol-sağ': 'A B1 B2 C', 'sağ-sol': 'A B1 B2 C'}


def roller(x, tur):
    """X, Y, Z düğümleri ve A, B, C alt ağaçları: {rol: düğüm}"""
    if tur == 'sol-sol':
        return dict(X=x, Y=x.l, A=x.l.l, B=x.l.r, C=x.r)
    if tur == 'sağ-sağ':
        return dict(X=x, Y=x.r, A=x.l, B=x.r.l, C=x.r.r)
    if tur == 'sol-sağ':
        z = x.l.r
        return dict(X=x, Y=x.l, Z=z, A=x.l.l, B1=z.l, B2=z.r, C=x.r)
    z = x.r.l
    return dict(X=x, Y=x.r, Z=z, A=x.l, B1=z.l, B2=z.r, C=x.r.r)


class Avl:
    """olay: animasyonla ortak adım kaydı. Her işlem, şekiller için bir bilgi sözlüğü döndürür."""

    def __init__(self, degerler=(), kok=None):
        self.kok, self.olay = kok, []
        for x in degerler:
            self.ekle(x)

    def _bagla(self, eski, yeni):
        for p in hepsi(self.kok):
            if p.l is eski:
                p.l = yeni
                return
            if p.r is eski:
                p.r = yeni
                return
        self.kok = yeni

    def _in(self, x, d, dur=False):
        yol = []
        while d and not (dur and sira(x) == sira(d.t)):
            yon = 'sol' if sira(x) < sira(d.t) else 'sag'
            self.olay.append(['bak', d.t, yon])
            yol.append((d, yon))
            d = d.l if yon == 'sol' else d.r
        return d, yol

    def ekle(self, x):
        x, yeni = str(x), D(x)
        _, yol = self._in(x, self.kok)
        if not yol:
            self.kok = yeni
        elif yol[-1][1] == 'sol':
            yol[-1][0].l = yeni
        else:
            yol[-1][0].r = yeni
        self.olay.append(['ekle', str(self.kok)])
        b = dict(is_='ekle', x=x, yeni=yeni.no, yol=yol, ilk=kopya(self.kok))
        b['duz'] = self._denetle([d for d, _ in yol], b)
        b['son'] = kopya(self.kok)
        return b

    def sil(self, x):
        x = str(x)
        once = kopya(self.kok)
        d, yol = self._in(x, self.kok, True)
        if d is None:
            self.olay.append(['yok', x])
            return None
        b = dict(is_='sil', x=x, d=d.no, yol=yol, once=once)
        ust = [p for p, _ in yol]
        if d.l and d.r:
            self.olay.append(['durum', 3])
            m, iz = d.r, []
            while m.l:
                self.olay.append(['git', m.t])
                iz.append(m)
                m = m.l
            self.olay.append(['uc', m.t])
            b.update(durum=3, m=m.t, mno=m.no, torun=m.r.t if m.r else None, neden=m.r.no if m.r else None)
            d.t = m.t
            self.olay.append(['yaz', str(self.kok)])
            self._bagla(m, m.r)
            ust += [d] + iz
        else:
            c = d.l or d.r
            self.olay.append(['durum', 2 if c else 1])
            b.update(durum=2 if c else 1, c=c.t if c else None, neden=c.no if c else None)
            self._bagla(d, c)
        self.olay.append(['sil', str(self.kok) if self.kok else '-'])
        b['ilk'] = kopya(self.kok)
        b['duz'] = self._denetle(ust, b)
        b['son'] = kopya(self.kok)
        return b

    def silkok(self):
        return self.sil(self.kok.t)

    def _denetle(self, yol, b):
        """yol: kökten değişen yere. Aşağıdan yukarı bakar, düzeltmelerin listesini döndürür."""
        duz, et = [], {}
        for x in reversed(yol):
            s, r = h(x.l), h(x.r)
            self.olay.append(['denge', x.t, s, r])
            et[x.no] = (s, r)
            if abs(s - r) < 2:
                continue
            assert abs(s - r) == 2
            y = x.l if s > r else x.r
            ic, dis = (y.r, y.l) if s > r else (y.l, y.r)
            esit = h(ic) == h(dis)
            cift = h(ic) >= h(dis)
            kisa = False
            if esit:                                   # çift dönüş dengeyi kurar mı?
                dene = kopya(x)
                if s > r:
                    dene.l = solaD(dene.l)
                    dene = sagaD(dene)
                else:
                    dene.r = sagaD(dene.r)
                    dene = solaD(dene)
                kisa = not dengeli(dene)
                cift = not kisa
            ilk = 'sol' if s > r else 'sağ'
            son = {'sol': 'sağ', 'sağ': 'sol'}[ilk] if cift else ilk
            tur = f'{ilk}-{son}'
            self.olay.append(['sorun', x.t, tur, esit, kisa])
            q = dict(x=x.t, xno=x.no, sol=s, sag=r, tur=tur, esit=esit, kisa=kisa, once=kopya(self.kok), et=dict(et),
                     rol={k: v.no if v else None for k, v in roller(x, tur).items()}, ad={k: v.t if v else None for k, v in roller(x, tur).items()},
                     donus=[], kare=[])

            def don(d, yon):
                yeni = sagaD(d) if yon == 'sağa' else solaD(d)
                return yeni

            if cift:
                yon1, yon2 = ('sola', 'sağa') if s > r else ('sağa', 'sola')
                if s > r:
                    x.l = don(y, yon1)
                else:
                    x.r = don(y, yon1)
                q['donus'].append((y.t, yon1))
                q['kare'].append(kopya(self.kok))
                self.olay.append(['donus', y.t, yon1, str(self.kok)])
            else:
                yon2 = 'sağa' if s > r else 'sola'
            # yukarı bağla
            ust = next((p for p in hepsi(self.kok) if p.l is x or p.r is x), None)
            yan = 'l' if ust and ust.l is x else 'r'
            yeni = don(x, yon2)
            if ust:
                setattr(ust, yan, yeni)
            else:
                self.kok = yeni
            q['donus'].append((x.t, yon2))
            q['kare'].append(kopya(self.kok))
            self.olay.append(['donus', x.t, yon2, str(self.kok)])
            assert dengeli(yeni)
            duz.append(q)
            et = {}
        self.olay.append(['tamam', str(self.kok) if self.kok else '-'])
        b['et'] = et
        assert dengeli(self.kok)
        L = [d.t for d in hepsi(self.kok)]
        assert [sira(a) for a in L] == sorted(sira(a) for a in L)
        return duz


# ------------------------------------------------------------------ LaTeX: renkler ve ağaç çizimi
RENK = {'X': 'fill=red!25,draw=vurgu,very thick', 'Y': 'fill=orange!38,draw=turuncu,very thick', 'Z': 'fill=violet!28,draw=violet,very thick',
        'A': 'fill=cyan!22,draw=cyan!60!black', 'B': 'fill=brown!28,draw=brown!70!black', 'B1': 'fill=brown!28,draw=brown!70!black',
        'B2': 'fill=lime!45,draw=olive', 'C': 'fill=black!13,draw=black!55'}
YENI = 'draw=yesil,line width=1.7pt'
SIL = 'dashed,very thick,draw=vurgu'


def say_et(s, r):
    if abs(s - r) >= 2:
        return rf'label={{[font=\scriptsize\bfseries,text=vurgu,inner sep=1pt]right:{s}$|${r}}}'
    return rf'label={{[font=\scriptsize,text=gri,inner sep=1pt]right:{s}$|${r}}}'


def alt_no(kok, no):
    d = next((k for k in hepsi(kok) if k.no == no), None)
    return [k.no for k in hepsi(d)]


def cizim(kok, stil=None, et=None, tip='ag'):
    stil, et = stil or {}, et or {}

    def etiketli(d):                                       # yaprakta 0|0 yazmak komşunun üstüne biniyor
        return d.no in et and et[d.no] != (0, 0)

    def kenar(d, yon):
        """Alt ağacın her seviyedeki en sağ (ya da en sol) düğümü."""
        kat, o = [d] if d else [], []
        while kat:
            o.append(kat[-1 if yon == 'sag' else 0])
            kat = [c for k in kat for c in (k.l, k.r) if c]
        return o

    def f(d):
        if d is None:
            return '[,phantom]'
        s = stil.get(d.no, '')
        if etiketli(d):
            s += (',' if s else '') + say_et(*et[d.no])
        # etiketin sağında komşu varsa araya yer aç, yoksa etiket komşu kutunun altında kalıyor
        if any(etiketli(a) for a, _ in zip(kenar(d.l, 'sag'), kenar(d.r, 'sol'))):
            s += (',' if s else '') + 's sep=20pt'
        alt = '' if not (d.l or d.r) else ' ' + f(d.l) + ' ' + f(d.r)
        return f"[{d.t}{',' + s if s else ''}{alt}]"

    if tip == 'kag':
        tip = 'kag, for tree={s sep=11pt}'
    return rf'\begin{{forest}} {tip} {f(kok)} \end{{forest}}'


def tipi(*agaclar):
    return 'kag' if any(len(d.t) > 3 or re.fullmatch('[a-zçğıöşü]{3,}', d.t) for a in agaclar for d in hepsi(a)) else 'ag'


def rol_stil(kok, q, yeni=None):
    st = {}
    for r, no in q['rol'].items():
        if no is None:
            continue
        if r in 'XYZ':
            st[no] = RENK[r]
        else:
            for k in alt_no(q['once'], no):
                st[k] = RENK[r]
    if yeni:
        st[yeni] = (st.get(yeni, 'fill=green!18') + ',' + YENI)
    return st


def izgara(kare, sutun=3, k=.8):
    """kare: (başlık, açıklama, şekil). Kelimeli ağaçlar (kag) daha büyük basılır."""
    buyuk = any('forest} kag' in s for _, _, s in kare)
    k = max(k, .95) if buyuk else k
    w = {1: .9, 2: .48, 3: .32, 4: .24}[sutun]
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


def yeri(yol):
    if not yol:
        return 'kök'
    d, yon = yol[-1]
    return f"{ek(d.t, 'in')} {'solu' if yon == 'sol' else 'sağı'}"


def tur_ad(q):
    if q['kisa']:
        return q['tur'] + ' (eşit, çift dönüş dengeyi kurmuyor)'
    return ('sol-sol ve sol-sağ eşit' if q['sol'] > q['sag'] else 'sağ-sağ ve sağ-sol eşit') if q['esit'] else q['tur']


def donus_ad(q):
    return ', sonra '.join(f"{ek(d, 'den')} {y}" for d, y in q['donus'])


def duz_kare(b, ilk_baslik=None, ilk_ac='', sekil=None):
    """Bir işlemin şekilleri: değişiklikten sonraki ağaç, varsa her dönüş."""
    kare, sekil = [], sekil or {}
    y = b.get('yeni')
    adim = 0

    def ekle(bas, ac, s):
        nonlocal adim
        adim += 1
        n = sekil.get(adim)
        kare.append((bas, ac + (f' ({n})' if n else ''), s))

    if not b['duz']:
        st = {y: 'yeni'} if y else {b['mno'] if False else k: 'yeni' for k in [b.get('neden')] if k}
        if b.get('durum') == 3:
            st[b['d']] = 'yeni'
        ekle(ilk_baslik, ilk_ac + '. Denge var' if ilk_ac else 'Denge var', cizim(b['son'], st, b['et'], tipi(b['son'])))
    for i, q in enumerate(b['duz']):
        bas = ilk_baslik if i == 0 else rf"\textbf{{Yukarı devam}}"
        ac = (ilk_ac + '. ' if ilk_ac and i == 0 else '') + rf"{ek(q['x'], 'de')} ${q['sol']}|{q['sag']}$: {tur_ad(q)}"
        ekle(bas, ac, cizim(q['once'], rol_stil(q['once'], q, y), q['et'], tipi(q['once'])))
        for j, ((d, yon), t) in enumerate(zip(q['donus'], q['kare'])):
            son = j == len(q['donus']) - 1
            ust = {}
            if son:
                for r in 'XYZ':
                    if q['rol'].get(r):
                        n = next(k for k in hepsi(t) if k.no == q['rol'][r])
                        ust[n.no] = (h(n.l), h(n.r))
                if i == len(b['duz']) - 1:
                    ust.update(b['et'])
            ad = 'Tek dönüş' if len(q['donus']) == 1 else f'{j + 1}. dönüş'
            ekle(rf'\textbf{{{ad}}}', f"{ek(d, 'den')} {yon}", cizim(t, rol_stil(t, q, y), ust, tipi(t)))
    return kare


def tablo_satir(i, b):
    ad = b['x']
    if b['is_'] == 'ekle':
        yer = yeri(b['yol'])
    else:
        yer = silme_kisa(b)
    if not b['duz']:
        return [f"{i} & {ad} & {yer} & yok & -- & --"]
    o = []
    for k, q in enumerate(b['duz']):
        o.append((f"{i} & {ad} & {yer}" if k == 0 else ' & & ') + f" & {q['x']} $({q['sol']}|{q['sag']})$ & {tur_ad(q)} & {donus_ad(q)}")
    return o


def tablo(bilgiler, bas='Eklenen', bas2='Yeri', ilk=1):
    o = []
    for i, b in enumerate(bilgiler, ilk):
        o += tablo_satir(i, b)
    return ('\\begin{tabularx}{\\linewidth}{r l l l l X}\n' + rf'\toprule & {bas} & {bas2} & Bozulan & Problem & Dönüş\\\midrule' + '\n'
            + '\n'.join(s + r'\\' for s in o) + '\n\\bottomrule\\end{tabularx}')


def silme_kisa(b):
    if b['durum'] == 1:
        return 'yaprak'
    if b['durum'] == 2:
        return f"tek çocuk {b['c']}"
    return f"yerine {b['m']}"


def silme_ac(b):
    if b['durum'] == 1:
        s = f"{b['x']} yaprak, doğrudan silinir."
    elif b['durum'] == 2:
        ust = f"{ek(b['yol'][-1][0].t, 'e')} bağlanır" if b['yol'] else 'kök olur'
        s = f"{ek(b['x'], 'in')} tek çocuğu {b['c']}, {ust}."
    else:
        s = f"{ek(b['x'], 'in')} iki çocuğu var. Sağın en küçüğü {b['m']} yerine geçer."
        s += f" {b['m']} eski yerinde yapraktı, silinir." if not b['torun'] else f" {ek(b['m'], 'in')} eski yerindeki tek çocuğu {b['torun']} bir üste bağlanır."
    if not b['duz']:
        return s + ' Denge bozulmaz.'
    for k, q in enumerate(b['duz']):
        s += (' ' if k == 0 else ' Yukarı devam: ') + f"{ek(q['x'], 'de')} sol {q['sol']}, sağ {q['sag']}: {tur_ad(q)}. " + (
            ('Eşitlikte çift dönüş: ' if q['esit'] and not q['kisa'] else 'Çift dönüş: ' if len(q['donus']) == 2 else 'Tek dönüş: ') + donus_ad(q) + '.')
    return s


def once_kare(b, bas=None):
    st = {b['d']: SIL}
    if b['durum'] == 3:
        st[b['mno']] = 'yeni'
    elif b['neden']:
        st[b['neden']] = 'yeni'
    return (bas or rf"\textbf{{Önce}}", f"silinecek {b['x']}" + (f", yerine {b['m']}" if b['durum'] == 3 else ''), cizim(b['once'], st, None, tipi(b['once'])))


# ------------------------------------------------------------------ dizi çözümü
def coz(on, degerler, sutun=3, k=.72, sekil=None, grup=True):
    """Her adımın ağacı (d07_<on>_adim), tablo (d07_<on>_tablo); her adım ayrı ayrı d07_<on>_<i>."""
    a, kare, hep = Avl(), [], []
    for i, x in enumerate(degerler, 1):
        b = a.ekle(x)
        hep.append(b)
        ks = duz_kare(b, rf'\textbf{{{i}. adım: {x}}}', yeri(b['yol']), (sekil or {}).get(i))
        b['kare_tex'] = ks
        kare += ks
    if grup:
        yaz(on + '_adim', izgara(kare, sutun, k))
    yaz(on + '_tablo', tablo(hep))
    yaz(on + '_son', cizim(a.kok, None, None, tipi(a.kok)), True)
    return a, hep


def sil_coz(ad, a, x=None, sutun=3, k=.72, once=True):
    b = a.sil(x) if x is not None else a.silkok()
    ks = ([once_kare(b)] if once else []) + duz_kare(b, r'\textbf{Silindi}', '')
    yaz(ad, izgara(ks, 2 if len(ks) == 2 and sutun == 3 else sutun, k))
    yaz(ad + '_ac', silme_ac(b), True)
    return b


def dizi(kok, tur):
    return [d.t for d in gez(kok, tur)[1]]


def gez_yaz(ad, kok, tur='sonra'):
    st = {d.no: f'adim={i}' for i, d in enumerate(gez(kok, tur)[1], 1)}
    yaz(ad, cizim(kok, st, None, tipi(kok) + ', for tree={s sep=14pt}'))
    yaz(ad + '_dizi', ', '.join(dizi(kok, tur)), True)


def kontrol_tab(satirlar):
    """satirlar: [(ad, sol, sağ)]"""
    o = []
    for ad, s, r in satirlar:
        f = abs(s - r)
        o.append(f'{ad} & {s} & {r} & ' + (rf'\textbf{{{f}}} & \textbf{{denge bozuk}}' if f > 1 else f'{f} & denge var') + r'\\')
    return '\\begin{tabular}{l c c c l}\n\\toprule Düğüm & Sol & Sağ & Fark & Sonuç\\\\\\midrule\n' + '\n'.join(o) + '\n\\bottomrule\\end{tabular}'


def hepsi_tab(kok):
    """Yapraklar tek satırda, gerisi aşağıdan yukarı"""
    L = hepsi(kok)
    y = [d.t for d in L if not d.l and not d.r]
    s = [(', '.join(y), 0, 0)]
    return kontrol_tab(s + [(d.t, h(d.l), h(d.r)) for d in sorted((d for d in L if d.l or d.r), key=h)])


def yol_tab(b, q=None):
    """Değişen yerden yukarı, bozulan düğüme kadar"""
    q = q or (b['duz'][0] if b['duz'] else None)
    t = q['once'] if q else b['son']
    et = q['et'] if q else b['et']
    s = [(b['x'], 0, 0)] if b['is_'] == 'ekle' else []
    ad = {d.no: d.t for d in hepsi(t)}
    return kontrol_tab(s + [(ad[n], *v) for n, v in et.items()])


# ------------------------------------------------------------------ genel şekiller
def soyut(d, st=None):
    """d: iç içe demetler ('X', etiket, sol, sağ) ya da ('A', yükseklik, uzun?) ; None boş"""
    st = st or {}

    def f(n):
        if n is None:
            return '[,phantom]'
        if n[0] in 'XYZ':
            et = f',hy={{{n[1]}}}' if n[1] else ''
            return f'[{n[0]},{RENK[n[0]]}{et} ' + ' '.join(f(k) for k in n[2:]) + ']'
        ad, yk = n[0], n[1]
        uz = 'ucgenb' if '+' in yk else 'ucgen'
        ek_ = ',edge={dashed,thick,draw=vurgu}' if len(n) > 2 else ''
        m = {'B1': 'B$_1$', 'B2': 'B$_2$'}.get(ad, ad)
        return f'[{m},{uz}={{{yk}}},{RENK[ad]}{ek_}]'

    return rf'\begin{{forest}} ag {f(d)} \end{{forest}}'


def genel():
    # ip gibi ağaç ve aynı sayılarla AVL (video 13, 11:38)
    V = '3 5 7 8 9 10'.split()
    ip = None
    for t in reversed(V):
        ip = D(t, None, ip)
    a = Avl(V)
    yaz('ip', izgara([(r'\textbf{Kural yok}', f'yükseklik {h(ip)}', cizim(ip)), (r'\textbf{AVL kuralıyla}', f'yükseklik {h(a.kok)}', cizim(a.kok))], 2, .85))
    assert str(a.kok) == '8(5(3,7),9(-,10))' and (h(ip), h(a.kok)) == (6, 3)
    # slayt 4: iki ağaç
    a1, a2 = agac('5(2(1,4(3,-)),8(7,-))'), agac('7(2(1,4(3,5)),8)')
    E = lambda t: {d.no: (h(d.l), h(d.r)) for d in hepsi(t) if d.l or d.r}
    ihlal = {d.no: RENK['X'] for d in hepsi(a2) if abs(h(d.l) - h(d.r)) > 1}
    assert dengeli(a1) and [d.t for d in hepsi(a2) if d.no in ihlal] == ['7']
    yaz('iki', izgara([(r'\textbf{1. ağaç}', 'AVL ağacıdır', cizim(a1, None, E(a1))), (r'\textbf{2. ağaç}', "AVL değildir, 7'de fark 2", cizim(a2, ihlal, E(a2)))], 2, 1))
    yaz('iki_tab1', hepsi_tab(a1))
    yaz('iki_tab2', hepsi_tab(a2))
    H = lambda t: {d.no: f'adim={h(d)}' for d in hepsi(t)}
    yaz('yuk', cizim(a1, H(a1), None, 'ag, for tree={s sep=14pt}'), True)
    yaz('yuk_soyut', r'\begin{forest} ag [D,hy={$h+1$} [,ucgenb={h}] [,ucgen={h-1}]] \end{forest}', True)
    # 2. ağaç 7'den değil 2'den tutulursa (parmak benzetmesi): sağa tek dönüşün kendisi
    # dört problemin deseni
    P = {'ss': ('X', '', ('Y', '', ('A', 'uzun+'), None), None)}
    ok = lambda y: f'edge={{very thick,draw=vurgu}}'
    des = {'ss': f"[X,{RENK['X']} [Y,{RENK['Y']},{ok(0)} [A,{RENK['A']},{ok(0)}] [,phantom]] [,phantom]]", 'gg': f"[X,{RENK['X']} [,phantom] [Y,{RENK['Y']},{ok(0)} [,phantom] [C,{RENK['C']},{ok(0)}]]]",
           'sg': f"[X,{RENK['X']} [Y,{RENK['Y']},{ok(0)} [,phantom] [Z,{RENK['Z']},{ok(0)}]] [,phantom]]", 'gs': f"[X,{RENK['X']} [,phantom] [Y,{RENK['Y']},{ok(0)} [Z,{RENK['Z']},{ok(0)}] [,phantom]]]"}
    bas = {'ss': ('sol-sol', 'X sağa'), 'gg': ('sağ-sağ', 'X sola'), 'sg': ('sol-sağ', 'Y sola, X sağa'), 'gs': ('sağ-sol', 'Y sağa, X sola')}
    yaz('desen', izgara([(rf'\textbf{{{bas[k][0]}}}', bas[k][1], rf'\begin{{forest}} ag {des[k]} \end{{forest}}') for k in ('ss', 'gg', 'sg', 'gs')], 2, 1))
    # soyut dönüşler (slayt 6, 10, 11, 13, 14)
    n = lambda *k: tuple(k)
    A, B, C = n('A', 'h+1'), n('B', 'h'), n('C', 'h')
    ara = lambda ic: rf'\begin{{forest}} ag {ic} \end{{forest}}'
    u = lambda ad, yk, ek_='': f"[{ {'B1': 'B$_1$', 'B2': 'B$_2$'}.get(ad, ad) },{'ucgenb' if '+' in yk else 'ucgen'}={{{yk}}},{RENK[ad]}{ek_}]"
    ask = ',edge={dashed,very thick,draw=vurgu}'
    yaz('soyut_ss', izgara([
        (r'\textbf{Önce}', "X'te fark 2", soyut(('X', '$h+3$', ('Y', '$h+2$', A, B), C))),
        (r'\textbf{Dönerken}', "Y'nin üç çocuğu var, B ortada", ara(f"[Y,{RENK['Y']} {u('A', 'h+1')} {u('B', 'h', ask)} [X,{RENK['X']} [,phantom] {u('C', 'h')}]]")),
        (r'\textbf{Sonra}', "B, X'in soluna geçti", soyut(('Y', '$h+2$', A, ('X', '$h+1$', B, C))))], 3, .95))
    A, B, C = n('A', 'h'), n('B', 'h'), n('C', 'h+1')
    yaz('soyut_gg', izgara([
        (r'\textbf{Önce}', "X'te fark 2", soyut(('X', '$h+3$', A, ('Y', '$h+2$', B, C)))),
        (r'\textbf{Dönerken}', "Y'nin üç çocuğu var, B ortada", ara(f"[Y,{RENK['Y']} [X,{RENK['X']} {u('A', 'h')} [,phantom]] {u('B', 'h', ask)} {u('C', 'h+1')}]")),
        (r'\textbf{Sonra}', "B, X'in sağına geçti", soyut(('Y', '$h+2$', ('X', '$h+1$', A, B), C)))], 3, .95))
    A, B1, B2, C = [n(k, 'h') for k in ('A', 'B1', 'B2', 'C')]
    yaz('soyut_sg', izgara([
        (r'\textbf{Önce}', "X'te fark 2", soyut(('X', '$h+3$', ('Y', '$h+2$', A, ('Z', '$h+1$', B1, B2)), C))),
        (r'\textbf{1. dönüş}', "Y'den sola", soyut(('X', '', ('Z', '', ('Y', '', A, B1), B2), C))),
        (r'\textbf{2. dönüş}', "X'ten sağa", soyut(('Z', '$h+2$', ('Y', '$h+1$', A, B1), ('X', '$h+1$', B2, C))))], 3, .95))
    yaz('soyut_gs', izgara([
        (r'\textbf{Önce}', "X'te fark 2", soyut(('X', '$h+3$', A, ('Y', '$h+2$', ('Z', '$h+1$', B1, B2), C)))),
        (r'\textbf{1. dönüş}', "Y'den sağa", soyut(('X', '', A, ('Z', '', B1, ('Y', '', B2, C))))),
        (r'\textbf{2. dönüş}', "X'ten sola", soyut(('Z', '$h+2$', ('X', '$h+1$', A, B1), ('Y', '$h+1$', B2, C))))], 3, .95))
    # zigzagda tek dönüş işe yaramaz
    a = agac('5(3(1,4(3.5,-)),8)')
    kot = sagaD(kopya(a))
    k5 = {d.no: (h(d.l), h(d.r)) for d in hepsi(kot) if d.t in ('3', '5')}
    assert not dengeli(kot) and str(kot) == '3(1,5(4(3.5,-),8))'
    rl = roller(a, 'sol-sağ')
    q = dict(rol={k: v.no if v else None for k, v in rl.items()}, once=a)
    yaz('yanlis', izgara([(r'\textbf{Önce}', "5'te $3|1$", cizim(a, rol_stil(a, q), {a.no: (3, 1)})), (r'\textbf{5\textquotesingle ten yalnız sağa}'.replace(r'\textquotesingle ', "'"), "3'te $1|3$, hâlâ bozuk", cizim(kot, rol_stil(kot, q), k5))], 2, .9))
    # slayt 5: en az düğüm sayısı
    N = [0, 1]
    while len(N) < 11:
        N.append(N[-1] + N[-2] + 1)
    for i in range(1, 11):
        assert N[i] >= 2 ** (i / 2) - 1e-9 or i == 1
    yaz('nh', '\\begin{tabular}{l' + ' r' * 8 + '}\n\\toprule Yükseklik $h$ & ' + ' & '.join(map(str, range(1, 9))) + '\\\\\\midrule\nEn az düğüm $N_h$ & ' + ' & '.join(map(str, N[1:9]))
        + '\\\\\nEn çok düğüm & ' + ' & '.join(str(2 ** i - 1) for i in range(1, 9)) + '\\\\\\bottomrule\\end{tabular}')


# ------------------------------------------------------------------ slayt örnekleri
def slaytlar():
    bas = '5(3(1,4),8)'
    a = Avl(kok=agac(bas))
    yaz('s08_once', cizim(a.kok, None, {d.no: (h(d.l), h(d.r)) for d in hepsi(a.kok) if d.l or d.r}), True)
    b = a.ekle('0.8')
    assert str(a.kok) == '3(1(0.8,-),5(4,8))'
    yaz('s08', izgara(duz_kare(b, r'\textbf{0.8 eklendi}', yeri(b['yol'])), 2, .95))
    yaz('s08_tab', yol_tab(b))
    a = Avl(kok=agac(bas))
    b = a.ekle('3.5')
    assert str(a.kok) == '4(3(1,3.5),5(-,8))'
    yaz('s35', izgara(duz_kare(b, r'\textbf{3.5 eklendi}', yeri(b['yol'])), 3, .95))
    yaz('s35_tab', yol_tab(b))
    # genişletilmiş örnek, slayt 16-19; şekil numaraları slayttaki gibi
    S = {1: {1: 'Şekil 1'}, 2: {1: 'Şekil 2'}, 3: {1: 'Şekil 3', 2: 'Şekil 4'}, 4: {1: 'Şekil 5'}, 5: {1: 'Şekil 6', 2: 'Şekil 7'}, 6: {1: 'Şekil 8', 2: 'Şekil 9'},
         7: {1: 'Şekil 10', 2: 'Şekil 11'}, 8: {1: 'Şekil 12'}, 9: {1: 'Şekil 13', 3: 'Şekil 14'}, 10: {1: 'Şekil 15', 3: 'Şekil 16'}}
    a, hep = coz('gen', '3 2 1 4 5 6 7 16 15 14'.split(), sekil=S, grup=False)
    beklenen = ['3', '3(2,-)', '2(1,3)', '2(1,3(-,4))', '2(1,4(3,5))', '4(2(1,3),5(-,6))', '4(2(1,3),6(5,7))', '4(2(1,3),6(5,7(-,16)))', '4(2(1,3),6(5,15(7,16)))', '4(2(1,3),7(6(5,-),15(14,16)))']
    assert [str(b['son']) for b in hep] == beklenen                   # slayt 16-19
    kt = [b['kare_tex'] for b in hep]
    yaz('gen_1', izgara(kt[0] + kt[1], 2, .9))
    yaz('gen_3', izgara(kt[2], 2, .9))
    yaz('gen_5', izgara(kt[3] + kt[4], 3, .9))
    yaz('gen_6', izgara(kt[5], 2, .9))
    yaz('gen_7', izgara(kt[6], 2, .9))
    yaz('gen_16', izgara(kt[7] , 1, .9))
    yaz('gen_15', izgara(kt[8], 3, .9))
    yaz('gen_14', izgara(kt[9], 3, .9))
    yaz('gen_tab14', yol_tab(hep[9]))
    b = sil_coz('gen_sil', a, None, 2, .85)
    assert str(a.kok) == '5(2(1,3),7(6,15(14,16)))' and not b['duz']
    # silme, 8-avl-tree2 slayt 1: tek dönüş
    a = Avl(kok=agac('9(5(3(1,4),8),12(11,-))'))
    sil_coz('sil1', a, '12', 3, .95)
    assert str(a.kok) == '5(3(1,4),9(8,11))'
    # slayt 2: eşitlik, çift dönüş
    bas2 = '9(5(3(1,-),8(6,-)),12(11,-))'
    a = Avl(kok=agac(bas2))
    b = sil_coz('sil2', a, '12', 2, .95)
    assert str(a.kok) == '8(5(3(1,-),6),9(-,11))' and b['duz'][0]['esit'] and not b['duz'][0]['kisa']
    # aynı durumda tek dönüş (slayt 22'nin önerisi)
    t = agac('9(5(3(1,-),8(6,-)),11)')
    tek = sagaD(kopya(t))
    assert dengeli(tek) and str(tek) == '5(3(1,-),9(8(6,-),11))'
    q = b['duz'][0]
    et = lambda k: {d.no: (h(d.l), h(d.r)) for d in hepsi(k) if d.l or d.r}
    yaz('esit', izgara([(r'\textbf{Hoca: çift dönüş}', '8 kök olur', cizim(a.kok, None, et(a.kok))), (r'\textbf{İlk slayt s. 22: tek dönüş}', '5 kök olur', cizim(tek, None, et(tek)))], 2, .95))
    # eşitlikte çift dönüşün dengeyi kuramadığı ağaç
    t = agac('9(5(3(1,-),7(-,8)),11)')
    kot = kopya(t)
    kot.l = solaD(kot.l)
    kot = sagaD(kot)
    assert not dengeli(kot)
    a = Avl(kok=agac('9(5(3(1,-),7(-,8)),12(11,-))'))
    b = a.sil('12')
    assert b['duz'][0]['kisa'] and str(a.kok) == '5(3(1,-),9(7(-,8),11))'
    rn = lambda k: rol_stil(k, dict(rol={r: v.no if v else None for r, v in roller(t, 'sol-sağ').items()}, once=t))
    yaz('esit_kisa', izgara([(r'\textbf{Eşitlik}', "9'da $3|1$", cizim(t, rn(t), {t.no: (3, 1)})), (r'\textbf{Çift dönüş}', "5'te $2|0$, hâlâ bozuk", cizim(kot, rn(kot), et(kot))),
                             (r'\textbf{Tek dönüş}', "9'dan sağa, denge var", cizim(b['son'], None, et(b['son'])))], 3, .95))
    # slayt 3-5: iki düzeltme
    a = Avl(kok=agac('20(10(5,15(-,18)),35(25(-,30),40(38,45(-,50))))'))
    yaz('sil3_once', cizim(a.kok, {next(d.no for d in hepsi(a.kok) if d.t == '5'): SIL}, {d.no: (h(d.l), h(d.r)) for d in hepsi(a.kok) if d.l or d.r}))
    b = a.sil('5')
    assert str(b['duz'][0]['kare'][-1]) == '20(15(10,18),35(25(-,30),40(38,45(-,50))))'
    assert str(a.kok) == '35(20(15(10,18),25(-,30)),40(38,45(-,50)))' and len(b['duz']) == 2
    ks = duz_kare(b, r'\textbf{5 silindi}', '')
    yaz('sil3a', izgara(ks[:2], 2, .9))
    yaz('sil3b', izgara(ks[2:], 2, .9))
    yaz('sil3_tab', '\\begin{tabularx}{\\linewidth}{r l l l l X}\n\\toprule & Silinen & Durum & Bozulan & Problem & Dönüş\\\\\\midrule\n' + '\n'.join(s + r'\\' for s in tablo_satir(1, b)) + '\n\\bottomrule\\end{tabularx}')


def harfler():
    H = 'R W Ü T Q G X Ğ Ş Ç Ö M S'.split()
    a, hep = coz('harf', H, grup=False)
    kt = dict(zip(H, [b['kare_tex'] for b in hep]))
    assert str(a.kok) == 'R(Ğ(G(Ç,-),Ö(M,Q)),Ü(Ş(S,T),W(-,X)))'                  # tahtadaki son ağaç
    yaz('harf_1', izgara(kt['R'] + kt['W'], 2, .95))
    yaz('harf_2', izgara(kt['Ü'], 3, .95))
    yaz('harf_3', izgara(kt['T'] + kt['Q'], 2, .95))
    yaz('harf_4', izgara(kt['G'], 2, .95))
    yaz('harf_5', izgara(kt['X'], 1, .95))
    yaz('harf_6', izgara(kt['Ğ'], 3, .95))
    yaz('harf_7', izgara(kt['Ş'] + kt['Ç'] + kt['Ö'], 3, .95))
    yaz('harf_8', izgara(kt['M'], 2, .95))
    yaz('harf_9', izgara(kt['S'], 2, .95))
    yaz('harf_ic', ' '.join(dizi(a.kok, 'ic')), True)
    # numara kısayolu: R'nin solu "1"
    q = hep[-1]['duz'][0]
    sag = lambda t: kopya(t).r
    def kisa(t, et):
        r = kopya(t)
        s = rol_stil(t, q, hep[-1]['yeni'])
        ic = cizim(r.r, s, et)
        ic = re.sub(r'\\begin\{forest\} ag (.*) \\end\{forest\}', r'\1', ic)
        return rf'\begin{{forest}} ag [R [1,ucgenb={{3}}] {ic}] \end{{forest}}'
    yaz('harf_kisa', izgara([(r'\textbf{S eklendi}', "T'de $2|0$: sol-sol", kisa(q['once'], q['et'])), (r'\textbf{Tek dönüş}', "T'den sağa", kisa(q['kare'][-1], {}))], 2, .95))
    assert h(a.kok.l) == 3
    a, hep = coz('iki', 'KL KM KA RA RM KZ'.split(), 3, .95)
    assert str(hep[-1]['duz'][0]['kare'][0]) == 'KL(KA,KM(-,RA(KZ,RM)))' and str(a.kok) == 'KM(KL(KA,-),RA(KZ,RM))'
    L = 'KL LKM H MLK HB Z'.split()
    a, hep = coz('lkm', L, 3, .95)
    s = sorted(L, key=sira)
    assert [s.index(x) + 1 for x in L] == [3, 4, 1, 5, 2, 6]                      # hocanın verdiği numaralar
    assert [s.index(d.t) + 1 for d in hepsi(a.kok)] == [1, 2, 3, 4, 5, 6]


# ------------------------------------------------------------------ çıkmış sorular ve 02 ile karşılaştırma
fark = []


def eski(ad):
    p = HERE / f'{ad}.tex'
    m = re.findall(r'\\begin\{forest\}.*?\\end\{forest\}', p.read_text(encoding='utf-8'), re.S)
    return [forest_oku(re.sub(r'\\begin\{forest\} kag', r'\\begin{forest} ag', x)) for x in m]


def karsilastir(ad, benim):
    """benim: her işlemden sonraki ağaçlar. 02'deki şekillerde aynı sırayla geçmeli."""
    e, i = eski(ad), 0
    for t in benim:
        try:
            i = e.index(t, i)
        except ValueError:
            fark.append((ad, t))
            return
    print(f'  {ad}: 02 ile aynı ({len(benim)} ağaç)')


def dizi_soru(on, kel, eskiad=None, silme=2, gezme='sonra', k=.72):
    a, hep = coz(on, kel.split(), 3, k)
    son = [str(b['son']) for b in hep]
    if gezme:
        gez_yaz(on + '_' + gezme, a.kok, gezme)
    for i in range(1, silme + 1):
        b = sil_coz(f'{on}_sil{i}', a, None, 3, k + .06)
        son.append(str(b['son']))
        b['i'] = i
        hep.append(b)
    if eskiad:
        karsilastir(eskiad, son)
    return a, hep


def sinavlar():
    a, hep = dizi_soru('g20', 'OWS TER NİL ÖRA ÜTE QAE ŞLK IRY XHZ TEM', 'v2020_q2')
    assert str(hep[9]['son']) == 'ÖRA(NİL(IRY,OWS),TER(ŞLK(QAE,TEM),ÜTE(-,XHZ)))'   # öğrencinin el çözümü (avl/1 fotoğrafı)
    assert str(a.kok) == 'ŞLK(NİL(IRY,OWS),TER(TEM,ÜTE(-,XHZ)))'
    dizi_soru('v26', 'qura qurak öncü wak waaa üveyk xor peruk şal öbek', 'v2026_q4')
    dizi_soru('fin', 'wan kar nam hut ilk kör ırk üst que can', gezme=None)
    # öğrencilerin hatırladığı sırayla; kelimeler ve sıra kesin değil
    dizi_soru('but', 'qürk ünlem xor wan wana qork ötel özel pak şık qark', gezme=None)
    dizi_soru('f26', 'tür tüfek üveyk urfa xasa yaka van sel kete')
    # hocanın örnek soruları
    a = Avl(kok=agac('19(5(1(-,3),13(9(7,11),17(15,-))),31(25(21(-,23),27(-,29)),33(-,35)))'))
    yaz('o1_once', cizim(a.kok))
    T = [str(a.kok)]
    for ad, is_, x in (('o1a', 'ekle', '8'), ('o1b', 'ekle', '2')):
        b = a.ekle(x)
        yaz(ad, izgara(duz_kare(b, rf'\textbf{{{x} eklendi}}', yeri(b['yol'])), 2, .8))
        T.append(str(a.kok))
    sil_coz('o1c', a, '9', 2, .8)
    T.append(str(a.kok))
    karsilastir('ornek_s1', T)
    S2 = '15(5(3(2(1,-),4),10(8(6(-,7),9),12(11,14))),23(18(16(-,17),20(19,22(21,-))),28(26(24(-,25),27),33(30(29,32(31,-)),34(-,35)))))'
    a = Avl(kok=agac(S2))
    assert dengeli(a.kok)
    yaz('o2_once', cizim(a.kok))
    T = [str(a.kok)]
    b = sil_coz('o2a', a, '4', 1, .7)
    T.append(str(a.kok))
    a = Avl(kok=agac(S2))
    c = sil_coz('o2b', a, None, 1, .7)
    T.append(str(a.kok))
    a = Avl(kok=agac(S2))
    a.sil('4')
    a.silkok()
    sirali = str(a.kok)
    print('  Ö2 düzeltme sayıları:', len(b['duz']), len(c['duz']))
    karsilastir('ornek_s2', T)
    a, hep = coz('o4', '10 30 25 20 70 50 40 35 30 60 45'.split(), 3, .8)
    T = [str(b['son']) for b in hep]
    sil_coz('o4b', a, None, 3, .85)
    T.append(str(a.kok))
    sil_coz('o4c', a, '25', 3, .85)
    T.append(str(a.kok))
    karsilastir('ornek_avl', T)
    # öğrenci notlarındaki alıştırma (avl/2 fotoğrafı)
    a, hep = coz('al', 'can cin c ak an önder win wan xak tiner urfa'.split(), 3, .72)
    print('  alıştırma:', a.kok)
    for i in (1, 2):
        sil_coz(f'al_sil{i}', a, None, 3, .8)
    # 02'nin örnek kelimeli çözümleri ve eski bölümün slayt örneği (bölümde şekli yok, yalnız karşılaştırma)
    for ad, w, sil in (('v2025_q4', 'ARI DAL KAR PİR XOR GÜL YOL ZİL NAR JET', 2),
                       ('vbil_q2', 'VAKA VANA VANE VONA VAN VON VONG VAND VANI VONB', 2),
                       ('k_avl', '3 2 1 4 5 6 7 16 15 14', 1)):
        a, T = Avl(), []
        for x in w.split():
            T.append(str(a.ekle(x)['son']))
        for i in range(sil):
            T.append(str(a.silkok()['son']))
        karsilastir(ad, T)


# ------------------------------------------------------------------ kod satırlarının sayımı (bölümdeki satır numaralarıyla)
def say_rot(x, yon, c):
    for i in range(1, 7):
        c['r', i] += 1
    return sagaD(x) if yon == 'sağa' else solaD(x)


def say_balance(t, c):
    c['b', 1] += 1
    c['b', 2] += 1
    f = h(t.l) - h(t.r)
    c['b', 3] += 1
    if f == 2:
        c['b', 4] += 1
        if h(t.l.l) > h(t.l.r):
            c['b', 5] += 1
            t = say_rot(t, 'sağa', c)
        else:
            c['b', 7] += 1
            t.l = say_rot(t.l, 'sola', c)
            c['b', 8] += 1
            t = say_rot(t, 'sağa', c)
    else:
        c['b', 9] += 1
        if f == -2:
            c['b', 10] += 1
            if h(t.r.r) > h(t.r.l):
                c['b', 11] += 1
                t = say_rot(t, 'sola', c)
            else:
                c['b', 13] += 1
                t.r = say_rot(t.r, 'sağa', c)
                c['b', 14] += 1
                t = say_rot(t, 'sola', c)
    c['b', 15] += 1
    return t


def tam_balance(t):
    """4. ve 10. satırın her ağaçta doğru hali: eşitlikte çift dönüş, kuramayacaksa tek dönüş"""
    f = h(t.l) - h(t.r)
    if f == 2:
        if h(t.l.l) > h(t.l.r) or h(t.l.r.l) < h(t.l.l) - 1:
            return sagaD(t)
        t.l = solaD(t.l)
        return sagaD(t)
    if f == -2:
        if h(t.r.r) > h(t.r.l) or h(t.r.l.r) < h(t.r.r) - 1:
            return solaD(t)
        t.r = sagaD(t.r)
        return solaD(t)
    return t


def tam_sil(x, t):
    if sira(x) < sira(t.t):
        t.l = tam_sil(x, t.l)
    elif sira(x) > sira(t.t):
        t.r = tam_sil(x, t.r)
    elif not t.l or not t.r:
        return t.l or t.r
    else:
        m = t.r
        while m.l:
            m = m.l
        t.t = m.t
        t.r = tam_sil(m.t, t.r)
    return tam_balance(t)


def say_insert(x, t, c):
    c['i', 1] += 1
    if t is None:
        c['i', 2] += 1
        return D(x)
    c['i', 3] += 1
    if sira(x) < sira(t.t):
        c['i', 4] += 1
        t.l = say_insert(x, t.l, c)
    else:
        c['i', 6] += 1
        t.r = say_insert(x, t.r, c)
    c['i', 7] += 1
    return say_balance(t, c)


def say_remove(x, t, c):
    c['s', 1] += 1
    if t is None:
        c['s', 2] += 1
        return None
    c['s', 3] += 1
    if sira(x) < sira(t.t):
        c['s', 4] += 1
        t.l = say_remove(x, t.l, c)
    else:
        c['s', 5] += 1
        if sira(x) > sira(t.t):
            c['s', 6] += 1
            t.r = say_remove(x, t.r, c)
        else:
            c['s', 7] += 2                             # && iki işlem
            if t.l is None and t.r is None:
                c['s', 8] += 1
                c['s', 9] += 1
                return None
            c['s', 10] += 1
            if t.l is None:
                for i in (11, 12, 13):
                    c['s', i] += 1
                return t.r
            c['s', 14] += 1
            if t.r is None:
                for i in (15, 16, 17):
                    c['s', i] += 1
                return t.l
            c['s', 19] += 1
            m = t.r
            while m.l:
                c['m', 0] += 3
                m = m.l
            c['m', 0] += 3
            c['s', 20] += 1
            t.t = m.t
            c['s', 21] += 1
            t.r = say_remove(m.t, t.r, c)
    c['s', 22] += 1
    return say_balance(t, c)


def tam(n, bas=0):
    """n düzeyli dolu ağaç, aralıklı sayılar"""
    if n == 0:
        return None
    k = 2 ** (n - 1)
    return D(2 * (bas + k), tam(n - 1, bas), tam(n - 1, bas + k))


def sayim():
    top = lambda c, *g: sum(v for (a, _), v in c.items() if a in g)
    # ekleme: k düğümlük yol, dönüş yok -> 9k+2 ; bir sağ-sol düzeltmesi -> 9k+17
    for k in range(1, 8):
        c = Counter()
        say_insert('9999', tam(k), c)
        assert sum(c.values()) == 9 * k + 2, (k, c)
        assert (c['i', 1], c['i', 2], c['i', 3], c['i', 4] + c['i', 6], c['i', 7], top(c, 'b')) == (k + 1, 1, k, k, k, 5 * k)
    import random
    random.seed(7)
    enb, enk, ek2 = {}, {}, set()
    for _ in range(2500):
        a = Avl(random.sample(range(1, 400), random.randint(2, 40)))
        var = {d.t for d in hepsi(a.kok)}
        x = str(random.choice([z for z in range(1, 400) if str(z) not in var]))
        k = kopya(a.kok)
        H = h(k)
        _, yol = Avl(kok=k)._in(x, k)
        c = Counter()
        t = say_insert(x, kopya(k), c)
        b = a.ekle(x)
        assert str(t) == str(a.kok) and len(b['duz']) <= 1 and not any(q['esit'] for q in b['duz'])   # eklemede en çok bir düzeltme, eşitlik yok
        p = len(yol)
        assert H / 2 <= p <= H
        e = sum(c.values()) - (9 * p + 2)
        ek2.add(e)
        # silme: yalın kod (>=) ile kural aynı ağacı verir, eşitlikte çift dönüş kuramıyorsa ayrılır
        v = random.choice([d.t for d in hepsi(a.kok)])
        c = Counter()
        t = say_remove(v, kopya(a.kok), c)
        tk = tam_sil(v, kopya(a.kok))
        b = a.sil(v)
        assert str(tk) == str(a.kok)                       # düzeltilmiş koşul her durumda kuralla aynı
        if any(q['kisa'] for q in b['duz']):
            enk['kisa'] = enk.get('kisa', 0) + 1
            assert not dengeli(t) or str(t) != str(a.kok)
        else:
            assert str(t) == str(a.kok), (str(t), str(a.kok))
        enb[len(b['duz'])] = enb.get(len(b['duz']), 0) + 1
    print('  eklemede dönüşün getirdiği ek işlem:', sorted(ek2), '| silmede düzeltme sayısı dağılımı:', enb, '| eşitlikte çift dönüş kuramadı:', enk)
    assert ek2 == {0, 7, 8, 14, 15}
    # silme: dolu ağacın kökü, sağın en küçüğü k. düzeyde, dönüş yok
    f = []
    for k in range(2, 9):
        t, c = tam(k), Counter()
        r = say_remove(t.t, t, c)
        assert dengeli(r)
        satir = [c['s', 1], c['s', 3], c['s', 4], c['s', 5], c['s', 7], c['s', 8] + c['s', 9], c['s', 10] + c['s', 14], c['s', 19] + c['s', 20] + c['s', 21], c['m', 0], c['s', 22], top(c, 'b')]
        assert satir == [k, k, k - 2, 2, 4, 2, 2, 3, 3 * (k - 1), k - 1, 5 * (k - 1)], (k, satir)
        f.append(sum(c.values()))
    assert all(v == 12 * k + 2 for k, v in zip(range(2, 9), f)), f
    T = lambda sat, bas, top_: ('\\begin{tabular}{c l' + ' r' * len(bas) + '}\n\\toprule Satır & İşlem & ' + ' & '.join(bas) + '\\\\\\midrule\n' + '\n'.join(' & '.join(s) + r'\\' for s in sat)
                                + '\\midrule\n & \\textbf{Toplam} & ' + ' & '.join(top_) + '\\\\\\bottomrule\n\\end{tabular}')
    yaz('say_ekle', T([('1', 't boş mu?', '$k+1$', '$k+1$'), ('2', 'yeni düğüm, return', '1', '1'), ('3', 'x küçük mü?', '$k$', '$k$'), ('4 veya 6', 'çağrı, bağla', '$k$', '$k$'), ('7', 'balance çağrısı', '$k$', '$k$'),
                       ('', 'balance içi: her düğümde 5', '$5k$', '$5k$'), ('', 'bir düzeltme: en çok 15 işlem', '$0$', '$15$')], ['Dönüş yok', 'Çift dönüş'], ['$9k+2$', '$9k+17$']))
    yaz('say_sil', T([('1', 't boş mu?', '$k$'), ('3', 'x küçük mü?', '$k$'), ('4', 'sola çağrı, bağla', '$k-2$'), ('5', 'x büyük mü?', '2'), ('7', 'yaprak mı? (iki koşul)', '4'), ('8, 9', 'yaprağı sil, NULL döndür', '2'),
                      ('10, 14', 'tek çocuk mu?', '2'), ('19, 20, 21', 'en küçüğü bul, yaz, sil', '3'), ('', 'findMin içi: düğüm başına 3', '$3(k-1)$'), ('22', 'balance çağrısı', '$k-1$'),
                      ('', 'balance içi: düğüm başına 5', '$5(k-1)$')], ['Kaç kez?'], ['$12k+2$']))


def json_yaz(dosya):
    V = []

    def avl(veri):
        """veri: 'a,b,c' ya da 'kur:<ağaç>' ; ardından ;ekle: ;sil: ;silkok ;once ;ic ;sonra"""
        a, pr = Avl(), veri.split(';')
        for p in pr:
            ad, _, v = p.partition(':')
            if ad == 'agac':
                a.kok = agac(v)
                a.olay.append(['kur', str(a.kok)])
            elif ad == 'silkok':
                a.silkok()
            elif ad == 'sil':
                for x in buyut(v).split(','):
                    a.sil(x)
            elif ad in SIRA:
                a.olay += [['gez', d.t, x, ' '.join(c.t for c in o)] for d, _, x, o in gez(a.kok, ad)[0]]
            else:
                for x in buyut(v if ad == 'ekle' else p).split(','):
                    a.ekle(x)
        V.append(dict(tur='avl', veri=veri, adim=a.olay))

    b = (HERE.parent / 'konu' / '07_avl.tex').read_text(encoding='utf-8')
    for v in re.findall(r'\\viz\{avl\}\{([^}]*)\}', b):
        avl(v)
    import random
    random.seed(77)
    for n in range(80):
        L = [str(random.randint(1, 60)) for _ in range(random.randint(2, 18))] if n % 2 else [''.join(random.choice(ALFABE) for _ in range(random.randint(1, 3))) for _ in range(random.randint(2, 14))]
        avl(','.join(L) + ';sil:' + ','.join(random.sample(L, min(len(L) - 1, 5))) + ';silkok;sonra')
    avl('agac:9(5(3(1,-),7(-,8)),12(11,-));sil:12')
    Path(dosya).write_text(json.dumps(V, ensure_ascii=False), encoding='utf-8')
    print(len(V), 'örnek yazıldı')


if __name__ == '__main__':
    if '--json' in sys.argv:
        json_yaz(sys.argv[sys.argv.index('--json') + 1])
    else:
        genel()
        slaytlar()
        harfler()
        sinavlar()
        sayim()
        print(len(yazilan), 'dosya yazıldı')
        print('02 ile fark:', fark or 'yok')
