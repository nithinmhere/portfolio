/* ==========================================================
   Start links (prototype only)
   The demo starts as an empty project with no records in any gate.
   The case study links to index.html?start=flag|review|sign|explore.
   Each one clears what was saved in this browser and opens the empty
   project as the project manager, on the dashboard.
   Runs before DC.start().
   ========================================================== */
(() => {
  'use strict';
  const query = new URLSearchParams(location.search);
  if (!['flag', 'review', 'sign', 'explore'].includes(query.get('start'))) return;
  DC.resetState();
  DC.setMe('PN');
  /* Drop ?start, so a reload keeps the visitor's changes */
  query.delete('start');
  const rest = query.toString();
  history.replaceState(null, '', `${location.pathname}${rest ? `?${rest}` : ''}#dashboard`);
})();
