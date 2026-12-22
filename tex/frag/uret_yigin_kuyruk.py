#!/usr/bin/env python3
"""Bölüm 5 (yığın ve kuyruk) şekillerini ve tablolarını kodu çalıştırarak üretir.

Kullanım: python3 frag/uret_yigin_kuyruk.py            -> frag/d05_*.tex dosyalarını yazar
          python3 frag/uret_yigin_kuyruk.py --json F   -> animasyonla karşılaştırma için her karenin durumunu F'ye yazar
Tek döngülü olmayan akış diyagramları (d05_akis_{push,pop,enq,deq,benq,bdeq,parantez,postfix,yvar,kvar,2026b}.tex) elle yazılmıştır.

Kod slayt 4-stack-queue_tr.pdf'teki koddur, satır numaraları bölümdeki listelerin numaralarıdır.
Toy ve iki indeksli tasarımların kodu slaytta yoktur, anlatılan kuraldan yazılmıştır.

İşlem sayımı (hocanın kuralı): her deyim 1, for başlığı 1+(n+1)+n, && / || ile bağlı iki kriter 2 işlem,
"Stack G" gibi tanımlar sayılmaz (02_karmasiklik: değişken tanımları ihmal edilir).
ds.js içindeki yigin, kuyruk, postfix, parantez ve bozmadan animasyonları aynı satırları ve aynı sayımı uygular.
"""
import json
import random
import sys
from copy import deepcopy
from itertools import product
from pathlib import Path

HERE = Path(__file__).resolve().parent
random.seed(5)
yazilan = []


def yaz(ad, metin, satir_ici=False):
    (HERE / f'd05_{ad}.tex').write_text(metin.strip() + ('%\n' if satir_ici else '\n'), encoding='utf-8')
    yazilan.append(ad)


def f1(x):
    return f'{x:.2f}'.rstrip('0').rstrip('.')


def sayi(x):
    return str(int(x)) if float(x).is_integer() else f'{x:.4f}'.rstrip('0')


def m(x):
    """TeX içinde eksi işareti düzgün çıksın"""
    s = str(x)
    return f'${s}$' if s.startswith('-') else s


def tikz(o, ek=''):
    return ('\\begin{tikzpicture}[x=1mm,y=1mm,>={Stealth[length=2mm]},every node/.style={font=\\footnotesize,inner sep=0pt}' + ek + ']\n'
            + '\n'.join(o) + '\n\\end{tikzpicture}')


YENI, SIL, TEPE, NOR = 'yesil!18', 'gri!15', 'yellow!45', 'acik'


# ================================================================== 1. Yapılar: her çalışan satır self.iz'e yazılır
class Yapi:
    def basla(self):
        self.iz, self.top_, self.ekran = [], 0, []

    def d(self, satir, islem=1, **kw):
        self.top_ += islem
        self.iz.append(dict(satir=satir, top=self.top_, ekran=list(self.ekran), **self.durum(), **kw))


class DiziYigin(Yapi):
    """slayt 8-14"""
    def __init__(self, size=10):
        self.maxTop, self.values, self.t = size - 1, [None] * size, -1
        self.basla()

    def durum(self):
        return dict(t=self.t, values=list(self.values))

    def canli(self):
        return self.values[:self.t + 1]

    def IsEmpty(self):
        return self.t == -1

    def IsFull(self):
        return self.t == self.maxTop

    def Push(self, x):
        self.basla()
        self.d(1)
        if self.IsFull():
            self.d(2)
            return
        self.t += 1
        self.d(4, 0)                       # ++top
        self.values[self.t] = x
        self.d(4)                          # values[top] = x

    def Pop(self):
        self.basla()
        self.d(1)
        if self.IsEmpty():
            self.d(2)
            self.d(3)
            return -1
        x = self.values[self.t]
        self.d(6)
        self.t -= 1
        self.d(6, 0)
        return x

    def Top(self):
        self.basla()
        self.d(1)
        if self.IsEmpty():
            self.d(2)
            self.d(3)
            return -1
        self.d(6)
        return self.values[self.t]

    def DisplayStack(self):
        self.basla()
        self.d(1)
        i = self.t
        self.d(2, 2, i=i)
        while i >= 0:
            self.ekran.append(self.values[i])
            self.d(3, i=i)
            i -= 1
            self.d(2, 2, i=i)
        self.d(4)
        return list(self.ekran)


class ListeYigin(Yapi):
    """slayt 16-17: Push = InsertNode(0, x), Pop = DeleteNode(head->data). Adres: A1, A2, ... (itme sırası)"""
    def __init__(self):
        self.mem, self.head, self.no = {}, None, 0
        self.basla()

    def durum(self):
        return dict(head=self.head, mem=deepcopy(self.mem))

    def zincir(self):
        s, a = [], self.head
        while a is not None:
            s.append(a)
            a = self.mem[a][1]
        return s

    def canli(self):
        return [self.mem[a][0] for a in reversed(self.zincir())]

    def IsEmpty(self):
        return self.head is None

    def Push(self, x):
        self.basla()
        y = f'A{len(self.mem) + 1}'
        self.mem[y] = [x, '?']
        self.d(2, 10, yeni=y)              # InsertNode 1-3, 4, 8, 9, 10, 11 (index = 0)
        self.mem[y][1] = self.head
        self.d(3, yeni=y)
        self.head = y
        self.d(4, 2, yeni=y)               # head = newNode ve return

    def Pop(self):
        self.basla()
        self.d(1)
        if self.head is None:
            self.d(2)
            self.d(3)
            return -1
        val = self.mem[self.head][0]
        self.d(6, val=val)
        c = self.head
        self.head = self.mem[c][1]
        self.d(7, 8, val=val, sil=c)       # DeleteNode 1-4, 9, 10, 15
        del self.mem[c]
        self.d(7, 2, val=val)              # 16, 18
        self.d(8, val=val)
        return val

    def Top(self):
        self.basla()
        self.d(1)
        if self.head is None:
            self.d(2)
            self.d(3)
            return -1
        self.d(6)
        return self.mem[self.head][0]

    def DisplayStack(self):
        self.basla()
        self.ekran = [self.mem[a][0] for a in self.zincir()]
        self.ekran.append(f'Number of nodes in the list: {len(self.ekran)}')
        self.d(1, 4 * len(self.mem) + 4)
        return list(self.ekran)


class DiziKuyruk(Yapi):
    """tasarım: 1 toy (ön sabit), 2 iki indeks hareketli, 3 dairesel + sayaç (slayt 32-38)"""
    def __init__(self, size=10, tasarim=3):
        self.n, self.tas = size, tasarim
        self.values, self.front, self.rear, self.c = [None] * size, 0, -1, 0
        self.basla()

    def durum(self):
        return dict(values=list(self.values), front=self.front, rear=self.rear, c=self.c)

    def canli(self):
        return [self.values[(self.front + i) % self.n] for i in range(self.c)]

    def IsEmpty(self):
        return {1: self.rear == -1, 2: self.front > self.rear, 3: self.c == 0}[self.tas]

    def IsFull(self):
        return self.c >= self.n if self.tas == 3 else self.rear == self.n - 1

    def Enqueue(self, x):
        self.basla()
        self.d(1)
        if self.IsFull():
            self.d(2)
            self.d(3)
            return False
        self.rear = (self.rear + 1) % self.n
        self.d(6)
        self.values[self.rear] = x
        self.c += 1
        if self.tas == 3:
            self.d(7, 2)                   # yaz ve counter++
            self.d(9)
        else:
            self.d(7)
            self.d(8)
        return True

    def Dequeue(self):
        self.basla()
        self.d(1)
        if self.IsEmpty():
            self.d(2)
            self.d(3)
            return None
        x = self.values[self.front]
        self.d(6)
        if self.tas == 1:
            i = 0
            self.d(7, 2, i=i)
            while i < self.rear:
                self.values[i] = self.values[i + 1]
                self.d(8, i=i)
                i += 1
                self.d(7, 2, i=i)
            self.values[self.rear] = None
            self.rear -= 1
            self.c -= 1
            self.d(9)
            self.d(10)
        else:
            self.front = self.front + 1 if self.tas == 2 else (self.front + 1) % self.n
            self.c -= 1
            if self.tas == 3:
                self.d(7, 2)               # front ve counter--
                self.d(9)
            else:
                self.d(7)
                self.d(8)
        return x

    def DisplayQueue(self):
        self.basla()
        self.d(1)
        self.d(2, 2, i=0)
        for i in range(self.c):
            self.ekran.append(self.values[(self.front + i) % self.n])
            self.d(5, 5, i=i)              # 3-7. satırlar: iki if ve üç cout
            self.d(2, 2, i=i + 1)
        return list(self.ekran)


class ListeKuyruk(Yapi):
    """slayt 40-43"""
    def __init__(self):
        self.mem, self.front, self.rear, self.c, self.no = {}, None, None, 0, 0
        self.basla()

    def durum(self):
        return dict(mem=deepcopy(self.mem), front=self.front, rear=self.rear, c=self.c)

    def zincir(self):
        s, a = [], self.front
        while a in self.mem and a not in s:
            s.append(a)
            a = self.mem[a][1]
        return s

    def canli(self):
        return [self.mem[a][0] for a in self.zincir()]

    def IsEmpty(self):
        return self.c == 0

    def Enqueue(self, x, ters=False):
        self.basla()
        self.no += 1
        y = f'A{self.no}'
        self.mem[y] = [x, None]
        self.d(3, 3, yeni=y)
        self.d(4, yeni=y)
        if self.IsEmpty():
            self.front = y
            self.d(5, yeni=y)
            self.rear = y
            self.d(6, yeni=y)
        else:
            for s in ((10, 9) if ters else (9, 10)):
                if s == 9:
                    self.mem[self.rear][1] = y
                else:
                    self.rear = y
                self.d(s, yeni=y)
        self.c += 1
        self.d(12, yeni=y)
        return True

    def Dequeue(self):
        self.basla()
        self.d(1)
        if self.IsEmpty():
            self.d(2)
            self.d(3)
            return None
        c = self.front
        x = self.mem[c][0]
        self.d(6, x=x)
        nn = self.mem[c][1]
        self.d(7, x=x, nn=nn)
        self.d(8, x=x, nn=nn, sil=c)
        self.front = nn
        self.d(9, x=x, nn=nn, sil=c)
        del self.mem[c]
        self.c -= 1
        self.d(10, x=x, nn=nn)
        self.d(11, x=x)
        return x

    def DisplayQueue(self):
        self.basla()
        self.d(1, 2)
        self.d(3, 2, i=0)
        for i, v in enumerate(self.canli()):
            self.ekran.append(v)
            self.d(6, 6, i=i)
            self.d(3, 2, i=i + 1)
        return list(self.ekran)


# ================================================================== 2. Çizim: dizi yığını, torba, bağlantılı yığın
def dizi_yigin(kareler, w=11, h=6.2, ara=29, satirda=5):
    """kareler: [(başlık, durum, vurgu)]  vurgu: yeni / tepe / None. Çıkan veri hücrede soluk kalır."""
    o = []
    size = len(kareler[0][1]['values'])
    for k, (bas, d, vur) in enumerate(kareler):
        X, Y = (k % satirda) * ara, -(k // satirda) * (size * h + 21)
        for i in range(size):
            v = d['values'][i]
            dolu = i <= d['t']
            renk = (YENI if vur == 'yeni' else TEPE if vur == 'tepe' else NOR) if i == d['t'] else NOR
            ic = '' if v is None else m(sayi(v)) if dolu else f"\\textcolor{{gri!55}}{{{m(sayi(v))}}}"
            o.append(f"\\node[draw={'black' if dolu else 'gri!50'},{'fill=' + renk if dolu else 'densely dotted'},minimum width={w}mm,minimum height={h}mm] at ({f1(X)},{f1(Y + i * h)}) {{{ic}}};")
            o.append(f'\\node[text=gri,font=\\scriptsize,anchor=east] at ({f1(X - w / 2 - 1.2)},{f1(Y + i * h)}) {{{i}}};')
        o.append(f'\\draw[very thick,ana] ({f1(X - w / 2)},{f1(Y + size * h - h / 2 + 1.5)})|-({f1(X)},{f1(Y - h / 2)})-|({f1(X + w / 2)},{f1(Y + size * h - h / 2 + 1.5)});')
        yy = Y + d['t'] * h
        o.append(f'\\draw[->,vurgu,thick] ({f1(X + w / 2 + 5)},{f1(yy)})--({f1(X + w / 2 + .6)},{f1(yy)});')
        o.append(f'\\node[text=vurgu,anchor=west] at ({f1(X + w / 2 + 5.5)},{f1(yy)}) {{top}};')
        o.append(f'\\node[font=\\footnotesize\\ttfamily] at ({f1(X)},{f1(Y - h / 2 - 8.6)}) {{{bas}}};')
        o.append(f"\\node[text=vurgu] at ({f1(X)},{f1(Y - h / 2 - 12.6)}) {{top $={d['t']}$}};")
    return tikz(o)


def torba(kareler, satirda=6, w=12, h=5.6, ara=25, kat=None, ust='okunan'):
    """kareler: [(okunan, yığın, alt yazı, tepe rengi)]"""
    o = []
    kat = kat or max(len(k[1]) for k in kareler)
    for k, (tok, S, alt, renk) in enumerate(kareler):
        X, Y = (k % satirda) * ara, -(k // satirda) * (kat * h + 23)
        o.append(f'\\draw[very thick,ana] ({f1(X - w / 2)},{f1(Y + kat * h + 1)})|-({f1(X)},{f1(Y)})-|({f1(X + w / 2)},{f1(Y + kat * h + 1)});')
        for i, v in enumerate(S):
            r = renk if i == len(S) - 1 and renk else NOR
            o.append(f'\\node[draw,fill={r},minimum width={w - 1.6}mm,minimum height={h - .5}mm] at ({f1(X)},{f1(Y + i * h + h / 2 + .3)}) {{{m(v)}}};')
        if tok is not None:
            o.append(f'\\node[draw=turuncu,fill=yellow!30,rounded corners=1.5pt,minimum width=8mm,minimum height=5.4mm,font=\\small\\ttfamily] at ({f1(X)},{f1(Y + kat * h + 6.5)}) {{{tok}}};')
        o.append(f'\\node[align=center,anchor=north] at ({f1(X)},{f1(Y - 2.2)}) {{{alt}}};')
    return tikz(o)


DW, PW, HH = 9, 8, 6.2


def bag_yigin(kareler, ara=44, kat=4, satirda=4, adim=10.5):
    """kareler: [(başlık, durum, önceki durum ya da None)]. Listenin başı üstte, sonu yığının dibinde."""
    o = []
    g = lambda a: r'\O' if a is None else a
    for k, (bas, d, onc) in enumerate(kareler):
        X, Y = (k % satirda) * ara, -(k // satirda) * (kat * adim + 24)
        mem, sil, yeni = d['mem'], d.get('sil'), d.get('yeni')
        yer = {a: Y + i * adim for i, a in enumerate(mem)}
        x1, x2 = X, X + DW + PW
        tavan = Y + kat * adim - 2
        o.append(f'\\draw[very thick,ana!55] ({f1(x1 - 3)},{f1(tavan)})|-({f1(X)},{f1(Y - 15)})-|({f1(x2 + 3)},{f1(tavan)});')
        o.append(f'\\node[draw=gri,dashed,minimum width=10mm,minimum height=5mm,font=\\footnotesize\\ttfamily] at ({f1(X + (DW + PW) / 2)},{f1(Y - 11)}) {{NULL}};')
        onceki_mem = onc['mem'] if onc else mem

        def hedef(a):
            return Y - 8.5 if a is None else yer[a] + HH / 2

        for a, (v, nx) in mem.items():
            y = yer[a]
            s = a == sil
            renk = SIL if s else YENI if a == yeni else TEPE if a == d['head'] else 'white'
            ek = ',dashed,draw=gri,text=gri' if s else ''
            o.append(f'\\node[draw,fill={renk},minimum width={DW}mm,minimum height={HH}mm{ek}] at ({f1(X + DW / 2)},{f1(y)}) {{{m(sayi(v))}}};')
            o.append(f"\\node[draw,fill={renk},minimum width={PW}mm,minimum height={HH}mm,font=\\footnotesize\\ttfamily{ek}] at ({f1(X + DW + PW / 2)},{f1(y)}) {{{'?' if nx == '?' else g(nx)}}};")
            if s:
                o.append(f'\\draw[vurgu,thick] ({f1(x1)},{f1(y - HH / 2)})--({f1(x2)},{f1(y + HH / 2)}) ({f1(x1)},{f1(y + HH / 2)})--({f1(x2)},{f1(y - HH / 2)});')
            if nx != '?':
                deg = a in onceki_mem and onceki_mem[a][1] != nx
                stil = 'vurgu,very thick' if deg else 'gri,dashed' if s else 'semithick'
                o.append(f'\\draw[->,{stil}] ({f1(X + DW + PW / 2)},{f1(y - HH / 2)})--({f1(X + DW + PW / 2)},{f1(hedef(nx))});')
            o.append(f'\\node[text=ana,font=\\scriptsize\\ttfamily\\bfseries,anchor=west] at ({f1(x2 + 3.8)},{f1(y)}) {{{a}}};')
        # head yığının dışında
        hy = yer[d['head']] if d['head'] else Y - 11
        hx = X - 15
        deg = onc is not None and onc['head'] != d['head']
        if deg and onc['head'] in yer:
            ey = yer[onc['head']]
            o.append(f'\\draw[->,gri,dashed] ({f1(hx + 3.5)},{f1(hy)})--({f1(x1)},{f1(ey)});')
        o.append(f'\\node[draw,fill=acik,semithick,minimum width=7mm,minimum height={HH}mm,font=\\footnotesize\\ttfamily] at ({f1(hx)},{f1(hy)}) {{{g(d["head"])}}};')
        o.append(f'\\node[font=\\scriptsize\\bfseries] at ({f1(hx)},{f1(hy + 5)}) {{head}};')
        o.append(f"\\draw[->,{'vurgu,very thick' if deg else 'semithick'}] ({f1(hx + 3.5)},{f1(hy)})--({f1(x1 if d['head'] else x1 + 3.5)},{f1(hy)});")
        o.append(f'\\node[font=\\footnotesize\\ttfamily,align=center,anchor=north] at ({f1(X + (DW + PW) / 2 - 3)},{f1(Y - 17)}) {{{bas}}};')
    return tikz(o)


# ================================================================== 3. Dizi ile yığın: slayt 5, 7, 15
A = DiziYigin(4)


class Harf(DiziYigin):
    pass


def torba_harf():
    Y, k = [], [('', [], 'boş yığın\\\\top $=-1$', None)]
    for op in ('A', 'B', None):
        if op:
            Y.append(op)
            k.append((None, list(Y), f'\\texttt{{push {op}}}\\\\top $={len(Y) - 1}$', YENI))
        else:
            Y.pop()
            k.append((None, list(Y), f'\\texttt{{pop}}\\\\top $={len(Y) - 1}$', None))
    k[0] = (None,) + k[0][1:]
    return k


yaz('abc', torba(torba_harf(), satirda=4, kat=3, ara=30, w=15, h=6.5))
# slayt 3: tepeden aşağı 2, 4, 1, 3, 6
yaz('slayt3', tikz([
    f'\\node[draw,fill={TEPE if i == 0 else NOR},minimum width=14mm,minimum height=6mm] at (0,{-6.4 * i}) {{{v}}};' for i, v in enumerate([2, 4, 1, 3, 6])
] + [r'\draw[very thick,ana] (-8,5)|-(0,-29)-|(8,5);', r'\draw[->,vurgu,thick] (15,0)--(8.8,0);\node[text=vurgu,anchor=west] at (16,0) {tepe (top)};',
     r'\node[text=gri,anchor=west] at (16,-25.6) {alt (bottom)};\draw[->,gri] (15,-25.6)--(8.8,-25.6);',
     r'\draw[->,yesil,very thick] (-20,5) to[bend left=35] (-4,6);\node[text=yesil,anchor=east] at (-20.5,5) {push};',
     r'\draw[->,turuncu,very thick] (4,6) to[bend left=35] (20,8);\node[text=turuncu,anchor=west] at (21,8.5) {pop};']))

S = DiziYigin(5)
kare = [('Stack stack(5)', S.durum(), None)]
sat = [(r'Stack stack(5)', S.t, S.canli(), r'maxTop $=4$, 5 hücre ayrıldı')]
for x in (5.0, 6.5, -3.0, -8.0):
    S.Push(x)
    assert S.top_ == 2
    kare.append((f'Push({m(sayi(x))})', S.durum(), 'yeni'))
    sat.append((f'Push({x})', S.t, S.canli(), {5.0: '0. hücreye yazıldı', 6.5: '', -3.0: '', -8.0: '1 hücre boş kaldı'}[x]))
yaz('main_push', dizi_yigin(kare))
assert S.DisplayStack() == [-8, -3, 6.5, 5]                       # slayt 15
sat.append(('DisplayStack()', S.t, S.canli(), 'ekran, tepeden aşağı: $-8$, $-3$, 6.5, 5'))
assert S.Top() == -8 and S.top_ == 2
sat.append(('Top()', S.t, S.canli(), r'ekran: \texttt{Top: -8}, silinmez'))
kare = [(r'Top() \textrm{$\to$} $-8$', S.durum(), 'tepe')]
assert S.Pop() == -8 and S.top_ == 2
kare.append((r'Pop() \textrm{$\to$} $-8$', S.durum(), None))
sat.append(('Pop()', S.t, S.canli(), '$-8$ çıktı'))
assert S.Top() == -3
sat.append(('Top()', S.t, S.canli(), r'ekran: \texttt{Top: -3}'))
cik = []
while not S.IsEmpty():
    cik.append(S.Pop())
    kare.append((f'Pop() \\textrm{{$\\to$}} {m(sayi(cik[-1]))}', S.durum(), None))
assert cik == [-3, 6.5, 5] and S.t == -1
sat.append((r'while (!IsEmpty()) Pop()', S.t, S.canli(), '$-3$, 6.5, 5 sırayla çıktı'))
assert S.DisplayStack() == []
sat.append(('DisplayStack()', S.t, S.canli(), r'yalnız \texttt{top -->} ve alt çizgi'))
yaz('main_pop', dizi_yigin(kare))
yaz('main_tablo', '\\begin{tabularx}{\\linewidth}{l c l X}\n\\toprule Komut & top & values[0..top] & Ne oldu?\\\\\\midrule\n'
    + '\n'.join(f"\\texttt{{{a}}} & ${t}$ & {', '.join(m(sayi(v)) for v in c) or 'boş'} & {n}\\\\" for a, t, c, n in sat) + '\n\\bottomrule\\end{tabularx}')

# Push ve Pop içindeki iki adım; ++ ve -- yanlış yere yazılırsa
P = DiziYigin(4)
for x in (5, 6.5, -3):
    P.Push(x)
once = P.durum()
P.Push(-8)
i1, i2 = P.iz[-2], P.iz[-1]
yaz('push_adim', dizi_yigin([('önce', once, 'tepe'), (r'1) ++top', i1, None), (r'2) values[top] = $-8$', i2, 'yeni')], ara=44, satirda=3))
assert i1['values'][3] is None and i2['values'][3] == -8
P.Pop()
i1, i2 = P.iz[-2], P.iz[-1]
yaz('pop_adim', dizi_yigin([(r'1) $-8$ okunur', i1, 'tepe'), (r'2) top-{}-', i2, None)], ara=44, satirda=3))
D = DiziYigin(4)                                                     # dolu yığına ekleme
for x in (1, 2, 3, 4):
    D.Push(x)
D.Push(5)
assert [k['satir'] for k in D.iz] == [1, 2] and D.canli() == [1, 2, 3, 4]
for n in range(0, 9):                                                # DisplayStack: 3n+4
    D = DiziYigin(10)
    for x in range(n):
        D.Push(x)
    D.DisplayStack()
    assert D.top_ == 3 * n + 4

# ================================================================== 4. Bağlantılı liste ile yığın: slayt 17
L = ListeYigin()
kare = [('Stack stack', dict(L.durum()), None)]
for x in (5.0, 6.5, -3.0, -8.0):
    onc = L.durum()
    L.Push(x)
    assert L.top_ == 13
    kare.append((f'Push({m(sayi(x))})', dict(L.durum(), yeni=L.iz[-1]['yeni']), None))
    son_push = [dict(k) for k in L.iz]
yaz('bag_push', bag_yigin(kare[1:]))
yaz('bag_bos', bag_yigin(kare[:1], kat=1))
yaz('bag_push_adim', bag_yigin([(r'newNode = new Node\\newNode$\to$data = $-8$', son_push[0], None), (r'newNode$\to$next = head', son_push[1], son_push[0]),
                                (r'head = newNode', son_push[2], son_push[1])], ara=52, satirda=3))
assert L.DisplayStack() == [-8, -3, 6.5, 5, 'Number of nodes in the list: 4'] and L.Top() == -8
assert L.Pop() == -8 and L.top_ == 13 and L.Top() == -3
iz = [k for k in L.iz]
L2 = ListeYigin()
for x in (5.0, 6.5, -3.0, -8.0):
    L2.Push(x)
L2.Pop()
z = L2.iz
yaz('bag_pop_adim', bag_yigin([(r'val = head$\to$data\\val = $-8$', z[1], None), (r'head = currNode$\to$next', z[2], z[1]), (r'delete currNode\\return $-8$', z[3], None)], ara=52, satirda=3))
while not L.IsEmpty():
    L.Pop()
assert L.DisplayStack() == ['Number of nodes in the list: 0']

# ================================================================== 5. Parantez kontrolü (slayt 18, video 11 16:20-19:35)
ES = {')': '(', ']': '[', '}': '{'}


def parantez(metin):
    """kareler: (satır, k, yığın, çıkan, T). Dönen: DOGRU / uyusmaz / fazla / kapanmamis"""
    S, iz, T = [], [], 0

    def d(satir, k, islem, cikan=None):
        nonlocal T
        T += islem
        iz.append(dict(satir=satir, k=k, S=list(S), cikan=cikan, T=T))
    d(1, -1, 0)
    T += 1                                        # i = 0
    for k, c in enumerate(metin):
        T += 2                                    # i < n ve c = metin[i]
        if c in '([{':
            S.append(c)
            d(5, k, 2)
        elif c in ES:
            if not S:
                d(7, k, 4)
                return 'fazla', iz
            a = S.pop()
            if a != ES[c]:
                d(9, k, 6, a)
                return 'uyusmaz', iz
            d(8, k, 5, a)
        else:
            d(6, k, 2)
        T += 1                                    # i++
    T += 1                                        # son i < n
    if S:
        d(10, len(metin), 2)
        return 'kapanmamis', iz
    d(11, len(metin), 2)
    return 'DOGRU', iz


def PT(metin):
    return parantez(metin)[1][-1]['T']


assert parantez('[()]')[0] == 'DOGRU' and parantez('[(])')[0] == 'uyusmaz'      # slayt 18
HOCA, DUZ = '(){(){)}', '(){(){}}'                                               # main() { for(...) { ) }
assert parantez(HOCA)[0] == 'uyusmaz' and parantez(HOCA)[1][-1]['k'] == 6 and parantez(DUZ)[0] == 'DOGRU'
assert parantez('())')[0] == 'fazla' and parantez('(()')[0] == 'kapanmamis'
# satır sayımı: i < n ve i++ dışında açma 3,4,5 / kapama 3,4,6,7,8,9 / başka 3,4,6  -> en kötü 13n/2 + 4, en iyi 7
for n in range(1, 7):
    en = max(PT(''.join(p)) for p in product('([])x', repeat=n))
    if n % 2 == 0:
        assert en == 13 * n // 2 + 4, (n, en)
    assert min(PT(''.join(p)) for p in product('([])x', repeat=n)) == 7
q = lambda c: {'{': r'\{', '}': r'\}'}.get(c, c)


def par_kare(metin, bas=0):
    k = []
    for z in parantez(metin)[1][1:]:
        if z['k'] >= len(metin):
            continue
        c = metin[z['k']]
        S = [f'\\texttt{{{q(s)}}}' for s in z['S']]
        if c in ES:
            ok = z['cikan'] == ES[c]
            alt = f"pop \\texttt{{{q(z['cikan'])}}}\\\\" + (r'\textcolor{yesil}{eşi}' if ok else r'\vurg{eşi değil}') if z['cikan'] else r'\vurg{yığın boş}'
            k.append((q(c), S, alt, None))
        else:
            k.append((q(c), S, 'push', YENI))
    return k


yaz('par_hoca', torba(par_kare(HOCA), satirda=7, kat=3, ara=22))
yaz('par_duz', torba(par_kare(DUZ)[5:], satirda=7, kat=3, ara=22))
yaz('par_slayt_d', torba(par_kare('[()]'), satirda=4, kat=2, ara=24))
yaz('par_slayt_y', torba(par_kare('[(])'), satirda=4, kat=2, ara=24))


def par_tablo(metin):
    r = []
    for z in parantez(metin)[1][1:]:
        if z['k'] >= len(metin):
            r.append(f"\\textit{{son}} & & {'boş' if not z['S'] else ' '.join(chr(92) + 'texttt{' + q(s) + '}' for s in z['S'])} & {'yığın boş, kontrol geçildi' if not z['S'] else r'yığın boş değil, HATA'}\\\\")
            continue
        c, a = metin[z['k']], z['cikan']
        is_ = 'açma, push' if c not in ES else f'kapama, pop \\texttt{{{q(a)}}}'
        so = '' if c not in ES else 'eşi, devam' if a == ES[c] else r'\vurg{eşi değil, HATA}'
        r.append(f"\\texttt{{{q(c)}}} & {is_} & {' '.join(chr(92) + 'texttt{' + q(s) + '}' for s in z['S']) or 'boş'} & {so}\\\\")
    return '\\begin{tabular}{c l l l}\n\\toprule Okunan & İşlem & Yığın (alt$\\to$tepe) & Sonuç\\\\\\midrule\n' + '\n'.join('{}' + x for x in r) + '\n\\bottomrule\\end{tabular}'


yaz('par_tablo', par_tablo(HOCA))
yaz('par_dene', par_tablo('{[()(])}'))
assert parantez('{[()(])}')[0] == 'uyusmaz'

# ================================================================== 6. Sonek ifade (slayt 19-20)
OP = {'+': lambda a, b: a + b, '-': lambda a, b: a - b, '*': lambda a, b: a * b, '/': lambda a, b: a / b}
TX = {'*': r'\times ', '/': '/', '+': '+', '-': '-'}
OK = {'*': r'$\times$', '/': '/', '+': '+', '-': '$-$'}


def postfix(ifade):
    """kareler: satır, k, yığın, çıkanlar (ilk çıkan önce), T"""
    toks = ifade.split()
    S, iz, T = [], [], 0

    def d(satir, k, islem, pop=()):
        nonlocal T
        T += islem
        iz.append(dict(satir=satir, k=k, S=list(S), pop=list(pop), T=T))
    d(1, -1, 0)
    T += 1
    for k, t in enumerate(toks):
        T += 2
        if t not in OP:
            S.append(float(t))
            d(5, k, 2)
        else:
            if len(S) < 2:
                d(6, k, 1)
                return None, iz
            b = S.pop()
            d(7, k, 2, [b])
            a = S.pop()
            d(8, k, 1, [b, a])
            S.append(round(OP[t](a, b), 10))
            d(9, k, 1)
        T += 1
    T += 1
    d(10, len(toks), 1)
    return (S[-1] if len(S) == 1 else None), iz


SL, SV = '6 5 2 3 + 8 * + 3 + *', '5 6 8 * + 7 6 2 / - 3 * -'
Y21 = '0 5 1 * + 2 5 4 - + 5 * -'
assert postfix(SL)[0] == 288 and postfix(SV)[0] == 41 and postfix(Y21)[0] == -10
assert abs(postfix('4.99 1.06 * 5.99 + 6.99 1.06 * +')[0] - (4.99 * 1.06 + 5.99 + 6.99 * 1.06)) < 1e-9
for e in (SL, SV, Y21):
    assert postfix(e)[1][-1]['T'] == 6 * len(e.split()) + 2
durum = [' '.join(sayi(v) for v in z['S']) for z in postfix(SL)[1] if z['satir'] in (5, 9)]
assert durum == ['6', '6 5', '6 5 2', '6 5 2 3', '6 5 5', '6 5 5 8', '6 5 40', '6 45', '6 45 3', '6 48', '288']     # slayt 20


def post_adim(ifade):
    toks = ifade.split()
    iz = postfix(ifade)[1]
    r = []
    for n, z in enumerate(iz):
        if z['satir'] == 5:
            r.append((toks[z['k']], None, [sayi(v) for v in z['S']]))
        elif z['satir'] == 9:
            b, a = iz[n - 1]['pop']
            r.append((toks[z['k']], (sayi(a), sayi(b), sayi(z['S'][-1])), [sayi(v) for v in z['S']]))
    return r


def par_ic(x):
    return f'({x})' if x.startswith('-') else x


def post_kare(ifade):
    k = []
    for t, h_, S in post_adim(ifade):
        alt = 'push' if h_ is None else f'${h_[0]}{TX[t]}{par_ic(h_[1])}={h_[2]}$'
        k.append((OK.get(t, t), S, alt, YENI))
    return k


def post_tablo(ifade):
    r = []
    for t, h_, S in post_adim(ifade):
        if h_ is None:
            r.append(f"{t} & sayı, push & & {', '.join(m(s) for s in S)}\\\\")
        else:
            a, b, c = h_
            r.append(f"{OK[t]} & pop {m(b)}, pop {m(a)} & ${a}{TX[t]}{par_ic(b)}={c}$ & {', '.join(m(s) for s in S)}\\\\")
    r[-1] = r[-1].rsplit('& ', 1)[0] + '& \\textbf{' + r[-1].rsplit('& ', 1)[1][:-2] + '}\\\\'
    return ('\\begin{tabular}{c l l l}\n\\toprule Okunan & Yapılan & Hesap & Yığın (alt$\\to$tepe)\\\\\\midrule\n' + '\n'.join(r) + '\n\\bottomrule\\end{tabular}')


for ad, e in (('slayt', SL), ('ornek', SV), ('y21', Y21)):
    yaz(f'post_{ad}', torba(post_kare(e), satirda=6 if ad == 'slayt' else 7, ara=25 if ad == 'slayt' else 23))
    yaz(f'post_{ad}_tab', post_tablo(e))
# tek bir işlem gelince: 6 5 2 3 iken +
yaz('post_islem', torba([(None, ['6', '5', '2', '3'], r'\texttt{+} geldi', TEPE), (None, ['6', '5', '2'], r'b = pop() = 3\\ilk çıkan, \textbf{sağ}', TEPE),
                         (None, ['6', '5'], r'a = pop() = 2\\ikinci çıkan, \textbf{sol}', None), (None, ['6', '5', '5'], r'$2+3=5$\\push', YENI)], satirda=4, ara=36))
# 02'deki mevcut çözümlerle karşılaştır (yığın sütunları)
import re


def sutun(ad):
    s = (HERE / ad).read_text(encoding='utf-8')
    return [x.strip() for x in re.findall(r'^\d+ & .*? & ([^&]*?)\\\\', s, re.M)]


for ad, e in (('v2021_q3.tex', Y21), ('ornek_postfix.tex', SV)):
    assert sutun(ad) == [', '.join(S) for _, _, S in post_adim(e)], ad


class Dug:
    def __init__(self, v, l=None, r=None):
        self.v, self.l, self.r = v, l, r


def agac(ifade):
    S = []
    for t in ifade.split():
        if t in OP:
            b = S.pop()
            S.append(Dug(t, S.pop(), b))
        else:
            S.append(Dug(t))
    assert len(S) == 1
    return S[0]


def ic(d):
    return d.v if d.l is None else f'({ic(d.l)}{TX[d.v]}{ic(d.r)})'


def on(d):
    return [d.v] + on(d.l) + on(d.r) if d.l else [d.v]


def forest(d):
    v = OK.get(d.v, d.v)
    return f'[{v}' + (f' {forest(d.l)} {forest(d.r)}' if d.l else '') + ']'


for ad, e in (('ornek', SV), ('y21', Y21)):
    t = agac(e)
    yaz(f'agac_{ad}', '\\begin{forest} ag ' + forest(t) + ' \\end{forest}')
    yaz(f'infix_{ad}', '$' + ic(t) + '$', True)
    yaz(f'onek_{ad}', ' '.join(OK.get(x, x) for x in on(t)), True)
    assert abs(eval(ic(t).replace(r'\times ', '*')) - postfix(e)[0]) < 1e-9
assert on(agac(Y21)) == '- + 0 * 5 1 * + 2 - 5 4 5'.split()

# hocanın halkaları (video 11, 21:27-22:50): 6*((5+((2+3)*8))+3)
o = []
x, yer = 0, []
for c in '6 * ( ( 5 + ( ( 2 + 3 ) * 8 ) ) + 3 )'.split():
    g_ = 4.6 if c in '()' else 6.4
    x += g_ / 2
    yer.append(x)
    o.append(f'\\node[font=\\large] at ({f1(x)},0) {{{OK.get(c, c)}}};')
    x += g_ / 2
renk = ['yesil', 'turuncu', 'ana', 'violet', 'vurgu']
for i, (a, b) in enumerate([(7, 11), (6, 14), (3, 15), (2, 18), (0, 18)]):
    h_ = 3.4 + i * 2
    xa, xb = yer[a] - 1.9, yer[b] + 1.9 + (2.2 if i == 4 else 0)
    if i == 4:
        xa -= 2.4
    o.append(f'\\draw[{renk[i]},thick,rounded corners=2mm] ({f1(xa)},{f1(-h_)}) rectangle ({f1(xb)},{f1(h_)});')
    o.append(f"\\node[circle,fill={renk[i]},text=white,minimum size=4.4mm,font=\\scriptsize\\bfseries] at ({f1(xb - 6)},{f1(-h_ if i % 2 == 0 else h_)}) {{{i + 1}}};")
yaz('halkalar', tikz(o))


# ================================================================== 7. Kuyruk çizimleri: şerit ve halka
def serit(d, X, Y, w=9, h=6.6, yeni=None, soluk=True, front=True, tas=3):
    o, n = [], len(d['values'])
    canli = {(d['front'] + i) % n for i in range(d['c'])}
    for i, v in enumerate(d['values']):
        cx = X + i * w + w / 2
        ic_ = '' if v is None else m(v) if i in canli else f'\\textcolor{{gri!55}}{{{m(v)}}}' if soluk else ''
        r = YENI if i == yeni else NOR if i in canli else 'white'
        o.append(f"\\node[draw={'black' if i in canli else 'gri!60'},fill={r},minimum width={w}mm,minimum height={h}mm] at ({f1(cx)},{f1(Y)}) {{{ic_}}};")
        o.append(f'\\node[text=gri,font=\\scriptsize] at ({f1(cx)},{f1(Y + h / 2 + 2)}) {{{i}}};')
    f, r = d['front'], d['rear']
    ayni = f == r
    for ad, i, renk_, dx in (('front', f, 'ana', -2 if ayni else 0), ('rear', r, 'turuncu', 2 if ayni else 0)):
        if ad == 'front' and not front:
            continue
        cx = X + i * w + w / 2 + dx
        if i >= n:
            cx = X + n * w + w / 2
        o.append(f'\\draw[->,{renk_},thick] ({f1(cx)},{f1(Y - h / 2 - 4)})--({f1(cx)},{f1(Y - h / 2 - .4)});')
        yan = {True: ('north east', 1.5) if ad == 'front' else ('north west', -1.5), False: ('north', 0)}[ayni]
        if not ayni and abs(f - r) == 1 and w < 10:
            yan = ('north east', 3) if (ad == 'front') == (f < r) else ('north west', -3)
        o.append(f'\\node[text={renk_},font=\\scriptsize\\bfseries,anchor={yan[0]}] at ({f1(cx + yan[1])},{f1(Y - h / 2 - 4.4)}) {{{ad}}};')
    return o


import math


def pol(aci, r, X, Y):
    t = math.radians(aci)
    return f'({f1(X + r * math.cos(t))},{f1(Y + r * math.sin(t))})'


def halka(d, X, Y, bas, r1=10, r2=18, yeni=None, eski=None, orta=None):
    """0. hücre üstte, indeksler saat yönünde artar. eski: önceki durum; 9'dan 0'a geçen işaretçi kırmızı yayla gösterilir."""
    n = len(d['values'])
    canli = {(d['front'] + i) % n for i in range(d['c'])}
    o, adm = [], 360 / n
    aci = lambda i: 90 - i * adm                    # hücrenin ortası
    for i, v in enumerate(d['values']):
        a1, a2 = aci(i) + adm / 2, aci(i) - adm / 2
        r = YENI if i == yeni else NOR if i in canli else 'white'
        o.append(f'\\draw[fill={r}] {pol(a1, r1, X, Y)} arc[start angle={f1(a1)},end angle={f1(a2)},radius={r1}mm]--{pol(a2, r2, X, Y)} arc[start angle={f1(a2)},end angle={f1(a1)},radius={r2}mm]--cycle;')
        o.append(f'\\node[text=gri,font=\\tiny] at {pol(aci(i), r1 - 2, X, Y)} {{{i}}};')
        if v is not None:
            o.append(f"\\node{'' if i in canli else '[text=gri!55]'} at {pol(aci(i), (r1 + r2) / 2, X, Y)} {{{m(v)}}};")
    for ad, renk_, s in (('front', 'ana', 1), ('rear', 'turuncu', -1)):
        i = d[ad]
        if i < 0:
            continue
        a = aci(i) + (adm * .22 * s if d['front'] == d['rear'] else 0)
        o.append(f'\\draw[->,{renk_},very thick] {pol(a, r2 + 5.5, X, Y)}--{pol(a, r2 + .5, X, Y)};')
        c, sn = math.cos(math.radians(a)), math.sin(math.radians(a))
        cap = ('west' if c > .35 else 'east' if c < -.35 else ('west' if s < 0 else 'east') if d['front'] == d['rear'] or abs(aci(d['front']) - aci(d['rear'])) in (adm, 360 - adm) else ('south' if sn > 0 else 'north'))
        o.append(f'\\node[text={renk_},font=\\scriptsize\\bfseries,anchor={cap}] at {pol(a, r2 + 6.6, X, Y)} {{{ad}}};')
        if eski and eski[ad] == n - 1 and i == 0:
            o.append(f'\\draw[->,vurgu,very thick] {pol(aci(n - 1), r2 + 2.6, X, Y)} arc[start angle={f1(aci(-1))},end angle={f1(aci(0) + 5)},radius={r2 + 2.6}mm];')
    ort = orta or f"{d['c']} eleman"
    o.append(f'\\node[align=center,font=\\scriptsize] at ({f1(X)},{f1(Y)}) {{{ort}}};')
    o.append(f'\\node[align=center,anchor=north] at ({f1(X)},{f1(Y - r2 - (13 if any(d[a_] >= 0 and math.sin(math.radians(aci(d[a_]))) < -.7 for a_ in ('front', 'rear')) else 6))}) {{{bas}}};')
    return o


# --- kuyruk fikri (slayt 23): 3 8 5 7
yaz('fikir', tikz([r'\draw[thick] (0,4)--(58,4) (0,-4)--(58,-4);'] + [f'\\node[draw,fill=acik,minimum width=10mm,minimum height=6.4mm] at ({9 + i * 13},0) {{{v}}};' for i, v in enumerate([3, 8, 5, 7])]
              + [r'\draw[->,turuncu,very thick] (-2,0)--(-14,0);\node[anchor=east,align=right] at (-15,0) {\texttt{Dequeue}\\önden çıkar};',
                 r'\draw[->,yesil,very thick] (72,0)--(60,0);\node[anchor=west,align=left] at (73,0) {\texttt{Enqueue}\\arkaya eklenir};',
                 r'\node[text=ana,font=\footnotesize\bfseries] at (9,-7) {ön (front)};\node[text=turuncu,font=\footnotesize\bfseries] at (48,-7) {arka (rear)};']))

# --- tasarım 1: toy (slayt 26-27, video 11 32:45)
Q = DiziKuyruk(3, 1)
ust, alt = [('boş', Q.durum(), None)], []
tab = [('başlangıç', Q.durum(), r'front $=0$, rear $=-1$: boş')]
for x in (3, 6, 9):
    assert Q.Enqueue(x)
    ust.append((f'Enqueue({x})', Q.durum(), Q.rear))
    tab.append((f'Enqueue({x})', Q.durum(), {3: 'rear bir ilerledi', 6: '', 9: 'rear son hücrede: dolu'}[x]))
assert Q.Enqueue(5) is False
tab.append(('Enqueue(5)', Q.durum(), r'\vurg{kuyruk dolu}, eklenmez'))
for x, nn in ((3, '6 ve 9 birer öne kaydı'), (6, '9 öne kaydı'), (9, 'yine boş')):
    assert Q.Dequeue() == x
    alt.append((f'Dequeue() $\\to$ {x}', Q.durum(), None))
    tab.append((f'Dequeue() \\textrm{{$\\to$ {x}}}', Q.durum(), nn))
o = []
for sira, kk in enumerate((ust, alt)):
    for i, (b, d, y) in enumerate(kk):
        X, Y = i * 42, -sira * 30
        o += serit(d, X, Y, w=9, yeni=y)
        o.append(f"\\node[font=\\footnotesize{'' if 'bo' in b else chr(92) + 'ttfamily'}] at ({f1(X + 13.5)},{f1(Y + 9.5)}) {{{b}}};")
yaz('toy', tikz(o))
yaz('toy_tablo', '\\begin{tabularx}{\\linewidth}{l c c c c c X}\n\\toprule İşlem & [0] & [1] & [2] & front & rear & Ne oldu?\\\\\\midrule\n'
    + '\n'.join(f"\\texttt{{{a}}} & {' & '.join('' if v is None else str(v) for v in d['values'])} & {d['front']} & ${d['rear']}$ & {n}\\\\" if a != 'başlangıç' else
                f"{a} & & & & 0 & $-1$ & {n}\\\\" for a, d, n in tab) + '\n\\bottomrule\\end{tabularx}')
for n in range(1, 30):                              # Dequeue: n-1 kaydırma, toplam 3n+3
    Q = DiziKuyruk(30, 1)
    for x in range(n):
        Q.Enqueue(x)
    assert Q.top_ == 4
    Q.Dequeue()
    assert sum(k['satir'] == 8 for k in Q.iz) == n - 1 and Q.top_ == 3 * n + 3, (n, Q.top_)
# kaydırma: 5 elemanlı kuyrukta 3 çıkınca
o = []
veri = [3, 8, 5, 7, 2]
o += serit(dict(values=veri, front=0, rear=4, c=5), 0, 0, w=11)
o += serit(dict(values=veri[1:] + [None], front=0, rear=3, c=4), 0, -31, w=11)
o.append(r'\draw[->,vurgu,very thick] (-1,0)--(-11,0);\node[text=vurgu,anchor=east] at (-12,0) {3 çıktı};')
for i in range(1, 5):
    o.append(f'\\draw[->,vurgu,thick] ({f1(i * 11 + 5.5 - (2.6 if i in (0, 4) else 0))},-3.6)--({f1((i - 1) * 11 + 5.5 + (2.6 if i == 1 else 0))},-23.6);')
o.append(r'\node[anchor=west,align=left] at (60,-15) {5 eleman varken\\4 kaydırma};')
yaz('toy_kay', tikz(o))

# --- tasarım 2: iki indeks (slayt 28)
Q = DiziKuyruk(9, 2)
o, beklenen = [], ['XXXXOOOOO', 'OXXXXOOOO', 'OOXXXXXOO', 'OOOOXXXXX']
for _ in range(4):
    Q.Enqueue('X')
adimlar = [('başlangıç', 0, 0), ('1 Dequeue, 1 Enqueue', 1, 1), ('1 Dequeue, 2 Enqueue', 1, 2), ('2 Dequeue, 2 Enqueue', 2, 2)]
for i, (b, dq, eq) in enumerate(adimlar):
    for _ in range(dq):
        assert Q.Dequeue()
    for _ in range(eq):
        assert Q.Enqueue('X')
    d = Q.durum()
    assert ''.join('X' if d['front'] <= j <= d['rear'] else 'O' for j in range(9)) == beklenen[i]
    o += serit(d, 0, -i * 19, soluk=False)
    o.append(f'\\node[anchor=west] at (86,{f1(-i * 19)}) {{{b}}};')
assert Q.Enqueue('X') is False and Q.c == 5
yaz('iki', tikz(o))
Q = DiziKuyruk(9, 2)
Q.Enqueue(1)
assert Q.top_ == 4
Q.Dequeue()
assert Q.top_ == 4

# --- tasarım 3: slayt 29
Q = DiziKuyruk(9)
Q.values, Q.front, Q.rear, Q.c = [None] * 5 + [7, 9, 6, 3], 5, 8, 4
d1 = Q.durum()
Q.Enqueue(4)
d2 = Q.durum()
assert Q.values == [4, None, None, None, None, 7, 9, 6, 3] and Q.rear == 0
o = serit(d1, 0, 0) + serit(d2, 0, -24, yeni=0)
o.append(r'\node[anchor=west] at (85,0) {rear son hücrede, ön boş};\node[anchor=west] at (85,-24) {\texttt{Enqueue(4)}: rear $\to 0$};')
yaz('sl29', tikz(o))
yaz('sl29_halka', tikz(halka(d1, 0, 0, 'önce') + halka(d2, 74, 0, r'\texttt{Enqueue(4)}', yeni=0, eski=d1)))

# --- slayt 30, 10 hücre
Q = DiziKuyruk(10)
Q.values[8], Q.values[9], Q.front, Q.rear, Q.c = 2, 4, 8, 9, 2
adim = [('başlangıç', Q.durum(), None, None, '')]
for op, x in (('e', 1), ('e', 3), ('d', 2), ('d', 4), ('d', 1), ('d', 3)):
    onc = Q.durum()
    if op == 'e':
        assert Q.Enqueue(x)
        adim.append((f'\\texttt{{Enqueue({x})}}', Q.durum(), Q.rear, onc, ''))
    else:
        assert Q.Dequeue() == x
        adim.append((f'\\texttt{{Dequeue()}} $\\to {x}$', Q.durum(), None, onc, ''))
assert [(a[1]['front'], a[1]['rear']) for a in adim] == [(8, 9), (8, 0), (8, 1), (9, 1), (0, 1), (1, 1), (2, 1)]      # slayt 30
assert Q.IsEmpty()
for ad, bas_, son_ in (('a', 0, 3), ('b', 3, 5), ('c', 5, 7)):
    o = []
    for i, (b, d, y, e, _) in enumerate(adim[bas_:son_]):
        o += halka(d, i * 66, 0, b, yeni=y, eski=e)
    yaz(f'halka30_{ad}', tikz(o))
r = []
nt = ['', 'rear başa sardı', '', '', 'front başa sardı', 'front $=$ rear: tek eleman', 'boş: front, rear\'ın bir önünde']
for (b, d, *_), n in zip(adim, nt):
    canli = {(d['front'] + i) % 10 for i in range(d['c'])}
    h_ = ' & '.join('' if v is None else str(v) if i in canli else f'\\textcolor{{gri!60}}{{{v}}}' for i, v in enumerate(d['values']))
    ku = ', '.join(str(d['values'][(d['front'] + i) % 10]) for i in range(d['c'])) or 'boş'
    r.append(f"{b} & {h_} & {d['front']} & {d['rear']} & {ku}{' & ' + n}\\\\")
yaz('sl30_tablo', '{\\setlength{\\tabcolsep}{3pt}\\begin{tabular}{l *{10}{c} c c l l}\n\\toprule İşlem & ' + ' & '.join(map(str, range(10))) + ' & front & rear & Kuyruk & \\\\\\midrule\n' + '\n'.join(r) + '\n\\bottomrule\\end{tabular}}')

# --- boş mu dolu mu
bos = Q.durum()
bos['values'] = [None] * 10
dolu = DiziKuyruk(10)
dolu.front, dolu.rear = 2, 1
for _ in range(10):
    dolu.Enqueue(random.randrange(10, 99))
dolu.values = [55, 31, 20, 14, 62, 47, 18, 73, 26, 90]
assert (dolu.front, dolu.rear, dolu.c) == (bos['front'], bos['rear'], 10) and dolu.IsFull()
yaz('bos_dolu', tikz(halka(bos, 0, 0, r'\textbf{boş}: front $=2$, rear $=1$', orta='counter\\\\$=0$') + halka(dolu.durum(), 74, 0, r'\textbf{dolu}: front $=2$, rear $=1$', orta='counter\\\\$=10$')))

# --- main, slayt 39
Q = DiziKuyruk(5)
hal, st_ = [], []
st_.append(('Queue queue(5)', Q.durum(), 'boş kuyruk'))
for x in range(5):
    assert Q.Enqueue(x) and Q.top_ == 5
    if x in (0, 4):
        hal.append((f'\\texttt{{Enqueue({x})}}', Q.durum(), Q.rear, None))
st_.append(('Enqueue(0), ..., Enqueue(4)', Q.durum(), 'rear 0, 1, 2, 3, 4 oldu'))
assert Q.Enqueue(5) is False
st_.append(('Enqueue(5)', Q.durum(), r'ekran: \texttt{Error: the queue is full.}'))
assert Q.DisplayQueue() == [0, 1, 2, 3, 4]
st_.append(('DisplayQueue()', Q.durum(), 'ekran: 0 1 2 3 4'))
assert Q.Dequeue() == 0 and Q.top_ == 5
hal.append((r'\texttt{Dequeue()} $\to 0$', Q.durum(), None, None))
st_.append(('Dequeue(value)', Q.durum(), r'ekran: \texttt{Retrieved element = 0}'))
assert Q.DisplayQueue() == [1, 2, 3, 4]
st_.append(('DisplayQueue()', Q.durum(), 'ekran: 1 2 3 4'))
onc = Q.durum()
assert Q.Enqueue(7) and Q.rear == 0
hal.append((r'\texttt{Enqueue(7)}', Q.durum(), 0, onc))
st_.append(('Enqueue(7)', Q.durum(), r'$(4+1)\,\%\,5=0$, başa sardı'))
assert Q.DisplayQueue() == [1, 2, 3, 4, 7]                                                                       # slayt 44
st_.append(('DisplayQueue()', Q.durum(), 'ekran: 1 2 3 4 7'))
o = []
for i, (b, d, y, e) in enumerate(hal):
    o += halka(d, (i % 2) * 70, -(i // 2) * 63, b, yeni=y, eski=e)
yaz('main_halka', tikz(o))


def hucre(d):
    canli = {(d['front'] + i) % len(d['values']) for i in range(d['c'])}
    return ' '.join('--' if v is None else str(v) if i in canli else f'\\textcolor{{gri!60}}{{{v}}}' for i, v in enumerate(d['values']))


yaz('main_kuyruk', '\\begin{tabularx}{\\linewidth}{l c c c l X}\n\\toprule Komut & front & rear & counter & values & Ne oldu?\\\\\\midrule\n'
    + '\n'.join(f"\\texttt{{{a}}} & {d['front']} & ${d['rear']}$ & {d['c']} & {hucre(d)} & {n}\\\\" for a, d, n in st_) + '\n\\bottomrule\\end{tabularx}')
yaz('mod', '\\begin{tabular}{c c c}\n\\toprule Eski rear & rear $+$ 1 & (rear $+$ 1) \\% 10\\\\\\midrule\n'
    + '\n'.join(f'{r_} & {r_ + 1} & {(r_ + 1) % 10 if r_ != 9 else r"{}" + chr(92) + "vurg{0}"}\\\\' for r_ in (0, 3, 8, 9)) + '\n\\bottomrule\\end{tabular}')
for n in range(0, 10):
    Q = DiziKuyruk(10)
    for x in range(n):
        Q.Enqueue(x)
    Q.DisplayQueue()
    assert Q.top_ == 7 * n + 3


# ================================================================== 8. Bağlantılı liste ile kuyruk
def bag_kuyruk(d, onc=None, bas='', no='', kayip=False, dizi=None):
    """front ve rear kutuları düğümlerin üstünde. Değişen işaretçi kırmızı, eskisi kesik gri."""
    o, mem = [], d['mem']
    ara = 27
    sira = dizi or list(mem)
    x = {a: i * ara for i, a in enumerate(sira)}
    g = lambda a: r'\O' if a is None else a
    zinc, a = [], d['front']
    while a in mem and a not in zinc:
        zinc.append(a)
        a = mem[a][1]
    nx_ = len(sira) * ara
    ulas = d.get('sil')
    for a, (v, n) in mem.items():
        X = x[a]
        s, y = a == d.get('sil'), a == d.get('yeni')
        r = SIL if s else YENI if y else TEPE if a == d.get('nn') and d.get('nn') else 'vurgu!15' if kayip and a not in zinc else 'white'
        ek = ',dashed,draw=gri,text=gri' if s else ''
        o.append(f'\\node[draw,fill={r},minimum width={DW}mm,minimum height={HH}mm{ek}] at ({f1(X + DW / 2)},0) {{{m(v)}}};')
        o.append(f'\\node[draw,fill={r},minimum width={PW}mm,minimum height={HH}mm,font=\\footnotesize\\ttfamily{ek}] at ({f1(X + DW + PW / 2)},0) {{{g(n)}}};')
        o.append(f'\\node[text=ana,font=\\scriptsize\\ttfamily\\bfseries] at ({f1(X + (DW + PW) / 2)},-5.4) {{{a}}};')
        if s:
            o.append(f'\\draw[vurgu,thick] ({f1(X)},{f1(-HH / 2)})--({f1(X + DW + PW)},{f1(HH / 2)}) ({f1(X)},{f1(HH / 2)})--({f1(X + DW + PW)},{f1(-HH / 2)});')
        eski = onc['mem'][a][1] if onc and a in onc['mem'] else n
        stil = 'vurgu,very thick' if eski != n else 'gri,dashed' if s else 'semithick'
        if n is None:
            continue
        if n in x:
            if n == a:
                o.append(f'\\draw[->,{stil}] ({f1(X + DW + PW)},0)--++(4,0)--++(0,-9)-|({f1(X + 2)},{f1(-HH / 2)});')
            else:
                o.append(f'\\draw[->,{stil}] ({f1(X + DW + PW)},0)--({f1(x[n])},0);')
    yer = {}
    for ad, kay in (('front', -5.5), ('rear', 5.5)):
        a = d[ad]
        e = onc[ad] if onc else a
        temel = e if e in x else a if a in x else None
        bx = (x[temel] + (DW + PW) / 2 if temel in x else 0 if ad == 'front' else 22) + (kay if d['front'] == d['rear'] or (onc and onc['front'] == onc['rear']) or temel is None else 0)
        yer[ad] = bx
        c = 'ana' if ad == 'front' else 'turuncu'
        o.append(f'\\node[draw={c},thick,minimum width=8mm,minimum height=5.4mm,font=\\footnotesize\\ttfamily] at ({f1(bx)},14.5) {{{g(a)}}};')
        o.append(f'\\node[text={c},font=\\scriptsize\\bfseries] at ({f1(bx)},19) {{{ad}}};')
        if a != e and e in x:
            o.append(f'\\draw[->,gri,dashed] ({f1(bx)},11.8)--({f1(bx)},{f1(HH / 2)});')
        if a in x:
            hx = bx if a == e else x[a] + (DW + PW) / 2 + (kay if d['front'] == d['rear'] else 0)
            o.append(f"\\draw[->,{'vurgu,very thick' if a != e else c + ',thick'}] ({f1(bx + (2.5 if hx > bx + 1 else 0))},11.8)--({f1(hx)},{f1(HH / 2)});")
        elif a is not None:
            o.append(f'\\node[text=vurgu,font=\\scriptsize] at ({f1(bx)},9.4) {{silinmiş düğüm}};')
    if 'nn' in d and d['nn'] in x:
        X = x[d['nn']] + DW + PW - 2
        o.append(f'\\draw[->,violet,thick] ({f1(X)},-11)--({f1(X)},{f1(-HH / 2 - .3)});\\node[text=violet,font=\\footnotesize\\ttfamily] at ({f1(X)},-13) {{nextNode}};')
    no_ = f'\\textbf{{\\textcolor{{ana}}{{{no}}}}}\\enspace ' if no else ''
    o.append(f"\\node[anchor=west] at (-6,26) {{{no_}\\texttt{{{bas}}}\\quad\\textcolor{{gri}}{{counter $={d['c']}$}}}};")
    o.append(f'\\path ({f1(max(nx_, 40))},0);')
    return tikz(o)


K = ListeKuyruk()
assert K.Enqueue(8)
z = K.iz
assert K.top_ == 7
bosd = dict(mem={}, front=None, rear=None, c=0)
yaz('bk_bos', bag_kuyruk(bosd, None, 'Queue queue', ''))
yaz('bk_ilk', bag_kuyruk(z[3], z[1], r'front = newNode;\ rear = newNode', 'satır 5--6'))
K.Enqueue(5)
K.Enqueue(7)
z = K.iz
assert K.top_ == 7 and K.canli() == [8, 5, 7]
yaz('bk_enq3', bag_kuyruk(z[0], None, r'newNode = new Node;\ data = 7;\ next = NULL', 'satır 1--3'))
yaz('bk_enq9', bag_kuyruk(z[2], z[1], r'rear$\to$next = newNode', 'satır 9'))
yaz('bk_enq10', bag_kuyruk(z[3], z[2], 'rear = newNode', 'satır 10'))
yaz('bk_enq12', bag_kuyruk(z[4], None, r'counter++', 'satır 12'))
T_ = ListeKuyruk()
T_.Enqueue(8), T_.Enqueue(5), T_.Enqueue(7, ters=True)
z = T_.iz
assert T_.canli() == [8, 5] and T_.mem['A3'][1] == 'A3'
yaz('bk_ters10', bag_kuyruk(z[2], z[1], 'rear = newNode', 'önce', kayip=True))
yaz('bk_ters9', bag_kuyruk(z[3], z[2], r'rear$\to$next = newNode', 'sonra', kayip=True))
# Dequeue: hocanın kuyruğu 3 8 5 (video 11, 61:50)
K = ListeKuyruk()
for x in (3, 8, 5):
    K.Enqueue(x)
assert K.Dequeue() == 3 and K.canli() == [8, 5] and K.top_ == 7
z = K.iz
yaz('bk_deq7', bag_kuyruk(z[2], None, r'x = front$\to$data;\ nextNode = front$\to$next', 'satır 6--7'))
yaz('bk_deq8', bag_kuyruk(z[3], None, r'delete front', 'satır 8'))
yaz('bk_deq9', bag_kuyruk(z[4], z[3], r'front = nextNode', 'satır 9'))
yaz('bk_deq10', bag_kuyruk(z[6], None, r'counter-{}-;\ return true', 'satır 10--11'))
K.Dequeue(), K.Dequeue()
assert K.front is None and K.rear == 'A3' and K.IsEmpty()
yaz('bk_son', bag_kuyruk(dict(mem={}, front=None, rear='A3', c=0), None, 'son düğüm de silindi', ''))
assert K.Enqueue(4) and K.canli() == [4] and K.front == K.rear
# slayt 44: aynı main, bağlantılı kuyruk
K = ListeKuyruk()
for x in range(6):
    K.Enqueue(x)
assert K.DisplayQueue() == [0, 1, 2, 3, 4, 5] and K.top_ == 8 * 6 + 4
assert K.Dequeue() == 0 and K.DisplayQueue() == [1, 2, 3, 4, 5]
K.Enqueue(7)
assert K.DisplayQueue() == [1, 2, 3, 4, 5, 7]


# ================================================================== 9. Bozmadan gezmek
class Say:
    def __init__(self):
        self.t = self.log = 0

    def __call__(self, k=1):
        self.t += k
        return True


def YigindaVarMi(Y, no, s, iz=None):
    G, var = [], False
    kay = lambda satir, o=None: iz is not None and iz.append(dict(satir=satir, Y=list(Y), G=list(G), var=var, o=o, T=s.t))
    s(); kay(1)
    while s() and Y:
        kay(2)
        o = Y.pop(); G.append(o); s(2); kay(3, o)
        s()
        if o == no:
            var = True; s()
        kay(4, o)
    kay(2)
    while s() and G:
        o = Y.append(G.pop()); s(2); kay(6)
    s(); kay(7)
    return var


def KuyruktaVarMi(Q, no, s, iz=None):
    var, n = False, len(Q)
    kay = lambda satir, o=None, i=None: iz is not None and iz.append(dict(satir=satir, Q=list(Q), var=var, o=o, i=i, T=s.t))
    s(2); kay(1)
    s()
    for i in range(n):
        s(); kay(2, None, i)
        o = Q.pop(0); s(); kay(3, o, i)
        s()
        if o == no:
            var = True; s()
        kay(4, o, i)
        Q.append(o); s(); kay(5, None, i)
        s()
    s(); kay(2, None, n)
    s(); kay(6)
    return var


for n in range(1, 25):
    v = random.sample(range(100), n)
    for ara, ek in ((v[n // 2], 0), (777, -1)):
        s = Say(); Y = list(v)
        assert YigindaVarMi(Y, ara, s) == (ek == 0) and Y == v and s.t == 7 * n + 5 + ek
        s = Say(); Q_ = list(v)
        assert KuyruktaVarMi(Q_, ara, s) == (ek == 0) and Q_ == v and s.t == 5 * n + 6 + ek


def iki_yigin(kareler, satirda=4, ara=40, h=5.8, w=9, kat=3):
    o = []
    for k, (Yv, Gv, alt_, ryg) in enumerate(kareler):
        X, Y = (k % satirda) * ara, -(k // satirda) * (kat * h + 25)
        for j, (ad, S_) in enumerate((('Y', Yv), ('G', Gv))):
            cx = X + j * 14
            o.append(f"\\draw[very thick,{'ana' if j == 0 else 'turuncu'}] ({f1(cx - w / 2)},{f1(Y + kat * h + 1)})|-({f1(cx)},{f1(Y)})-|({f1(cx + w / 2)},{f1(Y + kat * h + 1)});")
            o.append(f"\\node[text={'ana' if j == 0 else 'turuncu'},font=\\footnotesize\\bfseries] at ({f1(cx)},{f1(Y - 3.4)}) {{{ad}}};")
            for i, v in enumerate(S_):
                r = YENI if ryg == ad and i == len(S_) - 1 else NOR
                o.append(f'\\node[draw,fill={r},minimum width={f1(w - 1.5)}mm,minimum height={f1(h - .5)}mm] at ({f1(cx)},{f1(Y + i * h + h / 2 + .3)}) {{{v}}};')
        if ryg:
            a, b = (0, 14) if ryg == 'G' else (14, 0)
            yy = Y + kat * h + 2.5
            o.append(f"\\draw[->,vurgu,thick] ({f1(X + a)},{f1(yy)}) to[bend {'left' if a < b else 'right'}=60] ({f1(X + b)},{f1(yy)});")
        o.append(f'\\node[align=center,anchor=north] at ({f1(X + 7)},{f1(Y - 7)}) {{{alt_}}};')
    return tikz(o)


iz = []
Y = [7, 4, 9]
assert YigindaVarMi(Y, 4, Say(), iz)
kare = [([7, 4, 9], [], 'başlangıç', None)]
for z in iz:
    if z['satir'] == 4:
        kare.append((z['Y'], z['G'], f"{z['o']} çıktı\\\\{z['o']} $=$ 4? " + (r'\textcolor{yesil}{\textbf{evet}}' if z['o'] == 4 else 'hayır'), 'G'))
yaz('yig_git', iki_yigin(kare))
yaz('yig_don', iki_yigin([(z['Y'], z['G'], f"{z['Y'][-1]} geri döndü", 'Y') for z in iz if z['satir'] == 6]))
iz = []
Q_ = [6, 2, 8, 5]
assert KuyruktaVarMi(Q_, 8, Say(), iz) and Q_ == [6, 2, 8, 5]
o = []


def sira_ciz(veri, X, Y, yeni=False, w=9):
    r = []
    for i, v in enumerate(veri):
        r.append(f"\\node[draw,fill={YENI if yeni and i == len(veri) - 1 else NOR},minimum width={w - 1}mm,minimum height=6mm] at ({f1(X + i * w)},{f1(Y)}) {{{v}}};")
    r.append(f'\\draw[thick,ana] ({f1(X - w / 2 - 1)},{f1(Y + 3.8)})--({f1(X + 4 * w - w / 2 + 1)},{f1(Y + 3.8)}) ({f1(X - w / 2 - 1)},{f1(Y - 3.8)})--({f1(X + 4 * w - w / 2 + 1)},{f1(Y - 3.8)});')
    return r


o += sira_ciz([6, 2, 8, 5], 0, 0)
o.append(r'\node[anchor=west] at (40,0) {başlangıç, $s=4$};\node[text=ana,font=\scriptsize\bfseries] at (0,6) {ön};\node[text=turuncu,font=\scriptsize\bfseries] at (27,6) {arka};')
k = 0
for a, b in zip(iz, iz[1:]):
    if a['satir'] == 4 and b['satir'] == 5:
        k += 1
        o += sira_ciz(b['Q'], 0, -11 * k, True)
        ev = r'\textcolor{yesil}{\textbf{evet}}' if a['o'] == 8 else 'hayır'
        o.append(f"\\node[anchor=west] at (40,{-11 * k}) {{{a['i'] + 1}. tur: {a['o']} çıktı, {a['o']} $=$ 8? {ev}, arkaya döndü}};")
yaz('kuy_don', tikz(o))

# ================================================================== 10. Farz edin ki soruları: kodu çalıştır, T'yi doğrula
class N:
    def __init__(self, o):
        self.o, self.sol, self.sag = o, None, None


def iaa(ogr):
    kok, h_ = None, 0
    for o in ogr:                                  # aynı ad sağa
        d, p, k = kok, None, 1
        while d:
            p, d, k = d, (d.sol if o[1] < d.o[1] else d.sag), k + 1
        if p is None:
            kok = N(o)
        elif o[1] < p.o[1]:
            p.sol = N(o)
        else:
            p.sag = N(o)
        h_ = max(h_, k)
    return kok, h_


def Ara(d, ad, no, s):
    while s() and d is not None:
        s(2)
        if d.o[1] == ad and d.o[0] == no:
            s()
            return d
        s()
        d = d.sol if ad < d.o[1] else d.sag
        s()
    s()
    return None


def soru_2021(fizik, biyo, s):
    kok, _ = iaa(biyo)
    G, c, Y = [], [], list(fizik)
    while s() and Y:
        o = Y.pop(); s()
        G.append(o); s()
        s()
        if Ara(kok, o[1], o[0], s):
            c.append(o); s()
    while s() and G:
        Y.append(G.pop()); s(2)
    assert Y == fizik
    return c


for _ in range(3000):                               # aynı adlı öğrencilerle
    hav = [(i, random.choice('ABCDE')) for i in range(12)]
    fz, by = random.sample(hav, random.randrange(0, 9)), random.sample(hav, random.randrange(0, 9))
    s = Say()
    c = soru_2021(fz, by, s)
    assert set(c) == set(fz) & set(by) and len(c) == len(set(c))
    h_ = iaa(by)[1]
    assert s.t <= 5 * len(fz) * h_ + 9 * len(fz) + 2
by = [(i, chr(65 + i)) for i in range(8)]            # ip gibi ağaç, kimse ortak değil, hepsi en sağa iner
fz = [(100 + i, 'Z') for i in range(5)]
s = Say(); soru_2021(fz, by, s)
assert s.t == 5 * 5 * 8 + 9 * 5 + 2
s = Say(); soru_2021(fz, [], s)
assert s.t == 9 * 5 + 2
# 02'deki çözüm yalnız ada göre ilk bulduğu düğüme bakıyor: aynı adlı ikinci öğrenciyi kaçırır
def ara_02(d, ad):
    while d is not None and d.o[1] != ad:
        d = d.sol if ad < d.o[1] else d.sag
    return d
kok, _ = iaa([(1, 'ALI'), (2, 'ALI')])
fark02 = ara_02(kok, 'ALI').o[0] != 2 and Ara(kok, 'ALI', 2, Say()) is not None
assert fark02


def soru_2026(f, mz, mt, s):
    c, Y, Q_ = [], list(mz), list(mt)
    s()
    i = 0
    while s() and i < len(f):
        s(); a = YigindaVarMi(Y, f[i], s)
        s(); b = KuyruktaVarMi(Q_, f[i], s)
        s(2)
        if a or b:
            c.append(f[i]); s()
        i += 1; s()
    G = []
    while s() and Y:
        o = Y.pop(); G.append(o); s(2)
        s(); s.log += 1
        if o not in f:
            s()
            if KuyruktaVarMi(Q_, o, s):
                c.append(o); s()
    while s() and G:
        Y.append(G.pop()); s(2)
    assert Y == mz and Q_ == mt
    return c


for _ in range(2000):
    f, mz, mt = ([x for x in range(14) if random.random() < p] for p in (random.random(), random.random(), random.random()))
    s = Say()
    c = soru_2026(f, mz, mt, s)
    assert sorted(c) == [x for x in range(14) if (x in f) + (x in mz) + (x in mt) >= 2]
    F, M_, K_ = len(f), len(mz), len(mt)
    assert s.t <= 7 * F * M_ + 5 * F * K_ + 5 * M_ * K_ + 18 * F + 15 * M_ + 4
# 02'deki formül: 7fm + 5fk + 5mk + c m log f + 18f + 15m + 4  (üst sınır; var = true her aramada çalışmış sayılır)
for F, M_, K_ in ((4, 0, 6), (5, 0, 5), (3, 0, 9)):
    f = list(range(F)); mt = list(range(K_))
    s = Say(); soru_2026(f, [], mt, s)
    assert s.t == 5 * F * K_ + 18 * F + 4 - F        # yığın boş: YigindaVarMi 4 işlem (7*0+5 yerine)
yaz('T2026', r'7fm+5fk+5mk+c\,m\log f+18f+15m+4', True)


def tahta(Y, K, avl, s):
    """HocaFarzEdinKiCozum.jpeg: üç dersi de alanlar. Boyutlar baştan saklanır."""
    Z, c = [], []
    for _ in range(len(Y)):
        a = Y.pop(); Z.append(a)
        if a in avl:
            for _ in range(len(K)):
                b = K.pop(0)
                if a == b:
                    c.append(a)
                K.append(b)
    while Z:
        Y.append(Z.pop())
    return c


for _ in range(500):
    a, b, d = ([x for x in range(9) if random.random() < .6] for _ in range(3))
    random.shuffle(a); random.shuffle(b)
    a0, b0 = list(a), list(b)
    assert sorted(tahta(a, b, d, None)) == sorted(set(a0) & set(b0) & set(d)) and a == a0 and b == b0
# size() her turda yeniden sorulursa: Y küçülürken i büyür, yığının yarısı gezilir
Y, i, gez = [1, 2, 3, 4, 5, 6], 1, []
while i <= len(Y):
    gez.append(Y.pop()); i += 1
assert gez == [6, 5, 4]


def akis(ad, basla, ilk, kosul, govde, karar, yazk, ileri, son='Bitir', gn=44):
    """uret_liste.py'deki tek döngülü diyagramın aynısı"""
    o = [r'\begin{tikzpicture}[ak]', f'\\node[basla] (b) {{{basla}}};']
    ust = 'b'
    if ilk:
        o.append(f'\\node[islem,below=of b,text width={gn}mm] (i) {{{ilk}}};\\draw[ok] (b)--(i);')
        ust = 'i'
    o.append(f'\\node[karar,below=of {ust}] (k) {{{kosul}}};\\draw[ok] ({ust})--(k);')
    a = 'k'
    for j, g_ in enumerate(govde):
        o.append(f"\\node[islem,below={'8mm' if j == 0 else '5mm'} of {a},text width={gn}mm] (g{j}) {{{g_}}};")
        o.append(f"\\draw[ok] ({a})--{'node[right]{Evet}' if j == 0 else ''}(g{j});")
        a = f'g{j}'
    ilkmi = 'node[right]{Evet}' if a == 'k' else ''
    o.append(f"\\node[karar,below={'9mm' if a == 'k' else '5mm'} of {a},aspect=2.8] (s) {{{karar}}};")
    o.append(f'\\draw[ok] ({a})--{ilkmi}(s);')
    o.append(f'\\node[ekran,below=9mm of s] (y) {{{yazk}}};\\draw[ok] (s)--node[right]{{Evet}}(y);')
    o.append(r'\coordinate[below=5mm of y] (J);')
    if ileri:
        o.append(f'\\node[islem,below=8mm of y,text width={gn}mm] (n) {{{ileri}}};\\draw[ok] (y)--(n);')
        o.append(r'\coordinate (R) at ($(s.east)+(6mm,0)$);\draw[ok] (s.east)--node[above]{Hayır}(R)|-(n.east);')
    else:
        o.append(r'\coordinate (n) at (J);\coordinate (R) at ($(s.east)+(6mm,0)$);\draw[thick] (s.east)--node[above]{Hayır}(R)|-(J) (y)--(J);')
    o.append(r'\node[fit=(k)(s)(n),inner sep=0pt] (F) {};\coordinate (S) at ($(F.west)+(-6mm,0)$);')
    o.append(('\\draw[ok] (n.west)' if ileri else '\\draw[ok] (J)') + r'-|(S |- k.west)--(k.west);')
    o.append(f"\\node[{'dur' if son == 'Bitir' else 'islem,text width=36mm'},right=14mm of k] (d) {{{son}}};\\draw[ok] (k)--node[above]{{Hayır}}(d);")
    if son.startswith('G '):
        o.append(r'\node[dur,below=7mm of d] (e) {Bitir};\draw[ok] (d)--(e);')
    o.append(r'\end{tikzpicture}')
    yaz(ad, '\n'.join(o))


akis('akis_2021', 'HemBiyolojiHemFizik(fizik, biyoloji)', None, 'fizik.isEmpty() == false ?', ['o = fizik.pop()\\\\ G.push(o)'], 'biyoloji.Ara(o.ad, o.no) != NULL ?', 'Yaz(o)', None,
     son='G boşalana kadar\\\\ fizik.push(G.pop())')
akis('akis_2026a', '1. bölüm: Fizik', 'o = fizik.IlkOgrenci()', 'o != NULL ?', ['m = YigindaVarMi(muzik, o.no)\\\\ k = KuyruktaVarMi(mat, o.no)'], 'm == true veya k == true ?', 'Yaz(o)', 'o = fizik.SonrakiOgrenci(o)', son='2. bölüme geç', gn=52)

# ================================================================== 11. Kendiniz deneyin
D = DiziYigin(4)
r = []
for op in ('Push(4)', 'Push(9)', 'Pop()', 'Push(1)', 'Push(7)', 'Push(2)', 'Push(5)', 'Top()', 'Pop()'):
    ad, a = op[:-1].split('(')
    don = getattr(D, ad)(*([int(a)] if a else []))
    nn = 'yığın dolu, eklenmez' if D.iz[-1]['satir'] == 2 else f'{don} döner' if don is not None else ''
    r.append(f"\\texttt{{{op}}} & {D.t} & {', '.join(map(str, D.canli()))} & {nn}\\\\")
yaz('dene_yigin', '\\begin{tabular}{l c l l}\n\\toprule İşlem & top & values[0..top] & Not\\\\\\midrule\n' + '\n'.join(r) + '\n\\bottomrule\\end{tabular}')
Q = DiziKuyruk(4)
r, hal = [], []
for op in ('Enqueue(5)', 'Enqueue(8)', 'Enqueue(3)', 'Dequeue()', 'Enqueue(6)', 'Enqueue(9)', 'Enqueue(2)', 'Dequeue()'):
    ad, a = op[:-1].split('(')
    onc = Q.durum()
    don = getattr(Q, ad)(*([int(a)] if a else []))
    nn = r'kuyruk dolu, eklenmez' if don is False else f'{don} çıktı' if ad == 'Dequeue' else 'rear başa sardı' if Q.rear < onc['rear'] else ''
    r.append(f"\\texttt{{{op}}} & {Q.front} & {Q.rear} & {Q.c} & {hucre(Q.durum())} & {nn}\\\\")
son_q = Q.durum()
yaz('dene_kuyruk', '\\begin{tabular}{l c c c l l}\n\\toprule İşlem & front & rear & counter & values & Not\\\\\\midrule\n' + '\n'.join(r) + '\n\\bottomrule\\end{tabular}')
yaz('dene_kuyruk_halka', tikz(halka(son_q, 0, 0, 'son durum')))
DP = '8 2 3 * - 4 2 / +'
assert postfix(DP)[0] == 4
yaz('dene_post', post_tablo(DP))
yaz('dene_post_ters', sayi(postfix('8 2 3 * - 2 4 / +')[0]), True)

# ================================================================== 12. Rastgele denetim: dört kuyruk ve iki yığın Python listesiyle aynı
for _ in range(1500):
    n = random.randrange(3, 7)
    a, b, p = DiziYigin(n), ListeYigin(), []
    q1, q2, q3, q4, pq = DiziKuyruk(n, 1), DiziKuyruk(40, 2), DiziKuyruk(n, 3), ListeKuyruk(), []
    for _ in range(25):
        x = random.randrange(99)
        if random.random() < .55:
            if len(p) < n:
                p.append(x); b.Push(x)
            a.Push(x)
            if len(pq) < n:
                pq.append(x); q2.Enqueue(x), q4.Enqueue(x)
                assert q1.Enqueue(x) and q3.Enqueue(x)
            else:
                assert not q1.Enqueue(x) and not q3.Enqueue(x)
        else:
            bek = p.pop() if p else -1
            assert a.Pop() == bek and b.Pop() == bek
            bek = pq.pop(0) if pq else None
            assert q1.Dequeue() == bek and q2.Dequeue() == bek and q3.Dequeue() == bek and q4.Dequeue() == bek
        assert a.canli() == p == b.canli()
        assert q1.canli() == q2.canli() == q3.canli() == q4.canli() == pq

# ================================================================== 13. Animasyonla karşılaştırma verisi
if '--json' in sys.argv:
    J = []
    nul = lambda a: 'NULL' if a is None else str(a)
    v_ = lambda l: ','.join('-' if x is None else str(x) for x in l)
    me = lambda z: ','.join(f'{a}:{v}>{nul(n)}' + ('x' if a == z.get('sil') else '') for a, (v, n) in sorted(z['mem'].items(), key=lambda t: int(t[0][1:])))

    def kay_y(z, liste):
        return '|'.join([str(z['satir']), z['head'] or 'NULL', me(z)] if liste else [str(z['satir']), str(z['t']), v_(z['values'][:z['t'] + 1])]) + f"|{z['top']}|{v_(z['ekran'])}"

    def kay_q(z, tas):
        if tas == 4:
            b = [str(z['satir']), nul(z['front']), nul(z['rear']), me(z)]
        else:
            n = len(z['values'])
            b = [str(z['satir']), str(z['front']), str(z['rear']), v_(z['values'][(z['front'] + i) % n] for i in range(z['c']))]
        return '|'.join(b) + f"|{z['c']}|{z['top']}|{v_(z['ekran'])}"

    def y_kos(liste, size, isl):
        s, ad = (ListeYigin() if liste else DiziYigin(size)), []
        for op, *a in isl:
            {'push': s.Push, 'pop': s.Pop, 'top': s.Top, 'yaz': s.DisplayStack}[op](*a)
            ad += [kay_y(z, liste) for z in s.iz]
        J.append(dict(tur='yigin', veri=('liste' if liste else str(size)) + ';' + ';'.join(':'.join(map(str, i)) for i in isl), adim=ad))

    def q_kos(tas, size, isl):
        s, ad = (ListeKuyruk() if tas == 4 else DiziKuyruk(size, tas)), []
        for op, *a in isl:
            {'ekle': s.Enqueue, 'sil': s.Dequeue, 'yaz': s.DisplayQueue}[op](*a)
            ad += [kay_q(z, tas) for z in s.iz]
        J.append(dict(tur='kuyruk', veri=f"{['', 'toy', 'iki', 'halka', 'liste'][tas]}:{size};" + ';'.join(':'.join(map(str, i)) for i in isl), adim=ad))

    MAIN = [('push', 5), ('push', 6.5), ('push', -3), ('push', -8), ('yaz',), ('top',), ('pop',), ('top',), ('pop',), ('pop',), ('pop',), ('yaz',)]
    y_kos(False, 5, MAIN), y_kos(True, 5, MAIN)
    QM = [('ekle', x) for x in range(6)] + [('yaz',), ('sil',), ('yaz',), ('ekle', 7), ('yaz',)]
    q_kos(3, 5, QM), q_kos(4, 5, QM)
    q_kos(1, 3, [('ekle', 3), ('ekle', 6), ('ekle', 9), ('ekle', 5), ('sil',), ('sil',), ('sil',), ('sil',)])
    for _ in range(150):
        ln = random.random() < .5
        n, sz, isl = 0, random.randrange(3, 7), []
        for _ in range(random.randrange(1, 14)):
            op = random.choice(['push', 'push', 'push', 'pop', 'pop', 'top', 'yaz'])
            if ln and op == 'push' and n >= 6:
                continue
            n += (op == 'push') - (op == 'pop' and n > 0)
            isl.append((op, random.randrange(1, 99)) if op == 'push' else (op,))
        y_kos(ln, sz, isl or [('pop',)])
    for _ in range(300):
        tas, sz, isl, n = random.randrange(1, 5), random.randrange(3, 9), [], 0
        for _ in range(random.randrange(1, 16)):
            op = random.choice(['ekle', 'ekle', 'ekle', 'sil', 'sil'] + (['yaz'] if tas > 2 else []))
            if tas == 4 and op == 'ekle' and n >= 6:
                continue
            n += (op == 'ekle') - (op == 'sil' and n > 0)
            isl.append((op, random.randrange(1, 99)) if op == 'ekle' else (op,))
        q_kos(tas, sz, isl or [('sil',)])

    def p_kos(e):
        J.append(dict(tur='postfix', veri=e, adim=[f"{z['satir']}|{z['k']}|{v_(sayi(x) for x in z['S'])}|{v_(sayi(x) for x in z['pop'])}|{z['T']}" for z in postfix(e)[1]]))
    for e in (SL, SV, Y21, DP, '3 +', '3 4', '5 1 2 + 4 * + 3 -', '2 3 + 4'):
        p_kos(e)
    for _ in range(100):
        t, n = [], 0
        while len(t) < 9 or n != 1:
            if n < 2 or (len(t) < 9 and random.random() < .5):
                t.append(str(random.randrange(1, 10))); n += 1
            else:
                t.append(random.choice('+-*')); n -= 1
        p_kos(' '.join(t))

    def r_kos(e):
        J.append(dict(tur='parantez', veri=e, adim=[f"{z['satir']}|{z['k']}|{''.join(z['S'])}|{z['cikan'] or ''}|{z['T']}" for z in parantez(e)[1]]))
    for e in ('[()]', '[(])', HOCA, DUZ, '())', '(()', 'x', ')'):
        r_kos(e)
    for _ in range(100):
        r_kos(re.sub('x+', 'x', ''.join(random.choice('([{)]}x') for _ in range(random.randrange(1, 10)))))
    for _ in range(80):
        v = random.sample(range(1, 60), random.randrange(1, 7))
        ara = random.choice(v + [77])
        iz = []; YigindaVarMi(list(v), ara, Say(), iz)
        J.append(dict(tur='bozmadan', veri=f"yigin:{v_(v)};ara:{ara}", adim=[f"{z['satir']}|{v_(z['Y'])}|{v_(z['G'])}|{int(z['var'])}|{z['T']}" for z in iz]))
        iz = []; KuyruktaVarMi(list(v), ara, Say(), iz)
        J.append(dict(tur='bozmadan', veri=f"kuyruk:{v_(v)};ara:{ara}", adim=[f"{z['satir']}|{v_(z['Q'])}|{nul(z['o'])}|{int(z['var'])}|{z['T']}" for z in iz]))
    Path(sys.argv[sys.argv.index('--json') + 1]).write_text(json.dumps(J, ensure_ascii=False), encoding='utf-8')
    print(len(J), 'örnek yazıldı')
print(len(yazilan), 'dosya yazıldı, bütün denetimler geçti')
