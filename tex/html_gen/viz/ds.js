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

  // ============================================================ yığın ve kuyruk: ortak parçalar
  // Satır numaraları, durumlar ve işlem sayımı tex/frag/uret_yigin_kuyruk.py ile aynıdır (05. bölümdeki kod).
  const hucre = (it, cls, key) => `<div class="cell array ${cls || ''}" data-k="${key || it.id}"><span>${esc(it.t)}</span></div>`;
  const ykDizi = (ad, l, cls) => `<div class="st-out"><span>${ad}</span>${l.map((it) => hucre(it, cls, 'o' + it.id)).join('') || '<em>—</em>'}</div>`;
  const ykEkran = (l) => (l.length ? `<div class="bl-out"><i>Ekran</i>${l.map((t) => `<b>${esc(t)}</b>`).join('')}</div>` : '');
  const ykKod = (P, f) => `<div class="bl-kod">${f.k ? `<i>satır ${f.k}</i>${esc(P.cfg.code[f.code][f.k - 1].trim().replace(/->/g, '-\u2060>'))}` : ''}</div>`;
  const ykNull = (a) => (a === null || a === undefined ? '∅' : a);
  let ykNo = 0;
  const ykOklar = (id) => ['n', 'deg', 'nx', 'cmp', 'pv'].map((c) => `<marker id="${id}-${c}" class="bl-m ${c}" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="7" markerHeight="7" markerUnits="userSpaceOnUse" orient="auto"><path d="M0 0L8 4L0 8z"/></marker>`).join('');
  const ykKutu = (x, y, w, h, t, cls) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="5" class="${cls || ''}"/><text x="${x + w / 2}" y="${y + h / 2 + 5}">${esc(String(t))}</text>`;
  const ykMem = (m) => {
    const r = {};
    for (const a in m) r[a] = { it: m[a].it, next: m[a].next };
    return r;
  };
  // telefonda çizim en çok %75'e küçülür, sığmazsa kutu yana kayar
  const ykSvg = (P, W, H, ic, ad) => {
    const en = P.stage.clientWidth ? P.stage.clientWidth - 24 : W, k = Math.min(1, Math.max(0.75, en / W));
    return `<div class="bl-sc yk-sc"><svg viewBox="0 0 ${W} ${H}" width="${W * k}" height="${H * k}" role="img" aria-label="${ad}">${ic}</svg></div>`;
  };
  const ykSec = (P, label, secenekler, deger, fn) => {
    const row = V.el('label', 'viz-row'), s = V.el('select', 'viz-in');
    secenekler.forEach(([v, t]) => {
      const o = V.el('option', '', esc(t));
      o.value = v;
      s.append(o);
    });
    s.value = deger;
    s.onchange = () => fn(s.value);
    row.append(V.el('span', 'viz-lbl', label), s);
    P.ops.append(row);
    return s;
  };
  const ykSayi = () => String(V.rnd(1, 1, 99)[0]);
  const ykDeg = (v) => (V.parse(v, 1)[0] || {}).t || ykSayi();
  const HATA = (x) => `cout << "Error: the ${x}." << endl;`;

  // ============================================================ yığın (dizi ya da bağlantılı liste ile)
  V.reg.yigin = (box, init) => {
    const parts = String(init || '5').split(';').map((s) => s.trim()).filter(Boolean);
    let liste = parts[0] === 'liste';
    const size = Math.max(3, Math.min(8, parseInt(parts[0], 10) || 5)), MAX = 6, id = 'yy' + ++ykNo;
    let S, frames = [], onceki = null, code = 'push', T = 0, isler = parts.slice(1);
    const kur = () => (S = { vals: new Array(size).fill(null), t: -1, mem: {}, head: null, cik: [], out: [], sil: null, yeni: null });
    kur();
    const zincir = (s) => {
      const r = [];
      for (let a = s.head; a; a = s.mem[a].next) r.push(a);
      return r;
    };
    const P = new V.Player(box, {
      stats: [['top', 'Tepe', 'Dizide top, listede head'], ['n', 'Eleman'], ['T', 'İşlem', 'Son fonksiyonun işlem sayısı']],
      legend: [['cmp', 'Tepedeki'], ['new', 'Eklenen'], ['ghost', 'Eski veri (yığına ait değil)']],
      stageClass: 'bl-stage yk-stage',
      code: {
        push: ['if (IsFull())', '    ' + HATA('stack is full'), 'else', '    values[++top] = x;'],
        pop: ['if (IsEmpty()) {', '    ' + HATA('stack is empty'), '    return -1;', '}', 'else', '    return values[top--];'],
        top: ['if (IsEmpty()) {', '    ' + HATA('stack is empty'), '    return -1;', '}', 'else', '    return values[top];'],
        yaz: ['cout << "top -->";', 'for (int i = top; i >= 0; i--)', '    cout << "\\t|\\t" << values[i] << "\\t|" << endl;', 'cout << "\\t|---------------|" << endl;'],
        lpush: ['InsertNode(0, x);           // calisan satirlari:', '    newNode = new Node;  newNode->data = x;', '    newNode->next = head;', '    head = newNode;'],
        lpop: ['if (head == NULL) {', '    ' + HATA('stack is empty'), '    return -1;', '}', 'else {', '    double val = head->data;', '    DeleteNode(val);', '    return val;', '}'],
        ltop: ['if (head == NULL) {', '    ' + HATA('stack is empty'), '    return -1;', '}', 'else', '    return head->data;'],
        lyaz: ['DisplayList();'],
      },
      codeTitles: { push: 'void Push(const double x)', pop: 'double Pop()', top: 'double Top()', yaz: 'void DisplayStack()', lpush: 'void Push(const double x)', lpop: 'double Pop()', ltop: 'double Top()', lyaz: 'void DisplayStack()' },
      render(f, dur) {
        const s = f.s;
        let g = '';
        if (!f.liste) {
          for (let i = size - 1; i >= 0; i--) {
            const it = s.vals[i], canli = i <= s.t;
            const cls = !canli ? 'ghost' : i === s.t ? (s.yeni === i ? 'new' : 'cmp') : '';
            g += `<div class="st-row"><span class="st-i">${i}</span><div class="st-cell">${it ? hucre(it, cls) : ''}</div><span class="st-p">${i === s.t ? '← top' : ''}</span></div>`;
          }
          g = `<div class="st-col">${g}<div class="st-row"><span class="st-i"></span><div class="st-floor"></div><span class="st-p">${s.t === -1 ? '← top = −1' : ''}</span></div></div>`;
        } else {
          const o = f.o || s, ad = Object.keys(s.mem), n = ad.length, A = 56, Y0 = 26, YN = Math.max(n, 1) * A + Y0, X = 118, w = 52, h = 34;
          const y = {}, c = [];
          ad.forEach((a, i) => (y[a] = Y0 + (n - 1 - i) * A));
          const H = YN + 46;
          c.push(`<path class="yk-kap" d="M${X - 12} ${Y0 - 14}V${H - 4}H${X + 2 * w + 12}V${Y0 - 14}"/>`);
          c.push(`<g class="bl-null">${ykKutu(X + w - 10, YN, 62, 30, 'NULL')}</g>`);
          ad.forEach((a) => {
            const m = s.mem[a], cl = a === s.sil ? 'del' : a === s.yeni ? 'new' : a === s.head ? 'cmp' : '';
            c.push(`<g class="bl-n ${cl}" data-a="${a}">${ykKutu(X, y[a], w, h, m.it.t)}${ykKutu(X + w, y[a], w, h, m.next === '?' ? '?' : ykNull(m.next))}<text class="l s" x="${X + 2 * w + 20}" y="${y[a] + h / 2 + 5}">${a}</text></g>`);
            if (m.next !== '?') {
              const deg = o.mem[a] && o.mem[a].next !== m.next ? 'deg' : '';
              c.push(`<path class="bl-ok ${deg}" d="M${X + 1.5 * w} ${y[a] + h}V${(m.next === null ? YN : y[m.next]) - 1}" marker-end="url(#${id}-${deg || 'n'})"/>`);
            }
          });
          const hy = s.head ? y[s.head] : YN - 2, deg = f.o && o.head !== s.head ? 'deg' : '';
          c.push(`<g class="bl-h">${ykKutu(14, hy, 50, h, ykNull(s.head))}<text class="l" x="39" y="${hy - 8}">head</text></g>`);
          c.push(`<path class="bl-ok ${deg}" d="M64 ${hy + h / 2}H${(s.head ? X : X + w - 10) - 2}" marker-end="url(#${id}-${deg || 'n'})"/>`);
          g = ykSvg(P, 282, H, `<defs>${ykOklar(id)}</defs>` + c.join(''), 'bağlantılı liste ile yığın');
        }
        V.flip(P.stage, `<div class="yk-iki">${g}<div class="yk-yan">${ykDizi('Çıkanlar', s.cik)}${ykEkran(s.out)}</div></div>${ykKod(P, f)}`, dur);
      },
    });
    const d = (k, is, msg, line) => {
      T += is;
      const s = { vals: S.vals.slice(), t: S.t, mem: ykMem(S.mem), head: S.head, cik: S.cik.slice(), out: S.out.slice(), sil: S.sil, yeni: S.yeni };
      frames.push({ s, o: onceki, k, code, liste, T, msg, line: line || k || [], st: { top: liste ? ykNull(s.head) : s.t, n: liste ? zincir(s).length : s.t + 1, T } });
      onceki = s;
    };
    const basla = (c) => {
      code = (liste ? 'l' : '') + c;
      T = 0;
      onceki = null;
      S.out = [];
      S.yeni = S.sil = null;
    };
    const ISL = {
      push(a) {
        const it = V.item(a);
        basla('push');
        if (liste) {
          const y = 'A' + (Object.keys(S.mem).length + 1);
          S.mem[y] = { it, next: '?' };
          S.yeni = y;
          d(2, 10, `Push(${esc(it.t)}): yeni düğüm oluştu, adresi <b>${y}</b>. Henüz listeye bağlı değil.`, [1, 2]);
          S.mem[y].next = S.head;
          d(3, 1, `Yeni düğüm eski tepeyi gösteriyor: <b>${S.head || 'NULL'}</b>.`);
          S.head = y;
          d(4, 2, `head yeni düğüme geçti. Tepede ${tag(it)} var.`);
          return;
        }
        const dolu = S.t === size - 1;
        d(1, 1, `Push(${esc(it.t)}): top = ${S.t}, maxTop = ${size - 1}. ${dolu ? '<b>Dolu.</b>' : 'Dolu değil.'}`);
        if (dolu) return d(2, 1, 'Hata mesajı yazılır, eleman <b>eklenmez</b>.');
        S.t++;
        d(4, 0, `Önce top artar: top = <b>${S.t}</b>. Hücreye henüz yazılmadı.`);
        S.vals[S.t] = it;
        S.yeni = S.t;
        d(4, 1, `Sonra yazılır: values[${S.t}] = ${tag(it)}.`);
      },
      pop() {
        basla('pop');
        const bos = liste ? !S.head : S.t === -1;
        d(1, 1, liste ? `Pop(): head ${bos ? 'NULL, yığın <b>boş</b>.' : 'NULL değil.'}` : `Pop(): top = ${S.t}. ${bos ? 'Yığın <b>boş</b>.' : 'Yığın boş değil.'}`);
        if (bos) {
          d(2, 1, 'Hata mesajı yazılır.');
          return d(3, 1, '<b>−1</b> döner. Bu bir veri değil, "silemedim" demektir.');
        }
        if (liste) {
          const c = S.head, it = S.mem[c].it;
          d(6, 1, `Tepedeki veri saklanır: val = ${tag(it)}.`);
          S.head = S.mem[c].next;
          S.sil = c;
          d(7, 8, `DeleteNode(${esc(it.t)}) ilk düğümde buldu. head sıradakine geçti.`);
          delete S.mem[c];
          S.sil = null;
          d(7, 2, `${c} adresindeki düğüm silindi.`);
          S.cik.push(it);
          return d(8, 1, `${tag(it)} döner. Son giren ilk çıktı.`);
        }
        const it = S.vals[S.t];
        d(6, 1, `Önce okunur: values[${S.t}] = ${tag(it)}.`);
        S.t--;
        S.cik.push(it);
        d(6, 0, `Sonra top azalır: top = <b>${S.t}</b>. ${tag(it)} hücrede duruyor ama artık yığına ait değil.`);
      },
      top() {
        basla('top');
        const bos = liste ? !S.head : S.t === -1;
        d(1, 1, bos ? 'Top(): yığın <b>boş</b>.' : 'Top(): yığın boş değil.');
        if (bos) {
          d(2, 1, 'Hata mesajı yazılır.');
          return d(3, 1, '<b>−1</b> döner.');
        }
        d(6, 1, `Tepedeki ${tag(liste ? S.mem[S.head].it : S.vals[S.t])} döner. <b>Silinmez.</b>`);
      },
      yaz() {
        basla('yaz');
        if (liste) {
          const z = zincir(S);
          S.out = z.map((a) => S.mem[a].it.t).concat('Number of nodes in the list: ' + z.length);
          return d(1, 4 * z.length + 4, 'Liste baştan sona yazılır, yani tepeden dibe. Sonda düğüm sayısı var.');
        }
        d(1, 1, 'DisplayStack(): "top -->" yazıldı.');
        let i = S.t;
        d(2, 2, i >= 0 ? `Tepeden başla: i = ${i}.` : 'top = −1, döngüye hiç girilmez.');
        while (i >= 0) {
          S.out.push(S.vals[i].t);
          d(3, 1, `values[${i}] = ${tag(S.vals[i])} yazıldı.`);
          i--;
          d(2, 2, i >= 0 ? `i = ${i}, devam.` : 'i = −1, döngü bitti.');
        }
        d(4, 1, 'Alt çizgi yazıldı.');
      },
    };
    const calis = (l, auto) => {
      frames = [];
      l.forEach((s) => {
        const [ad, a] = s.split(':');
        ISL[ad](a);
      });
      P.load(frames, auto);
    };
    const goster = () => {
      frames = [];
      basla('push');
      d(0, 0, liste ? 'Bağlantılı liste ile yığın: head NULL, yığın boş. Bir işlem seçin.' : `Dizi ile yığın: ${size} hücre, maxTop = ${size - 1}, top = −1. Bir işlem seçin.`);
      P.load(frames, false);
    };
    const ekle1 = (s) => {
      if (liste && s.startsWith('push') && zincir(S).length >= MAX) return P.say(`Yığın dolmaz ama bu çizim en çok ${MAX} düğüm gösterir.`);
      isler.push(s);
      calis([s], true);
    };
    const bastan = (l, auto) => {
      kur();
      isler = l;
      if (l.length) calis(l, auto);
      else goster();
    };
    ykSec(P, 'Yapı', [['dizi', 'Dizi ile'], ['liste', 'Bağlantılı liste ile']], liste ? 'liste' : 'dizi', (v) => {
      liste = v === 'liste';
      let n = 0; // çizime sığmayan push'lar atlanır
      bastan(isler.filter((s) => (s.startsWith('push') ? !liste || ++n <= MAX : (s === 'pop' && n && n--, true))), true);
    });
    const inp = V.opsRow(P, 'Değer', 'ör. 7', 'Boş bırakılırsa rastgele sayı', [
      ['Push', (v) => (ekle1('push:' + ykDeg(v)), (inp.value = '')), 'primary'],
      ['Pop', () => ekle1('pop')],
      ['Top', () => ekle1('top')],
      ['DisplayStack', () => ekle1('yaz')],
    ]);
    V.btnRow(P, 'Hazır', [
      ["Slayttaki main'i çalıştır", () => bastan(['push:5', 'push:6.5', 'push:-3', 'push:-8', 'yaz', 'top', 'pop', 'top', 'pop', 'pop', 'pop', 'yaz'], true), 'primary-soft', '10. video, 58:30'],
      ['Boşken pop', () => bastan(['pop'], true)],
      ['Doldur', () => bastan(Array.from({ length: liste ? MAX : size + 1 }, () => 'push:' + ykSayi()), true), '', 'Dizide dolu yığına push denemesi dahil'],
      ['Sıfırla', () => bastan([], false)],
    ]);
    bastan(isler, false);
  };

  // ============================================================ kuyruk: üç dizi tasarımı ve bağlantılı liste
  V.reg.kuyruk = (box, init) => {
    const parts = String(init || '5').split(';').map((s) => s.trim()).filter(Boolean);
    const [ilk, boy] = parts[0].includes(':') ? parts[0].split(':') : ['halka', parts[0]];
    const TAS = { toy: 1, iki: 2, halka: 3, liste: 4 };
    let tas = TAS[ilk] || 3;
    const size = Math.max(3, Math.min(10, parseInt(boy, 10) || 5)), MAX = 6, id = 'yk' + ++ykNo;
    let S, frames = [], onceki = null, code = 'enq3', T = 0, isler = parts.slice(1);
    const kur = () => (S = { vals: new Array(size).fill(null), front: tas === 4 ? null : 0, rear: tas === 4 ? null : -1, c: 0, mem: {}, no: 0, cik: [], out: [], yeni: null, sil: null, nn: null, i: null });
    kur();
    const FULL = ['    ' + HATA('queue is full'), '    return false;', '}', 'else {'], EMPTY = ['    ' + HATA('queue is empty'), '    return false;', '}', 'else {'];
    const DISP = (son, ek) => ['cout << "front -->";', ...ek, 'for (int i = 0; i < counter; i++) {', '    if (i == 0) cout << "\\t";', '    else        cout << "\\t\\t";', `    cout << ${son};`, '    if (i != counter - 1) cout << endl;', '    else                  cout << "\\t<-- rear" << endl;', ...(ek.length ? ['    currNode = currNode->next;'] : []), '}'];
    const P = new V.Player(box, {
      stats: [['front', 'front'], ['rear', 'rear'], ['c', 'counter', 'Kuyruktaki eleman sayısı. İlk iki tasarımın kodunda bu değişken yoktur.'], ['T', 'İşlem', 'Son fonksiyonun işlem sayısı']],
      legend: [['front', 'front'], ['rear', 'rear'], ['new', 'Eklenen'], ['ghost', 'Eski veri (kuyruğa ait değil)']],
      stageClass: 'bl-stage yk-stage',
      code: {
        enq1: ['if (rear == maxSize - 1) {', ...FULL, '    rear++;', '    values[rear] = x;', '    return true;', '}'],
        deq1: ['if (rear == -1) {', ...EMPTY, '    x = values[0];', '    for (i = 0; i < rear; i++)', '        values[i] = values[i + 1];', '    rear--;', '    return true;', '}'],
        deq2: ['if (front > rear) {', ...EMPTY, '    x = values[front];', '    front++;', '    return true;', '}'],
        enq3: ['if (IsFull()) {', ...FULL, '    rear = (rear + 1) % maxSize;', '    values[rear] = x;', '    counter++;', '    return true;', '}'],
        deq3: ['if (IsEmpty()) {', ...EMPTY, '    x = values[front];', '    front = (front + 1) % maxSize;', '    counter--;', '    return true;', '}'],
        yaz3: DISP('values[(front + i) % maxSize]', []),
        enq4: ['Node* newNode = new Node;', 'newNode->data = x;', 'newNode->next = NULL;', 'if (IsEmpty()) {', '    front = newNode;', '    rear  = newNode;', '}', 'else {', '    rear->next = newNode;', '    rear       = newNode;', '}', 'counter++;'],
        deq4: ['if (IsEmpty()) {', ...EMPTY, '    x = front->data;', '    Node* nextNode = front->next;', '    delete front;', '    front = nextNode;', '    counter--;', '    return true;', '}'],
        yaz4: DISP('currNode->data', ['Node* currNode = front;']),
      },
      codeTitles: { enq1: 'Enqueue(x)', deq1: 'Dequeue(x), ön sabit', deq2: 'Dequeue(x), iki indeks', enq3: 'bool Enqueue(double x)', deq3: 'bool Dequeue(double & x)', yaz3: 'void DisplayQueue()', enq4: 'void Enqueue(double x)', deq4: 'bool Dequeue(double & x)', yaz4: 'void DisplayQueue()' },
      render(f, dur) {
        const s = f.s, o = f.o;
        let g;
        if (f.tas === 4) g = bagli(s, o);
        else {
          const canli = new Set(), gor = {};
          for (let k = 0; k < s.c; k++) canli.add((s.front + k) % size);
          const et = (i) => (i === s.front ? '<em class="yk-f">front</em>' : '') + (i === s.rear ? '<em class="yk-r">rear</em>' : '');
          const h = s.vals.map((it, i) => {
            const key = it && (gor[it.id] ? it.id + 'b' : it.id);
            if (it) gor[it.id] = 1;
            return `<div class="slot q"><div class="q-cell${canli.has(i) ? ' live' : ''}">${it ? hucre(it, !canli.has(i) ? 'ghost' : i === s.yeni ? 'new' : i === s.i ? 'cmp' : '', key) : ''}</div><span class="ix">${i}${et(i)}</span></div>`;
          });
          const disi = (s.rear === -1 ? '<em class="yk-r">rear = −1</em>' : '') + (s.front === size ? `<em class="yk-f">front = ${size}</em>` : '');
          g = `<div class="yk-serit"><div class="arr array q-arr" style="--n:${size}">${h.join('')}</div><div class="yk-disi">${disi}</div></div>`;
          if (f.tas === 3) g = halka(s, o, canli) + g;
        }
        V.flip(P.stage, `<div class="yk-iki">${g}</div>${ykDizi('Çıkanlar', s.cik)}${ykEkran(s.out)}${ykKod(P, f)}`, dur);
        if (f.tas === 4) { // telefonda işlenen düğüm görünür alana kayar
          const sc = P.stage.querySelector('.yk-sc'), sv = sc && sc.firstElementChild, ad = Object.keys(s.mem);
          const a = [s.yeni, s.sil, s.i, /enq/i.test(f.code) ? s.rear : s.front].find((v) => ad.includes(v));
          if (sv) sc.scrollLeft = Math.max(0, (55 + ad.indexOf(a) * 124) * (sv.getAttribute('width') / sv.viewBox.baseVal.width) - sc.clientWidth / 2);
        }
      },
    });
    // dizinin iki ucu birleştirilmiş hali: 0. hücre üstte, indeksler saat yönünde
    function halka(s, o, canli) {
      const M = 150, r1 = 52, r2 = 98, a = 360 / size, c = [];
      const p = (d, r) => [M + r * Math.sin((d * Math.PI) / 180), M - r * Math.cos((d * Math.PI) / 180)].map((x) => x.toFixed(1)).join(' ');
      s.vals.forEach((it, i) => {
        const d1 = (i - 0.5) * a, d2 = (i + 0.5) * a;
        c.push(`<path class="yk-dil${canli.has(i) ? (i === s.yeni ? ' new' : ' live') : ''}" d="M${p(d1, r1)}L${p(d1, r2)}A${r2} ${r2} 0 0 1 ${p(d2, r2)}L${p(d2, r1)}A${r1} ${r1} 0 0 0 ${p(d1, r1)}Z"/>`);
        const [x, y] = p(i * a, r1 - 11).split(' ');
        c.push(`<text class="yk-ix" x="${x}" y="${+y + 4}">${i}</text>`);
        if (it) {
          const [vx, vy] = p(i * a, 75).split(' ');
          c.push(`<text class="${canli.has(i) ? '' : 'yk-soluk'}" x="${vx}" y="${+vy + 5}">${esc(it.t)}</text>`);
        }
      });
      [['front', 'yk-f', 1], ['rear', 'yk-r', -1]].forEach(([ad, cl, yon]) => {
        if (s[ad] < 0) return;
        const d = s[ad] * a - (s.front === s.rear ? yon * a * 0.22 : 0);
        c.push(`<path class="yk-ok ${cl}" d="M${p(d, 124)}L${p(d, 103)}"/><path class="yk-uc ${cl}" d="M${p(d, 99)}L${p(d - 4, 108)}L${p(d + 4, 108)}Z"/>`);
        const [x, y] = p(d, 137).split(' ');
        c.push(`<text class="yk-et ${cl}" x="${(+x + 15 * Math.sin((d * Math.PI) / 180)).toFixed(1)}" y="${+y + 5}">${ad}</text>`);
        if (o && o[ad] === size - 1 && s[ad] === 0) c.push(`<path class="yk-sar" d="M${p(-a, 111)}A111 111 0 0 1 ${p(-7, 111)}"/><path class="yk-uc yk-s" d="M${p(-3, 111)}L${p(-8, 105)}L${p(-8, 117)}Z"/>`);
      });
      c.push(`<text class="yk-ix" x="${M}" y="${M - 3}">counter</text><text x="${M}" y="${M + 15}">${s.c}</text>`);
      return `<div class="yk-halka"><svg viewBox="-26 0 352 300" role="img" aria-label="dairesel kuyruk">${c.join('')}</svg></div>`;
    }
    function bagli(s, o) {
      const ad = Object.keys(s.mem), D = 46, N = 44, A = 124, H = 34, Y = 108, c = [], x = {};
      ad.forEach((a, i) => (x[a] = 10 + i * A));
      const W = Math.max(250, ad.length * A + 26);
      ad.forEach((a) => {
        const m = s.mem[a], cl = a === s.sil ? 'del' : a === s.yeni ? 'new' : a === s.nn ? 'nx' : a === s.i ? 'cmp' : '';
        c.push(`<g class="bl-n ${cl}" data-a="${a}">${ykKutu(x[a], Y, D, H, m.it.t)}${ykKutu(x[a] + D, Y, N, H, ykNull(m.next))}<text class="l" x="${x[a] + 45}" y="${Y + H + 18}">${a}${a === s.nn ? ' nextNode' : ''}</text></g>`);
        if (m.next && x[m.next] !== undefined) {
          const deg = o && o.mem[a] && o.mem[a].next !== m.next ? 'deg' : '';
          c.push(`<path class="bl-ok ${deg}" d="M${x[a] + D + N} ${Y + H / 2}H${x[m.next] - 1}" marker-end="url(#${id}-${deg || 'n'})"/>`);
        }
      });
      const bir = s.front === s.rear || (o && o.front === o.rear);
      [['front', 'nx', -26], ['rear', 'cmp', 26]].forEach(([k, cl, kay], j) => {
        const a = s[k], e = o ? o[k] : a, deg = a !== e, t = e in x ? e : a in x ? a : null;
        const bx = (t ? x[t] + 45 + (bir ? kay : 0) : 45 + j * 90);
        c.push(`<g class="yk-isaret ${cl}">${ykKutu(bx - 23, 28, 46, 28, ykNull(a))}<text class="${cl}" x="${bx}" y="20">${k}</text></g>`);
        if (deg && e in x) c.push(`<path class="bl-ok eski" d="M${bx} 56V${Y - 2}"/>`);
        if (a in x) c.push(`<path class="bl-ok ${deg ? 'deg' : ''}" d="M${bx} 56L${deg && a !== t ? x[a] + 45 : bx} ${Y - 1}" marker-end="url(#${id}-${deg ? 'deg' : 'n'})"/>`);
        else if (a) c.push(`<text class="l yk-kayip" x="${bx}" y="74">silinmiş düğüm</text>`);
      });
      return ykSvg(P, W, 172, `<defs>${ykOklar(id)}</defs>` + c.join(''), 'bağlantılı liste ile kuyruk');
    }
    const d = (k, is, msg, line) => {
      T += is;
      const s = Object.assign({}, S, { vals: S.vals.slice(), mem: ykMem(S.mem), cik: S.cik.slice(), out: S.out.slice() });
      frames.push({ s, o: onceki, k, code, tas, T, msg, line: line || k || [], st: { front: ykNull(s.front), rear: ykNull(s.rear), c: s.c, T } });
      onceki = s;
    };
    const basla = (c) => {
      code = c;
      T = 0;
      onceki = null;
      S.out = [];
      S.yeni = S.sil = S.nn = S.i = null;
    };
    const hata = (ad) => {
      d(2, 1, 'Hata mesajı yazılır.');
      d(3, 1, `<b>false</b> döner, ${ad}.`);
    };
    const ISL = {
      ekle(a) {
        const it = V.item(a);
        if (tas === 4) {
          basla('enq4');
          const y = 'A' + ++S.no;
          S.mem[y] = { it, next: null };
          S.yeni = y;
          d(3, 3, `Enqueue(${esc(it.t)}): yeni düğüm oluştu, adresi <b>${y}</b>. En sona gideceği için next'i NULL.`, [1, 2, 3]);
          d(4, 1, S.c ? 'Kuyruk boş değil, else koluna git.' : 'Kuyruk boş. Yeni düğüm hem ilk hem son olacak.');
          if (!S.c) {
            S.front = y;
            d(5, 1, 'front yeni düğümü gösteriyor.');
            S.rear = y;
            d(6, 1, 'rear da aynı düğümü gösteriyor.');
          } else {
            S.mem[S.rear].next = y;
            d(9, 1, `Eski son düğüm ${tag(S.mem[S.rear].it)} yeni düğüme bağlandı.`);
            S.rear = y;
            d(10, 1, 'rear yeni düğüme geçti.');
          }
          S.c++;
          return d(12, 1, `counter = ${S.c}.`);
        }
        basla(tas === 3 ? 'enq3' : 'enq1');
        const dolu = tas === 3 ? S.c >= size : S.rear === size - 1;
        d(1, 1, tas === 3 ? `Enqueue(${esc(it.t)}): counter = ${S.c}, maxSize = ${size}. ${dolu ? '<b>Dolu.</b>' : 'Yer var.'}` : `Enqueue(${esc(it.t)}): rear = ${S.rear}, son hücre ${size - 1}. ${dolu ? '<b>Dolu</b> sayılır.' : 'Yer var.'}`);
        if (dolu) return hata(tas === 2 && S.c < size ? `oysa önde <b>${size - S.c} boş hücre</b> var. Dairesel dizi bunu çözer` : 'eleman eklenmedi');
        const e = S.rear;
        S.rear = (S.rear + 1) % size;
        d(6, 1, tas === 3 ? `rear = (${e} + 1) % ${size} = <b>${S.rear}</b>.${e === size - 1 ? ' Son hücreden başa sardı.' : ''}` : `rear bir ilerledi: <b>${S.rear}</b>.`);
        S.vals[S.rear] = it;
        S.yeni = S.rear;
        S.c++;
        if (tas === 3) {
          d(7, 2, `values[${S.rear}] = ${tag(it)}, counter = ${S.c}.`, [7, 8]);
          d(9, 1, '<b>true</b> döner.');
        } else {
          d(7, 1, `values[${S.rear}] = ${tag(it)}.`);
          d(8, 1, '<b>true</b> döner.');
        }
      },
      sil() {
        basla('deq' + tas);
        const bos = S.c === 0;
        d(1, 1, 'Dequeue(): ' + (tas === 1 ? `rear = ${S.rear}.` : tas === 2 ? `front = ${S.front}, rear = ${S.rear}.` : `counter = ${S.c}.`) + (bos ? ' Kuyruk <b>boş</b>.' : ' Kuyruk boş değil.'));
        if (bos) return hata('çıkacak eleman yok');
        if (tas === 4) {
          const c = S.front, it = S.mem[c].it;
          S.i = c;
          d(6, 1, `Öndeki veri saklanır: x = ${tag(it)}.`);
          S.i = null;
          S.nn = S.mem[c].next;
          d(7, 1, `İkinci düğümün adresi saklanır: nextNode = <b>${S.nn || 'NULL'}</b>.`);
          S.sil = c;
          d(8, 1, 'Öndeki düğüm silindi.');
          S.front = S.nn;
          d(9, 1, `front sıradakine geçti: <b>${S.front || 'NULL'}</b>.`);
          delete S.mem[c];
          S.sil = null;
          S.c--;
          S.cik.push(it);
          d(10, 1, `counter = ${S.c}.${S.c ? '' : " rear hâlâ silinen düğümün adresini tutuyor. Sorun değil, boşluğa counter'dan bakıyoruz."}`);
          S.nn = null;
          return d(11, 1, `<b>true</b> döner, x = ${tag(it)}. İlk giren ilk çıktı.`);
        }
        const it = S.vals[S.front], e = S.front;
        S.i = e;
        d(6, 1, `Öndeki okunur: x = ${tag(it)}.`);
        S.cik.push(it);
        S.i = null;
        if (tas === 1) {
          const n = S.rear;
          let i = 0;
          d(7, 2, n > 0 ? `Arkadakiler öne kayacak: ${n} kaydırma.` : 'Arkada kimse yok, kaydırma yok.');
          while (i < S.rear) {
            S.vals[i] = S.vals[i + 1];
            S.i = i;
            d(8, 1, `${tag(S.vals[i])} bir öne kaydı: ${i + 1}. hücreden ${i}. hücreye.`);
            S.i = null;
            i++;
            d(7, 2, i < S.rear ? `i = ${i}, devam.` : `i = ${i}, döngü bitti.`);
          }
          S.vals[S.rear] = null;
          S.rear--;
          S.c--;
          d(9, 1, `rear bir geri geldi: <b>${S.rear}</b>. Toplam ${n} kaydırma yapıldı.`);
          return d(10, 1, `<b>true</b> döner, x = ${tag(it)}.`);
        }
        S.c--;
        if (tas === 2) {
          S.front++;
          d(7, 1, `front bir ilerledi: <b>${S.front}</b>. Kimse kaymadı.`);
          return d(8, 1, `<b>true</b> döner, x = ${tag(it)}.`);
        }
        S.front = (S.front + 1) % size;
        d(7, 2, `front = (${e} + 1) % ${size} = <b>${S.front}</b>.${e === size - 1 ? ' Son hücreden başa sardı.' : ''} counter = ${S.c}.`, [7, 8]);
        d(9, 1, `<b>true</b> döner, x = ${tag(it)}.`);
      },
      yaz() {
        if (tas < 3) return;
        const L = tas === 4;
        basla('yaz' + tas);
        d(1, L ? 2 : 1, L ? '"front -->" yazıldı, currNode ilk düğümde.' : '"front -->" yazıldı.', L ? [1, 2] : 1);
        d(L ? 3 : 2, 2, S.c ? `i = 0, counter = ${S.c}. Döngüye gir.` : 'counter = 0, döngüye girilmez.');
        const yer = L ? Object.keys(S.mem) : Array.from({ length: S.c }, (_, i) => (S.front + i) % size);
        yer.forEach((y, i) => {
          const it = L ? S.mem[y].it : S.vals[y];
          S.i = y;
          S.out.push(it.t);
          d(L ? 6 : 5, L ? 6 : 5, L ? `${tag(it)} yazıldı, currNode sıradakine geçer.` : `(${S.front} + ${i}) % ${size} = ${y}. hücre: ${tag(it)} yazıldı.`, L ? [4, 5, 6, 7, 8, 9] : [3, 4, 5, 6, 7]);
          S.i = null;
          d(L ? 3 : 2, 2, i + 1 < S.c ? `i = ${i + 1}, devam.` : `i = ${i + 1}, döngü bitti.`);
        });
      },
    };
    const calis = (l, auto) => {
      frames = [];
      l.forEach((s) => {
        const [ad, a] = s.split(':');
        ISL[ad](a);
      });
      P.load(frames, auto);
    };
    const TANIT = { 1: 'Tasarım 1: front hep 0. Öndeki çıkınca herkes öne kayar.', 2: 'Tasarım 2: iki indeks de ilerler, kimse kaymaz.', 3: 'Tasarım 3: dairesel dizi. rear ve front son hücreden 0\'a döner.', 4: 'Bağlantılı liste: front ilk, rear son düğümün adresi.' };
    const goster = () => {
      frames = [];
      basla(tas === 4 ? 'enq4' : tas === 3 ? 'enq3' : 'enq1');
      d(0, 0, TANIT[tas] + ' Kuyruk boş, bir işlem seçin.');
      P.load(frames, false);
    };
    const bastan = (l, auto) => {
      kur();
      isler = l;
      if (l.length) calis(l, auto);
      else goster();
    };
    const ekle1 = (s) => {
      if (s === 'yaz' && tas < 3) return P.say('Slaytta DisplayQueue yalnız dairesel dizi ve bağlantılı liste için var.');
      if (tas === 4 && s.startsWith('ekle') && S.c >= MAX) return P.say(`Kuyruk dolmaz ama bu çizim en çok ${MAX} düğüm gösterir.`);
      isler.push(s);
      calis([s], true);
    };
    const sec = ykSec(P, 'Tasarım', [['1', '1. Ön sabit (toy)'], ['2', '2. İki indeks hareketli'], ['3', '3. Dairesel dizi ve sayaç'], ['4', 'Bağlantılı liste']], String(tas), (v) => {
      tas = +v;
      let n = 0; // çizime sığmayan eklemeler atlanır
      bastan(isler.filter((s) => (s.startsWith('ekle') ? tas !== 4 || n++ < MAX : (s === 'sil' && n && n--, true))), true);
    });
    const git = (t, l) => () => {
      tas = t;
      sec.value = String(t);
      bastan(l, true);
    };
    const inp = V.opsRow(P, 'Değer', 'ör. 7', 'Boş bırakılırsa rastgele sayı', [
      ['Enqueue', (v) => (ekle1('ekle:' + ykDeg(v)), (inp.value = '')), 'primary'],
      ['Dequeue', () => ekle1('sil')],
      ['DisplayQueue', () => ekle1('yaz')],
    ]);
    const dolu = (n) => Array.from({ length: n }, (_, k) => 'ekle:' + (k + 1) * 10);
    V.btnRow(P, 'Hazır', [
      ["Slayttaki main'i çalıştır", () => git(tas < 3 ? 3 : tas, ['ekle:0', 'ekle:1', 'ekle:2', 'ekle:3', 'ekle:4', 'ekle:5', 'yaz', 'sil', 'yaz', 'ekle:7', 'yaz'])(), 'primary-soft', 'Slayt 39 ve 44'],
      ['Toy: kaydırma', git(1, ['ekle:3', 'ekle:6', 'ekle:9', 'sil', 'sil', 'sil']), '', 'Slayt 27'],
      ['İki indeks: önde boş yer', git(2, [...dolu(size), 'sil', 'sil', 'ekle:77']), '', 'Önde yer var ama eklenemez'],
      ['Dairesel: başa sarma', git(3, [...dolu(size), 'sil', 'sil', 'ekle:77', 'ekle:88', ...Array(size - 2).fill('sil'), 'sil']), '', 'Önce rear, sonra front başa döner'],
      ['Sıfırla', () => bastan([], false)],
    ]);
    bastan(isler, false);
  };

  // ============================================================ yığını ve kuyruğu bozmadan gezme
  V.reg.bozmadan = (box, init) => {
    const o = {};
    String(init || 'yigin:7,4,9;ara:4').split(';').forEach((s) => {
      const [k, v] = s.split(':');
      o[k.trim()] = v || '';
    });
    const kuy = o.kuyruk !== undefined, MAX = 6;
    let frames = [];
    const P = new V.Player(box, {
      stats: [['var', 'var'], ['T', 'İşlem']],
      legend: kuy ? [['cmp', 'Çıkan, bakılan'], ['new', 'Arkaya dönen'], ['done', 'Aranan']] : [['cmp', 'Çıkan, bakılan'], ['new', 'Geri dönen'], ['done', 'Aranan']],
      stageClass: 'bl-stage yk-stage',
      code: {
        main: kuy
          ? ['var = false;  s = Q.size()', 'for (i = 0; i < s; i++)', '    o = Q.dequeue()', '    if (o.no == no)  var = true', '    Q.enqueue(o)', 'return var']
          : ['Stack G;  var = false', 'while (Y.isEmpty() == false)', '    o = Y.pop();  G.push(o)', '    if (o.no == no)  var = true', 'while (G.isEmpty() == false)', '    Y.push(G.pop())', 'return var'],
      },
      codeTitles: { main: kuy ? 'bool KuyruktaVarMi(Queue Q, int no)' : 'bool YigindaVarMi(Stack Y, int no)' },
      render(f, dur) {
        const kap = (ad, l, cls) => `<div class="yk-torba ${cls}"><div class="yk-ic" style="--n:${f.n}">${l.map((it) => hucre(it, f.mk[it.id])).reverse().join('')}</div><span>${ad}</span></div>`;
        const g = kuy
          ? `<div class="yk-sira"><span class="yk-f">ön</span><div class="yk-ku">${f.Q.map((it) => hucre(it, f.mk[it.id])).join('')}</div><span class="yk-r">arka</span></div><div class="yk-elde"><span>o</span>${f.el ? hucre(f.el, f.mk[f.el.id]) : '<em>—</em>'}</div>`
          : kap('Y', f.Y, 'y') + kap('G (geçici)', f.G, 'g');
        V.flip(P.stage, `<div class="yk-iki">${g}</div>${ykKod(P, f)}`, dur);
      },
    });
    function calis(veri, no, auto) {
      frames = [];
      const its = V.parse(veri, MAX), ara = V.item(no);
      let Y = its.slice(), G = [], el = null, va = false, T = 0;
      const n = its.length;
      const d = (k, is, msg, mk, line) => {
        T += is;
        frames.push({ Y: Y.slice(), Q: Y.slice(), G: G.slice(), el, va, T, n, k, code: 'main', msg, mk: mk || {}, line: line || k, st: { var: va ? 'true' : 'false', T } });
      };
      const bak = (it) => {
        const es = V.cmp(it, ara) === 0;
        if (es) va = true;
        d(4, es ? 2 : 1, es ? `${tag(it)} aranan! <b>var = true</b>. Yine de sonuna kadar gidiyoruz.` : `${tag(it)} ≠ ${tag(ara)}.`, { [it.id]: es ? 'done' : 'cmp' });
      };
      if (kuy) {
        d(1, 2, `Kuyrukta ${tag(ara)} var mı? Eleman sayısı baştan alınır: s = ${n}.`);
        T += 1;
        for (let i = 0; i < n; i++) {
          d(2, 1, `i = ${i}, ${i} &lt; ${n}. Döngüye gir.`);
          el = Y.shift();
          d(3, 1, `Öndeki ${tag(el)} çıktı.`, { [el.id]: 'cmp' });
          bak(el);
          const it = el;
          Y.push(it);
          el = null;
          d(5, 1, `${tag(it)} arkaya geri eklendi.`, { [it.id]: 'new' });
          T += 1;
        }
        d(2, 1, `i = ${n}, tur bitti. Herkes eski yerinde.`);
        d(6, 1, `<b>${va}</b> döner. Kuyruk değişmedi.`);
      } else {
        d(1, 1, `Yığında ${tag(ara)} var mı? Geçici yığın G boş.`);
        while (Y.length) {
          d(2, 1, 'Y boş değil, döngüye gir.');
          const it = Y.pop();
          G.push(it);
          d(3, 2, `Tepedeki ${tag(it)} çıktı, G'ye kondu.`, { [it.id]: 'cmp' });
          bak(it);
        }
        d(2, 1, "Y boşaldı. G'de sıra ters döndü, şimdi geri alıyoruz.");
        while (G.length) {
          const it = G.pop();
          Y.push(it);
          d(6, 3, `${tag(it)} geri döndü.`, { [it.id]: 'new' }, [5, 6]);
        }
        d(7, 2, `<b>${va}</b> döner. Yığın ilk hâlinde.`);
      }
      P.load(frames, auto);
    }
    const alan = kuy ? o.kuyruk : o.yigin || '7,4,9';
    const hepsi = (auto) => {
      const v = V.parse(e.value, MAX);
      if (!v.length) return P.say('Önce elemanları yazın.');
      calis(e.value, (V.parse(a.value, 1)[0] || v[0]).t, auto);
    };
    const e = V.opsRow(P, kuy ? 'Kuyruk (ön→arka)' : 'Yığın (alt→tepe)', 'ör. 7, 4, 9', `En çok ${MAX} eleman`, [['Çalıştır', () => hepsi(true), 'primary']], alan.split(',').join(', '));
    const a = V.opsRow(P, 'Aranan', 'ör. 4', '', [['Ara', () => hepsi(true)]], o.ara || '');
    V.btnRow(P, 'Hazır', [
      ['Var', () => ((a.value = (V.parse(e.value, MAX)[1] || V.parse(e.value, 1)[0] || { t: '' }).t), hepsi(true))],
      ['Yok', () => ((a.value = '99'), hepsi(true))],
    ]);
    calis(alan, o.ara || '4', false);
  };

  // ============================================================ postfix hesaplama
  V.reg.postfix = (box, init) => {
    let frames = [];
    const P = new V.Player(box, {
      stats: [['k', 'Okunan simge'], ['s', 'Yığındaki sayı'], ['T', 'İşlem']],
      legend: [['cmp', 'Okunan simge'], ['new', 'Push'], ['del', 'Pop']],
      stageClass: 'bl-stage yk-stage',
      code: {
        main: ['Stack S', 'for (i = 0; i < N; i++)', '    t = ifade[i]', '    if (t sayi)', '        S.push(t)', '    else', '        b = S.pop()        // ilk cikan: sag', '        a = S.pop()        // ikinci cikan: sol', '        S.push(a t b)', 'return S.pop()'],
      },
      codeTitles: { main: 'PostfixHesapla(ifade)' },
      render(f, dur) {
        const toks = f.toks.map((t, i) => `<span class="pf-t${i === f.i ? ' on' : i < f.i ? ' past' : ''}">${esc(t)}</span>`).join('');
        const st = f.S.map((it) => hucre(it, f.mk[it.id])).reverse().join('');
        const kutu = (ad, it) => `<div class="yk-is"><span>${ad}</span>${it ? hucre(it, 'del') : '<em>—</em>'}</div>`;
        const is = f.op ? `<div class="yk-hesap">${kutu('a (sol)', f.pop[1])}<b>${esc(f.op)}</b>${kutu('b (sağ)', f.pop[0])}</div>` : `<div class="yk-hesap bos">${f.son || ''}</div>`;
        V.flip(P.stage, `<div class="pf-toks">${toks}</div><div class="yk-iki"><div class="yk-torba y"><div class="yk-ic" style="--n:${f.max}">${st}</div><span>Yığın</span></div>${is}</div>${ykKod(P, f)}`, dur);
      },
    });
    const fmt = (x) => String(Math.round(x * 1e4) / 1e4);
    function run(expr, auto) {
      frames = [];
      const toks = String(expr).trim().split(/\s+/).filter(Boolean), N = toks.length;
      let S = [], pop = [], T = 0, op = '', max = 2;
      const d = (k, i, is, msg, mk, line, son) => {
        T += is;
        max = Math.max(max, S.length);
        frames.push({ toks, i, S: S.slice(), pop: pop.slice(), op, son, mk: mk || {}, msg, k, code: 'main', T, line: line || k, st: { k: Math.min(N, i + 1) + '/' + N, s: S.length, T } });
      };
      const bitir = () => {
        frames.forEach((f) => (f.max = max));
        P.load(frames, auto);
      };
      d(1, -1, 0, 'Soldan sağa oku. Sayıysa ekle, işaretse iki sayı çıkar, hesapla, sonucu ekle.');
      T += 1;
      for (let i = 0; i < N; i++) {
        const t = toks[i];
        T += 2;
        op = '';
        pop = [];
        if (/^-?\d+(\.\d+)?$/.test(t)) {
          const it = V.item(t);
          S.push(it);
          d(5, i, 2, `${tag(it)} sayı, yığına eklendi.`, { [it.id]: 'new' }, [3, 4, 5]);
        } else {
          if (!/^[-+*/x×÷]$/.test(t)) {
            d(6, i, 1, `"${esc(t)}" tanınmadı. Sayı ya da + - * / yazın, aralarına boşluk koyun.`);
            return bitir();
          }
          if (S.length < 2) {
            d(6, i, 1, `"${esc(t)}" için yığında iki sayı yok. <b>İfade hatalı.</b>`);
            return bitir();
          }
          op = t;
          const b = S.pop();
          pop = [b];
          d(7, i, 2, `${esc(t)} geldi. İlk çıkan ${tag(b)}, <b>sağa</b> yazılır.`, {}, [3, 4, 7]);
          const a = S.pop();
          pop = [b, a];
          d(8, i, 1, `İkinci çıkan ${tag(a)}, <b>sola</b> yazılır: ${esc(a.t)} ${esc(t)} ${esc(b.t)}.`);
          const r = { '+': a.n + b.n, '-': a.n - b.n, '*': a.n * b.n, x: a.n * b.n, '×': a.n * b.n, '/': a.n / b.n, '÷': a.n / b.n }[t];
          if (!Number.isFinite(r)) {
            d(9, i, 1, 'Sıfıra bölünmez. <b>İfade hatalı.</b>');
            return bitir();
          }
          const it = V.item(fmt(r));
          it.n = r;
          S.push(it);
          op = '';
          pop = [];
          d(9, i, 1, `${esc(a.t)} ${esc(t)} ${esc(b.t)} = ${tag(it)}. Sonuç yığına eklendi.`, { [it.id]: 'new' }, null, `${esc(a.t)} ${esc(t)} ${b.n < 0 ? '(' + esc(b.t) + ')' : esc(b.t)} = <b>${esc(it.t)}</b>`);
        }
        T += 1;
      }
      T += 1;
      op = '';
      pop = [];
      if (S.length === 1) d(10, N, 1, `İfade bitti, yığında tek sayı var. Sonuç <b>${esc(S[0].t)}</b>.`, { [S[0].id]: 'done' }, null, `Sonuç <b>${esc(S[0].t)}</b>`);
      else d(10, N, 1, `İfade bitti ama yığında ${S.length} sayı var. <b>İfade hatalı.</b>`);
      bitir();
    }
    const inp = V.opsRow(P, 'Sonek ifade', 'ör. 5 6 8 * +', 'Simgeler boşlukla ayrılır', [['Hesapla', (v) => v.trim() && run(v, true), 'primary']], init);
    const git = (e) => () => {
      inp.value = e;
      run(e, true);
    };
    V.btnRow(P, 'Hazır', [
      ['Hocanın örneği', git('6 5 2 3 + 8 * + 3 + *'), 'primary-soft', '11. video, 23:43'],
      ['2021 vize', git('0 5 1 x + 2 5 4 - + 5 x -'), 'primary-soft', 'Örnek numara 1030512545'],
      ['Örnek soru 5', git('5 6 8 * + 7 6 2 / - 3 * -'), 'primary-soft'],
      ['Sayı eksik', git('3 +')],
      ['İşaret eksik', git('3 4')],
    ]);
    run(init || '5 6 8 * + 7 6 2 / - 3 * -', false);
  };

  // ============================================================ parantez (sembol) kontrolü
  V.reg.parantez = (box, init) => {
    const ES = { ')': '(', ']': '[', '}': '{' };
    let frames = [];
    const P = new V.Player(box, {
      stats: [['k', 'Okunan'], ['s', 'Yığında'], ['T', 'İşlem', 'Boşluklar sayılmaz']],
      legend: [['cmp', 'Okunan karakter'], ['new', 'Push'], ['done', 'Çıktı, eşi'], ['del', 'Çıktı, eşi değil']],
      stageClass: 'bl-stage yk-stage',
      code: {
        main: ['Stack S', 'for (i = 0; i < n; i++)', '    c = metin[i]', '    if (c acma sembolu)', '        S.push(c)', '    else if (c kapama sembolu)', '        if (S.isEmpty()) return HATA    // fazla kapama', '        a = S.pop()', "        if (a, c'nin esi degil) return HATA", 'if (S.isEmpty() == false) return HATA   // kapanmamis acma', 'return DOGRU'],
      },
      codeTitles: { main: 'ParantezKontrol(metin)' },
      render(f, dur) {
        const toks = f.toks.map((t, i) => `<span class="pf-t${i === f.i ? ' on' : i < f.i ? ' past' : ''}${/^[()[\]{}]$/.test(t) ? '' : ' pz-w'}">${esc(t)}</span>`).join('');
        const st = f.S.map((it) => hucre(it, f.mk[it.id])).reverse().join('');
        const kutu = (ad, ic) => `<div class="yk-is"><span>${ad}</span>${ic}</div>`;
        const is = f.pop ? `<div class="yk-hesap">${kutu('çıkan', hucre(f.pop, f.mk[f.pop.id]))}<b>${f.mk[f.pop.id] === 'done' ? '=' : '≠'}</b>${kutu('gelen', `<div class="cell array cmp"><span>${esc(f.toks[f.i])}</span></div>`)}</div>` : `<div class="yk-hesap bos">${f.son || ''}</div>`;
        V.flip(P.stage, `<div class="pf-toks">${toks}</div><div class="yk-iki"><div class="yk-torba y"><div class="yk-ic" style="--n:${f.max}">${st}</div><span>Yığın</span></div>${is}</div>${ykKod(P, f)}`, dur);
      },
    });
    function run(expr, auto) {
      frames = [];
      const toks = String(expr).replace(/\\([{}])/g, '$1').match(/[()[\]{}]|[^()[\]{}\s]+/g) || [], n = toks.length;
      let S = [], T = 0, max = 2;
      const d = (k, i, is, msg, pop, mk, line, son) => {
        T += is;
        max = Math.max(max, S.length);
        frames.push({ toks, i, S: S.slice(), pop: pop || null, mk: mk || {}, msg, k, code: 'main', T, son, line: line || k, st: { k: Math.min(n, i + 1) + '/' + n, s: S.length, T } });
      };
      const bitir = () => {
        frames.forEach((f) => (f.max = max));
        P.load(frames, auto);
      };
      d(1, -1, 0, 'Soldan sağa oku. Açma gelirse ekle, kapama gelirse çıkar ve eşi mi diye bak.');
      T += 1;
      for (let i = 0; i < n; i++) {
        const c = toks[i];
        T += 2;
        if ('([{'.includes(c)) {
          const it = V.item(c);
          S.push(it);
          d(5, i, 2, `<b>${c}</b> açma, yığına eklendi.`, null, { [it.id]: 'new' }, [3, 4, 5]);
        } else if (ES[c]) {
          if (!S.length) {
            d(7, i, 4, `<b>${c}</b> kapama ama yığın boş. <b>HATA</b>: fazla kapama.`, null, {}, [7], '<b>HATA</b>');
            return bitir();
          }
          const a = S.pop();
          if (a.t !== ES[c]) {
            d(9, i, 6, `<b>${c}</b> geldi, tepeden <b>${a.t}</b> çıktı. Eşi değil. <b>HATA</b>, derleyici burada durur.`, a, { [a.id]: 'del' }, [8, 9]);
            return bitir();
          }
          d(8, i, 5, `<b>${c}</b> geldi, tepeden <b>${a.t}</b> çıktı. Eşi, devam.`, a, { [a.id]: 'done' }, [6, 7, 8, 9]);
        } else d(6, i, 2 + 5 * (c.length - 1), `<b>${esc(c)}</b> parantez değil, geç.`, null, {}, [3, 4, 6]);
        T += 1;
      }
      T += 1;
      if (S.length) d(10, n, 2, `Metin bitti ama yığında ${S.length} açma kaldı. <b>HATA</b>: kapanmamış açma.`, null, {}, null, '<b>HATA</b>');
      else d(11, n, 2, 'Metin bitti, yığın boş. <b>Parantezler doğru.</b>', null, {}, null, '<b>DOĞRU</b>');
      bitir();
    }
    const inp = V.opsRow(P, 'Metin', 'ör. [( )]', 'Yalnız ( ) [ ] { } kontrol edilir', [['Kontrol et', (v) => v.trim() && run(v, true), 'primary']], String(init || '').replace(/\\([{}])/g, '$1'));
    const git = (e) => () => {
      inp.value = e;
      run(e, true);
    };
    V.btnRow(P, 'Hazır', [
      ['Hocanın örneği', git('main() { for(i) { x ) }'), 'primary-soft', '11. video, 16:20: } yerine ) yazılmış'],
      ['Düzeltilmiş', git('main() { for(i) { x } }'), 'primary-soft', '11. video, 18:50'],
      ['[( )]', git('[( )]')],
      ['[( ] )', git('[( ] )')],
      ['Fazla kapama', git('( ) )')],
      ['Kapanmamış açma', git('( ( )')],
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
    // Sona ";düğüm@x/y düğüm@x/y" eklenirse graf ders şeklindeki yerleşim, renk ve oklarla çizilir.
    const preset = /^(?:(topo)|(bfs|dfs):([^:;]+):([^:;]+));([^;]+)(?:;(.+))?$/.exec(init || '');
    const lesson = preset?.[6]
      ? new Map(preset[6].trim().split(/\s+/).map((entry) => {
          const [node, xy] = entry.split('@');
          return [V.up(node), xy.split('/').map(Number)];
        }))
      : null;
    const edgeText = preset ? preset[5] : init || 'A-C,A-D,A-E,C-E,D-E,B';
    let G = parseG(edgeText);
    let mode = preset?.[1] || preset?.[2] || 'bfs';
    const onlyDfs = mode === 'dfs'; // DFS konusundaki örnek: BFS düğmeleri yok, içkök var
    let order = preset ? 'girdi' : 'onde';
    let start = G.nodes.includes(preset?.[3]) ? preset[3] : G.nodes[0];
    let target = G.nodes.includes(preset?.[4]) ? preset[4] : G.nodes.at(-1);
    const markerId = 'graf-ok-' + ++graphCount;
    const P = new V.Player(box, {
      stats: [['v', 'Ziyaret edilen'], ['o', 'Çıktıya yazılan'], ['e', 'Bakılan kenar']],
      legend: lesson
        ? [['cmp', 'İşlenen düğüm'], ['new', onlyDfs ? 'Açık çağrı (yığında)' : 'Kuyrukta / açık çağrı'], ['fin', 'İşi bitti'], ['unseen', 'Henüz görülmedi']]
        : [['cmp', 'İşlenen düğüm'], ['new', 'Kuyrukta / yığında'], ['vis', 'Ziyaret edildi'], ['fin', 'Bitti (sonrakök)']],
      stageClass: lesson ? 'g-stage g-lesson' : 'g-stage',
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
        dfsic: [
          'DFS(u)',
          '  u.ziyaret = true;  yazildi = false',
          '  for (her komsu v, oncelik sirasiyla)',
          '     if (v.ziyaret == false)',
          '        DFS(v)',
          '        if (yazildi == false)      // ilk cocuk bitti',
          '           Yaz(u);  yazildi = true // ickok sirasi',
          '  if (yazildi == false) Yaz(u)     // cocugu yok',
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
        dfsic: 'Derinlik öncelikli, içkök yazma · O(V+E)',
        topo: 'Topolojik sıralama (Kahn) · O(V+E)',
      },
      render(f) {
        const R = 120,
          cx = 170,
          cy = 145;
        const placed = lesson && G.nodes.every((n) => lesson.has(n));
        const pos = placed ? lesson : new Map(G.nodes.map((n, i) => {
          const a = -Math.PI / 2 + (2 * Math.PI * i) / G.nodes.length;
          return [n, [cx + R * Math.cos(a), cy + R * Math.sin(a)]];
        }));
        const path = [];
        if (f.dist?.has(target)) {
          for (let node = target; node !== undefined; node = f.prev.get(node)) path.unshift(node);
        }
        const pathEdges = new Set(path.slice(1).map((n, i) => edgeKey(path[i], n)));
        const marker = (suffix, size) => `<marker id="${markerId}${suffix}" viewBox="0 0 10 10" refX="10" refY="5" markerWidth="${size}" markerHeight="${size}" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" class="ga${suffix}"/></marker>`;
        let s = `<defs>${marker('', 7)}${lesson ? marker('-tree', 4.5) + marker('-look', 4.5) : ''}</defs>`;
        G.edges.forEach(([from, to, dir]) => {
          // Ders çiziminde inilen kenarın oku, düğümü bulandan bulunana bakar.
          const descended = lesson && (f.tree.includes(edgeKey(from, to)) || f.tree.includes(edgeKey(to, from)));
          const [a, b] = descended && !f.tree.includes(edgeKey(from, to)) ? [to, from] : [from, to];
          const [x1, y1] = pos.get(a);
          const [x2, y2] = pos.get(b);
          const key = edgeKey(a, b);
          const reverse = dir ? null : edgeKey(b, a);
          const cls = pathEdges.has(key) || pathEdges.has(reverse) || (f.look && (f.look === key || f.look === reverse))
            ? 'look'
            : f.tree.includes(key) || f.tree.includes(reverse) ? 'tree' : '';
          const arrow = descended ? ` marker-end="url(#${markerId}-${cls})"` : dir ? ` marker-end="url(#${markerId})"` : '';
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
        let viewBox = '20 0 300 290';
        if (placed) {
          const xs = G.nodes.map((n) => pos.get(n)[0]);
          const ys = G.nodes.map((n) => pos.get(n)[1]);
          const left = Math.min(...xs) - 26;
          const top = Math.min(...ys) - 26;
          viewBox = `${left} ${top} ${Math.max(...xs) + 26 - left} ${Math.max(...ys) + 26 - top}`;
        }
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
        const isDfs = f.code === 'dfs' || f.code === 'dfsic';
        const outputTitle = { bfs: 'BFS ziyaret sırası', dfs: 'Öncekök (ilk ziyaret)', dfsic: 'Öncekök (ilk ziyaret)', topo: 'Topolojik çıktı' };
        P.stage.innerHTML =
          `<div class="g-wrap"><svg class="g-svg" viewBox="${viewBox}">${s}</svg><div class="g-side">` +
          lst(isDfs ? (lesson ? 'Açık çağrılar (yığın, alt → tepe)' : 'Yığın (alt → tepe)') : 'Kuyruk (ön → arka)', f.inQ, 'q') +
          lst(outputTitle[f.code], f.out) +
          (f.code === 'dfsic' ? lst('İçkök sırası', f.ic, 'fin') : '') +
          (isDfs ? lst('Sonrakök sırası', f.fin, 'fin') : '') +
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
        ic = [],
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
          vis: vis.slice(), out: out.slice(), ic: ic.slice(), fin: fin.slice(), tree: tree.slice(), inQ: inQ.slice(),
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
      } else if (mode === 'dfsic') {
        const dfs = (u, par) => {
          let written = false;
          const write = (why, line) => {
            written = true;
            ic.push(u);
            snap(`${why} → <b>${esc(u)} içkök listesine yazılır</b>.`, line, u);
          };
          vis.push(u);
          out.push(u);
          inQ.push(u);
          if (par) tree.push(edgeKey(par, u));
          snap(`DFS(${esc(u)}): ziyaret edildi, içkök için henüz yazılmadı. Yığın: [${inQ.map(esc).join(', ')}]`, 2, u, par ? edgeKey(par, u) : null);
          for (const v of nb(u)) {
            e++;
            if (!vis.includes(v)) {
              snap(`${esc(u)}'${V.eks(u, 'in')} komşusu ${esc(v)} ziyaret edilmemiş → DFS(${esc(v)}).`, [4, 5], u, edgeKey(u, v));
              dfs(v, u);
              if (!written) write(`${esc(u)}'${V.eks(u, 'in')} ilk çocuğu ${esc(v)} bitti`, [6, 7]);
            } else snap(`${esc(u)}'${V.eks(u, 'in')} komşusu ${esc(v)} zaten ziyaret edilmiş → atla.`, 4, u, edgeKey(u, v));
          }
          if (!written) write(`${esc(u)}'${V.eks(u, 'in')} DFS ağacında çocuğu yok`, 8);
          inQ.pop();
          fin.push(u);
          snap(`${esc(u)}'${V.eks(u, 'in')} bütün komşuları bitti, geri dönülür. Yığın: [${inQ.map(esc).join(', ')}]`, 8, u);
        };
        snap(`DFS + içkök, ${tag({ t: start })}'${V.eks(start, 'den')} başlar (${pr}). Kural: önce ilk çocuk, sonra düğümün kendisi, sonra öteki çocuklar.`, 1, null);
        dfs(start, null);
        const kalan = G.nodes.filter((x) => !vis.includes(x));
        snap(`Bitti. <b>İçkök: ${ic.map(esc).join(', ')}</b>${kalan.length ? `. ${kalan.map(esc).join(', ')}: yol yok.` : ''}`, [], null);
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
          if (mode === 'topo' && !onlyDirected(G)) mode = onlyDfs ? 'dfs' : 'bfs';
          start = G.nodes[0];
          target = G.nodes.at(-1);
          stIn.value = start;
          if (targetIn) targetIn.value = target;
          run(true);
        },
      ],
    ], edgeText);
    const startButton = (label, nextMode, cls) => [
      label,
      () => {
        mode = nextMode;
        start = G.nodes.includes(V.up(stIn.value)) ? V.up(stIn.value) : G.nodes[0];
        stIn.value = start;
        run(true);
      },
      cls,
    ];
    const stIn = V.opsRow(P, 'Başlangıç', 'A', onlyDfs ? 'İçkök: ilk çocuk, düğüm, öteki çocuklar' : '', onlyDfs
      ? [startButton('DFS + sonrakök', 'dfs', 'primary'), startButton('DFS + içkök', 'dfsic', 'primary')]
      : [startButton('BFS', 'bfs', 'primary'), startButton('DFS + sonrakök', 'dfs')], start);
    const targetIn = onlyDfs ? null : V.opsRow(P, 'BFS hedefi', 'Hedef düğüm', '', [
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
