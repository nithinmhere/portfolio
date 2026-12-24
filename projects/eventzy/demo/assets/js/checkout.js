/* Eventzy — ticket checkout inside the landing page's booking sheet. Load before main.js.
   Steps: tickets → details → payment → confirmed. Free events skip payment.
   DEMO ONLY: `api` below stands in for the server and the payment provider. No money moves, nothing is
   emailed and nothing is stored: the booking lives in memory until the page is reloaded.

   TODO(backend): replace the two functions in `api`.
   - createOrder: the server looks up the price, works out the total, holds the seats and returns an order.
     Never trust a price or total sent by the browser. Rate-limit it and validate every field again.
   - pay: open the payment provider's hosted checkout. Card and UPI details must never touch this page (PCI DSS).
     Confirm the booking only after the server has verified the provider's signed webhook, and make that
     step idempotent, so a retry or a repeated webhook can't create a second booking.
   Buyer names and emails are personal data (GDPR): keep them out of browser storage, URLs and logs. */
window.EventzyCheckout = (() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const MAX = 10; // tickets per booking
  const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  const METHODS = { upi: 'UPI', card: 'Card', netbanking: 'Net banking' };

  // ---------- Stand-in for the server and payment provider ----------
  const wait = ms => new Promise(r => setTimeout(r, ms));
  const CODE = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ'; // no 0/O or 1/I, same format as the Bookings page
  const newId = () => 'EVZ-' + [...crypto.getRandomValues(new Uint8Array(6))].map(b => CODE[b % CODE.length]).join('');
  const api = {
    async createOrder({ event, qty, name, email }) {
      await wait(500);
      return { id: newId(), qty, name, email, amount: event.p * qty };
    },
    async pay(order, method, testResult) {
      await wait(1300);
      return { ok: testResult !== 'declined' };
    }
  };

  let dlg, form, inr, dateText, onBooked;
  let ev = null, n = 1, step = 'tickets', order = null, busy = false, run = 0;

  const maxQty = () => (ev.left == null ? MAX : Math.min(MAX, ev.left));
  const steps = () => (ev.p ? ['tickets', 'details', 'payment'] : ['tickets', 'details']);
  const TITLES = { tickets: 'Your order', details: 'Your details', payment: 'Payment', done: 'Booking confirmed' };
  const LABELS = { tickets: 'Tickets', details: 'Details', payment: 'Payment' };

  // ---------- Rendering ----------
  function setQty(v) {
    const max = maxQty();
    const was = n;
    n = Math.max(1, Math.min(max, v));
    if (n !== was) order = null; // the total changed, so an earlier order no longer applies
    $('n').textContent = n;
    $('minus').disabled = n <= 1;
    $('plus').disabled = n >= max;
    $('dMax').textContent = max ? `Up to ${max} per booking` : 'This event is sold out';
    $('tot').textContent = inr(ev.p * n);
  }
  function drawButton() {
    const go = $('go');
    go.disabled = busy || (step === 'tickets' && !maxQty());
    go.textContent = busy ? (step === 'payment' ? 'Processing payment…' : 'Please wait…')
      : step === 'tickets' ? (maxQty() ? 'Continue' : 'Sold out')
        : step === 'details' ? (ev.p ? 'Continue to payment' : 'Confirm booking')
          : `Pay ${inr(ev.p * n)}`;
  }
  function setBusy(v) {
    busy = v;
    form.setAttribute('aria-busy', String(v));
    form.querySelectorAll('fieldset').forEach(f => { f.disabled = v; });
    $('dBack').disabled = $('dX').disabled = v;
    drawButton();
  }
  function setStep(to, moveFocus = true) {
    step = to;
    const list = steps(), at = list.indexOf(to), done = to === 'done';
    $('dSheet').dataset.step = to;
    form.querySelectorAll('[data-panel]').forEach(p => { p.hidden = p.dataset.panel !== to; });
    $('dPayT').textContent = TITLES[to];
    $('dSteps').hidden = done;
    $('dSteps').innerHTML = list.map((s, k) => `<li${k === at ? ' aria-current="step"' : ''}${k < at ? ' class="past"' : ''}>${LABELS[s]}</li>`).join('');
    $('dBack').hidden = done || at === 0;
    $('dFoot').hidden = done;
    $('dMini').hidden = done || at === 0;
    $('payErr').hidden = true;
    if (to === 'payment') {
      $('sumQty').textContent = `${n} × ${inr(ev.p)}`;
      $('sumTo').textContent = $('bEmail').value.trim();
    }
    drawButton();
    $('dSheet').scrollTop = form.scrollTop = 0;
    if (moveFocus) $('dPayT').focus({ preventScroll: true });
  }

  // ---------- Details ----------
  const rules = {
    bName: v => (v ? '' : 'Enter your name.'),
    bEmail: v => (!v ? 'Enter your email address.' : EMAIL.test(v) ? '' : 'Enter an email like name@example.com.')
  };
  function check(id) {
    const el = $(id), msg = rules[id](el.value.trim()), err = $(id + 'Err');
    err.textContent = msg;
    err.hidden = !msg;
    if (msg) el.setAttribute('aria-invalid', 'true'); else el.removeAttribute('aria-invalid');
    return !msg;
  }
  function detailsOk() {
    const bad = Object.keys(rules).filter(id => !check(id));
    if (bad.length) $(bad[0]).focus();
    return !bad.length;
  }

  // ---------- Placing the booking ----------
  function fail(msg) {
    $('payErr').textContent = msg;
    $('payErr').hidden = false;
    $('payErr').scrollIntoView({ block: 'nearest' });
  }
  async function place() {
    const mine = ++run; // closing the sheet bumps `run`, so a late reply is ignored
    const paid = ev.p > 0;
    const method = form.elements.method.value;
    $('payErr').hidden = true;
    setBusy(true);
    try {
      // A retry after a declined payment reuses the same order.
      const o = order || await api.createOrder({ event: ev, qty: n, name: $('bName').value.trim(), email: $('bEmail').value.trim() });
      if (mine !== run) return;
      order = o;
      const res = paid ? await api.pay(o, method, $('testResult').value) : { ok: true };
      if (mine !== run) return;
      setBusy(false);
      if (!res.ok) { fail('Your payment was declined, so nothing was booked. Try again or choose another way to pay.'); $('go').focus(); return; }
      confirmed(o, paid ? METHODS[method] : null);
    } catch {
      if (mine !== run) return;
      setBusy(false);
      fail('Something went wrong and your booking wasn’t completed. Please try again.');
    }
  }
  function confirmed(o, method) {
    if (ev.left != null) ev.left = Math.max(0, ev.left - o.qty);
    $('okId').textContent = o.id;
    $('okEvent').textContent = ev.t;
    $('okWhen').textContent = `${dateText(ev)}, ${ev.time}`;
    $('okVenue').textContent = ev.v;
    $('okName').textContent = o.name;
    $('okQty').textContent = o.qty;
    $('okPaid').textContent = method ? `${inr(o.amount)} · ${method}` : 'Free';
    // Clear personal details, so the next person at a shared computer doesn't see them.
    $('bName').value = $('bEmail').value = '';
    order = null;
    setStep('done');
    onBooked(ev);
  }

  // ---------- Calendar file ----------
  // Reads "8:00 PM" or "10 AM – 7 PM". Event times are India time (UTC+5:30).
  function calendar() {
    const times = [...ev.time.matchAll(/(\d{1,2})(?::(\d{2}))?\s*(AM|PM)/gi)]
      .map(m => [(+m[1] % 12) + (/pm/i.test(m[3]) ? 12 : 0), +(m[2] || 0)]);
    const stamp = d => d.toISOString().replace(/[-:]|\.\d{3}/g, '');
    const at = ([h, min]) => stamp(new Date(Date.UTC(ev.date.getFullYear(), ev.date.getMonth(), ev.date.getDate(), h, min) - 330 * 60000));
    const esc = s => String(s).replace(/([\\;,])/g, '\\$1');
    const id = $('okId').textContent;
    const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Eventzy//Tickets//EN', 'BEGIN:VEVENT',
      `UID:${id}@eventzy.example`, `DTSTAMP:${stamp(new Date())}`, `DTSTART:${at(times[0])}`,
      ...(times[1] ? [`DTEND:${at(times[1])}`] : []),
      `SUMMARY:${esc(ev.t)}`, `LOCATION:${esc(ev.v)}`, `DESCRIPTION:Booking ${id}`, 'END:VEVENT', 'END:VCALENDAR'];
    const link = document.createElement('a');
    link.href = URL.createObjectURL(new Blob([lines.join('\r\n') + '\r\n'], { type: 'text/calendar;charset=utf-8' }));
    link.download = `eventzy-${id}.ics`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 1000);
  }

  // ---------- Setup ----------
  function init(opts) {
    ({ dlg, inr, dateText, onBooked } = opts);
    form = $('dForm');
    $('minus').addEventListener('click', () => setQty(n - 1));
    $('plus').addEventListener('click', () => setQty(n + 1));
    $('dBack').addEventListener('click', () => { const l = steps(); setStep(l[l.indexOf(step) - 1]); });
    Object.keys(rules).forEach(id => $(id).addEventListener('input', () => {
      order = null;
      if ($(id).getAttribute('aria-invalid') === 'true') check(id);
    }));
    form.addEventListener('submit', e => {
      e.preventDefault();
      if (busy) return;
      if (step === 'tickets') { if (maxQty()) setStep('details'); return; }
      if (step === 'details') { if (!detailsOk()) return; if (ev.p) setStep('payment'); else place(); return; }
      if (step === 'payment') place();
    });
    $('okCal').addEventListener('click', calendar);
    $('okPrint').addEventListener('click', () => window.print());
    $('okDone').addEventListener('click', () => dlg.close());
    $('dX').addEventListener('click', () => dlg.close());
    // A stray click outside shouldn't throw away a half-finished checkout.
    dlg.addEventListener('click', e => { if (e.target === dlg && (step === 'tickets' || step === 'done')) dlg.close(); });
    // Don't close mid-payment. Browsers may ignore preventDefault on 'cancel', so Esc is stopped at the key too.
    dlg.addEventListener('cancel', e => { if (busy) e.preventDefault(); });
    document.addEventListener('keydown', e => { if (busy && e.key === 'Escape') e.preventDefault(); }, true);
    dlg.addEventListener('close', () => { run++; if (busy) setBusy(false); });
  }
  function open(event) {
    ev = event;
    order = null;
    $('dPrice').textContent = inr(ev.p);
    $('dMini').textContent = `${ev.t} · ${dateText(ev)}, ${ev.time}`;
    $('testResult').value = 'success';
    Object.keys(rules).forEach(id => { $(id + 'Err').hidden = true; $(id).removeAttribute('aria-invalid'); });
    setQty(1);
    setStep('tickets', false);
  }
  return { init, open };
})();
