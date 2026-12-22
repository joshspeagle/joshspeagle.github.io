/*
 * starting-a-project-figures.js: the two computed figures in "Starting a new project".
 *
 * #fig-tiny-batch trains a small network on the same eight examples twice, once with the correct
 * loss and once with a bug that the reader picks. #fig-checkpoint draws simulated validation curves and
 * compares the last step with the best checkpoint over 50 runs.
 */
(function () {
  'use strict';
  var NS = 'http://www.w3.org/2000/svg';

  function uniform(s) {
    return function () {
      s |= 0; s = s + 0x6D2B79F5 | 0;
      var t = Math.imul(s ^ s >>> 15, 1 | s);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }
  function normal(u) {
    return function () { return Math.sqrt(-2 * Math.log(1 - u())) * Math.cos(2 * Math.PI * u()); };
  }
  function fill(n, f) { var a = []; for (var i = 0; i < n; i++) a.push(f(i)); return a; }

  function el(tag, attrs, parent, text) {
    var n = document.createElementNS(NS, tag);
    for (var k in attrs) n.setAttribute(k, attrs[k]);
    if (text != null) n.textContent = text;
    if (parent) parent.appendChild(n);
    return n;
  }
  function path(pts) {
    return 'M' + pts.map(function (q) { return q[0].toFixed(1) + ',' + q[1].toFixed(1); }).join('L');
  }
  function canvas(stage, h, label) {
    var w = stage.clientWidth;
    stage.textContent = '';
    return { w: w, h: h, svg: el('svg', { width: w, height: h, viewBox: '0 0 ' + w + ' ' + h, role: 'img', 'aria-label': label }, stage) };
  }
  /* Redraw when the width changes, since both figures are laid out in screen pixels. */
  function onResize(stage, draw) {
    if (!window.ResizeObserver) return;
    var was = stage.clientWidth, timer = 0;
    new ResizeObserver(function () {
      if (stage.clientWidth === was) return;
      was = stage.clientWidth;
      clearTimeout(timer);
      timer = setTimeout(draw, 60);
    }).observe(stage);
  }

  /* ---- the tiny-batch test ---- */
  var IN = 16, HID = 32, OUT = 10, EX = 8, STEPS = 200, LR = 0.003;

  function softmax(z) {
    var m = Math.max.apply(null, z), e = z.map(function (v) { return Math.exp(v - m); });
    var s = e.reduce(function (a, b) { return a + b; });
    return e.map(function (v) { return v / s; });
  }

  /* One hidden tanh layer trained with Adam. Returns the loss before each step.
     params: W (HID x IN), b (HID), V (OUT x HID), c (OUT), stored flat by row. */
  function trainTiny(bug) {
    var twice = bug === 'softmax', rate = bug === 'slow' ? LR / 300 : LR, shuffle = uniform(9);
    var u = uniform(1), g = normal(u), i, j, k, n, t, s;
    var X = [], y = [];
    for (n = 0; n < EX; n++) { X.push(fill(IN, g)); y.push(Math.floor(u() * OUT)); }
    if (bug === 'empty') X = X.map(function (r) { return r.map(function () { return 0; }); });
    var W = fill(HID * IN, function () { return g() / Math.sqrt(IN); }), b = fill(HID, function () { return 0; });
    var V = fill(OUT * HID, function () { return 0.3 * g() / Math.sqrt(HID); }), c = fill(OUT, function () { return 0; });
    var P = [W, b, V, c];
    function zeros() { return P.map(function (p) { return p.map(function () { return 0; }); }); }
    var M = zeros(), S = zeros(), losses = [];
    for (t = 1; t <= STEPS + 1; t++) {
      var G = zeros(), loss = 0;
      if (bug === 'labels') for (n = EX - 1; n > 0; n--) { j = Math.floor(shuffle() * (n + 1)); s = y[n]; y[n] = y[j]; y[j] = s; }
      for (n = 0; n < EX; n++) {
        var h = [], z = [], d;
        for (j = 0; j < HID; j++) { s = b[j]; for (i = 0; i < IN; i++) s += W[j * IN + i] * X[n][i]; h.push(Math.tanh(s)); }
        for (k = 0; k < OUT; k++) { s = c[k]; for (j = 0; j < HID; j++) s += V[k * HID + j] * h[j]; z.push(s); }
        var p = softmax(z), q = twice ? softmax(p) : p;
        loss -= Math.log(q[y[n]]) / EX;
        var r = q.map(function (v, m) { return v - (m === y[n] ? 1 : 0); });
        if (twice) {
          var dot = 0;
          for (k = 0; k < OUT; k++) dot += r[k] * p[k];
          d = p.map(function (v, m) { return v * (r[m] - dot); });
        } else d = r;
        for (k = 0; k < OUT; k++) { G[3][k] += d[k] / EX; for (j = 0; j < HID; j++) G[2][k * HID + j] += d[k] * h[j] / EX; }
        for (j = 0; j < HID; j++) {
          s = 0;
          for (k = 0; k < OUT; k++) s += d[k] * V[k * HID + j];
          s *= 1 - h[j] * h[j];
          G[1][j] += s / EX;
          for (i = 0; i < IN; i++) G[0][j * IN + i] += s * X[n][i] / EX;
        }
      }
      losses.push(loss);
      for (var a = 0; a < P.length; a++) for (i = 0; i < P[a].length; i++) {
        M[a][i] = 0.9 * M[a][i] + 0.1 * G[a][i];
        S[a][i] = 0.999 * S[a][i] + 0.001 * G[a][i] * G[a][i];
        P[a][i] -= rate * (M[a][i] / (1 - Math.pow(0.9, t))) / (Math.sqrt(S[a][i] / (1 - Math.pow(0.999, t))) + 1e-8);
      }
    }
    return losses;
  }

  /* The bugs the reader can switch on: [name, button, label on the curve, what the figure says]. */
  var BUGS = [
    ['softmax', 'Softmax applied twice', 'softmax applied twice', 'The loss falls for a while and then stops at 1.46, which is as low as it can go with a second softmax.'],
    ['labels', 'Labels shuffled at every step', 'labels shuffled', 'The network can\'t memorize labels that keep moving, so the loss never gets close to zero.'],
    ['empty', 'Inputs are all zeros', 'inputs all zero', 'Every example looks the same, so the best the network can do is learn how common each class is.'],
    ['slow', 'Learning rate 300 times too low', 'learning rate too low', 'Nothing is broken here. The loss is going down, but so slowly that 200 steps aren\'t enough to see it.']
  ];

  function tinyBatch(fig) {
    var stage = fig.querySelector('.sp-stage'), says = fig.querySelector('.fig-says');
    var good = trainTiny(null), runs = {}, now = BUGS[0], bad = runs.softmax = trainTiny('softmax'), from = bad, mix = 1, raf = 0, last = 0;
    var still = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    fig.losses = { good: good, bad: bad };
    says.textContent = now[3];
    function shown() { var e = mix * mix * (3 - 2 * mix); return bad.map(function (v, i) { return from[i] + (v - from[i]) * e; }); }
    function draw() {
      var c = canvas(stage, 300, 'Training loss against step for working code and for the selected bug'), svg = c.svg, b = shown();
      var L = 40, R = 12, T = 28, B = 44, top = 2.75;
      function X(t) { return L + (c.w - L - R) * t / STEPS; }
      function Y(v) { return c.h - B - (c.h - B - T) * v / top; }
      [0, 1, 2].forEach(function (v) {
        el('line', { x1: L, x2: c.w - R, y1: Y(v), y2: Y(v), class: 'sp-grid' }, svg);
        el('text', { x: L - 8, y: Y(v) + 5, 'text-anchor': 'end' }, svg, v);
      });
      [0, 50, 100, 150, 200].forEach(function (t) {
        el('text', { x: X(t), y: c.h - B + 20, 'text-anchor': t === STEPS ? 'end' : 'middle' }, svg, t);
      });
      el('text', { x: (L + c.w - R) / 2, y: c.h - 4, 'text-anchor': 'middle' }, svg, 'training step');
      el('line', { x1: L, x2: c.w - R, y1: Y(Math.log(OUT)), y2: Y(Math.log(OUT)), class: 'sp-ref' }, svg);
      el('text', { x: c.w - R, y: Y(Math.log(OUT)) - 9, 'text-anchor': 'end' }, svg, 'guessing evenly, ln 10 = 2.30');
      el('text', { x: 0, y: 14 }, svg, 'training loss');
      function curve(rows, cls) { el('path', { d: path(rows.map(function (v, t) { return [X(t), Y(v)]; })), class: cls }, svg); }
      curve(b, 'sp-bad');
      curve(good, 'sp-main');
      el('text', { x: c.w - R, y: Y(b[STEPS]) + (b[STEPS] > 1.7 ? (now[0] === 'labels' ? 44 : 24) : -13), 'text-anchor': 'end', class: 'sp-t-bad' }, svg, now[2]);
      el('text', { x: c.w - R, y: Y(good[STEPS]) - 13, 'text-anchor': 'end', class: 'sp-t-main' }, svg, 'working code');
    }
    function tick(t) {
      mix = Math.min(1, mix + Math.min(50, t - last) / 800);
      last = t;
      draw();
      raf = mix < 1 ? window.requestAnimationFrame(tick) : 0;
    }
    window.TP.choice(fig.querySelector('.fig-knobs'), 'What is wrong with the code', BUGS.map(function (q) { return [q[0], q[1]]; }), 'softmax', function (k) {
      from = shown();
      now = BUGS.filter(function (q) { return q[0] === k; })[0];
      bad = runs[k] = runs[k] || trainTiny(k);
      says.textContent = now[3];
      mix = still ? 1 : 0;
      if (still) { draw(); return; }
      last = window.performance.now();
      if (!raf) raf = window.requestAnimationFrame(tick);
    });
    draw();
    onResize(stage, draw);
    fig.trainTiny = trainTiny;
  }

  /* ---- the best checkpoint against the last step ---- */
  var RUNS = 50, EVERY = 1000, LAST = 20000, SIGMA = 0.006, FROM = 4000;

  function trend(t) { return 0.20 + 0.72 * Math.exp(-t / 1200); }
  function simulate() {
    var g = normal(uniform(5));
    return fill(RUNS, function () {
      var v = fill(LAST / EVERY, function (i) { return trend((i + 1) * EVERY) + SIGMA * g(); });
      var best = v.indexOf(Math.min.apply(null, v));
      return { v: v, best: best };
    });
  }

  function checkpoint(fig) {
    var stage = fig.querySelector('.sp-stage'), runs = simulate(), at = 0;
    /* Open on the run whose last step is the least lucky, which the caption says. */
    runs.forEach(function (r, i) { if (r.v[r.v.length - 1] > runs[at].v[r.v.length - 1]) at = i; });
    fig.runs = runs;
    var jitter = uniform(3), dx = fill(RUNS, function () { return 2 * jitter() - 1; });

    function draw() {
      var c = canvas(stage, 320, 'Validation error for one run, beside the last and best values from 50 runs'), svg = c.svg;
      var phone = c.w < 560, L = 46, T = 30, B = 46, strips = phone ? 116 : 230, gap = phone ? 14 : 34;
      var R = c.w - strips - gap, lo = 0.178, hi = 0.24;
      function X(t) { return L + (R - L) * (t - FROM) / (LAST - FROM); }
      function Y(v) { return c.h - B - (c.h - B - T) * (v - lo) / (hi - lo); }
      [0.18, 0.2, 0.22].forEach(function (v) {
        el('line', { x1: L, x2: c.w, y1: Y(v), y2: Y(v), class: 'sp-grid' }, svg);
        el('text', { x: L - 8, y: Y(v) + 5, 'text-anchor': 'end' }, svg, v.toFixed(2));
      });
      (phone ? [5000, 20000] : [5000, 10000, 15000, 20000]).forEach(function (t) {
        el('text', { x: X(t), y: c.h - B + 20, 'text-anchor': t === LAST ? 'end' : 'middle' }, svg, t.toLocaleString('en-US'));
      });
      el('text', { x: (L + R) / 2, y: c.h - 4, 'text-anchor': 'middle' }, svg, 'training step');

      el('text', { x: 0, y: 14 }, svg, 'validation error');

      var run = runs[at], n = run.v.length, pts = [];
      run.v.forEach(function (v, i) { if ((i + 1) * EVERY >= FROM) pts.push([X((i + 1) * EVERY), Y(v)]); });
      el('path', { d: path(pts), class: 'sp-run' }, svg);
      pts.forEach(function (q) { el('circle', { cx: q[0], cy: q[1], r: 2.5, class: 'sp-eval' }, svg); });

      var cols = [R + gap + strips * 0.25, R + gap + strips * 0.75], half = strips * 0.17;
      runs.forEach(function (r, i) {
        if (i === at) return;
        el('circle', { cx: cols[0] + dx[i] * half, cy: Y(r.v[n - 1]), r: 3.5, class: 'sp-last sp-faint' }, svg);
        el('circle', { cx: cols[1] + dx[i] * half, cy: Y(r.v[r.best]), r: 3.5, class: 'sp-best sp-faint' }, svg);
      });
      var a = [X(LAST), Y(run.v[n - 1])], b = [X((run.best + 1) * EVERY), Y(run.v[run.best])];
      el('circle', { cx: a[0], cy: a[1], r: 6, class: 'sp-last' }, svg);
      el('circle', { cx: b[0], cy: b[1], r: 6, class: 'sp-best' }, svg);
      el('circle', { cx: cols[0], cy: a[1], r: 6, class: 'sp-last' }, svg);
      el('circle', { cx: cols[1], cy: b[1], r: 6, class: 'sp-best' }, svg);
      el('text', { x: cols[0], y: c.h - B + 20, 'text-anchor': 'middle', class: 'sp-t-last' }, svg, phone ? 'last' : 'last step');
      el('text', { x: cols[1], y: c.h - B + 20, 'text-anchor': 'middle', class: 'sp-t-main' }, svg, phone ? 'best' : 'best checkpoint');
      el('text', { x: (cols[0] + cols[1]) / 2, y: c.h - 4, 'text-anchor': 'middle' }, svg, RUNS + ' runs');
    }

    var btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'btn small';
    btn.textContent = 'Show another run';
    btn.addEventListener('click', function () { at = (at + 1) % RUNS; draw(); });
    fig.querySelector('.sp-controls').appendChild(btn);
    draw();
    onResize(stage, draw);
  }

  function boot() {
    var a = document.getElementById('fig-tiny-batch'), b = document.getElementById('fig-checkpoint');
    if (a) tinyBatch(a);
    if (b) checkpoint(b);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
