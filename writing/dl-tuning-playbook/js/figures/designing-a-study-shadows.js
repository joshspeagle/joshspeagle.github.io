/*
 * designing-a-study-shadows.js: sixteen trials arrive one at a time (#fig-shadows, page 5 #coverage).
 *
 * One idea: each trial casts a shadow on the learning-rate axis, and a grid keeps landing on the
 * same few learning rates while random and quasi-random search try a new one every time.
 *
 * Points come from TP.coverage (grid, uniform random and shifted scrambled Halton, two axes,
 * seed 1). The picture is a pure function of the position in the animation.
 */
(function () {
  'use strict';
  var TP = window.TP = window.TP || {};
  var NS = 'http://www.w3.org/2000/svg', N = 16, SLOW = 5;
  var KINDS = [['grid', 'Grid'], ['random', 'Random'], ['quasi', 'Quasi-random']];

  /* Start of each arrival in seconds: the first few are slow, and there is a pause at the fifth,
     which is where the grid starts to repeat itself. */
  var START = [], LAST = 0;
  for (var i = 0, t = 0.4; i < N; i++) { START.push(t); t += i < SLOW ? 1.7 : 0.95; }
  LAST = START[N - 1] + 1.6;
  var TOTAL = LAST + 4;

  function ease(v) { v = Math.max(0, Math.min(1, v)); return v * v * (3 - 2 * v); }
  function el(tag, attrs, parent, text) {
    var n = document.createElementNS(NS, tag);
    for (var k in attrs) n.setAttribute(k, attrs[k]);
    if (text != null) n.textContent = text;
    if (parent) parent.appendChild(n);
    return n;
  }

  function data(kind) {
    var pts = TP.coverage.points(kind, 2, N, 1), seen = [];
    var rows = pts.map(function (p) {
      var level = seen.filter(function (x) { return Math.abs(x - p[0]) < 1e-9; }).length;
      seen.push(p[0]);
      return { x: p[0], y: p[1], level: level };
    });
    var xs = [0].concat(seen.slice().sort(function (a, b) { return a - b; }), 1), gap = [0, 0];
    for (var i = 1; i < xs.length; i++) if (xs[i] - xs[i - 1] > gap[1] - gap[0] + 1e-9) gap = [xs[i - 1], xs[i]];
    return { kind: kind, rows: rows, gap: gap };
  }

  function init(fig) {
    var stage = fig.querySelector('.das-stage'), says = fig.querySelector('.das-says');
    var sets = KINDS.map(function (k) { return data(k[0]); });
    var panels = [], player, timer = 0;

    function panel(d, name, w, h, phone) {
      var svg = el('svg', { width: w, height: h, viewBox: '0 0 ' + w + ' ' + h, role: 'img', 'aria-label': name + ' search: sixteen trials and their shadows on the learning-rate axis' });
      var L = 26, R = 6, top = 30, axis = h - 48, bot = axis - 66, r = phone ? 5 : 5.5;
      function X(v) { return L + (w - L - R) * v; }
      function Y(v) { return bot - (bot - top) * v; }
      el('text', { x: L, y: 18, class: 'das-name' }, svg, name);
      var count = el('text', { x: w - R, y: 18, class: 'das-count', 'text-anchor': 'end' }, svg);
      el('rect', { x: L, y: top, width: w - L - R, height: bot - top, class: 'das-space' }, svg);
      el('text', { x: 0, y: 0, class: 'das-tick', 'text-anchor': 'middle', transform: 'translate(15,' + (top + bot) / 2 + ') rotate(-90)' }, svg, 'weight decay');
      var gap = el('g', { class: 'das-gap' }, svg);
      el('rect', { x: X(d.gap[0]), y: axis - 46, width: X(d.gap[1]) - X(d.gap[0]), height: 46 }, gap);
      el('path', { d: 'M' + X(0) + ',' + axis + 'H' + X(1), class: 'das-axis' }, svg);
      var gx = Math.max(L + 38, Math.min(w - R - 38, (X(d.gap[0]) + X(d.gap[1])) / 2));
      el('text', { x: gx, y: axis + 18, 'text-anchor': 'middle' }, gap, 'widest gap');
      el('text', { x: X(0.5), y: h - 8, class: 'das-tick', 'text-anchor': 'middle' }, svg, 'learning rate');
      var marks = d.rows.map(function (p) {
        var x = X(p.x), y = Y(p.y), rest = axis - r - 1 - p.level * (2 * r + 0.5);
        var beam = el('path', { class: 'das-beam' }, svg);
        var dot = el('circle', { cx: x, cy: y, r: r, class: 'das-dot' }, svg);
        var fall = el('circle', { cx: x, cy: y, r: r, class: 'das-fall' }, svg);
        return { x: x, y: y, rest: rest, beam: beam, dot: dot, fall: fall };
      });
      return {
        svg: svg,
        draw: function (now) {
          var tried = 0;
          marks.forEach(function (m, i) {
            var s = now - START[i], pace = i < SLOW ? 1 : 0.75;
            var a = ease(s / 0.35), f = ease((s / pace - 0.45) / 0.8), old = ease((s / pace - 1.3) / 0.5);
            var y = m.y + (m.rest - m.y) * f;
            m.dot.style.opacity = a * (1 - 0.6 * old);
            m.fall.style.opacity = Math.min(1, 6 * f);
            m.fall.setAttribute('cy', y);
            m.beam.setAttribute('d', 'M' + m.x + ',' + m.y + 'V' + y);
            m.beam.style.opacity = 0.6 * Math.min(1, 6 * f) * (1 - old);
            if (f > 0.98 && d.rows[i].level === 0) tried++;
          });
          count.textContent = tried === 1 ? '1 learning rate' : tried + ' learning rates';
          gap.style.opacity = ease((now - LAST) / 0.9);
        }
      };
    }

    function layout() {
      var w = stage.clientWidth, phone = w < 700, gap = 30, one = phone ? w : Math.floor((w - 2 * gap) / 3);
      stage.textContent = '';
      panels = sets.map(function (d, i) {
        var p = panel(d, KINDS[i][1], one, phone ? 232 : 360, phone);
        stage.appendChild(p.svg);
        return p;
      });
    }

    function story(now) {
      if (now < START[4] + 0.9) return 'Each new trial drops a shadow onto the learning-rate axis. For the first four trials, all three searches try a new learning rate every time.';
      if (now < START[9]) return 'From the fifth trial on, the grid only changes the weight decay, so its shadows land on learning rates it has already tried.';
      if (now < LAST) return 'Random and quasi-random search are still trying a new learning rate with every trial.';
      return 'After 16 trials the grid has tried 4 learning rates and the others have tried 16. The orange band is the widest stretch each search left empty.';
    }

    var said = '';
    function draw(u) {
      var now = u * TOTAL, s = story(now), n = START.filter(function (v) { return v <= now; }).length;
      panels.forEach(function (p) { p.draw(now); });
      if (s !== said) says.textContent = said = s;
      return n + ' of 16 trials. ' + s;
    }

    layout();
    player = TP.player(fig.querySelector('.player'), { draw: draw, seconds: function () { return TOTAL; }, watch: stage, label: 'Trials placed so far' });
    fig.study = { player: player, sets: sets };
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

  function boot() { var f = document.getElementById('fig-shadows'); if (f && TP.player && TP.coverage) init(f); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
