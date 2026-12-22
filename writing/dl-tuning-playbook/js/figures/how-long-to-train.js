/*
 * how-long-to-train.js: the charts of page 4 (how-long-to-train.html), two of which have a slider.
 *
 *   #fig-regimes            sketch: a run that stops improving, and a run that is cut short
 *   #fig-same-length        two linear decays with the same base rate and different lengths
 *   #fig-sweep              steps to fit the training set, for a sweep the reader moves (TP.toyD, live)
 *   #fig-best-steps         where 12 trials' best checkpoints fall at any length (TP.budget, live)
 *   #fig-schedule-families  four learning-rate schedules, closed form
 *   #fig-same-compute       one long run, or several shorter ones, for the same number of steps
 *
 * Each figure is drawn at the width of its container, so text keeps its size on a phone, and drawn
 * again when that width changes. Colours come from CSS classes, so a theme change needs no redraw.
 */
(function () {
  'use strict';
  var TP = window.TP = window.TP || {};
  var NS = 'http://www.w3.org/2000/svg';

  function el(tag, attrs, parent, text) {
    var n = document.createElementNS(NS, tag);
    for (var k in attrs) n.setAttribute(k, attrs[k]);
    if (text != null) n.textContent = text;
    if (parent) parent.appendChild(n);
    return n;
  }
  function svg(host, w, h, label) {
    return el('svg', { width: w, height: h, viewBox: '0 0 ' + w + ' ' + h, role: 'img', 'aria-label': label, class: 'hl-svg' }, host);
  }
  function path(pts) {
    return 'M' + pts.map(function (q) { return q[0].toFixed(1) + ',' + q[1].toFixed(1); }).join('L');
  }
  function curve(f, a, b, X, Y) {
    var q = [], n = 120;
    for (var i = 0; i <= n; i++) { var x = a + (b - a) * i / n; q.push([X(x), Y(f(x))]); }
    return path(q);
  }
  function text(s, x, y, t, cls, anchor) {
    return el('text', { x: x, y: y, class: cls || '', 'text-anchor': anchor || 'start' }, s, t);
  }
  function commas(n) { return String(n).replace(/\B(?=(\d{3})+$)/g, ','); }

  /* ---------- a run that stops improving, and one that is cut short ---------- */
  function regimes(host, width) {
    var phone = width < 600, w = phone ? width : Math.floor((width - 28) / 2), h = 250;
    var L = 26, R = 8, T = 40, B = 34;
    [
      { name: 'Training longer stops helping', end: 1, say: 'Validation loss is lowest about halfway through the run and then rises slowly, while training loss keeps falling.',
        train: function (x) { return 0.05 + 0.85 * Math.exp(-5 * x); }, val: function (x) { return 0.24 + 0.68 * Math.exp(-6.5 * x) + 0.2 * x; } },
      { name: 'We run out of compute first', end: 0.68, say: 'Training and validation loss are both still falling when the run ends. A dotted line shows validation loss continuing to fall.',
        train: function (x) { return 0.08 + 0.82 * Math.exp(-1.9 * x); }, val: function (x) { return 0.22 + 0.72 * Math.exp(-1.6 * x); } }
    ].forEach(function (p, k) {
      var s = svg(host, w, h, p.say);
      function X(x) { return L + (w - L - R) * x; }
      function Y(y) { return h - B - (h - B - T) * y; }
      text(s, L, 18, p.name, 'hl-strong');
      el('path', { d: 'M' + L + ',' + T + 'V' + (h - B) + 'H' + (w - R), class: 'hl-axis' }, s);
      text(s, X(0.5), h - 10, 'training step', '', 'middle');
      el('text', { x: 0, y: 0, transform: 'translate(14 ' + Y(0.5) + ') rotate(-90)', 'text-anchor': 'middle' }, s, 'loss');
      el('path', { d: curve(p.train, 0, p.end, X, Y), class: 'hl-context' }, s);
      el('path', { d: curve(p.val, 0, p.end, X, Y), class: 'hl-main' }, s);
      if (k === 0) {
        var best = 0;
        for (var x = 0; x <= 1; x += 0.005) if (p.val(x) < p.val(best)) best = x;
        el('circle', { cx: X(best), cy: Y(p.val(best)), r: 5.5, class: 'hl-dot' }, s);
        text(s, X(best), Y(p.val(best)) - 14, 'best checkpoint', 'hl-main-text', 'middle');
        text(s, X(0.98), Y(p.val(0.98)) - 12, 'validation', 'hl-main-text', 'end');
        text(s, X(0.98), Y(p.train(0.98)) - 10, 'training', '', 'end');
      } else {
        el('path', { d: curve(p.val, p.end, 1, X, Y), class: 'hl-main hl-dotted' }, s);
        el('line', { x1: X(p.end), x2: X(p.end), y1: T, y2: h - B, class: 'hl-stop' }, s);
        el('circle', { cx: X(p.end), cy: Y(p.val(p.end)), r: 5.5, class: 'hl-dot' }, s);
        text(s, X(p.end) + 8, T + 12, 'out of time', 'hl-second-text');
        text(s, X(0.32), Y(p.val(0.32)) - 12, 'validation', 'hl-main-text');
        text(s, X(0.3), Y(p.train(0.3)) + 24, 'training', '', 'end');
      }
    });
  }

  /* ---------- the same base rate over two different lengths ---------- */
  function sameLength(host, w) {
    var h = 280, L = 44, R = 14, T = 30, B = 48;
    var s = svg(host, w, h, 'Two linear decays from the same base learning rate. At step 5,000 the 10,000-step trial is at half the base rate and the 20,000-step trial is at three quarters of it.');
    function X(t) { return L + (w - L - R) * t / 20000; }
    function Y(v) { return h - B - (h - B - T) * v / 1.08; }
    [[1, '1'], [0.75, '0.75'], [0.5, '0.5'], [0, '0']].forEach(function (v) {
      el('line', { x1: L, x2: w - R, y1: Y(v[0]), y2: Y(v[0]), class: 'hl-grid' }, s);
      text(s, L - 8, Y(v[0]) + 4, v[1], 'hl-tick', 'end');
    });
    [0, 5000, 10000, 20000].forEach(function (t) { text(s, X(t), h - B + 19, commas(t), 'hl-tick', t === 20000 ? 'end' : 'middle'); });
    text(s, X(10000), h - 8, 'training step', '', 'middle');
    text(s, 0, 14, 'learning rate, as a fraction of the base rate');
    el('line', { x1: X(5000), x2: X(5000), y1: Y(1.05), y2: Y(0), class: 'hl-guide' }, s);
    el('path', { d: path([[X(0), Y(1)], [X(20000), Y(0)]]), class: 'hl-second' }, s);
    el('path', { d: path([[X(0), Y(1)], [X(10000), Y(0)]]), class: 'hl-main' }, s);
    el('circle', { cx: X(5000), cy: Y(0.75), r: 5.5, class: 'hl-dot2' }, s);
    el('circle', { cx: X(5000), cy: Y(0.5), r: 5.5, class: 'hl-dot' }, s);
    text(s, X(9000), Y(0.62), '20,000-step trial', 'hl-second-text');
    text(s, X(3700), Y(0.3), '10,000-step', 'hl-main-text', 'end');
    text(s, X(3700), Y(0.3) + 18, 'trial', 'hl-main-text', 'end');
  }

  /* ---------- steps to fit against learning rate, with a sweep that the reader moves ---------- */
  var FIT = 1e-3, MOST = 200000, PER = 40, LR0 = 0.005, fitRuns = null;
  function stepsToFit(lr) {
    return TP.toyD.stepsToThreshold(TP.toyD.run({ schedule: lr, steps: MOST, params: { h0: TP.toyD.defaults.hInf } }), FIT);
  }
  /* log10 steps on a grid of PER rates per decade from LR0, and null where the run never fits */
  function fits() {
    if (!fitRuns) for (var i = 0, all = fitRuns = []; i <= 1.6 * PER; i++) { var n = stepsToFit(LR0 * Math.pow(10, i / PER)); all.push(n ? Math.log10(n) : null); }
    return fitRuns;
  }
  function stepsNear(u) {   /* u is log10 of the learning rate */
    var d = fits(), x = (u - Math.log10(LR0)) * PER, i = Math.floor(x + 1e-6), f = x - i;
    if (i < 0 || i >= d.length || d[i] == null) return null;
    if (f < 1e-6) return d[i];
    return d[i + 1] == null ? null : d[i] + (d[i + 1] - d[i]) * f;
  }
  function sweep(host, w, v) {
    var h = 350, L = 62, R = 14, T = 20, B = 96, phone = w < 520, d = fits(), l10 = Math.log10;
    var s = svg(host, w, h, 'Steps needed to fit the training set against learning rate, with the seven rates of one sweep marked on the curve');
    function X(u) { return L + (w - L - R) * (u + 3.4) / 3.2; }
    function Y(q) { return h - B - (h - B - T) * (q - l10(5500)) / l10(250000 / 5500); }
    el('rect', { x: X(v - 1.5) - 9, y: T - 4, width: X(v) - X(v - 1.5) + 18, height: h - B - T + 4, class: 'hl-window' }, s);
    [10000, 30000, 100000].forEach(function (n) {
      el('line', { x1: L, x2: w - R, y1: Y(l10(n)), y2: Y(l10(n)), class: 'hl-grid' }, s);
      text(s, L - 8, Y(l10(n)) + 4, commas(n), 'hl-tick', 'end');
    });
    [0.001, 0.01, 0.1].forEach(function (n) { text(s, X(l10(n)), h - B + 20, n, 'hl-tick', 'middle'); });
    text(s, L + (w - L - R) / 2, h - 6, 'learning rate', '', 'middle');
    text(s, L, 12, 'steps to fit the training set', '');
    var line = [];
    d.forEach(function (q, i) { if (q != null) line.push([X(l10(LR0) + i / PER), Y(q)]); });
    el('path', { d: path(line), class: 'hl-context' }, s);
    var tried = [], best = -1, i;
    for (i = 0; i < 7; i++) {
      var u = v - 1.5 + i / 4, q = stepsNear(u);
      tried.push([u, q]);
      if (q != null && (best < 0 || q < tried[best][1])) best = i;
    }
    tried.forEach(function (t, k) {
      if (k === best) return;
      el('circle', { cx: X(t[0]), cy: Y(t[1] == null ? l10(MOST) : t[1]), r: 5, class: t[1] == null ? 'hl-open' : 'hl-tried' }, s);
    });
    var edge = best === 6, bar = h - B + 52;
    el('path', { d: 'M' + X(v - 1.5) + ',' + (bar - 6) + 'v12m0,-6H' + X(v) + 'm0,-6v12', class: 'hl-main hl-span' }, s);
    text(s, (X(v) + X(v - 1.5)) / 2, bar - 9, 'rates in this sweep', 'hl-main-text', 'middle');
    /* a handle on each side shows that the shaded range can be dragged */
    [X(v - 1.5) - 9, X(v) + 9].forEach(function (x) { el('rect', { x: x - 4, y: (T + h - B) / 2 - 16, width: 8, height: 32, rx: 4, class: 'hl-handle' }, s); });
    s.grip = el('rect', { x: X(v - 1.5) - 15, y: T - 4, width: X(v) - X(v - 1.5) + 30, height: h - B - T + 60, fill: 'transparent' }, s);
    s.perPx = 3.2 / (w - L - R);
    if (best < 0) return 'None of these learning rates fits the training set within 200,000 steps.';
    var b = tried[best], n = commas(Math.round(Math.pow(10, b[1]) / 100) * 100), r = Number(Math.pow(10, b[0]).toPrecision(2));
    el('circle', { cx: X(b[0]), cy: Y(b[1]), r: 7.5, class: edge ? 'hl-dot2' : 'hl-dot' }, s);
    text(s, X(b[0]) - 10, Y(b[1]) + 24, 'fastest: ' + n, edge ? 'hl-second-text' : 'hl-main-text', 'end');
    return edge ? 'The fastest rate needs ' + n + ' steps, but it is also the highest one we tried (' + r + '), so an even higher one might be faster.'
      : 'The fastest rate is ' + r + ' and needs ' + n + ' steps. The rates we tried on both sides are slower, so the best rate is somewhere close to this one.';
  }

  /* ---------- where the best checkpoints fall for a given length ---------- */
  var SEED = 52, study = null, spots = null;
  function bestSteps(host, w, v) {
    study = study || TP.budget.trials(SEED);
    var steps = Math.max(2000, Math.round(Math.pow(10, v) / 200) * 200), phone = w < 560, n = study.length;
    var L = 8, R = 8, top = 34, lane = 17, h = top + lane * n + 34;
    var s = svg(host, w, h, 'Best checkpoint of each of 12 trials, as a fraction of the run');
    function X(f) { return L + (w - L - R) * f; }
    el('rect', { x: X(0), y: top - 8, width: X(0.1) - X(0), height: lane * n + 8, class: 'hl-zone' }, s);
    el('rect', { x: X(0.75), y: top - 8, width: X(1) - X(0.75), height: lane * n + 8, class: 'hl-zone' }, s);
    text(s, X(0), 18, 'first 10%', 'hl-strong');
    text(s, X(1), 18, 'last 25%', 'hl-strong', 'end');
    var at = TP.budget.bestAt(study, steps).map(function (b) { return b.fraction; });
    spots = spots || at.slice();
    var moving = false;
    at.forEach(function (f, i) {
      /* A later checkpoint can take over as the best one, so each dot glides to its new place. */
      spots[i] = still || Math.abs(f - spots[i]) < 0.002 ? f : spots[i] + (f - spots[i]) * 0.2;
      if (spots[i] !== f) moving = true;
      var y = top + lane * (i + 0.5) - 4;
      el('line', { x1: X(0), x2: X(1), y1: y, y2: y, class: 'hl-track' }, s);
      el('circle', { cx: Math.max(X(0) + 5, Math.min(X(1) - 5, X(spots[i]))), cy: y, r: 5.5, class: 'hl-dot' }, s);
    });
    s.moving = moving;
    text(s, X(0), h - 6, 'start of training', '');
    text(s, X(1), h - 6, 'step ' + commas(steps), '', 'end');
    var c = TP.budget.counts(study, steps);
    if (c.firstTenth === n) return 'All ' + n + ' best checkpoints are in the first tenth, so we could use far fewer steps.';
    if (c.lastQuarter === n) return 'All ' + n + ' best checkpoints are in the last quarter, so we should try longer runs.';
    return c.firstTenth + ' of the ' + n + ' best checkpoints ' + (c.firstTenth === 1 ? 'is' : 'are') + ' in the first tenth and ' + c.lastQuarter + ' in the last quarter, so neither rule applies.';
  }

  /* ---------- schedule shapes ---------- */
  function schedules(host, w) {
    var h = 290, L = 40, R = 12, T = 26, B = 44, tau = 0.1;
    var s = svg(host, w, h, 'Learning rate against step for four schedules. Constant stays at the base rate, linear and cosine both fall to zero at the last step, and inverse square root falls quickly and then levels off near 30% of the base rate.');
    function X(x) { return L + (w - L - R) * x; }
    function Y(v) { return h - B - (h - B - T) * v; }
    el('path', { d: 'M' + L + ',' + (T - 8) + 'V' + (h - B) + 'H' + (w - R), class: 'hl-axis' }, s);
    text(s, L - 8, Y(1) + 5, 'η', 'hl-tick', 'end');
    text(s, L - 8, Y(0) + 5, '0', 'hl-tick', 'end');
    text(s, X(0.5), h - 10, 'training step', '', 'middle');
    text(s, X(1), h - B + 20, 'last step', 'hl-tick', 'end');
    el('text', { x: 0, y: 0, transform: 'translate(16 ' + Y(0.5) + ') rotate(-90)', 'text-anchor': 'middle' }, s, 'learning rate');
    el('path', { d: curve(function () { return 1; }, 0, 1, X, Y), class: 'hl-context' }, s);
    el('path', { d: curve(function (x) { return Math.sqrt(tau / (tau + x)); }, 0, 1, X, Y), class: 'hl-extra' }, s);
    el('path', { d: curve(function (x) { return (1 + Math.cos(Math.PI * x)) / 2; }, 0, 1, X, Y), class: 'hl-second' }, s);
    el('path', { d: curve(function (x) { return 1 - x; }, 0, 1, X, Y), class: 'hl-main' }, s);
    text(s, X(0.98), Y(1) - 9, 'constant', '', 'end');
    text(s, X(0.36), Y(0.78), 'cosine', 'hl-second-text');
    text(s, X(0.6), Y(0.48), 'linear', 'hl-main-text');
    text(s, X(0.03), Y(0.3), 'inverse', 'hl-extra-text');
    text(s, X(0.03), Y(0.3) + 18, 'square root', 'hl-extra-text');
  }

  /* ---------- the same compute, split differently ---------- */
  function sameCompute(host, w) {
    var rows = [[1, '1 run at full length'], [5, '5 runs at a fifth of the length'], [10, '10 runs at a tenth of the length']];
    var h = 196, s = svg(host, w, h, 'Three bars of equal length. The first is one full-length run, the second is split into 5 shorter runs, and the third into 10.');
    rows.forEach(function (r, i) {
      var y = 24 + 64 * i, step = w / r[0];
      text(s, 0, y - 8, r[1], 'hl-strong');
      for (var k = 0; k < r[0]; k++) el('rect', { x: k * step + (k ? 2 : 0), y: y, width: step - (k ? 2 : 0) - (k < r[0] - 1 ? 2 : 0), height: 24, rx: 4, class: i ? 'hl-short' : 'hl-long' }, s);
    });
  }

  var FIGS = {
    'fig-regimes': regimes, 'fig-same-length': sameLength, 'fig-sweep': sweep,
    'fig-best-steps': bestSteps, 'fig-schedule-families': schedules, 'fig-same-compute': sameCompute
  };
  /* The two figures with a slider. Both sliders move on a log scale. */
  var still = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var KNOBS = {
    'fig-sweep': { label: 'Highest rate in the sweep', min: -1.7, max: -0.25, value: Math.log10(0.5) - 1.25, text: function (v) { return String(Number(Math.pow(10, v).toPrecision(2))); } },
    'fig-best-steps': { label: 'Steps in every trial', min: Math.log10(2000), max: Math.log10(300000), value: Math.log10(20000), text: function (v) { return commas(Math.round(Math.pow(10, v) / 200) * 200); } }
  };
  function withKnob(fig, host, make, k) {
    var says = fig.querySelector('.fig-says'), knob = null, was = 0, again = 0, grip = null;
    function draw(v) {
      host.textContent = '';
      var t = make(host, host.clientWidth, v), s = host.firstChild;
      if (says.textContent !== t) says.textContent = t;
      if (s.moving && !again) again = window.requestAnimationFrame(function () { again = 0; knob.redraw(); });
      return t;
    }
    was = host.clientWidth;
    knob = fig.knob = TP.slider(fig.querySelector('.fig-knobs'), { label: k.label, min: k.min, max: k.max, value: k.value, text: k.text, draw: draw });
    /* The shaded sweep can also be dragged. The drawing is rebuilt as it moves, so the host listens. */
    host.addEventListener('pointerdown', function (e) {
      var s = host.firstChild;
      if (!s.grip || e.target !== s.grip) return;
      grip = { x: e.clientX, v: knob.goal, per: s.perPx };
      host.setPointerCapture(e.pointerId);
      e.preventDefault();
    });
    host.addEventListener('pointermove', function (e) { if (grip) knob.set(grip.v + (e.clientX - grip.x) * grip.per); });
    ['pointerup', 'pointercancel'].forEach(function (t) { host.addEventListener(t, function () { grip = null; }); });
    if (window.ResizeObserver) new ResizeObserver(function () {
      if (host.clientWidth === was) return;
      was = host.clientWidth;
      window.requestAnimationFrame(function () { knob.redraw(); });
    }).observe(host);
  }
  function boot() {
    Object.keys(FIGS).forEach(function (id) {
      var fig = document.getElementById(id), host = fig && fig.querySelector('.hl-stage'), was = 0;
      if (!host) return;
      if (KNOBS[id]) { withKnob(fig, host, FIGS[id], KNOBS[id]); return; }
      function draw() {
        var w = host.clientWidth;
        if (!w || w === was) return;
        was = w; host.textContent = '';
        FIGS[id](host, w);
      }
      draw();
      if (window.ResizeObserver) new ResizeObserver(function () { window.requestAnimationFrame(draw); }).observe(host);
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
