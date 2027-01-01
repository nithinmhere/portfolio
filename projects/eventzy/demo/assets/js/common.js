/* Eventzy — shared script for the login page and every signed-in page.
   Load it in <head> WITHOUT defer: the sign-in check below must run before the page paints.
   It exposes window.Eventzy (session, saved events, helpers, icons) to the page scripts,
   and builds the sidebar into any page that has <aside id="sidebar">. */
(() => {
  'use strict';

  // Site root, worked out from this file's own address (assets/js/common.js),
  // so links are right from any folder depth, over Live Server or file://.
  const ROOT = new URL('../../', document.currentScript.src);
  const url = path => new URL(path, ROOT).href;

  // Pages that exist. To add one: make its folder (e.g. attendees/index.html), add it here,
  // and the sidebar item with the same id below stops showing "Soon".
  const PAGES = {
    home: 'index.html',
    login: 'login/index.html',
    dashboard: 'dashboard/index.html',
    'create-event': 'create-event/index.html',
    events: 'events/index.html',
    bookings: 'bookings/index.html',
    attendees: 'attendees/index.html',
    payouts: 'payouts/index.html',
    reports: 'reports/index.html',
    settings: 'settings/index.html',
    help: 'help/index.html'
  };
  // Where the login page may send someone back to. A fixed list, so ?next= can never point off-site.
  const RETURN_TO = ['dashboard', 'create-event', 'events', 'bookings', 'attendees', 'payouts', 'reports', 'settings', 'help'];

  // Sidebar. Items whose id has no entry in PAGES show as "Soon".
  const NAV = [
    { label: 'Manage', items: [
      { id: 'dashboard', name: 'Dashboard', icon: 'grid' },
      { id: 'create-event', name: 'Create event', icon: 'plus' },
      { id: 'events', name: 'My events', icon: 'cal' },
      { id: 'bookings', name: 'Bookings', icon: 'ticket' },
      { id: 'attendees', name: 'Attendees', icon: 'users' },
      { id: 'payouts', name: 'Payouts', icon: 'wallet' },
      { id: 'reports', name: 'Reports', icon: 'chart' }
    ] },
    { label: 'Account', items: [
      { id: 'settings', name: 'Settings', icon: 'sliders' },
      { id: 'help', name: 'Help & support', icon: 'help' }
    ] }
  ];

  // ---------- Storage that doesn't throw on read (private modes and some file:// setups block it) ----------
  const box = area => ({
    get(k) { try { return JSON.parse(area().getItem(k)); } catch { return null; } },
    set(k, v) { area().setItem(k, JSON.stringify(v)); }, // can throw when storage is full: callers handle it
    del(k) { try { area().removeItem(k); } catch { /* storage blocked: nothing to remove */ } }
  });
  const local = box(() => localStorage);
  const tab = box(() => sessionStorage);

  // ---------- Session — DEMO ONLY ----------
  // TODO(backend): replace with a real sign-in. The server checks the password and sets an
  // HttpOnly, Secure, SameSite cookie. This front-end check only decides which screen to show;
  // it protects no data, so every API call must still be authorised on the server.
  // The password is never stored here: only a display name and the email.
  const SESSION = 'eventzy.session';
  const valid = v => (v && typeof v.email === 'string' && typeof v.name === 'string' ? v : null);
  const session = {
    get: () => valid(tab.get(SESSION)) || valid(local.get(SESSION)),
    set(user, remember) {
      session.clear();
      (remember ? local : tab).set(SESSION, { name: user.name, email: user.email, at: Date.now() });
    },
    // New display name, kept in whichever store holds the session, and shown in the top bar and menu.
    rename(name) {
      const user = { ...session.get(), name };
      (valid(tab.get(SESSION)) ? tab : local).set(SESSION, user);
      document.querySelectorAll('.sb-who b').forEach(el => { el.textContent = name; });
      document.querySelectorAll('.sb-av').forEach(el => { el.textContent = initials(name); });
    },
    clear() { tab.del(SESSION); local.del(SESSION); }
  };

  // ---------- Page guard ----------
  // <html data-auth="required"> = signed-in pages; <html data-auth="guest"> = the login page.
  const html = document.documentElement;
  const page = html.dataset.page;
  const nextUrl = () => {
    const n = new URLSearchParams(location.search).get('next');
    return url(PAGES[RETURN_TO.includes(n) ? n : 'dashboard']);
  };
  function guard() {
    const signedIn = !!session.get();
    let to = null;
    if (html.dataset.auth === 'required' && !signedIn) to = url(PAGES.login) + '?next=' + encodeURIComponent(page);
    if (html.dataset.auth === 'guest' && signedIn) to = nextUrl();
    html.style.display = to ? 'none' : '';
    if (to) location.replace(to);
    return !to;
  }
  const ready = guard();

  // ---------- Light / dark theme: signed-in pages only ----------
  // The landing and login pages stay dark. Each user's choice is remembered in this browser,
  // and applied here in <head> so the page never flashes the wrong theme. Dark is the default.
  const themeKey = () => 'eventzy.theme:' + (session.get()?.email || '').toLowerCase();
  const theme = {
    get: () => (local.get(themeKey()) === 'light' ? 'light' : 'dark'),
    set(mode) {
      try { local.set(themeKey(), mode); } catch { /* can't remember it, but still switch this page */ }
      html.classList.add('theme-flip'); // switch transitions off so everything changes in the same frame
      applyTheme(mode);
      getComputedStyle(html).color; // apply the new colors now, while transitions are off
      requestAnimationFrame(() => html.classList.remove('theme-flip'));
    }
  };
  function applyTheme(mode = theme.get()) {
    if (html.dataset.auth !== 'required') return;
    if (mode === 'light') html.dataset.mode = 'light';
    else delete html.dataset.mode;
    document.querySelectorAll('[data-theme-toggle]').forEach(b => b.setAttribute('aria-checked', String(mode === 'dark')));
  }
  if (ready) applyTheme();
  // Another tab changed the theme: follow it.
  addEventListener('storage', e => { if (e.key === themeKey()) applyTheme(); });

  // The back/forward cache can restore a signed-in page after logging out, or with an old theme: check again.
  addEventListener('pageshow', e => { if (e.persisted && guard()) applyTheme(); });

  // ---------- Events this organizer created ----------
  // Kept in this browser, per email, until there's a backend.
  // TODO(backend): POST /events and GET /events instead, and validate every field again on the server.
  const evKey = () => 'eventzy.events:' + (session.get()?.email || '').toLowerCase();
  const events = {
    all() {
      const v = local.get(evKey());
      return Array.isArray(v) ? v.filter(e => e && typeof e.id === 'string' && typeof e.title === 'string') : [];
    },
    add(ev) { local.set(evKey(), [ev, ...events.all()]); }
  };

  // ---------- Small per-user stores (settings, check-ins, support requests) ----------
  // One browser-storage key per email. Keep other people's personal data out of these.
  // TODO(backend): save each of these to the organizer's account instead.
  const keyFor = (name, email = session.get()?.email || '') => `eventzy.${name}:${email.toLowerCase()}`;
  const store = (name, email) => ({
    get: () => local.get(keyFor(name, email)),
    set: v => local.set(keyFor(name, email), v) // can throw when storage is full: callers handle it
  });
  // Everything this browser keeps for the signed-in user (Settings → Your data).
  const saved = {
    keys() {
      const end = keyFor('').slice('eventzy.'.length);
      try { return Object.keys(localStorage).filter(k => k.startsWith('eventzy.') && k.endsWith(end)); } catch { return []; }
    },
    all: () => Object.fromEntries(saved.keys().map(k => [k.slice('eventzy.'.length, k.indexOf(':')), local.get(k)])),
    clear() { saved.keys().forEach(k => local.del(k)); }
  };

  // ---------- Helpers ----------
  const ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ESC[c]);
  const num = n => Math.round(n).toLocaleString('en-IN');
  const money = n => '₹' + num(n);
  const price = n => (n ? money(n) : 'Free');
  const today = () => { const d = new Date(); return new Date(d.getFullYear(), d.getMonth(), d.getDate()); };
  const pad = n => String(n).padStart(2, '0');
  const isoDate = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const parseDate = s => { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s || ''); return m ? new Date(+m[1], m[2] - 1, +m[3]) : null; };
  const time12 = s => { const m = /^(\d{2}):(\d{2})/.exec(s || ''); if (!m) return ''; const h = +m[1]; return `${h % 12 || 12}:${m[2]} ${h < 12 ? 'AM' : 'PM'}`; };
  const initials = name => name.split(/\s+/).filter(Boolean).slice(0, 2).map(w => w[0].toUpperCase()).join('') || '?';

  // Download a file made in the browser.
  function download(name, text, type) {
    const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(new Blob([text], { type })), download: name });
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }
  // Rows to a CSV file. Cells starting with = + - @ would run as formulas in Excel, so text like that gets an apostrophe.
  const csvCell = v => { const s = String(v ?? ''); return `"${(typeof v !== 'number' && /^[=+\-@\t\r]/.test(s) ? "'" + s : s).replace(/"/g, '""')}"`; };
  const csv = (name, rows) => download(name, '\ufeff' + rows.map(r => r.map(csvCell).join(',')).join('\r\n'), 'text/csv;charset=utf-8');

  // Line icons on a 24px grid, stroked with currentColor.
  const I = {
    grid: '<rect x="3.5" y="3.5" width="7" height="7" rx="1.8"/><rect x="13.5" y="3.5" width="7" height="7" rx="1.8"/><rect x="3.5" y="13.5" width="7" height="7" rx="1.8"/><rect x="13.5" y="13.5" width="7" height="7" rx="1.8"/>',
    plus: '<circle cx="12" cy="12" r="8.5"/><path d="M12 8.5v7M8.5 12h7"/>',
    add: '<path d="M12 5v14M5 12h14"/>',
    cal: '<rect x="3.5" y="5" width="17" height="15.5" rx="2.5"/><path d="M3.5 10h17M8 3v4M16 3v4"/>',
    ticket: '<path d="M3.5 9V7a1.5 1.5 0 0 1 1.5-1.5h14A1.5 1.5 0 0 1 20.5 7v2a3 3 0 0 0 0 6v2a1.5 1.5 0 0 1-1.5 1.5H5A1.5 1.5 0 0 1 3.5 17v-2a3 3 0 0 0 0-6z"/><path d="M14.5 5.5v2M14.5 11v2M14.5 16.5v2"/>',
    users: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c.6-3.6 3.2-5.5 6.5-5.5s5.9 1.9 6.5 5.5"/><path d="M15.5 4.8a3.5 3.5 0 0 1 0 6.4M18 14.8c2 .7 3.2 2.4 3.5 5.2"/>',
    wallet: '<path d="M18.5 7.5V6a1.5 1.5 0 0 0-1.5-1.5H6A2.5 2.5 0 0 0 3.5 7v10A2.5 2.5 0 0 0 6 19.5h13a1.5 1.5 0 0 0 1.5-1.5V9a1.5 1.5 0 0 0-1.5-1.5H6A2.5 2.5 0 0 1 3.5 5"/><circle cx="16.5" cy="13.5" r="1.2"/>',
    chart: '<path d="M4 4v15a1 1 0 0 0 1 1h15"/><path d="M8.5 16v-4M12.5 16V8M16.5 16v-6"/>',
    sliders: '<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>',
    help: '<circle cx="12" cy="12" r="8.5"/><path d="M9.7 9.5a2.4 2.4 0 0 1 4.6 1c0 1.6-2.3 2-2.3 3.6"/><path d="M12 17h.01"/>',
    out: '<path d="M10 4H6.5A2.5 2.5 0 0 0 4 6.5v11A2.5 2.5 0 0 0 6.5 20H10"/><path d="M15 16l4-4-4-4M19 12H9.5"/>',
    ext: '<path d="M14 4h6v6M20 4l-8.5 8.5"/><path d="M18 14v4a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4"/>',
    menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
    x: '<path d="M6 6l12 12M18 6L6 18"/>',
    up: '<path d="M12 19V5M6 11l6-6 6 6"/>',
    down: '<path d="M12 5v14M6 13l6 6 6-6"/>',
    back: '<path d="M15 6l-6 6 6 6"/>',
    pin: '<path d="M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/>',
    globe: '<circle cx="12" cy="12" r="8.5"/><path d="M3.5 12h17M12 3.5c2.4 2.4 3.6 5.2 3.6 8.5s-1.2 6.1-3.6 8.5c-2.4-2.4-3.6-5.2-3.6-8.5S9.6 5.9 12 3.5z"/>',
    clock: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
    image: '<rect x="3" y="4" width="18" height="16" rx="2.5"/><circle cx="9" cy="9.5" r="1.8"/><path d="M21 15.5l-5-5L6 20"/>',
    trash: '<path d="M4 7h16M10 11v6M14 11v6"/><path d="M6 7l1 11.5a2 2 0 0 0 2 1.8h6a2 2 0 0 0 2-1.8L18 7M9 7V4.5h6V7"/>',
    next: '<path d="M9 6l6 6-6 6"/>',
    bank: '<path d="M3.5 9.5L12 4l8.5 5.5zM5.5 9.5v8M10 9.5v8M14 9.5v8M18.5 9.5v8M3.5 20h17"/>',
    user: '<circle cx="12" cy="8" r="4"/><path d="M4.5 20.5c.8-4 3.8-6 7.5-6s6.7 2 7.5 6"/>',
    bell: '<path d="M6 16.5V11a6 6 0 0 1 12 0v5.5l1.5 2h-15zM10 21h4"/>',
    check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
    eye: '<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="3"/>',
    eyeOff: '<path d="M3 3l18 18"/><path d="M10.6 5.6c.5-.1.9-.1 1.4-.1 6 0 9.5 6.5 9.5 6.5a16.6 16.6 0 0 1-3 3.7M6.6 6.6A16.3 16.3 0 0 0 2.5 12s3.5 6.5 9.5 6.5c1.6 0 3.1-.4 4.4-1.1"/><path d="M9.9 9.9a3 3 0 0 0 4.2 4.2"/>',
    table: '<rect x="3.5" y="4.5" width="17" height="15" rx="2"/><path d="M3.5 9.5h17M3.5 14.5h17M9.5 9.5v10"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/>',
    moon: '<path d="M20 14.6A8.2 8.2 0 1 1 9.4 4a6.6 6.6 0 0 0 10.6 10.6z"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4"/>',
    bars: '<path d="M5 20v-7M10 20V6M15 20v-9M20 20V9"/>',
    // Event categories (same drawings as the landing page)
    music: '<path d="M9 18V6l11-2.5v12.2"/><path d="M9 10l11-2.5"/><circle cx="6" cy="18" r="3"/><circle cx="17" cy="15.7" r="3"/>',
    masks: '<path d="M13.5 6.2V3.6c-3.3-1.5-6.7-1.5-10 0v5.6c0 3.6 2.2 6.4 5 6.4.6 0 1.2-.1 1.7-.4"/><path d="M6.2 7.6h.01M10.8 7.2h.01"/><path d="M6.4 11.6c1-.9 2.6-1 3.6-.2"/><path d="M10.5 9.6c3.3-1.5 6.7-1.5 10 0v5.6c0 3.6-2.2 6.4-5 6.4s-5-2.8-5-6.4z"/><path d="M13.3 13.4h.01M17.7 13.4h.01"/><path d="M13.6 16.8c1.1 1 2.7 1 3.8 0"/>',
    pad: '<path d="M7 6h10a4 4 0 0 1 3.9 3.2l.9 5A3 3 0 0 1 18.9 18c-.9 0-1.7-.4-2.2-1.1L15.5 15h-7l-1.2 1.9A2.7 2.7 0 0 1 5.1 18a3 3 0 0 1-2.9-3.8l.9-5A4 4 0 0 1 7 6z"/><path d="M7 10v3M5.5 11.5h3M15.5 10.5h.01M17.5 12.5h.01"/>',
    pizza: '<path d="M4.5 4.5l15.5 8.2c-2.6 4.6-7.4 7.6-12.6 7.8z"/><path d="M17.3 11.3c-2.1 3.6-5.9 6-10 6.3"/><circle cx="9" cy="9.5" r=".9"/><circle cx="12.3" cy="12.4" r=".9"/><circle cx="8.3" cy="14" r=".9"/>',
    meet: '<rect x="6" y="3" width="12" height="9" rx="2"/><circle cx="12" cy="6.6" r="1.6"/><path d="M9.6 12c.5-1.3 1.3-2 2.4-2s1.9.7 2.4 2"/><circle cx="5" cy="16" r="1.8"/><circle cx="12" cy="16" r="1.8"/><circle cx="19" cy="16" r="1.8"/><path d="M2 21c.5-1.6 1.6-2.5 3-2.5s2.5.9 3 2.5M9 21c.5-1.6 1.6-2.5 3-2.5s2.5.9 3 2.5M16 21c.5-1.6 1.6-2.5 3-2.5s2.5.9 3 2.5"/>',
    frame: '<rect x="3" y="3.5" width="18" height="14" rx="2"/><path d="M3.5 14.5l5-5 4 4 2.5-2.5 5.5 5.5"/><circle cx="15.5" cy="8" r="1.5"/><path d="M9 21h6M12 17.5V21"/>'
  };
  const icon = (k, cls = 'i') => `<svg class="${cls}" viewBox="0 0 24 24" aria-hidden="true">${I[k] || ''}</svg>`;

  // Event categories. Ids match the landing page's.
  const CATS = [
    { id: 'concerts', name: 'Concert', icon: 'music' },
    { id: 'dramas', name: 'Theatre', icon: 'masks' },
    { id: 'hobbies', name: 'Workshop', icon: 'pad' },
    { id: 'food', name: 'Food', icon: 'pizza' },
    { id: 'meetings', name: 'Meetup', icon: 'meet' },
    { id: 'exhibitions', name: 'Exhibition', icon: 'frame' }
  ];
  const CAT = Object.fromEntries(CATS.map(c => [c.id, c]));
  const CITIES = ['Bengaluru', 'Mumbai', 'Delhi', 'Hyderabad', 'Pune', 'Chennai'];

  // ---------- Toast (one polite live region per page) ----------
  let toastEl = null, toastTimer = 0;
  function toast(msg) {
    if (!toastEl) {
      toastEl = Object.assign(document.createElement('div'), { className: 'toast' });
      toastEl.setAttribute('role', 'status');
      document.body.append(toastEl);
    }
    // Set the text a beat after the region exists, so screen readers announce it.
    setTimeout(() => {
      toastEl.textContent = msg;
      toastEl.classList.add('show');
      clearTimeout(toastTimer);
      toastTimer = setTimeout(() => toastEl.classList.remove('show'), 4500);
    }, 120);
  }

  // ---------- Sidebar + top bar ----------
  // Desktop: theme, public site, account and log out sit in the top bar.
  // Mobile: the bar keeps the menu, logo and theme; the rest is at the foot of the sidebar menu.
  function shell() {
    const sb = document.getElementById('sidebar');
    const main = document.querySelector('.app-main');
    if (!sb || !main) return;
    const user = session.get() || { name: '', email: '' };
    const logo = `<img src="${url('assets/eventzy-logo.svg')}" width="549" height="149" alt="Eventzy dashboard">`;
    const account = `<div class="sb-user"><span class="sb-av" aria-hidden="true">${esc(initials(user.name))}</span><span class="sb-who"><b>${esc(user.name)}</b><span>${esc(user.email)}</span></span></div>`;
    const item = it => PAGES[it.id]
      ? `<li><a class="sb-item" href="${url(PAGES[it.id])}"${it.id === page ? ' aria-current="page"' : ''}>${icon(it.icon)}<span>${it.name}</span></a></li>`
      : `<li><span class="sb-item soon">${icon(it.icon)}<span>${it.name}</span><span class="sb-soon">Soon</span></span></li>`;

    sb.innerHTML = `
      <div class="sb-top">
        <a class="sb-logo" href="${url(PAGES.dashboard)}">${logo}</a>
        <button class="sb-close" type="button" aria-label="Close menu">${icon('x')}</button>
      </div>
      <nav aria-label="Organizer">
        ${NAV.map((g, k) => `<div class="sb-group"><p class="sb-label" id="sbg${k}">${g.label}</p><ul class="sb-nav" aria-labelledby="sbg${k}">${g.items.map(item).join('')}</ul></div>`).join('')}
      </nav>
      <div class="sb-foot">
        <a class="sb-item" href="${url(PAGES.home)}">${icon('ext')}<span>View public site</span></a>
        ${account}
        <button class="sb-item" type="button" data-logout>${icon('out')}<span>Log out</span></button>
      </div>`;

    const bar = document.createElement('header');
    bar.className = 'mbar';
    bar.innerHTML = `<button class="mbar-btn mbar-menu" type="button" aria-controls="sidebar" aria-expanded="false" aria-label="Open menu">${icon('menu')}</button><a class="mbar-logo" href="${url(PAGES.dashboard)}">${logo}</a>`
      + `<a class="mbar-link" href="${url(PAGES.home)}">${icon('ext')}<span>View public site</span></a>`
      + `<button class="mbar-btn mbar-theme" type="button" role="switch" aria-checked="true" aria-label="Dark mode" data-theme-toggle>${icon('moon', 'i i-moon')}${icon('sun', 'i i-sun')}</button>`
      + `<div class="mbar-acct">${account}<button class="mbar-link" type="button" data-logout>${icon('out')}<span>Log out</span></button></div>`;
    main.prepend(bar);
    const scrim = Object.assign(document.createElement('div'), { className: 'sb-scrim', hidden: true });
    document.body.append(scrim);

    const openBtn = bar.querySelector('.mbar-menu');
    let open = false;
    const setOpen = (v, moveFocus = true) => {
      open = v;
      sb.classList.toggle('open', v);
      scrim.hidden = !v;
      openBtn.setAttribute('aria-expanded', String(v));
      main.inert = v;
      document.body.style.overflow = v ? 'hidden' : '';
      if (moveFocus) (v ? sb.querySelector('.sb-close') : openBtn).focus();
    };
    openBtn.addEventListener('click', () => setOpen(true));
    sb.querySelector('.sb-close').addEventListener('click', () => setOpen(false));
    scrim.addEventListener('click', () => setOpen(false));
    addEventListener('keydown', e => { if (e.key === 'Escape' && open) setOpen(false); });
    matchMedia('(min-width: 961px)').addEventListener('change', e => { if (e.matches && open) setOpen(false, false); });

    // Log out is in the top bar (desktop) and the sidebar menu (mobile).
    document.querySelectorAll('[data-logout]').forEach(b => b.addEventListener('click', () => {
      session.clear();
      location.replace(url(PAGES.login) + '?out=1');
    }));

    document.querySelectorAll('[data-theme-toggle]').forEach(b => b.addEventListener('click', () => {
      theme.set(html.dataset.mode === 'light' ? 'dark' : 'light');
    }));
    applyTheme(); // sync the switch's checked state
  }
  document.addEventListener('DOMContentLoaded', () => { if (ready) shell(); });

  window.Eventzy = {
    ready, url, PAGES, nextUrl, session, events, theme, store, saved, download, csv,
    esc, num, money, price, today, isoDate, parseDate, time12, initials,
    icon, CATS, CAT, CITIES, toast
  };
})();
