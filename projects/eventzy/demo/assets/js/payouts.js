/* Eventzy — Payouts: what's coming, what's been paid, and the bank account it goes to.
   Amounts come from payout-data.js (Eventzy.payouts).
   TODO(backend): bank details are sensitive. Collect them in the payment provider's hosted form, so the full
   account number never touches this page, and ask for the password again before changing an account. */
(() => {
  'use strict';
  const E = window.Eventzy;
  if (!E || !E.ready) return; // not signed in: common.js is redirecting

  const $ = id => document.getElementById(id);
  const esc = E.esc;
  const D = E.data, { FEE, DAYS, STATUS, list: ALL } = E.payouts;
  const pct = `${+(FEE * 100).toFixed(2)}%`;
  let show = 'all';

  document.querySelectorAll('.bk-x').forEach(b => { b.innerHTML = E.icon('x'); });
  $('export').innerHTML = `${E.icon('down')}Export CSV`;
  $('export').disabled = !ALL.length;
  $('intro').textContent = `Ticket money reaches your bank ${DAYS} days after each event ends, less a ${pct} sample fee.`;

  const total = (list, k) => D.sum(list.map(p => p[k]));
  const having = s => ALL.filter(p => p.status === s);

  // ---------- Bank account ----------
  const store = E.store('bank');
  const SAMPLE = { holder: E.session.get().name, last4: '4821', ifsc: 'DEMO0001234' };
  const bank = () => {
    const v = store.get();
    return v && typeof v.holder === 'string' && /^\d{4}$/.test(v.last4) && typeof v.ifsc === 'string' ? v : SAMPLE;
  };
  const masked = b => `•••• ${b.last4}`;
  function renderBank() {
    const b = bank();
    $('bank').innerHTML = `<div class="po-acct">${E.icon('bank')}<div><b>${masked(b)}</b><span>${esc(b.holder)} · ${esc(b.ifsc)}</span></div></div>`;
  }

  // ---------- Next payout: everything due on the soonest date ----------
  function renderNext() {
    const due = having('scheduled').concat(having('selling')).sort((a, b) => a.due - b.due);
    const next = due.filter(p => +p.due === +due[0].due);
    if (!next.length) {
      $('nextCard').innerHTML = '<h2 id="nextT" class="sr">Next payout</h2><p class="po-none">No payouts coming up. They’ll show here once an event sells tickets.</p>';
      return;
    }
    const still = next.some(p => p.status === 'selling');
    $('nextCard').innerHTML = `
      <div><h2 id="nextT">Next payout</h2><p class="po-amt">${E.money(total(next, 'net'))}</p><p class="po-when">${still ? 'So far, due' : 'Arrives'} ${esc(D.fmtDate(next[0].due))}</p></div>
      <ul class="po-evs" aria-label="Events in this payout">${next.map(p => `<li>${D.thumb(p.event)}<span><b>${esc(p.event.title)}</b><small>${esc(D.fmtDate(p.event.date))} · ${D.plural(p.event.sold, 'ticket')}</small></span><span>${E.money(p.net)}</span></li>`).join('')}</ul>`;
  }

  // ---------- Totals + list ----------
  function renderStats() {
    const paid = having('paid'), sched = having('scheduled'), sell = having('selling');
    $('stats').innerHTML = [
      ['Paid to you', E.money(total(paid, 'net')), D.plural(paid.length, 'payout')],
      ['Scheduled', E.money(total(sched, 'net')), D.plural(sched.length, 'payout')],
      ['Still selling', E.money(total(sell, 'net')), 'so far'],
      ['Fees', E.money(total(ALL, 'fee')), `${pct} of sales`]
    ].map(([l, v, s]) => `<div class="bk-stat"><p>${l}</p><b>${v}</b><span>${s}</span></div>`).join('');
  }
  const pill = p => `<span class="pill ${p.status}">${STATUS[p.status]}</span>`;
  const row = p => `<tr role="row">
      <td role="cell" class="c-event"><b>${esc(p.event.title)}</b><span>${esc(D.fmtDate(p.event.date))}</span></td>
      <td role="cell" class="c-at"><b>${esc(D.fmtDate(p.due))}</b></td>
      <td role="cell" class="c-st">${pill(p)}</td>
      <td role="cell" class="c-gross num">${E.money(p.gross)}</td>
      <td role="cell" class="c-fee num">−${E.money(p.fee)}</td>
      <td role="cell" class="c-amt num">${E.money(p.net)}</td>
      <td role="cell" class="c-act"><button class="btn ghost sm" type="button" data-id="${p.id}">Details<span class="sr"> for ${esc(p.event.title)}</span></button></td>
    </tr>`;
  function renderList() {
    const tabs = [['all', 'All', ALL.length], ...Object.entries(STATUS).map(([k, l]) => [k, l, having(k).length])];
    $('stTabs').innerHTML = tabs.map(([k, l, n]) => `<button type="button" data-st="${k}" aria-pressed="${show === k}">${l}<span>${n}</span></button>`).join('');
    const list = show === 'all' ? ALL : having(show);
    $('rows').innerHTML = list.map(row).join('');
    $('table').hidden = !list.length;
    $('empty').hidden = list.length > 0;
    $('empty').innerHTML = `<p>${ALL.length ? `No payouts are ${STATUS[show]?.toLowerCase()} right now.` : 'No payouts yet.'}</p>`;
  }
  $('stTabs').addEventListener('click', e => {
    const b = e.target.closest('[data-st]');
    if (!b) return;
    show = b.dataset.st;
    renderList();
    $('stTabs').querySelector(`[data-st="${show}"]`).focus();
  });

  // ---------- One payout's statement ----------
  const dlg = $('dlg'), bankDlg = $('bankDlg');
  let open = null;
  $('rows').addEventListener('click', e => {
    const btn = e.target.closest('[data-id]');
    open = btn && ALL.find(p => p.id === btn.dataset.id);
    if (!open) return;
    const p = open, ev = p.event, line = (k, v) => `<div><dt>${k}</dt><dd>${v}</dd></div>`;
    const verb = { paid: 'Paid on', scheduled: 'Arrives', selling: 'Due' }[p.status];
    $('dBody').innerHTML = `
      <p class="bk-id">${p.id}</p>
      <h2 id="dName">${esc(ev.title)}</h2>
      <dl>
        ${line('Status', pill(p))}
        ${line(verb, esc(D.fmtDate(p.due)))}
        ${line(p.status === 'paid' ? 'Paid into' : 'Goes to', masked(p.status === 'paid' ? SAMPLE : bank()))}
        ${ev.tiers.filter(t => t.sold && t.p).map(t => line(`${esc(t.n)}, ${E.num(t.sold)} × ${E.money(t.p)}`, E.money(t.sold * t.p))).join('')}
        ${line(`Sample fee, ${pct}`, `<span class="po-minus">−${E.money(p.fee)}</span>`)}
        ${line(p.status === 'selling' ? 'You get, so far' : 'You get', `<strong>${E.money(p.net)}</strong>`)}
      </dl>
      <div class="po-acts"><a class="btn quiet sm" href="${E.url(E.PAGES.bookings)}?event=${encodeURIComponent(ev.id)}">See bookings</a><button class="btn sm" type="button" id="statement">Download statement</button></div>`;
    dlg.showModal();
  });
  $('dBody').addEventListener('click', e => {
    if (e.target.id !== 'statement') return;
    const p = open, ev = p.event;
    E.csv(`eventzy-statement-${p.id}.csv`, [['Item', 'Quantity', 'Price (INR)', 'Amount (INR)'],
      ...ev.tiers.filter(t => t.sold).map(t => [t.n, t.sold, t.p, t.sold * t.p]),
      [`Sample fee, ${pct}`, '', '', -p.fee], ['Payout', '', '', p.net],
      ['Event', ev.title, '', ''], ['Payout date', E.isoDate(p.due), '', ''], ['Status', STATUS[p.status], '', '']]);
    dlg.close();
    E.toast(`Downloaded the statement for ${ev.title}.`);
  });
  [dlg, bankDlg].forEach(d => d.addEventListener('click', e => { if (e.target === d || e.target.closest('[data-close]')) d.close(); }));

  // ---------- Change bank account ----------
  const digits = el => el.value.replace(/[\s-]/g, '');
  const IFSC = /^[A-Z]{4}0[A-Z0-9]{6}$/;
  const RULES = {
    holder: v => (v.value.trim().length < 2 ? 'Enter the name on the account.' : ''),
    acct: v => (!digits(v) ? 'Enter the account number.' : /^\d{9,18}$/.test(digits(v)) ? '' : 'Account numbers are 9 to 18 digits.'),
    acct2: v => (!digits(v) ? 'Enter the account number again.' : digits(v) === digits($('acct')) ? '' : 'The account numbers don’t match.'),
    ifsc: v => (IFSC.test(v.value.trim().toUpperCase()) ? '' : 'An IFSC is 11 characters, like ABCD0123456.')
  };
  const check = id => {
    const el = $(id), msg = RULES[id](el), err = $(id + 'Err');
    err.textContent = msg;
    err.hidden = !msg;
    if (msg) el.setAttribute('aria-invalid', 'true'); else el.removeAttribute('aria-invalid');
    return !msg;
  };
  const clearErrs = () => Object.keys(RULES).forEach(id => { $(id).removeAttribute('aria-invalid'); $(id + 'Err').hidden = true; });
  Object.keys(RULES).forEach(id => $(id).addEventListener('input', () => { if ($(id).getAttribute('aria-invalid')) check(id); }));
  $('bankEdit').addEventListener('click', () => {
    $('bankForm').reset();
    clearErrs();
    $('holder').value = bank().holder;
    bankDlg.showModal();
  });
  $('fill').addEventListener('click', () => {
    $('holder').value = SAMPLE.holder;
    $('acct').value = $('acct2').value = '000011112222' + (1000 + Math.floor(Math.random() * 9000));
    $('ifsc').value = 'DEMO0005678';
    clearErrs();
  });
  $('bankForm').addEventListener('submit', e => {
    e.preventDefault();
    const bad = Object.keys(RULES).filter(id => !check(id));
    if (bad.length) { $(bad[0]).focus(); return; }
    try {
      store.set({ holder: $('holder').value.trim(), last4: digits($('acct')).slice(-4), ifsc: $('ifsc').value.trim().toUpperCase() });
    } catch {
      E.toast('Couldn’t save: this browser is blocking site storage.');
      return;
    }
    $('bankForm').reset(); // don't leave the full number in the page
    bankDlg.close();
    renderBank();
    E.toast(`Upcoming payouts will go to the account ending ${bank().last4}.`);
  });

  $('export').addEventListener('click', () => {
    const list = show === 'all' ? ALL : having(show);
    if (!list.length) { E.toast('There are no payouts to export with this filter.'); return; }
    E.csv(`eventzy-payouts-${E.isoDate(D.T0)}.csv`, [['Payout', 'Event', 'Event date', 'Payout date', 'Status', 'Gross (INR)', 'Sample fee (INR)', 'Net (INR)'],
      ...list.map(p => [p.id, p.event.title, E.isoDate(p.event.date), E.isoDate(p.due), STATUS[p.status], p.gross, p.fee, p.net])]);
    E.toast(`Exported ${D.plural(list.length, 'payout')}.`);
  });

  renderBank();
  renderNext();
  renderStats();
  renderList();
})();
