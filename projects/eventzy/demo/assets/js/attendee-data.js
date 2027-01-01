/* Eventzy — attendees: one per ticket on every confirmed booking, and who has arrived. Exposes Eventzy.door.
   Load after booking-data.js. A ticket code is its booking ID plus the ticket's number: EVZ-7K2MPQ-2.
   Arrivals for the sample events are made up. Check-ins made on the Attendees page are kept in this browser
   for the day, as ticket codes only: no names or emails.
   TODO(backend): GET /organizer/events/:id/attendees, and POST /check-ins with the ticket code. The server must
   decide whether a code is valid and make check-in idempotent, so two doors can't let the same ticket in twice. */
(() => {
  'use strict';
  const E = window.Eventzy;
  if (!E || !E.ready) return; // not signed in: common.js is redirecting
  const D = E.data;
  const now = new Date();
  const TODAY = E.isoDate(D.T0);

  // open = happening today, so people can be checked in; past = over; early = still to come.
  const phase = e => (e.status === 'ended' ? 'past' : e.status === 'onsale' && e.date && e.date <= D.T0 ? 'open' : 'early');

  const store = E.store('checkins');
  const kept = store.get();
  // ticket code → time checked in, or 0 when a check-in was undone
  const marks = kept && kept.day === TODAY && kept.marks && typeof kept.marks === 'object' ? kept.marks : {};

  // Most people arrive in the half hour around the start, and about one in ten doesn't come.
  function arrival(b, r) {
    const [h, m] = (b.event.time || '18:00').split(':');
    const d = b.event.date;
    const at = new Date(d.getFullYear(), d.getMonth(), d.getDate(), +h, +m - 35 + Math.round((r() + r()) * 32));
    return at < b.at ? new Date(+b.at + 5 * 6e4) : at;
  }
  const lists = new Map();
  function tickets(e) {
    if (lists.has(e.id)) return lists.get(e.id);
    const ph = phase(e);
    const list = E.bookings.filter(b => b.event === e && b.status === 'confirmed').flatMap(b => {
      const r = D.rng('door:' + b.id); // seeded per booking, so it doesn't depend on the order of the list
      const came = r() < 0.92, at = arrival(b, r);
      return Array.from({ length: b.qty }, (_, i) => {
        const code = `${b.id}-${i + 1}`;
        let inAt = ph !== 'early' && came && (i === 0 || r() < 0.95) ? at : null;
        if (ph === 'open') {
          if (inAt > now) inAt = null;
          if (code in marks) inAt = marks[code] ? new Date(marks[code]) : null;
        }
        return { code, no: i + 1, booking: b, event: e, name: i ? `Guest of ${b.name}` : b.name, inAt };
      });
    });
    lists.set(e.id, list);
    return list;
  }
  // Check a ticket in, or undo it. Returns false if the browser couldn't save it (it still counts until reload).
  function mark(t, on) {
    t.inAt = on ? new Date() : null;
    marks[t.code] = on ? +t.inAt : 0;
    try { store.set({ day: TODAY, marks }); return true; } catch { return false; }
  }

  E.door = { phase, tickets, mark };
})();
