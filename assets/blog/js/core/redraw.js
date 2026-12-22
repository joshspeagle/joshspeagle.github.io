/*
 * redraw.js: draws a source's published figure from tabulated values, in the page's own type and colors
 * (TP.redraw(host, spec)). Lines, points, crosses and box plots on linear or logarithmic axes. The plot
 * is laid out at the host's real width, so its text never scales, and panels stack on narrow screens.
 */
(function (global) {
  'use strict';
  var TP = global.TP = global.Blog = global.TP || global.Blog || {};
  var NS = 'http://www.w3.org/2000/svg';
  function el(parent, tag, attrs, text) {
    var n = document.createElementNS(NS, tag);
    for (var k in attrs) n.setAttribute(k, attrs[k]);
    if (text != null) n.textContent = text;
    parent.appendChild(n);
    return n;
  }
  function scale(ax, a, b) {
    var f = ax.log ? Math.log10 : function (v) { return v; };
    var lo = f(ax.domain[0]), hi = f(ax.domain[1]);
    return function (v) { return a + (b - a) * (f(v) - lo) / (hi - lo); };
  }
  function tickText(node, v, ax) {
    var e = Math.log10(v);
    var pow = ax.log && (ax.pow || ax.ticks.some(function (u) { return u < 0.001 || u > 100000; }));
    if (pow && v !== 1 && v !== 10) {
      node.textContent = '10';
      el(node, 'tspan', { dy: '-0.45em', 'font-size': '0.78em' }, String(Math.round(e)).replace('-', '\u2212'));
    } else node.textContent = v >= 1000 ? v.toLocaleString('en-US') : String(v);
  }
  function drawPanel(host, p, w, h) {
    var L = 58, R = 14, T = 12, B = 46;
    if (p.title) { var t = document.createElement('p'); t.className = 'redraw-title'; t.textContent = p.title; host.appendChild(t); }
    var svg = el(host, 'svg', { width: w, height: h, viewBox: '0 0 ' + w + ' ' + h, 'aria-hidden': 'true' });
    var X = scale(p.x, L, w - R), Y = scale(p.y, h - B, T), narrow = w < 430;
    p.y.ticks.forEach(function (v) {
      el(svg, 'line', { class: 'redraw-grid', x1: L, x2: w - R, y1: Y(v), y2: Y(v) });
      tickText(el(svg, 'text', { class: 'redraw-tick', x: L - 8, y: Y(v) + 4.5, 'text-anchor': 'end' }), v, p.y);
    });
    el(svg, 'line', { class: 'redraw-axis', x1: L, x2: w - R, y1: h - B, y2: h - B });
    p.x.ticks.forEach(function (v, i) {
      if (narrow && p.x.ticks.length > 5 && i % 2) return;
      el(svg, 'line', { class: 'redraw-axis', x1: X(v), x2: X(v), y1: h - B, y2: h - B + 5 });
      tickText(el(svg, 'text', { class: 'redraw-tick', x: X(v), y: h - B + 20, 'text-anchor': i === p.x.ticks.length - 1 && X(v) > w - R - 14 ? 'end' : 'middle', dx: i === p.x.ticks.length - 1 && X(v) > w - R - 14 ? 12 : 0 }), v, p.x);
    });
    el(svg, 'text', { class: 'redraw-label', x: (L + w - R) / 2, y: h - 5, 'text-anchor': 'middle' }, p.x.label);
    el(svg, 'text', { class: 'redraw-label', transform: 'translate(13 ' + (T + h - B) / 2 + ') rotate(-90)', 'text-anchor': 'middle' }, p.y.label);
    var labels = [];
    p.series.forEach(function (s) {
      var g = el(svg, 'g', { class: 'redraw-' + s.type + ' r-' + (s.role === 'ink' ? 'ref' : s.role) });
      if (s.tone) g.style.setProperty('--c', 'color-mix(in oklab, var(--' + s.role + ') ' + s.tone + '%, var(--surface))');
      if (s.type === 'line') {
        var a = { d: 'M' + s.data.map(function (q) { return X(q[0]).toFixed(1) + ' ' + Y(q[1]).toFixed(1); }).join('L') };
        if (s.dash) a['stroke-dasharray'] = s.dash;
        if (s.width) a.style = 'stroke-width:' + s.width + 'px' + (s.faint ? ';opacity:.45' : '');
        el(g, 'path', a);
      } else if (s.type === 'points') s.data.forEach(function (q) {
        el(g, 'circle', { cx: X(q[0]), cy: Y(q[1]), r: s.r || 4 });
        if (s.ring) el(g, 'circle', { class: 'ring', cx: X(q[0]), cy: Y(q[1]), r: 9 });
      });
      else if (s.type === 'cross') s.data.forEach(function (q) {
        var x = X(q[0]), y = Y(q[1]);
        el(g, 'path', { d: 'M' + (x - 4.5) + ' ' + (y - 4.5) + 'l9 9m0 -9l-9 9' });
      });
      else if (s.type === 'box') {
        var bw = Math.max(8, (X(2) - X(1)) * 0.55);
        s.data.forEach(function (q) {
          var x = X(q[0]);
          el(g, 'line', { x1: x, x2: x, y1: Y(q[1]), y2: Y(q[5]) });
          el(g, 'rect', { x: x - bw / 2, y: Y(q[4]), width: bw, height: Y(q[2]) - Y(q[4]), rx: 1.5 });
          el(g, 'line', { class: 'median', x1: x - bw / 2, x2: x + bw / 2, y1: Y(q[3]), y2: Y(q[3]) });
        });
      }
      if (s.label && !s.label.hide) labels.push(s);
    });
    labels.forEach(function (s) {
      var l = s.label, r = l.role || s.role;
      el(svg, 'text', { class: 'redraw-name r-' + (r === 'ink' ? 'ref' : r), x: X(l.x), y: Y(l.y) + 4.5, 'text-anchor': l.anchor || 'start' }, narrow && l.short || l.text);
    });
  }
  TP.redraw = function (host, spec) {
    host.classList.add('redraw');
    host.setAttribute('role', 'img');
    host.setAttribute('aria-label', spec.alt);
    var last = 0;
    function draw() {
      var w = Math.floor(host.clientWidth);
      if (!w || w === last) return;
      last = w;
      host.textContent = '';
      var side = w >= 600, gap = 24;
      spec.panels.forEach(function (p) {
        var box = document.createElement('div');
        host.appendChild(box);
        var pw = side && spec.panels.length > 1 && !p.full ? Math.floor((w - gap) / 2) : Math.min(w, 760);
        box.style.width = pw + 'px';
        drawPanel(box, p, pw, spec.height || (w < 430 ? 250 : 290));
      });
    }
    new ResizeObserver(function () { window.requestAnimationFrame(draw); }).observe(host);
    draw();
  };
  function init() {
    Array.prototype.forEach.call(document.querySelectorAll('[data-redraw]'), function (n) {
      var spec = (TP.playbookPlots || {})[n.getAttribute('data-redraw')];
      if (spec && !n.classList.contains('redraw')) TP.redraw(n, spec);
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})(window);
