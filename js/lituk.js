/* Lexent Law Chamber – Life in the UK practice test. Runs in the browser only. */
(function () {
  'use strict';
  var BANK = [], root, state = null, timer = null;
  var CH = { values: 'Values and principles', uk: 'What is the UK', history: 'History', society: 'A modern society', government: 'Government and law' };
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function shuffle(a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function track(n, p) { if (typeof gtag === 'function') gtag('event', n, p || {}); }
  function best() { try { return JSON.parse(localStorage.getItem('lexent-lituk') || '{"tests":0,"best":0}'); } catch (e) { return { tests: 0, best: 0 }; } }
  function saveBest(score) { var b = best(); b.tests++; b.best = Math.max(b.best, score); try { localStorage.setItem('lexent-lituk', JSON.stringify(b)); } catch (e) {} }

  function home() {
    clearInterval(timer); state = null;
    var b = best(), counts = {};
    BANK.forEach(function (q) { counts[q.chapter] = (counts[q.chapter] || 0) + 1; });
    var h = '<h2>Choose a mode</h2><div class="lt-modes">' +
      '<div class="lt-mode"><h3>Mock test</h3><p>24 random questions, 45 minutes, pass mark 18 (75%), just like the real test. Answers are shown at the end.</p><button type="button" class="btn btn-primary" data-act="mock">Start mock test</button></div>' +
      '<div class="lt-mode"><h3>Study by topic</h3><p>Questions from one part of the handbook, with the answer and an explanation after each one.</p><select id="lt-ch" aria-label="Topic"><option value="all">All topics (' + BANK.length + ' questions)</option>';
    Object.keys(CH).forEach(function (k) { if (counts[k]) h += '<option value="' + k + '">' + CH[k] + ' (' + counts[k] + ')</option>'; });
    h += '</select><button type="button" class="btn btn-outline" data-act="study">Start studying</button></div></div>';
    if (b.tests) h += '<p class="tool-hint">Mock tests taken in this browser: ' + b.tests + '. Best score: ' + b.best + '/24.</p>';
    root.innerHTML = h;
    root.querySelector('[data-act=mock]').onclick = function () { start('mock'); };
    root.querySelector('[data-act=study]').onclick = function () { start('study', root.querySelector('#lt-ch').value); };
  }

  function start(mode, ch) {
    var pool = ch && ch !== 'all' ? BANK.filter(function (q) { return q.chapter === ch; }) : BANK;
    var qs = shuffle(pool); if (mode === 'mock') qs = qs.slice(0, 24);
    state = { mode: mode, qs: qs.map(function (q) { var o = q.options.map(function (t, i) { return { t: t, c: i === q.answer }; }); return { q: q, opts: q.options.length === 2 ? o : shuffle(o), pick: null }; }), i: 0, end: Date.now() + 45 * 60000 };
    track('lituk_start', { mode: mode });
    if (mode === 'mock') { timer = setInterval(tick, 1000); }
    show();
  }
  function tick() {
    var el = root.querySelector('.lt-timer'); if (!state) return;
    var s = Math.max(0, Math.round((state.end - Date.now()) / 1000));
    if (el) el.textContent = Math.floor(s / 60) + ':' + ('0' + (s % 60)).slice(-2) + ' left';
    if (s <= 0) finish();
  }
  function show() {
    var it = state.qs[state.i], n = state.qs.length, study = state.mode === 'study';
    var h = '<div class="lt-top"><span>Question ' + (state.i + 1) + ' of ' + n + '</span>' + (study ? '<span class="lt-chip">' + CH[it.q.chapter] + '</span>' : '<span class="lt-timer"></span>') + '</div>' +
      '<div class="lt-bar"><span style="width:' + Math.round(100 * state.i / n) + '%"></span></div>' +
      '<h3 class="lt-q">' + esc(it.q.q) + '</h3><div class="lt-opts" role="radiogroup">';
    it.opts.forEach(function (o, k) {
      var cls = 'lt-opt';
      if (it.pick !== null) { if (study && o.c) cls += ' right'; if (it.pick === k) cls += study ? (o.c ? ' right' : ' wrong') : ' picked'; }
      h += '<button type="button" class="' + cls + '" data-k="' + k + '"' + (study && it.pick !== null ? ' disabled' : '') + '>' + esc(o.t) + '</button>';
    });
    h += '</div>';
    if (study && it.pick !== null) h += '<p class="lt-explain"><strong>' + (it.opts[it.pick].c ? 'Correct.' : 'Not quite.') + '</strong> ' + esc(it.q.explain) + '</p>';
    h += '<div class="lt-nav">' + (state.i > 0 && !study ? '<button type="button" class="btn btn-outline btn-sm" data-act="prev">Back</button>' : '<span></span>') +
      (state.i < n - 1 ? '<button type="button" class="btn btn-primary btn-sm" data-act="next"' + (it.pick === null ? ' disabled' : '') + '>Next</button>' : '<button type="button" class="btn btn-primary btn-sm" data-act="finish"' + (it.pick === null && study ? ' disabled' : '') + '>' + (study ? 'See my score' : 'Finish test') + '</button>') + '</div>' +
      '<button type="button" class="lt-quit" data-act="quit">Quit</button>';
    root.innerHTML = h; tick();
    Array.prototype.forEach.call(root.querySelectorAll('.lt-opt'), function (b) {
      b.onclick = function () { if (study && it.pick !== null) return; it.pick = +b.getAttribute('data-k'); show(); };
    });
    var a = function (s) { return root.querySelector('[data-act=' + s + ']'); };
    if (a('next')) a('next').onclick = function () { state.i++; show(); };
    if (a('prev')) a('prev').onclick = function () { state.i--; show(); };
    if (a('finish')) a('finish').onclick = function () {
      var left = state.qs.filter(function (x) { return x.pick === null; }).length;
      if (left && !confirm(left + ' question(s) unanswered. Finish anyway?')) return; finish();
    };
    a('quit').onclick = function () { if (confirm('Quit this test?')) home(); };
  }
  function finish() {
    clearInterval(timer); if (!state) return;
    var right = state.qs.filter(function (x) { return x.pick !== null && x.opts[x.pick].c; }).length, n = state.qs.length;
    var mock = state.mode === 'mock', pass = mock ? right >= 18 : right / n >= 0.75;
    if (mock) saveBest(right);
    track('lituk_finish', { mode: state.mode, score: right, total: n });
    var h = '<div class="lt-score ' + (pass ? 'ok' : 'bad') + '"><div class="lt-num">' + right + '<small>/' + n + '</small></div><div><strong>' + (pass ? 'Pass' : 'Not yet a pass') + '</strong><br>' +
      (mock ? 'The pass mark is 18 out of 24 (75%).' : 'Aim for 75% or more before you book the real test.') + '</div></div><h3>Review your answers</h3><ol class="lt-review">';
    state.qs.forEach(function (x) {
      var ok = x.pick !== null && x.opts[x.pick].c, correct = x.opts.filter(function (o) { return o.c; })[0].t;
      h += '<li class="' + (ok ? 'ok' : 'bad') + '"><strong>' + esc(x.q.q) + '</strong><br>' + (ok ? '' : 'Your answer: ' + (x.pick === null ? 'none' : esc(x.opts[x.pick].t)) + '<br>') + 'Correct answer: ' + esc(correct) + '<br><span class="tool-hint">' + esc(x.q.explain) + '</span></li>';
    });
    h += '</ol><div class="trip-actions"><button type="button" class="btn btn-primary" data-act="again">Try another test</button><button type="button" class="btn btn-outline" data-act="home">Back to modes</button></div>';
    state = null; root.innerHTML = h;
    root.querySelector('[data-act=again]').onclick = function () { start(mock ? 'mock' : 'study'); };
    root.querySelector('[data-act=home]').onclick = home;
    root.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
  document.addEventListener('DOMContentLoaded', function () {
    root = document.getElementById('lituk-app'); if (!root) return;
    try { BANK = JSON.parse(document.getElementById('lituk-bank').textContent); } catch (e) { root.textContent = 'The test could not be loaded.'; return; }
    home();
  });
})();
