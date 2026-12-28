#!/usr/bin/env python3
"""Dört final grafını çözer, frag/fg_*.tex parçalarını üretir ve doğrular.

Kullanım: python3 frag/uret_final.py
"""
from collections import deque
from functools import lru_cache
from math import comb, inf
import os
from pathlib import Path
import subprocess
from tempfile import TemporaryDirectory

HERE = Path(__file__).resolve().parent
ALFABE = 'ABCÇDEFGĞHIİJKLMNOÖPQRSŞTUÜVWXYZ'


def anahtar(dugum):
    return tuple(ALFABE.index(harf) for harf in dugum)


class Graf:
    def __init__(self, dugumler, oklar, *, sonda=False):
        self.dugumler = sorted(dugumler, key=anahtar)
        self.oklar = tuple(oklar)
        assert len(set(self.oklar)) == len(self.oklar)
        self.giris = dict.fromkeys(self.dugumler, 0)
        self.komsular = {dugum: [] for dugum in self.dugumler}
        for kaynak, hedef in self.oklar:
            self.komsular[kaynak].append(hedef)
            self.giris[hedef] += 1
        for komsular in self.komsular.values():
            komsular.sort(key=anahtar, reverse=sonda)
        self.ilk_kuyruk = sorted(
            (dugum for dugum in self.dugumler if self.giris[dugum] == 0),
            key=anahtar, reverse=sonda,
        )
        assert sum(self.giris.values()) == len(self.oklar)


def ok_listesi(metin):
    return [tuple(ok.split('>')) for ok in metin.split()]


def kelimeli_graf(kelimeler, oklar, satirlar):
    adlar = {str(i): ad for i, ad in enumerate(kelimeler.split(), 1)}
    konumlar = {
        adlar.get(ad, ad): (sutun, -satir)
        for satir, satir_metni in enumerate(satirlar.split('/'))
        for sutun, ad in enumerate(satir_metni.split()) if ad != '-'
    }
    graf = Graf(konumlar, [(adlar.get(u, u), adlar.get(v, v)) for u, v in ok_listesi(oklar)])
    return graf, adlar['1'], konumlar


G20, G20_BAS, G20_KONUM = kelimeli_graf(
    'WS ER Nİ AÖ ÜT AJ ŞK ÜY XH IT',
    '1>2 1>5 1>4 3>2 4>5 4>8 5>2 6>2 6>3 6>5 6>10 7>3 7>6 7>10 8>5 8>9 9>5 9>6 10>9',
    '1 2 3/4 5 6 7/8 9 10',
)
Y21, Y21_BAS, Y21_KONUM = kelimeli_graf(
    'ĞWS TER NİL HRA ÜĞTE QAE Ş IRY XHZ HTEM',
    'ÜN>3 ÜN>2 ÜN>6 1>2 1>4 2>4 3>6 4>5 4>7 5>ÜN 5>2 5>6 5>8 '
    '6>9 7>8 8>4 9>10 9>5 9>8 10>6',
    '3 ÜN 2 1/- 6 5 4/10 9 8 7',
)
FOTO_CIFT = [('R', 'W'), ('S', 'W'), ('S', 'P')]
FOTO = Graf(
    'R O S Q W X P'.split(),
    ok_listesi('R>O R>S Q>O O>W Q>W Q>X W>P W>X X>P')
    + FOTO_CIFT + [(v, u) for u, v in FOTO_CIFT],
    sonda=True,
)
TORQ = Graf(
    'TORQ QIRK ŞEN ŞEK TAŞ WERA ÜST YÖN QİLER QİL DÜN ÜN'.split(),
    ok_listesi(
        'TORQ>QIRK TORQ>ŞEN TORQ>ŞEK ŞEN>QIRK ŞEN>ŞEK ŞEN>TAŞ ŞEN>WERA '
        'TAŞ>ŞEK TAŞ>WERA WERA>ŞEK WERA>ÜST WERA>YÖN ŞEK>QIRK ŞEK>ÜST '
        'QIRK>QİLER QIRK>ÜST QİLER>QİL ÜST>QİLER ÜST>YÖN YÖN>DÜN '
        'ÜN>QİLER ÜN>QİL ÜN>ÜST ÜN>YÖN ÜN>DÜN'
    ),
    sonda=True,
)


def bfs(graf, baslangic):
    uzaklik = dict.fromkeys(graf.dugumler, inf)
    onceki = dict.fromkeys(graf.dugumler)
    uzaklik[baslangic] = 0
    kuyruk = deque([baslangic])
    adimlar = []
    while kuyruk:
        u = kuyruk.popleft()
        eklenenler = []
        for v in graf.komsular[u]:
            if uzaklik[v] == inf:
                uzaklik[v] = uzaklik[u] + 1
                onceki[v] = u
                kuyruk.append(v)
                eklenenler.append(v)
        adimlar.append((u, graf.komsular[u], eklenenler, tuple(kuyruk)))
    return uzaklik, onceki, adimlar


def floyd_warshall(graf):
    d = {(u, v): 0 if u == v else inf for u in graf.dugumler for v in graf.dugumler}
    for u, v in graf.oklar:
        d[u, v] = min(d[u, v], 1)
    for k in graf.dugumler:
        for u in graf.dugumler:
            for v in graf.dugumler:
                d[u, v] = min(d[u, v], d[u, k] + d[k, v])
    return d


def yol(onceki, hedef):
    dugumler = [hedef]
    while onceki[dugumler[-1]] is not None:
        dugumler.append(onceki[dugumler[-1]])
    return dugumler[::-1]


def dfs(graf, baslangic):
    oncekok, sonrakok, olaylar = [], [], []
    cocuklar = {dugum: [] for dugum in graf.dugumler}
    yigin, gorulen = [], set()

    def kaydet(olay):
        olaylar.append((olay, tuple(u for u, _ in yigin), tuple(sonrakok)))

    def gir(u):
        gorulen.add(u)
        oncekok.append(u)
        yigin.append((u, iter(graf.komsular[u])))
        kaydet(f'{u} girdi')

    gir(baslangic)
    while yigin:
        u, komsular = yigin[-1]
        v = next(komsular, None)
        if v is None:
            yigin.pop()
            sonrakok.append(u)
            kaydet(f'{u} bitti')
        elif v not in gorulen:
            cocuklar[u].append(v)
            gir(v)
    return oncekok, sonrakok, olaylar, cocuklar


def dfs_ozyinelemeli(graf, baslangic):
    gorulen, sonrakok = set(), []

    def gez(u):
        gorulen.add(u)
        for v in graf.komsular[u]:
            if v not in gorulen:
                gez(v)
        sonrakok.append(u)

    gez(baslangic)
    return sonrakok


def kahn(graf):
    giris = graf.giris.copy()
    kuyruk = deque(graf.ilk_kuyruk)
    cikti, adimlar = [], [('Başlangıç', [], tuple(kuyruk), ())]
    while kuyruk:
        u = kuyruk.popleft()
        cikti.append(u)
        azalanlar = []
        for v in graf.komsular[u]:  # Yeni adaylar zaten öncelik sırasıyla gelir.
            eski = giris[v]
            giris[v] -= 1
            azalanlar.append((v, eski, giris[v]))
            if giris[v] == 0:
                kuyruk.append(v)
        adimlar.append((u, azalanlar, tuple(kuyruk), tuple(cikti)))
    kalan = [dugum for dugum in graf.dugumler if giris[dugum] > 0]
    assert len(cikti) + len(kalan) == len(graf.dugumler)
    return adimlar, cikti, kalan


def dongu_bul(graf, kalan):
    # Kahn durduğunda her kalan düğümün kalanlar arasında bir öncülü vardır.
    oncul = {v: u for u, v in graf.oklar if u in kalan and v in kalan}
    iz, konum = [], {}
    u = kalan[0]
    while u not in konum:
        konum[u] = len(iz)
        iz.append(u)
        u = oncul[u]
    dongu = [u] + iz[konum[u]:][::-1]
    assert all(ok in graf.oklar for ok in zip(dongu, dongu[1:]))
    return dongu


def topo_say_dp(graf):
    bit = {dugum: 1 << i for i, dugum in enumerate(graf.dugumler)}
    onkosul = dict.fromkeys(graf.dugumler, 0)
    for u, v in graf.oklar:
        onkosul[v] |= bit[u]
    tumu = (1 << len(bit)) - 1

    @lru_cache(maxsize=None)
    def say(mask):
        if mask == tumu:
            return 1
        return sum(say(mask | b) for u, b in bit.items() if not mask & b and not onkosul[u] & ~mask)

    return say(0)


def topo_geri_izleme(graf):
    giris, siralar = graf.giris.copy(), []

    def dene(sira, kalan):
        if not kalan:
            siralar.append(sira)
            return
        for u in kalan:
            if giris[u] != 0:
                continue
            for v in graf.komsular[u]:
                giris[v] -= 1
            dene(sira + (u,), tuple(v for v in kalan if v != u))
            for v in graf.komsular[u]:
                giris[v] += 1

    dene((), tuple(graf.dugumler))
    return siralar


def torq_ortak_yapi(siralar):
    unsuz = {tuple(u for u in sira if u != 'ÜN') for sira in siralar}
    ortak_bas = []
    for sutun in zip(*unsuz):
        if len(set(sutun)) != 1:
            break
        ortak_bas.append(sutun[0])

    # Ortak baştan sonra yalnız bütün sıralarda korunan öncelikleri al.
    sonlar = {sira[len(ortak_bas):] for sira in unsuz}
    ornek = min(sonlar, key=lambda sira: tuple(map(anahtar, sira)))
    ilk = ornek[0]
    zincir_a = tuple(u for u in ornek if u == ilk or all(s.index(ilk) < s.index(u) for s in sonlar))
    zincir_b = tuple(u for u in ornek if u not in zincir_a)
    for zincir in (zincir_a, zincir_b):
        assert all(tuple(u for u in sira if u in zincir) == zincir for sira in sonlar)
    assert len(sonlar) == comb(len(ornek), len(zincir_a))

    yerler = sorted({sira.index('ÜN') for sira in siralar})
    assert yerler == list(range(ortak_bas.index('ÜST') + 1))
    assert len(siralar) == len(unsuz) * len(yerler)
    print('TORQ sabit zinciri — ' + ' → '.join(ortak_bas))
    print('ÜST’ten sonra iki zincir kendi iç sırasını koruyarak iç içe geçebilir — '
          + ' → '.join(zincir_a) + ' ve ' + ' → '.join(zincir_b))
    print(f'ÜN, ÜST’ten önce {yerler[0] + 1}–{yerler[-1] + 1}. konumlara girebilir. '
          f'{len(yerler)} konum × {len(sonlar)} zincir birleşimi = {len(siralar)} sıra.')


# ------------------------------------------------------------------ LaTeX

def liste(dugumler, bos='--'):
    return ', '.join(dugumler) or bos


def tablo(bicim, baslik, satirlar, *, uzun=False):
    ortam = 'longtable' if uzun else 'tabular'
    satir_sonu = r' \\'
    metin = [rf'\begin{{{ortam}}}{{{bicim}}}', r'\toprule',
             ' & '.join(baslik) + satir_sonu, r'\midrule']
    metin.extend(' & '.join(satir) + satir_sonu for satir in satirlar)
    metin.extend([r'\bottomrule', rf'\end{{{ortam}}}'])
    govde = '{\\footnotesize\n' + '\n'.join(metin) + '\n}'
    return govde if uzun else '\\begin{center}\n' + govde + '\n\\end{center}'


def komsuluk_tex(graf):
    satirlar = [r'\textbf{Komşuluk listesi} (alfabede önde olan komşu önce gelir)\par']
    satirlar.extend(rf'\quad \textbf{{{u}}}\quad {liste(graf.komsular[u])}\par' for u in graf.dugumler)
    return '\n'.join(satirlar)


def graf_tex(graf, baslangic, konumlar):
    stil = ('w/.style={draw,rounded corners=2pt,fill=ana!7,minimum width=11mm,'
            r'minimum height=6.5mm,inner sep=2pt,font=\small},'
            's0/.style={w,fill=turuncu!50},>=Stealth,semithick,x=2.6cm,y=1.6cm')
    adlar = {u: f'v{i}' for i, u in enumerate(konumlar, 1)}
    satirlar = [r'\begin{center}', rf'\sigdir{{\begin{{tikzpicture}}[{stil}]']
    for u, (x, y) in konumlar.items():
        secim = 's0' if u == baslangic else 'w'
        satirlar.append(rf'\node[{secim}] ({adlar[u]}) at ({x},{y}) {{{u}}};')
    satirlar.extend(rf'\draw[->] ({adlar[u]})--({adlar[v]});' for u, v in graf.oklar)
    return '\n'.join(satirlar + [r'\end{tikzpicture}}', r'\end{center}'])


def bfs_tex(graf, baslangic, adimlar):
    satirlar = [(u, liste(komsular), liste(eklenenler), liste(kuyruk, 'boş'))
                for u, komsular, eklenenler, kuyruk in adimlar]
    ziyaret = liste(u for u, *_ in adimlar)
    return '\n'.join([
        komsuluk_tex(graf),
        rf'\textbf{{BFS adımları}} (başlangıç kuyruğunda {baslangic} var)\par',
        tablo('l p{3.5cm} p{3.5cm} p{4.7cm}',
              ('Çıkan', 'Komşular', 'Kuyruğa eklenen', 'Kuyruk'), satirlar, uzun=True),
        rf'\textbf{{Ziyaret sırası}}\quad \vurg{{{ziyaret}}}\par',
    ])


def yol_tex(graf, baslangic, uzaklik, onceki):
    satirlar = []
    for hedef in graf.dugumler:
        if uzaklik[hedef] == inf:
            satirlar.append((hedef, r'$\infty$', '--', 'yol yok'))
        else:
            dugumler = yol(onceki, hedef)
            assert dugumler[0] == baslangic and len(dugumler) - 1 == uzaklik[hedef]
            assert all(ok in graf.oklar for ok in zip(dugumler, dugumler[1:]))
            satirlar.append((hedef, str(uzaklik[hedef]), onceki[hedef] or '--', liste(dugumler)))
    return '\n'.join([
        rf'\textbf{{{baslangic} başlangıcından en kısa yollar}} (uzaklık ok sayısıdır)\par',
        tablo('l c l p{7cm}', ('Hedef', 'Uzaklık', 'Önceki', 'En kısa yol'), satirlar),
    ])


def dfs_tex(graf, oncekok, sonrakok, olaylar):
    satirlar = [(olay, f'[{liste(yigin, "")}]', liste(bitenler, 'boş'))
                for olay, yigin, bitenler in olaylar]
    return '\n'.join([
        komsuluk_tex(graf),
        r'\textbf{DFS olayları} (yığının tepesi sağda)\par',
        tablo('l p{5.65cm} p{5.65cm}', ('Olay', 'Yığın', 'Sonrakök listesi'), satirlar, uzun=True),
        rf'\textbf{{Öncekök sırası}}\quad \vurg{{{liste(oncekok)}}}\par',
        rf'\textbf{{Sonrakök sırası}}\quad \vurg{{{liste(sonrakok)}}}\par',
    ])


def agac_tex(baslangic, cocuklar):
    def dal(u):
        return f'[{u}' + ''.join(f' {dal(v)}' for v in cocuklar[u]) + ']'

    return '\n'.join([r'\begin{center}', rf'\sigdir{{\begin{{forest}} kag {dal(baslangic)} \end{{forest}}}}',
                      r'\end{center}'])


def topo_tex(graf, adimlar, cikti, kalan, *, cift_oklar=False):
    giris_satirlari = [(u, str(graf.giris[u]), liste(graf.komsular[u])) for u in graf.dugumler]
    toplam = '+'.join(str(graf.giris[u]) for u in graf.dugumler)
    islem_satirlari = [
        (u, liste(rf'{v} ${eski}\to {yeni}$' for v, eski, yeni in azalanlar),
         liste(kuyruk, 'boş'), liste(cikti_adimi, 'boş'))
        for u, azalanlar, kuyruk, cikti_adimi in adimlar
    ]
    satirlar = [r'\textbf{Giriş dereceleri}\par']
    if cift_oklar:
        satirlar.append(r'Her yönsüz kenar iki karşılıklı ok olarak sayılır.\par')
    satirlar.extend([
        tablo('l c p{7cm}', ('Düğüm', 'Giriş derecesi', 'Oklar nereye'), giris_satirlari),
        rf'Giriş derecelerinin toplamı ${toplam}={sum(graf.giris.values())}$ ve grafta {len(graf.oklar)} ok var.\par',
        r'\textbf{Kahn algoritması} (kuyruğun başı solda)\par',
        tablo('l p{4.4cm} p{2.1cm} p{5.45cm}', ('Çıkan', 'Derecesi azalanlar', 'Kuyruk', 'Çıktı'),
              islem_satirlari, uzun=True),
    ])
    if kalan:
        dongu = r' $\to$ '.join(dongu_bul(graf, kalan))
        satirlar.append(rf'Kuyruk boşaldığında {liste(kalan)} kaldı. '
                        rf'{dongu} döngüsü nedeniyle topolojik sıra yok.\par')
    else:
        satirlar.append(rf'\textbf{{Topolojik sıra}}\quad \vurg{{{liste(cikti)}}}\par')
    return '\n'.join(satirlar)


def xelatex_dogrula(adlar):
    belge = '\n'.join([
        r'\documentclass[11pt]{article}', r'\usepackage{ortak}', r'\begin{document}',
        *(rf'\input{{frag/fg_{ad}.tex}}' for ad in adlar), r'\end{document}', '',
    ])
    ortam = os.environ.copy()
    ortam['TEXINPUTS'] = str(HERE.parent) + os.pathsep + ortam.get('TEXINPUTS', '')
    with TemporaryDirectory(prefix='dsa-final-', dir='/tmp') as gecici:
        (Path(gecici) / 'dogrula.tex').write_text(belge, encoding='utf-8')
        sonuc = subprocess.run(
            ['xelatex', '-no-shell-escape', '-interaction=nonstopmode', '-halt-on-error', 'dogrula.tex'],
            cwd=gecici, env=ortam, stdout=subprocess.PIPE, stderr=subprocess.STDOUT,
            text=True, encoding='utf-8', errors='replace', check=False,
        )
        assert sonuc.returncode == 0 and (Path(gecici) / 'dogrula.pdf').is_file(), sonuc.stdout
        print('XeLaTeX — bütün parçalar ortak.sty ile geçici dizinde derlendi.')


def main():
    uzaklik, onceki, bfs_adimlari = bfs(G20, G20_BAS)
    tum_uzakliklar = floyd_warshall(G20)
    assert uzaklik == {u: tum_uzakliklar[G20_BAS, u] for u in G20.dugumler}

    oncekok, sonrakok, dfs_olaylari, cocuklar = dfs(Y21, Y21_BAS)
    assert sonrakok == dfs_ozyinelemeli(Y21, Y21_BAS)
    assert len(dfs_olaylari) == 2 * len(oncekok)

    topo_sonuclari = {}
    for ad, graf in [('G20', G20), ('Y21', Y21), ('FOTO', FOTO), ('TORQ', TORQ)]:
        adimlar, cikti, kalan = kahn(graf)
        sayi, siralar = topo_say_dp(graf), topo_geri_izleme(graf)
        assert sayi == len(siralar)
        assert bool(sayi) == (not kalan)
        assert kalan or tuple(cikti) in siralar
        print(f'{ad} — {sayi} topolojik sıra, {len(graf.oklar)} ok.')
        if ad in ('G20', 'FOTO'):
            print(f'  Kalan düğümler — {liste(kalan)}')
            print('  Döngü örneği — ' + ' → '.join(dongu_bul(graf, kalan)))
        if ad == 'TORQ':
            torq_ortak_yapi(siralar)
        topo_sonuclari[ad] = adimlar, cikti, kalan

    parcalar = {
        'g20_soru': graf_tex(G20, G20_BAS, G20_KONUM),
        'g20_bfs': bfs_tex(G20, G20_BAS, bfs_adimlari),
        'g20_yol': yol_tex(G20, G20_BAS, uzaklik, onceki),
        'g20_topo': topo_tex(G20, *topo_sonuclari['G20']),
        'y21_soru': graf_tex(Y21, Y21_BAS, Y21_KONUM),
        'y21_dfs': dfs_tex(Y21, oncekok, sonrakok, dfs_olaylari),
        'y21_agac': agac_tex(Y21_BAS, cocuklar),
        'foto_topo': topo_tex(FOTO, *topo_sonuclari['FOTO'], cift_oklar=True),
        'torq_topo': topo_tex(TORQ, *topo_sonuclari['TORQ']),
    }
    for ad, metin in parcalar.items():
        (HERE / f'fg_{ad}.tex').write_text(metin + '\n', encoding='utf-8')

    print(f'Algoritma kontrolleri geçti — BFS {len(G20.dugumler)} uzaklık, '
          f'DFS {len(dfs_olaylari)} olay, 4 giriş derecesi toplamı ve 4 topolojik sıra sayısı.')
    xelatex_dogrula(parcalar)


if __name__ == '__main__':
    main()
