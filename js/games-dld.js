/* ===================== games-dld.js : one small game per topic (needs core.js and demos.js) =====================
   Each game is a DEMOS[id] on a "Play: …" slide just before the topic's quiz, and is also listed on games.html.
   Most are quick rounds built by quickGame(): a new question is generated every round, so replays differ.
   Every answer is computed with the conventions of the slides (Hamming p1 p2 d1 p3 d2 d3 d4, ring and Johnson
   counters shift right, serial data enters a shift-right register at Q3, the ALU op codes of topic 13, …).
   Keys used by a game are handled only while the game has focus, and stopped there so the slide keys still work elsewhere. */

/* ---------- shared helpers ---------- */
const kv = (k, v, cls) => h('span', { class: 'kv ' + (cls || '') }, h('small', null, k), h('b', null, v));
const demoBox = (title, sub, ...kids) => h('div', { class: 'demo' }, title ? h('h3', null, title) : null, sub ? h('p', { class: 'sub' }, sub) : null, ...kids);
const gmBtn = (label, fn, cls) => h('button', { type: 'button', class: 'btn' + (cls ? ' ' + cls : ''), onclick: fn }, label);
const gmPut = (el, ...kids) => { clear(el); kids.flat(Infinity).forEach((k) => { if (k != null && k !== false) el.append(k.nodeType ? k : document.createTextNode(String(k))); }); return el; };
const gmWin = (title, ...rest) => h('div', { class: 'gm-win' }, h('b', null, title), ' ', ...rest);
const ri = (a, b) => a + rnd(b - a + 1);   /* random integer in [a, b] */
const g4 = (s) => s.replace(/(.{4})(?=.)/g, '$1 ');   /* 10110011 → 1011 0011 */
const pr = (s) => s.replace(/'/g, '′');                /* A'B → A′B */
const sp = (s) => s.split('').join(' ');               /* 1011 → 1 0 1 1 */
function gmKeys(el, map) {
  el.setAttribute('tabindex', '0');
  el.addEventListener('keydown', (e) => {
    if (e.target.closest && e.target.closest('input,select,textarea')) return;
    const f = map[e.key]; if (f) { e.preventDefault(); e.stopPropagation(); f(e); }
  });
}
function gmTimer() {
  let t0 = 0, done = 0;
  return { start() { if (!t0) t0 = Date.now(); }, stop() { if (t0 && !done) done = Date.now(); }, reset() { t0 = 0; done = 0; },
    secs() { return t0 ? Math.round(((done || Date.now()) - t0) / 1000) : 0; } };
}
const mmss = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
const gmBest = (id) => Store.sub('game-best', id);
function gmSaveBest(id, score, better) {   /* better(a, b): true when a beats b */
  const old = gmBest(id);
  if (old == null || better(score, old)) { Store.setSub('game-best', id, score); return true; }
  return false;
}

/* ---------- what a round can show on the left ---------- */
const visBits = (label, s) => h('div', { class: 'qg-bits' }, label ? h('small', null, label) : null, h('b', null, s));
const visFacts = (rows) => h('div', { class: 'qg-facts' }, rows.map(([k, v]) => h('div', null, h('span', null, k), h('b', null, v))));
const visStack = (...kids) => h('div', { class: 'qg-stack' }, ...kids);
const visTable = (heads, rows) => h('div', { class: 'qg-tt' }, tableEl(heads, rows));
function visKmap(n, fn) {   /* fn indexed by minterm: 0, 1 or 2 (don't care) */
  const L = kLayout(n), cell = (v) => (v === 2 ? 'X' : String(v));
  const gray = (bits, w) => bits.map((g) => bin(g, w));
  const heads = [''].concat(gray(L.cg, L.cb));
  const rows = gray(L.rg, L.rb).map((rl, r) => [h('b', null, rl)].concat(L.cg.map((_, c) => cell(fn[kMin(L, r, c)]))));
  const t = tableEl(heads, rows, 'tt qg-km');
  kmapCorner(t.querySelector('th'), L.rv.join(''), L.cv.join(''));
  t.querySelectorAll('tbody td').forEach((td) => { if (td.textContent === '1') td.classList.add('hl'); });
  return h('div', { class: 'qg-tt' }, t);
}

/* when a round has fewer than three wrong answers: flip one bit of a bit string, or move a number a little */
function fillers(R) {
  if (/^[01 ]+$/.test(R) && /[01]/.test(R)) return shuffle(range(R.length).filter((i) => R[i] !== ' ')).map((i) => R.slice(0, i) + (R[i] === '1' ? '0' : '1') + R.slice(i + 1));
  if (/^-?\d+$/.test(R)) { const x = +R; return shuffle([x + 1, x - 1, x + 2, x - 2, x + 3]).filter((y) => x < 0 || y >= 0); }
  return [];
}

/* ---------- quick rounds: one generated question per round ----------
   cfg.make() returns { key, vis, ask, right, wrong: [...], why, mono }; vis() builds the picture on the left (optional).
   The right answer and up to three different wrong ones are shuffled. */
function quickGame(root, id, cfg) {
  if (cfg.hex) root.setAttribute('data-no-subs', '');   /* hex numbers such as B2 are not names (subs.js) */
  const ROUNDS = cfg.rounds || 10, T = gmTimer();
  let n, score, streak, cur, picked, started = false;
  const used = new Set();   /* every question of this game so far: none is asked twice until the pool runs dry */
  const stats = h('div', { class: 'row tight' }), stage = h('div', { class: 'qg' }), foot = h('div');
  function start() { n = 0; score = 0; streak = 0; T.reset(); T.start(); cur = null; next(); }
  function next() {
    if (n) started = true;
    if (n >= ROUNDS) return finish();
    let q, tries = 0;
    do { q = cfg.make(); tries++; } while (used.has(q.key) && tries < 200);
    if (used.has(q.key)) used.clear();
    used.add(q.key);
    const seen = new Set([String(q.right)]), wrong = [];
    q.wrong.concat(q.more || [], fillers(String(q.right))).forEach((w) => { const s = String(w); if (!seen.has(s) && wrong.length < 3) { seen.add(s); wrong.push(s); } });
    cur = q; cur.opts = shuffle([String(q.right)].concat(wrong)); picked = null; n++;
    paint();
  }
  function choose(k) {
    started = true;
    if (picked != null || !cur || k >= cur.opts.length) return;
    picked = k;
    if (cur.opts[k] === String(cur.right)) { score++; streak++; } else streak = 0;
    paint();
  }
  function finish() {
    T.stop(); cur = null; stage.classList.remove('has-code');
    const best = gmBest(id), isNew = gmSaveBest(id, score, (a, b) => a > b);
    put();
    gmPut(stage, gmWin(score === ROUNDS ? 'Perfect round!' : score >= ROUNDS * 0.7 ? 'Well played!' : 'Round over.',
      `${score} of ${ROUNDS} right in ${mmss(T.secs())}.`, isNew && best != null ? ' New best score!' : best != null ? ` Your best: ${Math.max(best, score)} / ${ROUNDS}.` : ''),
      h('p', { class: 'small muted' }, cfg.outro || 'Every round makes new questions, so you can play again.'), foot);
    gmPut(foot, h('div', { class: 'row' }, gmBtn('Play again', start, 'pri')));
  }
  function put() { gmPut(stats, kv('round', `${Math.min(n, ROUNDS)} / ${ROUNDS}`), kv('score', score), kv('streak', streak)); }
  function refocus() { if (!started) return; const a = document.activeElement; if (a === document.body || !a || box.contains(a)) box.focus({ preventScroll: true }); }
  function paint() {
    put();
    const done = picked != null, ok = done && cur.opts[picked] === String(cur.right), mono = (cur.mono != null ? cur.mono : cfg.mono) !== false;
    stage.classList.toggle('has-code', !!cur.vis);
    gmPut(stage,
      cur.vis ? h('div', { class: 'qg-vis' }, cur.vis()) : null,
      h('div', { class: 'qg-side' },
        h('p', { class: 'qg-ask' }, cur.ask || cfg.ask || 'Pick the answer.'),
        h('div', { class: 'qg-opts' }, cur.opts.map((o, k) => h('button', {
          type: 'button', class: 'qg-opt' + (mono ? ' mono' : '') + (done && o === String(cur.right) ? ' right' : '') + (done && k === picked && !ok ? ' wrong' : ''),
          disabled: done, onclick: () => choose(k)
        }, h('kbd', null, String(k + 1)), h('span', null, o)))),
        foot));
    if (!done) { gmPut(foot, h('p', { class: 'small muted' }, 'Click an answer, or press 1–' + cur.opts.length + '.')); refocus(); return; }
    const nx = gmBtn(n >= ROUNDS ? 'See the score ▶' : 'Next ▶', next, 'pri');
    gmPut(foot, h('div', { class: 'qg-why ' + (ok ? 'is-ok' : 'is-bad') }, h('div', { class: 'qg-verdict' }, ok ? 'Right!' : 'Not quite.'), ' ', h('div', { class: 'qg-because' }, cur.why || '')), h('div', { class: 'row' }, nx));
    refocus();
  }
  const box = demoBox(cfg.title, cfg.sub, stats, stage);
  root.append(box);
  gmKeys(box, Object.assign({ Enter: () => { if (picked != null || !cur) (cur ? next : start)(); } },
    ...[1, 2, 3, 4].map((d) => ({ [String(d)]: () => choose(d - 1) }))));
  start();
}

/* ================= Topic 1: Bit Switches ================= */
DEMOS['bit-switch'] = (root) => {
  const ROUNDS = 8, T = gmTimer();
  let N = 8, v, target, n, done, wait = 0;
  const stats = h('div', { class: 'row tight' }), board = h('div', { class: 'bs-board' }), out = h('div');
  function reset() { n = 0; done = false; T.reset(); newTarget(); }
  function newTarget() {
    let t; do { t = ri(1, (1 << N) - 1); } while (t === target || pop(t) < 2);
    target = t; v = 0; n++; paint();
  }
  function flip(i) {   /* i = place-value exponent */
    if (done || wait) return;
    T.start(); v ^= 1 << i;
    if (v === target) {
      paint(true);
      wait = setTimeout(() => { wait = 0; if (n >= ROUNDS) finish(); else newTarget(); }, 650);
    } else paint();
  }
  function finish() {
    T.stop(); done = true;
    const best = gmBest('bit-switch-' + N), isNew = gmSaveBest('bit-switch-' + N, T.secs(), (a, b) => a < b);
    paint();
    gmPut(out, gmWin('All ' + ROUNDS + ' numbers made!', `Time: ${mmss(T.secs())}.`, isNew && best != null ? ' New best time!' : best != null ? ` Your best: ${mmss(best)}.` : ''),
      h('p', { class: 'small muted' }, 'Each switch is worth twice the one on its right. To make a number, start from the biggest place value that still fits.'),
      h('div', { class: 'row' }, gmBtn('Play again', reset, 'pri')));
  }
  function paint(hit) {
    gmPut(stats, kv('make', String(target)), kv('you have', String(v), hit ? 'ok' : ''), kv('number', `${Math.min(n, ROUNDS)} / ${ROUNDS}`), kv('time', mmss(T.secs())));
    gmPut(board, range(N).map((k) => {
      const i = N - 1 - k, on = (v >> i) & 1;
      return h('button', { type: 'button', class: 'bs-sw' + (on ? ' on' : ''), 'aria-pressed': String(!!on), 'aria-label': `Bit ${i}, worth ${1 << i}`, onclick: () => flip(i) },
        h('small', null, String(1 << i)), h('span', { class: 'bs-lamp' }), h('b', null, String(on)), h('kbd', null, String(k + 1)));
    }));
    if (!done) gmPut(out, hit ? gmWin('Yes!', `${target} = ${g4(bin(target, N))}₂`) : h('p', { class: 'small muted' }, `Switch bits on until the lamps add up to ${target}. The number above each switch is what it is worth.`));
  }
  const lvl = seg([{ v: 4, l: '4 bits' }, { v: 8, l: '8 bits (a byte)' }], N, (x) => { N = x; reset(); });
  const box = demoBox('Bit Switches', 'A byte is eight switches. Each one is worth a power of two. Make the number shown, as fast as you can.',
    h('div', { class: 'row' }, lvl.el, gmBtn('New game', reset)), stats, board, out);
  root.append(box);
  gmKeys(box, Object.assign({}, ...range(8).map((k) => ({ [String(k + 1)]: () => { if (k < N) flip(N - 1 - k); } }))));
  let seen = false;
  const tick = setInterval(() => {   /* stops once the game is taken off the page (games.html closes its player) */
    if (box.isConnected) seen = true; else if (seen) { clearInterval(tick); return; }
    if (!done && n && T.secs()) { const t = stats.querySelector('.kv:last-child b'); if (t) t.textContent = mmss(T.secs()); }
  }, 1000);
  reset();
};

/* ================= Topic 2: Base Race ================= */
DEMOS['base-race'] = (root) => quickGame(root, 'base-race', {
  hex: true,
  title: 'Base Race', sub: 'Binary, octal, decimal, hex, two’s complement, Gray code and BCD: convert as fast as you can.',
  outro: 'Group binary in 3s for octal and 4s for hex. A two’s-complement byte with a leading 1 is negative: subtract 256.',
  make() {
    const t = rnd(9);
    if (t === 0) { const x = ri(9, 63), w = 6;
      return { key: ['t0', x].join('|'), vis: () => visBits('decimal', String(x)), ask: 'Write it in binary.', right: bin(x, w), wrong: [bin(x + 1, w), bin(x ^ 2, w), bin(x, w).split('').reverse().join(''), bin(x - 1, w)],
        why: `${x} = ${range(w).filter((i) => (x >> (w - 1 - i)) & 1).map((i) => 1 << (w - 1 - i)).join(' + ')}, so the bits are ${bin(x, w)}.` }; }
    if (t === 1) { const x = ri(40, 250), s = bin(x, 8);
      return { key: ['t1', x].join('|'), vis: () => visBits('binary', g4(s)), ask: 'What is it in decimal?', right: x, wrong: [x ^ 1, x ^ 4, parseInt(s.split('').reverse().join(''), 2), x ^ 16],
        why: `Add the place values of the 1s: ${range(8).filter((i) => s[i] === '1').map((i) => 1 << (7 - i)).join(' + ')} = ${x}.` }; }
    if (t === 2) { const x = ri(26, 250), s = bin(x, 8), H = x.toString(16).toUpperCase().padStart(2, '0');
      return { key: ['t2', x].join('|'), vis: () => visBits('binary', g4(s)), ask: 'What is it in hexadecimal?', right: H, wrong: [H[1] + H[0], x.toString(8), ((x + 16) & 255).toString(16).toUpperCase().padStart(2, '0'), ((x ^ 1)).toString(16).toUpperCase().padStart(2, '0')],
        why: `Split into groups of 4 from the right: ${s.slice(0, 4)} = ${H[0]}, ${s.slice(4)} = ${H[1]}. So ${H}₁₆.` }; }
    if (t === 3) { const a = ri(1, 15), b = ri(10, 15), H = (a.toString(16) + b.toString(16)).toUpperCase(), x = a * 16 + b;
      return { key: ['t3', x].join('|'), vis: () => visBits('hexadecimal', H), ask: 'What is it in decimal?', right: x, wrong: [a * 10 + b, x + 16, a * 16 + b - 10, x - 1],
        why: `${H[0]} × 16 + ${H[1]} = ${a} × 16 + ${b} = ${x}.` }; }
    if (t === 4) { const x = ri(20, 200), O = x.toString(8);
      return { key: ['t4', x].join('|'), vis: () => visBits('decimal', String(x)), ask: 'What is it in octal?', right: O, wrong: [(x + 1).toString(8), (x + 8).toString(8), x.toString(16).toUpperCase(), (x - 8).toString(8)],
        why: `Divide by 8 and read the remainders from the bottom up: ${x}₁₀ = ${O}₈ (${O.split('').map((d, i) => d + '×' + (8 ** (O.length - 1 - i))).join(' + ')}).` }; }
    if (t === 5) { const x = ri(129, 254), s = bin(x, 8);
      return { key: ['t5', x].join('|'), vis: () => visBits('8-bit two’s complement', g4(s)), ask: 'What signed value is it?', right: x - 256, wrong: [x, -(x & 127), -(255 - x), 256 - x],
        why: `The leading 1 makes it negative. Its value is ${x} − 256 = ${x - 256} (the MSB is worth −128: −128 + ${x - 128}).` }; }
    if (t === 6) { const k = ri(3, 100);
      return { key: ['t6', k].join('|'), vis: () => visBits('decimal', '−' + k), ask: 'Write it as an 8-bit two’s-complement number.', right: g4(bin(256 - k, 8)), wrong: [g4(bin(255 - k, 8)), g4('1' + bin(k, 7)), g4(bin(k, 8)), g4(bin(257 - k, 8))],
        why: `+${k} = ${g4(bin(k, 8))}. Invert every bit (${g4(bin(255 - k, 8))}) and add 1: ${g4(bin(256 - k, 8))}.` }; }
    if (t === 7) { const x = ri(2, 15), G = bin(x ^ (x >> 1), 4);
      return { key: ['t7', x].join('|'), vis: () => visBits('binary', bin(x, 4)), ask: 'What is its Gray code?', right: G, wrong: [bin(x, 4), bin((x + 1) ^ ((x + 1) >> 1), 4), bin(x ^ ((x << 1) & 15), 4), bin((x - 1) ^ ((x - 1) >> 1), 4)],
        why: `Keep the first bit, then XOR each pair of neighbours: ${bin(x, 4)} → ${G}.` }; }
    const x = ri(12, 99), B = bin(Math.floor(x / 10), 4) + ' ' + bin(x % 10, 4);
    return { key: ['t8', x].join('|'), vis: () => visBits('decimal', String(x)), ask: 'Write it in BCD (8421).', right: B, wrong: [g4(bin(x, 8)), bin(x % 10, 4) + ' ' + bin(Math.floor(x / 10), 4), bin(Math.floor((x + 1) / 10), 4) + ' ' + bin((x + 1) % 10, 4)],
      why: `BCD codes each decimal digit in its own 4 bits: ${Math.floor(x / 10)} → ${bin(Math.floor(x / 10), 4)}, ${x % 10} → ${bin(x % 10, 4)}. (Plain binary would be ${g4(bin(x, 8))}.)` };
  }
});

/* ================= Topic 5: Adder Ace ================= */
DEMOS['adder-ace'] = (root) => quickGame(root, 'adder-ace', {
  title: 'Adder Ace', sub: 'Full adders, ripple-carry sums, two’s-complement overflow, subtraction and BCD correction.',
  outro: 'A carry out of the MSB is overflow for unsigned numbers. For signed numbers, overflow is when two numbers of the same sign give a result of the other sign.',
  make() {
    const t = rnd(6);
    if (t === 0) { const a = ri(0, 1), b = ri(0, 1), c = ri(0, 1), s = a ^ b ^ c, co = (a + b + c) >> 1, f = (x, y) => `S = ${x}, Cout = ${y}`;
      return { key: ['fa', a, b, c].join('|'), vis: () => visFacts([['A', a], ['B', b], ['Cin', c]]), ask: 'What does a full adder give?', right: f(s, co), wrong: [f(1 - s, co), f(s, 1 - co), f(1 - s, 1 - co)],
        why: `A + B + Cin = ${a} + ${b} + ${c} = ${a + b + c} = ${bin(a + b + c, 2)}₂, so S = ${s} and Cout = ${co}.` }; }
    if (t === 1) { const a = ri(3, 15), b = ri(3, 15), s = a + b;
      return { key: ['rc', a, '+', b].join('|'), vis: () => visFacts([['A', bin(a, 4)], ['B', bin(b, 4)]]), ask: 'A 4-bit ripple-carry adder adds them. What are Cout and S₃S₂S₁S₀?', right: bin(s, 5).replace(/^(.)/, '$1 '),
        wrong: [bin(a ^ b, 5).replace(/^(.)/, '$1 '), bin(s + 1, 5).replace(/^(.)/, '$1 '), bin(s & 15, 5).replace(/^(.)/, '$1 '), bin(s - 2, 5).replace(/^(.)/, '$1 ')],
        why: `${a} + ${b} = ${s}. In 5 bits that is ${bin(s, 5)}: Cout = ${s >> 4}, S = ${bin(s & 15, 4)}.` }; }
    if (t === 2) { const sv = (x) => (x > 7 ? x - 16 : x); let a, b; do { a = ri(0, 15); b = ri(0, 15); } while (Math.abs(sv(a)) + Math.abs(sv(b)) < 4);
      const s = (a + b) & 15, ov = (sv(a) + sv(b) > 7 || sv(a) + sv(b) < -8), f = (r, o) => `${bin(r, 4)}, ${o ? 'overflow' : 'no overflow'}`;
      return { key: ['ov', a, '+', b].join('|'), vis: () => visFacts([['A', `${bin(a, 4)}  (${sv(a)})`], ['B', `${bin(b, 4)}  (${sv(b)})`]]), ask: 'Add them as 4-bit two’s-complement numbers. Result and overflow?',
        right: f(s, ov), wrong: [f(s, !ov), f((s + 1) & 15, ov), f(a ^ b, ov)], more: [f(s ^ 8, !ov), f(s ^ 8, ov), f((s + 15) & 15, !ov)],
        why: `${sv(a)} + ${sv(b)} = ${sv(a) + sv(b)}. 4 bits hold −8 to +7, so ${ov ? 'it does not fit: overflow (the sign bit of the result is wrong).' : `it fits: ${bin(s, 4)} = ${sv(s)}.`}` }; }
    if (t === 3) { let a, b; do { a = ri(4, 15); b = ri(1, 12); } while (a <= b);
      const r = a - b;
      return { key: ['sub', a, '-', b].join('|'), vis: () => visFacts([['A', bin(a, 4)], ['B', bin(b, 4)], ['M', '1 (subtract)']]), ask: 'The adder/subtractor computes A + B′ + 1. What are the 4 result bits?',
        right: bin(r, 4), wrong: [bin((a + (15 - b)) & 15, 4), bin((b - a) & 15, 4), bin((a + b) & 15, 4), bin((r + 2) & 15, 4)],
        why: `B′ = ${bin(15 - b, 4)}; A + B′ + 1 = ${a} + ${15 - b} + 1 = ${a + 16 - b}. Drop the carry: ${bin(r, 4)} = ${a} − ${b} = ${r}.` }; }
    if (t === 4) { const a = ri(2, 9), b = ri(2, 9), s = a + b, bcd = (x) => bin(Math.floor(x / 10), 4) + ' ' + bin(x % 10, 4);
      return { key: ['bcd', a, '+', b].join('|'), vis: () => visFacts([['A', `${bin(a, 4)}  (${a})`], ['B', `${bin(b, 4)}  (${b})`]]), ask: 'A BCD adder adds two digits. What is the BCD result?',
        right: bcd(s), wrong: [g4(bin(s, 8)), s > 9 ? g4(bin(s + 3, 8)) : g4(bin(s + 6, 8)), bcd(s + 1), bin(s % 10, 4) + ' ' + bin(Math.floor(s / 10), 4)],
        why: s > 9 ? `${a} + ${b} = ${s} = ${bin(s, 5)}₂, more than 9, so add 6 (0110): ${bin(s + 6, 8).slice(-5)} → carry 1, digit ${bin(s % 10, 4)}. BCD: ${bcd(s)}.` : `${a} + ${b} = ${s} ≤ 9, so no correction: ${bcd(s)}.` }; }
    let a, b; do { a = ri(0, 15); b = ri(0, 15); } while (Math.abs(a - b) > 6 && rnd(2));
    const f = (g, e, l) => `${g} ${e} ${l}`, R = f(+(a > b), +(a === b), +(a < b));
    return { key: ['cmp', a, b].join('|'), vis: () => visFacts([['A', bin(a, 4)], ['B', bin(b, 4)]]), ask: 'What does the 4-bit comparator output? (A>B  A=B  A<B)',
      right: R, wrong: [f(1, 0, 0), f(0, 1, 0), f(0, 0, 1), f(1, 1, 0)],
      why: `Compare from the MSB: the first bit where they differ decides. A = ${a}, B = ${b}, so ${a > b ? 'A > B' : a < b ? 'A < B' : 'A = B'}.` };
  }
});

/* ================= Topic 6: Select & Decode ================= */
const G2 = ['AND', 'OR', 'NAND', 'NOR', 'XOR', 'XNOR'];
DEMOS['mux-maze'] = (root) => quickGame(root, 'mux-maze', {
  title: 'Select & Decode', sub: 'Decoders, priority encoders, multiplexers and demultiplexers: which line is active?',
  outro: 'The select (or address) bits are a binary number: they pick output (or input) number S. A priority encoder reports the highest active input.',
  make() {
    const t = rnd(5);
    if (t === 0) { const k = rnd(2) ? 3 : 2, x = ri(0, (1 << k) - 1), low = rnd(3) === 0, rev = parseInt(bin(x, k).split('').reverse().join(''), 2);
      return { key: ['dec', k, x, low].join('|'), vis: () => visFacts([[k === 3 ? 'A₂A₁A₀' : 'A₁A₀', bin(x, k)], ['outputs', low ? 'active-low' : 'active-high']]),
        ask: `A ${k}-to-${1 << k} decoder. Which output is ${low ? '0 (active)' : '1'}?`, right: 'Y' + x, more: shuffle(range(1 << k).map((i) => 'Y' + i)), wrong: ['Y' + rev, 'Y' + ((x + 1) % (1 << k)), 'Y' + ((x + (1 << k) - 1) % (1 << k)), 'Y' + (x ^ 1)],
        why: `${bin(x, k)}₂ = ${x}, so Y${x} is selected${low ? '; with active-low outputs it goes to 0 and the rest stay 1' : ''}.` }; }
    if (t === 1) { let d; do { d = ri(1, 15); } while (pop(d) < 2 && rnd(3));
      const hi = 31 - Math.clz32(d), lo = 31 - Math.clz32(d & -d), f = (y) => `Y₁Y₀ = ${bin(y, 2)}, V = 1`;
      return { key: ['pe', d].join('|'), vis: () => visFacts([['D₃ D₂ D₁ D₀', sp(bin(d, 4))]]), ask: 'A 4-to-2 priority encoder (D₃ has the highest priority). What does it output?',
        right: f(hi), wrong: [f(lo), f(3 - hi), `Y₁Y₀ = ${bin(hi, 2)}, V = 0`, f((hi + 1) & 3)], more: shuffle([0, 1, 2, 3].map(f)),
        why: `The highest input that is 1 is D${hi}, so the output is ${hi} = ${bin(hi, 2)}, and V = 1 says at least one input is active.` }; }
    if (t === 2) { const k = rnd(2) ? 2 : 3, s = ri(0, (1 << k) - 1), rev = parseInt(bin(s, k).split('').reverse().join(''), 2);
      return { key: ['mux', k, s].join('|'), vis: () => visFacts([[k === 2 ? 'S₁S₀' : 'S₂S₁S₀', bin(s, k)]]), ask: `A ${1 << k}-to-1 multiplexer. Which data input reaches Y?`,
        right: 'I' + s, more: shuffle(range(1 << k).map((i) => 'I' + i)), wrong: ['I' + rev, 'I' + ((s + 1) % (1 << k)), 'I0', 'I' + ((1 << k) - 1 - s)],
        why: `The select lines read ${bin(s, k)}₂ = ${s}, so input I${s} is connected to Y.` }; }
    if (t === 3) { const s = ri(0, 3), oh = (i) => bin(1 << i, 4);
      return { key: ['dmx', s].join('|'), vis: () => visFacts([['D', '1'], ['S₁S₀', bin(s, 2)]]), ask: 'A 1-to-4 demultiplexer. What are Y₃Y₂Y₁Y₀?',
        right: oh(s), wrong: [oh(3 - s), oh((s + 1) & 3), '1111', oh((s + 2) & 3)],
        why: `S = ${bin(s, 2)}₂ = ${s} sends D to Y${s}; the other outputs stay 0: ${oh(s)}.` }; }
    const g = pick(G2), data = [0, 1, 2, 3].map((m) => gateEval(g, [m >> 1, m & 1]));
    return { key: ['mf', g].join('|'), vis: () => visFacts([['S₁', 'A'], ['S₀', 'B'], ['I₀ I₁ I₂ I₃', sp(data.join(''))]]), ask: 'Which function of A and B does this 4-to-1 MUX make?', mono: false,
      right: g, wrong: shuffle(G2.filter((x) => x !== g)),
      why: `With A and B on the select lines, input I(AB) is the output for that row: ${data.join(' ')} is the truth table of ${g}.` };
  }
});

/* ================= Topic 11: Memory Match ================= */
const kfmt = (w) => (w >= 1024 ? (w / 1024) + 'K' : String(w));
function hamming(d) {   /* d = [d1, d2, d3, d4] → positions 1..7 = p1 p2 d1 p3 d2 d3 d4 */
  const [d1, d2, d3, d4] = d, p1 = d1 ^ d2 ^ d4, p2 = d1 ^ d3 ^ d4, p3 = d2 ^ d3 ^ d4;
  return [p1, p2, d1, p3, d2, d3, d4];
}
DEMOS['mem-map'] = (root) => quickGame(root, 'mem-map', {
  title: 'Memory Match', sub: LEVEL() < 2 ? 'Address lines and capacity.' : 'Address lines, capacity, chip counts, parity and Hamming codes.',
  outro: LEVEL() < 2 ? 'n address lines select 2ⁿ words. Words × bits gives the capacity.' : 'n address lines select 2ⁿ words. Words × bits gives the capacity. A Hamming syndrome is the position of the wrong bit.',
  make() {
    const t = pick(LEVEL() < 2 ? [0, 1] : LEVEL() < 3 ? [0, 1, 2, 3, 6, 7] : [0, 1, 2, 3, 5, 6, 7]);   /* the 7-bit code (5) is Expert; 4 (the 7-bit code word) is left to the Hamming Fixer game */
    if (t === 0) { const a = ri(8, 16), w = 1 << a, b = pick([4, 8, 16]);
      return { key: ['al', a, b].join('|'), vis: () => visBits('memory', `${kfmt(w)} × ${b}`), ask: 'How many address lines does it need?', right: a, wrong: [a + 1, a - 1, b, a + Math.log2(b)],
        why: `${kfmt(w)} = ${w} = 2^${a} words, so ${a} address lines. The ${b} is the word width: that is the number of data lines.` }; }
    if (t === 1) { const w = pick([256, 512, 1024, 2048, 4096]), b = pick([4, 8, 16]), bits = w * b;
      const f = (x) => `${x} bits`;
      return { key: ['cap', w, b].join('|'), vis: () => visBits('memory', `${kfmt(w)} × ${b}`), ask: 'What is its capacity?', right: f(bits),
        wrong: [f(w + b), f(bits / 8), f(bits * 2), f(w * 8 === bits ? w * 4 : w * 8)],
        why: `${kfmt(w)} × ${b} = ${w} × ${b} = ${bits} bits = ${bits / 8} bytes.` }; }
    if (t === 2) { const cw = pick([1024, 2048]), cb = pick([4, 8]), tw = cw * pick([2, 4, 8]), tb = cb * pick([1, 2]), R = (tw / cw) * (tb / cb);
      return { key: ['chip', cw, cb, tw, tb].join('|'), vis: () => visFacts([['build', `${kfmt(tw)} × ${tb}`], ['from chips', `${kfmt(cw)} × ${cb}`]]), ask: 'How many chips are needed?', right: R, wrong: [tw / cw, tb / cb, tw / cw + tb / cb, R * 2, R / 2, R * 4],
        why: `${tw / cw} rows of chips for the words (${kfmt(tw)} / ${kfmt(cw)}) × ${tb / cb} chip${tb / cb > 1 ? 's' : ''} side by side for the width (${tb} / ${cb}) = ${R}.` }; }
    if (t === 3) { const d = range(7).map(() => ri(0, 1)), ones = d.filter(Boolean).length, even = rnd(2), R = even ? ones % 2 : 1 - (ones % 2);
      return { key: ['par', d.join(''), even].join('|'), vis: () => visBits('7 data bits', sp(d.join(''))), ask: `What is the ${even ? 'even' : 'odd'} parity bit?`, right: R, wrong: [1 - R], mono: true,
        why: `There are ${ones} ones. ${even ? 'Even' : 'Odd'} parity makes the total number of 1s ${even ? 'even' : 'odd'}, so the parity bit is ${R}.` }; }
    if (t === 4) { const d = range(4).map(() => ri(0, 1)), c = hamming(d), [p1, p2, , p3] = c;
      return { key: ['hm', d.join('')].join('|'), vis: () => visStack(visFacts([['d₁ d₂ d₃ d₄', sp(d.join(''))]]), visBits('order', 'p₁ p₂ d₁ p₃ d₂ d₃ d₄')), ask: 'What is the 7-bit Hamming code word?',
        right: sp(c.join('')), wrong: [sp(d.join('') + p1 + p2 + p3), sp([p1 ^ 1, p2, d[0], p3, d[1], d[2], d[3]].join('')), sp([p1, p2 ^ 1, d[0], p3 ^ 1, d[1], d[2], d[3]].join('')), sp([p1 ^ 1, p2 ^ 1, d[0], p3 ^ 1, d[1], d[2], d[3]].join(''))],
        why: `p₁ = d₁⊕d₂⊕d₄ = ${p1}, p₂ = d₁⊕d₃⊕d₄ = ${p2}, p₃ = d₂⊕d₃⊕d₄ = ${p3}. In order: ${sp(c.join(''))}.` }; }
    if (t === 6) { const c = ri(0, 12), s = bin(c, 4), f = (x) => (x ? `bit ${x}` : 'no error'), rev = parseInt([...s].reverse().join(''), 2);
      return { key: 'c12|' + c, vis: () => visBits('12-bit Hamming code: C8 C4 C2 C1', s), ask: 'Which bit is wrong?', right: f(c), wrong: shuffle([rev, c + 1, c - 1, c ? 0 : 1, 15 - c].filter((x) => x >= 0 && x <= 12)).map(f), more: shuffle(range(13).map(f)),
        why: c ? `${s} is ${c} in decimal, so bit ${c} is wrong. Flip it back.` : 'All four checks are 0, so there is no error.' }; }
    if (t === 7) { const C = rnd(2), P = rnd(2), A = ['No error', 'One error, and it can be corrected', 'Two errors: found, but not corrected', 'The error is in P13 itself'], k = C ? (P ? 1 : 2) : (P ? 3 : 0);
      return { key: 'p13|' + k, vis: () => visFacts([['C', C ? '≠ 0' : '= 0'], ['P (all 13 bits)', String(P)]]), ask: 'The 13-bit word is read. What does it mean?', right: A[k], wrong: A.filter((_, i) => i !== k),
        why: ['Both are 0, so the word is correct.', 'C gives the position of the wrong bit, so flip it back.', 'Two errors make the total parity even again, but C is not 0.', 'The check bits are correct, so only the extra parity bit has changed.'][k] }; }
    const d = range(4).map(() => ri(0, 1)), c = hamming(d), e = rnd(8), w = c.slice(); if (e) w[e - 1] ^= 1;
    const s1 = w[0] ^ w[2] ^ w[4] ^ w[6], s2 = w[1] ^ w[2] ^ w[5] ^ w[6], s3 = w[3] ^ w[4] ^ w[5] ^ w[6], syn = s3 * 4 + s2 * 2 + s1, f = (x) => (x ? `bit ${x}` : 'no error');
    return { key: ['syn', w.join('')].join('|'), vis: () => visStack(visBits('received (bits 1–7)', sp(w.join(''))), visBits('order', 'p₁ p₂ d₁ p₃ d₂ d₃ d₄')), ask: 'Which bit is wrong? (the syndrome s₃s₂s₁)', mono: false,
      right: f(syn), more: shuffle(range(8).map(f)), wrong: [f(syn ? 0 : ri(1, 7)), f(((syn || 3) % 7) + 1), f(s1 * 4 + s2 * 2 + s3), f(((syn + 3) % 7) + 1)],
      why: `s₁ = b1⊕b3⊕b5⊕b7 = ${s1}, s₂ = b2⊕b3⊕b6⊕b7 = ${s2}, s₃ = b4⊕b5⊕b6⊕b7 = ${s3}. Syndrome ${s3}${s2}${s1} = ${syn}: ${syn ? `flip bit ${syn} to correct it.` : 'all checks pass.'}` };
  }
});

/* ================= Topic 12: ROM Reader ================= */
const ROM_FACTS = [   /* [question, answer, wrong answers, why] */
  ['Which ROM is programmed once, by the maker, with a mask?', 'Mask ROM', ['PROM', 'EPROM', 'EEPROM'], 'A mask ROM gets its bits during manufacture and can never be changed.'],
  ['Which ROM can the user program only once (by blowing fuses)?', 'PROM', ['Mask ROM', 'EPROM', 'Flash'], 'A PROM is programmed by blowing fuses; a blown fuse cannot be restored.'],
  ['Which ROM is erased with ultraviolet light?', 'EPROM', ['EEPROM', 'PROM', 'Flash'], 'An EPROM has a quartz window; UV light through it erases the whole chip.'],
  ['Which ROM is erased electrically, one byte at a time?', 'EEPROM', ['EPROM', 'Flash', 'Mask ROM'], 'EEPROM = electrically erasable PROM, byte by byte, without taking it out of the circuit.'],
  ['Which memory is erased electrically in whole blocks?', 'Flash', ['EPROM', 'PROM', 'Mask ROM'], 'Flash is an EEPROM that erases a block at a time, which makes it fast and dense.'],
  ['Which has a programmable AND array and a programmable OR array?', 'PLA', ['PAL', 'ROM', 'Decoder'], 'In a PLA both arrays are programmable, so product terms can be shared between outputs.'],
  ['Which has a programmable AND array and a fixed OR array?', 'PAL', ['PLA', 'ROM', 'Multiplexer'], 'In a PAL each output ORs a fixed group of product terms; only the AND array is programmed.'],
  ['Which has a fixed AND array (a full decoder) and a programmable OR array?', 'ROM', ['PLA', 'PAL', 'RAM'], 'A ROM decodes every address (all minterms) and the stored bits are the programmable OR array.']
];
DEMOS['rom-read'] = (root) => quickGame(root, 'rom-read', {
  title: 'ROM Reader', sub: 'Size a ROM, read a word out of it, run a PLA, and tell the ROM types and arrays apart.',
  outro: 'A ROM with n address lines and m outputs is 2ⁿ × m. A ROM stores a whole truth table; a PLA stores only the product terms it needs.',
  make() {
    const t = rnd(5);
    if (t === 0) { const n = ri(3, 10), m = pick([2, 4, 8]), f = (a, b) => `${a} × ${b}`;
      return { key: ['sz', n, m].join('|'), vis: () => visFacts([['inputs (address)', String(n)], ['outputs', String(m)]]), ask: 'What size of ROM is it?', right: f(1 << n, m), wrong: [f(n, m), f(1 << m, n), f(1 << n, 1 << m), f(2 * n, m)],
        why: `${n} address lines select 2^${n} = ${1 << n} words, each ${m} bits wide: ${1 << n} × ${m} (${(1 << n) * m} bits).` }; }
    if (t === 1) { const a = ri(0, 7), A = a >> 2, B = (a >> 1) & 1, C = a & 1, s = A ^ B ^ C, co = (A + B + C) >> 1;
      return { key: ['fa', a].join('|'), vis: () => visFacts([['ROM', '8 × 2, full adder (Sum, Cout)'], ['address ABC', bin(a, 3)]]), ask: 'Which word (Sum Cout) comes out?', right: `${s} ${co}`, wrong: [`${co} ${s}`, `${1 - s} ${co}`, `${s} ${1 - co}`, `${1 - s} ${1 - co}`],
        why: `Address ${bin(a, 3)} is the row A = ${A}, B = ${B}, C = ${C}: ${A} + ${B} + ${C} = ${A + B + C}, so Sum = ${s} and Cout = ${co}.` }; }
    if (t === 2) { const a = ri(0, 7), A = a >> 2, B = (a >> 1) & 1, C = a & 1, F1 = (A & B) | ((1 - A) & C), F2 = (A & C) | (B & C), f = (x, y) => `F1 = ${x}, F2 = ${y}`;
      return { key: ['pla', a].join('|'), vis: () => visStack(visBits('PLA', 'F1 = AB + A′C,  F2 = AC + BC'), visFacts([['A B C', sp(bin(a, 3))]])), ask: 'What are the outputs?', right: f(F1, F2), wrong: [f(1 - F1, F2), f(F1, 1 - F2), f(1 - F1, 1 - F2)],
        why: `AB = ${A & B}, A′C = ${(1 - A) & C}, so F1 = ${F1}. AC = ${A & C}, BC = ${B & C}, so F2 = ${F2}.` }; }
    if (t === 3) { const [k, m, what] = pick([[4, 4, 'a 2-bit × 2-bit multiplier'], [8, 8, 'a 4-bit × 4-bit multiplier'], [4, 7, 'a BCD to 7-segment decoder'], [3, 2, 'a full adder'], [9, 5, 'a 4-bit adder with carry in']]);
      return { key: ['imp', what].join('|'), vis: () => visBits('implement', what), ask: 'What ROM size does it need?', mono: true, right: `${1 << k} × ${m}`, wrong: [`${k} × ${m}`, `${1 << m} × ${k}`, `${1 << (k + 1)} × ${m}`, `${1 << k} × ${m + 1}`],
        why: `It has ${k} inputs and ${m} outputs, so the ROM needs 2^${k} = ${1 << k} words of ${m} bits.` }; }
    const [q, r, w, why] = pick(ROM_FACTS);
    return { key: ['f', q].join('|'), ask: q, right: r, wrong: w, mono: false, why };
  }
});

/* ================= ALU op codes of topic 13 (used by the ALU Switchboard game) ================= */
const ALU_OPS = [['000', 'A + B', (a, b) => (a + b) & 15], ['001', 'A − B', (a, b) => (a - b + 16) & 15], ['010', 'A AND B', (a, b) => a & b], ['011', 'A OR B', (a, b) => a | b],
  ['100', 'A XOR B', (a, b) => a ^ b], ['101', 'NOT A', (a) => 15 - a], ['110', 'A + 1', (a) => (a + 1) & 15], ['111', 'Pass B', (a, b) => b]];

/* ================= every game: How to play, Game mode and key hints ================= */
const GAME_HELP = {
  'bit-switch': ['Make the number shown at the top by switching bits on.', 'Click a switch, or press 1–8 (1 is the leftmost switch).', 'The next number comes as soon as the lamps add up. 8 numbers; your best time is saved in this browser.'],
  'base-race': ['Convert each number to the base asked for.', 'Click an answer or press 1–4; Enter goes to the next round.', '10 rounds, new numbers every time. Your best score is saved in this browser.'],
  'adder-ace': ['Full adders, 4-bit sums, signed overflow, subtraction and BCD correction.', 'Click an answer or press 1–4; Enter goes on.'],
  'mux-maze': ['Read the select or address bits as a binary number, then find the active line.', 'Click an answer or press 1–4; Enter goes on.'],
  'mem-map': ['Address lines, capacity, chip counts, parity bits and the Hamming syndrome.', 'Hamming order: p₁ p₂ d₁ p₃ d₂ d₃ d₄ (check bits at positions 1, 2 and 4).', 'Click an answer or press 1–4; Enter goes on.'],
  'rom-read': ['Size a ROM, read a word, evaluate a PLA, and name ROM types and arrays.', 'Click an answer or press 1–4; Enter goes on.'],
};
const GAME_NAME = { 'bit-switch': 'Bit Switches', 'base-race': 'Base Race', 'adder-ace': 'Adder Ace', 'mux-maze': 'Select & Decode', 'mem-map': 'Memory Match', 'rom-read': 'ROM Reader', };
const GAME_ICON = { 'bit-switch': '💡', 'base-race': '🔢', 'adder-ace': '➕', 'mux-maze': '🔀', 'mem-map': '💾', 'rom-read': '📜', };
/* the key hints shown at the bottom of the game-mode screen */
const QUICK_KEYS = [['1–4', 'Answer'], ['Enter', 'Next'], ['Esc', 'Exit']];
const GAME_KEYS = { 'bit-switch': [['1–8', 'Flip a switch'], ['Click', 'Flip a switch'], ['Esc', 'Exit']] };
/* outline icons, drawn like the deck bar's own buttons */
const IC_HELP = '<circle cx="12" cy="12" r="9"></circle><path d="M9.6 9.3a2.5 2.5 0 0 1 4.8.9c0 1.7-2.4 2.3-2.4 3.8M12 17.2v.1"></path>';
const IC_FULL = '<path d="M8 3H5a2 2 0 0 0-2 2v3M16 3h3a2 2 0 0 1 2 2v3M8 21H5a2 2 0 0 1-2-2v-3M16 21h3a2 2 0 0 0 2-2v-3"></path>';
const IC_EXIT = '<path d="M9 3v3a2 2 0 0 1-2 2H4M15 3v3a2 2 0 0 0 2 2h3M9 21v-3a2 2 0 0 0-2-2H4M15 21v-3a2 2 0 0 1 2-2h3"></path>';
function gmIconBtn(icon, label, fn) {
  const svg = sv('svg', { class: 'btn-ic', viewBox: '0 0 24 24', fill: 'none', 'stroke-width': 2, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', 'aria-hidden': 'true' });
  svg.innerHTML = icon;
  return h('button', { type: 'button', class: 'btn sm gm-tool', onclick: fn }, svg, h('span', null, label));
}
const gmIsOn = (box) => (document.fullscreenElement || document.webkitFullscreenElement) === box;
function addGameTools(box, id) {
  if (!box || box.querySelector('.gm-tools')) return;
  box.classList.add('gm');
  const title = box.querySelector(':scope > h3'), tag = box.querySelector(':scope > p.sub');
  const help = h('div', { class: 'gm-help', hidden: true, role: 'dialog', 'aria-label': 'How to play' }, h('h4', null, 'How to play'),
    h('ul', null, (GAME_HELP[id] || ['Click and play.']).map((t) => h('li', null, t))), gmBtn('Got it', () => { help.hidden = true; helpBtn.classList.remove('on'); }, 'pri sm'));
  const helpBtn = gmIconBtn(IC_HELP, 'How to play', () => { help.hidden = !help.hidden; helpBtn.classList.toggle('on', !help.hidden); });
  /* Game mode = the game box in full screen, drawn as a console screen (class gm-on) */
  const fsBtn = gmIconBtn(IC_FULL, 'Game mode', () => {
    const fs = document.fullscreenElement || document.webkitFullscreenElement;
    if (fs === box) (document.exitFullscreen || document.webkitExitFullscreen).call(document);
    else if (box.requestFullscreen || box.webkitRequestFullscreen) (box.requestFullscreen || box.webkitRequestFullscreen).call(box);
  });
  const sync = () => {
    const on = gmIsOn(box) || !!box.closest('.gm-host.pseudo');
    box.classList.toggle('gm-on', on);
    fsBtn.querySelector('span').textContent = on ? 'Exit game mode' : 'Game mode';
    fsBtn.querySelector('svg').innerHTML = on ? IC_EXIT : IC_FULL;
    if (on && box.focus) box.focus({ preventScroll: true });
  };
  box.gmSync = sync;
  document.addEventListener('fullscreenchange', sync); document.addEventListener('webkitfullscreenchange', sync);
  if (title && GAME_NAME[id]) title.textContent = GAME_NAME[id];
  const bar = h('div', { class: 'gm-bar' }, h('span', { class: 'gm-ico', 'aria-hidden': 'true' }, GAME_ICON[id] || '🎮'),
    h('div', { class: 'gm-id' }, title, tag), h('div', { class: 'gm-tools', role: 'toolbar', 'aria-label': 'Game tools' }, helpBtn, fsBtn));
  const hints = h('div', { class: 'gm-hints', 'aria-hidden': 'true' }, (GAME_KEYS[id] || QUICK_KEYS).map(([k, t]) => h('span', null, h('kbd', null, k), t)));
  if (!box.hasAttribute('tabindex')) box.setAttribute('tabindex', '0');
  box.prepend(bar, help);
  box.append(hints);
}
Object.keys(GAME_NAME).forEach((id) => {
  const make = DEMOS[id]; if (!make) return;
  DEMOS[id] = (root) => { make(root); addGameTools(root.querySelector('.demo'), id); };
});
/* in full screen the slide keys must not change the slide underneath the game */
document.addEventListener('keydown', (e) => {
  const fs = document.fullscreenElement || document.webkitFullscreenElement;
  if (fs && fs.classList && fs.classList.contains('gm') && ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', ' ', 'Home', 'End', 'f', 'F', 'm', 'M'].includes(e.key)) e.stopImmediatePropagation();
});
