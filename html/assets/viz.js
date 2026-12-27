/* BZ205 etkileşimli animasyonlar: çekirdek.
   Her bileşen algoritmayı baştan sona çalıştırıp "kare" (frame) listesi üretir; ortak oynatıcı bu
   kareleri oynatır, ileri/geri sarar ve kod panelinde ilgili satırı vurgular. */
(function () {
  'use strict';
  const V = (window.BZV = { reg: {} });

  // ------------------------------------------------------------ küçük yardımcılar
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const el = (tag, cls, html) => {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (html != null) e.innerHTML = html;
    return e;
  };
  const reduced = () => window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  V.esc = esc;
  V.el = el;

  // Hocanın birleşik alfabesi (Türkçe + İngilizce harfler)
  const ALPHA = 'A B C Ç D E F G Ğ H I İ J K L M N O Ö P Q R S Ş T U Ü V W X Y Z'.split(' ');
  const RANK = new Map(ALPHA.map((c, i) => [c, i]));
  const up = (s) => String(s).replace(/i/g, 'İ').replace(/ı/g, 'I').toUpperCase();
  function cmpStr(a, b) {
    a = up(a);
    b = up(b);
    const n = Math.min(a.length, b.length);
    for (let i = 0; i < n; i++) {
      if (a[i] === b[i]) continue;
      const ra = RANK.has(a[i]) ? RANK.get(a[i]) : 100 + a.charCodeAt(i);
      const rb = RANK.has(b[i]) ? RANK.get(b[i]) : 100 + b.charCodeAt(i);
      return ra - rb;
    }
    return a.length - b.length;
  }
  V.ALPHA = ALPHA;
  V.up = up;

  // Türkçe ek: değerin okunuşuna göre (16 → "on altı" → 16'dan, 7 → "yedi" → 7'den, A → "a" → A'nın)
  const BIR = ['sıfır', 'bir', 'iki', 'üç', 'dört', 'beş', 'altı', 'yedi', 'sekiz', 'dokuz'];
  const ON = ['', 'on', 'yirmi', 'otuz', 'kırk', 'elli', 'altmış', 'yetmiş', 'seksen', 'doksan'];
  const HARF = { A: 'a', B: 'be', C: 'ce', Ç: 'çe', D: 'de', E: 'e', F: 'fe', G: 'ge', Ğ: 'ge', H: 'he', I: 'ı', İ: 'i', J: 'je', K: 'ke', L: 'le', M: 'me', N: 'ne', O: 'o', Ö: 'ö', P: 'pe', Q: 'ku', R: 're', S: 'se', Ş: 'şe', T: 'te', U: 'u', Ü: 'ü', V: 've', W: 've', X: 'iks', Y: 'ye', Z: 'ze' };
  function spoken(w) {
    w = String(w).trim();
    const m = w.match(/(\d+)$/);
    if (m) {
      const n = parseInt(m[1], 10);
      if (n === 0) return 'sıfır';
      if (n % 10) return BIR[n % 10];
      if (n % 100) return ON[(n % 100) / 10];
      return n % 1000 ? 'yüz' : 'bin';
    }
    if (w.length === 1 && HARF[up(w)]) return HARF[up(w)];
    return w.toLocaleLowerCase('tr-TR');
  }
  V.eks = function (w, kind) {
    const s = spoken(w);
    const VW = 'aeıioöuü';
    let lv = 'e';
    for (const ch of s) if (VW.includes(ch)) lv = ch;
    const last = s[s.length - 1] || 'e';
    const vEnd = VW.includes(last);
    const hard = 'fstkçşhp'.includes(last);
    const back = 'aıou'.includes(lv);
    const four = { a: 'ı', ı: 'ı', o: 'u', u: 'u', e: 'i', i: 'i', ö: 'ü', ü: 'ü' }[lv];
    const ae = back ? 'a' : 'e';
    return {
      den: (hard ? 't' : 'd') + ae + 'n',
      de: (hard ? 't' : 'd') + ae,
      e: (vEnd ? 'y' : '') + ae,
      i: (vEnd ? 'y' : '') + four,
      in: (vEnd ? 'n' : '') + four + 'n',
    }[kind];
  };

  let uid = 0;
  V.item = (t) => {
    t = String(t).trim();
    const n = /^-?\d+(\.\d+)?$/.test(t) ? parseFloat(t) : null;
    return { id: 'e' + ++uid, t: n === null ? up(t) : t, n };
  };
  V.cmp = (a, b) => (a.n !== null && b.n !== null ? a.n - b.n : cmpStr(a.t, b.t));
  V.parse = (s, max) =>
    String(s)
      .split(/[,;\s]+/)
      .map((x) => x.trim())
      .filter(Boolean)
      .slice(0, max || 20)
      .map(V.item);
  V.rnd = (n, lo, hi) => Array.from({ length: n }, () => lo + Math.floor(Math.random() * (hi - lo + 1)));
  V.tag = (it) => '<b>' + esc(it.t) + '</b>';

  // ------------------------------------------------------------ FLIP: anahtarlı öğeleri eski yerinden yeni yerine kaydır
  V.flip = function (box, html, dur) {
    const old = new Map();
    if (dur) box.querySelectorAll('[data-k]').forEach((e) => old.set(e.dataset.k, e.getBoundingClientRect()));
    box.innerHTML = html;
    if (!dur || !box.animate) return;
    box.querySelectorAll('[data-k]').forEach((e) => {
      const o = old.get(e.dataset.k);
      if (!o) {
        e.animate([{ opacity: 0, transform: 'scale(.7)' }, { opacity: 1, transform: 'none' }], { duration: dur, easing: 'ease-out' });
        return;
      }
      const n = e.getBoundingClientRect();
      const dx = o.left - n.left;
      const dy = o.top - n.top;
      if (Math.abs(dx) > 0.5 || Math.abs(dy) > 0.5)
        e.animate([{ transform: `translate(${dx}px,${dy}px)` }, { transform: 'none' }], {
          duration: dur,
          easing: 'cubic-bezier(.25,.8,.25,1)',
        });
    });
  };

  // ------------------------------------------------------------ oynatıcı
  const SPEEDS = [0.25, 0.5, 0.75, 1, 1.5, 2, 3, 5, 8];
  V.Player = function (host, cfg) {
    const P = this;
    P.cfg = cfg;
    P.frames = [];
    P.i = 0;
    P.timer = 0;
    P.speed = cfg.speed || 3;
    P.view = cfg.views ? cfg.views[0][0] : null;

    const card = el('div', 'viz-card');
    card.tabIndex = 0;
    const head = el('div', 'viz-head');
    P.msg = el('div', 'viz-msg');
    P.stats = el('div', 'viz-stats');
    head.append(P.msg, P.stats);
    if (cfg.views) {
      const seg = el('div', 'viz-seg');
      P.setView = (k) => {
        P.view = k;
        seg.querySelectorAll('button').forEach((x) => x.classList.toggle('on', x.dataset.v === k));
      };
      cfg.views.forEach(([k, label]) => {
        const b = el('button', k === P.view ? 'on' : '', esc(label));
        b.type = 'button';
        b.dataset.v = k;
        b.onclick = () => {
          P.setView(k);
          P.show(0);
        };
        seg.append(b);
      });
      head.append(seg);
    }
    P.stage = el('div', 'viz-stage');
    if (cfg.stageClass) P.stage.classList.add(...cfg.stageClass.split(' '));
    const legend = el('div', 'viz-legend');
    (cfg.legend || []).forEach(([c, label]) => legend.append(el('span', '', `<i class="sw ${c}"></i>${esc(label)}`)));

    const prog = el('div', 'viz-prog');
    P.slider = el('input');
    P.slider.type = 'range';
    P.slider.min = 0;
    P.slider.value = 0;
    P.slider.setAttribute('aria-label', 'Adım');
    P.pct = el('span', 'viz-pct', '0%');
    prog.append(P.slider, P.pct);
    P.slider.oninput = () => {
      P.pause();
      P.go(+P.slider.value, 0);
    };

    const ctrl = el('div', 'viz-ctrl');
    const left = el('div', 'viz-cl');
    P.playBtn = el('button', 'viz-btn primary', 'Oynat');
    P.playBtn.type = 'button';
    P.playBtn.onclick = () => (P.timer ? P.pause() : P.play());
    const prev = el('button', 'viz-btn sq', '‹');
    prev.type = 'button';
    prev.title = 'Önceki adım';
    prev.onclick = () => {
      P.pause();
      P.go(P.i - 1);
    };
    const next = el('button', 'viz-btn sq', '›');
    next.type = 'button';
    next.title = 'Sonraki adım';
    next.onclick = () => {
      P.pause();
      P.go(P.i + 1);
    };
    left.append(P.playBtn, prev, next);
    (cfg.buttons || []).forEach(([label, fn, title]) => {
      const b = el('button', 'viz-btn', esc(label));
      b.type = 'button';
      if (title) b.title = title;
      b.onclick = () => fn(P);
      left.append(b);
    });
    P.stepLbl = el('span', 'viz-step', 'Adım 0 / 0');
    left.append(P.stepLbl);
    const right = el('div', 'viz-cr');
    const sp = el('label', 'viz-rng', '<span>Hız <b></b></span>');
    const spIn = el('input');
    spIn.type = 'range';
    spIn.min = 0;
    spIn.max = SPEEDS.length - 1;
    spIn.value = P.speed;
    const spLbl = sp.querySelector('b');
    const setSp = () => {
      P.speed = +spIn.value;
      spLbl.textContent = SPEEDS[P.speed] + '×';
      if (P.timer) {
        P.pause();
        P.play();
      }
    };
    spIn.oninput = setSp;
    sp.append(spIn);
    right.append(sp);
    if (cfg.size) {
      const sz = el('label', 'viz-rng', '<span>Boyut <b></b></span>');
      const szIn = el('input');
      szIn.type = 'range';
      szIn.min = cfg.size.min;
      szIn.max = cfg.size.max;
      szIn.value = cfg.size.val;
      const szLbl = sz.querySelector('b');
      szLbl.textContent = szIn.value + ' eleman';
      szIn.oninput = () => (szLbl.textContent = szIn.value + ' eleman');
      szIn.onchange = () => cfg.size.onChange(+szIn.value, P);
      P.sizeIn = szIn;
      sz.append(szIn);
      right.append(sz);
    }
    ctrl.append(left, right);
    P.ops = el('div', 'viz-ops');
    const code = el('div', 'viz-code');
    code.append(el('div', 'viz-code-h', 'KOD <span></span>'));
    P.codeTitle = code.querySelector('.viz-code-h span');
    P.codeBox = el('pre', '');
    code.append(P.codeBox);
    P.codeKey = null;

    card.append(head, P.stage, legend, prog, ctrl, P.ops);
    if (cfg.code) card.append(code);
    host.append(card);
    host.bzPlayer = P;
    setSp();

    card.addEventListener('keydown', (e) => {
      if (e.target !== card) return;
      if (e.key === 'ArrowRight') {
        P.pause();
        P.go(P.i + 1);
        e.preventDefault();
      } else if (e.key === 'ArrowLeft') {
        P.pause();
        P.go(P.i - 1);
        e.preventDefault();
      } else if (e.key === ' ') {
        P.timer ? P.pause() : P.play();
        e.preventDefault();
      }
    });
    P.card = card;
  };
  const PP = V.Player.prototype;
  PP.delay = function () {
    return 900 / SPEEDS[this.speed];
  };
  PP.dur = function () {
    return reduced() ? 0 : Math.min(480, this.delay() * 0.8);
  };
  PP.load = function (frames, autoplay) {
    this.pause();
    this.frames = frames;
    this.slider.max = Math.max(0, frames.length - 1);
    this.i = 0;
    this.show(0);
    if (autoplay) this.play();
  };
  PP.go = function (i, dur) {
    if (!this.frames.length) return;
    i = Math.max(0, Math.min(this.frames.length - 1, i));
    this.i = i;
    this.show(dur == null ? this.dur() : dur);
  };
  PP.show = function (dur) {
    const f = this.frames[this.i];
    if (!f) return;
    const N = this.frames.length;
    this.slider.value = this.i;
    const pct = N > 1 ? Math.round((100 * this.i) / (N - 1)) : 100;
    this.pct.textContent = pct + '%';
    this.slider.style.setProperty('--p', pct + '%');
    this.stepLbl.textContent = `Adım ${this.i + 1} / ${N}`;
    this.msg.innerHTML = f.msg || '';
    const st = this.cfg.stats || [];
    this.stats.innerHTML = st
      .filter(([k]) => f.st && f.st[k] != null)
      .map(([k, label, tip]) => `<span${tip ? ` title="${esc(tip)}"` : ''}>${esc(label)}: <b>${f.st[k]}</b></span>`)
      .join('<i>·</i>');
    this.cfg.render(f, dur || 0, this);
    if (this.cfg.code) this.hl(f);
    if (this.i >= N - 1 && this.timer) this.pause();
    this.playBtn.textContent = this.timer ? 'Duraklat' : this.i >= N - 1 && N > 1 ? 'Tekrar oynat' : 'Oynat';
  };
  PP.hl = function (f) {
    const key = f.code || 'main';
    if (key !== this.codeKey) {
      const c = this.cfg.code[key] || [];
      this.codeKey = key;
      this.codeTitle.textContent = this.cfg.codeTitles ? this.cfg.codeTitles[key] || '' : '';
      this.codeBox.innerHTML = c
        .map((ln, k) => `<span class="ln" data-n="${k + 1}"><i>${k + 1}</i>${hlCode(ln)}</span>`)
        .join('');
    }
    const lines = [].concat(f.line || []);
    this.codeBox.querySelectorAll('.ln').forEach((e) => e.classList.toggle('on', lines.includes(+e.dataset.n)));
  };
  PP.play = function () {
    if (this.i >= this.frames.length - 1) {
      this.i = 0;
      this.show(0);
    }
    clearInterval(this.timer);
    this.timer = setInterval(() => {
      if (this.i >= this.frames.length - 1) return this.pause();
      this.i++;
      this.show(this.dur());
    }, this.delay());
    this.playBtn.textContent = 'Duraklat';
  };
  PP.pause = function () {
    clearInterval(this.timer);
    this.timer = 0;
    const N = this.frames.length;
    this.playBtn.textContent = this.i >= N - 1 && N > 1 ? 'Tekrar oynat' : 'Oynat';
  };
  PP.say = function (html) {
    this.msg.innerHTML = html;
  };

  const KW = /\b(for|while|if|else|return|break|NULL|true|false|new|delete|void|int|double)\b/g;
  function hlCode(s) {
    let out = esc(s);
    const ci = out.indexOf('//');
    let tail = '';
    if (ci >= 0) {
      tail = '<span class="c">' + out.slice(ci) + '</span>';
      out = out.slice(0, ci);
    }
    out = out.replace(KW, '<span class="k">$1</span>').replace(/\b(\d+)\b/g, '<span class="n">$1</span>');
    return out + tail;
  }

  // ------------------------------------------------------------ kontrol satırı (giriş + düğmeler)
  V.opsRow = function (P, label, ph, hint, buttons, val) {
    const row = el('div', 'viz-row');
    if (label) row.append(el('span', 'viz-lbl', esc(label)));
    const inp = el('input', 'viz-in');
    inp.type = 'text';
    inp.placeholder = ph || '';
    if (val != null) inp.value = val;
    row.append(inp);
    buttons.forEach(([t, fn, cls]) => {
      const b = el('button', 'viz-btn' + (cls ? ' ' + cls : ''), esc(t));
      b.type = 'button';
      b.onclick = () => fn(inp.value, inp);
      row.append(b);
    });
    inp.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        buttons[0][1](inp.value, inp);
      }
    });
    if (hint) row.append(el('span', 'viz-hint', esc(hint)));
    P.ops.append(row);
    return inp;
  };
  V.btnRow = function (P, label, buttons) {
    const row = el('div', 'viz-row');
    if (label) row.append(el('span', 'viz-lbl', esc(label)));
    buttons.forEach(([t, fn, cls, title]) => {
      const b = el('button', 'viz-btn' + (cls ? ' ' + cls : ''), esc(t));
      b.type = 'button';
      if (title) b.title = title;
      b.onclick = () => fn(b);
      row.append(b);
    });
    P.ops.append(row);
    return row;
  };

  // ------------------------------------------------------------ dizi çizici (çubuk / kutu görünümü)
  // f.a: öğe | null | {g: öğe} (hayalet); f.mk: {indis: sınıf}; f.done: indis listesi; f.held + f.heldAt: elde tutulan
  // f.range: [ilk, son] etkin aralık; f.ptr: {indis: 'i,j'}; f.aux: geçici dizi (indis hizalı)
  V.arrHTML = function (f, view, scale) {
    const n = f.a.length;
    const done = new Set(f.all ? f.a.map((_, i) => i) : f.done || []);
    const mk = f.mk || {};
    const rng = f.range;
    const cells = [];
    for (let i = 0; i < n; i++) {
      let it = f.a[i];
      let ghost = false;
      if (it && it.g) {
        it = it.g;
        ghost = true;
      }
      let cls = mk[i] || (done.has(i) ? 'done' : '');
      if (rng && (i < rng[0] || i > rng[1])) cls += ' out';
      let inner = '';
      if (f.held && f.heldAt === i) inner += cellHTML(f.held, 'held', view, scale, f.held.id);
      if (it) inner += cellHTML(it, cls + (ghost ? ' ghost' : ''), view, scale, ghost ? 'g' + it.id : it.id);
      else inner += `<div class="cell empty ${view}"></div>`;
      const ptr = f.ptr && f.ptr[i] ? `<em>${esc(f.ptr[i])}</em>` : '';
      cells.push(`<div class="slot${rng && i >= rng[0] && i <= rng[1] ? ' in' : ''}">${inner}<span class="ix">${i}${ptr}</span></div>`);
    }
    let html = `<div class="arr ${view}" style="--n:${n}">${cells.join('')}</div>`;
    if (f.aux) {
      const ax = [];
      for (let i = 0; i < n; i++) {
        const it = f.aux[i];
        ax.push(`<div class="slot">${it ? cellHTML(it, 'aux', 'array', scale, it.id) : '<div class="cell empty array"></div>'}</div>`);
      }
      html += `<div class="arr aux-row array" style="--n:${n}"><span class="aux-l">G</span>${ax.join('')}</div>`;
    }
    return html;
  };
  function cellHTML(it, cls, view, scale, key) {
    if (view === 'bars') {
      const h = scale(it);
      return `<div class="cell bar ${cls}" data-k="${key}" style="--h:${h.toFixed(1)}"><span>${esc(it.t)}</span></div>`;
    }
    return `<div class="cell array ${cls}" data-k="${key}"><span>${esc(it.t)}</span></div>`;
  }
  V.scaleFor = function (items) {
    const nums = items.every((x) => x.n !== null);
    if (nums) {
      const mx = Math.max(1, ...items.map((x) => x.n));
      return (it) => 8 + (92 * Math.max(0, it.n)) / mx;
    }
    const sorted = items.slice().sort(V.cmp);
    const rank = new Map();
    sorted.forEach((x, i) => rank.set(x.t, i));
    return (it) => 14 + (86 * ((rank.get(it.t) || 0) + 1)) / sorted.length;
  };

  // ------------------------------------------------------------ ağaç çizici (SVG, konumlar arasında yumuşak geçiş)
  const NS = 'http://www.w3.org/2000/svg';
  V.TreeView = function (host) {
    this.svg = document.createElementNS(NS, 'svg');
    this.svg.setAttribute('class', 'tv');
    host.append(this.svg);
    this.pos = new Map();
    this.vb = null;
    this.raf = 0;
  };
  const ease = (t) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);
  V.TreeView.prototype.draw = function (scene, dur) {
    cancelAnimationFrame(this.raf);
    const target = new Map(scene.nodes.map((n) => [n.id, n]));
    const start = new Map();
    scene.nodes.forEach((n) => {
      const p = this.pos.get(n.id);
      if (p) start.set(n.id, p);
      else if (n.from && this.pos.get(n.from)) start.set(n.id, this.pos.get(n.from));
      else start.set(n.id, { x: n.x, y: n.y, fresh: true });
    });
    const b = bounds(scene);
    const vb1 = [b.x0 - 30, b.y0 - 36, Math.max(b.x1 - b.x0 + 60, scene.minW || 260), b.y1 - b.y0 + 72];
    if (vb1[2] === (scene.minW || 260)) vb1[0] = (b.x0 + b.x1) / 2 - vb1[2] / 2;
    const vb0 = this.vb || vb1;
    const t0 = performance.now();
    const step = (now) => {
      const t = dur ? Math.min(1, (now - t0) / dur) : 1;
      const k = ease(t);
      const cur = new Map();
      scene.nodes.forEach((n) => {
        const s = start.get(n.id);
        cur.set(n.id, { x: s.x + (n.x - s.x) * k, y: s.y + (n.y - s.y) * k, a: s.fresh ? k : 1 });
      });
      const vb = vb0.map((v, i) => v + (vb1[i] - v) * k);
      this.paint(scene, cur, vb);
      if (t < 1) this.raf = requestAnimationFrame(step);
    };
    this.raf = requestAnimationFrame(step);
    if (!dur) step(t0 + 1);
    this.pos = new Map(scene.nodes.map((n) => [n.id, { x: n.x, y: n.y }]));
    this.vb = vb1;
    void target;
  };
  function bounds(scene) {
    let x0 = Infinity,
      x1 = -Infinity,
      y0 = Infinity,
      y1 = -Infinity;
    scene.nodes.forEach((n) => {
      const w = (n.w || 40) / 2;
      x0 = Math.min(x0, n.x - w);
      x1 = Math.max(x1, n.x + w);
      y0 = Math.min(y0, n.y - 20);
      y1 = Math.max(y1, n.vert ? n.y - 17 + n.h : n.y + 20 + (n.note ? 16 : 0));
    });
    (scene.labels || []).forEach((l) => {
      x0 = Math.min(x0, l.x - 40);
      x1 = Math.max(x1, l.x + 40);
      y1 = Math.max(y1, l.y + 10);
      y0 = Math.min(y0, l.y - 14);
    });
    if (x0 === Infinity) return { x0: 0, x1: 200, y0: 0, y1: 60 };
    return { x0, x1, y0, y1 };
  }
  V.TreeView.prototype.paint = function (scene, cur, vb) {
    const svg = this.svg;
    svg.setAttribute('viewBox', vb.map((v) => v.toFixed(1)).join(' '));
    const w = svg.parentNode ? svg.parentNode.clientWidth || 600 : 600;
    // minSc: geniş ağaç telefonda bundan fazla küçülmez, kutunun içinde yana kayar
    const sc = Math.max(scene.minSc || 0, Math.min(1.25, w / vb[2]));
    if (scene.minSc) {
      const wide = vb[2] * scene.minSc > w + 1;
      svg.style.width = wide ? vb[2] * scene.minSc + 'px' : '';
      if (wide && scene.focus != null) svg.parentNode.scrollLeft = (scene.focus - vb[0]) * sc - w / 2;
    }
    svg.style.height = Math.max(90, Math.min(520, vb[3] * sc)) + 'px';
    let s = '';
    (scene.edges || []).forEach((e) => {
      const a = cur.get(e.a);
      const c = cur.get(e.b);
      if (!a || !c) return;
      const ya = a.y + (e.fromBottom || 18);
      s += `<line class="e ${e.cls || ''}" x1="${a.x + (e.dx || 0)}" y1="${ya}" x2="${c.x}" y2="${c.y - 18}" style="opacity:${Math.min(a.a, c.a)}"/>`;
    });
    scene.nodes.forEach((n) => {
      const p = cur.get(n.id);
      const op = p.a < 1 ? ` style="opacity:${p.a}"` : '';
      if (n.tri) {
        s += `<g class="bn ${n.cls || ''}"${op}><path class="bnr" d="M${p.x} ${p.y - 17}L${p.x + 22} ${p.y + 21}H${p.x - 22}Z"/><text x="${p.x}" y="${p.y + 14}">${esc(n.tri)}</text></g>`;
      } else if (n.vert) {
        const x0 = p.x - n.w / 2;
        s += `<g class="bn ${n.cls || ''}"${op}><rect class="bnr" x="${x0}" y="${p.y - 17}" width="${n.w}" height="${n.h}" rx="7"/>`;
        n.cells.forEach((c, i) => {
          const cy = p.y - 13 + i * 26;
          if (c.cls) s += `<rect class="bc ${c.cls}" x="${x0 + 3}" y="${cy + 1}" width="${n.w - 6}" height="24" rx="5"/>`;
          s += `<text${c.cls ? ' class="on"' : ''} x="${p.x}" y="${cy + 18}">${esc(c.t)}</text>`;
        });
        s += '</g>';
      } else if (n.cells) {
        const cw = n.cw;
        const x0 = p.x - n.w / 2;
        s += `<g class="bn ${n.cls || ''}"${op}><rect class="bnr" x="${x0}" y="${p.y - 17}" width="${n.w}" height="34" rx="7"/>`;
        n.cells.forEach((c, i) => {
          const cx = x0 + i * cw;
          if (i) s += `<line class="bnd" x1="${cx}" y1="${p.y - 17}" x2="${cx}" y2="${p.y + 17}"/>`;
          if (c.cls) s += `<rect class="bc ${c.cls}" x="${cx + 2}" y="${p.y - 15}" width="${cw - 4}" height="30" rx="5"/>`;
          s += `<text${c.cls ? ' class="on"' : ''} x="${cx + cw / 2}" y="${p.y + 5}">${esc(c.t)}</text>`;
        });
        s += '</g>';
      } else {
        const r = n.w / 2;
        s += `<g class="nd ${n.cls || ''}"${op}>`;
        s += r > 21 ? `<rect x="${p.x - r}" y="${p.y - 18}" width="${2 * r}" height="36" rx="18"/>` : `<circle cx="${p.x}" cy="${p.y}" r="19"/>`;
        s += `<text x="${p.x}" y="${p.y + 5}">${esc(n.label)}</text>`;
        if (n.badge != null) s += `<text class="bd" x="${p.x + r + 4}" y="${p.y - 14}">${esc(n.badge)}</text>`;
        if (n.note != null) s += `<text class="nt" x="${p.x}" y="${p.y + 34}">${esc(n.note)}</text>`;
        s += '</g>';
      }
    });
    (scene.labels || []).forEach((l) => {
      s += `<text class="lb ${l.cls || ''}" x="${l.x}" y="${l.y}">${esc(l.t)}</text>`;
    });
    svg.innerHTML = s;
  };
  V.textW = (t) => Math.max(38, String(t).length * 9.6 + 18);

  // İkili ağaç yerleşimi: içkök sırası x, derinlik y. node: {id, t, l, r}
  V.layoutBin = function (roots, mk, opt) {
    opt = opt || {};
    const nodes = [];
    const edges = [];
    let x = 0;
    const gap = opt.gap || 14;
    let prevW = 0;
    const walk = (n, d, parent) => {
      if (!n) return;
      walk(n.l, d + 1, n);
      const w = V.textW(n.t);
      x += prevW ? (prevW + w) / 2 + gap : 0;
      prevW = w;
      const cls = (mk && mk[n.id]) || '';
      nodes.push({ id: n.id, x, y: d * (opt.dy || 72), w, label: n.t, cls, badge: opt.badge ? opt.badge(n) : null, note: opt.note ? opt.note(n) : null, from: parent && parent.id });
      if (parent) edges.push({ a: parent.id, b: n.id, cls: mk && mk['e' + n.id] ? mk['e' + n.id] : '' });
      walk(n.r, d + 1, n);
    };
    roots.forEach((r, i) => {
      if (i && r) {
        x += 30;
      }
      walk(r, 0, null);
    });
    return { nodes, edges };
  };
  V.cloneT = function c(n) {
    return n ? { id: n.id, t: n.t, v: n.v, h: n.h, l: c(n.l), r: c(n.r) } : null;
  };

  // ------------------------------------------------------------ başlatma (görünür olunca kur)
  V.init = function () {
    const boxes = document.querySelectorAll('.viz[data-viz]');
    const build = (box) => {
      if (box.dataset.ready) return;
      box.dataset.ready = '1';
      const f = V.reg[box.dataset.viz];
      if (!f) {
        box.textContent = 'Animasyon bulunamadı: ' + box.dataset.viz;
        return;
      }
      try {
        f(box, box.dataset.init || '');
      } catch (err) {
        box.textContent = 'Animasyon yüklenemedi.';
        console.error(err);
      }
    };
    if (!('IntersectionObserver' in window)) return boxes.forEach(build);
    const io = new IntersectionObserver(
      (es) =>
        es.forEach((e) => {
          if (e.isIntersecting) {
            io.unobserve(e.target);
            build(e.target);
          }
        }),
      { rootMargin: '400px 0px' }
    );
    boxes.forEach((b) => io.observe(b));
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => setTimeout(V.init));
  else setTimeout(V.init);
})();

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
