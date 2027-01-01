/* Eventzy — payouts: one per event, worked out from its ticket sales. Exposes Eventzy.payouts.
   Load after event-data.js. Money moves DAYS days after an event ends, less the platform fee.
   FEE and DAYS are placeholders for this preview, not agreed terms: change them here and every page follows.
   TODO(backend): GET /organizer/payouts. The server works out the amounts from settled payments and refunds;
   never trust figures from the browser. */
(() => {
  'use strict';
  const E = window.Eventzy;
  if (!E || !E.ready) return; // not signed in: common.js is redirecting
  const D = E.data;

  const FEE = 0.05; // share of gross sales
  const DAYS = 3;
  const STATUS = { paid: 'Paid', scheduled: 'Scheduled', selling: 'Still selling' };
  const CODE = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';

  const list = D.all.filter(e => e.status !== 'draft' && e.date && e.gross > 0).map(e => {
    const end = e.endDate || e.date;
    const due = new Date(end.getFullYear(), end.getMonth(), end.getDate() + DAYS);
    const fee = Math.round(e.gross * FEE);
    const r = D.rng('payout:' + e.id);
    return {
      id: 'PO-' + Array.from({ length: 6 }, () => CODE[Math.floor(r() * CODE.length)]).join(''),
      event: e, due, gross: e.gross, fee, net: e.gross - fee,
      status: due <= D.T0 ? 'paid' : end <= D.T0 ? 'scheduled' : 'selling'
    };
  }).sort((a, b) => b.due - a.due);

  E.payouts = { FEE, DAYS, STATUS, list };
})();
