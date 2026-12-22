/* Ağaçlar: ikili arama ağacı, AVL, ifade ağacı + gezmeler, B+ ağacı. Hocanın kuralları:
   eşit değer sağa; iki çocuklu silmede sağ alt ağacın en küçüğü; AVL silmede eşitlikte çift dönüş tercihi;
   B+'ta iç düğüm anahtarı = sağdaki alt ağacın en küçüğü, en fazla M-1 / L-1, en az ceil(M/2)-1 / ceil(L/2)-1. */
(function () {
  'use strict';
  const V = window.BZV;
  const { esc, tag } = V;
  const C = (a, b) => V.cmp(a, b);
  let nid = 0;
  const NN = (it) => ({ id: 'n' + ++nid, t: it.t, v: it, l: null, r: null, h: 0 });
  const H = (n) => (n ? n.h : -1);
  const upd = (n) => (n.h = 1 + Math.max(H(n.l), H(n.r)));
  const bf = (n) => H(n.l) - H(n.r);

  // ------------------------------------------------------------ ortak ağaç bileşeni
  function treeShell(box, cfg) {
    const ctx = {};
    const P = new V.Player(box, {
      stats: cfg.stats,
      legend: cfg.legend,
      code: cfg.code,
      codeTitles: cfg.codeTitles,
      stageClass: 'tree-stage',
      speed: 3,
      render(f, dur) {
        if (!ctx.tv) {
          P.stage.innerHTML = '<div class="tv-host"></div><div class="tv-out"></div>';
          ctx.tv = new V.TreeView(P.stage.querySelector('.tv-host'));
          ctx.out = P.stage.querySelector('.tv-out');
        }
        if (!f.scene.nodes.length) f.scene.labels = [{ x: 0, y: 4, t: f.empty || 'boş ağaç', cls: 'empty' }];
        ctx.tv.draw(f.scene, dur);
        ctx.out.innerHTML = f.out && f.out.length ? `<span class="ol">${esc(f.outLabel || 'Çıktı')}:</span>` + f.out.map((t, i) => `<b style="--i:${i}">${esc(t)}</b>`).join('') : f.info || '';
      },
    });
    return P;
  }

  // ============================================================ İAA ve AVL (aynı motor; avl=true ise denge)
  function bstWidget(box, init, avl) {
    let root = null;
    let frames = [];
    let out = [];
    let outLabel = '';
    let code = 'ekle';
    const P = treeShell(box, {
      stats: [['n', 'Düğüm'], ['h', 'Yükseklik'], ['cmp', 'Karşılaştırma']],
      legend: avl
        ? [['cmp', 'Bakılan'], ['new', 'Yeni / taşınan'], ['prob', 'Problemli düğüm'], ['rot', 'Dönüş'], ['done', 'Bulundu / yazıldı']]
        : [['cmp', 'Bakılan'], ['new', 'Yeni / taşınan'], ['min', 'Sağın en küçüğü'], ['del', 'Silinen'], ['done', 'Bulundu / yazıldı']],
      code: avl ? AVL_CODE : BST_CODE,
      codeTitles: avl ? { ekle: 'AVLEkle', sil: 'AVL silme', ara: 'Ara', once: 'Oncekok', ic: 'Ickok', sonra: 'Sonrakok' } : { ekle: 'Ekle', sil: 'Sil', ara: 'Ara', once: 'Oncekok', ic: 'Ickok', sonra: 'Sonrakok' },
    });
    let cmpN = 0;
    const count = (n) => (n ? 1 + count(n.l) + count(n.r) : 0);
    const snap = (msg, line, mk, extra) => {
      mk = mk || {};
      frames.push(
        Object.assign(
          {
            scene: V.layoutBin([root], mk, avl ? { badge: (n) => 'h' + n.h } : {}),
            msg,
            line,
            code,
            out: out.slice(),
            outLabel,
            st: { n: count(root), h: root ? height(root) : '-', cmp: cmpN },
          },
          extra || {}
        )
      );
    };
    const height = (n) => (n ? 1 + Math.max(height(n.l), height(n.r)) : -1);
    const pathMk = (path, extra) => {
      const mk = {};
      path.forEach((n) => (mk['e' + n.id] = 'path'));
      return Object.assign(mk, extra || {});
    };
    const relink = (par, old, neu) => {
      if (!par) root = neu;
      else if (par.l === old) par.l = neu;
      else par.r = neu;
    };

    // ---- ekleme
    function insert(it) {
      code = 'ekle';
      out = [];
      const nw = NN(it);
      if (!root) {
        root = nw;
        snap(`Ağaç boş → ${tag(it)} kök olarak eklendi.`, 2, { [nw.id]: 'new' });
        return;
      }
      const path = [];
      let d = root;
      while (true) {
        path.push(d);
        cmpN++;
        const left = C(it, d.v) < 0;
        snap(`${tag(it)} < ${tag(d.v)} ? → ${left ? 'Evet, sola' : C(it, d.v) === 0 ? 'eşit → kural: sağa' : 'Hayır, sağa'}`, avl ? (left ? [3, 4] : [5, 6]) : left ? 3 : 4, pathMk(path, { [d.id]: 'cmp' }));
        const nxt = left ? d.l : d.r;
        if (!nxt) {
          if (left) d.l = nw;
          else d.r = nw;
          break;
        }
        d = nxt;
      }
      snap(`${left0(path, it)} boş → ${tag(it)} yaprak olarak eklendi.`, 2, pathMk(path, { [nw.id]: 'new' }));
      if (avl) rebalance(path, true, it);
    }
    const left0 = (path, it) => {
      const d = path[path.length - 1];
      return `${esc(d.t)} düğümünün ${C(it, d.v) < 0 ? 'solu' : 'sağı'}`;
    };

    // ---- AVL denge kontrolü: path aşağıdan yukarı
    function rebalance(path, isInsert, it) {
      code = avl ? (isInsert ? 'ekle' : 'sil') : code;
      for (let k = path.length - 1; k >= 0; k--) {
        const X = path[k];
        upd(X);
        const fk = bf(X);
        snap(`${tag(X.v)}: h(sol) = ${H(X.l)}, h(sağ) = ${H(X.r)} → fark = <b>${fk > 0 ? '+' : ''}${fk}</b>${Math.abs(fk) < 2 ? ' (dengeli)' : ''}`, isInsert ? [7, 8] : [4, 5], { [X.id]: Math.abs(fk) >= 2 ? 'prob' : 'cmp' });
        if (Math.abs(fk) >= 2) {
          fix(X, k > 0 ? path[k - 1] : null, isInsert);
          if (isInsert) {
            snap('Eklemede tek bir (tek veya çift) dönüş ağacı dengeler; ağaç yine AVL.', 21);
            return;
          }
        }
      }
      snap(isInsert ? 'Köke kadar bütün düğümler dengeli; ağaç AVL.' : 'Silmeden sonra köke kadar kontrol bitti; ağaç AVL.', isInsert ? 21 : 8);
    }
    function rotR(x) {
      const y = x.l;
      x.l = y.r;
      y.r = x;
      upd(x);
      upd(y);
      return y;
    }
    function rotL(x) {
      const y = x.r;
      x.r = y.l;
      y.l = x;
      upd(x);
      upd(y);
      return y;
    }
    const balanced = (n) => !n || (Math.abs(bf(n)) <= 1 && balanced(n.l) && balanced(n.r));
    function fix(X, par, isInsert) {
      const fk = bf(X);
      const L = fk > 0;
      const Y = L ? X.l : X.r;
      const by = bf(Y);
      let dbl;
      let note = '';
      if (L) dbl = by < 0;
      else dbl = by > 0;
      if (by === 0) {
        // eşitlik (sadece silmede olur): hoca çift dönüşü tercih eder; sonuç dengesizse tek dönüş
        const cl = V.cloneT(X);
        const fixH = (n) => n && (fixH(n.l), fixH(n.r), upd(n));
        fixH(cl);
        const sub = L ? ((cl.l = rotL(cl.l)), rotR(cl)) : ((cl.r = rotR(cl.r)), rotL(cl));
        dbl = balanced(sub) && sub.l && sub.r;
        note = dbl
          ? ' İki taraf eşit uzunlukta: hocanın kuralı → <b>çift dönüş</b> tercih edilir.'
          : ' İki taraf eşit uzunlukta; çift dönüş dengeyi sağlamadığı için <b>tek dönüş</b> yapılır.';
      }
      const kind = L ? (dbl ? 'Sol–Sağ' : 'Sol–Sol') : dbl ? 'Sağ–Sol' : 'Sağ–Sağ';
      const lines = isInsert ? (L ? (dbl ? [12, 13, 14] : [10, 11]) : dbl ? [18, 19, 20] : [16, 17]) : [6, 7];
      const how = L
        ? dbl
          ? `önce ${esc(Y.t)}'${V.eks(Y.t, 'den')} sola, sonra ${esc(X.t)}'${V.eks(X.t, 'den')} sağa (çift dönüş)`
          : `${esc(X.t)}'${V.eks(X.t, 'den')} sağa tek dönüş`
        : dbl
          ? `önce ${esc(Y.t)}'${V.eks(Y.t, 'den')} sağa, sonra ${esc(X.t)}'${V.eks(X.t, 'den')} sola (çift dönüş)`
          : `${esc(X.t)}'${V.eks(X.t, 'den')} sola tek dönüş`;
      snap(`Problemli düğüm ${tag(X.v)} (fark ${fk > 0 ? '+' : ''}${fk}). <b>${kind}</b> durumu → ${how}.${note}`, lines, { [X.id]: 'prob', [Y.id]: 'rot' });
      let sub;
      if (dbl) {
        const Z = L ? Y.r : Y.l;
        if (L) X.l = rotL(Y);
        else X.r = rotR(Y);
        upd(X);
        snap(`1) ${esc(Y.t)}'${V.eks(Y.t, 'den')} ${L ? 'sola' : 'sağa'} dönüş: ${tag(Z.v)} yukarı çıktı.`, lines, { [X.id]: 'prob', [Z.id]: 'rot', [Y.id]: 'new' });
        sub = L ? rotR(X) : rotL(X);
        relink(par, X, sub);
        snap(`2) ${esc(X.t)}'${V.eks(X.t, 'den')} ${L ? 'sağa' : 'sola'} dönüş: ortadaki değer ${tag(sub.v)} alt ağacın köküne çıktı.`, lines, { [sub.id]: 'rot', [X.id]: 'new', [Y.id]: 'new' });
      } else {
        sub = L ? rotR(X) : rotL(X);
        relink(par, X, sub);
        snap(`${L ? 'Sağa' : 'Sola'} dönüş yapıldı: ${tag(sub.v)} yukarı çıktı, ${tag(X.v)} ${L ? 'sağ' : 'sol'} çocuğu oldu.`, lines, { [sub.id]: 'rot', [X.id]: 'new' });
      }
      if (par) upd(par);
    }

    // ---- arama
    function search(it) {
      code = 'ara';
      out = [];
      let d = root;
      const path = [];
      while (d) {
        path.push(d);
        cmpN++;
        if (C(it, d.v) === 0) {
          snap(`${tag(it)} == ${tag(d.v)} → <b>bulundu</b> (${path.length} karşılaştırma).`, 3, pathMk(path, { [d.id]: 'done' }));
          return;
        }
        const left = C(it, d.v) < 0;
        snap(`${tag(it)} ≠ ${tag(d.v)}; ${left ? 'küçük → sola' : 'büyük → sağa'}.`, left ? 4 : 5, pathMk(path, { [d.id]: 'cmp' }));
        d = left ? d.l : d.r;
      }
      snap(`NULL'a gelindi → ${tag(it)} ağaçta <b>yok</b>.`, 2, pathMk(path));
    }

    // ---- silme (hocanın kuralları)
    function remove(it) {
      code = 'sil';
      out = [];
      const path = [];
      let d = root;
      while (d && C(it, d.v) !== 0) {
        path.push(d);
        cmpN++;
        const left = C(it, d.v) < 0;
        snap(`${tag(it)} ${left ? '<' : '>'} ${tag(d.v)} → ${left ? 'sola' : 'sağa'}.`, avl ? 2 : left ? 3 : 4, pathMk(path, { [d.id]: 'cmp' }));
        d = left ? d.l : d.r;
      }
      if (!d) {
        snap(`${tag(it)} ağaçta yok; silinecek düğüm bulunamadı.`, avl ? 2 : 2, pathMk(path));
        return;
      }
      const par = path[path.length - 1] || null;
      path.push(d);
      cmpN++;
      snap(`Silinecek düğüm bulundu: ${tag(d.v)}.`, avl ? 2 : 4, pathMk(path, { [d.id]: 'del' }));
      let fixPath;
      if (d.l && d.r) {
        snap('İki çocuklu → <b>sağ alt ağacın en küçüğü</b> yerine geçer (hocanın kuralı).', avl ? 2 : [5, 6], pathMk(path, { [d.id]: 'del' }));
        const sp = [];
        let m = d.r;
        while (m.l) {
          sp.push(m);
          snap(`Sağ alt ağaçta sürekli sola: ${tag(m.v)} → sol.`, avl ? 2 : 6, pathMk(path.concat(sp), { [d.id]: 'del', [m.id]: 'cmp' }));
          m = m.l;
        }
        snap(`Sağ alt ağacın en küçüğü: ${tag(m.v)} (solu NULL).`, avl ? 2 : 6, pathMk(path.concat(sp), { [d.id]: 'del', [m.id]: 'min' }));
        const oldT = d.t;
        d.t = m.t;
        d.v = m.v;
        snap(`${tag(m.v)} silinen ${esc(oldT)}'${V.eks(oldT, 'in')} yerine yazıldı.`, avl ? 2 : 7, { [d.id]: 'new', [m.id]: 'min' });
        const mp = sp.length ? sp[sp.length - 1] : d;
        relink(mp, m, m.r);
        snap(`${tag(m.v)} eski yerinden silindi${m.r ? ` (tek çocuğu ${esc(m.r.t)} dedesine bağlandı)` : ' (yapraktı)'}.`, avl ? 2 : 8, m.r ? { [m.r.id]: 'new' } : {});
        fixPath = path.concat(sp);
      } else {
        const c = d.l || d.r;
        if (c) snap(`Tek çocuklu → çocuğu ${tag(c.v)} dedeye (${par ? esc(par.t) : 'köke'}) bağlanır.`, avl ? 2 : [9, 10], { [d.id]: 'del', [c.id]: 'new' });
        else snap('Yaprak → doğrudan silinir.', avl ? 2 : [9, 10], { [d.id]: 'del' });
        relink(par, d, c);
        snap(`${tag(it)} silindi.`, avl ? 2 : 11, c ? { [c.id]: 'new' } : {});
        fixPath = path.slice(0, -1);
      }
      if (avl) {
        snap('Silinen yerden köke doğru denge kontrolü (birden fazla dönüş gerekebilir).', 3);
        rebalance(fixPath, false, it);
      }
    }

    // ---- gezmeler
    function trav(kind) {
      code = kind;
      out = [];
      outLabel = { once: 'Öncekök', ic: 'İçkök', sonra: 'Sonrakök' }[kind];
      const done = {};
      const L = { once: [3, 4, 5], ic: [4, 3, 5], sonra: [5, 3, 4] }[kind];
      const yaz = (d) => {
        out.push(d.t);
        done[d.id] = 'done';
        snap(`Yaz(${tag(d.v)})`, L[0], Object.assign({}, done, { [d.id]: 'done' }));
      };
      const rec = (d) => {
        if (!d) return;
        snap(`${outLabel}(${tag(d.v)}) çağrıldı.`, 1, Object.assign({}, done, { [d.id]: done[d.id] || 'cmp' }));
        if (kind === 'once') yaz(d);
        rec(d.l);
        if (kind === 'ic') yaz(d);
        rec(d.r);
        if (kind === 'sonra') yaz(d);
      };
      if (!root) snap('Ağaç boş.', 2);
      rec(root);
      snap(`<b>${outLabel} sırası:</b> ${out.map(esc).join(', ')}`, [], done);
      outLabel = '';
    }

    // ---- işlemleri çalıştır
    const run = (ops, autoplay) => {
      frames = [];
      ops.forEach(([op, x]) => {
        if (op === 'ekle') insert(x);
        else if (op === 'sil') remove(x);
        else if (op === 'silkok') root ? remove(root.v) : snap('Ağaç boş.', []);
        else if (op === 'ara') search(x);
        else trav(op);
      });
      if (!frames.length) snap('Ağaç boş. Bir değer ekleyin.', []);
      P.load(frames, autoplay);
    };
    const vals = (s) => V.parse(s, 24);
    V.opsRow(P, 'Değer', 'ör. KAR  ya da  42', '', [
      ['Ekle', (v, inp) => vals(v).length && (run(vals(v).map((x) => ['ekle', x]), true), (inp.value = ''))],
      ['Sil', (v, inp) => vals(v).length && (run([['sil', vals(v)[0]]], true), (inp.value = ''))],
      ['Ara', (v) => vals(v).length && run([['ara', vals(v)[0]]], true)],
    ]);
    V.btnRow(P, 'Gezme', [
      ['Öncekök', () => run([['once']], true), '', 'kök, sol, sağ'],
      ['İçkök', () => run([['ic']], true), '', 'sol, kök, sağ (sıralı liste verir)'],
      ['Sonrakök', () => run([['sonra']], true), '', 'sol, sağ, kök'],
    ]);
    const ders = () => {
      root = null;
      const ops = vals(init).map((x) => ['ekle', x]);
      ops.push(['silkok']);
      if (!avl) ops.push(['ekle', V.item('DAL')]);
      run(ops, true);
    };
    V.btnRow(P, 'Hazır', [
      ['Ders örneği', ders, 'primary-soft', avl ? 'Derste çözülen sıra: ekle, sonra kökü sil' : 'Ekle, kökü sil, DAL ekle'],
      [
        'Kökü sil',
        () => root && run([['sil', root.v]], true),
        '',
        'Hocanın kuralıyla kök silme',
      ],
      [
        'Rastgele 8',
        () => {
          root = null;
          run(V.rnd(8, 1, 99).map((x) => ['ekle', V.item(String(x))]), true);
        },
      ],
      [
        'Sıralı 1..7',
        () => {
          root = null;
          run([1, 2, 3, 4, 5, 6, 7].map((x) => ['ekle', V.item(String(x))]), true);
        },
        '',
        avl ? 'AVL sıralı veride de dengeli kalır' : 'İAA sıralı veride ip gibi uzar: O(n)',
      ],
      [
        'Boşalt',
        () => {
          root = null;
          run([], false);
        },
      ],
    ]);
    // ilk görünüm: ders örneğinin eklemeleri hazır, oynatılmayı bekler
    const list = vals(init);
    run(list.map((x) => ['ekle', x]), false);
  }

  const BST_CODE = {
    ekle: ['Ekle(d, x)', '  if (d == NULL) return YeniDugum(x)', '  if (x < d->veri)  d->sol = Ekle(d->sol, x)', '  else              d->sag = Ekle(d->sag, x)   // esit: saga', '  return d'],
    ara: ['Ara(d, x)', '  if (d == NULL) return NULL', '  if (x == d->veri) return d', '  if (x < d->veri) return Ara(d->sol, x)', '  return Ara(d->sag, x)'],
    sil: [
      'Sil(kok, x)',
      '  if (kok == NULL) return NULL',
      '  if (x < kok->veri) kok->sol = Sil(kok->sol, x)',
      '  else if (x > kok->veri) kok->sag = Sil(kok->sag, x)',
      '  else if (iki cocugu var)',
      '     m = EnKucuk(kok->sag)          // sagin en kucugu',
      '     kok->veri = m->veri',
      '     kok->sag = Sil(kok->sag, m->veri)',
      '  else                              // yaprak / tek cocuk',
      '     t = (sol varsa sol, yoksa sag)',
      '     delete kok;  return t',
      '  return kok',
    ],
    once: ['Oncekok(d)', '  if (d == NULL) return', '  Yaz(d)', '  Oncekok(d->sol)', '  Oncekok(d->sag)'],
    ic: ['Ickok(d)', '  if (d == NULL) return', '  Ickok(d->sol)', '  Yaz(d)', '  Ickok(d->sag)'],
    sonra: ['Sonrakok(d)', '  if (d == NULL) return', '  Sonrakok(d->sol)', '  Sonrakok(d->sag)', '  Yaz(d)'],
  };
  const AVL_CODE = {
    ekle: [
      'AVLEkle(d, x)',
      '  if (d == NULL) return YeniDugum(x)',
      '  if (x < d->veri)',
      '     d->sol = AVLEkle(d->sol, x)',
      '  else',
      '     d->sag = AVLEkle(d->sag, x)',
      '  d->h = max(h(sol), h(sag)) + 1',
      '  fark = h(sol) - h(sag)',
      '  if (fark == 2)',
      '     if (x < d->sol->veri)          // SOL-SOL',
      '        d = SagaDondur(d)',
      '     else                           // SOL-SAG',
      '        d->sol = SolaDondur(d->sol)',
      '        d = SagaDondur(d)',
      '  else if (fark == -2)',
      '     if (x > d->sag->veri)          // SAG-SAG',
      '        d = SolaDondur(d)',
      '     else                           // SAG-SOL',
      '        d->sag = SagaDondur(d->sag)',
      '        d = SolaDondur(d)',
      '  return d',
    ],
    sil: [
      'AVLSil(kok, x)',
      '  IAA kurallariyla sil (yaprak / tek cocuk / sagin en kucugu)',
      '  silinen yerden koke dogru her d dugumunde:',
      '     d->h = max(h(sol), h(sag)) + 1',
      '     fark = h(sol) - h(sag)',
      '     if (fark == 2 || fark == -2)    // problemli dugum',
      '        durumu belirle (esitlikte cift donus tercih edilir)',
      '        tek / cift donusu uygula; koke kadar devam et',
    ],
    ara: BST_CODE.ara,
    once: BST_CODE.once,
    ic: BST_CODE.ic,
    sonra: BST_CODE.sonra,
  };
  V.reg.iaa = (box, init) => bstWidget(box, init, false);
  V.reg.avl = (box, init) => bstWidget(box, init, true);

  // ============================================================ ifade ağacı (sonek ifadeden) + gezmeler
  V.reg.gezme = (box, init) => {
    let frames = [];
    let roots = [];
    let out = [];
    let outLabel = '';
    let code = 'kur';
    const P = treeShell(box, {
      stats: [['n', 'Yığındaki alt ağaç']],
      legend: [['new', 'Yeni düğüm'], ['cmp', 'Ziyaret edilen'], ['done', 'Yazıldı']],
      code: {
        kur: [
          'IfadeAgaci(sonek)',
          '  S = bos yigin',
          '  for (her simge t, soldan saga)',
          '     if (t islenen)  S.push(YeniDugum(t))',
          '     else',
          '        sag = S.pop();  sol = S.pop()',
          '        S.push(YeniDugum(t, sol, sag))',
          '  return S.pop()                  // kok',
        ],
        once: BST_CODE.once,
        ic: BST_CODE.ic,
        sonra: BST_CODE.sonra,
      },
      codeTitles: { kur: 'İfade ağacı kurma', once: 'Oncekok', ic: 'Ickok', sonra: 'Sonrakok' },
    });
    const snap = (msg, line, mk) =>
      frames.push({ scene: V.layoutBin(roots, mk || {}, { gap: 18 }), msg, line, code, out: out.slice(), outLabel, st: { n: roots.length } });
    const isOp = (t) => /^[-+*/^]$/.test(t);
    function build(expr) {
      frames = [];
      roots = [];
      out = [];
      code = 'kur';
      const toks = String(expr).trim().split(/\s+/).filter(Boolean);
      snap(`Sonek ifade soldan sağa okunur: <code>${esc(toks.join(' '))}</code>`, 1);
      for (const t of toks) {
        if (!isOp(t)) {
          const n = { id: 'x' + ++nid, t, l: null, r: null };
          roots.push(n);
          snap(`İşlenen ${tag({ t })} → yeni yaprak, yığına push.`, 4, { [n.id]: 'new' });
        } else {
          if (roots.length < 2) {
            snap(`Hata: ${esc(t)} için yığında iki alt ağaç yok. İfadeyi kontrol edin.`, 6);
            return P.load(frames, true);
          }
          const sag = roots.pop();
          const sol = roots.pop();
          const n = { id: 'x' + ++nid, t, l: sol, r: sag };
          roots.push(n);
          snap(`İşlem ${tag({ t })}: önce sağ (${esc(sag.t)}), sonra sol (${esc(sol.t)}) alt ağaç pop edilir; yeni alt ağaç push.`, [6, 7], { [n.id]: 'new' });
        }
      }
      if (roots.length !== 1) snap(`Uyarı: sonda yığında ${roots.length} alt ağaç kaldı; ifade eksik/fazla işlenen içeriyor.`, 8);
      else snap('Yığında tek ağaç kaldı → <b>ifade ağacının kökü</b>. Sayılar/değişkenler yapraklarda.', 8);
      P.load(frames, true);
    }
    function trav(kind) {
      if (roots.length !== 1) return;
      frames = [];
      code = kind;
      out = [];
      outLabel = { once: 'Öncekök (önek)', ic: 'İçkök (içek)', sonra: 'Sonrakök (sonek)' }[kind];
      const L = { once: 3, ic: 4, sonra: 5 }[kind];
      const done = {};
      const rec = (d) => {
        if (!d) return;
        snap(`${outLabel.split(' ')[0]}(${tag(d)})`, 1, Object.assign({}, done, { [d.id]: 'cmp' }));
        const yaz = () => {
          out.push(d.t);
          done[d.id] = 'done';
          snap(`Yaz(${tag(d)})`, L, Object.assign({}, done));
        };
        if (kind === 'once') yaz();
        rec(d.l);
        if (kind === 'ic') yaz();
        rec(d.r);
        if (kind === 'sonra') yaz();
      };
      rec(roots[0]);
      snap(`<b>${outLabel}:</b> ${out.map(esc).join(' ')}`, [], done);
      P.load(frames, true);
    }
    V.opsRow(P, 'Sonek ifade', 'ör. a b c * + d e * f + g * +', 'Simgeler boşlukla ayrılır', [['Ağacı kur', (v) => v.trim() && build(v)]], init);
    V.btnRow(P, 'Gezme', [
      ['Öncekök', () => trav('once'), '', 'kök, sol, sağ → önek'],
      ['İçkök', () => trav('ic'), '', 'sol, kök, sağ → içek'],
      ['Sonrakök', () => trav('sonra'), '', 'sol, sağ, kök → sonek'],
    ]);
    build(init || 'a b c * + d e * f + g * +');
    P.pause();
    P.i = 0;
    P.show(0);
  };

  // ============================================================ B+ ağacı
  V.reg.bplus = (box, init) => {
    let M = 4,
      L = 4;
    let root = { id: 'b' + ++nid, leaf: true, keys: [] };
    let frames = [];
    let code = 'ekle';
    const minLeaf = () => Math.ceil(L / 2) - 1;
    const minKids = () => Math.ceil(M / 2);
    const P = treeShell(box, {
      stats: [['m', 'M (iç düğüm çocuk)'], ['l', 'L (yaprak)'], ['h', 'Yükseklik']],
      legend: [['cmp', 'İzlenen yol'], ['new', 'Eklenen / değişen'], ['del', 'Taşan / eksik kalan'], ['done', 'Bulundu']],
      code: {
        ekle: [
          'BArtiEkle(x)',
          '  koktan baslayip anahtarlara gore dogru yapraga in',
          '  x yapraga SIRALI eklenir',
          '  if (yaprakta L veri var)           // en fazla L-1',
          '     sola floor(L/2) en kucuk, saga kalanlar',
          '     sagdakinin en kucugu yukari KOPYALANIR',
          '  while (ic dugumde M anahtar var)   // en fazla M-1',
          '     sola ceil(M/2)-1 anahtar, siradaki yukari TASINIR',
          '     kalanlar saga; kok bolunurse yeni kok olusur',
        ],
        sil: [
          'BArtiSil(x)',
          '  dogru yapraga in, x yapraktan silinir',
          '  anahtarlar = sag alt agacin en kucugu olacak sekilde guncellenir',
          '  if (yaprak en azin altina dustu)   // en az ceil(L/2)-1',
          '     sag kardesle (en sagdaysa sol) BIRLESTIR-BOL',
          '     yetmiyorsa iki yaprak BIRLESTIRILIR, ustteki anahtar silinir',
          '  ic dugum en azin altina duserse ayni mantik yukari',
          '  kokun tek cocugu kalirsa o cocuk yeni kok olur',
        ],
        ara: ['BArtiAra(x)', '  d = kok', '  while (d yaprak degil)', '     x >= anahtar[i] olan en sagdaki i; d = cocuk[i+1]', '  yaprakta x var mi?'],
      },
      codeTitles: { ekle: 'B+ ekleme', sil: 'B+ silme', ara: 'B+ arama' },
    });
    const minOf = (n) => (n.leaf ? n.keys[0] : minOf(n.kids[0]));
    // anahtar = sağdaki alt ağacın en küçüğü; silme sırasında yaprak bir an boş kalırsa eski anahtar korunur
    const fixKeys = (n) => {
      if (n.leaf) return;
      n.kids.forEach(fixKeys);
      const old = n.keys || [];
      n.keys = n.kids.slice(1).map((c, i) => minOf(c) || old[i] || { id: 'bos' + ++nid, t: '∅' });
    };
    const depth = (n) => (n.leaf ? 0 : 1 + depth(n.kids[0]));
    function scene(mk, cellMk) {
      mk = mk || {};
      cellMk = cellMk || {};
      fixKeys(root);
      const all = [];
      const collect = (n) => (n.leaf ? n.keys.forEach((k) => all.push(k)) : n.kids.forEach(collect));
      collect(root);
      const cw = Math.max(34, ...all.map((k) => String(k.t).length * 9.6 + 14));
      const nodes = [];
      const edges = [];
      const dpt = depth(root);
      let x = 0;
      const place = (n, lv) => {
        const cnt = Math.max(1, n.keys.length);
        const w = cnt * cw;
        let cx;
        if (n.leaf) {
          cx = x + w / 2;
          x += w + 18;
        } else {
          const cs = n.kids.map((k) => place(k, lv + 1));
          cx = (cs[0] + cs[cs.length - 1]) / 2;
          n.kids.forEach((k, i) => edges.push({ a: n.id, b: k.id, dx: -w / 2 + Math.min(i, cnt) * cw * (cnt ? 1 : 0) + (n.keys.length ? 0 : w / 2), fromBottom: 17, cls: mk['e' + k.id] || '' }));
        }
        const cells = n.keys.length ? n.keys.map((k) => ({ t: k.t, cls: cellMk[k.id] || '' })) : [{ t: '∅', cls: '' }];
        nodes.push({ id: n.id, x: cx, y: lv * 82, w, cw, cells, cls: (mk[n.id] || '') + (n.leaf ? ' leaf' : ' inner') });
        return cx;
      };
      place(root, 0);
      void dpt;
      return { nodes, edges, minW: 240 };
    }
    const snap = (msg, line, mk, cellMk) => frames.push({ scene: scene(mk, cellMk), msg, line, code, st: { m: M, l: L, h: depth(root) } });
    const pathMk = (path, extra) => {
      const mk = {};
      path.forEach((n) => {
        mk[n.id] = 'cmp';
        mk['e' + n.id] = 'path';
      });
      return Object.assign(mk, extra || {});
    };
    const childIdx = (n, x) => {
      let i = 0;
      while (i < n.keys.length && C(x, n.keys[i]) >= 0) i++;
      return i;
    };
    function descend(x, line) {
      const path = [];
      let d = root;
      while (!d.leaf) {
        path.push(d);
        fixKeys(root);
        const i = childIdx(d, x);
        const why = d.keys.length ? (i === 0 ? `${esc(x.t)} < ${esc(d.keys[0].t)}` : `${esc(x.t)} ≥ ${esc(d.keys[i - 1].t)}`) : '';
        snap(`İç düğüm [${d.keys.map((k) => esc(k.t)).join(' | ')}]: ${why} → ${i + 1}. çocuğa in.`, line, pathMk(path));
        d = d.kids[i];
      }
      path.push(d);
      return path;
    }
    const has = (leaf, x) => leaf.keys.findIndex((k) => C(k, x) === 0);

    function insert(x) {
      code = 'ekle';
      const path = descend(x, 2);
      const leaf = path[path.length - 1];
      const dup = has(leaf, x) >= 0;
      if (dup) snap(`${tag(x)} ağaçta zaten var. B+ genelde tekrarsız veride kullanılır; hocanın örneğindeki gibi eşit olan <b>sağa</b> eklenir.`, 3, pathMk(path, { [leaf.id]: 'done' }));
      let i = 0;
      while (i < leaf.keys.length && C(leaf.keys[i], x) <= 0) i++;
      leaf.keys.splice(i, 0, x);
      if (leaf.keys.length <= L - 1) {
        snap(`${tag(x)} yaprağa sıralı eklendi (yaprakta boş yer vardı).`, 3, { [leaf.id]: 'new' }, { [x.id]: 'new' });
        return;
      }
      snap(`${tag(x)} eklenince yaprakta ${leaf.keys.length} veri oldu (en fazla L−1 = ${L - 1}) → yaprak <b>bölünür</b>.`, [3, 4], { [leaf.id]: 'del' }, { [x.id]: 'new' });
      const k = Math.floor(L / 2);
      const right = { id: 'b' + ++nid, leaf: true, keys: leaf.keys.splice(k) };
      let child = leaf,
        sib = right,
        lvl = path.length - 2;
      const upKey = right.keys[0];
      insertUp(child, sib, lvl, path);
      snap(`Sola ${k} en küçük (${leaf.keys.map((z) => esc(z.t)).join(', ')}), sağa ${right.keys.length} (${right.keys.map((z) => esc(z.t)).join(', ')}); sağdakinin en küçüğü ${tag(upKey)} yukarı <b>kopyalandı</b>.`, [5, 6], { [leaf.id]: 'new', [right.id]: 'new' }, { [upKey.id]: 'new' });
      // iç düğüm taşmaları
      for (let lv = path.length - 2; lv >= 0; lv--) {
        const n = path[lv];
        if (n.kids.length <= M) break;
        fixKeys(root);
        snap(`İç düğümde ${n.kids.length - 1} anahtar oldu (en fazla M−1 = ${M - 1}) → iç düğüm <b>bölünür</b>.`, 7, { [n.id]: 'del' });
        const lk = Math.ceil(M / 2);
        const r = { id: 'b' + ++nid, leaf: false, kids: n.kids.splice(lk), keys: [] };
        const moved = minOf(r);
        insertUp(n, r, lv - 1, path);
        fixKeys(root);
        snap(`Sola ${lk - 1} anahtar, ${tag(moved)} yukarı <b>taşındı</b>, kalanlar sağa.${lv === 0 ? ' Kök bölündüğü için yeni kök oluştu.' : ''}`, [8, 9], { [n.id]: 'new', [r.id]: 'new' }, { [moved.id]: 'new' });
      }
    }
    function insertUp(left, right, lv, path) {
      if (lv < 0) {
        root = { id: 'b' + ++nid, leaf: false, kids: [left, right], keys: [] };
        path.unshift(root);
        return;
      }
      const par = path[lv];
      par.kids.splice(par.kids.indexOf(left) + 1, 0, right);
    }
    function search(x) {
      code = 'ara';
      const path = descend(x, [3, 4]);
      const leaf = path[path.length - 1];
      const i = has(leaf, x);
      if (i >= 0) snap(`Yaprakta ${tag(x)} <b>bulundu</b> (${path.length} düğüm gezildi: O(log n)).`, 5, pathMk(path, { [leaf.id]: 'done' }), { [x.id]: 'done', [leaf.keys[i].id]: 'done' });
      else snap(`Yaprakta ${tag(x)} <b>yok</b>.`, 5, pathMk(path));
    }
    function remove(x) {
      code = 'sil';
      const path = descend(x, 2);
      const leaf = path[path.length - 1];
      const i = has(leaf, x);
      if (i < 0) {
        snap(`${tag(x)} ağaçta yok.`, 2, pathMk(path));
        return;
      }
      snap(`${tag(x)} yaprakta bulundu.`, 2, pathMk(path), { [leaf.keys[i].id]: 'del' });
      leaf.keys.splice(i, 1);
      snap(`${tag(x)} yapraktan silindi; anahtarlar sağ alt ağacın en küçüğüne göre güncellendi.`, [2, 3], { [leaf.id]: 'new' });
      let n = leaf;
      for (let lv = path.length - 2; lv >= 0; lv--) {
        const par = path[lv];
        const isLeaf = n.leaf;
        const cnt = isLeaf ? n.keys.length : n.kids.length;
        const min = isLeaf ? minLeaf() : minKids();
        if (cnt >= min) break;
        const idx = par.kids.indexOf(n);
        const sIdx = idx < par.kids.length - 1 ? idx + 1 : idx - 1;
        const sib = par.kids[sIdx];
        const [a, b] = sIdx > idx ? [n, sib] : [sib, n];
        const what = isLeaf ? `yaprakta ${cnt} veri kaldı (en az ⌈L/2⌉−1 = ${min})` : `iç düğümde ${cnt - 1} anahtar kaldı (en az ⌈M/2⌉−1 = ${min - 1})`;
        snap(`${what} → ${sIdx > idx ? 'sağ' : 'sol'} kardeşle düzeltilir.`, isLeaf ? 4 : 7, { [n.id]: 'del', [sib.id]: 'cmp' });
        const pool = isLeaf ? a.keys.concat(b.keys) : a.kids.concat(b.kids);
        if (pool.length >= 2 * min) {
          // hoca: eksik kalana en az sayı (minimum) verilir, kalanlar kardeşte kalır
          const h = sIdx > idx ? min : pool.length - min;
          if (isLeaf) {
            a.keys = pool.slice(0, h);
            b.keys = pool.slice(h);
          } else {
            a.kids = pool.slice(0, h);
            b.kids = pool.slice(h);
          }
          snap(`<b>Birleştir–böl:</b> iki ${isLeaf ? 'yaprağın verileri' : 'düğümün çocukları'} yeniden paylaştırıldı; üstteki anahtar güncellendi.`, isLeaf ? 5 : 7, { [a.id]: 'new', [b.id]: 'new' });
          break;
        }
        if (isLeaf) a.keys = pool;
        else a.kids = pool;
        par.kids.splice(par.kids.indexOf(b), 1);
        snap(`Paylaştırma yetmiyor → iki ${isLeaf ? 'yaprak' : 'iç düğüm'} <b>birleştirildi</b>, üstteki anahtar silindi.`, isLeaf ? 6 : 7, { [a.id]: 'new', [par.id]: 'cmp' });
        n = par;
      }
      if (!root.leaf && root.kids.length === 1) {
        root = root.kids[0];
        snap('Kökün tek çocuğu kaldı → o çocuk yeni kök oldu (yükseklik bir azaldı).', 8, { [root.id]: 'new' });
      }
    }
    const run = (ops, autoplay) => {
      frames = [];
      ops.forEach(([op, x]) => (op === 'ekle' ? insert(x) : op === 'sil' ? remove(x) : search(x)));
      if (!frames.length) snap(`Boş B+ ağacı (M = ${M}, L = ${L}). Yaprakta en fazla ${L - 1}, en az ${minLeaf()} veri; iç düğümde en fazla ${M - 1}, en az ${minKids() - 1} anahtar.`, []);
      P.load(frames, autoplay);
    };
    const vals = (s) => V.parse(s, 30);
    V.opsRow(P, 'Değer', 'ör. K  ya da  K, L, M', '', [
      ['Ekle', (v, inp) => vals(v).length && (run(vals(v).map((x) => ['ekle', x]), true), (inp.value = ''))],
      ['Sil', (v, inp) => vals(v).length && (run(vals(v).map((x) => ['sil', x]), true), (inp.value = ''))],
      ['Ara', (v) => vals(v).length && run([['ara', vals(v)[0]]], true)],
    ]);
    const mIn = V.opsRow(P, 'M, L', 'ör. 4, 4', 'M: iç düğüm çocuk sayısı · L: yaprak parametresi (yaprakta en fazla L−1 veri)', [
      [
        'Uygula ve sıfırla',
        (v) => {
          const [m, l] = String(v).split(/[,\s]+/).map(Number);
          if (m >= 3 && m <= 7) M = m;
          L = l >= 3 && l <= 7 ? l : M;
          root = { id: 'b' + ++nid, leaf: true, keys: [] };
          run([], false);
        },
      ],
    ]);
    mIn.value = '4, 4';
    // slayt 10-btree2, sayfa 5: M = L = 5 başlangıç ağacı
    const build = (t) => (Array.isArray(t[0]) ? { id: 'b' + ++nid, leaf: false, keys: [], kids: t.map(build) } : { id: 'b' + ++nid, leaf: true, keys: t.map(V.item) });
    const silmeOrnegi = (autoplay) => {
      M = 5;
      L = 5;
      mIn.value = '5, 5';
      root = build([[[1, 2], [3, 4], [5, 6]], [[7, 8], [9, 10, 11], [12, 13, 14]], [[15, 16, 17], [18, 19], [20, 21], [22, 23]]]);
      frames = [];
      snap('Slayttaki başlangıç ağacı (M = L = 5): yaprakta ve iç düğümde en az ⌈5/2⌉−1 = 2 eleman.', []);
      [15, 9, 10, 12, 5].forEach((x) => remove(V.item(x)));
      P.load(frames, autoplay);
    };
    const eklemeOrnegi = (autoplay) => {
      M = 4;
      L = 4;
      mIn.value = '4, 4';
      root = { id: 'b' + ++nid, leaf: true, keys: [] };
      run(vals('F,G,A,Q,K,L,M,G,K,X').map((x) => ['ekle', x]), autoplay);
    };
    V.btnRow(P, 'Hazır', [
      ['Ekleme örneği', () => eklemeOrnegi(true), 'primary-soft', 'F, G, A, Q, K, L, M, G, K, X (M = L = 4, slayt 23)'],
      ['Silme örneği', () => silmeOrnegi(true), 'primary-soft', '15, 9, 10, 12, 5 sil (M = L = 5, slayt)'],
      [
        'Boşalt',
        () => {
          root = { id: 'b' + ++nid, leaf: true, keys: [] };
          run([], false);
        },
      ],
    ]);
    if (String(init).trim() === 'silme') silmeOrnegi(false);
    else run(vals(init).map((x) => ['ekle', x]), false);
  };
})();
