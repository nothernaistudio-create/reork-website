/* REORK AI "Build your system" planner. Runs only in the visitor's browser: nothing is sent anywhere. */
(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };
  function money(n) { return '$' + n.toLocaleString('en-CA', { minimumFractionDigits: 2, maximumFractionDigits: 2 }); }
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }

  // ok: the program offers a way for other software to connect (an API). false: "we'd check this first".
  var Q = [
    { id: 'email', cat: 'Email', ask: 'What do you use for email?', opts: [
      ['Gmail', true], ['Outlook / Microsoft 365', true], ['Yahoo or other', false], ['No business email', null]] },
    { id: 'phone', cat: 'Phone', ask: 'How do customers call or text you?', opts: [
      ['My cell phone', false], ['RingCentral', true], ['Twilio', true], ['Other phone system', false]] },
    { id: 'web', cat: 'Website', ask: 'Do customers reach you from a website?', opts: [
      ['WordPress', true], ['Wix', true], ['Shopify', true], ['Google Forms', true], ['No website form', null]] },
    { id: 'list', cat: 'Customer list', ask: 'Where do you keep your customers?', opts: [
      ['Google Sheets', true], ['Excel', true], ['HubSpot', true], ['Pipedrive', true], ['Salesforce', true], ['In my head / paper', null]] },
    { id: 'book', cat: 'Booking', ask: 'How do you book jobs or appointments?', opts: [
      ['Google Calendar', true], ['Calendly', true], ['Jobber', true], ['Square Appointments', true], ['Phone and paper', null]] },
    { id: 'acct', cat: 'Accounting', ask: 'What do you use for invoices and accounting?', opts: [
      ['QuickBooks Online', true], ['Xero', true], ['FreshBooks', true], ['Wave', false], ['Sage', false], ['Excel or paper', null]] },
    { id: 'pay', cat: 'Payments', ask: 'How do customers pay you?', opts: [
      ['Stripe', true], ['Square', true], ['PayPal', true], ['e-Transfer', false], ['Cash or cheque', null]] },
    { id: 'files', cat: 'Files', ask: 'Where do your files and photos live?', opts: [
      ['Google Drive', true], ['Dropbox', true], ['OneDrive', true], ['On my computer / paper', null]] },
    { id: 'onwrite', multi: true, ask: 'When a new customer writes or calls, what should happen?', opts: [
      ['Reply to them right away'], ['Save them in my list'], ['Text me'], ['Offer them a booking time']] },
    { id: 'ondone', multi: true, ask: 'When a job is done, what should happen?', opts: [
      ['Make the invoice'], ['Wait for my yes before it goes'], ['Chase late payments'], ['Ask for a review']] },
    { id: 'morning', multi: true, ask: 'Anything every morning?', opts: [
      ["One page with yesterday's numbers"], ['A list of who still owes me'], ['Save new files in the right folder']] }
  ];
  var A = {}; var step = 0;

  function prog(id) { var a = A[id]; return a && a.ok !== null ? a : null; }
  function has(id, word) { var a = A[id]; return !!(a && a.list && a.list.some(function (x) { return x.indexOf(word) === 0; })); }

  /* ---------- questions ---------- */
  function renderQ() {
    var box = $('q'); box.innerHTML = '';
    if (step >= Q.length) { finish(); return; }
    var q = Q[step];
    var bar = el('div', 'qbar'); var fill = el('i'); fill.style.width = (step / Q.length * 100) + '%'; bar.appendChild(fill); box.appendChild(bar);
    box.appendChild(el('p', 'qn', 'Question ' + (step + 1) + ' of ' + Q.length));
    box.appendChild(el('h2', 'qask', q.ask));
    var opts = el('div', 'qopts');
    var picked = A[q.id] && A[q.id].list ? A[q.id].list.slice() : [];
    q.opts.forEach(function (o) {
      var b = el('button', 'qbtn', o[0]); b.type = 'button';
      if (q.multi) {
        b.setAttribute('aria-pressed', picked.indexOf(o[0]) > -1);
        b.addEventListener('click', function () {
          var i = picked.indexOf(o[0]); if (i > -1) picked.splice(i, 1); else picked.push(o[0]);
          b.setAttribute('aria-pressed', i < 0); A[q.id] = { list: picked.slice() }; draw();
        });
      } else {
        if (A[q.id] && A[q.id].name === o[0]) b.setAttribute('aria-pressed', 'true');
        b.addEventListener('click', function () { A[q.id] = { name: o[0], ok: o[1], cat: q.cat }; draw(); step++; renderQ(); });
      }
      opts.appendChild(b);
    });
    box.appendChild(opts);
    var nav = el('div', 'qnav');
    if (step > 0) { var back = el('button', 'qlink', '← Back'); back.type = 'button'; back.addEventListener('click', function () { step--; renderQ(); }); nav.appendChild(back); }
    if (q.multi) { var nx = el('button', 'btn', step === Q.length - 1 ? 'See my plan and price' : 'Next'); nx.type = 'button'; nx.addEventListener('click', function () { A[q.id] = { list: picked.slice() }; step++; renderQ(); draw(); }); nav.appendChild(nx); }
    else { var sk = el('button', 'qlink', 'Skip'); sk.type = 'button'; sk.addEventListener('click', function () { step++; renderQ(); }); nav.appendChild(sk); }
    box.appendChild(nav);
  }

  /* ---------- the drawing ---------- */
  function nodes() {
    var n = [{ k: 'cust', cat: 'Made-up customer', name: 'Sam, Maple Street Dental', fixed: true }];
    function add(id, pass) { var p = prog(id); if (p) n.push({ k: id, cat: p.cat, name: p.name, ok: p.ok, pass: pass }); }
    add('web', 'fills in your form');
    add('phone', 'calls or texts');
    add('email', 'writes to you');
    var w = A.onwrite && A.onwrite.list || [];
    if (w.length) n.push({ k: 'auto1', cat: 'Our system', name: 'Handles new customers', auto: true, pass: w.join(' · ').toLowerCase() });
    add('list', 'customer saved');
    add('book', 'job booked');
    n.push({ k: 'job', cat: 'Job done', name: 'You finish the work', fixed: true, pass: 'job details, entered once' });
    var d = A.ondone && A.ondone.list || [];
    if (d.length) n.push({ k: 'auto2', cat: 'Our system', name: 'Handles the paperwork', auto: true, pass: d.join(' · ').toLowerCase() });
    if (has('ondone', 'Wait')) n.push({ k: 'you', cat: 'You', name: 'Tap yes', fixed: true, pass: 'nothing goes out before this' });
    add('acct', 'invoice made');
    add('pay', 'payment comes in');
    add('files', 'copies filed');
    var m = A.morning && A.morning.list || [];
    if (m.length) n.push({ k: 'morning', cat: 'Every morning', name: 'Your morning page', auto: true, pass: m.join(' · ').toLowerCase() });
    return n;
  }
  function draw() {
    var map = $('map'); map.innerHTML = '';
    var list = nodes(); var progs = programs();
    list.forEach(function (n, i) {
      if (i > 0) {
        var c = el('div', 'link'); c.appendChild(el('span', '', n.pass || '')); map.appendChild(c);
      }
      var b = el('div', 'node' + (n.auto ? ' auto' : '') + (n.fixed ? ' fixed' : '') + (n.ok === false ? ' check' : ''));
      b.dataset.k = n.k;
      b.appendChild(el('small', '', n.cat));
      b.appendChild(el('b', '', n.name));
      if (n.ok === false) b.appendChild(el('em', '', "we'd check this first"));
      map.appendChild(b);
    });
    var na = accounts(); $('count').textContent = na + (na === 1 ? ' account' : ' accounts') + ' · ' + steps() + (steps() === 1 ? ' step' : ' steps');
    $('play').disabled = list.length < 3;
  }
  function programs() { return Q.filter(function (q) { return !q.multi && prog(q.id); }).map(function (q) { return A[q.id]; }); }
  // Programs that share one account count once (all Google tools are one sign-in, and so on).
  function family(n) { return /^(Gmail|Google)/.test(n) ? 'Google' : /Outlook|Excel|OneDrive/.test(n) ? 'Microsoft' : /^Square/.test(n) ? 'Square' : n; }
  function accounts() { var seen = {}; programs().forEach(function (p) { seen[family(p.name)] = 1; }); return Object.keys(seen).length; }
  function steps() { return ['onwrite', 'ondone', 'morning'].reduce(function (s, k) { return s + (A[k] && A[k].list ? A[k].list.length : 0); }, 0); }

  /* ---------- run it ---------- */
  var timer = null;
  function script() {
    var s = []; function p(id) { return prog(id) ? A[id].name : null; }
    var first = p('web') ? ['web', 'Sam fills in the form on your ' + p('web') + ' site: "Can you redo our waiting room floor?"'] :
      p('email') ? ['email', 'Sam emails you in ' + p('email') + ': "Can you redo our waiting room floor?"'] :
      p('phone') ? ['phone', 'Sam calls your ' + p('phone') + ' and leaves a message.'] : ['cust', 'Sam asks about a new floor.'];
    s.push(['cust', 'A made-up customer, Sam from Maple Street Dental, needs a job done.']);
    s.push(first);
    if (has('onwrite', 'Reply')) s.push(['auto1', 'Sam gets a reply within a minute: "Thanks Sam, we got your message."']);
    if (has('onwrite', 'Save')) s.push([prog('list') ? 'list' : 'auto1', 'Sam is saved' + (p('list') ? ' in ' + p('list') : '') + ' with the phone number and the request.']);
    if (has('onwrite', 'Text')) s.push(['auto1', 'Your phone buzzes: "New customer: Sam, waiting room floor."']);
    if (has('onwrite', 'Offer')) s.push([prog('book') ? 'book' : 'auto1', 'Sam picks Tuesday 9 AM' + (p('book') ? ' in ' + p('book') : '') + '.']);
    s.push(['job', 'Tuesday: the job is done. You enter it once: 120 tiles, 6 hours, materials.']);
    if (has('ondone', 'Make')) s.push([prog('acct') ? 'acct' : 'auto2', 'Invoice made' + (p('acct') ? ' in ' + p('acct') : '') + ': $1,422.40 with 13% HST.']);
    if (has('ondone', 'Wait')) s.push(['you', 'It waits. You check the amount and tap yes. Only then does it go to Sam.']);
    if (has('ondone', 'Chase')) s.push([prog('pay') ? 'pay' : 'auto2', '3 days late, no payment' + (p('pay') ? ' in ' + p('pay') : '') + '. A polite reminder is written for you.']);
    if (has('ondone', 'Ask')) s.push(['auto2', 'Paid. Sam gets a thank-you and a link to leave a review.']);
    if (prog('files')) s.push(['files', 'The invoice PDF and job photos are filed in ' + p('files') + ' under Maple Street Dental.']);
    if (A.morning && A.morning.list && A.morning.list.length) s.push(['morning', '5 AM next day: your morning page lists the new customer, the job and who still owes you.']);
    s.push(['', 'Done. Nobody copied anything by hand.']);
    return s;
  }
  function play() {
    stop(); var log = $('log'); log.innerHTML = ''; var s = script(); var i = 0;
    $('play').textContent = '■ Stop';
    function tick() {
      document.querySelectorAll('.node.on').forEach(function (n) { n.classList.remove('on'); });
      if (i >= s.length) { stop(); return; }
      var k = s[i][0]; var n = k && document.querySelector('.node[data-k="' + k + '"]');
      if (n) { n.classList.add('on'); if (window.innerWidth > 960) n.scrollIntoView({ block: 'nearest', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); }
      var li = el('li', '', s[i][1]); log.appendChild(li); log.scrollTop = log.scrollHeight;
      i++; timer = setTimeout(tick, 1700);
    }
    tick();
  }
  function stop() { clearTimeout(timer); timer = null; $('play').textContent = '▶ Run it'; }

  /* ---------- result ---------- */
  var FEES = [
    { k: 'google', name: 'Google account with Apps Script', start: 'Free', later: 'Free. A gmail.com account can send 100 emails a day from a script.', src: 'https://developers.google.com/apps-script/guides/services/quotas' },
    { k: 'twilio', name: 'Twilio (texts and a business number)', start: 'Pay as you go', later: 'Canadian number US$1.15 a month, about US$0.0083 a text plus carrier fees.', src: 'https://www.twilio.com/en-us/sms/pricing/ca' },
    { k: 'render', name: 'Render (small server for instant replies)', start: 'Free', later: 'US$7 a month to keep it always on.', src: 'https://render.com/pricing' },
    { k: 'zapier', name: 'Zapier (only if a program needs it)', start: 'Free, 100 tasks a month', later: 'From US$19.99 a month, billed yearly.', src: 'https://zapier.com/pricing' }
  ];
  function tier(p, s) {
    if (p <= 2 && s <= 1) return { name: 'One step', price: 'US$95', days: '5 days' };
    if (p <= 3 && s <= 4) return { name: 'Working system', price: 'US$295', days: '10 days' };
    if (p <= 5 && s <= 10) return { name: 'Bigger system', price: 'US$695', days: '21 days' };
    return { name: 'Larger system', price: 'Quoted after a look', days: 'Set together' };
  }
  function finish() {
    var box = $('q'); box.innerHTML = '';
    box.appendChild(el('p', 'qn', 'Your plan is ready'));
    box.appendChild(el('h2', 'qask', 'Press Run it to watch a made-up job go through your system.'));
    var nav = el('div', 'qnav');
    var go = el('a', 'btn', 'See my price'); go.href = '#result'; nav.appendChild(go);
    var re = el('button', 'qlink', 'Start over'); re.type = 'button'; re.addEventListener('click', function () { A = {}; step = 0; draw(); renderQ(); $('result').hidden = true; }); nav.appendChild(re);
    box.appendChild(nav);
    result();
  }
  function result() {
    var progs = programs(), s = steps(), na = accounts(), t = tier(na, s);
    $('result').hidden = false;
    $('tname').textContent = t.name; $('tprice').textContent = t.price; $('tdays').textContent = t.days;
    $('tsize').textContent = na + (na === 1 ? ' account' : ' accounts') + ' to connect, ' + s + (s === 1 ? ' step' : ' steps');
    var cl = $('conn'); cl.innerHTML = '';
    if (!progs.length) cl.appendChild(el('li', '', 'No programs picked yet.'));
    progs.forEach(function (p) { var li = el('li', p.ok ? 'yes' : 'chk'); li.appendChild(el('b', '', p.name)); li.appendChild(el('span', '', p.ok ? ' can be connected' : " we'd check this first")); cl.appendChild(li); });
    var need = ['google'];
    if (prog('phone') || has('onwrite', 'Text')) need.push('twilio');
    if (has('onwrite', 'Reply') || prog('web')) need.push('render');
    if (progs.some(function (p) { return !p.ok; })) need.push('zapier');
    var tb = $('fees'); tb.innerHTML = '';
    FEES.filter(function (f) { return need.indexOf(f.k) > -1; }).forEach(function (f) {
      var tr = el('tr'); var a = el('a', '', f.name); a.href = f.src; a.rel = 'noopener'; a.target = '_blank';
      var td = el('td'); td.appendChild(a); tr.appendChild(td); tr.appendChild(el('td', '', f.start)); tr.appendChild(el('td', '', f.later)); tb.appendChild(tr);
    });
  }
  function planText() {
    var lines = ['My system plan from reorkai.com', ''];
    Q.forEach(function (q) { var a = A[q.id]; if (!a) return; lines.push(q.ask + ' ' + (a.list ? (a.list.join(', ') || '-') : a.name)); });
    var t = tier(accounts(), steps());
    lines.push('', 'Estimate: ' + t.name + ', ' + t.price + ', ' + t.days);
    var extra = ($('pnote') && $('pnote').value.trim()) || '';
    if (extra) lines.push('', 'More about my business:', extra);
    return lines.join('\n');
  }

  /* ---------- try your own lines ---------- */
  function tryOwn() {
    var raw = $('own').value; var out = $('ownout'); out.innerHTML = '';
    var rows = raw.split(/\n/).map(function (r) { return r.trim(); }).filter(Boolean);
    if (!rows.length) { out.appendChild(el('p', 'mute', 'Paste or type a few lines first.')); return; }
    var priced = rows.map(function (r) { var m = r.match(/^(.*?)(\d+(?:\.\d+)?)\s*(?:x|×|at|@)\s*\$?(\d+(?:\.\d+)?)/i); return m ? { what: (m[1] || '').replace(/[,:\-]\s*$/, '').trim() || 'Item', qty: +m[2], each: +m[3] } : null; });
    var nPriced = priced.filter(Boolean).length;
    if (nPriced && nPriced >= rows.length / 2) {
      var tbl = el('table', 'mini'); var sub = 0;
      var h = el('tr'); ['Line', 'Qty', 'Each', 'Total'].forEach(function (x) { h.appendChild(el('th', '', x)); }); tbl.appendChild(h);
      priced.forEach(function (p, i) {
        var tr = el('tr');
        if (!p) { tr.appendChild(el('td', '', rows[i])); var td = el('td', 'chk', 'needs a number'); td.colSpan = 3; tr.appendChild(td); }
        else { var tot = p.qty * p.each; sub += tot; [p.what, p.qty, money(p.each), money(tot)].forEach(function (x) { tr.appendChild(el('td', '', String(x))); }); }
        tbl.appendChild(tr);
      });
      var hst = sub * 0.13;
      [['Subtotal', sub], ['HST 13%', hst], ['Total', sub + hst]].forEach(function (r) { var tr = el('tr', 'sum'); var a = el('td', '', r[0]); a.colSpan = 3; tr.appendChild(a); tr.appendChild(el('td', '', money(r[1]))); tbl.appendChild(tr); });
      out.appendChild(el('p', 'mute', 'Read as a job: here is a draft invoice. Ontario HST shown as an example.'));
      out.appendChild(tbl);
    } else {
      var seen = {}, clean = [], dup = 0;
      rows.forEach(function (r) {
        var c = r.replace(/\s+/g, ' ').replace(/\s*,\s*/g, ', ');
        var key = c.toLowerCase().replace(/[^a-z0-9@.]/g, '');
        if (seen[key]) { dup++; return; } seen[key] = 1;
        clean.push(c.split(', ').map(function (w) { return /@/.test(w) ? w.toLowerCase() : w.toLowerCase().replace(/\b([a-z])/g, function (x) { return x.toUpperCase(); }); }).join(', '));
      });
      clean.sort(function (a, b) { return a.localeCompare(b); });
      out.appendChild(el('p', 'mute', 'Read as a list: ' + rows.length + ' lines in, ' + clean.length + ' clean lines out, ' + dup + (dup === 1 ? ' double' : ' doubles') + ' removed, sorted A to Z.'));
      var ol = el('ol', 'cleanlist'); clean.forEach(function (c) { ol.appendChild(el('li', '', c)); }); out.appendChild(ol);
    }
    var cp = el('button', 'qlink', 'Copy result'); cp.type = 'button';
    cp.addEventListener('click', function () { var t = out.innerText.replace(/Copy result\s*$/, ''); if (navigator.clipboard) navigator.clipboard.writeText(t).then(function () { cp.textContent = 'Copied'; }, function () { cp.textContent = 'Select and copy it by hand'; }); });
    out.appendChild(cp);
  }

  document.addEventListener('DOMContentLoaded', function () {
    if (!$('q')) return;
    renderQ(); draw();
    $('play').addEventListener('click', function () { if (timer) stop(); else play(); });
    $('send').addEventListener('click', function () {
      location.href = 'mailto:info@reorkai.com?subject=' + encodeURIComponent('My system plan') + '&body=' + encodeURIComponent(planText());
      $('sendmsg').textContent = 'Your email app should open with the plan filled in. If not, use Copy plan and email info@reorkai.com.';
    });
    $('copy').addEventListener('click', function () { var b = $('copy'); if (navigator.clipboard) navigator.clipboard.writeText(planText()).then(function () { b.textContent = 'Copied'; }, function () { b.textContent = 'Copy failed'; }); });
    $('print').addEventListener('click', function () { window.print(); });
    $('owngo').addEventListener('click', tryOwn);
    document.querySelectorAll('[data-sample]').forEach(function (b) { b.addEventListener('click', function () { $('own').value = b.dataset.sample.replace(/\|/g, '\n'); tryOwn(); }); });
  });
})();
