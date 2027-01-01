/* Eventzy — Settings. The profile has a Save button; everything else saves as soon as it changes.
   Kept in this browser per email (Eventzy.store('settings')). Create event reads the event defaults,
   and the login page reads the name.
   TODO(backend): PATCH /me instead, and validate every field again on the server. */
(() => {
  'use strict';
  const E = window.Eventzy;
  if (!E || !E.ready) return; // not signed in: common.js is redirecting

  const $ = id => document.getElementById(id);
  const store = E.store('settings');
  const prefs = () => { const v = store.get(); return v && typeof v === 'object' ? v : {}; };
  function save(patch, msg) {
    try { store.set({ ...prefs(), ...patch }); } catch { E.toast('Couldn’t save: this browser is blocking site storage.'); return false; }
    if (msg) E.toast(msg);
    renderData();
    return true;
  }

  // ---------- Profile ----------
  const name = $('name'), btn = $('saveProfile');
  name.value = E.session.get().name;
  $('email').value = E.session.get().email;
  const nameErr = msg => {
    $('nameErr').textContent = msg;
    $('nameErr').hidden = !msg;
    if (msg) name.setAttribute('aria-invalid', 'true'); else name.removeAttribute('aria-invalid');
  };
  name.addEventListener('input', () => { btn.disabled = name.value.trim() === E.session.get().name; if (name.value.trim()) nameErr(''); });
  $('profile').addEventListener('submit', e => {
    e.preventDefault();
    const v = name.value.trim().replace(/\s+/g, ' ');
    if (!v) { nameErr('Enter your name.'); name.focus(); return; }
    if (v === E.session.get().name || !save({ name: v })) return;
    E.session.rename(v);
    name.value = v;
    name.focus(); // the button is about to be disabled
    btn.disabled = true;
    E.toast('Profile saved.');
  });

  // ---------- Appearance: the same setting as the moon / sun button in the top bar ----------
  $('themes').innerHTML = [['dark', 'Dark', 'Easier on the eyes at night.'], ['light', 'Light', 'Clearer in a bright room.']]
    .map(([v, t, d]) => `<label class="optc"><input type="radio" name="theme" value="${v}"><span><b>${t}</b><span>${d}</span></span></label>`).join('');
  const syncTheme = () => { document.querySelector(`[name=theme][value=${document.documentElement.dataset.mode === 'light' ? 'light' : 'dark'}]`).checked = true; };
  syncTheme();
  new MutationObserver(syncTheme).observe(document.documentElement, { attributeFilter: ['data-mode'] });
  $('themes').addEventListener('change', e => E.theme.set(e.target.value));

  // ---------- Event defaults ----------
  $('city').innerHTML = '<option value="">No default</option>' + E.CITIES.map(c => `<option>${c}</option>`).join('');
  $('maxOrder').innerHTML = Array.from({ length: 10 }, (_, i) => `<option>${i + 1}</option>`).join('');
  $('city').value = E.CITIES.includes(prefs().city) ? prefs().city : '';
  $('maxOrder').value = prefs().maxOrder || 10;
  $('city').addEventListener('change', e => save({ city: e.target.value }, e.target.value ? `New events will start in ${e.target.value}.` : 'New events will start without a city.'));
  $('maxOrder').addEventListener('change', e => save({ maxOrder: +e.target.value }, `New events will allow up to ${e.target.value} ${e.target.value === '1' ? 'ticket' : 'tickets'} per booking.`));

  // ---------- Notifications ----------
  const NOTIFY = [
    ['booking', 'New bookings', 'Each time someone books', true],
    ['cancel', 'Cancellations', 'When a booking is cancelled and refunded', true],
    ['payout', 'Payouts', 'When money is on its way to your bank', true],
    ['daily', 'Daily summary', 'Yesterday’s sales, every morning', false]
  ];
  const isOn = ([id, , , def]) => prefs().notify?.[id] ?? def;
  $('notify').innerHTML = NOTIFY.map(n => `<li><label class="sw"><span><b>${n[1]}</b><small>${n[2]}</small></span><input class="sr" type="checkbox" role="switch" value="${n[0]}"${isOn(n) ? ' checked' : ''}><span class="sw-t" aria-hidden="true"></span></label></li>`).join('');
  $('notify').addEventListener('change', e => {
    const n = NOTIFY.find(x => x[0] === e.target.value), on = e.target.checked;
    if (!save({ notify: { ...prefs().notify, [n[0]]: on } }, `${n[1]} emails are ${on ? 'on' : 'off'}.`)) e.target.checked = !on;
  });

  // ---------- Your data ----------
  const count = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
  function renderData() {
    const n = E.events.all().length, r = (E.store('requests').get() || []).length;
    $('dataSum').textContent = `Saved here: ${count(n, 'event')} you created, ${count(r, 'support request')}, and your settings.`;
    $('rP').textContent = `This removes ${n ? `the ${count(n, 'event')} you created, ` : ''}your settings, bank account, check-ins and support requests from this browser. It can’t be undone. The sample events stay.`;
  }
  $('dl').addEventListener('click', () => {
    E.download('eventzy-my-data.json', JSON.stringify({ account: { name: E.session.get().name, email: E.session.get().email }, ...E.saved.all() }, null, 2), 'application/json');
    E.toast('Downloaded your data.');
  });
  const dlg = $('dlg');
  $('reset').addEventListener('click', () => { renderData(); dlg.showModal(); });
  $('rNo').addEventListener('click', () => dlg.close());
  dlg.addEventListener('click', e => { if (e.target === dlg) dlg.close(); });
  $('rYes').addEventListener('click', () => {
    E.saved.clear();
    location.replace(location.pathname + '?cleared=1');
  });
  if (new URLSearchParams(location.search).has('cleared')) {
    history.replaceState(null, '', location.pathname);
    E.toast('Your data was deleted from this browser.');
  }
  renderData();
})();
