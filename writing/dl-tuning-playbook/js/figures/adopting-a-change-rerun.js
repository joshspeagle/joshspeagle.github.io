/*
 * adopting-a-change-rerun.js: pick the winner, then rerun it (#fig-luck, post 8, #luck).
 *
 * One idea: the best score in a study is partly luck, and the luck does not come back in a rerun.
 *
 * The toy: K settings all have the same true validation error, TRUTH = 23 points. Each is trained
 * once, and the score is TRUTH + SIGMA z with z standard normal and SIGMA = 0.1 points. The lowest
 * score wins. The winner is then trained RERUNS = 5 more times with new draws of z, and the five
 * new scores are averaged without the winning one. The whole study is repeated STUDIES = 40 times.
 *
 * The picture is a pure function of the position u. The first study is played slowly, the second a
 * bit faster, and the rest quickly, so that the two columns on the right fill up.
 */
(function () {
  'use strict';
  var TP = window.TP = window.TP || {};
  var NS = 'http://www.w3.org/2000/svg';
  var TRUTH = 23, SIGMA = 0.1, RERUNS = 5, STUDIES = 40;
  var SEEDS = { 5: 32, 20: 116, 50: 218 };  /* chosen so that the first study is a typical one */
  var LOW = 22.6, HIGH = 23.34;

  function mean(a) { return a.reduce(function (s, v) { return s + v; }, 0) / a.length; }

  /* studies: {runs: [K scores], win: index of the lowest, again: [5 new scores], avg} */
  function simulate(K, seed) {
    var g = TP.prng.create(seed), out = [];
    for (var s = 0; s < STUDIES; s++) {
      var runs = [], again = [], win = 0, k;
      for (k = 0; k < K; k++) { runs.push(TRUTH + SIGMA * g.normal()); if (runs[k] < runs[win]) win = k; }
      for (k = 0; k < RERUNS; k++) again.push(TRUTH + SIGMA * g.normal());
      out.push({ runs: runs, win: win, best: runs[win], again: again, avg: mean(again) });
    }
    return { K: K, studies: out, best: mean(out.map(function (d) { return d.best; })), avg: mean(out.map(function (d) { return d.avg; })) };
  }

  /* The first FULL studies are shown setting by setting. After that, only their two results drop in. */
  var FULL = 4;
  /* Start time of each stage of the first study, in seconds, then the start of each later study. */
  function schedule() {
    var t = { land: 1, ring: 6.6, fly: 9.4, again: 11.4, merge: 16.4, look: 17.8 }, at = [0], now = 21.4;
    for (var s = 1; s < STUDIES; s++) { at.push(now); now += s < FULL ? 5.2 * Math.pow(0.85, s - 1) : 0.2; }
    now += 0.8;
    at.push(now);
    t.at = at; t.total = now + 2.6;
    return t;
  }
  var TIME = schedule();

  function clamp(v) { return Math.max(0, Math.min(1, v)); }
  function ease(v) { v = clamp(v); return v * v * (3 - 2 * v); }
  function mix(a, b, v) { return a + (b - a) * v; }
  function el(tag, attrs, parent, text) {
    var n = document.createElementNS(NS, tag);
    for (var k in attrs) n.setAttribute(k, attrs[k]);
    if (text != null) n.textContent = text;
    if (parent) parent.appendChild(n);
    return n;
  }

  /* Sideways offsets that keep dots of radius r from overlapping, in the order they arrive. */
  function swarm(ys, r) {
    var put = [], step = r / 4, gap = 2 * r + 0.3;
    ys.forEach(function (y) {
      for (var i = 0; ; i++) {
        var x = (i % 2 ? 1 : -1) * Math.ceil(i / 2) * step;
        if (put.every(function (p) { return Math.hypot(p[0] - x, p[1] - y) >= gap; })) { put.push([x, y]); return; }
      }
    });
    return put.map(function (p) { return p[0]; });
  }

  function init(fig) {
    var stage = fig.querySelector('.luck-stage'), bar = fig.querySelector('.luck-controls');
    var says = fig.querySelector('.luck-says');
    var sims = {}, cur, view, player, timer = 0, said = '';
    Object.keys(SEEDS).forEach(function (K) { sims[K] = simulate(+K, SEEDS[K]); });
    cur = sims[20];

    var seg = document.createElement('div');
    seg.className = 'valley-runs';
    seg.setAttribute('role', 'group');
    seg.setAttribute('aria-label', 'Number of settings in each study');
    Object.keys(SEEDS).forEach(function (K) {
      var b = document.createElement('button');
      b.type = 'button'; b.textContent = K + ' settings';
      b.setAttribute('aria-pressed', +K === cur.K);
      b.addEventListener('click', function () {
        cur = sims[K];
        seg.querySelectorAll('button').forEach(function (o) { o.setAttribute('aria-pressed', o === b); });
        layout();
        player.restart();
      });
      seg.appendChild(b);
    });
    bar.appendChild(seg);
    var pl = document.createElement('div');
    pl.className = 'player';
    bar.appendChild(pl);

    function build(w) {
      var phone = w < 560, h = phone ? 380 : 420, top = 50, bot = h - 34;
      var L = 42, R = phone ? 38 : 80, col = phone ? 62 : Math.min(170, (w - L - R) * 0.22), split = w - R - 2 * col;
      var gap = phone ? 6 : 26, r = phone ? 2.1 : 4, big = phone ? 4 : 5.5;
      function Y(v) { return top + (bot - top) * (HIGH - v) / (HIGH - LOW); }
      function X(k) { return L + 10 + (split - gap - L - 20) * (cur.K === 1 ? 0.5 : k / (cur.K - 1)); }
      var A = split + col / 2, B = split + col * 1.5;
      var svg = el('svg', { width: w, height: h, viewBox: '0 0 ' + w + ' ' + h, role: 'img', 'aria-label': 'Scores of ' + cur.K + ' equally good settings, the winning scores, and the averages of five reruns of each winner' });
      [22.6, 22.8, 23, 23.2].forEach(function (v) {
        if (v !== 23) el('line', { x1: L, x2: w - R, y1: Y(v), y2: Y(v), class: 'luck-grid' }, svg);
        el('text', { x: L - 7, y: Y(v) + 5, 'text-anchor': 'end' }, svg, v.toFixed(1));
      });
      el('rect', { x: split + 2, y: top - 4, width: col - 4, height: bot - top + 8, class: 'luck-col' }, svg);
      el('rect', { x: split + col + 2, y: top - 4, width: col - 4, height: bot - top + 8, class: 'luck-col' }, svg);
      el('line', { x1: L, x2: w - R + 4, y1: Y(TRUTH), y2: Y(TRUTH), class: 'luck-true' }, svg);
      var tx = w - R + 8;
      el('text', { x: tx, y: Y(TRUTH) - 2, class: 'luck-true-text' }, svg, 'true');
      el('text', { x: tx, y: Y(TRUTH) + 14, class: 'luck-true-text' }, svg, 'error');
      el('text', { x: 2, y: 16 }, svg, phone ? 'error (%)' : 'validation error (%)');
      el('text', { x: (L + split - gap) / 2, y: h - 8, 'text-anchor': 'middle' }, svg, cur.K + (phone ? ' settings' : ' settings, trained once each'));
      el('text', { x: A, y: phone ? 20 : 36, 'text-anchor': 'middle', class: 'luck-win-text' }, svg, phone ? 'winning' : 'winning score');
      el('text', { x: B, y: phone ? 20 : 36, 'text-anchor': 'middle', class: 'luck-again-text' }, svg, phone ? 'rerun' : 'average of 5 reruns');
      if (phone) {
        el('text', { x: A, y: 37, 'text-anchor': 'middle', class: 'luck-win-text' }, svg, 'score');
        el('text', { x: B, y: 37, 'text-anchor': 'middle', class: 'luck-again-text' }, svg, 'average');
      }
      var dots = [], wins = [], avgs = [], again = [], i;
      for (i = 0; i < cur.K; i++) dots.push(el('circle', { cx: X(i), r: cur.K > 20 ? Math.min(big, 4.5) : big, class: 'luck-run' }, svg));
      var oa = swarm(cur.studies.map(function (d) { return Y(d.best); }), r), ob = swarm(cur.studies.map(function (d) { return Y(d.avg); }), r);
      for (i = 0; i < STUDIES; i++) {
        wins.push(el('circle', { r: r, class: 'luck-win' }, svg));
        avgs.push(el('circle', { r: r, class: 'luck-avg' }, svg));
      }
      for (i = 0; i < RERUNS; i++) again.push(el('circle', { r: big, class: 'luck-again' }, svg));
      var ring = el('circle', { r: big + 5, class: 'luck-ring' }, svg);
      var lineA = el('line', { x1: A - col / 2 + 6, x2: A + col / 2 - 6, y1: Y(cur.best), y2: Y(cur.best), class: 'luck-mean-win' }, svg);
      var lineB = el('line', { x1: B - col / 2 + 6, x2: B + col / 2 - 6, y1: Y(cur.avg), y2: Y(cur.avg), class: 'luck-mean-again' }, svg);
      var numA = el('text', { x: A, 'text-anchor': 'middle', class: 'luck-win-text luck-num' }, svg);
      var numB = el('text', { x: B, 'text-anchor': 'middle', class: 'luck-again-text luck-num' }, svg);
      var lowA = Math.max.apply(null, cur.studies.map(function (d) { return Y(d.best); }));
      var highB = Math.min.apply(null, cur.studies.map(function (d) { return Y(d.avg); }));

      function put(c, x, y, o) { c.setAttribute('cx', x); c.setAttribute('cy', y); c.style.opacity = o; }

      function draw(t) {
        var s = 0, S = cur.studies, k, v, d, ringAt = 0;
        while (s < FULL - 1 && t >= TIME.at[s + 1]) s++;
        var now = S[s], old = S[Math.max(0, s - 1)], q = s ? clamp((t - TIME.at[s]) / (TIME.at[s + 1] - TIME.at[s])) : 0;
        var glide = ease(q / 0.4), end = ease((t - TIME.at[STUDIES]) / 0.8);
        ringAt = s ? ease((q - 0.4) / 0.12) : ease((t - TIME.ring) / 0.7);
        var was = s ? 1 - ease(q / 0.2) : 0;                       /* the ring of the study before, fading out */
        var rest = ease((t - TIME.at[FULL]) / 0.8);                /* the settings step back once we stop following them */
        ringAt *= 1 - rest;
        /* the settings: they arrive one at a time in the first study, then move to their next scores */
        for (k = 0; k < cur.K; k++) {
          if (s === 0) {
            v = ease((t - TIME.land - (TIME.ring - 1.2 - TIME.land - 0.5) * k / cur.K) / 0.5);
            put(dots[k], X(k), Y(now.runs[k]) - 16 * (1 - v), v * (k === now.win ? 1 : 1 - 0.45 * ringAt));
          } else {
            var dim = Math.max(k === now.win ? 0 : ringAt, k === old.win ? 0 : was);
            put(dots[k], X(k), Y(mix(old.runs[k], now.runs[k], glide)), mix(1 - 0.45 * dim, 0.3, rest));
          }
          dots[k].classList.toggle('is-win', (k === now.win && ringAt > 0.3) || (s > 0 && k === old.win && was > 0.5));
        }
        if (was > 0) { put(ring, X(old.win), Y(mix(old.runs[old.win], now.runs[old.win], glide)), was); ring.setAttribute('r', big + 5); }
        else { put(ring, X(now.win), Y(now.best), ringAt); ring.setAttribute('r', big + 5 + 14 * (1 - ringAt) * (rest ? 0 : 1)); }
        /* the winning score travels to the first column */
        for (k = 0; k < STUDIES; k++) {
          d = S[k];
          if (k >= FULL) {
            v = ease((t - TIME.at[k]) / 0.6);
            put(wins[k], A + oa[k], Y(d.best) - 18 * (1 - v), v); put(avgs[k], B + ob[k], Y(d.avg) - 18 * (1 - v), v);
            continue;
          }
          v = k < s ? 1 : k > s ? 0 : s ? ease((q - 0.5) / 0.28) : ease((t - TIME.fly) / 1.4);
          put(wins[k], mix(X(d.win), A + oa[k], v), Y(d.best), v ? 1 : 0);
          v = k < s ? 1 : k > s ? 0 : s ? ease((q - 0.72) / 0.26) : ease((t - TIME.merge - 0.6) / 0.6);
          put(avgs[k], B + ob[k], Y(d.avg) - (k && k === s ? 14 * (1 - v) : 0), v);
        }
        /* the first pair is drawn larger until the second study starts */
        v = mix(big, r, ease((t - TIME.at[1]) / 0.8));
        wins[0].setAttribute('r', v); avgs[0].setAttribute('r', v);
        /* the five new runs of the first study, drawn one at a time and then averaged */
        for (k = 0; k < RERUNS; k++) {
          v = ease((t - TIME.again - 0.85 * k) / 0.6);
          d = ease((t - TIME.merge) / 1.1);
          var spread = (k - 2) * Math.min(20, (col - 18) / RERUNS);
          put(again[k], B + mix(spread, ob[0], d), Y(mix(S[0].again[k], S[0].avg, d)) - 16 * (1 - v), v * (1 - ease((t - TIME.merge - 0.9) / 0.4)));
        }
        /* the numbers under the first study, and the averages over all studies at the end */
        var one = ease((t - TIME.fly - 1.4) / 0.5) * (1 - ease((t - TIME.at[1]) / 0.5));
        var two = ease((t - TIME.look) / 0.5) * (1 - ease((t - TIME.at[1]) / 0.5));
        lineA.style.opacity = lineB.style.opacity = end;
        numA.textContent = (end ? cur.best : S[0].best).toFixed(2);
        numB.textContent = (end ? cur.avg : S[0].avg).toFixed(2);
        numA.setAttribute('y', (end ? lowA : Y(S[0].best)) + 24);
        numB.setAttribute('y', end ? highB - 13 : Y(S[0].avg) - 13);
        numA.style.opacity = end || one; numB.style.opacity = end || two;
        return { s: s, end: end, rest: rest };
      }
      return { svg: svg, draw: draw };
    }

    function story(t, f) {
      var S = cur.studies[0], gain = (TRUTH - S.best).toFixed(2);
      if (f.end) return 'Over ' + STUDIES + ' studies, the winning score averages ' + cur.best.toFixed(2) + ' and the reruns average ' + cur.avg.toFixed(2) + '.';
      if (f.s > 1 || f.rest) return 'Repeating the whole thing with new seeds fills in both columns.';
      if (f.s === 1) return 'Now we do another study in exactly the same way, and a different setting gets lucky.';
      if (t < TIME.ring - 0.6) return 'All ' + cur.K + ' settings are equally good, so the only reason their scores differ is the random seed.';
      if (t < TIME.fly) return 'We pick the lowest score, as we would in a real study. It is ' + gain + ' points better than this setting really is.';
      if (t < TIME.again) return 'This is the score we would be tempted to report.';
      if (t < TIME.merge) return 'Next we train the winner five more times with new seeds.';
      return 'The five new runs average ' + S.avg.toFixed(2) + ', which is close to the true error, because the new seeds were not picked for being lucky.';
    }

    function draw(u) {
      var t = u * TIME.total, f = view.draw(t), s = story(t, f);
      if (s !== said) says.textContent = said = s;
      return s;
    }
    function layout() {
      stage.textContent = '';
      view = build(stage.clientWidth);
      stage.appendChild(view.svg);
    }

    layout();
    player = TP.player(pl, { draw: draw, seconds: function () { return TIME.total; }, watch: stage, label: 'Position in the animation', marks: [TIME.fly, TIME.again, TIME.at[1], TIME.at[STUDIES]].map(function (t) { return t / TIME.total; }) });
    fig.luck = { player: player, sims: sims, time: TIME };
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

  var fig = document.getElementById('fig-luck');
  if (fig) init(fig);
})();
