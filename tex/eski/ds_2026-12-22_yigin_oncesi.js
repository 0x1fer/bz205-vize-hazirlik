/* Veri yapıları: bağlantılı liste, yığın, dairesel kuyruk, postfix hesaplama, doğrusal/ikili arama, graf (BFS/DFS). */
(function () {
  'use strict';
  const V = window.BZV;
  const { esc, tag } = V;
  const C = (a, b) => V.cmp(a, b);

  // ============================================================ bağlantılı liste
  // Aynı kural tex/frag/uret_liste.py içinde de var; biri değişirse öteki de değişmeli (karşılaştırma: .oturum-zinciri/karsilastir_liste.mjs).
  // init: "7,4,52,5;ekle:3,25"  |  "bos;ekle:0,7;sil:7;yaz;yikici"  |  işlemler: ekle, ters (16-17 / 12-13 ters sırada), bul, sil, yaz, yikici
  V.reg.liste = (box, init) => {
    const BOS = '?'; // new Node'dan sonra next'e henüz bir şey yazılmadı
    const MAX = 9;
    const parts = String(init || '34,12,52,16,12').split(';').map((x) => x.trim());
    let S; // { mem: {adres: {it, next}}, head, sira: [adres], v: {değişkenler}, yer, sil: [], out: [], top }
    let frames = [];
    let code = 'ins';
    const kur = (its) => {
      const mem = {};
      its.forEach((it, i) => (mem['A' + (i + 1)] = { it, next: i + 1 < its.length ? 'A' + (i + 2) : null }));
      S = { mem, head: its.length ? 'A1' : null, sira: its.map((_, i) => 'A' + (i + 1)), v: {}, yer: null, sil: [], out: [], top: 0 };
    };
    const zincir = (s) => {
      const r = [];
      for (let a = s.head; a && s.mem[a] && !r.includes(a); a = s.mem[a].next) r.push(a);
      return r;
    };
    const veriler = () => zincir(S).map((a) => S.mem[a].it);
    kur(V.parse(parts[0] === 'bos' ? '' : parts[0], MAX));

    const HW = 46, DW = 42, PW = 42, GAP = 26, NW = 58, H = 34, TOP = 62, ALT = 158, YUK = 232;
    const g = (a) => (a === null ? 'NULL' : a);
    const cok = (a) => `<b>${a === null ? 'NULL' : esc(a)}</b>`;
    const ciz = (f) => {
      const s = f.s, o = f.o || s, z = zincir(s);
      const x0 = (i) => (i === 0 ? 4 : 4 + HW + GAP + (i - 1) * (DW + PW + GAP));
      const son = s.sira.length + 1;
      const kon = {};
      s.sira.forEach((a, i) => (kon[a] = i + 1));
      const yer = {};
      s.sira.forEach((a) => (yer[a] = [x0(kon[a]), TOP]));
      if (s.yer !== null && s.mem.Y) yer.Y = [s.yer === 0 ? (s.sira.length ? x0(1) + 14 : 36) : x0(s.yer) + DW + PW / 2 + 16, ALT];
      const W = Math.max(x0(son) + NW, yer.Y ? yer.Y[0] + DW + PW + 60 : 0) + 8;
      const h = [];
      const box2 = (x, y, w, t, cls) => `<rect x="${x}" y="${y - H / 2}" width="${w}" height="${H}" rx="5" class="${cls || ''}"/><text x="${x + w / 2}" y="${y + 5}" class="t">${esc(t)}</text>`;
      h.push(`<g class="bl-h">${box2(x0(0), TOP, HW, s.head === null ? '∅' : s.head)}<text x="${x0(0) + HW / 2}" y="${TOP - H / 2 - 9}" class="l">head</text></g>`);
      for (const a in yer) {
        const [x, y] = yer[a], n = s.mem[a];
        const sil = s.sil.includes(a), yok = f.ters && !z.includes(a) && a !== 'Y';
        const c = sil ? 'del' : yok ? 'kay' : f.mk && f.mk[a] ? f.mk[a] : a === 'Y' ? 'new' : s.v.cn === a ? 'cmp' : s.v.pn === a ? 'pv' : s.v.nn === a ? 'nx' : '';
        const no = z.includes(a) ? z.indexOf(a) + 1 + ') ' : '';
        h.push(`<g class="bl-n ${c}" data-a="${a}">${box2(x, y, DW, n.it ? n.it.t : '?')}${box2(x + DW, y, PW, n.next === null ? '∅' : n.next)}` +
          (y === TOP
            ? `<text x="${x + (DW + PW) / 2}" y="${y - H / 2 - 9}" class="l">${yok ? 'kayıp' : no + a}</text>`
            : `<text x="${x + DW + PW + (n.next === 'Y' ? 28 : 8)}" y="${y + 9}" class="l s">${no + a}</text>`) +
          (sil ? `<path class="x" d="M${x} ${y - H / 2}L${x + DW + PW} ${y + H / 2}M${x} ${y + H / 2}L${x + DW + PW} ${y - H / 2}"/>` : '') + '</g>');
      }
      h.push(`<g class="bl-null${s.v.cn === null ? ' cmp' : ''}">${box2(x0(son), TOP, NW, 'NULL')}</g>`);
      const sag = (i) => (i === 0 ? x0(0) + HW : x0(i) + DW + PW), ort = (i) => (i === 0 ? x0(0) + HW / 2 : x0(i) + DW + PW / 2);
      const uc = (d, c) => h.push(`<path class="bl-ok ${c}" d="${d}" marker-end="url(#bl-${c || 'n'})"/>`);
      const ok = (k, hed, c) => {
        if (k === 'Y') {
          const x = yer.Y[0] + DW + PW / 2;
          if (hed === 'Y') uc(`M${x + PW / 2} ${ALT - 7}h18V${ALT - H / 2 - 16}H${x}v13`, c);
          else uc(`M${x} ${ALT - H / 2}V${TOP + H / 2 + 3}`, c);
        } else if (hed === 'Y' && !kon.Y) uc(`M${ort(k)} ${TOP + H / 2}V${ALT}H${yer.Y[0] - 3}`, c);
        else {
          const t = hed === null ? son : kon[hed];
          if (t === k + 1) uc(`M${sag(k)} ${TOP}H${x0(t) - 3}`, c);
          else uc(`M${ort(k)} ${TOP + H / 2}v44H${x0(t) + (t === son ? NW : DW) / 2}V${TOP + H / 2 + 3}`, c);
        }
      };
      const kop = (k, hed) => {
        if (k === 'Y' || hed === BOS) return;
        const t = hed === null ? son : kon[hed];
        if (t !== k + 1) return;
        h.push(`<path class="bl-ok eski" d="M${sag(k)} ${TOP}H${x0(t) - 3}"/><text class="bl-x" x="${(sag(k) + x0(t)) / 2 - 1}" y="${TOP + 6}">×</text>`);
      };
      const isle = (k, yeni, eski) => {
        if (yeni === BOS) return;
        if (yeni !== eski) kop(k, eski), ok(k, yeni, 'deg');
        else ok(k, yeni, '');
      };
      isle(0, s.head, o.head);
      for (const a in yer) if (!s.sil.includes(a)) isle(kon[a] || 'Y', s.mem[a].next, o.mem[a] ? o.mem[a].next : s.mem[a].next);
      const alt = {};
      [['pn', 'prevNode', 'pv'], ['cn', 'currNode', 'cmp'], ['nn', 'nextNode', 'nx'], ['nw', 'newNode', 'new']].forEach(([k, ad, c]) => {
        if (s.v[k] !== undefined && (s.v[k] !== null || k === 'cn')) (alt[s.v[k]] = alt[s.v[k]] || []).push([ad, c]);
      });
      for (const a in alt) {
        const N = a === 'null';
        if (!N && !yer[a]) continue;
        const x = N ? x0(son) + NW / 2 : yer[a][0] + DW / 2, y = N ? TOP : yer[a][1];
        alt[a].forEach(([ad, c], i) => {
          if (N) h.push(`<path class="bl-e ${c}" d="M${x} ${y - H / 2 - 13}v9" marker-end="url(#bl-${c})"/><text class="bl-t ${c}" x="${x}" y="${y - H / 2 - 18}">${ad}</text>`);
          else h.push((i ? '' : `<path class="bl-e ${c}" d="M${x} ${y + H / 2 + 14}v-9" marker-end="url(#bl-${c})"/>`) + `<text class="bl-t ${c}" x="${x}" y="${y + H / 2 + 26 + 14 * i}">${ad}</text>`);
        });
      }
      const mk = ['n', 'deg', 'cmp', 'pv', 'nx', 'new'].map((c) => `<marker id="bl-${c}" class="bl-m ${c}" viewBox="0 0 8 8" refX="6" refY="4" markerWidth="7" markerHeight="7" markerUnits="userSpaceOnUse" orient="auto"><path d="M0 0L8 4L0 8z"/></marker>`).join('');
      const od = yer.Y && s.v.nw ? yer.Y[0] : s.v.cn && yer[s.v.cn] ? yer[s.v.cn][0] : s.v.cn === null ? x0(son) : 0;
      return { W, od, svg: `<defs>${mk}</defs>${h.join('')}` };
    };
    const ADLAR = [['index', 'index'], ['x', 'x'], ['ci', 'currIndex'], ['num', 'num'], ['cn', 'currNode'], ['pn', 'prevNode'], ['nn', 'nextNode'], ['nw', 'newNode']];
    const P = new V.Player(box, {
      stats: [['n', 'Düğüm'], ['T', 'İşlem', 'Hocanın sayımı: her satır 1, && ile bağlı iki koşul 2 işlem']],
      legend: [['cmp', 'currNode'], ['pv', 'prevNode'], ['nx', 'nextNode'], ['new', 'newNode'], ['deg', 'Değişen işaretçi'], ['del', 'Silinen / kayıp']],
      stageClass: 'bl-stage',
      code: {
        ins: ['if (index < 0) return NULL;', 'int currIndex = 1;', 'Node* currNode = head;', 'while (currNode && index > currIndex) {', '    currNode = currNode->next;', '    currIndex++;', '}',
          'if (index > 0 && currNode == NULL) return NULL;', 'Node* newNode = new Node;', 'newNode->data = x;', 'if (index == 0) {', '    newNode->next = head;', '    head = newNode;', '}', 'else {',
          '    newNode->next = currNode->next;', '    currNode->next = newNode;', '}', 'return newNode;'],
        find: ['Node* currNode = head;', 'int currIndex = 1;', 'while (currNode && currNode->data != x) {', '    currNode = currNode->next;', '    currIndex++;', '}', 'if (currNode) return currIndex;', 'return 0;'],
        del: ['Node* prevNode = NULL;', 'Node* currNode = head;', 'int currIndex = 1;', 'while (currNode && currNode->data != x) {', '    prevNode = currNode;', '    currNode = currNode->next;', '    currIndex++;', '}',
          'if (currNode) {', '    if (prevNode) {', '        prevNode->next = currNode->next;', '        delete currNode;', '    }', '    else {', '        head = currNode->next;', '        delete currNode;', '    }', '    return currIndex;', '}', 'return 0;'],
        disp: ['int num = 0;', 'Node* currNode = head;', 'while (currNode != NULL) {', '    cout << currNode->data << endl;', '    currNode = currNode->next;', '    num++;', '}', 'cout << "Number of nodes in the list: " << num << endl;'],
        yik: ['Node* currNode = head, *nextNode = NULL;', 'while (currNode != NULL) {', '    nextNode = currNode->next;', '    delete currNode;', '    currNode = nextNode;', '}'],
      },
      codeTitles: { ins: 'Node* InsertNode(int index, double x)', find: 'int FindNode(double x)', del: 'int DeleteNode(double x)', disp: 'void DisplayList()', yik: '~List(void)' },
      render(f) {
        const c = ciz(f);
        const vars = ADLAR.filter(([k]) => f.s.v[k] !== undefined)
          .map(([k, ad]) => `<span class="${f.o && f.o.v[k] !== f.s.v[k] ? 'on' : ''}">${ad}<b>${esc(String(g(f.s.v[k])))}</b></span>`).join('');
        const out = f.s.out.length ? `<div class="bl-out"><i>Ekran</i>${f.s.out.map((t) => `<b>${esc(t)}</b>`).join('')}</div>` : '';
        let sc = P.stage.querySelector('.bl-sc');
        if (!sc) {
          P.stage.innerHTML = '<div class="bl-sc"></div><div class="bl-alt"></div>';
          sc = P.stage.querySelector('.bl-sc');
        }
        // telefonda çizim en çok %78'e küçülür, sığmazsa kutu yana kayar ve üzerinde çalışılan düğüm ortaya gelir
        const en = P.stage.clientWidth ? P.stage.clientWidth - 24 : c.W, k = Math.min(1, Math.max(0.78, en / c.W));
        sc.innerHTML = `<svg viewBox="0 0 ${c.W} ${YUK}" width="${c.W * k}" height="${YUK * k}" role="img" aria-label="bağlantılı liste">${c.svg}</svg>`;
        sc.scrollLeft = c.W * k > en + 1 ? Math.max(0, (c.od + DW) * k - en / 2) : 0;
        P.stage.querySelector('.bl-alt').innerHTML = `<div class="bl-kod">${typeof f.line === 'number' ? `<i>satır ${f.line}</i>${esc(P.cfg.code[f.code][f.line - 1].trim().replace(/->/g, '-\u2060>'))}` : ''}</div><div class="bl-vars">${vars}</div>${out}`;
      },
    });

    // ---- bir satırı çalıştırıp durumun kopyasını al
    const kopya = () => {
      const mem = {};
      for (const a in S.mem) mem[a] = { it: S.mem[a].it, next: S.mem[a].next };
      return { mem, head: S.head, sira: S.sira.slice(), v: Object.assign({}, S.v), yer: S.yer, sil: S.sil.slice(), out: S.out.slice(), top: S.top };
    };
    let onceki = null, ters = false;
    const d = (satir, is, msg, ek) => {
      S.top += is;
      const s = kopya();
      frames.push(Object.assign({ s, o: onceki, msg, line: satir, code, ters, st: { n: zincir(s).length, T: S.top } }, ek || {}));
      onceki = s;
    };
    const basla = (c) => {
      // adresleri sıraya göre yeniden adlandır, yerel değişkenleri sıfırla
      code = c;
      const its = veriler();
      kur(its);
      ters = false;
      onceki = null;
    };
    const veri = (a) => tag(S.mem[a].it);

    function ekle(index, it, tr) {
      basla('ins');
      ters = !!tr;
      const v = S.v, m = S.mem;
      v.index = index;
      v.x = it.t;
      if (index < 0) return d(1, 2, `index ${index}, sıfırdan küçük. Eklenemez, <b>NULL</b> döner.`);
      d(1, 1, `InsertNode(${index}, ${esc(it.t)}): ${index === 0 ? "head'den hemen sonraya" : index + '. düğümden sonraya'} eklenecek. index negatif değil, devam.`);
      v.ci = 1;
      d(2, 1, "Saymaya 1'den başlıyoruz.");
      v.cn = S.head;
      d(3, 1, S.head ? `currNode, head'in içindeki adresi aldı: ${cok(v.cn)}.` : "head NULL, currNode da NULL oldu. Liste boş.");
      for (;;) {
        const t1 = v.cn !== null, t2 = index > v.ci;
        d(4, 2, t1 && t2 ? `currNode dolu ve ${index} > ${v.ci}. İkisi de doğru, döngüye gir.` : !t1 ? 'currNode NULL. Döngüden çık.' : `${index} > ${v.ci} yanlış. Döngüden çık.`);
        if (!(t1 && t2)) break;
        v.cn = m[v.cn].next;
        d(5, 1, `Bir sonraki düğüme geçtik: currNode = ${cok(v.cn)}.`);
        v.ci++;
        d(6, 1, `currIndex = ${v.ci}.`);
      }
      if (index > 0 && v.cn === null) return d(8, 3, `index 0'dan büyük ama currNode NULL. Listede ${index}. düğüm yok, <b>NULL</b> döner.`);
      d(8, 2, index > 0 ? `currNode dolu, ${index}. düğüm bulundu.` : 'index 0 olduğu için bu hata kontrolüne takılmaz.');
      m.Y = { it: null, next: BOS };
      S.yer = index;
      v.nw = 'Y';
      d(9, 1, 'Yeni düğüm için yer açıldı, adresi <b>Y</b>. Henüz listeye bağlı değil.');
      m.Y.it = it;
      d(10, 1, `Veri yazıldı: ${tag(it)}. next'inde ne olduğu henüz belli değil.`);
      d(11, 1, index === 0 ? 'index 0. Değişecek işaretçi head.' : "index 0 değil, else koluna git. Değişecek işaretçi currNode'un next'i.");
      const A = () => {
        m.Y.next = S.head;
        d(12, 1, tr ? "head'de artık Y yazıyor. Yeni düğüm <b>kendini</b> gösterdi." : `head'deki adres yeni düğüme kopyalandı: ${cok(m.Y.next)}.`);
      }, B = () => {
        const e = S.head;
        S.head = 'Y';
        d(13, 1, tr ? (e ? `head'in üstüne Y yazıldı. ${cok(e)} adresi başka yerde yazılı değildi, <b>eski liste kayboldu</b>.` : "head'in üstüne Y yazıldı.") : 'head artık yeni düğümü gösteriyor.');
      }, C1 = () => {
        m.Y.next = m[v.cn].next;
        d(16, 1, tr ? "currNode->next'te artık Y yazıyor. Yeni düğüm <b>kendini</b> gösterdi, liste hiç bitmez." : `currNode'un next'indeki adres yeni düğüme kopyalandı: ${cok(m.Y.next)}. Yeni düğüm sonrakini gösteriyor.`);
      }, D1 = () => {
        const e = m[v.cn].next;
        m[v.cn].next = 'Y';
        d(17, 1, tr ? (e ? `currNode'un next'ine Y yazıldı. ${cok(e)} adresi silindi, <b>arkadaki düğümler kayboldu</b>.` : "currNode'un next'ine Y yazıldı, içindeki NULL silindi.") : `currNode'un next'ine Y yazıldı. ${veri(v.cn)} artık yeni düğümü gösteriyor.`);
      };
      (index === 0 ? (tr ? [B, A] : [A, B]) : tr ? [D1, C1] : [C1, D1]).forEach((k) => k());
      if (!tr) {
        S.sira.splice(index, 0, 'Y');
        S.yer = null;
        onceki = null; // aynı liste düz çizilir, değişen işaretçi yok
      }
      d(19, 1, tr ? "Fonksiyon bitti ama liste bozuk. Önce yeni düğümün next'i yazılmalıydı." : `newNode'un adresi (Y) döner. Aynı liste düz çizildi: yeni düğüm ${index + 1}. sırada.`);
    }
    function bul(it) {
      basla('find');
      const v = S.v, m = S.mem;
      v.x = it.t;
      v.cn = S.head;
      d(1, 1, S.head ? `FindNode(${esc(it.t)}): ilk düğümden başla.` : 'Liste boş, currNode NULL.');
      v.ci = 1;
      d(2, 1, 'currIndex = 1.');
      for (;;) {
        const s = v.cn !== null && C(m[v.cn].it, it) !== 0;
        d(3, 2, v.cn === null ? 'currNode NULL, liste bitti. Döngüden çık.' : s ? `${veri(v.cn)} ≠ ${tag(it)}, devam.` : `${veri(v.cn)} aranan veri. Döngüden çık.`);
        if (!s) break;
        v.cn = m[v.cn].next;
        d(4, 1, `Bir sonraki düğüme geçtik: currNode = ${cok(v.cn)}.`);
        v.ci++;
        d(5, 1, `currIndex = ${v.ci}.`);
      }
      if (v.cn !== null) return d(7, 2, `currNode dolu. Konum <b>${v.ci}</b> döner.`, { mk: { [v.cn]: 'done' } });
      d(7, 1, 'currNode NULL, bulunamadı.');
      d(8, 1, `${tag(it)} listede yok, <b>0</b> döner.`);
    }
    function sil(it) {
      basla('del');
      const v = S.v, m = S.mem;
      v.x = it.t;
      v.pn = null;
      d(1, 1, `DeleteNode(${esc(it.t)}): prevNode NULL, çünkü ilk düğümün önünde düğüm yok.`);
      v.cn = S.head;
      d(2, 1, S.head ? 'currNode ilk düğümde.' : 'Liste boş, currNode NULL.');
      v.ci = 1;
      d(3, 1, 'currIndex = 1.');
      for (;;) {
        const s = v.cn !== null && C(m[v.cn].it, it) !== 0;
        d(4, 2, v.cn === null ? 'currNode NULL, liste bitti. Döngüden çık.' : s ? `${veri(v.cn)} ≠ ${tag(it)}, devam.` : `${veri(v.cn)} silinecek düğüm. Döngüden çık.`);
        if (!s) break;
        v.pn = v.cn;
        d(5, 1, `Önce prevNode buraya gelir: ${cok(v.pn)}.`);
        v.cn = m[v.cn].next;
        d(6, 1, `Sonra currNode ilerler: ${cok(v.cn)}.`);
        v.ci++;
        d(7, 1, `currIndex = ${v.ci}.`);
      }
      d(9, 1, v.cn === null ? 'currNode NULL, bulunamadı.' : 'currNode dolu, bulundu.');
      if (v.cn === null) return d(20, 1, `${tag(it)} listede yok, <b>0</b> döner.`);
      const c = v.cn;
      d(10, 1, v.pn ? 'prevNode dolu, ortadan ya da sondan siliyoruz.' : 'prevNode NULL, ilk düğümü siliyoruz.');
      if (v.pn) {
        m[v.pn].next = m[c].next;
        d(11, 1, `Bypass: ${veri(v.pn)} artık ${cok(m[c].next)} adresini gösteriyor.`);
      } else {
        S.head = m[c].next;
        d(15, 1, `Bypass: head artık ${cok(m[c].next)} adresini gösteriyor.`);
      }
      S.sil.push(c);
      d(v.pn ? 12 : 16, 1, `${veri(c)} düğümünün hafızası geri verildi.`);
      const ci = v.ci;
      S.sira = S.sira.filter((a) => a !== c);
      S.sil = [];
      delete m[c];
      delete v.cn;
      delete v.pn;
      onceki = null;
      d(18, 1, `Silinen düğümün konumu <b>${ci}</b> döner.`);
    }
    function yazdir() {
      basla('disp');
      const v = S.v, m = S.mem;
      v.num = 0;
      d(1, 1, 'Sayaç sıfırlandı.');
      v.cn = S.head;
      d(2, 1, S.head ? 'currNode ilk düğümde.' : 'Liste boş, currNode NULL.');
      for (;;) {
        d(3, 1, v.cn === null ? 'currNode NULL, liste bitti.' : 'currNode dolu, döngüye gir.');
        if (v.cn === null) break;
        S.out.push(m[v.cn].it.t);
        d(4, 1, `Ekrana ${veri(v.cn)} yazıldı.`);
        v.cn = m[v.cn].next;
        d(5, 1, `Bir sonraki düğüme geçtik: currNode = ${cok(v.cn)}.`);
        v.num++;
        d(6, 1, `num = ${v.num}.`);
      }
      S.out.push('Number of nodes in the list: ' + v.num);
      d(8, 1, `Düğüm sayısı yazıldı: <b>${v.num}</b>.`);
    }
    function yikici() {
      basla('yik');
      const v = S.v, m = S.mem;
      v.cn = S.head;
      v.nn = null;
      d(1, 2, S.head ? 'Yıkıcı çalıştı. currNode ilk düğümde, nextNode NULL.' : 'Yıkıcı çalıştı, liste zaten boş.');
      for (;;) {
        d(2, 1, v.cn === null ? 'currNode NULL. Bütün düğümler silindi.' : 'currNode dolu, döngüye gir.');
        if (v.cn === null) break;
        v.nn = m[v.cn].next;
        d(3, 1, `Önce listenin ucunu tut: nextNode = ${cok(v.nn)}.`);
        S.sil.push(v.cn);
        d(4, 1, `${veri(v.cn)} silindi. Sıradakinin adresi nextNode'da.`);
        v.cn = v.nn;
        d(5, 1, `currNode = ${cok(v.cn)}.`);
      }
      kur([]);
    }
    const ISL = {
      ekle: (a) => ekle(parseInt(a[0], 10), V.item(a[1])),
      ters: (a) => ekle(parseInt(a[0], 10), V.item(a[1]), true),
      bul: (a) => bul(V.item(a[0])),
      sil: (a) => sil(V.item(a[0])),
      yaz: yazdir,
      yikici,
    };
    // ters sıradaki ekleme listeyi bozar: gösterimden sonra liste eski haline döner
    const calis = (isler, auto) => {
      frames = [];
      isler.forEach((s) => {
        const [ad, a] = s.split(':');
        const its = veriler();
        ISL[ad]((a || '').split(','));
        if (ad === 'ters') kur(its);
      });
      P.load(frames, auto);
    };
    const goster = (msg) => {
      frames = [];
      basla('ins');
      d([], 0, msg);
      P.load(frames, false);
    };

    const sayi = () => String(V.rnd(1, 1, 99)[0]);
    const yerVar = () => veriler().length < MAX || (P.say(`Bu çizim en çok ${MAX} düğüm gösterir.`), false);
    const deg = (v) => (V.parse(v, 1)[0] || {}).t;
    const iste = () => P.say('Önce Değer kutusuna bir sayı yazın.');
    let ix;
    const ekleDug = (tr) => (v) => {
      if (!yerVar()) return;
      const k = parseInt(ix.value, 10);
      calis([`${tr ? 'ters' : 'ekle'}:${isNaN(k) ? veriler().length : k},${deg(v) || sayi()}`], true);
    };
    const inp = V.opsRow(P, 'Değer', 'ör. 25', '', [
      ['InsertNode', ekleDug(false), 'primary'],
      ['Sırayı ters yaz', ekleDug(true), 'bl-ters'],
      ['FindNode', (v) => (deg(v) ? calis(['bul:' + deg(v)], true) : iste())],
      ['DeleteNode', (v) => (deg(v) ? calis(['sil:' + deg(v)], true) : iste())],
      ['DisplayList', () => calis(['yaz'], true)],
      ['Yıkıcı', () => calis(['yikici'], true)],
    ]);
    ix = V.el('input', 'viz-in sm');
    ix.type = 'number';
    ix.placeholder = 'son';
    ix.title = 'InsertNode için: kaçıncı düğümden sonra (0 = başa)';
    inp.after(V.el('span', 'viz-lbl', 'index'), ix);
    const lis = V.opsRow(P, 'Liste', 'ör. 7, 4, 52, 5', '', [
      ['Listeyi kur', (v) => {
        kur(V.parse(v, MAX));
        goster(veriler().length ? 'Liste kuruldu. Bir işlem seçin.' : 'Liste boş: head NULL.');
      }],
    ], parts[0] === 'bos' ? '' : parts[0]);
    const hazir = (l, ...is) => () => {
      kur(V.parse(l, MAX));
      lis.value = l.split(',').join(', ');
      calis(is, true);
    };
    V.btnRow(P, 'Ekle', [
      ['Boş listeye', hazir('', 'ekle:0,7'), 'primary-soft'],
      ['Başa', hazir('7,5', 'ekle:0,6'), 'primary-soft'],
      ['Ortaya', hazir('7,4,52,5', 'ekle:3,25'), 'primary-soft', 'Hocanın örneği: InsertNode(3, 25)'],
      ['Sona', hazir('7', 'ekle:1,5'), 'primary-soft'],
      ['Yer yok', hazir('6,7,5', 'ekle:8,4'), '', 'InsertNode(8, 4)'],
      ['Ters sıra', hazir('7,4,52,5', 'ters:3,25'), '', "17. satır 16'dan önce çalışırsa"],
    ]);
    V.btnRow(P, 'Sil', [
      ['İlk düğüm', hazir('7,4,52,5', 'sil:7'), 'primary-soft'],
      ['Ortadan', hazir('7,4,52,5', 'sil:52'), 'primary-soft', 'Hocanın örneği: DeleteNode(52)'],
      ['Sondan', hazir('7,4,52,5', 'sil:5'), 'primary-soft'],
      ['Tek eleman', hazir('52', 'sil:52'), 'primary-soft'],
      ['Bulunamayan', hazir('7,4,52,5', 'sil:8')],
    ]);
    V.btnRow(P, 'Program', [
      ["Slayttaki main'i çalıştır", hazir('', 'ekle:0,7', 'ekle:1,5', 'ekle:-1,5', 'ekle:0,6', 'ekle:8,4', 'yaz', 'bul:5', 'bul:4.5', 'sil:7', 'yaz', 'yikici')],
    ]);
    if (parts.length > 1) calis(parts.slice(1), false);
    else goster("Her düğümde veri ve sonraki düğümün adresi var. Son düğümün next'i NULL (∅).");
  };

  // ============================================================ yığın (dizi ile)
  V.reg.yigin = (box, init) => {
    const size = Math.max(3, Math.min(8, parseInt(init, 10) || 5));
    let vals = new Array(size).fill(null);
    let top = -1;
    let out = [];
    let frames = [];
    const P = new V.Player(box, {
      stats: [['top', 'top'], ['max', 'maxTop']],
      legend: [['new', 'Eklenen'], ['cmp', 'Tepedeki'], ['del', 'Çıkarılan']],
      stageClass: 'st-stage',
      code: {
        main: [
          'void Push(const double x)',
          '  if (IsFull()) cout << "Error: the stack is full."   // top == maxTop',
          '  else values[++top] = x;   // once top artar, sonra yazilir',
          '  // top her zaman en ustteki elemani gosterir',
          'double Pop()',
          '  if (IsEmpty()) { cout << "Yigin bos"; return -1; }   // top == -1',
          '  return values[top--];     // once okunur, sonra top azalir',
          'double Top()',
          '  if (IsEmpty()) return -1',
          '  return values[top]',
        ],
      },
      render(f, dur) {
        let col = '';
        for (let i = size - 1; i >= 0; i--) {
          const it = f.vals[i];
          const cls = it ? f.mk[it.id] || (i === f.top ? 'cmp' : '') : '';
          col += `<div class="st-row"><span class="st-i">${i}</span><div class="st-cell${i > f.top ? ' free' : ''}">${it && i <= f.top ? `<div class="cell array ${cls}" data-k="${it.id}"><span>${esc(it.t)}</span></div>` : ''}</div><span class="st-p">${i === f.top ? '← top' : ''}</span></div>`;
        }
        col += `<div class="st-row"><span class="st-i"></span><div class="st-floor">${f.top === -1 ? 'top = −1 (boş)' : ''}</div><span></span></div>`;
        const outH = `<div class="st-out"><span>Çıkanlar (pop):</span>${f.out.map((it) => `<div class="cell array del" data-k="${it.id}"><span>${esc(it.t)}</span></div>`).join('') || '<em>—</em>'}</div>`;
        V.flip(P.stage, `<div class="st-col">${col}</div>${outH}`, dur);
      },
    });
    const snap = (msg, line, mk) => frames.push({ vals: vals.slice(), top, out: out.slice(), mk: mk || {}, msg, line, st: { top, max: size - 1 } });
    const run = (fn) => {
      frames = [];
      fn();
      P.load(frames, true);
    };
    const push = (it) => {
      snap(`Push(${esc(it.t)}): IsFull? top = ${top}, maxTop = ${size - 1} → ${top === size - 1 ? 'evet' : 'hayır'}`, 2);
      if (top === size - 1) return snap('<b>Yığın dolu</b> → hata mesajı, eleman eklenmez.', 2);
      top++;
      vals[top] = it;
      snap(`++top → top = ${top}; values[${top}] = ${tag(it)}.`, 3, { [it.id]: 'new' });
    };
    const pop = () => {
      snap(`Pop(): IsEmpty? top = ${top} → ${top === -1 ? 'evet' : 'hayır'}`, 6);
      if (top === -1) return snap('<b>Yığın boş</b> → −1 döner.', 6);
      const it = vals[top];
      snap(`values[${top}] = ${tag(it)} okunur…`, 7, { [it.id]: 'del' });
      vals[top] = null;
      top--;
      out.push(it);
      snap(`…sonra top-- → top = ${top}. ${tag(it)} döndü (son giren ilk çıkar).`, 7);
    };
    const inp = V.opsRow(P, 'Değer', 'ör. 7', 'Boş bırakılırsa rastgele sayı', [
      ['Push', (v) => run(() => push(V.parse(v, 1)[0] || V.item(String(V.rnd(1, 1, 99)[0]))) || (inp.value = '')), 'primary'],
      ['Pop', () => run(pop)],
      [
        'Top',
        () =>
          run(() =>
            top === -1 ? snap('Top(): yığın boş → −1.', 9) : snap(`Top(): tepedeki ${tag(vals[top])} silinmeden gösterilir.`, 10, { [vals[top].id]: 'cmp' })
          ),
      ],
    ]);
    V.btnRow(P, 'Hazır', [
      [
        'Slayt örneği (main)',
        () =>
          run(() => {
            vals = new Array(size).fill(null);
            top = -1;
            out = [];
            snap('Stack stack(5): top = −1. Sırayla Push(5.0), Push(6.5), Push(−3.0), Push(−8.0).', []);
            ['5', '6.5', '-3', '-8'].forEach((t) => push(V.item(t)));
            snap(`Top: ${tag(vals[top])} (silinmez).`, 10, { [vals[top].id]: 'cmp' });
            pop();
            snap(`Top: ${tag(vals[top])}.`, 10, { [vals[top].id]: 'cmp' });
            while (top > -1) pop();
            snap('while (!IsEmpty()) Pop() bitti: DisplayStack yalnız boş yığını çizer.', []);
          }),
        'primary-soft',
        '10 Liste 2, 59:00',
      ],
      ['Doldur', () => run(() => { for (let k = top; k < size; k++) push(V.item(String(V.rnd(1, 1, 99)[0]))); }), '', 'Dolu yığına push denemesi dahil'],
      ['Boşalt', () => run(() => { for (let k = top; k >= -1; k--) pop(); }), '', 'Boş yığından pop denemesi dahil'],
    ]);
    frames = [];
    snap(`Dizi ile yığın: boyut ${size}, maxTop = ${size - 1}. Boş yığında top = −1.`, []);
    P.load(frames, false);
  };

  // ============================================================ dairesel kuyruk (dizi ile)
  V.reg.kuyruk = (box, init) => {
    const size = Math.max(3, Math.min(8, parseInt(init, 10) || 5));
    let vals = new Array(size).fill(null);
    let front = 0,
      rear = -1,
      counter = 0;
    let out = [];
    let frames = [];
    const P = new V.Player(box, {
      stats: [['front', 'front'], ['rear', 'rear'], ['counter', 'counter']],
      legend: [['new', 'Eklenen'], ['del', 'Çıkarılan'], ['ghost', 'Eski veri (mantıken boş)']],
      stageClass: 'q-stage',
      code: {
        main: [
          'bool Enqueue(double x)',
          '  if (IsFull()) { cout << "Kuyruk dolu"; return false; }   // counter >= maxSize',
          '  rear = (rear + 1) % maxSize;       // dairesel ilerleme',
          '  values[rear] = x;  counter++',
          '  return true',
          'bool Dequeue(double& x)',
          '  if (IsEmpty()) { cout << "Kuyruk bos"; return false; }   // counter == 0',
          '  x = values[front]',
          '  front = (front + 1) % maxSize',
          '  counter--',
          '  return true',
        ],
      },
      render(f, dur) {
        const live = new Set();
        for (let k = 0; k < f.counter; k++) live.add((f.front + k) % size);
        const cells = f.vals
          .map((it, i) => {
            const tags = [];
            if (i === f.front) tags.push('front');
            if (i === f.rear) tags.push('rear');
            let c = '';
            if (it) c = live.has(i) ? `<div class="cell array ${f.mk[it.id] || ''}" data-k="${it.id}"><span>${esc(it.t)}</span></div>` : `<div class="cell array ghost" data-k="g${it.id}"><span>${esc(it.t)}</span></div>`;
            return `<div class="slot q"><div class="q-cell${live.has(i) ? ' live' : ''}">${c}</div><span class="ix">${i}${tags.length ? `<em>${tags.join(', ')}</em>` : ''}</span></div>`;
          })
          .join('');
        const outH = `<div class="st-out"><span>Çıkanlar (dequeue):</span>${f.out.map((it) => `<div class="cell array del" data-k="${it.id}"><span>${esc(it.t)}</span></div>`).join('') || '<em>—</em>'}</div>`;
        V.flip(P.stage, `<div class="arr array q-arr" style="--n:${size}">${cells}</div><p class="q-note">rear = −1 başlangıçta; indisler <code>% maxSize</code> ile başa döner (maxSize = ${size}).</p>${outH}`, dur);
      },
    });
    const snap = (msg, line, mk) => frames.push({ vals: vals.slice(), front, rear, counter, out: out.slice(), mk: mk || {}, msg, line, st: { front, rear, counter } });
    const run = (fn) => {
      frames = [];
      fn();
      P.load(frames, true);
    };
    const enq = (it) => {
      snap(`Enqueue(${esc(it.t)}): IsFull? counter = ${counter}, maxSize = ${size} → ${counter >= size ? 'evet' : 'hayır'}`, 2);
      if (counter >= size) return snap('<b>Kuyruk dolu</b> → false.', 2);
      const old = rear;
      rear = (rear + 1) % size;
      snap(`rear = (${old} + 1) % ${size} = <b>${rear}</b>${old === size - 1 ? ' → dizinin başına döndü (dairesel)' : ''}.`, 3);
      vals[rear] = it;
      counter++;
      snap(`values[${rear}] = ${tag(it)}; counter = ${counter}.`, 4, { [it.id]: 'new' });
    };
    const deq = () => {
      snap(`Dequeue(): IsEmpty? counter = ${counter} → ${counter === 0 ? 'evet' : 'hayır'}`, 7);
      if (counter === 0) return snap('<b>Kuyruk boş</b> → false.', 7);
      const it = vals[front];
      snap(`x = values[${front}] = ${tag(it)} (ilk giren ilk çıkar).`, 8, { [it.id]: 'del' });
      const old = front;
      front = (front + 1) % size;
      counter--;
      out.push(it);
      snap(`front = (${old} + 1) % ${size} = <b>${front}</b>; counter = ${counter}. Eleman kaydırılmaz: O(1).`, [9, 10]);
    };
    const inp = V.opsRow(P, 'Değer', 'ör. 7', 'Boş bırakılırsa rastgele sayı', [
      ['Enqueue', (v) => run(() => enq(V.parse(v, 1)[0] || V.item(String(V.rnd(1, 1, 99)[0])))) || (inp.value = ''), 'primary'],
      ['Dequeue', () => run(deq)],
    ]);
    V.btnRow(P, 'Hazır', [
      [
        'Dairesellik örneği',
        () =>
          run(() => {
            for (let k = 0; k < size - 1; k++) enq(V.item(String(10 * (k + 1))));
            deq();
            deq();
            enq(V.item('77'));
            enq(V.item('88'));
          }),
        'primary-soft',
        'Doldur, ikisini çıkar, iki ekle: rear başa döner',
      ],
      [
        'Slayt örneği (main)',
        () =>
          run(() => {
            vals = new Array(size).fill(null);
            front = 0;
            rear = -1;
            counter = 0;
            out = [];
            snap(`Queue queue(${size}): front = 0, rear = −1, counter = 0. for ile 0, 1, 2, … eklenir.`, []);
            for (let k = 0; k < size; k++) enq(V.item(String(k)));
            enq(V.item(String(size)));
            deq();
            enq(V.item('7'));
          }),
        '',
        'Slayt 39: dolu kuyruğa ekleme, 1 dequeue, Enqueue(7) başa sarar',
      ],
    ]);
    frames = [];
    snap(`Dizi ile dairesel kuyruk: maxSize = ${size}, front = 0, rear = −1, counter = 0.`, []);
    P.load(frames, false);
  };

  // ============================================================ postfix hesaplama
  V.reg.postfix = (box, init) => {
    let frames = [];
    const P = new V.Player(box, {
      stats: [['k', 'Okunan simge'], ['s', 'Yığındaki eleman']],
      legend: [['cmp', 'Okunan simge'], ['new', 'Push'], ['del', 'Pop']],
      stageClass: 'pf-stage',
      code: {
        main: [
          'PostfixHesapla(ifade)',
          '  S = bos yigin',
          '  for (her simge t, soldan saga)',
          '     if (t sayi) S.push(t)',
          '     else',
          '        b = S.pop()     // ilk cikan: SAG islenen',
          '        a = S.pop()     // ikinci cikan: SOL islenen',
          '        S.push(a t b)',
          '  Yaz(S.pop())',
        ],
      },
      render(f, dur) {
        const toks = f.toks.map((t, i) => `<span class="pf-t${i === f.k ? ' on' : i < f.k ? ' past' : ''}">${esc(t)}</span>`).join('');
        const st = f.S.map((it) => `<div class="cell array ${f.mk[it.id] || ''}" data-k="${it.id}"><span>${esc(it.t)}</span></div>`).join('');
        const pops = f.pop.map((it) => `<div class="cell array del" data-k="${it.id}"><span>${esc(it.t)}</span></div>`).join('');
        V.flip(
          P.stage,
          `<div class="pf-toks">${toks}</div><div class="pf-main"><div class="pf-stack"><span class="pf-l">Yığın (alt → tepe)</span><div class="pf-s">${st || '<em>boş</em>'}</div></div><div class="pf-pop"><span class="pf-l">Çıkanlar</span><div class="pf-s">${pops}</div></div></div>`,
          dur
        );
      },
    });
    const fmt = (x) => (Number.isInteger(x) ? String(x) : String(Math.round(x * 100) / 100));
    function run(expr, auto) {
      frames = [];
      const toks = String(expr).trim().split(/\s+/).filter(Boolean);
      let S = [],
        pop = [];
      const snap = (msg, line, k, mk) => frames.push({ toks, k, S: S.slice(), pop: pop.slice(), mk: mk || {}, msg, line, st: { k: Math.max(0, k + 1) + '/' + toks.length, s: S.length } });
      snap(`İfade soldan sağa okunur: sayı → push, işlem → iki pop + sonuç push.`, [1, 2], -1);
      for (let k = 0; k < toks.length; k++) {
        const t = toks[k];
        pop = [];
        if (/^-?\d+(\.\d+)?$/.test(t)) {
          const it = V.item(t);
          S.push(it);
          snap(`${tag(it)} sayı → push.`, 4, k, { [it.id]: 'new' });
          continue;
        }
        if (!/^[-+*/^x×÷]$/.test(t) || S.length < 2) {
          snap(`Hata: "${esc(t)}" için yığında iki sayı yok veya simge tanınmıyor.`, 5, k);
          return P.load(frames, auto);
        }
        const b = S.pop();
        pop = [b];
        snap(`${esc(t)} işlemi: b = pop() = ${tag(b)} (sağ işlenen).`, 6, k);
        const a = S.pop();
        pop = [b, a];
        snap(`a = pop() = ${tag(a)} (sol işlenen).`, 7, k);
        const x = a.n,
          y = b.n;
        const r = { '+': x + y, '-': x - y, '*': x * y, x: x * y, '×': x * y, '/': x / y, '÷': x / y, '^': Math.pow(x, y) }[t];
        const it = V.item(fmt(r));
        S.push(it);
        pop = [];
        snap(`${esc(a.t)} ${esc(t)} ${esc(b.t)} = ${tag(it)} → push.`, 8, k, { [it.id]: 'new' });
      }
      if (S.length === 1) snap(`İfade bitti → sonuç: <b>${esc(S[0].t)}</b>`, 9, toks.length);
      else snap(`İfade bitti ama yığında ${S.length} eleman var: ifade hatalı.`, 9, toks.length);
      P.load(frames, auto);
    }
    V.opsRow(P, 'Sonek ifade', 'ör. 5 6 8 * + 7 6 2 / - 3 * -', 'Simgeler boşlukla ayrılır', [['Hesapla', (v) => v.trim() && run(v, true)]], init);
    run(init || '5 6 8 * + 7 6 2 / - 3 * -', false);
  };

  // ============================================================ parantez (sembol) kontrolü
  V.reg.parantez = (box, init) => {
    const ACMA = '([{',
      KAPAMA = ')]}',
      ES = { ')': '(', ']': '[', '}': '{' };
    let frames = [];
    const P = new V.Player(box, {
      stats: [['k', 'Okunan'], ['s', 'Yığındaki açma']],
      legend: [['cmp', 'Okunan karakter'], ['new', 'Push'], ['done', 'Pop: eşleşti'], ['del', 'Pop: uyuşmadı']],
      stageClass: 'pf-stage',
      code: {
        main: [
          'ParantezKontrol(ifade)',
          '  S = bos yigin',
          '  for (her karakter c, soldan saga)',
          '     if (c acma sembolu) S.push(c)',
          '     else if (c kapama sembolu)',
          '        if (S.isEmpty()) hata      // fazla kapama',
          '        a = S.pop()',
          "        if (a, c'nin esi degil) hata",
          '  if (!S.isEmpty()) hata          // kapanmamis acma',
          '  else "parantezler dogru"',
        ],
      },
      render(f, dur) {
        const toks = f.toks.map((t, i) => `<span class="pf-t${i === f.k ? ' on' : i < f.k ? ' past' : ''}${/^[()[\]{}]$/.test(t) ? '' : ' pz-w'}">${esc(t)}</span>`).join('');
        const st = f.S.map((it) => `<div class="cell array ${f.mk[it.id] || ''}" data-k="${it.id}"><span>${esc(it.t)}</span></div>`).join('');
        const pops = f.pop.map((it) => `<div class="cell array ${f.mk[it.id] || 'done'}" data-k="${it.id}"><span>${esc(it.t)}</span></div>`).join('');
        V.flip(
          P.stage,
          `<div class="pf-toks">${toks}</div><div class="pf-main"><div class="pf-stack"><span class="pf-l">Yığın (alt → tepe)</span><div class="pf-s">${st || '<em>boş</em>'}</div></div><div class="pf-pop"><span class="pf-l">Son çıkan</span><div class="pf-s">${pops}</div></div></div>`,
          dur
        );
      },
    });
    function run(expr, auto) {
      frames = [];
      const toks = String(expr).replace(/\\([{}])/g, '$1').match(/[()[\]{}]|[^()[\]{}\s]+/g) || [];
      let S = [],
        pop = [];
      const snap = (msg, line, k, mk) => frames.push({ toks, k, S: S.slice(), pop: pop.slice(), mk: mk || {}, msg, line, st: { k: Math.max(0, k + 1) + '/' + toks.length, s: S.length } });
      snap('Soldan sağa okunur: açma → push; kapama → pop edip eşleniği mi diye bakılır.', [1, 2], -1);
      for (let k = 0; k < toks.length; k++) {
        const c = toks[k];
        if (ACMA.includes(c)) {
          const it = V.item(c);
          S.push(it);
          pop = [];
          snap(`<b>${esc(c)}</b> açma sembolü → push.`, 4, k, { [it.id]: 'new' });
        } else if (KAPAMA.includes(c)) {
          if (!S.length) {
            pop = [];
            snap(`<b>${esc(c)}</b> kapama geldi ama yığın boş → <b>HATA</b> (fazla kapama).`, 6, k);
            return P.load(frames, auto);
          }
          const a = S.pop();
          if (a.t !== ES[c]) {
            pop = [a];
            snap(`<b>${esc(c)}</b> kapama → pop: <b>${esc(a.t)}</b>. ${esc(a.t)} ile ${esc(c)} eşleniği değil → <b>HATA</b>. Derleyici burada hata verir.`, 8, k, { [a.id]: 'del' });
            return P.load(frames, auto);
          }
          pop = [a];
          snap(`<b>${esc(c)}</b> kapama → pop: <b>${esc(a.t)}</b>, eşleniği ✓ (ikisi de silinmiş olur).`, [5, 7], k, { [a.id]: 'done' });
        }
      }
      pop = [];
      if (S.length) snap(`İfade bitti ama yığında ${S.length} açma sembolü kaldı → <b>HATA</b> (kapanmamış açma).`, 9, toks.length);
      else snap('İfade bitti ve yığın boş → <b>parantezler doğru</b>, kontrol geçildi.', 10, toks.length);
      P.load(frames, auto);
    }
    V.opsRow(P, 'İfade', 'ör. [( )]', 'Yalnız ( ) [ ] { } kontrol edilir; diğer karakterler atlanır', [['Kontrol et', (v) => v.trim() && run(v, true)]], String(init || '').replace(/\\([{}])/g, '$1'));
    V.btnRow(P, 'Hazır', [
      ['Hocanın örneği', () => run('main() { for(i) { x ) }', true), 'primary-soft', '11 Yığın-Kuyruk, 16:40: } yerine ) yazılmış'],
      ['Düzeltilmiş', () => run('main() { for(i) { x } }', true), '', 'Yığın sonda boş: doğru'],
      ['[( )]', () => run('[( )]', true)],
      ['[( ] )', () => run('[( ] )', true)],
      ['( ( )', () => run('( ( )', true), '', 'Kapanmamış açma'],
    ]);
    run(init || 'main() { for(i) { x ) }', false);
  };

  // ============================================================ doğrusal ve ikili arama
  V.reg.arama = (box, init) => {
    let arr = V.parse(init || '3,8,12,17,21,25,30,34,41,47,52,58,63,70,77', 16).sort(C);
    let frames = [];
    let mode = 'ikili';
    const P = new V.Player(box, {
      stats: [['cmp', 'Karşılaştırma'], ['lim', 'Üst sınır']],
      legend: [['cmp', 'Bakılan (orta)'], ['done', 'Bulundu'], ['out', 'Elenen']],
      code: {
        dogrusal: ['DogrusalAra(D, n, x)', '  for (i = 0; i < n; i++)', '     if (D[i] == x)', '        return i', '  return -1          // bulunamadi'],
        ikili: [
          'IkiliAra(D, n, x)',
          '  ilk = 0;  son = n - 1',
          '  while (ilk <= son)',
          '     orta = (ilk + son) / 2',
          '     if (D[orta] == x) return orta',
          '     if (x < D[orta]) son = orta - 1',
          '     else             ilk = orta + 1',
          '  return -1',
        ],
      },
      codeTitles: { dogrusal: 'Doğrusal arama · O(n)', ikili: 'İkili arama · O(log n)' },
      render(f, dur) {
        V.flip(P.stage, V.arrHTML(f, 'array'), dur);
      },
    });
    function run(x, auto) {
      frames = [];
      const n = arr.length;
      const st = { cmp: 0, lim: mode === 'ikili' ? `⌊log₂${n}⌋+1 = ${Math.floor(Math.log2(n)) + 1}` : `n = ${n}` };
      const snap = (msg, line, o) => frames.push(Object.assign({ a: arr.slice(), msg, line, code: mode, st: Object.assign({}, st) }, o));
      if (mode === 'dogrusal') {
        snap(`Doğrusal arama: ${tag(x)} baştan sona tek tek aranır (dizinin sıralı olması gerekmez).`, 1, {});
        for (let i = 0; i < n; i++) {
          st.cmp++;
          const eq = C(arr[i], x) === 0;
          snap(`D[${i}] = ${tag(arr[i])} == ${tag(x)} ? → ${eq ? 'evet' : 'hayır'}`, eq ? [3, 4] : 3, { mk: { [i]: eq ? 'done' : 'cmp' }, ptr: { [i]: 'i' }, done: [] });
          if (eq) return snap(`<b>Bulundu</b>: indis ${i} (${st.cmp} karşılaştırma).`, 4, { mk: { [i]: 'done' } }), P.load(frames, auto);
        }
        snap(`Dizi bitti → ${tag(x)} yok, −1 döner (${st.cmp} karşılaştırma = n: en kötü durum).`, 5, {});
        return P.load(frames, auto);
      }
      let ilk = 0,
        son = n - 1;
      snap(`İkili arama (dizi sıralı): ilk = 0, son = ${n - 1}.`, 2, { range: [ilk, son], ptr: { 0: 'ilk', [n - 1]: 'son' } });
      while (ilk <= son) {
        const orta = (ilk + son) >> 1;
        const ptr = {};
        ptr[ilk] = 'ilk';
        ptr[son] = (ptr[son] ? ptr[son] + ',' : '') + 'son';
        ptr[orta] = (ptr[orta] ? ptr[orta] + ',' : '') + 'orta';
        st.cmp++;
        snap(`orta = (${ilk} + ${son}) / 2 = ${orta}; D[orta] = ${tag(arr[orta])} == ${tag(x)} ?`, [4, 5], { range: [ilk, son], mk: { [orta]: 'cmp' }, ptr });
        const c = C(x, arr[orta]);
        if (c === 0) {
          snap(`<b>Bulundu</b>: indis ${orta} (${st.cmp} karşılaştırma; ${n} elemanda en fazla ${Math.floor(Math.log2(n)) + 1}).`, 5, { range: [orta, orta], mk: { [orta]: 'done' }, ptr: { [orta]: 'orta' } });
          return P.load(frames, auto);
        }
        if (c < 0) son = orta - 1;
        else ilk = orta + 1;
        snap(`${tag(x)} ${c < 0 ? '<' : '>'} ${tag(arr[orta])} → ${c < 0 ? `sağ yarı elendi, son = ${son}` : `sol yarı elendi, ilk = ${ilk}`}.`, c < 0 ? 6 : 7, { range: [ilk, son], ptr: Object.assign({}, ilk < n ? { [ilk]: 'ilk' } : {}, son >= 0 ? { [son]: 'son' } : {}) });
      }
      snap(`ilk > son → ${tag(x)} yok, −1 döner (${st.cmp} karşılaştırma).`, 8, { range: [0, -1] });
      P.load(frames, auto);
    }
    const inp = V.opsRow(P, 'Aranan', 'ör. 41', '', [['Ara', (v) => V.parse(v, 1).length && run(V.parse(v, 1)[0], true), 'primary']]);
    V.btnRow(P, 'Yöntem', [
      ['İkili arama', (b) => ((mode = 'ikili'), seg(b), run(V.parse(inp.value || '41', 1)[0], true)), 'on'],
      ['Doğrusal arama', (b) => ((mode = 'dogrusal'), seg(b), run(V.parse(inp.value || '41', 1)[0], true))],
      ['Olmayan değer', () => run(V.item(String(arr[arr.length - 1].n + 1)), true), '', 'En kötü durum'],
      ['Yeni dizi', () => ((arr = V.rnd(15, 1, 99).sort((a, b) => a - b).map(String).map(V.item)), run(arr[V.rnd(1, 0, 14)[0]], true))],
    ]);
    const seg = (b) => b.parentNode.querySelectorAll('.viz-btn').forEach((x, i) => i < 2 && x.classList.toggle('on', x === b));
    inp.value = '41';
    run(V.item('41'), false);
  };

  // ============================================================ graf: BFS, DFS ve topolojik sıralama
  let graphCount = 0;
  V.reg.graf = (box, init) => {
    // Örnekler "topo;kenarlar" veya "bfs:kaynak:hedef;kenarlar" ("dfs:" de olur) ile açılabilir.
    const preset = /^(?:(topo)|(bfs|dfs):([^:;]+):([^:;]+));(.+)$/.exec(init || '');
    const edgeText = preset ? preset[5] : init || 'A-C,A-D,A-E,C-E,D-E,B';
    let G = parseG(edgeText);
    let mode = preset?.[1] || preset?.[2] || 'bfs';
    let order = preset ? 'girdi' : 'onde';
    let start = G.nodes.includes(preset?.[3]) ? preset[3] : G.nodes[0];
    let target = G.nodes.includes(preset?.[4]) ? preset[4] : G.nodes.at(-1);
    const markerId = 'graf-ok-' + ++graphCount;
    const P = new V.Player(box, {
      stats: [['v', 'Ziyaret edilen'], ['o', 'Çıktıya yazılan'], ['e', 'Bakılan kenar']],
      legend: [['cmp', 'İşlenen düğüm'], ['new', 'Kuyrukta / yığında'], ['vis', 'Ziyaret edildi'], ['fin', 'Bitti (sonrakök)']],
      stageClass: 'g-stage',
      code: {
        bfs: [
          'BFS(G, s)',
          '  her u icin d[u] = sonsuz; pred[u] = -1',
          '  d[s] = 0;  Q.enqueue(s)',
          '  while (!Q.isEmpty())',
          '     u = Q.dequeue();  Yaz(u)',
          '     for (her komsu v, oncelik sirasiyla)',
          '        if (d[v] == sonsuz)',
          '           d[v] = d[u] + 1;  pred[v] = u',
          '           Q.enqueue(v)',
        ],
        dfs: [
          'DFS(u)',
          '  u.ziyaret = true',
          '  Yaz(u)              // oncekok sirasi',
          '  for (her komsu v, oncelik sirasiyla)',
          '     if (v.ziyaret == false)',
          '        DFS(v)',
          '  Yaz(u)              // sonrakok sirasi',
        ],
        topo: [
          'TOPOLOJIK_SIRALA(G)',
          '  her dugumun gelen derecesini hesapla',
          '  giren[u] == 0 olanlari Q kuyruguna ekle',
          '  while (!Q.isEmpty())',
          '     u = Q.dequeue();  Yaz(u)',
          '     for (her u -> v oku, oncelik sirasiyla)',
          '        giren[v] = giren[v] - 1',
          '        if (giren[v] == 0) Q.enqueue(v)',
          '  if (cikti sayisi < dugum sayisi) DonguVar()',
        ],
      },
      codeTitles: {
        bfs: 'Genişlik öncelikli (kuyruk) · O(V+E)',
        dfs: 'Derinlik öncelikli (yığın / özyineleme) · O(V+E)',
        topo: 'Topolojik sıralama (Kahn) · O(V+E)',
      },
      render(f) {
        const R = 120,
          cx = 170,
          cy = 145;
        const pos = new Map(G.nodes.map((n, i) => {
          const a = -Math.PI / 2 + (2 * Math.PI * i) / G.nodes.length;
          return [n, [cx + R * Math.cos(a), cy + R * Math.sin(a)]];
        }));
        const path = [];
        if (f.dist?.has(target)) {
          for (let node = target; node !== undefined; node = f.prev.get(node)) path.unshift(node);
        }
        const pathEdges = new Set(path.slice(1).map((n, i) => edgeKey(path[i], n)));
        let s = `<defs><marker id="${markerId}" viewBox="0 0 10 10" refX="10" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" class="ga"/></marker></defs>`;
        G.edges.forEach(([a, b, dir]) => {
          const [x1, y1] = pos.get(a);
          const [x2, y2] = pos.get(b);
          const key = edgeKey(a, b);
          const reverse = dir ? null : edgeKey(b, a);
          const cls = pathEdges.has(key) || pathEdges.has(reverse) || (f.look && (f.look === key || f.look === reverse))
            ? 'look'
            : f.tree.includes(key) || f.tree.includes(reverse) ? 'tree' : '';
          const arrow = dir ? ` marker-end="url(#${markerId})"` : '';
          if (a === b) {
            const dx = (cx - x1) / R;
            const dy = (cy - y1) / R;
            const startX = x1 + 17 * dx - 13 * dy;
            const startY = y1 + 17 * dy + 13 * dx;
            const endX = x1 + 17 * dx + 13 * dy;
            const endY = y1 + 17 * dy - 13 * dx;
            s += `<path class="ge ${cls}" fill="none" d="M${startX},${startY} C${x1 + 56 * dx - 29 * dy},${y1 + 56 * dy + 29 * dx} ${x1 + 56 * dx + 29 * dy},${y1 + 56 * dy - 29 * dx} ${endX},${endY}"${arrow}/>`;
          } else {
            const L = Math.hypot(x2 - x1, y2 - y1);
            const ux = (x2 - x1) / L;
            const uy = (y2 - y1) / L;
            const offset = dir && G.edges.some(([x, y, directed]) => directed && x === b && y === a) ? 5 : 0;
            s += `<line class="ge ${cls}" x1="${x1 + ux * 21 - uy * offset}" y1="${y1 + uy * 21 + ux * offset}" x2="${x2 - ux * 23 - uy * offset}" y2="${y2 - uy * 23 + ux * offset}"${arrow}/>`;
          }
        });
        G.nodes.forEach((n) => {
          const [x, y] = pos.get(n);
          const cls = f.cur === n ? 'cmp' : f.fin.includes(n) ? 'fin' : f.inQ.includes(n) ? 'new' : f.vis.includes(n) ? 'done' : '';
          s += `<g class="gn ${cls}"><circle cx="${x}" cy="${y}" r="20"/><text x="${x}" y="${y + 5}">${esc(n)}</text></g>`;
        });
        const lst = (lbl, arr, cls) => `<div class="g-l"><span>${lbl}</span>${arr.length ? arr.map((x) => `<b class="${cls || ''}">${esc(x)}</b>`).join('') : '<em>—</em>'}</div>`;
        const table = (caption, headers, row) =>
          `<table class="final-table"><caption>${caption}</caption><thead><tr><th scope="col">Düğüm</th>${headers.map((h) => `<th scope="col">${h}</th>`).join('')}</tr></thead><tbody>` +
          G.nodes.map((n) => `<tr><th scope="row">${esc(n)}</th>${row(n).map((v) => `<td>${esc(v)}</td>`).join('')}</tr>`).join('') +
          '</tbody></table>';
        let details = '';
        if (f.dist) {
          details = table('BFS yol tablosu', ['Uzaklık', 'Önceki'], (n) => [f.dist.get(n) ?? '∞', f.prev.get(n) ?? '—']);
          details += path.length
            ? lst(`${esc(start)} → ${esc(target)} en kısa yol (${f.dist.get(target)} kenar)`, path)
            : `<div class="g-l"><span>${esc(start)} → ${esc(target)}</span><em>${f.complete ? 'Yol yok.' : 'Hedef henüz keşfedilmedi.'}</em></div>`;
        }
        if (f.degree) {
          details = table('Topolojik sıra tablosu', ['Kalan gelen derece'], (n) => [f.degree.get(n) ?? 'Çıktıda']);
        }
        const outputTitle = { bfs: 'BFS ziyaret sırası', dfs: 'Öncekök (ilk ziyaret)', topo: 'Topolojik çıktı' };
        P.stage.innerHTML =
          `<div class="g-wrap"><svg class="g-svg" viewBox="20 0 300 290">${s}</svg><div class="g-side">` +
          lst(f.code === 'dfs' ? 'Yığın (alt → tepe)' : 'Kuyruk (ön → arka)', f.inQ, 'q') +
          lst(outputTitle[f.code], f.out) +
          (f.code === 'dfs' ? lst('Sonrakök sırası', f.fin, 'fin') : '') +
          `<div class="g-l adj"><span>Komşuluk listesi</span>${G.nodes.map((n) => `<code>${esc(n)}: ${nb(n).map(esc).join(', ') || '—'}</code>`).join('')}</div></div></div>` +
          details;
      },
    });
    function edgeKey(a, b) {
      return JSON.stringify([a, b]);
    }
    function parseG(s) {
      const nodes = new Set();
      const edges = [];
      String(s)
        .split(/[,;\s]+/)
        .filter(Boolean)
        .forEach((tok) => {
          const m = tok.match(/^([^->]+)(-|>)([^->]+)$/);
          if (m) {
            const a = V.up(m[1]),
              b = V.up(m[3]);
            nodes.add(a);
            nodes.add(b);
            edges.push([a, b, m[2] === '>']);
          } else nodes.add(V.up(tok));
        });
      const arr = [...nodes].map(V.item).sort(C).map((x) => x.t);
      const adj = new Map([...nodes].map((n) => [n, new Set()]));
      for (const [a, b, dir] of edges) {
        adj.get(a).add(b);
        if (!dir) adj.get(b).add(a);
      }
      return { nodes: arr, edges, adj };
    }
    function sorted(nodes) {
      if (order === 'girdi') return [...nodes];
      const s = [...nodes].map(V.item).sort(C).map((x) => x.t);
      return order === 'onde' ? s : s.reverse();
    }
    function nb(u) {
      return sorted(G.adj.get(u));
    }
    function run(auto) {
      const frames = [];
      const vis = [],
        out = [],
        fin = [],
        inQ = [],
        tree = [];
      const dist = new Map();
      const prev = new Map();
      const degree = new Map();
      let e = 0;
      const snap = (msg, line, cur, look, complete = false) => {
        const frame = {
          msg, line, code: mode, cur, look, complete,
          vis: vis.slice(), out: out.slice(), fin: fin.slice(), tree: tree.slice(), inQ: inQ.slice(),
          st: mode === 'topo' ? { o: out.length, e } : { v: vis.length, e },
        };
        if (mode === 'bfs') {
          frame.dist = new Map(dist);
          frame.prev = new Map(prev);
        }
        if (mode === 'topo') frame.degree = new Map(degree);
        frames.push(frame);
      };
      const priorities = { onde: 'alfabetik olarak önde olan önce', sonda: 'alfabetik olarak sonda olan önce', girdi: 'verilen sırayla' };
      const pr = priorities[order];
      if (mode === 'bfs') {
        dist.set(start, 0);
        vis.push(start);
        inQ.push(start);
        snap(`BFS, ${tag({ t: start })}'${V.eks(start, 'den')} başlar (${pr}). ${esc(start)} ziyaret edildi, kuyruğa eklendi.`, [2, 3], null);
        while (inQ.length) {
          const u = inQ.shift();
          out.push(u);
          snap(`u = dequeue() = ${tag({ t: u })} → yaz. Komşuları: ${nb(u).map(esc).join(', ') || 'yok'}.`, 5, u);
          for (const v of nb(u)) {
            e++;
            if (!dist.has(v)) {
              vis.push(v);
              inQ.push(v);
              dist.set(v, dist.get(u) + 1);
              prev.set(v, u);
              tree.push(edgeKey(u, v));
              snap(`${esc(v)} keşfedildi → uzaklık ${dist.get(v)}, önceki ${esc(u)}. Kuyruğa ekle.`, [7, 8, 9], u, edgeKey(u, v));
            } else snap(`${esc(v)} zaten ziyaret edilmiş → atla.`, 7, u, edgeKey(u, v));
          }
        }
        const kalan = G.nodes.filter((x) => !vis.includes(x));
        snap(`Kuyruk boş → bitti. <b>BFS sırası: ${out.map(esc).join(', ')}</b>${kalan.length ? `. ${kalan.map(esc).join(', ')}: ${esc(start)}'${V.eks(start, 'den')} yol yok.` : ''}`, 4, null, null, true);
      } else if (mode === 'dfs') {
        const dfs = (u, par) => {
          vis.push(u);
          out.push(u);
          inQ.push(u);
          if (par) tree.push(edgeKey(par, u));
          snap(`DFS(${esc(u)}): ziyaret edildi, öncekök listesine yazıldı. Yığın: [${inQ.map(esc).join(', ')}]`, [2, 3], u, par ? edgeKey(par, u) : null);
          for (const v of nb(u)) {
            e++;
            if (!vis.includes(v)) {
              snap(`${esc(u)}'${V.eks(u, 'in')} komşusu ${esc(v)} ziyaret edilmemiş → DFS(${esc(v)}).`, [5, 6], u, edgeKey(u, v));
              dfs(v, u);
            } else snap(`${esc(u)}'${V.eks(u, 'in')} komşusu ${esc(v)} zaten ziyaret edilmiş → atla.`, 5, u, edgeKey(u, v));
          }
          inQ.pop();
          fin.push(u);
          snap(`${esc(u)}'${V.eks(u, 'in')} bütün komşuları bitti → <b>sonrakök listesine yaz</b>. Yığın: [${inQ.map(esc).join(', ')}]`, 7, u);
        };
        snap(`DFS, ${tag({ t: start })}'${V.eks(start, 'den')} başlar (${pr}).`, 1, null);
        dfs(start, null);
        const kalan = G.nodes.filter((x) => !vis.includes(x));
        snap(`Bitti. Öncekök: ${out.map(esc).join(', ')} · <b>Sonrakök: ${fin.map(esc).join(', ')}</b>${kalan.length ? `. ${kalan.map(esc).join(', ')}: yol yok.` : ''}`, [], null);
      } else {
        for (const u of G.nodes) degree.set(u, 0);
        for (const neighbors of G.adj.values()) {
          for (const v of neighbors) degree.set(v, degree.get(v) + 1);
        }
        inQ.push(...sorted(G.adj.keys()).filter((u) => degree.get(u) === 0));
        snap(`Gelen dereceler hesaplandı. Sıfır gelen dereceli düğümler (${pr}) başlangıç kuyruğunda.`, [2, 3]);
        while (inQ.length) {
          const u = inQ.shift();
          out.push(u);
          vis.push(u);
          degree.delete(u);
          snap(`${esc(u)} kuyruktan çıktı ve sıraya yazıldı.`, 5, u);
          for (const v of nb(u)) {
            e++;
            const next = degree.get(v) - 1;
            degree.set(v, next);
            if (next === 0) inQ.push(v);
            const change = `${esc(u)} → ${esc(v)} kaldırıldı. ${esc(v)} için kalan derece ${next + 1} → ${next}.`;
            snap(change + (next === 0 ? ` ${esc(v)} kuyruğa eklendi.` : ''), next === 0 ? [7, 8] : 7, u, edgeKey(u, v));
          }
        }
        if (out.length === G.nodes.length) {
          snap(`Kuyruk boş. <b>Tam topolojik sıra: ${out.map(esc).join(', ')}</b>.`, 9);
        } else {
          const partial = out.map(esc).join(', ') || 'boş';
          snap(`Kuyruk boş. Graf döngü içeriyor. <b>Kısmi çıktı: ${partial}</b>. Yazılamayanlar: ${[...degree.keys()].map(esc).join(', ')}.`, 9);
        }
      }
      P.load(frames, auto);
    }
    const onlyDirected = (g) => g.edges.every(([, , dir]) => dir);
    V.opsRow(P, 'Kenarlar', 'A-C, A-D, C>E (> yönlü)', 'A-B yönsüz, A>B yönlü; tek etiket yalıtık düğüm', [
      [
        'Uygula',
        (v) => {
          const g = parseG(v);
          if (g.nodes.length < 2 || g.nodes.length > 10) return P.say('2 ile 10 arası düğüm girin.');
          G = g;
          if (mode === 'topo' && !onlyDirected(G)) mode = 'bfs';
          start = G.nodes[0];
          target = G.nodes.at(-1);
          stIn.value = start;
          targetIn.value = target;
          run(true);
        },
      ],
    ], edgeText);
    const stIn = V.opsRow(P, 'Başlangıç', 'A', '', [
      [
        'BFS',
        (v, inp) => {
          mode = 'bfs';
          start = G.nodes.includes(V.up(v)) ? V.up(v) : G.nodes[0];
          inp.value = start;
          run(true);
        },
        'primary',
      ],
      [
        'DFS + sonrakök',
        () => {
          mode = 'dfs';
          start = G.nodes.includes(V.up(stIn.value)) ? V.up(stIn.value) : G.nodes[0];
          stIn.value = start;
          run(true);
        },
      ],
    ], start);
    const targetIn = V.opsRow(P, 'BFS hedefi', 'Hedef düğüm', '', [
      ['Yolu göster', (v, inp) => {
        const node = V.up(v);
        if (!G.nodes.includes(node)) return P.say('Grafın içinde bir hedef düğüm seçin.');
        target = node;
        inp.value = target;
        if (mode !== 'bfs') {
          mode = 'bfs';
          start = G.nodes.includes(V.up(stIn.value)) ? V.up(stIn.value) : G.nodes[0];
          stIn.value = start;
          run(true);
        } else {
          P.go(P.i, 0);
        }
      }],
    ], target);
    V.btnRow(P, 'Yönlü graf', [
      ['Topolojik sırala', () => {
        if (!onlyDirected(G)) return P.say('Topolojik sıralama için bütün kenarları A>B biçiminde yönlü girin.');
        mode = 'topo';
        run(true);
      }],
    ]);
    const tog = (b) => b.parentNode.querySelectorAll('.viz-btn').forEach((x) => x.classList.toggle('on', x === b));
    V.btnRow(P, 'Öncelik', [
      ['Alfabetik önde önce', (b) => ((order = 'onde'), tog(b), run(true)), order === 'onde' ? 'on' : ''],
      ['Alfabetik sonda önce', (b) => ((order = 'sonda'), tog(b), run(true))],
      ['Verilen sıra', (b) => ((order = 'girdi'), tog(b), run(true)), order === 'girdi' ? 'on' : ''],
    ]);
    run(false);
  };
})();
