/*
 * adopting-a-change-charts.js: two charts of post 8, drawn to the width of the page.
 *
 * #fig-gain: the gap between two averages that is two standard errors wide, 2 sigma sqrt(2 / N),
 *   against N, the number of new runs of each configuration. Sliders set sigma and the measured gain.
 * #fig-repeat: eight repeats of one tuning study. The winner of study j has true error
 *   m_j = 23 + 0.3 z_j, and each of its five runs scores m_j + 0.1 e. Rerunning the first winner
 *   shows the spread of e only, and repeating the study shows the spread of m_j as well.
 */
(function () {
  'use strict';
  var TP = window.TP = window.TP || {};
  var NS = 'http://www.w3.org/2000/svg';
  var SIGMA = 0.1, STUDY = 0.3, SEED = 81, ROWS = 8, RUNS = 5;

  function el(tag, attrs, parent, text) {
    var n = document.createElementNS(NS, tag);
    for (var k in attrs) n.setAttribute(k, attrs[k]);
    if (text != null) n.textContent = text;
    if (parent) parent.appendChild(n);
    return n;
  }
  function frame(w, h, label) {
    return el('svg', { width: w, height: h, viewBox: '0 0 ' + w + ' ' + h, role: 'img', 'aria-label': label });
  }

  /* Two standard errors against the number of runs, for a seed-to-seed standard deviation and a gain
     that the reader sets. The line for the gain crosses the curve at N = 8 (sd / gain)^2. */
  function gain(fig) {
    var stage = fig.querySelector('.adopt-stage'), says = fig.querySelector('.fig-says'), host = fig.querySelector('.fig-knobs');
    var sd = SIGMA, got = 0.15, MAX = 0.4, was = 0, ready = false, knobs = [];
    function need(n) { return 2 * sd * Math.sqrt(2 / n); }
    function draw() {
      if (!ready) return '';
      var w = stage.clientWidth, phone = w < 560, h = phone ? 300 : 340, L = 44, R = 14, top = 34, bot = h - 46, n, line = [];
      function X(n) { return L + (w - L - R) * (n - 0.4) / 20; }
      function Y(v) { return bot - (bot - top) * Math.min(v, MAX) / MAX; }
      var svg = frame(w, h, 'The gain that equals two standard errors against the number of new runs of each configuration, with the measured gain as a horizontal line');
      for (n = 1; n <= 20.0001; n += 0.05) line.push(X(n).toFixed(1) + ',' + Y(need(n)).toFixed(1));
      el('path', { d: 'M' + line.join('L') + 'L' + X(20) + ',' + bot + 'L' + X(1) + ',' + bot + 'Z', class: 'adopt-noise' }, svg);
      [0, 0.1, 0.2, 0.3, 0.4].forEach(function (v) {
        el('line', { x1: L, x2: w - R, y1: Y(v), y2: Y(v), class: 'adopt-grid' }, svg);
        el('text', { x: L - 8, y: Y(v) + 5, 'text-anchor': 'end' }, svg, v.toFixed(1));
      });
      el('path', { d: 'M' + line.filter(function (q) { return +q.split(',')[1] > top + 0.2; }).join('L'), class: 'adopt-line' }, svg);
      [1, 5, 10, 15, 20].forEach(function (v) { el('text', { x: X(v), y: bot + 20, 'text-anchor': 'middle' }, svg, v); });
      el('text', { x: (L + w - R) / 2, y: h - 6, 'text-anchor': 'middle' }, svg, 'new runs of each configuration');
      el('text', { x: 2, y: 16 }, svg, 'gain (points of error)');
      var cross = 8 * sd * sd / (got * got), at = Math.max(1, cross), whole = Math.max(1, Math.ceil(cross - 1e-9)), y = Y(got);
      el('line', { x1: L, x2: w - R, y1: y, y2: y, class: 'adopt-got' }, svg);
      if (at <= 20) {
        el('line', { x1: X(at), x2: w - R, y1: y, y2: y, class: 'adopt-got is-clear' }, svg);
        el('line', { x1: X(at), x2: X(at), y1: y, y2: bot, class: 'adopt-drop' }, svg);
        el('circle', { cx: X(at), cy: y, r: 6, class: 'adopt-cross' }, svg);
      }
      /* above the curve as well as the line, wherever the curve is the higher of the two */
      el('text', { x: w - R, y: Math.min(y, Y(need(phone ? 9 : 14.5))) - 9, 'text-anchor': 'end', class: 'adopt-got-text' }, svg, 'the gain we measured');
      var low = Y(need(14));
      if (bot - low > 26) {
        /* the label steps aside when the drop line comes through it */
        var near = Math.abs(X(Math.min(at, 40)) - X(14)) - (phone ? 52 : 78);
        el('text', { x: X(14), y: (low + bot) / 2 + 5, 'text-anchor': 'middle' }, svg, phone ? 'could be noise' : 'could easily be noise').style.opacity = Math.max(0, Math.min(1, near / 12));
      }
      stage.textContent = ''; stage.appendChild(svg);
      var t = whole === 1 ? 'A gain of ' + got.toFixed(2) + ' points is already more than two standard errors with one new run of each.'
        : 'We need ' + whole + ' new runs of each configuration before a gain of ' + got.toFixed(2) + ' points is more than two standard errors.' + (whole > 20 ? ' That\'s off the right side of the chart.' : '');
      if (says.textContent !== t) says.textContent = t;
      return t;
    }
    function two(v) { return v.toFixed(2); }
    knobs.push(TP.slider(host, { label: 'Gain we measured', min: 0.03, max: 0.35, value: got, text: two, draw: function (v) { got = v; return draw(); } }));
    knobs.push(TP.slider(host, { label: 'Spread between seeds (SD)', min: 0.02, max: 0.2, value: sd, text: two, draw: function (v) { sd = v; return draw(); } }));
    fig.knobs = knobs; ready = true;
    was = stage.clientWidth; draw();
    if (window.ResizeObserver) new ResizeObserver(function () {
      if (stage.clientWidth !== was) { was = stage.clientWidth; window.requestAnimationFrame(draw); }
    }).observe(stage);
  }

  function studies() {
    var g = TP.prng.create(SEED), out = [];
    for (var j = 0; j < ROWS; j++) {
      var m = 23 + STUDY * g.normal(), runs = [];
      for (var k = 0; k < RUNS; k++) runs.push(m + SIGMA * g.normal());
      out.push({ runs: runs, avg: runs.reduce(function (s, v) { return s + v; }, 0) / RUNS });
    }
    return out;
  }

  function repeat(w) {
    var phone = w < 560, row = phone ? 25 : 27, h = 150 + row * ROWS + 40, L = 10, R = 10, lo = 22.2, hi = 23.8;
    var svg = frame(w, h, 'Five reruns of one winner sit close together, while the winners of repeated studies are spread much more widely');
    var data = studies();
    function X(v) { return L + (w - L - R) * (v - lo) / (hi - lo); }
    function bracket(a, b, y, cls, text) {
      el('path', { d: 'M' + X(a) + ',' + (y - 6) + 'v6H' + X(b) + 'v-6', class: 'adopt-bracket ' + cls }, svg);
      var mid = Math.max(L + text.length * 3.6, Math.min(w - R - text.length * 3.6, (X(a) + X(b)) / 2));
      el('text', { x: mid, y: y + 19, 'text-anchor': 'middle', class: cls + '-text' }, svg, text);
    }
    function range(a) { return [Math.min.apply(null, a), Math.max.apply(null, a)]; }
    el('text', { x: L, y: 18, class: 'adopt-one-text' }, svg, 'the winner of our study, trained 5 times');
    var y = 42;
    data.forEach(function (d, j) {
      if (j === 1) { y = 128; el('text', { x: L, y: y - 22, class: 'adopt-many-text' }, svg, phone ? 'winners of 7 repeats of the study' : 'winners of 7 repeats of the whole study, 5 runs each'); }
      el('line', { x1: L, x2: w - R, y1: y, y2: y, class: 'adopt-grid' }, svg);
      d.runs.forEach(function (v) { el('circle', { cx: X(v), cy: y, r: phone ? 4 : 5, class: j ? 'adopt-many' : 'adopt-one' }, svg); });
      if (j) el('line', { x1: X(d.avg), x2: X(d.avg), y1: y - 9, y2: y + 9, class: 'adopt-avg' }, svg);
      if (!j) { var one = range(d.runs); bracket(one[0], one[1], y + 14, 'adopt-one', 'spread we can see by rerunning'); }
      y += row;
    });
    var all = range(data.map(function (d) { return d.avg; }));
    bracket(all[0], all[1], y - 4, 'adopt-many', 'spread of the averages');
    y += 30;
    [22.4, 22.8, 23.2, 23.6].forEach(function (v) { el('text', { x: X(v), y: y + 14, 'text-anchor': 'middle' }, svg, v.toFixed(1)); });
    el('text', { x: w / 2, y: y + 34, 'text-anchor': 'middle' }, svg, 'validation error (%)');
    svg.setAttribute('height', y + 40); svg.setAttribute('viewBox', '0 0 ' + w + ' ' + (y + 40));
    return svg;
  }

  function mount(sel, make) {
    var host = document.querySelector(sel), was = 0;
    if (!host) return;
    function show() {
      if (host.clientWidth === was) return;
      was = host.clientWidth; host.textContent = ''; host.appendChild(make(was));
    }
    show();
    if (window.ResizeObserver) new ResizeObserver(function () { window.requestAnimationFrame(show); }).observe(host);
  }
  var g = document.getElementById('fig-gain');
  if (g && TP.slider) gain(g);
  mount('#fig-repeat .adopt-stage', repeat);
})();
