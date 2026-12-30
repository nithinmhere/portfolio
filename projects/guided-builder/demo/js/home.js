/* Homepage. Every technology, reason and price shown here is worked out by logic.js, the same as in the builder. */
(function () {
  'use strict';

  const { SAMPLES } = window.Questions;
  const { PRICES_CHECKED } = window.Catalog;
  const L = window.Logic;
  const { sketch } = window.Sketch;
  const $ = id => document.getElementById(id);
  const esc = v => String(v == null ? '' : v).replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
  const each = (list, fn) => list.map(fn).join('');
  const cap = s => s.charAt(0).toUpperCase() + s.slice(1);
  const ARROW = '<svg class="i" viewBox="0 0 16 16" aria-hidden="true"><path d="M3 8h10M9 4l4 4-4 4"/></svg>';
  const CHECK = '<svg class="i" viewBox="0 0 16 16" aria-hidden="true"><path d="M3 8.500l3.500 3.500L13 4.500"/></svg>';

  /* ---------- The drawing ---------- */

  function parts(c) {
    const p = id => L.picked(c, id).name;
    const extras = c.services.filter(s => s !== 'none').map(s => L.answerText(L.question('services'), [s]).replace(/^(Take|Send|Show|Connect to|Use) /, ''));
    const part = (id, needed, where) => (needed ? { name: p(id), where } : null);
    return {
      frontend: part('frontend', true, `Lives on ${p('webHost')}`),
      backend: part('backend', c.pick.backend !== 'none', `Lives on ${p('dataHost')}`),
      auth: part('auth', c.pick.auth !== 'none'),
      database: part('database', c.pick.database !== 'none'),
      services: extras.length ? { name: cap(extras.join(', ')) } : null
    };
  }

  /* guess: draw it dashed, because it comes from a sentence and not from answers. */
  function draw(c, { name, level, cost, guess }) {
    const now = parts(c);
    document.querySelectorAll('[data-part]').forEach(el => {
      const part = now[el.dataset.part];
      const title = el.querySelector('b'), where = el.querySelector('small');
      const text = part ? part.name : 'Not needed';
      if (title.textContent && title.textContent !== text) {
        el.classList.remove('fresh');
        void el.offsetWidth; /* restarts the highlight */
        el.classList.add('fresh');
      }
      title.textContent = text;
      if (where) where.textContent = part ? part.where : '';
      el.classList.toggle('off', !part);
    });
    $('sheet').classList.toggle('guess', guess);
    $('bName').textContent = name;
    $('bLevel').textContent = level;
    $('bCost').textContent = cost;
  }

  let example = SAMPLES[0].id;

  function renderTabs(selected) {
    $('tabs').innerHTML = each(SAMPLES, s => `<button type="button" data-example="${s.id}" aria-pressed="${s.id === selected}">${esc(s.label)}</button>`);
  }

  function showExample(id) {
    example = id;
    const c = L.resolve(L.sampleState(id));
    draw(c, { name: c.name, level: L.complexity(c).level.name, cost: L.money(L.costs(c).now), guess: false });
    $('drawTitle').textContent = 'Example blueprints';
    $('under').innerHTML = `<a href="builder.html#example=${id}">Open the full ${esc(c.name)} blueprint${ARROW}</a>`;
  }

  /* ---------- The idea box ---------- */

  const join = list => (list.length < 2 ? list.join('') : `${list.slice(0, -1).join(', ')} and ${list[list.length - 1]}`);

  function readIdea() {
    const text = $('idea').value.trim();
    const found = sketch(text);
    if (found) {
      const c = L.resolve(found.state);
      draw(c, { name: 'Your idea', level: 'Answer to find out', cost: L.money(L.costs(c).now), guess: true });
      $('drawTitle').textContent = 'A first guess at your blueprint';
      $('under').textContent = 'A first guess from your words. Your answers make it accurate.';
      $('heard').textContent = `We noticed: ${join(found.heard)}.`;
      renderTabs(null);
      return;
    }
    $('heard').textContent = text.length > 24 ? 'Good start. What will people do with it?' : 'A rough idea is enough.';
    if ($('sheet').classList.contains('guess')) { renderTabs(example); showExample(example); }
  }

  let wait;
  $('idea').addEventListener('input', () => { clearTimeout(wait); wait = setTimeout(readIdea, 350); });
  $('idea').addEventListener('keydown', e => {
    if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); $('ask').requestSubmit(); }
  });
  $('ask').addEventListener('submit', e => {
    e.preventDefault();
    const text = $('idea').value.trim();
    location.href = `builder.html#${text ? new URLSearchParams({ idea: text }) : 'new'}`;
  });
  $('tabs').addEventListener('click', e => {
    const tab = e.target.closest('[data-example]');
    if (!tab) return;
    showExample(tab.dataset.example);
    $('tabs').querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b === tab));
  });

  /* ---------- Coming back to a saved project ---------- */

  function offerResume() {
    let state = null;
    try { state = L.cleanState(JSON.parse(localStorage.getItem(L.STORAGE_KEY))); } catch (err) { /* nothing saved, or storage is blocked */ }
    const saved = !!state && Object.keys(state.answers).length > 0;
    $('resume').hidden = !saved;
    $('navStart').textContent = saved ? 'Continue' : 'Start for free';
    $('navStart').href = saved ? 'builder.html#resume' : 'builder.html#new';
    if (saved) $('resume').innerHTML = `<a href="builder.html#resume">Continue ${esc(L.resolve(state).name)}${ARROW}</a>`;
  }

  /* ---------- What a prompt leaves open ---------- */

  function renderGaps() {
    const c = L.resolve(L.sampleState('tutor'));
    const says = id => L.answerText(L.question(id), c[id]);
    const rows = [
      ['How does the money move?', says('payModel')],
      ['What private information is held?', `${says('sensitive')}, for people in ${says('region')}`],
      ['Who is allowed to see what?', `${says('roles')}, second sign-in step: ${says('mfa').toLowerCase()}`],
      ['How many people will use it?', `${says('users')} a month in the first year`],
      ['What is it built with?', ['frontend', 'backend', 'database'].map(id => L.picked(c, id).name).join(', ')],
      ['What will it cost to run?', `${L.money(L.costs(c).now)} a month, estimated`]
    ];
    $('gapRows').innerHTML = each(rows, r => `<tr><th scope="row">${esc(r[0])}</th><td data-label="In the prompt"><span class="open">Left to guess</span></td><td data-label="In the blueprint"><span class="set">${CHECK}${esc(r[1])}</span></td></tr>`);
  }

  /* ---------- Two real questions to try ---------- */

  const TRY = ['users', 'control'];
  const trial = L.sampleState('tutor');
  trial.picks = {};

  function renderTryQuestions() {
    $('tryAsk').innerHTML = each(TRY.map(L.question), q => `<fieldset><legend>${esc(L.text(q.title, L.resolve(trial)))}</legend>
      <div class="choices">${each(q.options, o => `<label><input type="radio" name="${q.id}" value="${o.id}"${trial.answers[q.id] === o.id ? ' checked' : ''}><span>${esc(o.label)}</span></label>`)}</div></fieldset>`);
  }

  function renderTryResult() {
    const c = L.resolve(trial);
    const best = c.ranked.backend[0];
    const level = L.complexity(c).level;
    const at = L.LEVELS.findIndex(l => l.id === level.id);
    $('tryOut').innerHTML = `
      <p class="rec">Recommended backend</p>
      <h3>${esc(best.option.name)}</h3>
      <p>${esc(best.option.what)}</p>
      <ul>${each(best.forIt.slice(0, 3), x => `<li>${CHECK}<span>${esc(x)}</span></li>`)}</ul>
      <dl><div><dt>Whole project, each month</dt><dd>${L.money(L.costs(c).now)}</dd><dd class="note">Estimate, not a quote</dd></div>
      <div><dt>Complexity</dt><dd>${esc(level.name)}</dd><dd class="meter" aria-hidden="true">${each(L.LEVELS, (l, i) => `<i${i <= at ? ' class="on"' : ''}></i>`)}</dd></div></dl>`;
  }

  $('tryAsk').addEventListener('change', e => { trial.answers[e.target.name] = e.target.value; renderTryResult(); });

  /* ---------- Start ---------- */

  renderTabs(example);
  showExample(example);
  renderGaps();
  renderTryQuestions();
  renderTryResult();
  $('checked').textContent = PRICES_CHECKED;
  if ($('idea').value.trim()) readIdea(); /* the browser may restore typed text */
  /* Also runs when someone returns with the Back button. */
  window.addEventListener('pageshow', offerResume);
})();
