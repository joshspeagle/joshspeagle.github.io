/*
 * designing-a-study-luck.js: how much the best of a small study depends on luck (#fig-luck, page 5 #trials).
 *
 * One idea: draw a study from the same pool of trials many times and its best result moves around,
 * by a lot with 6 trials and by much less with 20. A slider sets the size of the second study.
 *
 * The pool is TP.bestOfK.pool(104), 100 simulated trials whose best-of-6 and best-of-20 spreads were
 * matched to the Playbook's box plot. The 100 studies come from seed 3609, whose spread at every size
 * from 6 to 20 is within 0.001 of the spread over 40,000 studies. The picture is a pure function of the position in the animation.
 */
(function () {
  'use strict';
  var TP = window.TP = window.TP || {};
  var NS = 'http://www.w3.org/2000/svg', POOL = 104, SEED = 3609, STUDIES = 100, SIZES = [6, 20], LO = 0.224, HI = 0.35;
  var SHOWN = 3, SLOW = 3.2, RAIN = 7.5, REST = 2.6;   /* studies shown in full, seconds each, seconds for the others, pause */

  function ease(v) { v = Math.max(0, Math.min(1, v)); return v * v * (3 - 2 * v); }
  function el(tag, attrs, parent, text) {
    var n = document.createElementNS(NS, tag);
    for (var k in attrs) n.setAttribute(k, attrs[k]);
    if (text != null) n.textContent = text;
    if (parent) parent.appendChild(n);
    return n;
  }

  var PHASE = SHOWN * SLOW + RAIN + REST, TOTAL = 0.8 + SIZES.length * PHASE;
  function start(k, s) {
    var t0 = 0.8 + k * PHASE;
    return s < SHOWN ? t0 + s * SLOW : t0 + SHOWN * SLOW + (RAIN - 1.6) * (s - SHOWN) / (STUDIES - SHOWN);
  }

  function compute() {
    var pool = TP.bestOfK.pool(POOL), out = {}, few = SIZES[0], many = SIZES[1];
    for (var t = 0; t < STUDIES; t++) {
      TP.bestOfK.drawStep(pool, TP.prng.create(TP.prng.deriveSeed(SEED, t))).forEach(function (s) {
        if (s.K !== many) return;
        /* a study of K trials is the first K picks of the larger one */
        for (var K = few; K <= many; K++) {
          var picks = s.indices.slice(0, K), win = -1;
          picks.forEach(function (i) { if (pool[i].feasible && (win < 0 || pool[i].y < pool[win].y)) win = i; });
          (out[K] = out[K] || []).push({ K: K, indices: picks, best: win < 0 ? Infinity : pool[win].y, bestIndex: win });
        }
      });
    }
    return { pool: pool, of: out, studies: [out[SIZES[0]], out[SIZES[1]]] };
  }

  /* Stack dots of width w along x, each in the lowest free place. Returns the height of each. */
  function stack(xs, w) {
    var put = [];
    return xs.map(function (x) {
      var bin = Math.round(x / w), n = put[bin] = (put[bin] || 0) + 1;
      return { x: bin * w, level: n - 1 };
    });
  }

  function init(fig) {
    var stage = fig.querySelector('.das-stage'), says = fig.querySelector('.das-says');
    var D = compute(), view, player, timer = 0, size = SIZES[1], shift = 1, raf = 0, last = 0;
    var still = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    function layout() {
      var w = stage.clientWidth, phone = w < 560, r = phone ? 2.6 : 3.3, bin = 2 * r + 0.4, L = 6, R = 6;
      function X(v) { return L + (w - L - R) * (v - LO) / (HI - LO); }
      var inside = D.pool.map(function (t) { return t.feasible && t.y <= HI; });
      var px = stack(D.pool.map(function (t, i) { return inside[i] ? X(t.y) : -1e4 - 50 * i; }), bin);
      var all = {}, most = 0;
      Object.keys(D.of).forEach(function (K) {
        all[K] = stack(D.of[K].map(function (s) { return X(Math.min(HI, s.best)); }), bin);
        if (+K > SIZES[0]) most = Math.max(most, tall(all[K]));
      });
      var piles = [all[SIZES[0]], all[size]];
      function tall(p) { return Math.max.apply(null, p.map(function (q) { return q.level; })) + 1; }
      var y = 30, rows = [];
      y += tall(px.filter(function (q, i) { return inside[i]; })) * bin + 12; rows.push(y);
      [tall(piles[0]), most].forEach(function (n) { y += 46 + n * bin + 4; rows.push(y); });   /* room for every size, so nothing moves with the slider */
      var h = y + 66;
      stage.textContent = '';
      var svg = el('svg', { width: w, height: h, viewBox: '0 0 ' + w + ' ' + h, role: 'img', 'aria-label': 'One hundred trials, and the best results of many studies drawn from them of two sizes' }, stage);
      function label(row, txt, cls) { return el('text', { x: w - R, y: row, class: cls || 'das-name', 'text-anchor': 'end' }, svg, txt); }
      label(18, '100 trials');
      var off = inside.filter(function (v) { return !v; }).length;
      label(36, off + ' of them are worse than ' + HI, 'das-tick');
      label(rows[0] + 34, 'best of 6 trials');
      var second = label(rows[1] + 34, 'best of ' + size + ' trials');
      rows.forEach(function (v) { el('path', { d: 'M' + L + ',' + v + 'H' + (w - R), class: 'das-axis' }, svg); });
      [0.24, 0.26, 0.28, 0.3, 0.32, 0.34].forEach(function (v) {
        el('text', { x: X(v), y: rows[2] + 38, class: 'das-tick', 'text-anchor': 'middle' }, svg, v.toFixed(2));
      });
      el('text', { x: w / 2, y: h - 6, class: 'das-tick', 'text-anchor': 'middle' }, svg, 'validation error');
      var at = px.map(function (q, i) { return inside[i] ? [q.x, rows[0] - r - 1 - q.level * bin] : null; });
      var pool = at.map(function (p) { return p && el('circle', { cx: p[0], cy: p[1], r: r, class: 'das-pool' }, svg); });
      var lit = at.map(function (p) { return p && el('circle', { cx: p[0], cy: p[1], r: r + 0.6, class: 'das-dot' }, svg); });
      var ring = el('circle', { r: r + 4, class: 'das-ring' }, svg);
      var half = SIZES.map(function (K, k) {
        var b = TP.bestOfK.box(D.studies[k].map(function (s) { return s.best; })), g = el('g', { class: 'das-half' }, svg), yy = rows[k + 1] + 8;
        g.bar = el('path', { d: 'M' + X(b.q25) + ',' + yy + 'H' + X(b.q75) }, g);
        g.name = el('text', { x: X(b.q75) + 9, y: yy + 5 }, g, 'middle half of the studies');
        g.at = [X(b.q25), X(b.q75)]; g.yy = yy;
        return g;
      });
      var drops = D.studies.map(function (list, k) {
        return list.map(function (s, i) {
          var to = [piles[k][i].x, rows[k + 1] - r - 1 - piles[k][i].level * bin];
          var from = (s.bestIndex >= 0 && at[s.bestIndex]) || [to[0], rows[0]];
          return { from: from, to: to, dot: el('circle', { r: r, class: 'das-win' }, svg) };
        });
      });
      function part(a, b) { return a + (b - a) * ease(shift); }
      view = {
        /* the second row moves to the results of a study of another size */
        change: function () {
          var v = shift < 1 ? shift : 1, b = TP.bestOfK.box(D.studies[1].map(function (s) { return s.best; })), h = half[1];
          drops[1].forEach(function (d, i) {
            var to = [all[size][i].x, rows[2] - r - 1 - all[size][i].level * bin], s = D.studies[1][i];
            d.old = d.old && v < 1 ? [part(d.old[0], d.to[0]), part(d.old[1], d.to[1])] : d.to;
            d.to = to;
            d.from = (s.bestIndex >= 0 && at[s.bestIndex]) || [to[0], rows[0]];
          });
          h.old = h.old && v < 1 ? [part(h.old[0], h.at[0]), part(h.old[1], h.at[1])] : h.at;
          h.at = [X(b.q25), X(b.q75)];
          second.textContent = 'best of ' + size + ' trials';
        },
        draw: function (now) {
          var glow = new Array(at.length), mark = null, k, s;
          for (k = 0; k < SIZES.length; k++) {
            for (s = 0; s < SHOWN; s++) {
              var v = now - start(k, s);
              if (v < 0 || v > SLOW) continue;
              var on = ease(v / 0.5) * (1 - ease((v - 2.7) / 0.45));
              D.studies[k][s].indices.forEach(function (i) { glow[i] = on; });
              mark = { at: at[D.studies[k][s].bestIndex], on: ease((v - 0.8) / 0.4) * (1 - ease((v - 2.7) / 0.45)) };
            }
          }
          lit.forEach(function (c, i) { if (c) c.style.opacity = glow[i] || 0; });
          ring.style.opacity = mark && mark.at ? mark.on : 0;
          if (mark && mark.at) { ring.setAttribute('cx', mark.at[0]); ring.setAttribute('cy', mark.at[1]); }
          drops.forEach(function (list, kk) {
            list.forEach(function (d, i) {
              var t = now - start(kk, i), f = i < SHOWN ? ease((t - 1.5) / 1.1) : ease(t / 1.6);
              var tx = d.to[0], ty = d.to[1];
              if (d.old && shift < 1) { tx = part(d.old[0], tx); ty = part(d.old[1], ty); }
              var y = d.from[1] + (ty - d.from[1]) * f;
              /* dots for the second row are faint while they pass behind the first one */
              d.dot.style.opacity = f <= 0 ? 0 : kk ? 0.15 + 0.85 * ease((y - rows[1] - 8) / 30) : 1;
              d.dot.setAttribute('cx', d.from[0] + (tx - d.from[0]) * f);
              d.dot.setAttribute('cy', y);
            });
            var g = half[kk], lo = g.at[0], hi = g.at[1];
            if (g.old && shift < 1) { lo = part(g.old[0], lo); hi = part(g.old[1], hi); }
            g.bar.setAttribute('d', 'M' + lo + ',' + g.yy + 'H' + hi); g.name.setAttribute('x', hi + 9);
            g.style.opacity = ease((now - start(kk, 0) - SHOWN * SLOW - RAIN) / 0.8);
          });
        }
      };
    }

    function width(k) { var b = TP.bestOfK.box(D.studies[k].map(function (s) { return s.best; })); return b.q75 - b.q25; }
    function story(now) {
      var k = now < start(1, 0) ? 0 : 1, K = k ? size : SIZES[0], v = now - start(k, 0);
      if (v < SHOWN * SLOW) return 'A study of ' + K + ' trials is ' + K + ' random picks from the pool, shown in blue, and we keep only the best one.';
      if (v < SHOWN * SLOW + RAIN) return 'Now we do the same thing until we have 100 studies of ' + K + ' trials.';
      return k === 0 ? 'Every dot in this pile is the winner of a 6-trial study, and some of those studies were much luckier than others.'
        : 'With ' + size + ' trials, ' + (size >= 17 ? 'almost every study finds something close to the best trial in the pool.'
          : 'the middle half of the results is about ' + 10 * Math.round(10 * width(1) / width(0)) + '% as wide as it was with 6.');
    }

    var said = '';
    function draw(u) {
      var now = u * TOTAL, s = story(now);
      view.draw(now);
      if (s !== said) says.textContent = said = s;
      return s;
    }

    layout();
    player = TP.player(fig.querySelector('.player'), { draw: draw, seconds: function () { return TOTAL; }, watch: stage, label: 'Studies simulated so far', marks: [start(0, SHOWN) / TOTAL, start(1, 0) / TOTAL, start(1, SHOWN) / TOTAL] });
    var knob = TP.slider(fig.querySelector('.fig-knobs'), { label: 'Trials per study in the last row', min: 7, max: 20, step: 1, value: size, text: function (v, goal) { return String(Math.round(goal)); }, draw: function (v, goal) {
      if (Math.round(goal) !== size) {
        size = Math.round(goal);
        D.studies[1] = D.of[size];
        view.change();
        shift = still ? 1 : 0;
        player.pause(); player.seek(1);
        last = window.performance.now();
        if (!still && !raf) raf = window.requestAnimationFrame(tick);
      }
      return said;
    } });
    function tick(now) {
      shift = Math.min(1, shift + Math.min(50, now - last) / 600); last = now;
      player.redraw();
      raf = shift < 1 ? window.requestAnimationFrame(tick) : 0;
    }
    fig.study = { player: player, data: D, knob: knob };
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

  function boot() { var f = document.getElementById('fig-luck'); if (f && TP.player && TP.bestOfK) init(f); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
