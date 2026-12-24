/* Eventzy — the organizer's events, shared by the dashboard and My events. Exposes Eventzy.data.
   The list holds the events created on the Create event page (kept in this browser) and
   sample events. The samples' figures are made up and come out the same on every visit.
   TODO(backend): replace SAMPLE, salesFor() and the browser store with the organizer's events and
   daily sales from the API, e.g. GET /organizer/events and GET /organizer/sales?from=&to=&event= */
(() => {
  'use strict';
  const E = window.Eventzy;
  if (!E || !E.ready) return; // not signed in: common.js is redirecting

  const HISTORY = 180; // days of daily sales kept, so the widest range (90) has a previous period too
  const T0 = E.today();
  const dayAt = off => new Date(T0.getFullYear(), T0.getMonth(), T0.getDate() + off);
  const sum = a => a.reduce((x, y) => x + y, 0);

  // ---------- Sample events hosted by this organizer ----------
  // Two of them always happen today, so the dashboard's live card has something to show.
  // off = event day relative to today; open = days ago tickets went on sale.
  const SAMPLE = [
    { id: 's-soul', title: 'Soul Under the Lights', cat: 'concerts', off: 3, time: '21:00', venue: 'Northside Courtyard', img: 'soul-lights', open: 40,
      tiers: [{ n: 'Early bird', p: 999, sold: 100, cap: 100 }, { n: 'General', p: 1499, sold: 180, cap: 250 }, { n: 'VIP', p: 2999, sold: 32, cap: 50 }] },
    { id: 's-static', title: 'Midnight Static — live', cat: 'concerts', off: 0, time: '20:00', end: '23:00', venue: 'The Loft', img: 'midnight-static', open: 30,
      tiers: [{ n: 'General', p: 799, sold: 146, cap: 180 }] },
    { id: 's-improv', title: 'Improv Night', cat: 'dramas', off: 12, time: '20:00', venue: 'The Loft', img: 'improv', open: 21,
      tiers: [{ n: 'Standard', p: 350, sold: 64, cap: 120 }, { n: 'Front row', p: 600, sold: 18, cap: 30 }] },
    { id: 's-pottery', title: 'Pottery for Beginners', cat: 'hobbies', off: 0, time: '11:00', end: '14:00', venue: 'Clay Studio 9', img: 'pottery', open: 14,
      tiers: [{ n: 'Workshop seat', p: 1200, sold: 14, cap: 20 }] },
    { id: 's-founders', title: 'Founders Breakfast', cat: 'meetings', off: 30, time: '08:30', venue: 'Hub 21 Cowork', img: 'founders-breakfast', draft: true,
      tiers: [{ n: 'Breakfast pass', p: 300, sold: 0, cap: 60 }] },
    { id: 's-supper', title: 'Coastal Kitchen Supper Club', cat: 'food', off: -24, time: '20:00', venue: 'Saltwater Kitchen', img: 'supper-club', open: 70,
      tiers: [{ n: 'Dinner seat', p: 2200, sold: 48, cap: 48 }] },
    { id: 's-photo', title: 'Light & Shadow photo show', cat: 'exhibitions', off: -45, time: '10:00', venue: 'Gallery Eleven', img: 'photo-show', open: 85,
      tiers: [{ n: 'Entry', p: 150, sold: 410, cap: 500 }] },
    { id: 's-games', title: 'Board Game Social', cat: 'hobbies', off: -120, time: '15:00', venue: 'Dice & Co. Café', img: 'board-games', open: 150,
      tiers: [{ n: 'Table seat', p: 250, sold: 180, cap: 200 }] }
  ];

  // Seeded random numbers, so the made-up daily sales are the same on every visit.
  function rng(seed) {
    let a = [...seed].reduce((h, c) => Math.imul(h ^ c.charCodeAt(0), 16777619), 2166136261) >>> 0;
    return () => {
      a = (a + 0x6D2B79F5) >>> 0;
      let t = Math.imul(a ^ (a >>> 15), a | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  // Split a whole number across weights so the parts add up exactly (largest remainder).
  function allocate(total, weights) {
    const W = sum(weights);
    if (!W || !total) return weights.map(() => 0);
    const raw = weights.map(w => total * w / W);
    const out = raw.map(Math.floor);
    raw.map((r, i) => [r - out[i], i]).sort((a, b) => b[0] - a[0])
      .slice(0, total - sum(out)).forEach(([, i]) => { out[i]++; });
    return out;
  }
  // Daily tickets (t) and gross (g), indexed by days ago. Sales build towards the event day.
  function salesFor(e) {
    const t = new Array(HISTORY).fill(0), g = new Array(HISTORY).fill(0);
    if (!e.sold || !e.open) return { t, g };
    const close = Math.max(0, -e.off);
    const from = Math.min(e.open, HISTORY - 1);
    const n = from - close + 1;
    const r = rng(e.id);
    const w = Array.from({ length: n }, (_, k) => {
      const p = n > 1 ? k / (n - 1) : 1;
      return (0.35 + 1.8 * p * p) * (0.55 + 0.9 * r()) + (k === 0 ? 1.4 : 0); // + launch-day bump
    });
    const tk = allocate(e.sold, w);
    const gr = allocate(e.gross, tk);
    tk.forEach((v, k) => { t[from - k] = v; g[from - k] = gr[k]; });
    return { t, g };
  }

  // ---------- Events created in this browser ----------
  const COVER = /^data:image\/jpeg;base64,[A-Za-z0-9+/]+=*$/;
  const mine = E.events.all().map(u => {
    const created = new Date(u.createdAt);
    return {
      id: u.id,
      title: String(u.title),
      cat: E.CAT[u.cat] ? u.cat : null,
      date: E.parseDate(u.date),
      time: u.time,
      endDate: E.parseDate(u.endDate),
      end: u.endTime,
      venue: u.mode === 'online' ? 'Online' : String(u.venue || ''),
      city: u.mode === 'online' ? '' : String(u.city || ''),
      cover: typeof u.cover === 'string' && COVER.test(u.cover) ? u.cover : null,
      draft: u.status === 'draft',
      created: isNaN(created) ? null : created,
      tiers: (Array.isArray(u.tiers) ? u.tiers : []).map(t => ({ n: String(t.n || 'Ticket'), p: Math.max(0, +t.p || 0), sold: 0, cap: Math.max(0, +t.cap || 0) }))
    };
  });

  const ALL = [...mine, ...SAMPLE.map(s => ({ ...s, sample: true }))].map(e => {
    const date = e.date !== undefined ? e.date : dayAt(e.off);
    const ev = {
      ...e, date,
      status: e.draft ? 'draft' : date && (e.endDate || date) < T0 ? 'ended' : 'onsale',
      sold: sum(e.tiers.map(t => t.sold)),
      cap: sum(e.tiers.map(t => t.cap)),
      gross: sum(e.tiers.map(t => t.sold * t.p))
    };
    ev.sales = salesFor(ev);
    return ev;
  });
  const byId = Object.fromEntries(ALL.map(e => [e.id, e]));

  const STATUS = { onsale: 'On sale', draft: 'Draft', ended: 'Ended' };
  const ORDER = { onsale: 0, draft: 1, ended: 2 };
  // On sale (soonest first), then drafts, then ended (most recent first).
  const sorted = [...ALL].sort((a, b) =>
    ORDER[a.status] - ORDER[b.status] ||
    (a.status === 'ended' ? (b.date - a.date) : ((a.date || Infinity) - (b.date || Infinity))));

  // ---------- Formatting ----------
  const fmtDay = d => d.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' });
  const fmtDate = d => {
    if (!d) return 'Date not set';
    const off = Math.round((d - T0) / 864e5);
    if (off === 0) return 'Today';
    if (off === 1) return 'Tomorrow';
    return d.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short', ...(d.getFullYear() !== T0.getFullYear() && { year: 'numeric' }) });
  };
  const plural = (n, w) => `${E.num(n)} ${w}${n === 1 ? '' : 's'}`;
  // Picture for an event: its uploaded cover, a sample photo, or nothing.
  const imageOf = e => e.cover || (e.img ? E.url(`assets/events/${e.img}.jpg`) : null);
  const thumb = e => imageOf(e)
    ? `<img class="thumb" src="${imageOf(e)}" width="60" height="42" alt="" loading="lazy" decoding="async">`
    : `<span class="thumb ph" aria-hidden="true">${E.icon(E.CAT[e.cat]?.icon || 'cal')}</span>`;
  const where = e => [E.CAT[e.cat]?.name, e.venue].filter(Boolean).join(' · ');
  // "Free", "₹799", "From ₹999" or "Free – ₹1,499".
  const priceRange = e => {
    if (!e.tiers.length) return 'No tickets yet';
    const ps = e.tiers.map(t => t.p), lo = Math.min(...ps), hi = Math.max(...ps);
    return !hi ? 'Free' : !lo ? `Free – ${E.money(hi)}` : lo === hi ? E.money(lo) : `From ${E.money(lo)}`;
  };

  E.data = { HISTORY, T0, dayAt, sum, rng, all: ALL, byId, sorted, STATUS, fmtDay, fmtDate, plural, imageOf, thumb, where, priceRange };
})();
