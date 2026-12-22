/*
 * player.js: a small playback controller for animated figures (TP.player).
 *
 * The figure supplies draw(u), a pure function of position u in [0, 1], so that pausing, dragging
 * the slider backwards, and jumping to a frame all give the same picture. Playback starts once when
 * the figure scrolls into view, runs once, and stops on the last frame. With reduced motion the
 * figure opens on its last frame and moves only when the reader asks it to.
 */
(function (global) {
  'use strict';
  var TP = global.TP = global.Blog = global.TP || global.Blog || {};

  /* TP.player(host, {draw, seconds(), label, marks}) builds the controls inside host. marks lists the
     positions in [0, 1] where a new part of the animation begins, drawn as ticks under the slider. */
  TP.player = function (host, opts) {
    var still = global.matchMedia && global.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var u = 0, raf = 0, last = 0, started = false;

    var btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'player-btn';
    var range = document.createElement('input');
    range.type = 'range';
    range.min = 0; range.max = 1000; range.step = 1; range.value = 0;
    range.className = 'player-range';
    range.setAttribute('aria-label', opts.label || 'Position in the animation');
    host.appendChild(btn);
    if (opts.marks) {
      var track = document.createElement('div');
      track.className = 'player-track';
      track.appendChild(range);
      opts.marks.forEach(function (m) {
        var tick = document.createElement('span');
        tick.className = 'player-tick';
        /* where the middle of the 16-pixel thumb would be */
        tick.style.left = 'calc(' + (100 * m).toFixed(2) + '% + ' + (8 - 16 * m).toFixed(1) + 'px)';
        track.appendChild(tick);
      });
      host.appendChild(track);
    } else host.appendChild(range);

    function face() { btn.textContent = raf ? 'Pause' : (u >= 1 ? 'Play again' : 'Play'); }
    function show() {
      range.value = Math.round(u * 1000);
      range.style.setProperty('--at', (u * 100).toFixed(2) + '%');
      var said = opts.draw(u);
      if (said) range.setAttribute('aria-valuetext', said);
    }
    function pause() { if (raf) global.cancelAnimationFrame(raf); raf = 0; face(); }
    function tick(now) {
      /* A slow frame advances by at most 50 ms, so the motion slows down and never skips ahead. */
      var dt = Math.max(0, Math.min(50, now - last)) / 1000;
      last = now;
      u = Math.min(1, u + dt / opts.seconds());
      show();
      if (u >= 1) { raf = 0; face(); return; }
      raf = global.requestAnimationFrame(tick);
    }
    function play() {
      started = true;
      if (raf) return;
      if (u >= 1) u = 0;
      last = global.performance.now();
      raf = global.requestAnimationFrame(tick);
      face();
    }
    function seek(v) { u = Math.max(0, Math.min(1, v)); show(); face(); }

    btn.addEventListener('click', function () { if (raf) pause(); else play(); });
    range.addEventListener('input', function () { started = true; pause(); seek(range.value / 1000); });

    var api = {
      play: play, pause: pause, seek: seek,
      restart: function () { pause(); seek(0); play(); },
      redraw: show,
      get u() { return u; }
    };
    if (still) seek(1);
    else {
      seek(0);
      if (global.IntersectionObserver && opts.watch) {
        var io = new global.IntersectionObserver(function (es) {
          if (es[0].isIntersecting && !started) { io.disconnect(); play(); }
        }, { threshold: 0.7 });
        io.observe(opts.watch);
      }
    }
    global.document.addEventListener('visibilitychange', function () { if (global.document.hidden) pause(); });
    return api;
  };
})(window);
