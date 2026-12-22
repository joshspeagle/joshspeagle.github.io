/*
 * p08-clipping.js: how many steps a clipping threshold catches (#fig-clipping, Part 7 #clipping).
 *
 * One idea: a threshold just above the typical gradient norm only catches the spikes, and a lower one
 * shortens nearly every step. The norms are the simulated series of js/lib/clipping.js (seed 226). The
 * histogram on the right shares the vertical axis of the series, so one line marks the threshold in both.
 */
(function () {
  'use strict';
  var TP = window.TP = window.TP || {};
  var NS = 'http://www.w3.org/2000/svg', SEED = 226, LO = 0.2, HI = 60;
  function el(tag, attrs, parent, text) {
    var n = document.createElementNS(NS, tag);
    for (var k in attrs) n.setAttribute(k, attrs[k]);
    if (text != null) n.textContent = text;
    if (parent) parent.appendChild(n);
    return n;
  }
  function init(fig) {
    var stage = fig.querySelector('.clip-stage'), says = fig.querySelector('.fig-says');
    var M = TP.clipping, ser = M.series(M.draws(SEED)), p90 = M.quantile(ser.sorted, 0.9), parts, knob, was;

    function layout() {
      var w = stage.clientWidth, phone = w < 640, h = phone ? 280 : 320, L = 42, side = phone ? 62 : 150, gap = phone ? 10 : 18;
      var R = w - side - gap, top = 26, bot = h - 40, n = ser.norms.length, i;
      function Y(v) { return bot - (bot - top) * Math.log(Math.max(LO, Math.min(HI, v)) / LO) / Math.log(HI / LO); }
      stage.textContent = '';
      var s = el('svg', { width: w, height: h, viewBox: '0 0 ' + w + ' ' + h, role: 'img', 'aria-label': 'Gradient norm at each of 5,000 steps with a histogram of the same norms, and a clipping threshold across both' }, stage);
      [1, 10].forEach(function (v) {
        el('line', { x1: L, x2: w, y1: Y(v), y2: Y(v), class: 'over-grid' }, s);
        el('text', { x: L - 9, y: Y(v) + 5, 'text-anchor': 'end' }, s, v);
      });
      /* one vertical stroke per pixel column, from the lowest to the highest norm in it */
      var cols = Math.floor(R - L), d = '';
      for (i = 0; i < cols; i++) {
        var a = Infinity, b = 0;
        for (var k = Math.floor(i * n / cols); k < Math.floor((i + 1) * n / cols); k++) { a = Math.min(a, ser.norms[k]); b = Math.max(b, ser.norms[k]); }
        d += 'M' + (L + i + 0.5) + ',' + Y(a).toFixed(1) + 'V' + (Y(b) - 0.8).toFixed(1);
      }
      var bins = '', most = Math.max.apply(null, ser.bins.map(function (q) { return q.count; }));
      ser.bins.forEach(function (q) {
        if (q.x1 <= LO || q.x0 >= HI || !q.count) return;
        bins += 'M' + (R + gap) + ',' + Y(q.x1).toFixed(1) + 'h' + (side * q.count / most).toFixed(1) + 'V' + (Y(q.x0) - 1).toFixed(1) + 'H' + (R + gap) + 'Z';
      });
      var low = el('g', {}, s), high = el('g', { class: 'clip-high' }, s);
      var c1 = el('rect', { x: 0, width: w }, el('clipPath', { id: 'clip-low' }, s)), c2 = el('rect', { x: 0, y: 0, width: w }, el('clipPath', { id: 'clip-high' }, s));
      low.setAttribute('clip-path', 'url(#clip-low)'); high.setAttribute('clip-path', 'url(#clip-high)');
      [low, high].forEach(function (g) { el('path', { d: d, class: 'clip-norm' }, g); el('path', { d: bins, class: 'clip-bar' }, g); });
      el('text', { x: 0, y: 14, class: 'over-name' }, s, 'gradient norm');
      el('text', { x: (L + R) / 2, y: h - 4, 'text-anchor': 'middle' }, s, 'training step');
      [0, 2500, 5000].forEach(function (t) { el('text', { x: L + (R - L) * t / n, y: bot + 20, 'text-anchor': t === 5000 ? 'end' : t ? 'middle' : 'start' }, s, t.toLocaleString('en-US')); });
      el('text', { x: R + gap, y: bot + 20 }, s, 'how often');
      var line = el('line', { x1: L, x2: w, class: 'clip-line' }, s), name = el('text', { x: R - 6, 'text-anchor': 'end', class: 'clip-name' }, s, 'threshold');
      var grip = el('circle', { cx: L, r: 8, class: 'clip-grip' }, s);
      parts = { h: h, top: top, bot: bot, draw: function (c) {
        var y = Y(c);
        line.setAttribute('y1', y); line.setAttribute('y2', y); grip.setAttribute('cy', y); name.setAttribute('y', y - 9);
        c1.setAttribute('y', y); c1.setAttribute('height', h); c2.setAttribute('height', y);
      } };
    }
    function draw(v) {
      var c = Math.exp(v), st = M.stats(ser, c), pct = Math.round(100 * st.clipped);
      parts.draw(c);
      var t = 'At this threshold, ' + (pct ? pct + '%' : 'fewer than 1%') + ' of the steps are clipped, and the average step is ' + Math.round(100 * st.meanMult) + '% of its original size. ' +
        (st.clipped > 0.5 ? 'We might as well lower the learning rate.' : st.clipped > 0.2 ? 'Quite a few ordinary steps are now shorter than they should be.' : 'Most ordinary steps are left alone.');
      if (says.textContent !== t) says.textContent = t;
      return t;
    }
    layout(); was = stage.clientWidth;
    knob = fig.knob = TP.slider(fig.querySelector('.fig-knobs'), { label: 'Clipping threshold', min: Math.log(0.3), max: Math.log(30), value: Math.log(p90), text: function (v) { return Math.exp(v).toFixed(v < 2.3 ? 2 : 1); }, draw: draw });
    /* the line can be dragged up and down as well */
    var held = false;
    function at(e) { return Math.log(LO) + (parts.bot - (e.clientY - stage.getBoundingClientRect().top)) / (parts.bot - parts.top) * Math.log(HI / LO); }
    stage.addEventListener('pointerdown', function (e) {
      if (Math.abs(at(e) - knob.goal) > 0.4 || (e.pointerType === 'touch' && !e.target.classList.contains('clip-grip'))) return;
      held = true; stage.setPointerCapture(e.pointerId); e.preventDefault();
    });
    stage.addEventListener('pointermove', function (e) { if (held) knob.set(at(e)); });
    ['pointerup', 'pointercancel'].forEach(function (t) { stage.addEventListener(t, function () { held = false; }); });
    if (window.ResizeObserver) new ResizeObserver(function () {
      if (stage.clientWidth !== was) { was = stage.clientWidth; window.requestAnimationFrame(function () { layout(); knob.redraw(); }); }
    }).observe(stage);
  }
  function boot() { var f = document.getElementById('fig-clipping'); if (f && TP.slider && TP.clipping) init(f); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
