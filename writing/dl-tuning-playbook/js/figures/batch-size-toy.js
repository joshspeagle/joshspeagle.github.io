/*
 * batch-size-toy.js: the toy problem and toy GPU behind every computed figure on the batch-size page.
 *
 * Training problem: a quadratic loss with 200 independent directions, curvatures h_i = 1/i, every
 * weight starting at 1, and per-example gradient variance NOISE / i. For SGD with a constant
 * learning rate, the expected loss after t steps has a closed form, so nothing is sampled:
 *   E[w_i^2] = a^t + (lr^2 v_i / B) (1 - a^t) / (1 - a),   a = (1 - lr h_i)^2.
 * steps(B) is the fewest steps in which the expected loss reaches TARGET, over all learning rates.
 *
 * Toy GPU: time per step t(B) = 0.1 (1 + (B / 512)^4)^(1/4) seconds, which is flat for small
 * batches and proportional to B for large ones. Batches above 4,096 do not fit in its memory.
 */
(function () {
  'use strict';
  var TP = window.TP = window.TP || {};
  var NS = 'http://www.w3.org/2000/svg';
  var DIM = 200, NOISE = 4, TARGET = 0.05, memo = {};

  function loss(B, lr, t) {
    var s = 0;
    for (var i = 1; i <= DIM; i++) {
      var a = (1 - lr / i) * (1 - lr / i), p = Math.pow(a, t);
      s += (p + lr * lr * NOISE / i / B * (1 - p) / (1 - a)) / i;
    }
    return s / 2;
  }
  function stepsAt(B, lr) {
    var hi = 2;
    while (loss(B, lr, hi) > TARGET) { hi *= 2; if (hi > 2e5) return Infinity; }
    var lo = hi / 2;
    while (hi - lo > 0.01 * lo / 10) { var m = (lo + hi) / 2; if (loss(B, lr, m) > TARGET) lo = m; else hi = m; }
    return hi;
  }
  /* {steps, lr}: the fastest constant learning rate for batch size B, by golden-section search */
  function best(B) {
    if (memo[B]) return memo[B];
    var g = 0.618034, a = Math.log(Math.min(0.5, 0.0015 * B)), b = Math.log(1.99);
    var c = b - g * (b - a), d = a + g * (b - a), fc = stepsAt(B, Math.exp(c)), fd = stepsAt(B, Math.exp(d));
    for (var k = 0; k < 16; k++) {
      if (fc <= fd) { b = d; d = c; fd = fc; c = b - g * (b - a); fc = stepsAt(B, Math.exp(c)); }
      else { a = c; c = d; fc = fd; d = a + g * (b - a); fd = stepsAt(B, Math.exp(d)); }
    }
    memo[B] = { lr: Math.exp((a + b) / 2), steps: Math.min(fc, fd) };
    return memo[B];
  }
  /* best(B).steps for any B, read off a quarter-octave grid on log axes so that a slider can use it */
  function stepsNear(B) {
    var u = 4 * Math.log2(B), i = Math.floor(u + 1e-9), f = u - i, a = best(Math.pow(2, i / 4)).steps;
    return f < 1e-6 ? a : a * Math.pow(best(Math.pow(2, (i + 1) / 4)).steps / a, f);
  }
  /* the learning rate with the lowest loss after exactly t steps */
  function bestLr(B, t) {
    var lr = 0, low = Infinity;
    for (var x = Math.log(0.01); x < Math.log(1.99); x += 0.01) { var v = loss(B, Math.exp(x), t); if (v < low) { low = v; lr = Math.exp(x); } }
    return lr;
  }
  function stepTime(B) { return 0.1 * Math.pow(1 + Math.pow(B / 512, 4), 0.25); }

  /* ---- small drawing helpers shared by this page's figures ---- */
  function el(name, attrs, parent, str) {
    var e = document.createElementNS(NS, name);
    for (var k in attrs) e.setAttribute(k, attrs[k]);
    if (str != null) e.textContent = str;
    if (parent) parent.appendChild(e);
    return e;
  }
  function path(p) { return p.map(function (q, i) { return (i ? 'L' : 'M') + q[0].toFixed(1) + ',' + q[1].toFixed(1); }).join(''); }
  function log(d0, d1, r0, r1) { return function (v) { return r0 + (r1 - r0) * Math.log(v / d0) / Math.log(d1 / d0); }; }
  function num(v) { return Math.round(v).toLocaleString('en-US'); }

  /* Runs draw(width) now and whenever the width of the host changes. */
  function fit(host, draw) {
    var was = 0;
    function go() { var w = Math.floor(host.clientWidth); if (w && w !== was) { was = w; draw(w); } }
    go();
    if (window.ResizeObserver) new ResizeObserver(function () { window.requestAnimationFrame(go); }).observe(host);
  }

  TP.batchToy = { TARGET: TARGET, loss: loss, best: best, stepsAt: stepsAt, stepsNear: stepsNear, bestLr: bestLr, stepTime: stepTime, el: el, path: path, log: log, num: num, fit: fit };
})();
