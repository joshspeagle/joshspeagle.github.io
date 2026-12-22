/*
 * how-long-to-train-settle.js: why lowering the learning rate lets the loss settle (#fig-settle).
 *
 * Two runs of gradient descent on the bowl (x^2 + y^2) / 2, each gradient with independent Gaussian
 * noise of variance S2 per direction. Both use the same start and the same noise. One keeps the
 * learning rate ETA, and the other lowers it linearly to zero from step HOLD to step STEPS, so the two
 * are identical up to HOLD.
 *
 * The map and the loss panel show the same pair of runs, so they move together: the loss is read at the
 * position of the ball. The faint curves behind it are exact averages over the noise: with
 * m = E[x^2 + y^2], one step gives m <- (1 - eta)^2 m + 2 eta^2 S2, and the average loss is m / 2.
 */
(function () {
  'use strict';
  var TP = window.TP = window.TP || {};
  var NS = 'http://www.w3.org/2000/svg';
  var ETA = 0.1, S2 = 16, HOLD = 70, STEPS = 190, X0 = -3.2, Y0 = 2.4, SEED = 1, TAIL = 26, HALF = 4, TOP = 8.4;

  function rng(s) {
    return function () {
      s |= 0; s = s + 0x6D2B79F5 | 0;
      var t = Math.imul(s ^ s >>> 15, 1 | s);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }
  function lr(t, decays) { return !decays || t < HOLD ? ETA : ETA * (STEPS - t) / (STEPS - HOLD); }

  function simulate(seed) {
    var u = rng(seed), a = [[X0, Y0]], b = [[X0, Y0]], la = [], lb = [], ma = X0 * X0 + Y0 * Y0, mb = ma;
    function g() { return Math.sqrt(S2) * Math.sqrt(-2 * Math.log(1 - u())) * Math.cos(2 * Math.PI * u()); }
    function step(p, e, n) { return [p[0] - e * (p[0] + n[0]), p[1] - e * (p[1] + n[1])]; }
    for (var t = 0; t <= STEPS; t++) {
      la.push(ma / 2); lb.push(mb / 2);
      var n = [g(), g()], ea = lr(t, false), eb = lr(t, true);
      a.push(step(a[t], ea, n)); b.push(step(b[t], eb, n));
      ma = (1 - ea) * (1 - ea) * ma + 2 * ea * ea * S2;
      mb = (1 - eb) * (1 - eb) * mb + 2 * eb * eb * S2;
    }
    return { a: a, b: b, la: la, lb: lb };
  }

  function el(tag, attrs, parent, text) {
    var n = document.createElementNS(NS, tag);
    for (var k in attrs) n.setAttribute(k, attrs[k]);
    if (text != null) n.textContent = text;
    if (parent) parent.appendChild(n);
    return n;
  }
  function path(p) { return 'M' + p.map(function (q) { return q[0].toFixed(1) + ',' + q[1].toFixed(1); }).join('L'); }
  function mix(p, q, v) { return [p[0] + (q[0] - p[0]) * v, p[1] + (q[1] - p[1]) * v]; }

  function init(fig) {
    var stage = fig.querySelector('.settle-stage'), says = fig.querySelector('.settle-says');
    var sim = simulate(SEED), map, plot, player, said = '';

    function drawMap(w) {
      var s = el('svg', { width: w, height: w + 20, viewBox: '0 0 ' + w + ' ' + (w + 20), role: 'img', class: 'hl-svg', 'aria-label': 'The loss seen from above as rings around its lowest point, with two runs wandering near the middle' }, stage);
      function P(q) { return [w / 2 + q[0] * w / (2 * HALF), w / 2 - q[1] * w / (2 * HALF)]; }
      for (var r = 3.7; r > 0.3; r -= 0.68) el('circle', { cx: w / 2, cy: w / 2, r: r * w / (2 * HALF), class: 'settle-ring' }, s);
      el('path', { d: 'M' + (w / 2 - 5) + ',' + w / 2 + 'h10m-5,-5v10', class: 'hl-axis' }, s);
      el('text', { x: w / 2, y: w + 8, 'text-anchor': 'middle' }, s, 'lowest loss at the center');
      var runs = ['a', 'b'].map(function (k) {
        var segs = [], g = el('g', {}, s);
        for (var i = 0; i < TAIL; i++) segs.push(el('path', { class: k === 'a' ? 'hl-second' : 'hl-main', style: 'opacity:' + (0.75 * (1 - i / TAIL)).toFixed(2) }, g));
        return { k: k, segs: segs, dot: null };
      });
      runs[0].dot = el('circle', { r: 10, class: 'hl-dot2' }, s);
      runs[1].dot = el('circle', { r: 7, class: 'hl-dot' }, s);
      return function (i, v) {
        runs.forEach(function (r) {
          var pts = sim[r.k], now = P(mix(pts[i], pts[i + 1], v));
          for (var j = 0; j < TAIL; j++) {
            var from = i - j;
            if (from < 0) { r.segs[j].setAttribute('d', 'M0,0'); continue; }
            r.segs[j].setAttribute('d', path([P(pts[from]), j ? P(pts[from + 1]) : now]));
          }
          r.dot.setAttribute('cx', now[0]); r.dot.setAttribute('cy', now[1]);
        });
      };
    }

    /* The loss of run k at the position the ball has between steps i and i + 1. */
    function lossAt(k, i, v) { var q = mix(sim[k][i], sim[k][i + 1], v); return (q[0] * q[0] + q[1] * q[1]) / 2; }

    function drawPlot(w, h) {
      var s = el('svg', { width: w, height: h, viewBox: '0 0 ' + w + ' ' + h, role: 'img', class: 'hl-svg', 'aria-label': 'Learning rate and loss against step for the two runs. When the learning rate falls, the loss falls with it. When it stays constant, the loss keeps jumping around the same level.' }, stage);
      var L = 44, R = 10, a0 = 26, a1 = Math.round(h * 0.3), b0 = a1 + 48, b1 = h - 42;
      function X(t) { return L + (w - L - R) * t / STEPS; }
      function A(v) { return a1 - (a1 - a0) * v / ETA; }
      function B(v) { return b1 - (b1 - b0) * v / TOP; }
      el('text', { x: L, y: 14, class: 'hl-strong' }, s, 'learning rate');
      el('text', { x: L, y: b0 - 12, class: 'hl-strong' }, s, 'loss, with the average drawn faintly');
      [[A(0), '0'], [A(ETA), '0.1'], [B(0), '0'], [B(4), '4'], [B(8), '8']].forEach(function (q) {
        el('line', { x1: L, x2: w - R, y1: q[0], y2: q[0], class: 'hl-grid' }, s);
        el('text', { x: L - 8, y: q[0] + 4, class: 'hl-tick', 'text-anchor': 'end' }, s, q[1]);
      });
      [0, 50, 100, 150].forEach(function (t) { el('text', { x: X(t), y: b1 + 19, class: 'hl-tick', 'text-anchor': 'middle' }, s, t); });
      el('text', { x: X(STEPS / 2), y: h - 4, 'text-anchor': 'middle' }, s, 'training step');
      var lines = [['a', false], ['b', true]].map(function (q) {
        var c = q[1] ? 'hl-main' : 'hl-second', d = q[1] ? 'hl-dot' : 'hl-dot2', big = q[1] ? 5 : 7;
        var mean = [];
        for (var j = 0; j <= STEPS; j++) mean.push([X(j), B(sim['l' + q[0]][j])]);
        el('path', { d: path(mean), class: c + ' settle-mean' }, s);
        return { k: q[0], down: q[1], rate: el('path', { class: c }, s), loss: el('path', { class: c }, s), d1: el('circle', { r: big, class: d }, s), d2: el('circle', { r: big, class: d }, s) };
      });
      var t1 = el('text', { x: X(STEPS), y: B(3.4), class: 'hl-second-text', 'text-anchor': 'end' }, s, 'constant');
      var t2 = el('text', { x: X(STEPS), y: B(2.5), class: 'hl-main-text', 'text-anchor': 'end' }, s, 'decaying');
      return function (i, v) {
        lines.forEach(function (n) {
          var p = [], q = [], t = i + v;
          for (var j = 0; j <= i; j++) { p.push([X(j), A(lr(j, n.down))]); q.push([X(j), B(lossAt(n.k, j, 0))]); }
          p.push([X(t), A(lr(t, n.down))]); q.push([X(t), B(lossAt(n.k, i, v))]);
          n.rate.setAttribute('d', path(p)); n.loss.setAttribute('d', path(q));
          n.d1.setAttribute('cx', X(t)); n.d1.setAttribute('cy', p[p.length - 1][1]);
          n.d2.setAttribute('cx', X(t)); n.d2.setAttribute('cy', q[q.length - 1][1]);
        });
        t1.style.opacity = t2.style.opacity = Math.max(0, Math.min(1, (i + v - HOLD - 40) / 10));
      };
    }

    function layout() {
      var w = stage.clientWidth, phone = w < 640, m = phone ? Math.min(w, 340) : Math.min(380, Math.round(w * 0.46));
      stage.textContent = '';
      map = drawMap(m);
      plot = drawPlot(phone ? w : w - m - 28, phone ? 320 : m + 20);
    }

    /* Seconds spent on each step: slower at the start, where each step covers the most ground. */
    var T = [0.8];
    for (var i = 0; i < STEPS; i++) T.push(T[i] + 0.105 + 0.1 * Math.exp(-i / 15));
    var total = T[STEPS] + 1;

    function story(t) {
      if (t < 25) return 'Both runs start in the same place with the same learning rate, and head for the lowest point.';
      if (t < HOLD) return 'Now they wander around it, because the noise in each step keeps knocking them off course.';
      if (t < HOLD + 45) return 'The blue run starts lowering its learning rate, so each knock moves it a little less.';
      if (t < STEPS) return 'The orange run keeps wandering at the same distance while the blue one settles.';
      return 'By the last step, the average loss of the blue run is about ' + (sim.la[STEPS] / sim.lb[STEPS]).toFixed(0) + ' times lower.';
    }
    function draw(u) {
      var now = u * total, i = 0;
      while (i < STEPS - 1 && T[i + 1] <= now) i++;
      var v = Math.max(0, Math.min(1, (now - T[i]) / (T[i + 1] - T[i]))), s = story(i + v);
      map(i, v); plot(i, v);
      if (s !== said) says.textContent = said = s;
      return 'Step ' + Math.round(i + v) + '. ' + s;
    }

    layout();
    player = TP.player(fig.querySelector('.player'), { draw: draw, seconds: function () { return total; }, watch: stage, label: 'Training step' });
    fig.settle = { player: player, sim: sim, simulate: simulate };
    var again = document.createElement('button');
    again.type = 'button'; again.className = 'btn'; again.textContent = 'New noise';
    again.addEventListener('click', function () { sim = fig.settle.sim = simulate(++SEED); stage.textContent = ''; layout(); player.restart(); });
    fig.querySelector('.player').appendChild(again);
    if (window.ResizeObserver) {
      var was = stage.clientWidth;
      new ResizeObserver(function () {
        if (stage.clientWidth === was) return;
        was = stage.clientWidth;
        window.requestAnimationFrame(function () { layout(); player.redraw(); });
      }).observe(stage);
    }
  }

  function boot() { var f = document.getElementById('fig-settle'); if (f && TP.player) init(f); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
