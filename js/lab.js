/* ===================== lab.js : circuit simulator ===================== */
/* flip-flops: a base type plus letters. A = both asynchronous active-low inputs, PRE′ (top) and CLR′ (bottom);
   C = only CLR′, P = only PRE′ (both at the bottom); N = falling-edge clock (bubble); W = the plain wide body.
   C, P, N and W share one body size, so the counters below line up whichever they use. */
const FF_RE = /^(D|JK|T|SR)FF([ACPNW]*)$/;
const isFF = (t) => FF_RE.test(t);
const ffBase = (t) => FF_RE.exec(t)[1] + 'FF';
const ffMod = (t) => (FF_RE.exec(t) || [])[2] || '';
const hasAsync = (t) => /A/.test(ffMod(t));
const isWide = (t) => /[CPNW]/.test(ffMod(t));
const isNeg = (t) => /N/.test(ffMod(t));
const FF_NAME = { DFF: 'D flip-flop', JKFF: 'JK flip-flop', TFF: 'T flip-flop', SRFF: 'SR flip-flop' };
const GATE3 = { AND3: 'AND', NAND3: 'NAND', OR3: 'OR' };   // three inputs, same body
const isGate = (t) => GATE_W[t] !== undefined || GATE3[t] !== undefined;
const isLED = (t) => t === 'LED' || t === 'LEDU';   // LEDU: the bulb sits on top of a rising wire
const CLK_PIN = 1;
const PD_CACHE = {};
function pinDefs(type) {
  if (PD_CACHE[type]) return PD_CACHE[type];
  let d;
  if (GATE3[type]) d = { ins: [8, 20, 32].map((y) => ({ x: 0, y })), outs: [{ x: GATE_W[GATE3[type]], y: 20 }], w: GATE_W[GATE3[type]], h: 40 };
  else if (isGate(type)) d = { ins: gateInputsY(type).map((y) => ({ x: 0, y })), outs: [{ x: GATE_W[type], y: 20 }], w: GATE_W[type], h: 40 };
  else if (hasAsync(type)) {
    const b = pinDefs(ffBase(type)), two = b.ins.length === 3, W = 96, H = 96;
    const ins = (two ? [24, 48, 72] : [28, 68]).map((y, i) => ({ x: 0, y, n: b.ins[i].n }));
    d = { ins: ins.concat([{ x: W / 2, y: -10, n: 'PRE' }, { x: W / 2, y: H + 10, n: 'CLR' }]), outs: [{ x: W, y: two ? 24 : 28, n: 'Q' }, { x: W, y: two ? 72 : 68, n: "Q'" }], w: W, h: H };
  }
  else if (isWide(type)) {
    const b = pinDefs(ffBase(type)), two = b.ins.length === 3, W = 80, H = 92, m = ffMod(type);
    d = { ins: (two ? [20, 46, 72] : [22, 70]).map((y, i) => ({ x: b.ins[i].n === 'CLK' && isNeg(type) ? -9 : 0, y, n: b.ins[i].n })), outs: [{ x: W, y: two ? 20 : 22, n: 'Q' }, { x: W, y: two ? 72 : 70, n: "Q'" }], w: W, h: H };
    if (/P/.test(m)) d.ins.push({ x: W / 2, y: H + 10, n: 'PRE' });
    if (/C/.test(m)) d.ins.push({ x: W / 2, y: H + 10, n: 'CLR' });
  }
  else switch (type) {
    case 'LEDU': d = { ins: [{ x: 16, y: 44 }], outs: [], w: 32, h: 44 }; break;
    case 'SWITCH': case 'CLOCK': case 'BUTTON': d = { ins: [], outs: [{ x: 48, y: 16 }], w: 48, h: 32 }; break;
    case 'LED': d = { ins: [{ x: 0, y: 16 }], outs: [], w: 44, h: 32 }; break;
    case 'PROBE': d = { ins: [{ x: 0, y: 14 }], outs: [], w: 44, h: 28 }; break;
    case 'DFF': d = { ins: [{ x: 0, y: 15, n: 'D' }, { x: 0, y: 45, n: 'CLK' }], outs: [{ x: 64, y: 15, n: 'Q' }, { x: 64, y: 45, n: "Q'" }], w: 64, h: 60 }; break;
    case 'TFF': d = { ins: [{ x: 0, y: 15, n: 'T' }, { x: 0, y: 45, n: 'CLK' }], outs: [{ x: 64, y: 15, n: 'Q' }, { x: 64, y: 45, n: "Q'" }], w: 64, h: 60 }; break;
    case 'SRFF': d = { ins: [{ x: 0, y: 12, n: 'S' }, { x: 0, y: 33, n: 'CLK' }, { x: 0, y: 54, n: 'R' }], outs: [{ x: 64, y: 12, n: 'Q' }, { x: 64, y: 54, n: "Q'" }], w: 64, h: 66 }; break;
    case 'JKFF': d = { ins: [{ x: 0, y: 12, n: 'J' }, { x: 0, y: 33, n: 'CLK' }, { x: 0, y: 54, n: 'K' }], outs: [{ x: 64, y: 12, n: 'Q' }, { x: 64, y: 54, n: "Q'" }], w: 64, h: 66 }; break;
    default: d = { ins: [], outs: [], w: 40, h: 40 };
  }
  PD_CACHE[type] = d; return d;
}
const PAL = [
  ['Inputs', [['SWITCH', 'Switch'], ['CLOCK', 'Clock'], ['BUTTON', 'Push button']]],
  ['Outputs', [['LED', 'LED'], ['PROBE', 'Probe']]],
  ['Gates', [['AND', 'AND'], ['OR', 'OR'], ['NOT', 'NOT'], ['NAND', 'NAND'], ['NOR', 'NOR'], ['XOR', 'XOR'], ['XNOR', 'XNOR'], ['BUF', 'Buffer']]],
  ['Storage', [['SRFF', 'SR flip-flop'], ['JKFF', 'JK flip-flop'], ['DFF', 'D flip-flop'], ['TFF', 'T flip-flop'], ['JKFFA', 'JK with PRE′/CLR′'], ['DFFA', 'D with PRE′/CLR′']]]
];

/* ---------- preset netlists ---------- */
function NL(list, wires, meta) {
  return {
    meta,
    comps: list.map(([id, type, x, y, label, v, extra]) => Object.assign({ id, type, x, y, label: label || '', v: v || 0, q: 0 }, extra || {})),
    /* via = the wire's own route: x, y, x, y … of its corners, starting with the x where it leaves the output's height;
       without it the router below picks an elbow */
    wires: wires.map(([fc, fp, tc, tp, via]) => (via ? { fc, fp, tc, tp, via } : { fc, fp, tc, tp }))
  };
}
/* a flip-flop with its inputs on switches, a clock, Q/Q′ lamps and PRE′/CLR′ push buttons (active-low) */
function ffAsync(type, a, b, aOn) {
  const two = !!b, list = [['f', type, 230, 50], ['pre', 'BUTTON', 140, 0, 'PRE′'], ['clr', 'BUTTON', 140, 166, 'CLR′'],
    ['a', 'SWITCH', 30, two ? 18 : 40, a, aOn || 0], ['k', 'CLOCK', 30, two ? 84 : 112, 'CLK'], ['q', 'LED', 400, two ? 58 : 62, 'Q'], ['qb', 'LED', 400, two ? 106 : 102, "Q'", 0, { nt: 1 }]];
  const n = two ? 3 : 2, wires = [['a', 0, 'f', 0], ['k', 0, 'f', 1], ['pre', 0, 'f', n], ['clr', 0, 'f', n + 1], ['f', 0, 'q', 0], ['f', 1, 'qb', 0]];
  if (two) { list.push(['b', 'SWITCH', 30, 150, b]); wires.push(['b', 0, 'f', 2]); }
  return NL(list, wires);
}
const PRESETS = {
  'not-nand': ['NOT from one NAND', () => NL([['a', 'SWITCH', 30, 50, 'A'], ['g', 'NAND', 170, 50], ['y', 'LED', 300, 54, 'Y']], [['a', 0, 'g', 0], ['a', 0, 'g', 1], ['g', 0, 'y', 0]])],
  'and-nand': ['AND from two NAND gates', () => NL([['a', 'SWITCH', 30, 40, 'A'], ['b', 'SWITCH', 30, 110, 'B'], ['g1', 'NAND', 150, 66], ['g2', 'NAND', 270, 66], ['y', 'LED', 390, 70, 'Y']],
    [['a', 0, 'g1', 0], ['b', 0, 'g1', 1], ['g1', 0, 'g2', 0], ['g1', 0, 'g2', 1], ['g2', 0, 'y', 0]])],
  'or-nand': ['OR from three NAND gates', () => NL([['a', 'SWITCH', 30, 30, 'A'], ['b', 'SWITCH', 30, 130, 'B'], ['n1', 'NAND', 150, 30], ['n2', 'NAND', 150, 130], ['n3', 'NAND', 290, 80], ['y', 'LED', 420, 84, 'Y']],
    [['a', 0, 'n1', 0], ['a', 0, 'n1', 1], ['b', 0, 'n2', 0], ['b', 0, 'n2', 1], ['n1', 0, 'n3', 0], ['n2', 0, 'n3', 1], ['n3', 0, 'y', 0]])],
  'not-nor': ['NOT from one NOR', () => NL([['a', 'SWITCH', 30, 50, 'A'], ['g', 'NOR', 170, 50], ['y', 'LED', 300, 54, 'Y']], [['a', 0, 'g', 0], ['a', 0, 'g', 1], ['g', 0, 'y', 0]])],
  'or-nor': ['OR from two NOR gates', () => NL([['a', 'SWITCH', 30, 40, 'A'], ['b', 'SWITCH', 30, 110, 'B'], ['g1', 'NOR', 150, 66], ['g2', 'NOR', 270, 66], ['y', 'LED', 390, 70, 'Y']],
    [['a', 0, 'g1', 0], ['b', 0, 'g1', 1], ['g1', 0, 'g2', 0], ['g1', 0, 'g2', 1], ['g2', 0, 'y', 0]])],
  'and-nor': ['AND from three NOR gates', () => NL([['a', 'SWITCH', 30, 30, 'A'], ['b', 'SWITCH', 30, 130, 'B'], ['n1', 'NOR', 150, 30], ['n2', 'NOR', 150, 130], ['n3', 'NOR', 290, 80], ['y', 'LED', 420, 84, 'Y']],
    [['a', 0, 'n1', 0], ['a', 0, 'n1', 1], ['b', 0, 'n2', 0], ['b', 0, 'n2', 1], ['n1', 0, 'n3', 0], ['n2', 0, 'n3', 1], ['n3', 0, 'y', 0]])],
  'half-adder': ['Half adder', () => NL([['a', 'SWITCH', 30, 24, 'A'], ['b', 'SWITCH', 30, 134, 'B'], ['x', 'XOR', 200, 30], ['n', 'AND', 200, 120], ['s', 'LED', 330, 34, 'S'], ['c', 'LED', 330, 124, 'C']],
    [['a', 0, 'x', 0], ['b', 0, 'x', 1, [110]], ['a', 0, 'n', 0, [140]], ['b', 0, 'n', 1], ['x', 0, 's', 0], ['n', 0, 'c', 0]])],
  'full-adder': ['Full adder (two half adders + OR)', () => NL([['a', 'SWITCH', 30, 24, 'A'], ['b', 'SWITCH', 30, 84, 'B'], ['ci', 'SWITCH', 30, 154, 'Cin'],
    ['x1', 'XOR', 180, 30], ['a1', 'AND', 180, 210], ['x2', 'XOR', 330, 40], ['a2', 'AND', 330, 140], ['o', 'OR', 450, 180], ['s', 'LED', 540, 44, 'S'], ['co', 'LED', 540, 184, 'Cout']],
    [['a', 0, 'x1', 0], ['b', 0, 'x1', 1, [110]], ['a', 0, 'a1', 0, [140]], ['b', 0, 'a1', 1, [110]], ['x1', 0, 'x2', 0], ['ci', 0, 'x2', 1, [290]], ['x1', 0, 'a2', 0, [270]], ['ci', 0, 'a2', 1],
      ['a1', 0, 'o', 1, [420]], ['a2', 0, 'o', 0, [420]], ['x2', 0, 's', 0], ['o', 0, 'co', 0]])],
  'half-sub': ['Half subtractor', () => NL([['a', 'SWITCH', 30, 20, 'A'], ['b', 'SWITCH', 30, 140, 'B'], ['x', 'XOR', 200, 20], ['na', 'NOT', 110, 80], ['n', 'AND', 280, 140],
    ['d', 'LED', 330, 24, 'D'], ['bo', 'LED', 430, 144, 'Bout']],
    [['a', 0, 'x', 0], ['b', 0, 'x', 1], ['a', 0, 'na', 0], ['na', 0, 'n', 0], ['b', 0, 'n', 1], ['x', 0, 'd', 0], ['n', 0, 'bo', 0]])],
  'full-sub': ['Full subtractor (two half subtractors + OR)', () => NL([
    ['a', 'SWITCH', 30, 24, 'A'], ['b', 'SWITCH', 30, 84, 'B'], ['bi', 'SWITCH', 30, 154, 'Bin'],
    ['x1', 'XOR', 200, 30], ['na', 'NOT', 180, 220], ['b1', 'AND', 290, 200],
    ['nx1', 'NOT', 330, 112, '', 0, { nc: 1 }], ['x2', 'XOR', 390, 40], ['b2', 'AND', 420, 140], ['o', 'OR', 530, 180],
    ['d', 'LED', 620, 44, 'D'], ['bo', 'LED', 620, 184, 'Bout']],
    [['a', 0, 'x1', 0], ['b', 0, 'x1', 1, [110]], ['a', 0, 'na', 0, [140]], ['b', 0, 'b1', 0, [110]], ['na', 0, 'b1', 1, [262]],
      ['x1', 0, 'x2', 0], ['bi', 0, 'x2', 1, [310]], ['x1', 0, 'nx1', 0, [284]], ['nx1', 0, 'b2', 0, [398]], ['bi', 0, 'b2', 1],
      ['b2', 0, 'o', 0, [500]], ['b1', 0, 'o', 1, [500]], ['x2', 0, 'd', 0], ['o', 0, 'bo', 0]])],
  'comparator-1bit': ['1-bit magnitude comparator', () => NL([
    ['a', 'SWITCH', 30, 24, 'A'], ['b', 'SWITCH', 30, 204, 'B'],
    ['na', 'NOT', 170, 150], ['nb', 'NOT', 170, 68, '', 0, { nc: 1 }],
    ['g', 'AND', 300, 30], ['e', 'XNOR', 300, 110], ['l', 'AND', 300, 190],
    ['lg', 'LED', 440, 34, 'A>B'], ['le', 'LED', 440, 114, 'A=B'], ['ll', 'LED', 440, 194, 'A<B']],
    [['a', 0, 'na', 0, [106]], ['b', 0, 'nb', 0, [134]], ['a', 0, 'g', 0], ['nb', 0, 'g', 1, [260]], ['na', 0, 'l', 0, [260]], ['b', 0, 'l', 1],
      ['a', 0, 'e', 0, [106]], ['b', 0, 'e', 1, [134]], ['g', 0, 'lg', 0], ['e', 0, 'le', 0], ['l', 0, 'll', 0]])],
  'sr-latch': ['SR latch from two NOR gates', () => NL([['r', 'SWITCH', 30, 30, 'R'], ['s', 'SWITCH', 30, 170, 'S'], ['n1', 'NOR', 200, 40], ['n2', 'NOR', 200, 150], ['q', 'LED', 340, 44, 'Q'], ['qb', 'LED', 340, 154, "Q'"]],
    [['r', 0, 'n1', 0], ['s', 0, 'n2', 0], ['n2', 0, 'n1', 1], ['n1', 0, 'n2', 1], ['n1', 0, 'q', 0], ['n2', 0, 'qb', 0]])],
  'sr-ff': ['SR flip-flop with preset and clear', () => ffAsync('SRFFA', 'S', 'R')],
  'jk-ff': ['JK flip-flop with preset and clear', () => ffAsync('JKFFA', 'J', 'K')],
  'd-ff': ['D flip-flop with preset and clear', () => ffAsync('DFFA', 'D')],
  't-ff': ['T flip-flop with preset and clear', () => ffAsync('TFFA', 'T', null, 1)],
  'demorgan': ['DeMorgan: (AB)\u2032 equals A\u2032 + B\u2032', () => NL([['a', 'SWITCH', 30, 30, 'A'], ['b', 'SWITCH', 30, 110, 'B'], ['g1', 'NAND', 160, 30], ['y1', 'LED', 290, 34, '(AB)\u2032'],
    ['na', 'NOT', 130, 100], ['nb', 'NOT', 130, 160], ['o', 'OR', 250, 120], ['y2', 'LED', 360, 124, 'A\u2032+B\u2032']],
    [['a', 0, 'g1', 0], ['b', 0, 'g1', 1], ['g1', 0, 'y1', 0], ['a', 0, 'na', 0], ['b', 0, 'nb', 0], ['na', 0, 'o', 0], ['nb', 0, 'o', 1], ['o', 0, 'y2', 0]])],
  'mux-2to1': ['2-to-1 multiplexer', () => NL([['i0', 'SWITCH', 30, 20, 'I0'], ['i1', 'SWITCH', 30, 100, 'I1'], ['s', 'SWITCH', 30, 190, 'S'], ['n', 'NOT', 120, 180],
    ['a1', 'AND', 250, 20], ['a2', 'AND', 250, 100], ['o', 'OR', 380, 60], ['y', 'LED', 480, 64, 'Y']],
    [['s', 0, 'n', 0], ['n', 0, 'a1', 1], ['i0', 0, 'a1', 0], ['i1', 0, 'a2', 0], ['s', 0, 'a2', 1], ['a1', 0, 'o', 0], ['a2', 0, 'o', 1], ['o', 0, 'y', 0]])],
  'decoder-2to4': ['2-to-4 decoder', () => NL([['a', 'SWITCH', 30, 14, 'A'], ['b', 'SWITCH', 30, 174, 'B'], ['na', 'NOT', 120, 60], ['nb', 'NOT', 120, 220],
    ['d0', 'AND', 330, 0], ['d1', 'AND', 330, 70], ['d2', 'AND', 330, 140], ['d3', 'AND', 330, 210],
    ['y0', 'LED', 450, 4, 'Y0'], ['y1', 'LED', 450, 74, 'Y1'], ['y2', 'LED', 450, 144, 'Y2'], ['y3', 'LED', 450, 214, 'Y3']],
    [['a', 0, 'na', 0, [100]], ['b', 0, 'nb', 0, [100]], ['na', 0, 'd0', 0, [214]], ['nb', 0, 'd0', 1, [250]], ['na', 0, 'd1', 0], ['b', 0, 'd1', 1, [282]], ['a', 0, 'd2', 0, [190]], ['nb', 0, 'd2', 1, [250]], ['a', 0, 'd3', 0, [190]], ['b', 0, 'd3', 1, [282]],
      ['d0', 0, 'y0', 0], ['d1', 0, 'y1', 0], ['d2', 0, 'y2', 0], ['d3', 0, 'y3', 0]])],
  'priority-enc-4to2': ['4-to-2 priority encoder (D3 highest)', () => NL([
    ['d0', 'SWITCH', 30, -6, 'D0'], ['d1', 'SWITCH', 30, 64, 'D1'], ['d2', 'SWITCH', 30, 134, 'D2'], ['d3', 'SWITCH', 30, 224, 'D3'],
    ['o1', 'OR', 170, 0], ['n2', 'NOT', 170, 130], ['a1', 'OR', 170, 210],
    ['p', 'AND', 300, 100], ['v', 'OR', 450, 0], ['a0', 'OR', 450, 110],
    ['lv', 'LED', 560, 4, 'V'], ['la1', 'LED', 560, 214, 'A1'], ['la0', 'LED', 560, 114, 'A0']],
    [['d0', 0, 'o1', 0], ['d1', 0, 'o1', 1, [112]], ['d2', 0, 'n2', 0], ['d2', 0, 'a1', 0, [136]], ['d3', 0, 'a1', 1],
      ['n2', 0, 'p', 1, [270]], ['d1', 0, 'p', 0, [270]], ['d3', 0, 'a0', 1, [112, 284, 420]], ['p', 0, 'a0', 0],
      ['o1', 0, 'v', 0, [420]], ['a1', 0, 'v', 1, [390]], ['v', 0, 'lv', 0], ['a1', 0, 'la1', 0], ['a0', 0, 'la0', 0]])]
};
/* the same function Z = BC′ + AC with three kinds of gates (topic 4) */
PRESETS['aoi-bcac'] = ['AND, OR and NOT gates', () => NL([['b', 'SWITCH', 30, 14, 'B'], ['c', 'SWITCH', 30, 94, 'C'], ['a', 'SWITCH', 30, 174, 'A'],
  ['n', 'NOT', 150, 50], ['g1', 'AND', 290, 20], ['g2', 'AND', 290, 150], ['o', 'OR', 430, 85], ['z', 'LED', 550, 89, 'Z']],
[['b', 0, 'g1', 0], ['c', 0, 'n', 0, [110]], ['n', 0, 'g1', 1, [250]], ['c', 0, 'g2', 0, [110]], ['a', 0, 'g2', 1, [200]], ['g1', 0, 'o', 0, [390]], ['g2', 0, 'o', 1, [390]], ['o', 0, 'z', 0]])];
PRESETS['nand-bcac'] = ['Only NAND gates', () => NL([['b', 'SWITCH', 30, 14, 'B'], ['c', 'SWITCH', 30, 94, 'C'], ['a', 'SWITCH', 30, 174, 'A'],
  ['n', 'NAND', 150, 50], ['g1', 'NAND', 290, 20], ['g2', 'NAND', 290, 150], ['o', 'NAND', 430, 85], ['z', 'LED', 550, 89, 'Z']],
[['b', 0, 'g1', 0], ['c', 0, 'n', 0, [110]], ['c', 0, 'n', 1, [110]], ['n', 0, 'g1', 1, [250]], ['c', 0, 'g2', 0, [110]], ['a', 0, 'g2', 1, [200]], ['g1', 0, 'o', 0, [390]], ['g2', 0, 'o', 1, [390]], ['o', 0, 'z', 0]])];
PRESETS['nor-bcac'] = ['Only NOR gates', () => NL([['b', 'SWITCH', 30, 4, 'B'], ['c', 'SWITCH', 30, 84, 'C'], ['a', 'SWITCH', 30, 174, 'A'],
  ['nb', 'NOR', 150, 0], ['nc', 'NOR', 150, 110], ['na', 'NOR', 150, 180], ['g1', 'NOR', 290, 40], ['g2', 'NOR', 290, 140], ['g3', 'NOR', 410, 90], ['g4', 'NOR', 520, 90], ['z', 'LED', 630, 94, 'Z']],
[['b', 0, 'nb', 0, [110]], ['b', 0, 'nb', 1, [110]], ['c', 0, 'nc', 0, [110]], ['c', 0, 'nc', 1, [110]], ['a', 0, 'na', 0, [110]], ['a', 0, 'na', 1, [110]],
  ['nb', 0, 'g1', 0, [250]], ['c', 0, 'g1', 1, [110, 70]], ['nc', 0, 'g2', 0, [250]], ['na', 0, 'g2', 1, [250]], ['g1', 0, 'g3', 0, [376]], ['g2', 0, 'g3', 1, [376]],
  ['g3', 0, 'g4', 0, [490]], ['g3', 0, 'g4', 1, [490]], ['g4', 0, 'z', 0]])];

/* Gray code converters (topic 2): every lamp stands at the end of its own wire */
PRESETS['bin-to-gray-3'] = ['3-bit binary to Gray', () => NL([['b2', 'SWITCH', 30, 10, 'B2', 1], ['b1', 'SWITCH', 30, 98, 'B1'], ['b0', 'SWITCH', 30, 186, 'B0', 1],
  ['x1', 'XOR', 220, 84], ['x0', 'XOR', 220, 172], ['g2', 'LED', 380, 10, 'G2'], ['g1', 'LED', 380, 88, 'G1'], ['g0', 'LED', 380, 176, 'G0']],
[['b2', 0, 'g2', 0], ['b2', 0, 'x1', 0, [150]], ['b1', 0, 'x1', 1], ['b1', 0, 'x0', 0, [150]], ['b0', 0, 'x0', 1], ['x1', 0, 'g1', 0], ['x0', 0, 'g0', 0]])];
PRESETS['gray-to-bin-4'] = ['4-bit Gray to binary', () => NL([['g3', 'SWITCH', 30, 0, 'G3', 1], ['g2', 'SWITCH', 30, 78, 'G2', 1], ['g1', 'SWITCH', 30, 156, 'G1', 1], ['g0', 'SWITCH', 30, 234, 'G0'],
  ['x2', 'XOR', 190, 64], ['x1', 'XOR', 320, 142], ['x0', 'XOR', 450, 220], ['b3', 'LED', 590, 0, 'B3'], ['b2', 'LED', 590, 68, 'B2'], ['b1', 'LED', 590, 146, 'B1'], ['b0', 'LED', 590, 224, 'B0']],
[['g3', 0, 'b3', 0], ['g3', 0, 'x2', 0, [150]], ['g2', 0, 'x2', 1], ['x2', 0, 'b2', 0], ['x2', 0, 'x1', 0, [280]], ['g1', 0, 'x1', 1], ['x1', 0, 'b1', 0], ['x1', 0, 'x0', 0, [410]], ['g0', 0, 'x0', 1], ['x0', 0, 'b0', 0]])];

/* 2-bit comparator (topic 5): every input and its complement runs down its own rail, x = 190, 206 … */
PRESETS['comparator-2bit'] = ['2-bit magnitude comparator', () => {
  const V = ['a1', 'a0', 'b1', 'b0'], R = {}, L = [], W = [];
  V.forEach((v, i) => { const y = 6 + i * 104; R[v] = 196 + i * 32; R['n' + v] = 212 + i * 32;
    L.push([v, 'SWITCH', 30, y, v.toUpperCase()], ['n' + v, 'NOT', 116, y + 34]); W.push([v, 0, 'n' + v, 0, [98]]); });
  const gate = (id, y, ins) => { L.push([id, ins.length === 3 ? 'AND3' : 'AND', 370, y, '', 0, { nc: 1 }]); ins.forEach((s, k) => W.push([s, 0, id, k, [R[s]]])); };
  gate('t1', -8, ['a1', 'nb1']); gate('t2', 46, ['a0', 'nb1', 'nb0']); gate('t3', 98, ['a1', 'a0', 'nb0']);
  L.push(['e1', 'XNOR', 370, 146, '', 0, { nc: 1 }], ['e0', 'XNOR', 370, 205, '', 0, { nc: 1 }]);
  [['a1', 'e1', 0], ['b1', 'e1', 1], ['a0', 'e0', 0], ['b0', 'e0', 1]].forEach(([s, g, k]) => W.push([s, 0, g, k, [R[s]]]));
  gate('s1', 248, ['na1', 'b1']); gate('s2', 300, ['na1', 'na0', 'b0']); gate('s3', 372, ['na0', 'b1', 'b0']);
  L.push(['gt', 'OR3', 520, 46, '', 0, { nc: 1 }], ['eq', 'AND', 520, 176, '', 0, { nc: 1 }], ['lt', 'OR3', 520, 300, '', 0, { nc: 1 }],
    ['lg', 'LED', 630, 50, 'A>B'], ['le', 'LED', 630, 180, 'A=B'], ['ll', 'LED', 630, 304, 'A<B']);
  W.push(['t1', 0, 'gt', 0, [470]], ['t2', 0, 'gt', 1], ['t3', 0, 'gt', 2, [470]], ['e1', 0, 'eq', 0, [470]], ['e0', 0, 'eq', 1, [470]], ['s1', 0, 'lt', 0, [470]], ['s2', 0, 'lt', 1], ['s3', 0, 'lt', 2, [470]],
    ['gt', 0, 'lg', 0], ['eq', 0, 'le', 0], ['lt', 0, 'll', 0]);
  return NL(L, W);
}];
PRESETS['encoder-4to2'] = ['4-to-2 encoder (one input at a time)', () => NL([
  ['d0', 'SWITCH', 30, 10, 'D0'], ['d1', 'SWITCH', 30, 90, 'D1'], ['d2', 'SWITCH', 30, 170, 'D2'], ['d3', 'SWITCH', 30, 250, 'D3'],
  ['o1', 'OR', 230, 200], ['o0', 'OR', 230, 70], ['l1', 'LED', 370, 204, 'A1'], ['l0', 'LED', 370, 74, 'A0']],
  [['d2', 0, 'o1', 0], ['d3', 0, 'o1', 1], ['d1', 0, 'o0', 0], ['d3', 0, 'o0', 1], ['o1', 0, 'l1', 0], ['o0', 0, 'l0', 0]])];
PRESETS['demux-1to2'] = ['1-to-2 demultiplexer', () => NL([['d', 'SWITCH', 30, 24, 'D'], ['s', 'SWITCH', 30, 144, 'S'], ['n', 'NOT', 150, 70],
  ['a0', 'AND', 300, 30], ['a1', 'AND', 300, 130], ['y0', 'LED', 430, 34, 'Y0'], ['y1', 'LED', 430, 134, 'Y1']],
  [['s', 0, 'n', 0, [110]], ['d', 0, 'a0', 0], ['n', 0, 'a0', 1, [264]], ['d', 0, 'a1', 0, [230]], ['s', 0, 'a1', 1], ['a0', 0, 'y0', 0], ['a1', 0, 'y1', 0]])];
PRESETS['sr-latch-nand'] = ['SR latch from two NAND gates (active-low inputs)', () => NL([['s', 'SWITCH', 30, 30, 'S′', 1], ['r', 'SWITCH', 30, 170, 'R′', 1],
  ['n1', 'NAND', 200, 40], ['n2', 'NAND', 200, 150], ['q', 'LED', 340, 44, 'Q'], ['qb', 'LED', 340, 154, 'Q′']],
  [['s', 0, 'n1', 0], ['r', 0, 'n2', 1], ['n2', 0, 'n1', 1], ['n1', 0, 'n2', 0], ['n1', 0, 'q', 0], ['n2', 0, 'qb', 0]])];
PRESETS['d-latch'] = ['Gated D latch', () => NL([['d', 'SWITCH', 30, 10, 'D'], ['e', 'SWITCH', 30, 100, 'EN'], ['nd', 'NOT', 120, 160],
  ['as', 'AND', 230, 10], ['ar', 'AND', 230, 140], ['n1', 'NOR', 380, 130], ['n2', 'NOR', 380, 20], ['q', 'LED', 520, 134, 'Q'], ['qb', 'LED', 520, 24, 'Q′']],
  [['d', 0, 'as', 0], ['e', 0, 'as', 1], ['d', 0, 'nd', 0], ['nd', 0, 'ar', 1], ['e', 0, 'ar', 0], ['ar', 0, 'n1', 0], ['n2', 0, 'n1', 1], ['as', 0, 'n2', 0], ['n1', 0, 'n2', 1], ['n1', 0, 'q', 0], ['n2', 0, 'qb', 0]])];
/* ---------- counters and registers ----------
   One circuit per type of counter. Every wire has its own route, so each bulb sits at the end of the wire that comes
   from its Q output, feedback runs round the outside, and a signal that is used twice branches at a junction dot.
   Wide flip-flop body (80 × 92): D/T at y 22, CLK at 70, Q at 22, Q′ at 70; JK: J 20, CLK 46, K 72, Q 20, Q′ 72.
   From a flip-flop at (x, y): x + 100 is the wire that rises to its bulb, x + 116 the second wire in the gap.
   meta = { bits: bulbs from left to right as the state is written, seq: the states in counting order,
            bad: a state that appears for an instant and is cleared, dec: show the decimal value too,
            plain: no strip of states } */
const BULB = (id, x, yb, label) => [id, 'LEDU', x + 84, yb - 44, label];   // over the rising wire at x + 100, pin at yb
const upTo = (n) => Array.from({ length: n }, (_, i) => i);
const bitsOf = (n, w) => upTo(n).map((v) => v.toString(2).padStart(w, '0'));

/* 3-bit ripple counter, T flip-flops, rising edge: Q′ clocks the next stage, so it counts up */
PRESETS['ripple-3'] = ['3-bit ripple counter (T flip-flops)', () => {
  const X = [170, 330, 490], y = 96;
  return NL([['one', 'SWITCH', 30, 54, 'HIGH', 1, { nt: 1 }], ['k', 'CLOCK', 30, 150, 'CLK'],
    ...X.map((x, i) => ['f' + i, 'TFFW', x, y, 'FF' + i]), ...X.map((x, i) => BULB('l' + i, x, 44, 'Q' + i))],
  [...X.map((x, i) => ['one', 0, 'f' + i, 0, [x - 20]]), ['k', 0, 'f0', 1], ['f0', 1, 'f1', 1], ['f1', 1, 'f2', 1], ...X.map((x, i) => ['f' + i, 0, 'l' + i, 0, [x + 100]])],
  { bits: ['l2', 'l1', 'l0'], seq: bitsOf(8, 3), dec: 1 });
}];

/* the four wirings of a ripple counter: active edge × which output clocks the next stage (JK, J = K = 1) */
function rippleJK(neg, fromQbar) {
  const X = [170, 340, 510], y = 96, up = neg !== fromQbar, t = neg ? 'JKFFN' : 'JKFFW', seq = bitsOf(8, 3), o = fromQbar ? 1 : 0;
  return NL([['one', 'SWITCH', 30, 54, 'HIGH', 1, { nt: 1 }], ['k', 'CLOCK', 30, 126, 'CLK'],
    ...X.map((x, i) => ['f' + i, t, x, y, 'FF' + i]), ...X.map((x, i) => BULB('l' + i, x, 44, 'Q' + i))],
  [...X.flatMap((x, i) => [['one', 0, 'f' + i, 0, [x - 30]], ['one', 0, 'f' + i, 2, [x - 30]]]), ['k', 0, 'f0', 1],
    ['f0', o, 'f1', 1, [X[0] + 116]], ['f1', o, 'f2', 1, [X[1] + 116]], ...X.map((x, i) => ['f' + i, 0, 'l' + i, 0, [x + 100]])],
  { bits: ['l2', 'l1', 'l0'], seq: up ? seq : seq.slice(0, 1).concat(seq.slice(1).reverse()), dec: 1 });
}
PRESETS['ripple-neg-up'] = ['Ripple up: falling edge, clock from Q', () => rippleJK(true, false)];
PRESETS['ripple-neg-down'] = ['Ripple down: falling edge, clock from Q′', () => rippleJK(true, true)];
PRESETS['ripple-pos-up'] = ['Ripple up: rising edge, clock from Q′', () => rippleJK(false, true)];
PRESETS['ripple-pos-down'] = ['Ripple down: rising edge, clock from Q', () => rippleJK(false, false)];

/* ripple up/down: an XOR gives the next stage Q (down) or Q′ (up) as its clock */
PRESETS['ripple-updown'] = ['3-bit ripple up/down counter (XOR)', () => {
  const X = [170, 390, 610], y = 96, L = [], W = [];
  X.forEach((x, i) => { L.push(['f' + i, 'TFFW', x, y, 'FF' + i], BULB('l' + i, x, 44, 'Q' + i)); W.push(['one', 0, 'f' + i, 0, [x - 20]], ['f' + i, 0, 'l' + i, 0, [x + 100]]); });
  [0, 1].forEach((i) => { const x = X[i], g = 'g' + (i + 1); L.push([g, 'XOR', x + 132, y + 50, 'G' + (i + 1)]); W.push(['f' + i, 0, g, 0, [x + 100]], ['u', 0, g, 1, [x + 118]], [g, 0, 'f' + (i + 1), 1, [x + 200]]); });
  return NL([['one', 'SWITCH', 30, 54, 'HIGH', 1, { nt: 1 }], ['k', 'CLOCK', 30, 150, 'CLK'], ['u', 'SWITCH', 30, 210, 'UP', 1], ...L], [['k', 0, 'f0', 1], ...W],
    { bits: ['l2', 'l1', 'l0'], seq: bitsOf(8, 3), dec: 1 });
}];

/* 3-bit synchronous counter: T0 = 1, T1 = Q0, T2 = Q0·Q1 */
PRESETS['sync-3'] = ['3-bit synchronous counter', () => {
  const X = [170, 330, 550], y = 96;
  return NL([['one', 'SWITCH', 30, 102, 'HIGH', 1, { nt: 1 }], ['k', 'CLOCK', 30, 198, 'CLK'],
    ...X.map((x, i) => ['f' + i, 'TFFW', x, y, 'FF' + i]), ['g', 'AND', 460, 88, 'G1'], ...X.map((x, i) => BULB('l' + i, x, 44, 'Q' + i))],
  [['one', 0, 'f0', 0], ...X.map((x, i) => ['k', 0, 'f' + i, 1, [x - 20]]), ['f0', 0, 'f1', 0], ['f0', 0, 'g', 0, [270, 74, 444]], ['f1', 0, 'g', 1], ['g', 0, 'f2', 0, [527]],
    ...X.map((x, i) => ['f' + i, 0, 'l' + i, 0, [x + 100]])],
  { bits: ['l2', 'l1', 'l0'], seq: bitsOf(8, 3), dec: 1 });
}];

/* 4-bit synchronous counter, JK with J = K: G1 = Q0·Q1, G2 = G1·Q2. Down = the same gates on the Q′ outputs */
function sync4(down) {
  const X = [150, 320, 560, 800], y = 96, o = down ? 1 : 0, yq = down ? 168 : 116, gy = down ? 158 : 86, rail = down ? 210 : 72, i0 = down ? 1 : 0, i1 = down ? 0 : 1, seq = bitsOf(16, 4);
  const jk = (src, p, i, pre) => [[src, p, 'f' + i, 0, pre.concat(X[i] - 26)], [src, p, 'f' + i, 2, pre.concat(X[i] - 26)]];
  const g1 = X[1] + 136, g2 = X[2] + 136;
  return NL([['one', 'SWITCH', 30, 100, 'HIGH', 1, { nt: 1 }], ['k', 'CLOCK', 30, 216, 'CLK'], ...X.map((x, i) => ['f' + i, 'JKFFW', x, y, 'FF' + i]),
    ['g1', 'AND', g1, gy, 'G1'], ['g2', 'AND', g2, gy, 'G2'], ...X.map((x, i) => BULB('l' + i, x, 44, 'Q' + i))],
  [...X.map((x, i) => ['k', 0, 'f' + i, 1, [x - 12]]), ...X.map((x, i) => ['f' + i, 0, 'l' + i, 0, [x + 100]]),
    ...jk('one', 0, 0, []), ...jk('f0', o, 1, []), ...jk('g1', 0, 2, []), ...jk('g2', 0, 3, []),
    ['f0', o, 'g1', i0, [X[0] + (down ? 116 : 100), rail, g1 - 16]], ['f1', o, 'g1', i1], ['g1', 0, 'g2', i0, [g1 + 58, rail, g2 - 16]], ['f2', o, 'g2', i1]],
  { bits: ['l3', 'l2', 'l1', 'l0'], seq: down ? seq.slice(0, 1).concat(seq.slice(1).reverse()) : seq, dec: 1 });
}
PRESETS['sync-4'] = ['4-bit synchronous up counter', () => sync4(false)];
PRESETS['sync-4-down'] = ['4-bit synchronous down counter', () => sync4(true)];

/* synchronous decade counter: J1 = Q0·Q3′, J2 = Q0·Q1, J3 = Q0·Q1·Q2 + Q0·Q3 (K = J everywhere) */
PRESETS['sync-decade'] = ['Synchronous decade (BCD) counter', () => {
  const X = [150, 376, 602, 914], y = 116, ga = X[0] + 136, gb = X[1] + 136, gc = X[2] + 154, go = gc + 74;
  const jk = (src, i) => [[src, 0, 'f' + i, 0, [X[i] - 26]], [src, 0, 'f' + i, 2, [X[i] - 26]]];
  return NL([['one', 'SWITCH', 30, 120, 'HIGH', 1, { nt: 1 }], ['k', 'CLOCK', 30, 214, 'CLK'], ...X.map((x, i) => ['f' + i, 'JKFFW', x, y, 'FF' + i]),
    ['ga', 'AND', ga, 126, 'G1'], ['gb', 'AND', gb, 106, 'G2'], ['gc', 'AND', gc, 106, 'G3'], ['gd', 'AND', gc, 52, 'G4'], ['go', 'OR', go, 79, 'G5'],
    ...X.map((x, i) => BULB('l' + i, x, 14, 'Q' + i))],
  [...X.map((x, i) => ['k', 0, 'f' + i, 1, [x - 12]]), ...X.map((x, i) => ['f' + i, 0, 'l' + i, 0, [x + 100]]),
    ...jk('one', 0), ...jk('ga', 1), ...jk('gb', 2), ...jk('go', 3),
    ['f0', 0, 'ga', 0], ['f3', 1, 'ga', 1, [X[3] + 116, 252, ga - 16]],
    ['f0', 0, 'gb', 0, [X[0] + 100, 82, gb - 16]], ['f1', 0, 'gb', 1],
    ['gb', 0, 'gc', 0, [gb + 56, 98, gc - 16]], ['f2', 0, 'gc', 1],
    ['f0', 0, 'gd', 1, [X[0] + 100, 82]], ['f3', 0, 'gd', 0, [X[3] + 100, 36, gc - 14]],
    ['gd', 0, 'go', 0, [go - 14]], ['gc', 0, 'go', 1, [go - 14]]],
  { bits: ['l3', 'l2', 'l1', 'l0'], seq: bitsOf(10, 4), dec: 1 });
}];

/* synchronous up/down: J = K = (lower bits all 1)·UP + (lower bits all 0)·DOWN */
PRESETS['updown-3'] = ['3-bit synchronous up/down counter', () => {
  const X = [196, 492, 788], y = 110;
  const jk = (src, i) => [[src, 0, 'f' + i, 0, [X[i] - 26]], [src, 0, 'f' + i, 2, [X[i] - 26]]];
  const L = [], W = [];
  [0, 1].forEach((i) => {
    const x = X[i], a = 'a' + i, b = 'b' + i, o = 'o' + i, n = i + 1;
    L.push([a, 'AND', x + 136, i ? 70 : 60], [b, 'AND', x + 136, i ? 182 : 192], [o, 'OR', x + 210, 136]);
    if (i) W.push(['a0', 0, a, 0], ['b0', 0, b, 1]); else W.push(['u', 0, a, 0], ['dn', 0, b, 1]);
    W.push(['f' + i, 0, a, 1, [x + 100]], ['f' + i, 1, b, 0, [x + 112]], [a, 0, o, 0, [x + 194]], [b, 0, o, 1, [x + 194]], ...jk(o, n));
  });
  const names = { a0: 'G1', b0: 'G2', o0: 'G3', a1: 'G4', b1: 'G5', o1: 'G6' };
  return NL([['u', 'SWITCH', 30, 54, 'UP', 1], ['one', 'SWITCH', 30, 114, 'HIGH', 1, { nt: 1 }], ['dn', 'NOT', 106, 202], ['k', 'CLOCK', 30, 248, 'CLK'],
    ...X.map((x, i) => ['f' + i, 'JKFFW', x, y, 'FF' + i]), ...L.map((c) => c.concat(names[c[0]])), ...X.map((x, i) => BULB('l' + i, x, 34, 'Q' + i))],
  [...X.map((x, i) => ['k', 0, 'f' + i, 1, [x - 12]]), ...X.map((x, i) => ['f' + i, 0, 'l' + i, 0, [x + 100]]), ...jk('one', 0), ['u', 0, 'dn', 0, [90]], ...W],
  { bits: ['l2', 'l1', 'l0'], seq: bitsOf(8, 3), dec: 1 });
}];

/* ripple MOD-N: falling-edge T flip-flops; a NAND of the bits that are 1 in N clears every flip-flop at N */
function modRipple(n) {
  const w = (n - 1).toString(2).length, X = upTo(w).map((i) => 170 + 170 * i), y = 120, last = w - 1;
  if (n === 1 << w) {   // every state is used: it goes back to 0 by itself, so no gate and no clear
    return NL([['one', 'SWITCH', 30, 56, 'HIGH', 1, { nt: 1 }], ['k', 'CLOCK', 30, 174, 'CLK'], ...X.map((x, i) => ['f' + i, 'TFFN', x, y, 'FF' + i]), ...X.map((x, i) => BULB('l' + i, x, 44, 'Q' + i))],
      [['k', 0, 'f0', 1], ...X.flatMap((x, i) => [['one', 0, 'f' + i, 0, [x - 24]], ['f' + i, 0, 'l' + i, 0, [x + 100]], ...(i < last ? [['f' + i, 0, 'f' + (i + 1), 1, [x + 116]]] : [])])],
      { bits: upTo(w).map((i) => 'l' + (last - i)), seq: bitsOf(n, w), dec: 1 });
  }
  const taps = upTo(w - 1).filter((i) => (n >> i) & 1), three = taps.length === 2, gx = X[last] + 144, gy = three ? 110 : 112;
  const tapY = three ? [90, 104] : [96], L = [['one', 'SWITCH', 30, 56, 'HIGH', 1, { nt: 1 }], ['k', 'CLOCK', 30, 174, 'CLK'], ['g', three ? 'NAND3' : 'NAND', gx, gy, 'G1']], W = [['k', 0, 'f0', 1]];
  X.forEach((x, i) => {
    L.push(['f' + i, 'TFFNC', x, y, 'FF' + i], BULB('l' + i, x, 44, 'Q' + i));
    W.push(['one', 0, 'f' + i, 0, [x - 24]], ['f' + i, 0, 'l' + i, 0, [x + 100]], ['g', 0, 'f' + i, 2, [gx + 68, 240, x + 40]]);
    if (i < last) W.push(['f' + i, 0, 'f' + (i + 1), 1, [x + 116]]);
  });
  taps.forEach((i, k) => W.push(['f' + i, 0, 'g', k, [X[i] + 100, tapY[k], gx - (three && k ? 26 : 14)]]));
  W.push(['f' + last, 0, 'g', taps.length]);
  return NL(L, W, { bits: upTo(w).map((i) => 'l' + (last - i)), seq: bitsOf(n, w), bad: n.toString(2).padStart(w, '0'), dec: 1 });
}
[5, 6, 7, 10, 12, 14, 16].forEach((n) => { PRESETS['mod-' + n] = ['MOD-' + n + ' ripple counter' + (n === 10 ? ' (decade)' : ''), () => modRipple(n)]; });

/* synchronous MOD-6: no clear pulse, the next-state gates return 101 to 000 */
PRESETS['sync-mod6'] = ['Synchronous MOD-6 counter', () => {
  const X = [150, 386, 622], y = 110, ga = X[0] + 136, gb = X[1] + 136;
  return NL([['one', 'SWITCH', 30, 114, 'HIGH', 1, { nt: 1 }], ['k', 'CLOCK', 30, 226, 'CLK'], ...X.map((x, i) => ['f' + i, 'JKFFW', x, y, 'FF' + i]),
    ['ga', 'AND', ga, 100, 'G1'], ['gb', 'AND', gb, 100, 'G2'], ...X.map((x, i) => BULB('l' + i, x, 44, 'Q' + i))],
  [...X.map((x, i) => ['k', 0, 'f' + i, 1, [x - 12]]), ...X.map((x, i) => ['f' + i, 0, 'l' + i, 0, [x + 100]]),
    ['one', 0, 'f0', 0, [124]], ['one', 0, 'f0', 2, [124]],
    ['f0', 0, 'ga', 1], ['f2', 1, 'ga', 0, [X[2] + 116, 64, ga - 14]], ['ga', 0, 'f1', 0, [X[1] - 26]], ['f0', 0, 'f1', 2, [X[0] + 116]],
    ['f0', 0, 'gb', 0, [X[0] + 100, 82, gb - 14]], ['f1', 0, 'gb', 1], ['gb', 0, 'f2', 0, [X[2] - 26]], ['f0', 0, 'f2', 2, [X[0] + 116, 182, X[1] - 26, 220, X[2] - 26]]],
  { bits: ['l2', 'l1', 'l0'], seq: bitsOf(6, 3), dec: 1 });
}];

/* shift-register counters: ring (last Q back to the first D), Johnson (last Q′ back), LFSR (XOR of two bits back).
   The first stage is FF3, as in the tables of this chapter: the state is written Q3 Q2 Q1 Q0, left to right. */
function shiftCounter(kind) {
  const X = [174, 324, 474, 624], y = 96, N = [3, 2, 1, 0], lf = kind === 'lfsr', L = [], W = [['k', 0, 'f3', 1]];
  N.forEach((n, i) => {
    const x = X[i], set = n === 3 && kind !== 'johnson';
    L.push(['f' + n, set ? 'DFFP' : 'DFFC', x, y, 'FF' + n, 0, set ? { q: 1 } : null], BULB('l' + n, x, 44, 'Q' + n));
    W.push(['f' + n, 0, 'l' + n, 0, [x + 100]], ['s', 0, 'f' + n, 2, [x + 40]]);
    if (i) W.push(['k', 0, 'f' + n, 1, [X[0] - 36, 212, x - 20]], ['f' + (n + 1), 0, 'f' + n, 0]);
  });
  if (kind === 'ring') W.push(['f0', 0, 'f3', 0, [X[3] + 100, 72, X[0] - 24]]);
  if (kind === 'johnson') W.push(['f0', 1, 'f3', 0, [X[3] + 116, 72, X[0] - 24]]);
  if (lf) { const gx = X[3] + 140; L.push(['g', 'XOR', gx, 88, 'G1']); W.push(['f0', 0, 'g', 1], ['f1', 0, 'g', 0, [X[2] + 100, 80, gx - 16]], ['g', 0, 'f3', 0, [gx + 66, 62, X[0] - 24]]); }
  let seq = { ring: ['1000', '0100', '0010', '0001'], johnson: ['0000', '1000', '1100', '1110', '1111', '0111', '0011', '0001'] }[kind];
  if (lf) { let s = '1000'; seq = []; do { seq.push(s); s = String(+s[2] ^ +s[3]) + s.slice(0, 3); } while (s !== '1000'); }
  return NL([['k', 'CLOCK', 30, 150, 'CLK'], ['s', 'BUTTON', 30, 222, 'START'], ...L], W, { bits: ['l3', 'l2', 'l1', 'l0'], seq });
}
PRESETS['ring-4'] = ['4-bit ring counter', () => shiftCounter('ring')];
PRESETS['johnson-4'] = ['4-bit Johnson counter', () => shiftCounter('johnson')];
PRESETS['lfsr-4'] = ['4-bit LFSR (15 states)', () => shiftCounter('lfsr')];

/* the design example: 3-bit Gray-code counter, J2 = Q1Q0′, K2 = Q1′Q0′, J1 = Q2′Q0, K1 = Q2Q0, J0 = (Q2 ⊕ Q1)′, K0 = Q2 ⊕ Q1 */
PRESETS['gray-3'] = ['3-bit Gray-code counter (JK)', () => {
  const X = [250, 532, 800], y = 130, g1 = 448, g2 = 716;
  return NL([['k', 'CLOCK', 30, 252, 'CLK'], ...X.map((x, i) => ['f' + i, 'JKFFW', x, y, 'FF' + i]),
    ['x0', 'XNOR', 156, 130, 'G1'], ['x1', 'XOR', 156, 182, 'G2'], ['a0', 'AND', g1, 130, 'G3'], ['a1', 'AND', g1, 182, 'G4'], ['b0', 'AND', g2, 130, 'G5'], ['b1', 'AND', g2, 182, 'G6'],
    ...X.map((x, i) => BULB('l' + i, x, 44, 'Q' + i))],
  [...X.map((x, i) => ['k', 0, 'f' + i, 1, [x - 12]]), ...X.map((x, i) => ['f' + i, 0, 'l' + i, 0, [x + 100]]),
    ['x0', 0, 'f0', 0], ['x1', 0, 'f0', 2], ['a0', 0, 'f1', 0], ['a1', 0, 'f1', 2], ['b0', 0, 'f2', 0], ['b1', 0, 'f2', 2],
    ['f0', 0, 'a0', 1, [g1 - 40]], ['f0', 0, 'a1', 0, [g1 - 40]], ['f2', 0, 'a1', 1, [X[2] + 100, 84, g1 - 60]], ['f2', 1, 'a0', 0, [X[2] + 116, 66, g1 - 18]],
    ['f1', 0, 'b0', 0, [g2 - 34]], ['f0', 1, 'b0', 1, [X[0] + 100, 240, g2 - 18]], ['f0', 1, 'b1', 0, [X[0] + 100, 240, g2 - 18]], ['f1', 1, 'b1', 1, [g2 - 48]],
    ['f2', 0, 'x0', 0, [X[2] + 100, 84, 112]], ['f2', 0, 'x1', 0, [X[2] + 100, 84, 112]], ['f1', 0, 'x0', 1, [X[1] + 100, 102, 134]], ['f1', 0, 'x1', 1, [X[1] + 100, 102, 134]]],
  { bits: ['l2', 'l1', 'l0'], seq: ['000', '001', '011', '010', '110', '111', '101', '100'] });
}];

/* any sequence, 0 → 3 → 5 → 6 → 0. Synchronous: J2 = K2 = Q1, J1 = K1 = 1, J0 = Q2′, K0 = Q2. The stages stand in the
   order FF0, FF1, FF2; the two feedback wires from FF2 go round the outside to FF0 */
PRESETS['seq3560-sync'] = ['Synchronous 0 → 3 → 5 → 6 counter (JK)', () => {
  const X = [190, 440, 650], y = 110;
  return NL([['one', 'SWITCH', 330, 140, 'HIGH', 1, { nt: 1 }], ['k', 'CLOCK', 30, 212, 'CLK'], ...X.map((x, i) => ['f' + i, 'JKFFW', x, y, 'FF' + i]), ...X.map((x, i) => BULB('l' + i, x, 34, 'Q' + i))],
  [...X.map((x, i) => ['k', 0, 'f' + i, 1, [x - 12]]), ...X.map((x, i) => ['f' + i, 0, 'l' + i, 0, [x + 100]]),
    ['one', 0, 'f1', 0, [414]], ['one', 0, 'f1', 2, [414]], ['f1', 0, 'f2', 0, [624]], ['f1', 0, 'f2', 2, [624]],
    ['f2', 1, 'f0', 0, [X[2] + 116, 62, 150]], ['f2', 0, 'f0', 2, [X[2] + 100, 256, 150]]],
  { bits: ['l2', 'l1', 'l0'], seq: ['000', '011', '101', '110'], dec: 1 });
}];
/* asynchronous, falling edge, every J = K = 1: CLK → FF1, Q1 → FF2, Q1′ → FF0. FF1 stands first because it gets the clock */
PRESETS['seq3560-async'] = ['Asynchronous 0 → 3 → 5 → 6 counter (JK)', () => {
  const X = [170, 390, 610], y = 96, N = [1, 2, 0];
  return NL([['one', 'SWITCH', 30, 54, 'HIGH', 1, { nt: 1 }], ['k', 'CLOCK', 30, 126, 'CLK'], ...X.map((x, i) => ['f' + N[i], 'JKFFN', x, y, 'FF' + N[i]]), ...X.map((x, i) => BULB('l' + N[i], x, 44, 'Q' + N[i]))],
  [...X.flatMap((x, i) => [['one', 0, 'f' + N[i], 0, [x - 30]], ['one', 0, 'f' + N[i], 2, [x - 30]]]), ['k', 0, 'f1', 1],
    ['f1', 0, 'f2', 1, [X[0] + 116]], ['f1', 1, 'f0', 1, [X[0] + 116, 216, X[2] - 44]], ...X.map((x, i) => ['f' + N[i], 0, 'l' + N[i], 0, [x + 100]])],
  { bits: ['l2', 'l1', 'l0'], seq: ['000', '011', '101', '110'], dec: 1 });
}];

/* frequency dividers: each D flip-flop with Q′ back to D halves its clock */
function divider(k) {
  const X = upTo(k).map((i) => 170 + 170 * i), y = 96;
  return NL([['k', 'CLOCK', 30, 150, 'CLK'], ...X.map((x, i) => ['f' + i, 'DFFW', x, y, 'FF' + i]), ...X.map((x, i) => BULB('l' + i, x, 44, 'f÷' + (2 << i)))],
    [['k', 0, 'f0', 1], ...X.flatMap((x, i) => [['f' + i, 0, 'l' + i, 0, [x + 100]], ['f' + i, 1, 'f' + i, 0, [x + 100, 208, x - 24]]]), ...X.slice(1).map((x, i) => ['f' + i, 1, 'f' + (i + 1), 1])],
    { bits: X.map((x, i) => 'l' + (k - 1 - i)), seq: bitsOf(1 << k, k), plain: 1 });
}
PRESETS.div2 = ['Divide-by-2 (D flip-flop, Q′ to D)', () => divider(1)];
PRESETS.div4 = ['Divide-by-4 (two D flip-flops)', () => divider(2)];
PRESETS.div8 = ['Divide-by-8 (three D flip-flops)', () => divider(3)];

PRESETS['shift-4'] = ['4-bit shift register (serial in, parallel out)', () => {
  const X = [160, 310, 460, 610], y = 96;
  return NL([['d', 'SWITCH', 30, 102, 'D'], ['k', 'CLOCK', 30, 206, 'CLK'], ...X.map((x, i) => ['f' + i, 'DFFW', x, y, 'FF' + i]), ...X.map((x, i) => BULB('l' + i, x, 44, 'Q' + i))],
    [['d', 0, 'f0', 0], ...X.map((x, i) => ['k', 0, 'f' + i, 1, [x - 20]]), ...[1, 2, 3].map((i) => ['f' + (i - 1), 0, 'f' + i, 0]), ...X.map((x, i) => ['f' + i, 0, 'l' + i, 0, [x + 100]])], { bits: ['l0', 'l1', 'l2', 'l3'], seq: [], plain: 1 });
}];

/* analysis example of topic 8: D_A = Ax + Bx, D_B = A′x, y = (A + B)x′. Feedback runs round the outside */
PRESETS['analysis-ab'] = ['Circuit to analyse (two D flip-flops)', () => NL([
  ['x', 'SWITCH', 30, 150, 'x', 1], ['k', 'CLOCK', 30, 330, 'CLK'],
  ['a1', 'AND', 160, 40], ['a2', 'AND', 160, 104], ['o1', 'OR', 280, 62], ['a3', 'AND', 280, 242],
  ['fa', 'DFFW', 430, 60, 'A'], ['fb', 'DFFW', 430, 240, 'B'],
  ['o2', 'OR', 620, 152], ['n', 'NOT', 620, 390], ['a4', 'AND', 730, 162],
  ['la', 'LED', 840, 66, 'A'], ['lb', 'LED', 840, 246, 'B'], ['y', 'LED', 840, 166, 'y']],
[['x', 0, 'a1', 1, [116]], ['x', 0, 'a2', 1, [116]], ['x', 0, 'a3', 1, [116]], ['x', 0, 'n', 0, [116]],
  ['a1', 0, 'o1', 0, [250]], ['a2', 0, 'o1', 1, [250]], ['o1', 0, 'fa', 0], ['a3', 0, 'fb', 0],
  ['k', 0, 'fa', 1, [404]], ['k', 0, 'fb', 1, [404]],
  ['fa', 0, 'a1', 0, [540, 14, 138]], ['fb', 0, 'a2', 0, [540, 376, 98]], ['fa', 1, 'a3', 0, [556, 206, 256]],
  ['fa', 0, 'o2', 0, [590]], ['fb', 0, 'o2', 1, [590]], ['o2', 0, 'a4', 0], ['n', 0, 'a4', 1, [706]],
  ['fa', 0, 'la', 0], ['fb', 0, 'lb', 0], ['a4', 0, 'y', 0]],
{ bits: ['la', 'lb'], seq: [], plain: 1 })];

/* one slide, several circuits: data-circuit="<group>" shows a row of buttons above the circuit */
const CIRCUIT_SETS = {
  'bcac': [['aoi-bcac', 'AND, OR, NOT'], ['nand-bcac', 'NAND only'], ['nor-bcac', 'NOR only']],
  'gray-conv': [['bin-to-gray-3', 'Binary to Gray'], ['gray-to-bin-4', 'Gray to binary']],
  'ripple-wirings': [['ripple-neg-up', 'Falling + Q'], ['ripple-neg-down', 'Falling + Q′'], ['ripple-pos-up', 'Rising + Q′'], ['ripple-pos-down', 'Rising + Q']],
  'sync-4bit': [['sync-4', 'Up: gates on Q'], ['sync-4-down', 'Down: gates on Q′']],
  'mod-14-16': [['mod-14', 'MOD-14'], ['mod-16', 'MOD-16']],
  'mod-n': [['mod-5', 'MOD-5'], ['mod-7', 'MOD-7'], ['mod-12', 'MOD-12']],
  'dividers': [['div2', '÷ 2'], ['div4', '÷ 4'], ['div8', '÷ 8']]
};
const PRESET_ORDER = ['demorgan', 'not-nand', 'and-nand', 'or-nand', 'not-nor', 'or-nor', 'and-nor', 'half-adder', 'full-adder', 'half-sub', 'full-sub', 'comparator-1bit', 'comparator-2bit', 'bin-to-gray-3', 'gray-to-bin-4', 'aoi-bcac', 'nand-bcac', 'nor-bcac', 'mux-2to1', 'demux-1to2', 'decoder-2to4', 'encoder-4to2', 'priority-enc-4to2', 'sr-latch', 'sr-latch-nand', 'd-latch', 'sr-ff', 'jk-ff', 'd-ff', 't-ff', 'div2', 'div4', 'div8', 'ripple-3', 'ripple-neg-up', 'ripple-neg-down', 'ripple-pos-up', 'ripple-pos-down', 'ripple-updown', 'sync-3', 'sync-4', 'sync-4-down', 'sync-decade', 'updown-3', 'mod-5', 'mod-6', 'mod-7', 'mod-10', 'mod-12', 'mod-14', 'mod-16', 'sync-mod6', 'ring-4', 'johnson-4', 'lfsr-4', 'gray-3', 'seq3560-sync', 'seq3560-async', 'analysis-ab', 'shift-4'];
const presetNetlist = (k) => PRESETS[k][1]();

/* ---------- expression -> netlist ---------- */
function flattenOp(n, t, out = []) { if (n.t === t) { flattenOp(n.a, t, out); flattenOp(n.b, t, out); } else out.push(n); return out; }
function layoutExpr(ast) {
  const vars = sortedVars(ast), comps = [], wires = [], usedY = {};
  let k = 0;
  const add = (type, x, y, label, v) => { const c = { id: 'n' + (++k), type, x, y, label: label || '', v: v || 0, q: 0 }; comps.push(c); return c; };
  const conn = (r, c, pin) => wires.push({ fc: r.c.id, fp: r.pin, tc: c.id, tp: pin });
  const X = (col) => 30 + col * 112;
  const place = (col, y) => { usedY[col] = usedY[col] || []; while (usedY[col].some((u) => Math.abs(u - y) < 54)) y += 54; usedY[col].push(y); return y; };
  const sw = {}, nots = {};
  vars.forEach((v, i) => { const y = 30 + i * 74; usedY[0] = usedY[0] || []; usedY[0].push(y); const c = add('SWITCH', X(0), y, v); sw[v] = { c, pin: 0, col: 0, y: y + 16 }; });
  function build(n) {
    switch (n.t) {
      case 'var': return sw[n.n];
      case 'const': { const y = place(0, 30 + vars.length * 74); const c = add('SWITCH', X(0), y, String(n.v), n.v); return { c, pin: 0, col: 0, y: y + 16 }; }
      case 'not': {
        if (n.a.t === 'var' && nots[n.a.n]) return nots[n.a.n];
        const ch = build(n.a), col = ch.col + 1, y = place(col, ch.y - 20), c = add('NOT', X(col), y);
        conn(ch, c, 0);
        const r = { c, pin: 0, col, y: y + 20 };
        if (n.a.t === 'var') nots[n.a.n] = r;
        return r;
      }
      case 'xor': {
        const a = build(n.a), b = build(n.b), col = Math.max(a.col, b.col) + 1, y = place(col, (a.y + b.y) / 2 - 20), c = add('XOR', X(col), y);
        conn(a, c, 0); conn(b, c, 1); return { c, pin: 0, col, y: y + 20 };
      }
      default: {
        const args = flattenOp(n, n.t).map(build);
        let acc = args[0];
        for (let i = 1; i < args.length; i++) {
          const b = args[i], col = Math.max(acc.col, b.col) + 1, y = place(col, (acc.y + b.y) / 2 - 20), c = add(n.t === 'and' ? 'AND' : 'OR', X(col), y);
          conn(acc, c, 0); conn(b, c, 1); acc = { c, pin: 0, col, y: y + 20 };
        }
        return acc;
      }
    }
  }
  const root = build(ast);
  const col = root.col + 1, y = Math.max(10, root.y - 16), l = add('LED', X(col), y, 'F');
  conn(root, l, 0);
  return { comps, wires };
}

/* ---------- the lab component ---------- */
function createLab(root, opts) {
  opts = Object.assign({ compact: false, locked: false, preset: null, netlist: null, caption: '' }, opts || {});
  const VW = 960, VH = 520;
  let comps = [], wires = [], byId = {}, wIn = {}, sel = null, wiring = null, drag = null, running = false, timer = null, half = 600;
  let hist = [], undo = [], wid = 1, msgTimer = null, meta = null, pulseT = null;

  const svg = sv('svg', { class: 'labcanvas', viewBox: `0 0 ${VW} ${VH}`, tabindex: '0', role: 'application', 'aria-label': 'Circuit canvas. Click switches to toggle them.' });
  const bg = sv('rect', { x: 0, y: 0, width: VW, height: VH, fill: 'transparent' });
  const gW = sv('g'), gC = sv('g'), gR = sv('g');
  svg.append(bg, gW, gC, gR);
  const status = h('div', { class: 'small muted', role: 'status', 'aria-live': 'polite', style: { minHeight: '22px', margin: '6px 0' } });
  const waveBox = h('div', { class: 'scrollx', style: { marginTop: '10px' } });
  const analysis = h('div', { style: { marginTop: '12px' } });
  const el = h('div', { class: 'lab' });

  const say = (m) => { status.textContent = m || ''; clearTimeout(msgTimer); if (m) msgTimer = setTimeout(() => { status.textContent = ''; }, 6000); };
  const uid = (p) => { let i = 1; while (byId[p + i]) i++; return p + i; };
  function reindex() {
    byId = {}; wIn = {};
    comps.forEach((c) => { byId[c.id] = c; });
    wires.forEach((w) => { wIn[w.tc + '|' + w.tp] = w; });
  }
  const iv = (c, i) => { const w = wIn[c.id + '|' + i]; if (!w) return 0; const s = byId[w.fc]; return s ? (s.out[w.fp] ? 1 : 0) : 0; };
  const ivd = (c, i, def) => (wIn[c.id + '|' + i] ? iv(c, i) : def);   // an unconnected PRE′/CLR′ is inactive (1)
  const mkComp = (o) => Object.assign({ v: 0, q: 0, q0: o.q || 0, label: '', prevClk: 0, out: isFF(o.type) ? (o.q ? [1, 0] : [0, 1]) : o.type === 'BUTTON' ? [1] : [0] }, o);

  function settle(initial) {
    for (let it = 0; it < 90; it++) {
      let ch = false;
      for (const c of comps) {
        if (c.type === 'SWITCH' || c.type === 'CLOCK') { const o = c.v ? 1 : 0; if (c.out[0] !== o) { c.out[0] = o; ch = true; } }
        else if (c.type === 'BUTTON') { const o = c.v ? 0 : 1; if (c.out[0] !== o) { c.out[0] = o; ch = true; } }
        else if (isGate(c.type)) { const g3 = GATE3[c.type], o = g3 ? gateEval(g3, [g3 === 'OR' ? iv(c, 0) | iv(c, 1) : iv(c, 0) & iv(c, 1), iv(c, 2)]) : gateEval(c.type, [iv(c, 0), iv(c, 1)]); if (c.out[0] !== o) { c.out[0] = o; ch = true; } }
      }
      const upd = [];
      for (const c of comps) {
        if (!isFF(c.type)) continue;
        const clk = iv(c, CLK_PIN) ^ (isNeg(c.type) ? 1 : 0), bt = ffBase(c.type), ins = pinDefs(c.type).ins;   // clk 0 → 1 is the active edge
        c.bad = 0;
        if (/[ACP]/.test(ffMod(c.type))) {
          const asy = (n) => { const i = ins.findIndex((q) => q.n === n); return i < 0 ? 1 : ivd(c, i, 1); };
          const pre = asy('PRE'), clr = asy('CLR');
          if (!pre || !clr) { c.prevClk = clk; c.hold = 1; if (!pre && !clr) c.bad = 1; else upd.push([c, pre ? 0 : 1]); continue; }
          /* the clear pulse of a MOD-N counter also moves the next stage's clock: that edge falls inside the pulse and is ignored */
          if (c.hold) { c.hold = 0; c.prevClk = clk; continue; }
        }
        if (initial) { c.prevClk = clk; continue; }
        if (clk && !c.prevClk) {
          let nq = c.q;
          if (bt === 'DFF') nq = iv(c, 0);
          else if (bt === 'TFF') nq = iv(c, 0) ? c.q ^ 1 : c.q;
          else if (bt === 'SRFF') { const S = iv(c, 0), Rr = iv(c, 2); if (S && Rr) { nq = Math.random() < 0.5 ? 0 : 1; say('S = R = 1 at the clock edge is not allowed: the next state is unpredictable.'); } else nq = S ? 1 : Rr ? 0 : c.q; }
          else { const j = iv(c, 0), k = iv(c, 2); nq = j && k ? c.q ^ 1 : j ? 1 : k ? 0 : c.q; }
          upd.push([c, nq]);
        }
        c.prevClk = clk;
      }
      for (const [c, nq] of upd) if (c.q !== nq) { c.q = nq; ch = true; }
      for (const c of comps) if (isFF(c.type)) {
        const o0 = c.bad ? 1 : c.q, o1 = c.bad ? 1 : c.q ^ 1;
        if (c.out[0] !== o0 || c.out[1] !== o1) { c.out[0] = o0; c.out[1] = o1; ch = true; }
      }
      if (!ch) break;
    }
  }

  /* ----- history / waveform ----- */
  const TRACE_ORDER = { CLOCK: 0, SWITCH: 1, LED: 2, LEDU: 2, PROBE: 3 };
  function sample() {
    const s = {};
    comps.forEach((c) => { if (c.type in TRACE_ORDER && !c.nt) s[c.id] = (isLED(c.type) || c.type === 'PROBE') ? iv(c, 0) : c.out[0]; });
    hist.push(s); if (hist.length > 40) hist.shift();
    drawWave();
  }
  function drawWave() {
    clear(waveBox);
    const tr = comps.filter((c) => c.type in TRACE_ORDER && !c.nt).sort((a, b) => TRACE_ORDER[a.type] - TRACE_ORDER[b.type] || a.y - b.y || a.x - b.x);
    if (!tr.length || !hist.length || (opts.compact && !opts.wave && !comps.some((c) => c.type === 'CLOCK'))) { waveBox.style.display = 'none'; return; }
    waveBox.style.display = '';
    waveBox.append(waveSvg(tr.map((c) => ({ name: c.label || c.type, data: hist.map((s) => s[c.id]) })), meta ? { n: 40, step: 16, rowH: 24, labelW: 54 } : { n: 24, step: opts.compact ? 22 : 28, labelW: 50 }));
  }

  /* ----- topology ----- */
  function snapshot() { undo.push(JSON.stringify(serialize())); if (undo.length > 30) undo.shift(); }
  function serialize() {
    return { comps: comps.map((c) => Object.assign({ id: c.id, type: c.type, x: c.x, y: c.y, label: c.label, v: c.v, q: c.q }, c.nt ? { nt: 1 } : {}, c.nc ? { nc: 1 } : {})), wires: wires.map((w) => Object.assign({ fc: w.fc, fp: w.fp, tc: w.tc, tp: w.tp }, w.via ? { via: w.via } : {})) };
  }
  function load(nl, keepUndo) {
    if (!keepUndo) snapshot();
    meta = nl.meta || null; clearTimeout(pulseT); pulseT = null;
    comps = nl.comps.map((c) => mkComp(Object.assign({ id: c.id, type: c.type, x: c.x, y: c.y, label: c.label || '', v: c.v ? 1 : 0, q: c.q ? 1 : 0 }, c.nt ? { nt: 1 } : {}, c.nc ? { nc: 1 } : {})));
    wires = nl.wires.map((w) => ({ id: 'w' + (wid++), fc: w.fc, fp: w.fp, tc: w.tc, tp: w.tp, via: w.via }));
    reindex(); sel = null; wiring = null; hist = [];
    settle(true); sample(); draw();
    if (opts.compact) fit();
  }
  function fit() {
    if (!comps.length) return;
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
    comps.forEach((c) => { const d = pinDefs(c.type), wide = isWide(c.type) || c.type === 'LEDU'; x0 = Math.min(x0, c.x); y0 = Math.min(y0, c.y - (wide ? 0 : 14)); x1 = Math.max(x1, c.x + d.w + (c.type === 'LEDU' ? 8 * c.label.length + 4 : 0)); y1 = Math.max(y1, c.y + d.h + (wide ? 0 : isGate(c.type) && c.label ? 4 : 20)); });
    wires.forEach((w) => { if (w.via) routeOf(w).forEach(([x, y]) => { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }); });
    const pad = 24; x0 -= pad; y0 -= pad; x1 += pad; y1 += pad;
    const w = Math.max(x1 - x0, 300), hh = Math.max(y1 - y0, 140);
    svg.setAttribute('viewBox', `${x0} ${y0} ${w} ${hh}`);
    bg.setAttribute('x', x0); bg.setAttribute('y', y0); bg.setAttribute('width', w); bg.setAttribute('height', hh);
    svg.style.maxHeight = `min(calc(${hh} * var(--u)), ${meta ? 35 : 50}vh)`;
    svg.classList.toggle('lab-wide', w > 560);   // on a phone it scrolls sideways instead of shrinking
  }
  function labelFor(type) {
    const used = new Set(comps.map((c) => c.label));
    if (type === 'SWITCH') { for (const L of 'ABCDEFGHIJKLMNOPQRSTUVWXYZ') if (!used.has(L)) return L; return 'S' + comps.length; }
    if (type === 'LED') { for (const L of ['Y', 'Z', 'X', 'W', 'V', 'U']) if (!used.has(L)) return L; return 'L' + comps.length; }
    if (type === 'CLOCK') return used.has('CLK') ? 'CLK' + (comps.length) : 'CLK';
    if (type === 'BUTTON') return used.has('CLR′') ? 'PRE′' : 'CLR′';
    if (type === 'PROBE') { let i = 1; while (used.has('P' + i)) i++; return 'P' + i; }
    return '';
  }
  function addComp(type, x, y) {
    snapshot();
    if (x === undefined) {
      outer: for (let r = 0; r < 7; r++) for (let cI = 0; cI < 9; cI++) {
        const px = 40 + cI * 100, py = 30 + r * 72;
        if (!comps.some((c) => Math.abs(c.x - px) < 90 && Math.abs(c.y - py) < 62)) { x = px; y = py; break outer; }
      }
      if (x === undefined) { x = 40; y = 30; }
    }
    const c = mkComp({ id: uid('c'), type, x, y, label: labelFor(type) });
    comps.push(c); reindex(); settle(true); sel = { kind: 'comp', id: c.id }; sample(); draw();
  }
  function removeWire(w) { wires = wires.filter((x) => x !== w); reindex(); }
  function connect(fc, fp, tc, tp) {
    snapshot();
    const old = wIn[tc + '|' + tp]; if (old) wires = wires.filter((x) => x !== old);
    wires.push({ id: 'w' + (wid++), fc, fp, tc, tp }); reindex(); settle(true); sample(); draw();
  }
  function deleteSel() {
    if (!sel) { say('Select a component or wire first.'); return; }
    snapshot();
    if (sel.kind === 'comp') { comps = comps.filter((c) => c.id !== sel.id); wires = wires.filter((w) => w.fc !== sel.id && w.tc !== sel.id); }
    else wires = wires.filter((w) => w.id !== sel.id);
    sel = null; reindex(); settle(true); sample(); draw();
  }
  function undoOp() {
    if (!undo.length) { say('Nothing to undo.'); return; }
    const nl = JSON.parse(undo.pop()); load(nl, true);
  }

  /* ----- runtime ----- */
  function userChange() { settle(false); sample(); draw(); }
  /* push button: its output drops to 0 while pressed (a short pulse), then returns to 1 */
  function pressBtn(c) { if (c.v) return; c.v = 1; userChange(); setTimeout(() => { c.v = 0; userChange(); }, 450); }
  function tick() {
    const cl = comps.filter((c) => c.type === 'CLOCK'); if (!cl.length) return;
    cl.forEach((c) => { c.v ^= 1; }); userChange();
  }
  function setRun(on) {
    running = on; clearInterval(timer);
    if (on) timer = setInterval(tick, half);
    if (runBtn) { runBtn.textContent = on ? 'Pause clock' : 'Run clock'; runBtn.classList.toggle('on', on); }
  }
  App.onCleanup(() => { clearInterval(timer); clearTimeout(msgTimer); clearTimeout(pulseT); });
  /* counters: one press of Step clock = one whole clock pulse (up, then down again) = one count */
  function pulse() {
    if (pulseT) { clearTimeout(pulseT); pulseT = null; tick(); }
    if (comps.some((c) => c.type === 'CLOCK' && c.v)) tick();
    tick(); pulseT = setTimeout(() => { pulseT = null; tick(); }, 260);
  }
  /* counters: the states in counting order, the present one in the red box; the value beside the buttons */
  const strip = h('div', { class: 'cstrip', role: 'img' }), readout = h('span', { class: 'cread' });
  let stripFor = null;
  const stateNow = () => meta.bits.map((id) => iv(byId[id], 0)).join('');
  function drawStrip() {
    strip.style.display = readout.style.display = meta && !meta.plain ? '' : 'none';
    if (!meta || meta.plain) return;
    if (stripFor !== meta) {
      stripFor = meta; clear(strip);
      meta.seq.forEach((q) => strip.append(h('span', { class: 'cs', 'data-s': q }, q)));
      strip.append(h('span', { class: 'cs-back', title: 'and round again' }, '↺'));
      if (meta.bad) strip.append(h('span', { class: 'cs cs-bad' }, meta.bad + ' → CLR′'));
      strip.setAttribute('aria-label', 'States in order: ' + meta.seq.join(', '));
    }
    const s = stateNow();
    strip.querySelectorAll('.cs').forEach((e) => e.classList.toggle('now', e.getAttribute('data-s') === s));
    const name = meta.bits.map((id) => byId[id].label).join('');
    readout.textContent = name + ' = ' + s + (meta.dec ? ' = ' + parseInt(s, 2) : '');
  }
  function resetStates() {
    clearTimeout(pulseT); pulseT = null;
    comps.forEach((c) => { if (isFF(c.type)) { c.q = c.q0 || 0; } if (c.type === 'CLOCK' || c.type === 'BUTTON') c.v = 0; });
    settle(true); hist = []; sample(); draw();
  }

  /* ----- drawing ----- */
  const outPos = (c, i) => { const d = pinDefs(c.type); return [c.x + d.outs[i].x, c.y + d.outs[i].y]; };
  const inPos = (c, i) => { const d = pinDefs(c.type); return [c.x + d.ins[i].x, c.y + d.ins[i].y]; };
  const bez = (x1, y1, x2, y2) => { const dx = Math.max(34, Math.abs(x2 - x1) / 2); return `M${x1},${y1} C${x1 + dx},${y1} ${x2 - dx},${y2} ${x2},${y2}`; };
  /* Orthogonal (right-angle) wire routing, as an ordered list of points, plus a small deterministic
     per-wire jitter on the elbow's x so that unrelated wires sharing a default midpoint don't run
     exactly on top of each other. */
  function elbowPoints(x1, y1, x2, y2, seed, excludeIds) {
    if (Math.abs(y1 - y2) < 0.5) return [[x1, y1], [x2, y2]];
    const span = x2 - x1, jitter = ((seed % 7) - 3) * 14;
    let midX = x1 + span / 2 + jitter;
    if (span >= 0 && span < 40) midX = x1 + span / 2;   // no room for a clear elbow: bend halfway, never past the target pin
    else if (span >= 0) midX = Math.min(Math.max(midX, x1 + 20), x2 - 20 < x1 + 20 ? x1 + 20 : x2 - 20);
    else midX = Math.max(Math.min(midX, x1 - 20), x2 + 20 > x1 - 20 ? x1 - 20 : x2 + 20);
    if (excludeIds) midX = clearOfBodies(midX, x1, y1, x2, y2, excludeIds);
    return [[x1, y1], [midX, y1], [midX, y2], [x2, y2]];
  }
  /* A fan-out wire (one source feeding several targets further along, e.g. a shared CLK or a
     constant tied HIGH) can have its elbow's vertical jog, or one of its horizontal runs, land
     right on top of a component that just happens to sit between the source and that particular
     target, even though the wire has nothing to do with it. A component blocks the *trailing*
     horizontal run (midX to x2, at height y2) only if it sits to the right of midX, so that run
     must start after the rightmost such blocker; symmetrically a component blocking the leading
     run (x1 to midX, at height y1) forces the bend to happen before the leftmost such blocker. */
  function clearOfBodies(midX, x1, y1, x2, y2, excludeIds) {
    let rightBound = -Infinity, leftBound = Infinity;
    for (const c of comps) {
      if (excludeIds.has(c.id)) continue;
      const d = pinDefs(c.type);
      const cx0 = c.x - 6, cx1 = c.x + d.w + 6, cy0 = c.y - 6, cy1 = c.y + d.h + 6;
      if (cx1 <= Math.min(x1, x2) || cx0 >= Math.max(x1, x2)) continue; // not between the pins at all
      if (y2 > cy0 && y2 < cy1) rightBound = Math.max(rightBound, cx1 + 1);
      if (y1 > cy0 && y1 < cy1) leftBound = Math.min(leftBound, cx0 - 1);
    }
    /* A blocker that sits at both pins' heights at once can demand midX go both right AND left
       of it, which no single bend can satisfy - route around it on the target side, since that
       keeps the wire's own endpoint approach clean (the more visually important of the two). */
    if (rightBound > -Infinity && leftBound < Infinity && rightBound > leftBound) leftBound = Infinity;
    /* Bend as close to the target as the blocker allows, not just past the blocker's edge: a
       trailing run that starts right after the blocker still shares the blocker's own row with
       whatever short stub wire reaches the *previous* pin at that same height (e.g. a flip-flop's
       own Q-to-LED wire), so the two visually fuse into one line. Ending the run close to the
       target instead keeps it clear of that unrelated stub. */
    if (rightBound > -Infinity) midX = Math.max(rightBound, x2 - 20);
    if (leftBound < Infinity) midX = Math.min(midX, leftBound);
    return midX;
  }
  /* a wire with its own route (NL's via): the corners are x, y, x, y … */
  function routeOf(w) {
    const [x1, y1] = outPos(byId[w.fc], w.fp), [x2, y2] = inPos(byId[w.tc], w.tp), p = [[x1, y1]];
    let x = x1, y = y1;
    w.via.forEach((v, i) => { if (i % 2) y = v; else x = v; p.push([x, y]); });
    if (w.via.length % 2) p.push([x, y2]); else p.push([x2, y]);
    p.push([x2, y2]);
    return p.filter((q, i) => !i || Math.abs(q[0] - p[i - 1][0]) > 0.5 || Math.abs(q[1] - p[i - 1][1]) > 0.5);
  }
  /* a flip-flop's own output back to its own input: round the outside, under the body */
  function selfLoop(c, x1, y1, x2, y2) {
    const yb = c.y + pinDefs(c.type).h + 18;
    return [[x1, y1], [x1 + 16, y1], [x1 + 16, yb], [x2 - 16, yb], [x2 - 16, y2], [x2, y2]];
  }
  /* Junction dots: a point where wires of ONE source leave in three or more directions. Lines of different sources
     that cross get a hop instead (below), so a dot always means "connected". */
  function junctions(routed) {
    const nets = {}, out = [];
    routed.forEach((r) => { const k = r.w.fc + '|' + r.w.fp; (nets[k] = nets[k] || []).push(r); });
    Object.values(nets).forEach((rs) => {
      if (rs.length < 2) return;
      const segs = rs.flatMap((r) => r.segs), seen = new Set();
      rs.forEach((r) => (r.pts || []).forEach(([px, py]) => {
        const k = Math.round(px) + ',' + Math.round(py); if (seen.has(k)) return; seen.add(k);
        const dir = new Set();
        segs.forEach(([[ax, ay], [bx, by]]) => {
          if (Math.abs(ay - by) < 0.5 && Math.abs(ay - py) < 0.5) { if (Math.min(ax, bx) < px - 1 && Math.max(ax, bx) > px - 1) dir.add('l'); if (Math.max(ax, bx) > px + 1 && Math.min(ax, bx) < px + 1) dir.add('r'); }
          if (Math.abs(ax - bx) < 0.5 && Math.abs(ax - px) < 0.5) { if (Math.min(ay, by) < py - 1 && Math.max(ay, by) > py - 1) dir.add('u'); if (Math.max(ay, by) > py + 1 && Math.min(ay, by) < py + 1) dir.add('d'); }
        });
        if (dir.size > 2) out.push({ x: px, y: py, on: rs[0].on });
      }));
    });
    return out;
  }
  /* Find every place a horizontal segment of one wire crosses a vertical segment of a DIFFERENT
     wire (well inside both, so shared corners/junctions at a pin don't count), and record it
     against the horizontal wire's segment so a small bump can be drawn there. */
  function findBumps(routed) {
    const bumps = {};
    for (let i = 0; i < routed.length; i++) {
      const A = routed[i];
      for (let j = 0; j < routed.length; j++) {
        if (i === j) continue;
        const B = routed[j];
        if (A.w.fc === B.w.fc && A.w.fp === B.w.fp) continue;   // the same signal: that is a junction, not a crossing
        A.segs.forEach((sa, ai) => {
          if (Math.abs(sa[0][1] - sa[1][1]) >= 0.5) return; // A's segment must be horizontal
          const hy = sa[0][1], hx0 = Math.min(sa[0][0], sa[1][0]), hx1 = Math.max(sa[0][0], sa[1][0]);
          B.segs.forEach((sb) => {
            if (Math.abs(sb[0][0] - sb[1][0]) >= 0.5) return; // B's segment must be vertical
            const vx = sb[0][0], vy0 = Math.min(sb[0][1], sb[1][1]), vy1 = Math.max(sb[0][1], sb[1][1]);
            if (vx > hx0 + 6 && vx < hx1 - 6 && hy > vy0 + 6 && hy < vy1 - 6) {
              (bumps[A.id] = bumps[A.id] || {}); (bumps[A.id][ai] = bumps[A.id][ai] || []); if (!bumps[A.id][ai].some((q) => Math.abs(q - vx) < 1)) bumps[A.id][ai].push(vx);
            }
          });
        });
      }
    }
    return bumps;
  }
  function pathWithBumps(points, bumpsByIdx) {
    let d = `M${points[0][0]},${points[0][1]}`;
    for (let i = 0; i < points.length - 1; i++) {
      const [x1, y1] = points[i], [x2, y2] = points[i + 1];
      const horiz = Math.abs(y1 - y2) < 0.5, xs = (bumpsByIdx && bumpsByIdx[i]) || [];
      if (horiz && xs.length) {
        const dir = x2 >= x1 ? 1 : -1;
        xs.slice().sort((a, b) => dir * (a - b)).forEach((bx) => { d += ` L${bx - dir * 7},${y1} Q${bx},${y1 - 9} ${bx + dir * 7},${y1}`; });
        d += ` L${x2},${y2}`;
      } else d += ` L${x2},${y2}`;
    }
    return d;
  }
  function drawComp(c) {
    const d = pinDefs(c.type), g = sv('g', { class: 'comp', 'data-id': c.id, transform: `translate(${c.x},${c.y})` });
    const T = (x, y, txt, cls, anchor) => sv('text', { class: cls || 'lt', x, y, 'text-anchor': anchor || 'middle' }, txt);
    if (isGate(c.type)) {
      g.append(sv('rect', { x: -4, y: -4, width: d.w + 8, height: 48, fill: 'transparent' }));
      if (GATE3[c.type]) g.append(...gateBody(GATE3[c.type])); else gateBody(c.type).forEach((e) => g.append(e));
      /* a named gate (G1, G2 …) carries its name inside; the others their type below */
      if (c.label) g.append(T(/X/.test(c.type) ? 26 : /OR/.test(c.type) ? 22 : 19, 25, c.label, 'lt gn')); else if (!c.nc) g.append(T(d.w / 2, 58, GATE_LABEL[GATE3[c.type] || c.type]));
    } else if (c.type === 'BUTTON') {
      g.append(sv('rect', { class: 'cbody', width: 48, height: 32, rx: 5 }));
      g.append(sv('circle', { cx: 22, cy: 16, r: 10, fill: c.v ? 'var(--lo)' : 'var(--hi)', stroke: 'var(--ink)', 'stroke-width': c.v ? 3 : 1.5 }));
      g.append(T(24, -7, c.label, 'lt big'));
    } else if (c.type === 'SWITCH' || c.type === 'CLOCK') {
      g.append(sv('rect', { class: 'cbody', width: 48, height: 32, rx: 5 }));
      if (c.type === 'SWITCH') g.append(sv('circle', { class: 'knob', cx: c.v ? 34 : 14, cy: 16, r: 9, fill: c.v ? 'var(--hi)' : 'var(--lo)' }));
      else {
        g.append(sv('polyline', { class: 'gsym-line', points: '6,23 6,9 16,9 16,23 26,23 26,9 36,9', style: { stroke: c.v ? 'var(--hi)' : 'var(--ink-3)' } }));
        g.append(sv('circle', { class: 'knob', cx: 40, cy: 16, r: 4.5, fill: c.v ? 'var(--hi)' : 'var(--lo)' }));
      }
      g.append(T(24, -7, c.label, 'lt big'));
    } else if (c.type === 'LED') {
      const on = iv(c, 0);
      g.append(sv('line', { class: 'gsym-line', x1: 0, y1: 16, x2: 14, y2: 16 }));
      if (on) g.append(sv('circle', { cx: 26, cy: 16, r: 17, fill: 'none', stroke: 'var(--led)', 'stroke-width': 4, opacity: 0.3 }));
      g.append(sv('circle', { class: 'ledc', cx: 26, cy: 16, r: 12, fill: on ? 'var(--led)' : 'var(--led-off)' }));
      g.append(T(26, 44, c.label, 'lt big'));
    } else if (c.type === 'LEDU') {
      const on = iv(c, 0);
      g.append(sv('line', { class: 'w' + (on ? ' hi' : ''), x1: 16, y1: 44, x2: 16, y2: 27 }));
      if (on) g.append(sv('circle', { cx: 16, cy: 14, r: 17, fill: 'none', stroke: 'var(--led)', 'stroke-width': 4, opacity: 0.3 }));
      g.append(sv('circle', { class: 'ledc', cx: 16, cy: 14, r: 12, fill: on ? 'var(--led)' : 'var(--led-off)' }));
      g.append(T(36, 19, c.label, 'lt big', 'start'));
    } else if (c.type === 'PROBE') {
      g.append(sv('rect', { class: 'cbody', width: 44, height: 28, rx: 4 }));
      g.append(T(26, 19, String(iv(c, 0)), 'lt big m'));
      g.append(T(22, -6, c.label));
    } else if (isWide(c.type)) {
      const two = d.ins[2] && (d.ins[2].n === 'K' || d.ins[2].n === 'R'), ck = d.ins[CLK_PIN].y;
      g.append(sv('rect', { class: 'cbody', width: d.w, height: d.h, rx: 5 }));
      d.ins.forEach((p) => {
        if (p.n === 'PRE' || p.n === 'CLR') {
          g.append(sv('circle', { cx: p.x, cy: d.h + 5, r: 4.5, fill: 'var(--sheet)', stroke: 'var(--ink)', 'stroke-width': 1.8 }), T(p.x + 9, d.h + 15, p.n + '′', 'lt', 'start'));
        } else if (p.n === 'CLK') {
          if (p.x < 0) g.append(sv('circle', { cx: -4.5, cy: p.y, r: 4.5, fill: 'var(--sheet)', stroke: 'var(--ink)', 'stroke-width': 1.8 }));
          g.append(sv('path', { d: `M0,${p.y - 7} L10,${p.y} L0,${p.y + 7}`, fill: 'none', stroke: 'var(--ink)', 'stroke-width': 1.8 }), T(13, p.y + 5, 'CLK', 'lt', 'start'));
        } else g.append(T(7, p.y + 5, p.n, 'lt big', 'start'));
      });
      d.outs.forEach((p) => g.append(T(d.w - 7, p.y + 5, p.n === "Q'" ? 'Q′' : p.n, 'lt big', 'end')));
      g.append(T(d.w / 2, d.ins[0].y + 5, c.label, 'lt'));
      g.append(two ? T(d.w - 7, ck + 5, 'Q=' + c.q, 'lt m', 'end') : T(d.w / 2, 51, 'Q=' + c.q, 'lt m'));
    } else {
      g.append(sv('rect', { class: 'cbody', width: d.w, height: d.h, rx: 5 }));
      d.ins.forEach((p) => {
        if (p.n === 'PRE' || p.n === 'CLR') {
          const top = p.n === 'PRE', by = top ? -4 : d.h + 4;
          g.append(sv('circle', { cx: p.x, cy: by, r: 4, fill: 'var(--bg, #fff)', stroke: 'var(--ink)', 'stroke-width': 1.6 }));
          g.append(T(p.x, top ? 14 : d.h - 6, p.n, 'lt'));
          return;
        }
        g.append(T(7, p.y + 4, p.n === 'CLK' ? '' : p.n, 'lt big', 'start'));
        if (p.n === 'CLK') g.append(sv('path', { d: `M0,${p.y - 7} L9,${p.y} L0,${p.y + 7}`, fill: 'none', stroke: 'var(--ink)', 'stroke-width': 1.8 }));
        if (p.n === 'CLK' && d.w > 64) g.append(T(13, p.y + 4, 'CLK', 'lt', 'start'));   // in the narrow body it would run into Q′
      });
      d.outs.forEach((p) => g.append(T(d.w - 7, p.y + 4, p.n, 'lt big', 'end')));
      g.append(T(hasAsync(c.type) ? d.w - 8 : 32, d.h / 2 + 4, c.bad ? 'Q=Q′' : 'Q=' + c.q, 'lt m', hasAsync(c.type) ? 'end' : 'middle'));
      if (hasAsync(c.type)) g.append(T(d.w + 6, -8, FF_NAME[ffBase(c.type)], 'lt', 'start'));
      else g.append(T(32, -7, FF_NAME[c.type]));
    }
    if (c.type !== 'LEDU') d.ins.forEach((p, i) => g.append(sv('circle', { class: 'pin' + (iv(c, i) ? ' hi' : ''), cx: p.x, cy: p.y, r: 2.5 })));
    d.outs.forEach((p, i) => g.append(sv('circle', { class: 'pin' + (c.out[i] ? ' hi' : ''), cx: p.x, cy: p.y, r: 2.5 })));
    if (!opts.locked) {
      d.ins.forEach((p, i) => g.append(sv('circle', { class: 'pinhit', cx: p.x, cy: p.y, r: 11, 'data-pin': '1', 'data-c': c.id, 'data-k': 'in', 'data-p': i })));
      d.outs.forEach((p, i) => g.append(sv('circle', { class: 'pinhit', cx: p.x, cy: p.y, r: 11, 'data-pin': '1', 'data-c': c.id, 'data-k': 'out', 'data-p': i })));
    }
    if (sel && sel.kind === 'comp' && sel.id === c.id) g.append(sv('rect', { class: 'csel', x: -8, y: -12, width: d.w + 16, height: d.h + 22, rx: 6 }));
    return g;
  }
  function draw() {
    clear(gW); clear(gC); clear(gR);
    const routed = wires.map((w) => {
      const a = byId[w.fc], b = byId[w.tc]; if (!a || !b) return null;
      const [x1, y1] = outPos(a, w.fp), [x2, y2] = inPos(b, w.tp);
      /* A wire whose target pin sits to the LEFT of its source pin is a feedback loop (a
         cross-coupled latch, a flip-flop's own Q' back to its D, ...). The orthogonal elbow
         router assumes left-to-right flow and, for these, threads its elbow straight back
         through the gate body it just left. Route those as a diagonal curve that bulges
         outward from each pin instead, so it swings clear of both gate bodies. */
      const loop = !w.via && a === b, backward = !w.via && !loop && x1 > x2;
      const pts = w.via ? routeOf(w) : loop ? selfLoop(a, x1, y1, x2, y2) : backward ? null : elbowPoints(x1, y1, x2, y2, +w.id.slice(1), new Set([a.id, b.id]));
      const segs = pts ? (() => { const s = []; for (let i = 0; i < pts.length - 1; i++) s.push([pts[i], pts[i + 1]]); return s; })() : [];
      return { id: w.id, w, on: a.out[w.fp], pts, segs, backward, bezD: backward ? bez(x1, y1, x2, y2) : null };
    }).filter(Boolean);
    const bumps = findBumps(routed);
    routed.forEach(({ id, w, on, pts, backward, bezD }) => {
      const d = backward ? bezD : pathWithBumps(pts, bumps[id]);
      gW.append(sv('path', { class: 'w' + (on ? ' hi' : '') + (sel && sel.kind === 'wire' && sel.id === w.id ? ' sel' : ''), d }));
      if (!opts.locked) gW.append(sv('path', { class: 'whit', d, 'data-wire': w.id }));
    });
    junctions(routed).forEach((j) => gW.append(sv('circle', { class: 'jn' + (j.on ? ' hi' : ''), cx: j.x, cy: j.y, r: 4 })));
    comps.forEach((c) => gC.append(drawComp(c)));
    drawStrip();
    if (wiring) {
      const a = byId[wiring.c]; if (a) { const [x1, y1] = outPos(a, wiring.p); gR.append(sv('path', { class: 'w rub', d: pathWithBumps(elbowPoints(x1, y1, wiring.x, wiring.y, 0)) })); }
    }
  }

  /* ----- pointer handling ----- */
  function toSvg(e) {
    try { const p = svg.createSVGPoint(); p.x = e.clientX; p.y = e.clientY; const m = svg.getScreenCTM(); if (m) return p.matrixTransform(m.inverse()); } catch (err) { /* fall through */ }
    return { x: e.clientX, y: e.clientY };
  }
  function pinAt(pt) {
    let best = null, bd = 16 * 16;
    comps.forEach((c) => pinDefs(c.type).ins.forEach((p, i) => { const dd = (c.x + p.x - pt.x) ** 2 + (c.y + p.y - pt.y) ** 2; if (dd < bd) { bd = dd; best = { c: c.id, p: i }; } }));
    return best;
  }
  svg.addEventListener('pointerdown', (e) => {
    const pt = toSvg(e), t = e.target;
    const closest = (s) => (t.closest ? t.closest(s) : null);
    if (opts.locked) {
      const ce = closest('.comp'); if (!ce) return;
      const c = byId[ce.getAttribute('data-id')];
      if (c && c.type === 'BUTTON') { pressBtn(c); return; }
      if (c && c.type === 'SWITCH') { c.v ^= 1; userChange(); } else if (c && c.type === 'CLOCK' && !running) { c.v ^= 1; userChange(); }
      return;
    }
    try { svg.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
    const pe = closest('[data-pin]');
    if (pe) {
      const cid = pe.getAttribute('data-c'), kind = pe.getAttribute('data-k'), pi = +pe.getAttribute('data-p');
      if (kind === 'out') { wiring = { c: cid, p: pi, x: pt.x, y: pt.y }; sel = null; draw(); return; }
      if (wiring) { connect(wiring.c, wiring.p, cid, pi); wiring = null; draw(); return; }
      const w = wIn[cid + '|' + pi];
      if (w) { snapshot(); removeWire(w); wiring = { c: w.fc, p: w.fp, x: pt.x, y: pt.y }; draw(); }
      return;
    }
    const ce = closest('.comp');
    if (ce) {
      const c = byId[ce.getAttribute('data-id')];
      if (wiring) { wiring = null; }
      sel = { kind: 'comp', id: c.id };
      drag = { id: c.id, dx: pt.x - c.x, dy: pt.y - c.y, moved: false, x0: pt.x, y0: pt.y, snap: false };
      draw(); return;
    }
    const we = closest('[data-wire]');
    if (we) { sel = { kind: 'wire', id: we.getAttribute('data-wire') }; wiring = null; draw(); return; }
    wiring = null; sel = null; draw();
  });
  svg.addEventListener('pointermove', (e) => {
    if (opts.locked) return;
    const pt = toSvg(e);
    if (wiring) { wiring.x = pt.x; wiring.y = pt.y; draw(); }
    if (drag) {
      const c = byId[drag.id]; if (!c) return;
      if (!drag.moved && Math.hypot(pt.x - drag.x0, pt.y - drag.y0) < 4) return;
      if (!drag.snap) { snapshot(); drag.snap = true; }
      drag.moved = true;
      wires.forEach((w) => { if (w.fc === c.id || w.tc === c.id) delete w.via; });   // a moved part gets routed again
      c.x = Math.max(0, Math.min(VW - 40, Math.round((pt.x - drag.dx) / 10) * 10));
      c.y = Math.max(0, Math.min(VH - 40, Math.round((pt.y - drag.dy) / 10) * 10));
      draw();
    }
  });
  svg.addEventListener('pointerup', (e) => {
    if (opts.locked) return;
    const pt = toSvg(e);
    if (wiring) {
      const p = pinAt(pt);
      if (p && (Math.hypot(pt.x - wiring.x, pt.y - wiring.y) > 6 || true)) {
        const src = byId[wiring.c], start = src ? outPos(src, wiring.p) : [0, 0];
        if (Math.hypot(pt.x - start[0], pt.y - start[1]) > 16) { connect(wiring.c, wiring.p, p.c, p.p); wiring = null; draw(); }
      }
    }
    if (drag) {
      const c = byId[drag.id];
      if (c && !drag.moved) {
        if (c.type === 'SWITCH') { c.v ^= 1; userChange(); }
        else if (c.type === 'BUTTON') pressBtn(c);
        else if (c.type === 'CLOCK') { if (running) say('Pause the clock to toggle it by hand.'); else { c.v ^= 1; userChange(); } }
      }
      drag = null;
    }
  });
  svg.addEventListener('keydown', (e) => {
    if (opts.locked) return;
    if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); deleteSel(); }
    else if (e.key === 'Escape') { wiring = null; sel = null; draw(); }
  });

  /* ----- analysis (truth table + expressions) ----- */
  function truthTable() {
    const sw = comps.filter((c) => c.type === 'SWITCH').sort((a, b) => (a.label > b.label ? 1 : -1));
    const outs = comps.filter((c) => isLED(c.type) || c.type === 'PROBE').sort((a, b) => a.y - b.y || a.x - b.x);
    if (!sw.length || !outs.length) return { err: 'Add at least one switch and one LED (or probe) to read a truth table.' };
    if (comps.some((c) => isFF(c.type) || c.type === 'CLOCK')) return { err: 'This circuit has clocked parts, so a truth table does not describe it. Use the timing diagram instead.' };
    if (sw.length > 6) return { err: 'A truth table needs six switches or fewer.' };
    const saved = sw.map((c) => c.v), n = sw.length, rows = [];
    for (let m = 0; m < (1 << n); m++) {
      sw.forEach((c, i) => { c.v = (m >> (n - 1 - i)) & 1; }); settle(false);
      rows.push({ ins: sw.map((c) => c.v), outs: outs.map((o) => iv(o, 0)) });
    }
    sw.forEach((c, i) => { c.v = saved[i]; }); settle(false);
    return { sw, outs, rows };
  }
  function showTruth() {
    clear(analysis);
    const t = truthTable();
    if (t.err) { analysis.append(h('p', { class: 'muted' }, t.err)); return; }
    analysis.append(h('div', { class: 'scrollx' }, tableEl([...t.sw.map((c) => c.label), ...t.outs.map((c) => c.label)], t.rows.map((r) => [...r.ins, ...r.outs]))));
    const okL = t.sw.every((c) => /^[A-Z]$/.test(c.label)) && new Set(t.sw.map((c) => c.label)).size === t.sw.length;
    if (okL) {
      const vars = t.sw.map((c) => c.label);
      t.outs.forEach((o, oi) => {
        const m = minimize(vars, t.rows.map((r) => r.outs[oi]));
        analysis.append(h('p', { class: 'out', style: { marginTop: '8px' } }, `${o.label} = `, h('b', null, m.sop.expr), '   ', h('span', { class: 'muted' }, sigma(m.ones))));
      });
    }
  }
  function buildExpr(str) {
    try {
      const ast = parseExpr(str);
      if (sortedVars(ast).length > 7) throw new Error('Use seven variables or fewer.');
      snapshot(); load(layoutExpr(ast), true);
      say('Built "' + astStr(ast) + '". Toggle the switches to test it.');
      return true;
    } catch (err) { say(err.message); return false; }
  }

  /* ----- toolbar ----- */
  let runBtn = null;
  const hasClock = () => comps.some((c) => c.type === 'CLOCK');
  if (!opts.compact) {
    const pal = h('div', { class: 'palette', role: 'toolbar', 'aria-label': 'Add components' });
    PAL.forEach(([name, items]) => pal.append(h('div', { class: 'pg' }, h('span', { class: 'pgl' }, name), items.map(([t, l]) => h('button', { type: 'button', class: 'btn sm', onclick: () => addComp(t) }, l)))));
    runBtn = h('button', { type: 'button', class: 'btn sm', onclick: () => { if (!hasClock()) { say('Add a clock first.'); return; } setRun(!running); } }, 'Run clock');
    const speed = h('input', { type: 'range', min: 150, max: 1400, value: 1550 - half, 'aria-label': 'Clock speed', oninput: (e) => { half = 1550 - (+e.target.value); if (running) setRun(true); } });
    const exSel = h('select', { 'aria-label': 'Example circuits' }, h('option', { value: '' }, 'Example circuits'), PRESET_ORDER.map((k) => h('option', { value: k }, PRESETS[k][0])));
    const io = h('textarea', { rows: 4, style: { width: '100%', display: 'none', marginTop: '8px' }, 'aria-label': 'Circuit JSON', spellcheck: 'false' });
    const exprIn = h('input', { type: 'text', placeholder: "AB + A'C", 'aria-label': 'Boolean expression', size: 22, onkeydown: (e) => { if (e.key === 'Enter') buildExpr(exprIn.value); } });
    const acts = h('div', { class: 'row tight', style: { marginBottom: '8px' } },
      runBtn,
      h('button', { type: 'button', class: 'btn sm', onclick: () => { if (!hasClock()) say('Add a clock first.'); else { if (running) setRun(false); tick(); } } }, 'Step clock'),
      h('label', { class: 'small muted' }, 'Speed ', speed),
      h('button', { type: 'button', class: 'btn sm', onclick: undoOp }, 'Undo'),
      h('button', { type: 'button', class: 'btn sm', onclick: deleteSel }, 'Delete selected'),
      h('button', { type: 'button', class: 'btn sm', onclick: () => { setRun(false); resetStates(); say('Flip-flops and clocks reset to 0.'); } }, 'Reset states'),
      h('button', { type: 'button', class: 'btn sm', onclick: () => { setRun(false); load({ comps: [], wires: [] }); say('Canvas cleared. Undo brings it back.'); } }, 'Clear'));
    const acts2 = h('div', { class: 'row tight', style: { marginBottom: '8px' } },
      exSel, h('button', { type: 'button', class: 'btn sm', onclick: () => { if (exSel.value) { setRun(false); load(presetNetlist(exSel.value)); say('Loaded: ' + PRESETS[exSel.value][0]); } } }, 'Load example'),
      h('span', { style: { width: '10px' } }),
      h('button', { type: 'button', class: 'btn sm', onclick: () => { say(lsSet('dld-lab-save', JSON.stringify(serialize())) ? 'Circuit saved in this browser.' : 'Saving is unavailable here. Use Export instead.'); } }, 'Save'),
      h('button', { type: 'button', class: 'btn sm', onclick: () => { const s = lsGet('dld-lab-save'); if (!s) { say('No saved circuit yet.'); return; } try { load(JSON.parse(s)); say('Saved circuit loaded.'); } catch (err) { say('The saved circuit could not be read.'); } } }, 'Load saved'),
      h('button', { type: 'button', class: 'btn sm', onclick: () => { io.style.display = 'block'; io.value = JSON.stringify(serialize()); io.select && io.select(); say('Circuit JSON is in the box below. Copy it to keep it.'); } }, 'Export'),
      h('button', { type: 'button', class: 'btn sm', onclick: () => { io.style.display = 'block'; try { const nl = JSON.parse(io.value); if (!nl.comps || !nl.wires) throw new Error('x'); load(nl); say('Imported.'); } catch (err) { say('Paste circuit JSON in the box, then press Import again.'); } } }, 'Import'));
    const acts3 = h('div', { class: 'row tight', style: { marginBottom: '10px' } },
      h('div', { class: 'row tight' }, exprField('Boolean expression to circuit', exprIn), h('button', { type: 'button', class: 'btn sm pri', onclick: () => buildExpr(exprIn.value) }, 'Build circuit')),
      h('span', { style: { width: '10px' } }),
      h('label', { class: 'fld' }, 'Circuit to truth table', h('button', { type: 'button', class: 'btn sm pri', onclick: showTruth }, 'Show truth table and expression')));
    el.append(pal, acts, acts2, acts3, h('div', { class: 'scrollx' }, svg), status, h('p', { class: 'small muted', style: { margin: '2px 0 8px' } }, 'Drag a component to move it. Drag from an output pin (right side) to an input pin (left side) to draw a wire. Click a switch to toggle it. Select a wire or component and press Delete to remove it.'), waveBox, analysis, io);
  } else {
    runBtn = h('button', { type: 'button', class: 'btn sm', onclick: () => setRun(!running) }, 'Run clock');
    const bar = h('div', { class: 'row tight lab-ctl', style: { marginBottom: '8px' } });
    let tabOpen = false;
    const tblBtn = h('button', { type: 'button', class: 'btn sm', onclick: () => { tabOpen = !tabOpen; if (tabOpen) showTruth(); else clear(analysis); tblBtn.textContent = tabOpen ? 'Hide truth table' : 'Show truth table'; } }, 'Show truth table');
    const barKids = [runBtn,
      h('button', { type: 'button', class: 'btn sm', onclick: () => { if (running) setRun(false); if (meta) pulse(); else tick(); } }, 'Step clock'),
      h('button', { type: 'button', class: 'btn sm', onclick: () => { setRun(false); resetStates(); } }, 'Reset'), readout];
    if (LEGACY) barKids.push(h('button', { type: 'button', class: 'btn sm', onclick: () => { App.pendingLab = { netlist: serialize() }; App.go('#/logic-lab'); } }, 'Open in Logic Lab'));
    if (!LEGACY && !opts.noTable) barKids.push(tblBtn);
    bar.append(...barKids);
    const hasClk = () => hasClock();
    if (opts.set) {
      const pick = h('div', { class: 'row tight lab-set', role: 'group', 'aria-label': 'Choose the circuit' });
      opts.set.forEach(([k, name], i) => pick.append(h('button', { type: 'button', class: 'btn sm' + (i ? '' : ' on'), 'aria-pressed': String(!i), onclick: (e) => {
        setRun(false); Array.from(pick.children).forEach((b) => { const on = b === e.currentTarget; b.classList.toggle('on', on); b.setAttribute('aria-pressed', String(on)); });
        load(presetNetlist(k), true);
      } }, name)));
      bar.prepend(pick);
    }
    el.append(bar, strip, h('div', { class: 'labscroll' }, svg), waveBox, status, analysis);
    const upd = () => { const seqC = comps.some((c) => isFF(c.type) || c.type === 'CLOCK'); runBtn.style.display = hasClk() ? '' : 'none'; bar.children[1].style.display = hasClk() ? '' : 'none'; bar.children[2].style.display = hasClk() ? '' : 'none'; tblBtn.style.display = seqC ? 'none' : ''; if (tabOpen) showTruth(); };
    const _load = load; load = (nl, k) => { _load(nl, k); el.classList.toggle('lab-count', !!meta); upd(); };
  }
  root.append(el);
  if (opts.netlist) load(opts.netlist, true);
  else if (opts.preset) load(presetNetlist(opts.preset), true);
  else { settle(true); sample(); draw(); }
  return { el, load, serialize, buildExpr, setRun, get comps() { return comps; }, get wires() { return wires; }, settle, truthTable, addComp, connect, tick, resetStates, state: () => (meta ? stateNow() : ''), get meta() { return meta; }, routes: () => wires.map((w) => Object.assign({}, w, { pts: w.via ? routeOf(w) : null })) };
}
