/*
 * batch-size-race.js: several batch sizes training toward the same loss at the same clock rate
 * (#fig-race). Each lane is one run. The number of steps comes from the toy problem and the time per
 * step from the toy GPU (batch-size-toy.js). One hop is 10 steps, so a lane with fewer steps to do
 * takes longer hops, and a batch that fills the GPU takes them more slowly.
 */
(function () {
  'use strict';
  var TP = window.TP, T = TP.batchToy, el = T.el;
  var SIZES = [128, 256, 512, 1024, 2048], HOP = 10, SPEED = 1.5;   /* toy seconds shown per second */

  function init(fig) {
    var stage = fig.querySelector('.race-stage'), lanes, end = 0, draw = function () {}, player;
    lanes = SIZES.map(function (B) {
      var steps = Math.round(T.best(B).steps), t = T.stepTime(B);
      end = Math.max(end, steps * t);
      return { B: B, steps: steps, t: t, time: steps * t };
    });
    var first = lanes.slice().sort(function (a, b) { return a.time - b.time; })[0];

    function layout(w) {
      var ph = w < 560, L = ph ? 52 : 78, R = ph ? 52 : 84, H = ph ? 54 : 62, top = 34, h = top + H * lanes.length + 8;
      var svg = el('svg', { width: w, height: h, viewBox: '0 0 ' + w + ' ' + h, role: 'img', 'aria-label': 'Five batch sizes moving from the start of training to the same target loss' });
      var x1 = w - R, len = x1 - L;
      el('text', { x: 0, y: 14 }, svg, 'batch size');
      el('text', { x: x1, y: 14, 'text-anchor': 'middle' }, svg, 'target loss');
      el('line', { x1: x1, x2: x1, y1: 22, y2: h - 4, 'class': 'race-goal' }, svg);
      var parts = lanes.map(function (r, i) {
        var y = top + H * (i + 1) - 14, stride = len * HOP / r.steps, up = Math.min(H * 0.62, stride * 0.5);
        el('text', { x: 0, y: y + 5, 'class': 'race-size' }, svg, T.num(r.B));
        el('line', { x1: L, x2: x1, y1: y, y2: y, 'class': 'bs-grid' }, svg);
        return {
          r: r, y: y, stride: stride, up: up,
          trail: el('path', { 'class': 'race-trail' }, svg), ball: el('circle', { r: ph ? 5.5 : 7, 'class': 'race-ball' }, svg),
          done: el('text', { x: x1 + (ph ? 9 : 14), y: y + 5, 'class': 'race-time' }, svg, Math.round(r.time) + ' s')
        };
      });
      stage.textContent = '';
      stage.appendChild(svg);

      /* the arc of one hop, cut off at fraction v of its length; the last hop can be a shorter one */
      function arc(x, p, v, y, size) {
        var d = '', n = 14;
        for (var k = 1; k <= n; k++) { var s = v * k / n; d += 'L' + (x + p.stride * size * s).toFixed(1) + ',' + (y - 4 * p.up * size * s * (1 - s)).toFixed(1); }
        return d;
      }
      draw = function (u) {
        var now = Math.min(u, 1) * (end + 1.5);
        parts.forEach(function (p) {
          var q = Math.min(now / p.r.t, p.r.steps) / HOP, last = p.r.steps / HOP, n = Math.min(Math.floor(q), Math.ceil(last) - 1);
          var size = Math.min(1, last - n), f = Math.min(1, (q - n) / size), e = f * f * (3 - 2 * f);
          var d = 'M' + L + ',' + p.y;
          for (var i = 0; i < n; i++) d += arc(L + i * p.stride, p, 1, p.y, 1);
          if (e > 0) d += arc(L + n * p.stride, p, e, p.y, size);
          p.trail.setAttribute('d', d);
          p.ball.setAttribute('cx', L + (n + e * size) * p.stride);
          p.ball.setAttribute('cy', p.y - 4 * p.up * size * e * (1 - e));
          var over = Math.max(0, Math.min(1, (now - p.r.time) / 0.6));
          p.done.style.opacity = over;
          var win = p.r === first;
          p.done.setAttribute('class', 'race-time' + (win ? ' is-first' : ''));
        });
        var home = lanes.filter(function (r) { return now >= r.time - 1e-9; }).sort(function (a, b) { return a.time - b.time; });
        return Math.round(Math.min(now, end)) + ' seconds of training. ' + (home.length ? 'Finished so far: batch size ' + home.map(function (r) { return T.num(r.B); }).join(', ') + '.' : 'No run has finished.');
      };
    }
    T.fit(stage, function (w) { layout(w); if (player) player.redraw(); });
    player = TP.player(fig.querySelector('.player'), {
      draw: function (u) { return draw(u); }, seconds: function () { return (end + 1.5) / SPEED; }, watch: stage, label: 'Training time'
    });
    fig.race = { player: player, lanes: lanes };
  }
  function boot() { var f = document.getElementById('fig-race'); if (f && TP.player) init(f); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
