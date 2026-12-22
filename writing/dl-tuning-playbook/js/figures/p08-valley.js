/*
 * p08-valley.js: why a rising learning rate can cross steep terrain (#fig-warmup, page 8 #warmup).
 *
 * One idea: when the learning rate passes the stability limit, the weights swing across the valley,
 * and the swings themselves carry them to a wider part of it, where the limit is higher.
 *
 * The model is two weights x and y trained by gradient descent on (xy - 1)^2 / 2. Every point with
 * xy = 1 is a minimum. The curvature across the valley floor is x^2 + y^2, so the limit there is
 * 2 / (x^2 + y^2). One update multiplies x^2 - y^2 by exactly 1 - (eta (xy - 1))^2, which is why the
 * weights move along the valley only while they are swinging.
 *
 * Panel (a) draws the loss surface as a trough. Cross-sections follow the curves of constant
 * x^2 - y^2, which are the steepest-descent paths, so widths, heights and the position of the ball
 * come from the loss itself. Panel (b) plots the learning rate and the limit against step,
 * with the distance from the valley floor in a strip below, so that the swings show on both sides.
 */
(function () {
  'use strict';
  var TP = window.TP = window.TP || {};
  var NS = 'http://www.w3.org/2000/svg';
  var X0 = 0.25, Y0 = 4, TARGET = 0.5, LOW = 0.05, NOISE = 0.01, SEED = 1;
  var RIM = 4.5;            /* loss at which the drawn walls stop; a swing can go past them and come back */
  var GONE = 30;            /* a run has diverged once |xy - 1| passes this, far beyond any run that recovers */
  function rampOf(W) { return { key: 'ramp', ramp: W, steps: 400, lr: function (t) { return TARGET * Math.min(1, t / W); } }; }
  var HOLD = { key: 'hold', steps: 400, lr: function (t) { return t < 300 ? LOW : TARGET; } };

  function rng(s) {
    return function () {
      s |= 0; s = s + 0x6D2B79F5 | 0;
      var t = Math.imul(s ^ s >>> 15, 1 | s);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }

  /* rows: p = xy, c = x^2 - y^2, eta, and limit = 2 / curvature on the valley floor at this c */
  function simulate(run) {
    var u = rng(SEED), x = X0, y = Y0, rows = [], out = 0;
    function g() { return Math.sqrt(-2 * Math.log(1 - u())) * Math.cos(2 * Math.PI * u()); }
    for (var t = 0; t <= run.steps; t++) {
      var eta = run.lr(t), r = x * y - 1, c = x * x - y * y;
      rows.push({ t: t, p: x * y, c: c, eta: eta, limit: 2 / Math.sqrt(c * c + 4) });
      if (Math.abs(r) > GONE) { out = t; break; }
      var nx = x - eta * (r * y + NOISE * g()), ny = y - eta * (r * x + NOISE * g());
      x = nx; y = ny;
    }
    return { rows: rows, out: out };
  }

  /* Distance across the valley from the floor (p = 1) to p, along the curve of constant c. */
  function across(c, p) {
    var n = 24, h = (p - 1) / n, s = 0;
    for (var i = 0; i <= n; i++) {
      var q = 1 + i * h, w = i === 0 || i === n ? 1 : (i % 2 ? 4 : 2);
      s += w / Math.pow(c * c + 4 * q * q, 0.25);
    }
    return s * h / 3;
  }
  /* Distance along the valley floor from the start, tabulated against c. */
  var C0 = X0 * X0 - Y0 * Y0, CEND = -2.2, ALONG = (function () {
    var tab = [[C0, 0]], s = 0, n = 400, px = X0, py = Y0;
    for (var i = 1; i <= n; i++) {
      var c = C0 + (CEND - C0) * i / n, x2 = (c + Math.sqrt(c * c + 4)) / 2, x = Math.sqrt(x2), y = 1 / x;
      s += Math.hypot(x - px, y - py); px = x; py = y;
      tab.push([c, s]);
    }
    return tab;
  })();
  var LEN = ALONG[ALONG.length - 1][1];
  function along(c) {
    var k = (c - C0) / (CEND - C0) * (ALONG.length - 1), i = Math.max(0, Math.min(ALONG.length - 2, Math.floor(k)));
    return ALONG[i][1] + (k - i) * (ALONG[i + 1][1] - ALONG[i][1]);
  }
  function cAt(s) {
    for (var i = 1; i < ALONG.length; i++) if (ALONG[i][1] >= s) {
      var a = ALONG[i - 1], b = ALONG[i];
      return a[0] + (b[0] - a[0]) * (s - a[1]) / (b[1] - a[1]);
    }
    return CEND;
  }

  /* Playback time. Quiet stretches go by quickly and swings are slowed until each step can be seen,
     with the change of pace eased over neighbouring steps. A stop holds the picture still. */
  function schedule(sim) {
    var rows = sim.rows, n = rows.length - 1, raw = [], i, j;
    for (i = 0; i < n; i++) {
      var big = Math.max(Math.abs(rows[i].p - 1), Math.abs(rows[i + 1].p - 1));
      var slow = Math.min(1, Math.max(0, (big - 0.06) / 0.3));
      raw.push(0.016 + 0.42 * slow);
    }
    var dt = raw.map(function (v, k) {
      var s = 0, w = 0;
      for (j = -4; j <= 4; j++) if (raw[k + j] != null) { var q = Math.exp(-j * j / 8); s += q * raw[k + j]; w += q; }
      return s / w;
    });
    var cross = rows.findIndex(function (r) { return r.eta > r.limit; });
    var stops = { 0: 1.2 };
    if (cross > 0) stops[cross] = 1.6;
    var T = [0], hold = [];
    for (i = 0; i < n; i++) { hold.push(stops[i] || 0); T.push(T[i] + hold[i] + dt[i]); }
    return { T: T, hold: hold, total: T[n] + 1.2, cross: cross };
  }
  function ease(v) { return v * v * (3 - 2 * v); }

  /* Where the loss is above the drawn walls, positions are squeezed so the ball stays near the edge. */
  function inside(p) {
    var d = Math.abs(p - 1);
    return d <= 3 ? p : 1 + (p < 1 ? -1 : 1) * (3 + 0.5 * Math.tanh((d - 3) / 2));
  }
  function prepare(plan) {
    var sim = simulate(plan), run = { key: plan.key, ramp: plan.ramp, lr: plan.lr, sim: sim, time: schedule(sim) };
    run.beats = beats(run);
    return run;
  }

  var SAYS = {
    wait: 'With a small, constant learning rate the weights sit quietly at the bottom, and since nothing pushes them along the valley, the limit doesn\'t change.',
    jump: 'Now we jump to the full learning rate of ' + TARGET + '.',
    held: 'The valley is just as narrow as it was when we started, so the first big steps throw the weights out of it.',
    low: 'The learning rate starts well below the limit, so the weights stay at the bottom of the valley.',
    over: 'The learning rate passes the limit, so every step now overshoots the bottom by a little more than the one before.',
    swing: 'The swings grow, and as they do they carry the weights along the valley.',
    calm: 'The valley is wider here, so the limit is higher and the swings die down on their own.',
    climb: 'The learning rate keeps climbing toward the new limit.',
    again: 'The learning rate catches up with the limit again, and a few more swings push the limit a bit higher.',
    done: 'The ramp has finished, and the weights can now use a learning rate about four times higher than the limit we started with.',
    gone: 'The learning rate rose faster than the weights could move to wider ground, so the swings kept growing and the run diverged.'
  };
  /* Which sentence goes with each step. One that would be up for less than 1.6 s is skipped. */
  function beats(run) {
    var rows = run.sim.rows, T = run.time.T, x = run.time.cross, out = [], quiet = false, i;
    rows.forEach(function (r, i) {
      if (run.key === 'hold') { out.push(i < 299 ? 'wait' : 'jump'); return; }
      if (x < 0 || i < x) { out.push('low'); return; }
      var now = 0, next = 0, k;
      for (k = 0; k < 4; k++) { if (rows[i + k]) now = Math.max(now, Math.abs(rows[i + k].p - 1)); if (rows[i + k + 4]) next = Math.max(next, Math.abs(rows[i + k + 4].p - 1)); }
      var up = next > now * 1.02, big = now > 0.15;
      if (!big && i > x + 12 && r.eta < r.limit) quiet = true;
      if (!run.sim.out && i >= run.ramp && !big) out.push('done');
      else if (!quiet) out.push(!big ? 'over' : up || r.eta > r.limit ? 'swing' : 'calm');
      else out.push(big || r.eta > r.limit ? 'again' : 'climb');
    });
    for (i = 0; i < out.length;) {
      var j = i;
      while (j < out.length && out[j] === out[i]) j++;
      if (i && j < out.length && T[j] - T[i] < 1.6) for (var m = i; m < j; m++) out[m] = out[i - 1];
      i = j;
    }
    return out;
  }

  function el(tag, attrs, parent) {
    var n = document.createElementNS(NS, tag);
    for (var k in attrs) n.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(n);
    return n;
  }
  function path(pts) {
    return 'M' + pts.map(function (q) { return q[0].toFixed(1) + ',' + q[1].toFixed(1); }).join('L');
  }

  function init(fig) {
    var stage = fig.querySelector('.valley-stage'), bar = fig.querySelector('.valley-controls');
    var says = fig.querySelector('.valley-says');
    var cur = prepare(rampOf(300)), held = prepare(HOLD), player, A, B, timer = 0;

    var pl = document.createElement('div');
    pl.className = 'player';

    function show(run, end) { cur = run; layout(); player.pause(); if (end) player.seek(1); else player.restart(); }
    var kind = TP.choice(bar, 'Learning-rate schedule', [['ramp', 'Ramp up'], ['hold', 'Wait 300 steps, then jump']], 'ramp', function (k) {
      show(k === 'hold' ? held : prepare(rampOf(Math.round(knob.goal))), false);
    });
    /* Moving the slider shows how the whole run turns out, and Play goes through it from the start. */
    var knob = TP.slider(bar, { label: 'Length of the ramp', min: 10, max: 300, step: 5, value: 300, text: function (v) { return Math.round(v) + ' steps'; }, draw: function (v, goal) {
      var W = 5 * Math.round(v / 5);
      if (!player || (cur.key === 'ramp' && cur.ramp === W)) return;
      kind.mark('ramp');
      show(prepare(rampOf(W)), true);
    } });
    bar.appendChild(pl);

    /* ---- panel (a): the trough ---- */
    function trough(w, h) {
      var svg = el('svg', { width: w, height: h, viewBox: '0 0 ' + w + ' ' + h, role: 'img', 'aria-label': 'A valley that is narrow at the back and wide at the front, with the weights as a ball' });
      var hs = Math.min(27, h / 14), top = RIM * hs + 26, bot = h - 34;
      var front = across(CEND, 4) - across(CEND, -2), ds = (w - 40) / front;
      var mid = w / 2 - (across(CEND, 4) + across(CEND, -2)) / 2 * ds;
      function at(c, p) {
        c = Math.max(C0, Math.min(CEND, c)); p = inside(p);
        var s = along(c) / LEN;
        return [mid + across(c, p) * ds, top + (bot - top) * s - 0.5 * (p - 1) * (p - 1) * hs];
      }
      function section(c) {
        var q = [];
        for (var i = 0; i <= 36; i++) q.push(at(c, -2 + 6 * i / 36));
        return q;
      }
      var N = 22, prev = null, g = el('g', {}, svg);
      for (var i = 0; i <= N; i++) {
        var q = section(cAt(LEN * i / N));
        if (prev) el('path', { d: path(prev.concat(q.slice().reverse())) + 'Z', class: 'valley-strip', style: 'opacity:' + (0.35 + 0.4 * (i % 2)) }, g);
        prev = q;
      }
      for (i = 0; i <= N; i += 2) el('path', { d: path(section(cAt(LEN * i / N))), class: 'valley-rib' }, g);
      var floor = [];
      for (i = 0; i <= 40; i++) floor.push(at(cAt(LEN * i / 40), 1));
      el('path', { d: path(floor), class: 'valley-floor' }, svg);
      var t1 = el('text', { x: w / 2 + 0.42 * w, y: 18, class: 'valley-note', 'text-anchor': 'end' }, svg);
      t1.textContent = 'steep and narrow';
      var t2 = el('text', { x: w / 2, y: h - 8, class: 'valley-note', 'text-anchor': 'middle' }, svg);
      t2.textContent = 'gentle and wide';
      var here = el('path', { class: 'valley-here' }, svg);
      var trail = el('g', {}, svg);
      var marks = [];
      for (i = 0; i < 7; i++) marks.push(el('circle', { r: 3, class: 'valley-step' }, trail));
      var reach = el('path', { class: 'valley-reach' }, svg);
      var arc = el('path', { class: 'valley-arc' }, svg);
      var ball = el('circle', { r: 9, class: 'valley-ball' }, svg);
      return {
        svg: svg,
        draw: function (f) {
          here.setAttribute('d', path(section(Math.max(C0, Math.min(CEND, f.c)))));
          var seen = [];
          for (var k = 0; k <= 10; k++) {
            var v = f.e * k / 10;
            seen.push(at(f.a.c + (f.b.c - f.a.c) * v, 1 + (f.a.p + (f.b.p - f.a.p) * v - 1) * (1 - f.blur)));
          }
          /* When steps go by too fast to follow, the ball rests in the middle of a band as wide as the swing. */
          var span = [];
          for (k = 0; k <= 12; k++) span.push(at(f.c, 1 + f.wide * (k / 6 - 1)));
          reach.setAttribute('d', path(span)); reach.style.opacity = 0.35 * f.blur;
          var P = seen[10];
          arc.setAttribute('d', path(seen));
          ball.setAttribute('cx', P[0]); ball.setAttribute('cy', P[1] - 7);
          ball.style.opacity = here.style.opacity = f.gone ? 1 - f.gone : 1;
          for (k = 0; k < marks.length; k++) {
            var row = cur.sim.rows[f.i - k];
            if (!row || Math.abs(row.p - 1) < 0.03) { marks[k].style.opacity = 0; continue; }
            var m = at(row.c, row.p);
            marks[k].setAttribute('cx', m[0]); marks[k].setAttribute('cy', m[1]);
            marks[k].style.opacity = Math.max(0, 0.9 * (1 - (k + f.e) / marks.length)) * (1 - f.blur);
          }
        }
      };
    }

    /* ---- panel (b): learning rate and limit against step ---- */
    function chart(w, h, low) {   /* low: height of the lower strip */
      var svg = el('svg', { width: w, height: h, viewBox: '0 0 ' + w + ' ' + h, role: 'img', 'aria-label': 'Learning rate and stability limit against training step' });
      var L = 38, R = 14, Tp = 16, Bt = 66 + low, ymax = 0.64, xmax = 400;
      function X(t) { return L + (w - L - R) * t / xmax; }
      function Y(v) { return h - Bt - (h - Bt - Tp) * Math.min(v, ymax) / ymax; }
      [0, 0.2, 0.4, 0.6].forEach(function (v) {
        el('line', { x1: L, x2: w - R, y1: Y(v), y2: Y(v), class: 'valley-grid' }, svg);
        el('text', { x: L - 7, y: Y(v) + 4, class: 'valley-tick', 'text-anchor': 'end' }, svg).textContent = v;
      });
      [0, 100, 200, 300, 400].forEach(function (t) {
        el('text', { x: X(t), y: h - 22, class: 'valley-tick', 'text-anchor': t === 400 ? 'end' : 'middle' }, svg).textContent = t;
      });
      el('text', { x: (L + w - R) / 2, y: h - 4, class: 'valley-tick', 'text-anchor': 'middle' }, svg).textContent = 'training step';
      /* the strip below: distance from the valley floor at the same steps */
      var y0 = h - 40 - low / 2;
      function D(p) { return y0 - low / 2 * (inside(p) - 1) / 3.5; }
      el('line', { x1: L, x2: w - R, y1: y0, y2: y0, class: 'valley-floor' }, svg);
      el('text', { x: L, y: h - 48 - low, class: 'valley-tick' }, svg).textContent = 'distance from the valley floor';
      var swing = el('path', { class: 'valley-swing' }, svg), swingDot = el('circle', { r: 5, class: 'valley-swing-dot' }, svg);
      var rows = cur.sim.rows, plan = [];
      for (var t = 0; t <= xmax; t += 1) plan.push([X(t), Y(cur.lr(t))]);
      el('path', { d: path(plan), class: 'valley-plan' }, svg);
      var leaves = rows.findIndex(function (r) { return r.limit > 1.15 * rows[0].limit; });
      if (leaves < 0) leaves = rows.length;
      var over = el('path', { class: 'valley-over' }, svg);
      var lim = el('path', { class: 'valley-limit' }, svg), lr = el('path', { class: 'valley-lr' }, svg);
      var limDot = el('circle', { r: 5, class: 'valley-limit-dot' }, svg), lrDot = el('circle', { r: 5, class: 'valley-lr-dot' }, svg);
      var limTxt = el('text', { class: 'valley-limit-text' }, svg), lrTxt = el('text', { class: 'valley-lr-text' }, svg);
      limTxt.textContent = 'limit'; lrTxt.textContent = 'learning rate';
      var cross = el('path', { class: 'valley-cross' }, svg), crossTxt = el('text', { class: 'valley-cross-text' }, svg);
      crossTxt.textContent = 'diverged';
      return {
        svg: svg,
        draw: function (f) {
          var a = [], b = [], c = [], i, yL, yR, x = X(f.t);
          for (i = 0; i <= f.i; i++) { a.push([X(i), Y(Math.max(0, rows[i].limit))]); b.push([X(i), Y(rows[i].eta)]); c.push([X(i), D(rows[i].p)]); }
          c.push([x, D(f.a.p + (f.b.p - f.a.p) * f.e)]);
          swing.setAttribute('d', path(c));
          swingDot.setAttribute('cx', x); swingDot.setAttribute('cy', y0 + (c[c.length - 1][1] - y0) * (1 - f.blur));
          swingDot.style.opacity = f.gone ? 1 - f.gone : 1;
          yL = Y(f.limit); yR = Y(f.eta);
          a.push([x, yL]); b.push([x, yR]);
          lim.setAttribute('d', path(a)); lr.setAttribute('d', path(b));
          var bands = '';
          for (i = 1; i < a.length; i++) if (b[i][1] < a[i][1] && b[i - 1][1] <= a[i - 1][1]) bands += path([a[i - 1], b[i - 1], b[i], a[i]]) + 'Z';
          over.setAttribute('d', bands || 'M0,0');
          limDot.setAttribute('cx', x); limDot.setAttribute('cy', yL);
          lrDot.setAttribute('cx', x); lrDot.setAttribute('cy', yR);
          /* Direct labels sit in fixed places where neither line passes, so they never jump. */
          var hold = cur.key === 'hold';
          limTxt.setAttribute('x', hold ? X(5) : X(leaves + 8)); limTxt.setAttribute('y', Y(rows[0].limit) + (hold ? -10 : 5));
          lrTxt.setAttribute('x', hold ? X(14) : X(400));
          lrTxt.setAttribute('y', hold ? Y(LOW) + 20 : Y(TARGET) + 24);
          lrTxt.setAttribute('text-anchor', hold ? 'start' : 'end');
          var end = cur.sim.out && f.gone;
          cross.style.opacity = crossTxt.style.opacity = end ? f.gone : 0;
          if (end) {
            cross.setAttribute('d', 'M' + (x - 7) + ',' + (yR - 7) + 'l14,14m0,-14l-14,14');
            crossTxt.setAttribute('x', x + 14); crossTxt.setAttribute('y', yR + 22);
            lrTxt.style.opacity = 1;
          }
        }
      };
    }

    function layout() {
      var w = stage.clientWidth, phone = w < 640;
      stage.textContent = '';
      var gap = 24, wa = phone ? w : Math.round((w - gap) * 0.54), wb = phone ? w : w - gap - wa;
      A = trough(wa, phone ? 300 : 380);
      B = chart(wb, phone ? 310 : 380, phone ? 64 : 80);
      stage.appendChild(A.svg); stage.appendChild(B.svg);
    }

    function frame(u) {
      var T = cur.time.T, rows = cur.sim.rows, now = u * cur.time.total, n = rows.length - 1;
      var lo = 0, hi = n;
      while (lo < hi) { var m = (lo + hi + 1) >> 1; if (T[m] <= now) lo = m; else hi = m - 1; }
      var i = Math.min(lo, n - 1), hold = cur.time.hold[i], span = T[i + 1] - T[i] - hold;
      var v = Math.max(0, Math.min(1, (now - T[i] - hold) / span)), e = span > 0.1 ? ease(v) : v;
      var a = rows[i], b = rows[i + 1], after = now - T[n];
      /* A run that leaves the drawn walls has diverged, and its limit is held at the last value seen. */
      var lost = cur.sim.out && i + 1 === n, bl = lost ? a.limit : b.limit, bc = lost ? a.c : b.c;
      /* 0 while each step can be followed by eye, 1 when they go by too fast */
      var blur = Math.max(0, Math.min(1, (0.14 - span) / 0.06)), wide = 0;
      for (var k = Math.max(0, i - 1); k <= Math.min(n, i + 2); k++) if (Math.abs(rows[k].p - 1) <= 3) wide += Math.abs(rows[k].p - 1) / 4;
      return {
        blur: ease(blur), wide: wide,
        i: i, e: e, t: i + e, a: a, b: { p: lost ? 1 + (b.p < 1 ? -9 : 9) : b.p, c: bc },
        c: a.c + (bc - a.c) * e, eta: a.eta + (b.eta - a.eta) * e, limit: a.limit + (bl - a.limit) * e,
        gone: cur.sim.out && after > 0 ? Math.min(1, after / 0.5) : 0
      };
    }

    function story(f) {
      if (f.gone) return SAYS[cur.key === 'hold' ? 'held' : 'gone'];
      return SAYS[cur.beats[f.i]];
    }

    var said = '';
    function draw(u) {
      var f = frame(u), s = story(f);
      A.draw(f); B.draw(f);
      if (s !== said) { says.textContent = said = s; }
      return 'Step ' + Math.round(f.t) + '. ' + s;
    }

    layout();
    player = TP.player(pl, { draw: draw, seconds: function () { return cur.time.total; }, watch: stage, label: 'Training step' });
    fig.valley = { player: player, knob: knob, frame: frame, run: function () { return cur; } };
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

  function boot() { var f = document.getElementById('fig-warmup'); if (f && TP.player) init(f); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
