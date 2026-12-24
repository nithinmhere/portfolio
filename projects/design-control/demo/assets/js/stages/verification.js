/* ==========================================================
   Stage 4 — Design Verification
   V&V list page (shared with validation.js), verification
   protocol detail (edit, submit, sign), inherited acceptance
   criteria, run execution with outcome and disposition, and
   Quality dispositions on failed runs. Verification gate checks.
   ========================================================== */
(() => {
  'use strict';
  const {
    S, V, PROJECT, ic, esc, pname, prole, now, d8, dt, log, can, need,
    stageDef, rec, nextId, editable, activeInputs, latest, resultOf, outcomeOf,
    st, idc, ids, vchips, tag, banner, head, card, kv, checks, fileRow, btn, go, actAs, empty,
    E, fld, inp, txa, sel, radios, checkbox, picks, sbtn, view, act, form, modalView, alias, open, close, modal, foot,
    approvalCard, resultCard, comments, historyList, toast, taskSource, filt, readyFor, missing
  } = DC;

  const METHODS = ['Test', 'Inspection', 'Analysis', 'Demonstration'];
  const DISPO = [['Justified deviation', 'Justified deviation'], ['Rerun reference', 'Rerun reference'], ['Design change reference', 'Design change reference'], ['CAPA or nonconformance', 'CAPA or nonconformance']];
  DC.VV = DC.VV || {};

  readyFor('VER', p => [!p.title && 'Title', !p.method && 'Method', !p.env && 'Test environment', !p.inputs.length && 'Linked design input', p.sampling && !p.sample && 'Sample size', p.sampling && !p.rationale && 'Statistical rationale'].filter(Boolean));

  const verGaps = () => {
    const noProto = activeInputs().filter(i => !i.noOutput && !S.ver.some(p => p.inputs.includes(i.id)));
    const notRun = S.ver.filter(p => !latest(p));
    const failNoDisp = S.ver.filter(p => latest(p)?.outcome === 'Fail' && !latest(p).disposition);
    const noResult = S.ver.filter(p => latest(p) && !resultOf(p));
    const notPass = S.ver.filter(p => resultOf(p) && resultOf(p).outcome !== 'Pass');
    return { noProto, notRun, failNoDisp, noResult, notPass };
  };
  stageDef('verification', {
    checks: () => {
      const g = verGaps();
      const notA = S.ver.filter(p => p.status !== 'Approved');
      return [
        [notA.length ? 'bad' : 'ok', 'All protocols approved', notA.length ? `${notA.length} not approved · ${notA.map(p => p.id).join(', ')}` : `${S.ver.length} of ${S.ver.length}`],
        [g.noProto.length ? 'bad' : 'ok', 'Every design input has a verification protocol', g.noProto.length ? g.noProto.map(i => i.id).join(', ') : ''],
        [g.notRun.length ? 'bad' : 'ok', 'Every protocol executed', g.notRun.length ? `Not run: ${g.notRun.map(p => p.id).join(', ')}` : ''],
        [g.failNoDisp.length ? 'bad' : 'ok', 'Failed runs have a disposition', g.failNoDisp.length ? g.failNoDisp.map(p => `${p.id} run ${latest(p).n}`).join(', ') : ''],
        [g.noResult.length || g.notPass.length ? 'bad' : 'ok', 'Overall result is Pass on every protocol', [g.noResult.length ? `No result yet: ${g.noResult.map(p => p.id).join(', ')}` : '', g.notPass.length ? `Not Pass: ${g.notPass.map(p => `${p.id} (${resultOf(p).outcome})`).join(', ')}` : ''].filter(Boolean).join(' · ')]
      ];
    },
    progress: () => { const done = S.ver.filter(p => resultOf(p)?.outcome === 'Pass').length; return { done, total: S.ver.length, label: `${done} of ${S.ver.length} protocols passed` }; },
    risk: () => [...new Set(S.ver.flatMap(p => p.hazards || []))]
  });

  taskSource(k => (k === 'LO' ? S.ver.flatMap(p => p.runs.filter(r => r.outcome === 'Fail' && !r.disposition).map(r => ({ text: `Record a disposition for ${p.id} run ${r.n}`, sub: p.title, go: `ver/${p.id}` }))) : []));

  /* ---------- V&V list (screens registered by verification.js and validation.js) ---------- */
  const vvPage = tab => {
    const t = tab === 'val' ? 'val' : 'ver';
    const sk = t === 'ver' ? 'verification' : 'validation';
    const title = t === 'ver' ? 'Design Verification' : 'Design Validation';
    const sub = t === 'ver' ? 'Did we build it right? Traces to design inputs.' : 'Did we build the right thing? Traces to user needs.';
    return `${head(title, `<b>${PROJECT.code}</b> · ${sub}`,
        (t === 'val' ? go('User-needs coverage', 'trace', '', 'coverage') : '') +
        go(`${t === 'ver' ? 'Verification' : 'Validation'} gate`, 'shield', '', `gate/${sk}`) + btn('New protocol', 'plus', 'dark', t === 'ver' ? 'ver.new' : 'val.new', {}, 'author'))}
      ${DC.VV[t] ? DC.VV[t]() : ''}`;
  };
  view('vv', p => ({ main: vvPage(p[0]) }), p => (p[0] === 'val' ? 'validation' : 'verification'), 'Verification and validation');
  DC.VV.ver = () => `<table class="tbl"><thead><tr><th>ID</th><th>Title</th><th>Method</th><th>Design inputs</th><th>Outputs</th><th>Runs</th><th>Overall result</th><th>Status</th></tr></thead><tbody>
    ${S.ver.map(p => { const l = latest(p); return `<tr class="click" data-act="go" data-to="ver/${p.id}"><td>${idc(p.id)}</td><td>${esc(p.title)}</td><td>${esc(p.method)}</td><td>${ids(p.inputs)}</td><td>${ids(p.outputs)}</td><td class="m">${p.runs.length}</td>
      <td>${resultOf(p) ? st(resultOf(p).outcome, 1) : l ? tag('Result pending', 'amber') : '<span class="muted">No runs</span>'}${l && l.outcome === 'Fail' && !l.disposition ? ` ${tag('No disposition', 'red')}` : ''}</td><td>${st(p.status)}</td></tr>`; }).join('')}
    </tbody></table>`;

  /* ---------- Protocol detail ---------- */
  const PF = () => filt('ver', { tab: 'protocol' });
  const inputItems = () => activeInputs().map(r => [r.id, `${idc(r.id)} ${esc(r.stmt)}`]);
  const outputItems = () => DC.activeOutputs().map(o => [o.id, `${idc(o.id)} ${esc(o.title)}`]);
  const hazItems = () => S.hazards.map(h => [h.id, `${idc(h.id)} ${esc(h.hazard)}`]);

  const runCard = (p, r, isLatest) => `<div class="ev ${r.outcome === 'Pass' ? 'pass' : r.outcome === 'Fail' ? 'fail' : 'cond'} ${isLatest ? 'cur' : ''}">
    <div class="eh"><b>Run ${r.n}</b>${st(r.outcome, 1)}<span class="small muted">${d8(r.at)}${r.product ? ` · ${esc(r.product)}` : ''}</span><span class="right small muted">Executed by ${esc(pname(r.by))}</span></div>
    <p class="prose" style="margin-top:10px">${esc(r.observed)}</p>
    ${r.report || r.data ? `<div class="files">${r.report ? fileRow('doc', 'Signed test report', `${esc(r.report)} · Document Control`, 'link') : ''}${r.data ? fileRow('data', esc(r.data), 'Raw data · immutable') : ''}</div>` : ''}
    ${r.disposition ? `<div class="manifest" style="margin-top:12px">${ic('check')}<div><b>Disposition</b> · ${esc(r.disposition.type)} · ${esc(r.disposition.ref)}<br><span class="muted">Recorded by ${esc(pname(r.disposition.by))} · ${d8(r.disposition.at)}</span></div></div>`
      : r.outcome !== 'Pass' ? `<div class="banner red" style="margin:12px 0 0">${ic('risk')}<span>No disposition recorded. This blocks the Verification gate.</span>${btn('Record disposition', 'pen', 'sm dark', 'ver.dispo', { id: p.id, n: r.n }, 'disposition')}</div>` : ''}
  </div>`;

  const protoPage = id => {
    const p = rec(id);
    if (!p) return empty('Protocol not found.');
    const f = PF();
    const canEdit = editable(p) && can('author');
    const miss = missing(p);
    const l = latest(p);
    const execGate = p.status !== 'Approved' ? need(false, 'Runs open once the protocol is approved.') : 'run.exec';
    const critBody = p.inputs.map(i => { const r = rec(i); return DC.ro(`Criteria for ${i}`, `${esc(r?.crit || '—')} <span class="tag lockd right">${ic('lock')}From ${i}</span>`, { cls: 'ro' }); }).join('') || '<p class="small muted">Link a design input to inherit its acceptance criteria.</p>';
    const critDesc = 'Inherited from the linked inputs, so the test always uses the current requirement.';
    /* One card, sections split by a line (edit form and read-only view) */
    const sec = (t, sub = '') => `<div class="hr"></div><div class="fsec">${t}${sub ? `<small>${sub}</small>` : ''}</div>`;
    const protoTab = canEdit ? `<form data-form="ver.edit" data-fid="${p.id}" novalidate>
        ${card('Protocol', `<div class="fields">
          ${DC.ro('Protocol ID', p.id, { cls: 'ro', lab: ` ${tag('Auto', '', 'lock')}` })}
          ${fld('Method', sel('method', METHODS, p.method), { req: 1, hint: METHODS.join(' · ') })}
          ${fld('Title', inp('title', p.title, { err: E('ver.edit', 'title') }), { req: 1, err: E('ver.edit', 'title') })}
          ${fld('Test environment', inp('env', p.env), { req: 1 })}
          ${fld('Description', txa('desc', p.desc), { full: 1 })}
          ${fld('Linked design inputs', picks('inputs', inputItems(), p.inputs, { h: 180 }), { req: 1 })}
          ${fld('Linked design outputs', picks('outputs', outputItems(), p.outputs, { h: 180 }), { lab: ' <span class="muted">· optional</span>' })}
        </div>
        ${sec('Sampling')}
        <div class="fields">
          <div class="full">${checkbox('sampling', 'Sampling applies', 'Record sample size, confidence and the statistical rationale', p.sampling)}</div>
          ${fld('Sample size', inp('sample', p.sample))}${fld('Confidence / reliability', inp('conf', p.conf, { ph: 'e.g. 95% / 80%' }))}
          ${fld('Statistical rationale', txa('rationale', p.rationale, { rows: 2 }), { full: 1 })}
        </div>
        ${sec('Risk mitigation verified')}
        ${picks('hazards', hazItems(), p.hazards || [], { h: 160 })}
        ${sec('Acceptance criteria', critDesc)}
        ${critBody}
        <div class="hr"></div>
        <div class="row"><span class="sp"></span>${sbtn('Save draft', 'check', 'dark')}</div>`)}
      </form>`
      : card('Protocol', `${kv([['Method', esc(p.method)], ['Test environment', esc(p.env) || '—'], ['Description', esc(p.desc) || '—'], ['Design inputs', ids(p.inputs)], ['Design outputs', ids(p.outputs)], ['Risk mitigation verified', ids(p.hazards || [])]])}
          ${sec('Sampling')}
          ${p.sampling ? kv([['Sample size', esc(p.sample)], ['Confidence / reliability', esc(p.conf)], ['Statistical rationale', esc(p.rationale)]]) : '<p class="small muted">No sampling. Single article or analysis.</p>'}
          ${sec('Acceptance criteria', critDesc)}
          ${critBody}`,
        p.status === 'Approved' ? tag('Locked', 'lockd', 'lock') : editable(p) ? `<span class="small muted">${ic('lock')} Read-only for ${esc(prole(V.me))} ${actAs('TB')}</span>` : '');
    const runsTab = `${resultCard(p)}<div class="row" style="margin:18px 0 14px"><span class="small muted">Every run is kept, failed runs included. Runs and evidence can't be deleted.</span><span class="sp"></span>${btn(`Execute run ${p.runs.length + 1}`, 'play', 'dark', 'ver.run', { id: p.id }, execGate)}</div>
      ${p.runs.length ? `<div class="tl">${p.runs.slice().reverse().map((r, i) => runCard(p, r, i === 0)).join('')}</div>` : empty('No runs yet. Runs open once the protocol is approved.')}`;
    return `${head(`${esc(p.title) || 'Untitled protocol'} ${st(resultOf(p) ? resultOf(p).outcome : p.status)}`, `${idc(p.id)} &nbsp;Verification protocol · ${p.status}${l ? ` · ${p.runs.length} run${p.runs.length > 1 ? 's' : ''} · ${resultOf(p) ? `overall result ${resultOf(p).outcome}` : 'overall result pending'}` : ''}`,
        (p.status === 'Approved' ? btn('Raise design change', 'chg', '', 'change.new', { ids: p.id }, 'change.raise') : '') + btn(`Execute run ${p.runs.length + 1}`, 'play', 'dark', 'ver.run', { id: p.id }, execGate),
        `<a href="#vv/ver">Design Verification</a>${ic('chev')}${p.id}`)}
      ${l && l.outcome === 'Fail' && !l.disposition ? banner(`Run ${l.n} failed without a disposition. Quality records a disposition and links a CAPA or nonconformance.`, 'red', 'risk', DC.btn('Record disposition', 'pen', 'sm dark', 'ver.dispo', { id: p.id, n: l.n }, 'disposition')) : ''}
      <div class="tabs">${[['protocol', 'Protocol'], ['runs', `Runs · ${p.runs.length}`], ['history', 'History']].map(([k, t]) => `<button type="button" class="${f.tab === k ? 'on' : ''}" data-act="ver.tab" data-v="${k}">${t}</button>`).join('')}</div>
      <div class="with-rail"><div class="stackv">
        ${f.tab === 'runs' ? runsTab : f.tab === 'history' ? card('History', historyList(p.id)) : protoTab}
        ${p.comments && p.comments.length ? card('Review comments', comments(p)) : ''}
      </div><div class="rail">
        ${approvalCard(p)}
        ${editable(p) ? card('Ready to submit', `${checks(miss.length ? miss.map(m => ['bad', m]) : [['ok', 'Plan and description'], ['ok', 'Method'], ['ok', 'Acceptance criteria', `Inherited from ${p.inputs.join(', ')}`], ['ok', p.sampling ? 'Sample size and rationale' : 'No sampling']])}<div class="small muted" style="margin-top:10px">Submitting is blocked while any required element is empty.</div>`) : ''}
        ${card('Runs', p.runs.length ? `<div class="row" style="margin-bottom:10px"><span class="small muted">Overall result</span><span class="sp"></span>${resultOf(p) ? st(resultOf(p).outcome, 1) : tag('Pending', 'amber')}</div>${checks(p.runs.slice(-3).reverse().map(r => [r.outcome === 'Pass' ? 'ok' : r.disposition ? 'wait' : 'bad', `Run ${r.n} · ${r.outcome}`, `${d8(r.at)} · ${pname(r.by)}`]))}` : '<p class="prose">No runs yet.</p>',
          `<button type="button" class="link small" data-act="ver.tab" data-v="runs">Timeline →</button>`)}
      </div></div>`;
  };
  view('ver', p => ({ main: protoPage(p[0]) }), 'verification', 'Verification protocol');
  act('ver.tab', d => { PF().tab = d.v; });

  form('ver.edit', (v, d) => {
    const p = rec(d.fid);
    if (!v.title) return { title: 'Title is required.' };
    Object.assign(p, { method: v.method, title: v.title, env: v.env, desc: v.desc, inputs: v.inputs, outputs: v.outputs, hazards: v.hazards, sampling: !!v.sampling, sample: v.sample, conf: v.conf, rationale: v.rationale });
    log('edited', p.id);
    toast(`${p.id} saved`, { sub: missing(p).length ? `Still missing: ${missing(p).join(', ')}` : 'Ready to submit for review' });
  });

  act('ver.new', () => open('ver.new'));
  modalView('ver.new', () => modal({
    form: 'ver.new', title: 'New verification protocol', sub: `${nextId('VER', S.ver)} · traces to design inputs`,
    body: `<div class="fields">
      ${fld('Title', inp('title', '', { err: E('ver.new', 'title') }), { req: 1, err: E('ver.new', 'title') })}
      ${fld('Method', sel('method', METHODS, 'Test'), { req: 1 })}
      ${fld('Test environment', inp('env', '', { ph: 'e.g. Lab A · 23 ± 2 °C' }), { full: 1 })}
      ${fld('Linked design inputs', picks('inputs', inputItems(), [], { h: 200, err: E('ver.new', 'inputs') }), { full: 1, req: 1, err: E('ver.new', 'inputs') })}
    </div>`,
    foot: foot('Created as a draft', sbtn('Create protocol', 'plus', 'dark', 'author'))
  }));
  form('ver.new', v => {
    const e = {};
    if (!v.title) e.title = 'Give the protocol a title.';
    if (!v.inputs.length) e.inputs = 'Link at least one design input.';
    if (Object.keys(e).length) return e;
    const id = nextId('VER', S.ver);
    const outs = DC.activeOutputs().filter(o => o.inputs.some(i => v.inputs.includes(i))).map(o => o.id);
    S.ver.push({ id, title: v.title, method: v.method, env: v.env, desc: '', inputs: v.inputs, outputs: outs, hazards: [], sampling: false, sample: '', conf: '', rationale: '', status: 'In Progress', review: null, signs: [], runs: [] });
    log('created', id, v.title);
    close();
    location.hash = `ver/${id}`;
    toast(`${id} created`, { sub: 'Complete the protocol, then submit it for review', kind: 'ok' });
  });

  /* ---------- Runs ---------- */
  act('ver.run', d => open('ver.run', { id: d.id, outcome: d.outcome || '' }));
  modalView('ver.run', m => {
    const p = rec(m.id);
    return modal({
      form: 'ver.run', title: `Execute run ${p.runs.length + 1}`, sub: `${p.id} · ${esc(p.title)} · criteria: ${p.inputs.map(i => esc(rec(i)?.crit)).join(' / ')}`, wide: 1,
      attrs: m.outcome ? `data-v-outcome="${m.outcome}"` : '',
      body: `<div class="grid2">
        <div class="stackv">
          ${fld('Outcome', radios('outcome', [['Pass', 'Pass'], ['Fail', 'Fail', 'Criteria not met'], ['Conditional', 'Conditional']], m.outcome, 'row3'), { req: 1, err: E('ver.run', 'outcome') })}
          ${fld('Observed result', txa('observed', '', { rows: 3, ph: 'What happened, with numbers', err: E('ver.run', 'observed') }), { req: 1, err: E('ver.run', 'observed') })}
          ${fld('Product or build under test', inp('product', '', { ph: 'e.g. Pairing service 1.3.0' }))}
        </div>
        <div class="stackv">
          ${fld('Signed report', inp('report', '', { ph: 'DOC-0xxx' }), { hint: 'Enters through Document Control under the design control folder' })}
          ${fld('Raw data', inp('data', '', { ph: 'file name · stored immutable' }))}
          <div class="if-nonpass stackv">
            ${banner('This run did not pass. Record a disposition and link a CAPA or nonconformance before you can save.', 'red', 'risk')}
            ${fld('Disposition', radios('dtype', DISPO, 'CAPA or nonconformance', 'row2'))}
            ${fld('Reference', inp('ref', '', { ph: 'CAPA-… · NC-… · DCH-… · run reference', err: E('ver.run', 'ref') }), { req: 1, err: E('ver.run', 'ref'), hint: 'Required when a verification outcome is not Pass.' })}
          </div>
        </div></div>`,
      foot: foot('Runs are permanent. There is no delete.', sbtn('Save run', 'check', 'dark', 'run.exec'))
    });
  });
  form('ver.run', v => {
    const e = {};
    if (!v.outcome) e.outcome = 'Choose an outcome.';
    if (!v.observed) e.observed = 'Record the observed result.';
    if (v.outcome && v.outcome !== 'Pass' && !v.ref) e.ref = 'A disposition reference is required for a run that did not pass.';
    if (Object.keys(e).length) return e;
    const p = rec(V.modal.id);
    const r = { n: p.runs.length + 1, at: now(), by: V.me, outcome: v.outcome, observed: v.observed, product: v.product, report: v.report, data: v.data };
    if (v.outcome !== 'Pass') r.disposition = { type: v.dtype, ref: v.ref, by: V.me, at: now() };
    p.runs.push(r);
    log(`recorded a ${v.outcome === 'Pass' ? 'passing' : v.outcome === 'Fail' ? 'failed' : 'conditional'} run on`, p.id, `Run ${r.n}: ${v.observed}`);
    PF().tab = 'runs';
    close();
    toast(`${p.id} run ${r.n}: ${v.outcome}`, { kind: v.outcome === 'Pass' ? 'ok' : '', sub: v.outcome === 'Pass' ? 'Next: record the overall result' : `Disposition: ${v.dtype} · ${v.ref}` });
  });
  act('ver.dispo', d => open('ver.dispo', { id: d.id, n: +d.n }));
  modalView('ver.dispo', m => {
    const p = rec(m.id); const r = p.runs.find(x => x.n === m.n);
    return modal({
      form: 'ver.dispo', title: `Disposition for ${p.id} run ${r.n}`, sub: esc(r.observed),
      body: `<div class="stackv">${fld('Disposition', radios('dtype', DISPO, 'CAPA or nonconformance', 'row2'))}
        ${fld('CAPA, nonconformance or other reference', inp('ref', '', { ph: 'e.g. CAPA-0051', err: E('ver.dispo', 'ref') }), { req: 1, err: E('ver.dispo', 'ref') })}</div>`,
      foot: foot('Recorded by Quality · kept with the run', sbtn('Record disposition', 'check', 'dark', 'disposition'))
    });
  });
  form('ver.dispo', v => {
    if (!v.ref) return { ref: 'A reference is required.' };
    const p = rec(V.modal.id); const r = p.runs.find(x => x.n === V.modal.n);
    r.disposition = { type: v.dtype, ref: v.ref, by: V.me, at: now() };
    log('recorded disposition on', p.id, `Run ${r.n}: ${v.dtype} · ${v.ref}`);
    close();
    toast(`Disposition recorded on ${p.id} run ${r.n}`, { kind: 'ok' });
  });

  /* ---------- Tour aliases ---------- */
  alias('verification-protocol', 'ver/VER-016', () => { PF().tab = 'protocol'; });
  alias('verification-runs', 'ver/VER-008', () => { PF().tab = 'runs'; });
  alias('verification-fail', 'ver/VER-014', () => {
    PF().tab = 'runs';
    const p = rec('VER-014'); const l = latest(p);
    if (l && l.outcome === 'Fail' && !l.disposition) { if (can('disposition')) open('ver.dispo', { id: p.id, n: l.n }); else setTimeout(() => toast('Quality records the disposition for this failed run', { who: 'LO' }), 0); }
  });
})();
