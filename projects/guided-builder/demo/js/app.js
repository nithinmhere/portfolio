/* Screens and interaction. Content is in questions.js and catalog.js, reasoning in logic.js. */
(function () {
  'use strict';

  const { STEPS, REUSED, SAMPLES } = window.Questions;
  const { DECISIONS, PRICES_CHECKED } = window.Catalog;
  const L = window.Logic;
  const KEY = L.STORAGE_KEY;
  const $ = id => document.getElementById(id);
  const LAST = STEPS.length - 1;

  let state = load();
  let c = L.resolve(state);

  /* Not saved: what is open on screen right now. */
  const ui = { editing: null, draft: null, change: null, open: new Set(), planOpen: false, stepsOpen: false, nudge: false };

  /* ==================== Helpers ==================== */

  const esc = v => String(v == null ? '' : v).replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
  const each = (list, fn) => list.map(fn).join('');
  const cap = s => s.charAt(0).toUpperCase() + s.slice(1);
  const calm = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const PATHS = {
    check: 'M3 8.500l3.500 3.500L13 4.500', plus: 'M8 3v10M3 8h10', minus: 'M3 8h10', right: 'M3 8h10M9 4l4 4-4 4', left: 'M13 8H3M7 4L3 8l4 4',
    alert: 'M8 2l6.500 12h-13zM8 6.500v3.500M8 12v.1', down: 'M4 6l4 4 4-4'
  };
  const icon = name => `<svg class="icon" viewBox="0 0 16 16" aria-hidden="true"><path d="${PATHS[name]}"/></svg>`;

  function button(act, label, opts = {}) {
    const data = each(Object.entries(opts.data || {}), ([k, v]) => ` data-${k}="${esc(v)}"`);
    const aria = opts.aria ? ` aria-label="${esc(opts.aria)}"` : '';
    return `<button type="button" class="${opts.cls || 'btn'}" data-act="${act}"${data}${aria}>${label}</button>`;
  }
  function disclosure(key, summary, body, cls = '') {
    return `<details class="more ${cls}" data-key="${esc(key)}"${ui.open.has(key) ? ' open' : ''}><summary>${icon('down')}<span>${summary}</span></summary><div class="more-body">${body}</div></details>`;
  }

  function load() {
    try { return L.cleanState(JSON.parse(localStorage.getItem(KEY))); } catch (err) { return L.newState(); }
  }
  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(state)); return true; } catch (err) { return false; }
  }
  const hasProject = () => Object.keys(state.answers).length > 0;
  /* The start screen is not a step, so remember where to return to. */
  const resumeStep = () => (state.step === 'start' ? state.last || STEPS[state.reached].id : state.step);

  let toastTimer;
  function toast(message) {
    $('toast').textContent = message;
    $('toast').classList.add('on');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => $('toast').classList.remove('on'), 4000);
  }

  function confirmBox(title, body, yes, onYes) {
    const box = $('dialog');
    box.innerHTML = `<h2 id="dialogTitle">${esc(title)}</h2><p>${esc(body)}</p>
      <div class="row end"><button type="button" class="btn" data-close>Cancel</button><button type="button" class="btn solid" data-yes>${esc(yes)}</button></div>`;
    box.querySelector('[data-close]').onclick = () => box.close();
    box.querySelector('[data-yes]').onclick = () => { box.close(); onYes(); };
    box.showModal();
  }

  /* ==================== Frame ==================== */

  function renderTop() {
    const started = state.step !== 'start';
    $('top').innerHTML = `
      <a class="brand" href="index.html"><span class="mark" aria-hidden="true"></span>Guided Builder<span class="sr"> homepage</span></a>
      <span class="wire">Wireframe</span>
      <div class="top-end">${started ? button('restart', 'Start over', { cls: 'btn quiet' }) + button('exit', '<span>Save<span class="wide"> and continue later</span></span>', { cls: 'btn', aria: 'Save and continue later' }) : ''}</div>`;
  }

  function renderSteps() {
    const nav = $('steps');
    nav.hidden = state.step === 'start';
    if (nav.hidden) return;
    const at = L.stepIndex(state.step);
    const words = { done: 'Done', review: 'Needs another look', open: 'In progress', locked: 'Not reached yet' };
    nav.className = `steps${ui.stepsOpen ? ' open' : ''}`;
    nav.innerHTML = `
      <button type="button" class="steps-toggle" data-act="toggleSteps" aria-expanded="${ui.stepsOpen}"><span><b>Step ${at + 1} of ${STEPS.length}</b> ${esc(STEPS[at].name)}</span>${icon('down')}</button>
      <progress class="steps-bar" max="${STEPS.length}" value="${at + 1}" aria-label="Step ${at + 1} of ${STEPS.length}"></progress>
      <ol>${each(STEPS, (s, i) => {
        const status = L.stepStatus(state, c, s.id);
        const box = status === 'done' ? icon('check') : status === 'review' ? '!' : i + 1;
        return `<li class="${status}${i === at ? ' now' : ''}"><button type="button" data-act="step" data-id="${s.id}"${i === at ? ' aria-current="step"' : ''}${status === 'locked' ? ' disabled' : ''}>
          <span class="num">${box}</span><span>${esc(s.name)}<span class="sr">. ${words[status]}</span></span></button></li>`;
      })}</ol>`;
  }

  function meter(cx) {
    const n = L.LEVELS.findIndex(l => l.id === cx.level.id) + 1;
    return `<span class="meter" aria-hidden="true">${each(L.LEVELS, (l, i) => `<i class="${i < n ? 'on' : ''}"></i>`)}</span>`;
  }

  function renderPlan() {
    const el = $('plan');
    el.hidden = state.step === 'start' || state.step === 'blueprint';
    $('frame').classList.toggle('with-plan', !el.hidden);
    if (el.hidden) return;
    const cx = L.complexity(c);
    const known = c.answered.has('users');
    const cost = known ? L.money(L.costs(c).now) : 'After step 2';
    el.className = `plan${ui.planOpen ? ' open' : ''}`;
    el.innerHTML = `
      <button type="button" class="plan-toggle" data-act="togglePlan" aria-expanded="${ui.planOpen}"><span><b>Your plan</b> ${esc(cx.level.name)}${known ? `, ${cost}${cost === 'Free' ? '' : ' a month'}` : ''}</span>${icon('down')}</button>
      <div class="plan-body">
        <h2>Your plan so far</h2>
        <p class="plan-name">${esc(cap(c.name))}</p>
        <div class="stat"><span>Complexity</span><b>${esc(cx.level.name)}</b>${meter(cx)}</div>
        <div class="stat guess"><span>Monthly running cost</span><b>${cost}</b><small>${known ? 'Estimate, not a quote. It sharpens as you answer.' : 'We need to know how many people will use it.'}</small></div>
        <dl class="picks">${each(DECISIONS, d => {
          const saved = state.picks[d.id];
          const step = STEPS[L.stepIndex(d.step)];
          return `<div class="${saved ? '' : 'wait'}"><dt>${esc(d.label)}</dt><dd>${saved ? esc(L.picked(c, d.id).name) : `Step ${L.stepIndex(step.id) + 1}`}${L.needsReview(state, c, d.id) ? ' <em>Check again</em>' : ''}</dd></div>`;
        })}</dl>
        <p class="saved">${icon('check')}Saved on this device as you go</p>
      </div>`;
  }

  /* ==================== Start screen ==================== */

  function startScreen() {
    const at = resumeStep();
    const resume = hasProject() ? `
      <section class="card resume"><div><h2>${esc(cap(c.name))}</h2><p>You stopped at step ${L.stepIndex(at) + 1}, ${esc(STEPS[L.stepIndex(at)].name)}.</p></div>${button('resume', `Continue${icon('right')}`, { cls: 'btn solid' })}</section>` : '';
    return `<div class="start">
      <h1 tabindex="-1">Turn your idea into a software plan you understand</h1>
      <p class="lead">Answer everyday questions. We suggest the right technology for your project, explain why, and show what it costs to run.</p>
      ${resume}
      <div class="row">${button('new', hasProject() ? 'Start a new project' : `Start with my idea${icon('right')}`, { cls: hasProject() ? 'btn' : 'btn solid large' })}</div>
      <section><h2>Or explore a finished example</h2>
        <p class="soft">Every answer is filled in. Change any of them to see the advice change.</p>
        <ul class="samples">${each(SAMPLES, s => `<li>${button('sample', `<b>${esc(s.label)}</b><span>${esc(s.note)}</span>${icon('right')}`, { cls: 'sample', data: { id: s.id } })}</li>`)}</ul></section>
      <section><h2>What we will work through</h2>
        <ol class="outline">${each(STEPS, (s, i) => `<li><span class="num">${i + 1}</span><b>${esc(s.name)}</b><span>${esc(s.about)}</span></li>`)}</ol></section>
    </div>`;
  }

  /* ==================== Questions ==================== */

  function openQuestion() {
    const list = L.stepQuestions(c, state.step);
    return list.find(q => q.id === ui.editing) || list.find(q => !c.answered.has(q.id)) || null;
  }

  function draftFor(q) {
    if (!ui.draft || ui.draft.id !== q.id) {
      const saved = state.answers[q.id];
      ui.draft = { id: q.id, value: q.type === 'multi' ? (saved || []).slice() : Object.assign({}, saved) };
    }
    return ui.draft.value;
  }

  function answered(q) {
    const title = L.text(q.title, c);
    return `<div class="done-q" data-q="${q.id}">
      <div><span class="done-title">${esc(title)}</span>
        <b>${esc(L.answerText(q, state.answers[q.id]))}</b>${state.assumed[q.id] ? `<span class="tag dashed">Chosen for you</span><small>${esc(q.because(c))}</small>` : ''}</div>
      ${button('edit', 'Change', { cls: 'link', data: { id: q.id }, aria: `Change: ${title}` })}
      ${ui.change && ui.change.id === q.id ? `<div class="effect" role="status"><b>What that changed</b>${ui.change.items.length ? `<ul>${each(ui.change.items, x => `<li>${esc(x)}</li>`)}</ul>` : '<p>Nothing else in your plan had to change.</p>'}</div>` : ''}
    </div>`;
  }

  function compareTable(q) {
    return `<div class="scroll" tabindex="0" role="region" aria-label="Comparison of options"><table class="stack"><thead><tr><th scope="col">Option</th><th scope="col">Good for you</th><th scope="col">Watch out for</th><th scope="col">Effect on cost</th></tr></thead>
      <tbody>${each(q.options, o => `<tr><th scope="row">${esc(o.label)}</th><td data-label="Good for you">${esc(o.good)}</td><td data-label="Watch out for">${esc(o.watch)}</td><td data-label="Effect on cost">${esc(o.cost)}</td></tr>`)}</tbody></table></div>`;
  }

  function activeQuestion(q, index, total) {
    let body;
    if (q.type === 'text') {
      const draft = draftFor(q);
      body = `<div class="fields">${each(q.fields, f => {
        const attrs = `id="f-${f.id}" data-field="${f.id}" maxlength="${f.max}" placeholder="${esc(f.example)}" aria-describedby="h-${f.id}"`;
        return `<div class="field"><label for="f-${f.id}">${esc(f.label)}</label><small id="h-${f.id}">${esc(f.hint)}</small>${f.long ? `<textarea rows="3" ${attrs}>${esc(draft[f.id])}</textarea>` : `<input type="text" autocomplete="off" ${attrs} value="${esc(draft[f.id])}">`}</div>`;
      })}</div><div class="row">${button('commit', 'Continue', { cls: 'btn solid' })}</div>`;
    } else {
      const multi = q.type === 'multi';
      const current = multi ? draftFor(q) : state.answers[q.id];
      const common = q.common ? q.common(c) : [];
      body = `${q.hint ? `<p class="hint">${esc(q.hint)}</p>` : ''}
        <div class="options${q.options.length > 4 ? ' two' : ''}" role="group" aria-labelledby="q-${q.id}">${each(q.options, o => {
          const on = multi ? current.includes(o.id) : current === o.id;
          return `<button type="button" class="option${on ? ' on' : ''}" data-act="${multi ? 'toggle' : 'answer'}" data-id="${q.id}" data-value="${o.id}" aria-pressed="${on}">
            <span class="tick${multi ? '' : ' round'}">${on ? icon('check') : ''}</span><span><b>${esc(o.label)}</b><span>${esc(o.desc)}</span>${common.includes(o.id) ? '<small>Common for this kind of product</small>' : ''}</span></button>`;
        })}</div>
        ${multi ? `<div class="row">${button('commit', 'Continue', { cls: 'btn solid' })}</div>` : ''}
        ${disclosure(`compare-${q.id}`, 'Compare these options', compareTable(q))}
        <div class="unsure"><span>Not sure?</span>${button('suggest', 'Choose for me', { cls: 'link', data: { id: q.id } })}</div>`;
    }
    return `<section class="card question" data-q="${q.id}">
      <p class="count">Question ${index + 1} of ${total}</p>
      <h2 id="q-${q.id}" tabindex="-1">${esc(L.text(q.title, c))}</h2>
      <p class="why"><b>Why we ask.</b> ${esc(q.why)}</p>
      ${ui.nudge ? `<p class="nudge" role="alert">${icon('alert')}${esc(ui.nudge)}</p>` : ''}
      ${body}</section>`;
  }

  function reused(stepId) {
    const items = (REUSED[stepId] || []).map(L.question).filter(q => c.visible.has(q.id) && c.answered.has(q.id));
    if (!items.length) return '';
    const names = { type: 'Product', features: 'Features', users: 'Users each month', realtime: 'Updates', owner: 'Looked after by', services: 'Extras', sensitive: 'Private information', accounts: 'Accounts', region: 'Where people live', stage: 'First version' };
    return disclosure(`reused-${stepId}`, `We are also using ${items.length} answers you already gave`, `<dl class="facts">${each(items, q => `<div><dt>${names[q.id]}</dt><dd>${esc(L.answerText(q, state.answers[q.id]))} ${button('edit', 'Change', { cls: 'link', data: { id: q.id }, aria: `Change ${names[q.id]}` })}</dd></div>`)}</dl>`, 'reused');
  }

  /* ==================== Recommendations ==================== */

  function reasons(r) {
    const plus = r.forIt.slice(0, 4);
    const minus = r.against.slice(0, 3);
    return `${plus.length ? `<h4>Why it suits ${esc(c.name)}</h4><ul class="signs">${each(plus, x => `<li>${icon('plus')}${esc(x)}</li>`)}</ul>` : ''}
      ${minus.length ? `<h4>${plus.length ? 'What to weigh up' : `Why it is a weaker fit for ${esc(c.name)}`}</h4><ul class="signs">${each(minus, x => `<li>${icon('minus')}${esc(x)}</li>`)}</ul>` : ''}`;
  }
  const facts = o => `<dl class="facts three"><div><dt>Cost</dt><dd>${esc(o.cost)}</dd></div><div><dt>Room to grow</dt><dd>${esc(o.scale)}</dd></div><div><dt>Upkeep</dt><dd>${esc(o.upkeep)}</dd></div></dl>`;
  const prosCons = o => `<div class="split"><div><h4>Advantages</h4><ul class="signs">${each(o.pros, x => `<li>${icon('plus')}${esc(x)}</li>`)}</ul></div><div><h4>Disadvantages</h4><ul class="signs">${each(o.cons, x => `<li>${icon('minus')}${esc(x)}</li>`)}</ul></div></div>`;
  const technical = o => `<dl class="facts">${o.learn ? `<div><dt>Learning it</dt><dd>${esc(o.learn)}</dd></div>` : ''}<div><dt>Licence</dt><dd>${esc(o.licence)}</dd></div></dl>`;

  function decisionBlock(d) {
    const ranked = c.ranked[d.id];
    const pick = ranked.find(r => r.id === c.pick[d.id]);
    const best = ranked[0];
    const own = pick.id !== best.id;
    const others = ranked.filter(r => r !== pick);
    const review = L.needsReview(state, c, d.id);
    const old = state.picks[d.id];
    let notice = '';
    if (review && old.id !== pick.id) {
      const gone = L.decision(d.id).options.find(o => o.id === old.id);
      notice = `<div class="notice" role="status">${icon('alert')}<div><b>We changed this for you</b><p>${esc(gone.name)} no longer works with your other choices, so we selected ${esc(pick.option.name)}.</p>${button('pick', 'That’s fine', { data: { id: d.id, value: pick.id } })}</div></div>`;
    } else if (review && own) {
      notice = `<div class="notice" role="status">${icon('alert')}<div><b>Our advice has changed</b><p>Your newer answers point to ${esc(best.option.name)}. You had chosen ${esc(pick.option.name)}.</p><div class="row">${button('pick', `Switch to ${esc(best.option.name)}`, { cls: 'btn solid', data: { id: d.id, value: best.id } })}${button('pick', `Keep ${esc(pick.option.name)}`, { data: { id: d.id, value: pick.id } })}</div></div></div>`;
    } else if (own) {
      notice = `<p class="own">We suggested ${esc(best.option.name)}. ${button('pick', 'Go back to our suggestion', { cls: 'link', data: { id: d.id, value: best.id } })}</p>`;
    }
    const compare = `<div class="scroll" tabindex="0" role="region" aria-label="Side by side comparison"><table class="stack"><thead><tr><th scope="col">Option</th><th scope="col">Fit</th><th scope="col">Cost</th><th scope="col">Room to grow</th><th scope="col">Upkeep</th></tr></thead>
      <tbody>${each(ranked, r => `<tr${r === pick ? ' class="on"' : ''}><th scope="row">${esc(r.option.name)}</th><td data-label="Fit">${r.fit}</td><td data-label="Cost">${esc(r.option.cost)}</td><td data-label="Room to grow">${esc(r.option.scale)}</td><td data-label="Upkeep">${esc(r.option.upkeep)}</td></tr>`)}</tbody></table></div>`;
    return `<section class="decision" data-d="${d.id}">
      <h2 tabindex="-1">${esc(d.title)}</h2>
      <p class="why"><b>Why it matters.</b> ${esc(d.matters)}</p>
      ${notice}
      <article class="card pick">
        <p class="tags"><span class="tag solid">${icon('check')}${own ? 'Your choice' : 'Recommended for you'}</span></p>
        <h3 tabindex="-1">${esc(pick.option.name)}</h3><p>${esc(pick.option.what)}</p>
        ${reasons(pick)}${facts(pick.option)}
        ${disclosure(`pros-${d.id}`, 'Advantages, disadvantages and licence', prosCons(pick.option) + technical(pick.option))}
      </article>
      ${others.length ? `<h3 class="others">Other options</h3><div class="alts">${each(others, r => disclosure(`alt-${d.id}-${r.id}`,
        `<b>${esc(r.option.name)}</b><span class="tag${r === best ? ' solid' : ''}">${r === best ? 'Recommended' : r.fit}</span><span class="alt-why">${esc((r === best ? r.forIt[0] : r.against[0] || r.forIt[0]) || r.option.what)}</span>`,
        `<p>${esc(r.option.what)}</p>${reasons(r)}${facts(r.option)}${prosCons(r.option)}${technical(r.option)}${button('pick', `Choose ${esc(r.option.name)}`, { data: { id: d.id, value: r.id } })}`, 'alt'))}</div>
      ${disclosure(`table-${d.id}`, 'See all options side by side', compare)}` : ''}
    </section>`;
  }

  function conflictBlock(stepId) {
    return each(L.conflicts(c).filter(x => x.step === stepId), x => `<div class="notice clash" role="alert" tabindex="-1">${icon('alert')}<div><b>These choices do not fit together</b><p>${esc(x.message)}</p>
      <div class="row">${each(x.fixes, (f, i) => button('pick', esc(f.label), { cls: i ? 'btn' : 'btn solid', data: { id: f.decision, value: f.id } }))}</div></div></div>`);
  }

  function costTable() {
    const k = L.costs(c);
    const users = L.answerText(L.question('users'), c.users).toLowerCase();
    return `<div class="scroll" tabindex="0" role="region" aria-label="Monthly cost estimate"><table class="cost"><thead><tr><th scope="col">Item</th><th scope="col">At first<small>${esc(users)} users</small></th><th scope="col">If you grow<small>about 10 times</small></th></tr></thead>
      <tbody>${each(k.lines, l => `<tr><th scope="row">${esc(l.label)}<small>${esc(l.note)}</small></th><td>${L.money(l.now)}</td><td>${L.money(l.later)}</td></tr>`)}</tbody>
      <tfoot><tr><th scope="row">Estimated total each month</th><td>${L.money(k.now)}</td><td>${L.money(k.later)}</td></tr></tfoot></table></div>
      <div class="notice plain"><div><b>This is an estimate, not a quote</b><p>We used public US dollar prices, checked on ${PRICES_CHECKED}. Some figures are rounded or approximate. Providers can change prices at any time, so confirm them before you commit.</p>
      <p>Not included:</p><ul>${each(k.excluded, x => `<li>${esc(x)}</li>`)}</ul></div></div>`;
  }

  /* ==================== What each step ends with ==================== */

  const RESULTS = {
    discovery() {
      const must = c.features.map(f => L.question('features').options.find(o => o.id === f).label);
      const extras = c.services.filter(s => s !== 'none').map(s => L.question('services').options.find(o => o.id === s).label);
      return `<section class="decision"><h2 tabindex="-1">Here is what we understood</h2>
        <article class="card"><p class="big">${esc(L.describe(c))}</p>
        ${c.idea.problem ? `<h4>The problem it solves</h4><p>${esc(c.idea.problem)}</p>` : ''}
        <div class="split"><div><h4>People need to</h4><ul>${each(must, x => `<li>${esc(x)}</li>`)}</ul></div>
        <div><h4>Extras to connect</h4>${extras.length ? `<ul>${each(extras, x => `<li>${esc(x)}</li>`)}</ul>` : '<p>None for now.</p>'}</div></div></article>
        <p class="soft">Something not right? Use Change next to any answer above.</p></section>`;
    },
    scope() {
      const cx = L.complexity(c);
      const k = L.costs(c);
      const tips = L.simplify(c);
      const infra = c.staticOnly ? 'Simple page hosting. No server or database.' : { simple: 'One ready-made backend and database.', moderate: 'A backend, a database and a few outside services.', high: 'Several connected services, plus monitoring and backups.' }[cx.level.id];
      return `<section class="decision"><h2 tabindex="-1">Your project is ${esc(cx.level.name.toLowerCase())}</h2>
        <article class="card"><div class="level">${meter(cx)}<p>${esc(cx.level.about)}</p></div>
        <dl class="facts three"><div class="guess"><dt>Typical build time</dt><dd>${esc(cx.level.time)}</dd></div><div><dt>What it runs on</dt><dd>${esc(infra)}</dd></div><div class="guess"><dt>Monthly running cost</dt><dd>${L.money(k.now)}</dd></div></dl>
        <p class="soft">Time and cost are rough guides, not promises. Later answers will change them.</p>
        ${cx.drivers.length ? disclosure('drivers', 'What adds to the complexity', `<ul class="drivers">${each(cx.drivers, d => `<li><span>${esc(d.label)}</span><span class="weight">${d.points > 1 ? 'Adds a lot' : 'Adds a little'}</span>${button('edit', 'Change', { cls: 'link', data: { id: d.id }, aria: `Change: ${d.label}` })}</li>`)}</ul>`) : ''}</article>
        ${tips.length ? `<article class="card"><h3>Ways to make it simpler</h3><ul>${each(tips, t => `<li>${esc(t)}</li>`)}</ul></article>` : ''}</section>`;
    },
    security() {
      const rows = [];
      const add = (q, level, cost) => { const o = L.question(q); rows.push([L.answerText(o, c[q]), level, cost]); };
      if (c.accounts !== 'no') {
        c.methods.forEach(m => { const o = L.question('methods').options.find(x => x.id === m); rows.push([o.label, m === 'sso' ? 'High' : 'Low', o.cost]); });
        rows.push([`Permissions: ${L.answerText(L.question('roles'), c.roles)}`, { same: 'None', admin: 'Low', several: 'Medium' }[c.roles], L.question('roles').options.find(o => o.id === c.roles).cost]);
        rows.push([`Second step: ${L.answerText(L.question('mfa'), c.mfa)}`, { none: 'None', admins: 'Low', all: 'Low' }[c.mfa], L.question('mfa').options.find(o => o.id === c.mfa).cost]);
      }
      if (c.protect) add('protect', c.protect === 'extra' ? 'High' : 'Low', L.question('protect').options.find(o => o.id === c.protect).cost);
      const table = rows.length ? `<h3 class="others">What each choice adds</h3><div class="scroll" tabindex="0" role="region" aria-label="Security choices"><table class="stack"><thead><tr><th scope="col">Choice</th><th scope="col">Extra work</th><th scope="col">Effect on cost</th></tr></thead><tbody>${each(rows, r => `<tr><th scope="row">${esc(r[0])}</th><td data-label="Extra work">${esc(r[1])}</td><td data-label="Effect on cost">${esc(r[2])}</td></tr>`)}</tbody></table></div>` : '';
      return decisionBlock(L.decision('auth')) + table + privacyBlock();
    },
    hosting() {
      return each(L.stepDecisions('hosting'), decisionBlock) + `<section class="decision"><h2 tabindex="-1">What it may cost each month</h2>${costTable()}</section>`;
    }
  };

  function privacyBlock(titled = true) {
    const notes = L.privacy(c);
    return notes.length ? `<div class="notice plain">${icon('alert')}<div>${titled ? '<b>Privacy and payment rules to check</b>' : ''}<dl class="rules">${each(notes, n => `<div><dt>${esc(n.name)}</dt><dd>${esc(n.text)}</dd></div>`)}</dl><p>This is general information. Ask a legal adviser what applies to you.</p></div></div>` : '';
  }

  function stepScreen() {
    const step = STEPS[L.stepIndex(state.step)];
    const list = L.stepQuestions(c, step.id);
    const open = openQuestion();
    const waiting = L.unanswered(c, step.id).length;
    let html = `<header class="step-head"><p class="count">Step ${L.stepIndex(step.id) + 1} of ${STEPS.length}</p><h1 tabindex="-1">${esc(step.title)}</h1><p class="lead">${esc(step.intro)}</p></header>${reused(step.id)}`;
    if (!list.length) html += `<p class="skipnote">Good news: your earlier answers already settle this step, so there is nothing to ask.</p>`;
    html += `<div class="answers">${each(list, (q, i) => (open === q ? activeQuestion(q, i, list.length) : c.answered.has(q.id) ? answered(q) : ''))}</div>`;
    if (waiting) {
      const after = waiting - (open && !c.answered.has(open.id) ? 1 : 0);
      const ends = L.stepDecisions(step.id).length ? 'our recommendation' : 'your summary';
      html += `<div class="ahead"><p>${after ? `${after} more ${after === 1 ? 'question' : 'questions'}, then ${ends}.` : `Next: ${ends}.`}</p>${button('suggestAll', waiting === 1 ? 'Choose this one for me' : `Choose all ${waiting} for me`, { cls: 'link' })}</div>`;
    } else {
      html += conflictBlock(step.id) + (RESULTS[step.id] ? RESULTS[step.id]() : each(L.stepDecisions(step.id), decisionBlock));
    }
    return html + footer(step);
  }

  function footer(step) {
    const i = L.stepIndex(step.id);
    const back = i ? button('step', `${icon('left')}<span class="prev">Previous</span>`, { data: { id: STEPS[i - 1].id }, aria: `Previous: ${STEPS[i - 1].name}` }) : button('home', `${icon('left')}<span class="prev">Previous</span>`, { aria: 'Previous: start screen' });
    const jump = state.reached === LAST && i < LAST - 1 ? button('step', '<span><span class="wide">Back to b</span><span class="narrow">B</span>lueprint</span>', { cls: 'btn quiet', data: { id: 'blueprint' }, aria: 'Back to blueprint' }) : '';
    return `<footer class="foot">${back}<div class="row end">${jump}${button('next', `<span><span class="wide">Next: </span>${esc(STEPS[i + 1].name)}</span>${icon('right')}`, { cls: 'btn solid' })}</div></footer>`;
  }

  /* ==================== Blueprint ==================== */

  function blueprintScreen() {
    const cx = L.complexity(c);
    const k = L.costs(c);
    const issues = STEPS.slice(0, LAST).filter(s => ['review', 'open'].includes(L.stepStatus(state, c, s.id)));
    const clash = L.conflicts(c);
    const assumed = window.Questions.QUESTIONS.filter(q => c.visible.has(q.id) && state.assumed[q.id]);
    const extras = c.services.filter(s => s !== 'none').map(s => L.question('services').options.find(o => o.id === s));
    const p = id => L.picked(c, id);
    const box = (label, name, where) => `<li><span>${label}</span><b>${esc(name)}</b>${where ? `<small>${esc(where)}</small>` : ''}</li>`;
    const scope = ['type', 'audience', 'stage', 'count', 'users', 'sensitive', 'features'].map(L.question);
    const names = { type: 'Product', audience: 'Main users', stage: 'First version', count: 'Features on day one', users: 'Users each month', sensitive: 'Private information', features: 'Features' };
    const signin = c.accounts === 'no' ? '' : [L.answerText(L.question('methods'), c.methods), `Permissions: ${L.answerText(L.question('roles'), c.roles).toLowerCase()}`, `Second step: ${L.answerText(L.question('mfa'), c.mfa).toLowerCase()}`].join('. ') + '.';
    const section = (title, body) => `<section class="bp"><h2>${title}</h2><div>${body}</div></section>`;

    return `<div class="blueprint"><header class="step-head"><p class="count">Step ${STEPS.length} of ${STEPS.length}: your blueprint</p><h1 tabindex="-1">${esc(cap(c.name))}</h1><p class="lead">${esc(L.describe(c))}</p></header>
      ${state.approved ? `<div class="notice plain done" role="status">${icon('check')}<div><b>Blueprint approved</b><p>In the full product, screen design would start here, using these decisions. This wireframe ends at the plan. You can still change anything.</p></div></div>` : ''}
      ${clash.length || issues.length ? `<div class="notice" role="status">${icon('alert')}<div><b>Check these before you approve</b><ul>${each(clash, x => `<li>${esc(x.message)} ${button('step', `Open ${esc(STEPS[L.stepIndex(x.step)].name)}`, { cls: 'link', data: { id: x.step } })}</li>`)}${each(issues.filter(s => !clash.some(x => x.step === s.id)), s => `<li>${esc(s.name)} ${L.stepStatus(state, c, s.id) === 'review' ? 'has new advice.' : 'is not finished.'} ${button('step', `Open ${esc(s.name)}`, { cls: 'link', data: { id: s.id } })}</li>`)}</ul></div></div>` : ''}
      <dl class="facts three head"><div><dt>Complexity</dt><dd>${esc(cx.level.name)} ${meter(cx)}</dd></div><div class="guess"><dt>Typical build time</dt><dd>${esc(cx.level.time)}</dd></div><div class="guess"><dt>Monthly running cost</dt><dd>${L.money(k.now)}</dd></div></dl>
      ${section('How it fits together', `<ol class="flow">${box('People use', p('frontend').name, `Lives on ${p('webHost').name}`)}${c.pick.backend === 'none' ? '' : box('which asks', p('backend').name, `Lives on ${p('dataHost').name}`) + box('which stores in', p('database').name)}</ol>
        ${extras.length ? `<p class="soft">Connected to outside services for: ${esc(extras.map(o => o.label.toLowerCase()).join(', '))}.</p>` : ''}`)}
      ${section('Your decisions', `<ul class="rows">${each(DECISIONS, d => { const r = c.ranked[d.id].find(x => x.id === c.pick[d.id]); return `<li><span class="row-label">${esc(d.label)}</span><div><b>${esc(r.option.name)}</b>${r.id !== c.rec[d.id] ? ' <span class="tag dashed">Your choice, not our suggestion</span>' : ''}<p>${esc(r.forIt[0] || r.option.what)}</p>${d.id === 'auth' && signin ? `<p>${esc(signin)}</p>` : ''}</div>${button('step', 'Change', { cls: 'link', data: { id: d.step }, aria: `Change ${d.label}` })}</li>`; })}</ul>`)}
      ${section('Scope', `${c.idea.problem ? `<p>${esc(c.idea.problem)}</p>` : ''}<ul class="rows">${each(scope, q => `<li><span class="row-label">${names[q.id]}</span><div>${esc(L.answerText(q, c[q.id]))}</div>${button('edit', 'Change', { cls: 'link', data: { id: q.id }, aria: `Change ${names[q.id]}` })}</li>`)}</ul>`)}
      ${section('Outside services', extras.length ? `<ul class="rows">${each(extras, o => `<li><span class="row-label">${esc(o.label)}</span><div>${esc(o.good)}. ${esc(o.watch)}.</div></li>`)}</ul>${button('edit', 'Change services', { cls: 'link', data: { id: 'services' } })}` : `<p>None for now. ${button('edit', 'Add one', { cls: 'link', data: { id: 'services' } })}</p>`)}
      ${section('Monthly cost', costTable())}
      ${section('When you may outgrow this', `<ul class="limits">${each(L.limits(c), x => `<li><b>${esc(x.when)}</b>, ${esc(x.then)}</li>`)}</ul>`)}
      ${L.privacy(c).length ? section('Privacy and payment rules', privacyBlock(false)) : ''}
      ${assumed.length ? section('What we chose for you', `<p>You asked us to choose ${assumed.length === 1 ? 'one answer' : `${assumed.length} answers`}. Check any that matter to you.</p>${disclosure('assumed', 'Show what we chose', `<ul class="rows">${each(assumed, q => `<li class="guess"><span class="row-label">${esc(L.text(q.title, c))}</span><div>${esc(L.answerText(q, state.answers[q.id]))}</div>${button('edit', 'Change', { cls: 'link', data: { id: q.id }, aria: `Change: ${L.text(q.title, c)}` })}</li>`)}</ul>`)}`) : ''}
      <footer class="foot">${button('step', `${icon('left')}<span class="prev">Previous</span>`, { data: { id: STEPS[LAST - 1].id }, aria: `Previous: ${STEPS[LAST - 1].name}` })}<div class="row end">${button('print', '<span>Print<span class="wide"> or save as PDF</span></span>', { aria: 'Print or save as PDF' })}${state.approved ? '' : button('approve', `<span>Approve<span class="wide"> blueprint</span></span>${icon('check')}`, { cls: 'btn solid', aria: 'Approve blueprint' })}</div></footer></div>`;
  }

  /* ==================== Rendering ==================== */

  const keyOf = el => (el && el.dataset && el.dataset.act ? [el.dataset.act, el.dataset.id, el.dataset.value].join('|') : null);

  /* focus: a CSS selector inside main to move to. Without it, focus stays where it was. */
  function render(focus) {
    const held = keyOf(document.activeElement);
    c = L.resolve(state);
    renderTop(); renderSteps(); renderPlan();
    $('main').className = `main ${state.step}`;
    $('main').innerHTML = state.step === 'start' ? startScreen() : state.step === 'blueprint' ? blueprintScreen() : stepScreen();
    document.title = `${state.step === 'start' ? '' : `${STEPS[L.stepIndex(state.step)].name} · `}Guided Builder · Wireframe`;
    if (focus === 'top') {
      window.scrollTo(0, 0);
      $('main').querySelector('h1').focus({ preventScroll: true });
    } else if (focus) {
      const el = $('main').querySelector(focus);
      if (!el) return;
      el.focus({ preventScroll: true });
      (el.closest('[data-q]') || el).scrollIntoView({ block: 'start', behavior: calm() ? 'auto' : 'smooth' });
    } else if (held) {
      const el = [...document.querySelectorAll('[data-act]')].find(x => keyOf(x) === held);
      if (el) el.focus({ preventScroll: true });
    }
  }

  const RESULT = '.decision h2';
  /* After an answer: go to the next question, or to the result when the step is complete. */
  function focusNext() {
    const q = openQuestion();
    return q ? `#q-${q.id}` : RESULT;
  }

  /* ==================== Changes ==================== */

  function setAnswer(q, value, assumed) {
    const before = c;
    const clean = L.cleanAnswer(q, value);
    if (clean === undefined) return false;
    state.answers[q.id] = clean;
    if (assumed) state.assumed[q.id] = true; else delete state.assumed[q.id];
    state.approved = false;
    c = L.resolve(state);
    const relevant = DECISIONS.filter(d => state.picks[d.id]).map(d => d.id);
    ui.change = q.type === 'text' ? null : { id: q.id, items: L.compare(before, c, relevant) };
    ui.editing = null; ui.draft = null; ui.nudge = false;
    save();
    return true;
  }

  /* Keeps half-finished typing or ticks when someone moves on without pressing Continue. */
  function commitDraft() {
    if (!ui.draft) return;
    const q = L.question(ui.draft.id);
    const v = ui.draft.value;
    const filled = q.type === 'multi' ? v.length : Object.values(v).some(x => String(x || '').trim());
    if (filled) setAnswer(q, v);
  }

  function goTo(stepId, focus = 'top') {
    commitDraft();
    state.step = stepId;
    state.reached = Math.max(state.reached, L.stepIndex(stepId));
    Object.assign(ui, { editing: null, draft: null, change: null, stepsOpen: false, planOpen: false, nudge: false });
    save();
    render(focus);
  }

  function leave() {
    commitDraft();
    if (state.step !== 'start') state.last = state.step;
    state.step = 'start';
    ui.stepsOpen = false;
    const ok = save();
    render('top');
    return ok;
  }

  /* words: an idea typed on the homepage. It waits in the first question, ready to edit. */
  function begin(next, words) {
    const run = () => {
      state = next;
      Object.assign(ui, { editing: null, draft: null, change: null, nudge: false });
      ui.open.clear();
      c = L.resolve(state);
      goTo(state.step === 'start' ? STEPS[0].id : state.step);
      if (words) { ui.draft = { id: 'idea', value: words }; render('top'); }
    };
    if (hasProject()) confirmBox('Replace your saved project?', `This prototype keeps one project at a time. ${cap(c.name)} will be removed from this device.`, 'Replace it', run);
    else run();
  }

  const ACTIONS = {
    home() { if (state.step !== 'start') leave(); },
    exit() { toast(leave() ? 'Saved on this device. Come back any time.' : 'This browser blocked saving. Keep this tab open.'); },
    resume() { goTo(resumeStep()); },
    new() { begin(L.newState()); },
    sample(d) { begin(L.sampleState(d.id)); },
    restart() { confirmBox('Start over?', 'Your answers will be removed from this device.', 'Start over', () => { state = L.newState(); ui.draft = null; ui.open.clear(); save(); render('top'); }); },
    step(d) { goTo(d.id); },
    toggleSteps() { ui.stepsOpen = !ui.stepsOpen; renderSteps(); $('steps').querySelector('.steps-toggle').focus(); },
    togglePlan() { ui.planOpen = !ui.planOpen; renderPlan(); $('plan').querySelector('.plan-toggle').focus(); },
    edit(d) {
      commitDraft();
      const q = L.question(d.id);
      if (state.step !== q.step) goTo(q.step);
      ui.editing = q.id; ui.draft = null; ui.change = null; ui.nudge = false;
      render(`#q-${q.id}`);
    },
    answer(d) { if (setAnswer(L.question(d.id), d.value)) render(focusNext()); },
    toggle(d) {
      const list = draftFor(L.question(d.id));
      const on = list.includes(d.value);
      ui.draft.value = on ? list.filter(x => x !== d.value) : d.value === 'none' ? ['none'] : list.filter(x => x !== 'none').concat(d.value);
      ui.nudge = false;
      render();
    },
    commit() {
      const q = openQuestion();
      const v = ui.draft && ui.draft.id === q.id ? ui.draft.value : draftFor(q);
      if (q.type === 'text' && !String(v.name || '').trim() && !String(v.problem || '').trim()) {
        ui.nudge = 'Write a few words in either box. A rough idea is enough.';
        return render('#f-name');
      }
      if (!setAnswer(q, v)) {
        ui.nudge = 'Pick at least one, or use “Choose for me” below.';
        return render(`#q-${q.id}`);
      }
      render(focusNext());
    },
    suggest(d) { const q = L.question(d.id); if (setAnswer(q, q.suggest(c), true)) render(focusNext()); },
    suggestAll() {
      commitDraft();
      let left;
      let skippedIdea = false;
      /* One at a time, because an answer can add or remove later questions. */
      while ((left = L.unanswered(c, state.step).filter(q => q.type !== 'text')).length) setAnswer(left[0], left[0].suggest(c), true);
      if (L.unanswered(c, state.step).length) skippedIdea = true;
      ui.change = null;
      if (skippedIdea) ui.nudge = 'We chose the rest. Only you can describe your idea.';
      render(focusNext());
    },
    pick(d) {
      const before = c;
      state.picks[d.id] = { id: d.value, rec: c.rec[d.id] };
      state.approved = false;
      c = L.resolve(state);
      /* Choosing one thing can change the advice for another, so record the advice as it is now. */
      state.picks[d.id].rec = c.rec[d.id];
      save();
      const changed = L.compare(before, c, DECISIONS.filter(x => x.id !== d.id && state.picks[x.id]).map(x => x.id));
      const step = L.decision(d.id).step;
      /* A clash matters more than the card that was just chosen, so show that first. */
      if (L.conflicts(c).some(x => x.step === state.step)) render('.clash');
      else render(`[data-d="${step === state.step ? d.id : L.stepDecisions(state.step)[0].id}"] h2`);
      toast([`${L.picked(c, d.id).name} selected.`].concat(changed).join(' '));
    },
    next() {
      commitDraft();
      if (L.unanswered(c, state.step).length) {
        ui.nudge = 'Answer this first, or let us choose for you.';
        const q = openQuestion();
        if (q.type === 'text') ui.nudge = 'Tell us a little about your idea first.';
        return render(`#q-${q.id}`);
      }
      /* Moving on accepts what is selected. If our advice changed since, the choice stays marked until answered. */
      L.stepDecisions(state.step).forEach(x => { if (!state.picks[x.id] || state.picks[x.id].id !== c.pick[x.id]) state.picks[x.id] = { id: c.pick[x.id], rec: c.rec[x.id] }; });
      goTo(STEPS[L.stepIndex(state.step) + 1].id);
    },
    approve() {
      const open = STEPS.slice(0, LAST).some(s => ['review', 'open'].includes(L.stepStatus(state, c, s.id)));
      if (open || L.conflicts(c).length) { render('top'); toast('A few things need your attention first.'); return; }
      state.approved = true; save(); render('top');
    },
    print() { window.print(); }
  };

  document.addEventListener('click', e => {
    const el = e.target.closest('[data-act]');
    if (el && !el.disabled) ACTIONS[el.dataset.act](el.dataset);
  });
  document.addEventListener('input', e => {
    const field = e.target.dataset && e.target.dataset.field;
    if (field) draftFor(L.question('idea'))[field] = e.target.value;
  });
  document.addEventListener('keydown', e => {
    if (e.key === 'Enter' && e.target.id === 'f-name') { e.preventDefault(); $('f-problem').focus(); }
  });
  /* "toggle" does not bubble, so listen on the way down. */
  document.addEventListener('toggle', e => {
    const key = e.target.dataset && e.target.dataset.key;
    if (key) { if (e.target.open) ui.open.add(key); else ui.open.delete(key); }
  }, true);
  window.addEventListener('pagehide', () => { if (ui.draft) { commitDraft(); } });

  /* The homepage links here with #new, #resume, #idea=… or #example=…
     The part after # stays in the browser. It is removed once read, so a refresh does not start again. */
  function openFromHomepage() {
    const from = new URLSearchParams(location.hash.slice(1));
    const known = ['new', 'resume', 'idea', 'example'].find(k => from.has(k));
    if (!known) return;
    try { history.replaceState(null, '', location.pathname + location.search); } catch (err) { location.hash = ''; }
    if (known === 'resume') { if (hasProject()) goTo(resumeStep()); return; }
    if (known === 'example') {
      const next = L.sampleState(from.get('example'));
      if (Object.keys(next.answers).length) { next.step = 'blueprint'; begin(next); }
      return;
    }
    const words = L.cleanAnswer(L.question('idea'), { problem: (from.get('idea') || '').trim() });
    begin(L.newState(), words.problem ? words : null);
  }

  render();
  openFromHomepage();
})();
