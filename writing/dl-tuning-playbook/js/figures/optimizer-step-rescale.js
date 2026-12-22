/*
 * optimizer-step-rescale.js: steps needed against learning rate when the loss is multiplied by a
 * constant (#fig-update-rules). SGD's curve slides to smaller learning rates and Adam's stays put.
 */
(function () {
  'use strict';
  var S = window.TP.optStep, el = S.el, line = S.line, MAX = 3000;

  /* Learning rates are spaced evenly in log10, and a run that diverges or needs over MAX steps is dropped. */
  function curve(name, s, lo, hi) {
    var out = [];
    for (var e = lo; e <= hi + 1e-9; e += 0.03) {
      var n = S.run({ name: name, lr: Math.pow(10, e) }, s, MAX).steps;
      if (n < Infinity) out.push([e, n]);
    }
    return out;
  }
  function best(c) { return c.reduce(function (a, b) { return b[1] < a[1] ? b : a; }); }
  function tidy(e) { var v = Math.pow(10, e); return String(Number(v.toPrecision(2))); }

  function init(fig) {
    var host = fig.querySelector('.os-stage'), input = fig.querySelector('input'), out = fig.querySelector('output');
    var LIMIT = Math.log10(2 / 100), before = curve('sgd', 1, -3.2, LIMIT - 0.002), W = 0;
    /* end the curve just inside the limit, where the last stable runs are */
    function sgd(s) { var d = Math.log10(s); return curve('sgd', s, -3.2 - d, LIMIT - d - 0.002); }

    function draw(w) {
      W = w || W;
      var s = Math.pow(10, +input.value), phone = W < 560, h = phone ? 350 : 380;
      out.textContent = s < 10 ? s.toFixed(1).replace('.0', '') : Math.round(s);
      host.textContent = '';
      var svg = el('svg', { width: W, height: h, viewBox: '0 0 ' + W + ' ' + h, role: 'img', 'aria-label': 'Steps needed against learning rate for SGD and Adam with the loss multiplied by ' + out.textContent }, host);
      var L = phone ? 44 : 58, R = 12, Tp = 40, Bt = 48, x0 = -5.3, x1 = 0.3, y0 = 1, y1 = Math.log10(MAX);
      function X(e) { return L + (W - L - R) * (e - x0) / (x1 - x0); }
      function Y(n) { return h - Bt - (h - Bt - Tp) * (Math.log10(n) - y0) / (y1 - y0); }
      function P(c) { return line(c.map(function (q) { return [X(q[0]), Y(q[1])]; })); }
      [10, 100, 1000].forEach(function (n) {
        el('line', { x1: L, x2: W - R, y1: Y(n), y2: Y(n), class: 'os-grid' }, svg);
        el('text', { x: L - 8, y: Y(n) + 5, class: 'os-t', 'text-anchor': 'end' }, svg, n);
      });
      [-5, -4, -3, -2, -1, 0].forEach(function (e) {
        el('text', { x: X(e), y: h - Bt + 20, class: 'os-t', 'text-anchor': 'middle' }, svg, e === -5 ? '10⁻⁵' : e === -4 ? '10⁻⁴' : Math.pow(10, e));
      });
      el('text', { x: (L + W - R) / 2, y: h - 6, class: 'os-t', 'text-anchor': 'middle' }, svg, 'learning rate');
      el('text', { x: 0, y: 16, class: 'os-t' }, svg, 'steps needed');

      var a = sgd(s), b = curve('adam', s, -3.008, 0.2), ba = best(a), bb = best(b);
      if (s > 1.3) {
        el('path', { d: P(before), class: 'os-before' }, svg);
        if (s > 6) el('text', { x: X(before[0][0]), y: Tp - 6, class: 'os-t', 'text-anchor': 'middle' }, svg, 'SGD before');
      }
      el('path', { d: P(a), class: 'os-c-sgd' }, svg);
      el('path', { d: P(b), class: 'os-c-adam' }, svg);
      el('circle', { cx: X(ba[0]), cy: Y(ba[1]), r: 6, class: 'os-b-sgd' }, svg);
      el('circle', { cx: X(bb[0]), cy: Y(bb[1]), r: 6, class: 'os-b-adam' }, svg);
      el('text', { x: Math.max(X(ba[0]) + 10, L + 150), y: Y(ba[1]) + 24, class: 'os-t-blue', 'text-anchor': 'end' }, svg, 'SGD, best at ' + tidy(ba[0]));
      el('text', { x: W - R, y: Y(bb[1]) + 26, class: 'os-t-orange', 'text-anchor': 'end' }, svg, 'Adam, best at ' + tidy(bb[0]));
    }
    input.addEventListener('input', function () { draw(); });
    S.onWidth(host, draw);
  }

  function start() { var f = document.getElementById('fig-update-rules'); if (f) init(f); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
