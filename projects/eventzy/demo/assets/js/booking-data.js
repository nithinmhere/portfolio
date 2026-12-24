/* Eventzy — bookings for the organizer's events. Exposes Eventzy.bookings, newest first.
   Load after event-data.js. The buyers are invented (example.com addresses), and the bookings are
   built from each sample event's ticket types and daily sales, so confirmed bookings add up to
   the same tickets and gross sales as the dashboard and My events.
   TODO(backend): replace with GET /organizer/bookings (searched, filtered and paged on the server).
   Bookings hold personal data: return only this organizer's, and don't keep them in browser storage. */
(() => {
  'use strict';
  const E = window.Eventzy;
  if (!E || !E.ready) return; // not signed in: common.js is redirecting
  const D = E.data;

  const FIRST = ['Aarav', 'Aditi', 'Arjun', 'Bhavna', 'Chetan', 'Deepa', 'Farah', 'Gaurav', 'Harini', 'Imran', 'Isha', 'Jai', 'Kabir', 'Kavya', 'Leela', 'Manav', 'Meera', 'Neel', 'Nisha', 'Omar', 'Priya', 'Rahul', 'Riya', 'Sana', 'Tara', 'Varun', 'Yash', 'Zoya'];
  const LAST = ['Bose', 'Chopra', 'Das', 'Fernandes', 'Gupta', 'Iyer', 'Joshi', 'Kapoor', 'Khan', 'Mehta', 'Menon', 'Nair', 'Patel', 'Rao', 'Reddy', 'Shah', 'Sharma', 'Singh', 'Thomas', 'Verma'];
  const CODE = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ'; // no 0/O or 1/I, so IDs are easy to read out
  const now = new Date();
  const used = new Set();

  function forEvent(e) {
    if (!e.sample || !e.sold) return [];
    const r = D.rng('bookings:' + e.id);
    const pick = a => a[Math.floor(r() * a.length)];
    const left = e.tiers.map(t => t.sold);
    const out = [];

    function make(ago, tier, qty, status) {
      const at = D.dayAt(-ago);
      // Bookings happen between 8 am and 10 pm, never later than now or than the event's start.
      let from = 8 * 60, to = 22 * 60;
      if (at.getTime() === e.date.getTime()) to = Math.min(to, +e.time.slice(0, 2) * 60);
      if (ago === 0) to = Math.min(to, now.getHours() * 60 + now.getMinutes());
      if (to <= from) from = 0;
      at.setMinutes(Math.floor(from + r() * Math.max(0, to - from)));
      const first = pick(FIRST), last = pick(LAST);
      let id;
      do id = 'EVZ-' + Array.from({ length: 6 }, () => pick(CODE)).join(''); while (used.has(id));
      used.add(id);
      out.push({
        id, event: e, at, status, qty,
        name: `${first} ${last}`,
        email: `${first}.${last}${Math.floor(r() * 90) + 10}@example.com`.toLowerCase(),
        tier: tier.n, price: tier.p, amount: tier.p * qty,
        paid: r() < 0.68 ? 'UPI' : 'Card'
      });
    }
    // Early bird tickets go first; after that, buyers choose in proportion to what each type sold.
    function chooseTier() {
      if (e.tiers[0].n === 'Early bird' && left[0]) return 0;
      let x = r() * D.sum(left);
      const i = left.findIndex(n => (x -= n) < 0);
      return i < 0 ? left.findIndex(n => n > 0) : i;
    }
    for (let ago = D.HISTORY - 1; ago >= 0; ago--) {
      let n = e.sales.t[ago];
      while (n > 0) {
        const i = chooseTier();
        const want = [1, 2, 2, 2, 3, 4][Math.floor(r() * 6)];
        const qty = Math.min(want, n, left[i]);
        left[i] -= qty;
        n -= qty;
        make(ago, e.tiers[i], qty, 'confirmed');
      }
    }
    // Cancelled bookings are extra: their seats went back on sale, so they aren't in the sold count.
    const days = out.map(b => Math.round((D.T0 - new Date(b.at.getFullYear(), b.at.getMonth(), b.at.getDate())) / 864e5));
    for (let k = Math.round(out.length * 0.05); k > 0; k--) make(pick(days), pick(e.tiers), 1 + Math.floor(r() * 2), 'cancelled');
    return out;
  }

  E.bookings = D.all.flatMap(forEvent).sort((a, b) => b.at - a.at);
})();
