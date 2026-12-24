/* Eventzy — My events: every event the organizer has, as cards, with search, status tabs and sorting.
   Events come from event-data.js (Eventzy.data), the same list the dashboard uses.
   "View metrics" opens the dashboard with that event selected (dashboard/index.html?event=<id>). */
(() => {
  'use strict';
  const E = window.Eventzy;
  if (!E || !E.ready) return; // not signed in: common.js is redirecting

  const $ = id => document.getElementById(id);
  const esc = E.esc;
  const D = E.data;

  $('createBtn').innerHTML = `${E.icon('add')}Create event`;
  $('searchIc').outerHTML = E.icon('search') || '';

  const state = { q: '', status: 'all', sort: 'added' };
  const TABS = [['all', 'All'], ['onsale', 'On sale'], ['draft', 'Drafts'], ['ended', 'Ended']];
  const NOUN = { all: 'events', onsale: 'events on sale', draft: 'drafts', ended: 'ended events' };

  // ---------- Formatting ----------
  const sameDay = (a, b) => a.toDateString() === b.toDateString();
  const added = d => {
    const yest = new Date(D.T0); yest.setDate(yest.getDate() - 1);
    if (sameDay(d, D.T0)) return 'Added today';
    if (sameDay(d, yest)) return 'Added yesterday';
    return 'Added ' + d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', ...(d.getFullYear() !== D.T0.getFullYear() && { year: 'numeric' }) });
  };
  const dateBlock = d => {
    if (!d) return '<b>—</b><span>Date<br>not set</span>';
    const yr = d.getFullYear() !== D.T0.getFullYear() ? ' ' + d.getFullYear() : '';
    return `<b>${d.getDate()}</b><span>${d.toLocaleDateString('en-IN', { weekday: 'short' })}<br>${d.toLocaleDateString('en-IN', { month: 'short' })}${yr}</span>`;
  };
  const place = e => [E.time12(e.time), e.city && e.venue !== 'Online' ? `${e.venue}, ${e.city}` : e.venue].filter(Boolean).join(' · ');
  const metricsUrl = e => `${E.url(E.PAGES.dashboard)}?event=${encodeURIComponent(e.id)}`;

  function card(e) {
    const img = D.imageOf(e);
    const cat = E.CAT[e.cat];
    const pct = e.cap ? Math.min(100, e.sold / e.cap * 100) : 0;
    const tid = 'ev-' + esc(e.id);
    return `<li><article class="ecard" aria-labelledby="${tid}">
      <div class="ecard-img">
        ${img ? `<img src="${img}" width="640" height="360" alt="" loading="lazy" decoding="async">` : E.icon(cat?.icon || 'cal')}
        <span class="pill ${e.status}">${D.STATUS[e.status]}</span>
        ${e.sample ? '<span class="ecard-tag">Sample</span>' : e.created ? `<span class="ecard-tag">${added(e.created)}</span>` : ''}
      </div>
      <div class="ecard-body">
        <div class="ecard-top"><div class="dblock">${dateBlock(e.date)}</div>${cat ? `<span class="kind">${E.icon(cat.icon)}${cat.name}</span>` : ''}</div>
        <h2 class="ecard-t" id="${tid}">${esc(e.title)}</h2>
        <p class="ecard-meta">${esc(place(e) || 'Time and place not set yet')}</p>
        <div class="ecard-sold"><span>${e.cap ? `<b>${E.num(e.sold)}</b> / ${E.num(e.cap)} sold` : e.status === 'draft' ? 'Not on sale yet' : 'No tickets set up'}</span><span><b>${E.money(e.gross)}</b> gross</span></div>
        <span class="meter" aria-hidden="true"><i style="width:${pct}%"></i></span>
        <div class="ecard-foot">
          <span class="ecard-price">${D.priceRange(e)}</span>
          <a class="btn ghost sm" href="${metricsUrl(e)}">View metrics<span class="sr"> for ${esc(e.title)}</span></a>
        </div>
      </div>
    </article></li>`;
  }

  // ---------- Filter + sort ----------
  const matches = (e, term) => !term || [e.title, e.venue, e.city, E.CAT[e.cat]?.name].filter(Boolean).join(' ').toLowerCase().includes(term);
  const rank = Object.fromEntries(D.sorted.map((e, i) => [e.id, i]));
  const SORTS = {
    // Yours first, newest created first; then the samples in the dashboard's order.
    added: (a, b) => (!!a.sample - !!b.sample) || ((b.created || 0) - (a.created || 0)) || (rank[a.id] - rank[b.id]),
    // Upcoming soonest first, then undated drafts, then past events most recent first.
    date: (a, b) => {
      const g = e => (!e.date ? 1 : e.date >= D.T0 ? 0 : 2);
      return g(a) - g(b) || (g(a) === 2 ? b.date - a.date : g(a) === 0 ? a.date - b.date : 0) || a.title.localeCompare(b.title);
    },
    name: (a, b) => a.title.localeCompare(b.title, 'en', { sensitivity: 'base' })
  };

  function render() {
    const term = state.q.trim().toLowerCase();
    const found = D.all.filter(e => matches(e, term));
    const counts = { all: found.length, onsale: 0, draft: 0, ended: 0 };
    found.forEach(e => { counts[e.status]++; });
    $('stTabs').innerHTML = TABS.map(([k, label]) => `<button type="button" data-st="${k}" aria-pressed="${state.status === k}">${label}<span>${counts[k]}</span></button>`).join('');

    const shown = found.filter(e => state.status === 'all' || e.status === state.status).sort(SORTS[state.sort]);
    $('grid').innerHTML = shown.map(card).join('');
    $('grid').hidden = !shown.length;
    $('count').textContent = shown.length === D.all.length ? `${D.plural(shown.length, 'event')}` : `Showing ${shown.length} of ${D.plural(D.all.length, 'event')}`;

    const empty = $('empty');
    empty.hidden = shown.length > 0;
    if (shown.length) return;
    if (!D.all.length) {
      empty.innerHTML = `<p>You haven’t created any events yet.</p><a class="btn" href="${E.url(E.PAGES['create-event'])}">${E.icon('add')}Create your first event</a>`;
    } else if (term) {
      empty.innerHTML = `<p>No ${NOUN[state.status]} match “${esc(state.q.trim())}”.</p><button class="btn quiet sm" type="button" id="clearQ">Clear search</button>`;
    } else {
      empty.innerHTML = `<p>No ${NOUN[state.status]} right now.</p>`;
    }
  }

  $('q').addEventListener('input', e => { state.q = e.target.value; render(); });
  $('sort').addEventListener('change', e => { state.sort = e.target.value; render(); });
  $('stTabs').addEventListener('click', e => {
    const b = e.target.closest('[data-st]');
    if (!b) return;
    state.status = b.dataset.st;
    render();
    $('stTabs').querySelector(`[data-st="${state.status}"]`).focus();
  });
  $('empty').addEventListener('click', e => {
    if (e.target.id !== 'clearQ') return;
    state.q = '';
    $('q').value = '';
    render();
    $('q').focus();
  });

  render();
})();
