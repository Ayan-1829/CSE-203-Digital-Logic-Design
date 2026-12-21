/* ===================== games-hands.js : hands-on games, one per topic (needs core.js, kmap.js, games-dld.js) =====================
   Not multiple choice: you drag pieces into place, flip switches, draw waveforms, group cells or solve a puzzle.
   Each game runs rounds through roundGame(): a round is built fresh (never the same one twice in a game), the
   player works on it, presses Check (or the game notices a solution by itself), and gets an explanation.
   Dragging works with a mouse, a pen or a finger; every piece can also be clicked (or Enter) and then placed. */

/* ---------- drag kit: tokens (.dk-tok) are dropped on slots (.dk-slot) inside root ---------- */
function dragKit(root, onDrop) {
  let sel = null, drag = null;
  const clearSel = () => { if (sel) sel.classList.remove('sel'); sel = null; };
  const slotAt = (x, y) => { const e = document.elementFromPoint(x, y); const s = e && e.closest && e.closest('.dk-slot'); return s && root.contains(s) ? s : null; };
  root.addEventListener('pointerdown', (e) => {
    const t = e.target.closest('.dk-tok'); if (!t || !root.contains(t) || t.disabled) return;
    drag = { t, x: e.clientX, y: e.clientY, ghost: null, over: null, id: e.pointerId };
  });
  root.addEventListener('pointermove', (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    if (!drag.ghost) {
      if (Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 6) return;
      const r = drag.t.getBoundingClientRect();
      drag.ghost = drag.t.cloneNode(true); drag.ghost.classList.add('dk-ghost');
      Object.assign(drag.ghost.style, { width: r.width + 'px', height: r.height + 'px' });
      drag.dx = e.clientX - r.left; drag.dy = e.clientY - r.top;
      (root.closest('.demo') || root).append(drag.ghost); drag.t.classList.add('dk-lift');
      try { drag.t.setPointerCapture(e.pointerId); } catch (er) { /* ignore */ }
    }
    drag.ghost.style.left = (e.clientX - drag.dx) + 'px'; drag.ghost.style.top = (e.clientY - drag.dy) + 'px';
    const s = slotAt(e.clientX, e.clientY);
    if (s !== drag.over) { if (drag.over) drag.over.classList.remove('dk-over'); drag.over = s; if (s) s.classList.add('dk-over'); }
  });
  const end = (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    const d = drag; drag = null;
    if (!d.ghost) return;   /* no movement: the click handler below picks it */
    d.ghost.remove(); d.t.classList.remove('dk-lift'); if (d.over) d.over.classList.remove('dk-over');
    d.t.dataset.dragged = '1'; setTimeout(() => { delete d.t.dataset.dragged; }, 50);
    const s = slotAt(e.clientX, e.clientY);
    clearSel(); if (s) onDrop(d.t, s);
  };
  root.addEventListener('pointerup', end); root.addEventListener('pointercancel', end);
  root.addEventListener('click', (e) => {
    const t = e.target.closest('.dk-tok');
    if (t && root.contains(t)) { if (t.dataset.dragged || t.disabled) return; const was = sel === t; clearSel(); if (!was) { sel = t; t.classList.add('sel'); } return; }
    const s = e.target.closest('.dk-slot');
    if (s && root.contains(s) && sel) { const tk = sel; clearSel(); onDrop(tk, s); }
  });
  return { clear: clearSel };
}
const tok = (label, data, cls) => { const b = h('button', { type: 'button', class: 'dk-tok' + (cls ? ' ' + cls : '') }, label); Object.assign(b.dataset, data || {}); return b; };
const slotEl = (data, cls, kids) => { const b = h('button', { type: 'button', class: 'dk-slot' + (cls ? ' ' + cls : '') }, kids || ''); Object.assign(b.dataset, data || {}); return b; };
const stars = (n) => '★★★'.slice(0, n) + '☆☆☆'.slice(0, 3 - n);

/* ---------- round frame ----------
   cfg.make(level) → { key, el, check() → { ok, msg, marks? }, answer() → msg, auto? }  (auto: the round calls api.solved itself)
   api passed to make: { solved(msg), mistake() } */
function roundGame(root, id, cfg) {
  if (cfg.hex) root.setAttribute('data-no-subs', '');   /* hex numbers such as B2 are not names (subs.js) */
  const ROUNDS = cfg.rounds || 5, T = gmTimer(), used = new Set();
  let n, solved, miss, cur, tries, state;   /* state: 'play' | 'won' | 'shown' | 'end' */
  const stats = h('div', { class: 'row tight' }), stage = h('div', { class: 'hg-stage' }), foot = h('div', { class: 'hg-foot' });
  const api = { solved: (msg) => win(msg), mistake: () => { miss++; tries++; put(); } };
  function fresh() {
    let r, k = 0;
    do { r = cfg.make(api, n); k++; } while (used.has(r.key) && k < 80);
    if (k >= 80) used.clear();
    used.add(r.key); return r;
  }
  function start() { n = 0; solved = 0; miss = 0; T.reset(); T.start(); next(); }
  function next() {
    if (n >= ROUNDS) return finish();
    n++; tries = 0; state = 'play'; cur = fresh();
    gmPut(stage, cur.el); paintFoot(); put(); focusBox();
  }
  function check() {
    if (state !== 'play' || !cur.check) return;
    const r = cur.check();
    if (r.ok) return win(r.msg);
    miss++; tries++; put();
    gmPut(foot, h('div', { class: 'qg-why is-bad' }, h('div', { class: 'qg-verdict' }, 'Not yet.'), ' ', h('div', { class: 'qg-because' }, r.msg || 'Something is still wrong. Look at the marked parts.')),
      h('div', { class: 'row' }, gmBtn('Check', check, 'pri'), tries >= 2 && cur.answer ? gmBtn('Show the answer', reveal) : null));
  }
  function reveal() { state = 'shown'; const msg = cur.answer(); gmPut(foot, h('div', { class: 'qg-why is-bad' }, h('div', { class: 'qg-verdict' }, 'Answer:'), ' ', h('div', { class: 'qg-because' }, msg)), h('div', { class: 'row' }, nextBtn())); }
  function win(msg) {
    if (state !== 'play') return;
    state = 'won'; solved++; put();
    if (cur.lock) cur.lock();
    gmPut(foot, h('div', { class: 'qg-why is-ok' }, h('div', { class: 'qg-verdict' }, tries ? 'Solved!' : 'Perfect!'), ' ', h('div', { class: 'qg-because' }, msg || '')), h('div', { class: 'row' }, nextBtn()));
    focusBox();
  }
  const nextBtn = () => gmBtn(n >= ROUNDS ? 'See the score ▶' : 'Next round ▶', next, 'pri');
  function paintFoot() {
    gmPut(foot, cur.auto ? h('p', { class: 'small muted' }, cfg.hint || '') : h('div', { class: 'row' }, gmBtn('Check', check, 'pri'), h('span', { class: 'small muted' }, cfg.hint || '')));
  }
  function finish() {
    T.stop(); state = 'end';
    const st = solved === ROUNDS ? (miss === 0 ? 3 : miss <= ROUNDS ? 2 : 1) : solved >= ROUNDS / 2 ? 1 : 0;
    const best = gmBest(id), isNew = gmSaveBest(id, st * 1000 - miss, (a, b) => a > b);
    put();
    gmPut(stage, h('div', { class: 'hg-end' }, h('div', { class: 'hg-stars', 'aria-label': st + ' of 3 stars' }, stars(st)),
      gmWin(st === 3 ? 'Flawless!' : solved === ROUNDS ? 'All rounds solved!' : 'Game over.', `${solved} of ${ROUNDS} rounds solved, ${miss} mistake${miss === 1 ? '' : 's'}, ${mmss(T.secs())}.`, isNew && best != null ? ' New best!' : ''),
      h('p', { class: 'small muted' }, cfg.outro || 'Every game makes new rounds.')));
    gmPut(foot, h('div', { class: 'row' }, gmBtn('Play again', start, 'pri')));
  }
  function put() { gmPut(stats, kv('round', `${Math.min(n, ROUNDS)} / ${ROUNDS}`), kv('solved', solved), kv('mistakes', miss), kv('time', mmss(T.secs()))); }
  function focusBox() { const a = document.activeElement; if (a === document.body || !a || box.contains(a)) box.focus({ preventScroll: true }); }
  const box = demoBox(cfg.title, cfg.sub, stats, stage, foot);
  root.append(box);
  box.addEventListener('keydown', (e) => { if (state === 'play' && cur && cur.onKey && !(e.target.closest && e.target.closest('input,select,textarea')) && cur.onKey(e.key)) { e.preventDefault(); e.stopPropagation(); } });
  gmKeys(box, { Enter: () => { if (state === 'play' && !cur.auto) check(); else if (state === 'won' || state === 'shown') next(); else if (state === 'end') start(); } });
  let seen = false;
  const tick = setInterval(() => {
    if (box.isConnected) seen = true; else if (seen) { clearInterval(tick); return; }
    if (state !== 'end' && T.secs()) { const t = stats.querySelector('.kv:last-child b'); if (t) t.textContent = mmss(T.secs()); }
  }, 1000);
  start();
}

/* ================= Topic 1: Sort It (drag into bins) ================= */
const SORT_SETS = [
  { a: 'Analog', b: 'Digital', A: ['Mercury thermometer', 'Microphone output voltage', 'Dimmer-knob brightness', 'Vinyl record groove', 'Speedometer needle', 'Water level in a tank', 'Loudspeaker cone movement', 'Light from the sun'],
    B: ['Light switch: ON or OFF', 'Photo stored on a USB stick', 'Text message bits', 'Keypad PIN 4729', 'Clock pulse train (0 and 1)', 'QR code', 'Digital watch display', 'A byte: 01000001'] },
  { a: 'Combinational', b: 'Sequential', A: ['Half adder', 'Full adder', '3-to-8 decoder', 'Multiplexer', 'Priority encoder', 'Magnitude comparator', 'BCD-to-7-segment decoder', 'Parity generator'],
    B: ['D flip-flop', 'SR latch', 'Binary counter', 'Shift register', 'Traffic-light controller', 'RAM cell', 'Sequence detector', 'Vending-machine controller'] }
];
DEMOS['bin-sort'] = (root) => roundGame(root, 'bin-sort', {
  title: 'Sort It', sub: 'Drag each card into the right bin, then press Check.', rounds: 4, hint: 'Drag a card, or click it and then click a bin.',
  outro: 'Analog values can take any value in a range; digital ones take only fixed levels. A circuit with memory is sequential.',
  make(api, r) {
    const set = SORT_SETS[r % 2], pickA = shuffle(set.A).slice(0, 3), pickB = shuffle(set.B).slice(0, 3);
    const items = shuffle(pickA.map((t) => [t, 'a']).concat(pickB.map((t) => [t, 'b'])));
    const pool = h('div', { class: 'hs-pool dk-slot', 'data-bin': '' });
    const bins = ['a', 'b'].map((k) => slotEl({ bin: k }, 'hs-bin', [h('b', null, set[k])]));
    items.forEach(([t, k]) => pool.append(tok(t, { want: k }, 'hs-card')));
    const el = h('div', { class: 'hs-wrap' }, pool, h('div', { class: 'hs-bins' }, bins));
    dragKit(el, (t, s) => { const tgt = s.dataset.bin ? s : pool; t.classList.remove('bad', 'good'); tgt.append(t); });
    return { key: pickA.concat(pickB).sort().join('|'), el,
      check() {
        let bad = 0, left = pool.querySelectorAll('.dk-tok').length;
        el.querySelectorAll('.hs-bin .dk-tok').forEach((t) => { const ok = t.dataset.want === t.parentNode.dataset.bin; t.classList.toggle('good', ok); t.classList.toggle('bad', !ok); if (!ok) bad++; });
        if (left) return { ok: false, msg: `${left} card${left > 1 ? 's are' : ' is'} still unsorted.` };
        return bad ? { ok: false, msg: `${bad} card${bad > 1 ? 's are' : ' is'} in the wrong bin (marked). Drag ${bad > 1 ? 'them' : 'it'} across.` } : { ok: true, msg: r % 2 ? 'Sequential circuits remember: flip-flops, latches, counters, registers and controllers. Combinational outputs depend only on the inputs now.' : 'Digital signals have only fixed levels (0 or 1); analog ones vary smoothly.' };
      },
      answer() { el.querySelectorAll('.dk-tok').forEach((t) => { bins[t.dataset.want === 'a' ? 0 : 1].append(t); t.classList.remove('bad'); t.classList.add('good'); }); return `${set.a}: ${pickA.join(', ')}. ${set.b}: ${pickB.join(', ')}.`; },
      lock() { el.querySelectorAll('.dk-tok').forEach((t) => { t.disabled = true; }); } };
  }
});

/* ================= Topic 2: Base Match (drag to pair equal values) ================= */
const BASES = [[2, '₂'], [8, '₈'], [10, '₁₀'], [16, '₁₆']];
DEMOS['base-match'] = (root) => roundGame(root, 'base-match', {
  hex: true,
  title: 'Base Match', sub: 'Every card on the left equals one card on the right, written in another base. Drag each card onto its twin.', rounds: 4, hint: 'Drag a card onto its twin, or click it and then click the twin.',
  outro: 'To compare bases, convert both to decimal, or group binary digits in 3s (octal) and 4s (hex).',
  make(api, r) {
    const vals = []; while (vals.length < 5) { const v = ri(5, r < 2 ? 63 : 255); if (!vals.includes(v)) vals.push(v); }
    const fmt = (v, b) => (b === 2 ? g4(v.toString(2)) : v.toString(b).toUpperCase());
    const pairs = vals.map((v) => { const [b1, b2] = shuffle(BASES).slice(0, 2); return { v, l: fmt(v, b1[0]) + b1[1], r: fmt(v, b2[0]) + b2[1] }; });
    let left = pairs.length;
    const L = h('div', { class: 'bm-col' }, pairs.map((p) => tok(p.l, { v: p.v }, 'bm-card mono')));
    const R = h('div', { class: 'bm-col' }, shuffle(pairs).map((p) => slotEl({ v: p.v }, 'bm-slot mono', [p.r])));
    const el = h('div', { class: 'bm-wrap' }, L, h('div', { class: 'bm-mid', 'aria-hidden': 'true' }, '⇄'), R);
    dragKit(el, (t, s) => {
      if (s.classList.contains('done')) return;
      if (t.dataset.v === s.dataset.v) { s.classList.add('done'); s.append(h('small', null, ' = ' + t.textContent + ' = ' + t.dataset.v + '₁₀')); t.remove(); if (!--left) api.solved('All five pairs matched.'); }
      else { api.mistake(); s.classList.add('shake'); t.classList.add('shake'); setTimeout(() => { s.classList.remove('shake'); t.classList.remove('shake'); }, 500); }
    });
    return { key: vals.sort().join(','), el, auto: true };
  }
});

/* ================= Topic 3: Gate Fixer (drag gates into empty slots) ================= */
const FIX_GATES = ['AND', 'OR', 'NAND', 'NOR', 'XOR', 'XNOR'];
DEMOS['gate-fixer'] = (root) => roundGame(root, 'gate-fixer', {
  title: 'Gate Fixer', sub: 'Some gates are missing. Drag gates into the empty boxes so the circuit’s output column matches the target.', rounds: 5,
  hint: 'Your circuit’s F column updates as you place gates.', outro: 'Read the target column row by row: which gate gives exactly those outputs?',
  make(api, r) {
    const two = r >= 2;
    let g1, g2, target;
    const f = (a, b, c, x, y) => (two ? gateEval(y, [gateEval(x, [a, b]), c]) : gateEval(x, [a, b]));
    const rows = two ? range(8).map((m) => [m >> 2 & 1, m >> 1 & 1, m & 1]) : range(4).map((m) => [m >> 1 & 1, m & 1, 0]);
    do { g1 = pick(FIX_GATES); g2 = pick(FIX_GATES); target = rows.map(([a, b, c]) => f(a, b, c, g1, g2)).join(''); } while (/^(0+|1+)$/.test(target));
    const place = [null, null];
    const slots = (two ? [0, 1] : [0]).map((i) => slotEl({ i }, 'gf-slot', [h('span', { class: 'muted' }, 'drop a gate')]));
    const pal = h('div', { class: 'gf-pal' }, FIX_GATES.map((g) => tok(h('span', null, gateSvg(g, { scale: 0.9 }), h('small', null, g)), { g }, 'gf-tok')));
    const head = two ? ['A', 'B', 'C', 'target F', 'your F'] : ['A', 'B', 'target F', 'your F'];
    const tt = h('table', { class: 'tt gf-tt' }, h('thead', null, h('tr', null, head.map((x) => h('th', null, x)))), h('tbody'));
    function paint() {
      const tb = tt.querySelector('tbody'); clear(tb);
      rows.forEach(([a, b, c], k) => {
        const have = place[0] && (!two || place[1]) ? f(a, b, c, place[0], place[1]) : '·';
        tb.append(h('tr', null, (two ? [a, b, c] : [a, b]).map((v) => h('td', null, String(v))), h('td', null, target[k]), h('td', { class: have === '·' ? '' : String(have) === target[k] ? 'gf-ok' : 'gf-bad' }, String(have))));
      });
    }
    const wire = (t) => h('span', { class: 'gf-wire' }, t);
    const circuit = two
      ? h('div', { class: 'gf-circ' }, h('div', { class: 'gf-in' }, wire('A'), wire('B')), slots[0], h('span', { class: 'gf-arrow' }, '→'), h('div', { class: 'gf-in2' }, slots[1], wire('C ↗')), h('span', { class: 'gf-arrow' }, '→ F'))
      : h('div', { class: 'gf-circ' }, h('div', { class: 'gf-in' }, wire('A'), wire('B')), slots[0], h('span', { class: 'gf-arrow' }, '→ F'));
    if (two) { slots[1].before(h('span', { class: 'gf-note small muted' }, 'gate 1 →')); }
    const el = h('div', { class: 'gf-wrap' }, h('div', null, circuit, pal), h('div', { class: 'gf-side' }, tt));
    dragKit(el, (t, s) => { const i = +s.dataset.i; place[i] = t.dataset.g; gmPut(s, gateSvg(t.dataset.g, { scale: 1.3 }), h('small', null, t.dataset.g)); s.classList.add('full'); paint();
      if (place[0] && (!two || place[1]) && rows.every(([a, b, c], k) => String(f(a, b, c, place[0], place[1])) === target[k])) api.solved(two ? `Gate 1 = ${place[0]}, gate 2 = ${place[1]}: every row matches.` : `${place[0]} gives ${sp(target)}.`); });
    paint();
    return { key: (two ? 'b' : 'a') + target, el, auto: true, lock() { el.querySelectorAll('.dk-tok').forEach((t) => { t.disabled = true; }); } };
  }
});

/* ================= Topic 4: Group the 1s (K-map puzzle) ================= */
const GCOLS = ['#2563A8', '#D97706', '#0F766E', '#9333EA', '#BE185D', '#4D7C0F', '#B45309', '#0369A1'];
DEMOS['kmap-group'] = (root) => roundGame(root, 'kmap-group', {
  title: 'Group the 1s', sub: 'Click cells to select a rectangle of 1, 2, 4 or 8 cells (it may wrap around the edges), then press Make group. Cover every 1 with as few, as large groups as you can.', rounds: 4,
  outro: 'Fewest groups, each as big as possible: that is the minimal SOP.',
  make(api, r) {
    const n = r < 2 ? 3 : 4, N = 1 << n, V = KVARS.slice(0, n), L = kLayout(n);
    let fn, m;
    do { fn = range(N).map(() => 0); shuffle(range(N)).slice(0, n === 3 ? ri(3, 5) : ri(5, 9)).forEach((i) => { fn[i] = 1; }); if (n === 4 && rnd(2)) shuffle(range(N).filter((i) => !fn[i])).slice(0, 2).forEach((i) => { fn[i] = 2; }); m = minimize(V, fn); } while (m.sop.cover.length < 2 || m.sop.cover.length > 4);
    const best = m.sop.cover.length, groups = [], sel = new Set();
    const cells = {}, grid = h('div', { class: 'kg-grid', style: { gridTemplateColumns: `auto repeat(${L.cg.length}, 1fr)` } });
    grid.append(kmapCorner(h('div', { class: 'kg-corner' }), L.rv.join(''), L.cv.join('')));
    L.cg.forEach((g) => grid.append(h('div', { class: 'kg-h' }, bin(g, L.cb))));
    L.rg.forEach((rg, ri2) => {
      grid.append(h('div', { class: 'kg-h' }, bin(rg, L.rb)));
      L.cg.forEach((_, ci) => { const mt = kMin(L, ri2, ci); const c = h('button', { type: 'button', class: 'kg-cell v' + fn[mt], onclick: () => toggle(mt) }, fn[mt] === 2 ? 'X' : String(fn[mt]), h('i', { class: 'kg-bars' })); cells[mt] = c; grid.append(c); });
    });
    const chips = h('div', { class: 'kg-chips' }), msg = h('p', { class: 'small muted' });
    const mk = gmBtn('Make group', make, 'pri'), clr = gmBtn('Clear selection', () => { sel.clear(); paint(); });
    function toggle(mt) { if (done) return; sel.has(mt) ? sel.delete(mt) : sel.add(mt); paint(); }
    function cube(set) {   /* {val, mask} when set is exactly one implicant cube, else null */
      const a = [...set]; if (!a.length) return null;
      let and = N - 1, or = 0; a.forEach((x) => { and &= x; or |= x; });
      const mask = and ^ or; return a.length === 1 << pop(mask) ? { val: and, mask } : null;
    }
    const term = (c) => pr(termSOP({ val: c.val, mask: c.mask }, V));
    function make() {
      if (done) return;
      const c = cube(sel);
      if (!c) { api.mistake(); msg.textContent = 'That is not a group: it must be a rectangle of 1, 2, 4 or 8 cells (edges wrap around).'; return; }
      if ([...sel].some((x) => fn[x] === 0)) { api.mistake(); msg.textContent = 'A group may not contain a 0.'; return; }
      if (![...sel].some((x) => fn[x] === 1)) { msg.textContent = 'A group of only don’t-cares is not needed.'; return; }
      groups.push({ cells: new Set(sel), c }); sel.clear(); msg.textContent = ''; paint(); finished();
    }
    function finished() {
      const left = range(N).filter((x) => fn[x] === 1 && !groups.some((g) => g.cells.has(x)));
      if (left.length) return;
      done = true;
      const expr = groups.map((g) => term(g.c)).join(' + '), ok = groups.length === best && groups.every((g) => isPrime(g.c));
      if (ok) api.solved(`F = ${expr}. ${best} group${best > 1 ? 's' : ''}: minimal.`);
      else { api.mistake(); msg.textContent = ''; showRetry(expr); }
    }
    function isPrime(c) {   /* cannot grow by freeing one more variable */
      for (let b = 0; b < n; b++) { const bit = 1 << b; if (c.mask & bit) continue; const m2 = c.mask | bit, v2 = c.val & ~bit; let okAll = true; for (let x = 0; x < N; x++) if ((x & ~m2) === v2 && fn[x] === 0) { okAll = false; break; } if (okAll) return false; }
      return true;
    }
    let done = false, retry = null;
    function showRetry(expr) {
      retry = h('div', { class: 'qg-why is-bad' }, h('b', null, 'Every 1 is covered, but it can be smaller. '), `Your F = ${expr} uses ${groups.length} group(s). The minimal SOP needs ${best}, each as large as possible. `, gmBtn('Try again', () => { groups.length = 0; done = false; retry.remove(); paint(); }, 'sm'));
      el.append(retry);
    }
    function paint() {
      range(N).forEach((x) => {
        const c = cells[x]; c.classList.toggle('sel', sel.has(x));
        const gs = groups.map((g, i) => (g.cells.has(x) ? i : -1)).filter((i) => i >= 0);
        c.querySelector('.kg-bars').style.background = gs.length ? `linear-gradient(90deg, ${gs.map((i, k) => `${GCOLS[i % 8]} ${k * 100 / gs.length}% ${(k + 1) * 100 / gs.length}%`).join(',')})` : '';
        c.classList.toggle('in', gs.length > 0);
      });
      gmPut(chips, groups.map((g, i) => h('button', { type: 'button', class: 'kg-chip', style: { borderColor: GCOLS[i % 8] }, title: 'Remove this group', onclick: () => { if (done) return; groups.splice(i, 1); paint(); } }, h('i', { style: { background: GCOLS[i % 8] } }), term(g.c), ' ✕')));
    }
    const el = h('div', { class: 'kg-wrap' }, h('div', { class: 'kg-left' }, grid), h('div', { class: 'kg-right' }, h('div', { class: 'row' }, mk, clr), h('p', { class: 'small' }, `Goal: ${best} group${best > 1 ? 's' : ''}${fn.includes(2) ? ' (X cells may be used, never needed)' : ''}.`), chips, msg));
    paint();
    return { key: fn.join(''), el, auto: true, lock() { done = true; } };
  }
});

/* ================= Topic 5: Carry Chain (switch the sum and carry bits) ================= */
DEMOS['carry-chain'] = (root) => roundGame(root, 'carry-chain', {
  title: 'Carry Chain', sub: 'Work the 4-bit ripple adder column by column: click the carry and sum bits to set them, then press Check.', rounds: 5,
  hint: 'Start at the right-hand column. Click a bit to flip it.', outro: 'Each column adds A + B + carry-in: the sum bit stays, the carry moves one column left.',
  make(api, r) {
    const a = ri(3, 15), b = ri(3, 15), s = a + b, A = bits4(a), B = bits4(b);
    const cin = [0]; for (let i = 0; i < 4; i++) cin.push(((a >> i & 1) + (b >> i & 1) + cin[i]) >> 1);   /* cin[i] into column i, cin[4] = Cout */
    const val = { c: [0, 0, 0, 0, 0], s: [0, 0, 0, 0] };
    const cell = (kind, i) => { const btn = h('button', { type: 'button', class: 'cc-bit ' + kind, 'aria-label': (kind === 'c' ? 'carry into column ' : 'sum bit ') + i, onclick: () => { if (locked) return; val[kind][i] ^= 1; btn.textContent = val[kind][i]; btn.classList.remove('bad', 'good'); } }, '0'); return btn; };
    const cBtns = [1, 2, 3, 4].map((i) => cell('c', i)), sBtns = [0, 1, 2, 3].map((i) => cell('s', i));
    const g = h('div', { class: 'cc-grid' });
    g.append(h('span', { class: 'cc-l' }, 'carry'), cBtns[3], cBtns[2], cBtns[1], cBtns[0], h('span', { class: 'cc-dim' }, '0'));
    g.append(h('span', { class: 'cc-l' }, 'A'), h('span'), ...A.split('').map((x) => h('span', { class: 'cc-n' }, x)));
    g.append(h('span', { class: 'cc-l' }, '+ B'), h('span'), ...B.split('').map((x) => h('span', { class: 'cc-n' }, x)));
    g.append(h('span', { class: 'cc-l' }, 'sum'), h('span', { class: 'cc-cout' }, '↑ Cout'), ...[3, 2, 1, 0].map((k) => sBtns[k]));
    let locked = false;
    const el = h('div', { class: 'cc-wrap' }, g, h('p', { class: 'small muted' }, `A = ${a}, B = ${b}. The top row is the carry going into each column; the leftmost carry is Cout.`));
    return { key: a + '+' + b, el,
      check() {
        let bad = 0;
        [1, 2, 3, 4].forEach((i) => { const ok = val.c[i] === cin[i]; cBtns[i - 1].classList.toggle('bad', !ok); cBtns[i - 1].classList.toggle('good', ok); if (!ok) bad++; });
        [0, 1, 2, 3].forEach((i) => { const want = ((a >> i & 1) + (b >> i & 1) + cin[i]) & 1, ok = val.s[i] === want; sBtns[i].classList.toggle('bad', !ok); sBtns[i].classList.toggle('good', ok); if (!ok) bad++; });
        return bad ? { ok: false, msg: `${bad} bit${bad > 1 ? 's are' : ' is'} wrong (marked). In each column add A + B + the carry above it: 0 or 1 → no carry, 2 → write 0 carry 1, 3 → write 1 carry 1.` }
          : { ok: true, msg: `${a} + ${b} = ${s} = ${bin(s, 5)} in binary: Cout = ${s >> 4}, S = ${bits4(s & 15)}.` };
      },
      answer() { [1, 2, 3, 4].forEach((i) => { val.c[i] = cin[i]; cBtns[i - 1].textContent = cin[i]; }); [0, 1, 2, 3].forEach((i) => { val.s[i] = ((a >> i & 1) + (b >> i & 1) + cin[i]) & 1; sBtns[i].textContent = val.s[i]; }); locked = true; return `${a} + ${b} = ${s}: carries ${cin.slice(1).reverse().join(' ')}, sum ${bits4(s & 15)}, Cout ${cin[4]}.`; },
      lock() { locked = true; } };
  }
});
const bits4 = (x) => bin(x & 15, 4);

/* ================= Topic 6: Wire the MUX (drag 0, 1, z, z′ into the data inputs) ================= */
DEMOS['mux-wire'] = (root) => roundGame(root, 'mux-wire', {
  title: 'Wire the MUX', sub: 'Make the multiplexer produce F. The first variables go to the select lines; drag 0, 1, the last variable or its complement into each data input.', rounds: 5,
  hint: 'Pair up the truth-table rows that share the same select bits.', outro: 'For each select value compare F with the last variable: same → the variable, opposite → its complement, always 0 → 0, always 1 → 1.',
  make(api, r) {
    const n = r < 3 ? 3 : 4, V = KVARS.slice(0, n), last = V[n - 1], K = 1 << (n - 1);
    let ones; do { ones = range(1 << n).filter(() => rnd(2)); } while (ones.length < 2 || ones.length > (1 << n) - 2);
    const F = range(1 << n).map((m) => (ones.includes(m) ? 1 : 0));
    const want = range(K).map((i) => { const f0 = F[2 * i], f1 = F[2 * i + 1]; return f0 === f1 ? String(f0) : f1 ? last : last + '′'; });
    const got = range(K).map(() => null);
    const slots = range(K).map((i) => slotEl({ i }, 'mw-slot', [h('small', null, 'I' + i), h('b', null, '?')]));
    const toks = ['0', '1', last, last + '′'].map((t) => tok(t, { t }, 'mw-tok mono'));
    const sel = V.slice(0, n - 1).join('');
    const mux = h('div', { class: 'mw-mux' }, h('div', { class: 'mw-slots' + (K > 4 ? ' k8' : '') }, slots), h('div', { class: 'mw-body' }, h('b', null, `${K}-to-1 MUX`), h('span', null, `select = ${sel}`), h('span', { class: 'mw-y' }, '→ F')));
    const show = h('details', { class: 'mw-tt' }, h('summary', null, 'Show the truth table'), tableEl(V.concat(['F']), range(1 << n).map((m) => bin(m, n).split('').concat([String(F[m])]))));
    const el = h('div', { class: 'mw-wrap' }, h('div', null, h('p', { class: 'mw-f mono' }, `F(${V.join(',')}) = Σm(${ones.join(', ')})`), mux, h('div', { class: 'mw-pal' }, toks)), show);
    dragKit(el, (t, s) => { const i = +s.dataset.i; got[i] = t.dataset.t; gmPut(s, h('small', null, 'I' + i), h('b', { class: 'mono' }, t.dataset.t)); s.classList.remove('bad', 'good'); s.classList.add('full'); });
    return { key: n + ':' + ones.join(','), el,
      check() {
        let bad = 0; slots.forEach((s, i) => { const ok = got[i] === want[i]; s.classList.toggle('bad', !ok); s.classList.toggle('good', ok); if (!ok) bad++; });
        return bad ? { ok: false, msg: `${bad} input${bad > 1 ? 's are' : ' is'} wrong or empty (marked). Input Ik serves the two rows whose select bits ${sel} equal k: compare F with ${last} in those rows.` }
          : { ok: true, msg: `I0…I${K - 1} = ${want.join(', ')}.` };
      },
      answer() { slots.forEach((s, i) => { got[i] = want[i]; gmPut(s, h('small', null, 'I' + i), h('b', { class: 'mono' }, want[i])); s.classList.add('good'); }); return `I0…I${K - 1} = ${want.join(', ')}.`; },
      lock() { el.querySelectorAll('.dk-tok').forEach((t) => { t.disabled = true; }); } };
  }
});

/* ================= Topic 7: Draw the Q (click waveform segments) ================= */
DEMOS['wave-draw'] = (root) => roundGame(root, 'wave-draw', {
  title: 'Draw the Q', sub: 'The flip-flop changes only at the rising clock edges (↑). Click each Q segment to set it high or low, then press Check.', rounds: 5,
  hint: 'Read the inputs at each ↑ edge.', outro: 'At each rising edge: D copies D, T toggles when T = 1, JK holds (00), resets (01), sets (10) or toggles (11).',
  make(api, r) {
    const type = ['D', 'T', 'JK', 'D', 'JK'][r % 5] || 'D', E = 6, q0 = ri(0, 1);
    const names = type === 'JK' ? ['J', 'K'] : [type];
    const ins = names.map(() => range(E).map(() => ri(0, 1)));
    const want = []; let q = q0;
    for (let k = 0; k < E; k++) { if (type === 'D') q = ins[0][k]; else if (type === 'T') q ^= ins[0][k]; else { const j = ins[0][k], kk = ins[1][k]; q = j && kk ? q ^ 1 : j ? 1 : kk ? 0 : q; } want.push(q); }
    const mine = range(E).map(() => 0);
    const W = 760, X0 = 70, seg = (W - X0 - 20) / E, rowH = 50;
    const edgeX = (k) => X0 + seg * k + seg / 2;   /* edge k sits in the middle of slot k; Q after edge k runs from edgeX(k) to edgeX(k+1) */
    const H = rowH * (names.length + 2) + 30;
    const svg = sv('svg', { viewBox: `0 0 ${W} ${H}`, class: 'wd-svg', role: 'img', 'aria-label': 'Clock, inputs and Q waveforms' });
    const lvl = (row, v) => 20 + row * rowH + (v ? 6 : rowH - 20);
    const label = (row, t) => svg.append(sv('text', { x: 10, y: 20 + row * rowH + rowH / 2, class: 'lt', style: 'font-size:18px;font-weight:700' }, t));
    /* clock: high for the first half of each slot so the rising edge is at the slot middle */
    label(0, 'CLK'); let d = '';
    for (let k = 0; k < E; k++) { const x = X0 + seg * k; d += `${k ? 'L' : 'M'}${x},${lvl(0, 0)} L${x + seg / 2},${lvl(0, 0)} L${x + seg / 2},${lvl(0, 1)} L${x + seg},${lvl(0, 1)} L${x + seg},${lvl(0, 0)} `; }
    svg.append(sv('path', { d, class: 'wd-wave' }));
    for (let k = 0; k < E; k++) { svg.append(sv('line', { x1: edgeX(k), y1: 10, x2: edgeX(k), y2: H - 10, class: 'wd-edge' })); svg.append(sv('text', { x: edgeX(k), y: 13, 'text-anchor': 'middle', class: 'lt', style: 'font-size:14px' }, '↑' + (k + 1))); }
    /* inputs: value ins[k] is held from the start of slot k to its end, so it is steady at edge k */
    names.forEach((nm, i) => { label(i + 1, nm); let p = ''; for (let k = 0; k < E; k++) { const x = X0 + seg * k, y = lvl(i + 1, ins[i][k]); p += `${k ? 'L' : 'M'}${x},${y} L${x + seg},${y} `; } svg.append(sv('path', { d: p, class: 'wd-wave in' })); });
    /* Q: before edge 1 it is q0; segment k (after edge k) is clickable */
    const qr = names.length + 1; label(qr, 'Q');
    const qPath = sv('path', { class: 'wd-wave q' }); svg.append(qPath);
    const hits = range(E).map((k) => { const x1 = edgeX(k), x2 = k < E - 1 ? edgeX(k + 1) : W - 20; const r2 = sv('rect', { x: x1, y: 20 + qr * rowH - 4, width: x2 - x1, height: rowH, class: 'wd-hit', tabindex: 0, role: 'button', 'aria-label': `Q after edge ${k + 1}` }); r2.addEventListener('click', () => flip(k)); r2.addEventListener('keydown', (e) => { if (e.key === ' ') { e.preventDefault(); flip(k); } }); svg.append(r2); return r2; });
    const marks = range(E).map((k) => { const t = sv('text', { x: (edgeX(k) + (k < E - 1 ? edgeX(k + 1) : W - 20)) / 2, y: 20 + qr * rowH + rowH + 8, 'text-anchor': 'middle', class: 'lt wd-mark', style: 'font-size:16px' }, ''); svg.append(t); return t; });
    let locked = false;
    function flip(k) { if (locked) return; mine[k] ^= 1; marks.forEach((m) => { m.textContent = ''; }); drawQ(); }
    function drawQ() { let p = `M${X0},${lvl(qr, q0)} L${edgeX(0)},${lvl(qr, q0)}`; for (let k = 0; k < E; k++) { const x2 = k < E - 1 ? edgeX(k + 1) : W - 20; p += ` L${edgeX(k)},${lvl(qr, mine[k])} L${x2},${lvl(qr, mine[k])}`; } qPath.setAttribute('d', p); }
    drawQ();
    const el = h('div', { class: 'wd-wrap' }, h('p', { class: 'small' }, `${type} flip-flop, positive-edge triggered. Q starts at ${q0}.`), h('div', { class: 'fig wd-fig' }, svg));
    return { key: type + q0 + ins.map((x) => x.join('')).join('/'), el,
      check() {
        let bad = 0; marks.forEach((m, k) => { const ok = mine[k] === want[k]; m.textContent = ok ? '✓' : '✗'; m.classList.toggle('bad', !ok); if (!ok) bad++; });
        return bad ? { ok: false, msg: `${bad} segment${bad > 1 ? 's are' : ' is'} wrong (✗). ${type === 'D' ? 'Q takes the value of D at each edge.' : type === 'T' ? 'Q flips at an edge where T = 1 and holds where T = 0.' : 'JK at each edge: 00 hold, 01 reset, 10 set, 11 toggle.'}` }
          : { ok: true, msg: `Q = ${want.join(' ')} after edges 1–${E}.` };
      },
      answer() { want.forEach((v, k) => { mine[k] = v; }); marks.forEach((m) => { m.textContent = '✓'; m.classList.remove('bad'); }); drawQ(); locked = true; return `Q = ${want.join(' ')} after edges 1–${E}.`; },
      lock() { locked = true; } };
  }
});

/* ================= Topic 8: Finish the State Table (drag next states into the blanks) ================= */
function prefixState(p, s) { for (let k = Math.min(p.length, s.length); k >= 0; k--) if (s.endsWith(p.slice(0, k))) return k; return 0; }
DEMOS['state-fill'] = (root) => roundGame(root, 'state-fill', {
  title: 'Finish the State Table', sub: 'A Moore detector (overlapping) for the pattern shown. State Sk means “the last k bits match the start of the pattern”. Drag a state into every empty cell.', rounds: 4,
  hint: 'Add the new bit to what the state remembers, then keep the longest part that still matches the start of the pattern.', outro: 'With overlapping detection the next state is the longest start of the pattern that is also an end of the bits seen so far.',
  make(api, r) {
    const pat = shuffle(LEVEL() < 3 ? ['11', '111', '1111', '00', '000', '0000'] : ['101', '110', '011', '111', '1001', '0110', '1101', '010', '1011'])[0], n = pat.length;
    const next = range(n + 1).map((k) => [0, 1].map((b) => prefixState(pat, pat.slice(0, k === n ? n : k) + b)));
    const cells = []; range(n + 1).forEach((k) => [0, 1].forEach((b) => cells.push([k, b])));
    const blank = new Set(shuffle(cells.map((_, i) => i)).slice(0, Math.min(cells.length, n + 2)));
    const got = {};
    const meaning = (k) => (k ? `got “${pat.slice(0, k)}”` : 'nothing yet');
    const tbody = h('tbody');
    range(n + 1).forEach((k) => {
      const tds = [0, 1].map((b) => { const i = k * 2 + b; return h('td', null, blank.has(i) ? slotEl({ i }, 'sf-slot', ['?']) : h('b', { class: 'mono' }, 'S' + next[k][b])); });
      tbody.append(h('tr', null, h('td', null, h('b', { class: 'mono' }, 'S' + k), ' ', h('small', { class: 'muted' }, meaning(k))), ...tds, h('td', { class: 'mono' }, k === n ? '1' : '0')));
    });
    const tbl = h('table', { class: 'tt sf-tt' }, h('thead', null, h('tr', null, ['Present state', 'x = 0', 'x = 1', 'y'].map((t) => h('th', null, t)))), tbody);
    const pal = h('div', { class: 'sf-pal' }, range(n + 1).map((k) => tok('S' + k, { k }, 'sf-tok mono')));
    const el = h('div', { class: 'sf-wrap' }, h('p', { class: 'sf-pat' }, 'Pattern: ', h('b', { class: 'mono' }, pat)), tbl, pal);
    dragKit(el, (t, s) => { got[s.dataset.i] = +t.dataset.k; s.textContent = 'S' + t.dataset.k; s.classList.add('full'); s.classList.remove('bad', 'good'); });
    return { key: pat + [...blank].sort().join(','), el,
      check() {
        let bad = 0; el.querySelectorAll('.sf-slot').forEach((s) => { const i = +s.dataset.i, ok = got[i] === next[i >> 1][i & 1]; s.classList.toggle('bad', !ok); s.classList.toggle('good', ok); if (!ok) bad++; });
        return bad ? { ok: false, msg: `${bad} cell${bad > 1 ? 's are' : ' is'} wrong or empty. Example: from S${n} (got “${pat}”) a new bit ${pat[n - 1]} gives “${pat}${pat[n - 1]}”; its longest end that starts the pattern decides the next state.` }
          : { ok: true, msg: `Pattern ${pat}: the table is complete. y = 1 only in S${n}.` };
      },
      answer() { el.querySelectorAll('.sf-slot').forEach((s) => { const i = +s.dataset.i; got[i] = next[i >> 1][i & 1]; s.textContent = 'S' + got[i]; s.classList.add('good'); }); return 'The correct next states are filled in.'; },
      lock() { el.querySelectorAll('.dk-tok').forEach((t) => { t.disabled = true; }); } };
  }
});

/* ================= Topic 9: Count in Order (drag state cards into sequence) ================= */
const SEQS = [
  ['3-bit up counter, from 000', range(8).map((i) => bin(i, 3))],
  ['3-bit down counter, from 111', range(8).map((i) => bin(7 - i, 3))],
  ['MOD-6 up counter, from 000', range(6).map((i) => bin(i, 3))],
  ['MOD-5 up counter, from 000', range(5).map((i) => bin(i, 3))],
  ['4-bit ring counter, from 1000', [8, 4, 2, 1].map((i) => bin(i, 4))],
  ['4-bit Johnson counter, from 0000', [0, 8, 12, 14, 15, 7, 3, 1].map((i) => bin(i, 4))],
  ['3-bit Gray-code counter, from 000', [0, 1, 3, 2, 6, 7, 5, 4].map((i) => bin(i, 3))],
  ['Decade (MOD-10) counter, six counts from 0111', [7, 8, 9, 0, 1, 2].map((i) => bin(i, 4))],
  ['4-bit up counter, six counts from 1101', [13, 14, 15, 0, 1, 2].map((i) => bin(i, 4))]
];
DEMOS['count-order'] = (root) => roundGame(root, 'count-order', {
  title: 'Count in Order', sub: 'Drag the state cards into the boxes in the order the counter visits them.', rounds: 5,
  hint: 'Drop a card on a filled box to swap them.', outro: 'Binary counters add 1, ring counters pass one 1 along, Johnson counters fill with 1s then 0s, Gray counters change one bit at a time.',
  make(api, r) {
    const [name, seq] = pick(SEQS), N = seq.length;
    const slots = range(N).map((i) => slotEl({ i }, 'co-slot', [h('small', null, String(i + 1))]));
    const pool = h('div', { class: 'co-pool dk-slot', 'data-i': 'pool' });
    shuffle(seq).forEach((s) => pool.append(tok(s, { s }, 'co-card mono')));
    const el = h('div', { class: 'co-wrap' }, h('p', { class: 'co-name' }, h('b', null, name)), h('div', { class: 'co-row' }, slots.map((s, i) => [s, i < N - 1 ? h('span', { class: 'co-arr' }, '→') : null])), pool);
    dragKit(el, (t, s) => {
      if (s === pool) { pool.append(t); return; }
      const old = s.querySelector('.dk-tok'), from = t.parentNode;
      s.append(t); s.classList.remove('bad', 'good');
      if (old) { from === pool ? pool.append(old) : from.append(old); }
    });
    return { key: name, el,
      check() {
        if (pool.querySelector('.dk-tok')) return { ok: false, msg: 'Place every card first.' };
        let bad = 0; slots.forEach((s, i) => { const ok = s.querySelector('.dk-tok').dataset.s === seq[i]; s.classList.toggle('bad', !ok); s.classList.toggle('good', ok); if (!ok) bad++; });
        return bad ? { ok: false, msg: `${bad} card${bad > 1 ? 's are' : ' is'} out of place (marked).` } : { ok: true, msg: seq.join(' → ') + ' → …' };
      },
      answer() { el.querySelectorAll('.co-card').forEach((c) => c.remove()); slots.forEach((s, i) => { s.append(tok(seq[i], { s: seq[i] }, 'co-card mono')); s.classList.add('good'); }); return seq.join(' → '); },
      lock() { el.querySelectorAll('.dk-tok').forEach((t) => { t.disabled = true; }); } };
  }
});

/* ================= Topic 10: Shift Puzzle (reach the target with the fewest shifts) ================= */
const SHIFT_OPS = [
  ['Shift right, in 0', (x) => x >> 1], ['Shift right, in 1', (x) => (x >> 1) | 8], ['Shift left, in 0', (x) => (x << 1) & 15], ['Shift left, in 1', ((x) => ((x << 1) & 15) | 1)],
  ['Rotate right', (x) => (x >> 1) | ((x & 1) << 3)], ['Rotate left', (x) => ((x << 1) & 15) | (x >> 3)]
];
function shiftPar(a, b) { const dist = { [a]: 0 }, q = [a]; while (q.length) { const x = q.shift(); if (x === b) return dist[x]; SHIFT_OPS.forEach(([, f]) => { const y = f(x); if (dist[y] == null) { dist[y] = dist[x] + 1; q.push(y); } }); } return 99; }
DEMOS['shift-puzzle'] = (root) => roundGame(root, 'shift-puzzle', {
  title: 'Shift Puzzle', sub: 'Turn the register into the target using shifts and rotates. Try to match the fewest moves (par).', rounds: 5,
  hint: 'Undo takes back a move.', outro: 'Shift right moves bits toward Q0 and the new bit enters Q3; shift left is the mirror image; rotate feeds the bit that falls out back in.',
  make(api, r) {
    let a, b, par; do { a = ri(0, 15); b = ri(0, 15); par = shiftPar(a, b); } while (par < 2 || par > (r < 2 ? 2 : 4));
    let x = a; const hist = [];
    const cellsEl = h('div', { class: 'sp-reg' }), tgtEl = h('div', { class: 'sp-reg tgt' }), movesEl = h('span');
    const draw = (el, v) => gmPut(el, range(4).map((i) => h('span', { class: 'sp-bit' + ((v >> (3 - i)) & 1 ? ' on' : '') }, h('small', null, 'Q' + (3 - i)), String((v >> (3 - i)) & 1))));
    function paint() { draw(cellsEl, x); gmPut(movesEl, `Moves: ${hist.length} (par ${par})`); }
    function op(f) { if (done) return; hist.push(x); x = f(x); paint(); if (x === b) { done = true; if (hist.length > par) api.mistake(); api.solved(hist.length <= par ? `Reached ${bin(b, 4)} in ${hist.length} moves: par!` : `Reached ${bin(b, 4)} in ${hist.length} moves; it can be done in ${par}.`); } }
    let done = false;
    draw(tgtEl, b); paint();
    const pad = h('div', { class: 'sp-pad' }, SHIFT_OPS.map(([nm, f], i) => h('button', { type: 'button', class: 'btn sp-op', onclick: () => op(f) }, h('kbd', null, String(i + 1)), ' ', nm)), gmBtn('↶ Undo', () => { if (done || !hist.length) return; x = hist.pop(); paint(); }));
    const el = h('div', { class: 'sp-wrap' }, h('div', { class: 'sp-regs' }, h('div', null, h('small', { class: 'muted' }, 'register'), cellsEl), h('div', { class: 'sp-arrow' }, '⟹'), h('div', null, h('small', { class: 'muted' }, 'target'), tgtEl)), h('p', { class: 'small' }, movesEl), pad);
    return { key: a + '>' + b, el, auto: true, onKey(k) { const d = +k; if (d >= 1 && d <= 6) { op(SHIFT_OPS[d - 1][1]); return true; } return false; }, lock() { done = true; } };
  }
});

/* ================= Topic 11: Hamming Fixer (flip bits) =================
   the 12-bit code of the lecture; Expert starts with two rounds of the 7-bit code */
const HAM7 = { n: 7, chk: [1, 2, 4], names: ['p1', 'p2', 'd1', 'p3', 'd2', 'd3', 'd4'], syn: 'syndrome s3 s2 s1', groups: 'p1 checks 1,3,5,7 · p2 checks 2,3,6,7 · p3 checks 4,5,6,7', set: ': click p1, p2 and p3 to set them.' };
const HAM12 = { n: 12, chk: [1, 2, 4, 8], names: ['P1', 'P2', 'D1', 'P4', 'D2', 'D3', 'D4', 'P8', 'D5', 'D6', 'D7', 'D8'], syn: 'C8 C4 C2 C1', groups: 'P1 checks 1,3,5,7,9,11 · P2 checks 2,3,6,7,10,11 · P4 checks 4,5,6,7,12 · P8 checks 8,9,10,11,12', set: ': click P1, P2, P4 and P8 to set them.' };
const hamCheck = (w, k) => w.reduce((a, v, i) => a ^ ((i + 1) & k ? v : 0), 0);   /* parity of the group of check position k */
DEMOS['hamming-fix'] = (root) => roundGame(root, 'hamming-fix', {
  title: 'Hamming Fixer', sub: (LEVEL() < 3 ? 'The 12-bit Hamming code: check bits P1, P2, P4 and P8, data bits D1 to D8.' : 'Two rounds with the 7-bit Hamming code, then the 12-bit code.') + ' Encode: set the check bits. Repair: flip the one wrong bit (or say there is none).', rounds: 6,
  hint: 'Each check bit makes its group even. Bit P1 (or p1) covers the odd positions.', outro: 'The checks, read as a binary number, give the position of the wrong bit.',
  make(api, r) {
    const H = LEVEL() < 3 || r > 2 ? HAM12 : HAM7, N = H.n, isChk = (i) => H.chk.includes(i + 1);
    const enc = r % 2 === 0; let code;
    do { code = range(N).map((i) => (isChk(i) ? 0 : ri(0, 1))); H.chk.forEach((k) => { code[k - 1] = hamCheck(code, k); }); } while (enc && !H.chk.some((k) => code[k - 1]));
    const d = code.filter((_, i) => !isChk(i)), w = code.slice(); let err = 0;
    if (enc) H.chk.forEach((k) => { w[k - 1] = 0; });
    else { err = rnd(7) ? ri(1, N) : 0; if (err) w[err - 1] ^= 1; }
    const start = w.slice(), W = H.chk.length;
    let locked = false, noErr = false;
    const btns = range(N).map((i) => h('button', { type: 'button', class: 'hf-bit' + (isChk(i) ? ' p' : '') + (enc && !isChk(i) ? ' fixed' : ''), onclick: () => tap(i) }, h('small', null, `${i + 1} · ${H.names[i]}`), h('b', null, String(w[i]))));
    function tap(i) { if (locked || (enc && !isChk(i))) return; w[i] ^= 1; noErr = false; paint(); }
    const syn = h('div', { class: 'hf-syn mono' });
    function paint() { btns.forEach((b, i) => { b.querySelector('b').textContent = w[i]; b.classList.toggle('chg', w[i] !== start[i]); }); gmPut(syn, `${H.syn} = ${H.chk.slice().reverse().map((k) => hamCheck(w, k)).join('')}`); }
    const none = enc ? null : gmBtn('There is no error', () => { if (locked) return; w.splice(0, N, ...start); noErr = true; paint(); none.classList.add('on'); }, 'sm');
    paint();
    const el = h('div', { class: 'hf-wrap' }, h('p', { class: 'hf-task' }, enc ? h('span', null, 'Encode the data ', h('b', { class: 'mono' }, sp(d.join(''))), H.set) : h('span', null, 'Repair the received word: click the bit that is wrong.')),
      h('div', { class: 'hf-row' + (N > 7 ? ' w12' : '') }, btns), enc ? null : h('div', { class: 'row' }, none, syn), h('p', { class: 'small muted' }, H.groups));
    return { key: (enc ? 'e' : 'r' + err) + d.join(''), el,
      check() {
        if (enc) { const ok = w.every((v, i) => v === code[i]); return ok ? { ok: true, msg: `${H.chk.map((k) => `${H.names[k - 1]} = ${code[k - 1]}`).join(', ')}: ${sp(code.join(''))}.` } : { ok: false, msg: 'A check group is not even yet. Count the 1s in each group.' }; }
        const changed = w.filter((v, i) => v !== start[i]).length;
        if (!err) return noErr && !changed ? { ok: true, msg: 'Every check is 0: nothing to fix.' } : { ok: false, msg: 'Look at the checks before flipping anything.' };
        return changed === 1 && w.every((v, i) => v === code[i]) ? { ok: true, msg: `The checks gave ${bin(err, W)} = ${err}: bit ${err} was wrong.` } : { ok: false, msg: 'Flip exactly one bit: the one the checks point to.' };
      },
      answer() { w.splice(0, N, ...code); paint(); locked = true; return enc ? `The code word is ${sp(code.join(''))}.` : err ? `Bit ${err} was wrong (checks ${bin(err, W)}).` : 'There was no error (all checks are 0).'; },
      lock() { locked = true; } };
  }
});

/* ================= Topic 12: Program the ROM (click the fuses) ================= */
const ROM_FUNS = [
  ['A ⊕ B', (A, B) => A ^ B], ['A + B', (A, B) => A | B], ['A′B', (A, B) => (1 - A) & B], ['AB', (A, B) => A & B], ['(AB)′', (A, B) => 1 - (A & B)], ['A ⊙ B', (A, B) => 1 - (A ^ B)],
  ['A′ + B', (A, B) => (1 - A) | B], ['B′', (A, B) => 1 - B]
];
const ROM3_FUNS = [['AB + C', (A, B, C) => (A & B) | C], ['A ⊕ B ⊕ C', (A, B, C) => A ^ B ^ C], ['AB + BC + AC', (A, B, C) => (A & B) | (B & C) | (A & C)], ['A′C + B', (A, B, C) => ((1 - A) & C) | B], ['(A + B)C′', (A, B, C) => (A | B) & (1 - C)], ['A′B′ + C', (A, B, C) => ((1 - A) & (1 - B)) | C]];
DEMOS['rom-burn'] = (root) => roundGame(root, 'rom-burn', {
  title: 'Program the ROM', sub: 'Each decoder line is one address (one minterm). Click a crosspoint to connect it: the output is 1 for every address connected to it.', rounds: 4,
  hint: 'Work out each function’s truth table, then connect the rows where it is 1.', outro: 'A ROM stores a truth table: the OR array connects every minterm where the output is 1.',
  make(api, r) {
    const three = r >= 2, pool = three ? ROM3_FUNS : ROM_FUNS, [f1, f2] = shuffle(pool).slice(0, 2), n = three ? 3 : 2, N = 1 << n;
    const want = [f1, f2].map(([, f]) => range(N).map((m) => (three ? f(m >> 2 & 1, m >> 1 & 1, m & 1) : f(m >> 1 & 1, m & 1))));
    const on = [range(N).map(() => 0), range(N).map(() => 0)];
    let locked = false;
    const grid = h('div', { class: 'rb-grid', style: { gridTemplateColumns: 'auto auto 1fr 1fr' } });
    grid.append(h('span', { class: 'rb-h' }, three ? 'ABC' : 'AB'), h('span', { class: 'rb-h' }, 'line'), h('span', { class: 'rb-h' }, 'F1 = ' + f1[0]), h('span', { class: 'rb-h' }, 'F2 = ' + f2[0]));
    const xs = [[], []];
    range(N).forEach((m) => { grid.append(h('span', { class: 'rb-a mono' }, bin(m, n)), h('span', { class: 'rb-a mono' }, 'm' + m)); [0, 1].forEach((j) => { const b = h('button', { type: 'button', class: 'rb-x', 'aria-label': `connect m${m} to F${j + 1}`, onclick: () => { if (locked) return; on[j][m] ^= 1; paint(); } }); xs[j][m] = b; grid.append(b); }); });
    function paint() { [0, 1].forEach((j) => range(N).forEach((m) => { xs[j][m].classList.toggle('on', !!on[j][m]); xs[j][m].classList.remove('bad'); xs[j][m].textContent = on[j][m] ? '●' : ''; })); }
    paint();
    const el = h('div', { class: 'rb-wrap' }, h('p', { class: 'small' }, `${N} × 2 ROM: a ${n}-to-${N} decoder feeds two OR gates.`), grid);
    return { key: f1[0] + '|' + f2[0], el,
      check() {
        let bad = 0; [0, 1].forEach((j) => range(N).forEach((m) => { const ok = on[j][m] === want[j][m]; xs[j][m].classList.toggle('bad', !ok); if (!ok) bad++; }));
        return bad ? { ok: false, msg: `${bad} crosspoint${bad > 1 ? 's are' : ' is'} wrong (marked).` } : { ok: true, msg: `F1 = Σm(${range(N).filter((m) => want[0][m]).join(', ')}), F2 = Σm(${range(N).filter((m) => want[1][m]).join(', ')}).` };
      },
      answer() { [0, 1].forEach((j) => range(N).forEach((m) => { on[j][m] = want[j][m]; })); paint(); locked = true; return `F1 = Σm(${range(N).filter((m) => want[0][m]).join(', ')}), F2 = Σm(${range(N).filter((m) => want[1][m]).join(', ')}).`; },
      lock() { locked = true; } };
  }
});

/* ================= Topic 13: ALU Switchboard (find the op code) ================= */
/* the working of one ALU operation on 4-bit A and B, in words the player can follow */
function aluWork(code, a, b) {
  const A = bits4(a), B = bits4(b), r = ALU_OPS[code][2](a, b), R = bits4(r);
  switch (code) {
    case 0: return a + b > 15 ? `${A} + ${B} = 1 ${R} (${a} + ${b} = ${a + b}). The 4-bit output drops the carry: ${R}.` : `${A} + ${B} = ${R} (${a} + ${b} = ${a + b}).`;
    case 1: return a >= b ? `${A} − ${B} = ${R} (${a} − ${b} = ${a - b}).` : `${a} − ${b} = ${a - b} is negative; in 4 bits it wraps around to ${R} (two’s complement, ${a - b} + 16 = ${r}).`;
    case 2: return `AND, bit by bit: ${A} AND ${B} = ${R} (1 only where both bits are 1).`;
    case 3: return `OR, bit by bit: ${A} OR ${B} = ${R} (1 where either bit is 1).`;
    case 4: return `XOR, bit by bit: ${A} XOR ${B} = ${R} (1 where the bits differ).`;
    case 5: return `NOT A flips every bit of A: ${A} → ${R}. B is ignored.`;
    case 6: return a === 15 ? `${A} + 1 = 1 0000; the 4-bit output drops the carry: 0000.` : `${A} + 1 = ${R} (${a} + 1 = ${a + 1}). B is ignored.`;
    default: return `Pass B copies B to the output: ${R}. A is ignored.`;
  }
}
DEMOS['alu-switch'] = (root) => roundGame(root, 'alu-switch', {
  title: 'ALU Switchboard', sub: 'The three select lines S2 S1 S0 form an op code that chooses what the ALU does. Flip the switches to pick the operation that turns A and B into the target, then press Run ALU.', rounds: 6,
  hint: 'Use the op-code table: work out which operation gives the target before you run.', outro: 'The select lines are just a 3-bit number: S2 S1 S0 = 010 selects row 2 of the table, A AND B.',
  make(api, r) {
    let a, b, k, tv;
    do { a = ri(1, 15); b = ri(1, 15); k = rnd(8); tv = ALU_OPS[k][2](a, b); } while (ALU_OPS.filter(([, , f]) => f(a, b) === tv).length > 1);
    let runs = 0, locked = false;
    const code = () => sws.reduce((acc, w, i) => acc | (w.get() << (2 - i)), 0);   /* sws[0] = S2 … sws[2] = S0 */
    const sws = ['S2', 'S1', 'S0'].map((nm) => tsw(nm, 0, () => { if (locked) return; paint(); }));
    const rows = ALU_OPS.map(([c, nm], i) => h('tr', { 'data-k': i }, h('td', { class: 'mono' }, c), h('td', null, nm)));
    const opTable = h('table', { class: 'tt as-tt' }, h('thead', null, h('tr', null, h('th', null, 'S2 S1 S0'), h('th', null, 'Operation'))), h('tbody', null, rows));
    const selLine = h('p', { class: 'as-sel' }), out = h('div', { class: 'as-out' });
    function paint() {
      const c = code();
      rows.forEach((tr, i) => tr.classList.toggle('on', i === c));
      gmPut(selLine, 'Selected: ', h('b', { class: 'mono' }, ALU_OPS[c][0]), ' → ', h('b', null, ALU_OPS[c][1]));
    }
    function run() {
      if (locked) return;
      runs++;
      const c = code(), v = ALU_OPS[c][2](a, b), ok = v === tv;
      gmPut(out, h('div', { class: 'as-res' + (ok ? ' ok' : ' no') }, h('small', null, 'ALU output'), h('b', { class: 'mono' }, bits4(v)), h('span', null, ok ? '= target' : '≠ target')),
        h('p', { class: 'as-work' }, aluWork(c, a, b)));
      if (ok) { locked = true; sws.forEach((w) => { w.el.disabled = true; }); if (runs > 1) api.mistake(); api.solved(`S2 S1 S0 = ${ALU_OPS[k][0]} selects ${ALU_OPS[k][1]}${runs === 1 ? ', first try!' : ` (found after ${runs} runs).`}`); }
      else { api.mistake(); out.append(h('p', { class: 'small muted' }, 'Not the target. Pick another row of the table and run again.')); }
    }
    const val = (label, x, cls) => h('div', { class: 'as-val' + (cls ? ' ' + cls : '') }, h('small', null, label), h('b', { class: 'mono' }, bits4(x)), h('span', { class: 'muted' }, `(${x})`));
    paint();
    const el = h('div', { class: 'as-wrap' },
      h('div', { class: 'as-left' },
        h('div', { class: 'as-io' }, val('A', a), val('B', b), val('target', tv, 'tgt')),
        h('div', { class: 'as-sws' }, h('span', { class: 'as-lbl' }, 'Select lines'), sws.map((w) => w.el)),
        h('div', { class: 'row as-runrow' }, selLine, gmBtn('▶ Run ALU', run, 'pri')), out),
      h('div', { class: 'as-right' }, h('p', { class: 'as-lbl' }, 'Op-code table'), opTable));
    return { key: `${a}|${b}|${k}`, el, auto: true, lock() { locked = true; } };
  }
});

/* ================= register the hands-on games with the game tools ================= */
Object.assign(GAME_HELP, {
  'bin-sort': ['Drag each card into the bin it belongs to (or click a card, then a bin).', 'Press Check when all six cards are sorted.', '4 rounds; mistakes lower your stars.'],
  'base-match': ['Each left card has one twin on the right: the same value in another base.', 'Drag a card onto its twin (or click it, then the twin). A wrong drop counts as a mistake.', '4 rounds of 5 pairs.'],
  'gate-fixer': ['Drag gates from the shelf into the empty boxes.', 'Your F column updates at once; when it equals the target column, the round is solved.', 'Rounds 3–5 have two gates: gate 1 feeds gate 2 together with C.'],
  'kmap-group': ['Click cells to select them (click again to deselect), then press Make group.', 'A group is a rectangle of 1, 2, 4 or 8 cells and may wrap around the edges; it may include X cells but no 0.', 'Click a group’s chip to remove it. Cover every 1 with the fewest, largest groups.'],
  'carry-chain': ['Click a bit to flip it between 0 and 1.', 'Fill the carries (top row) and the sum bits (bottom row), starting from the right.', 'Press Check (or Enter).'],
  'mux-wire': ['F is given as a list of minterms. The first variables drive the select lines.', 'Drag 0, 1, the last variable or its complement into each data input I0, I1, …', '“Show the truth table” helps; press Check when every input is filled.'],
  'wave-draw': ['Read the inputs at each rising clock edge ↑.', 'Click a Q segment (after an edge) to switch it between high and low.', 'Press Check (or Enter) when Q is drawn.'],
  'state-fill': ['State Sk remembers the last k bits that match the start of the pattern.', 'Drag a state onto each “?” cell (or click it, then the cell).', 'Press Check when every cell is filled.'],
  'count-order': ['Drag the state cards into the numbered boxes in counting order.', 'Dropping on a filled box swaps the cards.', 'Press Check when every box is filled.'],
  'shift-puzzle': ['Click an operation (or press 1–6) to change the register.', 'Reach the target in as few moves as possible: par is the fewest possible.', 'Undo takes back a move.'],
  'hamming-fix': ['Encode rounds: click the check bits so each check group has an even number of 1s.', 'Repair rounds: click the one wrong bit, or press “There is no error”.', 'Press Check (or Enter).'],
  'rom-burn': ['Click a crosspoint to connect a decoder line (address) to an output.', 'An output is 1 for exactly the addresses connected to it.', 'Press Check (or Enter).'],
  'alu-switch': ['S2 S1 S0 is a 3-bit op code: each switch is one bit, and the table shows which operation each code selects.', 'Flip the switches; the selected row lights up.', 'Press Run ALU to see the output and its working. Match the target with as few runs as possible.']
});
Object.assign(GAME_NAME, { 'bin-sort': 'Sort It', 'base-match': 'Base Match', 'gate-fixer': 'Gate Fixer', 'kmap-group': 'Group the 1s', 'carry-chain': 'Carry Chain', 'mux-wire': 'Wire the MUX', 'wave-draw': 'Draw the Q',
  'state-fill': 'Finish the State Table', 'count-order': 'Count in Order', 'shift-puzzle': 'Shift Puzzle', 'hamming-fix': 'Hamming Fixer', 'rom-burn': 'Program the ROM', 'alu-switch': 'ALU Switchboard' });
Object.assign(GAME_ICON, { 'bin-sort': '🗂️', 'base-match': '🔗', 'gate-fixer': '🔧', 'kmap-group': '🧩', 'carry-chain': '⛓️', 'mux-wire': '🔌', 'wave-draw': '〰️', 'state-fill': '📋', 'count-order': '🔢',
  'shift-puzzle': '🔀', 'hamming-fix': '🛠️', 'rom-burn': '🔥', 'alu-switch': '🎛️' });
const DRAG_KEYS = [['Drag', 'Move a piece'], ['Click', 'Pick, then place'], ['Enter', 'Check / next'], ['Esc', 'Exit']];
const CLICK_KEYS = [['Click', 'Flip'], ['Enter', 'Check / next'], ['Esc', 'Exit']];
Object.assign(GAME_KEYS, { 'bin-sort': DRAG_KEYS, 'base-match': DRAG_KEYS, 'gate-fixer': DRAG_KEYS, 'mux-wire': DRAG_KEYS, 'state-fill': DRAG_KEYS, 'count-order': DRAG_KEYS,
  'kmap-group': [['Click', 'Select cells'], ['Esc', 'Exit']], 'carry-chain': CLICK_KEYS, 'wave-draw': CLICK_KEYS, 'hamming-fix': CLICK_KEYS, 'rom-burn': CLICK_KEYS,
  'shift-puzzle': [['1–6', 'Operations'], ['Esc', 'Exit']], 'alu-switch': [['Click', 'Flip a select line'], ['Esc', 'Exit']] });
['bin-sort', 'base-match', 'gate-fixer', 'kmap-group', 'carry-chain', 'mux-wire', 'wave-draw', 'state-fill', 'count-order', 'shift-puzzle', 'hamming-fix', 'rom-burn', 'alu-switch'].forEach((id) => {
  const make = DEMOS[id];
  DEMOS[id] = (root) => { make(root); addGameTools(root.querySelector('.demo'), id); };
});
