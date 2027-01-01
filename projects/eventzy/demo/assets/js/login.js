/* Eventzy — login page.
   DEMO sign-in: any well-formed email and an 8+ character password opens the dashboard.
   Read the session TODO in common.js before connecting real accounts. */
(() => {
  'use strict';
  const E = window.Eventzy;
  if (!E || !E.ready) return; // already signed in: common.js is redirecting

  const $ = id => document.getElementById(id);
  const form = $('loginForm'), email = $('email'), pw = $('password'), toggle = $('pwToggle'), btn = $('signIn');

  // A line of context when another page sent us here.
  const q = new URLSearchParams(location.search);
  const flash = q.has('out') ? 'You’ve been signed out.' : q.has('next') ? 'Sign in to continue.' : '';
  if (flash) { $('flash').textContent = flash; $('flash').hidden = false; }

  // Show / hide password. The label stays "Show password"; aria-pressed carries the state.
  const setShown = shown => {
    pw.type = shown ? 'text' : 'password';
    toggle.setAttribute('aria-pressed', String(shown));
    toggle.innerHTML = E.icon(shown ? 'eyeOff' : 'eye');
  };
  setShown(false);
  toggle.addEventListener('click', () => { setShown(pw.type === 'password'); pw.focus(); });

  // Validation
  const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  const rules = {
    email: () => {
      const v = email.value.trim();
      if (!v) return 'Enter your email address.';
      return EMAIL.test(v) && !email.validity.typeMismatch ? '' : 'Enter an email like name@example.com.';
    },
    password: () => (!pw.value ? 'Enter your password.' : pw.value.length < 8 ? 'Passwords are at least 8 characters.' : '')
  };
  const show = (input, msg) => {
    const err = $(input.getAttribute('aria-describedby'));
    err.textContent = msg;
    err.hidden = !msg;
    input.setAttribute('aria-invalid', String(!!msg));
  };

  let tried = false;
  [email, pw].forEach(el => el.addEventListener('input', () => {
    if (tried || el.getAttribute('aria-invalid') === 'true') show(el, rules[el.name]());
  }));
  email.addEventListener('blur', () => { if (email.value.trim()) show(email, rules.email()); });

  form.addEventListener('submit', e => {
    e.preventDefault();
    tried = true;
    const results = [[email, rules.email()], [pw, rules.password()]];
    results.forEach(([el, msg]) => show(el, msg));
    const firstBad = results.find(([, msg]) => msg);
    if (firstBad) { firstBad[0].focus(); return; }

    // TODO(backend): POST email + password to the sign-in endpoint over HTTPS, rate-limit it,
    // and let the server set the session cookie. The password must never be kept in the browser.
    const addr = email.value.trim();
    try {
      E.session.set({ name: E.store('settings', addr).get()?.name || nameFrom(addr), email: addr }, $('remember').checked);
    } catch {
      show(email, 'This browser is blocking site storage, so you can’t stay signed in. Allow site data and try again.');
      return;
    }
    btn.disabled = true;
    btn.textContent = 'Signing in…';
    location.replace(E.nextUrl());
  });

  // Display name for the demo, from the email: "priya.sharma@example.com" → "Priya Sharma".
  function nameFrom(addr) {
    return addr.split('@')[0].split(/[._+-]+/).filter(Boolean)
      .map(w => w[0].toUpperCase() + w.slice(1)).join(' ') || 'Organizer';
  }
})();
