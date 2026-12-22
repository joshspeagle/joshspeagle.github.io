/*
 * p08-overshoot.js: gradient descent on a one-dimensional bowl (#fig-overshoot, Part 7 #mechanism).
 *
 * One idea: a step on mu theta^2 / 2 multiplies the distance from the bottom by 1 - eta mu, so the
 * weight settles when eta < 2 / mu and flies out of the bowl when eta > 2 / mu.
 *
 * Exact arithmetic without noise, from theta = -2, for 12 steps. The left panel shows the steps on the
 * bowl and the right panel shows the same weight against step.
 */
(function () {
  'use strict';
  var TP = window.TP = window.TP || {};
  var NS = 'http://www.w3.org/2000/svg', START = -2, STEPS = 12, WIDE = 3.2;
  function el(tag, attrs, parent, text) {
    var n = document.createElementNS(NS, tag);
    for (var k in attrs) n.setAttribute(k, attrs[k]);
    if (text != null) n.textContent = text;
    if (parent) parent.appendChild(n);
    return n;
  }
  function path(p) { return 'M' + p.map(function (q) { return q[0].toFixed(1) + ',' + q[1].toFixed(1); }).join('L'); }

  function init(fig) {
    var stage = fig.querySelector('.over-stage'), says = fig.querySelector('.fig-says'), host = fig.querySelector('.fig-knobs');
    var mu = 4, muTo = 4, eta = 0.2, knob, raf = 0, last = 0, id = 0;
    var still = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    function panel(w, h, label) {
      var s = el('svg', { width: w, height: h, viewBox: '0 0 ' + w + ' ' + h, role: 'img', 'aria-label': label }, stage);
      s.clip = 'over-clip-' + (id = 1 - id);
      return s;
    }
    function draw() {
      var W = stage.clientWidth, phone = W < 640, gap = 32, w = phone ? W : (W - gap) / 2, h = phone ? 230 : 290, top = 26, bot = h - 40, i;
      var th = [START];
      for (i = 0; i < STEPS; i++) th.push(th[i] * (1 - eta * mu));
      stage.textContent = '';
      /* the bowl, with the same vertical scale for both curvatures */
      var a = panel(w, h, 'The bowl-shaped loss with the steps of gradient descent on it'), high = 2 * WIDE * WIDE;
      function X(v) { return 8 + (w - 16) * (v + WIDE) / (2 * WIDE); }
      function Y(v) { return bot - (bot - top) * 0.5 * mu * v * v / high; }
      el('rect', { x: 0, y: top - 6, width: w, height: bot - top + 16 }, el('clipPath', { id: a.clip }, a));
      var g = el('g', { 'clip-path': 'url(#' + a.clip + ')' }, a), bowl = [];
      for (i = 0; i <= 120; i++) { var v = -WIDE + 2 * WIDE * i / 120; bowl.push([X(v), Y(v)]); }
      el('path', { d: path(bowl), class: 'over-bowl' }, g);
      el('path', { d: path(th.map(function (v) { return [X(v), Y(v)]; })), class: 'over-trail' }, g);
      th.forEach(function (v, i) { el('circle', { cx: X(v), cy: Y(v), r: i ? 5 : 7, class: i ? 'over-dot' : 'over-start' }, g); });
      el('text', { x: 0, y: 14, class: 'over-name' }, a, 'loss');
      el('text', { x: X(START) - 12, y: Y(START) + 5, 'text-anchor': 'end' }, a, 'start');
      el('text', { x: w / 2, y: h - 8, 'text-anchor': 'middle' }, a, 'weight');
      /* the same weight against step */
      var b = panel(w, h, 'The weight at each step'), L = 30, mid = (top + bot) / 2;
      function S(t) { return L + (w - L - 10) * t / STEPS; }
      function V(v) { return mid - (bot - top) / 2 * v / WIDE; }
      el('rect', { x: 0, y: top - 6, width: w, height: bot - top + 12 }, el('clipPath', { id: b.clip }, b));
      [-2, 0, 2].forEach(function (v) {
        el('line', { x1: L, x2: w - 10, y1: V(v), y2: V(v), class: v ? 'over-grid' : 'over-floor' }, b);
        el('text', { x: L - 9, y: V(v) + 5, 'text-anchor': 'end' }, b, String(v).replace('-', '\u2212'));
      });
      el('text', { x: w - 10, y: V(0) - 8, 'text-anchor': 'end' }, b, 'bottom of the bowl');
      g = el('g', { 'clip-path': 'url(#' + b.clip + ')' }, b);
      el('path', { d: path(th.map(function (v, t) { return [S(t), V(v)]; })), class: 'over-trail' }, g);
      th.forEach(function (v, i) { el('circle', { cx: S(i), cy: V(v), r: i ? 5 : 7, class: i ? 'over-dot' : 'over-start' }, g); });
      [0, 4, 8, 12].forEach(function (t) { el('text', { x: S(t), y: bot + 20, 'text-anchor': 'middle' }, b, t); });
      el('text', { x: 0, y: 14, class: 'over-name' }, b, 'weight');
      el('text', { x: (L + w) / 2, y: h - 4, 'text-anchor': 'middle' }, b, 'training step');

      var p = eta * mu, t = p < 0.98 ? 'Each step covers part of the distance to the bottom, so the weight slides in from one side.'
        : p < 1.02 ? 'The first step lands almost exactly on the bottom.'
        : p < 1.98 ? 'Each step overshoots the bottom but ends up closer to it than the last one, so the weight still settles.'
        : p < 2.02 ? 'This is right at the limit, so the weight keeps hopping between the two sides without getting any closer.'
        : 'Each step ends up farther from the bottom than the last one, so the weight flies out of the bowl.';
      t = 'With this curvature, the limit is ' + (2 / muTo).toFixed(1) + '. ' + t;
      if (says.textContent !== t) says.textContent = t;
      return t;
    }
    TP.choice(host, 'Shape of the bowl', [[4, 'Steep bowl (\u03bc = 4)'], [2, 'Gentle bowl (\u03bc = 2)']], 4, function (v) {
      muTo = v; last = window.performance.now();
      if (still) { mu = v; knob.redraw(); return; }
      function tick(now) {
        mu += (muTo - mu) * (1 - Math.exp(-Math.min(50, now - last) / 140)); last = now;
        if (Math.abs(mu - muTo) < 0.004) mu = muTo;
        knob.redraw();
        raf = mu === muTo ? 0 : window.requestAnimationFrame(tick);
      }
      if (!raf) raf = window.requestAnimationFrame(tick);
    });
    knob = fig.knob = TP.slider(host, { label: 'Learning rate', min: 0.05, max: 1.2, value: 0.2, text: function (v) { return v.toFixed(2); }, draw: function (v) { eta = v; return draw(); } });
    var was = stage.clientWidth;
    if (window.ResizeObserver) new ResizeObserver(function () {
      if (stage.clientWidth !== was) { was = stage.clientWidth; window.requestAnimationFrame(knob.redraw); }
    }).observe(stage);
  }
  function boot() { var f = document.getElementById('fig-overshoot'); if (f && TP.slider) init(f); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
