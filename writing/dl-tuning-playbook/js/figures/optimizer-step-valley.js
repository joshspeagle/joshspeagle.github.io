/*
 * optimizer-step-valley.js: the first gradient step in a narrow valley (#fig-gd-step) and the
 * animation of SGD, momentum and Adam in that valley (#fig-three-rules).
 *
 * The three runs are drawn in three copies of the same valley, one under another, so that at any
 * step the positions along the floor can be compared by looking straight down.
 */
(function () {
  'use strict';
  var S = window.TP.optStep, el = S.el, line = S.line, STEPS = 60;
  var RULES = [
    { name: 'sgd', label: 'SGD', lr: 0.019 },
    { name: 'momentum', label: 'SGD with momentum', lr: 0.015, gamma: 0.8 },
    { name: 'adam', label: 'Adam', lr: 0.4 }
  ];

  /* The first step in full and the next 39 as thin lines, for a learning rate that the reader sets. */
  function first(fig) {
    var host = fig.querySelector('.os-stage'), says = fig.querySelector('.fig-says'), wide = 0, rate = 0.019, knob, AFTER = 40;
    function draw() {
      var w = wide, i;
      if (!w) return '';
      host.textContent = '';
      var phone = w < 560, half = phone ? 62 : 1.3 * w / 12.9, h = 2 * half + 4;
      var svg = el('svg', { width: w, height: h, viewBox: '0 0 ' + w + ' ' + h, role: 'img', 'aria-label': 'A long narrow valley seen from above, with the first step of gradient descent as an arrow and the next 39 steps as a thin line' }, host);
      var at = S.valley(svg, w, half + 2, half), path = [[-10, 1]];
      for (i = 0; i < AFTER; i++) path.push([path[i][0] * (1 - rate), Math.max(-60, Math.min(60, path[i][1] * (1 - 100 * rate)))]);
      var a = at(path[0]), b = at(path[1]), o = at([0, 0]);
      el('path', { d: line([a, o]), class: 'os-want' }, svg);
      el('rect', { x: 0, y: 2, width: w, height: 2 * half }, el('clipPath', { id: 'os-first-clip' }, svg));
      var later = el('g', { 'clip-path': 'url(#os-first-clip)' }, svg);
      el('path', { d: line(path.slice(1).map(at)), class: 'os-later' }, later);
      var dy = b[1] - a[1], dx = b[0] - a[0], n = Math.hypot(dx, dy), ux = dx / n, uy = dy / n, k = Math.min(1, n / 22);
      el('path', { d: line([a, [b[0] - ux * 7 * k, b[1] - uy * 7 * k]]), class: 'os-first' }, svg);
      el('path', { d: 'M' + b[0] + ',' + b[1] + 'L' + (b[0] - (ux * 11 + uy * 6) * k) + ',' + (b[1] - (uy * 11 - ux * 6) * k) + 'L' + (b[0] - (ux * 11 - uy * 6) * k) + ',' + (b[1] - (uy * 11 + ux * 6) * k) + 'Z', class: 'os-first-head' }, svg);
      el('circle', { cx: a[0], cy: a[1], r: 6, class: 'os-start' }, svg);
      var m = at([-4.6, 0.46]);
      el('text', { x: m[0], y: phone ? 26 : m[1] - 10, class: 'os-t', 'text-anchor': phone ? 'middle' : 'start' }, svg, 'the way to the lowest point');
      var way = Math.round(100 * (1 - Math.pow(1 - rate, AFTER))), p = 100 * rate;
      var t = p > 2.01 ? 'Above 0.02, every step across the valley is larger than the one before, and the run diverges.'
        : 'After ' + AFTER + ' steps, we\'ve covered ' + way + '% of the way along the floor.' + (p > 1.99 ? ' This is right at the limit, so we also keep bouncing between the walls.' : p > 1.6 ? ' Most of our movement has been from wall to wall.' : p < 0.6 ? ' The steps are too small to get anywhere quickly.' : '');
      if (says.textContent !== t) says.textContent = t;
      return t;
    }
    knob = fig.knob = window.TP.slider(fig.querySelector('.fig-knobs'), { label: 'Learning rate', min: 0.002, max: 0.022, value: rate, text: function (v) { return v.toFixed(3); }, draw: function (v) { rate = v; return draw(); } });
    S.onWidth(host, function (w) { wide = w; knob.redraw(); });
  }

  function race(fig) {
    var host = fig.querySelector('.os-stage'), says = fig.querySelector('.os-says'), lanes = [], player;
    var runs = RULES.map(function (r) { return S.run(r, 1, 400); });
    var T = [1];                          /* seconds at which each step begins, after a short hold */
    for (var i = 0; i < STEPS; i++) T.push(T[i] + 0.24 + 0.62 * Math.exp(-Math.pow(i / 7, 2)));
    var total = T[STEPS] + 0.8;

    function layout(w) {
      host.textContent = '';
      var k = w / 12.9, half = Math.max(1.25 * k, 36), head = 28, each = head + 2 * half + 12, h = 3 * each;
      var svg = el('svg', { width: w, height: h, viewBox: '0 0 ' + w + ' ' + h, role: 'img', 'aria-label': 'Three copies of the same narrow valley, showing the paths of SGD, momentum and Adam from the same starting point' }, host);
      lanes = RULES.map(function (r, j) {
        var g = el('g', { class: 'os-lane os-' + r.name }, svg), y = j * each;
        el('text', { x: 0, y: y + 18, class: 'os-name' }, g, r.label);
        var done = el('text', { x: w, y: y + 18, class: 'os-t', 'text-anchor': 'end' }, g);
        var at = S.valley(g, w, y + head + half, half);
        return { at: at, done: done, trail: el('path', { class: 'os-trail' }, g), marks: el('path', { class: 'os-marks' }, g), ball: el('circle', { r: w < 560 ? 6 : 8, class: 'os-ball' }, g) };
      });
      if (player) player.redraw();
    }

    function story(t) {
      if (t < 0.5) return 'All three start from the same place, high on one side of the valley and far from its lowest point.';
      if (t < 9) return 'SGD bounces from wall to wall. Momentum begins slowly and picks up speed, while Adam moves about as far along the floor as across it.';
      if (t < 23) return 'Momentum has built up speed along the floor and is now well ahead of SGD, whose steps along the floor keep getting smaller.';
      if (t < 27) return 'Momentum has arrived, and Adam is close behind.';
      if (t < 45) return 'Adam runs a little past the lowest point and has to come back, because its averages still remember the earlier gradients.';
      return 'After ' + STEPS + ' steps, SGD still has about a third of the way to go.';
    }

    var said = '';
    function draw(u) {
      var now = u * total, i = 0;
      while (i < STEPS - 1 && T[i + 1] <= now) i++;
      var v = Math.max(0, Math.min(1, (now - T[i]) / (T[i + 1] - T[i]))), e = v * v * (3 - 2 * v);
      e = e + (v - e) * Math.min(1, i / 14);      /* steps stop pausing once they are short */
      var t = i + v;
      lanes.forEach(function (L, j) {
        var p = runs[j].path, a = p[i], b = p[i + 1], q = L.at([a[0] + (b[0] - a[0]) * e, a[1] + (b[1] - a[1]) * e]);
        var pts = p.slice(0, i + 1).map(L.at);
        L.trail.setAttribute('d', line(pts.concat([q])));
        L.marks.setAttribute('d', pts.map(function (c) { return 'M' + c[0].toFixed(1) + ',' + c[1].toFixed(1) + 'h0'; }).join(''));
        L.ball.setAttribute('cx', q[0]); L.ball.setAttribute('cy', q[1]);
        L.done.textContent = t >= runs[j].steps ? 'arrived after ' + runs[j].steps + ' steps' : 'step ' + Math.floor(t + 1e-6);
      });
      var s = story(t);
      if (s !== said) says.textContent = said = s;
      return 'Step ' + Math.floor(t) + '. ' + s;
    }

    S.onWidth(host, layout);
    player = window.TP.player(fig.querySelector('.player'), { draw: draw, seconds: function () { return total; }, watch: host, label: 'Training step' });
    fig.optStep = { player: player, runs: runs };
  }

  function start() {
    var a = document.getElementById('fig-gd-step'), b = document.getElementById('fig-three-rules');
    if (a) first(a);
    if (b) race(b);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
