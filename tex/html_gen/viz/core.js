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
