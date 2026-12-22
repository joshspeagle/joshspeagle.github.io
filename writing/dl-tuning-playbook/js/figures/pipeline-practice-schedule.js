/*
 * pipeline-practice-schedule.js: one simulated run evaluated on a timer and every fixed number of
 * steps (#fig-clocks, Workshop B #step-clock).
 *
 * The run and its noise come from js/lib/clock.js with the restart switched off: 10 steps per second,
 * dropping to 3 between 1,000 s and 1,600 s, evaluated every 25 s or every 250 steps. Both rows read
 * the same validation curve. Seed 8 is drawn first because the two schedules disagree there. The
 * buttons draw new seeds from 1001 on and keep count of how often the best checkpoint falls inside the
 * slowdown. Over seeds 1 to 1,000 that is 172 runs with the timer and 57 with the step schedule.
 */
(function () {
  'use strict';
  var TP = window.TP = window.TP || {};
  var NS = 'http://www.w3.org/2000/svg', SEED = 8, FROM = 4000, TO = 20000, LO = 0.213, HI = 0.241;

  function el(tag, attrs, parent, str) {
    var n = document.createElementNS(NS, tag);
    for (var k in attrs) n.setAttribute(k, attrs[k]);
    if (str != null) n.textContent = str;
    if (parent) parent.appendChild(n);
    return n;
  }
  function commas(v) { return String(v).replace(/\B(?=(\d{3})+$)/g, ','); }

  function init(stage) {
    var fig = stage.closest('figure'), says = fig.querySelector('.fig-says'), bar = fig.querySelector('.fig-knobs');
    var still = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var next = 1001, runs = 0, inside = [0, 0], from = null, mix = 1, raf = 0, last = 0;
    function simulate(seed) {
      var run = TP.clock.stepClock({ preempt: false, seed: seed });
      return { run: run, rows: [
        { name: 'Evaluating every 25 seconds', cls: 'timer', evals: run.timeEvals(0) },
        { name: 'Evaluating every 250 steps', cls: 'steps', evals: run.stepEvals(0) }
      ].map(function (r) { r.best = r.evals.reduce(function (a, b) { return b.loss < a.loss ? b : a; }); return r; }) };
    }
    var now = simulate(SEED), run = now.run, rows = now.rows;

    /* The new measurements replace the old ones by sliding to their places. */
    function more(n) {
      var d = run.derived, fresh;
      for (var i = 0; i < n; i++) {
        fresh = simulate(next++); runs++;
        fresh.rows.forEach(function (r, k) { if (r.best.step >= d.atSlowFrom && r.best.step <= d.atSlowTo) inside[k]++; });
      }
      from = rows; rows = fresh.rows; mix = still ? 1 : 0;
      says.textContent = runs === 1 ? 'In this new run, ' + (inside[0] && inside[1] ? 'both schedules pick' : inside[0] ? 'only the timer picks' : inside[1] ? 'only the step schedule picks' : 'neither schedule picks') + ' a checkpoint from the slow stretch.'
        : 'In ' + runs + ' new runs' + ', the best checkpoint landed in the slow stretch ' +
        times(inside[0]) + ' with the timer and ' + times(inside[1]) + ' with the step schedule.';
      last = window.performance.now();
      if (still) render(); else if (!raf) raf = window.requestAnimationFrame(tick);
    }
    function times(n) { return n === 1 ? 'once' : n === 2 ? 'twice' : n === 0 ? 'no times' : n + ' times'; }
    function tick(t) {
      mix = Math.min(1, mix + Math.min(50, t - last) / 700); last = t;
      render();
      raf = mix < 1 ? window.requestAnimationFrame(tick) : 0;
    }
    [[1, 'Another run'], [100, '100 more runs']].forEach(function (o) {
      var b = document.createElement('button');
      b.type = 'button'; b.className = 'btn'; b.textContent = o[1];
      b.addEventListener('click', function () { more(o[0]); });
      bar.appendChild(b);
    });
    fig.clocks = { more: more };

    function render() {
      var W = stage.clientWidth, phone = W < 560, h = phone ? 130 : 150, head = 26, gap = 22, top = 22;
      var H = top + 2 * (head + h) + gap + 42, L = 22, R = 10;
      var X = function (s) { return L + (W - L - R) * (s - FROM) / (TO - FROM); };
      stage.textContent = '';
      var svg = el('svg', { width: W, height: H, viewBox: '0 0 ' + W + ' ' + H, role: 'img',
        'aria-label': 'Validation loss against step for the same run under two evaluation schedules' }, stage);
      var a = run.derived.atSlowFrom, b = run.derived.atSlowTo;
      el('rect', { x: X(a), y: top, width: X(b) - X(a), height: H - top - 42, class: 'pps-slow' }, svg);
      el('text', { x: (X(a) + X(b)) / 2, y: 14, 'text-anchor': 'middle', class: 'pps-note' }, svg, 'machine slows down');
      var e = mix * mix * (3 - 2 * mix);
      function part(a, b) { return a + (b - a) * e; }
      rows.forEach(function (r, k) {
        var old = from && mix < 1 ? from[k] : r;
        var y0 = top + k * (head + h + gap), y1 = y0 + head;
        var Y = function (v) { return y1 + h * (HI - v) / (HI - LO); };
        el('text', { x: L, y: y0 + 16, class: 'pps-name pps-' + r.cls + '-text' }, svg, r.name);
        el('path', { d: 'M' + L + ',' + y1 + 'V' + (y1 + h) + 'H' + (W - R), class: 'pps-axis' }, svg);
        var d = [];
        for (var s = FROM; s <= TO; s += 200) d.push(X(s).toFixed(1) + ',' + Y(run.noiseFree(s, 0)).toFixed(1));
        el('path', { d: 'M' + d.join('L'), class: 'pps-true' }, svg);
        r.evals.forEach(function (q, i) {
          if (q.step >= FROM) el('circle', { cx: X(q.step), cy: Y(part(old.evals[i].loss, q.loss)), r: phone ? 2.6 : 3.4, class: 'pps-dot pps-' + r.cls }, svg);
        });
        var bx = X(part(old.best.step, r.best.step)), by = Y(part(old.best.loss, r.best.loss)), late = bx > W - 150;
        el('circle', { cx: bx, cy: by, r: 8, class: 'pps-ring pps-' + r.cls }, svg);
        el('text', { x: bx + (late ? -14 : 14), y: by + 14, 'text-anchor': late ? 'end' : 'start', class: 'pps-best' }, svg, 'best: step ' + commas(Math.round(part(old.best.step, r.best.step))));
        var yl = el('text', { 'text-anchor': 'middle', class: 'pps-note', transform: 'translate(13,' + (y1 + h / 2) + ') rotate(-90)' }, svg, 'validation loss');
        yl.setAttribute('aria-hidden', 'true');
      });
      [5000, 10000, 15000, 20000].forEach(function (s) {
        el('text', { x: X(s), y: H - 26, 'text-anchor': s === TO ? 'end' : 'middle', class: 'pps-note' }, svg, commas(s));
      });
      el('text', { x: (L + W - R) / 2, y: H - 6, 'text-anchor': 'middle', class: 'pps-note' }, svg, 'training step');
    }
    render();
    if (window.ResizeObserver) {
      var was = stage.clientWidth;
      new ResizeObserver(function () { if (stage.clientWidth !== was) { was = stage.clientWidth; render(); } }).observe(stage);
    }
  }
  var stage = document.querySelector('#fig-clocks .pps-stage');
  if (stage && TP.clock) init(stage);
})();
