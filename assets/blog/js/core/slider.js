/*
 * slider.js: a labelled slider that drives a drawing (TP.slider), and dragging on the drawing itself.
 *
 *   TP.slider(host, {label, min, max, step, value, text(v, goal), draw(v, goal)})
 *
 * draw(v, goal) must be a pure function of v. The drawing follows the thumb with a short lag, so that a
 * click on the track or a press of an arrow key moves the marks smoothly to the new value. With reduced
 * motion the drawing goes straight there. The number beside the slider goes with the drawing, so the
 * two always agree, and screen readers hear the value once it has settled. If draw returns a sentence, screen readers get it with the
 * value. Returns {set(v, glide), grab(target, at), redraw(), value, goal}.
 */
(function (global) {
  'use strict';
  var TP = global.TP = global.Blog = global.TP || global.Blog || {};
  var LAG = 0.06, GLIDE = 0.9;

  TP.slider = function (host, o) {
    var still = global.matchMedia && global.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var goal = o.value, v = o.value, raf = 0, last = 0, from = v, clock = -1;
    var text = o.text || String;

    var row = document.createElement('label');
    row.className = 'knob';
    var name = document.createElement('span');
    name.className = 'knob-name';
    name.textContent = o.label;
    var range = document.createElement('input');
    range.type = 'range';
    range.min = o.min; range.max = o.max; range.step = o.step || 'any'; range.value = goal;
    var out = document.createElement('output');
    row.appendChild(name); row.appendChild(range); row.appendChild(out);
    host.appendChild(row);

    function show() {
      var said = o.draw(v, goal);
      out.textContent = text(v, goal);
      range.style.setProperty('--at', ((goal - o.min) / (o.max - o.min) * 100).toFixed(2) + '%');
      if (v === goal) range.setAttribute('aria-valuetext', text(goal, goal) + (said ? '. ' + said : ''));
    }
    function tick(now) {
      var dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      if (clock >= 0) {
        clock = Math.min(1, clock + dt / GLIDE);
        v = from + (goal - from) * clock * clock * (3 - 2 * clock);
        if (clock >= 1) clock = -1;
      } else v += (goal - v) * (1 - Math.exp(-dt / LAG));
      if (clock < 0 && Math.abs(goal - v) < 1e-3 * (o.max - o.min)) v = goal;
      show();
      raf = v === goal ? 0 : global.requestAnimationFrame(tick);
    }
    function set(x, glide) {
      goal = Math.max(o.min, Math.min(o.max, x));
      range.value = goal;
      from = v; clock = glide ? 0 : -1;
      if (still) { v = goal; clock = -1; show(); return; }
      if (!raf) { last = global.performance.now(); raf = global.requestAnimationFrame(tick); }
    }
    range.addEventListener('input', function () { set(Number(range.value)); });

    /* Lets the reader drag target sideways. at(event) turns a pointer event into a value. */
    function grab(target, at) {
      target.style.touchAction = 'pan-y';
      target.style.cursor = 'ew-resize';
      target.addEventListener('pointerdown', function (e) { target.setPointerCapture(e.pointerId); e.preventDefault(); });
      target.addEventListener('pointermove', function (e) { if (target.hasPointerCapture(e.pointerId)) set(at(e)); });
    }

    show();
    return { set: set, grab: grab, redraw: show, get value() { return v; }, get goal() { return goal; } };
  };

  /* A row of buttons where one is pressed: items is [[value, label], ...]. */
  TP.choice = function (host, label, items, value, pick) {
    var g = document.createElement('div');
    g.className = 'choice';
    g.setAttribute('role', 'group');
    g.setAttribute('aria-label', label);
    function mark(v) { [].forEach.call(g.children, function (b, i) { b.setAttribute('aria-pressed', items[i][0] === v); }); }
    items.forEach(function (it) {
      var b = document.createElement('button');
      b.type = 'button'; b.className = 'btn'; b.textContent = it[1];
      b.addEventListener('click', function () { mark(it[0]); pick(it[0]); });
      g.appendChild(b);
    });
    host.appendChild(g);
    mark(value);
    return { mark: mark };
  };
})(window);
