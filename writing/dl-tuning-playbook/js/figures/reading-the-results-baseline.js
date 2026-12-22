/*
 * reading-the-results-baseline.js: a shared learning-rate range that misses the baseline's best rate
 * (#fig-baseline, Part 6). The slider moves the upper end of the range. The two parabolas are equally
 * deep, so the apparent improvement goes away once the range reaches the baseline's lowest point.
 * The drawing is the inline SVG in the page, so it is also there without JavaScript.
 */
(function () {
  'use strict';
  var TP = window.TP = window.TP || {};
  var BOTTOM = 187.9, BEND = 0.010595, WITH = 226, WITHOUT = 305.3, LEFT = 197.7;
  /* 0.003 sits at x = 226 and 0.01 at x = 305.3, on a log axis */
  var DECADE = (WITHOUT - WITH) / Math.log10(0.01 / 0.003);
  function X(v) { return WITH + (v - Math.log10(0.003)) * DECADE; }
  function init(fig) {
    var svg = fig.querySelector('.rr-sketch svg'), says = fig.querySelector('.fig-says');
    var win = svg.querySelector('.rr-window'), held = svg.querySelector('.rr-p-held'), gap = svg.querySelector('.rr-gap'), name = svg.querySelector('.rr-range-name');
    var knob = fig.knob = TP.slider(fig.querySelector('.fig-knobs'), {
      label: 'Highest rate we try', min: Math.log10(0.0042), max: Math.log10(0.03), value: Math.log10(0.0042),
      text: function (v) { return Math.pow(10, v).toPrecision(2); },
      draw: function (v) {
        var hi = X(v), x = Math.min(hi, WITHOUT), y = BOTTOM - BEND * (x - WITHOUT) * (x - WITHOUT), left = BOTTOM - y;
        win.setAttribute('width', hi - LEFT);
        name.setAttribute('x', (hi + LEFT) / 2);
        held.setAttribute('cx', x); held.setAttribute('cy', y);
        gap.setAttribute('d', 'M' + WITH + ',' + y.toFixed(1) + 'H' + x.toFixed(1) + 'M' + WITH + ',' + y.toFixed(1) + 'V' + (BOTTOM - 7));
        gap.style.opacity = Math.max(0, Math.min(1, (left - 8) / 8));
        var t = left > 2 ? 'The baseline\'s best trial is right at the edge of the range, and weight decay looks better than it really is.'
          : hi < WITHOUT + 12 ? 'The two models are now tied, but the baseline\'s best trial is still at the edge of the range, so we should keep going to be sure.'
          : 'The baseline\'s best trial is now inside the range, and the improvement is gone.';
        if (says.textContent !== t) says.textContent = t;
        return t;
      }
    });
    knob.grab(fig.querySelector('.rr-edge'), function (e) {
      var b = svg.getBoundingClientRect();
      return Math.log10(0.003) + ((e.clientX - b.left) * 420 / b.width - WITH) / DECADE;
    });
  }
  function boot() { var f = document.getElementById('fig-baseline'); if (f && TP.slider) init(f); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
