/*
 * the-tuning-loop-shared-rate.js: a fixed learning rate can reverse a comparison (#fig-shared-rate).
 *
 * One idea: two networks compared at the same learning rate can come out in either order, and the
 * order settles once each network has its own best learning rate.
 *
 * The toy is a parabola in x = log10(learning rate) for each depth, in percentage points:
 *   error(x) = best + 5 (x - at)^2, with (best, at) = (25.0, -2.5) for 4 layers and (23.5, -3.3)
 * for 6 layers. The two parabolas cross at x = -2.7125, a learning rate of about 0.0019.
 * State: x is the shared rate, and u runs from 0 (shared) to 1 (each network at its own best).
 */
(function () {
  'use strict';
  var NS = 'http://www.w3.org/2000/svg';
  var NETS = [
    { id: 'four', name: '4 layers', best: 25, at: -2.5 },
    { id: 'six', name: '6 layers', best: 23.5, at: -3.3 }
  ];
  var C = 5, X0 = -3.9, X1 = -1.8, Y0 = 22, Y1 = 32, LO = -3.5, HI = -2.15, CROSS = -2.7125;
  var TICKS = [0.0002, 0.0005, 0.001, 0.002, 0.005, 0.01];
  var SECONDS = 1.8;

  function err(n, x) { return n.best + C * (x - n.at) * (x - n.at); }
  function rate(x) { return String(Number(Math.pow(10, x).toPrecision(2))); }
  function mix(a, b, v) { return a + (b - a) * v; }
  function pct(v) { return v.toFixed(1) + '%'; }

  var fig = document.getElementById('fig-shared-rate');
  if (!fig) return;
  var stage = fig.querySelector('.rate-stage'), says = fig.querySelector('.rate-says');
  var still = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var x = -2.5, u = 0, goal = 0, raf = 0, last = 0, geo = null;

  function el(name, cls, attrs, parent) {
    var n = document.createElementNS(NS, name);
    if (cls) n.setAttribute('class', cls);
    for (var k in attrs || {}) n.setAttribute(k, attrs[k]);
    parent.appendChild(n);
    return n;
  }
  function text(parent, cls, px, py, anchor, str) {
    var t = el('text', cls, { x: px, y: py, 'text-anchor': anchor }, parent);
    t.textContent = str;
    return t;
  }

  /* controls */
  var row = fig.querySelector('.rate-controls');
  var label = document.createElement('label');
  label.className = 'rate-label';
  label.textContent = 'Learning rate used for both networks';
  var range = document.createElement('input');
  range.type = 'range'; range.min = LO; range.max = HI; range.step = 0.01; range.value = x;
  range.className = 'rate-range';
  label.appendChild(range);
  var btn = document.createElement('button');
  btn.type = 'button'; btn.className = 'btn rate-btn';
  row.appendChild(label); row.appendChild(btn);

  /* everything that does not move */
  function build() {
    var W = Math.max(260, Math.floor(stage.clientWidth)), phone = W < 520;
    var H = phone ? 352 : 400, m = { l: 48, r: 10, t: 32, b: 86 };
    var sx = function (v) { return m.l + (v - X0) / (X1 - X0) * (W - m.l - m.r); };
    var sy = function (v) { return H - m.b - (v - Y0) / (Y1 - Y0) * (H - m.t - m.b); };
    stage.textContent = '';
    var svg = el('svg', '', { width: W, height: H, viewBox: '0 0 ' + W + ' ' + H, role: 'img',
      'aria-label': 'Validation error against learning rate for a 4-layer and a 6-layer network, with the learning rate shared by both marked by a vertical line.' }, stage);
    var bottom = H - m.b, g = { W: W, phone: phone, sx: sx, sy: sy, bottom: bottom, top: m.t, svg: svg };
    [22, 24, 26, 28, 30, 32].forEach(function (v) {
      el('line', 'rate-grid', { x1: m.l, x2: W - m.r, y1: sy(v), y2: sy(v) }, svg);
      text(svg, '', m.l - 8, sy(v) + 4.5, 'end', v + '%');
    });
    g.strip = el('g', '', {}, svg);
    [[X0, CROSS, 'six', 0], [CROSS, X1, 'four', 1]].forEach(function (b) {
      el('rect', 'rate-band ' + b[2], { x: sx(b[0]), y: bottom, width: sx(b[1]) - sx(b[0]), height: 30 }, g.strip);
      text(g.strip, 'rate-name ' + b[2], (sx(b[0]) + sx(b[1])) / 2, bottom + 21, 'middle',
        (b[3] ? '4' : '6') + (phone ? ' looks better' : ' layers look better'));
    });
    TICKS.forEach(function (r, i) {
      var px = sx(Math.log(r) / Math.LN10);
      el('line', 'rate-tick', { x1: px, x2: px, y1: bottom + 30, y2: bottom + 35 }, svg);
      if (!phone || i % 2 === 0) text(svg, '', px, bottom + 50, 'middle', String(r));
    });
    text(svg, '', (m.l + W - m.r) / 2, H - 10, 'middle', 'learning rate');
    text(svg, '', 0, 14, 'start', 'validation error');
    NETS.forEach(function (n) {
      var d = '', reach = Math.sqrt((Y1 - n.best) / C);
      var a = Math.max(X0, n.at - reach), z = Math.min(X1, n.at + reach);
      for (var k = 0; k <= 120; k++) {
        var v = a + (z - a) * k / 120;
        d += (k ? 'L' : 'M') + sx(v).toFixed(1) + ' ' + sy(err(n, v)).toFixed(1);
      }
      el('path', 'rate-curve ' + n.id, { d: d }, svg);
    });
    text(svg, 'rate-name four', sx(-3.62) + 6, sy(31.2), 'start', '4 layers');
    text(svg, 'rate-name six', sx(-2.06) - 6, sy(31.2), 'end', '6 layers');
    g.line = el('line', 'rate-line', { y1: m.t, y2: bottom }, svg);
    g.knob = el('circle', 'rate-knob', { r: 7, cy: bottom }, svg);
    g.balls = NETS.map(function (n) {
      return {
        drop: el('line', 'rate-drop ' + n.id, { y2: bottom }, svg),
        dot: el('circle', 'rate-ball ' + n.id, { r: 7 }, svg),
        value: text(svg, 'rate-value ' + n.id, 0, 0, 'middle', ''),
        where: text(svg, 'rate-value ' + n.id, 0, 0, 'middle', 'at ' + rate(n.at))
      };
    });
    geo = g;
    svg.addEventListener('pointerdown', function (e) {
      svg.setPointerCapture(e.pointerId);
      if (e.pointerType !== 'touch') share(at(e));   /* a finger may be about to scroll the page */
    });
    svg.addEventListener('pointermove', function (e) { if (svg.hasPointerCapture(e.pointerId)) share(at(e)); });
    draw();
  }
  function at(e) {
    var px = e.clientX - geo.svg.getBoundingClientRect().left;
    return X0 + (px - geo.sx(X0)) / (geo.sx(X1) - geo.sx(X0)) * (X1 - X0);
  }

  function draw() {
    var g = geo, e = u * u * (3 - 2 * u), px = g.sx(x);
    g.line.setAttribute('x1', px); g.line.setAttribute('x2', px); g.knob.setAttribute('cx', px);
    g.line.setAttribute('y1', g.sy(Math.max(err(NETS[0], x), err(NETS[1], x))));
    g.line.style.opacity = g.knob.style.opacity = 1 - e;
    g.strip.style.opacity = 1 - e;
    NETS.forEach(function (n, i) {
      var b = g.balls[i], v = x + (n.at - x) * e, y = err(n, v), bx = g.sx(v), by = g.sy(y);
      b.dot.setAttribute('cx', bx); b.dot.setAttribute('cy', by);
      b.drop.setAttribute('x1', bx); b.drop.setAttribute('x2', bx); b.drop.setAttribute('y1', by);
      b.drop.style.opacity = e;
      var side = i === 0 ? 1 : -1, end = i === 0 && g.phone ? 26 : 0;
      b.value.textContent = pct(y);
      /* beside the ball, on the side of the curve that is clear: above where it falls toward the
         label, below where it is flat or rising. It slides under the ball as the ball settles. */
      var k = Math.min(1, Math.max(0, ((v - n.at) * side + 0.3) / 0.2)), wide = 21;
      b.value.setAttribute('x', bx + mix(side * (13 + wide), end, e));
      b.value.setAttribute('y', mix(by - 8 + 30 * k, by + 24, e));
      b.where.setAttribute('x', bx + end); b.where.setAttribute('y', by + 42);
      b.where.style.opacity = Math.max(0, (e - 0.8) / 0.2);
    });
    range.style.setProperty('--at', ((x - LO) / (HI - LO) * 100).toFixed(1) + '%');
  }

  function speak() {
    var a = err(NETS[0], x), b = err(NETS[1], x), r = rate(x);
    range.setAttribute('aria-valuetext', r);
    btn.textContent = goal ? 'Go back to one shared rate' : 'Retune both networks';
    if (goal && u < 1) {
      says.textContent = 'Now each network moves to the learning rate that suits it best.';
    } else if (goal) {
      says.textContent = 'With its own best learning rate, the 6-layer network gets down to 23.5% and the 4-layer network to 25.0%, so we would switch to 6 layers. The shared rate no longer matters.';
    } else if (pct(a) === pct(b)) {
      says.textContent = 'At a learning rate of ' + r + ', both networks come out at ' + pct(a) + ' and we would call it a tie.';
    } else {
      says.textContent = 'At a learning rate of ' + r + ', the 4-layer network gets ' + pct(a) + ' and the 6-layer network gets ' + pct(b) +
        (a < b ? ', so we would stay with 4 layers.' : ', so we would switch to 6 layers.');
    }
  }
  function tick(now) {
    var dt = Math.min(50, now - last) / 1000;
    last = now;
    u = goal ? Math.min(1, u + dt / SECONDS) : Math.max(0, u - dt / SECONDS);
    draw();
    raf = u === goal ? 0 : window.requestAnimationFrame(tick);
    if (!raf) speak();
  }
  function go(to) {
    goal = to;
    if (still) { u = to; speak(); draw(); return; }
    speak();
    last = window.performance.now();
    if (!raf) raf = window.requestAnimationFrame(tick);
  }
  function share(v) {
    x = Math.min(HI, Math.max(LO, v));
    range.value = x;
    goal = 0;                       /* balls that had moved apart come back together on the way */
    if (still) u = 0;
    if (u > 0 && !raf) { last = window.performance.now(); raf = window.requestAnimationFrame(tick); }
    speak(); draw();
  }

  range.addEventListener('input', function () { share(Number(range.value)); });
  btn.addEventListener('click', function () { go(goal ? 0 : 1); });
  build(); speak();
  if (window.ResizeObserver) {
    new window.ResizeObserver(function () {
      if (Math.abs(stage.clientWidth - geo.W) > 1) build();
    }).observe(stage);
  }
})();
