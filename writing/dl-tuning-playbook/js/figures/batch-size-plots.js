/*
 * batch-size-plots.js: the charts of the batch-size page, three of which have a slider. All of them except the gradient
 * sketch are computed from the toy problem and toy GPU in batch-size-toy.js.
 */
(function () {
  'use strict';
  var T = window.TP.batchToy, el = T.el, path = T.path, num = T.num;

  /* A chart with light horizontal gridlines. o: {w, h, x, y, xt, yt, xl, yl, label, ph} */
  function chart(host, w, o) {
    var L = o.left || 58, R = o.right || 18, top = 34, bot = 46, h = o.h;
    var svg = el('svg', { width: w, height: h, viewBox: '0 0 ' + w + ' ' + h, role: 'img', 'aria-label': o.label });
    var X = T.log(o.x[0], o.x[1], L, w - R), Y = (o.ylin ? function (a, b, c, d) { return function (v) { return c + (d - c) * (v - a) / (b - a); }; } : T.log)(o.y[0], o.y[1], h - bot, top);
    o.yt.forEach(function (v) {
      el('line', { x1: L, x2: w - R, y1: Y(v), y2: Y(v), 'class': 'bs-grid' }, svg);
      el('text', { x: L - 8, y: Y(v) + 4.5, 'text-anchor': 'end' }, svg, o.yf ? o.yf(v) : num(v));
    });
    o.xt.forEach(function (v) { el('text', { x: X(v), y: h - bot + 19, 'text-anchor': 'middle' }, svg, num(v)); });
    el('text', { x: (L + w - R) / 2, y: h - 5, 'text-anchor': 'middle' }, svg, o.xl);
    el('text', { x: 0, y: 14 }, svg, o.yl);
    host.textContent = '';
    host.appendChild(svg);
    return {
      svg: svg, X: X, Y: Y,
      line: function (pts, cls) { return el('path', { d: path(pts.map(function (p) { return [X(p[0]), Y(p[1])]; })), 'class': 'bs-line ' + cls }, svg); },
      dot: function (x, y, cls) { return el('circle', { cx: X(x), cy: Y(y), r: 5, 'class': 'bs-dot ' + cls }, svg); },
      say: function (x, y, str, cls, dx, dy, anchor) {
        return el('text', { x: X(x) + (dx || 0), y: Y(y) + (dy || 0), 'class': 'bs-say ' + (cls || ''), 'text-anchor': anchor || 'start' }, svg, str);
      }
    };
  }
  function sweep(a, b, per, f) {
    var out = [], n = Math.round(Math.log2(b / a) * per);
    for (var i = 0; i <= n; i++) { var B = a * Math.pow(2, i / per); out.push([B, f(B)]); }
    return out;
  }

  var FIGS = {
    /* a batch of 2,048 at any learning rate, stopped after the same number of epochs as a batch of 64 */
    'fig-accident': function (host, w, v) {
      var ph = w < 560, small = T.best(64), S = Math.round(small.steps), few = Math.round(S / 32), lr = Math.exp(v);
      function run(B, r, a, b) { return sweep(a, b, 8, function (t) { return T.loss(B, r, t); }); }
      var c = chart(host, w, {
        h: ph ? 330 : 360, x: [1, 1000], y: [0.03, 3], xt: [1, 10, 100, 1000], yt: [0.05, 0.2, 1], yf: String,
        xl: 'training step', yl: 'training loss', right: 26, label: 'Training loss against step for a batch size of 64 and for a batch size of 2,048 at the chosen learning rate'
      });
      el('line', { x1: c.X(1), x2: c.X(1000), y1: c.Y(T.TARGET), y2: c.Y(T.TARGET), 'class': 'bs-goal' }, c.svg);
      el('line', { x1: c.X(few), x2: c.X(few), y1: c.Y(3), y2: c.Y(0.03), 'class': 'bs-goal' }, c.svg);
      el('text', { x: c.X(few) + 8, y: c.Y(3) + 12, 'class': 'bs-say is-context' }, c.svg, 'same number of epochs');
      c.line(run(64, small.lr, 1, S), 'is-context'); c.dot(S, T.TARGET, 'is-context');
      c.say(S, T.TARGET, 'batch size 64', 'is-context', ph ? -6 : 4, 24, 'middle');
      var end = T.loss(2048, lr, few), n = T.stepsAt(2048, lr), far = Math.min(1000, n);
      c.line(run(2048, lr, few, far), 'is-model is-later');
      c.line(run(2048, lr, 1, few), 'is-model'); c.dot(few, end, 'is-model');
      if (n <= 1000) el('circle', { cx: c.X(n), cy: c.Y(T.TARGET), r: 5, 'class': 'bs-hollow' }, c.svg);
      c.say(few, end, 'batch size 2,048', 'is-model', -12, 18, 'end');
      return 'After ' + few + ' steps, the loss of the large batch is ' + end.toFixed(2) + '. ' + (n <= 1000 ?
        'If we let it keep going, it reaches ' + T.TARGET + ' at step ' + num(n) + '.' : 'Even with 1,000 steps, it wouldn\'t reach ' + T.TARGET + '.');
    },

    /* examples per second at doubling batch sizes, on a GPU fed by a data loader of a given speed */
    'fig-doubling': function (host, w, v) {
      var ph = w < 560, slow = Math.exp(v), Bs = [8, 16, 32, 64, 128, 256, 512, 1024, 2048, 4096];
      function full(B) { return B / T.stepTime(B); }
      function fed(B) { return Math.min(full(B), slow); }
      var c = chart(host, w, {
        h: ph ? 330 : 370, x: [7, 5200], y: [60, 12000], xt: ph ? [8, 64, 512, 4096] : Bs, yt: [100, 1000, 10000],
        xl: 'batch size', yl: 'examples per second', label: 'Throughput against batch size on a toy GPU, with and without the data loader holding it back'
      });
      c.line([[8, 80], [1024, 10240]], 'is-ideal');
      c.say(700, 7000, 'perfect doubling', 'is-context', -8, -14, 'end');
      var held = slow < full(4096) * 0.985;
      if (held) c.line(sweep(8, 4096, 8, fed), 'is-third');
      c.line(Bs.map(function (B) { return [B, full(B)]; }), 'is-model');
      Bs.forEach(function (B, i) {
        if (fed(B) < full(B)) c.dot(B, fed(B), 'is-third');
        c.dot(B, full(B), 'is-model');
        if (ph ? B === 1024 || B === 4096 : B > 64) c.say(B, full(B), '\u00d7' + (full(B) / full(B / 2)).toFixed(1), 'is-model', B <= 512 ? (B === 512 ? 4 : -10) : ph && B === 1024 ? 13 : 0, B === 512 ? 22 : B <= 512 ? -8 : -13, B <= 256 ? 'end' : B === 512 ? 'start' : 'middle');
      });
      if (held) c.say(4096, slow, 'waiting for data', 'is-third', 4, 26, 'end');
      if (!held || slow < 2600) c.say(4096, full(4096), 'GPU is full', 'is-model', 4, 26, 'end');
      if (!held) return 'The data loader is fast enough for every batch size, so the GPU is the only limit.';
      var last = Bs.filter(function (B) { return B === 8 || fed(B) > 1.1 * fed(B / 2); }).pop();
      return 'With this data loader, there is almost nothing to gain from going past a batch size of ' + num(last) + ', although the GPU could handle more.';
    },

    /* sketch: 40 mini-batch gradients at three batch sizes */
    'fig-noise': function (host, w) {
      var ph = w < 560, gap = 14, pw = ph ? w : (w - 2 * gap) / 3, h = ph ? 170 : 220, seed = 7, Z = [];
      function u() { seed = (seed * 1103515245 + 12345) % 2147483648; return (seed + 0.5) / 2147483648; }
      for (var i = 0; i < 40; i++) { var r = Math.sqrt(-2 * Math.log(u())), q = 2 * Math.PI * u(); Z.push([r * Math.cos(q), r * Math.sin(q)]); }
      host.textContent = '';
      [16, 64, 256].forEach(function (B) {
        var svg = el('svg', { width: pw, height: h, viewBox: '0 0 ' + pw + ' ' + h, role: 'img', 'aria-label': 'Forty gradient estimates at batch size ' + B }, host);
        var g = h * 0.3, x0 = pw / 2 - g / 2, y0 = h / 2 + 12, sd = 0.62 * Math.sqrt(16 / B);
        Z.forEach(function (z) {
          var x = x0 + g * (1 + sd * z[0]), y = y0 + g * sd * z[1];
          el('line', { x1: x0, y1: y0, x2: x, y2: y, 'class': 'bs-ray' }, svg);
          el('circle', { cx: x, cy: y, r: 2.6, 'class': 'bs-dot is-model' }, svg);
        });
        el('path', { d: 'M' + x0 + ',' + y0 + 'h' + (g - 6), 'class': 'bs-true' }, svg);
        el('path', { d: 'M' + (x0 + g + 3) + ',' + y0 + 'l-13,-7v14z', 'class': 'bs-head' }, svg);
        el('text', { x: pw / 2, y: 16, 'text-anchor': 'middle', 'class': 'bs-say' }, svg, 'batch size ' + B);
      });
    },

    /* fewest steps to the target loss */
    'fig-steps': function (host, w) {
      var ph = w < 560, pts = sweep(32, 4096, 2, function (B) { return T.best(B).steps; });
      var s0 = pts[0][1], c = chart(host, w, {
        h: ph ? 310 : 340, x: [28, 4600], y: [40, 2000], xt: ph ? [32, 128, 512, 2048] : [32, 64, 128, 256, 512, 1024, 2048, 4096], yt: [50, 100, 200, 500, 1000],
        xl: 'batch size', yl: 'steps needed to reach the target', label: 'Steps needed against batch size, falling at first and then levelling off'
      });
      c.line([[32, s0], [32 * s0 / 44, 44]], 'is-ideal');
      c.say(400, s0 * 32 / 400, 'steps halve', 'is-context', -8, 14, 'end');
      c.say(400, s0 * 32 / 400, 'every time', 'is-context', -8, 31, 'end');
      c.line(pts, 'is-model');
      [32, 64, 128, 256, 512, 1024, 2048, 4096].forEach(function (B) { c.dot(B, T.best(B).steps, 'is-model'); });
      c.say(2048, T.best(2048).steps, 'levels off', 'is-model', 0, -16, 'middle');
    },

    /* total time relative to the fastest batch size, for the race and for a noisier problem */
    'fig-time': function (host, w, v) {
      var ph = w < 560, k = Math.exp(v);
      /* The loss depends on noise and batch size only through their ratio, so k times the noise at
         batch size B is the same problem as the original noise at B / k. */
      function curve(k) {
        var p = sweep(64, 4096, 4, function (B) { return T.stepTime(B) * T.stepsNear(B / k); });
        var m = p.reduce(function (a, q) { return q[1] < a[1] ? q : a; });
        return { at: m[0], pts: p.map(function (q) { return [q[0], q[1] / m[1]]; }) };
      }
      var a = curve(1), b = curve(k);
      var c = chart(host, w, {
        h: ph ? 320 : 350, ylin: true, x: [58, 4600], y: [0, 4.8], xt: ph ? [64, 256, 1024, 4096] : [64, 128, 256, 512, 1024, 2048, 4096], yt: [0, 1, 2, 3, 4], left: 40, yf: function (v) { return v ? v + '\u00d7' : '0'; },
        xl: 'batch size', yl: 'training time compared to the fastest batch size', label: 'Training time against batch size for two toy problems'
      });
      function clip(p) { /* stop each line exactly at the top of the plot */
        var out = [];
        p.forEach(function (q, i) {
          var r = p[i - 1];
          if (r && (r[1] > 4.6) !== (q[1] > 4.6)) { var f = (4.6 - r[1]) / (q[1] - r[1]); out.push([r[0] * Math.pow(q[0] / r[0], f), 4.6]); }
          if (q[1] <= 4.6) out.push(q);
        });
        return out;
      }
      var bp = clip(b.pts);
      c.line(clip(a.pts), 'is-model');
      if (k > 1.02) c.line(bp, 'is-third');
      c.dot(a.at, 1, 'is-model');
      if (k > 1.02) c.dot(b.at, 1, 'is-third');
      function value(p, B) { return p.filter(function (q) { return Math.abs(q[0] / B - 1) < 1e-6; })[0][1]; }
      c.say(2048, value(a.pts, 2048), ph ? 'the race' : 'the problem in the race', 'is-model', ph ? -4 : -14, ph ? -40 : -14, 'end');
      if (k > 1.5) c.say(bp[0][0], bp[0][1], ph ? 'noisier' : 'noisier gradients', 'is-third', 12, 12);
      var good = b.pts.filter(function (q) { return q[1] <= 1.15 && Math.abs(Math.log2(q[0]) % 1) < 1e-6; }).map(function (q) { return num(q[0]); });
      return 'With ' + (k < 1.02 ? 'the same noise as in the race' : (k < 10 ? k.toFixed(1).replace('.0', '') : Math.round(k)) + ' times the noise') + ', ' +
        (good.length > 1 ? 'batch sizes from ' + good[0] + ' to ' + good[good.length - 1] + ' are all within 15% of the fastest.' : 'the fastest batch size is about ' + num(Math.pow(2, Math.round(Math.log2(b.at)))) + ' and the ones on either side are more than 15% slower.');
    },

    /* best learning rate against batch size */
    'fig-retune': function (host, w) {
      var ph = w < 560, pts = sweep(32, 4096, 2, function (B) { return T.best(B).lr; }), l0 = pts[0][1];
      var c = chart(host, w, {
        h: ph ? 310 : 340, x: [28, 4600], y: [0.13, 5], xt: ph ? [32, 128, 512, 2048] : [32, 64, 128, 256, 512, 1024, 2048, 4096], yt: [0.2, 0.5, 1, 2], yf: String,
        xl: 'batch size', yl: 'best learning rate', label: 'Best learning rate against batch size, rising in proportion at first and then levelling off'
      });
      c.line([[32, l0], [32 * 4.4 / l0, 4.4]], 'is-ideal');
      c.say(420, l0 * 420 / 32, 'doubles every time', 'is-context', -12, 0, 'end');
      c.line(pts, 'is-model');
      [32, 64, 128, 256, 512, 1024, 2048, 4096].forEach(function (B) { c.dot(B, T.best(B).lr, 'is-model'); });
      c.say(2048, T.best(2048).lr, 'what works best', 'is-model', 0, 28, 'middle');
    }
  };

  /* The figures with a slider. Every slider moves on a log scale. */
  var KNOBS = {
    'fig-doubling': { label: 'Examples per second from the data loader', min: 200, max: 10000, value: function () { return 2000; }, text: function (v) { return num(Number(v.toPrecision(2))); } },
    'fig-time': { label: 'Noise in the gradients', min: 1, max: 30, value: function () { return 10; }, text: function (v) { return '\u00d7' + (v < 9.95 ? v.toFixed(1) : Math.round(v)); } },
    'fig-accident': { label: 'Learning rate for the batch of 2,048', min: 0.05, max: 1.95, value: function () { return T.best(64).lr; }, text: function (v) { return v.toFixed(2); } }
  };

  function boot() {
    Object.keys(FIGS).forEach(function (id) {
      var f = document.getElementById(id), host = f && f.querySelector('.bs-plot');
      if (!host) return;
      var k = KNOBS[id], says = f.querySelector('.fig-says'), knobs = f.querySelector('.fig-knobs'), knob = null, width = 0;
      if (!k || !knobs) { T.fit(host, function (w) { FIGS[id](host, w); }); return; }
      function draw(v) { var t = FIGS[id](host, width, v); if (says.textContent !== t) says.textContent = t; return t; }
      T.fit(host, function (w) {
        width = w;
        if (knob) knob.redraw();
        else knob = f.knob = window.TP.slider(knobs, { label: k.label, min: Math.log(k.min), max: Math.log(k.max), value: Math.log(k.value()), text: function (v) { return k.text(Math.exp(v)); }, draw: draw });
      });
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
