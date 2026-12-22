/*
 * reading-the-results-isolation.js: how an isolation plot comes out of a quasi-random study (#fig-isolation).
 *
 * One idea: the isolation curve is the lower edge of a cloud of trials. The 100 trials start in the
 * plane of weight decay and learning rate, move vertically to their validation errors, and then only
 * the best trial in each bucket of weight decay is kept and joined up.
 *
 * The trials come from TP.isolation.study (js/lib/isolation.js), a made-up error surface sampled with
 * a scrambled Halton sequence. draw(u) is a pure function of position, so the slider works both ways.
 */
(function () {
  'use strict';
  var TP = window.TP = window.TP || {};
  var NS = 'http://www.w3.org/2000/svg';
  var SEED = 46, SECONDS = 19;
  /* times in seconds at which each change starts and ends */
  var MOVE = [3, 7.5], CUT = [9.5, 11], FADE = [11.5, 13], JOIN = [14.5, 17.5];
  var E_TICKS = [0.25, 0.3, 0.4, 0.5, 0.6];

  function el(tag, attrs, parent, text) {
    var n = document.createElementNS(NS, tag);
    for (var k in attrs) n.setAttribute(k, attrs[k]);
    if (text != null) n.textContent = text;
    if (parent) parent.appendChild(n);
    return n;
  }
  function ease(v) { return v < 0.5 ? 4 * v * v * v : 1 - Math.pow(-2 * v + 2, 3) / 2; }
  function part(t, span) { return ease(Math.max(0, Math.min(1, (t - span[0]) / (span[1] - span[0])))); }
  function power(node, e) {
    node.textContent = '10';
    el('tspan', { dy: '-0.45em', 'font-size': '0.78em' }, node, String(e).replace('-', '\u2212'));
  }

  function init(fig) {
    var I = TP.isolation, trials = I.study({ n: I.N, seed: SEED }), B = 8, plot, player, said = '', timer;
    var stage = fig.querySelector('.rr-stage'), says = fig.querySelector('.rr-says'), bar = fig.querySelector('.rr-controls');

    var pl = document.createElement('div');
    pl.className = 'player';
    bar.appendChild(pl);
    var pick = document.createElement('div');
    pick.className = 'rr-buckets';
    pick.setAttribute('role', 'group');
    pick.setAttribute('aria-label', 'Number of buckets');
    var name = document.createElement('span');
    name.textContent = 'Buckets';
    pick.appendChild(name);
    [4, 8, 16].forEach(function (n) {
      var b = document.createElement('button');
      b.type = 'button'; b.className = 'btn'; b.textContent = n;
      b.setAttribute('aria-pressed', n === B);
      b.addEventListener('click', function () {
        B = n;
        pick.querySelectorAll('button').forEach(function (o) { o.setAttribute('aria-pressed', o === b); });
        layout();
        player.pause();
        player.seek(1);
      });
      pick.appendChild(b);
    });
    bar.appendChild(pick);

    function layout() {
      var w = stage.clientWidth, phone = w < 560, h = phone ? 380 : 420;
      var L = 58, R = 12, T = 34, Bt = 74, base = h - Bt;
      stage.textContent = '';
      var svg = el('svg', { width: w, height: h, viewBox: '0 0 ' + w + ' ' + h, role: 'img', 'aria-label': 'A cloud of 100 trials that turns into an isolation plot of validation error against weight decay' }, stage);
      function X(v) { return L + (w - L - R) * (v - I.V_RANGE[0]) / (I.V_RANGE[1] - I.V_RANGE[0]); }
      function YR(u) { return base - (base - T) * (u - I.U_RANGE[0]) / (I.U_RANGE[1] - I.U_RANGE[0]); }
      function YE(y) { return base - (base - T) * (Math.log(y) - Math.log(0.22)) / (Math.log(0.68) - Math.log(0.22)); }

      var rates = el('g', {}, svg), errors = el('g', {}, svg), i;
      [-5, -4, -3, -2, -1].forEach(function (u) {
        el('line', { class: 'rr-grid', x1: L, x2: w - R, y1: YR(u), y2: YR(u) }, rates);
        power(el('text', { x: L - 8, y: YR(u) + 5, 'text-anchor': 'end' }, rates), u);
      });
      el('text', { class: 'rr-name', transform: 'translate(13 ' + (T + base) / 2 + ') rotate(-90)', 'text-anchor': 'middle' }, rates, 'learning rate');
      E_TICKS.forEach(function (y) {
        el('line', { class: 'rr-grid', x1: L, x2: w - R, y1: YE(y), y2: YE(y) }, errors);
        el('text', { x: L - 8, y: YE(y) + 5, 'text-anchor': 'end' }, errors, y);
      });
      el('text', { class: 'rr-name', transform: 'translate(13 ' + (T + base) / 2 + ') rotate(-90)', 'text-anchor': 'middle' }, errors, 'best validation error');
      el('line', { class: 'rr-axis', x1: L, x2: w - R, y1: base, y2: base }, svg);
      for (i = -7; i <= -1; i++) power(el('text', { x: X(i), y: base + 21, 'text-anchor': i === -1 ? 'end' : 'middle' }, svg), i);
      el('text', { class: 'rr-name', x: (L + w - R) / 2, y: h - 4, 'text-anchor': 'middle' }, svg, 'weight decay');

      var buckets = I.buckets(trials, B), cuts = el('g', {}, svg);
      buckets.forEach(function (b, k) {
        if (k) el('line', { class: 'rr-cut', x1: X(b.v0), x2: X(b.v0), y1: T - 6, y2: base }, cuts);
        el('text', { class: 'rr-count', x: (X(b.v0) + X(b.v1)) / 2, y: base + 42, 'text-anchor': 'middle' }, cuts, b.n);
      });
      el('text', { class: 'rr-count', x: L - 8, y: base + 42, 'text-anchor': 'end' }, cuts, 'trials');

      var best = buckets.map(function (b) { return b.best; }).filter(Boolean);
      var line = el('path', { class: 'rr-curve', pathLength: 1, d: 'M' + best.map(function (t) { return X(t.v).toFixed(1) + ' ' + YE(t.y).toFixed(1); }).join('L') }, svg);
      var dots = trials.slice().sort(function (a, b) { return (best.indexOf(a) >= 0) - (best.indexOf(b) >= 0); }).map(function (t) {
        var g = el('g', {}, svg), win = best.indexOf(t) >= 0;
        if (!t.feasible) el('path', { class: 'rr-bad', d: 'M-4 -4l8 8m0 -8l-8 8' }, g);
        else {
          el('circle', { class: 'rr-back', r: 5 }, g);
          el('circle', { class: 'rr-dot', r: 5 }, g);
          if (!win) el('circle', { class: 'rr-lost', r: 5 }, g);
        }
        return { g: g, t: t, win: win, dot: g.querySelector('.rr-dot'), lost: g.querySelector('.rr-lost'),
          /* stronger blue means a lower error while the vertical axis is still the learning rate */
          shade: t.feasible ? Math.max(0.12, Math.min(1, (0.42 - t.y) / 0.17)) : 1 };
      });
      var fail = el('text', { class: 'rr-fail', x: w - R, y: T - 18, 'text-anchor': 'end' }, svg, 'diverged');

      plot = function (t) {
        var m = part(t, MOVE), c = part(t, CUT), f = part(t, FADE), j = part(t, JOIN);
        rates.style.opacity = Math.max(0, 1 - 2.5 * m);
        errors.style.opacity = Math.max(0, 2.5 * m - 1.5);
        cuts.style.opacity = c;
        dots.forEach(function (d) {
          var y0 = YR(d.t.u), y1 = d.t.feasible ? YE(d.t.y) : T - 4;
          d.g.setAttribute('transform', 'translate(' + X(d.t.v).toFixed(1) + ' ' + (y0 + (y1 - y0) * m).toFixed(1) + ')');
          if (d.dot) d.dot.style.opacity = d.win ? d.shade + (1 - d.shade) * f : d.shade * (1 - f);
          if (d.lost) d.lost.style.opacity = 0.45 * f;
          if (!d.dot) d.g.style.opacity = 1 - 0.6 * f;
        });
        fail.style.opacity = 1;
        line.style.opacity = j ? 1 : 0;
        line.style.strokeDashoffset = 1 - j;
      };
    }

    function story(t) {
      if (t < MOVE[0]) return 'Each dot is one trial, and a stronger blue means a lower validation error. The good trials form a band across the middle.';
      if (t < CUT[0]) return 'Now each trial moves up or down to its validation error and keeps its weight decay. Trials at a similar weight decay spread out because their learning rates differ.';
      if (t < FADE[0]) return 'We cut the weight-decay axis into ' + B + ' buckets.';
      if (t < JOIN[0]) return 'In each bucket we keep the trial with the lowest error, which is usually the one whose learning rate suited it best.';
      if (B === 4) return 'With 4 buckets, each one has about 25 trials, but we only get four points to see the shape with.';
      if (B === 16) return 'With 16 buckets, each one has only 5 to 8 trials. Some of them have no trial near a good learning rate, so the curve gets bumpy.';
      return 'Joining the best trials gives the isolation plot, which roughly follows the bottom edge of the cloud.';
    }

    function draw(u) {
      var t = u * SECONDS, s = story(t);
      plot(t);
      if (s !== said) says.textContent = said = s;
      return s;
    }

    layout();
    player = TP.player(pl, { draw: draw, seconds: function () { return SECONDS; }, watch: stage, label: 'Position in the animation', marks: [MOVE[0] / SECONDS, CUT[0] / SECONDS, JOIN[0] / SECONDS] });
    fig.rr = { player: player, trials: trials };
    if (window.ResizeObserver) {
      var was = stage.clientWidth;
      new ResizeObserver(function () {
        if (stage.clientWidth === was) return;
        was = stage.clientWidth;
        clearTimeout(timer);
        timer = setTimeout(function () { layout(); player.redraw(); }, 60);
      }).observe(stage);
    }
  }

  function boot() { var f = document.getElementById('fig-isolation'); if (f && TP.player && TP.isolation) init(f); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
