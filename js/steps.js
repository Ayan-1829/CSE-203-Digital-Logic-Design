/* ===================== steps.js : step-by-step builds and row explorers ===================== */
/* [data-steps] shows a figure or a derivation one step at a time. Inside it:
     data-at="k"    hidden before step k; class "shown" from step k on, "now" at step k
     data-on="k"    always visible; class "on" from step k on (wires light up and flow)
     data-x="k"     crossed out from step k on
     data-hl="k j"  class "hl" at the listed steps only
   Back / Next / Play / Show all buttons and "Step k of n" are added above it.
   [data-rows] is a truth table with an explanation per row: clicking a row (tr[data-r], or a button
   with data-r) shows the .rx-card with the same data-r, and Play walks through every row once.
   Without JavaScript everything stays visible. */
(function () {
  const nums = (el, a) => (el.getAttribute(a) || '').split(/\s+/).filter(Boolean).map(Number);
  const ATTRS = ['data-at', 'data-on', 'data-x', 'data-hl'];
  const PLAY = '▶ Play', PAUSE = '❚❚ Pause';

  function mountSteps(root) {
    const els = Array.from(root.querySelectorAll(ATTRS.map((a) => '[' + a + ']').join(',')));
    const n = Math.max(1, ...els.map((e) => Math.max(0, ...ATTRS.flatMap((a) => nums(e, a)))));
    let cur = 1, timer = 0;
    const back = h('button', { type: 'button', class: 'btn sm', onclick: () => { stop(); go(cur - 1); } }, '◀ Back');
    const next = h('button', { type: 'button', class: 'btn sm pri', onclick: () => { stop(); go(cur + 1); } }, 'Next ▶');
    const play = h('button', { type: 'button', class: 'btn sm', onclick: () => (timer ? stop() : start()) }, PLAY);
    const all = h('button', { type: 'button', class: 'btn sm', onclick: () => { stop(); go(n); } }, 'Show all');
    const count = h('span', { class: 'st-n', 'aria-live': 'polite' });
    root.prepend(h('div', { class: 'st-bar' }, back, next, play, all, count));
    root.classList.add('st-on');

    function go(k) {
      cur = Math.max(1, Math.min(n, k));
      els.forEach((e) => {
        const at = nums(e, 'data-at')[0], on = nums(e, 'data-on')[0], x = nums(e, 'data-x')[0];
        if (at) { e.classList.toggle('shown', cur >= at); e.classList.toggle('now', cur === at); }
        if (on) e.classList.toggle('on', cur >= on);
        if (x) e.classList.toggle('x', cur >= x);
        if (e.hasAttribute('data-hl')) e.classList.toggle('hl', nums(e, 'data-hl').includes(cur));
      });
      back.disabled = cur === 1; next.disabled = all.disabled = cur === n;
      count.textContent = 'Step ' + cur + ' of ' + n;
    }
    function start() {
      if (cur === n) go(1);
      play.textContent = PAUSE;
      timer = setInterval(() => { if (cur < n) go(cur + 1); if (cur === n) stop(); }, 1800);
    }
    function stop() { clearInterval(timer); timer = 0; play.textContent = PLAY; }
    go(1);
  }

  function mountRows(root) {
    const rows = Array.from(root.querySelectorAll('tr[data-r], button[data-r]'));
    const cards = Array.from(root.querySelectorAll('.rx-card[data-r]'));
    let timer = 0, cur = 0;
    const play = h('button', { type: 'button', class: 'btn sm', onclick: () => (timer ? stop() : start()) }, PLAY);
    const bar = root.querySelector('.st-bar');
    if (bar) bar.append(play);
    root.classList.add('js');

    function pick(i) {
      cur = i;
      rows.forEach((r, j) => { r.classList.toggle('on', j === i); r.setAttribute('aria-pressed', String(j === i)); });
      cards.forEach((c) => c.classList.toggle('on', c.getAttribute('data-r') === rows[i].getAttribute('data-r')));
    }
    rows.forEach((r, i) => {
      r.addEventListener('click', () => { stop(); pick(i); });
      if (r.tagName === 'BUTTON') return;
      r.tabIndex = 0; r.setAttribute('role', 'button');
      r.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); stop(); pick(i); } });
    });
    function start() {
      play.textContent = PAUSE;
      pick(0);
      timer = setInterval(() => { if (cur < rows.length - 1) pick(cur + 1); else stop(); }, 2400);
    }
    function stop() { clearInterval(timer); timer = 0; play.textContent = PLAY; }
    pick(+(root.getAttribute('data-rows') || 0));
  }

  document.querySelectorAll('[data-steps]').forEach(mountSteps);
  document.querySelectorAll('[data-rows]').forEach(mountRows);
})();

/* ---------- figure switcher: [data-fsel="k1 k2 …"] holds buttons [data-k][data-v] (one value per key) and
   check boxes input[data-k]; the child [data-fig="v1-v2-…"] that matches the current choices is shown.
   [data-fignone] is shown when no figure matches (e.g. a JK flip-flop with the clock unticked). ---------- */
(function () {
  function init(box) {
    if (box.dataset.fselOn) return; box.dataset.fselOn = '1';
    const keys = box.dataset.fsel.split(/\s+/), st = {};
    keys.forEach((k) => {
      const c = box.querySelector(`input[data-k="${k}"]`);
      if (c) st[k] = c.checked ? '1' : '0';
      else { const b = box.querySelector(`button[data-k="${k}"].on`) || box.querySelector(`button[data-k="${k}"]`); st[k] = b ? b.dataset.v : ''; }
    });
    function show() {
      const key = keys.map((k) => st[k]).join('-');
      let hit = false;
      box.querySelectorAll(':scope > [data-fig]').forEach((f) => { const m = f.dataset.fig === key; f.hidden = !m; hit = hit || m; });
      const none = box.querySelector(':scope > [data-fignone]'); if (none) none.hidden = hit;
      box.querySelectorAll('button[data-k]').forEach((b) => { const on = st[b.dataset.k] === b.dataset.v; b.classList.toggle('on', on); b.setAttribute('aria-pressed', String(on)); });
    }
    box.addEventListener('click', (e) => { const b = e.target.closest('button[data-k]'); if (!b || !box.contains(b)) return; st[b.dataset.k] = b.dataset.v; show(); });
    box.addEventListener('change', (e) => { const c = e.target.closest('input[data-k]'); if (!c) return; st[c.dataset.k] = c.checked ? '1' : '0'; show(); });
    show();
  }
  const all = () => document.querySelectorAll('[data-fsel]').forEach(init);
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', all); else all();
})();

/* ---------- live flip-flop drawings (svg.xsim, the circuit explorer): 0/1 switches on the inputs, a CLK push
   button and LEDs on Q and Q′. The logic is the drawn circuit itself (the same gate equations as ff_net in
   _build/t07.py): the latch's two gates are iterated until they settle; if they never settle (a forbidden input
   released) one stable state is picked at random. Every copy of a drawing (the slide and the zoomed view) shares
   one state, keyed by data-sid. ---------- */
(function () {
  const S = {};
  const bn = () => document.documentElement.getAttribute('data-lang') === 'bn';
  function state(svg) {
    const sid = svg.dataset.sid;
    if (!S[sid]) {
      const [kind, fam, clk, pre, clr] = svg.dataset.sim.split(' ');
      const v = {}; svg.querySelectorAll('.xsw[data-in]').forEach((g) => { v[g.dataset.in] = g.classList.contains('on') ? 1 : 0; });
      S[sid] = { sid, kind, nand: fam === 'nand', clk: clk === '1', pre: pre === '1', clr: clr === '1', v, q: 0, qb: 1, msg: '', hit: false };
    }
    return S[sid];
  }
  function step(st, P) {
    const v = st.v, nand = st.nand, q0 = st.q, qb0 = st.qb;
    const pre = st.pre ? (nand ? 1 - v.pre : v.pre) : 0, clr = st.clr ? (nand ? 1 - v.clr : v.clr) : 0;   // 1 = active
    let sv, rv, sl, rl;
    if (!st.clk) { sl = v.s; rl = v.r; }                     // a bare latch: the switches drive the latch directly (S′, R′ for NAND)
    else {
      if (st.kind === 'd') { sv = v.d; rv = 1 - v.d; } else if (st.kind === 't') { sv = rv = v.t; }
      else if (st.kind === 'jk') { sv = v.j; rv = v.k; } else { sv = v.s; rv = v.r; }
      let si, ri;
      if (st.kind === 'jk' || st.kind === 't') { si = sv & qb0 & P; ri = rv & q0 & P; } else { si = sv & P; ri = rv & P; }
      sl = nand ? 1 - si : si; rl = nand ? 1 - ri : ri;   // NAND steering inverts, AND steering does not
    }
    const f = nand ? (a, b) => [1 - (sl & b & (1 - pre)), 1 - (rl & a & (1 - clr))]
                   : (a, b) => [1 - (rl | b | clr), 1 - (sl | a | pre)];
    let q = q0, qb = qb0, ok = false;
    for (let i = 0; i < 12; i++) { const [a, b] = f(q, qb); if (a === q && b === qb) { ok = true; break; } q = a; qb = b; }
    st.msg = ''; st.why = '';
    if (!ok) {   // the two gates race: one of the stable states wins, nobody can say which
      const pick = Math.random() < 0.5 ? 0 : 1; q = pick; qb = 1 - pick;
      const [a, b] = f(q, qb); if (a !== q || b !== qb) { q = 1 - pick; qb = pick; }
      st.msg = bn() ? 'অনিশ্চিত: Q এলোমেলোভাবে স্থির হলো' : 'unpredictable: Q settled at random'; st.why = 'race';
    } else if (q === qb) { st.msg = bn() ? 'অনুমোদিত নয়: Q = Q′' : 'not allowed: Q = Q′'; st.why = 'bad'; }
    st.q = q; st.qb = qb;
  }
  function paint(st) {
    document.querySelectorAll(`svg.xsim[data-sid="${st.sid}"]`).forEach((svg) => {
      svg.querySelectorAll('.xsw[data-in]').forEach((g) => {
        const on = st.v[g.dataset.in] === 1; g.classList.toggle('on', on); g.setAttribute('aria-checked', String(on));
        const t = g.querySelector('.v'); if (t) t.textContent = on ? '1' : '0';
      });
      svg.querySelectorAll('.xbtn').forEach((g) => g.classList.toggle('hit', st.hit));
      const lq = svg.querySelector('[data-led="q"]'), lqb = svg.querySelector('[data-led="qn"]');
      if (lq) lq.classList.toggle('on', st.q === 1); if (lqb) lqb.classList.toggle('on', st.qb === 1);
      const m = svg.querySelector('[data-msg]'); if (m) m.textContent = st.msg;
      const qb = svg.querySelector('.xq'); if (qb) qb.style.display = st.msg ? '' : 'none';
    });
    if (pop && pop.sid === st.sid) { if (st.why) fillWhy(st); else closeWhy(); }
  }
  /* ---- the "?" next to a warning: a small box saying why the state is forbidden or unpredictable ---- */
  let pop = null;
  function whyText(st) {
    const B = bn(), n = st.nand;
    if (st.why === 'bad') return B ? {
      h: 'কেন এটি অনুমোদিত নয়?',
      p: ['Latch-এর set দিক আর reset দিক একই সঙ্গে চালু হয়েছে (যেমন S = R = 1, NAND latch-এ S′ = R′ = 0, অথবা preset আর clear একসাথে)।',
        n ? 'NAND latch-এ চালু input মানে 0, আর কোনো input 0 হলে NAND gate সবসময় 1 দেয়। তাই দুটি gate-ই 1 দেয়: Q = 1 এবং Q′ = 1।'
          : 'NOR latch-এ চালু input মানে 1, আর কোনো input 1 হলে NOR gate সবসময় 0 দেয়। তাই দুটি gate-ই 0 দেয়: Q = 0 এবং Q′ = 0।',
        'Q′-এর হওয়ার কথা Q-এর উল্টো। Q = Q′ হলে circuit আর একটি bit মনে রাখছে না, তাই এই input নিষিদ্ধ।',
        'আরও সমস্যা: দুটি input একসাথে সরালে gate দুটি প্রতিযোগিতা করে, আর শেষে Q কত হবে আগে বলা যায় না।'] } : {
      h: 'Why is this not allowed?',
      p: ['The set side and the reset side of the latch are driven at the same time (S = R = 1, S′ = R′ = 0 on a NAND latch, or preset and clear together).',
        n ? 'In a NAND latch an active input is a 0, and a NAND gate with any 0 input always gives 1. So both gates give 1: Q = 1 and Q′ = 1.'
          : 'In a NOR latch an active input is a 1, and a NOR gate with any 1 input always gives 0. So both gates give 0: Q = 0 and Q′ = 0.',
        'Q′ is meant to be the opposite of Q. With Q = Q′ the circuit no longer stores one bit, so this input is forbidden.',
        'Worse: if both inputs are released together, the two gates race and the final Q cannot be predicted.'] };
    return B ? {
      h: 'কেন Q অনিশ্চিত?',
      p: ['যে দুটি input Q = Q′ করে রেখেছিল, সে দুটি একই মুহূর্তে সরানো হয়েছে।',
        'এখন দুটি latch gate-ই “ধরে রাখো” input দেখে, আর দুটি output একসাথে বদলাতে শুরু করে।',
        `কোন gate জিতবে তা gate-এর delay-এর খুব ছোট পার্থক্যের ওপর নির্ভর করে, তাই Q 0 বা 1 যেকোনোটি হতে পারে। এখানে Q = ${st.q} হয়েছে।`,
        'এই কারণেও input-টি নিষিদ্ধ: এরপর ফল কী হবে আগে থেকে জানা যায় না।'] } : {
      h: 'Why is Q unpredictable?',
      p: ['The two inputs that forced Q = Q′ were removed at the same moment.',
        'Now both latch gates see their “hold” input, and both outputs start to flip at once.',
        `Which gate wins depends on tiny differences in gate delay, so Q can end at 0 or at 1. This time it settled at Q = ${st.q}.`,
        'That is the second reason the input is forbidden: what comes after it cannot be known in advance.'] };
  }
  function fillWhy(st) {
    const t = whyText(st);
    pop.box.querySelector('.xwhy-h').textContent = t.h;
    pop.box.querySelector('.xwhy-p').replaceChildren(...t.p.map((x) => { const li = document.createElement('li'); li.textContent = x; return li; }));
  }
  function placeWhy() {   /* put the box where it covers no switch, button or LED: beside the drawing first, then anywhere on screen */
    if (!pop) return;
    const r = pop.btn.getBoundingClientRect(), b = pop.box, W = innerWidth, H = innerHeight;
    if (!r.width) { closeWhy(); return; }               // the button went away (figure switched or zoom closed)
    const svg = pop.btn.closest('svg'), R = svg.getBoundingClientRect(), w = b.offsetWidth, h = b.offsetHeight, m = 10;
    const ov = document.querySelector('.fz-ov.on'), scope = ov || document;
    const keep = [...scope.querySelectorAll('[data-in], .xled, button, input, a[href], select, .fz-btn')].filter((e) => !b.contains(e))
      .map((e) => e.getBoundingClientRect()).filter((q) => q.width && q.height && q.bottom > 0 && q.top < H && q.right > 0 && q.left < W);
    const clampX = (x) => Math.min(Math.max(8, x), W - w - 8), clampY = (y) => Math.min(Math.max(8, y), H - h - 8);
    const cands = [[R.right + m, r.bottom - h], [R.left - w - m, r.bottom - h], [r.right - w, R.bottom + m], [r.right - w, R.top - h - m], [r.right - w, r.top - h - m]];
    for (const fy of [0.5, 0, 1]) for (const fx of [0.5, 1, 0]) cands.push([(W - w) * fx, (H - h) * fy]);
    let best = null;
    for (const [cx, cy] of cands) {
      const x = clampX(cx), y = clampY(cy);
      let cover = 0;
      for (const q of keep) { const ox = Math.min(x + w, q.right) - Math.max(x, q.left), oy = Math.min(y + h, q.bottom) - Math.max(y, q.top); if (ox > 0 && oy > 0) cover += ox * oy; }
      if (!best || cover < best.cover) best = { x, y, cover };
      if (!cover) break;
    }
    b.style.left = best.x + 'px'; b.style.top = best.y + 'px';
  }
  function openWhy(btn, st) {
    closeWhy();
    const box = document.createElement('div'); box.className = 'xwhy'; box.setAttribute('role', 'dialog');
    box.innerHTML = '<button type="button" class="xwhy-x" aria-label="Close">✕</button><p class="xwhy-h"></p><ul class="xwhy-p"></ul>';
    document.body.appendChild(box); pop = { box, btn, sid: st.sid };
    fillWhy(st); placeWhy(); box.setAttribute('aria-label', box.querySelector('.xwhy-h').textContent);
    box.querySelector('.xwhy-x').addEventListener('click', (e) => { e.stopPropagation(); closeWhy(true); });
    box.addEventListener('pointerdown', (e) => e.stopPropagation());
    box.querySelector('.xwhy-x').focus({ preventScroll: true });
  }
  function closeWhy(refocus) {
    if (!pop) return; const b = pop.btn; pop.box.remove(); pop = null;
    if (refocus && b.isConnected) b.focus({ preventScroll: true });
  }
  window.addEventListener('keydown', (e) => { if (pop && e.key === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); closeWhy(true); } }, true);
  document.addEventListener('pointerdown', (e) => { if (pop && !pop.box.contains(e.target) && !(e.target.closest && e.target.closest('.xq'))) closeWhy(); }, true);
  window.addEventListener('resize', placeWhy); window.addEventListener('hashchange', () => closeWhy());
  document.addEventListener('scroll', placeWhy, true);
  function act(g) {
    const svg = g.closest('svg.xsim'); if (!svg) return;
    const st = state(svg), k = g.dataset.in;
    if (k === 'why') { if (pop && pop.btn === g) closeWhy(); else if (st.why) openWhy(g, st); return; }
    if (k === 'clk') {
      if (st.hit) return;
      st.hit = true; step(st, 1); paint(st);                  // the narrow pulse after the rising edge
      setTimeout(() => { st.hit = false; step(st, 0); paint(st); }, 350);
    } else { st.v[k] = st.v[k] ? 0 : 1; step(st, 0); paint(st); }
  }
  document.addEventListener('click', (e) => { const g = e.target.closest && e.target.closest('svg.xsim [data-in]'); if (g) { e.stopPropagation(); act(g); } });
  document.addEventListener('keydown', (e) => {
    const g = e.target.closest && e.target.closest('svg.xsim [data-in]');
    if (!g || (e.key !== 'Enter' && e.key !== ' ')) return;
    e.preventDefault(); e.stopPropagation(); act(g);
  }, true);
  window.FFSIM = { state, step };
})();
