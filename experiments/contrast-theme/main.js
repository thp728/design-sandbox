// Renders one view of the measured data from data/themes.json (written by build.mjs).
// Views: ?view=ladder, ?view=oklch, ?view=method (part 1), ?view=hero, ?view=chart, ?view=palette.
// Add &capture for the bare stage.
const params = new URLSearchParams(location.search);
const view = params.get('view') ?? 'hero';
if (params.has('capture')) document.body.classList.add('capture');

const data = await (await fetch('data/themes.json')).json();
const stage = document.getElementById('stage');
const byId = Object.fromEntries(data.themes.map((t) => [t.id, t]));
const f1 = (n) => n.toFixed(1);
const f2 = (n) => n.toFixed(2);
const f3 = (n) => n.toFixed(3);
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');

const LABELS = {
  text: 'body text', keyword: 'keyword', string: 'string', function: 'function',
  type: 'type', constant: 'constant', operator: 'operator', comment: 'comment',
};

// The code sample, hand-tokenized by role. Punctuation and parameters use the text colour in
// every theme, since only Catppuccin documents a colour for them.
const t = (text) => ['text', text];
const k = (text) => ['keyword', text];
const s = (text) => ['string', text];
const fn = (text) => ['function', text];
const ty = (text) => ['type', text];
const c = (text) => ['constant', text];
const op = (text) => ['operator', text];
const cm = (text) => ['comment', text];
const CODE = [
  [cm('// raise L until Lc hits it')],
  [k('function'), t(' '), fn('solve'), t('(target: '), ty('Lc'), t(') {')],
  [t('  '), k('let'), t(' lo '), op('='), t(' '), c('0.2'), t(', hi '), op('='), t(' '), c('1.0'), t(';')],
  [t('  '), k('while'), t(' (hi '), op('-'), t(' lo '), op('>'), t(' '), c('1e-4'), t(') {')],
  [t('    '), k('const'), t(' mid '), op('='), t(' (lo '), op('+'), t(' hi) '), op('/'), t(' '), c('2'), t(';')],
  [t('    '), k('if'), t(' ('), fn('lc'), t('(mid) '), op('<'), t(' target) {')],
  [t('      lo '), op('='), t(' mid;')],
  [t('    } '), k('else'), t(' hi '), op('='), t(' mid;')],
  [t('  }')],
  [t('  '), k('return'), t(' '), fn('fit'), t('(lo, '), s('"oklch"'), t(');')],
  [t('}')],
];

const META = "Contrast from apca-w3 0.1.9, APCA 0.0.98G-4g. |Lc| of each colour against its theme's own background.";

function header(title, sub, meta = META) {
  return `<div class="head">
    <h1>${title}</h1><p>${sub}</p>
    ${meta ? `<p class="meta">${meta}</p>` : ''}
  </div>`;
}

// Part 1: what an Lc number looks like. A near-grey solved to each |Lc| on one dark background.
function ladder() {
  const { bg, ladder: steps } = data.explain;
  const ink = steps.at(-1).hex;
  const notes = { 30: 'APCA: no text below this', 75: 'APCA: lowest for 18px regular text' };
  const cards = steps.map((s) => `<div class="rung" style="background:${bg};color:${ink}">
      <span class="lcnum">${f1(s.absLc)}</span>
      <span class="big" style="color:${s.hex}">Harsh?</span>
      <span class="small" style="color:${s.hex}">return lo;</span>
      <span class="hex">${s.hex}</span>
    </div>`).join('');
  const marks = steps.map((s) => `<div class="mark">${notes[s.target] ? `<span>${notes[s.target]}</span>` : ''}</div>`).join('');
  return header(
    'What an Lc number looks like',
    `The same grey text at six APCA contrast levels on <span class="mono">${bg}</span>. Bigger Lc is more contrast. Samples at 44px and 18px.`,
    'Contrast from apca-w3 0.1.9, APCA 0.0.98G-4g. Each grey is solved to its Lc, then measured as its 8-bit hex.',
  ) + `<div class="ladder">${cards}</div><div class="ladder marks">${marks}</div>`;
}

// Part 1: the three OKLCH numbers, one row each. The chroma row runs past what sRGB can show.
function oklchView() {
  const rows = [
    ['L', 'lightness', 'chroma 0.05, hue 245, lightness 0.30 to 0.90', data.explain.oklch.lightness, (s) => f2(s.l)],
    ['C', 'chroma', 'lightness 0.72, hue 245, chroma 0 to 0.20', data.explain.oklch.chroma, (s) => f3(s.c)],
    ['h', 'hue', 'lightness 0.75, chroma 0.10, hue 0 to 315', data.explain.oklch.hue, (s) => `${Math.round(s.h)}°`],
  ].map(([letter, name, fixed, swatches, value]) => `<div class="okrow">
      <div class="oklabel"><span class="letter">${letter}</span><span class="name">${name}</span><span class="fixed">${fixed}</span></div>
      <div class="swatches">${swatches.map((s) => `<div class="sw">
        <span class="chip${s.hex ? '' : ' out'}" ${s.hex ? `style="background:${s.hex}"` : ''}>${s.hex ? '' : 'not on screen'}</span>
        <span class="val">${value(s)}</span>
      </div>`).join('')}</div>
    </div>`).join('');
  return header(
    'OKLCH describes a colour with three numbers',
    'Lightness, chroma and hue. Equal steps in each number look roughly equally different, which makes comparing two themes fair. Chroma is the saturation number these posts track.',
    'Hatched: sRGB, the range of colours most screens show, has no colour with these three numbers.',
  ) + `<div class="okrows">${rows}</div>`;
}

// Part 1: the method, with Catppuccin's keyword as the worked example.
function method() {
  const cat = byId.catppuccin;
  const kw = cat.roles.keyword;
  const steps = [
    ['Take the published colours', "From each theme's npm package, not from screenshots.",
      '@catppuccin/palette 1.8.0<br>ayu 9.1.0'],
    ["Map roles from each theme's docs", "Catppuccin's style guide and Ayu's type definitions say which colour is which.",
      `<table class="map"><tr><th></th><th>Catppuccin</th><th>Ayu</th></tr>${data.roles.map((role) => `<tr><td>${LABELS[role]}</td>${
        [cat, byId.ayu].map((th) => `<td><span class="swatch" style="background:${th.colors[role]}"></span>${th.names[role]}</td>`).join('')}</tr>`).join('')}</table>`],
    ['Score contrast', "APCA Lc of the hex against that theme's own background.",
      `${kw.hex} on ${cat.bg}<br>Lc ${f1(kw.absLc)}`],
    ['Score saturation', 'OKLCH chroma of the same hex.', `chroma ${f3(kw.oklch.c)}`],
  ].map(([title, body, example], i) => `<div class="step${i === 1 ? ' wide' : ''}">
      <h2>${title}</h2><p>${body}</p><div class="example mono">${example}</div>
    </div>`).join('<div class="arrow" aria-hidden="true">→</div>');
  return header(
    'How I measured both themes',
    "Eight roles per theme: body text, keyword, string, function, type, constant, operator and comment. The worked example is Catppuccin's keyword colour, Mauve.",
  ) + `<div class="steps">${steps}</div>
    <blockquote class="prediction"><p>If contrast is what makes Ayu feel harsh, Ayu's syntax colours should score higher Lc than Catppuccin's.</p><p>I measured it, and it didn't come out the way I expected. The results are in part 2.</p></blockquote>`;
}

function hero() {
  const [cat, ayu, gen] = ['catppuccin', 'ayu', 'generated'].map((id) => byId[id]);
  const panels = data.themes.map((theme) => {
    const code = CODE.map((line) => line.map(([role, text]) =>
      `<span style="color:${theme.colors[role]}">${esc(text)}</span>`).join('')).join('\n');
    const legend = data.roles.map((role) => `<div class="row">
        <span class="dot" style="background:${theme.colors[role]}"></span>
        <span class="name">${LABELS[role]}</span>
        <span class="lc">${f1(theme.roles[role].absLc)}</span>
      </div>`).join('');
    return `<section class="panel" style="background:${theme.bg};color:${theme.colors.text}">
      <header><h2>${theme.name}</h2><span class="range">syntax range <b>${f1(theme.syntax.range)}</b></span></header>
      <div class="code">${code}</div>
      <div class="legend">${legend}</div>
    </section>`;
  }).join('');
  return header(
    `Syntax colours span ${f1(cat.syntax.range)} Lc in Catppuccin, ${f1(ayu.syntax.range)} in Ayu, ${f1(gen.syntax.range)} when solved for.`,
    'The same code in each theme, with the APCA contrast of every token role. Bigger |Lc| is more contrast.',
  ) + `<div class="panels">${panels}</div>`;
}

// One row per theme: x is |Lc|, y is OKLCH chroma. Text is a square, comments a diamond,
// syntax tokens circles.
function chart() {
  const W = 1216, H = 560;
  const x0 = 270, x1 = 1190, lo = 15, hi = 95;
  const top = 40, rowH = 150, gap = 14;
  const cMax = 0.2;
  const X = (lc) => x0 + ((lc - lo) / (hi - lo)) * (x1 - x0);
  // Page inks from style.css. Inside a row, labels take the theme's own text colour instead.
  const ink2 = '#bdbfc5', ink3 = '#9c9fa4';
  let svg = '';

  data.themes.forEach((theme, i) => {
    const y = top + i * (rowH + gap);
    const padT = 16, padB = 16;
    const Y = (cv) => y + padT + (1 - cv / cMax) * (rowH - padT - padB);
    svg += `<rect x="0" y="${y}" width="${W}" height="${rowH}" rx="12" fill="${theme.bg}" stroke="rgb(255 255 255 / 0.06)"/>`;

    // Left labels, in the theme's own text colour
    const fg = theme.colors.text;
    svg += `<text x="22" y="${y + 40}" fill="${fg}" font-size="20" font-weight="700">${theme.name}</text>`;
    svg += `<text x="22" y="${y + 84}" fill="${fg}"><tspan class="data" font-size="28" font-weight="700">${f1(theme.syntax.range)}</tspan><tspan font-size="15" fill-opacity="0.8" dx="8">Lc syntax range</tspan></text>`;
    svg += `<text x="22" y="${y + 118}" fill="${fg}" fill-opacity="0.8" font-size="15">syntax chroma <tspan class="data">${theme.chroma.min.toFixed(2)}–${theme.chroma.max.toFixed(2)}</tspan></text>`;

    // Chroma gridlines and ticks
    for (const cv of [0, 0.1, 0.2]) {
      svg += `<line x1="${x0 - 6}" x2="${x1}" y1="${Y(cv)}" y2="${Y(cv)}" stroke="rgb(255 255 255 / 0.07)"/>`;
      svg += `<text class="data" x="${x0 - 12}" y="${Y(cv) + 5}" fill="${theme.colors.text}" fill-opacity="0.7" font-size="13" text-anchor="end">${cv.toFixed(1)}</text>`;
    }

    // The span of the syntax roles
    const sx0 = X(theme.syntax.min), sx1 = X(theme.syntax.max);
    svg += `<rect x="${sx0 - 1}" y="${y + 6}" width="${Math.max(sx1 - sx0, 0) + 2}" height="${rowH - 12}" rx="4" fill="rgb(255 255 255 / 0.07)"/>`;

    // Marks, nudged sideways when they would overlap (only the generated theme's six syntax
    // roles do; the label gives their real range).
    const placed = [];
    const marks = data.roles.map((role) => {
      const m = theme.roles[role];
      let px = X(m.absLc), py = Y(m.oklch.c);
      const shape = role === 'text' ? 'square' : role === 'comment' ? 'diamond' : 'circle';
      for (let n = 1; placed.some((p) => Math.hypot(p.px - px, p.py - py) < 15); n++) {
        px = X(m.absLc) + (n % 2 ? 1 : -1) * Math.ceil(n / 2) * 15;
      }
      placed.push({ px, py });
      return { role, m, px, py, shape };
    });
    for (const { m, px, py, shape } of marks) {
      const ring = `stroke="${theme.bg}" stroke-width="2"`;
      if (shape === 'square') svg += `<rect x="${px - 8}" y="${py - 8}" width="16" height="16" rx="3" fill="${m.hex}" ${ring}/>`;
      else if (shape === 'diamond') svg += `<rect x="${px - 7}" y="${py - 7}" width="14" height="14" rx="2" fill="${m.hex}" ${ring} transform="rotate(45 ${px} ${py})"/>`;
      else svg += `<circle cx="${px}" cy="${py}" r="9" fill="${m.hex}" ${ring}/>`;
    }

    // Direct labels: body text, comment, and the lowest and highest syntax roles.
    const label = (px, py, str, anchor = 'start') => {
      const dx = anchor === 'start' ? 16 : -16;
      svg += `<text class="data" x="${px + dx}" y="${py + 5}" fill="${theme.colors.text}" font-size="15" text-anchor="${anchor}">${str}</text>`;
    };
    const syntaxMarks = marks.filter((mk) => mk.shape === 'circle');
    const minMark = syntaxMarks.reduce((a, b) => (b.m.absLc < a.m.absLc ? b : a));
    const maxMark = syntaxMarks.reduce((a, b) => (b.m.absLc > a.m.absLc ? b : a));
    // Labels sit right of their mark, except where the mark is near the right edge or a
    // neighbour would collide (body text in Catppuccin sits just under type).
    for (const mk of marks) {
      if (mk.shape === 'circle') continue;
      const anchor = mk.m.absLc > 78 ? 'end' : 'start';
      label(mk.px, mk.py, `${LABELS[mk.role]} ${f1(mk.m.absLc)}`, anchor);
    }
    if (theme.syntax.range < 2) {
      const left = Math.min(...syntaxMarks.map((mk) => mk.px));
      const midY = (Math.min(...syntaxMarks.map((mk) => mk.py)) + Math.max(...syntaxMarks.map((mk) => mk.py))) / 2;
      label(left, midY, `all 6 syntax roles, ${f1(theme.syntax.min)}–${f1(theme.syntax.max)}, nudged apart`, 'end');
    } else {
      label(minMark.px, minMark.py, `${LABELS[minMark.role]} ${f1(minMark.m.absLc)}`, 'end');
      label(maxMark.px, maxMark.py, `${LABELS[maxMark.role]} ${f1(maxMark.m.absLc)}`);
    }
  });

  // Target lines across all rows, labelled at the top
  const bottom = top + 3 * rowH + 2 * gap;
  const targets = [['comment', data.targets.comment], ['syntax', data.targets.keyword], ['text', data.targets.text]];
  for (const [name, v] of targets) {
    svg += `<line x1="${X(v)}" x2="${X(v)}" y1="${top - 8}" y2="${bottom + 6}" stroke="rgb(255 255 255 / 0.3)" stroke-dasharray="3 5"/>`;
    svg += `<text x="${X(v)}" y="${top - 16}" fill="${ink2}" font-size="15" text-anchor="middle">${name} <tspan class="data">${v}</tspan></text>`;
  }
  svg += `<text x="${x0 - 12}" y="${top - 16}" fill="${ink3}" font-size="15" text-anchor="end">my targets</text>`;

  // x axis
  for (let v = 20; v <= 90; v += 10) {
    svg += `<text class="data" x="${X(v)}" y="${bottom + 26}" fill="${ink2}" font-size="14" text-anchor="middle">${v}</text>`;
  }
  svg += `<text x="${x1}" y="${bottom + 50}" fill="${ink2}" font-size="15" text-anchor="end">APCA |Lc| against the theme's background →</text>`;
  svg += `<text x="${x0 - 12}" y="${bottom + 26}" fill="${ink2}" font-size="15" text-anchor="end">↑ OKLCH chroma</text>`;

  // Shape key
  const ky = bottom + 50;
  svg += `<rect x="22" y="${ky - 11}" width="12" height="12" rx="2" fill="${ink2}"/><text x="40" y="${ky}" fill="${ink2}" font-size="15">body text</text>`;
  svg += `<circle cx="133" cy="${ky - 5}" r="6.5" fill="${ink2}"/><text x="145" y="${ky}" fill="${ink2}" font-size="15">syntax</text>`;
  svg += `<rect x="207" y="${ky - 10}" width="10" height="10" rx="1.5" fill="${ink2}" transform="rotate(45 212 ${ky - 5})"/><text x="224" y="${ky}" fill="${ink2}" font-size="15">comment</text>`;

  const [cat, ayu] = [byId.catppuccin, byId.ayu];
  const lower = data.roles.filter((r) => ayu.roles[r].absLc < cat.roles[r].absLc).length;
  return header(
    `Ayu is lower contrast than Catppuccin. It's higher chroma.`,
    `Ayu's |Lc| is lower on ${lower} of ${data.roles.length} roles; mean syntax |Lc| ${f1(mean(ayu))} against ${f1(mean(cat))}. Its syntax chroma runs ${ayu.chroma.min.toFixed(2)}–${ayu.chroma.max.toFixed(2)}, Catppuccin's ${cat.chroma.min.toFixed(2)}–${cat.chroma.max.toFixed(2)}.`,
  ) + `<div class="chart"><svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="APCA Lc against OKLCH chroma for each role in three themes">${svg}</svg></div>`;
}

function mean(theme) {
  const values = data.syntaxRoles.map((r) => theme.roles[r].absLc);
  return values.reduce((a, b) => a + b, 0) / values.length;
}

const SAMPLES = {
  text: 'target', keyword: 'return', string: '"oklch"', function: 'solve()',
  type: 'Lc', constant: '0.11', operator: '+ / <', comment: '// note',
};

function palette() {
  const gen = byId.generated;
  const bgO = gen.bgOklch;
  const rows = [`<tr>
      <td><span class="sample" style="background:${gen.bg};outline:1px solid rgb(255 255 255 / 0.12)">&nbsp;</span></td>
      <td>background</td><td class="mono">${gen.bg}</td>
      <td class="num mono">${f3(bgO.l)}</td><td class="num mono">${f3(bgO.c)}</td><td class="num mono">${Math.round(bgO.h)}</td>
      <td class="num muted">picked</td><td class="num muted">—</td><td class="num muted">—</td>
    </tr>`];
  for (const role of data.roles) {
    const m = gen.roles[role];
    const solved = gen.solved[role];
    rows.push(`<tr>
      <td><span class="sample" style="background:${gen.bg};color:${m.hex}">${esc(SAMPLES[role])}</span></td>
      <td>${LABELS[role]}</td><td class="mono">${m.hex}</td>
      <td class="num mono">${f3(m.oklch.l)}</td><td class="num mono">${f3(m.oklch.c)}</td><td class="num mono">${Math.round(m.oklch.h ?? solved.requested.h)}</td>
      <td class="num mono">${f3(solved.requested.c)}<span class="arrow">→</span>${f3(m.oklch.c)}</td>
      <td class="num mono">${solved.target}</td><td class="num mono hit">${f1(m.absLc)}</td>
    </tr>`);
  }
  return header(
    'Generated: hue and chroma picked, lightness solved.',
    'The solver bisects OKLCH lightness until the hex hits its |Lc| target, and cuts chroma at each step to stay in sRGB.',
  ) + `<table class="table">
    <thead><tr><th>sample</th><th>role</th><th>hex</th><th class="num">L</th><th class="num">C</th><th class="num">h</th>
    <th class="num">C asked → kept</th><th class="num">target |Lc|</th><th class="num">measured</th></tr></thead>
    <tbody>${rows.join('')}</tbody></table>`;
}

stage.innerHTML = { hero, chart, palette, ladder, oklch: oklchView, method }[view]();
await document.fonts.ready;
window.ready = true;
