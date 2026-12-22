/*
 * finishing-up-horizon.js: figure fig-horizon, a learning rate chosen for the next step against one
 * planned for the whole run.
 *
 * The toy is gradient descent on a quadratic loss with six independent directions, starting one unit
 * from the minimum in each, with independent noise added to every gradient. For each direction we
 * track the expected squared distance A from the minimum, which obeys
 *   A <- (1 - eta h)^2 A + eta^2 s2,
 * so every curve is an exact expectation and there is no random sampling.
 */
(function () {
  'use strict';
  var TP = window.TP = window.Blog = window.TP || window.Blog || {};
  var H = [1, 0.3, 0.1, 0.03, 0.01, 0.003], S2 = 0.1, N = 1000, FLOOR = 0.005;
  var NS = 'http://www.w3.org/2000/svg';

  function lossOf(A) { return A.reduce(function (s, a, i) { return s + 0.5 * H[i] * a; }, 0); }
  function run(rate) {
    var A = H.map(function () { return 1; }), loss = [lossOf(A)], lr = [];
    for (var t = 0; t < N; t++) {
      var e = rate(t, A);
      lr.push(e);
      A = A.map(function (a, i) { return a * Math.pow(1 - e * H[i], 2) + e * e * S2; });
      loss.push(lossOf(A));
    }
    lr.push(lr[N - 1]);
    return { loss: loss, lr: lr };
  }
  /* The rate that gives the lowest expected loss after one more step. */
  function nextStep(t, A) {
    var a = 0, b = 0;
    A.forEach(function (v, i) { a += H[i] * H[i] * v; b += H[i] * H[i] * H[i] * v + H[i] * S2; });
    return a / b;
  }
  /* The linear decay to zero with the lowest expected loss at step N, from 201 starting rates. */
  function bestPlan() {
    var best = null;
    for (var k = 0; k <= 200; k++) {
      var e0 = 0.02 * Math.pow(50, k / 200);
      var r = run(function (t) { return e0 * (1 - t / N); });
      if (!best || r.loss[N] < best.loss[N]) { best = r; best.start = e0; }
    }
    return best;
  }

  function el(name, attrs, parent, text) {
    var e = document.createElementNS(NS, name);
    for (var k in attrs) e.setAttribute(k, attrs[k]);
    if (text != null) e.textContent = text;
    if (parent) parent.appendChild(e);
    return e;
  }
  /* Between two whole steps, a straight line on the logarithmic axes. */
  function at(row, t) {
    var i = Math.min(N - 1, Math.floor(t));
    if (t === i || row[i + 1] <= 0) return row[i];
    return row[i] * Math.pow(row[i + 1] / row[i], Math.log(t / i) / Math.log((i + 1) / i));
  }
  function ease(v) { return v * v * (3 - 2 * v); }

  function init(fig) {
    var stage = fig.querySelector('.fin-stage'), says = fig.querySelector('.fin-says'), controls = fig.querySelector('.fin-controls');
    var greedy, plan, cross, uCross, done = {};
    /* length: the number of steps the run is planned for */
    function solve(length) {
      N = length;
      FLOOR = N > 1000 ? 0.0005 : 0.005;
      if (!done[N]) {
        var g = run(nextStep), p = bestPlan(), c = 1;
        while (c < N && p.loss[c] >= g.loss[c]) c++;
        done[N] = [g, p, c];
      }
      greedy = done[N][0]; plan = done[N][1]; cross = done[N][2]; uCross = Math.log(cross) / Math.log(N);
    }
    solve(1000);
    TP.choice(controls, 'Length of the run', [[100, '100 steps'], [1000, '1,000 steps'], [10000, '10,000 steps']], 1000, function (n) {
      solve(n); layout(); player.pause(); player.seek(1);
    });
    var bar = document.createElement('div');
    bar.className = 'player';
    controls.appendChild(bar);
    var view, player, said = '';

    /* Position to step. Playback follows the log axis and rests where the two losses meet. */
    function stepAt(u) {
      var x = u < 0.55 ? uCross * ease(u / 0.55) : u < 0.66 ? uCross : u < 0.95 ? uCross + (1 - uCross) * ease((u - 0.66) / 0.29) : 1;
      return Math.max(1, Math.min(N, Math.pow(N, x)));
    }

    function layout() {
      var w = stage.clientWidth, phone = w < 560;
      stage.textContent = '';
      var L = 58, R = phone ? 12 : 24, T1 = 30, H1 = phone ? 190 : 220, G = 52, H2 = phone ? 120 : 140, B = 44;
      var h = T1 + H1 + G + H2 + B, T2 = T1 + H1 + G;
      var svg = el('svg', { width: w, height: h, viewBox: '0 0 ' + w + ' ' + h, role: 'img', 'aria-label': 'Loss and learning rate against training step for the two ways of choosing the learning rate' }, stage);
      function X(t) { return L + (w - L - R) * Math.log(t) / Math.log(N); }
      function scale(top, height, lo, hi) {
        return function (v) { return top + height * (Math.log(hi) - Math.log(Math.max(lo, v))) / (Math.log(hi) - Math.log(lo)); };
      }
      var Y1 = scale(T1, H1, FLOOR, 1), Y2 = scale(T2, H2, 0.005, 1);
      [[Y1, FLOOR < 0.001 ? [0.001, 0.01, 0.1, 1] : [0.01, 0.1, 1]], [Y2, [0.01, 0.1, 1]]].forEach(function (p) {
        p[1].forEach(function (v) {
          el('line', { x1: L, x2: w - R, y1: p[0](v), y2: p[0](v), class: 'fin-grid' }, svg);
          el('text', { x: L - 8, y: p[0](v) + 5, 'text-anchor': 'end' }, svg, v);
        });
      });
      [T1 + H1, T2 + H2].forEach(function (y) { el('line', { x1: L, x2: w - R, y1: y, y2: y, class: 'fin-axis' }, svg); });
      [1, 10, 100, 1000, 10000].filter(function (t) { return t <= N; }).forEach(function (t) {
        el('text', { x: X(t), y: T2 + H2 + 18, 'text-anchor': t === N ? 'end' : 'middle' }, svg, t.toLocaleString('en-US'));
      });
      el('text', { x: (L + w - R) / 2, y: h - 6, 'text-anchor': 'middle' }, svg, 'training step');
      el('text', { x: 0, y: 16, class: 'fin-head' }, svg, 'Loss');
      el('text', { x: 0, y: T2 - 16, class: 'fin-head' }, svg, 'Learning rate');

      function path(row, Y, upto) {
        var d = 'M' + X(1) + ',' + Y(row[1]), t = 1;
        while (t < upto) {
          t = Math.min(upto, t < 50 ? t + 1 : Math.floor(t * 1.02));
          var v = at(row, t);
          if (Y === Y2 && v < 0.005) { d += 'L' + X(t) + ',' + Y(0.005); break; }
          d += 'L' + X(t).toFixed(1) + ',' + Y(v).toFixed(1);
        }
        return d;
      }
      var line = el('path', { class: 'fin-now' }, svg), live = [];
      [[greedy, 'fin-next'], [plan, 'fin-plan']].forEach(function (p) {
        [['loss', Y1], ['lr', Y2]].forEach(function (q) {
          el('path', { d: path(p[0][q[0]], q[1], N), class: p[1] + ' is-rest' }, svg);
          live.push({ row: p[0][q[0]], Y: q[1], line: el('path', { class: p[1] }, svg), dot: el('circle', { r: 5, class: p[1] + '-dot' }, svg) });
        });
      });
      /* Labels sit where each curve is well clear of the other. */
      el('text', { x: X(phone ? 5 : 6), y: Y1(plan.loss[6]) - 14, class: 'fin-plan-text' }, svg, 'planned for the whole run');
      el('text', { x: X(1.4), y: Y1(greedy.loss[6]) + (phone ? 40 : 24), class: 'fin-next-text' }, svg, 'best next step');
      el('text', { x: X(4), y: Y2(greedy.lr[4]) - 12, class: 'fin-next-text' }, svg, 'best next step');
      el('text', { x: X(1.25), y: Y2(plan.start) + 22, class: 'fin-plan-text' }, svg, phone ? 'planned' : 'planned for the whole run');
      view = function (t) {
        var x = X(t);
        line.setAttribute('d', 'M' + x + ',' + T1 + 'V' + (T1 + H1) + 'M' + x + ',' + T2 + 'V' + (T2 + H2));
        live.forEach(function (o) {
          var v = at(o.row, t);
          o.line.setAttribute('d', path(o.row, o.Y, t));
          o.dot.setAttribute('cx', x); o.dot.setAttribute('cy', o.Y(v));
          o.dot.style.opacity = 0.35 + 0.65 * Math.min(1, (o.Y(0) - o.Y(v)) / 12);
        });
      };
    }

    function story(t) {
      if (t >= N) return 'At step ' + N.toLocaleString('en-US') + ', the loss from always taking the best next step is ' + Math.round(100 * (greedy.loss[N] / plan.loss[N] - 1)) + '% higher than the loss from the plan.';
      if (Math.abs(t - cross) < 3) return 'Around step ' + Math.round(cross / 10) * 10 + ' the two are level, although their learning rates are already quite different.';
      if (t < cross) return 'Taking the best next step each time is ahead, so a run that stopped here would favor it.';
      return 'The planned schedule is now ahead, because it kept a larger learning rate for longer.';
    }
    function draw(u) {
      var t = stepAt(u), s = story(t);
      view(t);
      if (s !== said) says.textContent = said = s;
      return 'Step ' + Math.round(t) + '. ' + s;
    }

    layout();
    player = TP.player(bar, { draw: draw, seconds: function () { return 17; }, watch: stage, label: 'Training step' });
    if (window.ResizeObserver) {
      var was = stage.clientWidth, timer;
      new ResizeObserver(function () {
        if (stage.clientWidth === was) return;
        was = stage.clientWidth;
        clearTimeout(timer);
        timer = setTimeout(function () { layout(); player.redraw(); }, 60);
      }).observe(stage);
    }
    fig.horizon = { player: player, greedy: greedy, plan: plan, cross: cross };
  }

  function boot() { var f = document.getElementById('fig-horizon'); if (f && TP.player) init(f); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
