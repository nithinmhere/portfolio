/* ==========================================================
   Stage 5 — Design Validation
   Validation protocols (linked to user needs only), product
   basis, runs with CAPA link for non-pass outcomes, user-needs
   coverage with expandable chains, add user need.
   Validation gate checks.
   ========================================================== */
(() => {
  'use strict';
  const {
    S, V, PROJECT, ic, esc, pname, prole, now, d8, log, can, need,
    stageDef, rec, nextId, editable, activeInputs, latest, resultOf, needInputs, valForNeed, needCov, outsFor, verFor,
    st, idc, ids, vchips, outcomeDot, tag, banner, head, card, kv, checks, btn, actAs, empty,
    E, fld, inp, txa, sel, radios, picks, sbtn, view, act, form, modalView, alias, open, close, modal, foot,
    approvalCard, resultCard, comments, historyList, toast, filt, readyFor, missing
  } = DC;

  const METHODS = ['Clinical', 'Usability', 'Simulation', 'Biocompatibility', 'Shelf-life', 'Sterilization'];
  const BASIS = [['Representative product', 'Representative product', 'Production-equivalent build'], ['Initial production units', 'Initial production units', 'Lot numbers recorded at execution']];
  const needItems = () => S.needs.slice().sort((a, b) => a.id.localeCompare(b.id)).map(n => [n.id, `${idc(n.id)} ${esc(n.stmt)}`]);

  readyFor('VAL', p => [!p.title && 'Title', !p.method && 'Method', !p.needs.length && 'Linked user need', !p.basis && 'Product basis'].filter(Boolean));

  stageDef('validation', {
    checks: () => {
      const notA = S.val.filter(p => p.status !== 'Approved');
      const missingN = S.needs.filter(n => needCov(n) === 'Missing evidence');
      const condNoCapa = S.val.filter(p => latest(p) && latest(p).outcome !== 'Pass' && !latest(p).capa);
      const notRun = S.val.filter(p => !latest(p));
      const noResult = S.val.filter(p => latest(p) && !resultOf(p));
      return [
        [notA.length ? 'bad' : 'ok', 'All validation protocols approved', notA.length ? notA.map(p => p.id).join(', ') : `${S.val.length} of ${S.val.length}`],
        [notRun.length ? 'bad' : 'ok', 'Every protocol executed', notRun.length ? `Not run: ${notRun.map(p => p.id).join(', ')}` : ''],
        [noResult.length ? 'bad' : 'ok', 'Every protocol has an overall result', noResult.length ? `No result yet: ${noResult.map(p => p.id).join(', ')}` : ''],
        [missingN.length ? 'bad' : 'ok', 'Every user need has validation evidence', missingN.length ? missingN.map(n => n.id).join(', ') : ''],
        [condNoCapa.length ? 'bad' : 'ok', 'Non-pass outcomes link a CAPA or nonconformance', condNoCapa.length ? condNoCapa.map(p => p.id).join(', ') : '']
      ];
    },
    progress: () => { const done = S.needs.filter(n => needCov(n) === 'Validated').length; return { done, total: S.needs.length, label: `${done} of ${S.needs.length} needs validated` }; }
  });

  DC.VV.val = () => `<table class="tbl"><thead><tr><th>ID</th><th>Title</th><th>Method</th><th>User needs</th><th>Product basis</th><th>Overall result</th><th>Status</th></tr></thead><tbody>
    ${S.val.map(p => { const l = latest(p); return `<tr class="click" data-act="go" data-to="val/${p.id}"><td>${idc(p.id)}</td><td>${esc(p.title)}</td><td>${esc(p.method)}</td><td>${ids(p.needs)}</td><td class="m">${esc(p.basis)}</td>
      <td>${resultOf(p) ? st(resultOf(p).outcome, 1) : l ? tag('Result pending', 'amber') : '<span class="muted">No runs</span>'}</td><td>${st(p.status)}</td></tr>`; }).join('')}
    </tbody></table>`;

  /* ---------- Validation protocol ---------- */
  const valPage = id => {
    const p = rec(id);
    if (!p) return empty('Protocol not found.');
    const canEdit = editable(p) && can('author');
    const l = latest(p);
    const execGate = p.status !== 'Approved' ? need(false, 'Runs open once the protocol is approved.') : 'run.exec';
    const body = canEdit ? `<form data-form="val.edit" data-fid="${p.id}" novalidate class="stackv">
        ${card('Protocol', `<div class="fields">
          ${DC.ro('Protocol ID', p.id, { cls: 'ro' })}
          ${fld('Method', sel('method', METHODS, p.method), { req: 1, hint: METHODS.join(' · ') })}
          ${fld('Title', inp('title', p.title, { err: E('val.edit', 'title') }), { req: 1, full: 1, err: E('val.edit', 'title') })}
          ${fld('Linked user needs', `${picks('needs', needItems(), p.needs, { h: 200 })}<div class="ddn">${ic('info')}Only user needs can be linked to a validation protocol.</div>`, { req: 1, full: 1 })}
        </div>`)}
        ${card('Product basis', DC.radios('basis', BASIS, p.basis, 'row2'), tag('Required', 'req'))}
        ${card('Study', `<div class="fields">${fld('Participants', inp('participants', p.participants))}${fld('Setting', inp('setting', p.setting))}${fld('Evidence document', inp('evidence', p.evidence, { ph: 'DOC-0xxx' }))}</div>`)}
        <div class="row"><span class="sp"></span>${sbtn('Save draft', 'check', 'dark')}</div></form>`
      : `<div class="stackv">${card('Protocol', kv([['Method', esc(p.method)], ['User needs', ids(p.needs)], ['Product basis', esc(p.basis)]]), p.status === 'Approved' ? tag('Locked', 'lockd', 'lock') : editable(p) ? `<span class="small muted">${ic('lock')} Read-only for ${esc(prole(V.me))} ${actAs('MC')}</span>` : '')}
        ${card('Study', kv([['Participants', esc(p.participants) || '—'], ['Setting', esc(p.setting) || '—'], ['Evidence', p.evidence ? idc(p.evidence) : '—']]))}</div>`;
    const runs = card(`Runs · ${p.runs.length}`, p.runs.length ? `<div class="tl">${p.runs.slice().reverse().map((r, i) => `<div class="ev ${r.outcome === 'Pass' ? 'pass' : r.outcome === 'Fail' ? 'fail' : 'cond'} ${i === 0 ? 'cur' : ''}">
        <div class="eh"><b>Run ${r.n}</b>${st(r.outcome, 1)}<span class="small muted">${d8(r.at)}</span><span class="right small muted">Executed by ${esc(pname(r.by))}</span></div>
        <p class="prose" style="margin-top:10px">${esc(r.observed)}</p>
        ${r.capa ? `<div class="manifest" style="margin-top:12px">${ic('link')}<div><b>CAPA or nonconformance</b> · ${esc(r.capa)}</div><span class="tag ok right">${ic('check')}Linked</span></div>` : ''}</div>`).join('')}</div>` : '<p class="prose">No runs yet. Runs open once the protocol is approved.</p>',
      btn(`Execute run ${p.runs.length + 1}`, 'play', 'sm dark', 'val.run', { id: p.id }, execGate));
    return `${head(`${esc(p.title) || 'Untitled protocol'} ${st(resultOf(p) ? resultOf(p).outcome : p.status)}`, `${idc(p.id)} &nbsp;Validation protocol · Design Validation${l ? ` · ${resultOf(p) ? `overall result ${resultOf(p).outcome}` : 'overall result pending'}` : ''}`,
        (p.status === 'Approved' ? btn('Raise design change', 'chg', '', 'change.new', { ids: p.id }, 'change.raise') : '') + btn(`Execute run ${p.runs.length + 1}`, 'play', 'dark', 'val.run', { id: p.id }, execGate),
        `<a href="#vv/val">Design Validation</a>${ic('chev')}${p.id}`)}
      <div class="with-rail"><div class="stackv">${body}${runs}${resultCard(p)}
        ${p.comments && p.comments.length ? card('Review comments', comments(p)) : ''}
        ${card('History', historyList(p.id))}
      </div><div class="rail">
        ${approvalCard(p)}
        ${card('Coverage', `<table class="tbl compact"><tbody>${p.needs.map(n => `<tr><td>${idc(n)}</td><td>${tag(needCov(rec(n)), needCov(rec(n)) === 'Validated' ? 'ok' : needCov(rec(n)) === 'Conditional' ? 'amber' : 'red')}</td></tr>`).join('')}</tbody></table>`)}
      </div></div>`;
  };
  view('val', p => ({ main: valPage(p[0]) }), 'validation', 'Validation protocol');
  form('val.edit', (v, d) => {
    const p = rec(d.fid);
    if (!v.title) return { title: 'Title is required.' };
    Object.assign(p, { method: v.method, title: v.title, needs: v.needs, basis: v.basis || p.basis, participants: v.participants, setting: v.setting, evidence: v.evidence });
    log('edited', p.id);
    toast(`${p.id} saved`, { sub: missing(p).length ? `Still missing: ${missing(p).join(', ')}` : 'Ready to submit for review' });
  });

  act('val.new', () => open('val.new'));
  modalView('val.new', () => modal({
    form: 'val.new', title: 'New validation protocol', sub: `${nextId('VAL', S.val)} · traces to user needs`,
    body: `<div class="fields">
      ${fld('Title', inp('title', '', { err: E('val.new', 'title') }), { req: 1, err: E('val.new', 'title') })}
      ${fld('Method', sel('method', METHODS, 'Usability'), { req: 1 })}
      ${fld('Linked user needs', `${picks('needs', needItems(), [], { h: 200, err: E('val.new', 'needs') })}<div class="ddn">${ic('info')}Only user needs can be linked to a validation protocol.</div>`, { full: 1, req: 1, err: E('val.new', 'needs') })}
      <div class="full">${fld('Product basis', radios('basis', BASIS, 'Representative product', 'row2'), { req: 1 })}</div>
    </div>`,
    foot: foot('Created as a draft', sbtn('Create protocol', 'plus', 'dark', 'author'))
  }));
  form('val.new', v => {
    const e = {};
    if (!v.title) e.title = 'Give the protocol a title.';
    if (!v.needs.length) e.needs = 'Link at least one user need.';
    if (Object.keys(e).length) return e;
    const id = nextId('VAL', S.val);
    S.val.push({ id, title: v.title, method: v.method, needs: v.needs, basis: v.basis, participants: '', setting: '', evidence: '', status: 'In Progress', review: null, signs: [], runs: [] });
    log('created', id, v.title);
    close();
    location.hash = `val/${id}`;
    toast(`${id} created`, { kind: 'ok' });
  });

  act('val.run', d => open('val.run', { id: d.id }));
  modalView('val.run', m => {
    const p = rec(m.id);
    return modal({
      form: 'val.run', title: `Execute run ${p.runs.length + 1}`, sub: `${p.id} · ${esc(p.title)} · ${p.needs.join(', ')}`,
      body: `<div class="stackv">
        ${fld('Outcome', radios('outcome', [['Pass', 'Pass'], ['Fail', 'Fail'], ['Conditional', 'Conditional', 'Passed with findings']], '', 'row3'), { req: 1, err: E('val.run', 'outcome') })}
        ${fld('Observed result', txa('observed', '', { rows: 3, err: E('val.run', 'observed') }), { req: 1, err: E('val.run', 'observed') })}
        <div class="if-nonpass">${fld('CAPA or nonconformance link', inp('capa', '', { ph: 'CAPA-… or NC-…', err: E('val.run', 'capa') }), { req: 1, err: E('val.run', 'capa'), hint: 'Required for any validation outcome other than Pass.' })}</div>
      </div>`,
      foot: foot('Runs are permanent', sbtn('Save run', 'check', 'dark', 'run.exec'))
    });
  });
  form('val.run', v => {
    const e = {};
    if (!v.outcome) e.outcome = 'Choose an outcome.';
    if (!v.observed) e.observed = 'Record the observed result.';
    if (v.outcome && v.outcome !== 'Pass' && !v.capa) e.capa = 'Link a CAPA or nonconformance.';
    if (Object.keys(e).length) return e;
    const p = rec(V.modal.id);
    const r = { n: p.runs.length + 1, at: now(), by: V.me, outcome: v.outcome, observed: v.observed };
    if (v.outcome !== 'Pass') r.capa = v.capa;
    p.runs.push(r);
    log(`recorded a ${v.outcome} run on`, p.id, v.observed);
    close();
    toast(`${p.id} run ${r.n}: ${v.outcome}`, { kind: v.outcome === 'Pass' ? 'ok' : '', sub: 'Next: record the overall result' });
  });

  /* ---------- User-needs coverage ---------- */
  const coveragePage = open_ => {
    const counts = { Validated: 0, Conditional: 0, 'Missing evidence': 0 };
    S.needs.forEach(n => { counts[needCov(n)]++; });
    const cls = s => (s === 'Missing evidence' ? 'red' : s === 'Conditional' ? 'amber' : 'ok');
    const rows = S.needs.slice().sort((a, b) => ['Missing evidence', 'Conditional', 'Validated'].indexOf(needCov(a)) - ['Missing evidence', 'Conditional', 'Validated'].indexOf(needCov(b))).map(n => {
      const ins = needInputs(n);
      const vals = valForNeed(n.id);
      const c = needCov(n);
      const isOpen = open_ === n.id;
      const outs = [...new Set(ins.flatMap(i => outsFor(i).map(o => o.id)))];
      const vers = [...new Set(ins.flatMap(i => verFor(i).map(p => p.id)))];
      const exp = isOpen ? `<tr class="expand"><td colspan="6"><div class="chain">${idc(n.id)}${ic('arrow')}${ids(ins)}${ic('arrow')}${ids(outs, '<span class="id miss">no output</span>')}${ic('arrow')}${vers.map(x => `${idc(x)}${outcomeDot(DC.outcomeOf(x))}`).join(' ') || '<span class="id miss">no verification</span>'}${ic('arrow')}${vals.map(v => `${idc(v.id)} ${latest(v) ? st(latest(v).outcome, 1) : '<span class="muted">not run</span>'}${latest(v)?.capa ? ` <span class="muted">· ${esc(latest(v).capa)} linked</span>` : ''}`).join(' ') || '<span class="id miss">no validation</span>'}</div></td></tr>` : '';
      return `<tr class="click ${isOpen ? 'sel' : ''}" data-act="go" data-to="${isOpen ? 'coverage' : `coverage/${n.id}`}"><td>${idc(n.id)}</td><td>${esc(n.stmt)}</td><td>${ids(ins)}</td><td>${vchips(vals.map(v => v.id))}</td><td>${tag(c, cls(c))}</td><td>${c === 'Validated' ? '<span class="muted">—</span>' : '<span class="m small">Validation gate</span>'} ${ic(isOpen ? 'chevd' : 'chev')}</td></tr>${exp}`;
    }).join('');
    return `${head('User-needs coverage', `<b>${PROJECT.code}</b> · Validation traced to user needs · feeds the Validation and Transfer gate checks`, btn('Add user need', 'plus', 'dark', 'need.new', {}, 'author'),
        `<a href="#vv/val">Design Validation</a>${ic('chev')}User-needs coverage`)}
      <div class="grid4" style="margin-bottom:16px">
        <div class="stat"><div class="k">User needs</div><div class="v">${S.needs.length}</div></div>
        <div class="stat"><div class="k">Validated</div><div class="v" style="color:var(--ok)">${counts.Validated}</div></div>
        <div class="stat"><div class="k">Conditional</div><div class="v" style="color:var(--amber)">${counts.Conditional}</div></div>
        <div class="stat ${counts['Missing evidence'] ? 'alert' : ''}"><div class="k">Missing evidence</div><div class="v" style="color:var(--red)">${counts['Missing evidence']}</div></div>
      </div>
      <table class="tbl"><thead><tr><th>Need</th><th>Statement</th><th>Inputs</th><th>Validation</th><th>Coverage</th><th>Blocks</th></tr></thead><tbody>${rows}</tbody></table>`;
  };
  view('coverage', p => ({ main: coveragePage(p[0]) }), 'validation', 'User-needs coverage');

  act('need.new', () => open('need.new'));
  modalView('need.new', () => modal({
    form: 'need.new', title: 'Add user need', sub: `${nextId('UN', S.needs)} · Tier 1 of the traceability matrix`,
    body: `<div class="stackv">${fld('Statement', inp('stmt', '', { ph: 'What the user needs to be able to do', err: E('need.new', 'stmt') }), { req: 1, err: E('need.new', 'stmt') })}
      ${fld('Derived design inputs', picks('inputs', activeInputs().map(r => [r.id, `${idc(r.id)} ${esc(r.stmt)}`]), [], { h: 200 }))}</div>`,
    foot: foot('A validation protocol must cover every user need', sbtn('Add user need', 'plus', 'dark', 'author'))
  }));
  form('need.new', v => {
    if (!v.stmt) return { stmt: 'Write the user need.' };
    const id = nextId('UN', S.needs);
    S.needs.push({ id, stmt: v.stmt, inputs: v.inputs });
    log('added user need', id, v.stmt);
    close();
    toast(`${id} added`, { sub: 'Shows as missing evidence until validated' });
  });

  /* ---------- Tour aliases ---------- */
  alias('validation-tabs', 'vv/val');
  alias('validation-protocol', 'val/VAL-002');
  alias('validation-coverage', 'coverage/UN-002');
})();
