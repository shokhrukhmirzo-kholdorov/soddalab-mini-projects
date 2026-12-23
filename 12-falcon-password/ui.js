// The interface is real HTML: the sign-in ticket and the account. Its layout comes from film time, its text from the visitor.
import TEXT from './text.js';
import { tashkentCity, FLIGHT } from './flights.js';
import * as F from './film.js';

const el = (n) => document.getElementById(n),
  V = F.T,
  LOGIN = 'soddalab';
const count = (n) => String(n).replace(/\B(?=(\d{3})+$)/g, '\u00a0');
// the DOM is written only when something changes
const memory = new WeakMap();
function changed(e, k, v) {
  let m = memory.get(e);
  if (!m) memory.set(e, (m = {}));
  if (m[k] === v) return false;
  m[k] = v;
  return true;
}
const text = (e, v) => {
  if (changed(e, 'text', v)) e.textContent = v;
};
const style = (e, k, v) => {
  if (changed(e, k, v)) e.style[k] = v;
};
const atr = (e, k, v) => {
  if (changed(e, k, v)) {
    if (v === null) e.removeAttribute(k);
    else e.setAttribute(k, v);
  }
};

// the cards are drawn once, invisibly, behind the loading screen: otherwise the frame stalls for up to 200 ms when they first appear
function warmup() {
  const H = document.documentElement;
  for (const n of ['welcome', 'ticket', 'account']) el(n).inert = true;
  H.classList.add('warmup');
  const wait = () => (window.__ready || window.__error ? H.classList.remove('warmup') : requestAnimationFrame(wait));
  requestAnimationFrame(wait);
}

export function buildUi({ lang, B, live, calm }) {
  const T = TEXT[lang],
    H = document.documentElement,
    L = el('f-login'),
    P = el('f-password'),
    K = el('f-entry'),
    X = el('error'),
    ML = el('m-login'),
    MP = el('m-password');
  const xl = ML.querySelector('.ghost'),
    xp = MP.querySelector('.ghost'),
    izSvg = document.querySelector('.trail'),
    R = {};
  const S = { flight: 0, chosen: false, tremble: 0, latest: 'byMouse', focus: null, departed: null, departedT: 0, remaining: false, focusOn: false };
  document.title = T.title;
  if (live) warmup();
  for (const e of document.querySelectorAll('[data-m]')) e.textContent = T[e.dataset.m];
  for (const e of document.querySelectorAll('[data-r]')) R[e.dataset.r] = e;
  el('choice').setAttribute('aria-label', T.select);

  // ---------- flight card ----------
  const btn = FLIGHT.map((r, i) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.setAttribute('role', 'radio');
    b.textContent = r[lang];
    b.addEventListener('click', () => select(i));
    el('choice').append(b);
    return b;
  });
  let shown = -1;
  function card(i) {
    if (shown === i) return;
    shown = i;
    const r = FLIGHT[i];
    const q = {
      code0: tashkentCity.code,
      city0: tashkentCity[lang],
      code1: r.code,
      city1: r[lang],
      flying: r.flying,
      landing: r.landing,
      flight: r.flight,
      exit: r.exit,
      place: r.place,
      duration: `${Math.floor(r.minute / 60)} ${T.clock} ${String(r.minute % 60).padStart(2, '0')} ${T.minute}`,
    };
    for (const k in q) R[k].textContent = q[k];
    btn.forEach((b, j) => {
      b.setAttribute('aria-checked', j === i);
      b.tabIndex = j === i ? 0 : -1;
    });
    el('sh0').textContent = tashkentCity[lang];
    el('sh1').textContent = r[lang];
  }

  // ---------- actions of the visitor ----------
  function select(i) {
    B.touch();
    S.flight = i;
    S.chosen = true;
  }
  const error = (m, place) => {
    X.textContent = m;
    S.tremble = 1;
    ML.classList.toggle('bad', place === L);
    MP.classList.toggle('bad', place === P);
    for (const e of [L, P]) e.setAttribute('aria-invalid', e === place);
    place.focus({ preventScroll: true });
  };
  const clean = () => {
    X.textContent = '';
    ML.classList.remove('bad');
    MP.classList.remove('bad');
    L.removeAttribute('aria-invalid');
    P.removeAttribute('aria-invalid');
  };
  const resetForm = () => {
    L.value = P.value = '';
    clean();
    S.chosen = false;
    S.flight = 0;
    S.departed = null;
    if (document.activeElement === L || document.activeElement === P) document.activeElement.blur();
  };
  const opening = () => {
    B.touch();
    if (B.v > 35.9) return void (S.waitOpen = true); // pressed at the end of a loop: it opens as soon as the egg is ready
    if (B.v > V.opening + 0.3) return;
    resetForm();
    B.resume('opening');
    S.focusOn = true;
  }; // takes the focus once the ticket has come in
  const flap = () => {
    B.touch();
    if (B.v > 19 && B.v < V.wing + 0.2) B.resume('wing');
  };
  function send(e) {
    e.preventDefault();
    B.touch();
    if (B.v > V.signIn + 0.05) return;
    if (!L.value.trim()) return error(T.xLogin, L);
    if (!P.value) return error(T.xPassword, P);
    clean();
    B.resume('letter');
    B.resume('password');
    B.resume('signIn');
    S.departed = null;
    document.activeElement?.blur();
  }
  if (live) {
    el('opening').addEventListener('click', opening);
    el('flap').addEventListener('click', flap);
    el('ticket').addEventListener('submit', send);
    L.addEventListener('focus', () => {
      B.touch();
      S.focus = 'login';
    });
    P.addEventListener('focus', () => {
      B.touch();
      S.focus = 'password';
      B.resume('letter');
      B.resume('password');
    });
    P.addEventListener('blur', () => {
      S.focus = null;
      S.departed = 'password';
      S.departedT = performance.now();
    });
    L.addEventListener('blur', () => {
      S.focus = null;
    });
    L.addEventListener('input', () => {
      B.touch();
      S.latest = 'text';
      clean();
      if (L.value) B.resume('letter');
    });
    P.addEventListener('input', () => {
      B.touch();
      S.latest = 'text';
      clean();
    });
    L.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        P.focus({ preventScroll: true });
      }
    });
    addEventListener('pointermove', (e) => {
      if (e.pointerType === 'mouse') {
        S.latest = 'byMouse';
        if (B.manual) B.touch();
      }
    });
    el('choice').addEventListener('keydown', (e) => {
      const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
      if (d) {
        e.preventDefault();
        select((S.flight + d + 3) % 3);
        btn[S.flight].focus();
      }
    });
    el('openFlight').addEventListener('click', () => {
      B.touch();
      if (B.v > V.flight - 1) B.resume('flight');
    });
    el('exit').addEventListener('click', () => {
      B.touch();
      if (B.v > V.granted && B.v < V.finale + 0.1) B.goTo(V.finale + 0.03);
    });
    // phone keyboard: the visible height gets smaller even though the scene keeps its size
    window.visualViewport?.addEventListener('resize', adapting);
    addEventListener('resize', adapting);
  }
  function adapting() {
    const vv = window.visualViewport,
      kb = vv && vv.scale < 1.05 ? Math.max(0, innerHeight - vv.height - vv.offsetTop) : 0,
      available = innerHeight - kb;
    H.style.setProperty('--kb', kb.toFixed(0) + 'px');
    H.classList.toggle('narrow', innerWidth < 700 && available < 600); // compact ticket
    H.classList.toggle('row', innerWidth >= 600 && available < 330); // one row on a phone held sideways
    S.kb = kb;
  }
  adapting();

  // ---------- place of the text cursor on the screen ----------
  const o2 = document.createElement('canvas').getContext('2d'),
    breadth = (inp, m) => {
      o2.font = getComputedStyle(inp).font;
      return o2.measureText(m).width;
    };
  const cursor = (inp, e) => {
    const r = inp.getBoundingClientRect();
    return { x: Math.min(r.right - 14, r.left + 17 + e), y: r.top + r.height / 2 };
  };
  const activeCursor = (a) => cursor(a, breadth(a, (a === P ? '•'.repeat(a.value.length) : a.value).slice(0, a.selectionStart ?? 99)));

  const bringOut = (e, k) => {
    const y = k > 0.004,
      f = k > 0.6;
    style(e, 'visibility', y ? 'visible' : 'hidden');
    style(e, 'willChange', y && k < 0.999 ? 'transform' : 'auto');
    if (changed(e, 'inert', !f)) e.inert = !f;
    if (!y) return;
    if (calm) return style(e, 'opacity', k.toFixed(3)); // reduced motion: opens in place
    const tremble = e.id === 'ticket' && S.tremble > 0.02 ? Math.sin(performance.now() / 28) * S.tremble * 6 : 0;
    style(
      e,
      'transform',
      innerWidth < 700
        ? `translate(${tremble.toFixed(1)}px,${((1 - k) * 130).toFixed(2)}%)`
        : `translateX(calc(${(-(1 - k) * 140).toFixed(2)}% + ${tremble.toFixed(1)}px))`,
    );
  };
  const stateButton = (v) => (v > V.granted ? T.granted : v > V.signIn + 0.05 ? T.check : T.signInText);
  function hint(v, p, qk) {
    const q = B.manual;
    if (v < V.opening + 0.2 || v > 36.3) return 'opening';
    if (v < V.signIn + 0.1) {
      if (!q) return v < 8.6 ? 'letter' : v < 12.4 ? 'hide' : v < 14.4 ? 'peek' : 'signIn';
      if (S.focus === 'password') return P.value ? 'signIn' : 'hide';
      if (S.departed === 'password' && !S.focus) return 'peek';
      return L.value ? 'password' : 'letter';
    }
    return qk ? 'wing' : v > 28.8 && v < V.finale + 0.05 ? (p > 0.999 ? 'finale' : 'flight') : '';
  }
  let oldV = 0;
  return {
    S,
    T,
    opening,
    flap,
    update(v, trail) {
      const q = B.manual,
        h = F.ui(v);
      if (live && (v < oldV - 5 || (S.remaining && !q))) resetForm();
      oldV = v;
      S.remaining = q;
      S.tremble *= 0.94;
      bringOut(el('welcome'), h.welcome);
      bringOut(el('ticket'), h.ticket);
      if (S.focusOn && h.ticket > 0.7) {
        S.focusOn = false;
        L.focus({ preventScroll: true });
      }
      bringOut(el('account'), h.account);
      H.classList.toggle('form', h.ticket > 0.3);
      H.classList.toggle('account', h.account > 0.3);
      if (innerWidth < 700) {
        const e = h.account > 0.3 ? el('account') : el('ticket');
        if (changed(H, 'card', e.id + innerWidth + H.className)) H.style.setProperty('--card', e.offsetHeight + 'px');
      }
      if (S.waitOpen && v < 1) {
        S.waitOpen = false;
        opening();
      }
      // the demo text lives in a ghost layer: the real fields stay empty
      const d = F.writing(v),
        self = q && (v < V.signIn + 0.05 || L.value); // when the demo has signed in, the text stays until the end
      text(xl, self ? '' : LOGIN.slice(0, Math.floor(d.l + 0.001)));
      text(xp, self ? '' : '•'.repeat(Math.floor(d.p + 0.001)));
      ML.classList.toggle('focus', !q && d.f === 0);
      MP.classList.toggle('focus', !q && d.f === 1);
      const busy = v > V.signIn + 0.05,
        near = (t, k = 0.13) => !q && Math.abs(v - t) < k;
      text(el('ch-title'), v > V.granted ? T.welcomeBack : T.personal);
      text(K, stateButton(v));
      atr(K, 'aria-disabled', busy ? 'true' : null);
      if (changed(L, 'busy', busy)) L.readOnly = P.readOnly = busy;
      K.classList.toggle('pressed', near(V.signIn));
      el('opening').classList.toggle('pressed', near(V.opening));
      el('flap').classList.toggle('pressed', near(V.wing));
      el('openFlight').classList.toggle('pressed', near(V.flight));
      const i = S.flight,
        p = trail[i].p,
        km = FLIGHT[i].km;
      card(i);
      style(izSvg, 'strokeDasharray', `${(p * 100).toFixed(1)} 200`);
      text(el('distance'), `${T.path}: ${p > 0.001 && p < 0.999 ? count(Math.round((km * p) / 10) * 10) + ' / ' : ''}${count(km)} ${T.km}`);
      text(el('openFlight'), p > 0.999 ? T.openedUp : T.openFlight);
      atr(el('openFlight'), 'aria-disabled', p > 0.999 ? 'true' : null);
      const qk = v > 19.6 && v < V.wing + 0.15;
      style(el('flap'), 'display', qk ? 'block' : 'none');
      style(el('exit'), 'visibility', v > V.granted + 1.6 && v < V.finale + 0.1 ? 'visible' : 'hidden');
      if (live) {
        const m = hint(v, p, qk);
        text(el('hint'), m ? T.m[m] : '');
      }
    },
    cities(a, b, k) {
      [
        [el('sh0'), a],
        [el('sh1'), b],
      ].forEach(([e, n]) => {
        const y = k > 0.5 && n.x > 34 && n.x < innerWidth - 34;
        style(e, 'visibility', y ? 'visible' : 'hidden');
        if (y) style(e, 'transform', `translate(${n.x.toFixed(1)}px,${(n.y - 12).toFixed(1)}px) translate(-50%,-100%)`);
      });
    },
    // keyboard open or a very low window: the free space above the ticket (in pixels), otherwise null
    narrowness() {
      if (!H.classList.contains('narrow') && !H.classList.contains('row')) return null;
      return Math.max(70, innerHeight - S.kb - el('ticket').offsetHeight - 26);
    },
    // the point the falcon looks at (in screen pixels), or null
    gaze(v, mouse) {
      const a = document.activeElement;
      if (B.manual) {
        if ((a === L || a === P) && (S.latest === 'text' || !mouse)) return activeCursor(a);
        return mouse;
      }
      if (v < 4.9 || v > 15) return null;
      const d = F.writing(v);
      return v > 9 ? cursor(P, breadth(P, '•') * d.p) : cursor(L, (breadth(L, LOGIN) * d.l) / 8);
    },
  };
}
