/*
 * pipeline-practice-timeline.js: a loader and an accelerator, first taking turns and then
 * overlapping (#fig-input-timeline, Workshop B #pipeline).
 *
 * One idea: loading the next batch while the accelerator is busy hides the loading time, as long as
 * a batch loads faster than a step runs.
 *
 * All times follow from two numbers, LOAD ms per batch and STEP ms per training step:
 *   taking turns   batch i starts loading when step i - 1 ends
 *   prefetching    batch i starts loading when step i - 1 starts, so one batch is prepared ahead
 *   step i starts when both batch i and step i - 1 are finished
 * The playback reveals the two timelines one after the other. It runs slowly through the first
 * couple of batches and speeds up once the pattern repeats.
 */
(function () {
  'use strict';
  var TP = window.TP = window.TP || {};
  var NS = 'http://www.w3.org/2000/svg';
  var STEP = 100, SLOW = 70, FAST = 190;
  var OPEN = 0.8, BETWEEN = 1.8, END = 1.5;

  function timeline(load, ahead, until) {
    var rows = [], prev = null;
    for (var i = 1; ; i++) {
      var from = prev ? (ahead ? Math.max(prev.ready, prev.start) : prev.end) : 0;
      var ready = from + load, free = prev ? prev.end : 0, start = Math.max(ready, free);
      if (from >= until && start >= until) break;
      prev = { i: i, from: from, ready: ready, free: free, start: start, end: start + STEP };
      rows.push(prev);
    }
    return rows;
  }
  function finished(rows, t) {
    return rows.filter(function (r) { return r.end <= t + 1e-6; }).length;
  }

  /* Seconds of playback against simulated ms: slow up to `calm`, then easing to the faster pace. */
  function pacing(calm, until) {
    var at = [0], dt = 2;
    for (var t = 0; t < until; t += dt) {
      var v = Math.max(0, Math.min(1, (t - calm) / 150));
      at.push(at[at.length - 1] + dt / (SLOW + (FAST - SLOW) * v * v * (3 - 2 * v)));
    }
    var total = at[at.length - 1];
    return {
      total: total,
      ms: function (s) {
        if (s <= 0) return 0;
        if (s >= total) return until;
        var lo = 0, hi = at.length - 1;
        while (hi - lo > 1) { var m = (lo + hi) >> 1; if (at[m] <= s) lo = m; else hi = m; }
        return dt * (lo + (s - at[lo]) / (at[hi] - at[lo]));
      }
    };
  }

  function el(tag, attrs, parent, str) {
    var n = document.createElementNS(NS, tag);
    for (var k in attrs) n.setAttribute(k, attrs[k]);
    if (str != null) n.textContent = str;
    if (parent) parent.appendChild(n);
    return n;
  }

  function init(fig) {
    var stage = fig.querySelector('.ppt-stage'), says = fig.querySelector('.ppt-says'), bar = fig.querySelector('.ppt-controls');
    var load = 80, until = 1000, groups = [], pace = [], player, said = '', timer = 0;

    /* Moving the slider shows both finished timelines, and Play goes through them from the start. */
    var knob = TP.slider(bar, { label: 'Time to load one batch', min: 20, max: 200, step: 5, value: load, text: function (v) { return Math.round(v) + ' ms'; }, draw: function (v) {
      if (!player || v === load) return said;
      load = Math.abs(v - Math.round(v / 5) * 5) < 1e-6 ? Math.round(v) : v;
      layout(); player.pause(); player.seek(1);
      return said;
    } });
    var pl = document.createElement('div');
    pl.className = 'player';
    bar.appendChild(pl);

    function layout() {
      var W = stage.clientWidth, phone = W < 560;
      until = phone ? 600 : 1000;
      var left = phone ? 78 : 96, right = 6, lane = 30, gap = 20, head = 28, group = head + 2 * lane + gap, space = 26;
      var H = 2 * group + space + 34, X = function (t) { return left + (W - left - right) * t / until; };
      stage.textContent = '';
      var svg = el('svg', { width: W, height: H, viewBox: '0 0 ' + W + ' ' + H, role: 'img',
        'aria-label': 'Two timelines of a loader and an accelerator, first taking turns and then overlapping' }, stage);
      groups = [false, true].map(function (ahead, g) {
        var y = g * (group + space), y1 = y + head, y2 = y1 + lane + gap, rows = timeline(load, ahead, until);
        el('text', { x: 0, y: y + 14, class: 'ppt-name' }, svg, ahead ? 'Loading ahead' : 'Taking turns');
        var count = el('text', { x: W - right, y: y + 14, 'text-anchor': 'end', class: 'ppt-count' }, svg);
        el('text', { x: 0, y: y1 + 20, class: 'ppt-lane-name' }, svg, 'Loader');
        el('text', { x: 0, y: y2 + 20, class: 'ppt-lane-name' }, svg, 'Accelerator');
        [y1, y2].forEach(function (v) { el('rect', { x: left, y: v, width: W - left - right, height: lane, class: 'ppt-lane' }, svg); });
        var clip = el('clipPath', { id: 'ppt-clip-' + g }, svg), win = el('rect', { x: left, y: y, width: 0, height: group + 4 }, clip);
        var seen = el('g', { 'clip-path': 'url(#ppt-clip-' + g + ')' }, svg);
        function block(a, b, v, cls, str) {
          b = Math.min(b, until);
          if (b <= a) return;
          var w = X(b) - X(a);
          el('rect', { x: X(a) + 1, y: v, width: Math.max(0, w - 2), height: lane, rx: 3, class: cls }, seen);
          if (str && w > str.length * 7.4 + 4) el('text', { x: (X(a) + X(b)) / 2, y: v + 20, 'text-anchor': 'middle', class: cls + '-text' }, seen, str);
        }
        rows.forEach(function (r) {
          block(r.from, r.ready, y1, 'ppt-load', String(r.i));
          if (r.start > r.free) block(r.free, r.start, y2, 'ppt-wait', phone ? 'wait' : 'waiting');
          block(r.start, r.end, y2, 'ppt-step', String(r.i));
          if (r.ready < until) el('path', { d: 'M' + X(r.ready) + ',' + (y1 + lane) + 'V' + (y1 + lane + gap / 2) + 'H' + X(r.start) + 'V' + y2, class: 'ppt-hand' }, seen);
        });
        var now = el('line', { y1: y1 - 5, y2: y2 + lane + 5, class: 'ppt-now' }, svg);
        return { rows: rows, win: win, now: now, count: count, X: X, left: left };
      });
      var ay = 2 * group + space;
      for (var t = 0; t <= until; t += 200) {
        el('text', { x: X(t), y: ay + 20, class: 'ppt-tick', 'text-anchor': t === 0 ? 'start' : t === until ? 'end' : 'middle' }, svg, t.toLocaleString('en-US') + (t === until ? ' ms' : ''));
      }
      pace = groups.map(function (g) { return pacing(g.rows[1].end, until); });
    }

    function seconds() { return OPEN + pace[0].total + BETWEEN + pace[1].total + END; }

    function story(g, t, over) {
      var r = groups[g].rows, took = Math.round(load), cycle = took + STEP, wait = Math.max(0, took - STEP);
      if (over) {
        return 'In the same ' + until.toLocaleString('en-US') + ' ms, we go from ' + finished(groups[0].rows, until) + ' finished steps to ' + finished(r, until) +
          (wait ? '. That\'s better, but the accelerator still waits ' + wait + ' ms for every batch.' : '.');
      }
      if (g === 0) {
        if (t < r[0].ready) return 'The accelerator has nothing to do until the first batch is loaded.';
        if (t < r[0].end) return 'Now it trains on batch 1, and the loader sits idle.';
        if (t < r[1].ready) return 'The loader only starts on batch 2 once step 1 is done, so the accelerator has to wait again.';
        return 'The same thing happens on every step, so a ' + STEP + ' ms step really takes ' + cycle + ' ms.';
      }
      if (t < r[0].ready) return 'This time, the loader will prepare the next batch while the accelerator is busy.';
      if (t < r[1].start) return 'It starts on batch 2 right away, during step 1.';
      return wait ? 'Loading takes longer than a step, so batch after batch still arrives ' + wait + ' ms late.'
        : 'Each batch is ready before the accelerator needs it, so there is no more waiting.';
    }

    function draw(u) {
      var s = u * seconds() - OPEN, a = pace[0].total, second = s > a + BETWEEN * 0.6;
      var t = [pace[0].ms(s), pace[1].ms(s - a - BETWEEN)];
      groups.forEach(function (g, k) {
        g.win.setAttribute('width', g.X(t[k]) - g.left);
        g.now.setAttribute('x1', g.X(t[k])); g.now.setAttribute('x2', g.X(t[k]));
        g.now.style.opacity = t[k] > 0 && t[k] < until ? 1 : 0;
        var n = finished(g.rows, t[k]);
        g.count.textContent = k === 1 && !second ? '' : n + (n === 1 ? ' step' : ' steps') + ' finished';
      });
      var text = story(second ? 1 : 0, second ? t[1] : t[0], t[1] >= until);
      if (text !== said) says.textContent = said = text;
      return text;
    }

    layout();
    player = TP.player(pl, { draw: draw, seconds: seconds, watch: stage, label: 'Time in the animation' });
    fig.timeline = { player: player, knob: knob };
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

  var fig = document.getElementById('fig-input-timeline');
  if (fig && TP.player) init(fig);
})();
