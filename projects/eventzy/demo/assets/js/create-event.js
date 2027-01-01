/* Eventzy — create event form.
   Publishing checks every field; a draft only needs a name. Saved events go to this browser's storage
   (see Eventzy.events in common.js) and show up on the dashboard.
   TODO(backend): send the event to the API instead, upload the cover image to file storage,
   and repeat every check below on the server. */
(() => {
  'use strict';
  const E = window.Eventzy;
  if (!E || !E.ready) return; // not signed in: common.js is redirecting

  const $ = id => document.getElementById(id);
  const form = $('ceForm');
  const field = name => form.elements.namedItem(name);
  const tiersEl = $('tiers');
  const T0 = E.today();
  const MAX_TIERS = 10;
  const MAX_BYTES = 5 * 1024 * 1024;
  const TYPES = ['image/jpeg', 'image/png', 'image/webp'];
  const TIME = /^(\d{2}):(\d{2})/;

  // ---------- Fixed parts of the form ----------
  $('catPick').innerHTML = E.CATS.map(c => `<label class="chip"><input class="sr" type="radio" name="cat" value="${c.id}"><span>${E.icon(c.icon)}${c.name}</span></label>`).join('');
  $('modePick').innerHTML = [['venue', 'pin', 'In person'], ['online', 'globe', 'Online']]
    .map(([v, ic, t], k) => `<label class="chip"><input class="sr" type="radio" name="mode" value="${v}"${k ? '' : ' checked'}><span>${E.icon(ic)}${t}</span></label>`).join('');
  $('city').innerHTML = '<option value="">Choose a city</option>' + E.CITIES.map(c => `<option>${c}</option>`).join('');
  const defaults = E.store('settings').get() || {}; // Settings → Event defaults
  if (E.CITIES.includes(defaults.city)) $('city').value = defaults.city;
  $('maxOrder').innerHTML = Array.from({ length: 10 }, (_, i) => `<option${i + 1 === (defaults.maxOrder || 10) ? ' selected' : ''}>${i + 1}</option>`).join('');
  $('dropIc').innerHTML = E.icon('image');
  $('coverRm').innerHTML = `${E.icon('trash')}Remove`;
  $('addTier').innerHTML = `${E.icon('add')}Add ticket type`;
  $('backLink').insertAdjacentHTML('afterbegin', E.icon('back'));
  const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
  if (tz) $('tzNote').textContent = `When your event starts and ends, in your time zone (${tz}).`;
  $('sDate').min = $('eDate').min = E.isoDate(T0);

  // ---------- Errors ----------
  const errFor = el => $(String(el.getAttribute('aria-describedby') || '').split(' ').find(id => id.endsWith('Err')) || '');
  function setErr(el, msg) {
    const p = errFor(el);
    if (p) { p.textContent = msg; p.hidden = !msg; }
    if (msg) el.setAttribute('aria-invalid', 'true'); else el.removeAttribute('aria-invalid');
  }
  const clearErrs = () => form.querySelectorAll('[aria-invalid]').forEach(el => setErr(el, ''));

  // ---------- Ticket types ----------
  let seq = 0;
  const tierRows = () => [...tiersEl.children].map(li => ({
    li, n: li.querySelector('[data-f=n]'), p: li.querySelector('[data-f=p]'), q: li.querySelector('[data-f=q]')
  }));
  function addTier() {
    if (tiersEl.children.length >= MAX_TIERS) return null;
    const k = ++seq;
    const li = document.createElement('li');
    li.className = 'tierrow';
    li.innerHTML = `
      <div class="field tname">
        <label for="tn${k}">Ticket name <span class="req" aria-hidden="true">*</span></label>
        <input class="input" id="tn${k}" data-f="n" type="text" maxlength="60" autocomplete="off" placeholder="e.g. General admission" aria-describedby="tn${k}Err">
        <p class="err" id="tn${k}Err" hidden></p>
      </div>
      <div class="field">
        <label for="tp${k}">Price (₹) <span class="req" aria-hidden="true">*</span></label>
        <div class="money"><span aria-hidden="true">₹</span><input class="input" id="tp${k}" data-f="p" type="number" inputmode="numeric" min="0" max="100000" step="1" placeholder="0" aria-describedby="tp${k}Err"></div>
        <p class="err" id="tp${k}Err" hidden></p>
      </div>
      <div class="field">
        <label for="tq${k}">Quantity <span class="req" aria-hidden="true">*</span></label>
        <input class="input" id="tq${k}" data-f="q" type="number" inputmode="numeric" min="1" max="100000" step="1" placeholder="100" aria-describedby="tq${k}Err">
        <p class="err" id="tq${k}Err" hidden></p>
      </div>
      <div class="field">
        <span class="lbl" aria-hidden="true">&nbsp;</span>
        <button class="tier-rm" type="button" data-rm>${E.icon('trash')}</button>
      </div>`;
    tiersEl.append(li);
    syncTiers();
    return li;
  }
  function syncTiers() {
    const rows = [...tiersEl.children];
    rows.forEach((li, i) => {
      const b = li.querySelector('[data-rm]');
      b.disabled = rows.length === 1;
      b.setAttribute('aria-label', `Remove ticket type ${i + 1}`);
    });
    $('addTier').disabled = rows.length >= MAX_TIERS;
  }
  $('addTier').addEventListener('click', () => {
    const li = addTier();
    if (li) { li.querySelector('input').focus(); changed(); }
  });
  tiersEl.addEventListener('click', e => {
    const b = e.target.closest('[data-rm]');
    if (!b || b.disabled) return;
    const li = b.closest('li');
    const near = li.nextElementSibling || li.previousElementSibling;
    li.remove();
    syncTiers();
    changed();
    (near?.querySelector('[data-rm]:not(:disabled)') || near?.querySelector('input') || $('addTier')).focus();
  });

  // ---------- Cover image ----------
  let cover = null, coverVer = 0;
  const coverIn = $('cover'), drop = $('drop');
  coverIn.addEventListener('change', () => { if (coverIn.files[0]) takeImage(coverIn.files[0]); });
  drop.addEventListener('dragover', e => { e.preventDefault(); drop.classList.add('over'); });
  drop.addEventListener('dragleave', () => drop.classList.remove('over'));
  drop.addEventListener('drop', e => {
    e.preventDefault();
    drop.classList.remove('over');
    if (e.dataTransfer.files[0]) takeImage(e.dataTransfer.files[0]);
  });
  // A file dropped anywhere else would make the browser open it and lose the form.
  addEventListener('dragover', e => e.preventDefault());
  addEventListener('drop', e => e.preventDefault());

  async function takeImage(file) {
    setErr(coverIn, '');
    if (!TYPES.includes(file.type)) return setErr(coverIn, 'Choose a JPG, PNG or WebP image.');
    if (file.size > MAX_BYTES) return setErr(coverIn, 'That image is over 5 MB. Choose a smaller one.');
    try { cover = await shrink(file); } catch { coverIn.value = ''; return setErr(coverIn, 'That image couldn’t be opened. Try another file.'); }
    coverVer++;
    $('coverImg').src = cover;
    $('coverPrev').hidden = false;
    drop.hidden = true;
    $('coverRm').focus();
    changed();
  }
  // Crop to 16:9 and scale to 640×360 so it fits in browser storage.
  // TODO(backend): upload the original to file storage instead and keep only its URL.
  function shrink(file) {
    return new Promise((resolve, reject) => {
      const src = URL.createObjectURL(file);
      const img = new Image();
      img.onload = () => {
        const W = 640, H = 360, c = Object.assign(document.createElement('canvas'), { width: W, height: H });
        const s = Math.max(W / img.naturalWidth, H / img.naturalHeight);
        const w = img.naturalWidth * s, h = img.naturalHeight * s;
        c.getContext('2d').drawImage(img, (W - w) / 2, (H - h) / 2, w, h);
        URL.revokeObjectURL(src);
        resolve(c.toDataURL('image/jpeg', 0.8));
      };
      img.onerror = () => { URL.revokeObjectURL(src); reject(new Error('unreadable image')); };
      img.src = src;
    });
  }
  $('coverRm').addEventListener('click', () => {
    cover = null;
    coverVer++;
    coverIn.value = '';
    $('coverPrev').hidden = true;
    drop.hidden = false;
    coverIn.focus();
    changed();
  });

  // ---------- In person / online ----------
  const isOnline = () => field('mode').value === 'online';
  function applyMode() {
    const online = isOnline();
    $('venueFields').hidden = online;
    $('onlineFields').hidden = !online;
    // Disabled fields are skipped by the checks and not saved, so drop any error they were showing.
    ['venue', 'address', 'city'].forEach(id => { $(id).disabled = online; if (online) setErr($(id), ''); });
    $('link').disabled = !online;
    if (!online) setErr($('link'), '');
  }

  // ---------- Checks ----------
  const isHttps = v => { try { const u = new URL(v); return u.protocol === 'https:' && !!u.hostname; } catch { return false; } };
  const at = (day, time, fallback) => {
    const m = TIME.exec(time || '');
    return day && new Date(day.getFullYear(), day.getMonth(), day.getDate(), m ? +m[1] : fallback[0], m ? +m[2] : fallback[1]);
  };
  const wholeIn = (v, lo, hi) => v !== '' && Number.isInteger(+v) && +v >= lo && +v <= hi;
  const tierOk = r => r.n.value.trim() && wholeIn(r.p.value.trim(), 0, 100000) && wholeIn(r.q.value.trim(), 1, 100000);

  function problems(publish) {
    const out = [];
    const add = (el, msg, focus = el) => out.push({ el, msg, focus });
    const title = $('title').value.trim();
    if (!title) add($('title'), 'Give your event a name.');
    else if (title.length < 3) add($('title'), 'Use at least 3 characters.');
    if (!publish) return out; // a draft only needs a name

    if (!field('cat').value) add($('catPick').closest('fieldset'), 'Choose a category.', $('catPick').querySelector('input'));

    const sd = E.parseDate($('sDate').value);
    const start = at(sd, $('sTime').value, [0, 0]);
    if (!sd) add($('sDate'), 'Choose the date your event starts.');
    else if (sd < T0) add($('sDate'), 'The start date can’t be in the past.');
    if (!$('sTime').value) add($('sTime'), 'Choose a start time.');
    else if (sd && sd >= T0 && start < new Date()) add($('sTime'), 'That time has already passed today.');

    const ed = E.parseDate($('eDate').value), et = $('eTime').value;
    if (sd && $('sTime').value && (ed || et)) {
      const end = at(ed || sd, et, [23, 59]);
      if (ed && ed < sd) add($('eDate'), 'The end date can’t be before the start date.');
      else if (end <= start) add(et ? $('eTime') : $('eDate'), 'The event has to end after it starts.');
    }

    if (isOnline()) {
      const v = $('link').value.trim();
      if (!v) add($('link'), 'Add the link people use to join.');
      else if (!isHttps(v)) add($('link'), 'Use a full https:// link, like https://meet.example.com/abc');
    } else {
      if (!$('venue').value.trim()) add($('venue'), 'Add the venue name.');
      if (!$('city').value) add($('city'), 'Choose a city.');
    }

    tierRows().forEach(r => {
      if (!r.n.value.trim()) add(r.n, 'Name this ticket type.');
      const p = r.p.value.trim(), q = r.q.value.trim();
      if (p === '' || r.p.validity.badInput) add(r.p, 'Enter a price, or 0 for free.');
      else if (!wholeIn(p, 0, 100000)) add(r.p, 'Use a whole number from 0 to 1,00,000.');
      if (q === '' || r.q.validity.badInput) add(r.q, 'Enter how many are for sale.');
      else if (!wholeIn(q, 1, 100000)) add(r.q, 'Use a whole number from 1 to 1,00,000.');
    });
    return out;
  }

  // ---------- Save ----------
  let dirty = false, leaving = false;
  form.addEventListener('submit', e => {
    e.preventDefault();
    const publish = e.submitter?.value === 'publish';
    clearErrs();
    const bad = problems(publish);
    const box = $('formErr');
    if (bad.length) {
      bad.forEach(b => setErr(b.el, b.msg));
      box.innerHTML = publish
        ? `<b>${bad.length === 1 ? '1 thing' : bad.length + ' things'} to fix before you can publish.</b> They’re marked below.`
        : '<b>Add an event name to save a draft.</b>';
      box.hidden = false;
      bad[0].focus.focus();
      return;
    }
    box.hidden = true;
    save(publish);
  });

  function save(publish) {
    const online = isOnline();
    const whole = (v, lo, hi) => (v.trim() === '' || !Number.isFinite(+v) ? 0 : Math.min(hi, Math.max(lo, Math.round(+v))));
    const id = 'u-' + (crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2));
    const ev = {
      id,
      status: publish ? 'published' : 'draft',
      title: $('title').value.trim(),
      cat: field('cat').value || null,
      desc: $('desc').value.trim(),
      date: $('sDate').value || null,
      time: $('sTime').value || null,
      endDate: $('eDate').value || null,
      endTime: $('eTime').value || null,
      mode: online ? 'online' : 'venue',
      venue: online ? '' : $('venue').value.trim(),
      address: online ? '' : $('address').value.trim(),
      city: online ? '' : $('city').value,
      link: online ? $('link').value.trim() : '',
      tiers: tierRows()
        .filter(r => r.n.value.trim() || r.p.value.trim() || r.q.value.trim())
        .map(r => ({ n: r.n.value.trim() || 'Ticket', p: whole(r.p.value, 0, 100000), cap: whole(r.q.value, 0, 100000) })),
      visibility: field('visibility').value,
      maxOrder: +$('maxOrder').value,
      cover,
      createdAt: new Date().toISOString()
    };
    try {
      E.events.add(ev);
    } catch {
      // Storage full: try once more without the picture before giving up.
      try { if (!ev.cover) throw new Error('full'); ev.cover = null; E.events.add(ev); } catch {
        const box = $('formErr');
        box.innerHTML = '<b>Couldn’t save.</b> This browser’s storage is full or blocked. Remove the cover image or free up site data, then try again.';
        box.hidden = false;
        box.scrollIntoView({ block: 'center' });
        return;
      }
    }
    leaving = true;
    location.href = E.url(E.PAGES.dashboard) + '?created=' + encodeURIComponent(id);
  }

  // Warn before leaving with unsaved changes (Cancel, sidebar links, closing the tab).
  addEventListener('beforeunload', e => { if (dirty && !leaving) { e.preventDefault(); e.returnValue = ''; } });

  // ---------- Live preview + "ready to publish" ----------
  const pvImg = $('pvImg');
  function update() {
    const title = $('title').value.trim();
    $('titleCount').textContent = `${$('title').value.length} / 100`;
    $('descCount').textContent = `${$('desc').value.length} / 2000`;

    const h = $('pvTitle');
    h.textContent = title || 'Your event name';
    h.classList.toggle('ph', !title);
    const cat = E.CAT[field('cat').value];
    $('pvKind').innerHTML = cat ? `${E.icon(cat.icon)}${cat.name}` : '';
    const key = cover ? 'c' + coverVer : 'i' + (cat ? cat.id : '');
    if (pvImg.dataset.k !== key) {
      pvImg.dataset.k = key;
      pvImg.innerHTML = cover ? `<img src="${cover}" alt="">` : E.icon(cat ? cat.icon : 'image');
    }

    const sd = E.parseDate($('sDate').value);
    $('pvDate').innerHTML = sd
      ? `<b>${sd.getDate()}</b><span>${sd.toLocaleDateString('en-IN', { weekday: 'short' })}<br>${sd.toLocaleDateString('en-IN', { month: 'short' })}</span>`
      : '<b>—</b><span>Date<br>to be set</span>';
    const place = isOnline() ? 'Online' : [$('venue').value.trim(), $('city').value].filter(Boolean).join(', ');
    $('pvMeta').textContent = [E.time12($('sTime').value), place].filter(Boolean).join(' · ') || 'Time · Venue';

    const rows = tierRows();
    const prices = rows.map(r => r.p.value.trim()).filter(v => wholeIn(v, 0, 100000)).map(Number);
    const lo = Math.min(...prices), hi = Math.max(...prices);
    $('pvPrice').textContent = !prices.length ? '₹ —' : !hi ? 'Free' : !lo ? `Free – ${E.money(hi)}` : lo === hi ? E.money(lo) : `From ${E.money(lo)}`;
    const cap = rows.reduce((a, r) => a + (wholeIn(r.q.value.trim(), 1, 100000) ? +r.q.value : 0), 0);
    $('pvCap').textContent = cap ? `${E.num(cap)} tickets` : '';
    $('capNote').textContent = cap ? `Total: ${E.num(cap)} tickets across ${rows.length} ticket type${rows.length === 1 ? '' : 's'}` : '';

    const ready = [
      ['Event name', title.length >= 3],
      ['Category', !!cat],
      ['Date & time', !!(sd && sd >= T0 && $('sTime').value)],
      ['Location', isOnline() ? isHttps($('link').value.trim()) : !!($('venue').value.trim() && $('city').value)],
      ['Tickets', rows.length > 0 && rows.every(tierOk)]
    ];
    $('ready').innerHTML = ready.map(([t, ok]) =>
      `<li${ok ? ' class="ok"' : ''}><span class="dot" aria-hidden="true">${ok ? E.icon('check') : ''}</span>${t}<span class="sr">${ok ? ': done' : ': not yet'}</span></li>`).join('');
  }
  function changed() {
    dirty = true;
    update();
    // Once every marked field is fixed (or removed), take the summary down too.
    if (!form.querySelector('[aria-invalid="true"]')) $('formErr').hidden = true;
  }

  form.addEventListener('input', e => {
    const t = e.target;
    if (t.getAttribute('aria-invalid') === 'true') setErr(t, '');
    changed();
  });
  form.addEventListener('change', e => {
    const t = e.target;
    if (t.name === 'cat') setErr($('catPick').closest('fieldset'), '');
    if (t.name === 'mode') applyMode();
    if (t.id === 'sDate') $('eDate').min = t.value || E.isoDate(T0);
    if (t.getAttribute('aria-invalid') === 'true') setErr(t, '');
    changed();
  });

  addTier();
  applyMode();
  update();
})();
