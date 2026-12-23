// A real code editor: text field, highlighting, caret, line numbers and a layer of sand grains
import { mulberry32, ease } from '../shared/utils.js';

export const el = (parent, kind, className = '', text = '', props = {}) => {
  const e = document.createElement(kind);
  if (className) e.className = className;
  if (text) e.textContent = text;
  for (const k in props) e.setAttribute(k, props[k]);
  parent?.append(e);
  return e;
};
const RULE = /(\/\/.*)|(`(?:\\.|[^`\\])*`|"(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*')|\b(const|let|var|function|return|for|of|in|if|else|while|new|class|import|from|export|true|false|null|await|async)\b|\b(\d+(?:\.\d+)?)\b|([A-Za-z_$][\w$]*)(?=\s*\()/g;
const CLASS_NAME = [, 'comment', 'line', 'keys', 'amount', 'fun'];

export function buildEditor({ parent, M }) {
  const code = el(parent, 'div', 'code'),
    current = el(code, 'div', 'current'),
    num = el(code, 'div', 'num', '', { 'aria-hidden': 'true' }),
    pre = el(code, 'pre', '', '', { 'aria-hidden': 'true' }),
    T = el(code, 'textarea', '', '', { 'aria-label': M.codeAria, spellcheck: 'false', autocapitalize: 'off', autocomplete: 'off', autocorrect: 'off', wrap: 'off' }),
    caret = el(code, 'div', 'caret'),
    dustCanvas = el(code, 'canvas', '', '', { 'aria-hidden': 'true' });
  T.value = M.code;
  T.setSelectionRange(T.value.length, T.value.length);
  let ch = 8, lh = 24, left = 40, font = 0, W = 1, H = 1, old = '', c2 = dustCanvas.getContext('2d'), dense = 1, letter = [], line = 0, column = 0, awakeAt = 0;
  const resize = () => {
    const s = getComputedStyle(code), k = document.createElement('canvas').getContext('2d');
    k.font = `${s.fontSize} ${s.fontFamily}`;
    ch = k.measureText('0'.repeat(40)).width / 40;
    lh = parseFloat(s.lineHeight);
    left = parseFloat(getComputedStyle(T).paddingLeft);
    W = code.clientWidth;
    H = code.clientHeight;
    dense = Math.min(2, devicePixelRatio);
    dustCanvas.width = Math.round(W * dense);
    dustCanvas.height = Math.round(H * dense);
    drawCode(true);
  };
  function drawCode(force) {
    const v = T.value;
    if (v !== old || force) {
      old = v;
      pre.replaceChildren();
      let i = 0;
      for (const m of v.matchAll(RULE)) {
        if (m.index > i) pre.append(v.slice(i, m.index));
        const n = m.slice(1).findIndex((x) => x !== undefined) + 1;
        el(pre, 'span', 't-' + CLASS_NAME[n], m[0]);
        i = m.index + m[0].length;
      }
      pre.append(v.slice(i) + '\n');
      const q = v.split('\n');
      num.textContent = q.map((_, n) => n + 1).join('\n');
      letter = [];
      q.forEach((s, y) => [...s].forEach((h, x) => {
        if (h !== ' ') letter.push([x, y]);
      }));
    }
    moveCaret();
  }
  const place = () => {
    const p = T.selectionDirection === 'backward' ? T.selectionStart : T.selectionEnd, o = T.value.slice(0, p);
    line = o.split('\n').length - 1;
    column = p - o.lastIndexOf('\n') - 1;
  };
  function moveCaret() {
    place();
    const y = line * lh - T.scrollTop, x = column * ch - T.scrollLeft;
    caret.style.transform = `translate(${x}px,${y}px)`;
    current.style.transform = `translateY(${y}px)`;
    caret.hidden = x < -1;
    pre.style.transform = `translate(${-T.scrollLeft}px,${-T.scrollTop}px)`;
    num.style.transform = `translateY(${-T.scrollTop}px)`;
    awakeAt = performance.now();
  }
  const show = () => {
    place();
    const y = line * lh + 12;
    if (y + lh > T.scrollTop + H) T.scrollTop = y + lh * 1.6 - H;
    else if (y < T.scrollTop) T.scrollTop = y - 12;
    const x = column * ch;
    if (x < T.scrollLeft) T.scrollLeft = x;
    else if (x + left + 20 > T.scrollLeft + W) T.scrollLeft = x + left + 20 - W;
    moveCaret();
  };
  T.addEventListener('input', () => drawCode());
  T.addEventListener('scroll', moveCaret);
  document.addEventListener('selectionchange', () => {
    if (document.activeElement === T) moveCaret();
  });
  for (const n of ['select', 'keyup', 'pointerup']) T.addEventListener(n, () => moveCaret());
  const lineOl = () => {
    place();
    const v = T.value, p = T.selectionEnd, a = v.lastIndexOf('\n', p - 1) + 1, b = v.indexOf('\n', p);
    return { p, a, b: b < 0 ? v.length : b };
  };
  // grains of sand: they pour out between the letters. Everything is a function of t
  const r = mulberry32(23), D = Array.from({ length: 190 }, () => [r(), r(), r(), r(), r()]);
  let start = true;
  const particles = (t, P) => {
    const k = P.white, w = P.w > .02 && P.w < .98 ? Math.sin(Math.PI * P.w) : 0;
    if (k < .01 && w < .01) {
      if (!start) {
        c2.clearRect(0, 0, dustCanvas.width, dustCanvas.height);
        start = true;
      }
      return;
    }
    start = false;
    c2.setTransform(dense, 0, 0, dense, 0, 0);
    c2.clearRect(0, 0, W, H);
    if (!letter.length) return;
    for (const [a, b, c, d, e] of D) {
      if (k > .01) {
        const u = (a + t * (.16 + .1 * b)) % 1,
          h = letter[Math.floor(c * letter.length)],
          x = left + (h[0] + d) * ch - T.scrollLeft + Math.sin(u * 7 + e * 9) * 5 * u,
          y = 12 + (h[1] + .86) * lh - T.scrollTop + u * u * (H * .9),
          s = 1 + e * 1.5;
        if (x > W || y > H) continue;
        c2.globalAlpha = k * ease(0, .06, u) * (1 - ease(.7, 1, u)) * .85;
        c2.fillStyle = P.snow > .5 ? '#eaf5ff' : e > .5 ? '#ffc65c' : '#e0912c';
        c2.fillRect(x, y, s, s);
      }
      if (w > .01 && a < .34) {
        const u = (b + t * (.12 + .1 * c)) % 1,
          x = W * (.04 + .92 * d) + Math.sin(t * 2 + e * 20) * 4,
          y = H * (1.05 - 1.1 * u),
          s = 1.5 + e * 4;
        c2.globalAlpha = w * .5 * ease(0, .1, u) * (1 - ease(.85, 1, u));
        c2.strokeStyle = '#8ff2f0';
        c2.lineWidth = 1.2;
        c2.beginPath();
        c2.arc(x, y, s, 0, 6.29);
        c2.stroke();
      }
    }
    c2.globalAlpha = 1;
  };
  return {
    T, code, resize, moveCaret, show, drawCode, get line() { return line + 1; }, get column() { return column + 1; },
    put(x) {
      const a = T.selectionStart, b = T.selectionEnd;
      T.setRangeText(x, a, b, 'end');
      drawCode();
      show();
    },
    erase() {
      let a = T.selectionStart;
      const b = T.selectionEnd;
      if (a === b) {
        if (!a) return;
        a--;
      }
      T.setRangeText('', a, b, 'end');
      drawCode();
      show();
    },
    move(dx, dy) {
      let p = T.selectionEnd;
      const v = T.value;
      if (dx) p = Math.max(0, Math.min(v.length, p + dx));
      else {
        place();
        const q = v.split('\n'), y = Math.max(0, Math.min(q.length - 1, line + dy));
        p = q.slice(0, y).reduce((a, s) => a + s.length + 1, 0) + Math.min(column, q[y].length);
      }
      T.setSelectionRange(p, p);
      show();
    },
    edge(end) {
      const { a, b } = lineOl(), p = end ? b : a;
      T.setSelectionRange(p, p);
      show();
    },
    font(d) {
      font = Math.max(-2, Math.min(6, font + d));
      code.style.fontSize = font ? `calc(var(--fontBase) + ${font}px)` : '';
      for (const e of [caret, current]) e.style.height = `calc((var(--fontBase) + ${font}px) * var(--lineHeight))`;
      resize();
      show();
    },
    number() {
      const y = code.classList.toggle('noNumbers');
      resize();
      return !y;
    },
    comment() {
      const { p, a, b } = lineOl(), s = T.value.slice(a, b), m = s.match(/^(\s*)\/\/ ?/);
      if (m) T.setRangeText(m[1] + s.slice(m[0].length), a, b);
      else T.setRangeText(s.replace(/^(\s*)/, '$1// '), a, b);
      const f = T.value.indexOf('\n', a), o = f < 0 ? T.value.length : f, q = Math.max(a, Math.min(o, p + (o - b)));
      T.setSelectionRange(q, q);
      drawCode();
      show();
    },
    duplicate() {
      const { p, a, b } = lineOl(), s = T.value.slice(a, b);
      T.setRangeText('\n' + s, b, b);
      const q = p + s.length + 1;
      T.setSelectionRange(q, q);
      drawCode();
      show();
    },
    restore() {
      T.value = M.code;
      T.setSelectionRange(T.value.length, T.value.length);
      drawCode();
      show();
    },
    update(t, P, active, live) {
      particles(t, P);
      const h = live ? (performance.now() - awakeAt) / 1000 : t;
      caret.style.opacity = active ? (h % 1.06 < .58 ? 1 : 0) : .35;
    },
  };
}
