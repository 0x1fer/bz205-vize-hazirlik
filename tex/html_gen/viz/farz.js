/* BZ205: "farz edin ki" soruları. Bir yapıyı gez, ötekilerde ara, koşul tutuyorsa yaz.
   Kurallar ve işlem sayımı tex/frag/uret_farz.py içindeki Motor ile aynıdır.
   Veri: \viz{farz}{tip:hepsi;yigin/VYA:12,15,18,21;liste/Mat:15,27,24,21}   (ilk yazılan yapı gezilir) */
(function () {
  'use strict';
  const V = window.BZV;
  if (!V) return;
  const { esc } = V;
  const HARF = { liste: 'L', yigin: 'Y', kuyruk: 'K', avl: 'A', bplus: 'B' };
  const TUR = { liste: 'liste', yigin: 'yığın', kuyruk: 'kuyruk', avl: 'AVL', bplus: 'B+ ağacı' };
  const EN = 7;

  // ------------------------------------------------------------ kod (uret_farz.py: kosul, govde, kod, plan)
  const kosul = (t, o, v) => {
    const a = HARF[t];
    if (t === 'liste') return `${a}.FindNode(${o}.no) ${v ? '> 0' : '== 0'}`;
    if (t === 'yigin') return `YigindaVarMi(${a}, ${o}.no) == ${v}`;
    if (t === 'kuyruk') return `KuyruktaVarMi(${a}, ${o}.no) == ${v}`;
    return `${a}.Ara(${o}.no) ${v ? '!=' : '=='} NULL`;
  };
  const govde = (kip, o, dig) => {
    if (kip === 'hepsi' || kip === 'hicbiri' || kip === 'sonra')
      return ['if (' + dig.map((t, i) => kosul(t, o, kip === 'hepsi' || (kip === 'sonra' && i === dig.length - 1))).join(' && ') + ')', `    Yaz(${o})`];
    if (kip === 'biri' || kip === 'tambiri')
      return [...dig.map((t, i) => `v${i + 1} = (${kosul(t, o, true)})`), kip === 'biri' ? 'if (v1 == true || v2 == true)' : 'if (v1 != v2)', `    Yaz(${o})`];
    if (kip === 'say') return ['s = 1', ...dig.flatMap((t) => [`if (${kosul(t, o, true)})`, '    s = s + 1']), `Kaydet(${o}, s)`];
    if (kip === 'say1') return [`if (${kosul(dig[0], o, false)})`, '    s = 1', `    if (${kosul(dig[1], o, true)})`, '        s = s + 1', `    Kaydet(${o}, s)`];
    return ['if (' + dig.map((t) => kosul(t, o, false)).join(' && ') + ')', `    Kaydet(${o}, 1)`];
  };
  const kod = (t, kip, dig) => {
    const a = HARF[t], g = govde(kip, t === 'liste' || t === 'avl' ? 'd->ogr' : 'o', dig), ic = g.map((x) => '    ' + x);
    if (t === 'liste') return [[`d = ${a}.head`, 'while (d != NULL)', ...ic, '    d = d->next'], 3];
    if (t === 'yigin') return [[`while (${a}.isEmpty() == false)`, `    o = ${a}.pop();  G.push(o)`, ...ic, 'while (G.isEmpty() == false)', `    ${a}.push(G.pop())`], 3];
    if (t === 'kuyruk') {
      const s = kip.startsWith('say') ? 'n' : 's';
      return [[`${s} = ${a}.size()`, `for (i = 0; i < ${s}; i++)`, `    o = ${a}.dequeue()`, ...ic, `    ${a}.enqueue(o)`], 4];
    }
    if (t === 'bplus') return [[`o = ${a}.IlkOgrenci()`, 'while (o != NULL)', ...ic, `    o = ${a}.SonrakiOgrenci(o)`], 3];
    return [['if (d == NULL)  return', 'Gez(d->sol)', ...g, 'Gez(d->sag)'], 3];
  };
  const SONYAZ = ['d = S.head', 'while (d != NULL)', '    if (d->s == enCok)', '        Yaz(d->ogr)', '    d = d->next'];
  const plan = (tip, n) => {
    const dig = (i) => [...Array(n).keys()].filter((j) => j !== i);
    if (tip === 'hepsi' || (n === 2 && (tip === 'enaz2' || tip === 'tam2'))) return [[0, 'hepsi', dig(0)]];
    if (tip === 'sadece') return [[0, 'hicbiri', dig(0)]];
    if (tip === 'tek') return dig(-1).map((i) => [i, 'hicbiri', dig(i)]);
    if (tip === 'enaz2') return [[0, 'biri', [1, 2]], [1, 'sonra', [0, 2]]];
    if (tip === 'tam2') return [[0, 'tambiri', [1, 2]], [1, 'sonra', [0, 2]]];
    return [[0, 'say', [1, 2]], [1, 'say1', [0, 2]], [2, 'say2', [0, 1]]];
  };

  // ------------------------------------------------------------ ağaçlar
  const yuk = (d) => (d ? d.h : 0);
  const tazele = (d) => ((d.h = 1 + Math.max(yuk(d.l), yuk(d.r))), d);
  const saga = (d) => { const s = d.l; d.l = s.r; s.r = d; tazele(d); return tazele(s); };
  const sola = (d) => { const s = d.r; d.r = s.l; s.l = d; tazele(d); return tazele(s); };
  const avlEkle = (d, x) => {
    if (!d) return { x, h: 1, l: null, r: null };
    if (x < d.x) d.l = avlEkle(d.l, x);
    else d.r = avlEkle(d.r, x);
    tazele(d);
    const f = yuk(d.l) - yuk(d.r);
    if (f === 2) {
      if (x >= d.l.x) d.l = sola(d.l);
      return saga(d);
    }
    if (f === -2) {
      if (x < d.r.x) d.r = saga(d.r);
      return sola(d);
    }
    return d;
  };
  const icKok = (d) => (d ? [...icKok(d.l), d.x, ...icKok(d.r)] : []);
  const bpKur = (v) => {
    const yp = [[]], ana = [];
    v.forEach((x) => {
      const i = ana.filter((a) => x >= a).length;
      yp[i].push(x);
      yp[i].sort((a, b) => a - b);
      if (yp[i].length === 4) {
        const sag = yp[i].splice(2);
        yp.splice(i + 1, 0, sag);
        ana.splice(i, 0, sag[0]);
      }
    });
    return { ana, yp };
  };

  // ------------------------------------------------------------ motor
  const b_ = (x) => `<b>${x}</b>`;
  function calistir(yapilar, tip, adim) {
    const kare = [], kodlar = {}, basliklar = {};
    const Y = yapilar.map(({ t, ad, v }) => {
      const y = { t, ad, v: v.slice(), G: [] };
      if (t === 'avl') y.v = icKok((y.kok = v.reduce(avlEkle, null)));
      if (t === 'bplus') { Object.assign(y, bpKur(v)); y.v = y.yp.flat(); }
      return y;
    });
    const pl = plan(tip, Y.length);
    let T = 0, out = [], S = [], enc = 0, c = 'g0', el = null, gz = 0, ar = null;
    const k = (l, msg, mk) => kare.push({ code: c, line: l || null, l, T, out: out.slice(), S: S.map((x) => x.slice()), enc, el, gz, ar, msg,
      y: Y.map((y) => [y.v.slice(), y.G.slice()]), mk: { ...(mk || {}) }, st: { T, enc: tip === 'encok' ? enc : null } });

    // not: bulunca ya da bulamayınca kararın ne olduğunu söyleyen cümle
    const ara = (j, no, satir, not) => {
      const y = Y[j], mk = {}, ad = `<b>${esc(y.ad)}</b>`;
      let va = false;
      ar = j;
      const isaret = (x) => (mk[`${j}:${x}`] = x === no ? 'done' : 'cmp');
      const g = (msg) => adim && k(satir, msg, mk);
      const es = (x) => (x === no ? `${b_(x)} = ${b_(no)}, bulundu.` : `${b_(x)} ≠ ${b_(no)}.`);
      if (y.t === 'liste') {
        T += 2;
        for (const x of y.v) {
          T += 2;
          isaret(x);
          if (x === no) { va = true; g(`${ad} listesi: ${es(x)} FindNode burada durur.`); break; }
          T += 2;
          g(`${ad} listesi: ${es(x)} Sonraki düğüme geç.`);
        }
        T += va ? 2 : 4;
      } else if (y.t === 'yigin') {
        T += 1;
        for (let n = y.v.length; n; n--) {
          const x = y.v.pop();
          y.G.push(x);
          T += 4 + (x === no);
          va = va || x === no;
          isaret(x);
          g(`${ad} yığınından ${b_(x)} çıktı, G'ye kondu. ${es(x)}`);
        }
        T += 1;
        while (y.G.length) { y.v.push(y.G.pop()); T += 3; }
        T += 2;
      } else if (y.t === 'kuyruk') {
        T += 3;
        for (let n = y.v.length; n; n--) {
          const x = y.v.shift();
          y.v.push(x);
          T += 5 + (x === no);
          va = va || x === no;
          isaret(x);
          g(`${ad} kuyruğundan ${b_(x)} çıktı, arkaya eklendi. ${es(x)}`);
        }
        T += 2;
      } else if (y.t === 'avl') {
        T += 1;
        for (let d = y.kok; d; d = no < d.x ? d.l : d.r) {
          isaret(d.x);
          if (d.x === no) { T += 3; va = true; g(`${ad} ağacı: ${es(d.x)}`); break; }
          T += 4;
          g(`${ad} ağacı: ${b_(no)} ${no < d.x ? '&lt;' : '&gt;'} ${b_(d.x)}, ${no < d.x ? 'sola' : 'sağa'} in.`);
        }
        T += va ? 0 : 2;
      } else {
        T += 1;
        let i = 0;
        if (y.ana.length) {
          T += 2;
          while (i < y.ana.length && no >= y.ana[i]) { T += 3; i++; }
          T += 3;
          mk[`${j}:k${Math.min(i, y.ana.length - 1)}`] = 'cmp';
          g(`${ad} ağacı: anahtarlara göre ${i + 1}. yaprağa in.`);
        }
        T += 2;
        for (const x of y.yp[i]) {
          T += 2;
          isaret(x);
          T += 1;
          if (x === no) { va = true; break; }
        }
        T += va ? 0 : 2;
        g(`${ad} ağacı: yapraktaki öğrencilere sırayla bakıldı.`);
      }
      k(satir, `${b_(no)}, ${ad} dersinde <b>${va ? 'var' : 'yok'}</b>. ${not ? not(va) : ''}`, mk);
      ar = null;
      return va;
    };
    const Yaz = (no, l) => { T += 1; out.push(no); k(l, `Koşul tuttu, ${b_(no)} ekrana yazıldı.`); };
    const Kaydet = (no, sy, l) => {
      T += 15;
      S.unshift([no, sy]);
      const buyuk = sy > enc;
      if (buyuk) { enc = sy; T += 1; }
      k(l, `${b_(no)}, ders sayısı ${b_(sy)} ile S listesinin başına eklendi.${buyuk ? ` enCok ${b_(sy)} oldu.` : ''}`);
    };
    const ic = (kip, no, dig, b) => {
      if (kip === 'hepsi' || kip === 'hicbiri' || kip === 'sonra') {
        T += dig.length;
        for (let u = 0; u < dig.length; u++) {
          const son = u === dig.length - 1, iste = kip === 'hepsi' || (kip === 'sonra' && son);
          if (ara(dig[u], no, b, (v) => (v !== iste ? 'Koşul bozuldu, yazılmaz.' : son ? 'Koşul tuttu.' : `Şimdi ${esc(Y[dig[u + 1]].ad)} dersine bak.`)) !== iste) return;
        }
        Yaz(no, b + 1);
      } else if (kip === 'biri' || kip === 'tambiri') {
        const v = dig.map((j, u) => { T += 1; return ara(j, no, b + u, (z) => `v${u + 1} = ${z}.`); });
        T += kip === 'biri' ? 2 : 1;
        const ok = kip === 'biri' ? v[0] || v[1] : v[0] !== v[1];
        k(b + 2, `v1 = ${v[0]}, v2 = ${v[1]}. ${ok ? (kip === 'biri' ? 'En az biri doğru, koşul tuttu.' : 'Tam biri doğru, koşul tuttu.') : v[0] ? 'İkisi de doğru: üç ders alıyor, yazılmaz.' : 'İkisi de yanlış, yazılmaz.'}`);
        if (ok) Yaz(no, b + 3);
      } else if (kip === 'say') {
        T += 1;
        let sy = 1;
        dig.forEach((j, u) => { T += 1; if (ara(j, no, b + 1 + 2 * u, (z) => `s = ${sy + z}.`)) { T += 1; sy++; } });
        Kaydet(no, sy, b + 5);
      } else if (kip === 'say1') {
        T += 1;
        if (ara(dig[0], no, b, (z) => (z ? 'Orada sayılmıştı, atla.' : 'Daha önce sayılmadı.'))) return;
        let sy = 1;
        T += 2;
        if (ara(dig[1], no, b + 2, (z) => `s = ${1 + z}.`)) { sy = 2; T += 1; }
        Kaydet(no, sy, b + 4);
      } else {
        T += 2;
        const not = (z) => (z ? 'Orada sayılmıştı, atla.' : 'Orada sayılmadı.');
        if (ara(dig[0], no, b, not) || ara(dig[1], no, b, not)) return;
        Kaydet(no, 1, b + 1);
      }
    };
    const gez = (i, kip, dig, q) => {
      const y = Y[i], t = y.t, ad = `<b>${esc(y.ad)}</b>`, [satirlar, b] = kod(t, kip, dig.map((j) => Y[j].t)), n = satirlar.length;
      c = 'g' + q;
      gz = i;
      const im = (x) => ({ [`${i}:${x}`]: 'cur' });
      if (t === 'liste' || t === 'bplus') {
        T += 1;
        if (t === 'liste') k(1, `${ad} listesinin başına git.`);
        for (const x of y.v.slice()) {
          T += 1;
          el = x;
          k(2, `${ad}: sıradaki öğrenci ${b_(x)}.`, im(x));
          ic(kip, x, dig, b);
          T += 1;
        }
        T += 1;
        el = null;
        k(2, `${ad} dersindeki herkese bakıldı.`);
      } else if (t === 'yigin') {
        while (y.v.length) {
          const x = y.v.pop();
          y.G.push(x);
          T += 3;
          el = x;
          k(2, `${ad} yığınının tepesinden ${b_(x)} çıktı, G'ye kondu.`, im(x));
          ic(kip, x, dig, b);
        }
        T += 1;
        el = null;
        k(1, `${ad} yığını boşaldı. G'de sıra ters, şimdi geri alıyoruz.`);
        while (y.G.length) {
          const x = y.G.pop();
          y.v.push(x);
          T += 3;
          k(n, `${b_(x)} geri kondu.`, im(x));
        }
        T += 1;
        k(n - 1, `G boşaldı. ${ad} yığını ilk hâlinde.`);
      } else if (t === 'kuyruk') {
        T += 2;
        k(1, `${ad} kuyruğunda ${y.v.length} öğrenci var. Bu kadar tur döneceğiz.`);
        for (let r = y.v.length; r; r--) {
          const x = y.v.shift();
          T += 2;
          el = x;
          k(3, `${ad} kuyruğunun önünden ${b_(x)} çıktı.`, im(x));
          ic(kip, x, dig, b);
          y.v.push(x);
          T += 2;
          el = null;
          k(n, `${b_(x)} arkaya geri eklendi.`, im(x));
        }
        T += 1;
        k(2, `Tur bitti. ${ad} kuyruğu ilk hâlinde.`);
      } else {
        const r = (d) => {
          T += 2;
          if (!d) return;
          r(d.l);
          el = d.x;
          k(2, `${ad} ağacı içkök geziliyor, sıradaki öğrenci ${b_(d.x)}.`, im(d.x));
          ic(kip, d.x, dig, b);
          T += 1;
          r(d.r);
        };
        r(y.kok);
        el = null;
        k(1, `${ad} ağacındaki herkese bakıldı.`);
      }
    };

    pl.forEach(([i, kip, dig], q) => {
      kodlar['g' + q] = kod(Y[i].t, kip, dig.map((j) => Y[j].t))[0];
      basliklar['g' + q] = (pl.length > 1 || tip === 'encok' ? `${q + 1}. kısım: ` : '') + `${Y[i].ad} (${TUR[Y[i].t]}) geziliyor`;
    });
    if (tip === 'encok') { kodlar.yaz = SONYAZ; basliklar.yaz = '4. kısım: ders sayısı en büyük olanları yaz'; T += 1; }
    k(0, `Başlangıç. ${pl.length > 1 ? 'Sırayla gezilecek' : 'Gezilecek'}: ${pl.map((p) => `<b>${esc(Y[p[0]].ad)}</b>`).join(', ')}.`);
    pl.forEach(([i, kip, dig], q) => gez(i, kip, dig, q));
    if (tip === 'encok') {
      c = 'yaz';
      gz = null;
      T += 1;
      k(1, `S listesinin başına git. En büyük ders sayısı ${b_(enc)}.`);
      for (const [no, sy] of S) {
        T += 2;
        el = no;
        k(3, `${b_(no)}: s = ${sy}, enCok = ${enc}. ${sy === enc ? 'Eşit.' : 'Eşit değil, geç.'}`);
        if (sy === enc) { T += 1; out.push(no); k(4, `${b_(no)} ekrana yazıldı.`); }
        T += 1;
      }
      T += 1;
      el = null;
      k(2, 'S listesi bitti.');
    }
    const s = kare[kare.length - 1];
    s.msg += ` <b>Bitti.</b> ${out.length ? `Ekran: ${b_(out.join(', '))}.` : 'Koşulu sağlayan öğrenci yok.'}`;
    return { kare, kodlar, basliklar, Y };
  }

  // ------------------------------------------------------------ çizim
  const hucre = (i, x, c) => `<div class="cell array ${c || ''}" data-k="${i}:${x}"><span>${x}</span></div>`;
  function agacSvg(i, y, mk) {
    const sira = icKok(y.kok), yer = {}, A = 38, D = 46;
    const r = (d, k) => { if (d) { yer[d.x] = [22 + A * sira.indexOf(d.x), 21 + D * k]; r(d.l, k + 1); r(d.r, k + 1); } };
    r(y.kok, 0);
    let c = '', n = '';
    const m = (x) => mk[`${i}:${x}`];
    const ok = (d) => [d.l, d.r].forEach((e) => {
      if (!e) return;
      const [a, b] = [yer[d.x], yer[e.x]];
      c += `<line x1="${a[0]}" y1="${a[1]}" x2="${b[0]}" y2="${b[1]}"${m(d.x) && m(e.x) ? ' class="on"' : ''}/>`;
      ok(e);
    });
    if (y.kok) ok(y.kok);
    sira.forEach((x) => (n += `<g class="${m(x) || ''}"><circle cx="${yer[x][0]}" cy="${yer[x][1]}" r="17"/><text x="${yer[x][0]}" y="${yer[x][1] + 5}">${x}</text></g>`));
    const W = Math.max(90, 44 + A * (sira.length - 1)), H = Math.max(42, 42 + D * (yuk(y.kok) - 1));
    return `<svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="${esc(y.ad)}: AVL ağacı">${sira.length ? c + n : `<text x="${W / 2}" y="26">boş</text>`}</svg>`;
  }
  function bpSvg(i, y, mk) {
    const A = 34, K = 30, m = (x) => mk[`${i}:${x}`];
    let x0 = 2, c = '', n = '';
    const bas = y.yp.map((l) => { const b = x0; x0 += Math.max(1, l.length) * A + 12; return b; });
    const W = Math.max(90, x0 - 10), ana = y.ana.length, ust = W / 2 - (ana * 40) / 2, Y1 = ana ? 78 : 4;
    const kutu = (x, yy, g, t, cl) => `<g class="${cl || ''}"><rect x="${x}" y="${yy}" width="${g}" height="${K}"/><text x="${x + g / 2}" y="${yy + 20}">${t}</text></g>`;
    y.ana.forEach((a, q) => (n += kutu(ust + 40 * q, 4, 40, a, 'ana ' + (m('k' + q) || ''))));
    y.yp.forEach((l, q) => {
      if (ana) c += `<line x1="${ust + 40 * q}" y1="${4 + K}" x2="${bas[q] + (l.length * A) / 2}" y2="${Y1}"${l.some((x) => m(x)) ? ' class="on"' : ''}/>`;
      l.forEach((x, r) => (n += kutu(bas[q] + A * r, Y1, A, x, m(x))));
    });
    return `<svg viewBox="0 0 ${W} ${Y1 + K + 4}" width="${W}" height="${Y1 + K + 4}" role="img" aria-label="${esc(y.ad)}: B+ ağacı">${y.v.length ? c + n : `<text x="${W / 2}" y="24">boş</text>`}</svg>`;
  }
  function yapiHtml(i, y, f) {
    // gezilen öğrenci, öteki yapılarda aranırken de mavi kalsın
    if (f.gz === i && f.el !== null) f = { ...f, mk: { [`${i}:${f.el}`]: 'cur', ...f.mk } };
    const [v, G] = f.y[i], m = (x) => f.mk[`${i}:${x}`], n = f.n[i];
    let g;
    if (y.t === 'yigin') {
      const kap = (ad, l, cls) => `<div class="yk-torba ${cls}"><div class="yk-ic" style="--n:${n}">${l.map((x) => hucre(i, x, m(x))).reverse().join('')}</div><span>${ad}</span></div>`;
      g = `<div class="fz-yig">${kap('Y', v, 'y')}${kap('G', G, 'g')}</div>`;
    } else if (y.t === 'kuyruk')
      g = `<div class="yk-sira"><span class="yk-f">ön</span><div class="yk-ku">${v.map((x) => hucre(i, x, m(x))).join('') || '<em>boş</em>'}</div><span class="yk-r">arka</span></div>`;
    else if (y.t === 'liste') g = `<div class="fz-lis"><span>head</span>${v.map((x) => '<i>→</i>' + hucre(i, x, m(x))).join('')}<i>→</i><span>NULL</span></div>`;
    else g = `<div class="fz-ag">${y.t === 'avl' ? agacSvg(i, y, f.mk) : bpSvg(i, y, f.mk)}</div>`;
    const rol = f.gz === i ? 'geziliyor' : f.ar === i ? 'aranıyor' : '';
    return `<div class="fz-y ${f.gz === i ? 'gez' : f.ar === i ? 'ara' : ''}"><div class="fz-ad"><b>${esc(y.ad)}</b> ${TUR[y.t]} <code>${HARF[y.t]}</code><em>${rol}</em></div>${g}</div>`;
  }

  // ------------------------------------------------------------ bileşen
  V.farzCalistir = calistir; // karsilastir_farz.mjs kullanır
  V.reg.farz = (box, init) => {
    let tip = 'hepsi', adim = true, ypl = [], son = null;
    String(init || '').split(';').forEach((s) => {
      const [k, v] = s.split(':');
      const [t, ad] = k.trim().split('/');
      if (t === 'tip') tip = v.trim();
      else if (HARF[t]) ypl.push({ t, ad: ad || TUR[t], v: v.split(',').map(Number) });
    });
    if (ypl.length < 2) ypl = [{ t: 'yigin', ad: 'VYA', v: [12, 15, 18, 21] }, { t: 'liste', ad: 'Mat', v: [15, 27, 24, 21] }];
    const ilk = ypl.map((y) => y.v.slice());
    const P = new V.Player(box, {
      stats: [['enc', 'enCok'], ['T', 'İşlem']],
      legend: [['held', 'Eldeki öğrenci'], ['cmp', 'Bakılan'], ['done', 'Bulunan']],
      stageClass: 'bl-stage yk-stage fz-stage',
      code: {},
      codeTitles: {},
      render(f, dur) {
        const S = tip === 'encok' ? `<div class="fz-sat"><i>S listesi</i>${f.S.map(([a, s]) => `<b class="${f.el === a && f.code === 'yaz' ? 'on' : ''}">${a}<small>${s}</small></b>`).join('') || '<em>boş</em>'}</div>` : '';
        V.flip(P.stage, `<div class="fz-el"><span>Eldeki öğrenci</span><b>${f.el === null ? '–' : f.el}</b></div><div class="fz-yap">${son.Y.map((y, i) => yapiHtml(i, y, f)).join('')}</div>${S}<div class="fz-sat"><i>Ekran</i>${f.out.map((x) => `<b>${x}</b>`).join('') || '<em>boş</em>'}</div>`, dur);
      },
    });
    const TIP = () => [['hepsi', ypl.length === 2 ? 'Her iki dersi alanlar' : 'Üç dersi de alanlar'], ['sadece', `Sadece ${ypl[0].ad} alanlar`], ['tek', 'Sadece bir ders alanlar'],
      ...(ypl.length > 2 ? [['enaz2', 'İki veya daha fazla ders alanlar'], ['tam2', 'Sadece iki ders alanlar'], ['encok', 'En çok ders alanlar']] : [])];
    const sec = (ad, fn) => {
      const row = V.el('label', 'viz-row'), s = V.el('select', 'viz-in');
      s.onchange = () => fn(s.value);
      row.append(V.el('span', 'viz-lbl', ad), s);
      P.ops.append(row);
      return s;
    };
    const doldur = (s, l, d) => {
      s.innerHTML = l.map(([v, t]) => `<option value="${v}">${esc(t)}</option>`).join('');
      s.value = d;
    };
    const calis = (auto) => {
      son = calistir(ypl, tip, adim);
      const n = ypl.map((y) => y.v.length || 1);
      son.kare.forEach((f) => (f.n = n));
      P.cfg.code = son.kodlar;
      P.cfg.codeTitles = son.basliklar;
      P.codeKey = null;
      P.load(son.kare, auto);
    };
    const sTip = sec('İstenen', (v) => { tip = v; calis(false); });
    const sAra = sec('Arama', (v) => { adim = v === 'adim'; calis(false); });
    doldur(sAra, [['adim', 'adım adım göster'], ['kisa', 'yalnız sonucunu göster']], 'adim');
    // giriş kutuları: satır sabit, içerik ypl sırasına göre
    const gir = ypl.map(() => V.opsRow(P, ' ', 'ör. 12, 15, 18', '', [['Çalıştır', () => oku(true)]], ''));
    const yenile = () => {
      doldur(sTip, TIP(), tip);
      gir.forEach((e, i) => {
        e.value = ypl[i].v.join(', ');
        const l = e.parentNode && e.parentNode.querySelector('.viz-lbl');
        if (l) l.textContent = `${ypl[i].ad} (${TUR[ypl[i].t]})`;
      });
    };
    function oku(auto) {
      const v = gir.map((e) => V.parse(e.value, 40).map((x) => (/^\d{1,3}$/.test(x.t) ? +x.t : NaN)));
      P.pause();
      if (v.some((l) => l.some(Number.isNaN))) return P.say('Öğrenci numarası en çok üç basamaklı bir sayı olmalı.');
      if (v.some((l) => new Set(l).size > EN)) return P.say(`Bir derse en çok ${EN} öğrenci yazın.`);
      ypl.forEach((y, i) => (y.v = [...new Set(v[i])]));
      yenile();
      calis(auto);
    }
    const koy = (l) => { ypl.forEach((y, i) => (y.v = l[i].slice())); yenile(); calis(true); };
    let bas = ypl.map((y, i) => [y, ilk[i]]);
    const kisi = (y) => (bas.find((b) => b[0] === y) || [0, []])[1];
    V.btnRow(P, 'Hazır', [
      ['Sorudaki sınıf', () => koy(ypl.map(kisi))],
      ['Kimse ortak değil', () => koy([[14, 11, 17], [23, 26, 20], [35, 31, 38]].slice(0, ypl.length))],
      ['Herkes ortak', () => koy([[12, 15, 21], [21, 12, 15], [15, 21, 12]].slice(0, ypl.length))],
      ['Gezileni değiştir', () => { ypl.push(ypl.shift()); yenile(); calis(false); }],
    ]);
    yenile();
    calis(false);
  };
})();
