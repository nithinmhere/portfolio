/* Eventzy — Attendees: one event's guest list, with a check-in desk on the day.
   Guests and arrivals come from attendee-data.js (Eventzy.door).
   attendees/index.html?event=<id> opens the page with that event selected. */
(() => {
  'use strict';
  const E = window.Eventzy;
  if (!E || !E.ready) return; // not signed in: common.js is redirecting

  const $ = id => document.getElementById(id);
  const esc = E.esc;
  const D = E.data, DOOR = E.door;
  const PER_PAGE = 10;
  const state = { ev: null, q: '', show: 'all', type: 'all', page: 1 };

  $('searchIc').outerHTML = E.icon('search');
  $('export').innerHTML = `${E.icon('down')}Export CSV`;

  const clock = d => d.toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit', hour12: true }).toUpperCase();
  const tickets = () => (state.ev ? DOOR.tickets(state.ev) : []);
  const ph = () => DOOR.phase(state.ev);
  // What "arrived" and "not arrived" are called before, during and after the event.
  const WORDS = {
    open: { in: 'Checked in', out: 'Not arrived' },
    past: { in: 'Attended', out: 'No-show' },
    early: { in: 'Checked in', out: 'Going' }
  };

  // ---------- Event picker: today's events first, then upcoming, then past ----------
  const evSel = $('evSel');
  const choices = D.sorted.filter(e => e.status !== 'draft');
  const GROUPS = [['open', 'Today'], ['early', 'Upcoming'], ['past', 'Past']];
  evSel.innerHTML = GROUPS.map(([k, l]) => {
    const list = choices.filter(e => DOOR.phase(e) === k);
    return list.length ? `<optgroup label="${l}">${list.map(e => `<option value="${esc(e.id)}">${esc(e.title)} · ${esc(D.fmtDate(e.date))}</option>`).join('')}</optgroup>` : '';
  }).join('');
  // Start with today's event that has the most guests, so the check-in desk has someone to let in.
  const asked = D.byId[new URLSearchParams(location.search).get('event')];
  const today = choices.filter(e => DOOR.phase(e) === 'open').sort((a, b) => b.sold - a.sold);
  state.ev = (asked && choices.includes(asked) && asked) || today[0] || choices[0] || null;
  if (state.ev) evSel.value = state.ev.id;
  else evSel.disabled = true;

  // ---------- Top cards ----------
  function renderTop() {
    const e = state.ev, list = tickets();
    $('top').hidden = $('tools').hidden = !list.length;
    if (!list.length) return;
    const p = ph(), isIn = list.filter(t => t.inAt).length;
    document.querySelector('.at-desk').hidden = p !== 'open';
    $('top').classList.toggle('one', p !== 'open');
    const when = [D.fmtDate(e.date), E.time12(e.time) + (e.end ? ` – ${E.time12(e.end)}` : ''), e.venue].filter(Boolean).join(' · ');
    $('deskSub').textContent = when;
    $('progT').textContent = { open: 'Arrivals', past: 'Turnout', early: 'Guest list' }[p];
    $('progSub').textContent = p === 'early' ? `Check-in opens on the day: ${when}` : p === 'past' ? when : `${D.plural(list.length - isIn, 'guest')} still to arrive`;
    const early = p === 'early';
    const pct = Math.round(isIn / list.length * 100);
    const types = e.tiers.map(t => {
      const of = list.filter(x => x.booking.tier === t.n), n = of.filter(x => x.inAt).length;
      return { n: t.n, a: early ? of.length : n, b: early ? t.cap : of.length };
    }).filter(t => t.b);
    const meter = (a, b) => `<span class="meter" aria-hidden="true"><i style="width:${b ? Math.min(100, a / b * 100) : 0}%"></i></span>`;
    $('prog').innerHTML = `
      <p class="at-big"><b>${E.num(early ? list.length : isIn)}</b><span>${early ? `going, of ${D.plural(e.cap, 'seat')}` : `of ${D.plural(list.length, 'guest')} ${p === 'past' ? 'came' : 'checked in'} (${pct}%)`}</span></p>
      ${early ? meter(list.length, e.cap) : meter(isIn, list.length)}
      ${types.length > 1 ? `<ul class="at-types">${types.map(t => `<li><span>${esc(t.n)}</span><span>${E.num(t.a)} of ${E.num(t.b)}</span>${meter(t.a, t.b)}</li>`).join('')}</ul>` : ''}
      ${early ? '' : timeline(list)}`;
  }
  // Check-ins per quarter of an hour.
  function timeline(list) {
    const Q = 15 * 6e4, times = list.filter(t => t.inAt).map(t => Math.floor(t.inAt / Q));
    if (!times.length) return '<p class="at-wait">A chart of arrivals builds here as guests check in.</p>';
    const last = Math.max(...times), first = Math.max(Math.min(...times), last - 11); // the latest three hours at most
    const bars = Array.from({ length: Math.max(6, last - first + 1) }, (_, i) => ({ at: new Date((first + i) * Q), n: times.filter(x => x === first + i).length }));
    const max = Math.max(...bars.map(b => b.n)) || 1;
    return `<h3 class="at-sub">Arrivals every 15 minutes</h3>
      <ol class="at-time">${bars.map((b, i) => `<li${i % 2 ? ' class="alt"' : ''}><b>${b.n || ''}</b><i style="height:${b.n ? Math.max(4, b.n / max * 100) : 0}%"></i><span>${clock(b.at)}</span></li>`).join('')}</ol>`;
  }

  // ---------- Guest list ----------
  function searched() {
    const term = state.q.trim().toLowerCase();
    return tickets().filter(t => (state.type === 'all' || t.booking.tier === state.type)
      && (!term || `${t.name}\n${t.booking.email}\n${t.code}`.toLowerCase().includes(term)));
  }
  // A to Z by buyer, keeping each booking's guests together.
  const byName = (a, b) => a.booking.name.localeCompare(b.booking.name) || a.booking.id.localeCompare(b.booking.id) || a.no - b.no;
  const visible = () => searched().filter(t => state.show === 'all' || (state.show === 'in') === !!t.inAt).sort(byName);

  function row(t) {
    const p = ph(), b = t.booking, w = WORDS[p];
    const act = p !== 'open' ? '' : t.inAt
      ? `<button class="btn quiet sm" type="button" data-code="${t.code}">Undo<span class="sr"> check-in for ${esc(t.name)}, ${t.code}</span></button>`
      : `<button class="btn ghost sm" type="button" data-code="${t.code}">Check in<span class="sr"> ${esc(t.name)}, ${t.code}</span></button>`;
    return `<tr role="row">
      <td role="cell" class="c-who"><b>${esc(t.name)}</b>${t.no === 1 ? `<span>${esc(b.email)}</span>` : ''}</td>
      <td role="cell" class="c-tix"><b>${esc(b.tier)}</b><span>Ticket ${t.no} of ${b.qty}</span></td>
      <td role="cell" class="c-code"><b>${t.code}</b></td>
      <td role="cell" class="c-st"><span class="pill ${t.inAt ? 'in' : p === 'past' ? 'missed' : 'due'}">${t.inAt ? w.in : w.out}</span>${t.inAt ? `<span>${clock(t.inAt)}</span>` : ''}</td>
      <td role="cell" class="c-act">${act}</td>
    </tr>`;
  }

  function renderList() {
    const any = tickets().length;
    $('export').disabled = !any;
    if (any) {
      const found = searched(), n = found.filter(t => t.inAt).length, w = WORDS[ph()];
      $('stTabs').hidden = ph() === 'early';
      $('stTabs').innerHTML = [['all', 'All', found.length], ['out', w.out, found.length - n], ['in', w.in, n]]
        .map(([k, l, c]) => `<button type="button" data-st="${k}" aria-pressed="${state.show === k}">${l}<span>${E.num(c)}</span></button>`).join('');
    }
    const list = visible(), pages = Math.max(1, Math.ceil(list.length / PER_PAGE));
    state.page = Math.min(state.page, pages);
    const start = (state.page - 1) * PER_PAGE;
    const shown = list.slice(start, start + PER_PAGE);
    $('rows').innerHTML = shown.map(row).join('');
    $('table').hidden = !shown.length;
    $('foot').hidden = !any;
    $('count').textContent = shown.length ? `${E.num(start + 1)}–${E.num(start + shown.length)} of ${D.plural(list.length, 'guest')}` : 'No guests to show';
    $('pageNo').textContent = `Page ${state.page} of ${pages}`;
    $('pages').hidden = pages < 2;
    $('prev').setAttribute('aria-disabled', String(state.page === 1));
    $('next').setAttribute('aria-disabled', String(state.page === pages));

    const empty = $('empty');
    empty.hidden = shown.length > 0;
    if (shown.length) return;
    empty.innerHTML = !state.ev ? `<p>Publish an event to start a guest list.</p><a class="btn" href="${E.url(E.PAGES['create-event'])}">${E.icon('add')}Create event</a>`
      : !any ? '<p>No guests yet. They’ll appear here as soon as someone books.</p>'
        : state.q.trim() ? `<p>No guests match “${esc(state.q.trim())}”${state.show === 'all' && state.type === 'all' ? '' : ' with these filters'}.</p><button class="btn quiet sm" type="button" id="reset">Clear search and filters</button>`
          : state.show === 'out' ? `<p>${ph() === 'past' ? 'Everyone came.' : 'Everyone has arrived.'}</p>` : '<p>Nobody has checked in yet.</p>';
  }
  const change = patch => { Object.assign(state, { page: 1 }, patch); renderList(); };

  function openEvent(e) {
    state.ev = e;
    const types = e ? e.tiers.map(t => t.n) : [];
    $('typeSel').innerHTML = '<option value="all">All ticket types</option>' + types.map(t => `<option>${esc(t)}</option>`).join('');
    document.querySelector('.at-type').hidden = types.length < 2;
    $('q').value = $('code').value = '';
    showResult();
    change({ q: '', show: 'all', type: 'all' });
    renderTop();
  }

  evSel.addEventListener('change', () => openEvent(D.byId[evSel.value]));
  $('q').addEventListener('input', e => change({ q: e.target.value }));
  $('typeSel').addEventListener('change', e => change({ type: e.target.value }));
  $('stTabs').addEventListener('click', e => {
    const b = e.target.closest('[data-st]');
    if (!b) return;
    change({ show: b.dataset.st });
    $('stTabs').querySelector(`[data-st="${state.show}"]`).focus();
  });
  function turn(by) {
    const pages = Math.ceil(visible().length / PER_PAGE), to = state.page + by;
    if (to < 1 || to > pages) return;
    change({ page: to });
    const card = document.querySelector('.bk-card');
    if (card.getBoundingClientRect().top < 0) card.scrollIntoView({ block: 'start' });
  }
  $('prev').addEventListener('click', () => turn(-1));
  $('next').addEventListener('click', () => turn(1));
  $('empty').addEventListener('click', e => {
    if (e.target.id !== 'reset') return;
    $('q').value = '';
    $('typeSel').value = 'all';
    change({ q: '', show: 'all', type: 'all' });
    $('q').focus();
  });

  // ---------- Checking in ----------
  let last = []; // tickets let in by the latest desk entry, for Undo
  function setIn(list, on) {
    const kept = list.map(t => DOOR.mark(t, on)).every(Boolean);
    if (!kept) E.toast('This browser is blocking site storage, so check-ins will be lost when you reload.');
    renderTop();
    renderList();
  }
  function showResult(kind = '', title = 'Ready for the next guest', text = 'The result of each check-in shows here.', undo = false) {
    const box = $('result');
    box.className = `at-res ${kind}`;
    box.innerHTML = `${E.icon({ ok: 'check', bad: 'x' }[kind] || 'ticket')}<div><b>${esc(title)}</b><span>${esc(text)}</span></div>${undo ? '<button class="btn quiet sm" type="button" id="undo">Undo</button>' : ''}`;
  }
  // Accepts codes typed in any case, with or without the dashes: "evz 7k2mpq 2" works too.
  function parse(raw) {
    const m = /^(?:EVZ)?([2-9A-HJ-NP-Z]{6})(\d{1,2})?$/.exec(raw.toUpperCase().replace(/[^A-Z0-9]/g, ''));
    return m && { id: 'EVZ-' + m[1], no: m[2] ? +m[2] : 0 };
  }
  function lookUp(raw) {
    if (!raw.trim()) return showResult('bad', 'Enter a ticket code', 'It’s on the ticket, and starts with EVZ.');
    const c = parse(raw);
    if (!c) return showResult('bad', 'That isn’t a ticket code', 'Codes look like EVZ-7K2MPQ-1.');
    const b = E.bookings.find(x => x.id === c.id);
    if (!b) return showResult('bad', 'No ticket with that code', `Nothing was booked under ${c.id}. Check the code, or search by name.`);
    if (b.status === 'cancelled') return showResult('bad', 'This booking was cancelled', `${b.name}’s booking was cancelled and refunded, so it isn’t valid for entry.`);
    if (b.event !== state.ev) return showResult('bad', 'This ticket is for another event', `${b.event.title}, ${D.fmtDate(b.event.date)}.`);
    const list = tickets().filter(t => t.booking === b && (!c.no || t.no === c.no));
    if (!list.length) return showResult('bad', 'No ticket with that number', `${b.id} has ${D.plural(b.qty, 'ticket')}.`);
    const waiting = list.filter(t => !t.inAt);
    if (!waiting.length) return showResult('bad', 'Already checked in', `${list[0].name}${list.length > 1 ? ` and ${D.plural(list.length - 1, 'guest')}` : ''} came in at ${clock(list[0].inAt)}.`);
    setIn(waiting, true);
    last = waiting;
    const n = waiting.length;
    showResult('ok', n > 1 ? `${b.name}’s party of ${n} is in` : `${waiting[0].name} is in`, `${b.tier} · ${n > 1 ? b.id : `ticket ${waiting[0].no} of ${b.qty}`}`, true);
    $('code').value = '';
  }
  $('desk').addEventListener('submit', e => {
    e.preventDefault();
    lookUp($('code').value);
    $('code').focus(); // ready for the next code; a handheld scanner types into the same field
    $('code').select();
  });
  $('result').addEventListener('click', e => {
    if (e.target.id !== 'undo') return;
    setIn(last, false);
    showResult('', 'Check-in undone', `${last[0].name} is back on the “Not arrived” list.`);
    $('code').focus();
  });
  $('sample').addEventListener('click', () => {
    const t = tickets().filter(x => !x.inAt).sort(byName)[0];
    if (!t) return showResult('', 'Everyone has arrived', 'There are no codes left to check in.');
    $('code').value = t.code;
    $('code').focus();
  });
  $('rows').addEventListener('click', e => {
    const btn = e.target.closest('[data-code]');
    const t = btn && tickets().find(x => x.code === btn.dataset.code);
    if (!t) return;
    const on = !t.inAt, at = [...$('rows').querySelectorAll('[data-code]')].indexOf(btn);
    setIn([t], on);
    E.toast(on ? `${t.name} is checked in.` : `${t.name}’s check-in was undone.`);
    // The row may have left the list (e.g. under "Not arrived"): keep keyboard focus nearby.
    const left = $('rows').querySelectorAll('[data-code]');
    ($('rows').querySelector(`[data-code="${t.code}"]`) || left[Math.min(at, left.length - 1)] || $('stTabs').querySelector('[aria-pressed=true]')).focus();
  });

  // ---------- Export: every guest that matches the filters, not just this page ----------
  $('export').addEventListener('click', () => {
    const list = visible(), w = WORDS[ph()];
    if (!list.length) { E.toast('There are no guests to export with these filters.'); return; }
    const slug = state.ev.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'event';
    E.csv(`eventzy-guests-${slug}.csv`, [['Guest', 'Booked by', 'Email', 'Ticket type', 'Ticket code', 'Status', 'Checked in at'],
      ...list.map(t => [t.name, t.booking.name, t.booking.email, t.booking.tier, t.code, t.inAt ? w.in : w.out, t.inAt ? clock(t.inAt) : ''])]);
    E.toast(`Exported ${D.plural(list.length, 'guest')}. The file has names and emails, so share it with care.`);
  });

  openEvent(state.ev);
})();
