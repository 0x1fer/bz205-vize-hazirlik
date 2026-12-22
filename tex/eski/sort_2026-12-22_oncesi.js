/* Sıralama algoritmaları: araya sokma, seçmeli, kabarcık, birleşmeli, kümeleme, hızlı, radiks.
   Kodlar konu anlatımındaki (hocanın) kodlarla satır satır aynıdır; "İşlem (T)" sayacı hocanın sayma
   kuralıyla (her ifade 1, for başlığı: atama + kontrol + artırma) ilerler. */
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
    held: ['held', 'Elde tutulan (ekle)'],
    min: ['min', 'En küçük (enk)'],
    pivot: ['key', 'Pivot'],
  };
  const ST_T = ['T', 'İşlem (T)', 'Hocanın sayma kuralıyla yapılan temel işlem sayısı; sonda T(n) formülüyle aynı çıkar'];

  // ------------------------------------------------------------ ortak sıralama bileşeni
  function sortWidget(box, init, spec) {
    const ctx = {};
    let base = V.parse(init || DERS, 16);
    let cur = base;
    const views = spec.custom ? null : [['bars', 'Çubuk'], ['array', 'Dizi']];
    const fresh = (list) => list.map((x) => V.item(x.t));
    const P = new V.Player(box, {
      stats: spec.stats,
      legend: spec.legend,
      code: { main: spec.code },
      codeTitles: { main: spec.title || '' },
      views,
      stageClass: spec.stageClass,
      buttons: [
        ['Karıştır', () => set(shuffle(cur), true)],
        ['Sıfırla', () => set(base, false)],
      ].concat((spec.presets || []).map(([label, gen, tip]) => [label, () => set(gen(cur.length, cur), true), tip])),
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

  // ------------------------------------------------------------ araya sokma
  V.reg.insertion = (box, init) =>
    sortWidget(box, init, {
      title: 'ArayaSokma',
      code: [
        'ArayaSokma(D, n)',
        '  for (i = 1; i < n; i++)',
        '     ekle = D[i]                 // siradaki eleman elde',
        '     for (k = i-1; k >= 0 && ekle <= D[k]; k--)',
        '        D[k+1] = D[k]            // buyuk eleman saga kayar',
        '     D[k+1] = ekle               // bosluga yerlestir',
      ],
      stats: [['cmp', 'Karşılaştırma'], ['sw', 'Kaydırma'], ST_T],
      legend: [LEG.held, LEG.cmp, ['swap', 'Kayan'], LEG.part, LEG.done],
      presets: [
        ['En iyi durum', asc, 'Küçükten büyüğe sıralı: kaydırma hiç olmaz'],
        ['En kötü durum', desc, 'Büyükten küçüğe sıralı: her eleman en başa kadar kayar'],
      ],
      run(items) {
        const R = new Rec(items);
        const a = R.a;
        const n = a.length;
        const st = (R.st = { cmp: 0, sw: 0, T: 0 });
        st.T += 1;
        R.snap('İlk eleman <b>sıralı kabul edilir</b>; soldaki sıralı kısım, sağdaki sırasız kısım.', 2, { done: [], mk: { 0: 'part' } });
        for (let i = 1; ; i++) {
          st.T += 1;
          if (!(i < n)) break;
          const part = range(0, i - 1);
          const ekle = a[i];
          a[i] = null;
          st.T += 1;
          R.snap(`<b>ekle = D[${i}] = ${esc(ekle.t)}</b> elde tutulur; D[${i}] boşaldı.`, 3, { held: ekle, heldAt: i, done: part, ptr: { [i]: 'i' } });
          let k = i - 1;
          st.T += 1;
          while (true) {
            st.T += 1;
            if (k >= 0) {
              st.cmp++;
              R.snap(`${tag(ekle)} ≤ D[${k}] = ${tag(a[k])} ?`, 4, { held: ekle, heldAt: k + 1, done: part, mk: { [k]: 'cmp' }, ptr: { [k]: 'k' } });
            }
            if (!(k >= 0 && C(ekle, a[k]) <= 0)) break;
            a[k + 1] = a[k];
            a[k] = null;
            st.T += 1;
            st.sw++;
            R.snap(`Evet → ${tag(a[k + 1])} bir sağa kayar: D[${k + 1}] = D[${k}].`, 5, { held: ekle, heldAt: k, done: part, mk: { [k + 1]: 'swap' } });
            k--;
            st.T += 1;
          }
          a[k + 1] = ekle;
          st.T += 1;
          const why = k < 0 ? 'k = −1 (başa gelindi)' : `${esc(ekle.t)} > ${esc(a[k].t)}`;
          R.snap(`Hayır (${why}) → ekle boşluğa yerleşir: D[${k + 1}] = ${tag(ekle)}.`, 6, { done: range(0, i), mk: { [k + 1]: 'key' } });
          st.T += 1;
        }
        R.snap(`<b>Sıralandı!</b> T(n) = ${st.T} işlem (n = ${n}).`, [], { all: true });
        return R.f;
      },
    });

  // ------------------------------------------------------------ seçmeli (hocanın kodu)
  V.reg.selection = (box, init) =>
    sortWidget(box, init, {
      title: 'Secmeli',
      code: [
        'Secmeli(D, n)',
        '  for (i = 0; i < n-1; i++)',
        '     enk = D[n-1];  indis = n-1    // EN SONDAKI en kucuk kabul',
        '     for (j = i; j < n-1; j++)',
        '        if (D[j] < enk)',
        '           enk = D[j];  indis = j',
        '     D[indis] = D[i]               // bastaki en kucugun yerine',
        '     D[i] = enk                    // en kucuk basa',
      ],
      stats: [['cmp', 'Karşılaştırma'], ['sw', 'Yer değiştirme'], ST_T],
      legend: [LEG.min, LEG.cmp, LEG.swap, LEG.done],
      presets: [
        ['En iyi durum', (n) => Array.from({ length: n }, () => V.item('5')), 'Tüm elemanlar eşit: if içine hiç girilmez'],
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
        R.snap('Her turda kalanlar içinden en küçük <b>seçilir</b> ve başa konur.', 2);
        for (let i = 0; ; i++) {
          st.T += 1;
          if (!(i < n - 1)) break;
          const done = range(0, i - 1);
          let enk = a[n - 1];
          let indis = n - 1;
          st.T += 2;
          R.snap(`Tur ${i + 1}: başlangıç en küçüğü <b>en sondaki</b> eleman: enk = D[${n - 1}] = ${tag(enk)}.`, 3, { done, mk: { [n - 1]: 'min' }, ptr: { [i]: 'i', [n - 1]: 'indis' } });
          let j = i;
          st.T += 1;
          while (true) {
            st.T += 1;
            if (!(j < n - 1)) break;
            st.T += 1;
            st.cmp++;
            R.snap(`D[${j}] = ${tag(a[j])} < enk = ${tag(enk)} ?`, 5, { done, mk: { [indis]: 'min', [j]: 'cmp' }, ptr: { [j]: 'j', [indis]: 'indis' } });
            if (C(a[j], enk) < 0) {
              enk = a[j];
              indis = j;
              st.T += 2;
              ifIn++;
              R.snap(`Evet → yeni en küçük: enk = ${tag(enk)}, indis = ${j}.`, 6, { done, mk: { [indis]: 'min' }, ptr: { [indis]: 'indis' } });
            }
            j++;
            st.T += 1;
          }
          const x = a[i];
          a[indis] = x;
          a[i] = enk;
          st.T += 2;
          st.sw++;
          const m =
            indis === i
              ? `En küçük ${tag(enk)} zaten D[${i}]'${V.eks(i, 'de')}; yer değiştirme kendisiyle yapılır.`
              : `D[${indis}] = D[${i}] (${tag(x)}), D[${i}] = enk (${tag(enk)}) → en küçük başa geçti.`;
          R.snap(m, [7, 8], { done: range(0, i), mk: indis === i ? { [i]: 'done' } : { [i]: 'swap', [indis]: 'swap' } });
          st.T += 1;
        }
        R.snap(`<b>Sıralandı!</b> T(n) = ${st.T} işlem (n = ${n}). if içi ${ifIn} kez çalıştı (üst sınır n(n−1)/2 = ${(n * (n - 1)) / 2}).`, [], { all: true });
        return R.f;
      },
    });

  // ------------------------------------------------------------ kabarcık
  V.reg.bubble = (box, init) =>
    sortWidget(box, init, {
      title: 'Kabarcik',
      code: [
        'Kabarcik(D, n)',
        '  for (hareket = 0; hareket < n-1; hareket++)   // dalga',
        '     for (k = 0; k < n-1-hareket; k++)        // komsular',
        '        if (D[k] > D[k+1])',
        '           gecici = D[k];  D[k] = D[k+1];  D[k+1] = gecici',
      ],
      stats: [['cmp', 'Karşılaştırma'], ['sw', 'Yer değiştirme'], ST_T],
      legend: [LEG.cmp, LEG.swap, LEG.done],
      presets: [
        ['En iyi durum', asc, 'Küçükten büyüğe sıralı: if içine hiç girilmez'],
        ['En kötü durum', desc, 'Büyükten küçüğe sıralı: her karşılaştırmada yer değiştirme'],
      ],
      run(items) {
        const R = new Rec(items);
        const a = R.a;
        const n = a.length;
        const st = (R.st = { cmp: 0, sw: 0, T: 0 });
        st.T += 1;
        R.snap('Her dalga hareketinde komşular karşılaştırılır; büyük olan sağa geçer.', 2);
        for (let h = 0; ; h++) {
          st.T += 1;
          if (!(h < n - 1)) break;
          const done = range(n - h, n - 1);
          st.T += 1;
          for (let k = 0; ; k++) {
            st.T += 1;
            if (!(k < n - 1 - h)) break;
            st.T += 1;
            st.cmp++;
            R.snap(`Dalga ${h + 1}: D[${k}] = ${tag(a[k])} > D[${k + 1}] = ${tag(a[k + 1])} ?`, 4, { done, mk: { [k]: 'cmp', [k + 1]: 'cmp' }, ptr: { [k]: 'k' } });
            if (C(a[k], a[k + 1]) > 0) {
              [a[k], a[k + 1]] = [a[k + 1], a[k]];
              st.T += 3;
              st.sw++;
              R.snap(`Evet → yer değiştir (3 atama): ${tag(a[k + 1])} sağa geçti.`, 5, { done, mk: { [k]: 'swap', [k + 1]: 'swap' } });
            }
            st.T += 1;
          }
          R.snap(`Dalga ${h + 1} bitti: ${tag(a[n - 1 - h])} en sona (D[${n - 1 - h}]) yerleşti.`, 2, { done: range(n - 1 - h, n - 1) });
          st.T += 1;
        }
        R.snap(`<b>Sıralandı!</b> T(n) = ${st.T} işlem (n = ${n}).`, [], { all: true });
        return R.f;
      },
    });

  // ------------------------------------------------------------ birleşmeli
  V.reg.merge = (box, init) =>
    sortWidget(box, init, {
      title: 'Birlesmeli + Birlestir',
      code: [
        'Birlesmeli(D, ilk, son)',
        '  if (ilk < son)',
        '     p = (ilk + son) / 2          // asagi yuvarlanir',
        '     Birlesmeli(D, ilk, p)',
        '     Birlesmeli(D, p+1, son)',
        '     Birlestir(D, ilk, p, son)',
        'Birlestir(D, ilk, p, son)',
        '  i = ilk;  j = p+1;  t = 0',
        '  while (i <= p && j <= son)',
        '     if (D[i] <= D[j]) G[t++] = D[i++]',
        '     else              G[t++] = D[j++]',
        '  while (i <= p)   G[t++] = D[i++]',
        '  while (j <= son) G[t++] = D[j++]',
        "  G'yi D[ilk..son]'a kopyala",
      ],
      stats: [['cmp', 'Karşılaştırma'], ['cp', 'Kopyalama'], ['d', 'Özyineleme derinliği'], ['md', 'En derin']],
      legend: [LEG.cmp, ['aux', "G'ye yazılan"], ['ghost', 'Taşındı (boş)'], ['part', 'Sıralı parça'], LEG.done],
      presets: [['Sıralı', asc], ['Ters sıralı', desc]],
      run(items) {
        const R = new Rec(items);
        const a = R.a;
        const n = a.length;
        const st = (R.st = { cmp: 0, cp: 0, d: 0, md: 0 });
        const sortedParts = new Set();
        const partsArr = () => [...sortedParts];
        const rec = (ilk, son, d) => {
          st.d = d;
          st.md = Math.max(st.md, d);
          if (ilk >= son) {
            sortedParts.add(ilk);
            R.snap(`Birlesmeli(D, ${ilk}, ${son}): tek eleman → zaten sıralı, geri dön.`, 2, { range: [ilk, son], done: partsArr() });
            return;
          }
          const p = Math.floor((ilk + son) / 2);
          R.snap(`Birlesmeli(D, ${ilk}, ${son}): p = (${ilk} + ${son}) / 2 = <b>${p}</b> → sol [${ilk}..${p}], sağ [${p + 1}..${son}]`, 3, {
            range: [ilk, son],
            ptr: { [p]: 'p' },
            done: partsArr(),
          });
          rec(ilk, p, d + 1);
          rec(p + 1, son, d + 1);
          st.d = d;
          merge(ilk, p, son);
        };
        const merge = (ilk, p, son) => {
          const aux = new Array(n).fill(null);
          let i = ilk,
            j = p + 1,
            t = 0;
          range(ilk, son).forEach((x) => sortedParts.delete(x));
          const ptr = () => {
            const o = {};
            if (i <= p) o[i] = 'i';
            if (j <= son) o[j] = (o[j] ? o[j] + ',' : '') + 'j';
            return o;
          };
          R.snap(`Birlestir(D, ${ilk}, ${p}, ${son}): sıralı iki parça ilk elemanları karşılaştırılarak G'de birleşir.`, 8, { range: [ilk, son], aux: aux.slice(), ptr: ptr() });
          const take = (fromI, line) => {
            const k = fromI ? i : j;
            aux[ilk + t] = a[k];
            a[k] = { g: a[k] };
            t++;
            st.cp++;
            if (fromI) i++;
            else j++;
            return line;
          };
          while (i <= p && j <= son) {
            st.cmp++;
            R.snap(`D[i] = ${tag(a[i])} ≤ D[j] = ${tag(a[j])} ?`, 10, { range: [ilk, son], aux: aux.slice(), mk: { [i]: 'cmp', [j]: 'cmp' }, ptr: ptr() });
            const left = C(a[i], a[j]) <= 0;
            const it = left ? a[i] : a[j];
            const ln = take(left, left ? 10 : 11);
            R.snap(`${left ? 'Evet' : 'Hayır'} → ${tag(it)} G'ye yazıldı.`, ln, { range: [ilk, son], aux: aux.slice(), ptr: ptr() });
          }
          if (i <= p || j <= son) {
            const fromI = i <= p;
            while (i <= p || j <= son) take(fromI, 0);
            R.snap(`Bir parça bitti → diğer parçada kalanlar sırayla G'ye eklenir.`, fromI ? 12 : 13, { range: [ilk, son], aux: aux.slice() });
          }
          range(ilk, son).forEach((x) => {
            a[x] = aux[x];
            sortedParts.add(x);
          });
          R.snap(`G, D[${ilk}..${son}]'a kopyalandı → bu aralık artık sıralı.`, 14, { range: [ilk, son], done: partsArr() });
        };
        R.snap('Böl ve fethet: dizi tek eleman kalana kadar ikiye bölünür, sonra birleştirilir.', 1);
        rec(0, n - 1, 1);
        R.snap('<b>Sıralandı!</b>', [], { all: true });
        return R.f;
      },
    });

  // ------------------------------------------------------------ hızlı sıralama (pivot en sondaki, hocanın tek dizi yöntemi)
  V.reg.quick = (box, init) =>
    sortWidget(box, init, {
      title: 'HizliSirala + Bolumle',
      code: [
        'HizliSirala(D, ilk, son)',
        '  if (ilk < son)',
        '     p = Bolumle(D, ilk, son)',
        '     HizliSirala(D, ilk, p-1)',
        '     HizliSirala(D, p+1, son)',
        'Bolumle(D, ilk, son)              // pivot: en sondaki',
        '  pivot = D[son];  p = son;  i = ilk',
        '  while (i < p)',
        '     if (D[i] > pivot)',
        '        D[p] = D[i];  D[i] = D[p-1];  D[p-1] = pivot;  p = p-1',
        '     else  i = i+1',
        '  return p                        // pivot yerini buldu',
      ],
      stats: [['cmp', 'Karşılaştırma'], ['sw', 'Taşıma (3 adım)'], ['d', 'Özyineleme derinliği'], ['md', 'En derin']],
      legend: [LEG.pivot, LEG.cmp, LEG.swap, ['done', 'Yerini buldu']],
      presets: [
        ['En kötü durum', asc, 'Sıralı dizi + sondaki pivot: pivot hep en büyük, bölme olmaz'],
        ['Ters sıralı', desc],
      ],
      run(items) {
        const R = new Rec(items);
        const a = R.a;
        const n = a.length;
        const st = (R.st = { cmp: 0, sw: 0, d: 0, md: 0 });
        const fixed = new Set();
        const fx = () => [...fixed];
        const qs = (ilk, son, d) => {
          st.d = d;
          st.md = Math.max(st.md, d);
          if (!(ilk < son)) {
            if (ilk === son) {
              fixed.add(ilk);
              R.snap(`HizliSirala(D, ${ilk}, ${son}): tek eleman → yerinde.`, 2, { range: [ilk, son], done: fx() });
            }
            return;
          }
          const pivot = a[son];
          let p = son,
            i = ilk;
          R.snap(`Bolumle(D, ${ilk}, ${son}): pivot = en sondaki = ${tag(pivot)}.`, 7, { range: [ilk, son], done: fx(), mk: { [p]: 'key' }, ptr: { [i]: 'i', [p]: 'p' } });
          while (i < p) {
            st.cmp++;
            R.snap(`D[${i}] = ${tag(a[i])} > pivot ${tag(pivot)} ?`, 9, { range: [ilk, son], done: fx(), mk: { [p]: 'key', [i]: 'cmp' }, ptr: { [i]: 'i', [p]: 'p' } });
            if (C(a[i], pivot) > 0) {
              const x = a[i],
                y = a[p - 1];
              a[p] = x;
              a[i] = y;
              a[p - 1] = pivot;
              p--;
              st.sw++;
              const m =
                i === p
                  ? `Evet → ${tag(x)} pivotun yerine yazıldı, pivot bir sola kaydı.`
                  : `Evet → (1) ${tag(x)} pivotun yerine, (2) pivotun önündeki ${tag(y)} boşalan D[${i}]'${V.eks(i, 'e')}, (3) pivot bir sola kaydı.`;
              R.snap(m, 10, { range: [ilk, son], done: fx(), mk: { [p]: 'key', [p + 1]: 'swap', [i]: i === p ? 'key' : 'swap' }, ptr: { [i]: 'i', [p]: 'p' } });
            } else {
              i++;
              R.snap(`Hayır → küçük eleman yerinde kalır, i = ${i}.`, 11, { range: [ilk, son], done: fx(), mk: { [p]: 'key' }, ptr: { [i]: 'i', [p]: 'p' } });
            }
          }
          fixed.add(p);
          R.snap(`i = p → pivot ${tag(pivot)} sıralamadaki yerini buldu (indis ${p}). Solu küçük, sağı büyük.`, 12, { range: [ilk, son], done: fx() });
          qs(ilk, p - 1, d + 1);
          qs(p + 1, son, d + 1);
        };
        R.snap('Pivottan küçükler sola, büyükler sağa geçer; pivot yerini bulur, sonra iki parça ayrı sıralanır.', 1);
        qs(0, n - 1, 1);
        R.snap('<b>Sıralandı!</b>', [], { all: true });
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
        'Kumeleme(D, n)',
        '  for (i = 0; i < n; i++)            // A) agac olusturma',
        '     HipEkle(H, D[i])',
        '  for (k = n-1; H bos degil; k--)    // B) koparma',
        '     D[k] = H[0]                     // koku kopar, kenara yaz',
        '     KokSil(H)',
        'HipEkle(H, x)',
        "  H'nin sonuna x ekle;  c = son      // zigzag sirasi",
        '  while (c > 0 && H[(c-1)/2] < H[c])',
        '     H[c] <-> H[(c-1)/2];  c = (c-1)/2',
        'KokSil(H)',
        '  H[0] = H[son];  sonu sil;  c = 0',
        "  while (c'nin cocugu var)",
        '     b = buyuk cocuk',
        '     if (H[c] >= H[b]) break',
        '     H[c] <-> H[b];  c = b',
      ],
      stats: [['ph', 'Aşama'], ['cmp', 'Karşılaştırma'], ['sw', 'Yer değiştirme']],
      legend: [['new', 'Yeni eklenen'], LEG.cmp, LEG.swap, ['done', 'Koparılıp yazılan']],
      presets: [['Sıralı', asc], ['Ters sıralı', desc]],
      run(items) {
        const n = items.length;
        const D = items.slice();
        const H = [];
        const f = [];
        const st = { ph: 'A) oluşturma', cmp: 0, sw: 0 };
        const snap = (msg, line, mk) => f.push({ H: H.slice(), D: D.slice(), mk: mk || {}, msg, line, st: Object.assign({}, st) });
        snap('İki aşama: <b>A)</b> hip ağacını oluştur, <b>B)</b> kökü kopararak sırala. (Düğüm ≥ çocukları)', 1);
        for (let i = 0; i < n; i++) {
          const x = D[i];
          D[i] = { g: x };
          H.push(x);
          let c = H.length - 1;
          snap(`HipEkle(${tag(x)}): zigzag sırasına göre en sona eklendi (indis ${c}).`, [3, 8], { [x.id]: 'new' });
          while (c > 0) {
            const par = (c - 1) >> 1;
            st.cmp++;
            snap(`Ebeveyn ${tag(H[par])} < ${tag(H[c])} ?`, 9, { [H[par].id]: 'cmp', [H[c].id]: 'cmp' });
            if (C(H[par], H[c]) < 0) {
              [H[par], H[c]] = [H[c], H[par]];
              st.sw++;
              snap(`Evet → yer değiştir: ${tag(H[par])} yukarı çıktı.`, 10, { [H[par].id]: 'swap', [H[c].id]: 'swap' });
              c = par;
            } else {
              snap('Hayır → hip özelliği sağlanıyor, sonraki veriye geç.', 9);
              break;
            }
          }
        }
        st.ph = 'B) koparma';
        snap('<b>A) tamam:</b> hip ağacı oluştu. Ağacı bırakmak eksik cevap: şimdi <b>B) sıralama</b>.', 4);
        for (let k = n - 1; H.length; k--) {
          const top = H[0];
          D[k] = top;
          const last = H.pop();
          if (H.length) H[0] = last;
          snap(`Kök (en büyük) ${tag(top)} koparıldı → D[${k}]'${V.eks(k, 'e')} yazıldı.`, 5, { [top.id]: 'done' });
          if (!H.length) break;
          snap(`Zigzag sırasına göre son eleman ${tag(last)} köke geldi.`, 12, { [last.id]: 'new' });
          let c = 0;
          while (2 * c + 1 < H.length) {
            let b = 2 * c + 1;
            if (b + 1 < H.length) {
              st.cmp++;
              if (C(H[b + 1], H[b]) > 0) b = b + 1;
            }
            st.cmp++;
            snap(`Büyük çocuk ${tag(H[b])}; ${tag(H[c])} ≥ ${tag(H[b])} ?`, [14, 15], { [H[c].id]: 'cmp', [H[b].id]: 'cmp' });
            if (C(H[c], H[b]) >= 0) {
              snap('Evet → hip özelliği sağlandı.', 15);
              break;
            }
            [H[c], H[b]] = [H[b], H[c]];
            st.sw++;
            snap(`Hayır → büyük çocukla yer değiştir: ${tag(H[b])} aşağı indi.`, 16, { [H[c].id]: 'swap', [H[b].id]: 'swap' });
            c = b;
          }
        }
        st.ph = 'bitti';
        snap('<b>Sıralandı!</b> Koparılan kökler sondan başa yazıldı.', [], {});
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
        'RadiksSirala(D, n)',
        '  d = en uzun elemanin hane sayisi',
        '  tum elemanlari d haneye esitle     // sayida basa 0, kelimede sona A',
        '  for (h = d; h >= 1; h--)           // sagdan sola her hane',
        '     kovalari bosalt',
        '     for (i = 0; i < n; i++)',
        "        kova[ D[i]'nin h. hanesi ].enqueue(D[i])",
        '     j = 0',
        '     for (her kova c, alfabe/rakam sirasiyla)',
        '        while (!kova[c].isEmpty())  D[j++] = kova[c].dequeue()',
        '  eklenen 0/A karakterlerini at',
      ],
      stats: [['h', 'Hane'], ['dq', 'Dağıtma'], ['cl', 'Toplama']],
      legend: [['cmp', 'İşlenen hane'], ['pad', 'Eklenen 0 / A']],
      presets: [
        ['Ders: sayılar', () => '275,087,426,061,509,170,677,503'.split(',').map(V.item)],
        ['Ders: kelimeler', () => 'Ahmet,Ali,Ayşe,Veli,Mehmet,Serkan'.split(',').map(V.item)],
      ],
      run(items) {
        const words = isWords(items);
        const d = Math.max(...items.map((x) => x.t.length));
        const its = items.map((x) => ({ id: x.id, t: x.t, p: words ? x.t + 'A'.repeat(d - x.t.length) : x.t.padStart(d, '0'), pad: d - x.t.length, words }));
        const keys = words ? V.ALPHA.filter((c) => its.some((x) => x.p.includes(c))) : '0123456789'.split('');
        const f = [];
        const st = { h: '-', dq: 0, cl: 0 };
        let D = its.slice();
        let B = new Map(keys.map((k) => [k, []]));
        const snap = (msg, line, pos, act) =>
          f.push({ D: D.slice(), B: new Map([...B].map(([k, v]) => [k, v.slice()])), pos, act, msg, line, st: Object.assign({}, st), keys });
        snap(
          words
            ? `En uzun kelime ${d} harf → kısa kelimelerin <b>sonuna A</b> eklenir (sözlük sırası bozulmaz).`
            : `En uzun sayı ${d} hane → kısa sayıların <b>başına 0</b> eklenir (değer değişmez).`,
          [2, 3],
          -1
        );
        for (let h = d - 1; h >= 0; h--) {
          st.h = `${d - h}. geçiş`;
          B = new Map(keys.map((k) => [k, []]));
          snap(`${d - h}. geçiş: ${words ? 'sağdan ' + (d - h) + '. harf' : ['birler', 'onlar', 'yüzler', 'binler', 'on binler'][d - 1 - h] || d - h + '. hane'} basamağına göre kovalara dağıt.`, [4, 5], h);
          for (let i = 0; i < D.length; i++) {
            const it = D[i];
            const c = it.p[h];
            B.get(c).push(it);
            D[i] = null;
            st.dq++;
            snap(`${esc(it.p)} → <b>${esc(c)}</b> kovasına (sona) eklendi.`, 7, h, it.id);
          }
          let j = 0;
          keys.forEach((k) => {
            const q = B.get(k);
            if (!q.length) return;
            while (q.length) {
              D[j++] = q.shift();
              st.cl++;
            }
            snap(`<b>${esc(k)}</b> kovası geliş sırasıyla (kuyruk) D'ye toplandı.`, [9, 10], h);
          });
          snap(`${d - h}. geçiş bitti: ${D.map((x) => esc(x.p)).join(', ')}`, 4, h);
        }
        snap(`<b>Sıralandı!</b> Eklenen ${words ? 'A' : '0'}'lar atılır: ${D.map((x) => esc(x.t)).join(', ')}`, 11, -1);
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
