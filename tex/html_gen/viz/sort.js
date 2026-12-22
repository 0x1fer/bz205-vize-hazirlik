/* Sıralama algoritmaları: araya sokma, seçmeli, kabarcık, birleşmeli, kümeleme, hızlı, radiks.
   Kodlar konu anlatımındaki kodlarla satır satır aynıdır. "İşlem (T)" sayacı hocanın sayma kuralıyla ilerler:
   her ifade 1, for başlığı 1 + kontroller + artırmalar, iki kriterli && koşulu 2.
   Adımlar ve T değerleri tex/frag/uret_siralama.py ile aynıdır; biri değişirse öteki de değişmeli.
   Karşılaştırma: .oturum-zinciri/karsilastir_siralama.mjs
   Veri biçimi: "7,3,5"  |  hızlı sıralamada "7,3,5;pivot:bas" (son, bas, orta). */
(function () {
  'use strict';
  const V = window.BZV;
  const { esc, tag } = V;
  const C = (a, b) => V.cmp(a, b);
  const range = (a, b) => Array.from({ length: Math.max(0, b - a + 1) }, (_, i) => a + i);
  const DERS = '7,3,5,8,2,9,4,15,6';

  function Rec(items) {
    this.a = items.slice();
    this.f = [];
    this.st = {};
  }
  Rec.prototype.snap = function (msg, line, o) {
    this.f.push(Object.assign({ a: this.a.slice(), msg, line, st: Object.assign({}, this.st) }, o || {}));
  };

  const LEG = {
    cmp: ['cmp', 'Karşılaştırılan'],
    swap: ['swap', 'Yer değiştiren'],
    done: ['done', 'Yerine oturdu'],
    part: ['part', 'Sıralı kısım'],
    held: ['held', 'Eldeki eleman (ekle)'],
    min: ['min', 'En küçük (enkucuk)'],
    pivot: ['key', 'Pivot'],
  };
  const ST_T = ['T', 'İşlem (T)', 'Hocanın sayma kuralıyla yapılan temel işlem sayısı; sonda T(n) formülüyle aynı çıkar'];

  // ------------------------------------------------------------ ortak sıralama bileşeni
  function sortWidget(box, init, spec) {
    const ctx = {};
    const [veri, ...ek] = String(init || DERS).split(';');
    ek.forEach((x) => (ctx[x.split(':')[0].trim()] = (x.split(':')[1] || '').trim()));
    let base = V.parse(veri, 16);
    let cur = base;
    const views = spec.custom ? null : [['bars', 'Çubuk'], ['array', 'Dizi']];
    const fresh = (list) => list.map((x) => V.item(x.t));
    const P = new V.Player(box, {
      stats: spec.stats,
      legend: spec.legend,
      code: Array.isArray(spec.code) ? { main: spec.code } : spec.code,
      codeTitles: Array.isArray(spec.code) ? { main: spec.title || '' } : spec.title,
      views,
      stageClass: spec.stageClass,
      buttons: [
        ['Karıştır', () => set(shuffle(cur), true)],
        ['Sıfırla', () => set(base, false)],
      ].concat((spec.presets || []).map(([label, gen, tip]) => [label, () => set(gen(cur.length, cur, ctx), true), tip])),
      size: { min: 3, max: spec.maxN || 16, val: base.length, onChange: (n) => set(randomItems(n, cur), true) },
      render: (f, dur) => (spec.render ? spec.render(f, dur, P, ctx) : V.flip(P.stage, V.arrHTML(f, P.view, ctx.scale), dur)),
    });
    V.opsRow(P, 'Kendi değerlerin', 'ör. 8, 3, 5, 1, 9  ya da  KAR, MOR, BAL', 'En fazla 16 değer · sayı ya da kelime (hocanın alfabesiyle)', [
      [
        'Görselleştir',
        (v) => {
          const it = V.parse(v, spec.maxN || 16);
          if (it.length < 2) return P.say('En az iki değer girin.');
          base = it;
          set(it, true);
        },
      ],
    ]);
    if (spec.pick) {
      const [ad, label, opts] = spec.pick;
      const field = V.el('label', 'viz-row');
      const sel = V.el('select', 'viz-in');
      opts.forEach(([val, t]) => {
        const o = V.el('option', '', esc(t));
        o.value = val;
        sel.append(o);
      });
      sel.value = ctx[ad] = opts.some((o) => o[0] === ctx[ad]) ? ctx[ad] : opts[0][0];
      sel.onchange = () => {
        ctx[ad] = sel.value;
        set(cur, false);
      };
      field.append(V.el('span', 'viz-lbl', esc(label)), sel);
      P.ops.append(field);
    }
    function set(list, autoplay) {
      cur = fresh(list);
      ctx.scale = V.scaleFor(cur);
      if (views && P.setView) P.setView(cur.some((x) => x.n === null) && cur.length > 9 ? 'array' : P.view);
      if (P.sizeIn) {
        P.sizeIn.value = cur.length;
        P.sizeIn.dispatchEvent(new Event('input'));
      }
      P.load(spec.run(cur, ctx), autoplay);
    }
    set(base, false);
  }
  function shuffle(list) {
    const a = list.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }
  function randomItems(n, cur) {
    if (cur.some((x) => x.n === null)) {
      const pool = 'KAR MOR BAL ŞEN ÜZÜM TEK CAN ÖZ DAL ELMA İNCİR ÇAM GÜL ARI SU YOL ÖRDEK HALI'.split(' ');
      return shuffle(pool).slice(0, n).map(V.item);
    }
    const pool = shuffle(Array.from({ length: 99 }, (_, i) => i + 1));
    return pool.slice(0, n).map(String).map(V.item);
  }
  const asc = (n, cur) => sortedVals(n, cur);
  const desc = (n, cur) => sortedVals(n, cur).reverse();
  function sortedVals(n, cur) {
    const base = cur.length >= n ? cur.slice(0, n) : randomItems(n, cur);
    return base.slice().sort(C);
  }
  const esit = (n) => Array.from({ length: n }, () => V.item('5'));
  // sonda sayılan işlemi formülle yan yana gösterir
  const ozet = (T, n, iyi, kotu) => `<b>Sıralandı!</b> n = ${n} için T = <b>${T}</b> işlem. Formüller: en iyi ${iyi}, en kötü ${kotu}.`;

  // ------------------------------------------------------------ araya sokma
  V.reg.insertion = (box, init) =>
    sortWidget(box, init, {
      title: 'Arayasokma',
      code: [
        'Arayasokma ( int D[], int N)',
        '  for (i=1; i<N; i++)',
        '     ekle = D[i]                 // eldeki eleman',
        '     for (k=i-1; k>=0 && ekle<=D[k]; k--)',
        '        D[k+1] = D[k]            // bir saga kaydir',
        '     D[k+1] = ekle               // bosluga yaz',
      ],
      stats: [['cmp', 'Karşılaştırma'], ['sw', 'Kaydırma'], ST_T],
      legend: [LEG.held, LEG.cmp, ['swap', 'Kayan'], LEG.part, LEG.done],
      presets: [
        ['En iyi durum', asc, 'Küçükten büyüğe sıralı: hiç kaydırma olmaz'],
        ['En kötü durum', desc, 'Büyükten küçüğe sıralı: her eleman en başa kadar gider'],
        ['Hepsi eşit', esit, 'Koşul <= olduğu için bu da en kötü durumdur'],
      ],
      run(items) {
        const R = new Rec(items);
        const a = R.a;
        const n = a.length;
        const st = (R.st = { cmp: 0, sw: 0, T: 0 });
        st.T += 1;
        R.snap('Solda sıralı, sağda sırasız kısım var. İlk eleman tek başına <b>sıralı kabul edilir</b>.', 2, { done: [], mk: { 0: 'part' } });
        for (let i = 1; ; i++) {
          st.T += 1;
          if (!(i < n)) break;
          const part = range(0, i - 1);
          const ekle = a[i];
          a[i] = null;
          st.T += 1;
          R.snap(`i = ${i}. Sırasız kısmın ilk elemanı ele alınır: <b>ekle = D[${i}] = ${esc(ekle.t)}</b>.`, 3, { held: ekle, heldAt: i, done: part, ptr: { [i]: 'i' } });
          let k = i - 1;
          st.T += 1;
          while (true) {
            st.T += 2;
            if (k >= 0) {
              st.cmp++;
              R.snap(`k = ${k}. Koşul: ${tag(ekle)} ≤ D[${k}] = ${tag(a[k])} mi?`, 4, { held: ekle, heldAt: k + 1, done: part, mk: { [k]: 'cmp' }, ptr: { [k]: 'k' } });
            }
            if (!(k >= 0 && C(ekle, a[k]) <= 0)) break;
            a[k + 1] = a[k];
            a[k] = null;
            st.T += 1;
            st.sw++;
            R.snap(`Evet. ${tag(a[k + 1])} bir sağa kayar: D[${k + 1}] = D[${k}]. Boş yer bir sola geldi.`, 5, { held: ekle, heldAt: k, done: part, mk: { [k + 1]: 'swap' } });
            k--;
            st.T += 1;
          }
          a[k + 1] = ekle;
          st.T += 1;
          const why = k < 0 ? 'Başa gelindi, k = −1. Bakılacak eleman kalmadı.' : `Hayır, ${tag(a[k])} daha küçük. Burada durulur.`;
          R.snap(`${why} Eldeki ${tag(ekle)} boş yere yazılır: D[${k + 1}] = ekle.`, 6, { done: range(0, i), mk: { [k + 1]: 'key' } });
          st.T += 1;
        }
        R.snap(ozet(st.T, n, `7n−5 = ${7 * n - 5}`, `2n²+5n−5 = ${2 * n * n + 5 * n - 5}`), [], { all: true });
        return R.f;
      },
    });

  // ------------------------------------------------------------ seçmeli (slayttaki kod)
  V.reg.selection = (box, init) =>
    sortWidget(box, init, {
      title: 'secmelisirala',
      code: [
        'secmelisirala ( int D[], int N)',
        '  for (i=0; i<N-1; i++)',
        '     enkucuk = D[N-1];  index = N-1   // SONDAKI en kucuk kabul',
        '     for (j=i; j<(N-1); j++)',
        '        if (D[j]<enkucuk)',
        '           enkucuk = D[j];  index = j',
        '     D[index] = D[i]                  // bastaki, en kucugun yerine',
        '     D[i] = enkucuk                   // en kucuk basa',
      ],
      stats: [['cmp', 'Karşılaştırma'], ['sw', 'Yer değiştirme'], ST_T],
      legend: [LEG.min, LEG.cmp, LEG.swap, LEG.done],
      presets: [
        ['En iyi: hepsi eşit', esit, 'if içine hiç girilmez'],
        ['Tersten sıralı', desc, 'Hoca bunu da en iyi durum sayıyor: ilk turda if içine hiç girilmez'],
        [
          'En kötü durum',
          (n, cur) => {
            const s = sortedVals(n, cur);
            const mx = s.pop();
            return s.reverse().concat([mx]);
          },
          'Son eleman en büyük, gerisi büyükten küçüğe',
        ],
      ],
      run(items) {
        const R = new Rec(items);
        const a = R.a;
        const n = a.length;
        const st = (R.st = { cmp: 0, sw: 0, T: 0 });
        let ifIn = 0;
        st.T += 1;
        R.snap('Her turda sırasız kısmın en küçüğü <b>seçilir</b> ve o kısmın başına konur.', 2);
        for (let i = 0; ; i++) {
          st.T += 1;
          if (!(i < n - 1)) break;
          const done = range(0, i - 1);
          let enk = a[n - 1];
          let index = n - 1;
          st.T += 2;
          R.snap(`i = ${i}. Önce <b>sondaki</b> eleman en küçük kabul edilir: enkucuk = D[${n - 1}] = ${tag(enk)}, index = ${n - 1}.`, 3, { done, mk: { [n - 1]: 'min' }, ptr: { [i]: 'i', [n - 1]: 'index' } });
          let j = i;
          st.T += 1;
          while (true) {
            st.T += 1;
            if (!(j < n - 1)) break;
            st.T += 1;
            st.cmp++;
            const kucuk = C(a[j], enk) < 0;
            R.snap(`j = ${j}. D[${j}] = ${tag(a[j])}, enkucuk = ${tag(enk)}. Daha küçük mü? <b>${kucuk ? 'Evet' : 'Hayır, geç'}</b>.`, 5, { done, mk: { [index]: 'min', [j]: 'cmp' }, ptr: { [index]: 'index', [j]: 'j' } });
            if (kucuk) {
              enk = a[j];
              index = j;
              st.T += 2;
              ifIn++;
              R.snap(`Yeni en küçük bulundu: enkucuk = ${tag(enk)}, index = ${j}. Dizi henüz değişmedi.`, 6, { done, mk: { [index]: 'min' }, ptr: { [index]: 'index' } });
            }
            j++;
            st.T += 1;
          }
          const x = a[i];
          a[index] = x;
          a[i] = enk;
          st.T += 2;
          st.sw++;
          const m =
            index === i
              ? `Tur bitti. En küçük ${tag(enk)} zaten ${i} numaralı hücrede, dizi değişmez.`
              : `Tur bitti. ${tag(x)}, ${index} numaralı hücreye gider; en küçük ${tag(enk)}, ${i} numaralı hücreye gelir.`;
          R.snap(m, [7, 8], { done: range(0, i), mk: index === i ? { [i]: 'done' } : { [i]: 'swap', [index]: 'swap' } });
          st.T += 1;
        }
        R.snap(
          ozet(st.T, n, `(3n²+13n−12)/2 = ${(3 * n * n + 13 * n - 12) / 2}`, `(5n²+11n−12)/2 = ${(5 * n * n + 11 * n - 12) / 2}`) +
            ` if içine ${ifIn} kez girildi. Son eleman kendiliğinden yerindedir.`,
          [],
          { all: true }
        );
        return R.f;
      },
    });

  // ------------------------------------------------------------ kabarcık
  V.reg.bubble = (box, init) =>
    sortWidget(box, init, {
      title: 'kabarcik',
      code: [
        'kabarcik ( int D[], int N)',
        '  for (hareket=0; hareket<N-1; hareket++)',
        '     for (k=0; k<N-1-hareket; k++)',
        '        if (D[k]>D[k+1])',
        '           gecici = D[k];  D[k] = D[k+1];  D[k+1] = gecici',
      ],
      stats: [['cmp', 'Karşılaştırma'], ['sw', 'Yer değiştirme'], ST_T],
      legend: [LEG.cmp, LEG.swap, LEG.done],
      presets: [
        ['En iyi durum', asc, 'Küçükten büyüğe sıralı: if içine hiç girilmez, döngüler yine döner'],
        ['En kötü durum', desc, 'Büyükten küçüğe sıralı: her karşılaştırmada yer değişir'],
      ],
      run(items) {
        const R = new Rec(items);
        const a = R.a;
        const n = a.length;
        const st = (R.st = { cmp: 0, sw: 0, T: 0 });
        st.T += 1;
        R.snap('Her harekette baştan sona <b>yan yana</b> iki elemana bakılır. Soldaki büyükse yer değiştirirler.', 2);
        for (let h = 0; ; h++) {
          st.T += 1;
          if (!(h < n - 1)) break;
          const done = range(n - h, n - 1);
          let deg = 0;
          st.T += 1;
          for (let k = 0; ; k++) {
            st.T += 1;
            if (!(k < n - 1 - h)) break;
            st.T += 1;
            st.cmp++;
            const buyuk = C(a[k], a[k + 1]) > 0;
            R.snap(`hareket = ${h}, k = ${k}. ${tag(a[k])} > ${tag(a[k + 1])} mi? <b>${buyuk ? 'Evet' : 'Hayır, dokunma'}</b>.`, 4, { done, mk: { [k]: 'cmp', [k + 1]: 'cmp' }, ptr: { [k]: 'k' } });
            if (buyuk) {
              [a[k], a[k + 1]] = [a[k + 1], a[k]];
              st.T += 3;
              st.sw++;
              deg++;
              R.snap(`Yer değiştirdiler (3 atama). Büyük olan ${tag(a[k + 1])} bir sağa geçti.`, 5, { done, mk: { [k]: 'swap', [k + 1]: 'swap' } });
            }
            st.T += 1;
          }
          R.snap(`hareket ${h} bitti, ${deg ? deg + ' değişim oldu' : 'hiç değişim olmadı ama kod durmaz'}. ${tag(a[n - 1 - h])} kesin yerinde (hücre ${n - 1 - h}).`, 2, { done: range(n - 1 - h, n - 1) });
          st.T += 1;
        }
        R.snap(ozet(st.T, n, `(3n²+5n−4)/2 = ${(3 * n * n + 5 * n - 4) / 2}`, `3n²+n−2 = ${3 * n * n + n - 2}`), [], { all: true });
        return R.f;
      },
    });

  // ------------------------------------------------------------ birleşmeli
  V.reg.merge = (box, init) =>
    sortWidget(box, init, {
      title: 'BirlesmeliSirala + Birlestir',
      code: [
        'BirlesmeliSirala(D, ilk, son)',
        '  if (ilk < son)',
        '     orta = (ilk + son) / 2          // asagi yuvarlanir',
        '     BirlesmeliSirala(D, ilk, orta)',
        '     BirlesmeliSirala(D, orta+1, son)',
        '     Birlestir(D, ilk, orta, son)',
        'Birlestir(D, ilk, orta, son)',
        '  i = ilk;  j = orta+1;  t = 0',
        '  while (i <= orta && j <= son)',
        '     if (D[i] <= D[j])  G[t++] = D[i++]',
        '     else               G[t++] = D[j++]',
        '  while (i <= orta)  G[t++] = D[i++]',
        '  while (j <= son)   G[t++] = D[j++]',
        '  for (q = 0; q < t; q++)  D[ilk+q] = G[q]',
      ],
      stats: [['cmp', 'Karşılaştırma'], ['d', 'Derinlik'], ['md', 'En derin'], ST_T],
      legend: [LEG.cmp, ['key', 'Pivot (orta)'], ['aux', "G'ye yazılan"], ['ghost', 'Alındı'], ['done', 'Sıralı parça']],
      presets: [
        ['Sıralı', asc, 'En iyi durum: bir parça öbüründen önce biter'],
        ['Tersten sıralı', desc, 'Bu da en iyi durum'],
        ['En kötü, 8 eleman', () => '1,5,3,7,2,6,4,8'.split(',').map(V.item), 'Elemanlar iki parçadan sırayla gelir'],
      ],
      run(items) {
        const R = new Rec(items);
        const a = R.a;
        const n = a.length;
        const st = (R.st = { cmp: 0, d: 0, md: 0, T: 0 });
        const sirali = new Set();
        const sr = () => [...sirali];
        const rec = (ilk, son, d) => {
          st.d = d;
          st.md = Math.max(st.md, d);
          st.T += 1;
          if (ilk >= son) {
            sirali.add(ilk);
            R.snap(`BirlesmeliSirala(D, ${ilk}, ${son}): tek eleman ${tag(a[ilk])} zaten sıralı, geri dön.`, 2, { range: [ilk, son], done: sr() });
            return;
          }
          const orta = Math.floor((ilk + son) / 2);
          st.T += 1;
          const tam = (ilk + son) % 2 === 0;
          R.snap(`BirlesmeliSirala(D, ${ilk}, ${son}): orta = (${ilk}+${son})/2 = ${tam ? '' : String((ilk + son) / 2).replace('.', ',') + ' → '}<b>${orta}</b>. Sol parça ${ilk}..${orta}, sağ parça ${orta + 1}..${son}.`, 3, {
            range: [ilk, son],
            mk: { [orta]: 'key' },
            ptr: { [orta]: 'orta' },
            done: sr(),
          });
          st.T += 2;
          rec(ilk, orta, d + 1);
          rec(orta + 1, son, d + 1);
          st.d = d;
          st.T += 1;
          merge(ilk, orta, son);
        };
        const merge = (ilk, orta, son) => {
          const aux = new Array(n).fill(null);
          let i = ilk,
            j = orta + 1,
            t = 0;
          range(ilk, son).forEach((x) => sirali.delete(x));
          const ptr = () => {
            const o = {};
            if (i <= orta) o[i] = 'i';
            if (j <= son) o[j] = 'j';
            return o;
          };
          st.T += 3;
          R.snap(`Birlestir: sıralı iki parça ${ilk}..${orta} ve ${orta + 1}..${son}. i solun, j sağın başında.`, 8, { range: [ilk, son], aux: aux.slice(), ptr: ptr() });
          const take = (sol) => {
            const k = sol ? i : j;
            const it = a[k];
            aux[ilk + t] = it;
            a[k] = { g: it };
            t++;
            if (sol) i++;
            else j++;
            return it;
          };
          while (true) {
            st.T += 2;
            if (!(i <= orta && j <= son)) break;
            st.cmp++;
            st.T += 1;
            const sol = C(a[i], a[j]) <= 0;
            R.snap(`Öndekiler ${tag(a[i])} ve ${tag(a[j])}. ${tag(a[i])} ≤ ${tag(a[j])} mi? <b>${sol ? 'Evet, soldaki alınır' : 'Hayır, sağdaki alınır'}</b>.`, 10, { range: [ilk, son], aux: aux.slice(), mk: { [i]: 'cmp', [j]: 'cmp' }, ptr: ptr() });
            const it = take(sol);
            st.T += 1;
            R.snap(`${tag(it)} G'ye yazıldı. ${sol ? 'i' : 'j'} bir ilerledi.`, sol ? 10 : 11, { range: [ilk, son], aux: aux.slice(), ptr: ptr() });
          }
          const solKaldi = i <= orta;
          while (i <= orta || j <= son) {
            const it = take(solKaldi);
            st.T += 2;
            R.snap(`${solKaldi ? 'Sağ' : 'Sol'} parça bitti. Kalan ${tag(it)} karşılaştırılmadan G'ye geçer.`, solKaldi ? 12 : 13, { range: [ilk, son], aux: aux.slice(), ptr: ptr() });
          }
          st.T += 2;
          st.T += 3 * t + 2;
          range(ilk, son).forEach((x) => {
            a[x] = aux[x];
            sirali.add(x);
          });
          R.snap(`G diziye geri kopyalandı. ${ilk}..${son} arası artık sıralı.`, 14, { range: [ilk, son], done: sr() });
        };
        R.snap('Dizi tek elemanlar kalana kadar ikiye bölünür, sonra sıralı parçalar birleştirilir.', 1);
        rec(0, n - 1, 1);
        const h = Math.log2(n);
        R.snap(
          Number.isInteger(h) && n > 1
            ? ozet(st.T, n, `6n·log₂n+15n−14 = ${6 * n * h + 15 * n - 14}`, `7n·log₂n+13n−12 = ${7 * n * h + 13 * n - 12}`)
            : `<b>Sıralandı!</b> n = ${n} için T = <b>${st.T}</b> işlem.`,
          [],
          { all: true }
        );
        return R.f;
      },
    });

  // ------------------------------------------------------------ hızlı sıralama (hocanın tek dizi yöntemi; pivot sonda, başta ya da ortada)
  const QS = [
    'HizliSirala(D, ilk, son)',
    '  if (ilk < son)',
    '     p = Bolumle(D, ilk, son)',
    '     HizliSirala(D, ilk, p-1)',
    '     HizliSirala(D, p+1, son)',
  ];
  const SAGA = 'D[p] = D[i];  D[i] = D[p-1];  D[p-1] = pivot;  p = p-1';
  const SOLA = 'D[p] = D[i];  D[i] = D[p+1];  D[p+1] = pivot;  p = p+1';
  V.reg.quick = (box, init) =>
    sortWidget(box, init, {
      title: { son: 'HizliSirala + Bolumle, pivot en sonda', bas: 'HizliSirala + Bolumle, pivot en başta', orta: 'HizliSirala + Bolumle, pivot ortada' },
      code: {
        son: QS.concat([
          'Bolumle(D, ilk, son)              // PIVOT EN SONDA',
          '  pivot = D[son];  p = son;  i = ilk',
          '  while (i < p)',
          '     if (D[i] > pivot)',
          '        ' + SAGA,
          '     else  i = i+1               // yerinde kalir',
          '  return p                       // pivot yerini buldu',
        ]),
        bas: QS.concat([
          'Bolumle(D, ilk, son)              // PIVOT EN BASTA',
          '  pivot = D[ilk];  p = ilk;  i = ilk+1',
          '  while (i <= son)',
          '     if (D[i] <= pivot)',
          '        ' + SOLA,
          '     i = i+1',
          '  return p                       // pivot yerini buldu',
        ]),
        orta: QS.concat([
          'Bolumle(D, ilk, son)              // PIVOT ORTADA',
          '  p = (ilk+son)/2;  pivot = D[p];  i = ilk',
          '  while (i < p)                  // once soldakiler',
          '     if (D[i] > pivot)',
          '        ' + SAGA,
          '     else  i = i+1',
          '  i = p+1',
          '  while (i <= son)               // sonra sagdakiler',
          '     if (D[i] <= pivot)',
          '        ' + SOLA,
          '     i = i+1',
          '  return p                       // pivot yerini buldu',
        ]),
      },
      pick: ['pivot', 'Pivot kuralı', [['son', 'En sondaki'], ['bas', 'En baştaki'], ['orta', 'Ortadaki, (ilk+son)/2']]],
      stats: [['cmp', 'Karşılaştırma'], ['sw', 'Taşıma'], ['d', 'Derinlik'], ['md', 'En derin'], ST_T],
      legend: [LEG.pivot, LEG.cmp, ['swap', 'Taşınan'], ['held', 'Pivot (değişkende)'], ['done', 'Yerini buldu']],
      presets: [
        ['Sıralı dizi', asc, 'Pivot sonda ya da baştaysa bölünme olmaz, en kötü derece'],
        ['Tersten sıralı', desc],
        ['En iyi, 7 eleman', (n, cur, ctx) => ({ son: '1,3,2,6,5,7,4', bas: '4,2,1,3,6,5,7', orta: '1,2,3,4,5,6,7' }[ctx.pivot]).split(',').map(V.item), 'Pivot her seferinde ortaya düşer'],
      ],
      run(items, ctx) {
        const kural = ctx.pivot;
        // kod panelindeki satır numaraları (1'den)
        const LN = {
          son: { bas: 7, sagIf: 9, saga: 10, art: 11, don: 12 },
          bas: { bas: 7, solIf: 9, sola: 10, art2: 11, don: 12 },
          orta: { bas: 7, sagIf: 9, saga: 10, art: 11, gec: 12, solIf: 14, sola: 15, art2: 16, don: 17 },
        }[kural];
        const R = new Rec(items);
        const a = R.a;
        const n = a.length;
        const st = (R.st = { cmp: 0, sw: 0, d: 0, md: 0, T: 0 });
        const yerinde = new Set();
        const fx = () => [...yerinde];
        const snap = (msg, line, o) => R.snap(msg, line, Object.assign({ code: kural }, o));
        // üç adım: x pivotun yerine, pivotun yanındaki (q) boşalan yere, pivot q'ya
        const tasi = (ilk, son, i, p, q, pivot, line) => {
          const x = a[i],
            y = a[q],
            o = { range: [ilk, son], done: fx() },
            yon = q < p ? 'sola' : 'sağa';
          a[p] = x;
          a[i] = null;
          snap(`<b>1. adım:</b> ${tag(x)} pivotun yerine yazılır, D[${p}] = ${esc(x.t)}. Pivot ${tag(pivot)} değişkende saklı.`, line, Object.assign({ held: pivot, heldAt: p, mk: { [p]: 'swap' }, ptr: { [i]: 'i', [p]: 'p' } }, o));
          if (q !== i) {
            a[i] = y;
            a[q] = null;
            snap(`<b>2. adım:</b> pivotun ${q < p ? 'solundaki' : 'sağındaki'} ${tag(y)}, boşalan yere yazılır, D[${i}] = ${esc(y.t)}.`, line, Object.assign({ held: pivot, heldAt: p, mk: { [p]: 'swap', [i]: 'swap' }, ptr: { [i]: 'i', [p]: 'p' } }, o));
          }
          a[q] = pivot;
          st.sw++;
          st.T += 4;
          snap(`<b>${q === i ? '2. ve 3. adım birlikte:' : '3. adım:'}</b> pivot bir ${yon} kayar, D[${q}] = ${esc(pivot.t)}, p = ${q}.`, line, Object.assign({ mk: { [q]: 'key', [p]: 'swap' }, ptr: { [q]: 'p' } }, o));
        };
        const soldakiler = (ilk, son, p, pivot) => {
          let i = ilk;
          while (true) {
            st.T += 1;
            if (!(i < p)) break;
            st.T += 1;
            st.cmp++;
            const o = { range: [ilk, son], done: fx(), mk: { [p]: 'key', [i]: 'cmp' }, ptr: { [i]: 'i', [p]: 'p' } };
            const buyuk = C(a[i], pivot) > 0;
            snap(`i = ${i}. ${tag(a[i])} > pivot ${tag(pivot)} mi? <b>${buyuk ? 'Evet, pivotun sağına geçecek' : 'Hayır, yerinde kalır'}</b>.`, buyuk ? LN.sagIf : [LN.sagIf, LN.art], o);
            if (buyuk) {
              tasi(ilk, son, i, p, p - 1, pivot, LN.saga);
              p--;
              if (i < p) snap(`i yine ${i}. O yere yeni gelen ${tag(a[i])} elemanına da bakılacak.`, LN.saga, { range: [ilk, son], done: fx(), mk: { [p]: 'key' }, ptr: { [i]: 'i', [p]: 'p' } });
            } else {
              i++;
              st.T += 1;
            }
          }
          return p;
        };
        const sagdakiler = (ilk, son, p, pivot) => {
          let i = p + 1;
          while (true) {
            st.T += 1;
            if (!(i <= son)) break;
            st.T += 1;
            st.cmp++;
            const gec = C(a[i], pivot) <= 0;
            snap(`i = ${i}. ${tag(a[i])} ≤ pivot ${tag(pivot)} mi? <b>${gec ? 'Evet, pivotun soluna geçecek' : 'Hayır, yerinde kalır'}</b>.`, gec ? LN.solIf : [LN.solIf, LN.art2], { range: [ilk, son], done: fx(), mk: { [p]: 'key', [i]: 'cmp' }, ptr: { [i]: 'i', [p]: 'p' } });
            if (gec) {
              tasi(ilk, son, i, p, p + 1, pivot, LN.sola);
              p++;
            }
            i++;
            st.T += 1;
          }
          return p;
        };
        const qs = (ilk, son, d) => {
          st.d = d;
          st.md = Math.max(st.md, d);
          st.T += 1;
          if (!(ilk < son)) {
            if (ilk === son) {
              yerinde.add(ilk);
              snap(`HizliSirala(D, ${ilk}, ${son}): tek eleman ${tag(a[ilk])}, zaten yerinde.`, 2, { range: [ilk, son], done: fx() });
            }
            return;
          }
          st.T += 1;
          let p = kural === 'son' ? son : kural === 'bas' ? ilk : Math.floor((ilk + son) / 2);
          const pivot = a[p];
          st.T += kural === 'orta' ? 4 : 3;
          const nasil = kural === 'son' ? 'en sondaki' : kural === 'bas' ? 'en baştaki' : `ortadaki, (${ilk}+${son})/2 → ${p}`;
          snap(`Parça ${ilk}..${son}. Pivot <b>${nasil}</b>: ${tag(pivot)}.`, LN.bas, { range: [ilk, son], done: fx(), mk: { [p]: 'key' }, ptr: { [p]: 'p' } });
          if (kural !== 'bas') p = soldakiler(ilk, son, p, pivot);
          if (kural === 'orta') snap(`Pivotun solunda büyük kalmadı. Şimdi <b>sağındakilere</b> bakılır.`, LN.gec, { range: [ilk, son], done: fx(), mk: { [p]: 'key' }, ptr: { [p]: 'p' } });
          if (kural !== 'son') p = sagdakiler(ilk, son, p, pivot);
          st.T += 1;
          yerinde.add(p);
          const sol = p > ilk ? `sol parça ${ilk}..${p - 1}` : 'solda eleman yok';
          const sag = p < son ? `sağ parça ${p + 1}..${son}` : 'sağda eleman yok';
          snap(`Pivot ${tag(pivot)} <b>yerini buldu</b>, hücre ${p}. Kalan: ${sol}, ${sag}.`, LN.don, { range: [ilk, son], done: fx() });
          st.T += 2;
          qs(ilk, p - 1, d + 1);
          qs(p + 1, son, d + 1);
        };
        snap('Pivottan küçükler sola, büyükler sağa geçer. Pivot yerini bulur, sonra iki yan ayrı ayrı sıralanır.', 1);
        qs(0, n - 1, 1);
        const kotu = kural === 'son' ? `3n²+7n−9 = ${3 * n * n + 7 * n - 9}` : `(7n²+13n)/2−9 = ${(7 * n * n + 13 * n) / 2 - 9}`;
        snap(`<b>Sıralandı!</b> n = ${n} için T = <b>${st.T}</b> işlem.${kural === 'orta' ? '' : ` En kötü durum formülü: ${kotu}.`}`, [], { all: true });
        return R.f;
      },
    });

  // ------------------------------------------------------------ kümeleme (iki aşama)
  V.reg.heap = (box, init) =>
    sortWidget(box, init, {
      title: 'Kumeleme + HipEkle + KokSil',
      custom: true,
      stageClass: 'heap-stage',
      maxN: 15,
      code: [
        'Kumeleme ( int D[], int N)',
        '  for (i=0; i<N; i++)              // A) agac olusturma',
        '     HipEkle(H, i, D[i])',
        '  for (k=N-1; k>=0; k--)           // B) siralama',
        '     D[k] = H[0]                   // koku kopar, kenara yaz',
        '     KokSil(H, k)',
        'HipEkle ( int H[], int son, int x)',
        '  H[son] = x;  c = son;  ebeveyn = (c-1)/2',
        '  while (c>0 && H[c]>H[ebeveyn])',
        '     H[c] <-> H[ebeveyn]           // yukari tasi, 3 atama',
        '     c = ebeveyn;  ebeveyn = (c-1)/2',
        'KokSil ( int H[], int son)',
        '  H[0] = H[son];  son = son-1;  c = 0',
        '  while (2*c+1 <= son)             // cocugu var',
        '     buyuk = 2*c+1                 // sol cocuk',
        '     if (2*c+2 <= son && H[2*c+2] > H[buyuk])  buyuk = 2*c+2',
        '     if (H[c] >= H[buyuk])  break  // hip saglandi',
        '     H[c] <-> H[buyuk]             // buyuk cocukla, 3 atama',
        '     c = buyuk',
      ],
      stats: [['ph', 'Aşama'], ['cmp', 'Karşılaştırma'], ['sw', 'Yer değiştirme'], ST_T],
      legend: [['new', 'Yeni gelen'], LEG.cmp, LEG.swap, ['done', 'Koparılıp yazılan']],
      presets: [
        ['En kötü: sıralı', asc, 'Her yeni eleman köke kadar çıkar'],
        ['En iyi: tersten sıralı', desc, 'Eklerken kimse yukarı çıkmaz'],
      ],
      run(items) {
        const n = items.length;
        const D = items.slice();
        const H = [];
        const f = [];
        const st = { ph: 'A) oluşturma', cmp: 0, sw: 0, T: 0 };
        const snap = (msg, line, mk) => f.push({ H: H.slice(), D: D.slice(), mk: mk || {}, msg, line, st: Object.assign({}, st) });
        snap('İki aşama var. <b>A)</b> Hip ağacını oluştur. <b>B)</b> Kökü kopara kopara sırala. Her düğüm çocuklarına eşit ya da onlardan büyüktür.', 1);
        st.T += 2 * n + 2;
        for (let i = 0; i < n; i++) {
          const x = D[i];
          D[i] = { g: x };
          H.push(x);
          let c = H.length - 1;
          st.T += 1 + 3;
          snap(`${tag(x)} ekleniyor. Zikzak sırasındaki ilk boş yere konur, hücre ${c}.`, [3, 8], { [x.id]: 'new' });
          while (true) {
            st.T += 2;
            if (!(c > 0)) {
              snap(i ? `${tag(x)} köke ulaştı, üstünde kimse yok.` : 'Ağaçta tek eleman var, hip özelliği sağlanıyor.', 9, { [x.id]: 'new' });
              break;
            }
            const par = (c - 1) >> 1;
            st.cmp++;
            const cik = C(H[c], H[par]) > 0;
            snap(`${tag(H[c])} ebeveyni ${tag(H[par])}'${V.eks(H[par].t, 'den')} büyük mü? <b>${cik ? 'Evet, yukarı çıkacak' : 'Hayır, hip özelliği sağlanıyor'}</b>.`, 9, { [H[par].id]: 'cmp', [H[c].id]: 'cmp' });
            if (!cik) break;
            [H[par], H[c]] = [H[c], H[par]];
            st.sw++;
            st.T += 5;
            snap(`${tag(H[par])} ile ${tag(H[c])} yer değiştirdi. Şimdi c = ${par}.`, [10, 11], { [H[par].id]: 'swap', [H[c].id]: 'swap' });
            c = par;
          }
        }
        st.ph = 'B) sıralama';
        st.T += 2 * n + 2;
        snap('<b>A aşaması bitti.</b> Ağaç hazır ama dizi henüz sıralı değil. Burada bırakmak eksik cevaptır, şimdi B aşaması.', 4);
        for (let k = n - 1; k >= 0; k--) {
          const top = H[0];
          D[k] = top;
          const last = H.pop();
          if (H.length) H[0] = last;
          st.T += 2 + 3;
          if (!H.length) {
            st.T += 1;
            snap(`Son eleman ${tag(top)} de koparıldı, D[${k}] = ${esc(top.t)}. Ağaç boşaldı.`, 5, { [top.id]: 'done' });
            break;
          }
          snap(`Kök ${tag(top)} ağaçtaki en büyüktü. Koparıldı ve kenara yazıldı: D[${k}] = ${esc(top.t)}. Yerine en sondaki ${tag(last)} geldi.`, [5, 13], { [top.id]: 'done', [last.id]: 'new' });
          let c = 0;
          while (true) {
            st.T += 1;
            if (!(2 * c + 1 < H.length)) {
              snap(`${tag(last)} için çocuk kalmadı, durulur. Hip özelliği sağlanıyor.`, 14, { [last.id]: 'new' });
              break;
            }
            let b = 2 * c + 1;
            st.T += 1 + 2;
            if (b + 1 < H.length) {
              st.cmp++;
              const sagB = C(H[b + 1], H[b]) > 0;
              const sol = H[b],
                sag = H[b + 1];
              if (sagB) {
                b = b + 1;
                st.T += 1;
              }
              snap(`Çocuklar ${tag(sol)} ve ${tag(sag)}. Büyük olan <b>${esc(H[b].t)}</b>, ${sagB ? 'sağdaki' : 'soldaki'}.`, [15, 16], { [sol.id]: 'cmp', [sag.id]: 'cmp' });
            } else snap(`Tek çocuk var: ${tag(H[b])}.`, 15, { [H[b].id]: 'cmp' });
            st.cmp++;
            st.T += 1;
            const dur = C(H[c], H[b]) >= 0;
            snap(`${tag(H[c])} ≥ ${tag(H[b])} mi? <b>${dur ? 'Evet, yerinde kalır' : 'Hayır, aşağı inecek'}</b>.`, 17, { [H[c].id]: 'cmp', [H[b].id]: 'cmp' });
            if (dur) {
              st.T += 1;
              break;
            }
            [H[c], H[b]] = [H[b], H[c]];
            st.sw++;
            st.T += 4;
            snap(`Büyük çocuk ${tag(H[c])} yukarı çıktı, ${tag(H[b])} aşağı indi. Şimdi c = ${b}.`, [18, 19], { [H[c].id]: 'swap', [H[b].id]: 'swap' });
            c = b;
          }
        }
        st.ph = 'bitti';
        snap(`<b>Sıralandı!</b> n = ${n} için T = <b>${st.T}</b> işlem. En kötü durum için üst sınır 17n·log₂n+16n+4 ≈ ${Math.round(17 * n * Math.log2(n) + 16 * n + 4)}.`, [], {});
        return f;
      },
      render(f, dur, P, ctx) {
        if (!ctx.tv) {
          P.stage.innerHTML = '<div class="tv-host"></div><div class="rows"></div>';
          ctx.tv = new V.TreeView(P.stage.querySelector('.tv-host'));
          ctx.rows = P.stage.querySelector('.rows');
        }
        const build = (i) => (i < f.H.length ? { id: f.H[i].id, t: f.H[i].t, idx: i, l: build(2 * i + 1), r: build(2 * i + 2) } : null);
        const mk = {};
        Object.keys(f.mk).forEach((k) => (mk[k] = f.mk[k]));
        const sc = V.layoutBin([build(0)], mk, { note: (nd) => nd.idx });
        ctx.tv.draw(sc, dur);
        const row = (lbl, arr, full) =>
          `<div class="hrow"><span class="hl">${lbl}</span>` +
          (arr.length || full
            ? arr
                .map((it, i) => {
                  if (!it) return '<div class="cell array empty"></div>';
                  if (it.g) return `<div class="cell array ghost" data-k="g${it.g.id}"><span>${esc(it.g.t)}</span></div>`;
                  return `<div class="cell array ${f.mk[it.id] || ''}" data-k="${it.id}"><span>${esc(it.t)}</span><small>${i}</small></div>`;
                })
                .join('')
            : '<span class="hint">boş</span>') +
          '</div>';
        V.flip(ctx.rows, row('H', f.H) + row('D', f.D, true), dur);
      },
    });

  // ------------------------------------------------------------ radiks
  V.reg.radix = (box, init) => {
    const isWords = (items) => items.some((x) => x.n === null);
    sortWidget(box, init, {
      title: 'RadiksSirala',
      custom: true,
      stageClass: 'radix-stage',
      maxN: 12,
      code: [
        'RadiksSirala(D, n, d)              // d: en uzun elemanin hane sayisi',
        '  for (i = 0; i < n; i++)',
        '     D[i] = HaneEsitle(D[i], d)  // sayida basa 0, kelimede sona A',
        '  for (h = d; h >= 1; h--)       // en sagdaki haneden basla',
        '     for (i = 0; i < n; i++)     // DAGIT',
        "        kova[ D[i]'nin h. hanesi ].enqueue(D[i])",
        '     j = 0',
        '     for (c = 0; c < k; c++)     // TOPLA: k kova, sirayla',
        '        while (kova[c].isEmpty() == false)',
        '           D[j] = kova[c].dequeue()',
        '           j = j + 1',
      ],
      stats: [['h', 'Hane'], ['dq', 'Dağıtma'], ['cl', 'Toplama'], ST_T],
      legend: [['cmp', 'İşlenen hane'], ['pad', 'Eklenen 0 / A']],
      presets: [
        ['Ders: sayılar', () => '275,087,426,061,509,170,677,503'.split(',').map(V.item)],
        ['Ders: kelimeler', () => 'AHMET,ALİ,AYŞE,VELİ,SERKAN'.split(',').map(V.item)],
      ],
      run(items) {
        const words = isWords(items);
        const d = Math.max(...items.map((x) => x.t.length));
        const n = items.length;
        const its = items.map((x) => ({ id: x.id, t: x.t, p: words ? x.t + 'A'.repeat(d - x.t.length) : x.t.padStart(d, '0'), pad: d - x.t.length, words }));
        const alfabe = words ? V.ALPHA : '0123456789'.split('');
        const keys = words ? alfabe.filter((c) => its.some((x) => x.p.includes(c))) : alfabe;
        const f = [];
        const st = { h: '-', dq: 0, cl: 0, T: 0 };
        let D = its.slice();
        let B = new Map(keys.map((k) => [k, []]));
        const snap = (msg, line, pos, act) =>
          f.push({ D: D.slice(), B: new Map([...B].map(([k, v]) => [k, v.slice()])), pos, act, msg, line, st: Object.assign({}, st), keys });
        st.T += 2 * n + 2 + n;
        snap(
          words
            ? `En uzun kelime ${d} harf. Kısa kelimelerin <b>sonuna A</b> eklenir, sözlük sırası bozulmaz.`
            : `En uzun sayı ${d} hane. Kısa sayıların <b>başına 0</b> eklenir, değer değişmez.`,
          [2, 3],
          -1
        );
        st.T += 2 * d + 2;
        for (let h = d - 1; h >= 0; h--) {
          const g = d - h;
          st.h = `${g}. geçiş`;
          B = new Map(keys.map((k) => [k, []]));
          const ad = words ? `sağdan ${g}. harf` : ['birler', 'onlar', 'yüzler', 'binler', 'on binler'][g - 1] ? ['birler', 'onlar', 'yüzler', 'binler', 'on binler'][g - 1] + ' basamağı' : `sağdan ${g}. hane`;
          st.T += 2 * n + 2;
          snap(`<b>${g}. geçiş:</b> ${ad}. Elemanlar bu haneye göre kovalara dağıtılacak.`, [4, 5], h);
          for (let i = 0; i < n; i++) {
            const it = D[i];
            const c = it.p[h];
            const q = B.get(c);
            q.push(it);
            D[i] = null;
            st.dq++;
            st.T += 1;
            snap(`${esc(it.p)}: bu hanesi <b>${esc(c)}</b>, ${esc(c)} kovasına gider${q.length > 1 ? `, orada ${q.length}. sıraya girer` : ''}.`, 6, h, it.id);
          }
          let j = 0;
          st.T += 1 + 2 * alfabe.length + 2 + alfabe.length;
          keys.forEach((k) => {
            const q = B.get(k);
            if (!q.length) return;
            const m = q.length;
            const kim = q.map((x) => esc(x.p)).join(', ');
            while (q.length) {
              D[j++] = q.shift();
              st.cl++;
              st.T += 3;
            }
            snap(`<b>${esc(k)}</b> kovası boşaltıldı${m > 1 ? ', ilk giren ilk çıktı' : ''}: ${kim}.`, [9, 10, 11], h);
          });
          snap(`${g}. geçiş bitti: ${D.map((x) => esc(x.p)).join(', ')}.${h ? ' Sonraki geçiş <b>bu yeni sırayla</b> başlar.' : ''}`, 4, h);
        }
        snap(`<b>Sıralandı!</b> Eklenen ${words ? "A'lar" : "0'lar"} atılır: ${D.map((x) => esc(words ? x.t : x.t.replace(/^0+(?=\d)/, ''))).join(', ')}. T = 6dn+3dk+7d+3n+4 = <b>${st.T}</b> (n = ${n}, d = ${d}, k = ${alfabe.length}).`, [], -1);
        return f;
      },
      render(f, dur, P) {
        const chars = (it) =>
          [...it.p]
            .map((ch, i) => {
              const pad = it.words ? i >= it.p.length - it.pad : i < it.pad;
              return `<i class="${i === f.pos ? 'on' : ''}${pad ? ' pad' : ''}">${esc(ch)}</i>`;
            })
            .join('');
        const box = (it) => `<div class="rx ${f.act === it.id ? 'act' : ''}" data-k="${it.id}">${chars(it)}</div>`;
        let html = '<div class="rx-d"><span class="hl">D</span>' + f.D.map((it) => (it ? box(it) : '<div class="rx empty"></div>')).join('') + '</div>';
        html += '<div class="rx-b">' + f.keys.map((k) => `<div class="bk"><div class="bq">${f.B.get(k).map(box).join('')}</div><b>${esc(k)}</b></div>`).join('') + '</div>';
        V.flip(P.stage, html, dur);
      },
    });
  };
})();
