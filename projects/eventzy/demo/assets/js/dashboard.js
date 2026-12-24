/* Eventzy — organizer dashboard: today's live events, sales trend, breakdown and top events.
   The events and their daily sales come from event-data.js (Eventzy.data), shared with My events.
   ?event=<id> opens the dashboard with that event selected. */
(() => {
  'use strict';
  const E = window.Eventzy;
  if (!E || !E.ready) return; // not signed in: common.js is redirecting

  const $ = id => document.getElementById(id);
  const esc = E.esc;
  const { T0, dayAt, sum, all: ALL, byId, sorted, STATUS, fmtDay, fmtDate, plural, thumb, imageOf, where } = E.data;

  // ---------- State ----------
  const state = { range: 30, ev: 'all', metric: 'g', table: false, status: 'all', fresh: null, live: 0 };
  const scoped = () => (state.ev === 'all' ? ALL : [byId[state.ev]]);
  // Sum the events' daily sales for days-ago [from, from + len). Index 0 = most recent.
  function series(list, from, len) {
    const t = new Array(len).fill(0), g = new Array(len).fill(0);
    list.forEach(e => { for (let i = 0; i < len; i++) { t[i] += e.sales.t[from + i]; g[i] += e.sales.g[from + i]; } });
    return { t, g };
  }
  const show = (v, metric = state.metric) => (metric === 'g' ? E.money(v) : E.num(v));

  // Change against an earlier period: arrow, sign and color together, never color alone.
  function change(cur, prev) {
    if (!prev) return cur ? { cls: 'up', text: 'New', icon: '' } : { cls: 'flat', text: '—', icon: '' };
    const pct = Math.round((cur - prev) / prev * 100);
    if (!pct) return { cls: 'flat', text: '0%', icon: '' };
    return { cls: pct > 0 ? 'up' : 'down', text: `${pct > 0 ? '+' : '−'}${E.num(Math.abs(pct))}%`, icon: E.icon(pct > 0 ? 'up' : 'down') };
  }
  function delta(cur, prev, vs) {
    if (!prev) return `<p class="delta flat"><span>${cur ? `None ${vs.replace(/^vs /, 'in the ').replace('in the yesterday', 'yesterday')}` : 'No sales yet'}</span></p>`;
    const c = change(cur, prev);
    return `<p class="delta ${c.cls}">${c.icon}${c.text} <span>${vs}</span></p>`;
  }

  // ---------- Header + filters ----------
  const user = E.session.get();
  $('hello').textContent = `Welcome back, ${user.name}. Here’s how your events are selling.`;
  $('createBtn').innerHTML = `${E.icon('add')}Create event`;
  const DOWNLOAD = '<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4v11M7.5 11l4.5 4.5 4.5-4.5M4.5 19.5h15"/></svg>';
  const SHARE = '<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><circle cx="6" cy="12" r="2.5"/><circle cx="17.5" cy="5.5" r="2.5"/><circle cx="17.5" cy="18.5" r="2.5"/><path d="M8.2 10.8l7.1-4M8.2 13.2l7.1 4"/></svg>';
  const NEXT = '<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg>';
  $('exportBtn').innerHTML = `${DOWNLOAD}Export`;
  $('viewAll').innerHTML = `View all${NEXT}`;

  const evSel = $('evSel');
  evSel.innerHTML = `<option value="all">All events</option>` +
    ['onsale', 'draft', 'ended'].map(s => {
      const list = sorted.filter(e => e.status === s);
      return list.length ? `<optgroup label="${STATUS[s]}">${list.map(e => `<option value="${esc(e.id)}">${esc(e.title)}</option>`).join('')}</optgroup>` : '';
    }).join('');
  evSel.addEventListener('change', () => { state.ev = evSel.value; render(); });

  $('range').addEventListener('click', e => {
    const b = e.target.closest('button[data-r]');
    if (!b) return;
    state.range = +b.dataset.r;
    $('range').querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', String(x === b)));
    render();
    renderEvents();
  });

  // Jump to one event's figures (from the live card, the breakdown or the top events).
  function showEvent(id) {
    state.ev = id;
    evSel.value = id;
    render();
    document.querySelector('.filters').scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    evSel.focus({ preventScroll: true });
  }

  // ---------- CSV export ----------
  // Titles are typed by people: quote them, and defuse anything a spreadsheet would run as a formula.
  const cell = v => { const s = String(v); return `"${(/^[=+\-@\t\r]/.test(s) ? "'" + s : s).replace(/"/g, '""')}"`; };
  function exportCsv(list, name, days) {
    const rows = [['Date', 'Event', 'Tickets sold', 'Gross sales (INR)']];
    for (let i = days - 1; i >= 0; i--) {
      list.forEach(e => { if (e.sales.t[i]) rows.push([E.isoDate(dayAt(-i)), e.title, e.sales.t[i], e.sales.g[i]]); });
    }
    if (rows.length === 1) { E.toast(`No sales in the last ${days} days to export.`); return; }
    const blob = new Blob(['\ufeff' + rows.map(r => r.map(cell).join(',')).join('\r\n')], { type: 'text/csv;charset=utf-8' });
    const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'event';
    const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(blob), download: `eventzy-${slug}-last-${days}-days.csv` });
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    E.toast(`Exported ${name}, last ${days} days.`);
  }
  $('exportBtn').addEventListener('click', () => exportCsv(scoped(), state.ev === 'all' ? 'All events' : byId[state.ev].title, state.range));

  // ---------- Live card: events happening today, best seller of the day first ----------
  const at = (d, time) => { const [h, m] = time.split(':'); return new Date(d.getFullYear(), d.getMonth(), d.getDate(), +h, +m); };
  const isToday = e => e.status !== 'draft' && e.date && e.date <= T0 && (e.endDate || e.date) >= T0;
  const todays = ALL.filter(isToday).sort((a, b) =>
    b.sales.g[0] - a.sales.g[0] || b.sales.t[0] - a.sales.t[0] || (a.time || '').localeCompare(b.time || ''));
  // Nothing on today: show what's coming up instead, soonest first.
  const liveList = todays.length ? todays : sorted.filter(e => e.status === 'onsale' && e.date).slice(0, 5);

  // Where today's event is right now: before the doors, running, or over.
  function phase(e) {
    if (!todays.length) return { cls: 'next', badge: 'Up next', note: [fmtDate(e.date), e.time && E.time12(e.time)].filter(Boolean).join(' · ') };
    const now = new Date();
    const start = e.time ? at(e.date, e.time) : null;
    const stop = e.end ? at(e.endDate || e.date, e.end) : null;
    const hours = e.time ? E.time12(e.time) + (e.end ? ` – ${E.time12(e.end)}` : '') : 'All day';
    if (stop && now >= stop) return { cls: 'over', badge: 'Finished today', note: hours };
    if (start && now < start) {
      const min = Math.ceil((start - now) / 6e4), h = Math.floor(min / 60), m = min % 60;
      return { cls: '', badge: 'Live today', note: `${hours} · starts in ${[h && `${h}h`, m && `${m}m`].filter(Boolean).join(' ')}` };
    }
    return { cls: '', badge: start ? 'Live now' : 'Live today', note: hours };
  }

  // Small area line of the last 14 days, oldest on the left. The figures beside it carry the meaning.
  function spark(vals) {
    const v = vals.slice().reverse(), max = Math.max(...v);
    if (!max) return '';
    const pts = v.map((y, i) => `${(i / (v.length - 1) * 100).toFixed(1)},${(30 - y / max * 27).toFixed(1)}`);
    return `<svg class="spark" viewBox="0 0 100 32" preserveAspectRatio="none" aria-hidden="true"><path class="sp-a" d="M0,32 L${pts.join(' L')} L100,32 Z"/><path class="sp-l" d="M${pts.join(' L')}"/></svg>`;
  }

  function renderLive() {
    const box = $('live');
    if (!liveList.length) {
      box.innerHTML = `<div class="live-none"><p>No events today or coming up.</p><a class="btn" href="${E.url(E.PAGES['create-event'])}">${E.icon('add')}Create event</a></div>`;
      return;
    }
    const n = liveList.length, e = liveList[state.live], p = phase(e), img = imageOf(e);
    const tk = e.sales.t, gr = e.sales.g;
    const fill = e.cap ? Math.min(100, Math.round(e.sold / e.cap * 100)) : 0;
    const top = todays.length > 1 && state.live === 0 && gr[0] > 0;
    box.innerHTML = `
      <div class="hero">
        ${img ? `<img src="${img}" alt="">` : `<span class="hero-ph" aria-hidden="true">${E.icon(E.CAT[e.cat]?.icon || 'cal')}</span>`}
        <div class="hero-tags"><span class="badge ${p.cls}">${p.badge}</span>${top ? '<span class="badge best">Top seller today</span>' : ''}</div>
        <div class="hero-cap">
          <h2>${esc(e.title)}</h2>
          <p>${esc(where(e))}</p>
          <p id="liveNote">${esc(p.note)}</p>
          ${n > 1 ? `<div class="hero-nav" role="group" aria-label="${todays.length ? 'Today’s events' : 'Upcoming events'}">
            <button type="button" data-go="-1" aria-label="Previous event">${E.icon('back')}</button>
            <span>${state.live + 1} / ${n}</span>
            <button type="button" data-go="1" aria-label="Next event">${NEXT}</button></div>` : ''}
        </div>
      </div>
      <div class="tile"><p class="tile-l">Sales today</p><p class="tile-v">${E.money(gr[0])}</p>${delta(gr[0], gr[1], 'vs yesterday')}${spark(gr.slice(0, 14))}</div>
      <div class="tile"><p class="tile-l">Tickets today</p><p class="tile-v">${E.num(tk[0])}</p>${delta(tk[0], tk[1], 'vs yesterday')}${spark(tk.slice(0, 14))}</div>
      <div class="tile"><p class="tile-l">Seats filled</p><p class="tile-v">${e.cap ? fill + '%' : '—'}</p>
        <p class="delta flat"><span>${e.cap ? `${E.num(e.sold)} of ${E.num(e.cap)} · ${E.num(Math.max(0, e.cap - e.sold))} left` : 'No tickets yet'}</span></p><span class="meter" aria-hidden="true"><i style="width:${fill}%"></i></span></div>
      <div class="tile"><p class="tile-l">Total sales</p><p class="tile-v">${E.money(e.gross)}</p>
        <p class="delta flat"><span>${e.sold ? `${E.money(e.gross / e.sold)} average ticket` : 'No sales yet'}</span></p></div>
      <div class="acts">
        <button type="button" data-act="view">${E.icon('chart')}Metrics</button>
        <button type="button" data-act="share">${SHARE}Share</button>
        <button type="button" data-act="csv">${DOWNLOAD}Download</button>
        <a href="${E.url(E.PAGES.bookings)}?event=${encodeURIComponent(e.id)}">${E.icon('ticket')}Bookings</a>
      </div>
      <p class="sr" id="liveSay" aria-live="polite"></p>`;
  }

  async function share(e) {
    const text = [e.title, [fmtDay(e.date), e.time && E.time12(e.time)].filter(Boolean).join(', '), e.venue].filter(Boolean).join(' · ');
    try {
      if (navigator.share && matchMedia('(pointer: coarse)').matches) { await navigator.share({ title: e.title, text }); return; }
      await navigator.clipboard.writeText(text);
      E.toast('Event details copied.');
    } catch (err) {
      if (err.name !== 'AbortError') E.toast('Couldn’t copy the event details in this browser.');
    }
  }
  $('live').addEventListener('click', ev => {
    const go = ev.target.closest('[data-go]'), act = ev.target.closest('[data-act]');
    if (go) {
      const n = liveList.length, dir = go.dataset.go;
      state.live = (state.live + +dir + n) % n;
      renderLive();
      $('live').querySelector(`[data-go="${dir}"]`).focus({ preventScroll: true });
      const e = liveList[state.live];
      setTimeout(() => { $('liveSay').textContent = `${e.title}, ${phase(e).badge}. ${E.money(e.sales.g[0])} sales today.`; }, 100);
    }
    if (!act) return;
    const e = liveList[state.live];
    if (act.dataset.act === 'view') showEvent(e.id);
    if (act.dataset.act === 'share') share(e);
    if (act.dataset.act === 'csv') exportCsv([e], e.title, state.range);
  });
  // Keep the badge and countdown right while the page stays open, without rebuilding the buttons.
  setInterval(() => {
    if (!liveList.length) return;
    const p = phase(liveList[state.live]), badge = $('live').querySelector('.badge');
    badge.className = `badge ${p.cls}`;
    badge.textContent = p.badge;
    $('liveNote').textContent = p.note;
  }, 30000);

  // ---------- Trend headline ----------
  function renderKpis(list) {
    const R = state.range;
    const cur = series(list, 0, R), prev = series(list, R, R);
    const c = { t: sum(cur.t), g: sum(cur.g) }, p = { t: sum(prev.t), g: sum(prev.g) };
    const other = state.metric === 'g' ? 't' : 'g';
    const seats = state.ev === 'all' ? list.filter(e => e.status === 'onsale') : list;
    const sold = sum(seats.map(e => e.sold)), cap = sum(seats.map(e => e.cap));
    $('kpis').innerHTML = `
      <div><p class="big">${show(c[state.metric])}</p>${delta(c[state.metric], p[state.metric], `vs previous ${R} days`)}</div>
      <dl class="minis">
        <div><dt>${other === 't' ? 'Tickets sold' : 'Gross sales'}</dt><dd>${show(c[other], other)}</dd></div>
        <div><dt>Average ticket</dt><dd>${c.t ? E.money(c.g / c.t) : '—'}</dd></div>
        <div><dt>${state.ev === 'all' ? 'Seats filled, on sale' : 'Seats filled to date'}</dt><dd>${cap ? Math.round(sold / cap * 100) + '%' : '—'}</dd></div>
      </dl>`;
  }

  // ---------- Trend chart: this period above the line, the previous period below, on one scale ----------
  const plot = $('plot');
  const SPAN = { 7: 1, 30: 3, 90: 10 }; // days per bar, so every range has 7 to 10 bars
  const chart = { bars: [], active: null };

  function niceStep(raw) {
    const mag = 10 ** Math.floor(Math.log10(raw));
    return Math.max(1, [1, 2, 5, 10].map(m => m * mag).find(s => s >= raw));
  }
  const short = d => d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
  const span = (a, b) => (+a === +b ? fmtDay(a) : `${short(a)} – ${short(b)}`);
  const axis = v => (state.metric === 'g'
    ? '₹' + (v >= 1e5 ? +(v / 1e5).toFixed(1) + 'L' : v >= 1000 ? +(v / 1000).toFixed(1) + 'k' : v)
    : E.num(v));

  function renderChart(list) {
    const R = state.range, w = SPAN[R], n = R / w, m = state.metric;
    const cur = series(list, 0, R), prev = series(list, R, R);
    const part = (a, i) => sum(a.slice(i * w, (i + 1) * w));
    chart.bars = Array.from({ length: n }, (_, i) => ({
      from: dayAt(-(i + 1) * w + 1), to: dayAt(-i * w),
      pFrom: dayAt(-R - (i + 1) * w + 1), pTo: dayAt(-R - i * w),
      cur: { t: part(cur.t, i), g: part(cur.g, i) }, prev: { t: part(prev.t, i), g: part(prev.g, i) }
    })).reverse(); // oldest on the left
    chart.active = null;

    const hi = Math.max(...chart.bars.map(b => b.cur[m])), lo = Math.max(...chart.bars.map(b => b.prev[m]));
    const step = niceStep((hi + lo) / 4 || 1);
    const up = Math.max(1, Math.ceil(hi / step)), down = lo ? Math.ceil(lo / step) : 0;
    const all = (up + down) * step;
    const y = v => (v + down * step) / all * 100; // % from the bottom of the plot
    const ticks = Array.from({ length: up + down + 1 }, (_, i) => (i - down) * step);

    plot.innerHTML = `
      <div class="ya" aria-hidden="true">${ticks.map(v => `<span style="bottom:${y(v)}%">${axis(Math.abs(v))}</span>`).join('')}</div>
      <div class="pa">
        ${ticks.map(v => `<i class="gl${v ? '' : ' zero'}" style="bottom:${y(v)}%"></i>`).join('')}
        <div class="cols" aria-hidden="true">${chart.bars.map((b, i) => `<div class="col" data-i="${i}">
          ${b.cur[m] ? `<i class="bar" style="bottom:calc(${y(0)}% + 2px);height:max(3px,calc(${b.cur[m] / all * 100}% - 2px))"></i>` : ''}
          ${b.prev[m] ? `<i class="bar was" style="top:calc(${100 - y(0)}% + 2px);height:max(3px,calc(${b.prev[m] / all * 100}% - 2px))"></i>` : ''}</div>`).join('')}</div>
        ${hi || lo ? '' : `<p class="nodata">No sales in this period${state.ev === 'all' ? '' : ' for this event'}.</p>`}
        <div class="tip" hidden></div>
      </div>
      <div class="xa" aria-hidden="true">${chart.bars.map((b, i) => `<span${(n - 1 - i) % 2 && n > 7 ? ' class="alt"' : ''}>${R === 7 ? b.to.toLocaleDateString('en-IN', { weekday: 'short' }) : short(b.to)}</span>`).join('')}</div>`;
    $('legend').innerHTML = `<li><i class="key"></i>Last ${R} days</li><li><i class="key was"></i>Previous ${R} days</li>${w > 1 ? `<li class="legend-n">Each bar is ${w} days, ending on the date shown</li>` : ''}`;
    chart.y = y;
  }

  function setActive(i, announce) {
    chart.active = i;
    plot.querySelector('.col.on')?.classList.remove('on');
    const tip = plot.querySelector('.tip');
    if (!tip) return;
    if (i == null) { tip.hidden = true; return; }
    const col = plot.querySelectorAll('.col')[i], b = chart.bars[i], m = state.metric;
    col.classList.add('on');
    const c = change(b.cur[m], b.prev[m]);
    tip.innerHTML = `<span>${span(b.from, b.to)}</span><b><i class="key"></i>${show(b.cur[m])}</b>
      <span><i class="key was"></i>${show(b.prev[m])} · ${span(b.pFrom, b.pTo)}</span>`;
    tip.hidden = false;
    const pa = plot.querySelector('.pa'), half = tip.offsetWidth / 2;
    tip.style.left = Math.min(Math.max(col.offsetLeft + col.offsetWidth / 2, half), pa.clientWidth - half) + 'px';
    tip.style.top = Math.max(tip.offsetHeight - 24, pa.clientHeight * (1 - chart.y(b.cur[m]) / 100)) + 'px';
    if (announce) $('plotLive').textContent = `${span(b.from, b.to)}: ${show(b.cur[m])}${m === 't' ? ' tickets' : ''}. Previous period: ${show(b.prev[m])}. Change: ${c.text}.`;
  }
  const colAt = e => e.target.closest?.('.col');
  plot.addEventListener('pointermove', e => { const c = colAt(e); if (c) setActive(+c.dataset.i, false); });
  plot.addEventListener('pointerdown', e => { const c = colAt(e); if (c) setActive(+c.dataset.i, false); });
  // Lifting a finger also fires pointerleave: keep the tapped bar showing until focus moves away.
  plot.addEventListener('pointerleave', e => { if (e.pointerType !== 'touch' && document.activeElement !== plot) setActive(null); });
  plot.addEventListener('focus', () => { if (chart.active == null) setActive(chart.bars.length - 1, true); });
  plot.addEventListener('blur', () => setActive(null));
  plot.addEventListener('keydown', e => {
    const last = chart.bars.length - 1;
    const cur = chart.active ?? last;
    const to = { ArrowLeft: cur - 1, ArrowRight: cur + 1, Home: 0, End: last }[e.key];
    if (to === undefined) return;
    e.preventDefault();
    setActive(Math.min(last, Math.max(0, to)), true);
  });

  $('metric').addEventListener('change', e => { state.metric = e.target.value; render(); });

  // Table view: the same bars as numbers, newest first.
  const viewBtn = $('viewBtn');
  viewBtn.addEventListener('click', () => { state.table = !state.table; applyView(); });
  function applyView() {
    viewBtn.setAttribute('aria-pressed', String(state.table));
    viewBtn.innerHTML = `${E.icon(state.table ? 'bars' : 'table')}Table view`;
    plot.hidden = $('legend').hidden = state.table;
    $('dayTable').hidden = !state.table;
    if (!state.table) return;
    $('dayTable').innerHTML = `<table class="dtbl"><caption class="sr">Sales trend, ${esc($('chSub').textContent)}</caption>
      <thead><tr><th scope="col">Dates</th><th scope="col" class="num">Tickets</th><th scope="col" class="num">Gross</th><th scope="col" class="num">Previous gross</th></tr></thead>
      <tbody>${chart.bars.slice().reverse().map(b => `<tr><td>${span(b.from, b.to)}</td><td class="num">${E.num(b.cur.t)}</td><td class="num">${E.money(b.cur.g)}</td><td class="num">${E.money(b.prev.g)}</td></tr>`).join('')}</tbody></table>`;
  }

  // ---------- Breakdown: gross by event, or one event's ticket types ----------
  // The three biggest get their own bar; everything else is added together as "Others".
  function renderSide(list) {
    const R = state.range, side = $('side'), one = state.ev !== 'all';
    let rows;
    if (one) {
      const e = list[0];
      $('sideT').textContent = 'Sales by ticket type';
      $('sideSub').textContent = `To date · ${STATUS[e.status]}`;
      rows = e.tiers.map(t => ({ name: t.n, v: t.sold * t.p, note: t.cap && t.sold >= t.cap ? 'Sold out' : `${E.num(t.sold)} of ${E.num(t.cap)} sold` }));
    } else {
      $('sideT').textContent = 'Sales by event';
      $('sideSub').textContent = `Last ${R} days`;
      rows = ALL.map(e => ({ name: e.title, id: e.id, v: sum(e.sales.g.slice(0, R)), n: sum(e.sales.t.slice(0, R)) }))
        .filter(r => r.n > 0).map(r => ({ ...r, note: plural(r.n, 'ticket') }));
    }
    if (!rows.length) { side.innerHTML = `<p class="side-empty">${one ? 'No ticket types yet.' : `No sales in the last ${R} days.`}</p>`; return; }
    rows.sort((a, b) => b.v - a.v);
    if (rows.length > 4) {
      const rest = rows.splice(3);
      rows.push({ name: 'Others', v: sum(rest.map(r => r.v)), note: plural(rest.length, one ? 'ticket type' : 'event'), rest: true });
    }
    const total = sum(rows.map(r => r.v)), max = Math.max(...rows.map(r => r.v)) || 1;
    const shade = (r, i) => (r.rest ? 's4' : `s${i + 1}`);
    side.innerHTML = `
      <div class="split-l">
        <p class="big">${E.money(total)}</p>
        <ul>${rows.map((r, i) => {
          const inner = `<i class="key ${shade(r, i)}"></i><span class="split-n"><b>${esc(r.name)}</b><small>${esc(r.note)}</small></span><span class="split-v">${E.money(r.v)}</span>`;
          return `<li>${r.id ? `<button type="button" data-ev="${esc(r.id)}" title="Show this event’s figures">${inner}</button>` : `<div>${inner}</div>`}</li>`;
        }).join('')}</ul>
      </div>
      <div class="split-b" aria-hidden="true">${rows.map((r, i) => `<div><span>${total ? Math.round(r.v / total * 100) : 0}%</span><i class="${shade(r, i)}" style="--f:${(r.v / max).toFixed(4)}"></i></div>`).join('')}</div>`;
  }
  $('side').addEventListener('click', e => { const b = e.target.closest('[data-ev]'); if (b) showEvent(b.dataset.ev); });

  // ---------- Top events ----------
  const TOP = 5;
  function renderEvents() {
    const R = state.range;
    const counts = { all: ALL.length, onsale: 0, draft: 0, ended: 0 };
    ALL.forEach(e => { counts[e.status]++; });
    const tabs = [['all', 'All'], ['onsale', 'On sale'], ['draft', 'Drafts'], ['ended', 'Ended']];
    $('stTabs').innerHTML = tabs.map(([k, label]) => `<button type="button" data-st="${k}" aria-pressed="${state.status === k}">${label}<span>${counts[k]}</span></button>`).join('');
    $('evSub').textContent = `By gross sales, last ${R} days`;

    // An event that was just created has no sales yet: pin it on top so it's easy to find.
    const rows = sorted.filter(e => state.status === 'all' || e.status === state.status)
      .map(e => ({ e, g: sum(e.sales.g.slice(0, R)), t: sum(e.sales.t.slice(0, R)), pg: sum(e.sales.g.slice(R, 2 * R)) }))
      .sort((a, b) => (b.e.id === state.fresh) - (a.e.id === state.fresh) || b.g - a.g || b.t - a.t).slice(0, TOP);
    $('evRows').innerHTML = rows.map(({ e, g, t, pg }) => {
      const c = change(g, pg);
      return `<tr${e.id === state.fresh ? ' class="new"' : ''}>
        <td><button class="evn" type="button" data-ev="${esc(e.id)}" title="Show this event’s figures">${thumb(e)}<span><b>${esc(e.title)}</b><small>${isToday(e) ? 'Live today' : STATUS[e.status]}</small></span></button></td>
        <td class="c-date">${esc(fmtDate(e.date))}</td>
        <td class="num c-tix">${E.num(t)}</td>
        <td class="num">${E.money(g)}</td>
        <td class="num"><span class="grow ${c.cls}">${c.icon}${c.text}</span></td>
      </tr>`;
    }).join('');

    const empty = $('evEmpty');
    empty.hidden = rows.length > 0;
    document.querySelector('.tbl-wrap').hidden = !rows.length;
    if (!rows.length) {
      empty.innerHTML = state.status === 'all'
        ? `<p>You haven’t created any events yet.</p><a class="btn" href="${E.url(E.PAGES['create-event'])}">${E.icon('add')}Create your first event</a>`
        : `<p>No ${tabs.find(t => t[0] === state.status)[1].toLowerCase()} events right now.</p>`;
    }
  }
  $('stTabs').addEventListener('click', e => {
    const b = e.target.closest('[data-st]');
    if (!b) return;
    state.status = b.dataset.st;
    renderEvents();
    $('stTabs').querySelector(`[data-st="${state.status}"]`).focus();
  });
  $('evRows').addEventListener('click', e => { const b = e.target.closest('[data-ev]'); if (b) showEvent(b.dataset.ev); });

  // ---------- Render ----------
  function render() {
    const list = scoped();
    $('chSub').textContent = `Last ${state.range} days · ${state.ev === 'all' ? 'All events' : byId[state.ev].title}`;
    renderKpis(list);
    renderChart(list);
    renderSide(list);
    applyView();
  }

  // Coming back from Create event: confirm, and highlight the new row.
  const q = new URLSearchParams(location.search);
  const created = byId[q.get('created')];
  if (created) {
    state.fresh = created.id;
    E.toast(created.status === 'draft' ? `“${created.title}” is saved as a draft.` : `“${created.title}” is published.`);
  }
  // Coming from My events → "View metrics": open with that event selected.
  const picked = byId[q.get('event')];
  if (picked) { state.ev = picked.id; evSel.value = picked.id; }
  if (q.has('created') || q.has('event')) history.replaceState(null, '', location.pathname);

  renderLive();
  render();
  renderEvents();
})();
