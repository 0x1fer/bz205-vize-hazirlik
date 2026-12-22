/* BZ205: Dijkstra, hashing ve Huffman. */
(function () {
  'use strict';
  const V = window.BZV;
  const { esc, el } = V;
  const distance = (value) => (Number.isFinite(value) ? value : '∞');
  let graphId = 0;

  // rule 'standard': bütün geçicilerin en küçüğü (eşitse önce J). rule 'neighbors': yalnız J;
  // J boşsa bekleyen en küçük geçiciye geri dönülür (hoca, video 21 33:39).
  function dijkstraFrames(nodes, edges, source, rule) {
    const d = Object.fromEntries(nodes.map((node) => [node, Infinity]));
    const pred = Object.fromEntries(nodes.map((node) => [node, null]));
    const known = new Set([source]);
    const outgoing = new Map(nodes.map((node) => [node, []]));
    edges.forEach((edge) => outgoing.get(edge.from).push(edge));
    const frames = [];
    let J = [];
    function record(line, msg, current = null, active = null) {
      frames.push({
        line, msg, code: rule, current, active, J: [...J], d: { ...d }, pred: { ...pred },
        known: [...known], st: { known: known.size },
      });
    }
    // Eşit mesafede etiketi sonda olan kazanır (nodes küçükten büyüğe sıralı).
    const smallest = (list) => list.reduce((best, node) => best === null || d[node] <= d[best] ? node : best, null);

    d[source] = 0;
    record(1, `Başlangıç <b>${esc(source)}</b> (0,p) olur. Diğer bütün düğümler (∞,t).`, source);
    let current = source;
    while (current !== null) {
      const out = outgoing.get(current).filter(({ to }) => !known.has(to));
      J = nodes.filter((node) => out.some(({ to }) => to === node));
      record(3, J.length
        ? `i = <b>${esc(current)}</b>. Etiketi t olan komşuları: J = {${J.map(esc).join(', ')}}.`
        : `i = <b>${esc(current)}</b>. Geçici komşusu yok, J boş.`, current);
      for (const edge of out) {
        const { from, to, weight } = edge;
        const old = d[to], candidate = d[from] + weight;
        const formula = `yeni d<sub>${esc(to)}</sub> = min{${distance(old)}, ${d[from]} + ${weight}} = ${Math.min(old, candidate)}`;
        if (candidate < old) {
          d[to] = candidate;
          pred[to] = from;
          record(5, `${formula}. Küçüldü, önceki = ${esc(from)}.`, current, edge);
        } else {
          record(4, `${formula}. Küçülmedi, etiket aynı kalır.`, current, edge);
        }
      }
      const waiting = nodes.filter((node) => !known.has(node) && d[node] < Infinity);
      let pool = waiting, why = 'Bütün geçicilerin en küçüğü';
      if (rule === 'neighbors') {
        pool = J.length ? J : waiting;
        why = J.length ? 'J içindeki en küçük' : 'J boş, geride bekleyenlere dönülür. En küçüğü';
      }
      let next = smallest(pool);
      if (next !== null) next = smallest(pool.filter((node) => d[node] === d[next] && J.includes(node))) ?? next;
      if (next !== null) {
        const list = pool.map((node) => `${esc(node)} (${d[node]})`).join(', ');
        known.add(next);
        J = [];
        record(7, `Adaylar: ${list}. ${why} <b>${esc(next)}</b>, kalıcı oldu: (${d[next]},p).`, next);
      }
      current = next;
    }
    const remaining = nodes.filter((node) => !known.has(node));
    remaining.forEach((node) => known.add(node));
    record(8, remaining.length
      ? `Sonlu mesafeli geçici kalmadı. Ulaşılamayanlar (∞,p) yapılır: ${remaining.map(esc).join(', ')}.`
      : 'Bütün düğümler kalıcı, algoritma durur. Yollar için önceki sütununu geriye doğru izle.');
    return frames;
  }

  V.reg.dijkstra = (host, input) => {
    // "kaynak;a>b:ağırlık,...[;düğüm@x/y düğüm@x/y]"  (konum verilmezse çembere dizilir)
    const [source, edgeList = '', layout = ''] = input.split(';').map((part) => part.trim());
    const edges = edgeList.split(',').filter(Boolean).map((entry) => {
      const [from, to, weight] = entry.split(/[>:]/).map((part) => part.trim());
      if (!from || !to || !weight || !Number.isFinite(Number(weight)) || Number(weight) < 0) {
        throw new Error('Dijkstra kenarı, a>b:ağırlık biçiminde ve ağırlığı negatif olmayan bir değer olmalıdır.');
      }
      return { from, to, weight: Number(weight) };
    });
    const labels = [...new Set([source, ...edges.flatMap(({ from, to }) => [from, to])])];
    const ranks = new Map(labels.map((label) => [label, V.item(label)]));
    const nodes = labels.sort((a, b) => V.cmp(ranks.get(a), ranks.get(b)));
    const positions = new Map(nodes.map((node, i) => {
      const angle = (2 * Math.PI * i) / nodes.length;
      return [node, [165 - 124 * Math.cos(angle), 115 - 85 * Math.sin(angle)]];
    }));
    layout.split(/\s+/).filter(Boolean).forEach((entry) => {
      const [node, xy] = entry.split('@');
      positions.set(node, xy.split('/').map(Number));
    });
    const marker = `bz-dijkstra-arrow-${++graphId}`;
    const rules = { standard: 'Bütün geçicilerden', neighbors: "Hocanın kuralı: yalnız J'den" };
    const code = Object.fromEntries(Object.keys(rules).map((rule) => [rule, [
      's: (0,p), diğerleri: (∞,t), i = s',
      'tekrarla:',
      "  J = i'nin etiketi t olan komşuları",
      "  J'deki her j için: d[i] + c[i,j] < d[j] ise",
      '    d[j] = d[i] + c[i,j], önceki[j] = i',
      rule === 'standard' ? "  k = etiketi t olanlardan d'si en küçük" : "  k = J içinden d'si en küçük",
      '  etiket[k] = p, i = k',
      'k yoksa dur, kalan t etiketlerini p yap',
    ]]));

    const player = new V.Player(host, {
      stageClass: 'final-dijkstra',
      stats: [['known', 'Kalıcı düğüm']],
      legend: [['cmp', 'Şu anki (i)'], ['new', 'J (geçici komşu)'], ['fin', 'Kalıcı (p)']],
      code,
      codeTitles: rules,
      render(frame, _duration, p) {
        const permanent = (node) => frame.known.includes(node);
        const label = (node) => `(${distance(frame.d[node])},${permanent(node) ? 'p' : 't'})`;
        const arrows = edges.map((edge) => {
          const [x, y] = positions.get(edge.from);
          const [tx, ty] = positions.get(edge.to);
          const length = Math.hypot(tx - x, ty - y) || 1;
          const style = frame.active === edge ? 'look' : frame.pred[edge.to] === edge.from ? 'tree' : '';
          const ux = (tx - x) / length, uy = (ty - y) / length;
          // Yönsüz kenar (aynı ağırlıkla iki ok) tek ağırlık yazısı alır.
          const twin = edges.slice(0, edges.indexOf(edge)).some((other) =>
            other.from === edge.to && other.to === edge.from && other.weight === edge.weight);
          return `<line class="ge ${style}" x1="${x + 17 * ux}" y1="${y + 17 * uy}" ` +
            `x2="${tx - 18 * ux}" y2="${ty - 18 * uy}" marker-end="url(#${marker}${style && `-${style}`})"/>` + (twin ? '' :
            `<text class="final-weight" x="${(x + tx) / 2 - 11 * uy}" y="${(y + ty) / 2 + 11 * ux + 4}">${edge.weight}</text>`);
        }).join('');
        const circles = nodes.map((node) => {
          const [x, y] = positions.get(node);
          const style = node === frame.current ? 'cmp' : frame.J.includes(node) ? 'new' : permanent(node) ? 'fin' : '';
          return `<g class="gn ${style}"><circle cx="${x}" cy="${y}" r="16"/><text x="${x}" y="${y + 5}">${esc(node)}</text></g>`;
        }).join('');
        const rows = nodes.map((node) =>
          `<tr><th scope="row">${esc(node)}</th><td>${label(node)}</td>` +
          `<td>${esc(frame.pred[node] ?? '—')}</td></tr>`).join('');
        p.stage.innerHTML = `<svg class="g-svg" viewBox="0 0 330 230" role="img" aria-label="Yönlü ağırlıklı graf">` +
          '<defs>' + [['', ''], ['-look', 'var(--v-cmp)'], ['-tree', 'var(--v-done)']].map(([suffix, fill]) =>
            `<marker id="${marker}${suffix}" viewBox="0 0 10 10" refX="10" refY="5" markerWidth="12" markerHeight="12" markerUnits="userSpaceOnUse" orient="auto">` +
            `<path class="ga"${fill && ` style="fill:${fill}"`} d="M0,0 L10,5 L0,10 z"/></marker>`).join('') + '</defs>' + arrows + circles + '</svg>' +
          '<table class="final-table" aria-label="Dijkstra durum tablosu"><thead><tr>' +
          '<th scope="col">Düğüm</th><th scope="col">(mesafe, durum)</th><th scope="col">Önceki</th>' +
          `</tr></thead><tbody>${rows}</tbody></table>`;
      },
    });
    const field = el('label', 'viz-row final-method');
    const select = el('select', 'viz-in');
    for (const [rule, title] of Object.entries(rules)) {
      const option = el('option', '', title);
      option.value = rule;
      select.append(option);
    }
    const show = () => player.load(dijkstraFrames(nodes, edges, source, select.value), false);
    select.value = 'standard';
    select.onchange = show;
    field.append(el('span', 'viz-lbl', "Sıradaki i'yi seçme"), select);
    player.ops.append(field);
    show();
  };

  const mod = (n, m) => ((n % m) + m) % m;
  const DEL = 'DEL';
  // Üç açık adresleme yöntemi yalnız f(i) ile ayrılır (slayt 16). chain-*: ayrı zincirleme.
  const hashMethods = {
    linear: { label: 'Doğrusal araştırma', f: (i) => i, show: (i) => `${i}`, line: 'L = (h + i) mod m' },
    quadratic: { label: 'Karesel araştırma', f: (i) => i * i, show: (i) => `${i}²`, line: 'L = (h + i²) mod m' },
    double: { label: 'Çift hashing', f: (i, step) => i * step, show: (i, step) => `${i}·${step}`, line: 'L = (h + i·h₂) mod m' },
    'chain-head': { label: 'Zincirin başına (slayt)', chain: true, head: true },
    'chain-tail': { label: 'Zincirin sonuna (hoca)', chain: true },
  };

  // op: { type: 'insert' } | { type: 'find', key } | { type: 'del', key, then }
  function openFrames(m, r, keys, method, op) {
    const T = Array(m).fill(null);
    const step = (key) => r - mod(key, r);
    const two = method === hashMethods.double;
    const frames = [];
    let looks = 0, placed = 0, trail = [];
    const record = (code, line, msg, mark = '') =>
      frames.push({ code, line, msg, mark, trail: [...trail], table: [...T], st: { placed, looks } });
    const home = (key) => `h = ${key} mod ${m} = <b>${mod(key, m)}</b>` +
      (two ? `, h₂ = ${r} − (${key} mod ${r}) = <b>${step(key)}</b>` : '');
    const cell = (key, i) => mod(mod(key, m) + method.f(i, step(key)), m);
    const formula = (key, i) => `i = ${i}: (${mod(key, m)} + ${method.show(i, step(key))}) mod ${m} = <b>${cell(key, i)}</b>. `;

    function insert(key, log) {
      trail = [];
      if (log) record('insert', 1, `Sıradaki anahtar <b>${key}</b>. ${home(key)}.`);
      for (let i = 0; i < m; i++) {
        const L = cell(key, i);
        looks++;
        trail.push(L);
        if (T[L] === null) {
          if (log) record('insert', [3, 4], `${formula(key, i)}${L}. hücre boş.`);
          T[L] = key;
          placed++;
          if (log) record('insert', 5, `<b>${key}</b>, ${L}. hücreye yerleşti. ${trail.length} hücreye bakıldı.`, 'ok');
          return;
        }
        if (log) record('insert', [3, 4], `${formula(key, i)}${L}. hücre dolu (${T[L]}), i artar.`);
      }
      if (log) record('insert', 6, `<b>${key}</b> için ${m} denemede boş hücre bulunamadı.`);
    }
    function find(key) {
      trail = [];
      record('find', 1, `Aranan <b>${key}</b>. ${home(key)}.`);
      for (let i = 0; i < m; i++) {
        const L = cell(key, i);
        looks++;
        trail.push(L);
        if (T[L] === key) {
          record('find', [3, 4], `${formula(key, i)}<b>${key}</b> bulundu. ${trail.length} hücreye bakıldı.`, 'ok');
          return L;
        }
        if (T[L] === null) {
          record('find', [3, 5], `${formula(key, i)}${L}. hücre boş. <b>${key}</b> tabloda yok.`);
          return -1;
        }
        record('find', [3, 4], formula(key, i) + (T[L] === DEL
          ? 'DELETED boş sayılmaz, aramaya devam.' : `Burada ${T[L]} var, i artar.`));
      }
      record('find', 6, `Bütün denemeler bitti. <b>${key}</b> tabloda yok.`);
      return -1;
    }

    if (op.type === 'insert') {
      record('insert', [], `Boş tablo, m = ${m}. Eklenecek anahtarlar: ${keys.join(', ')}.`);
      keys.forEach((key) => insert(key, true));
      trail = [];
      record('insert', [], `Bitti. ${placed} anahtar için toplam <b>${looks}</b> kez hücreye bakıldı.`);
      return frames;
    }
    keys.forEach((key) => insert(key, false));
    looks = 0;
    trail = [];
    record('find', [], op.type === 'find' ? `Dolu tabloda <b>${op.key}</b> aranacak.` : `Önce <b>${op.key}</b> silinecek, sonra <b>${op.then}</b> aranacak.`);
    const L = find(op.key);
    if (op.type === 'del' && L >= 0) {
      T[L] = DEL;
      placed--;
      trail = [L];
      record('del', 2, `${L}. hücre boşaltılmaz, DELETED yazılır. Boşaltılsaydı araştırma sırası bozulurdu.`);
      find(op.then);
    }
    return frames;
  }

  function chainFrames(m, keys, method, op) {
    const T = Array.from({ length: m }, () => []);
    const frames = [];
    let looks = 0, placed = 0;
    const record = (code, line, msg, bucket = -1, key = null, mark = '') =>
      frames.push({ code, line, msg, bucket, key, mark, chains: T.map((z) => [...z]), st: { placed, looks } });
    const put = (key) => { placed++; T[mod(key, m)][method.head ? 'unshift' : 'push'](key); };
    const list = (b) => T[b].join(' → ') || 'NULL';
    function find(key) {
      const b = mod(key, m);
      record('find', 1, `Aranan <b>${key}</b>. ${key} mod ${m} = <b>${b}</b>. Yalnız ${b}. kovanın zincirine bakılır.`, b);
      for (const other of T[b]) {
        looks++;
        if (other === key) {
          record('find', 4, `<b>${key}</b> bulundu.`, b, key, 'ok');
          return b;
        }
        record('find', [4, 5], `Burada ${other} var. Sonraki düğüme geç.`, b, other);
      }
      record('find', 6, `Zincir bitti (NULL). <b>${key}</b> tabloda yok.`, b);
      return -1;
    }
    if (op.type === 'insert') {
      record('insert', [], `Boş tablo, ${m} kova. Eklenecek anahtarlar: ${keys.join(', ')}.`);
      for (const key of keys) {
        const b = mod(key, m), empty = !T[b].length;
        record('insert', [1, 2], `${key} mod ${m} = <b>${b}</b>. ${b}. kova ${empty ? 'boş' : `dolu (${list(b)}), çarpışma`}.`, b);
        put(key);
        record('insert', empty ? 3 : 5, empty ? `<b>${key}</b> ile yeni liste başladı.`
          : `<b>${key}</b> listenin ${method.head ? 'başına' : 'sonuna'} eklendi: ${list(b)}.`, b, key, 'ok');
      }
      record('insert', [], `Bitti. En uzun zincir ${Math.max(...T.map((z) => z.length))} elemanlı.`);
      return frames;
    }
    keys.forEach(put);
    record('find', [], op.type === 'find' ? `Dolu tabloda <b>${op.key}</b> aranacak.` : `Önce <b>${op.key}</b> silinecek, sonra <b>${op.then}</b> aranacak.`);
    const b = find(op.key);
    if (op.type === 'del' && b >= 0) {
      T[b].splice(T[b].indexOf(op.key), 1);
      placed--;
      record('del', 2, `<b>${op.key}</b> listeden çıkarıldı, bağlantı düzeltildi: ${list(b)}. Bayrak gerekmez.`, b);
      find(op.then);
    }
    return frames;
  }

  // "m;R;anahtarlar;yöntem,yöntem[;find:K][;del:K>L]"  (ilk yöntem açılışta seçilidir)
  V.reg.hash = (host, input) => {
    const [sizeText, rText, values = '', methodText = 'linear,quadratic,double', ...extra] = input.split(';').map((part) => part.trim());
    const size = Number(sizeText), r = Number(rText);
    const keys = values ? values.split(',').map((key) => key.trim() ? Number(key) : NaN) : [];
    if (!Number.isInteger(size) || size < 2 || !Number.isInteger(r) || r < 2 || r >= size || !keys.every(Number.isSafeInteger)) {
      throw new Error('Hash örneğinde tablo boyutu, R ve anahtarlar tamsayı olmalıdır; 2 ≤ R < m.');
    }
    const methods = methodText.split(',').map((name) => name.trim());
    const ops = [{ type: 'insert', label: 'Anahtarları ekle' }, ...extra.filter(Boolean).map((entry) => {
      const [type, rest] = entry.split(':');
      const [key, then] = rest.split('>').map(Number);
      return type === 'find' ? { type, key, label: `Ara: ${key}` } : { type, key, then, label: `Sil: ${key}, sonra ara: ${then}` };
    })];
    const codes = {}, titles = {};
    for (const name of methods) {
      const method = hashMethods[name];
      const sets = method.chain ? {
        insert: ['b = K mod m', 'if (T[b] == NULL)', '  T[b] = K (yeni liste)', 'else',
          method.head ? "  K'yı listenin başına ekle" : "  K'yı listenin sonuna ekle"],
        find: ['b = K mod m, currNode = T[b]', 'while (currNode != NULL)', '  data ile K karşılaştır', '  if (data == K) bulundu',
          '  currNode = currNode->next', 'NULL görüldü: K yok'],
        del: ["K'yı zincirde ara", 'düğümü listeden çıkar'],
      } : {
        insert: [name === 'double' ? 'h = K mod m, h₂ = R − (K mod R)' : 'h = K mod m', 'for i = 0 to m-1', `  ${method.line}`,
          '  if (T[L] boş)', '    T[L] = K, dur', 'boş hücre bulunamadı'],
        find: [name === 'double' ? 'h = K mod m, h₂ = R − (K mod R)' : 'h = K mod m', 'for i = 0 to m-1', `  ${method.line}`,
          '  if (T[L] == K) bulundu', '  if (T[L] boş) K yok', 'denemeler bitti, K yok'],
        del: ['L = Ara(K)', 'T[L] = DELETED'],
      };
      for (const [kind, lines] of Object.entries(sets)) {
        codes[`${name}/${kind}`] = lines;
        titles[`${name}/${kind}`] = `${{ insert: 'Ekle', find: 'Ara', del: 'Sil' }[kind]} · ${method.label}`;
      }
    }

    const player = new V.Player(host, {
      stageClass: 'final-hash',
      stats: [['placed', 'Tablodaki anahtar'], ['looks', hashMethods[methods[0]].chain ? 'Bakılan düğüm' : 'Bakılan hücre']],
      legend: [['cmp', hashMethods[methods[0]].chain ? 'Bakılan kova veya düğüm' : 'Bakılan hücre'], ['fin', 'Yerleşen veya bulunan']],
      code: codes,
      codeTitles: titles,
      render(frame, _duration, p) {
        if (frame.chains) {
          p.stage.innerHTML = '<ol class="final-chains" aria-label="Kovalar ve zincirleri">' + frame.chains.map((chain, b) =>
            `<li class="${b === frame.bucket ? 'on' : ''}"><span>${b}</span>` + (chain.length ? chain.map((key) =>
              `<i aria-hidden="true">→</i><b class="${b === frame.bucket && key === frame.key ? (frame.mark ? 'placed' : 'probe') : ''}">${key}</b>`).join('')
              : '<em>NULL</em>') + '</li>').join('') + '</ol>';
          return;
        }
        const last = frame.trail[frame.trail.length - 1];
        p.stage.innerHTML = '<ol class="final-slots" aria-label="Hash tablosu">' + frame.table.map((key, index) => {
          const tries = frame.trail.flatMap((L, i) => L === index ? [i] : []);
          const style = !tries.length ? '' : index === last && frame.mark ? 'placed' : 'probe';
          const note = tries.length && !frame.code.endsWith('/del') ? `i=${tries.join(',')}` : '&nbsp;';
          return `<li class="${style}${key === DEL ? ' deleted' : ''}" aria-label="${index}. hücre: ${key === DEL ? 'DELETED' : key ?? 'boş'}">` +
            `<span>${index}</span><b>${key ?? '—'}</b><small>${note}</small></li>`;
        }).join('') + '</ol>';
      },
    });

    const pick = (label, entries) => {
      const field = el('label', 'viz-row final-method');
      const select = el('select', 'viz-in');
      entries.forEach(([value, title]) => {
        const option = el('option', '', esc(title));
        option.value = value;
        select.append(option);
      });
      field.append(el('span', 'viz-lbl', label), select);
      player.ops.append(field);
      select.onchange = show;
      return select;
    };
    const methodPick = pick(hashMethods[methods[0]].chain ? 'Ekleme yeri' : 'Yöntem', methods.map((name) => [name, hashMethods[name].label]));
    const opPick = pick('İşlem', ops.map((op, i) => [String(i), op.label]));
    function show() {
      const name = methodPick.value, method = hashMethods[name], op = ops[Number(opPick.value)];
      const frames = method.chain ? chainFrames(size, keys, method, op) : openFrames(size, r, keys, method, op);
      player.load(frames.map((frame) => ({ ...frame, code: `${name}/${frame.code}` })), false);
    }
    show();
  };

  // ------------------------------------------------------------------ Huffman
  // Yerleşim ve eşitlik kuralı frag/uret_huffman.py ile aynıdır: eşit frekansta tablo sırası,
  // yeni ağaç eşitlerin arkasına, ilk çıkan sola (0), ikinci çıkan sağa (1).
  const ALPHABET = 'AaBbCcÇçDdEeFfGgĞğHhIıİiJjKkLlMmNnOoÖöPpRrSsŞşTtUuÜüVvYyZz';
  const charName = (ch) => ({ ' ': 'sp', '\n': 'nl' }[ch] ?? ch);
  const isLeaf = (node) => !node.left && !node.right;

  function countChars(names, given) {
    const freq = new Map();
    names.forEach((ch) => freq.set(ch, (freq.get(ch) || 0) + 1));
    const rank = (ch) => (given ? given.indexOf(ch) : ALPHABET.includes(ch) ? ALPHABET.indexOf(ch) : 999);
    return [...freq].sort((a, b) => rank(a[0]) - rank(b[0]));
  }

  // opts.newFirst: yeni ağaç eşitlerin önüne. opts.slide: slayt 12-17'deki sol/sağ yerleşimi.
  function huffmanBuild(table, opts = {}) {
    const queue = [], steps = [], rank = new Map(table.map(([ch], i) => [ch, i]));
    const insert = (tree) => {
      let i = 0;
      while (i < queue.length && (queue[i].weight < tree.weight || (queue[i].weight === tree.weight && !opts.newFirst))) i++;
      queue.splice(i, 0, tree);
      return i;
    };
    table.forEach(([label, weight]) => {
      let i = 0;
      while (i < queue.length && queue[i].weight <= weight) i++;
      queue.splice(i, 0, { label, weight });
    });
    const start = [...queue];
    while (queue.length > 1) {
      const before = [...queue];
      let [left, right] = queue.splice(0, 2);
      if (opts.slide) {
        const swap = isLeaf(left) && isLeaf(right) ? rank.get(left.label) > rank.get(right.label)
          : isLeaf(left) !== isLeaf(right) ? isLeaf(left) : left.weight < right.weight;
        if (swap) [left, right] = [right, left];
      }
      const tree = { label: `T${steps.length + 1}`, weight: left.weight + right.weight, left, right };
      const at = insert(tree);
      steps.push({ before, left, right, tree, at, after: [...queue] });
    }
    return { start, steps, root: queue[0] };
  }

  function huffmanCodes(node, path = '', out = new Map()) {
    if (isLeaf(node)) return out.set(node.label, path || '0');
    if (node.left) huffmanCodes(node.left, path + '0', out);
    if (node.right) huffmanCodes(node.right, path + '1', out);
    return out;
  }

  function treeFromCodes(codes) {
    const root = { label: '', weight: null };
    for (const [ch, code] of codes) {
      let node = root;
      [...code].forEach((bit, i) => {
        const side = bit === '0' ? 'left' : 'right';
        node = node[side] = node[side] || { label: i === code.length - 1 ? ch : '', weight: null };
      });
    }
    return root;
  }

  // Bekleme sırasındaki ağaçları yan yana çizer. look: turuncu, fresh: yeşil ağaçlar; path: kökten gidilen düğümler.
  function forestSvg(roots, { look = [], fresh = [], path = [], bits = false } = {}) {
    const step = 31, drop = 46, r = 12.5, edges = [], nodes = [];
    let next = 20, depth = 0;
    function draw(node, level, style, side) {
      const y = 28 + drop * level;
      depth = Math.max(depth, level);
      let x;
      if (isLeaf(node)) {
        x = next;
        next += step;
      } else {
        const kids = [['left', 0], ['right', 1]].filter(([key]) => node[key])
          .map(([key, bit]) => ({ node: node[key], bit, ...draw(node[key], level + 1, style, key) }));
        x = kids.length === 2 ? (kids[0].x + kids[1].x) / 2 : kids[0].x + (kids[0].bit ? -1 : 1) * step / 2;
        kids.forEach((kid) => {
          edges.push(`<line class="${path.includes(kid.node) ? 'on' : style}" x1="${x}" y1="${y}" x2="${kid.x}" y2="${kid.y}"/>` +
            (bits ? `<text class="bit" x="${(x + kid.x) / 2 + (kid.bit ? 7 : -7)}" y="${(y + kid.y) / 2 + 3}">${kid.bit}</text>` : ''));
        });
      }
      const mark = path.length ? (path[path.length - 1] === node ? 'look' : path.includes(node) ? 'way' : '') : style;
      const weight = node.weight === null ? '' : isLeaf(node) ? `<text class="wt" x="${x}" y="${y + 25}">${node.weight}</text>`
        : `<text class="wt" x="${x + (side === 'left' ? -17 : 17)}" y="${y - 10}">${node.weight}</text>`;
      nodes.push(`<g class="${mark}${isLeaf(node) ? ' leaf' : ''}"><circle cx="${x}" cy="${y}" r="${r}"/><text x="${x}" y="${y + 4}">${esc(node.label)}</text>${weight}</g>`);
      return { x, y };
    }
    roots.forEach((root) => {
      draw(root, 0, look.includes(root) ? 'look' : fresh.includes(root) ? 'fresh' : '', '');
      next += isLeaf(root) ? 0 : 5;
    });
    const width = next - step + 20, height = 60 + depth * drop;
    return `<svg class="final-huff-tree" viewBox="0 0 ${width} ${height}" style="max-width:${Math.round(width * 1.25)}px;min-width:${Math.round(width * .8)}px" ` +
      `role="img" aria-label="${roots.map((root) => esc(root.label || 'kod') + (root.weight === null ? '' : ` ${root.weight}`)).join(', ')} ağaçları">${edges.join('')}${nodes.join('')}</svg>`;
  }

  const treeText = (node) => `${esc(node.label)} (${node.weight})`;

  function buildFrames(table, opts) {
    const { start, steps, root } = huffmanBuild(table, opts);
    const n = table.reduce((sum, [, weight]) => sum + weight, 0);
    const frames = [];
    let bits = 0;
    const record = (line, msg, more) => frames.push({ code: 'build', line, msg, st: { trees: more.roots.length, n }, ...more });
    record([1, 2], `${n} karakter, ${table.length} farklı karakter. Her biri tek düğümlü ağaç, ağırlığa göre sıralı.`, { roots: start });
    for (const { before, left, right, tree, at, after } of steps) {
      record([4, 5], `En küçük iki ağırlık baştaki iki ağaç: <b>${treeText(before[0])}</b> ve <b>${treeText(before[1])}</b>.`, { roots: before, look: before.slice(0, 2) });
      const same = after.filter((other) => other !== tree && other.weight === tree.weight);
      const place = after.length === 1 ? 'Tek ağaç kaldı.'
        : same.length ? `Ağırlığı eşit olan ${same.map(treeText).join(', ')} var, yeni ağaç ${opts.newFirst ? 'önüne' : 'arkasına'} girdi.`
          : at === 0 ? 'En küçük o, başa geçti.' : at === after.length - 1 ? 'En büyük o, sona girdi.' : `Sıradaki yeri ${at + 1}.`;
      record([6, 7, 8], `Sol <b>${esc(left.label)}</b>, sağ <b>${esc(right.label)}</b>. <b>${tree.label}</b> = ${left.weight} + ${right.weight} = <b>${tree.weight}</b>. ${place}`, { roots: after, fresh: [tree] });
    }
    const codes = huffmanCodes(root), rows = [];
    const width = Math.max(1, Math.ceil(Math.log2(table.length)));
    record(9, `Kökün ağırlığı ${root.weight}, metnin uzunluğuyla aynı. Şimdi kökten yapraklara in: sol <b>0</b>, sağ <b>1</b>.`, { roots: [root], bits: true });
    for (const [ch, weight] of table) {
      const code = codes.get(ch), path = walk(root, code);
      bits += weight * code.length;
      rows.push([ch, weight, code, weight * code.length]);
      record(10, `<b>${esc(ch)}</b> yaprağına giden yol: <b>${code}</b>. ${weight} kez × ${code.length} bit = ${weight * code.length} bit.`, { roots: [root], bits: true, path, rows: [...rows], total: bits });
    }
    record(10, `Toplam <b>${bits} bit</b>. Sabit uzunluklu kod ${n} · ${width} = ${n * width} bit tutardı.`, { roots: [root], bits: true, rows: [...rows], total: bits });
    return frames;
  }

  function walk(root, code) {
    const path = [root];
    [...code].forEach((bit) => {
      const node = path[path.length - 1];
      if (!isLeaf(node)) path.push(bit === '0' ? node.left : node.right);
    });
    return path;
  }

  function encodeFrames(root, names) {
    const codes = huffmanCodes(root), frames = [], parts = [];
    let bits = 0;
    const record = (line, msg, more = {}) => frames.push({ code: 'encode', line, msg, roots: [root], bits: true, parts: [...parts], text: names, at: parts.length, st: { bits }, ...more });
    record(1, 'Metin baştan sona okunur, her karakterin yerine kodu yazılır.');
    names.forEach((ch, i) => {
      const code = codes.get(ch);
      parts.push(code);
      bits += code.length;
      record([2, 3], `${i + 1}. karakter <b>${esc(ch)}</b>. Kodu <b>${code}</b> yazıldı.`, { path: walk(root, code), at: i });
    });
    record(4, `Metin bitti. Kodlanmış hali <b>${bits} bit</b>.`);
    return frames;
  }

  function decodeFrames(root, bitText) {
    const frames = [], out = [];
    let path = [root], from = 0;
    const record = (line, msg, read) => frames.push({
      code: 'decode', line, msg, roots: [root], bits: true, path: [...path], stream: [bitText.slice(0, from), bitText.slice(from, read), bitText.slice(read)],
      out: [...out], st: { read: `${read} / ${bitText.length}`, chars: out.length },
    });
    record(1, 'Kökten başla. Bit 0 ise sola, 1 ise sağa in.', 0);
    [...bitText].forEach((bit, i) => {
      const node = path[path.length - 1], child = isLeaf(root) ? root : bit === '0' ? node.left : node.right;
      path.push(child);
      const way = `Bit <b>${bit}</b>, ${bit === '0' ? 'sola' : 'sağa'} in.`;
      if (isLeaf(child)) {
        out.push(child.label);
        record([bit === '0' ? 4 : 6, 7, 8, 9], `${way} Yaprak: <b>${esc(child.label)}</b> (kod ${bitText.slice(from, i + 1)}). Yaz, köke dön.`, i + 1);
        path = [root];
        from = i + 1;
      } else record([bit === '0' ? 4 : 6, 7], `${way} Yaprak değil, <b>${bitText.slice(from, i + 1)}</b> tek başına bir kod değil. Devam.`, i + 1);
    });
    record(2, `Bitler bitti. Çözülen: <b>${out.map(esc).join(' ')}</b>.`, bitText.length);
    return frames;
  }

  // "metin:...[;sira:a b c]" | "frekans:a=10,...;mesaj:a b" | "kod:a=000,...;coz:0101"   [;secenek:slayt|one|harf]
  V.reg.huffman = (host, input) => {
    const spec = Object.fromEntries(input.split(';').map((part) => [part.slice(0, part.indexOf(':')).trim(), part.slice(part.indexOf(':') + 1)]));
    const pairs = (text) => text.split(',').map((entry) => entry.trim().split('='));
    const names = (text) => [...text].map(charName);
    const choices = {
      slayt: ['Sol/sağ yerleşimi', [['İlk çıkan sola (kuralımız)', {}], ['Slayttaki gibi', { slide: true }]]],
      one: ['Eşitlikte yeni ağaç', [['Eşitlerin arkasına (kuralımız)', {}], ['Eşitlerin önüne', { newFirst: true }]]],
      harf: ['Büyük ve küçük harf', [['Ayrı karakter', {}], ['Aynı karakter', { lower: true }]]],
    }[spec.secenek] || ['', [['', {}]]];

    function setup(opts) {
      if (spec.kod) return { root: treeFromCodes(pairs(spec.kod)), bitText: spec.coz.trim() };
      const text = spec.metin && names(opts.lower ? spec.metin.toLocaleLowerCase('tr') : spec.metin);
      const table = spec.frekans ? pairs(spec.frekans).map(([ch, weight]) => [ch, Number(weight)]) : countChars(text, spec.sira?.trim().split(/\s+/));
      const message = text || spec.mesaj.trim().split(/\s+/);
      const { root } = huffmanBuild(table, opts), codes = huffmanCodes(root);
      return { table, root, message, bitText: message.map((ch) => codes.get(ch)).join('') };
    }

    const player = new V.Player(host, {
      stageClass: 'final-huff',
      stats: [['trees', 'Bekleyen ağaç'], ['n', 'Karakter'], ['bits', 'Yazılan bit'], ['read', 'Okunan bit'], ['chars', 'Çözülen karakter']],
      legend: spec.kod ? [['cmp', 'Şu anki düğüm']] : [['cmp', 'Seçilen ağaç, şu anki düğüm'], ['fin', 'Yeni ağaç']],
      codeTitles: { build: 'Ağacı kur, kodları bul', encode: 'Metni kodla', decode: 'Kod çöz' },
      code: {
        build: ['f = FrekansBul(metin)', "her karakteri tek düğümlü ağaç olarak Q'ya ekle", "while (Q'da birden fazla ağaç var)", '  A = Q.enKüçüğüÇıkar()', '  B = Q.enKüçüğüÇıkar()',
          '  T.sol = A, T.sağ = B', '  T.ağırlık = A.ağırlık + B.ağırlık', '  Q.ekle(T)', 'kök = kalan ağaç', 'KodYaz(kök): sola 0, sağa 1'],
        encode: ['kodlar hazır', 'for each c in metin', '  print kod[c]', 'bitti'],
        decode: ['d = kök', 'for each b in bitler', '  if b == 0', '    d = d.sol', '  else', '    d = d.sağ', '  if d yaprak', '    print d.karakter', '    d = kök'],
      },
      render(frame, _duration, p) {
        const tree = `<div class="final-tree-scroll" tabindex="0" role="region" aria-label="Huffman ağaçları">${forestSvg(frame.roots, frame)}</div>`;
        let extra = '';
        if (frame.rows) {
          extra = '<table class="final-table" aria-label="Huffman kodları"><thead><tr><th scope="col">Karakter</th><th scope="col">Frekans</th><th scope="col">Kod</th><th scope="col">Bit</th></tr></thead><tbody>' +
            frame.rows.map(([ch, weight, code, bits]) => `<tr><th scope="row">${esc(ch)}</th><td>${weight}</td><td><code>${code}</code></td><td>${bits}</td></tr>`).join('') +
            `</tbody><tfoot><tr><th scope="row">Toplam</th><td></td><td></td><td><b>${frame.total}</b></td></tr></tfoot></table>`;
        } else if (frame.parts) {
          extra = `<p class="final-bits" aria-label="Metin">${frame.text.map((ch, i) => `<b class="${i === frame.at ? 'now' : i < frame.at ? 'old' : ''}">${esc(ch)}</b>`).join('')}</p>` +
            `<p class="final-bits" aria-label="Kodlanmış metin">${frame.parts.map((code, i) => `<span class="${i === frame.at ? 'now' : 'old'}">${code}</span>`).join(' ') || '—'}</p>`;
        } else if (frame.stream) {
          const [old, now, rest] = frame.stream;
          extra = `<p class="final-bits run" aria-label="Bit dizisi"><span class="old">${old}</span><span class="now">${now}</span><span>${rest}</span></p>` +
            `<p class="final-bits" aria-label="Çözülen metin">${frame.out.map((ch) => `<b class="old">${esc(ch)}</b>`).join('') || '—'}</p>`;
        }
        // Dar ekranda ağaç yana kayar: kaydırma yeri korunur, işlenen düğüm görünür tutulur.
        const kept = p.stage.querySelector('.final-tree-scroll')?.scrollLeft || 0;
        p.stage.innerHTML = frame.stream || frame.parts ? extra + tree : tree + extra;
        const box = p.stage.querySelector('.final-tree-scroll');
        box.scrollLeft = kept;
        const spots = [...box.querySelectorAll('g.look, g.fresh')].map((g) => g.getBoundingClientRect());
        if (spots.length && box.scrollWidth > box.clientWidth) {
          const view = box.getBoundingClientRect(), moved = box.scrollLeft;
          let left = Math.min(...spots.map((q) => q.left)), right = Math.max(...spots.map((q) => q.right));
          // Sığmayacak kadar geniş ağaçta kök ortalanır (kök en son çizilir).
          if (right - left > view.width - 16) ({ left, right } = spots[spots.length - 1]);
          if (left < view.left + 8 || right > view.right - 8) box.scrollLeft = moved + (left + right) / 2 - view.left - view.width / 2;
        }
      },
    });

    const pick = (label, titles) => {
      const field = el('label', 'viz-row final-method');
      const select = el('select', 'viz-in');
      titles.forEach((title, i) => {
        const option = el('option', '', esc(title));
        option.value = String(i);
        select.append(option);
      });
      select.onchange = show;
      field.append(el('span', 'viz-lbl', label), select);
      player.ops.append(field);
      return select;
    };
    const jobPick = spec.kod ? null : pick('İşlem', ['Ağacı kur, kodları bul', 'Metni kodla', 'Kodu çöz']);
    const choicePick = choices[1].length > 1 ? pick(choices[0], choices[1].map(([title]) => title)) : null;
    function show() {
      const opts = choices[1][Number(choicePick?.value || 0)][1], job = jobPick ? jobPick.value : '2';
      const { table, root, message, bitText } = setup(opts);
      player.load(job === '0' ? buildFrames(table, opts) : job === '1' ? encodeFrames(root, message) : decodeFrames(root, bitText), false);
    }
    show();
  };
})();
