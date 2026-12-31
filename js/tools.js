/* Lexent Law Chamber – free immigration tools. Everything runs in the browser; nothing is sent anywhere. */
(function () {
  'use strict';
  var DAY = 864e5;
  function dayNum(s) { // 'YYYY-MM-DD' -> integer day number (UTC), or null
    if (!s || !/^\d{4}-\d{2}-\d{2}$/.test(s)) return null;
    var p = s.split('-');
    return Math.round(Date.UTC(+p[0], +p[1] - 1, +p[2]) / DAY);
  }
  function toISO(n) { return new Date(n * DAY).toISOString().slice(0, 10); }
  function fmt(n) {
    return new Date(n * DAY).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
  }
  function addYears(n, k) { // same calendar date k years later (29 Feb -> 28 Feb)
    var d = new Date(n * DAY), y = d.getUTCFullYear() + k, m = d.getUTCMonth(), day = d.getUTCDate();
    var last = new Date(Date.UTC(y, m + 1, 0)).getUTCDate();
    return Math.round(Date.UTC(y, m, Math.min(day, last)) / DAY);
  }
  function today() { var d = new Date(); return Math.round(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / DAY); }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }

  /* Whole days of absence: the day you leave and the day you return count as days in the UK. */
  function tripDays(t) { return Math.max(0, t.ret - t.dep - 1); }
  function absenceSet(trips) { // returns Set-like object of absent day numbers
    var s = {};
    trips.forEach(function (t) { for (var d = t.dep + 1; d < t.ret; d++) s[d] = 1; });
    return s;
  }
  function countIn(set, from, to) { // inclusive range
    var c = 0; for (var d = from; d <= to; d++) if (set[d]) c++; return c;
  }

  /* Trip list UI, saved in this browser only */
  function TripList(root, key) {
    this.root = root; this.key = key; this.rows = [];
    var saved = [];
    try { saved = JSON.parse(localStorage.getItem(key) || '[]'); } catch (e) { saved = []; }
    this.body = root.querySelector('.trip-rows');
    var self = this;
    root.querySelector('.trip-add').addEventListener('click', function () { self.add('', '', ''); self.save(); });
    root.querySelector('.trip-clear').addEventListener('click', function () {
      if (!confirm('Remove all trips from this list?')) return;
      self.body.innerHTML = ''; self.add('', '', ''); self.save(); self.changed();
    });
    if (saved.length) saved.forEach(function (t) { self.add(t.dep, t.ret, t.note); });
    else { this.add('', '', ''); }
  }
  TripList.prototype.add = function (dep, ret, note) {
    var self = this, row = document.createElement('div');
    row.className = 'trip-row';
    row.innerHTML = '<label><span>Left the UK</span><input type="date" class="t-dep" value="' + esc(dep || '') + '"></label>' +
      '<label><span>Returned</span><input type="date" class="t-ret" value="' + esc(ret || '') + '"></label>' +
      '<label class="t-note-l"><span>Note (optional)</span><input type="text" class="t-note" maxlength="60" placeholder="e.g. Lahore, family wedding" value="' + esc(note || '') + '"></label>' +
      '<span class="t-days" aria-live="polite"></span>' +
      '<button type="button" class="trip-del" aria-label="Remove this trip">&times;</button>';
    row.querySelector('.trip-del').addEventListener('click', function () {
      row.remove(); if (!self.body.children.length) self.add('', '', ''); self.save(); self.changed();
    });
    row.addEventListener('input', function () { self.save(); self.changed(); });
    this.body.appendChild(row);
  };
  TripList.prototype.read = function () {
    var out = [], errors = [];
    Array.prototype.forEach.call(this.body.querySelectorAll('.trip-row'), function (r, i) {
      var dep = dayNum(r.querySelector('.t-dep').value), ret = dayNum(r.querySelector('.t-ret').value);
      var cell = r.querySelector('.t-days'); cell.textContent = ''; r.classList.remove('trip-bad');
      if (dep === null && ret === null) return;
      if (dep === null || ret === null) { errors.push('Trip ' + (i + 1) + ' needs both dates.'); r.classList.add('trip-bad'); return; }
      if (ret < dep) { errors.push('Trip ' + (i + 1) + ': the return date is before the departure date.'); r.classList.add('trip-bad'); return; }
      var t = { dep: dep, ret: ret, n: i + 1 };
      cell.textContent = tripDays(t) + (tripDays(t) === 1 ? ' day' : ' days');
      out.push(t);
    });
    out.sort(function (a, b) { return a.dep - b.dep; });
    for (var i = 1; i < out.length; i++) if (out[i].dep < out[i - 1].ret) errors.push('Trips ' + out[i - 1].n + ' and ' + out[i].n + ' overlap.');
    return { trips: out, errors: errors };
  };
  TripList.prototype.save = function () {
    var data = Array.prototype.map.call(this.body.querySelectorAll('.trip-row'), function (r) {
      return { dep: r.querySelector('.t-dep').value, ret: r.querySelector('.t-ret').value, note: r.querySelector('.t-note').value };
    });
    try { localStorage.setItem(this.key, JSON.stringify(data)); } catch (e) {}
  };
  TripList.prototype.changed = function () { if (this.onchange) this.onchange(); };

  function badge(ok, text) { return '<span class="tool-badge ' + (ok ? 'ok' : 'bad') + '">' + (ok ? '&#10003; ' : '&#9888; ') + text + '</span>'; }
  function track(name) { if (typeof gtag === 'function') gtag('event', 'tool_use', { tool_name: name }); }
  var tracked = {};
  function trackOnce(name) { if (!tracked[name]) { tracked[name] = 1; track(name); } }

  /* ---------- ILR absence calculator ---------- */
  function ilr() {
    var el = document.getElementById('ilr-tool'); if (!el) return;
    var start = el.querySelector('#ilr-start'), apply = el.querySelector('#ilr-apply'), out = el.querySelector('.tool-result');
    var saved = {}; try { saved = JSON.parse(localStorage.getItem('lexent-ilr-dates') || '{}'); } catch (e) {}
    start.value = saved.start || ''; apply.value = saved.apply || toISO(today());
    var list = new TripList(el.querySelector('.trip-list'), 'lexent-trips');
    function run() {
      try { localStorage.setItem('lexent-ilr-dates', JSON.stringify({ start: start.value, apply: apply.value })); } catch (e) {}
      var s = dayNum(start.value), a = dayNum(apply.value), r = list.read();
      if (s === null || a === null) { out.innerHTML = '<p class="tool-hint">Enter the start of your qualifying period and your planned application date to see your result.</p>'; return; }
      if (a <= s) { out.innerHTML = '<p class="tool-hint">Your application date must be after the start of your qualifying period.</p>'; return; }
      var set = absenceSet(r.trips), worst = 0, worstEnd = s;
      // every 12-month window that ends inside the qualifying period
      for (var e = s; e <= a; e++) {
        var from = Math.max(s, addYears(e, -1) + 1), c = countIn(set, from, e);
        if (c > worst) { worst = c; worstEnd = e; }
      }
      var total = countIn(set, s, a), ok = worst <= 180;
      var years = ((a - s) / 365.25);
      var h = '';
      if (r.errors.length) h += '<div class="tool-errors">' + r.errors.map(esc).join('<br>') + '</div>';
      h += '<div class="tool-summary">' + badge(ok, ok ? 'Within the 180-day limit' : 'Over the 180-day limit') + '</div>';
      h += '<dl class="tool-stats">' +
        '<div><dt>Most days outside the UK in any 12 months</dt><dd>' + worst + ' <small>of 180</small></dd></div>' +
        '<div><dt>Total whole days outside the UK</dt><dd>' + total + '</dd></div>' +
        '<div><dt>Qualifying period checked</dt><dd>' + years.toFixed(1) + ' <small>years</small></dd></div></dl>';
      if (worst > 0) h += '<p>Your highest 12-month total is the period from <strong>' + fmt(Math.max(s, addYears(worstEnd, -1) + 1)) + '</strong> to <strong>' + fmt(worstEnd) + '</strong>.</p>';
      if (!ok) h += '<p>An absence over 180 days in a 12-month period normally breaks continuous residence, unless it was for a reason the rules allow, such as serious illness, a family emergency, a natural disaster or certain types of work or study. If this applies to you, <a href="contact.html">speak to us before you apply</a>.</p>';
      else h += '<p>On the dates entered, your absences stay within the limit throughout your qualifying period. Check the other requirements for your route as well: time spent with valid permission, English, the Life in the UK test and the suitability rules.</p>';
      out.innerHTML = h; if (r.trips.length) trackOnce('ilr_absence_calculator');
    }
    list.onchange = run; start.addEventListener('input', run); apply.addEventListener('input', run); run();
  }

  /* ---------- Citizenship eligibility checker ---------- */
  function cit() {
    var el = document.getElementById('cit-tool'); if (!el) return;
    var appl = el.querySelector('#cit-apply'), ilrD = el.querySelector('#cit-ilr'), out = el.querySelector('.tool-result');
    var saved = {}; try { saved = JSON.parse(localStorage.getItem('lexent-cit') || '{}'); } catch (e) {}
    appl.value = saved.apply || toISO(today()); ilrD.value = saved.ilr || '';
    if (saved.route) { var rr = el.querySelector('input[name=cit-route][value=' + saved.route + ']'); if (rr) rr.checked = true; }
    if (saved.breach) { var bb = el.querySelector('input[name=cit-breach][value=' + saved.breach + ']'); if (bb) bb.checked = true; }
    var list = new TripList(el.querySelector('.trip-list'), 'lexent-trips');
    function route() { var r = el.querySelector('input[name=cit-route]:checked'); return r ? r.value : 'standard'; }
    function breach() { var r = el.querySelector('input[name=cit-breach]:checked'); return r ? r.value : 'no'; }
    function check(a, set, trips, il, rt) {
      var yrs = rt === 'spouse' ? 3 : 5, limit = rt === 'spouse' ? 270 : 450;
      var ps = addYears(a, -yrs), last = addYears(a, -1);
      var present = !set[ps];
      var tot = countIn(set, ps, a), yr = countIn(set, last + 1, a);
      var ilrOk = il !== null && (rt === 'spouse' ? il <= a : il <= addYears(a, -1));
      return { ps: ps, present: present, tot: tot, yr: yr, limit: limit, yrs: yrs, ilrOk: ilrOk,
        ok: present && tot <= limit && yr <= 90 && ilrOk };
    }
    function run() {
      var rt = route();
      try { localStorage.setItem('lexent-cit', JSON.stringify({ apply: appl.value, ilr: ilrD.value, route: rt, breach: breach() })); } catch (e) {}
      var a = dayNum(appl.value), il = dayNum(ilrD.value), r = list.read();
      if (a === null) { out.innerHTML = '<p class="tool-hint">Enter the date you plan to apply.</p>'; return; }
      var set = absenceSet(r.trips), c = check(a, set, r.trips, il, rt), h = '';
      if (r.errors.length) h += '<div class="tool-errors">' + r.errors.map(esc).join('<br>') + '</div>';
      h += '<div class="tool-summary">' + badge(c.ok && breach() === 'no', c.ok && breach() === 'no' ? 'You appear to meet the residence requirements' : 'Some requirements are not met on this date') + '</div>';
      h += '<ul class="tool-checks">' +
        '<li class="' + (c.present ? 'ok' : 'bad') + '">In the UK on ' + fmt(c.ps) + ', the start of your ' + c.yrs + '-year period' + (c.present ? '' : ': <strong>your trips show you abroad on this date</strong>') + '</li>' +
        '<li class="' + (c.tot <= c.limit ? 'ok' : 'bad') + '">' + c.tot + ' days outside the UK in the ' + c.yrs + ' years (limit ' + c.limit + ')</li>' +
        '<li class="' + (c.yr <= 90 ? 'ok' : 'bad') + '">' + c.yr + ' days outside the UK in the last 12 months (limit 90)</li>' +
        '<li class="' + (c.ilrOk ? 'ok' : 'bad') + '">' + (rt === 'spouse' ? 'Settled status (ILR or EUSS settled status) when you apply' : 'Settled status held for at least 12 months when you apply') + (il === null ? ': <strong>enter the date you got settled status</strong>' : '') + '</li>' +
        '<li class="' + (breach() === 'no' ? 'ok' : 'bad') + '">' + (breach() === 'no' ? 'No breaches of immigration law in the qualifying period' : 'You told us you may have breached immigration law in the qualifying period. This can lead to refusal, so get advice before applying') + '</li></ul>';
      if (!c.ok && il !== null) { // search for the earliest date that works, assuming no further travel
        var t0 = Math.max(today(), a), found = null;
        for (var d = t0; d <= t0 + 365 * 6; d++) { if (check(d, set, r.trips, il, rt).ok) { found = d; break; } }
        if (found !== null) h += '<p class="tool-next">' + (found === today() ? 'Based on your trips, you would meet these residence requirements if you applied <strong>today</strong>.' : 'If you make no further trips, the earliest date you would meet these residence requirements is <strong>' + fmt(found) + '</strong>.') + '</p>';
      }
      if (rt === 'standard' && c.tot > c.limit && c.tot <= c.limit + 30) h += '<p>Your total is slightly above the limit. The Home Office can use discretion over small excesses when the other requirements are met, but this is not guaranteed.</p>';
      h += '<p class="tool-small">You also need to pass the Life in the UK test, show English at B1 level or above, meet the good character requirement, and have two suitable referees.</p>';
      out.innerHTML = h; trackOnce('citizenship_checker');
    }
    list.onchange = run; [appl, ilrD].forEach(function (i) { i.addEventListener('input', run); });
    Array.prototype.forEach.call(el.querySelectorAll('input[type=radio]'), function (i) { i.addEventListener('change', run); });
    run();
  }

  /* ---------- Spouse visa document checklist ---------- */
  var CL = {
    core: ['Current passports for you and your partner, plus any previous passports showing travel together or visits',
      'Proof of your partner\u2019s status: British passport, or eVisa share code or other evidence of settled status',
      'Evidence your relationship is genuine and continuing: photos together over time, call and message history, travel records for visits, and evidence of shared plans',
      'Certified English translations of any document not in English or Welsh'],
    married: ['Marriage or civil partnership certificate (with certified translation if needed)',
      'If married abroad, evidence the marriage is legally valid where it took place, such as the registered nikah nama with union council or NADRA registration'],
    unmarried: ['Evidence of a relationship similar to marriage for at least two years: joint tenancy or mortgage, bills or bank accounts in both names, letters sent to both of you, and evidence of time spent together',
      'Explanation of how and when the relationship began and how it has developed'],
    fiance: ['Evidence of your wedding or civil partnership plans: correspondence with the venue or register office, booking confirmations, or notice of marriage plans',
      'Evidence you intend to marry or form a civil partnership within six months of arriving'],
    prevMarriage: ['Final divorce or dissolution document (decree absolute or final order), or death certificate of a former spouse, for any previous marriage of either of you'],
    fin: {
      catA: ['Six months of your partner\u2019s payslips, the most recent dated within 28 days of applying',
        'Letter from the employer confirming the job, gross annual salary, how long they have worked there, how long they have been paid at that rate, and whether the job is permanent',
        'Personal bank statements for the same six months showing the salary paid in'],
      catB: ['Payslips covering the time in the current job (and the full past 12 months of employment income)',
        'Letter from the current employer confirming the job, start date and gross annual salary',
        'Bank statements for the same period showing the pay received',
        'Evidence that the past 12 months\u2019 total income meets the requirement'],
      catC: ['Evidence of the source of the non-employment income, such as property ownership documents and tenancy agreements, or share and investment records',
        'Bank statements covering the past 12 months showing the income received'],
      catD: ['Bank statements covering the past six months showing the savings were held throughout, in your name, your partner\u2019s name, or jointly',
        'Evidence of where the money came from if it was moved, inherited or recently consolidated'],
      catE: ['Pension statements or a letter from the pension provider showing the annual amount',
        'Bank statements showing the pension being paid in'],
      catF: ['Self Assessment tax returns, with HMRC tax calculations (SA302) and Tax Year Overviews for the last full financial year',
        'Business and personal bank statements covering the same financial year',
        'Evidence the business is still trading, such as current contracts, invoices or registrations',
        'For a limited company: annual accounts, Corporation Tax return (CT600), payslips and dividend vouchers, and Companies House records'],
      exempt: ['Recent award letters for the qualifying benefit your partner receives (for example Carer\u2019s Allowance, PIP or Attendance Allowance)',
        'Evidence you will be adequately maintained without further public funds: a household budget, bank statements and housing costs']
    },
    eng: {
      selt: ['English test certificate from an approved Secure English Language Test (SELT) provider, at the level required for your stage'],
      degree: ['Degree certificate, and if the degree is from outside the UK, Ecctis confirmation that it is equivalent and was taught in English'],
      nation: ['Passport showing nationality of a majority English-speaking country'],
      exempt: ['Evidence of exemption, such as proof of age (65 or over) or medical evidence of a condition that prevents you meeting the requirement']
    },
    acc: {
      own: ['Proof your partner owns the home: Land Registry title or mortgage statement', 'Evidence of the number of bedrooms and who lives there (a property inspection report can help)'],
      rent: ['Tenancy agreement in your partner\u2019s name', 'Letter from the landlord confirming you may live there', 'Evidence of the number of bedrooms and who lives there'],
      family: ['Letter from the homeowner or tenant confirming you can both live there, with their ownership or tenancy documents', 'Evidence of the number of bedrooms and who lives there, so it will not be overcrowded']
    },
    tb: ['TB test certificate from a Home Office approved clinic'],
    kids: ['Full birth certificates for each child, naming both parents', 'If the other parent is not coming: their consent, or evidence of sole responsibility or court orders'],
    inside: ['Details of your current permission (eVisa share code)', 'Check you are allowed to switch: some visas, including visitor visas, usually cannot be switched to a partner visa from inside the UK'],
    ext: ['Documents addressed to both of you at your shared address, spread across the time since your last grant (for example council tax, bank or utility letters, GP letters)']
  };
  function checklist() {
    var el = document.getElementById('cl-tool'); if (!el) return;
    var out = el.querySelector('.tool-result'), form = el.querySelector('form');
    function v(n) { var i = form.querySelector('[name=' + n + ']:checked') || form.querySelector('select[name=' + n + ']'); return i ? i.value : ''; }
    function run() {
      var groups = [], app = v('app'), rel = v('rel');
      var g1 = CL.core.slice();
      g1 = g1.concat(rel === 'unmarried' ? CL.unmarried : rel === 'fiance' ? CL.fiance : CL.married);
      if (v('prev') === 'yes') g1 = g1.concat(CL.prevMarriage);
      groups.push(['Identity and relationship', g1]);
      var fin = CL.fin[v('fin')] || [];
      groups.push(['Financial requirement', fin]);
      groups.push(['English language', CL.eng[v('eng')] || []]);
      groups.push(['Accommodation', CL.acc[v('acc')] || []]);
      var other = [];
      if (app === 'outside' && v('tb') === 'yes') other = other.concat(CL.tb);
      if (app === 'inside') other = other.concat(CL.inside);
      if (app === 'extension') other = other.concat(CL.ext);
      if (v('kids') === 'yes') other = other.concat(CL.kids);
      if (other.length) groups.push(['Other documents', other]);
      var n = 0, h = '';
      groups.forEach(function (g) {
        if (!g[1].length) return;
        h += '<h3>' + g[0] + '</h3><ul class="cl-list">';
        g[1].forEach(function (item) { n++; h += '<li><label><input type="checkbox"> <span>' + esc(item) + '</span></label></li>'; });
        h += '</ul>';
      });
      out.innerHTML = '<p class="tool-summary"><strong>' + n + ' items</strong> for your situation. Tick them off as you gather them.</p>' + h;
      var labels = { app: { outside: 'applying from outside the UK', inside: 'switching inside the UK', extension: 'extension' }, fin: { catA: 'salaried job 6+ months', catB: 'salaried job under 6 months', catC: 'non-employment income', catD: 'cash savings', catE: 'pension', catF: 'self-employed or director', exempt: 'sponsor on qualifying benefits' } };
      var msg = 'Hi Lexent Law Chamber, I used your spouse visa checklist (' + (labels.app[app] || '') + ', ' + (labels.fin[v('fin')] || '') + '). Could you review my documents?';
      el.querySelector('.cl-wa').href = 'https://wa.me/447438306740?text=' + encodeURIComponent(msg);
      trackOnce('spouse_checklist');
    }
    form.addEventListener('change', run);
    el.querySelector('.cl-print').addEventListener('click', function () { window.print(); });
    run();
  }

  document.addEventListener('DOMContentLoaded', function () { ilr(); cit(); checklist(); });
})();
