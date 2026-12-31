#!/usr/bin/env python3
"""Bölüm 4 (listeler) şekillerini, izleme ve işlem sayımı tablolarını kodu çalıştırarak üretir.

Kullanım: python3 frag/uret_liste.py            -> frag/d04_*.tex dosyalarını yazar
          python3 frag/uret_liste.py --json F   -> animasyonla karşılaştırma için her satırın durumunu F'ye yazar
Tek döngülü olmayan akış diyagramları (d04_akis_{ekle,bul,sil,yaz,yikici}.tex) elle yazılmıştır.

Kod slayt 3-list_tr.pdf'teki koddur. InsertNode'un satır numaraları hocanın derste yazdığı numaralardır
(video 9, 45:28-46:00); diğer fonksiyonlar aynı usulle numaralanmıştır.
Adresler hocanın gösterimi: i'nci düğümün adresi Ai, yeni düğümün adresi Y.

İşlem sayımı (hocanın kuralı): her deyim 1, her koşul 1, && ile bağlı iki kriter 2 işlem (video 5, 33:49).
ds.js içindeki liste animasyonu aynı kuralı uygular; biri değişirse öteki de değişmeli.
"""
import json
import random
import sys
from collections import Counter
from copy import deepcopy
from pathlib import Path

HERE = Path(__file__).resolve().parent
yazilan = []


def yaz(ad, metin, satir_ici=False):
    (HERE / f'd04_{ad}.tex').write_text(metin.strip() + ('%\n' if satir_ici else '\n'), encoding='utf-8')
    yazilan.append(ad)


# ================================================================== 1. Bellek modeli
BOS = '?'      # new Node'dan sonra next'e henüz bir şey yazılmadı


class Liste:
    """head + düğümler. Her çalışan satır self.iz'e (satır, işlem, durum) olarak yazılır."""

    def __init__(self, veri=()):
        self.yig = {}
        self.sira = []
        for i, v in enumerate(veri, 1):
            self.yig[f'A{i}'] = [v, f'A{i + 1}' if i < len(veri) else None]
            self.sira.append(f'A{i}')
        self.head = self.sira[0] if veri else None
        self.temizle()

    def temizle(self):
        """Bir fonksiyon başlarken yerel değişkenler ve iz sıfırlanır, adresler sıraya göre yeniden adlandırılır."""
        ad = self.zincir()
        yeni = {a: f'A{i}' for i, a in enumerate(ad, 1)}
        yeni[None] = None
        self.yig = {yeni[a]: [self.yig[a][0], yeni[self.yig[a][1]]] for a in ad}
        self.head = yeni[self.head]
        self.sira = [yeni[a] for a in ad]
        self.v = {}
        self.yer = None        # yeni düğümün şekildeki yeri (kaçıncı kutunun altı)
        self.silinen = []
        self.iz = []
        self.top = 0
        self.ekran = []

    def zincir(self):
        s, a = [], self.head
        while a is not None and a in self.yig and a not in s:
            s.append(a)
            a = self.yig[a][1]
        return s

    def veriler(self):
        return [self.yig[a][0] for a in self.zincir()]

    def d(self, satir, islem=1):
        self.top += islem
        self.iz.append(dict(satir=satir, islem=islem, top=self.top, head=self.head, yig=deepcopy(self.yig),
                            v=dict(self.v), sira=list(self.sira), yer=self.yer, silinen=list(self.silinen),
                            ekran=list(self.ekran)))

    # ---------------------------------------------------------- slayttaki fonksiyonlar
    def InsertNode(self, index, x, ters=False):
        self.temizle()
        v, y = self.v, self.yig
        if index < 0:
            self.d(1, 2)
            return None
        self.d(1)
        v['ci'] = 1
        self.d(2)
        v['cn'] = self.head
        self.d(3)
        while True:
            self.d(4, 2)
            if not (v['cn'] is not None and index > v['ci']):
                break
            v['cn'] = y[v['cn']][1]
            self.d(5)
            v['ci'] += 1
            self.d(6)
        if index > 0 and v['cn'] is None:
            self.d(8, 3)
            return None
        self.d(8, 2)
        y['Y'] = [BOS, BOS]
        self.yer = index
        v['nw'] = 'Y'
        self.d(9)
        y['Y'][0] = x
        self.d(10)
        self.d(11)
        if index == 0:
            for s in ((13, 12) if ters else (12, 13)):
                if s == 12:
                    y['Y'][1] = self.head
                else:
                    self.head = 'Y'
                self.d(s)
        else:
            for s in ((17, 16) if ters else (16, 17)):
                if s == 16:
                    y['Y'][1] = y[v['cn']][1]
                else:
                    y[v['cn']][1] = 'Y'
                self.d(s)
        if not ters:
            self.sira.insert(index, 'Y')
            self.yer = None
        self.d(19)
        return 'Y'

    def FindNode(self, x):
        self.temizle()
        v, y = self.v, self.yig
        v['cn'] = self.head
        self.d(1)
        v['ci'] = 1
        self.d(2)
        while True:
            self.d(3, 2)
            if not (v['cn'] is not None and y[v['cn']][0] != x):
                break
            v['cn'] = y[v['cn']][1]
            self.d(4)
            v['ci'] += 1
            self.d(5)
        if v['cn'] is not None:
            self.d(7, 2)
            return v['ci']
        self.d(7)
        self.d(8)
        return 0

    def DeleteNode(self, x, ters=False):
        self.temizle()
        v, y = self.v, self.yig
        v['pn'] = None
        self.d(1)
        v['cn'] = self.head
        self.d(2)
        v['ci'] = 1
        self.d(3)
        while True:
            self.d(4, 2)
            if not (v['cn'] is not None and y[v['cn']][0] != x):
                break
            v['pn'] = v['cn']
            self.d(5)
            v['cn'] = y[v['cn']][1]
            self.d(6)
            v['ci'] += 1
            self.d(7)
        self.d(9)
        if v['cn'] is None:
            self.d(20)
            return 0
        self.d(10)
        c = v['cn']
        if v['pn'] is not None:
            y[v['pn']][1] = y[c][1]
            self.d(11)
            self._sil(c)
            self.d(12)
        else:
            self.head = y[c][1]
            self.d(15)
            self._sil(c)
            self.d(16)
        self.sira.remove(c)
        self.silinen.remove(c)
        del y[c]
        v.pop('cn'), v.pop('pn')
        self.d(18)
        return v['ci']

    def _sil(self, a):
        self.silinen.append(a)

    def DisplayList(self):
        self.temizle()
        v, y = self.v, self.yig
        v['num'] = 0
        self.d(1)
        v['cn'] = self.head
        self.d(2)
        while True:
            self.d(3)
            if v['cn'] is None:
                break
            self.ekran.append(y[v['cn']][0])
            self.d(4)
            v['cn'] = y[v['cn']][1]
            self.d(5)
            v['num'] += 1
            self.d(6)
        self.ekran.append(f"Number of nodes in the list: {v['num']}")
        self.d(8)
        return self.ekran

    def Yikici(self):
        self.temizle()
        v, y = self.v, self.yig
        v['cn'], v['nn'] = self.head, None
        self.d(1, 2)
        while True:
            self.d(2)
            if v['cn'] is None:
                break
            v['nn'] = y[v['cn']][1]
            self.d(3)
            self._sil(v['cn'])
            self.d(4)
            v['cn'] = v['nn']
            self.d(5)
        assert set(self.silinen) == set(y)
        self.iz_son = self.iz
        self.head, self.yig, self.sira = None, {}, []


# ================================================================== 2. Şekil çizici (TikZ)
HW, DW, PW, GAP, NW, H = 7.5, 7, 7, 4.5, 10.5, 6.4     # mm: head, veri, adres, aralık, NULL, yükseklik
ALT = -15
RENK = {'yeni': 'yesil!18', 'cn': 'yellow!45', 'pn': 'turuncu!22', 'nn': 'ana!18', 'kayip': 'vurgu!18', 'sil': 'gri!15'}


def f1(x):
    return f'{x:.1f}'.rstrip('0').rstrip('.')


def adr(a):
    return {None: r'\O', BOS: '?'}.get(a, a)


def sekil(d, baslik='', satir=None, onceki=None, kayip=False, sag='', ad=None, dizilis=None):
    """d: iz kaydı. onceki verilirse değişen işaretçi kırmızı, eski bağlantı kesik gri çizilir."""
    yig, sira, v = d['yig'], dizilis or d['sira'], d['v']
    ad = ad or {'cn': 'currNode', 'pn': 'prevNode', 'nn': 'nextNode', 'nw': 'newNode'}
    x0 = {0: 0.0}                                   # kutunun sol kenarı
    for i in range(1, len(sira) + 2):
        x0[i] = HW + GAP + (i - 1) * (DW + PW + GAP)
    son = len(sira) + 1
    konum = {a: i for i, a in enumerate(sira, 1)}
    o = [r'\begin{tikzpicture}[x=1mm,y=1mm,>={Stealth[length=2mm]},every node/.style={font=\footnotesize,inner sep=0pt}]']
    zincir, a = [], d['head']
    while a is not None and a in yig and a not in zincir:
        zincir.append(a)
        a = yig[a][1]

    def kutu(ad_, x, y, w, ic, dolgu, ek=''):
        renk = f',fill={dolgu}' if dolgu else ''
        o.append(f'\\node[draw,semithick,minimum width={w}mm,minimum height={H}mm{renk}{ek}] ({ad_}) at ({f1(x + w / 2)},{f1(y)}) {{{ic}}};')

    kutu('h', 0, 0, HW, f'\\ttfamily {adr(d["head"])}', 'acik')
    o.append(r'\node[above=1mm of h,font=\footnotesize\bfseries] {head};')
    yerler = {a: (x0[i], 0) for a, i in konum.items()}
    if d['yer'] is not None and 'Y' in yig:
        yerler['Y'] = ((7 if not sira else 14.5) if d['yer'] == 0 else x0[d['yer']] + DW + PW / 2 + 3, ALT)
    for a, (x, y) in yerler.items():
        veri, nx = yig[a]
        sil = a in d['silinen']
        yok = kayip and a not in zincir and a != 'Y'
        dolgu = ('sil' if sil else 'kayip' if yok else 'yeni' if a == 'Y' else 'cn' if v.get('cn') == a else
                 'pn' if v.get('pn') == a else 'nn' if v.get('nn') == a else None)
        dolgu = RENK.get(dolgu, 'white')
        ek = ',dashed,draw=gri,text=gri' if sil else ''
        kutu('d' + a, x, y, DW, '?' if veri == BOS else veri, dolgu, ek)
        kutu('p' + a, x + DW, y, PW, f'\\ttfamily {adr(nx)}', dolgu, ek)
        no = f'{zincir.index(a) + 1})\\,' if a in zincir else ''
        et = f'\\textcolor{{gri}}{{{no}}}\\textcolor{{ana}}{{\\ttfamily\\bfseries {a}}}'
        if yok:
            et = r'\textcolor{vurgu}{\bfseries kayıp}'
        if y == 0:
            o.append(f'\\node[above=1mm] at ({f1(x + (DW + PW) / 2)},{f1(H / 2)}) {{{et}}};')
        else:
            o.append(f'\\node[anchor=west] at ({f1(x + DW + PW + (5.5 if nx == "Y" else 1.5))},{f1(y - 1)}) {{{et}}};')
        if sil:
            o.append(f'\\draw[vurgu,thick] ({f1(x)},{f1(y - H / 2)})--({f1(x + DW + PW)},{f1(y + H / 2)}) ({f1(x)},{f1(y + H / 2)})--({f1(x + DW + PW)},{f1(y - H / 2)});')
    o.append(f'\\node[draw=gri,dashed,minimum width={NW}mm,minimum height={H}mm,font=\\footnotesize\\ttfamily] (N) at ({f1(x0[son] + NW / 2)},0) {{NULL}};')

    # işaretçi okları
    def sag_kenar(i):
        return HW if i == 0 else x0[i] + DW + PW

    def orta(i):
        return HW / 2 if i == 0 else x0[i] + DW + PW / 2

    def ok(kay, hed, stil):
        """kay: 0..n ya da 'Y'; hed: adres ya da None"""
        if kay == 'Y':
            x, _ = yerler['Y']
            if hed == 'Y':
                o.append(f'\\draw[->,{stil}] ({f1(x + DW + PW)},{ALT + 1.6})--++(4,0)|-({f1(x + DW + PW / 2)},{f1(ALT + H / 2 + 3)})--++(0,-3);')
            else:
                o.append(f'\\draw[->,{stil}] ({f1(x + DW + PW / 2)},{f1(ALT + H / 2)})--({f1(x + DW + PW / 2)},{f1(-H / 2)});')
            return
        if hed == 'Y' and 'Y' not in konum:
            x, _ = yerler['Y']
            o.append(f'\\draw[->,{stil}] ({f1(orta(kay))},{f1(-H / 2)})|-({f1(x)},{ALT});')
            return
        t = son if hed is None else konum[hed]
        if t == kay + 1:
            o.append(f'\\draw[->,{stil}] ({f1(sag_kenar(kay))},0)--({f1(x0[t])},0);')
        else:
            tx = x0[t] + (NW / 2 if t == son else DW / 2)
            o.append(f'\\draw[->,{stil}] ({f1(orta(kay))},{f1(-H / 2)})--++(0,-9.5)-|({f1(tx)},{f1(-H / 2)});')

    def eski_ok(kay, hed):
        if kay == 'Y' or hed == BOS:
            return
        t = son if hed is None else konum.get(hed)
        if t == kay + 1:
            a_, b_ = sag_kenar(kay), x0[t]
            o.append(f'\\draw[->,gri,dashed] ({f1(a_)},0)--({f1(b_)},0);')
            o.append(f'\\node[text=vurgu,font=\\bfseries\\small] at ({f1((a_ + b_) / 2 - .4)},0) {{$\\times$}};')

    eski = onceki or d
    isaret = [(0, d['head'], eski['head'])] + [(konum.get(a, 'Y'), yig[a][1], eski['yig'].get(a, [0, yig[a][1]])[1]) for a in yerler]
    for kay, simdi, once in isaret:
        a = None if kay == 0 else ('Y' if kay == 'Y' else sira[kay - 1])
        if a in d['silinen'] or simdi == BOS:
            continue
        if simdi != once:
            eski_ok(kay, once)
            ok(kay, simdi, 'vurgu,very thick')
        else:
            stil = 'semithick'
            if kayip and a and a not in zincir:
                stil = 'semithick,gri'
            ok(kay, simdi, stil)

    # değişken etiketleri
    alt = {}
    for k in ('pn', 'cn', 'nn', 'nw'):
        if k in v and v[k] is not None:
            alt.setdefault(v[k], []).append(ad[k])
        elif k == 'cn' and k in v:
            alt.setdefault(None, []).append(ad[k])
    for a, l in alt.items():
        if a is None:
            x = x0[son] + NW / 2          # NULL'u gösteren etiket kutunun üstünde durur
            o.append(f'\\draw[->,turuncu,thick] ({f1(x)},{f1(H / 2 + 3.4)})--({f1(x)},{f1(H / 2)});')
            o.append(f'\\node[text=turuncu,font=\\footnotesize\\ttfamily] at ({f1(x)},{f1(H / 2 + 4.8)}) {{{l[0]}}};')
            continue
        elif a in yerler:
            x, y = yerler[a]
            x += DW / 2
        else:
            continue
        for i, t in enumerate(l):
            renk = {ad['cn']: 'turuncu', ad['pn']: 'violet', ad['nn']: 'ana', ad['nw']: 'yesil'}[t]
            yy = y - H / 2 - 4.6 - 3.4 * i
            if i == 0:
                o.append(f'\\draw[->,{renk},thick] ({f1(x)},{f1(yy + 1.4)})--({f1(x)},{f1(y - H / 2)});')
            o.append(f'\\node[text={renk},font=\\footnotesize\\ttfamily] at ({f1(x)},{f1(yy)}) {{{t}}};')
    if baslik or satir:
        no = f'\\textbf{{\\textcolor{{ana}}{{{satir}}}}}\\enspace ' if satir else ''
        sg = f'\\quad\\textcolor{{gri}}{{{sag}}}' if sag else ''
        o.append(f'\\node[anchor=west] at (0,{f1(H / 2 + 9)}) {{{no}\\texttt{{{baslik}}}{sg}}};')
    o.append(r'\end{tikzpicture}')
    return '\n'.join(o)


def bul_iz(l, satir, kez=1):
    """iz içinde 'satir'ın kez'inci çalışmasının sırası"""
    n = 0
    for i, k in enumerate(l.iz):
        if k['satir'] == satir:
            n += 1
            if n == kez:
                return i
    raise KeyError(satir)


def adim(l, ad, satir, kez=1, baslik=None, no=None, **kw):
    i = bul_iz(l, satir, kez)
    onc = l.iz[i - 1] if i else None
    yaz(ad, sekil(l.iz[i], baslik or '', no or f'satır {satir}', onc, **kw))


def ci(l, satir, kez=1):
    return l.iz[bul_iz(l, satir, kez)]['v']['ci']


ASAMA = {5: 'currNode = currNode->next', 9: 'newNode = new Node', 10: 'newNode->data = x', 12: 'newNode->next = head',
         13: 'head = newNode', 16: 'newNode->next = currNode->next', 17: 'currNode->next = newNode'}

# ================================================================== 3. InsertNode
# 3a. ortaya: hocanın örneği InsertNode(3, 25) (video 9, 50:32); düğüm verileri silme örneğindeki 7, 4, 52, 5
L = Liste([7, 4, 52, 5])
assert L.InsertNode(3, 25) == 'Y' and L.veriler() == [7, 4, 52, 25, 5]
adim(L, 'orta_3', 3, baslik='currNode = head', no='satır 2--3', sag='currIndex = 1')
adim(L, 'orta_5a', 5, 1, ASAMA[5], no='satır 5--6', sag='currIndex = 2')
adim(L, 'orta_5b', 5, 2, ASAMA[5], no='satır 5--6', sag='currIndex = 3')
adim(L, 'orta_10', 10, baslik='newNode = new Node;\\ newNode->data = 25', no='satır 9--10')
adim(L, 'orta_16', 16, baslik=ASAMA[16])
adim(L, 'orta_17', 17, baslik=ASAMA[17])
adim(L, 'orta_son', 19, baslik='return newNode', sag='adres Y döner')


def ekle_tablo(l, index):
    r, tur = [], 0
    for i, k in enumerate(l.iz):
        if k['satir'] != 4:
            continue
        c, n = k['v']['cn'], k['v']['ci']
        t1, t2 = c is not None, index > n
        r.append(f"{'ilk değer' if tur == 0 else f'{tur}. tur sonu'} & {c or 'NULL'} & {n} & {'evet' if t1 else r'{}\vurg{hayır}'} & "
                 f"${index}>{n}$ {'evet' if t2 else r'{}\vurg{hayır}'} & {'döngüye gir' if t1 and t2 else 'çık'}\\\\")
        tur += 1
    return ('\\begin{tabular}{l c c c c l}\n\\toprule & currNode & currIndex & NULL değil mi? & index $>$ currIndex? & Sonuç\\\\\\midrule\n'
            + '\n'.join(r) + '\n\\bottomrule\\end{tabular}')


yaz('orta_iz', ekle_tablo(L, 3))

# 3b. slayttaki main'in eklemeleri: boş listeye 7, sona 5, başa 6
L = Liste()
yaz('bos_0', sekil(dict(satir=0, head=None, yig={}, v={}, sira=[], yer=None, silinen=[]), 'List list;', None, sag='yapıcı çalıştı'))
assert L.InsertNode(0, 7) and L.veriler() == [7]
adim(L, 'bos_10', 10, baslik='newNode = new Node;\\ newNode->data = 7', no='satır 9--10')
adim(L, 'bos_12', 12, baslik=ASAMA[12])
adim(L, 'bos_13', 13, baslik=ASAMA[13])
assert L.InsertNode(1, 5) and L.veriler() == [7, 5]
adim(L, 'sona_10', 10, baslik='newNode = new Node;\\ newNode->data = 5', no='satır 9--10', sag='currIndex = 1')
adim(L, 'sona_16', 16, baslik=ASAMA[16])
adim(L, 'sona_17', 17, baslik=ASAMA[17])
assert L.InsertNode(-1, 5) is None and L.veriler() == [7, 5]
assert L.InsertNode(0, 6) and L.veriler() == [6, 7, 5]
adim(L, 'basa_10', 10, baslik='newNode = new Node;\\ newNode->data = 6', no='satır 9--10')
adim(L, 'basa_12', 12, baslik=ASAMA[12])
adim(L, 'basa_13', 13, baslik=ASAMA[13])
adim(L, 'basa_son', 19, baslik='return newNode')
assert L.InsertNode(8, 4) is None and L.veriler() == [6, 7, 5]
yaz('hata_iz', ekle_tablo(L, 8))
adim(L, 'hata_8', 8, baslik='index > 0 \\&\\& currNode == NULL', sag='return NULL')

# 3c. sıra ters yazılırsa
T = Liste([7, 4, 52, 5])
T.InsertNode(3, 25, ters=True)
assert T.veriler() == [7, 4, 52, 25] and T.yig['Y'][1] == 'Y'
adim(T, 'ters_17', 17, baslik=ASAMA[17], no='önce', kayip=True)
adim(T, 'ters_16', 16, baslik=ASAMA[16], no='sonra', kayip=True)
T = Liste([7, 5])
T.InsertNode(0, 6, ters=True)
assert T.veriler() == [6] and T.yig['Y'][1] == 'Y'
adim(T, 'ters_13', 13, baslik=ASAMA[13], no='önce', kayip=True)
adim(T, 'ters_12', 12, baslik=ASAMA[12], no='sonra', kayip=True)

# ================================================================== 4. FindNode (video 9, 63:39: 5, 10, 52, 3)
L = Liste([5, 10, 52, 3])
assert L.FindNode(52) == 3
adim(L, 'bul_1', 2, baslik='currNode = head', no='satır 1--2', sag='currIndex = 1')
adim(L, 'bul_2', 4, 1, ASAMA[5], no='satır 4--5', sag='currIndex = 2')
adim(L, 'bul_3', 4, 2, ASAMA[5], no='satır 4--5', sag='currIndex = 3')


def bul_tablo(l, x, sil=False):
    r, tur = [], 0
    for k in l.iz:
        if k['satir'] != (4 if sil else 3):
            continue
        c, n, p = k['v']['cn'], k['v']['ci'], k['v'].get('pn')
        dt = k['yig'][c][0] if c else '--'
        son = 'çık: NULL' if c is None else (f'eşit, çık' if dt == x else f'${dt}\\ne {x}$, devam')
        r.append(f"{'ilk değer' if tur == 0 else f'{tur}. tur sonu'} & " + (f"{p or 'NULL'} & " if sil else '') +
                 f"{c or 'NULL'} & {n} & {dt} & {son}\\\\")
        tur += 1
    return (f"\\begin{{tabular}}{{l {'c ' if sil else ''}c c c l}}\n\\toprule & {'prevNode & ' if sil else ''}currNode & currIndex & data & Karar\\\\\\midrule\n"
            + '\n'.join(r) + '\n\\bottomrule\\end{tabular}')


yaz('bul_iz', bul_tablo(L, 52))
assert L.FindNode(8) == 0
yaz('bul_yok_iz', bul_tablo(L, 8))

# ================================================================== 5. DeleteNode (video 10, 04:05: 7, 4, 52, 5)
SB = {11: 'prevNode->next = currNode->next', 12: 'delete currNode', 15: 'head = currNode->next', 16: 'delete currNode'}
L = Liste([7, 4, 52, 5])
assert L.DeleteNode(52) == 3 and L.veriler() == [7, 4, 5]
adim(L, 'sil_3', 3, baslik='prevNode = NULL;\\ currNode = head', no='satır 1--3', sag='currIndex = 1')
adim(L, 'sil_5a', 5, 1, 'prevNode = currNode')
adim(L, 'sil_6a', 6, 1, ASAMA[5], no='satır 6--7', sag='currIndex = 2')
adim(L, 'sil_6b', 6, 2, 'prevNode = currNode;\\ currNode = currNode->next', no='satır 5--7', sag='currIndex = 3')
adim(L, 'sil_11', 11, baslik=SB[11])
adim(L, 'sil_12', 12, baslik=SB[12])
adim(L, 'sil_son', 18, baslik='return currIndex', sag='3 döner')
yaz('sil_iz', bul_tablo(L, 52, True))
L = Liste([7, 4, 52, 5])
assert L.DeleteNode(7) == 1 and L.veriler() == [4, 52, 5]
adim(L, 'silbas_3', 3, baslik='prevNode = NULL;\\ currNode = head', no='satır 1--3', sag='currIndex = 1')
adim(L, 'silbas_15', 15, baslik=SB[15])
adim(L, 'silbas_16', 16, baslik=SB[16])
L = Liste([7, 4, 52, 5])
assert L.DeleteNode(5) == 4 and L.veriler() == [7, 4, 52]
adim(L, 'silson_11', 11, baslik=SB[11])
adim(L, 'silson_12', 12, baslik=SB[12])
L = Liste([52])
assert L.DeleteNode(52) == 1 and L.veriler() == []
adim(L, 'siltek_3', 3, baslik='prevNode = NULL;\\ currNode = head', no='satır 1--3', sag='currIndex = 1')
adim(L, 'siltek_15', 15, baslik=SB[15])
adim(L, 'siltek_16', 16, baslik=SB[16])
L = Liste()
assert L.DeleteNode(52) == 0
adim(L, 'silbos', 3, baslik='currNode = head', no='satır 1--3', sag='return 0')

# bypass yapılmadan silinirse: prevNode hâlâ silinen düğümü gösterir
L = Liste([7, 4, 52, 5])
L.DeleteNode(52)
k = deepcopy(L.iz[bul_iz(L, 10)])
k['silinen'] = ['A3']
k['yig']['A3'][1] = BOS
gercek, k['head'] = k['head'], k['head']
o = sekil(k, 'delete currNode', 'önce', None)
yaz('silters', o.replace('\\end{tikzpicture}',
    '\\node[text=vurgu,anchor=west,font=\\footnotesize] at (0,-16) {A4 yalnız silinen düğümün next\'inde yazıyordu. 5 artık kayıp.};\n\\end{tikzpicture}'))

# ================================================================== 6. DisplayList ve yıkıcı
L = Liste(['D1', 'D2', 'D3'])
assert L.DisplayList() == ['D1', 'D2', 'D3', 'Number of nodes in the list: 3']
r = []
for i, k in enumerate(L.iz):
    if k['satir'] == 3:
        c = k['v']['cn']
        sonra = L.iz[i + 4]['v'] if c else k['v']
        r.append(f"{c or 'NULL'} & {'evet' if c else r'{}\vurg{hayır}'} & {k['yig'][c][0] if c else '--'} & {sonra['cn'] or 'NULL'} & {sonra['num']}\\\\" if c else
                 f"NULL & \\vurg{{hayır}}, çık & -- & -- & {k['v']['num']}\\\\")
yaz('yaz_iz', '\\begin{tabular}{c c c c c}\n\\toprule currNode & NULL değil mi? & Ekrana & Yeni currNode & num\\\\\\midrule\n'
    + '\n'.join(r) + '\n\\bottomrule\\end{tabular}')
L = Liste(['D1', 'D2', 'D3'])
L.Yikici()
adim(L, 'yik_3', 3, 1, 'nextNode = currNode->next')
adim(L, 'yik_4', 4, 1, 'delete currNode')
adim(L, 'yik_5', 5, 1, 'currNode = nextNode')
r = []
for t in range(1, 4):
    a, b, c = (L.iz[bul_iz(L, s, t)] for s in (3, 4, 5))
    r.append(f"{t} & {a['v']['cn']} & {a['v']['nn'] or 'NULL'} & {b['silinen'][-1]} & {c['v']['cn'] or 'NULL'}\\\\")
yaz('yik_iz', '\\begin{tabular}{c c c c c}\n\\toprule Tur & currNode & nextNode & Silinen & Yeni currNode\\\\\\midrule\n'
    + '\n'.join(r) + '\n\\bottomrule\\end{tabular}')

# ================================================================== 7. Slayttaki main (slayt 31) baştan sona
L = Liste()
cikti, r = [], []


def lst():
    return ', '.join(map(str, L.veriler())) or '(boş)'


r.append(f'\\texttt{{List list;}} & yapıcı: \\texttt{{head = NULL}} & {lst()}\\\\')
for i, x in ((0, 7), (1, 5), (-1, 5), (0, 6), (8, 4)):
    s = L.InsertNode(i, x)
    ac = ('boş listeye' if i == 0 and len(L.veriler()) == 1 else 'başa' if i == 0 else f'{i}. düğümden sonra, sona') if s else \
        ('\\vurg{eklenemez}, index $<0$' if i < 0 else f'\\vurg{{eklenemez}}, {i}. düğüm yok')
    r.append(f'\\texttt{{InsertNode({i}, {x}.0)}} & {ac} & {lst()}\\\\')
e = L.DisplayList()
cikti += e
r.append(f"\\texttt{{DisplayList()}} & ekrana 6, 7, 5 ve düğüm sayısı 3 & {lst()}\\\\")
for x in (5, 4.5):
    s = L.FindNode(x)
    m = f"{float(x)} {'found' if s > 0 else 'not found'}"
    cikti.append(m)
    r.append(f"\\texttt{{FindNode({float(x)})}} & {s} döner, ``{m}'' & {lst()}\\\\")
s = L.DeleteNode(7)
r.append(f'\\texttt{{DeleteNode(7.0)}} & {s} döner, 7 çıkar & {lst()}\\\\')
cikti += L.DisplayList()
r.append(f"\\texttt{{DisplayList()}} & ekrana 6, 5 ve düğüm sayısı 2 & {lst()}\\\\")
r.append('\\texttt{return 0;} & kapsam biter, yıkıcı çalışır & (boş)\\\\')
# slaytın "result" kutusu
assert [str(c) for c in cikti] == ['6', '7', '5', 'Number of nodes in the list: 3', '5.0 found', '4.5 not found', '6', '5',
                                   'Number of nodes in the list: 2'], cikti
yaz('main', '\\begin{tabularx}{\\linewidth}{l X l}\n\\toprule Satır & Ne olur? & Liste\\\\\\midrule\n' + '\n'.join(r) + '\n\\bottomrule\\end{tabularx}')
# slayt 9: 34, 12, 52, 16, 12
L = Liste([34, 12, 52, 16, 12])
assert L.FindNode(52) == 3
L.InsertNode(3, 'x')
assert L.veriler() == [34, 12, 52, 'x', 16, 12]
L.DeleteNode(52)
assert L.veriler() == [34, 12, 'x', 16, 12]
print('slayt 9 ve slayt 31 (main çıktısı): 0 fark')


# "Kendiniz deneyin" 1 ve 2
L = Liste()
r = []
for op, *ar in (('InsertNode', 0, 8), ('InsertNode', 0, 3), ('InsertNode', 2, 9), ('InsertNode', 1, 6), ('InsertNode', 5, 1), ('DeleteNode', 3)):
    s = getattr(L, op)(*ar)
    don = {'Y': 'yeni düğümün adresi', None: '\\vurg{NULL}'}.get(s, s)
    r.append(f"\\texttt{{{op}({', '.join(map(str, ar))})}} & {don} & {lst()}\\\\")
assert L.veriler() == [6, 8, 9]
yaz('dene1', '\\begin{tabular}{l l l}\n\\toprule İşlem & Döndürdüğü & Liste\\\\\\midrule\n' + '\n'.join(r) + '\n\\bottomrule\\end{tabular}')
T = Liste([7, 4, 52, 5])
T.InsertNode(4, 25, ters=True)
assert T.veriler() == [7, 4, 52, 5, 25] and T.yig['Y'][1] == 'Y'


# ================================================================== 8. İşlem sayımı: satır sayaçları ve T(n)
def say(l):
    c = Counter()
    for k in l.iz:
        c[k['satir']] += k['islem']
    return c


def ekle_T(n, i):
    l = Liste(range(n))
    l.InsertNode(i, -1)
    return l.top, say(l)


def sil_T(n, x):
    l = Liste(range(1, n + 1))
    l.DeleteNode(x)
    return l.top, say(l)


def bul_T(n, x):
    l = Liste(range(1, n + 1))
    l.FindNode(x)
    return l.top, say(l)


for n in range(0, 40):
    assert ekle_T(n, 0)[0] == 13 and ekle_T(n, -1)[0] == 2
    for i in range(1, n + 1):
        assert ekle_T(n, i)[0] == 4 * i + 9
        assert bul_T(n, i)[0] == 4 * i + 2
        assert sil_T(n, i)[0] == 5 * i + 5
    assert ekle_T(n, n + 3)[0] == 4 * n + 8          # yer yok: 2n+2 kontrol, 2n gövde, return NULL
    assert bul_T(n, 0)[0] == 4 * n + 6
    assert sil_T(n, 0)[0] == 5 * n + 7
    l = Liste(range(n))
    l.DisplayList()
    assert l.top == 4 * n + 4
    l = Liste(range(n))
    l.Yikici()
    assert sum(k['islem'] for k in l.iz_son) == 4 * n + 3
# && tek işlem sayılırsa (02'deki tablo): 3n+8 ve 11
for n in range(1, 20):
    assert ekle_T(n, n)[0] - n - 1 == 3 * n + 8 and ekle_T(n, 0)[0] - 2 == 11
print('T(n) formülleri 40 boyutta denendi: InsertNode 4n+9 / 13, FindNode 4n+6 / 6, DeleteNode 5n+7 / 10; 02 ile (&& = 1): 3n+8 / 11')

N = 9     # tablo hücreleri bu boyuttaki sayaçlarla denetlenir


def dogru(ifade, deger):
    s = ifade.replace('n', f'*{N}').replace('(*', '(').lstrip('*')
    s = ''.join(c for c in s)
    v = eval(ifade.replace('2n', f'2*{N}').replace('3n', f'3*{N}').replace('n', str(N)).replace(f'2({N}', f'2*({N}').replace(f'3({N}', f'3*({N}'))
    assert v == deger, (ifade, v, deger)
    return f'${ifade}$'


def sayim_tablo(ad, satirlar, kotu, iyi, bkotu, biyi, Tk, Ti):
    r = []
    for no, kod, ek, ei in satirlar:
        ns = [int(q) for q in no.split('--')] if '--' in no else [int(q) for q in no.split(',')]
        ns = range(ns[0], ns[1] + 1) if '--' in no else ns
        r.append(f"{no} & \\texttt{{{kod}}} & {dogru(ek, sum(kotu[q] for q in ns))} & {dogru(ei, sum(iyi[q] for q in ns))}\\\\")
    assert sum(kotu.values()) == eval(Tk.replace('n', f'*{N}')) and sum(iyi.values()) == Ti
    yaz(ad, '\\begin{tabular}{l l c c}\n\\toprule Satır & Kod & ' + bkotu + ' & ' + biyi + '\\\\\\midrule\n' + '\n'.join(r)
        + f'\n\\midrule & \\textbf{{Toplam}} & $\\mathbf{{{Tk}}}$ & $\\mathbf{{{Ti}}}$\\\\\\bottomrule\\end{{tabular}}')


sayim_tablo('ekle_say', [
    ('1', 'if (index < 0)', '1', '1'), ('2,3', 'currIndex = 1;\\ currNode = head', '2', '2'),
    ('4', 'while (... \\&\\& ...)', '2n', '2'), ('5,6', 'döngünün gövdesi', '2(n-1)', '0'),
    ('8', 'if (... \\&\\& ...)', '2', '2'), ('9,10', 'new Node;\\ data = x', '2', '2'), ('11', 'if (index == 0)', '1', '1'),
    ('12--17', 'iki bağlantı', '2', '2'), ('19', 'return newNode', '1', '1')],
    ekle_T(N, N)[1], ekle_T(N, 0)[1], 'En kötü (sona)', 'En iyi (başa)', '4n+9', 13)
sayim_tablo('bul_say', [
    ('1,2', 'currNode = head;\\ currIndex = 1', '2', '2'), ('3', 'while (... \\&\\& ...)', '2(n+1)', '2'),
    ('4,5', 'döngünün gövdesi', '2n', '0'), ('7,8', 'if ve return', '2', '2')],
    bul_T(N, 0)[1], bul_T(N, 1)[1], 'En kötü (yok)', 'En iyi (ilk düğüm)', '4n+6', 6)
sayim_tablo('sil_say', [
    ('1--3', 'ilk değerler', '3', '3'), ('4', 'while (... \\&\\& ...)', '2(n+1)', '2'), ('5--7', 'döngünün gövdesi', '3n', '0'),
    ('9', 'if (currNode)', '1', '1'), ('10', 'if (prevNode)', '0', '1'), ('11--16', 'bağla ve sil', '0', '2'),
    ('18,20', 'return', '1', '1')],
    sil_T(N, 0)[1], sil_T(N, 1)[1], 'En kötü (yok)', 'En iyi (ilk düğüm)', '5n+7', 10)


# ================================================================== 9. Sabit şekiller
def tikz(govde, ek=''):
    return ('\\begin{tikzpicture}[x=1mm,y=1mm,>={Stealth[length=2mm]},every node/.style={font=\\footnotesize,inner sep=0pt}' + ek + ']\n'
            + '\n'.join(govde) + '\n\\end{tikzpicture}')


def dizi(govde, x, y, veri, w=9, dolgu=None, idx=True):
    for i, v in enumerate(veri):
        c = (dolgu or {}).get(i, 'white')
        govde.append(f'\\node[draw,semithick,minimum width={w}mm,minimum height=6.4mm,fill={c}] at ({f1(x + w * i + w / 2)},{y}) {{{v}}};')
        if idx:
            govde.append(f'\\node[text=gri,font=\\scriptsize] at ({f1(x + w * i + w / 2)},{f1(y - 5.2)}) {{{i + 1}}};')


# dizide başa ekleme ve baştan silme
g = []
V5 = [34, 12, 52, 16, 12]
g.append(r'\node[anchor=west] at (0,8) {\textbf{başa 40 ekle}};')
dizi(g, 0, 0, V5 + ['', ''])
for i in range(5):
    g.append(f'\\draw[->,vurgu,thick] ({f1(9 * i + 4.5)},-7.5)--({f1(9 * i + 13.5)},-14.5);')
dizi(g, 0, -18.5, [40] + V5 + [''], dolgu={0: 'yesil!18'}, idx=False)
g.append(r'\node[anchor=west] at (75,8) {\textbf{baştaki 34'"'"r'ü sil}};')
dizi(g, 75, 0, V5 + ['', ''], dolgu={0: 'gri!20'})
for i in range(1, 5):
    g.append(f'\\draw[->,vurgu,thick] ({f1(75 + 9 * i + 4.5)},-7.5)--({f1(75 + 9 * i - 4.5)},-14.5);')
dizi(g, 75, -18.5, V5[1:] + ['', '', ''], idx=False)
yaz('dizi_kay', tikz(g))

# hafıza: 6'lık dizi 5'lik boşluklara sığmaz, liste sığar
g = []
dolu = {0, 6, 12, 13}
g.append(r'\node[anchor=west] at (0,8) {\textbf{hafıza}\quad \textcolor{gri}{gri: dolu, beyaz: boş}};')
for i in range(14):
    g.append(f"\\node[draw,semithick,minimum width=8mm,minimum height=6.4mm,fill={'gri!30' if i in dolu else 'white'}] at ({8 * i + 4},0) {{}};")
g += [r'\draw[|-|,ana,thick] (8,-5.5)--node[below=1mm,text=ana]{5 boş hücre}(48,-5.5);', r'\draw[|-|,ana,thick] (56,-5.5)--node[below=1mm,text=ana]{5 boş hücre}(96,-5.5);',
      r'\node[anchor=west] at (0,-15) {6 elemanlı dizi: art arda 6 boş hücre yok, \textcolor{vurgu}{\textbf{sığmaz}}.};',
      ]
yaz('hafiza_dizi', tikz(g))
g = [r'\draw[rounded corners=2mm,gri,semithick] (-3,-29) rectangle (103,9);', r'\node[text=gri,anchor=east] at (101,5.5) {hafıza};']
yer = {'A1': (14, -2, 7), 'A2': (64, -20, 4), 'A3': (40, -3, 52), 'A4': (80, -5, 5)}
ys = list(yer)
g += [r'\node[draw,semithick,fill=acik,minimum width=8mm,minimum height=6.4mm] (h) at (6,-20) {\ttfamily A1};', r'\node[below=1mm of h,font=\footnotesize\bfseries] {head};']
for i, a in enumerate(ys):
    x, y, v = yer[a]
    nx = ys[i + 1] if i < 3 else r'\O'
    g.append(f'\\node[draw,semithick,fill=white,minimum width=8mm,minimum height=6.4mm] (d{a}) at ({x},{y}) {{{v}}};')
    g.append(f'\\node[draw,semithick,fill=white,minimum width=8mm,minimum height=6.4mm] (p{a}) at ({x + 8},{y}) {{\\ttfamily {nx}}};')
    g.append(f'\\node[text=ana,font=\\footnotesize\\ttfamily\\bfseries] at ({x + 4},{y + 5.2 if a != "A2" else y - 5.4}) {{{a}}};')
g += [r'\draw[->,ana,thick] (h.north) to[bend left=10] (dA1.south);', r'\draw[->,ana,thick] (pA1.south) to[bend right=18] (dA2.west);',
      r'\draw[->,ana,thick] (pA2.north) to[bend right=20] (pA3.south east);', r'\draw[->,ana,thick] (pA3.east) to[bend left=12] (dA4.west);']
yaz('hafiza_liste', tikz(g))

# bir düğüm
g = [r'\node[draw,semithick,fill=yellow!30,minimum width=20mm,minimum height=9mm] (v) at (0,0) {7};', r'\node[draw,semithick,fill=ana!12,minimum width=20mm,minimum height=9mm] (p) at (20,0) {\ttfamily A2};',
     r'\node[above=1.2mm of v] {\ttfamily data};', r'\node[above=1.2mm of p] {\ttfamily next};', r'\node[text=ana,anchor=east] at (-13,0) {adresi \ttfamily\bfseries A1};',
     r'\draw[->,thick] (p.east)--++(10,0) node[right=1mm,align=left] {adresi \ttfamily A2\\ olan düğüm};',
     r'\node[below=1.5mm of v,text=gri] {veri};', r'\node[below=1.5mm of p,text=gri] {işaretçi};']
yaz('dugum', tikz(g))


def zincir(g, veri, y=0, ad='c', x=13, son='NULL', w=8, hed=True, isim='head'):
    if hed:
        g.append(f'\\node[draw,semithick,fill=acik,minimum width=8mm,minimum height=6.4mm] ({ad}0) at ({x - 9},{y}) {{}};\\fill ({ad}0) circle (.6);')
        g.append(f'\\node[below=1mm of {ad}0,font=\\footnotesize\\bfseries] {{{isim}}};')
    for i, v in enumerate(veri, 1):
        xx = x + (i - 1) * (w + 13)
        g.append(f'\\node[draw,semithick,minimum width={w}mm,minimum height=6.4mm] (d{ad}{i}) at ({f1(xx + w / 2)},{y}) {{{v}}};')
        g.append(f'\\node[draw,semithick,minimum width=7mm,minimum height=6.4mm] (p{ad}{i}) at ({f1(xx + w + 3.5)},{y}) {{}};\\fill (p{ad}{i}) circle (.6);')
        g.append(f'\\draw[->,semithick] ({ad + "0" if i == 1 else f"p{ad}{i - 1}"}.center)--(d{ad}{i}.west);' if hed or i > 1 else '')
    if son:
        xx = x + len(veri) * (w + 13)
        g.append(f'\\node[draw=gri,dashed,minimum width=12mm,minimum height=6.4mm,font=\\footnotesize\\ttfamily] (N{ad}) at ({f1(xx + 6)},{y}) {{{son}}};')
        g.append(f'\\draw[->,semithick] (p{ad}{len(veri)}.center)--(N{ad}.west);')


g = []
zincir(g, 'ABC', son=None)
g.append(r'\draw[->,vurgu,very thick] (pc3.center)--++(0,9)-|(dc1.north);')
yaz('dairesel', tikz(g))
g = []
for i, v in enumerate('ABC'):
    x = 20 + i * 32
    g += [f'\\node[draw,semithick,minimum width=7mm,minimum height=8mm] (l{i}) at ({x},0) {{{chr(92) + "O" if i == 0 else ""}}};',
          f'\\node[draw,semithick,minimum width=8mm,minimum height=8mm] (d{i}) at ({x + 7.5},0) {{{v}}};',
          f'\\node[draw,semithick,minimum width=7mm,minimum height=8mm] (r{i}) at ({x + 15},0) {{{chr(92) + "O" if i == 2 else ""}}};']
g += [r'\node[above=1mm of l1,font=\footnotesize\ttfamily] {prev};', r'\node[above=1mm of r1,font=\footnotesize\ttfamily] {next};',
      r'\node[draw,semithick,fill=acik,minimum width=8mm,minimum height=6.4mm] (h) at (4,0) {};\fill (h) circle (.6);', r'\node[below=1mm of h,font=\footnotesize\bfseries] {head};', r'\draw[->,semithick] (h.center)--(l0.west);']
for i in (0, 1):
    g += [f'\\fill ([yshift=1.8mm]r{i}.center) circle (.6); \\draw[->,semithick] ([yshift=1.8mm]r{i}.center)--([yshift=1.8mm]l{i + 1}.west);',
          f'\\fill[vurgu] ([yshift=-1.8mm]l{i + 1}.center) circle (.6); \\draw[->,vurgu,thick] ([yshift=-1.8mm]l{i + 1}.center)--([yshift=-1.8mm]r{i}.east);']
yaz('cift', tikz(g))

# polinom
P1, P2 = [(10, 1000), (5, 14), (1, 0)], [(3, 1990), (-2, 1492), (11, 1), (5, 0)]


def poli(P, ad):
    assert [u for _, u in P] == sorted((u for _, u in P), reverse=True)
    g = [f'\\node[draw,semithick,fill=acik,minimum width=8mm,minimum height=6.4mm] (h) at (4,0) {{}};\\fill (h) circle (.6);', f'\\node[below=1mm of h] {{${ad}$}};']
    for i, (k_, u) in enumerate(P):
        x = 13 + i * 29
        g += [f'\\node[draw,semithick,fill=yellow!25,minimum width=8mm,minimum height=6.4mm] (k{i}) at ({x + 4},0) {{${k_}$}};',
              f'\\node[draw,semithick,fill=ana!10,minimum width=10mm,minimum height=6.4mm] (u{i}) at ({x + 13},0) {{{u}}};',
              f'\\node[draw,semithick,minimum width=6mm,minimum height=6.4mm] (p{i}) at ({x + 21},0) {{}};\\fill (p{i}) circle (.6);',
              f"\\draw[->,semithick] ({'h' if i == 0 else f'p{i - 1}'}.center)--(k{i}.west);"]
    x = 13 + len(P) * 29
    g += [f'\\node[draw=gri,dashed,minimum width=11mm,minimum height=6.4mm,font=\\footnotesize\\ttfamily] (N) at ({x + 5.5},0) {{NULL}};', f'\\draw[->,semithick] (p{len(P) - 1}.center)--(N.west);',
          r'\node[text=gri,anchor=base] at (17,5) {katsayı};', r'\node[text=gri,anchor=base] at (27,5) {üs};']
    return tikz(g)


yaz('poli1', poli(P1, 'P_1'))
yaz('poli2', poli(P2, 'P_2'))
r = []
for ad, P in (('P_1', P1), ('P_2', P2)):
    h = P[0][1] + 1
    r.append(f'${ad}$ & {h} & {len(P)} & {h - len(P)} & {len(P)}\\\\')
assert P1[0][1] + 1 - 3 == 998
yaz('poli_tab', '\\begin{tabular}{l c c c c}\n\\toprule & Dizide hücre & Dolu & Boş & Listede düğüm\\\\\\midrule\n' + '\n'.join(r) + '\n\\bottomrule\\end{tabular}')


# ================================================================== 10. Farz edin ki: kodları çalıştır, sayaçları formülle karşılaştır
class Say:
    def __init__(self):
        self.t = 0        # işlem
        self.log = 0      # AVL / B+ araması çağrısı (her biri c*log)

    def __call__(self, k=1):
        self.t += k
        return True


def FindNode(liste, no, s):
    l = Liste(liste)
    r_ = l.FindNode(no)
    s(l.top)
    return r_


def YigindaVarMi(Y, no, s):
    G, var = [], False
    s()
    while s() and Y:
        o = Y.pop(); G.append(o); s(2)
        s()
        if o == no:
            var = True; s()
    while s() and G:
        Y.append(G.pop()); s(2)
    s()
    return var


def KuyruktaVarMi(Q, no, s):
    var, b = False, len(Q)
    s(2); s(2 * b + 2)
    for _ in range(b):
        o = Q.pop(0); s(); s()
        if o == no:
            var = True; s()
        Q.append(o); s()
    s()
    return var


def gez_ara(A, kosul, s):
    """o = ilk; while (o != NULL) { if (kosul) Yaz; o = sonraki }  -- liste, B+ yaprakları"""
    c = []
    s()
    i = 0
    while s() and i < len(A):
        if kosul(A[i]):
            c.append(A[i]); s()
        i += 1; s()
    return c


def ickok(A, kosul, s):
    """AVL'yi özyinelemeli içkök gezer; dengeli ağaç dizinin ortası kök alınarak kurulur"""
    s()
    if not A:
        s()
        return []
    m = len(A) // 2
    s()
    c = ickok(A[:m], kosul, s)
    if kosul(A[m]):
        c.append(A[m]); s()
    s()
    return c + ickok(A[m + 1:], kosul, s)


def soru_vize2020(m, ist, s):
    return gez_ara(m, lambda o: s() and FindNode(ist, o, s) == 0, s)


def soru_final2020(fiz, prog, s):
    return ickok(sorted(fiz), lambda o: s() and FindNode(prog, o, s) == 0, s)


def soru_but2020(ag, ist, dif, s):
    def k_(o):
        s(2)
        if FindNode(ist, o, s) != 0:
            return False
        s.log += 1
        return o not in dif
    return gez_ara(ag, k_, s)


def soru_final2021(prog, ayrik, mat, s):
    return gez_ara(prog, lambda o: s(2) and FindNode(ayrik, o, s) > 0 and YigindaVarMi(mat, o, s), s)


def soru_foto(vt, mat, prog, s):
    return gez_ara(vt, lambda o: s(2) and YigindaVarMi(mat, o, s) and KuyruktaVarMi(prog, o, s), s)


def soru_vize2024(loj, olas, ing, s):
    s()
    c = ickok(sorted(loj), lambda o: s(2) and FindNode(ing, o, s) == 0 and not YigindaVarMi(olas, o, s), s)
    G = []
    while s() and olas:
        o = olas.pop(); G.append(o); s(2)
        s(2); s.log += 1
        if o not in loj and FindNode(ing, o, s) == 0:
            c.append(o); s()
    while s() and G:
        olas.append(G.pop()); s(2)

    def k_(o):
        s(2); s.log += 1
        return o not in loj and not YigindaVarMi(olas, o, s)
    return c + gez_ara(ing, k_, s)


def soru_ornek6(vy, prog, s):
    c, b = [], len(prog)
    s(); s(2 * b + 2)
    for _ in range(b):
        o = prog.pop(0); s(); s()
        if FindNode(vy, o, s) > 0:
            c.append(o); s()
        prog.append(o); s()
    return c


T_ = {
    'vize2020': lambda m, n: 4 * m * n + 10 * m + 2,
    'final2020': lambda a, n: 4 * a * n + 13 * a + 2,
    'but2020': lambda b, n, d: 4 * b * n + 11 * b + 2,
    'final2021': lambda b, v, y: 4 * b * v + 7 * b * y + 16 * b + 2,
    'foto': lambda v, y, q: 7 * v * y + 5 * v * q + 16 * v + 2,
    'vize2024': lambda a, y, l: 4 * a * l + 7 * a * y + 11 * l * y + 18 * a + 15 * y + 9 * l + 7,
    'ornek6': lambda v, p: 4 * p * v + 11 * p + 3,
}
IST = {
    'vize2020': lambda m, i: set(m) - set(i), 'final2020': lambda f, p: set(f) - set(p), 'but2020': lambda b, i, d: set(b) - set(i) - set(d),
    'final2021': lambda a, b, c: set(a) & set(b) & set(c), 'foto': lambda a, b, c: set(a) & set(b) & set(c),
    'vize2024': lambda a, b, c: {x for x in set(a) | set(b) | set(c) if (x in a) + (x in b) + (x in c) == 1}, 'ornek6': lambda v, p: set(v) & set(p)}
random.seed(4)
dene = 0
for ad, T in T_.items():
    fn = globals()['soru_' + ad]
    k_ = T.__code__.co_argcount
    for _ in range(400):
        ev = random.sample(range(100, 130), 24)
        S_ = [random.sample(ev, random.randrange(0, 13)) for _ in range(k_)]
        once = deepcopy(S_)
        s = Say()
        c = fn(*S_, s)
        assert len(c) == len(set(c)) and set(c) == IST[ad](*S_), ad
        assert S_ == once, f'{ad}: yapı bozuldu'
        assert s.t <= T(*map(len, S_)), (ad, s.t)
        dene += 1
    # en kötü duruma ulaşılıyor mu?
    for boy in range(1, 9):
        if ad in ('final2021',):
            continue                       # yalnız üst sınır
        if ad == 'foto':
            S_ = [list(range(boy))] * 3
            S_ = [list(x) for x in S_]
        else:
            S_ = [list(range(100 * j, 100 * j + boy + j)) for j in range(k_)]
        s = Say()
        fn(*S_, s)
        assert s.t == T(*map(len, S_)), (ad, boy, s.t, T(*map(len, S_)))
print(f'farz edin ki: 7 soru, {dene} rastgele sınıfta sonuç doğru, yapılar bozulmadı, T sınırları tuttu')


# ---- tek döngülü akış diyagramları (gez, ara, yaz)
def akis(ad, basla, ilk, kosul, govde, karar, yazk, ileri, son='Bitir', gn=44, once=None):
    o = [r'\begin{tikzpicture}[ak]', f'\\node[basla] (b) {{{basla}}};']
    ust = 'b'
    if ilk:
        o.append(f'\\node[islem,below=of b,text width={gn}mm] (i) {{{ilk}}};\\draw[ok] (b)--(i);')
        ust = 'i'
    o.append(f'\\node[karar,below=of {ust}] (k) {{{kosul}}};')
    alt = 'k'
    for j, g_ in enumerate(govde):
        o.append(f"\\node[islem,below={'8mm' if j == 0 else '5mm'} of {alt},text width={gn}mm] (g{j}) {{{g_}}};")
        o.append(f"\\draw[ok] ({alt})--{'node[right]{Evet}' if j == 0 else ''}(g{j});")
        alt = f'g{j}'
    ilkmi = 'node[right]{Evet}' if alt == 'k' else ''
    o.append(f"\\node[karar,below={'9mm' if alt == 'k' else '5mm'} of {alt},aspect=2.8] (s) {{{karar}}};")
    o.append(f'\\draw[ok] ({alt})--{ilkmi}(s);')
    o.append(f'\\node[ekran,below=9mm of s] (y) {{{yazk}}};\\draw[ok] (s)--node[right]{{Evet}}(y);')
    o.append(f'\\node[islem,below=8mm of y,text width={gn}mm] (n) {{{ileri}}};\\draw[ok] (y)--(n);')
    o.append(r'\coordinate (R) at ($(s.east)+(6mm,0)$);\draw[ok] (s.east)--node[above]{Hayır}(R)|-(n.east);')
    o.append(r'\node[fit=(k)(s)(n),inner sep=0pt] (F) {};\coordinate (S) at ($(F.west)+(-6mm,0)$);')
    o.append(r'\draw[ok] (n.west)-|(S |- k.west)--(k.west);')
    o.append(f"\\node[{'dur' if son == 'Bitir' else 'islem,text width=36mm'},right=14mm of k] (d) {{{son}}};\\draw[ok] (k)--node[above]{{Hayır}}(d);")
    o.append(r'\end{tikzpicture}')
    yaz(ad, '\n'.join(o))


AR = r'$\to$'
akis('akis_vize2020', 'SadeceMatematik(mat, ist)', 'o = mat.IlkOgrenci()', 'o != NULL ?', [], 'ist.FindNode(o.no) == 0 ?', 'Yaz(o)', 'o = mat.SonrakiOgrenci(o)')
akis('akis_but2020', 'SadeceAglar(ag, ist, dif)', 'o = ag.IlkOgrenci()', 'o != NULL ?', [], 'ist.FindNode(o.no) == 0 ve\\\\ dif.Ara(o.no) == false ?', 'Yaz(o)', 'o = ag.SonrakiOgrenci(o)')
akis('akis_final2021', 'UcDersiAlanlar(prog, ayrik, mat)', 'o = prog.IlkOgrenci()', 'o != NULL ?', [], 'ayrik.FindNode(o.no) $>$ 0 ve\\\\ YigindaVarMi(mat, o.no) ?', 'Yaz(o)', 'o = prog.SonrakiOgrenci(o)')
akis('akis_foto', 'UcDersiAlanlar(vt, mat, prog)', 'd = vt.head', 'd != NULL ?', [], f'YigindaVarMi(mat, d{AR}no) ve\\\\ KuyruktaVarMi(prog, d{AR}no) ?', f'Yaz(d{AR}no)', f'd = d{AR}next')
akis('akis_ornek6', 'IkiDersiAlanlar(vy, prog)', 's = prog.size();\\; i = 0', 'i $<$ s ?', ['o = prog.dequeue()'], 'vy.FindNode(o.no) $>$ 0 ?', 'Yaz(o)', 'prog.enqueue(o);\\; i++')
akis('akis_2024_b', '2. kısım: Olasılık', None, 'olas.isEmpty() == false ?', ['o = olas.pop()'], 'lojik.Ara(o.no) == false ve\\\\ ing.FindNode(o.no) == 0 ?', 'Yaz(o)', 'G.push(o)', son='G boşalana kadar\\\\ olas.push(G.pop())')
akis('akis_2024_c', '3. kısım: İngilizce', 'd = ing.head', 'd != NULL ?', [], f'lojik.Ara(d{AR}ogr.no) == false ve\\\\ YigindaVarMi(olas, d{AR}ogr.no)\\\\ == false ?', f'Yaz(d{AR}ogr)', f'd = d{AR}next')


def akis_ickok(ad, isim, karar, yazk):
    kisa = isim.split('(')[0]
    yaz(ad, '\n'.join([r'\begin{tikzpicture}[ak]', f'\\node[basla] (b) {{{isim}}};', r'\node[karar,below=of b] (k) {d == NULL ?};\draw[ok] (b)--(k);',
        f'\\node[fonk,below=8mm of k,text width=36mm] (l) {{{kisa}(d{AR}sol)}};\\draw[ok] (k)--node[right]{{Hayır}}(l);',
        f'\\node[karar,below=of l,aspect=2.8] (s) {{{karar}}};\\draw[ok] (l)--(s);', f'\\node[ekran,below=9mm of s] (y) {{{yazk}}};\\draw[ok] (s)--node[right]{{Evet}}(y);',
        f'\\node[fonk,below=8mm of y,text width=36mm] (r) {{{kisa}(d{AR}sağ)}};\\draw[ok] (y)--(r);', r'\coordinate (R) at ($(s.east)+(6mm,0)$);\draw[ok] (s.east)--node[above]{Hayır}(R)|-(r.east);',
        r'\node[dur,below=of r] (d) {Bitir};\draw[ok] (r)--(d);', r'\coordinate (S) at ($(s.west)+(-7mm,0)$);\draw[ok] (k.west)--node[above]{Evet}(k.west -| S)|-(d.west);', r'\end{tikzpicture}']))


akis_ickok('akis_final2020', 'SadeceFizik(d, prog)', f'prog.FindNode(d{AR}ogr.no) == 0 ?', f'Yaz(d{AR}ogr)')
akis_ickok('akis_2024_a', 'LojikGez(d)', f'ing.FindNode(d{AR}ogr.no) == 0 ve\\\\ YigindaVarMi(olas, d{AR}ogr.no)\\\\ == false ?', f'Yaz(d{AR}ogr)')

# ================================================================== 11. Animasyonla karşılaştırma verisi
JSON = []


def kayit(k):
    v, y = k['v'], k['yig']
    g = lambda a: 'NULL' if a is None else a
    return '|'.join([str(k['satir']), g(k['head']), ','.join(f"{a}:{y[a][0]}>{g(y[a][1])}" + ('x' if a in k['silinen'] else '') for a in sorted(y)),
                     *(f'{n}={g(v[n])}' for n in ('cn', 'pn', 'nn', 'ci', 'num') if n in v), str(k['top'])])


def kaydet(veri, isl):
    l = Liste(veri)
    adimlar = []
    for op, *a in isl:
        if op == 'ekle':
            l.InsertNode(*a)
        elif op == 'ters':
            l.InsertNode(*a, ters=True)
        elif op == 'bul':
            l.FindNode(*a)
        elif op == 'sil':
            l.DeleteNode(*a)
        elif op == 'yaz':
            l.DisplayList()
        else:
            l.Yikici()
        adimlar += [kayit(k) for k in l.iz]
    JSON.append(dict(veri=','.join(map(str, veri)) or 'bos', isl=';'.join(f"{i[0]}:{','.join(map(str, i[1:]))}".rstrip(':') for i in isl), adim=adimlar, son=l.veriler()))


kaydet([7, 4, 52, 5], [('ekle', 3, 25)])
kaydet([7, 4, 52, 5], [('ters', 3, 25)])
kaydet([7, 5], [('ters', 0, 6)])
kaydet([5, 10, 52, 3], [('bul', 52)])
kaydet([7, 4, 52, 5], [('sil', 52)])
kaydet([], [('ekle', 0, 7), ('ekle', 1, 5), ('ekle', -1, 5), ('ekle', 0, 6), ('ekle', 8, 4), ('yaz',), ('bul', 5), ('bul', 4.5), ('sil', 7), ('yaz',), ('yikici',)])
kaydet([52], [('sil', 52), ('sil', 52), ('yaz',), ('yikici',)])
for _ in range(200):
    veri = random.sample(range(1, 60), random.randrange(0, 7))
    isl, n = [], len(veri)
    for _ in range(random.randrange(1, 7)):
        op = random.choice(['ekle', 'ekle', 'bul', 'sil', 'sil', 'yaz', 'yikici'])
        if op == 'ekle':
            if n >= 8:
                continue
            i = random.randrange(-1, n + 3)
            n += 0 <= i <= n
            isl.append(('ekle', i, random.randrange(60, 99)))
        elif op in ('bul', 'sil'):
            isl.append((op, random.choice(veri + [99])))
            # silinen veri listede yoksa n fazla kalabilir, sınır güvenli tarafta
        else:
            isl.append((op,))
            n = 0 if op == 'yikici' else n
    if isl:
        kaydet(veri, isl)
# rastgele denetim: bağlantılı liste Python listesiyle aynı sonucu verir
for _ in range(3000):
    l, p = Liste(), []
    for _ in range(12):
        if random.random() < .6:
            i, x = random.randrange(-1, 9), random.randrange(30)
            s = l.InsertNode(i, x)
            assert (s is not None) == (0 <= i <= len(p))
            if s:
                p.insert(i, x)
        else:
            x = random.randrange(30)
            s = l.DeleteNode(x)
            assert s == (p.index(x) + 1 if x in p else 0)
            if s:
                p.remove(x)
        assert l.veriler() == p
        assert l.FindNode(7) == (p.index(7) + 1 if 7 in p else 0)
if '--json' in sys.argv:
    Path(sys.argv[sys.argv.index('--json') + 1]).write_text(json.dumps(JSON, ensure_ascii=False), encoding='utf-8')
print(f'{len(yazilan)} parça yazıldı, 36000 rastgele işlem Python listesiyle aynı.')
