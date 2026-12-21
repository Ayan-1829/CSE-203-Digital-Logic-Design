/* ===================== subs.js : Q0 -> Q with a small 0 below the line =====================
   Every name made of a letter and a number (Q0, J2, Q1Q0, m6, FF3, CLK1; also Ai, Bi, Sk) is shown with the number as a subscript, on
   every page: slides, figures, demos, games, quizzes and book view, in English and Bengali. The sources, the
   translation keys and the scripts keep the plain "Q0", so write new text without <sub>.
   Not changed: code, inputs, memory contents (hex), and the names in KEEP. data-no-subs on an element switches it off
   for names (hex numbers such as A5 look like names); the Unicode subscripts there are still lowered.
   Load it straight after core.js. lang.js calls SUBS.off() before it looks up a translation and SUBS.on() after it. */
(function () {
  const RUN = /(^|[^\w.#&$\u2080-\u2089])((?:(?:(?:FF|HA|FA|HS|FS|CLK|[A-Za-z])\d{1,2}|[ABEGILY]i(?!-[a-z])|[SI]k)['\u2032\u2019]?)+)(?![\w\u2080-\u2089])/g;
  const KEEP = /^(x86|X[01]|CC0|F1[12])$/;            /* a CPU family, don't-care pairs such as "J K = X1", a licence, keyboard keys */
  const SKIP = 'script,style,textarea,input,pre,code,kbd,title,.vs,.mem,[contenteditable]';
  const SVG = 'http://www.w3.org/2000/svg', DOWN = '\u2080\u2081\u2082\u2083\u2084\u2085\u2086\u2087\u2088\u2089';
  const quick = /[A-Za-z]\d|[\u2080-\u2089]|[A-Z][ik](?![a-z])/, UNI = /[\u2080-\u2089]+/g;

  /* "a Q1Q0 b" -> ['a Q', 1, 'Q', 0, ' b'] : text at even places, numbers at odd places; null = nothing to do */
  function split(s, next, names) {
    const at = [];                                     /* [start, end] of every number to lower */
    let m;
    RUN.lastIndex = 0;
    while (names && (m = RUN.exec(s))) {
      const a0 = m.index + m[1].length, end = a0 + m[2].length;
      if (KEEP.test(m[2]) || (/^L\d$/.test(m[2]) && /cache/i.test(s))) continue;
      if (end === s.length && next && next.nodeName === 'SUB') continue;      /* a number with a base: D6 and then 16 */
      m[2].replace(/(FF|HA|FA|HS|FS|CLK|[A-Za-z])(\d+|[ik])/g, (_, a, n, i) => { at.push([a0 + i + a.length, a0 + i + a.length + n.length]); });
    }
    /* the Unicode characters (44 and a small 10) stand on the line in our font, so they are lowered in the same way */
    UNI.lastIndex = 0;
    while ((m = UNI.exec(s))) at.push([m.index, m.index + m[0].length]);
    if (!at.length) return null;
    at.sort((a, b) => a[0] - b[0]);
    const out = []; let last = 0;
    at.forEach(([a, b]) => { out.push(s.slice(last, a), s.slice(a, b)); last = b; });
    out.push(s.slice(last));
    return out;
  }
  function convert(t) {
    const s = t.nodeValue, p = t.parentNode;
    if (!p || p.nodeType !== 1 || !quick.test(s)) return;
    if (p.closest(SKIP)) return;
    const parts = split(s, t.nextSibling, !p.closest('[data-no-subs]'));
    if (!parts) return;
    if (p.nodeName === 'OPTION') { t.nodeValue = parts.map((x, i) => (i % 2 ? x.replace(/\d/g, (d) => DOWN[d]) : x)).join(''); return; }
    const svg = p.namespaceURI === SVG, f = document.createDocumentFragment();
    let low = false;                                   /* svg: the baseline is down, the next text must go up again */
    parts.forEach((x, i) => {
      if (x === '') return;
      if (i % 2) {
        const e = svg ? document.createElementNS(SVG, 'tspan') : document.createElement('sub');
        const u = x.charCodeAt(0) > 0x2000;             /* remember a Unicode number, the translation keys contain it */
        e.setAttribute('class', u ? 'vs vs-u' : 'vs'); e.textContent = u ? x.replace(/./g, (c) => DOWN.indexOf(c)) : x;
        if (svg) { e.setAttribute('dy', '.3em'); low = true; }
        f.append(e);
      } else if (low) { const u = document.createElementNS(SVG, 'tspan'); u.setAttribute('class', 'vs-up'); u.setAttribute('dy', '-.216em'); u.textContent = x; f.append(u); low = false; }
      else f.append(x);
    });
    if (low && t.nextSibling) { const u = document.createElementNS(SVG, 'tspan'); u.setAttribute('class', 'vs-up'); u.setAttribute('dy', '-.216em'); u.textContent = '\u200b'; f.append(u); }
    /* in a flex or grid box every piece would become a separate item, so keep the text together */
    if (!svg && /flex|grid/.test(getComputedStyle(p).display)) { const k = document.createElement('span'); k.className = 'vs-k'; k.append(f); p.replaceChild(k, t); return; }
    p.replaceChild(f, t);
  }
  function on(root) {
    if (root.nodeType === 3) { convert(root); return; }
    if (root.nodeType !== 1 || !quick.test(root.textContent)) return;
    const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT), hit = [];
    while (w.nextNode()) if (quick.test(w.currentNode.nodeValue)) hit.push(w.currentNode);
    hit.forEach(convert);
  }
  function off(root) {
    const ps = new Set();
    root.querySelectorAll('sub.vs-u').forEach((e) => { e.textContent = e.textContent.replace(/\d/g, (d) => DOWN[d]); });
    root.querySelectorAll('.vs-k').forEach((e) => { ps.add(e.parentNode); e.replaceWith(e.textContent); });
    root.querySelectorAll('sub.vs').forEach((e) => { ps.add(e.parentNode); e.replaceWith(e.textContent); });
    ps.forEach((p) => p.normalize());
  }
  const mo = new MutationObserver((list) => {
    list.forEach((m) => { if (m.type === 'characterData') convert(m.target); else m.addedNodes.forEach((n) => { if (n.isConnected) on(n); }); });
    mo.takeRecords();
  });
  window.SUBS = { on, off };
  on(document.body);
  mo.observe(document.body, { childList: true, subtree: true, characterData: true });
})();
