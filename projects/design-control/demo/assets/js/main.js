/* ==========================================================
   Design Control — loader
   index.html loads data.js and this file. This file loads the
   app in order: common.js, one file per stage gate, the
   cross-stage modules, then starts the app.
   screens/<id>.html pages redirect to index.html#<id>, which
   opens the live app at that screen.
   ========================================================== */
(() => {
  'use strict';
  const body = document.body;
  const root = body.dataset.root || '';
  const screen = body.dataset.screen || 'dashboard';

  /* A screen page: open the live app at this screen (keeps the query string) */
  if (root) {
    location.replace(`${root}index.html${location.search}#${screen}`);
    return;
  }

  /* Inside a frame (the case study) the page is already scaled to fit: skip the 90% display scale */
  if (window.self !== window.top) document.documentElement.classList.add('embedded');

  const base = (document.currentScript && document.currentScript.src.replace(/[^/]*$/, '')) || 'assets/js/';
  const FILES = [
    'common.js',
    /* One file per stage gate */
    'stages/planning.js',
    'stages/inputs.js',
    'stages/outputs.js',
    'stages/verification.js',
    'stages/validation.js',
    'stages/transfer.js',
    'stages/pms.js',
    /* Cross-stage modules */
    'modules/gate-review.js',
    'modules/risk.js',
    'modules/traceability.js',
    'modules/changes.js',
    'modules/dhf.js',
    'modules/audit.js',
    'modules/dashboard.js',
    'modules/demo.js'
  ];
  /* Demo data panel: always on your own computer (Live Server or the file itself).
     On the published site only with index.html?demo. ?demo=off hides it, to see what visitors see. */
  const demo = new URLSearchParams(location.search).get('demo');
  const local = ['', 'localhost', '127.0.0.1', '[::1]'].includes(location.hostname);
  if (demo !== 'off' && (local || demo !== null)) FILES.push('demo-data.js', 'modules/demo-panel.js');

  /* Prototype: load fresh copies so edits show without a hard refresh */
  const bust = `?v=${Date.now()}`;
  document.querySelectorAll('link[rel="stylesheet"][href*="styles.css"]').forEach(l => { l.href = l.href.split('?')[0] + bust; });

  const app = document.getElementById('app');
  const fail = f => { if (app) app.innerHTML = `<p style="padding:40px">Could not load <code>${f}</code>. Open index.html from the project folder.</p>`; };
  let i = 0;
  const next = () => {
    if (i >= FILES.length) { window.DC && window.DC.start(); return; }
    const f = FILES[i++];
    const s = document.createElement('script');
    s.src = base + f + bust;
    s.onload = next;
    s.onerror = () => fail(f);
    document.body.appendChild(s);
  };
  next();
})();
