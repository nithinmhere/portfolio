/* Eventzy — Bookings: search, filter, page through and export bookings, and open one for its details.
   Bookings come from booking-data.js (Eventzy.bookings).
   bookings/index.html?event=<id> opens the page with that event selected. */
(() => {
  'use strict';
  const E = window.Eventzy;
  if (!E || !E.ready) return; // not signed in: common.js is redirecting

  const $ = id => document.getElementById(id);
  const esc = E.esc;
  const D = E.data, ALL = E.bookings;
  const PER_PAGE = 10;
  const STATUS = { confirmed: 'Confirmed', cancelled: 'Cancelled' };
  const TABS = [['all', 'All'], ['confirmed', 'Confirmed'], ['cancelled', 'Cancelled']];
  const state = { q: '', status: 'all', ev: 'all', sort: 'new', page: 1 };

  $('searchIc').outerHTML = E.icon('search');
  $('dClose').innerHTML = E.icon('x');
  $('export').innerHTML = `${E.icon('down')}Export CSV`;

  // ---------- Event filter (drafts can't be booked, so they aren't listed) ----------
  const evSel = $('evSel');
  evSel.innerHTML = '<option value="all">All events</option>' + ['onsale', 'ended'].map(s => {
    const list = D.sorted.filter(e => e.status === s);
    return list.length ? `<optgroup label="${D.STATUS[s]}">${list.map(e => `<option value="${esc(e.id)}">${esc(e.title)}</option>`).join('')}</optgroup>` : '';
  }).join('');
  const asked = D.byId[new URLSearchParams(location.search).get('event')];
  if (asked && asked.status !== 'draft') { state.ev = asked.id; evSel.value = asked.id; }

  // ---------- Formatting ----------
  const clock = d => d.toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit', hour12: true }).toUpperCase();
  const day = d => {
    const off = Math.round((D.T0 - new Date(d.getFullYear(), d.getMonth(), d.getDate())) / 864e5);
    if (off === 0) return 'Today';
    if (off === 1) return 'Yesterday';
    return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', ...(d.getFullYear() !== D.T0.getFullYear() && { year: 'numeric' }) });
  };
  const pill = b => `<span class="pill ${b.status}">${STATUS[b.status]}</span>`;

  // ---------- Filtering ----------
  const inEvent = () => ALL.filter(b => state.ev === 'all' || b.event.id === state.ev);
  function searched() {
    const term = state.q.trim().toLowerCase();
    return inEvent().filter(b => !term || `${b.name}\n${b.email}\n${b.id}`.toLowerCase().includes(term));
  }
  const SORTS = { new: (a, b) => b.at - a.at, old: (a, b) => a.at - b.at, amount: (a, b) => b.amount - a.amount || b.at - a.at };
  const visible = () => searched().filter(b => state.status === 'all' || b.status === state.status).sort(SORTS[state.sort]);

  // ---------- Render ----------
  function renderStats() {
    const list = inEvent(), ok = list.filter(b => b.status === 'confirmed'), off = list.length - ok.length;
    const cells = [
      ['Confirmed bookings', E.num(ok.length)],
      ['Tickets booked', E.num(D.sum(ok.map(b => b.qty)))],
      ['Gross sales', E.money(D.sum(ok.map(b => b.amount)))],
      ['Cancelled', E.num(off), list.length ? `${(off / list.length * 100).toFixed(1)}% of bookings` : '']
    ];
    $('stats').innerHTML = cells.map(([l, v, s]) => `<div class="bk-stat"><p>${l}</p><b>${v}</b>${s ? `<span>${s}</span>` : ''}</div>`).join('');
  }

  const row = b => `<tr role="row">
      <td role="cell" class="c-who"><b>${esc(b.name)}</b><span>${esc(b.email)}</span></td>
      <td role="cell" class="c-event"><b>${esc(b.event.title)}</b><span>${esc(D.fmtDate(b.event.date))}</span></td>
      <td role="cell" class="c-tix"><b>${b.qty} × ${esc(b.tier)}</b></td>
      <td role="cell" class="c-at"><b>${day(b.at)}</b><span>${clock(b.at)}</span></td>
      <td role="cell" class="c-st">${pill(b)}</td>
      <td role="cell" class="c-amt num${b.status === 'cancelled' ? ' off' : ''}">${E.money(b.amount)}</td>
      <td role="cell" class="c-act"><button class="btn ghost sm" type="button" data-id="${b.id}">Details<span class="sr"> for ${esc(b.name)}, ${b.id}</span></button></td>
    </tr>`;

  function render() {
    const found = searched();
    const counts = { all: found.length, confirmed: 0, cancelled: 0 };
    found.forEach(b => { counts[b.status]++; });
    $('stTabs').innerHTML = TABS.map(([k, l]) => `<button type="button" data-st="${k}" aria-pressed="${state.status === k}">${l}<span>${E.num(counts[k])}</span></button>`).join('');

    const list = visible(), pages = Math.max(1, Math.ceil(list.length / PER_PAGE));
    state.page = Math.min(state.page, pages);
    const start = (state.page - 1) * PER_PAGE;
    const shown = list.slice(start, start + PER_PAGE);
    $('rows').innerHTML = shown.map(row).join('');
    $('table').hidden = !shown.length;
    $('count').textContent = shown.length ? `${E.num(start + 1)}–${E.num(start + shown.length)} of ${D.plural(list.length, 'booking')}` : 'No bookings to show';
    $('pageNo').textContent = `Page ${state.page} of ${pages}`;
    $('pages').hidden = pages < 2;
    // aria-disabled keeps keyboard focus on the button at the first and last page.
    $('prev').setAttribute('aria-disabled', String(state.page === 1));
    $('next').setAttribute('aria-disabled', String(state.page === pages));
    $('export').disabled = !list.length;

    const empty = $('empty');
    empty.hidden = shown.length > 0;
    if (shown.length) return;
    empty.innerHTML = state.q.trim()
      ? `<p>No bookings match “${esc(state.q.trim())}”${state.status === 'all' && state.ev === 'all' ? '' : ' with these filters'}.</p><button class="btn quiet sm" type="button" id="reset">Clear search and filters</button>`
      : !inEvent().length ? '<p>No bookings yet. They’ll appear here as soon as someone books.</p>'
        : `<p>No ${STATUS[state.status].toLowerCase()} bookings here.</p>`;
  }
  const change = patch => { Object.assign(state, { page: 1 }, patch); render(); };

  $('q').addEventListener('input', e => change({ q: e.target.value }));
  $('sort').addEventListener('change', e => change({ sort: e.target.value }));
  evSel.addEventListener('change', () => { change({ ev: evSel.value }); renderStats(); });
  $('stTabs').addEventListener('click', e => {
    const b = e.target.closest('[data-st]');
    if (!b) return;
    change({ status: b.dataset.st });
    $('stTabs').querySelector(`[data-st="${state.status}"]`).focus();
  });
  function turn(by) {
    const pages = Math.ceil(visible().length / PER_PAGE), to = state.page + by;
    if (to < 1 || to > pages) return;
    change({ page: to });
    // On phones the list is long: go back to its top.
    const card = document.querySelector('.bk-card');
    if (card.getBoundingClientRect().top < 0) card.scrollIntoView({ block: 'start' });
  }
  $('prev').addEventListener('click', () => turn(-1));
  $('next').addEventListener('click', () => turn(1));
  $('empty').addEventListener('click', e => {
    if (e.target.id !== 'reset') return;
    $('q').value = '';
    evSel.value = 'all';
    change({ q: '', status: 'all', ev: 'all' });
    renderStats();
    $('q').focus();
  });

  // ---------- Details ----------
  const dlg = $('dlg');
  $('rows').addEventListener('click', e => {
    const btn = e.target.closest('[data-id]');
    const b = btn && ALL.find(x => x.id === btn.dataset.id);
    if (!b) return;
    const ev = b.event, line = (k, v) => `<div><dt>${k}</dt><dd>${v}</dd></div>`;
    $('dBody').innerHTML = `
      <p class="bk-id">${b.id}</p>
      <h2 id="dName">${esc(b.name)}</h2>
      <p class="bk-mail"><a class="sublink" href="mailto:${esc(b.email)}">${esc(b.email)}</a></p>
      <div class="bk-evt">${D.thumb(ev)}<div><b>${esc(ev.title)}</b><span>${esc([D.fmtDate(ev.date), E.time12(ev.time), ev.venue].filter(Boolean).join(' · '))}</span></div></div>
      <dl>
        ${line('Status', pill(b))}
        ${line('Booked', `${day(b.at)}, ${clock(b.at)}`)}
        ${line('Tickets', `${b.qty} × ${esc(b.tier)}`)}
        ${line('Price per ticket', E.price(b.price))}
        ${b.amount ? line('Paid with', b.paid) : ''}
        ${line(b.status === 'cancelled' ? 'Refunded' : 'Total paid', `<strong>${E.money(b.amount)}</strong>`)}
      </dl>`;
    dlg.showModal();
  });
  $('dClose').addEventListener('click', () => dlg.close());
  dlg.addEventListener('click', e => { if (e.target === dlg) dlg.close(); }); // click on the backdrop

  // ---------- Export: every booking that matches the filters, not just this page ----------
  // A cell starting with = + - or @ would run as a formula in Excel, so those get a leading apostrophe.
  const cell = v => { const s = String(v); return `"${(/^[=+\-@\t\r]/.test(s) ? "'" + s : s).replace(/"/g, '""')}"`; };
  $('export').addEventListener('click', () => {
    const list = visible();
    const pad = n => String(n).padStart(2, '0');
    const rows = [['Booking ID', 'Name', 'Email', 'Event', 'Event date', 'Ticket type', 'Quantity', 'Amount (INR)', 'Status', 'Booked at'],
      ...list.map(b => [b.id, b.name, b.email, b.event.title, E.isoDate(b.event.date), b.tier, b.qty, b.amount, STATUS[b.status], `${E.isoDate(b.at)} ${pad(b.at.getHours())}:${pad(b.at.getMinutes())}`])];
    const link = document.createElement('a');
    link.href = URL.createObjectURL(new Blob(['\ufeff' + rows.map(r => r.map(cell).join(',')).join('\r\n')], { type: 'text/csv;charset=utf-8' }));
    link.download = `eventzy-bookings-${E.isoDate(D.T0)}.csv`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 1000);
    E.toast(`Exported ${D.plural(list.length, 'booking')}. The file has names and emails, so share it with care.`);
  });

  renderStats();
  render();
})();
