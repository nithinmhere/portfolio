/* ==========================================================
   Design changes (common module)
   Raise (from any approved record, a PMS flag or a review),
   classify (Quality), impact assessment, regulatory evaluation
   per market (Regulatory), approval signatures, implement.
   Implementing reopens the linked records, and for a major
   change the stages it names.
   ========================================================== */
(() => {
  'use strict';
  const {
    S, V, PROJECT, STAGES, STAGE, ic, esc, pname, prole, now, d8, dt, log, can, need, andJoin, prefix,
    rec, nextId, titleOf, signed, pendingOf, activeInputs, activeOutputs,
    av, who, st, idc, ids, tag, banner, head, card, kv, checks, btn, actAs, empty,
    E, fld, inp, txa, sel, radios, picks, sbtn, view, act, form, modalView, alias, open, close, modal, foot,
    openSign, prompt, confirmBox, toast, taskSource, filt
  } = DC;

  const REASONS = ['CAPA', 'Risk finding', 'Trend signal', 'Periodic review', 'Customer request', 'Supplier change', 'Improvement'];
  const REOPENABLE = STAGES.filter(s => ['inputs', 'outputs', 'verification', 'validation', 'transfer'].includes(s.key));
  const recordItems = () => [...S.inputs, ...S.outputs, ...S.ver, ...S.val].map(r => [r.id, `${idc(r.id)} ${esc(titleOf(r))} <span class="muted small">· ${esc(r.status)}</span>`]);
  const ready = c => [!c.cls && 'Classification (Quality)', !(c.impact && c.impact.rever) && 'Impact assessment', !(c.reg && c.reg.by) && 'Regulatory evaluation (Regulatory)'].filter(Boolean);

  taskSource(k => S.changes.flatMap(c => {
    const t = [];
    if (c.status === 'Planned' && !c.cls && k === 'LO') t.push({ text: `Classify ${c.id}`, sub: c.title, go: `change/${c.id}` });
    if (c.status === 'Planned' && !(c.reg && c.reg.by) && k === 'SO') t.push({ text: `Regulatory evaluation for ${c.id}`, sub: c.title, go: `change/${c.id}` });
    if (c.status === 'Under Review' && c.review.required.includes(k) && !signed(c, k)) t.push({ text: `Approve design change ${c.id}`, sub: c.title, go: `change/${c.id}` });
    if (c.status === 'Approved' && ['PN', 'TB'].includes(k)) t.push({ text: `Implement ${c.id}`, sub: c.title, go: `change/${c.id}` });
    return t;
  }));

  /* ---------- Create ---------- */
  const createChange = o => {
    const id = nextId('DCH', S.changes);
    S.changes.push({ id, title: o.title, reason: o.reason, desc: o.desc || '', records: o.records || [], capa: o.capa || '', cls: null, reopens: [], impact: { rever: '', reval: '', hazards: [] }, reg: { US: '', EU: '', UK: '', by: null }, status: 'Planned', by: V.me, at: now(), review: null, signs: [], pmsFlag: o.pmsFlag || null });
    if (o.pmsFlag) { const f = S.pms.flags.find(x => x.id === o.pmsFlag); if (f) f.change = id; }
    log('raised design change', id, o.title);
    return id;
  };
  DC.createChange = createChange;
  DC.openChange = pre => open('change.new', { pre });
  act('change.new', d => open('change.new', { pre: { records: d.ids ? d.ids.split(',') : [], reason: d.ids ? 'Improvement' : 'CAPA' } }));
  modalView('change.new', m => {
    const p = m.pre || {};
    return modal({
      form: 'change.new', wide: 1, title: 'Raise design change', sub: `${nextId('DCH', S.changes)} · one change record per DHF`,
      body: `<div class="grid2"><div class="stackv">
          ${fld('Title', inp('title', p.title || (p.records?.length ? `Change to ${p.records.join(', ')}` : ''), { err: E('change.new', 'title') }), { req: 1, err: E('change.new', 'title') })}
          ${fld('Reason', sel('reason', REASONS, p.reason || 'CAPA'))}
          ${fld('CAPA, NC or source reference', inp('capa', p.capa || p.pmsFlag || '', { ph: 'Optional' }))}
          ${fld('Description', txa('desc', p.desc || '', { rows: 4, ph: 'What changes and why' }))}
        </div><div>${fld('Affected records', picks('records', recordItems(), p.records || [], { h: 330 }), { hint: 'Approved records are reopened when the change is implemented.' })}</div></div>`,
      foot: foot('Quality classifies it next', sbtn('Raise design change', 'chg', 'dark', 'change.raise'))
    });
  });
  form('change.new', v => {
    if (!v.title) return { title: 'Give the change a title.' };
    const pre = V.modal.pre || {};
    const id = createChange({ ...v, pmsFlag: pre.pmsFlag });
    close();
    location.hash = `change/${id}`;
    toast(`${id} raised`, { sub: 'Waiting on Quality to classify', who: 'LO' });
  });

  /* ---------- List + detail ---------- */
  const steps = c => {
    const s = [
      ['Raised', true, `${pname(c.by)} · ${d8(c.at)}`],
      ['Classified', !!c.cls, c.cls ? `${c.cls}${c.reopens.length ? ` · reopens ${c.reopens.map(k => STAGE[k].short).join(', ')}` : ''}` : 'Quality'],
      ['Impact assessed', !!(c.impact && c.impact.rever), c.impact && c.impact.rever ? 'Recorded' : 'Design Owner'],
      ['Regulatory evaluation', !!(c.reg && c.reg.by), c.reg && c.reg.by ? `${pname(c.reg.by)}` : 'Regulatory'],
      ['Approved', ['Approved', 'Completed'].includes(c.status), c.status === 'Under Review' ? `${pendingOf(c).length} signature(s) pending` : ''],
      ['Implemented', c.status === 'Completed', c.implementedAt ? d8(c.implementedAt) : '']
    ];
    return `<div class="steps">${s.map(([t, ok, sub], i) => `<div class="step ${ok ? 'ok' : ''}"><span class="sn">${ok ? ic('check') : i + 1}</span><div><b>${t}</b><small>${esc(sub)}</small></div></div>`).join('')}</div>`;
  };
  const detail = c => {
    const draft = c.status === 'Planned';
    const clsCard = card('Classification', draft && can('change.classify')
      ? `<form data-form="chg.cls" data-fid="${c.id}" novalidate>${radios('cls', [['Minor', 'Minor', 'No stage reopens'], ['Major', 'Major', 'Reopens the stages you pick']], c.cls || '', 'row2')}
          <div style="margin-top:12px">${fld('Stages reopened (major only)', picks('reopens', REOPENABLE.map(s => [s.key, s.name]), c.reopens, { h: 200 }))}</div>
          <div class="row" style="margin-top:12px"><span class="sp"></span>${sbtn('Save classification', 'check', 'sm')}</div></form>`
      : c.cls ? kv([['Class', tag(c.cls, c.cls === 'Major' ? 'red' : 'blue')], ['Reopens', c.reopens.length ? c.reopens.map(k => STAGE[k].name).join(', ') : '—']]) : `<p class="small muted">Not classified. ${esc(DC.deny('change.classify').why)}</p>${actAs('LO')}`,
      c.cls ? '' : tag('Quality', 'lockd', 'lock'));
    const impCard = card('Impact assessment', draft && can('change.raise') && V.me !== 'SO'
      ? `<form data-form="chg.impact" data-fid="${c.id}" novalidate><div class="fields">
          ${fld('Re-verification', inp('rever', c.impact.rever, { ph: 'e.g. Yes · VER-014', err: E('chg.impact', 'rever') }), { req: 1, err: E('chg.impact', 'rever') })}
          ${fld('Re-validation', inp('reval', c.impact.reval, { ph: 'e.g. No · recorded justification' }))}
          ${fld('Affected records', picks('records', recordItems(), c.records, { h: 180 }), { full: 1 })}
          ${fld('Hazards affected', picks('hazards', S.hazards.map(h => [h.id, `${idc(h.id)} ${esc(h.hazard)}`]), c.impact.hazards, { h: 160 }), { full: 1 })}
        </div><div class="row" style="margin-top:12px"><span class="sp"></span>${sbtn('Save impact assessment', 'check', 'sm')}</div></form>`
      : kv([['Affected records', ids(c.records)], ['Re-verification', esc(c.impact.rever) || '—'], ['Re-validation', esc(c.impact.reval) || '—'], ['Affects a hazard?', c.impact.hazards.length ? `Yes · ${ids(c.impact.hazards)}` : 'No'], ['Originating reference', c.capa ? esc(c.capa) : '—']]));
    const regCard = card('Regulatory evaluation per market', draft && can('change.reg')
      ? `<form data-form="chg.reg" data-fid="${c.id}" novalidate><div class="stackv">
          ${fld('United States', inp('US', c.reg.US, { ph: 'e.g. No new 510(k) · letter to file', err: E('chg.reg', 'US') }), { req: 1, err: E('chg.reg', 'US') })}
          ${fld('European Union', inp('EU', c.reg.EU, { ph: 'e.g. Not a significant change' }), { req: 1 })}
          ${fld('United Kingdom', inp('UK', c.reg.UK, { ph: 'e.g. No regulator notification' }), { req: 1 })}
        </div><div class="row" style="margin-top:12px"><span class="sp"></span>${sbtn('Save evaluation', 'check', 'sm')}</div></form>`
      : c.reg.by ? `<table class="tbl compact"><tbody>${[['United States', c.reg.US], ['European Union', c.reg.EU], ['United Kingdom', c.reg.UK]].map(([a, b]) => `<tr><td>${a}</td><td class="m">${esc(b)}</td></tr>`).join('')}</tbody></table><div class="small muted" style="margin-top:8px">${esc(pname(c.reg.by))} · ${d8(c.reg.at)}</div>`
        : `<p class="small muted">Not evaluated. ${esc(DC.deny('change.reg').why)}</p>${actAs('SO')}`,
      c.reg.by ? '' : tag('Regulatory', 'amber'));
    const miss = ready(c);
    const approval = c.status === 'Planned'
      ? card('Approval', `${miss.length ? checks(miss.map(m => ['bad', m])) : checks([['ok', 'Ready to submit']])}
          <div class="row" style="margin-top:12px">${btn('Submit for approval', 'send', 'dark sm', 'chg.submit', { id: c.id }, miss.length ? need(false, `Complete first: ${miss.join(', ')}`) : 'change.raise')}<span class="sp"></span>${btn('Cancel change', 'x', 'sm ghost danger', 'chg.cancel', { id: c.id }, c.by === V.me || V.me === 'LO' ? null : need(false, `Only ${pname(c.by)} or Quality can cancel this change.`, c.by))}</div>`)
      : c.status === 'Under Review' ? card('Approval', `${c.review.required.map(k => { const s = c.signs.find(x => x.who === k); return `<div class="sigrow">${who(k, s ? `${esc(s.meaning)} · ${dt(s.at)}` : esc(prole(k)))}<div class="row">${s ? st('Approved', 1) : k === V.me ? btn('Sign', 'pen', 'sm dark', 'chg.sign', { id: c.id }) + btn('Return', 'undo', 'sm ghost', 'chg.return', { id: c.id }) : `${tag('Pending', 'amber')}${actAs(k)}`}</div></div>`; }).join('')}`, st('Under Review', 1))
        : c.status === 'Approved' ? card('Implementation', `<p class="prose">Implementing reopens ${c.records.filter(id => rec(id)?.status === 'Approved').length} approved record(s) as a new revision${c.cls === 'Major' && c.reopens.length ? ` and reopens ${andJoin(c.reopens.map(k => STAGE[k].name))}` : ''}.</p>
            <div style="margin-top:12px">${btn('Implement change', 'play', 'dark', 'chg.impl', { id: c.id }, 'change.impl')}</div>`)
          : card('Outcome', c.status === 'Completed' ? `<p class="prose">Implemented ${dt(c.implementedAt)}.</p>${c.signs.map(s => DC.manifest(s.who, dt(s.at), s.meaning)).join('')}` : `<p class="prose">Cancelled${c.cancelNote ? `: ${esc(c.cancelNote)}` : ''}.</p>`);
    return `<div class="card" style="margin-top:16px"><div class="ch"><div><h3>${idc(c.id)} ${esc(c.title)} ${st(c.status, 1)}</h3><div class="desc">${esc(c.reason)} · raised by ${esc(pname(c.by))} ${d8(c.at)}${c.pmsFlag ? ` · from design flag ${c.pmsFlag}` : ''}</div></div></div>
        ${c.desc ? `<p class="prose" style="margin-bottom:14px">${esc(c.desc)}</p>` : ''}${steps(c)}</div>
      <div class="grid2" style="margin-top:14px"><div class="stackv">${impCard}${clsCard}</div><div class="stackv">${approval}${regCard}${c.comments && c.comments.length ? card('Comments', DC.comments(c)) : ''}</div></div>`;
  };
  const page = selId => {
    const f = filt('changes', { sel: null });
    const sel_ = selId || f.sel || (S.changes.find(c => !['Completed', 'Cancelled'].includes(c.status)) || S.changes[0])?.id;
    const c = sel_ && rec(sel_);
    return `${head('Design Changes', `<b>${PROJECT.code}</b> · One change record per DHF`, btn('Export CSV', 'dl', '', 'chg.export') + btn('Raise design change', 'plus', 'dark', 'change.new', {}, 'change.raise'))}
      <table class="tbl"><thead><tr><th>ID</th><th>Title</th><th>Reason</th><th>Class</th><th>Reopens</th><th>Records</th><th>Status</th></tr></thead><tbody>
        ${S.changes.slice().reverse().map(x => `<tr class="click ${c && x.id === c.id ? 'sel' : ''}" data-act="go" data-to="change/${x.id}"><td>${idc(x.id)}</td><td>${esc(x.title)}</td><td>${esc(x.reason)}</td><td>${x.cls ? tag(x.cls, x.cls === 'Major' ? 'red' : 'blue') : '<span class="m">Not classified</span>'}</td><td class="m">${x.reopens.length ? x.reopens.map(k => STAGE[k].short).join(', ') : '—'}</td><td>${ids(x.records)}</td><td>${st(x.status)}</td></tr>`).join('') || '<tr><td colspan="7" class="m">No design changes</td></tr>'}
      </tbody></table>
      ${c ? detail(c) : ''}`;
  };
  view('changes', () => ({ main: page() }), 'changes', 'Design changes');
  view('change', p => { filt('changes', {}).sel = p[0]; return { main: page(p[0]) }; }, 'changes', 'Design change');

  form('chg.cls', (v, d) => {
    if (!v.cls) return {};
    const c = rec(d.fid);
    c.cls = v.cls; c.reopens = v.cls === 'Major' ? v.reopens : [];
    log(`classified ${v.cls}`, c.id, c.reopens.length ? `Reopens ${c.reopens.join(', ')}` : '');
    toast(`${c.id} classified ${v.cls}`, { sub: c.reg.by ? 'Ready to submit' : 'Regulatory evaluation next', who: c.reg.by ? null : 'SO' });
  });
  form('chg.impact', (v, d) => {
    if (!v.rever) return { rever: 'State whether re-verification is needed.' };
    const c = rec(d.fid);
    c.impact = { rever: v.rever, reval: v.reval, hazards: v.hazards };
    c.records = v.records;
    log('recorded impact assessment', c.id);
    toast('Impact assessment saved');
  });
  form('chg.reg', (v, d) => {
    if (!v.US || !v.EU || !v.UK) return { US: 'Evaluate every market.' };
    const c = rec(d.fid);
    c.reg = { US: v.US, EU: v.EU, UK: v.UK, by: V.me, at: now() };
    log('recorded regulatory evaluation', c.id);
    toast('Regulatory evaluation saved');
  });
  act('chg.submit', d => {
    const c = rec(d.id);
    c.status = 'Under Review';
    c.review = { required: c.cls === 'Major' ? ['LO', 'SO'] : ['LO'], by: V.me, at: now() };
    c.signs = [];
    log('submitted for approval', c.id);
    toast(`${c.id} submitted`, { sub: `Waiting on ${andJoin(c.review.required.map(pname))}`, who: c.review.required[0] });
  });
  act('chg.sign', d => {
    const c = rec(d.id);
    openSign({
      title: `Approve ${c.id}`, sub: `${esc(c.title)} · ${c.cls}`,
      onSign: meaning => {
        c.signs.push({ who: V.me, meaning, at: now() });
        log(`signed (${meaning})`, c.id);
        if (!pendingOf(c).length) { c.status = 'Approved'; log('approved', c.id); toast(`${c.id} approved`, { sub: 'Ready to implement', who: DC.firstDO(), kind: 'ok' }); }
        else toast('Signature recorded', { who: pendingOf(c)[0] });
      }
    });
  });
  act('chg.return', d => {
    const c = rec(d.id);
    prompt({ title: `Return ${c.id}`, label: 'Reason', submit: 'Return', icon: 'undo',
      onOk: t => { c.status = 'Planned'; c.review = null; c.signs = []; (c.comments ||= []).push({ who: V.me, at: now(), text: t, kind: 'Returned' }); log('returned for rework', c.id, t); } });
  });
  act('chg.cancel', d => {
    const c = rec(d.id);
    prompt({ title: `Cancel ${c.id}`, label: 'Reason', submit: 'Cancel change', icon: 'x',
      onOk: t => { c.status = 'Cancelled'; c.cancelNote = t; log('cancelled design change', c.id, t); } });
  });
  act('chg.impl', d => {
    const c = rec(d.id);
    confirmBox({
      title: `Implement ${c.id}?`, body: `Approved records in scope reopen as a new revision${c.cls === 'Major' && c.reopens.length ? `, and ${andJoin(c.reopens.map(k => STAGE[k].name))} reopen (their gate reviews reset)` : ''}. The DHF version increments at the next compile.`, ok: 'Implement', icon: 'play',
      onOk: () => {
        const reopened = [];
        c.records.forEach(id => {
          const r = rec(id);
          if (!r || r.status !== 'Approved') return;
          (r.history ||= []).push({ v: `rev ${r.rev || 1}`, at: r.approvedAt || now(), note: `Superseded by ${c.id}` });
          r.rev = (r.rev || 1) + 1;
          r.status = 'In Progress'; r.review = null; r.signs = []; r.approvedAt = null;
          reopened.push(id);
          log(`reopened by ${c.id}`, id);
        });
        if (c.cls === 'Major') c.reopens.forEach(k => {
          if (S.stages[k].status === 'Approved') { S.stages[k].status = 'In Progress'; S.stages[k].at = null; }
          if (S.gates[k]) delete S.gates[k];
          log(`stage reopened by ${c.id}`, STAGE[k].name);
        });
        c.status = 'Completed'; c.implementedAt = now();
        log('implemented design change', c.id, reopened.join(', '));
        toast(`${c.id} implemented`, { sub: reopened.length ? `Reopened ${reopened.join(', ')}` : 'No approved records to reopen', kind: 'ok' });
      }
    });
  });
  act('chg.export', () => DC.download(`design-changes-${PROJECT.code}.csv`, DC.csv([['ID', 'Title', 'Reason', 'Class', 'Reopens', 'Records', 'Status', 'Raised by', 'Raised'], ...S.changes.map(c => [c.id, c.title, c.reason, c.cls || '', c.reopens.join(' '), c.records.join(' '), c.status, pname(c.by), c.at])]), 'text/csv'));
})();
