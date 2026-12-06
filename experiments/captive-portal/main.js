// Every frame is a pure function of time t, so the live loop and the frame-by-frame capture show the same take.

export const DURATION = 13;

const PHONE = '9876543210';
const CODE = '482913';

// The scripted take, in seconds.
const T = {
  toField: [1.0, 1.72],
  clickField: 1.78,
  drift: [1.98, 2.55],
  typeStart: 2.0,
  typeStep: 0.14,
  toSend: [3.55, 4.15],
  press: 4.2,
  step1Out: 4.42,
  step2In: 4.56,
  away: [4.75, 5.6],
  codeStart: 5.05,
  codeStep: 0.17,
  checking: 6.02,
  verified: 6.58,
  step2Out: 6.82,
  step3In: 6.94,
  board: 7.02,
  done: 7.1,
  reset: 12.2,
  step3Out: 12.42,
  step1In: 12.52,
};
T.enable = T.typeStart + 9 * T.typeStep + 0.06;
T.codeLast = T.codeStart + 5 * T.codeStep;

const clamp01 = (x) => Math.min(1, Math.max(0, x));
const prog = (t, t0, dur) => clamp01((t - t0) / dur);
const mix = (a, b, u) => a + (b - a) * u;
const ease = {
  out: (u) => 1 - Math.pow(1 - u, 3),
  outQuint: (u) => 1 - Math.pow(1 - u, 5),
  inOut: (u) => (u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2),
  in: (u) => u * u,
};

function hash(n) {
  n = Math.imul(n ^ (n >>> 16), 0x45d9f3b);
  n = Math.imul(n ^ (n >>> 16), 0x45d9f3b);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
}

const DIGITS = '0123456789';
const LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches && !new URLSearchParams(location.search).has('capture');

/** One split-flap cell. `to()` schedules a change; `render(t)` draws the cell at time t. */
class Flap {
  static count = 0;

  constructor(parent, initial = ' ') {
    this.seed = ++Flap.count;
    this.initial = initial;
    this.changes = [];
    this.el = document.createElement('span');
    this.el.className = 'flap';
    this.el.innerHTML = '<span class="h top"><i></i></span><span class="h bot"><i></i></span><span class="h top f"><i></i></span><span class="h bot f"><i></i></span><span class="caret"></span>';
    parent.append(this.el);
    const [st, sb, ft, fb, caret] = this.el.children;
    this.parts = { st, sb, ft, fb };
    this.caret = caret;
    this.text = new Map();
  }

  to(t, ch, { cycles = 2, step = 0.055, pool } = {}) {
    const prev = this.changes.length ? this.changes.at(-1).ch : this.initial;
    const chain = [prev];
    const source = pool ?? (/\d/.test(ch) || /\d/.test(prev) ? DIGITS : LETTERS);
    for (let k = 0; k < (reducedMotion ? 0 : cycles); k++) {
      chain.push(source[Math.floor(hash(this.seed * 7919 + Math.round(t * 1000) * 31 + k) * source.length)]);
    }
    chain.push(ch);
    this.changes.push({ t, ch, chain, step });
    return this;
  }

  state(t) {
    let c = null;
    for (const x of this.changes) {
      if (x.t <= t) c = x;
      else break;
    }
    if (!c) return { from: this.initial, to: this.initial, p: 1 };
    const flips = c.chain.length - 1;
    if (c.step === 0 || t >= c.t + flips * c.step) return { from: c.ch, to: c.ch, p: 1 };
    const e = (t - c.t) / c.step;
    const k = Math.floor(e);
    return { from: c.chain[k], to: c.chain[k + 1], p: e - k };
  }

  set(part, ch) {
    if (this.text.get(part) === ch) return;
    this.text.set(part, ch);
    this.parts[part].firstChild.textContent = ch;
  }

  render(t) {
    const { from, to, p } = this.state(t);
    const { ft, fb } = this.parts;
    this.set('st', to);
    if (p >= 1) {
      this.set('sb', to);
      ft.style.visibility = fb.style.visibility = 'hidden';
      return;
    }
    if (p < 0.5) {
      // The top flap, still showing the old character, falls toward the hinge.
      const q = ease.in(p / 0.5);
      this.set('sb', from);
      this.set('ft', from);
      ft.style.visibility = 'visible';
      fb.style.visibility = 'hidden';
      ft.style.transform = `rotateX(${-90 * q}deg)`;
      ft.style.filter = `brightness(${1 - 0.45 * q})`;
    } else {
      // Past the hinge it shows its back: the new character's lower half, landing.
      const q = ease.out((p - 0.5) / 0.5);
      this.set('sb', from);
      this.set('fb', to);
      ft.style.visibility = 'hidden';
      fb.style.visibility = 'visible';
      fb.style.transform = `rotateX(${90 * (1 - q)}deg)`;
      fb.style.filter = `brightness(${0.6 + 0.4 * q})`;
    }
  }
}

function cellRow(parent, n, gapsAfter = []) {
  const cells = [];
  for (let i = 0; i < n; i++) {
    cells.push(new Flap(parent));
    if (gapsAfter.includes(i)) parent.append(Object.assign(document.createElement('span'), { className: 'gap' }));
  }
  return cells;
}

// ---- Build the cells and schedule every change in the take ----

const $ = (id) => document.getElementById(id);

const iata = [...'PNQ'].map((ch) => new Flap($('iata'), ch));

const numberCells = cellRow($('number-cells'), 10, [4]);
numberCells.forEach((c, i) => {
  c.to(T.typeStart + i * T.typeStep, PHONE[i], { cycles: 1, step: 0.05 });
  c.to(T.step3Out, ' ', { step: 0 });
});

const codeCells = cellRow($('code-cells'), 6, [2]);
codeCells.forEach((c, i) => {
  c.to(T.codeStart + i * T.codeStep, CODE[i], { cycles: 1, step: 0.05 });
  c.to(T.step3Out, ' ', { step: 0 });
});

const net = cellRow($('board-net'), 5);
const status = cellRow($('board-status'), 9);
const timeEl = $('board-time');
const time = [];
for (const [i, kind] of ['d', ':', 'd', 'd', ':', 'd', 'd'].entries()) {
  if (kind === ':') timeEl.append(Object.assign(document.createElement('span'), { className: 'sep', textContent: ':' }));
  else time.push(new Flap(timeEl));
}

// The board rolls over left to right, each cell cycling through a few characters before it lands.
const board = [...net, ...status, ...time];
const timeLeft = (s) => {
  const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), sec = s % 60;
  return `${h}${String(m).padStart(2, '0')}${String(sec).padStart(2, '0')}`;
};
const START_LEFT = 4 * 3600 - 18; // 3:59:42
const finalText = ['WI-FI', 'CONNECTED', timeLeft(START_LEFT)].join('');
board.forEach((c, i) => {
  const ch = finalText[i];
  const pool = /\d/.test(ch) ? DIGITS : ch === '-' ? LETTERS : LETTERS;
  c.to(T.board + i * 0.032, ch, { cycles: 3 + Math.floor(hash(i + 99) * 4), step: 0.05, pool });
});
// The countdown ticks once a second after the board lands.
const TICKS = [8.4, 9.4, 10.4, 11.4];
TICKS.forEach((t, k) => {
  const prev = timeLeft(START_LEFT - k), next = timeLeft(START_LEFT - k - 1);
  [...next].forEach((ch, j) => { if (ch !== prev[j]) time[j].to(t, ch, { cycles: 0, step: 0.07 }); });
});
board.forEach((c, i) => c.to(T.reset + i * 0.012, ' ', { cycles: 0, step: 0.05 }));

const allFlaps = [...iata, ...numberCells, ...codeCells, ...board];

// ---- Panes ----

const panes = [
  { el: $('pane-number'), spans: [[-10, T.step1Out], [T.step1In, Infinity]] },
  { el: $('pane-code'), spans: [[T.step2In, T.step2Out]] },
  { el: $('pane-online'), spans: [[T.step3In, T.step3Out]] },
];
for (const p of panes) p.items = [...p.el.querySelectorAll('[data-s]')];

function itemStyle(t, spans, s) {
  for (const [a, b] of spans) {
    if (t < a || t >= b + 0.2) continue;
    if (t >= b) {
      const v = ease.out(prog(t, b, 0.16));
      return { o: 1 - v, y: -6 * v, blur: 3 * v };
    }
    const u = ease.outQuint(prog(t, a + s * 0.045, 0.34));
    return { o: u, y: 10 * (1 - u), blur: 4 * (1 - u) };
  }
  return null;
}

function renderPanes(t) {
  for (const p of panes) {
    let any = false;
    for (const item of p.items) {
      const st = itemStyle(t, p.spans, Number(item.dataset.s));
      if (st) any = true;
      const o = st ? st.o : 0;
      item.style.opacity = o.toFixed(3);
      item.style.transform = st ? `translateY(${st.y.toFixed(2)}px)` : '';
      item.style.filter = st && st.blur > 0.05 ? `blur(${st.blur.toFixed(2)}px)` : 'none';
    }
    p.el.style.visibility = any ? 'visible' : 'hidden';
  }
}

// ---- Pointer ----

const stage = $('stage');
const pointer = $('pointer');
let anchors;

function measure() {
  const s = stage.getBoundingClientRect();
  const scale = s.width / 1280;
  const at = (el, fx, fy) => {
    const r = el.getBoundingClientRect();
    return { x: (r.left - s.left + r.width * fx) / scale, y: (r.top - s.top + r.height * fy) / scale };
  };
  anchors = {
    rest: { x: 1000, y: 560 },
    field: at(numberCells[1].el, 0.55, 0.62),
    parked: { x: 410, y: 418 },
    send: at($('send'), 0.58, 0.6),
    away: { x: 1000, y: 560 },
  };
}

function travel(t, [t0, t1], a, b, arc = 26) {
  const u = ease.inOut(prog(t, t0, t1 - t0));
  const dx = b.x - a.x, dy = b.y - a.y;
  const len = Math.hypot(dx, dy) || 1;
  const bow = Math.sin(Math.PI * u) * arc;
  return { x: mix(a.x, b.x, u) - (dy / len) * bow, y: mix(a.y, b.y, u) + (dx / len) * bow };
}

function pointerAt(t) {
  const { rest, field, parked, send, away } = anchors;
  if (t < T.toField[0]) return rest;
  if (t < T.drift[0]) return travel(t, T.toField, rest, field);
  if (t < T.toSend[0]) return travel(t, T.drift, field, parked, 8);
  if (t < T.away[0]) return travel(t, T.toSend, parked, send, 18);
  return travel(t, T.away, send, away, -20);
}

const press = (t, t0) => Math.sin(Math.PI * prog(t, t0, 0.14));

function renderPointer(t) {
  const p = pointerAt(t);
  const squeeze = 1 - 0.12 * Math.max(press(t, T.clickField), press(t, T.press));
  pointer.style.transform = `translate(${(p.x - 5).toFixed(2)}px, ${(p.y - 3).toFixed(2)}px) scale(${squeeze.toFixed(3)})`;
}

// ---- Everything else ----

const send = $('send');
const sendFill = send.querySelector('.send-fill');
const segs = [...document.querySelectorAll('.progress b')];
const resend = $('resend');
const checking = $('checking');
const spinner = checking.querySelector('.spinner');
const cancel = $('cancel');
const done = $('done');

function caret(cells, focusAt, starts, step, endAt, t) {
  cells.forEach((c) => (c.caret.style.opacity = '0'));
  if (t < focusAt || t >= endAt) return;
  const typed = starts > t ? 0 : Math.min(cells.length, Math.floor((t - starts) / step) + 1);
  if (typed >= cells.length) return;
  const lastKey = typed === 0 ? focusAt : starts + (typed - 1) * step;
  const on = ((t - lastKey) % 1.0) < 0.6;
  cells[typed].caret.style.opacity = on ? '1' : '0';
}

function render(t) {
  t = ((t % DURATION) + DURATION) % DURATION;

  for (const f of allFlaps) f.render(t);
  renderPanes(t);
  renderPointer(t);

  // Number field: caret follows the next empty cell.
  caret(numberCells, T.clickField + 0.05, T.typeStart, T.typeStep, T.step1Out, t);
  caret(codeCells, T.step2In + 0.2, T.codeStart, T.codeStep, T.checking, t);

  // Send code lights up once the 10th digit lands, then takes the press.
  const lit = ease.out(prog(t, T.enable, 0.22)) * (t < T.step3Out ? 1 : 0);
  sendFill.style.opacity = lit.toFixed(3);
  send.style.color = `rgb(${mix(93, 20, lit)} ${mix(93, 17, lit)} ${mix(100, 9, lit)})`;
  const hover = t >= T.toSend[1] - 0.05 && t < T.step1Out ? 1 : 0;
  sendFill.style.filter = hover ? 'brightness(1.06)' : 'none';
  send.style.transform = `scale(${(1 - 0.03 * press(t, T.press)).toFixed(4)})`;

  // Progress: one segment per step, filling as the flow advances.
  const fills = [
    1,
    ease.inOut(prog(t, T.step1Out, 0.5)),
    ease.inOut(prog(t, T.step2Out, 0.5)),
  ];
  const back = 1 - ease.inOut(prog(t, T.reset + 0.1, 0.35));
  segs.forEach((b, i) => (b.style.transform = `scaleX(${(i === 0 ? 1 : fills[i] * back).toFixed(4)})`));

  // Code step: resend countdown, then a short check, then the digits light up.
  const left = Math.max(0, 30 - Math.floor(Math.max(0, t - T.step2In)));
  resend.textContent = `Resend code in 0:${String(left).padStart(2, '0')}`;
  const chk = ease.out(prog(t, T.checking, 0.18));
  resend.style.opacity = (1 - chk).toFixed(3);
  checking.style.opacity = chk.toFixed(3);
  spinner.style.transform = `rotate(${(t * 720) % 360}deg)`;
  codeCells.forEach((c, i) => c.el.classList.toggle('lit', t >= T.verified + i * 0.03 && t < T.step3Out));

  // The window's own button: Cancel becomes Done once online.
  const d = ease.out(prog(t, T.done, 0.18)) * (1 - ease.out(prog(t, T.reset + 0.2, 0.18)));
  cancel.style.opacity = (1 - d).toFixed(3);
  done.style.opacity = d.toFixed(3);
  cancel.style.filter = d > 0.01 && d < 0.99 ? `blur(${(3 * d).toFixed(2)}px)` : 'none';
  done.style.filter = d > 0.01 && d < 0.99 ? `blur(${(3 * (1 - d)).toFixed(2)}px)` : 'none';
}

// ---- Desktop grain, seeded so every capture matches ----

function paintGrain() {
  const c = $('grain');
  const w = (c.width = 1280), h = (c.height = 720);
  const ctx = c.getContext('2d');
  const img = ctx.createImageData(w, h);
  let s = 1234567;
  for (let i = 0; i < img.data.length; i += 4) {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    const v = (s >>> 24);
    img.data[i] = img.data[i + 1] = img.data[i + 2] = v;
    img.data[i + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
}

// ---- Boot ----

function fit() {
  if (capture) return;
  const k = Math.min(innerWidth / 1280, innerHeight / 720);
  stage.style.transform = `scale(${k})`;
}

const params = new URLSearchParams(location.search);
const capture = params.has('capture');
const frozen = params.has('t') ? Number(params.get('t')) : null;

await document.fonts.load('600 38px Inter');
await document.fonts.ready;
paintGrain();
fit();
measure();
addEventListener('resize', () => { fit(); measure(); });

window.seek = (t) => { render(t); return true; };
window.DURATION = DURATION;

if (capture || frozen !== null) {
  render(frozen ?? 0);
} else {
  const t0 = performance.now();
  const loop = (now) => { render((now - t0) / 1000); requestAnimationFrame(loop); };
  requestAnimationFrame(loop);
}
window.ready = true;
