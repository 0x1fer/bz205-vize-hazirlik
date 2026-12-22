/* Ağaçlar: ikili arama ağacı, AVL, ifade ağacı + gezmeler, B+ ağacı. Hocanın kuralları:
   eşit değer sağa; iki çocuklu silmede sağ alt ağacın en küçüğü; AVL silmede eşitlikte çift dönüş;
   B+'ta yaprak bölünce sağın en küçüğü kopyalanır, iç düğüm bölünce ortadaki taşınır; silmede önce sağ kardeş. */
(function () {
  'use strict';
  const V = window.BZV;
  const { esc, tag } = V;
  const C = (a, b) => V.cmp(a, b);
  let nid = 0;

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

  // ============================================================ ikili arama ağacı ve gezmeler
  // Kurallar ve adımlar tex/frag/uret_agac.py ile aynıdır (ikisi birlikte değişmeli). Kod satırları konu 6'daki kodların satırlarıdır.
  // f.ev: betiğin adım kaydıyla karşılaştırılan özet.
  const GEZ_AD = { once: 'Öncekök', ic: 'İçkök', sonra: 'Sonrakök' };
  const GEZ_KOD = {
    once: ['if (x != NULL)', '    output key(x)', '    Preorder(left(x))', '    Preorder(right(x))'],
    ic: ['if (x != NULL)', '    Inorder(left(x))', '    output key(x)', '    Inorder(right(x))'],
    sonra: ['if (x != NULL)', '    Postorder(left(x))', '    Postorder(right(x))', '    output key(x)'],
  };
  const GEZ_BASLIK = { once: 'Preorder(x)', ic: 'Inorder(x)', sonra: 'Postorder(x)' };
  const yazim = (n) => (!n ? '-' : n.l || n.r ? `${n.t}(${yazim(n.l)},${yazim(n.r)})` : n.t);
  // Her adım, bir düğümün başka çağrıya geçmeden yaptığı iştir: [{d, soz, satir, cikti}]
  function gezAdimlari(kok, tur) {
    const adim = [];
    const cikti = [];
    const sira = { once: 'YLR', ic: 'LYR', sonra: 'LRY' }[tur];
    const satirNo = (h) => sira.indexOf(h) + 2;
    const cag = (d) => {
      let soz = [];
      let satir = [];
      const bitir = () => {
        const s = soz.join(', ');
        adim.push({ d, soz: s[0].toUpperCase() + s.slice(1), satir, cikti: cikti.slice() });
        soz = [];
        satir = [];
      };
      const yaz = () => {
        cikti.push(d);
        satir.push(satirNo('Y'));
      };
      if (!d.l && !d.r) {
        yaz();
        soz.push('çocuğu yok, yaz');
        return bitir();
      }
      for (const h of sira) {
        if (h === 'Y') {
          yaz();
          soz.push('yaz');
          continue;
        }
        const c = h === 'L' ? d.l : d.r;
        const yan = h === 'L' ? 'sol' : 'sağ';
        satir.push(satirNo(h));
        if (!c) {
          soz.push(h === 'L' ? 'solu yok' : 'sağı yok');
          continue;
        }
        soz.push(yan + 'a in');
        bitir();
        cag(c);
        soz.push(yan + ' bitti');
        satir.push(satirNo(h));
      }
      if (soz[soz.length - 1] !== 'yaz') soz.push('geri dön');
      bitir();
    };
    if (kok) cag(kok);
    return adim;
  }
  // Gezmenin karelerini ekle: yazılan düğümün yanında kaçıncı yazıldığı durur
  function gezKareleri(ekle, kok, tur) {
    const mk = {};
    const no = {};
    let son = [];
    gezAdimlari(kok, tur).forEach((a) => {
      a.cikti.forEach((n, i) => {
        no[n.id] = i + 1;
        mk[n.id] = 'done';
      });
      const yazdi = a.cikti.length > son.length;
      son = a.cikti;
      ekle(`${tag(a.d)}: ${a.soz}.`, a.satir, Object.assign({}, mk, yazdi ? {} : { [a.d.id]: 'cmp' }), {
        no: Object.assign({}, no),
        out: a.cikti.map((n) => n.t),
        outLabel: GEZ_AD[tur],
        ev: ['gez', a.d.t, a.soz, a.cikti.map((n) => n.t).join(' ')],
      });
    });
    ekle(`<b>${GEZ_AD[tur]} bitti.</b> Düğümlerin yanındaki sayı, kaçıncı sırada yazıldığını gösterir.`, [], mk, { no, out: son.map((n) => n.t), outLabel: GEZ_AD[tur] });
  }

  const IAA_KOD = Object.assign(
    {
      insert: ['if (t == NULL)', '    return new BinaryNode(x)', 'if (x < t->element)', '    t->left = insert(x, t->left)', 'else', '    t->right = insert(x, t->right)   // esit: saga', 'return t'],
      find: ['if (t == NULL)', '    return NULL                  // x yok', 'else if (x < t->element)', '    return find(x, t->left)', 'else if (t->element < x)', '    return find(x, t->right)', 'else', '    return t                     // bulundu'],
      findMin: ['if (t == NULL)', '    return NULL', 'if (t->left == NULL)', '    return t', 'return findMin(t->left)'],
      findMax: ['if (t == NULL)', '    return NULL', 'if (t->right == NULL)', '    return t', 'return findMax(t->right)'],
      remove: [
        'if (t == NULL)',
        '    return NULL                  // x yok',
        'if (x < t->element)',
        '    t->left = remove(x, t->left)',
        'else if (x > t->element)',
        '    t->right = remove(x, t->right)',
        'else if (t->left == NULL && t->right == NULL)',
        '    delete t                     // Durum 1',
        '    return NULL',
        'else if (t->left == NULL)        // Durum 2',
        '    c = t->right',
        '    delete t',
        '    return c',
        'else if (t->right == NULL)       // Durum 2',
        '    c = t->left',
        '    delete t',
        '    return c',
        'else                             // Durum 3',
        '    m = findMin(t->right)',
        '    t->element = m->element',
        '    t->right = remove(m->element, t->right)',
        'return t',
      ],
    },
    GEZ_KOD
  );

  // veri: "18,5,15"  |  "kur:15,6;ara:9,8;enk;enb;ekle:13;sil:5;silkok;once;ic;sonra"   (kur: adımları göstermeden hazırla)
  V.reg.iaa = (box, init) => {
    let root = null;
    let frames = [];
    let code = 'insert';
    let bakma = 0;
    const P = treeShell(box, {
      stats: [['n', 'Düğüm'], ['h', 'Yükseklik'], ['cmp', 'Karşılaştırma']],
      legend: [['cmp', 'Bakılan'], ['new', 'Yeni ya da yeri değişen'], ['min', 'Sağın en küçüğü'], ['del', 'Silinecek'], ['done', 'Bulundu ya da yazıldı']],
      code: IAA_KOD,
      codeTitles: Object.assign({ insert: 'insert(x, t)', find: 'find(x, t)', findMin: 'findMin(t)', findMax: 'findMax(t)', remove: 'remove(x, t)' }, GEZ_BASLIK),
    });
    const say = (n) => (n ? 1 + say(n.l) + say(n.r) : 0);
    const boy = (n) => (n ? 1 + Math.max(boy(n.l), boy(n.r)) : -1);
    const kare = (msg, line, mk, ek) => {
      ek = ek || {};
      frames.push(
        Object.assign({ scene: V.layoutBin([root], mk || {}, ek.no ? { badge: (n) => ek.no[n.id] || null } : {}), msg, line, code, out: [], outLabel: '', st: { n: say(root), h: root ? boy(root) : '-', cmp: bakma } }, ek)
      );
    };
    const isle = (yol, ek) => Object.assign(Object.fromEntries(yol.map((n) => ['e' + n.id, 'path'])), ek || {});
    const degistir = (par, eski, yeni) => {
      if (!par) root = yeni;
      else if (par.l === eski) par.l = yeni;
      else par.r = yeni;
    };
    const eki = (n, tur) => `${tag(n)}'${V.eks(n.t, tur)}`;
    // Kökten x'e doğru in. esitteDur: arama ve silmede eşit olunca durulur, eklemede sağa geçilir.
    function in_(x, esitteDur) {
      const yol = [];
      let d = root;
      bakma = 0;
      while (d) {
        bakma++;
        const k = C(x, d.v);
        if (k === 0 && esitteDur) return { d, yol };
        yol.push(d);
        const sol = k < 0;
        kare(`${tag(x)} ${sol ? '&lt;' : k ? '&gt;' : '='} ${tag(d)}: ${sol ? 'sola' : 'sağa'} in.`, sol ? [3, 4] : [5, 6], isle(yol, { [d.id]: 'cmp' }), { ev: ['bak', d.t, sol ? 'sol' : 'sag'] });
        d = sol ? d.l : d.r;
      }
      return { d: null, yol };
    }
    function ekle(x) {
      code = 'insert';
      const { yol } = in_(x, false);
      const n = { id: 'a' + ++nid, t: x.t, v: x, l: null, r: null };
      const par = yol[yol.length - 1];
      const sol = par && C(x, par.v) < 0;
      if (!par) root = n;
      else if (sol) par.l = n;
      else par.r = n;
      kare(par ? `Burası boş. ${tag(x)}, ${eki(par, 'in')} <b>${sol ? 'soluna' : 'sağına'}</b> yaprak olarak bağlandı.` : `Ağaç boştu, ${tag(x)} kök oldu.`, [1, 2], isle(yol, { [n.id]: 'new', ['e' + n.id]: 'path' }), { ev: ['ekle', yazim(root)] });
    }
    function ara(x) {
      code = 'find';
      const { d, yol } = in_(x, true);
      if (d) kare(`${tag(x)} = ${tag(d)}: <b>bulundu</b>, ${bakma} düğüme bakıldı.`, [7, 8], isle(yol.concat(d), { [d.id]: 'done' }), { ev: ['var', d.t] });
      else kare(`İnecek yer kalmadı (NULL): ${tag(x)} ağaçta <b>yok</b>.`, [1, 2], isle(yol), { ev: ['yok', x.t] });
    }
    function uc(yan) {
      code = yan === 'l' ? 'findMin' : 'findMax';
      bakma = 0;
      const ad = yan === 'l' ? 'solu' : 'sağı';
      if (!root) return kare('Ağaç boş.', [1, 2]);
      let d = root;
      const yol = [d];
      while (d[yan]) {
        kare(`${eki(d, 'in')} ${ad} var: ${yan === 'l' ? 'sola' : 'sağa'} in.`, 5, isle(yol, { [d.id]: 'cmp' }), { ev: ['git', d.t] });
        d = d[yan];
        yol.push(d);
      }
      kare(`${eki(d, 'in')} ${ad} NULL: <b>en ${yan === 'l' ? 'küçük' : 'büyük'} ${esc(d.t)}</b>.`, [3, 4], isle(yol, { [d.id]: 'done' }), { ev: ['uc', d.t] });
    }
    function sil(x) {
      code = 'remove';
      const { d, yol } = in_(x, true);
      if (!d) return kare(`İnecek yer kalmadı (NULL): ${tag(x)} ağaçta yok, silinecek bir şey yok.`, [1, 2], isle(yol), { ev: ['yok', x.t] });
      const par = yol[yol.length - 1] || null;
      const iz = yol.concat(d);
      if (d.l && d.r) {
        kare(`${tag(d)} bulundu, <b>iki çocuğu</b> var. Durum 3: sağ alt ağacın en küçüğü yerine geçecek.`, 18, isle(iz, { [d.id]: 'del' }), { ev: ['durum', 3] });
        const alt = [];
        let m = d.r;
        while (m.l) {
          alt.push(m);
          kare(`${eki(m, 'in')} solu var, daha küçüğü solda: sola in.`, 19, isle(iz.concat(alt), { [d.id]: 'del', [m.id]: 'cmp' }), { ev: ['git', m.t] });
          m = m.l;
        }
        kare(`${eki(m, 'in')} solu NULL: sağın en küçüğü <b>${esc(m.t)}</b>.`, 19, isle(iz.concat(alt, m), { [d.id]: 'del', [m.id]: 'min' }), { ev: ['uc', m.t] });
        const eskiAd = eki(d, 'in');
        d.t = m.t;
        d.v = m.v;
        kare(`${tag(m)}, silinen ${eskiAd} yerine yazıldı. Alttaki ${tag(m)} artık fazla.`, 20, { [d.id]: 'new', [m.id]: 'del' }, { ev: ['yaz', yazim(root)] });
        const mp = alt.length ? alt[alt.length - 1] : d;
        const c = m.r;
        degistir(mp, m, c);
        kare(c ? `Alttaki ${tag(m)} silindi. Tek çocuğu ${tag(c)}, ${eki(mp, 'e')} bağlandı (Durum 2).` : `Alttaki ${tag(m)} yapraktı, doğrudan silindi (Durum 1).`, 21, c ? { [c.id]: 'new', ['e' + c.id]: 'path' } : {}, { ev: ['sil', yazim(root)] });
        return;
      }
      const c = d.l || d.r;
      kare(
        c ? `${tag(d)} bulundu, <b>tek çocuğu</b> var: ${tag(c)}. Durum 2: çocuk ${par ? 'dedeye bağlanacak' : 'kök olacak'}.` : `${tag(d)} bulundu, <b>çocuğu yok</b>. Durum 1: doğrudan silinecek.`,
        !c ? 7 : d.l ? 14 : 10,
        isle(iz, Object.assign({ [d.id]: 'del' }, c ? { [c.id]: 'cmp' } : {})),
        { ev: ['durum', c ? 2 : 1] }
      );
      degistir(par, d, c);
      kare(
        c ? `${tag(d)} silindi. ${tag(c)} ${par ? `${eki(par, 'e')} bağlandı` : 'yeni kök oldu'}.` : `${tag(d)} silindi.${root ? '' : ' Ağaç boş kaldı.'}`,
        !c ? [8, 9] : d.l ? [15, 16, 17] : [11, 12, 13],
        c ? { [c.id]: 'new', ['e' + c.id]: 'path' } : {},
        { ev: ['sil', yazim(root)] }
      );
    }
    function gez(tur) {
      code = tur;
      bakma = 0;
      if (!root) return kare('Ağaç boş, yazılacak bir şey yok.', 1);
      gezKareleri(kare, root, tur);
    }
    const YAP = { ekle, ara, sil, enk: () => uc('l'), enb: () => uc('r'), silkok: () => (root ? sil(root.v) : kare('Ağaç boş.', [1, 2], {})), once: () => gez('once'), ic: () => gez('ic'), sonra: () => gez('sonra') };
    const KOD = { ekle: 'insert', ara: 'find', sil: 'remove', silkok: 'remove', enk: 'findMin', enb: 'findMax' };
    const calistir = (isler, oynat, giris) => {
      frames = [];
      bakma = 0;
      if (isler.length) code = KOD[isler[0][0]] || isler[0][0];
      if (giris) kare(giris, []);
      isler.forEach(([ad, x]) => YAP[ad](x));
      if (isler.some((i) => i[0] === 'ekle') && isler.length > 1 && isler[isler.length - 1][0] === 'ekle')
        kare(`Bitti. Yükseklik ${boy(root)}. İçkök okuyunca sıralı: ${gezAdimlari(root, 'ic').pop().cikti.map((n) => esc(n.t)).join(' ')}`, []);
      if (!frames.length) kare('Ağaç boş. Bir değer ekleyin.', []);
      P.load(frames, oynat);
    };
    const oku = (s) => V.parse(s, 24);
    const yeterli = (n) => {
      if (say(root) + n <= 40) return true;
      frames = [];
      kare('Ağaç doldu. Önce Boşalt düğmesine basın.', []);
      P.load(frames, false);
      return false;
    };
    const elle = (ad) => (v, inp) => {
      const L = oku(v);
      if (!L.length) {
        frames = [];
        kare('Önce kutuya bir sayı ya da kelime yazın.', []);
        return P.load(frames, false);
      }
      if (ad === 'ekle' && !yeterli(L.length)) return;
      calistir(L.map((x) => [ad, x]), true);
      if (ad !== 'ara') inp.value = '';
    };
    const basla = (veri, oynat) => {
      root = null;
      const isler = [];
      let hazir = false;
      String(veri || '').split(';').forEach((p) => {
        const i = p.indexOf(':');
        const ad = i < 0 ? (YAP[p.trim()] ? p.trim() : 'ekle') : p.slice(0, i).trim();
        const L = i < 0 ? (ad === 'ekle' ? oku(p) : [null]) : oku(p.slice(i + 1));
        if (ad === 'kur') {
          L.forEach(ekle);
          hazir = true;
        } else if (YAP[ad]) L.forEach((x) => isler.push([ad, x]));
      });
      const sinir = isler.findIndex((i) => i[0] !== 'ekle');
      const ilk = (sinir < 0 ? isler : isler.slice(0, sinir)).map((i) => esc(i[1].t));
      calistir(isler, oynat, hazir ? 'Ağaç hazır. Oynat ya da › ile ilerleyin.' : ilk.length ? `Ağaç boş. Sırayla eklenecek: ${ilk.join(', ')}` : '');
    };
    V.opsRow(P, 'Değer', 'ör. 42 ya da KAR', '', [['Ekle', elle('ekle')], ['Sil', elle('sil')], ['Ara', elle('ara')]]);
    V.btnRow(P, 'İşlem', [
      ['En küçük', () => calistir([['enk']], true), '', 'Hep sola in'],
      ['En büyük', () => calistir([['enb']], true), '', 'Hep sağa in'],
      ['Kökü sil', () => calistir([['silkok']], true), '', 'Sınavda en çok sorulan silme'],
    ]);
    V.btnRow(P, 'Gezme', [
      ['Öncekök', () => calistir([['once']], true), '', 'kök, sol, sağ'],
      ['İçkök', () => calistir([['ic']], true), '', 'sol, kök, sağ: sıralı çıkar'],
      ['Sonrakök', () => calistir([['sonra']], true), '', 'sol, sağ, kök'],
    ]);
    V.btnRow(P, 'Ağaç', [
      ['Baştan', () => basla(init, true), 'primary-soft', 'Bu örneği baştan oynat'],
      ['Rastgele 8', () => basla(V.rnd(8, 1, 99).join(','), true)],
      ['Sıralı 1–7', () => basla('1,2,3,4,5,6,7', true), '', 'Sıralı veri ip gibi ağaç verir'],
      ['Boşalt', () => basla('', false)],
    ]);
    basla(init, false);
  };

  // ============================================================ AVL ağacı
  // Kurallar ve adımlar tex/frag/uret_avl.py ile aynıdır (ikisi birlikte değişmeli). Kod satırları konu 7'deki kodların satırlarıdır.
  // Yükseklik düğüm sayısıdır: yaprak 1, boş 0. Düğümün yanındaki 3|1: solu 3, sağı 1.
  const AVL_KOD = Object.assign(
    {
      insert: IAA_KOD.insert.slice(0, 6).map((k) => k.replace('BinaryNode', 'AvlNode')).concat('return balance(t)'),
      find: IAA_KOD.find,
      findMin: IAA_KOD.findMin,
      remove: IAA_KOD.remove.slice(0, 21).concat('return balance(t)'),
      balance: [
        't->height = max(height(t->left), height(t->right)) + 1',
        'fark = height(t->left) - height(t->right)',
        'if (fark == 2)                   // sol uzun',
        '    if (height(t->left->left) > height(t->left->right))',
        '        t = rotateRight(t)               // sol-sol',
        '    else',
        '        t->left = rotateLeft(t->left)    // sol-sag',
        '        t = rotateRight(t)',
        'else if (fark == -2)             // sag uzun',
        '    if (height(t->right->right) > height(t->right->left))',
        '        t = rotateLeft(t)                // sag-sag',
        '    else',
        '        t->right = rotateRight(t->right) // sag-sol',
        '        t = rotateLeft(t)',
        'return t',
      ],
    },
    GEZ_KOD
  );

  // veri: "3,2,1"  |  "agac:9(5(3,-),12);ekle:8;sil:12;silkok;ara:5;once;ic;sonra"   (agac: hazır ağaç, "-" boş yer)
  V.reg.avl = (box, init) => {
    let root = null;
    let frames = [];
    let code = 'insert';
    let duzeltme = 0;
    let et = {};
    const P = treeShell(box, {
      stats: [['n', 'Düğüm'], ['h', 'Yükseklik'], ['d', 'Düzeltme']],
      legend: [['ax', 'X: bozulan'], ['ay', 'Y'], ['az', 'Z'], ['aA', 'A'], ['aB', 'B'], ['aB2', 'B₂'], ['aC', 'C'], ['cmp', 'Bakılan'], ['new', 'Yeni'], ['del', 'Silinecek']],
      code: AVL_KOD,
      codeTitles: Object.assign({ insert: 'insert(x, t)', find: 'find(x, t)', findMin: 'findMin(t)', remove: 'remove(x, t)', balance: 'balance(t)' }, GEZ_BASLIK),
    });
    const say = (n) => (n ? 1 + say(n.l) + say(n.r) : 0);
    const boy = (n) => (n ? 1 + Math.max(boy(n.l), boy(n.r)) : 0);
    const kare = (msg, line, mk, ek) => {
      ek = ek || {};
      const yan = ek.no || et;
      frames.push(Object.assign({ scene: V.layoutBin([root], mk || {}, { gap: 14, badge: (n) => yan[n.id] || null }), msg, line, code, out: [], outLabel: '', st: { n: say(root), h: boy(root), d: duzeltme } }, ek));
    };
    const isle = (yol, ek) => Object.assign(Object.fromEntries(yol.map((n) => ['e' + n.id, 'path'])), ek || {});
    const degistir = (par, eski, yeni) => {
      if (!par) root = yeni;
      else if (par.l === eski) par.l = yeni;
      else par.r = yeni;
    };
    const ses = (t) => (/[aeıioöuü\d]/i.test(t) || /[İ]/.test(t) ? t : t.slice(-1)); // KL gibi ünlüsüz kelimede son harfin adı okunur
    const eki = (n, tur) => `${tag(n)}'${V.eks(ses(n.t), tur)}`;
    const adi = (n, tur) => `${esc(n.t)}'${V.eks(ses(n.t), tur)}`;
    const yeni_ = (x) => ({ id: 'a' + ++nid, t: x.t, v: x, l: null, r: null });
    function in_(x, esitteDur) {
      const yol = [];
      let d = root;
      et = {};
      while (d) {
        const k = C(x, d.v);
        if (k === 0 && esitteDur) return { d, yol };
        yol.push(d);
        const sol = k < 0;
        kare(`${tag(x)} ${sol ? '&lt;' : k ? '&gt;' : '='} ${tag(d)}: ${sol ? 'sola' : 'sağa'} in.`, sol ? [3, 4] : [5, 6], isle(yol, { [d.id]: 'cmp' }), { ev: ['bak', d.t, sol ? 'sol' : 'sag'] });
        d = sol ? d.l : d.r;
      }
      return { d: null, yol };
    }

    // ---- denge: yol kökten değişen yere; aşağıdan yukarı bakılır
    const saga = (x) => {
      const y = x.l;
      x.l = y.r;
      y.r = x;
      return y;
    };
    const sola = (x) => {
      const y = x.r;
      x.r = y.l;
      y.l = x;
      return y;
    };
    function denetle(yol, taze) {
      code = 'balance';
      et = {};
      let bak = [];
      let ev = [];
      const topla = (son) => {
        const b = bak.map(([n, s, r]) => `${adi(n, 'de')} ${s}|${r}`).join(', ');
        if (son) ev.push(['tamam', yazim(root)]);
        if (!bak.length) {
          if (son) kare(root ? 'Üstünde düğüm yok, bakılacak yer kalmadı. Denge var.' : 'Ağaç boş kaldı.', 15, {}, { ev });
        } else
          kare(
            `Aşağıdan yukarı: ${b}. ${son ? '<b>Denge var.</b>' : ''}`,
            [1, 2],
            isle(bak.map((q) => q[0]), Object.assign(Object.fromEntries(bak.map((q) => [q[0].id, 'cmp'])), taze ? { [taze.id]: 'new' } : {})),
            { ev }
          );
        bak = [];
        ev = [];
      };
      for (let i = yol.length - 1; i >= 0; i--) {
        const X = yol[i];
        const s = boy(X.l);
        const r = boy(X.r);
        et[X.id] = s || r ? `${s}|${r}` : null;
        bak.push([X, s, r]);
        ev.push(['denge', X.t, s, r]);
        if (Math.abs(s - r) < 2) continue;
        topla(false);
        const L = s > r;
        const Y = L ? X.l : X.r;
        const ic = L ? Y.r : Y.l;
        const dis = L ? Y.l : Y.r;
        const esit = boy(ic) === boy(dis);
        const kisa = esit && boy(L ? ic.l : ic.r) < boy(dis) - 1; // çift dönüş dengeyi kuramaz
        const cift = boy(ic) > boy(dis) || (esit && !kisa);
        const tur = L ? (cift ? 'sol-sağ' : 'sol-sol') : cift ? 'sağ-sol' : 'sağ-sağ';
        const Z = cift ? ic : null;
        const renk = {};
        const boya = (n, c) => {
          if (!n) return;
          renk[n.id] = c;
          boya(n.l, c);
          boya(n.r, c);
        };
        boya(L ? Y.l : X.l, 'aA');
        boya(cift ? Z.l : ic, 'aB');
        if (cift) boya(Z.r, 'aB2');
        boya(L ? X.r : Y.r, 'aC');
        renk[X.id] = 'ax';
        renk[Y.id] = 'ay';
        if (Z) renk[Z.id] = 'az';
        const yon1 = L ? 'sola' : 'sağa';
        const yon2 = L ? 'sağa' : 'sola';
        const yol2 = isle([Y, cift ? ic : dis]);
        const neden = kisa
          ? `İki yan eşit uzun, ama çift dönüş burada dengeyi kurmaz: ${eki(X, 'den')} ${yon2} <b>tek dönüş</b>.`
          : esit
          ? `${eki(Y, 'in')} iki yanı eşit uzun. Hocanın kuralı: <b>çift dönüş</b>, önce ${eki(Y, 'den')} ${yon1}, sonra ${eki(X, 'den')} ${yon2}.`
          : `${eki(X, 'in')} ${L ? 'solunun' : 'sağının'} ${cift === L ? 'sağı' : 'solu'} uzun: <b>${tur}</b>. ${cift ? `Önce ${eki(Y, 'den')} ${yon1}, sonra ${eki(X, 'den')} ${yon2}.` : `${eki(X, 'den')} ${yon2} tek dönüş.`}`;
        kare(`${eki(X, 'de')} fark 2, denge bozuldu. ${neden}`, L ? [3, 4] : [9, 10], Object.assign({}, yol2, renk), { ev: ['sorun', X.t, tur, esit, kisa] });
        et = {};
        if (cift) {
          const B = L ? Z.l : Z.r;
          if (L) X.l = sola(Y);
          else X.r = saga(Y);
          kare(
            `<b>1. dönüş</b>, ${eki(Y, 'den')} ${yon1}: ${tag(Z)} yukarı çıktı, ${tag(Y)} indi.${B ? ` Ortadaki ${tag(B)}${B.l || B.r ? ' alt ağacı' : ''}, ${eki(Y, 'in')} ${L ? 'sağına' : 'soluna'} geçti.` : ''} İki dönüş bitmeden dengeye bakılmaz.`,
            L ? 7 : 13,
            Object.assign(isle([Z, Y]), renk),
            { ev: ['donus', Y.t, yon1, yazim(root)] }
          );
        }
        const T = cift ? Z : Y;
        const B = L ? T.r : T.l;
        const N = L ? saga(X) : sola(X);
        degistir(i ? yol[i - 1] : null, X, N);
        duzeltme++;
        [X, Y, Z].forEach((n) => {
          if (n && (n.l || n.r)) et[n.id] = `${boy(n.l)}|${boy(n.r)}`;
        });
        kare(
          `<b>${cift ? '2. dönüş' : 'Tek dönüş'}</b>, ${eki(X, 'den')} ${yon2}: ${tag(T)} yukarı çıktı, ${tag(X)} indi.${B ? ` Ortadaki ${tag(B)}${B.l || B.r ? ' alt ağacı' : ''}, ${eki(X, 'in')} ${L ? 'soluna' : 'sağına'} geçti.` : ''}`,
          cift ? (L ? 8 : 14) : L ? 5 : 11,
          Object.assign(isle([X, Y].filter((n) => n !== N)), renk),
          { ev: ['donus', X.t, yon2, yazim(root)] }
        );
        et = {};
        taze = null;
      }
      topla(true);
    }

    function ekle(x) {
      code = 'insert';
      const { yol } = in_(x, false);
      const n = yeni_(x);
      const par = yol[yol.length - 1];
      const sol = par && C(x, par.v) < 0;
      if (!par) root = n;
      else if (sol) par.l = n;
      else par.r = n;
      kare(par ? `Burası boş. ${tag(x)}, ${eki(par, 'in')} <b>${sol ? 'soluna' : 'sağına'}</b> yaprak olarak bağlandı.` : `Ağaç boştu, ${tag(x)} kök oldu.`, [1, 2], isle(yol, { [n.id]: 'new', ['e' + n.id]: 'path' }), { ev: ['ekle', yazim(root)] });
      denetle(yol, n);
    }
    function ara(x) {
      code = 'find';
      const { d, yol } = in_(x, true);
      if (d) kare(`${tag(x)} = ${tag(d)}: <b>bulundu</b>, ${yol.length + 1} düğüme bakıldı.`, [7, 8], isle(yol.concat(d), { [d.id]: 'done' }), { ev: ['var', d.t] });
      else kare(`İnecek yer kalmadı (NULL): ${tag(x)} ağaçta <b>yok</b>.`, [1, 2], isle(yol), { ev: ['yok', x.t] });
    }
    function sil(x) {
      code = 'remove';
      const { d, yol } = in_(x, true);
      if (!d) return kare(`İnecek yer kalmadı (NULL): ${tag(x)} ağaçta yok, silinecek bir şey yok.`, [1, 2], isle(yol), { ev: ['yok', x.t] });
      const par = yol[yol.length - 1] || null;
      const iz = yol.concat(d);
      if (d.l && d.r) {
        kare(`${tag(d)} bulundu, <b>iki çocuğu</b> var. Sağ alt ağacın en küçüğü yerine geçecek.`, 18, isle(iz, { [d.id]: 'del' }), { ev: ['durum', 3] });
        const alt = [];
        let m = d.r;
        while (m.l) {
          alt.push(m);
          kare(`${eki(m, 'in')} solu var, daha küçüğü solda: sola in.`, 19, isle(iz.concat(alt), { [d.id]: 'del', [m.id]: 'cmp' }), { ev: ['git', m.t] });
          m = m.l;
        }
        kare(`${eki(m, 'in')} solu NULL: sağın en küçüğü <b>${esc(m.t)}</b>.`, 19, isle(iz.concat(alt, m), { [d.id]: 'del', [m.id]: 'min' }), { ev: ['uc', m.t] });
        const eskiAd = eki(d, 'in');
        d.t = m.t;
        d.v = m.v;
        kare(`${tag(m)}, silinen ${eskiAd} yerine yazıldı. Alttaki ${tag(m)} artık fazla.`, 20, { [d.id]: 'new', [m.id]: 'del' }, { ev: ['yaz', yazim(root)] });
        const mp = alt.length ? alt[alt.length - 1] : d;
        const c = m.r;
        degistir(mp, m, c);
        kare(c ? `Alttaki ${tag(m)} silindi. Tek çocuğu ${tag(c)}, ${eki(mp, 'e')} bağlandı.` : `Alttaki ${tag(m)} yapraktı, doğrudan silindi.`, 21, c ? { [c.id]: 'new', ['e' + c.id]: 'path' } : {}, { ev: ['sil', yazim(root)] });
        return denetle(yol.concat(d, alt));
      }
      const c = d.l || d.r;
      kare(
        c ? `${tag(d)} bulundu, <b>tek çocuğu</b> var: ${tag(c)}. Çocuk ${par ? 'dedeye bağlanacak' : 'kök olacak'}.` : `${tag(d)} bulundu, <b>yaprak</b>. Doğrudan silinecek.`,
        !c ? 7 : d.l ? 14 : 10,
        isle(iz, Object.assign({ [d.id]: 'del' }, c ? { [c.id]: 'cmp' } : {})),
        { ev: ['durum', c ? 2 : 1] }
      );
      degistir(par, d, c);
      kare(
        c ? `${tag(d)} silindi. ${tag(c)} ${par ? `${eki(par, 'e')} bağlandı` : 'yeni kök oldu'}.` : `${tag(d)} silindi.`,
        !c ? [8, 9] : d.l ? [15, 16, 17] : [11, 12, 13],
        c ? { [c.id]: 'new', ['e' + c.id]: 'path' } : {},
        { ev: ['sil', yazim(root)] }
      );
      denetle(yol);
    }
    function gez(tur) {
      code = tur;
      et = {};
      if (!root) return kare('Ağaç boş, yazılacak bir şey yok.', 1);
      gezKareleri(kare, root, tur);
    }
    const YAP = { ekle, ara, sil, silkok: () => (root ? sil(root.v) : ((code = 'remove'), kare('Ağaç boş.', [1, 2]))), once: () => gez('once'), ic: () => gez('ic'), sonra: () => gez('sonra') };
    const KOD = { ekle: 'insert', ara: 'find', sil: 'remove', silkok: 'remove' };
    const calistir = (isler, oynat, giris, ev) => {
      frames = [];
      duzeltme = 0;
      et = {};
      if (isler.length) code = KOD[isler[0][0]] || isler[0][0];
      if (giris) kare(giris, [], {}, ev ? { ev } : {});
      isler.forEach(([ad, x]) => YAP[ad](x));
      if (isler.length > 1 && isler[isler.length - 1][0] === 'ekle') {
        et = {};
        kare(`Bitti. ${say(root)} düğüm, yükseklik ${boy(root)}. İçkök okuyunca sıralı: ${gezAdimlari(root, 'ic').pop().cikti.map((n) => esc(n.t)).join(' ')}`, []);
      }
      if (!frames.length) kare('Ağaç boş. Bir değer ekleyin.', []);
      P.load(frames, oynat);
    };
    const oku = (s) => V.parse(s, 24);
    // "9(5(3,-),12)" yazımından ağaç
    const agacOku = (s) => {
      let i = 0;
      const f = () => {
        let ad = '';
        while (i < s.length && !'(),'.includes(s[i])) ad += s[i++];
        const n = ad.trim() === '-' ? null : yeni_(V.item(ad));
        if (s[i] === '(') {
          i++;
          n.l = f();
          i++;
          n.r = f();
          i++;
        }
        return n;
      };
      return f();
    };
    const yeterli = (n) => {
      if (say(root) + n <= 40) return true;
      frames = [];
      kare('Ağaç doldu. Önce Boşalt düğmesine basın.', []);
      P.load(frames, false);
      return false;
    };
    const elle = (ad) => (v, inp) => {
      const L = oku(v);
      if (!L.length) {
        frames = [];
        kare('Önce kutuya bir sayı ya da kelime yazın.', []);
        return P.load(frames, false);
      }
      if (ad === 'ekle' && !yeterli(L.length)) return;
      calistir(L.map((x) => [ad, x]), true);
      if (ad !== 'ara') inp.value = '';
    };
    const basla = (veri, oynat) => {
      root = null;
      const isler = [];
      let hazir = false;
      String(veri || '').split(';').forEach((p) => {
        const i = p.indexOf(':');
        const ad = i < 0 ? (YAP[p.trim()] ? p.trim() : 'ekle') : p.slice(0, i).trim();
        if (ad === 'agac') {
          root = agacOku(p.slice(i + 1));
          hazir = true;
          return;
        }
        const L = i < 0 ? (ad === 'ekle' ? oku(p) : [null]) : oku(p.slice(i + 1));
        if (YAP[ad]) L.forEach((x) => isler.push([ad, x]));
      });
      const sinir = isler.findIndex((i) => i[0] !== 'ekle');
      const ilk = (sinir < 0 ? isler : isler.slice(0, sinir)).map((i) => esc(i[1].t));
      calistir(isler, oynat, hazir ? 'Ağaç hazır. Oynat ya da › ile ilerleyin.' : ilk.length ? `Ağaç boş. Sırayla eklenecek: ${ilk.join(', ')}` : '', hazir ? ['kur', yazim(root)] : null);
    };
    V.opsRow(P, 'Değer', 'ör. 42 ya da KAR', '', [['Ekle', elle('ekle')], ['Sil', elle('sil')], ['Ara', elle('ara')]]);
    V.btnRow(P, 'İşlem', [['Kökü sil', () => calistir([['silkok']], true), '', 'Sınavda en çok sorulan silme']]);
    V.btnRow(P, 'Gezme', [
      ['Öncekök', () => calistir([['once']], true), '', 'kök, sol, sağ'],
      ['İçkök', () => calistir([['ic']], true), '', 'sol, kök, sağ: sıralı çıkar'],
      ['Sonrakök', () => calistir([['sonra']], true), '', 'sol, sağ, kök'],
    ]);
    V.btnRow(P, 'Ağaç', [
      ['Baştan', () => basla(init, true), 'primary-soft', 'Bu örneği baştan oynat'],
      ['Rastgele 8', () => basla(V.rnd(8, 1, 99).join(','), true)],
      ['Sıralı 1–7', () => basla('1,2,3,4,5,6,7', true), '', 'Sıralı veri bile dengeli ağaç verir'],
      ['Boşalt', () => basla('', false)],
    ]);
    basla(init, false);
  };

  // ============================================================ ifade ağacı: sonekten ya da önekten kurma, sonra gezme
  // veri: "a b c * +"  |  "onek:+ a * b c"  |  sonuna ";once;ic;sonra" eklenebilir
  V.reg.gezme = (box, init) => {
    let frames = [];
    let roots = [];
    let code = 'sonek';
    let tamam = false;
    const P = treeShell(box, {
      stats: [['n', 'Yığındaki parça']],
      legend: [['new', 'Yeni düğüm'], ['cmp', 'Bakılan'], ['done', 'Yazıldı']],
      code: Object.assign(
        {
          sonek: ['S = bos yigin', 'for (her simge s, soldan saga)', '    if (s sayi ya da harf)', '        S.push(yaprak s)', '    else', '        sag = S.pop()', '        sol = S.pop()', '        S.push(dugum s, sol, sag)', 'return S.pop()                // kok'],
          onek: ['s = siradaki simge', 't = yeni dugum s', 'if (s bir islem)', '    t->left = agacKur()', '    t->right = agacKur()', 'return t'],
        },
        GEZ_KOD
      ),
      codeTitles: Object.assign({ sonek: 'Sonekten ağaç', onek: 'agacKur(): önekten ağaç' }, GEZ_BASLIK),
    });
    const kare = (msg, line, mk, ek) => {
      ek = ek || {};
      frames.push(Object.assign({ scene: V.layoutBin(roots, mk || {}, Object.assign({ gap: 18 }, ek.no ? { badge: (n) => ek.no[n.id] || null } : {})), msg, line, code, out: [], outLabel: '', st: { n: roots.length } }, ek));
    };
    const islem = (t) => /^[-+*/×]$/.test(t);
    const simgeler = (s) => String(s).trim().split(/\s+/).filter(Boolean).slice(0, 31).map((t) => (t === 'x' ? '×' : t));
    const dugum = (t, l, r) => ({ id: 'x' + ++nid, t, l: l || null, r: r || null });
    function sonek(S) {
      code = 'sonek';
      kare(`Sonek soldan sağa okunur: <code>${esc(S.join(' '))}</code>`, 1);
      for (const t of S) {
        if (!islem(t)) {
          const n = dugum(t);
          roots.push(n);
          kare(`${tag(n)}: yaprak yap, yığına koy.`, [3, 4], { [n.id]: 'new' }, { ev: ['kur', t, roots.map(yazim).join(' ')] });
          continue;
        }
        if (roots.length < 2) return kare(`<b>İfade hatalı:</b> ${esc(t)} için yığında iki parça yok.`, [6, 7]);
        const r = roots.pop();
        const l = roots.pop();
        const n = dugum(t, l, r);
        roots.push(n);
        kare(`${tag(n)} işlem: ilk çıkan ${tag(r)} <b>sağa</b>, ikinci çıkan ${tag(l)} <b>sola</b> bağlandı.`, [6, 7, 8], { [n.id]: 'new', ['e' + l.id]: 'path', ['e' + r.id]: 'path' }, { ev: ['kur', t, roots.map(yazim).join(' ')] });
      }
      tamam = roots.length === 1;
      kare(tamam ? 'Yığında tek parça kaldı, bu <b>ağacın kökü</b>. Şimdi gezme düğmelerini deneyin.' : `<b>İfade hatalı:</b> sonda yığında ${roots.length} parça kaldı, 1 olmalıydı.`, 9);
    }
    function onek(S) {
      code = 'onek';
      const acik = [];
      kare(`Önek soldan sağa okunur: <code>${esc(S.join(' '))}</code>. İlk simge köktür.`, 1);
      for (const t of S) {
        const n = dugum(t);
        const p = acik[acik.length - 1];
        if (roots.length && !p) return kare(`<b>İfade hatalı:</b> ağaç doldu ama sırada ${esc(t)} var.`, 1);
        const sol = p && !p.l;
        if (!p) roots.push(n);
        else if (sol) p.l = n;
        else {
          p.r = n;
          acik.pop();
        }
        if (islem(t)) acik.push(n);
        kare(p ? `${tag(n)}, boş yeri olan son işlemin (${tag(p)}) <b>${sol ? 'soluna' : 'sağına'}</b> kondu.` : `${tag(n)} kök oldu.`, p ? [1, 2, sol ? 4 : 5] : [1, 2], { [n.id]: 'new', ['e' + n.id]: 'path' }, { ev: ['kur', t, yazim(roots[0])] });
      }
      tamam = !acik.length;
      kare(tamam ? 'Boş yer kalmadı, ağaç tamam. Öncekök gezin: verilen ifade çıkmalı.' : `<b>İfade hatalı:</b> ${tag(acik[acik.length - 1])} işleminin çocuğu eksik kaldı.`, 6);
    }
    const kur = (s, tur, oynat, sonra) => {
      frames = [];
      roots = [];
      tamam = false;
      const S = simgeler(s);
      if (S.length) (tur === 'onek' ? onek : sonek)(S);
      else kare('Önce kutuya bir ifade yazın, simgeleri boşlukla ayırın.', []);
      if (tamam) (sonra || []).forEach((g) => ((code = g), gezKareleri(kare, roots[0], g)));
      P.load(frames, oynat && S.length > 0);
    };
    const gez = (tur) => {
      frames = [];
      if (tamam) {
        code = tur;
        gezKareleri(kare, roots[0], tur);
      } else kare('Önce hatasız bir ifadeden ağaç kurun.', []);
      P.load(frames, tamam);
    };
    const [ifade, ...ek] = String(init || 'a b c * + d e * f + g * +').split(';');
    const onekMi = /^onek:/.test(ifade);
    const ham = ifade.replace(/^onek:/, '');
    V.opsRow(P, 'İfade', 'ör. a b c * +', 'Boşlukla ayırın, x çarpmadır', [
      ['Sonekten kur', (v) => kur(v, 'sonek', true)],
      ['Önekten kur', (v) => kur(v, 'onek', true)],
    ], ham);
    V.btnRow(P, 'Gezme', [
      ['Öncekök', () => gez('once'), '', 'kök, sol, sağ: önek çıkar'],
      ['İçkök', () => gez('ic'), '', 'sol, kök, sağ: içek çıkar'],
      ['Sonrakök', () => gez('sonra'), '', 'sol, sağ, kök: sonek çıkar'],
    ]);
    kur(ham, onekMi ? 'onek' : 'sonek', false, ek);
  };

  // ============================================================ B+ ağacı
  // Kurallar ve sonuçlar tex/frag/uret_bplus.py ile aynıdır (ikisi birlikte değişmeli).
  // veri: "F,G,A"  |  "silme"  |  "M,L;agac:K1 K2(a b/c d/e f);ekle:x,y;sil:x;ara:x"   (?A: içi verilmemiş alt ağaç)
  V.reg.bplus = (box, init) => {
    let M = 4,
      L = 4;
    let root = null;
    let frames = [];
    let code = 'ekle';
    let gecmis = []; // boş ağaçtan beri yapılan işlemler: M ya da L değişince yeniden oynatılır
    let hazir = false; // ağaç hazır mı verildi?
    const LF = (keys) => ({ id: 'b' + ++nid, leaf: true, keys });
    const IN = (keys, kids) => ({ id: 'b' + ++nid, leaf: false, keys, kids });
    const kopya = (it) => ({ id: 'k' + ++nid, t: it.t, n: it.n });
    const enAz = (n) => Math.ceil((n.leaf ? L : M) / 2) - 1;
    const P = treeShell(box, {
      stats: [['m', 'M'], ['l', 'L'], ['h', 'Yükseklik'], ['n', 'Veri']],
      legend: [['cmp', 'İzlenen yol, bakılan kardeş'], ['new', 'Eklenen ya da değişen'], ['del', 'Taşan, eksik kalan'], ['done', 'Bulundu']],
      code: {
        ekle: [
          'if (kok == NULL)',
          '    kok = tek yaprak [x]',
          '    return',
          "d = x'in gidecegi yaprak",
          "x'i d'ye sirali yerine koy",
          'if (d.veriSayisi <= L-1)',
          '    return                    // Durum 1',
          "d'yi bol: sol = ilk floor(L/2) veri, sag = kalan veriler",
          "y = sag'in ilk verisi         // KOPYALANIR",
          'while (d kok degil)',
          "    d = d'nin ailesi",
          "    y'yi ve sag'i d'ye sirali yerine yaz",
          '    if (d.anahtarSayisi <= M-1)',
          '        return                // Durum 2',
          "    d'yi bol: sol = ilk ceil(M/2)-1 anahtar, sag = son floor(M/2)",
          '    y = ortada kalan anahtar  // TASINIR',
          'kok = [y], cocuklari sol ve sag',
        ],
        sil: [
          "d = x'in yapragi",
          "if (x, d'de yok)",
          '    return "x agacta yok"',
          "x'i d'den sil",
          'ustte x anahtari varsa yerine saginin yeni en kucugunu yaz',
          'while (d kok degil && d en azin altinda)',
          "    k = d'nin sag kardesi     // d en sagdaysa sol kardesi",
          "    if (k'de en azdan fazla var)",
          "        d'ye en az kadar ver, kalani k'de birak",
          '        aradaki anahtari yenile',
          '        return                // birlestir-bol',
          "    d ile k'yi birlestir, aradaki anahtari aileden kaldir",
          "    d = d'nin ailesi",
          'if (kok ic dugum && kokte anahtar yok)',
          '    kok = kokun tek cocugu',
        ],
        ara: [
          'd = kok',
          'while (d yaprak degil)',
          '    i = 1',
          '    while (i <= d.anahtarSayisi && x >= d.anahtar[i])',
          '        i = i + 1',
          '    d = d.cocuk[i]',
          'for (j = 1; j <= d.veriSayisi; j++)',
          '    if (d.veri[j] == x)',
          '        return "bulundu"',
          'return "yok"',
        ],
      },
      codeTitles: { ekle: 'BArtiEkle(x)', sil: 'BArtiSil(x)', ara: 'BArtiAra(x)' },
    });

    // ---- ağaç yardımcıları
    const depth = (n) => (n.kapali ? -1 : n.leaf ? 0 : (([h]) => (h < 0 ? -1 : h + 1))([Math.max(...n.kids.map(depth))]));
    const veriler = (n) => (n.kapali ? [] : n.leaf ? n.keys : [].concat(...n.kids.map(veriler)));
    const yazi = (n) => (n.kapali ? '?' + n.ad : n.keys.map((k) => k.t).join(' ') + (n.leaf ? '' : '(' + n.kids.map(yazi).join(',') + ')'));
    const oku = (s) => {
      s = s.trim();
      if (s[0] === '?') return Object.assign(LF([]), { kapali: true, ad: s.slice(1) });
      const i = s.indexOf('(');
      const deger = (t) => t.trim().split(/\s+/).filter(Boolean).map(V.item);
      if (i < 0) return LF(deger(s));
      const parca = [];
      let der = 0,
        bas = i + 1;
      for (let j = i + 1; j < s.length; j++) {
        if ((s[j] === '/' && der === 0) || (s[j] === ')' && der === 0)) {
          parca.push(s.slice(bas, j));
          bas = j + 1;
          if (s[j] === ')') break;
        } else if (s[j] === '(') der++;
        else if (s[j] === ')') der--;
      }
      return IN(deger(s.slice(0, i)), parca.map(oku));
    };

    // ---- çizim: iç düğüm yatay, yaprak dikey (slayttaki gibi); telefonda okunaklı kalması için
    const gen = (t) => Math.max(32, String(t).length * 9.6 + 14);
    function scene(mk, cellMk) {
      mk = mk || {};
      cellMk = cellMk || {};
      const nodes = [];
      const edges = [];
      let x = 0;
      let odak = null;
      const cel = (n) => (n.keys.length ? n.keys.map((k) => ({ t: k.t, cls: cellMk[k.id] || '' })) : [{ t: '∅', cls: '' }]);
      const place = (n, lv) => {
        let cx;
        const y = lv * 80;
        if (n.kapali) {
          cx = x + 22;
          x += 54;
          nodes.push({ id: n.id, x: cx, y, w: 44, cells: [], tri: n.ad, cls: mk[n.id] || '' });
        } else if (n.leaf) {
          const cw = Math.max(...cel(n).map((c) => gen(c.t)));
          cx = x + cw / 2;
          x += cw + 10;
          nodes.push({ id: n.id, x: cx, y, w: cw, cw, vert: true, h: cel(n).length * 26 + 8, cells: cel(n), cls: (mk[n.id] || '') + ' leaf' });
        } else {
          const x0 = x;
          const cw = Math.max(34, ...n.keys.map((k) => gen(k.t)));
          const cnt = Math.max(1, n.keys.length);
          const w = cnt * cw;
          const cs = n.kids.map((k) => place(k, lv + 1));
          if (x - x0 < w + 10) x = x0 + w + 10;
          cx = Math.max((cs[0] + cs[cs.length - 1]) / 2, x0 + w / 2);
          n.kids.forEach((k, i) => edges.push({ a: n.id, b: k.id, dx: n.keys.length ? -w / 2 + i * cw : 0, fromBottom: 17, cls: mk['e' + k.id] || '' }));
          nodes.push({ id: n.id, x: cx, y, w, cw, cells: cel(n), cls: (mk[n.id] || '') + ' inner' });
        }
        if (/del|new|done/.test(mk[n.id] || '') || (odak == null && mk[n.id])) odak = cx;
        return cx;
      };
      place(root, 0);
      return { nodes, edges, minW: 240, minSc: 0.82, focus: odak };
    }
    const snap = (msg, line, mk, cellMk, tur) =>
      frames.push({ scene: scene(mk, cellMk), msg, line, code, tur, agac: yazi(root), st: { m: M, l: L, h: Math.max(0, depth(root)), n: veriler(root).length } });
    const pathMk = (path, extra) => {
      const mk = {};
      path.forEach((n) => {
        mk[n.id] = 'cmp';
        mk['e' + n.id] = 'path';
      });
      return Object.assign(mk, extra || {});
    };
    const liste = (a) => '[' + a.map((k) => esc(k.t)).join(', ') + ']';

    // ---- iniş
    function descend(x, line) {
      const path = [];
      let d = root;
      while (!d.leaf) {
        path.push(d);
        let i = 0;
        while (i < d.keys.length && C(x, d.keys[i]) >= 0) i++;
        const neden = [];
        if (i > 0) neden.push(`${esc(x.t)} ${C(x, d.keys[i - 1]) === 0 ? '=' : '>'} ${esc(d.keys[i - 1].t)}`);
        if (i < d.keys.length) neden.push(`${esc(x.t)} &lt; ${esc(d.keys[i].t)}`);
        snap(`${path.length === 1 ? 'Kök' : 'İç düğüm'} ${liste(d.keys)}: ${neden.join(', ')}. ${i + 1}. çocuğa in.${i > 0 && C(x, d.keys[i - 1]) === 0 ? ' Eşit olan sağa gider.' : ''}`, line, pathMk(path));
        d = d.kids[i];
      }
      path.push(d);
      return path;
    }
    const has = (leaf, x) => leaf.keys.findIndex((k) => C(k, x) === 0);
    const kapaliMi = (d, path) => {
      if (!d.kapali) return false;
      snap(`${esc(d.ad)} alt ağacının içi soruda verilmemiş, burada işlem yapılamaz.`, [], pathMk(path));
      return true;
    };

    // ---- ekleme
    function insert(x) {
      code = 'ekle';
      if (root.leaf && !root.kapali && !root.keys.length) {
        root.keys.push(x);
        snap(`Ağaç boş. ${tag(x)} tek başına bir yaprak olur, o yaprak köktür.`, [1, 2, 3], { [root.id]: 'new' }, { [x.id]: 'new' }, 'ekle');
        return;
      }
      const path = descend(x, 4);
      let d = path.pop();
      if (kapaliMi(d, path.concat(d))) return;
      const dup = has(d, x) >= 0;
      let i = 0;
      while (i < d.keys.length && C(d.keys[i], x) <= 0) i++;
      d.keys.splice(i, 0, x);
      const ek = dup ? ` ${esc(x.t)} zaten vardı, eşit olan sağa yazıldı.` : '';
      if (d.keys.length <= L - 1) {
        snap(`<b>Durum 1.</b> ${tag(x)} yaprağa sıralı yerine kondu: ${d.keys.length} veri, en çok ${L - 1}. Yer vardı, bitti.${ek}`, [5, 6, 7], { [d.id]: 'new' }, { [x.id]: 'new' }, 'ekle');
        return;
      }
      snap(`${tag(x)} gelince yaprakta ${d.keys.length} veri oldu, en çok L−1 = ${L - 1} olabilir. <b>Taştı, yaprak bölünecek.</b>${ek}`, [5, 6], { [d.id]: 'del' }, { [x.id]: 'new' }, 'tasma');
      let sag = LF(d.keys.splice(Math.floor(L / 2)));
      let y = kopya(sag.keys[0]);
      let msg = `Yaprak bölündü: sola ⌊${L}/2⌋ = ${d.keys.length} ${liste(d.keys)}, sağa ${sag.keys.length} ${liste(sag.keys)}. Sağın en küçüğü ${tag(y)} yukarı <b>kopyalandı</b>, yaprakta da duruyor.`;
      let satir = [8, 9];
      while (path.length) {
        const sol = d;
        d = path.pop();
        const j = d.kids.indexOf(sol);
        d.keys.splice(j, 0, y);
        d.kids.splice(j + 1, 0, sag);
        const dolu = d.keys.length > M - 1;
        const mk = { [sol.id]: 'new', [sag.id]: 'new' };
        if (dolu) mk[d.id] = 'del';
        snap(msg + (dolu ? ` Üstte ${d.keys.length} anahtar oldu, en çok M−1 = ${M - 1} olabilir. <b>İç düğüm de taştı.</b>` : ' Üstte yer vardı, bitti.'), satir.concat(dolu ? [12, 13] : [12, 13, 14]), mk, { [y.id]: 'new' }, 'bol');
        if (!dolu) return;
        const k = Math.ceil(M / 2) - 1;
        const sk = d.keys.splice(k);
        y = sk.shift();
        sag = IN(sk, d.kids.splice(k + 1));
        msg = `İç düğüm bölündü: sola ⌈${M}/2⌉−1 = ${k} anahtar ${liste(d.keys)}, sağa ${sk.length} ${liste(sk)}. Ortadaki ${tag(y)} yukarı <b>taşındı</b>, aşağıda kalmadı.`;
        satir = [15, 16];
      }
      root = IN([y], [d, sag]);
      snap(msg + ` Bölünen düğüm kök olduğu için [${esc(y.t)}] <b>yeni kök</b> oldu, yükseklik 1 arttı.`, satir.concat(17), { [d.id]: 'new', [sag.id]: 'new', [root.id]: 'new' }, { [y.id]: 'new' }, 'bol');
    }

    // ---- arama
    function search(x) {
      code = 'ara';
      if (root.leaf && !root.kapali && !root.keys.length) return snap('Ağaç boş, aranacak bir şey yok.', [1, 10], {});
      const path = descend(x, [2, 3, 4, 5, 6]);
      const d = path[path.length - 1];
      if (kapaliMi(d, path)) return;
      const i = has(d, x);
      if (i >= 0) snap(`Yaprakta sırayla bakıldı: ${tag(x)} <b>bulundu</b>. ${path.length} düğüm gezildi.`, [7, 8, 9], pathMk(path, { [d.id]: 'done' }), { [d.keys[i].id]: 'done' }, 'ara');
      else {
        const ust = path.some((n) => !n.leaf && has(n, x) >= 0);
        snap(`Yaprak ${liste(d.keys)} içinde ${tag(x)} <b>yok</b>, ağaçta da yok.${ust ? ' Yukarıda anahtar olarak durması var olduğu anlamına gelmez.' : ' Başka yaprağa bakılmaz.'}`, [7, 10], pathMk(path, { [d.id]: 'del' }), {}, 'ara');
      }
    }

    // ---- silme
    const enKucuk = (n) => (n.leaf ? (n.kapali ? null : n.keys[0]) : enKucuk(n.kids[0]));
    function yenile(path, x) {
      const deg = [];
      path.forEach((n) =>
        n.keys.forEach((a, i) => {
          if (C(a, x) !== 0) return;
          const m = enKucuk(n.kids[i + 1]);
          if (m && C(m, x) !== 0) deg.push((n.keys[i] = kopya(m)));
        })
      );
      return deg;
    }
    function remove(x) {
      code = 'sil';
      const path = descend(x, 1);
      let d = path.pop();
      if (kapaliMi(d, path.concat(d))) return;
      const i = has(d, x);
      if (i < 0) {
        snap(`${tag(x)} yaprakta yok, silinecek bir şey yok.`, [2, 3], pathMk(path.concat(d)));
        return;
      }
      snap(`${tag(x)} yaprakta bulundu.`, [1, 2], pathMk(path.concat(d)), { [d.keys[i].id]: 'del' });
      const ustte = path.some((n) => has(n, x) >= 0);
      d.keys.splice(i, 1);
      let deg = d.keys.length ? yenile(path, x) : [];
      const renk = (a) => Object.fromEntries(a.map((k) => [k.id, 'new']));
      const eksik = d !== root && d.keys.length < enAz(d);
      const anahtar = (a) => (a.length ? ` Üstte anahtar olan ${esc(x.t)} yerine <b>${esc(a[0].t)}</b> yazıldı.` : '');
      snap(
        `${tag(x)} silindi, yaprakta ${d.keys.length} veri kaldı.${anahtar(deg)} ` +
          (d === root ? 'Kök için alt sınır yok, bitti.' : eksik ? `En az ⌈${L}/2⌉−1 = ${enAz(d)} olmalıydı, <b>eksik.</b>` : `En az ${enAz(d)} yeterli. <b>Direkt silme</b>, bitti.`),
        [4, 5, 6],
        { [d.id]: eksik ? 'del' : 'new' },
        renk(deg),
        'silindi'
      );
      while (path.length && d.keys.length < enAz(d)) {
        const aile = path.pop();
        const az = enAz(d);
        const yer = aile.kids.indexOf(d);
        const sagla = yer + 1 < aile.kids.length;
        const k = aile.kids[sagla ? yer + 1 : yer - 1];
        const j = sagla ? yer : yer - 1;
        const ad = d.leaf ? 'yaprak' : 'iç düğüm';
        const yon = sagla ? 'sağ' : 'sol';
        if (k.kapali) {
          snap(`${esc(k.ad)} kardeşinin içi soruda verilmemiş, buradan ileri gidilemez.`, 7, { [d.id]: 'del', [k.id]: 'cmp' });
          return;
        }
        const fazla = k.keys.length > az;
        snap(
          `Eksik ${ad} ${sagla ? '<b>sağ</b> kardeşine' : 'ailesinin en sağında, bu yüzden <b>sol</b> kardeşine'} bakar: ${liste(k.keys)}. En az ${az} ${d.leaf ? 'veri' : 'anahtar'} gerekli, ` +
            (fazla ? `kardeşte ${k.keys.length} var. <b>Fazlası var.</b>` : `kardeşte tam ${k.keys.length} var. <b>Verecek fazlası yok.</b>`),
          [7, 8],
          { [d.id]: 'del', [k.id]: 'cmp' }
        );
        const [sol, sag] = sagla ? [d, k] : [k, d];
        const ara = aile.keys[j];
        let mk, msg, satir, bitti = false, tur, yeni = [];
        if (fazla) {
          if (d.leaf) {
            const hepsi = sol.keys.concat(sag.keys);
            const b = sagla ? az : hepsi.length - az;
            sol.keys = hepsi.slice(0, b);
            sag.keys = hepsi.slice(b);
            aile.keys[j] = kopya(sag.keys[0]);
            msg = `<b>Birleştir-böl:</b> ${liste(hepsi)} yeniden bölündü. Eksik olana tam en az sayı kadar, ${az} veri verildi. Aradaki anahtar ${esc(ara.t)} yerine sağın en küçüğü <b>${esc(aile.keys[j].t)}</b>. Bitti.`;
          } else {
            const hepsi = sol.keys.concat([ara], sag.keys);
            const cocuk = sol.kids.concat(sag.kids);
            const b = sagla ? az : hepsi.length - 1 - az;
            sol.keys = hepsi.slice(0, b);
            aile.keys[j] = hepsi[b];
            sag.keys = hepsi.slice(b + 1);
            sol.kids = cocuk.slice(0, b + 1);
            sag.kids = cocuk.slice(b + 1);
            msg = `${yon === 'sağ' ? 'Sağ' : 'Sol'} aileden <b>bir çocuk alındı.</b> Üstteki ${tag(ara)} aşağı indi, ${tag(aile.keys[j])} yukarı çıktı. Bitti.`;
          }
          yeni = [aile.keys[j]];
          mk = { [sol.id]: 'new', [sag.id]: 'new' };
          satir = [9, 10, 11];
          tur = 'bol';
          bitti = true;
        } else {
          if (d.leaf) {
            sol.keys = sol.keys.concat(sag.keys);
            msg = `<b>Yapraklar birleşti:</b> ${liste(sol.keys)}. Aradaki ${tag(ara)} anahtarı silindi, artık ayıracak bir şey yok.`;
          } else {
            sol.keys = sol.keys.concat([ara], sag.keys);
            sol.kids = sol.kids.concat(sag.kids);
            msg = `<b>Aileler birleşti:</b> aradaki ${tag(ara)} aşağı indi, düğüm ${liste(sol.keys)} oldu.`;
          }
          aile.keys.splice(j, 1);
          aile.kids.splice(aile.kids.indexOf(sag), 1);
          mk = { [sol.id]: 'new' };
          satir = [12, 13];
          tur = 'birles';
        }
        if (d.leaf && ustte) {
          deg = yenile(path.concat(aile), x);
          yeni = yeni.concat(deg);
          msg += anahtar(deg);
        }
        if (!bitti && aile === root && !aile.keys.length) {
          root = sol;
          msg += ' Kökte anahtar kalmadı. Tek çocuğu <b>yeni kök</b> oldu, yükseklik 1 azaldı.';
          satir = satir.concat([14, 15]);
          bitti = true;
        } else if (!bitti) {
          const e2 = aile !== root && aile.keys.length < enAz(aile);
          if (e2) mk[aile.id] = 'del';
          msg += e2 ? ` Üstteki ailede ${aile.keys.length} anahtar kaldı, en az ⌈${M}/2⌉−1 = ${enAz(aile)} olmalıydı. <b>Aile de eksik.</b>` : aile === root ? ' Kök tek anahtarla kalabilir, bitti.' : ` Üstteki ailede ${aile.keys.length} anahtar var, yeterli. Bitti.`;
        }
        snap(msg, satir, mk, renk(yeni), tur);
        if (bitti) return;
        d = aile;
      }
    }

    // ---- işlemleri çalıştır
    const sinir = () => `İç düğümde en az ${Math.ceil(M / 2) - 1}, en çok ${M - 1} anahtar. Yaprakta en az ${Math.ceil(L / 2) - 1}, en çok ${L - 1} veri.`;
    const run = (ops, autoplay, giris) => {
      frames = [];
      if (giris || !ops.length) snap(giris || `Boş ağaç, M = ${M}, L = ${L}. ${sinir()}`, []);
      ops.forEach(([op, x]) => {
        const it = V.item(x);
        if (op === 'ekle') insert(it);
        else if (op === 'sil') remove(it);
        else search(it);
        if (op !== 'ara') gecmis.push([op, x]);
      });
      P.load(frames, autoplay);
    };
    const bosalt = () => {
      root = LF([]);
      gecmis = [];
      hazir = false;
    };
    const vals = (s) => V.parse(s, 30).map((x) => x.t);

    const isle = (op) => (v, inp) => {
      const a = vals(v);
      if (!a.length) return P.say('Önce bir değer yazın.');
      run(a.map((x) => [op, x]), true);
      if (op !== 'ara') inp.value = '';
    };
    V.opsRow(P, 'Değer', 'ör. K  ya da  K, L, M', '', [['Ekle', isle('ekle')], ['Sil', isle('sil')], ['Ara', isle('ara')]]);

    // M ve L seçimi: aynı işlemler yeni sınırlarla baştan oynatılır
    const row = V.el('div', 'viz-row');
    const secim = {};
    ['M', 'L'].forEach((ad) => {
      const lb = V.el('label', 'viz-lbl bp-sec', ad + ' ');
      const s = V.el('select', 'viz-in');
      s.setAttribute('aria-label', ad === 'M' ? 'M: iç düğümün en çok çocuk sayısı' : 'L: yaprak parametresi');
      for (let i = 3; i <= 8; i++) s.append(new Option(String(i), i));
      s.onchange = () => {
        M = +secim.M.value;
        L = +secim.L.value;
        const eski = hazir ? veriler(root).map((k) => ['ekle', k.t]) : gecmis;
        const not = hazir ? 'Hazır ağaç öteki sınırlarla kurulmuştu. İçindeki veriler boş ağaca baştan ekleniyor.' : 'Aynı işlemler yeni sınırlarla baştan oynatılıyor.';
        bosalt();
        goster();
        run(eski, false, eski.length ? `M = ${M}, L = ${L}. ${sinir()} ${not}` : '');
      };
      secim[ad] = s;
      lb.append(s);
      row.append(lb);
    });
    const ipucu = V.el('span', 'viz-hint');
    row.append(ipucu);
    P.ops.append(row);
    const goster = () => {
      secim.M.value = M;
      secim.L.value = L;
      ipucu.textContent = sinir();
    };

    const yukle = (veri, autoplay) => {
      const p = String(veri).split(';').map((s) => s.trim()).filter(Boolean);
      const ops = [];
      bosalt();
      if (/^\d+\s*,\s*\d+$/.test(p[0] || '') && p.length > 1) [M, L] = p.shift().split(',').map(Number);
      else [M, L] = [4, 4];
      p.forEach((s) => {
        const m = s.match(/^(agac|ekle|sil|ara):(.*)$/);
        if (!m) vals(s).forEach((x) => ops.push(['ekle', x]));
        else if (m[1] === 'agac') {
          root = oku(m[2]);
          hazir = true;
        } else vals(m[2]).forEach((x) => ops.push([m[1], x]));
      });
      goster();
      run(ops, autoplay, `${hazir ? 'Başlangıç ağacı' : 'Boş ağaç'}, M = ${M}, L = ${L}. ${sinir()}`);
    };
    // slayt 9 sayfa 23 ve slayt 10 sayfa 5
    const EKLEME = '4,4;ekle:F,G,A,Q,K,L,M,G,K,X';
    const SILME = '5,5;agac:7 15(3 5(1 2/3 4/5 6)/9 12(7 8/9 10 11/12 13 14)/18 20 22(15 16 17/18 19/20 21/22 23));sil:15,9,10,12,5';
    V.btnRow(P, 'Hazır', [
      ['Ekleme örneği', () => yukle(EKLEME, true), 'primary-soft', 'F, G, A, Q, K, L, M, G, K, X (M = L = 4, slayt 9)'],
      ['Silme örneği', () => yukle(SILME, true), 'primary-soft', '15, 9, 10, 12, 5 sil (M = L = 5, slayt 10)'],
      [
        'Boşalt',
        () => {
          bosalt();
          run([], false);
        },
      ],
    ]);
    init = String(init).trim();
    yukle(init === 'silme' ? SILME : init, false);
    // karşılaştırma betiği için: metni yükle, her karenin türünü ve ağacını ver
    box.bzBplus = (veri) => {
      yukle(veri, false);
      return frames.map((f) => ({ tur: f.tur, agac: f.agac, h: f.st.h }));
    };
  };
})();
