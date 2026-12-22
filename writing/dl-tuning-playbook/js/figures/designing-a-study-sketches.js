/*
 * designing-a-study-sketches.js: the two sketches on page 5, drawn at the width of the page so
 * that their text keeps its size on a phone.
 *
 *   #fig-scale  twenty learning rates spaced evenly on a linear scale and on a log scale
 *   #fig-window five trials spread evenly over a range that the reader sets
 */
(function () {
  'use strict';
  var NS = 'http://www.w3.org/2000/svg';
  function el(tag, attrs, parent, text) {
    var n = document.createElementNS(NS, tag);
    for (var k in attrs) n.setAttribute(k, attrs[k]);
    if (text != null) n.textContent = text;
    if (parent) parent.appendChild(n);
    return n;
  }
  function board(stage, w, h, label) {
    return el('svg', { width: w, height: h, viewBox: '0 0 ' + w + ' ' + h, role: 'img', 'aria-label': label }, stage);
  }

  function scale(stage) {
    var w = stage.clientWidth, h = 214, L = 20, R = 20, N = 20;
    var svg = board(stage, w, h, 'Twenty learning rates from 0.00001 to 0.1. Even spacing puts 18 of them above 0.01, and even spacing in the logarithm puts 5 in every factor of ten.');
    function X(e) { return L + (w - L - R) * (e + 5) / 4; }
    var lin = [], log = [];
    for (var i = 0; i < N; i++) { lin.push(Math.log10(1e-5 + (0.1 - 1e-5) * (i + 0.5) / N)); log.push(-5 + 4 * (i + 0.5) / N); }
    [[lin, 62, 'Evenly spaced learning rates', 'das-dot-2'], [log, 146, 'Evenly spaced on a log scale', 'das-dot']].forEach(function (row) {
      el('text', { x: L, y: row[1] - 26, class: 'das-name' }, svg, row[2]);
      el('path', { d: 'M' + X(-5) + ',' + row[1] + 'H' + X(-1), class: 'das-axis' }, svg);
      for (var e = -5; e <= -1; e++) el('path', { d: 'M' + X(e) + ',' + (row[1] - 5) + 'v10', class: 'das-axis' }, svg);
      row[0].forEach(function (v) { el('circle', { cx: X(v), cy: row[1], r: 5, class: row[3] }, svg); });
    });
    el('text', { x: X(-1), y: 88, class: 'das-tick', 'text-anchor': 'end' }, svg, '18 of 20 trials above 0.01');
    ['0.00001', '0.0001', '0.001', '0.01', '0.1'].forEach(function (t, i) {
      el('text', { x: X(i - 5), y: 172, class: 'das-tick', 'text-anchor': i === 0 ? 'start' : i === 4 ? 'end' : 'middle', dx: i === 0 ? -14 : i === 4 ? 8 : 0 }, svg, t);
    });
    el('text', { x: w / 2, y: 206, class: 'das-tick', 'text-anchor': 'middle' }, svg, 'learning rate');
  }

  /* ---- five trials in a range that the reader sets ---- */
  var BEST = 0.6;
  function loss(x) { var d = (x - BEST) / 0.13; return d * d / (1 + d * d); }
  function verdict(a, b, best) {
    var gap = loss(best);
    if (BEST < a || BEST > b) return 'The best learning rate isn\'t in the range, so adding more trials wouldn\'t find it.';
    if (gap > 0.12) return 'The best learning rate is in the range, but the trials are so far apart that they step over it.';
    return 'The best learning rate is in the range, and one of the trials lands close to it.';
  }
  function windows(fig, stage) {
    var says = fig.querySelector('.fig-says'), host = fig.querySelector('.fig-knobs'), lo, hi, a = 0.06, b = 0.34, pick;
    var PRE = { narrow: [0.06, 0.34], right: [0.32, 0.86], wide: [0, 1] };
    function draw() {
      var w = stage.clientWidth, h = 250, base = 188, top = 16, i, d = [], best = null;
      function X(x) { return 14 + (w - 28) * x; }
      function Y(x) { return base - (base - top - 14) * loss(x); }
      stage.textContent = '';
      var svg = board(stage, w, h, 'Validation loss against learning rate, with five trials spread evenly over the shaded range');
      el('rect', { x: X(a), y: top, width: X(b) - X(a), height: base - top + 14, class: 'das-window' }, svg);
      for (i = 0; i <= 160; i++) d.push(X(i / 160).toFixed(1) + ',' + Y(i / 160).toFixed(1));
      el('path', { d: 'M' + d.join('L'), class: 'das-curve' }, svg);
      for (i = 0; i < 5; i++) { var x = a + (b - a) * (i + 0.5) / 5; if (best === null || loss(x) < loss(best)) best = x; }
      if (base - Y(best) > 9) {
        el('path', { d: 'M' + X(BEST) + ',' + base + 'H' + X(best), class: 'das-low' }, svg);
        el('path', { d: 'M' + X(best) + ',' + (Y(best) + 8) + 'V' + base, class: 'das-miss' }, svg);
      }
      for (i = 0; i < 5; i++) { x = a + (b - a) * (i + 0.5) / 5; el('circle', { cx: X(x), cy: Y(x), r: 6.5, class: 'das-dot' }, svg); }
      el('path', { d: 'M' + X(0) + ',' + (base + 14) + 'H' + X(1), class: 'das-axis' }, svg);
      [[a, lo], [b, hi]].forEach(function (e) {
        el('path', { d: 'M' + X(e[0]) + ',' + top + 'V' + (base + 14), class: 'das-edge' }, svg);
        el('circle', { cx: X(e[0]), cy: base + 14, r: 8, class: 'das-grip' }, svg);
      });
      el('text', { x: w / 2, y: h - 8, class: 'das-tick', 'text-anchor': 'middle' }, svg, 'learning rate (log scale)');
      stage.at = function (px) { return (px - 14) / (w - 28); };
      var t = verdict(a, b, best);
      if (says.textContent !== t) says.textContent = t;
      return t;
    }
    function pct(v) { return ''; }
    pick = window.TP.choice(host, 'Ranges to start from', [['narrow', 'Too narrow'], ['right', 'About right'], ['wide', 'Too wide']], 'narrow', function (k) {
      lo.set(PRE[k][0], true); hi.set(PRE[k][1], true);
    });
    lo = window.TP.slider(host, { label: 'Lowest rate', min: 0, max: 1, value: a, text: pct, draw: function (v, g) { a = Math.min(v, hi ? hi.value - 0.05 : 1); return draw(); } });
    hi = window.TP.slider(host, { label: 'Highest rate', min: 0, max: 1, value: b, text: pct, draw: function (v, g) { b = Math.max(v, lo.value + 0.05); return draw(); } });
    fig.window2 = { lo: lo, hi: hi };
    /* Either edge of the range can be dragged on the drawing. */
    var held = null;
    function at(e) { return stage.at(e.clientX - stage.getBoundingClientRect().left); }
    stage.addEventListener('pointerdown', function (e) {
      var x = at(e), near = Math.abs(x - a) < Math.abs(x - b) ? lo : hi, v = near === lo ? a : b;
      if (Math.abs(x - v) * stage.clientWidth > 24) return;
      held = near; pick.mark(null);
      stage.setPointerCapture(e.pointerId); e.preventDefault();
    });
    stage.addEventListener('pointermove', function (e) {
      if (!held) return;
      var x = at(e);
      held.set(held === lo ? Math.min(x, hi.goal - 0.05) : Math.max(x, lo.goal + 0.05));
    });
    ['pointerup', 'pointercancel'].forEach(function (t) { stage.addEventListener(t, function () { held = null; }); });
    [].forEach.call(host.querySelectorAll('input'), function (r, i) {
      r.addEventListener('input', function () {
        pick.mark(null);
        if (i === 0 && lo.goal > hi.goal - 0.05) lo.set(hi.goal - 0.05);
        if (i === 1 && hi.goal < lo.goal + 0.05) hi.set(lo.goal + 0.05);
      });
    });
    var was = stage.clientWidth;
    if (window.ResizeObserver) new ResizeObserver(function () { if (stage.clientWidth !== was) { was = stage.clientWidth; requestAnimationFrame(draw); } }).observe(stage);
  }

  function boot() {
    [['fig-scale', scale]].forEach(function (f) {
      var fig = document.getElementById(f[0]), stage = fig && fig.querySelector('.das-stage');
      if (!stage) return;
      var was = 0;
      function draw() { if (stage.clientWidth === was) return; was = stage.clientWidth; stage.textContent = ''; f[1](stage); }
      draw();
      if (window.ResizeObserver) new ResizeObserver(function () { requestAnimationFrame(draw); }).observe(stage);
    });
    var win = document.getElementById('fig-window');
    if (win) windows(win, win.querySelector('.das-stage'));
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
