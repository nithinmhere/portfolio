/* Eventzy — Help & support: searchable answers, and a form for anything they don't cover.
   Questions are listed in this browser only: the subject and topic are kept, the details aren't.
   TODO(backend): POST /support/requests, rate-limited, and show the real replies here. */
(() => {
  'use strict';
  const E = window.Eventzy;
  if (!E || !E.ready) return; // not signed in: common.js is redirecting

  const $ = id => document.getElementById(id);
  const esc = E.esc;
  const { FEE, DAYS } = E.payouts;
  const TOPICS = [['events', 'Events'], ['bookings', 'Bookings'], ['door', 'Check-in'], ['money', 'Payouts'], ['account', 'Account']];
  const NAME = { ...Object.fromEntries(TOPICS), other: 'Something else' };

  // Keep these in step with what the pages do. words = extra search terms that aren't in the text.
  const FAQ = [
    { id: 'publish', t: 'events', q: 'What do I need to publish an event?', a: 'A name, category, date, start time, place and at least one ticket type. The checklist beside the form shows what’s missing.', go: ['create-event', 'Create an event'], words: 'new make start' },
    { id: 'draft', t: 'events', q: 'Can I save an event and finish it later?', a: 'You can save a draft as soon as the event has a name. Drafts are listed in My events, and nobody can book them.', go: ['events', 'Open My events'], words: 'unfinished' },
    { id: 'free', t: 'events', q: 'Can I run a free event?', a: 'Yes. Set the ticket price to 0. People book with a name and email and skip the payment step.', go: ['create-event', 'Create an event'], words: 'cost no charge' },
    { id: 'find', t: 'bookings', q: 'How do I find someone’s booking?', a: 'Search Bookings by name, email or booking ID. Open Details to see their tickets and what they paid.', go: ['bookings', 'Search bookings'], words: 'buyer order lookup customer' },
    { id: 'cancelled', t: 'bookings', q: 'What happens when a booking is cancelled?', a: 'The buyer is refunded and the seats go back on sale. The booking stays in your list marked Cancelled, and its code stops working at the door.', go: ['bookings', 'See bookings'], words: 'refund money back' },
    { id: 'export', t: 'bookings', q: 'Can I download my bookings or guest list?', a: 'Use Export CSV on Bookings or Attendees. The file follows your filters. It has names and emails, so share it with care.', go: ['attendees', 'Open Attendees'], words: 'excel spreadsheet csv file' },
    { id: 'checkin', t: 'door', q: 'How do I check people in?', a: 'On the day, open Attendees and enter the code on their ticket. You can also find their name in the list and choose Check in.', go: ['attendees', 'Open the check-in desk'], words: 'scan door entry arrive' },
    { id: 'party', t: 'door', q: 'How do I check in a whole group?', a: 'Enter the booking ID without the last number, like EVZ-7K2MPQ. Everyone on that booking is checked in together.', go: ['attendees', 'Open the check-in desk'], words: 'party family friends together' },
    { id: 'undo', t: 'door', q: 'I checked in the wrong person. Can I undo it?', a: 'Yes. Choose Undo next to their name, any time that day.', go: ['attendees', 'Open Attendees'], words: 'mistake reverse' },
    { id: 'when', t: 'money', q: 'When do I get paid?', a: `${DAYS} days after each event ends. Payouts shows the date and amount for every event.`, go: ['payouts', 'See your payouts'], words: 'money bank transfer payout' },
    { id: 'fee', t: 'money', q: 'How is my payout worked out?', a: `Ticket sales, less the platform fee. This demo uses a sample fee of ${+(FEE * 100).toFixed(2)}%. Open Details on any payout for the full sum.`, go: ['payouts', 'See your payouts'], words: 'commission charge deduction' },
    { id: 'bank', t: 'money', q: 'How do I change my bank account?', a: 'Choose Change account on Payouts. Payouts that haven’t been sent yet go to the new account.', go: ['payouts', 'Change account'], words: 'ifsc details' },
    { id: 'theme', t: 'account', q: 'How do I switch between dark and light?', a: 'Use the moon or sun button in the top bar, or Appearance in Settings.', go: ['settings', 'Open Settings'], words: 'theme mode colour color' },
    { id: 'data', t: 'account', q: 'How do I delete my data?', a: 'In Settings, under Your data. You can download a copy first.', go: ['settings', 'Open Settings'], words: 'privacy gdpr remove erase account' }
  ];

  // ---------- Search ----------
  const state = { q: '', t: 'all', open: location.hash.slice(1) };
  $('searchIc').outerHTML = E.icon('search');
  const SKIP = new Set('a an and are can do does for get how i in is it me my of on or the to what when with'.split(' '));
  const terms = s => s.toLowerCase().split(/[^a-z0-9]+/).filter(w => w.length > 1 && !SKIP.has(w));
  const textOf = f => `${f.q} ${f.a} ${f.words} ${NAME[f.t]}`.toLowerCase();
  const hits = s => { const w = terms(s); return FAQ.filter(f => w.every(x => textOf(f).includes(x))); };
  // Highlight the search words. Works on the escaped text, and the words are letters and numbers only.
  function mark(s) {
    const w = terms(state.q);
    return w.length ? s.split(new RegExp(`(${w.join('|')})`, 'gi')).map((p, i) => (i % 2 ? `<mark>${esc(p)}</mark>` : esc(p))).join('') : esc(s);
  }
  function render() {
    const found = hits(state.q);
    $('topics').innerHTML = [['all', 'All'], ...TOPICS].map(([k, l]) => `<button type="button" data-t="${k}" aria-pressed="${state.t === k}">${l}<span>${k === 'all' ? found.length : found.filter(f => f.t === k).length}</span></button>`).join('');
    const list = found.filter(f => state.t === 'all' || f.t === state.t);
    $('faqs').innerHTML = list.map(f => `<details name="faq" id="${f.id}"${state.open === f.id || (state.q.trim() && list.length === 1) ? ' open' : ''}><summary><span>${mark(f.q)}</span>${E.icon('next')}</summary>
      <div class="hp-a"><p>${mark(f.a)}</p><a class="sublink" href="${E.url(E.PAGES[f.go[0]])}">${f.go[1]}</a></div></details>`).join('');
    $('faqs').hidden = !list.length;
    $('empty').hidden = list.length > 0;
    $('empty').innerHTML = state.q.trim()
      ? `<p>No answers match “${esc(state.q.trim())}”${state.t === 'all' ? '' : ` in ${NAME[state.t]}`}.</p><button class="btn quiet sm" type="button" id="askIt">Ask it as a question</button>` : '';
  }
  let sayT = 0;
  const say = () => { clearTimeout(sayT); sayT = setTimeout(() => { const n = $('faqs').children.length; $('say').textContent = `${n} ${n === 1 ? 'answer' : 'answers'}`; }, 500); };
  $('q').addEventListener('input', e => { state.q = e.target.value; state.open = ''; render(); say(); });
  $('topics').addEventListener('click', e => {
    const b = e.target.closest('[data-t]');
    if (!b) return;
    state.t = b.dataset.t;
    state.open = '';
    render();
    say();
    $('topics').querySelector(`[data-t="${state.t}"]`).focus();
  });
  $('empty').addEventListener('click', e => {
    if (e.target.id !== 'askIt') return;
    $('subject').value = state.q.trim();
    if (NAME[state.t]) $('topic').value = state.t;
    suggest();
    $('msg').focus();
  });
  function openAnswer(id) {
    Object.assign(state, { q: '', t: 'all', open: id });
    $('q').value = '';
    render();
    const d = $(id);
    d.scrollIntoView({ block: 'center' });
    d.querySelector('summary').focus({ preventScroll: true });
  }

  // ---------- Ask a question ----------
  $('topic').innerHTML = Object.entries(NAME).map(([k, l]) => `<option value="${k}">${l}</option>`).join('');
  // Answers that may already cover it: the most words in common with the subject.
  function suggest() {
    const w = terms($('subject').value).filter(x => x.length > 2);
    const list = FAQ.map(f => ({ f, n: w.filter(x => textOf(f).includes(x)).length })).filter(x => x.n).sort((a, b) => b.n - a.n).slice(0, 2);
    $('sug').hidden = !list.length;
    $('sug').innerHTML = `<p>This might answer it:</p>${list.map(({ f }) => `<button type="button" data-open="${f.id}">${esc(f.q)}</button>`).join('')}`;
  }
  $('sug').addEventListener('click', e => { const b = e.target.closest('[data-open]'); if (b) openAnswer(b.dataset.open); });
  const RULES = { subject: 'Enter a subject.', msg: 'Add a few details so we can help.' };
  const check = id => {
    const bad = !$(id).value.trim(), err = $(id + 'Err');
    err.textContent = bad ? RULES[id] : '';
    err.hidden = !bad;
    if (bad) $(id).setAttribute('aria-invalid', 'true'); else $(id).removeAttribute('aria-invalid');
    return !bad;
  };
  const counter = () => { $('msgCount').textContent = `${$('msg').value.length} / 1000`; };
  $('subject').addEventListener('input', () => { suggest(); if ($('subject').getAttribute('aria-invalid')) check('subject'); });
  $('msg').addEventListener('input', () => { counter(); if ($('msg').getAttribute('aria-invalid')) check('msg'); });

  const store = E.store('requests');
  let reqs = (Array.isArray(store.get()) ? store.get() : []).filter(r => r && typeof r.id === 'string' && typeof r.subject === 'string' && NAME[r.topic]);
  const keep = () => { try { store.set(reqs); } catch { E.toast('This browser is blocking site storage, so this list will be lost when you reload.'); } };
  const day = iso => { const d = E.parseDate(iso); return !d ? '' : +d === +E.today() ? 'Today' : d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }); };
  function renderReqs() {
    $('reqCard').hidden = !reqs.length;
    $('reqs').innerHTML = reqs.map(r => `<li${r.solved ? ' class="solved"' : ''}><div><b>${esc(r.subject)}</b><small>${esc([r.id, NAME[r.topic], day(r.on), r.solved && 'Solved'].filter(Boolean).join(' · '))}</small></div>
      <button class="btn quiet sm" type="button" data-id="${esc(r.id)}">${r.solved ? 'Reopen' : 'Mark solved'}<span class="sr">: ${esc(r.subject)}</span></button></li>`).join('');
  }
  $('ask').addEventListener('submit', e => {
    e.preventDefault();
    const bad = ['subject', 'msg'].filter(id => !check(id));
    if (bad.length) { $(bad[0]).focus(); return; }
    const next = Math.max(1000, ...reqs.map(r => +r.id.slice(3) || 0)) + 1;
    reqs = [{ id: `HS-${next}`, subject: $('subject').value.trim(), topic: $('topic').value, on: E.isoDate(E.today()), solved: false }, ...reqs].slice(0, 20);
    keep();
    renderReqs();
    $('ask').reset();
    counter();
    suggest();
    E.toast(`Question HS-${next} was added to your list.`);
    $('rT').focus();
  });
  $('reqs').addEventListener('click', e => {
    const b = e.target.closest('[data-id]');
    if (!b) return;
    const r = reqs.find(x => x.id === b.dataset.id);
    r.solved = !r.solved;
    keep();
    renderReqs();
    $('reqs').querySelector(`[data-id="${CSS.escape(r.id)}"]`).focus();
  });

  render();
  renderReqs();
})();
