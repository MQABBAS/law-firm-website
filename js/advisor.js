/* Lexent Law Chamber – route finder, timeline planner and free case assessment. Browser only. */
(function () {
  'use strict';
  var WA = 'https://wa.me/447438306740?text=';
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function track(n, p) { if (typeof gtag === 'function') gtag('event', n, p || {}); }
  function G(slug, t) { return { s: slug, t: t }; }

  /* ================= ROUTE FINDER ================= */
  var R = {
    start: { q: 'What do you want to do?', o: [['Join or bring my partner or family', 'fam'], ['Work in the UK', 'work'], ['Study in the UK', 'study'], ['Visit the UK', 'visit'], ['Stay permanently (settlement or ILR)', 'settle'], ['Become a British citizen', 'cit'], ['Get protection because I am not safe at home', 'prot'], ['Sort out a problem: a refusal, overstay, delay or detention', 'prob']] },
    fam: { q: 'Who do you want to join or bring?', o: [['My husband, wife or partner', 'fam_p'], ['My fiancé(e) so we can marry in the UK', 'X_fiance'], ['My child', 'X_child'], ['My parent or an elderly relative', 'X_adr'], ['A relative for a visit only', 'X_famvisit']] },
    fam_p: { q: 'What is the UK-based partner\u2019s status?', o: [['British citizen or has settled status (ILR or EUSS settled status)', 'fam_p2'], ['EU, EEA or Swiss citizen with EUSS status, and the relationship began before 2021', 'X_euss'], ['Skilled Worker or other work visa', 'X_swdep'], ['Student', 'X_studep'], ['Refugee or humanitarian protection', 'X_refpartner']] },
    fam_p2: { q: 'Where is the partner who needs the visa now?', o: [['Outside the UK', 'X_spouse'], ['Already in the UK on another visa', 'X_spouse_in']] },
    work: { q: 'Which describes you best?', o: [['I have a job offer from a UK employer with a sponsor licence', 'work2'], ['I recently finished a degree in the UK', 'X_grad'], ['I am aged 18 to 30 from a Youth Mobility Scheme country', 'X_yms'], ['I am a leader or potential leader in my field', 'X_gt'], ['I want to start or run a business', 'X_business']] },
    work2: { q: 'What kind of job is it?', o: [['Doctor, nurse or other health professional', 'X_hcw'], ['Care worker or senior care worker', 'X_care'], ['Another skilled job', 'X_sw']] },
    study: { q: 'What kind of course?', o: [['A course longer than 6 months at a licensed sponsor', 'X_student'], ['A short course of up to 6 months', 'X_shortstudy'], ['A child aged 4 to 17 at an independent school', 'X_childstudent'], ['I am already a student and want to extend or switch', 'X_studext']] },
    visit: { q: 'What is the main reason for your visit?', o: [['Tourism or visiting family and friends', 'X_visit'], ['Business meetings or a conference', 'X_bizvisit'], ['To get married or form a civil partnership', 'X_marvisit'], ['Private medical treatment', 'X_medvisit'], ['I am from a country that does not need a visa to visit', 'X_eta']] },
    settle: { q: 'Which route are you on now?', o: [['Skilled Worker', 'X_ilrsw'], ['Spouse or partner visa', 'X_ilrsp'], ['Refugee status or humanitarian protection', 'X_ilrref'], ['EU Settlement Scheme pre-settled status', 'X_euss_ss'], ['I have lived in the UK lawfully for about 10 years', 'X_longres'], ['Private life, or parent of a British child', 'X_privlife']] },
    cit: { q: 'Which applies to you?', o: [['I have ILR or settled status', 'X_nat'], ['I am married to a British citizen and have ILR', 'X_natspouse'], ['I want to register my child as British', 'X_regchild']] },
    prot: { q: 'Where are you in the process?', o: [['I am in the UK and want to claim asylum', 'X_asylum'], ['My asylum claim was refused', 'X_asyref'], ['I have been granted refugee status', 'X_refgrant'], ['I think I may be a victim of trafficking or modern slavery', 'X_nrm']] },
    prob: { q: 'What has happened?', o: [['My visa application was refused', 'prob_ref'], ['I have overstayed my visa', 'X_overstay'], ['The Home Office is taking a long time', 'X_delay'], ['I, or someone I know, is detained or facing removal', 'X_detain']] },
    prob_ref: { q: 'Which application was refused?', o: [['Spouse or partner visa', 'X_spref'], ['Visit visa', 'X_viref'], ['Another application', 'X_otherref']] }
  };
  var X = {
    fiance: ['Fiancé(e) or proposed civil partner visa', 'Lets your partner come to the UK to marry within six months, then switch to a spouse visa from inside the UK. Your UK partner must be British or settled, and you need to meet the financial, English and accommodation requirements.', [G('fiance-visa-uk-guide', 'Fiancé visa guide'), G('switching-fiance-visa-to-spouse-visa', 'Switching to a spouse visa')]],
    child: ['Child visa (joining a parent)', 'Children usually join a parent who is British or settled. Where only one parent is in the UK, the sole responsibility or serious and compelling reasons rules often decide the case.', [G('bringing-children-to-the-uk-child-visa', 'Bringing children to the UK'), G('sole-responsibility-child-visa-uk', 'Sole responsibility explained')]],
    adr: ['Adult dependent relative visa', 'This route is very restrictive: the relative must need long-term personal care that they cannot get, or that is not affordable, in their home country. Many families use visit visas instead. Take advice before applying.', [G('adult-dependent-relative-visa-uk', 'Adult dependent relative visa'), G('bringing-parents-from-pakistan-to-uk', 'Bringing parents from Pakistan')]],
    famvisit: ['Standard Visitor visa (family visit)', 'For visits of up to six months. The key is showing a genuine visit and strong reasons to return home. A sponsor letter from the family in the UK helps.', [G('family-visitor-visa-uk', 'Family visitor visa'), G('visitor-visa-sponsor-invitation-letter', 'Sponsor invitation letters')]],
    euss: ['EU Settlement Scheme family permit or joining family member', 'If the relationship began before 1 January 2021 and your EU partner has EUSS status, you may be able to join them under the EU Settlement Scheme. If not, the partner route under Appendix FM usually needs them to have settled status.', [G('euss-joining-family-member', 'Joining an EU family member'), G('euss-family-permit-guide', 'EUSS family permit')]],
    swdep: ['Skilled Worker dependant visa', 'Partners and children of Skilled Workers can usually apply as dependants. Care workers who applied after March 2024 generally cannot bring dependants.', [G('skilled-worker-dependants', 'Skilled Worker dependants'), G('can-dependants-work-in-the-uk', 'Can dependants work?')]],
    studep: ['Student dependant visa', 'Since January 2024, only students on postgraduate research courses, such as PhDs, and government-sponsored students can usually bring dependants.', [G('student-visa-dependants-rules', 'Student dependant rules')]],
    refpartner: ['Options for the partner of a refugee', 'Refugee family reunion has been paused since 4 September 2025. Partners of refugees may need to use the family route under Appendix FM instead, which has different requirements. Get advice on the current position.', [G('partner-of-refugee-uk-visa-options', 'Partner of a refugee: options'), G('refugee-family-reunion-uk', 'Refugee family reunion')]],
    spouse: ['Spouse or partner visa (from outside the UK)', 'A five-year route to settlement for partners of British or settled people. You need to meet the relationship, financial, English and accommodation requirements, with specified evidence.', [G('spouse-partner-visa-requirements-uk', 'Spouse visa requirements'), G('spouse-visa-financial-requirement-explained', 'The financial requirement')], 'spouse-visa-document-checklist.html', 'Build your spouse visa document checklist'],
    spouse_in: ['Switching to a spouse or partner visa inside the UK', 'Many people can switch to a partner visa from inside the UK, but not from every visa: visitors and some short-term visa holders usually have to apply from abroad, with limited exceptions.', [G('switching-to-spouse-visa-inside-uk', 'Switching to a spouse visa'), G('spouse-partner-visa-requirements-uk', 'Spouse visa requirements')], 'spouse-visa-document-checklist.html', 'Build your spouse visa document checklist'],
    grad: ['Graduate visa', 'Lets you stay and work after a UK degree. For applications made from 1 January 2027, it lasts 18 months, or three years after a PhD. You must apply in the UK before your Student visa expires.', [G('graduate-visa-uk-explained', 'Graduate visa guide'), G('how-to-apply-graduate-visa', 'How to apply')]],
    yms: ['Youth Mobility Scheme (India Young Professionals and others)', 'Lets young people from participating countries live and work in the UK for up to two years, or longer for some nationalities. Places for some countries are allocated by ballot.', [G('youth-mobility-scheme-visa', 'Youth Mobility Scheme')]],
    gt: ['Global Talent visa', 'For leaders or potential leaders in academia, research, arts and culture, or digital technology. Most applicants need an endorsement from an approved body first.', [G('global-talent-visa-uk', 'Global Talent visa')]],
    business: ['Innovator Founder and self-employment options', 'To run a new business, the Innovator Founder route needs an endorsement for an innovative, viable and scalable idea. There is no general self-employed visa, so other options depend on your situation.', [G('innovator-founder-visa', 'Innovator Founder visa'), G('self-employed-visa-options-uk', 'Self-employed options')]],
    hcw: ['Health and Care Worker visa', 'For eligible health professionals with a job offer from an approved NHS or health employer. It usually has lower fees and no immigration health surcharge.', [G('health-and-care-worker-visa-uk', 'Health and Care Worker visa'), G('nhs-doctors-nurses-visa-routes', 'NHS routes for doctors and nurses')]],
    care: ['Care work: overseas recruitment has closed', 'Overseas recruitment for care worker roles closed on 22 July 2025. People already in the UK may still be able to switch in limited circumstances. Be very careful of anyone selling care jobs or certificates of sponsorship.', [G('care-worker-visa-pakistan-warning', 'Care worker visa warning'), G('care-worker-exploitation-help-uk', 'Help for care workers')]],
    sw: ['Skilled Worker visa', 'Needs a job offer from a licensed sponsor at the required skill level (RQF 6 or above for new applicants since July 2025), a certificate of sponsorship, the salary requirement and English at B2 for first-time applicants.', [G('skilled-worker-visa-sponsorship-explained', 'Skilled Worker sponsorship'), G('skilled-worker-salary-requirements', 'Salary requirements')]],
    student: ['Student visa', 'Needs a CAS from a licensed sponsor, money for fees and living costs held for 28 days, and English at the required level. Some nationalities are currently affected by the visa brake.', [G('student-visa-requirements-uk', 'Student visa requirements'), G('how-to-apply-for-uk-student-visa', 'How to apply')]],
    shortstudy: ['Visiting to study, or the Short-term study visa', 'Courses of up to six months can usually be done as a visitor. The Short-term study visa is for English language courses of up to 11 months.', [G('short-term-study-visa', 'Short-term study visa')]],
    childstudent: ['Child Student visa', 'For children aged 4 to 17 studying at an independent school with a sponsor licence.', [G('child-student-visa-uk', 'Child Student visa')]],
    studext: ['Extending or switching from a Student visa', 'You may be able to extend for a new course, or switch to the Graduate or Skilled Worker routes. Timing and course progression rules matter.', [G('extending-student-visa-uk', 'Extending a Student visa'), G('switching-student-to-skilled-worker', 'Switching to Skilled Worker')]],
    visit: ['Standard Visitor visa', 'For tourism and family visits of up to six months. Show the purpose of the trip, your funds and your ties to home.', [G('standard-visitor-visa-guide', 'Standard Visitor visa'), G('visitor-visa-documents-checklist', 'Visitor documents checklist')]],
    bizvisit: ['Business visitor', 'Permitted business activities such as meetings and conferences are allowed as a visitor. Doing productive work for a UK company is not.', [G('business-visitor-uk', 'Business visitor guide')]],
    marvisit: ['Marriage visitor visa', 'For marrying in the UK and then leaving within six months. If you want to stay after the wedding, you need a fiancé(e) visa instead.', [G('marriage-visitor-visa-uk', 'Marriage visitor visa'), G('fiance-visa-uk-guide', 'Fiancé visa')]],
    medvisit: ['Visiting for private medical treatment', 'You need evidence of the treatment arranged and that you can pay for it.', [G('medical-treatment-visit-visa', 'Medical treatment visit')]],
    eta: ['Electronic Travel Authorisation (ETA)', 'Nationals who do not need a visa for short visits usually need an ETA before travelling.', [G('electronic-travel-authorisation-eta', 'ETA guide')]],
    ilrsw: ['Indefinite leave to remain from Skilled Worker: the new 10-year rule', 'For Skilled Worker and Health and Care Worker settlement applications made on or after 27 January 2027, the standard qualifying period is 10 years instead of 5. A 5-year period is kept for some workers, including higher earners, certain public service roles at RQF 6 or above, and some health, care and education workers whose permission came from applications made before 12 May 2025. Applications made before 27 January 2027 are decided under the earlier rules.', [G('ilr-skilled-worker-5-years', 'Skilled Worker ILR: 5 or 10 years?'), G('earned-settlement-proposals-uk', 'Earned settlement: what has changed')], 'ten-year-ilr-rule-checker.html', 'Check if the 10-year rule applies to you'],
    ilrsp: ['Indefinite leave to remain as a partner', 'After five years on the partner route you can usually apply for ILR, meeting the relationship, financial, English and Life in the UK test requirements.', [G('spouse-visa-to-ilr-after-5-years', 'Spouse visa to ILR'), G('life-in-the-uk-test-guide', 'Life in the UK test')], 'life-in-the-uk-practice-test.html', 'Try the Life in the UK practice test'],
    ilrref: ['Settlement for refugees', 'Refugee leave granted for claims made from 2 March 2026 is 30 months. Routes to settlement for refugees are changing, so check the rules that apply to your grant.', [G('refugee-ilr-settlement-after-5-years', 'Refugee settlement')]],
    euss_ss: ['Moving from pre-settled to settled status', 'Many people are now moved to settled status automatically, but you should check your status and your continuous residence.', [G('pre-settled-to-settled-status', 'Pre-settled to settled status')]],
    longres: ['Long residence (10 years lawful residence)', 'The government has confirmed that the long residence route will close, with no date set yet. If you are close to 10 years, get advice on timing now.', [G('long-residence-ilr-10-year-route', 'Long residence route')]],
    privlife: ['Private life and parent routes', 'These are usually 10-year routes to settlement, built from grants of 30 months.', [G('private-life-route-uk', 'Private life route'), G('parent-of-british-child-visa', 'Parent of a British child')]],
    nat: ['British citizenship by naturalisation', 'Usually five years in the UK, settled status for 12 months, limits on absences, the Life in the UK test, English at B1 and good character.', [G('how-to-apply-british-citizenship-naturalisation', 'How to apply for citizenship')], 'citizenship-eligibility-checker.html', 'Check your eligibility'],
    natspouse: ['Citizenship as the spouse of a British citizen', 'Three years in the UK, and you can apply as soon as you have settled status.', [G('citizenship-spouse-of-british-citizen', 'Citizenship for spouses')], 'citizenship-eligibility-checker.html', 'Check your eligibility'],
    regchild: ['Registering a child as a British citizen', 'Children born in the UK may be able to register when a parent becomes settled or British, or after living in the UK for their first 10 years.', [G('register-child-as-british-citizen', 'Registering a child'), G('citizenship-for-children-born-in-uk', 'Children born in the UK')]],
    asylum: ['Claiming asylum in the UK', 'You must claim in the UK, normally as soon as possible. We can explain the process and help you prepare. For appeals or complex cases, we refer you to an accredited adviser or solicitor.', [G('how-to-claim-asylum-in-the-uk', 'How to claim asylum'), G('asylum-screening-interview', 'The screening interview')]],
    asyref: ['After an asylum refusal', 'Time limits for appealing are short. We can explain your options and refer you quickly to an accredited adviser or solicitor for representation, and legal aid may be available.', [G('asylum-claim-refused-what-next', 'Asylum refused: next steps'), G('finding-legal-aid-for-asylum', 'Finding legal aid')]],
    refgrant: ['Next steps after refugee status', 'You will need to move on from asylum support, get your eVisa, and plan for the future, including travel documents and settlement.', [G('refugee-status-granted-what-next', 'Refugee status granted'), G('refugee-travel-document', 'Refugee travel document')]],
    nrm: ['Help for victims of trafficking and modern slavery', 'The National Referral Mechanism can give support and protection. If you are in danger, call 999.', [G('national-referral-mechanism-trafficking', 'The National Referral Mechanism'), G('modern-slavery-help-uk', 'Modern slavery help')]],
    overstay: ['If you have overstayed', 'Act quickly: applying within 14 days of your permission ending can matter for some routes, and overstaying can lead to re-entry bans.', [G('overstayed-visa-uk-what-to-do', 'Overstayed: what to do'), G('uk-re-entry-bans-overstaying', 'Re-entry bans')]],
    delay: ['Home Office delays', 'If you applied before your visa expired, section 3C leave usually keeps your rights while you wait.', [G('home-office-application-delays', 'Application delays'), G('section-3c-leave-explained', 'Section 3C leave')]],
    detain: ['Detention or removal: get help urgently', 'Contact us straight away. We can explain the position and urgently refer you to an accredited adviser or solicitor who can act, and legal aid is often available in detention.', [G('immigration-bail-detention-rights-uk', 'Bail and detention rights'), G('removal-directions-what-they-mean', 'Removal directions')]],
    spref: ['Spouse or partner visa refused', 'Partner refusals often carry a right of appeal on human rights grounds, with short time limits. We can review the refusal and refer you for appeal representation where needed.', [G('spouse-visa-refused-what-next', 'Spouse visa refused'), G('immigration-appeal-time-limits', 'Appeal time limits')]],
    viref: ['Visit visa refused', 'There is no appeal against a visit visa refusal, so a stronger fresh application is usually the answer. We can review the refusal reasons with you.', [G('visitor-visa-refusal-reasons', 'Why visit visas are refused'), G('visiting-uk-after-a-refusal', 'Visiting after a refusal')]],
    otherref: ['After a refusal', 'Your options may include administrative review, an appeal or a fresh application, depending on the decision.', [G('visa-refusal-reasons-common', 'Common refusal reasons'), G('appeal-vs-administrative-review-vs-reapply', 'Appeal, review or reapply?')]]
  };
  function finder() {
    var el = document.getElementById('finder'); if (!el) return;
    var path = [];
    function render(node) {
      if (node.indexOf('X_') === 0) return result(node.slice(2));
      var n = R[node];
      var h = '<div class="lt-top"><span>Step ' + (path.length + 1) + '</span>' + (path.length ? '<button type="button" class="lt-quit" data-back>Back</button>' : '<span></span>') + '</div><h3 class="lt-q">' + n.q + '</h3><div class="lt-opts">';
      n.o.forEach(function (o, i) { h += '<button type="button" class="lt-opt" data-i="' + i + '">' + esc(o[0]) + '</button>'; });
      el.innerHTML = h + '</div>';
      Array.prototype.forEach.call(el.querySelectorAll('.lt-opt'), function (b) {
        b.onclick = function () { var o = n.o[+b.getAttribute('data-i')]; path.push([node, o[0]]); render(o[1]); };
      });
      var back = el.querySelector('[data-back]'); if (back) back.onclick = function () { var p = path.pop(); render(p[0]); };
    }
    function result(key) {
      var r = X[key], answers = path.map(function (p) { return p[1]; });
      track('route_finder_result', { route: key });
      var msg = 'Hi Lexent Law Chamber, I used your visa route finder. My answers: ' + answers.join(' / ') + '. Suggested route: ' + r[0] + '. Could you advise me?';
      var h = '<span class="tool-badge ok">Your likely route</span><h3 class="lt-q" style="margin-top:14px">' + esc(r[0]) + '</h3><p>' + esc(r[1]) + '</p><h3 style="font-size:1rem">Read next</h3><ul>';
      r[2].forEach(function (g) { h += '<li><a href="guides/' + g.s + '.html">' + esc(g.t) + '</a></li>'; });
      h += '</ul>';
      if (r[3]) h += '<p><a class="btn btn-outline btn-sm" href="' + r[3] + '">' + esc(r[4]) + ' &rarr;</a></p>';
      h += '<div class="tool-next"><strong>Want us to confirm this for your situation?</strong> Send us your answers on WhatsApp and we will reply, in English, Urdu or Punjabi. Your first consultation is free.<div class="trip-actions"><a class="btn btn-whatsapp" target="_blank" rel="noopener" href="' + WA + encodeURIComponent(msg) + '">Send my answers on WhatsApp</a><button type="button" class="btn btn-outline btn-sm" data-restart>Start again</button></div></div>';
      h += '<p class="tool-small">Your answers: ' + answers.map(esc).join(' &rarr; ') + '</p>';
      el.innerHTML = h;
      el.querySelector('[data-restart]').onclick = function () { path = []; render('start'); };
    }
    render('start');
  }

  /* ================= TIMELINE PLANNER ================= */
  var DAY = 864e5;
  function dn(s) { if (!/^\d{4}-\d{2}-\d{2}$/.test(s || '')) return null; var p = s.split('-'); return Math.round(Date.UTC(+p[0], +p[1] - 1, +p[2]) / DAY); }
  function addY(n, k) { var d = new Date(n * DAY), y = d.getUTCFullYear() + k, m = d.getUTCMonth(), dd = d.getUTCDate(), last = new Date(Date.UTC(y, m + 1, 0)).getUTCDate(); return Math.round(Date.UTC(y, m, Math.min(dd, last)) / DAY); }
  function addM(n, k) { var d = new Date(n * DAY), t = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + k, 1)), last = new Date(Date.UTC(t.getUTCFullYear(), t.getUTCMonth() + 1, 0)).getUTCDate(); return Math.round(Date.UTC(t.getUTCFullYear(), t.getUTCMonth(), Math.min(d.getUTCDate(), last)) / DAY); }
  function fmt(n) { return new Date(n * DAY).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }); }
  function ics(n) { return new Date(n * DAY).toISOString().slice(0, 10).replace(/-/g, ''); }
  function todayN() { var d = new Date(); return Math.round(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / DAY); }
  function planner() {
    var el = document.getElementById('planner'); if (!el) return;
    var f = { route: el.querySelector('#pl-route'), start: el.querySelector('#pl-start'), exp: el.querySelector('#pl-exp'), spouse: el.querySelector('#pl-spouse') }, out = el.querySelector('.tool-result');
    var saved = {}; try { saved = JSON.parse(localStorage.getItem('lexent-plan') || '{}'); } catch (e) {}
    ['route', 'start', 'exp'].forEach(function (k) { if (saved[k]) f[k].value = saved[k]; }); f.spouse.checked = !!saved.spouse;
    var events = [];
    function ev(day, title, text, cls) { events.push({ d: day, t: title, x: text, c: cls || '' }); }
    function run() {
      try { localStorage.setItem('lexent-plan', JSON.stringify({ route: f.route.value, start: f.start.value, exp: f.exp.value, spouse: f.spouse.checked })); } catch (e) {}
      events = []; var r = f.route.value, s = dn(f.start.value), x = dn(f.exp.value), t = todayN();
      if (s === null && x === null) { out.innerHTML = '<p class="tool-hint">Enter your dates to build your timeline.</p>'; return; }
      if (x !== null) {
        ev(addM(x, -3), 'Start preparing your next application', 'Gather documents now. Applying before your visa expires protects your rights while you wait for a decision (section 3C leave).');
        ev(x, 'Your current visa expires', 'You must apply for further permission, switch or leave the UK by this date. Applying even one day late can cause serious problems.', 'bad');
        if (r === 'student') ev(x, 'Last day to apply for the Graduate visa', 'The Graduate visa must be applied for in the UK while your Student visa is still valid, after your university has reported that you completed the course.');
      }
      if (s !== null && r !== 'student' && r !== 'other') {
        var plans = r === 'sw' ? [[5, 'if the five-year period applies to you'], [10, 'under the ten-year period that applies from 27 January 2027 unless an exception applies']] : r === 'partner' ? [[5, '']] : r === 'longres' ? [[10, '']] : [[5, '']];
        plans.forEach(function (p) {
          var ilr = addY(s, p[0]), early = ilr - 28;
          ev(addM(early, -3), 'Book your Life in the UK test' + (p[1] ? ' (' + p[0] + '-year route)' : ''), 'You need a pass before you apply for settlement. Try our free practice test first.');
          ev(early, 'Earliest ILR application date' + (p[1] ? ' (' + p[0] + '-year route)' : ''), 'You can usually apply up to 28 days before completing the qualifying period' + (p[1] ? ', ' + p[1] : '') + '. Check your absences and the English requirement, which rises to B2 for settlement from March 2027.', 'ok');
          var citD = f.spouse.checked ? ilr : addY(ilr, 1);
          ev(citD, 'Earliest British citizenship application' + (p[1] ? ' (' + p[0] + '-year route)' : ''), (f.spouse.checked ? 'As the spouse of a British citizen you can apply once you have ILR, if you meet the three-year residence requirements.' : 'Usually 12 months after ILR, if you meet the five-year residence and absence limits.') + ' Assumes ILR is granted on the earliest date.');
        });
      }
      if (r === 'partner' && s !== null) ev(addM(s, 30), 'Partner visa extension due (about 2.5 years in)', 'Partner visas are usually granted for 33 months from outside the UK or 30 months inside. Apply before the expiry date on your eVisa.');
      events.sort(function (a, b) { return a.d - b.d; });
      var h = '<ol class="pl-line">';
      events.forEach(function (e) { h += '<li class="' + e.c + (e.d < t ? ' past' : '') + '"><span class="pl-date">' + fmt(e.d) + (e.d < t ? ' <small>(passed)</small>' : '') + '</span><strong>' + esc(e.t) + '</strong><p>' + esc(e.x) + '</p></li>'; });
      h += '</ol><div class="trip-actions tool-noprint"><button type="button" class="btn btn-outline btn-sm" data-ics>Add all dates to my calendar (.ics)</button><a class="btn btn-whatsapp btn-sm" target="_blank" rel="noopener" data-wa>Ask us to check my timeline</a></div>';
      out.innerHTML = h;
      var labels = { sw: 'Skilled Worker', partner: 'spouse/partner', student: 'Student', longres: 'long residence', other: 'other' };
      out.querySelector('[data-wa]').href = WA + encodeURIComponent('Hi Lexent Law Chamber, I used your timeline planner. Route: ' + labels[r] + (s !== null ? '. Qualifying period started ' + fmt(s) : '') + (x !== null ? '. Visa expires ' + fmt(x) : '') + '. Could you check my dates?');
      out.querySelector('[data-ics]').onclick = function () {
        var lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Lexent Law Chamber//Immigration timeline//EN'];
        events.forEach(function (e, i) { lines.push('BEGIN:VEVENT', 'UID:lexent-' + i + '-' + e.d + '@lexentlawchamber.com', 'DTSTAMP:' + ics(t) + 'T000000Z', 'DTSTART;VALUE=DATE:' + ics(e.d), 'SUMMARY:' + e.t.replace(/[,;]/g, ' '), 'DESCRIPTION:' + e.x.replace(/[,;]/g, ' ') + ' (Lexent Law Chamber timeline - check current rules)', 'END:VEVENT'); });
        lines.push('END:VCALENDAR');
        var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([lines.join('\r\n')], { type: 'text/calendar' })); a.download = 'immigration-timeline.ics'; document.body.appendChild(a); a.click(); a.remove();
        track('timeline_ics');
      };
      track('timeline_planner');
    }
    [f.route, f.start, f.exp, f.spouse].forEach(function (i) { i.addEventListener('change', run); i.addEventListener('input', run); });
    run();
  }

  /* ================= FREE CASE ASSESSMENT ================= */
  function assess() {
    var form = document.getElementById('assess'); if (!form) return;
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var v = function (n) { var i = form.elements[n]; return i ? String(i.value || '').trim() : ''; };
      if (!v('topic') || !v('details')) { form.querySelector('.tool-errors').style.display = 'block'; return; }
      var lines = ['Hi Lexent Law Chamber, I would like a free case assessment.'];
      if (v('name')) lines.push('Name: ' + v('name'));
      lines.push('Topic: ' + v('topic'));
      lines.push('Where I am now: ' + v('where'));
      if (v('nationality')) lines.push('Nationality: ' + v('nationality'));
      if (v('visa')) lines.push('Current visa or status: ' + v('visa'));
      if (v('expiry')) lines.push('Visa expiry: ' + v('expiry'));
      lines.push('Previous refusals: ' + v('refusals'));
      if (v('deadline')) lines.push('Deadline or urgent date: ' + v('deadline'));
      lines.push('Preferred language: ' + v('lang'));
      lines.push('My situation: ' + v('details'));
      track('case_assessment_submit', { topic: v('topic') });
      window.open(WA + encodeURIComponent(lines.join('\n')), '_blank', 'noopener');
    });
  }
  /* ================= 10-YEAR RULE CHECKER ================= */
  function tenyear() {
    var form = document.getElementById('tenyear'); if (!form) return;
    var out = form.querySelector('.tool-result'), cd = document.getElementById('ty-countdown');
    var left = dn('2027-01-27') - todayN();
    if (cd) cd.innerHTML = left > 0 ? '<strong>' + left + ' day' + (left === 1 ? '' : 's') + '</strong> until the 10-year rule starts on 27 January 2027' : 'The 10-year rule has applied since 27 January 2027';
    function val(n) { var c = form.querySelector('input[name="' + n + '"]:checked'); return c ? c.value : ''; }
    function show(n, on) { var el = form.querySelector('[data-q="' + n + '"]'); if (el) el.style.display = on ? '' : 'none'; }
    function run() {
      var route = val('route'), when = val('when'), ex = ['pay', 'pub', 'care'].map(val);
      var after = left <= 0 || when === 'after';
      show('when', route === 'sw' && left > 0); show('pay', route === 'sw' && after); show('pub', route === 'sw' && after); show('care', route === 'sw' && after);
      var badge, title, text, msg;
      if (!route) { out.innerHTML = '<p class="tool-hint">Answer the questions to see which settlement period is likely to apply to you.</p>'; return; }
      if (route === 'other') { badge = 'ok'; title = 'The 10-year rule does not apply to your route yet'; text = 'The rules laid in December 2026 (HC 791) change settlement for the Skilled Worker route, including Health and Care Worker visas. Other routes, such as the partner route, Global Talent and refugee routes, are not changed by them, but the Government plans wider earned settlement changes, so check the rules before you apply.'; }
      else if (route === 'dep') { badge = 'warn'; title = 'Your timing usually follows the worker\u2019s route'; text = 'Partners and children of Skilled Workers normally settle alongside or after the main worker, so whether the worker needs 5 or 10 years usually decides your timing too. Answer the questions for the worker, and check the rules for dependants before you apply.'; }
      else if (!after && when === 'before') { badge = 'ok'; title = 'Apply before 27 January 2027 to use the earlier rules'; text = 'Applications made before 27 January 2027 are decided under the earlier rules, where the qualifying period is normally 5 years. If you already meet every requirement, including absences, English and the Life in the UK test, there is a strong case for applying before the deadline. Do not rush an application that is not ready: a refusal can cost more than waiting.'; }
      else if (!after) { out.innerHTML = '<p class="tool-hint">Tell us when you expect to apply.</p>'; return; }
      else if (ex.indexOf('yes') > -1) { badge = 'ok'; title = 'You may keep the 5-year route'; text = 'Your answers suggest you may fall within an exception to the 10-year rule. Each exception has detailed conditions, such as how your salary is calculated, which occupation codes count and when your earlier applications were made, so have your position checked before you apply.'; }
      else if (ex.indexOf('') > -1) { out.innerHTML = '<p class="tool-hint">Answer the remaining questions to see your result.</p>'; return; }
      else if (ex.indexOf('unsure') > -1) { badge = 'warn'; title = 'An exception might apply: get it checked'; text = 'You are not sure whether an exception applies. This is worth checking properly, because it can be the difference between settling after 5 years or 10. Send us your details and we will look at your salary, occupation code and visa history with you.'; }
      else { badge = 'bad'; title = 'The 10-year qualifying period is likely to apply'; text = 'For Skilled Worker settlement applications made on or after 27 January 2027, the standard qualifying period is 10 years, and your answers do not suggest an exception. Check whether a pay rise, a change of role or another route, such as a partner visa, could give you an earlier path, and keep your visa extensions up to date in the meantime.'; }
      var labels = { sw: 'Skilled Worker or Health and Care Worker', dep: 'dependant of a Skilled Worker', other: 'another route' };
      msg = 'Hi Lexent Law Chamber, I used your 10-year ILR rule checker. Route: ' + labels[route] + (route === 'sw' ? '. Applying: ' + (when === 'before' ? 'before 27 January 2027' : 'on or after 27 January 2027') + (after ? '. Higher earner: ' + ex[0] + '. Public service RQF 6+ role: ' + ex[1] + '. Health, care or education worker from before 12 May 2025: ' + ex[2] : '') : '') + '. Result: ' + title + '. Could you check my case?';
      out.innerHTML = '<span class="tool-badge ' + badge + '">Your likely position</span><h3 class="lt-q" style="margin-top:12px">' + esc(title) + '</h3><p>' + esc(text) + '</p><div class="trip-actions"><a class="btn btn-whatsapp" target="_blank" rel="noopener" href="' + WA + encodeURIComponent(msg) + '">Ask us to check my settlement date</a><a class="btn btn-outline btn-sm" href="immigration-timeline-planner.html">See my 5 and 10-year dates</a></div>';
      track('ten_year_checker', { result: badge });
    }
    form.addEventListener('change', run); run();
  }
  document.addEventListener('DOMContentLoaded', function () { finder(); planner(); assess(); tenyear(); });
})();
