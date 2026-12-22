/* Generic interactive process flowchart component (window.Blog.flowmap / TP.initPlaybookMapImpl).
 * Supports Scikit-learn-style 2D color-tinted territories, multi-entry path walking,
 * filled pill edge labels, URL deep-linking (?post=N, ?step=id, ?entry=id), and mobile accordion.
 */
(function (global) {
  'use strict';
  var TP = global.Blog = global.TP = global.Blog || global.TP || {};
  var doc = global.document;
  (function ensureCss() {
    if (!doc || doc.querySelector('link[href$="diagram-map.css"]')) return;
    var me = doc.currentScript && doc.currentScript.src;
    var href = me ? me.replace(/js\/flowmap\.js(\?.*)?$/, 'css/diagram-map.css') : null;
    if (!href) return;
    var l = doc.createElement('link'); l.rel = 'stylesheet'; l.href = href;
    doc.head.appendChild(l);
  })();
  var SVGNS = 'http://www.w3.org/2000/svg';

  function cfg() { return global.BLOG_FLOWMAP || TP.flowmapData || {}; }
  var DATA, PB, SRC_LINK_LABEL, TERRITORIES, ENTRIES, LIMITS, STEPS, VBW, VBH, NW, NH, DW, DH, TIP, POS, EDGES, BY_ID, BY_ENTRY;
  function loadSpec() {
    DATA = cfg();
    PB = DATA.sourceBaseUrl || '';
    SRC_LINK_LABEL = DATA.sourceLinkLabel || 'Read the source section ↗';
    TERRITORIES = DATA.territories || DATA.phases || [];
    ENTRIES = DATA.entries || [];
    STEPS = DATA.steps || [];
    LIMITS = DATA.limits || [];
    VBW = DATA.vbW || 1160;
    VBH = DATA.vbH || 676;
    NW = DATA.nw || 144;
    NH = DATA.nh || 46;
    DW = DATA.dw || NW;
    DH = DATA.dh || NH;
    TIP = DATA.tip || 13;
    POS = DATA.pos || {};
    EDGES = DATA.edges || [];
    BY_ID = {};
    BY_ENTRY = {};
    STEPS.forEach(function (st, i) { st.num = i + 1; BY_ID[st.id] = st; });
    ENTRIES.forEach(function (en) { BY_ENTRY[en.id] = en; });
    TP.playbookMapSteps = STEPS;
  }

  function xy(id) { var p = POS[id]; return p ? { x: p[0], y: p[1] } : { x: 0, y: 0 }; }
  function pts(list) { return list.map(function (p) { return p[0] + ',' + p[1]; }).join(' '); }
  function roundedPath(points, radius) {
    if (!points || points.length < 2) return '';
    if (points.length === 2 || !radius) {
      return 'M' + points.map(function (p) { return p[0] + ' ' + p[1]; }).join(' L');
    }
    var d = ['M' + points[0][0] + ' ' + points[0][1]];
    for (var i = 1; i < points.length - 1; i++) {
      var a = points[i - 1], b = points[i], c = points[i + 1];
      var dx1 = b[0] - a[0], dy1 = b[1] - a[1], len1 = Math.hypot(dx1, dy1);
      var dx2 = c[0] - b[0], dy2 = c[1] - b[1], len2 = Math.hypot(dx2, dy2);
      if (len1 < 1 || len2 < 1) { d.push('L' + b[0] + ' ' + b[1]); continue; }
      var r = Math.min(radius, len1 / 2, len2 / 2);
      var x1 = b[0] - (dx1 / len1) * r, y1 = b[1] - (dy1 / len1) * r;
      var x2 = b[0] + (dx2 / len2) * r, y2 = b[1] + (dy2 / len2) * r;
      d.push('L' + x1.toFixed(1) + ' ' + y1.toFixed(1));
      d.push('Q' + b[0] + ' ' + b[1] + ' ' + x2.toFixed(1) + ' ' + y2.toFixed(1));
    }
    var last = points[points.length - 1];
    d.push('L' + last[0] + ' ' + last[1]);
    return d.join(' ');
  }

  function h(tag, attrs, kids) {
    var n = doc.createElement(tag);
    if (attrs) Object.keys(attrs).forEach(function (k) { if (attrs[k] != null) n.setAttribute(k, attrs[k]); });
    (kids == null ? [] : [].concat(kids)).forEach(function (c) { if (c != null) n.appendChild(typeof c === 'string' ? doc.createTextNode(c) : c); });
    return n;
  }
  function s(tag, attrs) {
    var n = doc.createElementNS(SVGNS, tag);
    if (attrs) Object.keys(attrs).forEach(function (k) { if (attrs[k] != null) n.setAttribute(k, attrs[k]); });
    return n;
  }

  function readQuery() {
    var out = { post: 0, step: '', entry: '' };
    try {
      var sp = new global.URLSearchParams(global.location ? global.location.search : '');
      var pv = (sp.get('post') || '').toUpperCase();
      if (postEntry(pv)) out.post = markOf(postEntry(pv));
      out.step = sp.get('step') || '';
      out.entry = sp.get('entry') || '';
    } catch (e) {}
    return out;
  }

  function pageInfo() {
    var page = (doc.body && doc.body.getAttribute('data-page')) || '';
    var root = (doc.body && doc.body.getAttribute('data-root')) || '';
    var entry = (TP.pages || []).filter(function (p) { return p.file === page; })[0];
    var q = readQuery();
    var post = entry && (!entry.unnumbered || entry.mark) ? markOf(entry) : q.post;
    return { root: root, post: post, queryPost: q.post, queryStep: q.step, queryEntry: q.entry };
  }
  /* A post is known by its number, or by a letter (mark) when it sits outside the numbered order. */
  function markOf(p) { return p.mark || p.num; }
  function postEntry(n) { return (TP.pages || []).filter(function (p) { return (!p.unnumbered || p.mark) && String(markOf(p)) === String(n); })[0]; }
  function postName(n) { return (/^\d+$/.test(String(n)) ? 'Part ' : 'Workshop ') + n; }
  function postNames(ns) {
    var all = ns.map(postName), last = all.pop();
    return all.length ? all.join(', ') + (all.length > 1 ? ',' : '') + ' and ' + last : last;
  }
  function postHref(root, n, hash) {
    var en = postEntry(n);
    return en ? root + en.file + (hash ? '#' + hash : '') : '#';
  }

  function metaText(st, isHere) {
    var others = st.posts.filter(function (p) { return !isHere || p !== isHere; });
    return isHere ? 'This post' + (others.length ? ' and ' + postNames(others) : '') : postNames(st.posts);
  }
  function territoryOf(id) { return TERRITORIES.filter(function (t) { return t.id === id; })[0]; }
  function isConnected(fromId, toId) {
    return EDGES.some(function (ed) { return ed.from === fromId && ed.to === toId; });
  }

  /* ---------- the component ---------- */
  function build(mapEl, info) {
    var rawNode = mapEl.getAttribute('data-default-node') || '';
    var rawZone = mapEl.getAttribute('data-active-zone') || '';
    var zone = territoryOf(rawZone) ? rawZone : '';
    var activePost = info.post || 0;
    var activeEntry = '';

    var initial = '';
    if (info.queryStep && BY_ID[info.queryStep]) {
      initial = info.queryStep;
    } else if (info.queryEntry && BY_ENTRY[info.queryEntry]) {
      activeEntry = info.queryEntry;
      initial = BY_ENTRY[info.queryEntry].step;
    } else if (activePost) {
      var matched = STEPS.filter(function (st) { return st.posts.indexOf(activePost) >= 0; });
      if (matched.length) initial = matched[0].id;
    }
    if (!initial && rawNode && BY_ID[rawNode]) initial = rawNode;
    if (!initial) {
      initial = ENTRIES.length ? ENTRIES[0].step : STEPS[0].id;
      if (ENTRIES.length) activeEntry = ENTRIES[0].id;
    }

    var uid = 'pmap-' + Math.random().toString(36).slice(2, 8);
    mapEl.innerHTML = '';
    mapEl.classList.add('pmap');
    if (activePost) mapEl.classList.add('pmap-has-post');

    /* ----- header & legend ----- */
    var head = h('div', { class: 'pmap-head' });
    var headTop = h('div', { class: 'pmap-head-top' });
    var headTitle = activePost
      ? 'Tuning process flowchart (' + postName(activePost) + ' highlighted)'
      : 'The tuning process flowchart';
    headTop.appendChild(h('h2', { class: 'pmap-title', id: uid + '-title' }, headTitle));
    var key = h('ul', { class: 'pmap-key', 'aria-label': 'Flowchart key' });
    key.appendChild(h('li', null, [h('span', { class: 'pmap-key-icon is-action', 'aria-hidden': 'true' }), 'Action']));
    key.appendChild(h('li', null, [h('span', { class: 'pmap-key-icon is-decision', 'aria-hidden': 'true' }), 'Question']));
    if (LIMITS.length) key.appendChild(h('li', null, [h('span', { class: 'pmap-key-icon is-fix', 'aria-hidden': 'true' }), 'Fix for a bottleneck']));
    key.appendChild(h('li', null, [h('span', { class: 'pmap-key-badge', 'aria-hidden': 'true' }, '4'), 'Part or workshop']));
    if (activePost) key.appendChild(h('li', null, [h('span', { class: 'pmap-key-badge is-here', 'aria-hidden': 'true' }, String(activePost)), postName(activePost)]));
    key.appendChild(h('li', null, [h('span', { class: 'pmap-key-trail', 'aria-hidden': 'true' }), 'Walked path']));
    headTop.appendChild(key);
    head.appendChild(headTop);

    /* ----- active part filter banner (if ?post=N) ----- */
    var filterBar = null;
    if (info.queryPost) {
      var pEntry = postEntry(info.queryPost);
      filterBar = h('div', { class: 'pmap-filter-bar' });
      filterBar.appendChild(h('span', { class: 'pmap-filter-text' }, [
        'Highlighting steps for ',
        h('strong', null, postName(info.queryPost) + (pEntry ? ': ' + pEntry.title : ''))
      ]));
      var btns = h('span', { class: 'pmap-filter-actions' });
      if (pEntry) {
        btns.appendChild(h('a', { class: 'pmap-filter-link', href: postHref(info.root, info.queryPost) }, '← Back to ' + postName(info.queryPost)));
      }
      var clearBtn = h('button', { type: 'button', class: 'pmap-filter-clear' }, 'Clear highlight');
      clearBtn.addEventListener('click', function () {
        activePost = 0;
        mapEl.classList.remove('pmap-has-post');
        Object.keys(deskNodes).forEach(function (k) { deskNodes[k].classList.remove('is-here'); });
        Object.keys(listItems).forEach(function (k) { listItems[k].li.classList.remove('is-here'); });
        if (filterBar && filterBar.parentNode) filterBar.parentNode.removeChild(filterBar);
        var titleEl = doc.getElementById(uid + '-title');
        if (titleEl) titleEl.textContent = 'The tuning process flowchart';
      });
      btns.appendChild(clearBtn);
      filterBar.appendChild(btns);
      head.appendChild(filterBar);
    }

    /* ----- multi-entry quick-start bar ----- */
    var entryBtns = {};
    var resetBtn = null;
    if (ENTRIES.length) {
      var entryBar = h('div', { class: 'pmap-entries', role: 'group', 'aria-label': 'Start from a question' });
      entryBar.appendChild(h('span', { class: 'pmap-entries-label' }, 'Start from:'));
      ENTRIES.forEach(function (en) {
        var b = h('button', { type: 'button', class: 'pmap-entry-btn' + (activeEntry === en.id ? ' is-active' : ''), title: en.desc }, en.label);
        b.addEventListener('click', function () {
          activeEntry = en.id;
          resetTrailTo(en.step);
          updateEntryButtons();
        });
        entryBtns[en.id] = b;
        entryBar.appendChild(b);
      });
      resetBtn = h('button', { type: 'button', class: 'pmap-reset-btn', title: 'Clear walked trail back to the current step' }, 'Reset path');
      resetBtn.addEventListener('click', function () {
        resetTrailTo(state.sel || initial);
      });
      entryBar.appendChild(resetBtn);
      head.appendChild(entryBar);
    }
    if (LIMITS.length) {
      var limitBar = h('div', { class: 'pmap-entries pmap-limits', role: 'group', 'aria-label': 'Go straight to a bottleneck' });
      limitBar.appendChild(h('span', { class: 'pmap-entries-label' }, 'What is holding you back?'));
      LIMITS.forEach(function (lm) {
        var b = h('button', { type: 'button', class: 'pmap-entry-btn is-limit' }, lm.label);
        b.addEventListener('click', function () {
          activeEntry = '';
          updateEntryButtons();
          resetTrailTo(lm.step);
        });
        limitBar.appendChild(b);
      });
      head.appendChild(limitBar);
    }
    mapEl.appendChild(head);

    /* The current question and its answers sit above the map, so a click and its effect are both in view. */
    var ask = h('div', { class: 'pmap-ask' });
    var askText = h('p', { class: 'pmap-ask-text' });
    var askBtns = h('div', { class: 'pmap-ask-btns' });
    var backBtn = h('button', { type: 'button', class: 'pmap-back-btn' }, '← Back');
    backBtn.addEventListener('click', function () {
      if (state.trailEdges.length) {
        var last = state.trailEdges.pop().split('->');
        if (!state.trailEdges.some(function (t) { return t.split('->').indexOf(last[1]) >= 0; })) {
          state.trailNodes = state.trailNodes.filter(function (k) { return k !== last[1]; });
        }
        select(last[0]);
      }
    });
    ask.appendChild(askText); ask.appendChild(askBtns);

    function updateEntryButtons() {
      Object.keys(entryBtns).forEach(function (k) {
        entryBtns[k].classList.toggle('is-active', k === activeEntry);
      });
    }

    var state = { sel: null, trailNodes: [], trailEdges: [] };
    var deskNodes = {}, listItems = {}, edgeEls = [];

    /* ----- wide view: SVG ----- */
    var desk = h('div', { class: 'pmap-desk' });
    desk.appendChild(ask);
    var svg = s('svg', { viewBox: '0 0 ' + VBW + ' ' + VBH, class: 'pmap-svg', role: 'group', 'aria-labelledby': uid + '-title' });
    var defs = s('defs');
    function makeArrow(suffix, cls, size) {
      var m = s('marker', { id: uid + suffix, viewBox: '0 0 10 10', refX: '8.5', refY: '5', markerWidth: String(size), markerHeight: String(size), orient: 'auto-start-reverse', markerUnits: 'userSpaceOnUse' });
      m.appendChild(s('path', { d: 'M0,1 L9.5,5 L0,9 z', class: cls }));
      return m;
    }
    defs.appendChild(makeArrow('-arrow', 'pmap-arrowhead', 6.5));
    defs.appendChild(makeArrow('-arrow-loop', 'pmap-arrowhead is-loop', 15));
    defs.appendChild(makeArrow('-arrow-on', 'pmap-arrowhead is-on', 7.5));
    defs.appendChild(makeArrow('-arrow-trail', 'pmap-arrowhead is-trail', 7.5));
    svg.appendChild(defs);

    /* territories */
    var terrLayer = s('g', { class: 'pmap-territories', 'aria-hidden': 'true' });
    TERRITORIES.forEach(function (tr) {
      if (tr.x == null) return;
      var g = s('g', { class: 'pmap-territory tone-' + (tr.tone || 'model') + (zone === tr.id ? ' is-zone' : ''), 'data-territory': tr.id });
      g.appendChild(s('rect', { x: tr.x, y: tr.y, width: tr.w, height: tr.h, rx: 12, class: 'pmap-territory-bg' }));
      var t = s('text', { x: tr.x + 12, y: tr.y + 24, class: 'pmap-territory-label' });
      t.textContent = (tr.n ? tr.n + ' · ' : '') + tr.name;
      g.appendChild(t);
      if (tr.posts) {
        var tp = s('text', { x: tr.x + tr.w - 16, y: tr.y + 24, class: 'pmap-territory-posts', 'text-anchor': 'end' });
        tp.textContent = tr.posts;
        g.appendChild(tp);
      }
      terrLayer.appendChild(g);
    });
    svg.appendChild(terrLayer);

    /* edges */
    var edgeLayer = s('g', { class: 'pmap-edges', 'aria-hidden': 'true' });
    EDGES.forEach(function (ed) {
      var g = s('g', { class: 'pmap-edge ' + (ed.cls || '') });
      var line = s('path', { d: roundedPath(ed.points, 8), class: 'pmap-edge-line', 'marker-end': 'url(#' + uid + (ed.cls === 'is-loop' ? '-arrow-loop' : '-arrow') + ')' });
      g.appendChild(line);
      if (ed.label) {
        var pw = Math.max(24, Math.round(ed.label.length * 6.6 + 12));
        var ph = 18;
        g.appendChild(s('rect', { x: ed.lx - pw / 2, y: ed.ly - ph / 2, width: pw, height: ph, rx: 9, class: 'pmap-edge-pill' }));
        var lt = s('text', { x: ed.lx, y: ed.ly + 4, class: 'pmap-edge-label', 'text-anchor': 'middle' });
        lt.textContent = ed.label;
        g.appendChild(lt);
      }
      edgeLayer.appendChild(g);
      edgeEls.push({ g: g, line: line, from: ed.from, to: ed.to, loop: ed.cls === 'is-loop' });
    });
    svg.appendChild(edgeLayer);

    function shapeFor(st) {
      var c = xy(st.id);
      var w = st.kind === 'decision' ? DW : NW;
      var hh = st.kind === 'decision' ? DH : NH;
      var x0 = c.x - w / 2, y0 = c.y - hh / 2;
      if (st.kind === 'decision') {
        return s('polygon', { class: 'pmap-shape', points: pts([[x0, c.y], [x0 + TIP, y0], [x0 + w - TIP, y0], [x0 + w, c.y], [x0 + w - TIP, y0 + hh], [x0 + TIP, y0 + hh]]) });
      }
      return s('rect', { class: 'pmap-shape', x: x0, y: y0, width: w, height: hh, rx: 7 });
    }

    STEPS.forEach(function (st) {
      var c = xy(st.id);
      var w = st.kind === 'decision' ? DW : NW;
      var hh = st.kind === 'decision' ? DH : NH;
      var isHere = activePost && st.posts.indexOf(activePost) >= 0;
      var g = s('g', {
        class: 'pmap-node is-' + st.kind + (st.fix ? ' is-fix' : '') + (isHere ? ' is-here' : '') + (zone && st.phase === zone ? ' is-zone' : ''),
        'data-step': st.id, tabindex: '0', role: 'button', 'aria-pressed': 'false',
        'aria-label': 'Step ' + st.num + ', ' + (st.kind === 'decision' ? 'decision: ' : '') + st.title + '. Covered in ' + postNames(st.posts) + (isHere ? ' (highlighted)' : '') + '.'
      });
      var ring = shapeFor(st); ring.setAttribute('class', 'pmap-ring');
      g.appendChild(ring);
      g.appendChild(shapeFor(st));

      /* entry START pill */
      if (st.entry) {
        var sx = c.x - w / 2 + 8, sy = c.y - hh / 2 - 8;
        g.appendChild(s('rect', { x: sx, y: sy, width: 42, height: 15, rx: 7.5, class: 'pmap-start-pill' }));
        var srt = s('text', { x: sx + 21, y: sy + 10.5, class: 'pmap-start-text', 'text-anchor': 'middle' });
        srt.textContent = 'START';
        g.appendChild(srt);
      }

      var n = st.label.length;
      st.label.forEach(function (line, i) {
        var t = s('text', { x: c.x, y: c.y + (i - (n - 1) / 2) * 16 + 4.5, class: 'pmap-node-label', 'text-anchor': 'middle' });
        t.textContent = line;
        g.appendChild(t);
      });

      /* part badge (circle for 1 post, pill for 2+ overlapping posts) */
      var badgeLabel = st.posts.join('·');
      var bx = c.x + w / 2 - 4, by = c.y - hh / 2 + 2;
      if (st.posts.length === 1) {
        g.appendChild(s('circle', { cx: bx, cy: by, r: 10, class: 'pmap-badge' }));
      } else {
        var bw = Math.max(24, badgeLabel.length * 6.5 + 10);
        g.appendChild(s('rect', { x: bx - bw / 2, y: by - 10, width: bw, height: 20, rx: 10, class: 'pmap-badge' }));
      }
      var bt = s('text', { x: bx, y: by + 4, class: 'pmap-badge-text', 'text-anchor': 'middle' });
      bt.textContent = badgeLabel;
      g.appendChild(bt);

      g.addEventListener('click', function () {
        if (state.sel && state.sel !== st.id && isConnected(state.sel, st.id)) {
          walkTo(st.id, 'desk');
        } else {
          activeEntry = st.entry || '';
          updateEntryButtons();
          resetTrailTo(st.id);
        }
      });
      g.addEventListener('keydown', function (ev) {
        if (ev.key === 'Enter' || ev.key === ' ') {
          ev.preventDefault();
          if (state.sel && state.sel !== st.id && isConnected(state.sel, st.id)) walkTo(st.id, 'desk');
          else resetTrailTo(st.id);
        } else if (ev.key === 'ArrowRight' || ev.key === 'ArrowDown') {
          ev.preventDefault(); moveFocus(st.num);
        } else if (ev.key === 'ArrowLeft' || ev.key === 'ArrowUp') {
          ev.preventDefault(); moveFocus(st.num - 2);
        }
      });
      svg.appendChild(g);
      deskNodes[st.id] = g;
    });
    function moveFocus(idx) {
      var st = STEPS[Math.max(0, Math.min(STEPS.length - 1, idx))];
      if (st && deskNodes[st.id]) deskNodes[st.id].focus();
    }

    desk.appendChild(h('div', { class: 'pmap-canvas' }, svg));

    /* inspector */
    var insp = h('div', { class: 'pmap-inspector', 'aria-live': 'polite' });
    var iMain = h('div', { class: 'pmap-insp-main' });
    var iKicker = h('div', { class: 'pmap-insp-kicker' });
    var iTitle = h('h3', { class: 'pmap-insp-title' });
    var iWhat = h('p', { class: 'pmap-insp-what' });
    var iPb = h('p', { class: 'pmap-insp-pb' });
    var iTrail = h('p', { class: 'pmap-insp-trail' });
    iMain.appendChild(iKicker); iMain.appendChild(iTitle); iMain.appendChild(iWhat); iMain.appendChild(iPb); iMain.appendChild(iTrail);
    var iSide = h('div', { class: 'pmap-insp-side' });
    var iReadHead = h('div', { class: 'pmap-insp-head' }, 'Read in the notes');
    var iLinks = h('ul', { class: 'pmap-insp-links' });
    var iNextHead = h('div', { class: 'pmap-insp-head' });
    var iNext = h('div', { class: 'pmap-insp-next' });
    iSide.appendChild(iReadHead); iSide.appendChild(iLinks); iSide.appendChild(iNextHead); iSide.appendChild(iNext);
    insp.appendChild(iMain); insp.appendChild(iSide);
    desk.appendChild(insp);
    mapEl.appendChild(desk);

    /* ----- narrow view: grouped accordion list ----- */
    var list = h('ol', { class: 'pmap-list', 'aria-labelledby': uid + '-title' });
    TERRITORIES.forEach(function (tr) {
      var li = h('li', { class: 'pmap-phase' + (zone === tr.id ? ' is-zone' : '') });
      li.appendChild(h('div', { class: 'pmap-phase-head' }, [
        tr.n ? h('span', { class: 'pmap-phase-num', 'aria-hidden': 'true' }, String(tr.n)) : null,
        h('span', { class: 'pmap-phase-name' }, tr.name),
        h('span', { class: 'pmap-phase-posts' }, tr.posts || '')
      ]));
      var ol = h('ol', { class: 'pmap-steps' });
      STEPS.filter(function (st) { return st.phase === tr.id; }).forEach(function (st) {
        var isHere = activePost && st.posts.indexOf(activePost) >= 0;
        var item = h('li', { class: 'pmap-step is-' + st.kind + (st.fix ? ' is-fix' : '') + (isHere ? ' is-here' : ''), 'data-step': st.id });
        var pid = uid + '-p-' + st.id;
        var btn = h('button', { type: 'button', class: 'pmap-step-btn', 'aria-expanded': 'false', 'aria-controls': pid }, [
          h('span', { class: 'pmap-step-icon', 'aria-hidden': 'true' }, String(st.num)),
          h('span', { class: 'pmap-step-text' }, [
            h('span', { class: 'pmap-step-title' }, st.title),
            h('span', { class: 'pmap-step-meta' }, metaText(st, isHere ? activePost : 0))
          ]),
          h('span', { class: 'pmap-step-chev', 'aria-hidden': 'true' })
        ]);
        var panel = h('div', { class: 'pmap-step-panel', id: pid, hidden: 'hidden' });
        btn.addEventListener('click', function () {
          if (state.sel === st.id && btn.getAttribute('aria-expanded') === 'true') collapse(st.id);
          else resetTrailTo(st.id);
        });
        item.appendChild(btn); item.appendChild(panel);
        ol.appendChild(item);
        listItems[st.id] = { li: item, btn: btn, panel: panel };
      });
      li.appendChild(ol);
      list.appendChild(li);
    });
    mapEl.appendChild(list);

    /* ----- shared inspector / trail logic ----- */
    function linkList(st, ul) {
      st.links.forEach(function (lk) {
        var a = h('a', { href: postHref(info.root, lk.post, lk.hash) }, [h('span', { class: 'pmap-link-part' }, postName(lk.post)), lk.label]);
        if (activePost && lk.post === activePost) a.appendChild(h('span', { class: 'pmap-link-here' }, ' (highlighted)'));
        ul.appendChild(h('li', null, a));
      });
    }
    function pbLine(st, p) {
      p.textContent = st.pb.text + ' ';
      p.appendChild(h('a', { href: PB + st.pb.anchor, target: '_blank', rel: 'noopener' }, SRC_LINK_LABEL));
    }
    function nextButtons(st, box, from) {
      st.next.forEach(function (nx) {
        var tgt = BY_ID[nx.target];
        var lab = (nx.answer ? nx.answer + ': ' : '') + (nx.label || tgt.title);
        var b = h('button', { type: 'button', class: 'pmap-next-btn' + (nx.answer ? ' is-branch' : '') }, [
          h('span', { class: 'pmap-next-label' }, lab),
          h('span', { class: 'pmap-next-step' }, 'Step ' + tgt.num + (nx.label ? ' · ' + tgt.title : '') + ' →')
        ]);
        b.addEventListener('click', function () {
          walkTo(nx.target, from);
          if (from === 'list' && listItems[nx.target]) {
            listItems[nx.target].btn.focus({ preventScroll: true });
            listItems[nx.target].li.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
          }
        });
        box.appendChild(b);
      });
    }

    function collapse(id) {
      var it = listItems[id];
      if (!it) return;
      it.btn.setAttribute('aria-expanded', 'false');
      it.panel.setAttribute('hidden', 'hidden');
      it.li.classList.remove('is-open');
    }

    function resetTrailTo(id) {
      if (!BY_ID[id]) return;
      state.trailNodes = [id];
      state.trailEdges = [];
      select(id);
    }

    function walkTo(id) {
      if (!BY_ID[id]) return;
      if (state.sel) {
        state.trailEdges.push(state.sel + '->' + id);
        travel(state.sel, id);
      }
      if (state.trailNodes.indexOf(id) < 0) state.trailNodes.push(id);
      select(id);
    }

    /* Send a marker along the arrow that was just followed, so the eye arrives with it. */
    function travel(from, to) {
      if (global.matchMedia && global.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
      var ed = edgeEls.filter(function (x) { return x.from === from && x.to === to; })[0];
      if (!ed || !ed.line.getTotalLength || !desk.offsetWidth) return;
      var len = ed.line.getTotalLength(), ms = Math.max(450, Math.min(1100, len * 1.6)), t0 = null;
      var dot = s('circle', { r: 7, class: 'pmap-traveller' });
      svg.appendChild(dot);
      (function step(now) {
        if (t0 === null) t0 = now;
        var v = Math.min(1, Math.max(0, (now - t0) / ms)), q = ed.line.getPointAtLength(len * v * v * (3 - 2 * v));
        dot.setAttribute('cx', q.x); dot.setAttribute('cy', q.y);
        if (v < 1) global.requestAnimationFrame(step);
        else svg.removeChild(dot);
      })(global.performance.now());
    }

    function select(id) {
      var st = BY_ID[id];
      if (!st) return;
      state.sel = id;
      Object.keys(deskNodes).forEach(function (k) {
        var on = k === id;
        var visited = !on && state.trailNodes.indexOf(k) >= 0;
        deskNodes[k].classList.toggle('is-selected', on);
        deskNodes[k].classList.toggle('is-visited', visited);
        deskNodes[k].setAttribute('aria-pressed', on ? 'true' : 'false');
      });
      edgeEls.forEach(function (ed) {
        var touching = ed.from === id || ed.to === id;
        var inTrail = state.trailEdges.indexOf(ed.from + '->' + ed.to) >= 0;
        ed.g.classList.toggle('is-on', touching);
        ed.g.classList.toggle('is-trail', inTrail && !touching);
        var mk = touching ? '-arrow-on' : (inTrail ? '-arrow-trail' : (ed.loop ? '-arrow-loop' : '-arrow'));
        ed.line.setAttribute('marker-end', 'url(#' + uid + mk + ')');
      });

      var tr = territoryOf(st.phase);
      iKicker.textContent = 'Step ' + st.num + ' of ' + STEPS.length + ' · ' + (tr ? tr.name : '') + (st.kind === 'decision' ? ' · Decision' : '');
      iTitle.textContent = st.title;
      iWhat.textContent = st.what;
      askText.textContent = st.title;
      askBtns.innerHTML = '';
      st.next.forEach(function (nx) {
        var b = h('button', { type: 'button', class: 'pmap-ask-btn' }, nx.answer || nx.label || 'Next');
        b.addEventListener('click', function () {
          walkTo(nx.target);
          var f = askBtns.querySelector('.pmap-ask-btn');
          if (f) f.focus({ preventScroll: true });
        });
        askBtns.appendChild(b);
      });
      if (state.trailEdges.length) askBtns.appendChild(backBtn);
      pbLine(st, iPb);

      if (state.trailNodes.length > 1) {
        iTrail.textContent = 'Path walked: ' + state.trailNodes.map(function (nid) {
          return BY_ID[nid] ? BY_ID[nid].label.join(' ') : nid;
        }).join(' → ');
        iTrail.hidden = false;
      } else {
        iTrail.textContent = '';
        iTrail.hidden = true;
      }

      iLinks.innerHTML = '';
      linkList(st, iLinks);
      iNext.innerHTML = '';
      iNextHead.textContent = st.next.length ? (st.kind === 'decision' ? 'Follow a branch' : 'Next step') : 'End of workflow';
      iNextHead.hidden = false;
      nextButtons(st, iNext, 'desk');

      Object.keys(listItems).forEach(function (k) {
        var it = listItems[k];
        var on = k === id;
        it.li.classList.toggle('is-selected', on);
        if (on) {
          it.panel.innerHTML = '';
          it.panel.appendChild(h('p', { class: 'pmap-insp-what' }, st.what));
          var p = h('p', { class: 'pmap-insp-pb' }); pbLine(st, p); it.panel.appendChild(p);
          var ul = h('ul', { class: 'pmap-insp-links' }); linkList(st, ul); it.panel.appendChild(ul);
          if (st.next.length) {
            var box = h('div', { class: 'pmap-insp-next' });
            nextButtons(st, box, 'list');
            it.panel.appendChild(box);
          }
          it.btn.setAttribute('aria-expanded', 'true');
          it.panel.removeAttribute('hidden');
          it.li.classList.add('is-open');
        } else {
          collapse(k);
        }
      });
    }

    resetTrailTo(initial);
    TP.playbookMaps = TP.playbookMaps || [];
    TP.playbookMaps.push({ el: mapEl, select: select, steps: STEPS.map(function (x) { return x.id; }) });
  }

  TP.initPlaybookMapImpl = TP.initFlowMapImpl = function initPlaybookMap(scope) {
    loadSpec(); if (!STEPS.length) return;
    var rootEl = scope || doc;
    var maps = rootEl.querySelectorAll('.playbook-map');
    var info = pageInfo();
    Array.prototype.forEach.call(maps, function (mapEl) {
      if (mapEl.getAttribute('data-pbm-ready') === '1') return;
      mapEl.setAttribute('data-pbm-ready', '1');
      build(mapEl, info);
    });
  };
  TP.playbookMapSteps = STEPS;
})(typeof window !== 'undefined' ? window : globalThis);
