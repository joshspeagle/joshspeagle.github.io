/*
 * reading-the-results-density.js: how many trials land in the good region (#fig-density).
 *
 * One idea: with a few trials, only one or two of them land near the best settings. The slider adds
 * the trials of one quasi-random study in the order they would have run. The trials come from Toy S
 * (js/lib/toyS.js), whose lowest possible error is 0.23, with learning rate and weight decay both varied.
 */
(function () {
  'use strict';
  var TP = window.TP = window.TP || {};
  var NS = 'http://www.w3.org/2000/svg';
  var SEED = 1, MOST = 80, GOOD = 0.26, U = [-5, -1];

  function el(tag, attrs, parent, text) {
    var n = document.createElementNS(NS, tag);
    for (var k in attrs) n.setAttribute(k, attrs[k]);
    if (text != null) n.textContent = text;
    if (parent) parent.appendChild(n);
    return n;
  }

  function init(fig) {
    var trials = TP.toyS.sampleStudy({ n: MOST, seed: SEED, uRange: U, vRange: [-7, -1] });
    var stage = fig.querySelector('.rr-stage'), input = fig.querySelector('input'), out = fig.querySelector('output');
    var says = fig.querySelector('.rr-says'), marks = [], timer;

    function layout() {
      var w = stage.clientWidth, h = 300, L = 58, R = 12, T = 30, base = h - 48;
      stage.textContent = '';
      var svg = el('svg', { width: w, height: h, viewBox: '0 0 ' + w + ' ' + h, role: 'img', 'aria-label': 'Best validation error against learning rate, one point per trial, with the good region shaded' }, stage);
      function X(u) { return L + (w - L - R) * (u - U[0]) / (U[1] - U[0]); }
      function Y(y) { return base - (base - T) * (Math.log(y) - Math.log(0.215)) / (Math.log(0.75) - Math.log(0.215)); }
      el('rect', { class: 'rr-good', x: L, y: Y(GOOD), width: w - L - R, height: base - Y(GOOD) }, svg);
      el('text', { class: 'rr-good-name', x: L + 8, y: base - 9 }, svg, 'good region');
      [0.3, 0.4, 0.5, 0.6].forEach(function (y) {
        el('line', { class: 'rr-grid', x1: L, x2: w - R, y1: Y(y), y2: Y(y) }, svg);
        el('text', { x: L - 8, y: Y(y) + 5, 'text-anchor': 'end' }, svg, y);
      });
      el('line', { class: 'rr-axis', x1: L, x2: w - R, y1: base, y2: base }, svg);
      for (var i = U[0]; i <= U[1]; i++) {
        var t = el('text', { x: X(i), y: base + 21, 'text-anchor': i === U[1] ? 'end' : 'middle' }, svg, '10');
        el('tspan', { dy: '-0.45em', 'font-size': '0.78em' }, t, '\u2212' + -i);
      }
      el('text', { class: 'rr-name', x: (L + w - R) / 2, y: h - 4, 'text-anchor': 'middle' }, svg, 'learning rate');
      el('text', { class: 'rr-name', transform: 'translate(13 ' + (T + base) / 2 + ') rotate(-90)', 'text-anchor': 'middle' }, svg, 'best validation error');
      el('text', { class: 'rr-fail', x: X(-1.5) - 12, y: 17, 'text-anchor': 'end' }, svg, 'diverged');
      marks = trials.map(function (q) {
        if (!q.feasible) return el('path', { class: 'rr-bad', d: 'M' + (X(q.u) - 4) + ' 8l8 8m0 -8l-8 8' }, svg);
        return el('circle', { class: q.y < GOOD ? 'rr-dot' : 'rr-lost', cx: X(q.u), cy: Y(q.y), r: 5 }, svg);
      });
    }
    function draw() {
      var n = +input.value, seen = trials.slice(0, n);
      var hits = seen.filter(function (q) { return q.y < GOOD; }).length;
      marks.forEach(function (m, k) { m.style.display = k < n ? '' : 'none'; });
      out.textContent = n;
      says.textContent = hits + ' of the ' + n + ' trials ' + (hits === 1 ? 'is' : 'are') + ' in the good region.';
    }
    layout(); draw();
    input.addEventListener('input', draw);
    if (window.ResizeObserver) {
      var was = stage.clientWidth;
      new ResizeObserver(function () {
        if (stage.clientWidth === was) return;
        was = stage.clientWidth;
        clearTimeout(timer);
        timer = setTimeout(function () { layout(); draw(); }, 60);
      }).observe(stage);
    }
  }

  function boot() { var f = document.getElementById('fig-density'); if (f && TP.toyS) init(f); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
