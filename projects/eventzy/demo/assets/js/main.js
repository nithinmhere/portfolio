{
  const $ = s => document.querySelector(s);
  const $$ = s => [...document.querySelectorAll(s)];

  // Line icons (24px grid, stroked with currentColor)
  const I = {
    music: '<path d="M9 18V6l11-2.5v12.2"/><path d="M9 10l11-2.5"/><circle cx="6" cy="18" r="3"/><circle cx="17" cy="15.7" r="3"/>',
    masks: '<path d="M13.5 6.2V3.6c-3.3-1.5-6.7-1.5-10 0v5.6c0 3.6 2.2 6.4 5 6.4.6 0 1.2-.1 1.7-.4"/><path d="M6.2 7.6h.01M10.8 7.2h.01"/><path d="M6.4 11.6c1-.9 2.6-1 3.6-.2"/><path d="M10.5 9.6c3.3-1.5 6.7-1.5 10 0v5.6c0 3.6-2.2 6.4-5 6.4s-5-2.8-5-6.4z"/><path d="M13.3 13.4h.01M17.7 13.4h.01"/><path d="M13.6 16.8c1.1 1 2.7 1 3.8 0"/>',
    pad: '<path d="M7 6h10a4 4 0 0 1 3.9 3.2l.9 5A3 3 0 0 1 18.9 18c-.9 0-1.7-.4-2.2-1.1L15.5 15h-7l-1.2 1.9A2.7 2.7 0 0 1 5.1 18a3 3 0 0 1-2.9-3.8l.9-5A4 4 0 0 1 7 6z"/><path d="M7 10v3M5.5 11.5h3M15.5 10.5h.01M17.5 12.5h.01"/>',
    pizza: '<path d="M4.5 4.5l15.5 8.2c-2.6 4.6-7.4 7.6-12.6 7.8z"/><path d="M17.3 11.3c-2.1 3.6-5.9 6-10 6.3"/><circle cx="9" cy="9.5" r=".9"/><circle cx="12.3" cy="12.4" r=".9"/><circle cx="8.3" cy="14" r=".9"/>',
    meet: '<rect x="6" y="3" width="12" height="9" rx="2"/><circle cx="12" cy="6.6" r="1.6"/><path d="M9.6 12c.5-1.3 1.3-2 2.4-2s1.9.7 2.4 2"/><circle cx="5" cy="16" r="1.8"/><circle cx="12" cy="16" r="1.8"/><circle cx="19" cy="16" r="1.8"/><path d="M2 21c.5-1.6 1.6-2.5 3-2.5s2.5.9 3 2.5M9 21c.5-1.6 1.6-2.5 3-2.5s2.5.9 3 2.5M16 21c.5-1.6 1.6-2.5 3-2.5s2.5.9 3 2.5"/>',
    frame: '<rect x="3" y="3.5" width="18" height="14" rx="2"/><path d="M3.5 14.5l5-5 4 4 2.5-2.5 5.5 5.5"/><circle cx="15.5" cy="8" r="1.5"/><path d="M9 21h6M12 17.5V21"/>'
  };
  const svg = (k, cls = 'i') => `<svg class="${cls}" viewBox="0 0 24 24" aria-hidden="true">${I[k]}</svg>`;

  const cats = [
    { id: 'concerts', name: 'Concerts', one: 'Concert', icon: 'music' },
    { id: 'dramas', name: 'Dramas', one: 'Theatre', icon: 'masks' },
    { id: 'hobbies', name: 'Hobbies', one: 'Workshop', icon: 'pad' },
    { id: 'food', name: 'Food Events', one: 'Food', icon: 'pizza' },
    { id: 'meetings', name: 'Meetings', one: 'Meetup', icon: 'meet' },
    { id: 'exhibitions', name: 'Exhibitions', one: 'Exhibition', icon: 'frame' }
  ];
  const C = Object.fromEntries(cats.map(c => [c.id, c]));

  // Sample events. d = days from today, or 'sat' / 'sun' for the coming weekend.
  const ev = [
    { t: 'Midnight Static — live', cat: 'concerts', d: 0, time: '8:00 PM', v: 'The Loft', p: 799, left: 14, kw: 'live music gig band indie', img: 'midnight-static' },
    { t: 'The Last Train Home', cat: 'dramas', d: 1, time: '7:30 PM', v: 'Blackbox Theatre', p: 450, kw: 'theatre play drama', img: 'last-train-home' },
    { t: 'Product Builders Meetup', cat: 'meetings', d: 1, time: '6:30 PM', v: 'Hub 21 Cowork', p: 0, kw: 'tech networking talks startup', img: 'builders-meetup' },
    { t: 'Pottery for Beginners', cat: 'hobbies', d: 2, time: '11:00 AM', v: 'Clay Studio 9', p: 1200, left: 6, kw: 'workshop craft clay pottery', img: 'pottery' },
    { t: 'Light & Shadow photo show', cat: 'exhibitions', d: 0, time: '10 AM – 7 PM', v: 'Gallery Eleven', p: 0, kw: 'art photography gallery', img: 'photo-show' },
    { t: 'Street Food Night Market', cat: 'food', d: 'sat', time: '5:00 PM', v: 'Old Mill Grounds', p: 0, kw: 'night market street food stalls', img: 'night-market' },
    { t: 'Soul Under the Lights', cat: 'concerts', d: 'sat', time: '9:00 PM', v: 'Northside Courtyard', p: 1499, kw: 'live music soul r&b singer', img: 'soul-lights' },
    { t: 'Board Game Social', cat: 'hobbies', d: 'sun', time: '3:00 PM', v: 'Dice & Co. Café', p: 250, kw: 'games board games social', img: 'board-games' },
    { t: 'Improv Night', cat: 'dramas', d: 'sun', time: '8:00 PM', v: 'The Loft', p: 350, kw: 'theatre comedy improv stand-up', img: 'improv' },
    { t: 'Coastal Kitchen Supper Club', cat: 'food', d: 5, time: '8:00 PM', v: 'Saltwater Kitchen', p: 2200, left: 9, kw: 'dinner supper club seafood', img: 'supper-club' },
    { t: 'Founders Breakfast', cat: 'meetings', d: 4, time: '8:30 AM', v: 'Hub 21 Cowork', p: 300, kw: 'startup networking breakfast', img: 'founders-breakfast' },
    { t: 'Indie Art Fair', cat: 'exhibitions', d: 'sat', time: '11:00 AM', v: 'Old Mill Grounds', p: 150, kw: 'art fair prints zines illustration', img: 'art-fair' }
  ];

  // Booking sheet copy, keyed by img. Sample text: replace with the organizer's own description.
  const details = {
    'midnight-static': ['Loud guitars, low ceilings and a room that sings every word back.', ['A full live set from Midnight Static', 'An intimate room, close to the stage', 'Indie and guitar-led sound']],
    'last-train-home': ['Two strangers, one platform and a play that unfolds in real time.', ['A two-hander told in real time', 'A small theatre with the audience close to the action', 'A story about chance meetings']],
    'builders-meetup': ['An evening for people who make products, with short talks and plenty of time to meet each other.', ['Short talks from people building products', 'Open networking after the talks', 'Designers, engineers and founders in one room']],
    'pottery': ['Get your hands in the clay and learn the basics at a relaxed, beginner-friendly pace.', ['A guided introduction to working with clay', 'Time to shape a piece of your own', 'A small group, no experience needed']],
    'photo-show': ['A photography exhibition about what light reveals and what shadow keeps back.', ['A curated set of photographs', 'Walk through at your own pace', 'Drop in any time during opening hours']],
    'night-market': ['Follow the smoke. Street stalls, shared tables and live grills.', ['Street food stalls to explore', 'Dishes cooked in front of you', 'Shared tables for groups. Food is sold separately']],
    'soul-lights': ['An open-air evening of slow-burning soul under warm courtyard lights.', ['Live soul and R&B vocals', 'An open-air courtyard setting', 'A slower, late-evening mood']],
    'board-games': ['A friendly afternoon of board games. Come with friends or join a table when you arrive.', ['Games for new and regular players', 'Join a table if you come alone', 'A relaxed café setting']],
    'improv': ['No script and no safety net. You shout it out, they make it up.', ['Scenes built from audience suggestions', 'A different show every time', 'Quick, unscripted comedy']],
    'supper-club': ['One long table, a coastal menu and good company until late.', ['A seafood-led coastal menu', 'Shared seating at one long table', 'An unhurried evening']],
    'founders-breakfast': ['Start the day with other founders, swapping notes over breakfast before work begins.', ['Breakfast with other founders', 'Informal conversation, no pitches', 'An early start that leaves the day free']],
    'art-fair': ['Prints, zines and illustration from independent artists, all in one place.', ['Independent artists and makers', 'Prints, zines and illustration to browse', 'A chance to meet the people behind the work']]
  };

  // Dates are worked out from the viewer's local today, so "this week" stays true.
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const dow = today.getDay();
  const sat = dow === 6 ? 0 : 6 - dow;
  const sun = dow === 0 ? 0 : sat + 1;
  ev.forEach((e, i) => {
    e.i = i;
    e.off = e.d === 'sat' ? sat : e.d === 'sun' ? sun : e.d;
    e.date = new Date(today.getFullYear(), today.getMonth(), today.getDate() + e.off);
  });
  const byDate = [...ev].sort((a, b) => a.off - b.off);

  const wd = d => d.toLocaleDateString('en-IN', { weekday: 'short' });
  const mon = d => d.toLocaleDateString('en-IN', { month: 'short' });
  const rel = e => e.off === 0 ? 'Today' : e.off === 1 ? 'Tomorrow' : d2(e.date);
  const d2 = d => d.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' });
  const inr = n => n ? '₹' + n.toLocaleString('en-IN') : 'Free';
  const isWeekend = e => e.off <= sun && (e.date.getDay() === 0 || e.date.getDay() === 6);
  const dateBlock = e => `<div class="date"><b>${e.date.getDate()}</b><span>${e.off === 0 ? '<em>Today</em>' : e.off === 1 ? 'Tomorrow' : wd(e.date)}<br>${mon(e.date)}</span></div>`;

  // Categories
  const cats$ = $('#cats');
  cats$.innerHTML = cats.map(c => {
    const n = ev.filter(e => e.cat === c.id).length;
    return `<button class="cat" type="button" data-c="${c.id}" aria-pressed="false"><span class="tile">${svg(c.icon)}</span><span><b>${c.name}</b><small>${n} this week</small></span></button>`;
  }).join('');

  // Featured fan. Blurbs are sample copy; order here is the order in the carousel.
  const picks = [
    ['midnight-static', 'Loud guitars, low ceilings and a room that sings every word back.'],
    ['last-train-home', 'Two strangers, one platform and a play that unfolds in real time.'],
    ['soul-lights', 'An open-air evening of slow-burning soul under warm courtyard lights.', 'assets/hero-spotlight.jpg'],
    ['night-market', 'Follow the smoke. Street stalls, shared tables and live grills.'],
    ['improv', 'No script and no safety net. You shout it out, they make it up.'],
    ['supper-club', 'One long table, a coastal menu and good company until late.']
  ].map(([img, blurb, photo = `assets/events/${img}.jpg`]) => ({ ...ev.find(e => e.img === img), blurb, photo }));
  const slides = $('#slides'), dots = $('#dots'), fan = $('#fan');
  let at = 0;
  slides.innerHTML = picks.map((e, k) => `<article class="slide" data-k="${k}">
      <button class="peek" type="button" aria-label="Show ${e.t}"><img src="${e.photo}" alt="" draggable="false"></button>
      <div class="pick">
        <div class="pickin">
          <div class="bigword" aria-hidden="true">${C[e.cat].one}<br>${e.off === 0 ? 'Tonight' : e.date.toLocaleDateString('en-IN', { weekday: 'long' })}</div>
          <div class="shot"><img src="${e.photo}" alt="" draggable="false"><span>${rel(e)}</span><span>${e.time}</span><h3>${e.t}</h3></div>
          <p>${e.blurb}</p>
          <p class="cost">${inr(e.p)}</p>
        </div>
        <button class="go" type="button" data-book="${e.i}" aria-label="Book ${e.t}"><svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 18.500C8 14 13 10 20 6.500M11.500 5.500c3 1.500 6 1.700 8.500 1-1.500 2.500-2.200 5.500-1.700 9"/></svg></button>
      </div>
    </article>`).join('');
  dots.innerHTML = picks.map((e, k) => `<button type="button" data-k="${k}" aria-label="${e.t}"></button>`).join('');
  function show(k, announce) {
    const len = picks.length;
    at = (k + len) % len;
    [...slides.children].forEach((s, m) => {
      const p = (m - at + len + 2) % len - 2; // -2..2 are visible, the rest wait behind
      s.dataset.p = p > 2 ? 'off' : p;
      s.querySelector('.peek').inert = p === 0;
      s.querySelector('.pick').inert = p !== 0;
    });
    [...dots.children].forEach((d, m) => d.setAttribute('aria-current', String(m === at)));
    if (announce) $('#fanStatus').textContent = `${picks[at].t}, ${rel(picks[at])}, ${picks[at].time}`;
  }
  let downX = null, swiped = false;
  fan.addEventListener('pointerdown', e => { downX = e.clientX; swiped = false; });
  window.addEventListener('pointerup', e => {
    if (downX === null) return;
    const dx = e.clientX - downX;
    downX = null;
    if (Math.abs(dx) > 40) { swiped = true; setTimeout(() => { swiped = false; }); show(at + (dx < 0 ? 1 : -1), true); }
  });
  window.addEventListener('pointercancel', () => { downX = null; });
  // A swipe that ends on a card must not also count as a click on it.
  fan.addEventListener('click', e => { if (swiped) { e.stopPropagation(); e.preventDefault(); swiped = false; } }, true);
  fan.addEventListener('click', e => {
    const b = e.target.closest('.peek, .dots button');
    if (!b) return;
    show(+(b.dataset.k ?? b.parentElement.dataset.k), true);
    if (b.matches('.peek')) slides.children[at].querySelector('.go').focus({ preventScroll: true });
  });
  fan.addEventListener('keydown', e => {
    const step = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
    if (!step) return;
    e.preventDefault();
    const onDot = e.target.closest('.dots');
    show(at + step, true);
    (onDot ? dots.children[at] : slides.children[at].querySelector('.go')).focus({ preventScroll: true });
  });
  show(0);

  // Events
  let cat = null, when = 'all', all = false;
  const week = $('#events'), prev = $('#prev'), next = $('#next');
  const grid = $('#grid'), empty = $('#empty'), moreBtn = $('#moreBtn'), q = $('#q'), clearCat = $('#clearCat');

  const cardRow = e => `<span class="price">${inr(e.p)}${e.left ? ` <span class="left">· ${e.left} left</span>` : ''}</span><button class="btn sm ghost" type="button" data-book="${e.i}"${e.left === 0 ? ' disabled' : ''}>${e.left === 0 ? 'Sold out' : 'Book'}</button>`;
  const card = e => {
    const c = C[e.cat];
    return `<article class="ev">
      <img class="evimg" src="assets/events/${e.img}.jpg" width="900" height="600" alt="" loading="lazy" decoding="async">
      <div class="evtop">${dateBlock(e)}<span class="kind">${svg(c.icon)}${c.one}</span></div>
      <h3>${e.t}</h3>
      <p class="meta">${e.time} · ${e.v}</p>
      <div class="row">${cardRow(e)}</div>
    </article>`;
  };

  // Rail arrows: dimmed at either end, hidden when every card already fits.
  function ends() {
    const room = grid.scrollWidth - grid.clientWidth;
    $('#arrows').hidden = room < 8;
    prev.disabled = grid.scrollLeft < 8;
    next.disabled = grid.scrollLeft > room - 8;
  }
  const slide = dir => {
    const one = grid.firstElementChild;
    if (one) grid.scrollBy({ left: dir * 2 * (one.offsetWidth + 20), behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' });
  };
  prev.addEventListener('click', () => slide(-1));
  next.addEventListener('click', () => slide(1));
  grid.addEventListener('scroll', ends, { passive: true });
  window.addEventListener('resize', ends);

  function draw() {
    const term = q.value.trim().toLowerCase();
    const list = byDate.filter(e =>
      (!cat || e.cat === cat) &&
      (when === 'all' || (when === 'today' && e.off === 0) || (when === 'weekend' && isWeekend(e)) || (when === 'free' && !e.p)) &&
      (!term || [e.t, e.v, C[e.cat].name, C[e.cat].one, e.kw].join(' ').toLowerCase().includes(term)));
    grid.innerHTML = list.map(card).join('');
    grid.scrollLeft = 0;
    week.classList.toggle('all', all);
    empty.hidden = list.length > 0;
    if (!list.length) empty.textContent = term ? `No events match “${q.value.trim()}” here yet. Try another search or category.` : 'Nothing on for this filter yet. Try another day or category.';
    moreBtn.hidden = !list.length || (!all && list.length <= 4);
    moreBtn.textContent = all ? 'Show as a row' : `Show all ${list.length} events`;
    ends();
    $$('.cat').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.c === cat)));
    $$('#chips [data-w]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.w === when)));
    clearCat.hidden = !cat;
    if (cat) clearCat.textContent = `${C[cat].name} ✕`;
  }

  const toEvents = () => $('#events').scrollIntoView({ block: 'start' });

  cats$.addEventListener('click', ev2 => {
    const b = ev2.target.closest('.cat');
    if (!b) return;
    cat = cat === b.dataset.c ? null : b.dataset.c;
    draw();
    if (cat) toEvents();
  });
  $('#chips').addEventListener('click', e => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b === clearCat) cat = null; else when = b.dataset.w;
    draw();
  });
  moreBtn.addEventListener('click', () => { all = !all; draw(); if (!all) toEvents(); });
  q.addEventListener('input', () => draw());
  $('#find').addEventListener('submit', e => { e.preventDefault(); draw(); toEvents(); });
  $('#city').addEventListener('change', e => { $('#cityName').textContent = e.target.value; });
  $$('.trend button').forEach(b => b.addEventListener('click', () => { q.value = b.dataset.q; cat = null; when = 'all'; draw(); toEvents(); }));

  // Booking sheet. Event details are filled in here; the order and payment steps are in checkout.js.
  const dlg = $('#dlg');
  const fullDate = e => e.date.toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long' });
  const availability = e => e.left === 0 ? 'Sold out' : e.left ? `${e.left} ticket${e.left === 1 ? '' : 's'} left` : 'Available';
  const checkout = window.EventzyCheckout;
  checkout.init({
    dlg, inr, dateText: fullDate,
    // Show the new ticket count in the sheet and on the event's card.
    onBooked(e) {
      $('#dAvail').textContent = availability(e);
      const row = grid.querySelector(`[data-book="${e.i}"]`)?.closest('.row');
      if (row) row.innerHTML = cardRow(e);
    }
  });
  function openBook(i) {
    const e = ev[i], c = C[e.cat], [about, expect] = details[e.img];
    $('#dImg').src = `assets/events/${e.img}.jpg`;
    $('#dP').innerHTML = `${dateBlock(e)}<span class="kind">${svg(c.icon)}${c.one}</span>`;
    $('#dT').textContent = e.t;
    $('#dAbout').textContent = about;
    $('#dDay').textContent = fullDate(e);
    $('#dTime').textContent = e.time;
    $('#dVenue').textContent = e.v;
    $('#dAvail').textContent = availability(e);
    $('#dList').replaceChildren(...expect.map(t => Object.assign(document.createElement('li'), { textContent: t })));
    checkout.open(e);
    if (dlg.showModal) dlg.showModal(); else dlg.setAttribute('open', '');
    $('#dSheet').scrollTop = $('#dInfo').scrollTop = 0;
  }
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-book]');
    if (b) openBook(+b.dataset.book);
  });

  // Find an organizer. Sample listings: replace with real organizers from your backend.
  const types = [['wedding', 'a wedding'], ['party', 'a birthday or private party'], ['corporate', 'a company event'], ['live', 'a concert or live show'], ['workshop', 'a workshop or class'], ['market', 'an exhibition or market']];
  const cities = [...$('#city').options].map(o => o.value);
  const orgs = [
    { n: 'Marigold & Co.', does: ['wedding', 'party'], in: ['Bengaluru', 'Hyderabad', 'Chennai'], max: 1000, img: 'supper-club', b: 'Weddings and long-table dinners, from décor to the last dance.' },
    { n: 'Northlight Events', does: ['corporate', 'workshop'], in: ['Bengaluru', 'Mumbai', 'Pune'], max: 500, img: 'builders-meetup', b: 'Launches, conferences and team days with stage and AV handled.' },
    { n: 'Loud Room Live', does: ['live', 'party'], in: ['Bengaluru', 'Mumbai', 'Delhi'], max: 1000, img: 'midnight-static', b: 'Gigs and live shows, including artists, sound and lighting.' },
    { n: 'Small Hours Studio', does: ['party', 'workshop'], in: ['Bengaluru', 'Pune', 'Chennai'], max: 50, img: 'board-games', b: 'Birthdays, game nights and small gatherings that feel personal.' },
    { n: 'Open Stall Collective', does: ['market', 'live'], in: ['Bengaluru', 'Delhi', 'Hyderabad'], max: 1000, img: 'night-market', b: 'Food markets, fairs and pop-ups, with stallholders and permits.' },
    { n: 'White Wall Projects', does: ['market', 'corporate'], in: ['Mumbai', 'Delhi', 'Bengaluru'], max: 200, img: 'art-fair', b: 'Exhibitions and brand showcases, designed and installed.' },
    { n: 'Saffron Table', does: ['wedding', 'party', 'corporate'], in: ['Delhi', 'Mumbai', 'Hyderabad', 'Pune'], max: 500, img: 'founders-breakfast', b: 'Hosted meals and receptions built around the food.' },
    { n: 'Handmade Hours', does: ['workshop'], in: ['Bengaluru', 'Chennai', 'Hyderabad', 'Delhi'], max: 50, img: 'pottery', b: 'Hands-on craft sessions for friends, schools and teams.' }
  ];
  const hType = $('#hType'), hCity = $('#hCity'), hSize = $('#hSize');
  hType.innerHTML = types.map(([v, l]) => `<option value="${v}">${l}</option>`).join('');
  hCity.insertAdjacentHTML('beforeend', cities.map(c => `<option>${c}</option>`).join(''));
  function drawOrgs() {
    const list = orgs.filter(o => o.does.includes(hType.value) && (!hCity.value || o.in.includes(hCity.value)) && o.max >= +hSize.value);
    $('#hCount').textContent = list.length ? `${list.length} organizer${list.length > 1 ? 's' : ''} for this event` : 'No organizers match yet. Try another city or guest count';
    $('#orgs').innerHTML = list.map(o => `<li>
      <img src="assets/events/${o.img}.jpg" width="900" height="600" alt="" loading="lazy" decoding="async">
      <div class="oinfo"><h3>${o.n}</h3><p>${o.b}</p><p class="meta">Up to ${o.max.toLocaleString('en-IN')} guests · ${o.in.join(', ')}</p>
      <button class="btn sm" type="button" data-hire="${orgs.indexOf(o)}" aria-label="Contact ${o.n}">Contact</button></div>
    </li>`).join('');
  }
  $('#brief').addEventListener('change', drawOrgs);
  $('#brief').addEventListener('submit', e => e.preventDefault());
  $('#city').addEventListener('change', e => { hCity.value = e.target.value; drawOrgs(); });
  drawOrgs();

  const reqDlg = $('#reqDlg');
  $('#hire').addEventListener('click', e => {
    const b = e.target.closest('[data-hire]');
    if (!b) return;
    const o = orgs[b.dataset.hire];
    $('#rT').textContent = o ? `Contact ${o.n}` : 'Describe your event';
    $('#rM').textContent = [hType, hCity, hSize].map(s => s.selectedOptions[0].textContent).join(' · ').replace(/^./, c => c.toUpperCase());
    const d = today;
    $('#rDate').min = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    $('#rNote').hidden = true;
    if (reqDlg.showModal) reqDlg.showModal(); else reqDlg.setAttribute('open', '');
  });
  $('#rX').addEventListener('click', () => reqDlg.close());
  reqDlg.addEventListener('click', e => { if (e.target === reqDlg) reqDlg.close(); });
  // TODO: send to your backend with the chosen organizer. Validate and rate-limit there too.
  $('#rForm').addEventListener('submit', e => {
    e.preventDefault();
    const note = $('#rNote');
    note.textContent = 'Requests aren’t connected yet in this design preview, so this wasn’t sent.';
    note.hidden = false;
  });

  // Organizer dashboard (sample figures)
  const daily = [8, 12, 30, 26, 18, 15, 22, 19, 14, 24, 31, 27, 36, 30];
  const peak = Math.max(...daily);
  $('#bars').innerHTML = daily.map((v, k) => `<i style="height:${(v / peak * 100).toFixed(1)}%" title="${v} tickets, ${13 - k === 0 ? 'today' : (13 - k) + ' days ago'}"></i>`).join('');
  const tiers = [
    { n: 'Early bird', p: 999, sold: 100, cap: 100 },
    { n: 'General', p: 1499, sold: 180, cap: 250 },
    { n: 'VIP', p: 2999, sold: 32, cap: 50 }
  ];
  $('#tiers').innerHTML = tiers.map(t => `<div class="tier${t.sold >= t.cap ? ' out' : ''}"><span><b>${t.n}</b> <em>· ${inr(t.p)}</em></span><em>${t.sold >= t.cap ? 'Sold out' : `${t.sold} / ${t.cap}`}</em><i class="meter"><i style="width:${t.sold / t.cap * 100}%"></i></i></div>`).join('');
  const soul = ev.find(e => e.t === 'Soul Under the Lights');
  $('#dDate').textContent = d2(soul.date);
  $('#dLeft').textContent = soul.off === 0 ? 'Today' : soul.off === 1 ? 'Tomorrow' : `In ${soul.off} days`;

  // Contact form. The browser checks required fields and the email format before this runs.
  // TODO: send to your backend. Validate and rate-limit there too, and escape the message wherever it is shown.
  $('#cform').addEventListener('submit', e => {
    e.preventDefault();
    const note = $('#cNote');
    note.textContent = 'This form isn’t connected to an inbox yet, so your message wasn’t sent.';
    note.hidden = false;
  });

  $('#yr').textContent = now.getFullYear();
  draw();
}

// Phone and tablet menu: opens the main links under the header.
(() => {
  const btn = document.getElementById('navBtn'), nav = document.getElementById('mainNav');
  if (!btn || !nav) return;
  const set = open => { nav.classList.toggle('open', open); btn.setAttribute('aria-expanded', String(open)); };
  const isOpen = () => nav.classList.contains('open');
  btn.addEventListener('click', () => set(!isOpen()));
  nav.addEventListener('click', e => { if (e.target.closest('a')) set(false); });
  document.addEventListener('click', e => { if (isOpen() && !e.target.closest('.top')) set(false); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && isOpen()) { set(false); btn.focus(); } });
})();
