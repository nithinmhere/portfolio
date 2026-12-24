/* ==========================================================
   Stage 1 — Design Planning
   Plan sections as tabs (inline edit), routing for
   approval, multi-approver e-signature, stage approver builder
   and stage waivers. Gate: the signed plan closes the stage.
   ========================================================== */
(() => {
  'use strict';
  const {
    S, V, P, PROJECT, STAGES, STAGE, ic, esc, uniq, pname, prole, isP, andJoin, now, d8, dt, ago, log, can, need, gateOf,
    stageDef, approversFor, approveStage, signed, av, who, st, idc, tag, banner, head, card, ro, checks, meter, fileRow, manifest, empty,
    btn, actAs, E, fld, inp, txa, sel, picks, personOpts, sbtn, view, act, form, modalView, alias, open, close, modal, foot,
    openSign, prompt, confirmBox, comments, toast, taskSource, filt
  } = DC;

  const plan = () => S.plan;
  const pendingPlan = () => (plan().review ? plan().review.required.filter(k => !signed(plan(), k)) : []);
  /* Required project roles: roles on this project, not org chart positions.
     The project manager defaults to the person who created the plan. */
  const ROLES = [
    ['pm', 'Project Manager', 'Owns the plan, schedule and stage approver lists'],
    ['risk', 'Risk Manager', 'Owns the risk file and risk linkage on design records'],
    ['reg', 'Regulatory Lead', 'Owns the regulatory strategy and submission impact'],
    ['quality', 'Quality Representative', 'Represents Quality on reviews, gates and approvals']
  ];
  const roles = () => (plan().roles ||= { pm: plan().editedBy || 'PN', risk: '', reg: '', quality: '' });
  const dos = () => (plan().designOwners ||= []);
  /* Extra responsibilities the project manager adds next to the required roles */
  const customRoles = () => (plan().customRoles ||= []);
  const rolesMissing = () => ROLES.filter(([k]) => !P[roles()[k]]).map(([, n]) => n);

  const completeness = () => {
    const p = plan();
    return [
      [p.objectives && p.scope && p.markets && p.timeline ? 'ok' : 'bad', 'Project plan', p.objectives && p.scope && p.markets && p.timeline ? 'Objectives, scope, timeline, markets and pathways' : 'Fill in objectives, scope, timeline, target markets and pathways'],
      [DC.designOwners().length ? 'ok' : 'bad', 'Design Owners', DC.designOwners().length ? `${DC.designOwners().length} people can add records` : 'Give at least one person the Design Owner badge'],
      [p.milestones.length ? 'ok' : 'bad', 'Milestones', `${p.milestones.length} user-defined milestone${p.milestones.length === 1 ? '' : 's'}`],
      [rolesMissing().length ? 'bad' : 'ok', 'Required project roles', rolesMissing().length ? `Assign ${andJoin(rolesMissing())}` : 'Project manager, risk manager, regulatory lead and quality representative assigned'],
      [p.governing.length ? 'ok' : 'bad', 'Governing plans', p.governing.length ? `${p.governing.length} released documents linked` : 'Add the risk management and PMS plans in the project plan'],
      ['ok', 'Stage approvers', 'Quality on every stage']
    ];
  };

  stageDef('planning', {
    checks: () => [[plan().status === 'Approved' ? 'ok' : 'bad', 'Design and development plan signed', plan().status === 'Approved' ? `v${plan().version} · all approvers signed` : `Plan v${plan().version} is ${plan().status}`]],
    progress: () => { const req = plan().review ? plan().review.required.length : approversFor('planning').length; const done = plan().status === 'Approved' ? req : (plan().signs || []).length; return { done, total: req, label: plan().status === 'Approved' ? `Signed ${d8(S.stages.planning.at || plan().approvedAt)}` : `${done} of ${req} signatures` }; }
  });

  taskSource(k => (plan().status === 'Under Review' && pendingPlan().includes(k) ? [{ text: `Sign the design and development plan v${plan().version}`, sub: 'Design Planning', go: 'plan' }] : []));

  const planEditGate = () => {
    const p = plan();
    if (p.status === 'Under Review') return need(false, 'The plan is under review. Withdraw it from review to edit.', 'PN');
    if (p.status === 'Approved') return need(false, 'The plan is approved. Use "Revise plan" to start a new version.', 'PN');
    return 'plan.edit';
  };

  /* ---------- Plan page ---------- */
  /* The project plan opens as a form until the project manager first applies it */
  const projectEmpty = () => { const p = plan(); return !(p.objectives || p.scope || p.markets || p.timeline); };
  const firstFill = key => ((key === 'project' && projectEmpty()) || (key === 'roles' && rolesMissing().length > 0)) && !gateOf(planEditGate());
  const secCard = (n, key, title, body, editBody, extra = '') => {
    const f = filt('plan', { edit: null });
    const editing = f.edit === key || firstFill(key);
    const action = editing ? '' : `${extra}${editBody ? btn('Edit', 'pen', 'sm ghost', 'plan.editsec', { s: key }, planEditGate()) : ''}`;
    return card(title, editing ? editBody : body, `<div class="row">${action}</div>`);
  };
  const editForm = (key, fields, left = '') => `<form data-form="plan.save" data-s="${key}" novalidate><div class="fields">${fields}</div>
    <div class="row" style="margin-top:14px">${left}<span class="sp"></span>${firstFill(key) ? '' : btn('Cancel', '', 'ghost sm', 'plan.editsec', { s: '' })}${sbtn('Apply', 'check', 'dark sm')}</div></form>`;

  /* Three-dot menu on each assigned role: give or remove the Design Owner authority */
  const roleMenu = (k, pk = roles()[k]) => {
    if (!P[pk] || gateOf(planEditGate())) return '';
    const open = V.menu === `role:${k}`;
    const isDO = DC.isDO(pk);
    return `<span data-menu style="position:relative;display:inline-block;margin-left:6px;vertical-align:middle">
      <button type="button" class="btn sm ghost" data-act="menu" data-v="role:${k}" title="More actions" aria-label="More actions for ${esc(pname(pk))}">${ic('more')}</button>
      ${open ? `<div class="menu" style="right:0;top:calc(100% + 4px);width:280px;text-align:left">
        ${pk === roles().pm
          ? `<div class="mi" style="cursor:default">${ic('shield')}<div><b>Design Owner by default</b><small>The project manager always has the badge</small></div></div>`
          : `<button type="button" class="mi" data-act="${isDO ? 'do.del' : 'do.make'}" data-k="${pk}">${ic(isDO ? 'x' : 'shield')}<div><b>${isDO ? 'Remove Design Owner authority' : 'Make Design Owner authority'}</b><small>${esc(pname(pk))} · ${isDO ? 'can no longer add records' : 'can add and edit records on this project'}</small></div></button>`}
      </div>` : ''}</span>`;
  };

  /* People assigned on the Responsibilities tab: required roles and added responsibilities */
  const members = () => uniq([...ROLES.map(([k]) => roles()[k]), ...customRoles().map(c => c.who)].filter(k => P[k]));
  const memberRole = k => [...ROLES.filter(([r]) => roles()[r] === k).map(([, n]) => n), ...customRoles().filter(c => c.who === k).map(c => c.name)].join(', ');

  /* Gate-wise reviewers and approvers, picked from the project's people */
  const gateMatrix = () => {
    const ed = can('approvers.edit');
    const q = `<span class="tag lockd" title="Quality is required on every stage">${ic('lock')}${av('LO', 18)} ${esc(pname('LO'))}</span>`;
    const add = (stage, list) => ed ? btn('', 'plus', 'sm ghost', 'apr.add', { stage, list, from: 'resp' }) : '';
    const rows = STG.map(s => {
      const c = S.cfg[s.key];
      const w = S.waivers[s.key];
      const apr = `<div class="row">${q}${c.approvers.filter(k => k !== 'LO').map(k => ptag(k, s.key, 'approvers')).join('')}${add(s.key, 'approvers')}</div>`;
      return `<tr class="${w ? 'dim2' : ''}"><td style="font-weight:500;width:220px">${s.name}${w ? `<div>${tag('Waived', 'amber')}</div>` : ''}</td><td>${apr}</td></tr>`;
    }).join('');
    return card('Gate review and approval', `<table class="tbl compact"><thead><tr><th>Gate</th><th>Reviewers and approvers</th></tr></thead><tbody>${rows}</tbody></table>`);
  };

  /* Target markets are stored as "Market · Pathway; Market · Pathway" */
  const parseMarkets = str => (str || '').split(';').map(x => x.trim()).filter(Boolean).map(x => { const [m, ...r] = x.split(' · '); return { market: m.trim(), pathway: r.join(' · ').trim() }; });
  const PATHWAYS = ['510(k)', 'De Novo', 'PMA', 'MDR Class I', 'MDR Class IIa', 'MDR Class IIb', 'MDR Class III', 'IVDR', 'UKCA', 'Health Canada Class II', 'TGA', 'PMDA'];

  const planBody = () => {
    const p = plan();
    const editableNow = !gateOf(planEditGate());
    const msStatus = (m) => (can('plan.edit') || V.me === m.owner)
      ? sel('status', ['Planned', 'In Progress', 'Delayed', 'Completed'], m.status, { cls: 'sm', attrs: `data-change="ms.status" data-id="${m.id}"` })
      : st(m.status, 1);
    const sections = [
      ['project', 'Project plan', secCard(1, 'project', 'Project plan', `<div class="fields">
          ${ro('Objectives', esc(p.objectives), { full: 1, cls: 'ta' })}
          ${ro('Scope', esc(p.scope), { full: 1 })}
          ${ro('Timeline', esc(p.timeline))}
        </div>
        <div class="f" style="margin-top:14px"><label>Target markets and regulatory pathways</label></div>
        <table class="tbl compact"><thead><tr><th>Target market</th><th>Regulatory pathway</th></tr></thead><tbody>${parseMarkets(p.markets).map(m => `<tr><td>${esc(m.market)}</td><td>${m.pathway ? tag(esc(m.pathway), 'type') : '<span class="muted">—</span>'}</td></tr>`).join('') || '<tr><td colspan="2" class="m">None yet</td></tr>'}</tbody></table>
        <div class="f" style="margin-top:14px"><label>Governing plans</label></div>
        <div class="files" style="margin-top:0">${p.governing.map(g => `<div class="file"><span class="ic">${ic('doc')}</span><div><b>${esc(g.title)}</b><small>${esc(g.ref)}</small></div>${ic('link', 'end')}</div>`).join('') || '<div class="small muted">No governing plans linked yet.</div>'}</div>`,
        editForm('project', (() => {
          const d = filt('plan', {}).draft || p;
          const er = k => E('plan.save', k);
          return `
          ${fld('Objectives', txa('objectives', d.objectives, { err: er('objectives'), ph: 'What the project must achieve' }), { full: 1, req: 1, err: er('objectives') })}
          ${fld('Scope', txa('scope', d.scope, { rows: 2, err: er('scope'), ph: 'What is in and out of scope' }), { full: 1, req: 1, err: er('scope') })}
          ${fld('Timeline', inp('timeline', d.timeline, { err: er('timeline'), ph: 'e.g. Feb 2027 → Transfer target Nov 2027' }), { req: 1, err: er('timeline') })}
          <div></div>
          ${(() => {
            const hasDraft = !!filt('plan', {}).draft;
            const ms = hasDraft ? [] : parseMarkets(p.markets);
            const nm = d._nm != null ? +d._nm : Math.max(1, ms.length);
            const gs = hasDraft ? [] : p.governing;
            const ng = d._ng != null ? +d._ng : gs.length;
            const mrow = i => { const e = er(`m_${i}`); return `<div class="f"><label>${i ? '' : 'Target market<span class="req">*</span>'}</label>${inp(`mk_${i}`, d[`mk_${i}`] ?? ms[i]?.market ?? '', { ph: 'e.g. United States', err: e })}${e ? `<div class="hint err">${esc(e)}</div>` : ''}</div>
              <div class="f"><label>${i ? '' : 'Regulatory pathway<span class="req">*</span>'}</label><div class="row" style="flex-wrap:nowrap">${inp(`pw_${i}`, d[`pw_${i}`] ?? ms[i]?.pathway ?? '', { ph: 'e.g. 510(k)', err: e, attrs: 'list="pathways"' })}${nm > 1 ? btn('', 'trash', 'sm ghost', 'pp.delrow', { g: 'm', i }) : ''}</div></div>`; };
            const grow = i => { const e = er(`g_${i}`); return `<div class="f"><label>${i ? '' : 'Governing plan'}</label>${inp(`gt_${i}`, d[`gt_${i}`] ?? gs[i]?.title ?? '', { ph: 'e.g. Risk management plan', err: e })}${e ? `<div class="hint err">${esc(e)}</div>` : ''}</div>
              <div class="f"><label>${i ? '' : 'Document reference'}</label><div class="row" style="flex-wrap:nowrap">${inp(`gr_${i}`, d[`gr_${i}`] ?? gs[i]?.ref ?? '', { ph: 'e.g. DOC-0301 · rev C · Released', err: e })}${btn('', 'trash', 'sm ghost', 'pp.delrow', { g: 'g', i })}</div></div>`; };
            return `<div class="full f" style="margin-top:6px"><label>Target markets and regulatory pathways</label></div>
              ${Array.from({ length: nm }, (_, i) => mrow(i)).join('')}
              <div class="full">${btn('Add market', 'plus', 'sm ghost', 'pp.addrow', { g: 'm' })}</div>
              <div class="full f" style="margin-top:6px"><label>Governing plans</label></div>
              ${Array.from({ length: ng }, (_, i) => grow(i)).join('')}
              <div class="full">${btn('Add governing plan', 'plus', 'sm ghost', 'pp.addrow', { g: 'g' })}</div>
              <datalist id="pathways">${PATHWAYS.map(x => `<option value="${esc(x)}">`).join('')}</datalist>
              <input type="hidden" name="_nm" value="${nm}"><input type="hidden" name="_ng" value="${ng}">`;
          })()}`;
        })()))],
      ['resp', 'Responsibilities', secCard(2, 'roles', 'Required project roles', `<table class="tbl compact"><tbody>${ROLES.map(([k, n, desc]) => `<tr><td style="width:240px"><b style="font-weight:600">${n}</b><div class="small muted">${desc}</div></td>
            <td>${P[roles()[k]] ? who(roles()[k], `${k === 'pm' ? 'Plan owner · ' : ''}Org chart: ${esc(prole(roles()[k]))}`) : '<span class="tag red">Not assigned</span>'}</td><td style="text-align:right;white-space:nowrap">${P[roles()[k]] && DC.isDO(roles()[k]) ? tag('Design Owner', 'blue') + ' ' : ''}${tag('Required', 'type')}${roleMenu(k)}</td></tr>`).join('')}
            ${customRoles().map((c, i) => `<tr><td style="width:240px"><b style="font-weight:600">${esc(c.name)}</b></td><td>${who(c.who, `Org chart: ${esc(prole(c.who))}`)}</td><td style="text-align:right;white-space:nowrap">${DC.isDO(c.who) ? tag('Design Owner', 'blue') : ''}${roleMenu(`c${i}`, c.who)}</td></tr>`).join('')}</tbody></table>
          ${editableNow ? `<div style="margin-top:12px">${btn('Add responsibility', 'plus', 'sm', 'roles.addrow')}</div>` : ''}`,
        editForm('roles', (() => {
          const d = filt('plan', {}).draft || roles();
          const n = d._n != null ? +d._n : customRoles().length;
          const row = i => { const c = filt('plan', {}).draft ? {} : (customRoles()[i] || {}); const nm = d[`cname_${i}`] ?? c.name ?? ''; const wh = d[`cwho_${i}`] ?? c.who ?? ''; const er = E('plan.save', `crow_${i}`);
            return `<div class="f"><label>Responsibility</label>${inp(`cname_${i}`, nm, { ph: 'e.g. Software Lead', err: er })}${er ? `<div class="hint err">${esc(er)}</div>` : ''}</div>
              <div class="f"><label>Person</label><div class="row" style="flex-wrap:nowrap">${sel(`cwho_${i}`, personOpts(), wh, { blank: 'Assign a person', err: er })}${btn('', 'trash', 'sm ghost', 'roles.delrow', { i })}</div></div>`; };
          return `${ROLES.map(([k, n, desc]) => fld(n, sel(`role_${k}`, personOpts(), d[`role_${k}`] ?? d[k] ?? '', { blank: 'Assign a person', err: E('plan.save', `role_${k}`) }), { req: 1, err: E('plan.save', `role_${k}`) })).join('')}
          ${Array.from({ length: n }, (_, i) => row(i)).join('')}<input type="hidden" name="_n" value="${n}">`;
        })(), btn('Add responsibility', 'plus', 'sm', 'roles.addrow')))
        + gateMatrix()],
      ['milestones', 'Milestones', card('Milestones', `<table class="tbl compact"><thead><tr><th>Milestone</th><th>Owner</th><th>Target date</th><th>Status</th><th></th></tr></thead><tbody>
          ${p.milestones.map(m => `<tr><td>${esc(m.title)}</td><td>${who(m.owner)}</td><td class="m">${d8(m.date)}</td><td style="width:170px">${msStatus(m)}</td>
            <td style="text-align:right">${editableNow ? btn('', 'pen', 'sm ghost', 'ms.edit', { id: m.id }) + btn('', 'trash', 'sm ghost', 'ms.del', { id: m.id }) : ''}</td></tr>`).join('') || `<tr><td colspan="5" class="m">No milestones yet</td></tr>`}
        </tbody></table><div style="margin-top:12px">${btn('Add milestone', 'plus', 'sm', 'ms.edit', {}, planEditGate())}</div>`)],
      ...p.custom.map((c, i) => [`custom-${i}`, esc(c.title), secCard(6 + i, `custom-${i}`, esc(c.title), `<p class="prose">${esc(c.body)}</p>`,
        editForm(`custom-${i}`, `${fld('Section title', inp('title', c.title), { full: 1, req: 1 })}${fld('Content', txa('body', c.body, { rows: 4 }), { full: 1 })}
          <div class="full">${btn('Remove section', 'trash', 'sm ghost danger', 'custom.del', { i })}</div>`), tag('Custom section'))])
    ];
    const items = completeness();
    const done = items.filter(i => i[0] === 'ok').length;
    const complete = done === items.length;
    return { sections, items, done, complete };
  };

  const approvalRail = () => {
    const p = plan();
    const req = p.review ? p.review.required : approversFor('planning');
    const done = req.filter(k => (p.signs || []).some(x => x.who === k)).length;
    const review = p.status === 'Under Review';
    const mine = review && req.includes(V.me) && !signed(p, V.me);
    const pill = (k, s) => s ? `<span class="apr-pill ok">${ic('check')}Signed</span>`
      : review ? `<span class="apr-pill wait">${k === V.me ? 'Your turn' : 'Pending'}</span>` : '<span class="apr-pill">Not routed</span>';
    // The approver whose signature is awaited goes last, next to the Sign button.
    const order = [...req.filter(k => !(mine && k === V.me)), ...(mine ? [V.me] : [])];
    const rows = order.map(k => {
      const s = (p.signs || []).find(x => x.who === k);
      const sub = s ? `${esc(s.meaning)} · ${dt(s.at)}` : `${esc(prole(k))}${k === 'LO' ? ' · required' : ''}`;
      return `<div class="apr-row${k === V.me ? ' me' : ''}${mine && k === V.me ? ' turn' : ''}">${av(k, 32)}<div class="apr-who"><b>${esc(pname(k))}${k === V.me ? ' <span class="you">you</span>' : ''}</b><small>${sub}</small></div>
        <div class="apr-end">${pill(k, s)}${review && !s && k !== V.me ? actAs(k) : ''}</div></div>`;
    }).join('');
    const head = p.status === 'Approved'
      ? `<div class="apr-sum ok">${ic('check')}<span>Approved ${d8(p.approvedAt)} · all ${req.length} signed</span></div>`
      : `<div class="apr-sum"><span><b>${done}</b> of ${req.length} signed</span>${meter(req.length ? done / req.length * 100 : 0, done === req.length ? 'ok' : 'acc')}</div>`;
    const actions = mine ? `<div class="apr-actions">${btn('Return', 'undo', 'ghost', 'plan.reject')}${btn('Sign', 'pen', 'dark', 'plan.sign')}</div>` : '';
    const foot = review ? `<div class="apr-foot"><span>Routed by ${esc(pname(p.review.by))} · ${d8(p.review.at)}</span>${can('plan.edit') ? `<button type="button" class="link small" data-act="plan.withdraw">Withdraw</button>` : ''}</div>` : '';
    return `${head}<div class="apr-list">${rows}</div>${actions}${foot}
      <div class="apr-note">${ic('info')}<span>The signed plan closes Design Planning. No gate review meeting.</span></div>`;
  };

  /* One right-side panel: approval routing on top, review comments below */
  const reviewPanel = () => {
    const p = plan();
    const routed = p.status !== 'In Progress';
    const hasComments = p.comments && p.comments.length;
    if (!routed && !hasComments) return '';
    const body = `${routed ? approvalRail() : ''}${hasComments ? `<div class="rp-sec"><div class="rp-h">Review comments</div>${comments(p)}</div>` : ''}`;
    return card('Approval & review', body, p.status === 'Approved' ? tag('Locked', 'lockd', 'lock') : '', '', 'review-panel');
  };


  const planPage = () => {
    const p = plan();
    const b = planBody();
    const route = p.status === 'In Progress'
      ? btn('Route for approval', 'arrow', 'dark', 'plan.route', {}, b.complete ? 'plan.edit' : need(false, 'Complete every required plan item to route it.'))
      : '';
    const actions = btn('Export', 'dl', '', 'plan.export') + route +
      (p.status === 'Approved' ? btn('Revise plan', 'pen', 'dark', 'plan.revise', {}, 'plan.edit') : '');
    /* Approval routing only shows once the plan is routed (signing happens there) */
    const rail = reviewPanel();
    const f = filt('plan', { edit: null });
    const active = b.sections.find(x => x[0] === f.tab) || b.sections[0];
    const tabBar = `<div class="row" style="border-bottom:1px solid var(--line);align-items:flex-end">
        <div class="tabs" style="margin-bottom:0;border-bottom:0;flex-wrap:wrap">${b.sections.map(([k, t]) => `<button type="button" class="${k === active[0] ? 'on' : ''}" data-act="plan.tab" data-v="${k}">${t}</button>`).join('')}</div>
        <span class="sp"></span><div style="padding-bottom:8px">${btn('Add custom section', 'plus', 'sm ghost', 'custom.add', {}, planEditGate())}</div></div>`;
    const bannerHtml = p.status === 'Approved'
      ? banner(`Plan v${p.version} approved ${d8(p.approvedAt)}. Design Planning is closed. Revising the plan starts v${p.version + 1} and needs new signatures.`, 'ok', 'check')
      : '';
    return `${head(`Design and development plan ${st(p.status)}`, `<b>${PROJECT.code}</b> · Plan v${p.version} · ${p.editedAt ? `Last edited by ${esc(pname(p.editedBy))}, ${ago(p.editedAt)}` : 'Not started · the project manager fills in each tab'}`, actions)}
      ${bannerHtml}
      ${rail ? `<div class="with-rail"><div class="stackv">${tabBar}${active[2]}</div>
        <div class="rail">${rail}</div></div>` : `<div class="stackv">${tabBar}${active[2]}</div>`}`;
  };
  view('plan', () => ({ main: planPage() }), 'planning', 'Design and development plan');

  /* ---------- Plan actions ---------- */
  const touch = () => { const r = roles(); if (!r.pm) r.pm = V.me; plan().editedBy = V.me; plan().editedAt = now(); };
  act('plan.tab', d => { const f = filt('plan', {}); f.tab = d.v; f.edit = null; f.draft = null; V.err = null; });
  act('plan.editsec', d => { const f = filt('plan', {}); f.edit = d.s || null; f.draft = null; V.err = null; });
  form('plan.save', (v, d) => {
    const p = plan();
    if (d.s === 'project') {
      const errs = {};
      if (!v.objectives) errs.objectives = 'Objectives are required.';
      if (!v.scope) errs.scope = 'Scope is required.';
      if (!v.timeline) errs.timeline = 'Timeline is required.';
      const mk = [];
      for (let i = 0; i < (+v._nm || 0); i++) {
        const m = (v[`mk_${i}`] || '').trim().replace(/[;·]/g, ' '), w = (v[`pw_${i}`] || '').trim().replace(/;/g, ' ');
        if (!m && !w) continue;
        if (!m || !w) errs[`m_${i}`] = !m ? 'Name the target market.' : 'Add the regulatory pathway.';
        mk.push(`${m} · ${w}`);
      }
      if (!mk.length && !errs.m_0) errs.m_0 = 'Add at least one target market and its regulatory pathway.';
      const gov = [];
      for (let i = 0; i < (+v._ng || 0); i++) {
        const t = (v[`gt_${i}`] || '').trim(), r = (v[`gr_${i}`] || '').trim();
        if (!t && !r) continue;
        if (!t) errs[`g_${i}`] = 'Name the governing plan.';
        gov.push({ title: t, ref: r || 'Released · Document Control' });
      }
      if (Object.keys(errs).length) { filt('plan', {}).draft = { ...v }; return errs; }
      Object.assign(p, { objectives: v.objectives, scope: v.scope, markets: mk.join('; '), timeline: v.timeline, governing: gov });
    } else if (d.s === 'roles') {
      const errs = {};
      ROLES.forEach(([k, n]) => { if (!P[v[`role_${k}`]]) errs[`role_${k}`] = `Assign the ${n.toLowerCase()}.`; });
      const rows = [];
      for (let i = 0; i < (+v._n || 0); i++) {
        const name = (v[`cname_${i}`] || '').trim(), w = v[`cwho_${i}`];
        if (!name && !w) continue;
        if (!name || !P[w]) errs[`crow_${i}`] = !name ? 'Name the responsibility.' : 'Assign a person.';
        rows.push({ name, who: w });
      }
      if (Object.keys(errs).length) { filt('plan', {}).draft = { ...v }; return errs; }
      const r = roles();
      ROLES.forEach(([k]) => { r[k] = v[`role_${k}`]; });
      plan().customRoles = rows;
    } else if (d.s.startsWith('custom-')) {
      const c = p.custom[+d.s.split('-')[1]];
      c.title = v.title || c.title; c.body = v.body;
    }
    touch();
    log('edited plan section', `Plan v${p.version}`, d.s);
    Object.assign(filt('plan', {}), { edit: null, draft: null });
    toast(d.s === 'project' ? 'Project plan applied' : d.s === 'roles' ? 'Project roles assigned' : 'Plan section saved');
  });

  act('ms.edit', d => open('milestone', { id: d.id || null }));
  modalView('milestone', m => {
    const ms = m.id ? plan().milestones.find(x => x.id === m.id) : { title: '', owner: 'TB', date: '', status: 'Planned' };
    return modal({
      form: 'milestone', title: m.id ? 'Edit milestone' : 'Add milestone', sub: `Plan v${plan().version}`,
      body: `<div class="fields">
        ${fld('Milestone', inp('title', ms.title, { err: E('milestone', 'title') }), { full: 1, req: 1, err: E('milestone', 'title') })}
        ${fld('Owner', sel('owner', personOpts(), ms.owner))}
        ${fld('Target date', inp('date', ms.date, { type: 'date', err: E('milestone', 'date') }), { req: 1, err: E('milestone', 'date') })}
        ${fld('Status', sel('status', ['Planned', 'In Progress', 'Delayed', 'Completed'], ms.status))}</div>`,
      foot: foot('', sbtn(m.id ? 'Save' : 'Add milestone', 'check'))
    });
  });
  form('milestone', v => {
    const errs = {};
    if (!v.title) errs.title = 'Name the milestone.';
    if (!v.date) errs.date = 'Pick a target date.';
    if (Object.keys(errs).length) return errs;
    const p = plan();
    const id = V.modal.id;
    if (id) Object.assign(p.milestones.find(x => x.id === id), v);
    else p.milestones.push({ id: `MS-${Date.now().toString(36)}`, ...v });
    touch(); log(id ? 'edited milestone' : 'added milestone', v.title);
    close();
  });
  act('ms.del', d => {
    const m = plan().milestones.find(x => x.id === d.id);
    confirmBox({ title: 'Remove milestone?', body: `“${esc(m.title)}” is removed from the plan. The audit log keeps a record.`, ok: 'Remove', icon: 'trash',
      onOk: () => { plan().milestones = plan().milestones.filter(x => x.id !== d.id); touch(); log('removed milestone', m.title); } });
  });
  act('ms.status', (d, el) => { const m = plan().milestones.find(x => x.id === d.id); m.status = el.value; log(`set milestone to ${el.value}`, m.title); toast(`${m.title}: ${el.value}`); });

  act('do.add', () => open('do'));
  modalView('do', () => {
    const opts = personOpts(Object.keys(P).filter(k => !DC.isDO(k)));
    return modal({
      form: 'do', title: 'Give the Design Owner badge', sub: `${PROJECT.code} · applies to this project only`,
      body: `<div class="fields">${opts.length ? fld('Person', sel('who', opts, '', { blank: 'Choose a person', err: E('do', 'who') }), { full: 1, req: 1, err: E('do', 'who') }) : '<div class="full small muted">Everyone already has the badge.</div>'}
        <div class="full small muted">Design Owners can add and edit design records on this project. The badge does not change the person's organizational chart position.</div></div>`,
      foot: foot('Recorded in the audit log', opts.length ? sbtn('Give badge', 'check') : '')
    });
  });
  form('do', v => {
    if (!P[v.who]) return { who: 'Choose a person.' };
    if (!dos().includes(v.who)) dos().push(v.who);
    touch(); log('gave the Design Owner badge to', pname(v.who)); toast(`${pname(v.who)} is now a Design Owner`, { sub: 'Can add and edit records on this project', kind: 'ok' });
    close();
  });
  /* Add or remove a responsibility row in the roles form, keeping what is typed */
  const rolesDraft = el => { const f = el && el.closest('form'); return f ? Object.fromEntries(new FormData(f)) : null; };
  act('roles.addrow', (d, el) => {
    const f = filt('plan', {});
    const cur = rolesDraft(el) || { _n: customRoles().length };
    f.draft = { ...cur, _n: (+cur._n || 0) + 1 };
    f.edit = 'roles'; V.err = null;
  });
  act('roles.delrow', (d, el) => {
    const f = filt('plan', {});
    const cur = rolesDraft(el) || {}; const n = +cur._n || 0; const i = +d.i;
    for (let j = i; j < n - 1; j++) { cur[`cname_${j}`] = cur[`cname_${j + 1}`]; cur[`cwho_${j}`] = cur[`cwho_${j + 1}`]; }
    delete cur[`cname_${n - 1}`]; delete cur[`cwho_${n - 1}`];
    f.draft = { ...cur, _n: Math.max(0, n - 1) }; f.edit = 'roles'; V.err = null;
  });
  /* Add or remove market / governing plan rows in the project plan form */
  act('pp.addrow', (d, el) => {
    const f = filt('plan', {});
    const cur = rolesDraft(el) || { _nm: Math.max(1, parseMarkets(plan().markets).length), _ng: plan().governing.length, ...Object.fromEntries(parseMarkets(plan().markets).flatMap((m, i) => [[`mk_${i}`, m.market], [`pw_${i}`, m.pathway]])), ...Object.fromEntries(plan().governing.flatMap((g, i) => [[`gt_${i}`, g.title], [`gr_${i}`, g.ref]])) };
    const key = d.g === 'm' ? '_nm' : '_ng';
    f.draft = { ...cur, [key]: (+cur[key] || 0) + 1 }; f.edit = 'project'; V.err = null;
  });
  act('pp.delrow', (d, el) => {
    const f = filt('plan', {});
    const cur = rolesDraft(el) || {};
    const [key, a, b] = d.g === 'm' ? ['_nm', 'mk', 'pw'] : ['_ng', 'gt', 'gr'];
    const n = +cur[key] || 0; const i = +d.i;
    for (let j = i; j < n - 1; j++) { cur[`${a}_${j}`] = cur[`${a}_${j + 1}`]; cur[`${b}_${j}`] = cur[`${b}_${j + 1}`]; }
    delete cur[`${a}_${n - 1}`]; delete cur[`${b}_${n - 1}`];
    f.draft = { ...cur, [key]: Math.max(0, n - 1) }; f.edit = 'project'; V.err = null;
  });
  act('do.make', d => {
    V.menu = null;
    if (!dos().includes(d.k)) dos().push(d.k);
    touch(); log('gave the Design Owner badge to', pname(d.k)); toast(`${pname(d.k)} is now a Design Owner`, { sub: 'Can add and edit records on this project', kind: 'ok' });
  });
  act('do.del', d => {
    V.menu = null;
    if (d.k === roles().pm) return;
    confirmBox({ title: 'Remove the Design Owner badge?', body: `${esc(pname(d.k))} will no longer be able to add or edit design records on this project. Records they already created stay as they are.`, ok: 'Remove badge', icon: 'trash',
      onOk: () => { plan().designOwners = dos().filter(k => k !== d.k); touch(); log('removed the Design Owner badge from', pname(d.k)); } });
  });

  act('resp.add', () => open('resp'));
  modalView('resp', () => modal({
    form: 'resp', title: 'Add responsibility', sub: 'People resolve from Organizational Chart positions',
    body: `<div class="fields">${fld('Person', sel('who', personOpts(), 'MC'))}${fld('Org chart position', inp('pos', '', { ph: 'e.g. ENG-14' }))}
      ${fld('Responsibility', inp('resp', '', { ph: 'What this person owns', err: E('resp', 'resp') }), { full: 1, req: 1, err: E('resp', 'resp') })}</div>`,
    foot: foot('', sbtn('Add', 'plus'))
  }));
  form('resp', v => {
    if (!v.resp) return { resp: 'Describe the responsibility.' };
    plan().responsibilities.push({ who: v.who, resp: v.resp, pos: v.pos ? `Org chart · ${v.pos}` : 'Org chart' });
    touch(); log('added responsibility', pname(v.who)); close();
  });
  act('resp.del', d => { const r = plan().responsibilities.splice(+d.i, 1)[0]; touch(); log('removed responsibility', pname(r.who)); });

  act('gov.add', () => prompt({ title: 'Link a governing plan', label: 'Document', ph: 'Title · DOC number · revision', value: '', submit: 'Link',
    onOk: t => { const [title, ...rest] = t.split('·'); plan().governing.push({ title: title.trim(), ref: rest.join('·').trim() || 'Released · Document Control' }); touch(); log('linked governing plan', title.trim()); } }));
  act('gov.del', d => { const g = plan().governing.splice(+d.i, 1)[0]; touch(); log('unlinked governing plan', g.title); });
  act('custom.add', () => prompt({ title: 'Add custom section', label: 'Section title', ph: 'e.g. Software development plan', submit: 'Add section',
    onOk: t => { plan().custom.push({ title: t, body: '' }); Object.assign(filt('plan', {}), { tab: `custom-${plan().custom.length - 1}`, edit: `custom-${plan().custom.length - 1}` }); touch(); log('added plan section', t); } }));
  act('custom.del', d => { const c = plan().custom.splice(+d.i, 1)[0]; Object.assign(filt('plan', {}), { tab: null, edit: null }); touch(); log('removed plan section', c.title); });

  act('plan.route', () => {
    const p = plan();
    p.status = 'Under Review';
    p.review = { required: approversFor('planning'), by: V.me, at: now() };
    p.signs = [];
    log('routed for approval', `Plan v${p.version}`);
  });
  act('plan.sign', () => {
    const p = plan();
    openSign({
      title: 'Sign plan approval', sub: `Design and development plan v${p.version} · ${PROJECT.code}`,
      minimal: true,
      onSign: meaning => {
        p.signs.push({ who: V.me, meaning, at: now() });
        log(`signed (${meaning})`, `Plan v${p.version}`);
        if (!pendingPlan().length) {
          p.status = 'Approved'; p.approvedAt = now();
          approveStage('planning');
        }
      }
    });
  });
  act('plan.reject', () => prompt({ title: 'Return the plan for rework', label: 'Reason', submit: 'Return plan', icon: 'undo', note: 'All signatures on this version are cleared',
    onOk: t => { const p = plan(); p.status = 'In Progress'; p.review = null; p.signs = []; (p.comments ||= []).push({ who: V.me, at: now(), text: t, kind: 'Returned' }); log('returned for rework', `Plan v${p.version}`, t); } }));
  act('plan.withdraw', () => { const p = plan(); p.status = 'In Progress'; p.review = null; p.signs = []; log('withdrew from review', `Plan v${p.version}`); });
  act('plan.revise', () => confirmBox({
    title: `Start plan v${plan().version + 1}?`, body: `Plan v${plan().version} stays in the record. The new version reopens Design Planning and needs every approver to sign again.`, ok: 'Start revision', icon: 'pen',
    onOk: () => { const p = plan(); p.version += 1; p.status = 'In Progress'; p.review = null; p.signs = []; S.stages.planning.status = 'In Progress'; touch(); log('started revision', `Plan v${p.version}`); }
  }));
  act('plan.export', () => {
    const p = plan();
    DC.download(`plan-v${p.version}.json`, JSON.stringify({ project: PROJECT.code, ...p }, null, 2), 'application/json');
    log('exported', `Plan v${p.version}`);
  });

  /* ---------- Stage approvers ---------- */
  const STG = STAGES.filter(s => s.key !== 'pms');
  const lockedQ = `<span class="tag lockd" title="Quality can't be removed from an approver list">${ic('lock')}${av('LO', 18)} Lena Ortiz · Quality</span>`;
  const ptag = (k, stage, list, extra = '') => {
    const editableNow = can('approvers.edit');
    const label = isP(k) ? `${av(k, 18)} ${esc(pname(k))}` : esc(k);
    return `<span class="tag ${isP(k) ? '' : 'type'}">${label}${extra}${editableNow ? `<button type="button" class="tx" data-act="apr.del" data-stage="${stage}" data-list="${list}" data-k="${esc(k)}" title="Remove">${ic('x')}</button>` : ''}</span>`;
  };
  const approversPage = () => {
    const rows = STG.map(s => {
      const c = S.cfg[s.key];
      const w = S.waivers[s.key];
      return `<tr class="${w ? 'dim2' : ''}"><td style="font-weight:500">${s.name}${w ? `<div>${tag('Waived', 'amber')}</div>` : ''}</td><td class="m">${s.key === 'planning' ? 'Signed plan approval' : 'Gate review'}</td>
        <td><div class="row">${lockedQ}${c.approvers.filter(k => k !== 'LO').map(k => ptag(k, s.key, 'approvers')).join('')}</div></td>
        <td><div class="row">${c.invitees.map(k => ptag(k, s.key, 'invitees', isP(k) && k === 'DW' && s.key !== 'planning' ? ' · auto' : '')).join('') || '<span class="muted">—</span>'}</div></td>
        <td>${s.key === 'planning' ? '<span class="muted">Not required</span>' : c.independent ? ptag(c.independent, s.key, 'independent') : '<span class="tag red">None</span>'}</td>
        <td>${btn('Add', 'plus', 'sm ghost', 'apr.add', { stage: s.key }, 'approvers.edit')}</td></tr>`;
    }).join('');
    const waivers = Object.entries(S.waivers);
    return `${head('Stage approvers and invitees', `<b>${PROJECT.code}</b> · Set by the project manager during planning · Phase template: New design`, btn('Waive a stage', 'x', '', 'waive', {}, 'approvers.edit'))}
      ${banner('Quality is pre-filled and locked on every stage. Regulatory joins per stage by invite. The Risk Manager is invited automatically when risk-linked records are in scope. Changes apply to records submitted from now on.', 'info', 'info')}
      <div class="card" style="padding:6px 18px"><table class="tbl"><thead><tr><th>Stage</th><th>Closes on</th><th>Approvers</th><th>Invitees</th><th>Independent reviewer</th><th></th></tr></thead><tbody>
        ${rows}
        <tr><td style="font-weight:500">Commercialization and Post-Market Monitoring</td><td class="m">No gate</td><td colspan="4" class="m">The monitoring stage carries no gate review and blocks nothing.</td></tr>
      </tbody></table></div>
      <div class="grid2" style="margin-top:14px">
        ${card('Stage waivers', waivers.length ? `<table class="tbl compact"><tbody>${waivers.map(([k, w]) => `<tr><td style="width:180px"><b style="font-weight:600">${STAGE[k].name}</b><div class="small muted">${esc(pname(w.by))} · ${d8(w.at)}</div></td><td class="m">${esc(w.just)}</td><td style="text-align:right">${btn('Re-include', 'undo', 'sm ghost', 'unwaive', { stage: k }, 'approvers.edit')}</td></tr>`).join('')}</tbody></table>`
          : `<p class="prose">No stages waived for this project. Waiving a stage, or re-including one, needs a recorded justification and Quality approval at plan approval.</p>`)}
        ${card('Where approvers come from', `<p class="prose">Approvers resolve from Organizational Chart positions, never typed names. If a position changes hands, the list updates and the audit log records it.</p>`)}
      </div>`;
  };
  view('approvers', () => ({ main: approversPage() }), 'planning', 'Stage approvers');

  act('apr.add', d => open('apr', { stage: d.stage, list: d.list || null, from: d.from || null }));
  modalView('apr', m => {
    const c = S.cfg[m.stage];
    const list = m.list || 'approvers';
    if (m.from === 'resp') {
      const taken = c[list];
      const opts = members().filter(k => !taken.includes(k)).map(k => [k, `${pname(k)} · ${memberRole(k)}`]);
      const title = 'reviewer and approver';
      return modal({
        form: 'apr', title: `Add a ${title} to ${STAGE[m.stage].name}`, sub: 'Reviews and signs the records in this stage and the gate review.',
        body: `<div class="stackv"><input type="hidden" name="list" value="${list}">
          ${opts.length ? fld('Person', sel('who', opts, '', { blank: 'Choose from project responsibilities', err: E('apr', 'who') }), { req: 1, err: E('apr', 'who') })
            : '<div class="small muted">Everyone assigned on the Responsibilities tab is already on this list. Add a responsibility to list more people.</div>'}</div>`,
        foot: foot('Recorded in the audit log', opts.length ? sbtn('Add', 'plus') : '')
      });
    }
    const taken = uniq([...c.approvers, ...c.invitees, c.independent].filter(Boolean));
    const opts = personOpts(Object.keys(P).filter(k => !taken.includes(k)));
    return modal({
      form: 'apr', title: `Add to ${STAGE[m.stage].name}`, sub: 'Approvers sign records and the gate. Invitees attend. The independent reviewer has no stage responsibility.',
      body: `<div class="stackv">
        ${fld('Role on this stage', DC.radios('list', [['approvers', 'Approver', 'Signs records and the gate review'], ['invitees', 'Invitee', 'Attends the gate review'], ...(m.stage !== 'planning' ? [['independent', 'Independent reviewer', 'Replaces the current one']] : [])], 'approvers'))}
        ${fld('Person', opts.length ? sel('who', opts, opts[0][0], { blank: '— or an external invitee below —' }) : '<div class="small muted">Everyone is already on this stage</div>')}
        ${fld('External invitee', inp('ext', '', { ph: 'e.g. Test house · external' }), { hint: 'Invitees only. Leave the person blank.' })}
        ${E('apr', 'who') ? `<div class="hint err">${esc(E('apr', 'who'))}</div>` : ''}</div>`,
      foot: foot('Recorded in the audit log', sbtn('Add', 'plus'))
    });
  });
  form('apr', v => {
    const m = V.modal; const c = S.cfg[m.stage];
    const k = v.who || (v.list === 'invitees' ? v.ext : '');
    if (!k) return { who: v.list === 'invitees' ? 'Pick a person or type an external invitee.' : 'Pick a person.' };
    if (v.list === 'independent') c.independent = k;
    else if (!c[v.list].includes(k)) c[v.list].push(k);
    log(`added ${v.list === 'approvers' ? 'approver' : v.list === 'invitees' ? 'reviewer' : 'independent reviewer'} to ${STAGE[m.stage].name}`, pname(k));
    toast(`${pname(k)} added to ${STAGE[m.stage].name}`);
    close();
  });
  act('apr.del', d => {
    const c = S.cfg[d.stage];
    if (d.list === 'independent') c.independent = null; else c[d.list] = c[d.list].filter(k => k !== d.k);
    log(`removed ${d.list === 'independent' ? 'independent reviewer' : d.list === 'invitees' ? 'reviewer' : 'approver'} from ${STAGE[d.stage].name}`, pname(d.k));
    toast(`${pname(d.k)} removed from ${STAGE[d.stage].name}`);
  });

  act('waive', () => open('waive'));
  modalView('waive', () => {
    const opts = STAGES.filter(s => !['planning', 'pms'].includes(s.key) && !S.waivers[s.key] && S.stages[s.key].status !== 'Approved').map(s => [s.key, s.name]);
    return modal({
      form: 'waive', title: 'Waive a stage', sub: 'A waived stage skips its gate. Quality reviews the justification at plan approval.',
      body: `<div class="stackv">${fld('Stage', sel('stage', opts, opts[0]?.[0]))}
        ${fld('Justification', txa('just', '', { ph: 'Why this stage does not apply to this project', err: E('waive', 'just') }), { req: 1, err: E('waive', 'just') })}</div>`,
      foot: foot('Saved to the audit log', sbtn('Waive stage', 'x'))
    });
  });
  form('waive', v => {
    if (!v.just) return { just: 'A justification is required.' };
    S.waivers[v.stage] = { just: v.just, by: V.me, at: now() };
    log('waived stage', STAGE[v.stage].name, v.just);
    toast(`${STAGE[v.stage].name} waived`, { sub: 'Its gate is skipped' });
    close();
  });
  act('unwaive', d => { delete S.waivers[d.stage]; log('re-included stage', STAGE[d.stage].name); toast(`${STAGE[d.stage].name} re-included`); });

  /* ---------- Tour aliases ---------- */
  alias('planning-plan-overview', 'plan');
  alias('planning-approvers', 'approvers');
  alias('planning-signoff', 'plan', () => {
    const p = plan();
    if (p.status === 'Under Review' && pendingPlan().includes(V.me)) setTimeout(() => { DC.V.modal || (document.querySelector('[data-act="plan.sign"]')?.click()); }, 0);
  });
})();
