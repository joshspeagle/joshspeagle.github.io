/*
 * optimizer-step-sim.js: the toy valley shared by the figures in Workshop A.
 *
 * The loss is s (100 x^2 + z^2) / 2, where z runs along the valley floor, x runs across it, and s
 * multiplies the whole loss. Every run starts at z = -10, x = 1. The update rules follow the
 * Playbook's appendix, with exact gradients and constant learning rates.
 */
(function () {
  'use strict';
  var TP = window.TP = window.TP || {};
  var MU = [1, 100], START = [-10, 1], TARGET = 1;

  /* rule: {name: 'sgd' | 'momentum' | 'adam', lr, gamma}. Returns the path [[z, x], ...] and the
     first step after which the loss stays below s * TARGET (Infinity if that never happens). */
  function run(rule, s, steps) {
    var th = START.slice(), m = [0, 0], v = [0, 0], path = [START.slice()], last = 0;
    var b1 = 0.9, b2 = 0.999, eps = 1e-8;
    for (var t = 1; t <= steps; t++) {
      var bias = Math.sqrt(1 - Math.pow(b2, t)) / (1 - Math.pow(b1, t));
      for (var i = 0; i < 2; i++) {
        var g = s * MU[i] * th[i];
        if (rule.name === 'sgd') th[i] -= rule.lr * g;
        else if (rule.name === 'momentum') { m[i] = rule.gamma * m[i] + g; th[i] -= rule.lr * m[i]; }
        else {
          m[i] = b1 * m[i] + (1 - b1) * g;
          v[i] = b2 * v[i] + (1 - b2) * g * g;
          th[i] -= rule.lr * bias * m[i] / (Math.sqrt(v[i]) + eps);
        }
      }
      path.push(th.slice());
      var loss = (MU[0] * th[0] * th[0] + MU[1] * th[1] * th[1]) / 2;
      if (!(loss < 1e8)) return { path: path, steps: Infinity };
      if (loss >= TARGET) last = t;
      else if (t - last > 300) break;
    }
    return { path: path, steps: last >= steps ? Infinity : last + 1 };
  }

  var NS = 'http://www.w3.org/2000/svg';
  function el(tag, attrs, parent, text) {
    var n = document.createElementNS(NS, tag);
    for (var k in attrs) n.setAttribute(k, attrs[k]);
    if (text != null) n.textContent = text;
    if (parent) parent.appendChild(n);
    return n;
  }
  function line(pts) {
    return 'M' + pts.map(function (q) { return q[0].toFixed(1) + ',' + q[1].toFixed(1); }).join('L');
  }

  /* Draws the valley to scale inside parent, with its floor at height cy. Returns the map from
     weights to pixels. */
  function valley(parent, w, cy, half) {
    var k = w / 12.9;
    function at(p) { return [(p[0] + 10.7) * k, cy - p[1] * k]; }
    var id = 'os-clip-' + Math.random().toString(36).slice(2), c = el('clipPath', { id: id }, parent);
    el('rect', { x: 0, y: cy - half, width: w, height: 2 * half, rx: 4 }, c);
    var g = el('g', { 'clip-path': 'url(#' + id + ')' }, parent);
    el('rect', { x: 0, y: cy - half, width: w, height: 2 * half, class: 'os-ground' }, g);
    [100, 50, 20, 5].forEach(function (L) {
      var r = Math.sqrt(2 * L), o = at([0, 0]);
      el('ellipse', { cx: o[0], cy: o[1], rx: r * k, ry: r * k / 10, class: 'os-contour' }, g);
    });
    var o = at([0, 0]);
    el('path', { d: 'M' + (o[0] - 5) + ',' + (o[1] - 5) + 'l10,10m0,-10l-10,10', class: 'os-min' }, parent);
    at.k = k;
    return at;
  }

  /* Calls draw(width) now and whenever the width of host changes. */
  function onWidth(host, draw) {
    var was = 0, timer = 0;
    function go() { var w = host.clientWidth; if (w && w !== was) { was = w; draw(w); } }
    go();
    if (window.ResizeObserver) new ResizeObserver(function () { clearTimeout(timer); timer = setTimeout(go, 60); }).observe(host);
  }

  TP.optStep = { run: run, el: el, line: line, valley: valley, onWidth: onWidth, START: START };
})();
