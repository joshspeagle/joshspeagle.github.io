/*
 * p01-checkpoint.js: simplified checkpoint-selection figure for Part 1 (#fig-checkpoint).
 * Shows one simulated 20,000-step run under two regimes (noisy plateau vs. late overfitting)
 * with a single "New run" seed button and zero playback/table chrome.
 */
(function () {
  'use strict';
  var TP = window.TP = window.TP || {};
  var ID = 'fig-checkpoint';
  var STEPS = 20000;
  var INTERVAL = 1000;
  var N = STEPS / INTERVAL;

  function trend(step, regime) {
    var base = 0.20 + 0.72 * Math.exp(-step / 1200);
    if (regime === 'overfit' && step > 7000) {
      return base + 0.036 * Math.pow((step - 7000) / 13000, 1.35);
    }
    return base;
  }

  function apply(values) {
    var seed = values.seed || 88;
    var regime = values.regime || 'plateau';
    var rng = TP.prng.create(TP.prng.deriveSeed(seed, 'p01-ckpt'));
    var sigma = regime === 'overfit' ? 0.004 : 0.006;

    var evals = [];
    var bestIdx = 0;
    for (var i = 1; i <= N; i++) {
      var step = i * INTERVAL;
      var val = trend(step, regime) + sigma * rng.normal();
      evals.push({ key: 'e' + i, step: step, value: val });
      if (val < evals[bestIdx].value) bestIdx = i - 1;
    }

    var smooth = [];
    for (var s = 1000; s <= STEPS; s += 250) {
      smooth.push({ key: 's' + s, step: s, value: trend(s, regime) });
    }

    var best = evals[bestIdx];
    var last = evals[evals.length - 1];
    return {
      regime: regime,
      seed: seed,
      evals: evals,
      smooth: smooth,
      best: best,
      last: last,
      gap: Math.max(0, last.value - best.value)
    };
  }

  var pa = null, cur = null, curCtx = { hold: false };

  function drawA(p) {
    var s = cur, C = TP.chart;
    if (!s) return;
    var X = function (r) { return r.step; };
    var Y = function (r) { return r.value; };

    C.line(p, s.smooth, X, Y, { role: 'context', series: 'underlying', dash: 'trail', key: 'smooth' });
    C.line(p, s.evals, X, Y, { role: 'model', series: 'run', key: 'run' });

    var earlier = s.evals.slice(0, s.evals.length - 1);
    C.markers(p, earlier, X, Y, { role: 'model', series: 'run', key: function (d) { return d.key; } });
    C.markers(p, [s.last], X, Y, { role: 'model', series: 'run', fill: 'open', key: s.last.key });
    C.ring(p, s.best.step, s.best.value, { role: 'model', series: 'run', key: s.best.key });

    var items = [];
    if (s.best.step === s.last.step) {
      items.push({
        id: 'best', text: 'best = last checkpoint', role: 'model', series: 'run', tone: 'ink',
        feature: { type: 'point', x: s.best.step, y: s.best.value, r: 10 },
        phone: { text: 'best = last' }
      });
    } else {
      items.push({
        id: 'best', text: 'best checkpoint', role: 'model', series: 'run', tone: 'ink',
        feature: { type: 'point', x: s.best.step, y: s.best.value, r: 10 },
        phone: { text: 'best' }
      });
      items.push({
        id: 'last', text: 'last checkpoint', role: 'model', series: 'run', tone: 'ink',
        feature: { type: 'point', x: s.last.step, y: s.last.value, r: 5.5 },
        phone: { text: 'last' }
      });
    }
    C.place(p, items, curCtx);
  }

  function build(f) {
    pa = TP.chart.panel(f.panels, {
      describe: 'validation error across 20,000 training steps',
      xDomain: [0, 20000],
      yDomain: [0.16, 0.56],
      xTicks: [0, 5000, 10000, 15000, 20000],
      xFormat: function (v) { return TP.fmt.int(v); },
      yTicks: [0.2, 0.3, 0.4, 0.5],
      yFormat: function (v) { return v.toFixed(1); },
      xLabel: 'training step',
      yLabel: 'validation error',
      grid: 'y',
      aspect: function (w, phone) { return phone ? 0.72 : 0.40; },
      maxHeight: function (w, phone) { return phone ? 260 : 300; },
      margin: function (w, phone) { return phone ? { t: 12, r: 16, b: 44, l: 52 } : { t: 12, r: 28, b: 44, l: 60 }; }
    });
    pa.update(drawA);
  }

  function draw(state, ctx) {
    if (!pa) build(ctx.fig);
    cur = state;
    curCtx = ctx || { hold: false };
    pa.update();
  }

  function readout(s) {
    var f3 = function (v) { return v.toFixed(3); };
    if (s.best.step === s.last.step) {
      return 'Best and last checkpoints coincide at step ' + TP.fmt.int(s.best.step) + ' (' + f3(s.best.value) + ').';
    }
    return 'Best checkpoint is at step ' + TP.fmt.int(s.best.step) + ' (' + f3(s.best.value) + '), which is ' +
      f3(s.gap) + ' lower than the final checkpoint (' + f3(s.last.value) + ').';
  }

  document.addEventListener('tp:ready', function () {
    var el = document.getElementById(ID);
    if (!el || !TP.fig || !TP.chart) return;
    TP.fig(el, {
      kind: 'fixed',
      seed: 88,
      params: {
        regime: {
          type: 'choice',
          default: 'plateau',
          domain: ['plateau', 'overfit'],
          labels: { plateau: 'Noisy plateau', overfit: 'Late overfitting' },
          change: 'cut',
          ghost: false,
          label: 'Run behavior',
          control: 'segment'
        },
        seed: { default: 88, label: 'New run' }
      },
      apply: apply,
      draw: draw,
      readout: readout
    });
  });
})();
