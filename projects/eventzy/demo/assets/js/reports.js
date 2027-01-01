/* Eventzy — Reports: when people book, how many tickets they take, how they pay, and how events compare.
   Every bar and event is a filter for the rest of the page. A chart ignores its own filter, so the other
   bars stay visible to switch to.
   TODO(backend): replace with totals from the API, e.g. GET /organizer/reports?from=&event=&group=lead,
   so the browser never has to download every booking. */
(() => {
  'use strict';
  const E = window.Eventzy;
  if (!E || !E.ready) return; // not signed in: common.js is redirecting

  const $ = id => document.getElementById(id);
  const esc = E.esc;
  const D = E.data, DOOR = E.door;
  const midnight = d => new Date(d.getFullYear(), d.getMonth(), d.getDate());
  const daysBetween = (a, b) => Math.round((b - a) / 864e5);

  // ---------- What can be filtered ----------
  const LEAD = [[0, 'Same day'], [3, '1–3 days'], [7, '4–7 days'], [14, '1–2 weeks'], [28, '2–4 weeks'], [Infinity, 'Over 4 weeks']];
  const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  const FULL = { Mon: 'Monday', Tue: 'Tuesday', Wed: 'Wednesday', Thu: 'Thursday', Fri: 'Friday', Sat: 'Saturday', Sun: 'Sunday' };
  const DIMS = {
    lead: { opts: LEAD.map(x => x[1]), of: b => LEAD.find(([max]) => daysBetween(midnight(b.at), b.event.date) <= max)[1],
      chip: v => (v === 'Same day' ? 'Booked on the day' : `Booked ${v.toLowerCase()} ahead`),
      say: (v, p) => `${p}% of tickets are booked ${v === 'Same day' ? 'on the day' : v.toLowerCase() + ' ahead'}` },
    day: { opts: DAYS, of: b => DAYS[(b.at.getDay() + 6) % 7], chip: v => `Booked on a ${FULL[v]}`, say: v => `${FULL[v]} is the busiest, by tickets` },
    size: { opts: ['1', '2', '3', '4'], of: b => String(b.qty), label: v => D.plural(+v, 'ticket'), chip: v => `${D.plural(+v, 'ticket')} per booking`, say: (v, p) => `${p}% of tickets are sold in ${v === '1' ? 'single-ticket bookings' : `bookings of ${v}`}` },
    pay: { opts: ['UPI', 'Card'], of: b => b.paid, chip: v => `Paid by ${v}`, say: (v, p) => `${p}% of tickets are paid for by ${v === 'UPI' ? v : 'card'}` }
  };
  // Work each booking's groups out once.
  const ALL = E.bookings.map(b => ({ b, ev: b.event.id, ago: daysBetween(midnight(b.at), D.T0), ...Object.fromEntries(Object.keys(DIMS).map(k => [k, DIMS[k].of(b)])) }));
  const turnedUp = new Map(); // booking → tickets checked in
  D.all.filter(e => DOOR.phase(e) === 'past').forEach(e => DOOR.tickets(e).forEach(t => { if (t.inAt) turnedUp.set(t.booking, (turnedUp.get(t.booking) || 0) + 1); }));

  const state = { range: 90, ev: null, lead: null, day: null, size: null, pay: null, sort: 'gross', desc: true };
  const KEYS = ['ev', ...Object.keys(DIMS)];
  const filtered = except => ALL.filter(x => x.ago < state.range && KEYS.every(k => k === except || !state[k] || x[k] === state[k]));
  const ok = x => x.b.status === 'confirmed';

  function totals(list) {
    const good = list.filter(ok), past = good.filter(x => DOOR.phase(x.b.event) === 'past');
    const tix = D.sum(good.map(x => x.b.qty)), gross = D.sum(good.map(x => x.b.amount)), pastTix = D.sum(past.map(x => x.b.qty));
    return {
      n: good.length, tix, gross, avg: good.length ? gross / good.length : null,
      off: list.length - good.length, offPct: list.length ? (list.length - good.length) / list.length * 100 : null,
      turnout: pastTix ? D.sum(past.map(x => turnedUp.get(x.b) || 0)) / pastTix * 100 : null
    };
  }

  // ---------- Controls ----------
  $('export').innerHTML = `${E.icon('down')}Export CSV`;
  const evSel = $('evSel');
  evSel.innerHTML = '<option value="">All events</option>' + ['onsale', 'ended'].map(s => {
    const list = D.sorted.filter(e => e.status === s);
    return list.length ? `<optgroup label="${D.STATUS[s]}">${list.map(e => `<option value="${esc(e.id)}">${esc(e.title)}</option>`).join('')}</optgroup>` : '';
  }).join('');
  const asked = D.byId[new URLSearchParams(location.search).get('event')];
  if (asked && asked.status !== 'draft') state.ev = asked.id;

  // ---------- Render ----------
  const dash = (v, f) => (v == null ? '—' : f(v));
  const pct = v => `${Math.round(v)}%`;
  function renderStats() {
    const t = totals(filtered());
    $('stats').innerHTML = [
      ['Gross sales', E.money(t.gross)],
      ['Tickets', E.num(t.tix), D.plural(t.n, 'booking')],
      ['Average booking', dash(t.avg, E.money)],
      ['Cancelled', dash(t.offPct, v => v.toFixed(1) + '%'), t.off ? D.plural(t.off, 'booking') : ''],
      ['Turnout', dash(t.turnout, pct), 'past events']
    ].map(([l, v, s]) => `<div class="bk-stat"><p>${l}</p><b>${v}</b>${s ? `<span>${s}</span>` : ''}</div>`).join('');
    return t;
  }

  function renderChart(key) {
    const dim = DIMS[key], sums = Object.fromEntries(dim.opts.map(o => [o, 0]));
    filtered(key).filter(ok).forEach(x => { sums[x[key]] += x.b.qty; });
    const vals = dim.opts.map(o => sums[o]), all = D.sum(vals), max = Math.max(...vals) || 1;
    const top = dim.opts[vals.indexOf(Math.max(...vals))];
    $(key + 'Sub').textContent = all ? dim.say(top, Math.round(sums[top] / all * 100)) : 'No tickets with these filters';
    const side = key === 'day' ? 'height' : 'width';
    $(key).classList.toggle('picked', !!state[key]);
    $(key).innerHTML = dim.opts.map((o, i) => `<li><button type="button" data-k="${key}" data-v="${esc(o)}" aria-pressed="${state[key] === o}">
      <span class="rp-name">${esc(dim.label ? dim.label(o) : o)}</span>
      <span class="rp-track" aria-hidden="true"><i style="${side}:${vals[i] ? Math.max(1.5, vals[i] / max * 100) : 0}%"></i></span>
      <span class="rp-val">${E.num(vals[i])}<span class="sr"> tickets,</span> <small>${all ? pct(vals[i] / all * 100) : '0%'}</small></span></button></li>`).join('');
  }

  const COLS = [['title', 'Event'], ['tix', 'Tickets', E.num], ['gross', 'Gross', E.money], ['avg', 'Average booking', E.money], ['offPct', 'Cancelled', v => v.toFixed(1) + '%'], ['turnout', 'Turnout', pct]];
  function eventRows() {
    const groups = new Map();
    filtered('ev').forEach(x => { if (!groups.has(x.ev)) groups.set(x.ev, []); groups.get(x.ev).push(x); });
    const dir = state.desc ? -1 : 1, k = state.sort;
    return [...groups].map(([id, list]) => ({ id, e: D.byId[id], title: D.byId[id].title, ...totals(list) })).sort((a, b) => {
      if (k === 'title') return dir * a.title.localeCompare(b.title);
      if (a[k] == null || b[k] == null) return (a[k] == null) - (b[k] == null); // no figure yet: always last
      return dir * (a[k] - b[k]);
    });
  }
  function renderTable() {
    const rows = eventRows();
    $('heads').innerHTML = COLS.map(([k, l], i) => `<th scope="col"${i ? ' class="num"' : ''}${state.sort === k ? ` aria-sort="${state.desc ? 'descending' : 'ascending'}"` : ''}><button type="button" data-sort="${k}">${l}${E.icon(state.sort === k && !state.desc ? 'up' : 'down')}</button></th>`).join('');
    $('rows').innerHTML = rows.map(r => `<tr${state.ev === r.id ? ' data-on' : ''}>
      <td><button class="rp-pick" type="button" data-k="ev" data-v="${esc(r.id)}" aria-pressed="${state.ev === r.id}">${D.thumb(r.e)}<b>${esc(r.title)}</b></button></td>
      ${COLS.slice(1).map(([k, , f]) => `<td class="num">${dash(r[k], f)}</td>`).join('')}</tr>`).join('');
    $('table').hidden = !rows.length;
    $('empty').hidden = rows.length > 0;
    $('empty').innerHTML = ALL.length ? '<p>No bookings match these filters.</p><button class="btn quiet sm" type="button" data-clear>Clear filters</button>' : '<p>No bookings yet. Your report fills in as people book.</p>';
    $('export').disabled = !rows.length;
  }

  function renderChips() {
    const on = Object.keys(DIMS).filter(k => state[k]);
    $('chips').innerHTML = on.map(k => `<li><button type="button" data-off="${k}"><span class="sr">Remove filter: </span>${esc(DIMS[k].chip(state[k]))}${E.icon('x')}</button></li>`).join('');
    $('chips').hidden = !on.length;
  }

  function render(announce) {
    $('range').querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', String(+b.dataset.r === state.range)));
    evSel.value = state.ev || '';
    renderChips();
    const t = renderStats();
    Object.keys(DIMS).forEach(renderChart);
    renderTable();
    if (announce) $('say').textContent = `Report updated: ${D.plural(t.tix, 'ticket')}, ${E.money(t.gross)}.`;
  }

  // ---------- Events ----------
  $('range').addEventListener('click', e => {
    const b = e.target.closest('[data-r]');
    if (b) { state.range = +b.dataset.r; render(true); }
  });
  evSel.addEventListener('change', () => { state.ev = evSel.value || null; render(true); });
  // Any bar or event: filter by it, or stop filtering if it's already picked.
  $('main').addEventListener('click', e => {
    const pick = e.target.closest('[data-k]'), off = e.target.closest('[data-off]'), sort = e.target.closest('[data-sort]');
    if (pick) {
      const { k, v } = pick.dataset;
      state[k] = state[k] === v ? null : v;
      render(true);
      document.querySelector(`[data-k="${k}"][data-v="${CSS.escape(v)}"]`)?.focus({ preventScroll: true });
    } else if (off) {
      state[off.dataset.off] = null;
      render(true);
      ($('chips').querySelector('button') || evSel).focus({ preventScroll: true });
    } else if (sort) {
      const k = sort.dataset.sort;
      state.desc = state.sort === k ? !state.desc : k !== 'title';
      state.sort = k;
      renderTable();
      $('heads').querySelector(`[data-sort="${k}"]`).focus({ preventScroll: true });
    } else if (e.target.closest('[data-clear]')) {
      KEYS.forEach(k => { state[k] = null; });
      render(true);
      evSel.focus();
    }
  });

  $('export').addEventListener('click', () => {
    const rows = eventRows().filter(r => !state.ev || r.id === state.ev);
    if (!rows.length) { E.toast('There’s nothing to export with these filters.'); return; }
    const r1 = v => (v == null ? '' : Math.round(v * 10) / 10);
    const on = Object.keys(DIMS).filter(k => state[k]).map(k => DIMS[k].chip(state[k]));
    E.csv(`eventzy-report-last-${state.range}-days.csv`, [['Event', 'Tickets', 'Bookings', 'Gross (INR)', 'Average booking (INR)', 'Cancelled (%)', 'Turnout (%)'],
      ...rows.map(r => [r.title, r.tix, r.n, r.gross, r1(r.avg), r1(r.offPct), r1(r.turnout)]),
      [], ['Bookings made in', `Last ${state.range} days`], ...(on.length ? [['Filtered by', on.join('; ')]] : [])]);
    E.toast(`Exported ${D.plural(rows.length, 'event')}, last ${state.range} days.`);
  });

  render();
})();
