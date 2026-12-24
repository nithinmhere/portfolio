/* ==========================================================
   Demo data (prototype only)
   Reset to the starting state (an empty project with no records),
   load demo data for one gate at a time (records in entry, or
   review data; Design Inputs and Outputs also have an approval state), or load
   the full sample project.
   ========================================================== */
(() => {
  'use strict';
  const { S, V, UI, now, log, clone, replaceState, save, approversFor, activeInputs, activeOutputs, outsFor, latest, nextId, rec, needCov, menuView, act, confirmBox, toast, esc } = DC;

  const signAll = (r, req) => {
    r.review = { required: req, by: 'TB', at: now() };
    r.signs = req.map(w => ({ who: w, meaning: 'Approval', at: now() }));
    r.status = 'Approved';
    r.approvedAt = now();
  };
  const CODES = { inputs: 'INP', outputs: 'OUT', verification: 'VER', validation: 'VAL' };
  const closeGate = key => {
    const g = S.gates[key] || { id: `GR-${CODES[key]}-01`, openedBy: 'PN', at: now(), actions: [] };
    const c = S.cfg[key];
    g.att = {};
    [...approversFor(key), ...c.invitees, c.independent, 'DW'].filter(k => k && UI.people[k]).forEach(k => { g.att[k] = 'Present'; });
    g.actions.forEach(a => { if (a.status === 'Open') a.status = 'Completed'; });
    Object.assign(g, { status: 'Approved', riskConfirmed: { who: 'DW', at: now() }, decision: 'Approved', signs: approversFor(key).map(w => ({ who: w, meaning: 'Approval', at: now() })), closedAt: now() });
    S.gates[key] = g;
    S.stages[key] = { status: 'Approved', at: now() };
  };
  const open = key => { if (S.stages[key].status === 'Planned') S.stages[key].status = DC.STAGE[key].openStatus || 'In Progress'; };
  /* Resolve the open input flags the way the sample thread agrees */
  const resolveInputFlags = () => {
    S.flags.filter(f => f.status === 'Open' && f.target.startsWith('REQ')).forEach(f => Object.assign(f, { status: 'Resolved', resolution: 'Acceptance criteria updated to 2,000 wipe cycles, matching the 5-year service life in the IFU.', resolvedBy: 'TB', resolvedAt: now() }));
    const r14 = rec('REQ-014'); if (r14) r14.crit = 'No cracking after 2,000 wipe cycles';
  };
  /* Close the output coverage gaps the way the sample project does, so the gate can go to review:
     every input linked or justified, every risk entry mitigated, every output complete */
  const coverOutputs = () => {
    const o11 = rec('OUT-011'); if (o11 && !o11.inputs.includes('REQ-021')) o11.inputs.push('REQ-021');
    if (rec('REQ-027') && !outsFor('REQ-027').length) S.outputs.push({ id: nextId('OUT', S.outputs), type: 'Software build', title: 'Door interlock module', identity: 'v1.0.0 · tag door-1.0.0 · 5c1e7a0', inputs: ['REQ-027'], crit: 'Flow stops within 1 s of the door opening.', essential: 'Stops free flow when the door opens.', rev: 1, status: 'In Progress', review: null, signs: [] });
    activeInputs().filter(i => !i.noOutput && !outsFor(i.id).length).forEach(i => { i.noOutput = { just: 'Met through supplier declarations held by purchasing. Checked at incoming inspection.', by: 'TB', at: now() }; });
    S.hazards.filter(h => !h.mitigations.length).forEach(h => { h.mitigations = h.origin.startsWith('OUT') ? [h.origin] : outsFor(h.origin).slice(0, 1).map(o => o.id); });
    activeOutputs().forEach(o => { if (!o.crit) o.crit = 'Defined in the referenced document.'; if (!o.essential && !o.essentialNA) o.essentialNA = 'Defines no characteristic of the device itself.'; });
  };
  const resolveOutputFlags = () => S.flags.filter(f => f.status === 'Open' && f.target.startsWith('OUT')).forEach(f => Object.assign(f, { status: 'Resolved', resolution: 'Acceptance criteria now define the replay window: requests older than 30 s are rejected.', resolvedBy: 'TB', resolvedAt: now() }));
  /* An open flag for the Design Outputs review demo (fictional) */
  const outputFlag = () => {
    if (!rec('OUT-014') || S.flags.some(f => f.target === 'OUT-014' && f.status === 'Open')) return;
    S.flags.push({ id: nextId('FLG', S.flags), target: 'OUT-014', type: 'Not verifiable', status: 'Open', by: 'AC', at: now(),
      text: 'The acceptance criteria say "rejects replayed pairing requests" but do not define the replay window. Verification can\'t test against an open-ended criterion.',
      thread: [{ who: 'MC', at: now(), text: 'Proposing a 30 s window, matching the token lifetime in the pairing spec.' }] });
  };

  const STEPS = {
    /* Design Inputs closes through its own gate: every reviewer confirms, every approver signs */
    inputs: () => {
      resolveInputFlags();
      activeInputs().forEach(r => { if (!r.crit) r.crit = 'Defined'; });
      DC.inputGateDemo('approved');
      open('outputs');
    },
    /* Design Outputs closes through its own gate, like Design Inputs */
    outputs: () => {
      coverOutputs();
      resolveOutputFlags();
      DC.outputGateDemo('approved');
      open('verification'); open('validation');
    },
    /* Design Transfer: TR-001 approved and its package frozen (stages/transfer.js builds it) */
    transfer: () => {
      DC.transferDemo('approved');
      S.stages.transfer = { status: 'Approved', at: now() };
      S.stages.pms = { status: 'In Progress' };
      S.pms.since = now();
    }
  };
  /* ---------- Demo data per gate ----------
     Each gate has two loaders:
       records  — the gate's records in entry, not yet submitted
       review   — the records submitted, with a realistic mix of
                  signatures, returns and flags. For Design Inputs: the
                  gate In Review, part-way through, with an open flag
       approval — Design Inputs and Design Outputs: the gate In
                  Approval, every reviewer confirmed, Quality has signed
     Loading a gate rebuilds the project: earlier gates get their demo
     data and are approved with the required signatures; later gates
     stay empty. Records come from the sample project (all fictional). */
  const SM = () => UI.sample;
  const toDraft = r => {
    r.status = DC.editable(r) ? r.status : 'In Progress';
    r.review = null; r.signs = [];
    delete r.approvedAt; delete r.returned; delete r.comments; delete r.history;
    if (r.runs) r.runs = [];
    delete r.result; // a decided result belongs to the runs it was based on
    if (r.rev) r.rev = 1;
    return r;
  };
  /* Drafts that were not returned go to review, unsigned */
  const submitDrafts = (list, key) => list.forEach(r => {
    if (DC.editable(r) && !r.returned) Object.assign(r, { status: 'Under Review', review: { required: approversFor(key), by: 'TB', at: now() }, signs: [] });
  });
  const hazardsFrom = pfx => clone(SM().hazards.filter(h => h.origin.startsWith(pfx)));
  const LOAD = {
    planning: lvl => {
      S.cfg = clone(SM().cfg);
      S.plan = clone(SM().plan);
      if (lvl === 'records') Object.assign(S.plan, { version: 1, status: 'In Progress', review: null, signs: [] });
      S.stages.planning = { status: lvl === 'records' ? 'In Progress' : 'Under Review' };
    },
    inputs: lvl => {
      S.categories = clone(SM().categories);
      S.sources = clone(SM().sources);
      S.needs = clone(SM().needs);
      S.inputs = clone(SM().inputs);
      S.inputs.forEach(r => { if (!r.docs && DC.demoInputDocs) r.docs = DC.demoInputDocs(r.stmt); });
      S.hazards = hazardsFrom('REQ').map(h => ({ ...h, mitigations: [] }));
      S.riskSync = now();
      S.inputs.forEach(toDraft);
      S.inputGate = null;
      if (lvl === 'records') return;
      S.flags = clone(SM().flags);
      if (lvl === 'approval') resolveInputFlags();
      DC.inputGateDemo(lvl === 'approval' ? 'approval' : 'review');
    },
    outputs: lvl => {
      S.outputs = clone(SM().outputs);
      S.hazards.push(...hazardsFrom('OUT'));
      S.hazards.forEach(h => {
        const orig = SM().hazards.find(x => x.id === h.id);
        h.mitigations = uniqIds([...h.mitigations, ...(orig ? orig.mitigations : [])]).filter(id => rec(id));
      });
      S.outputs.forEach(toDraft);
      S.outputGate = null;
      if (lvl === 'records') return;
      coverOutputs();
      if (lvl === 'approval') resolveOutputFlags(); else outputFlag();
      DC.outputGateDemo(lvl === 'approval' ? 'approval' : 'review');
    },
    verification: lvl => {
      S.ver = clone(SM().ver);
      if (lvl === 'records') S.ver.forEach(toDraft);
      else submitDrafts(S.ver, 'verification');
    },
    validation: lvl => {
      S.val = clone(SM().val);
      if (lvl === 'records') S.val.forEach(toDraft);
      else submitDrafts(S.val, 'validation');
    },
    /* records: TR-001 in its readiness checklist · review: in gate review · approval: Quality has signed */
    transfer: lvl => { DC.transferDemo(lvl); },
    pms: lvl => {
      S.pms = clone(SM().pms);
      S.pms.since = now();
      S.pms.lastRefresh = now();
      S.stages.pms = { status: 'In Progress' };
      if (lvl === 'review') S.pms.reviews[S.pms.reviews.length - 1].status = 'Under Review';
    }
  };
  const uniqIds = a => [...new Set(a)];
  const APPROVE = {
    planning: () => {
      const p = S.plan;
      p.review ||= { required: approversFor('planning'), by: 'PN', at: now() };
      p.signs = p.review.required.map(w => (p.signs.find(s => s.who === w) || { who: w, meaning: 'Approval', at: now() }));
      p.status = 'Approved'; p.approvedAt = now();
      S.stages.planning = { status: 'Approved', at: now() };
      open('inputs');
    },
    inputs: () => STEPS.inputs(),
    outputs: () => STEPS.outputs(),
    verification: () => {
      activeInputs().filter(i => !i.noOutput && !S.ver.some(p => p.inputs.includes(i.id))).forEach(i => {
        S.ver.push({ id: nextId('VER', S.ver), title: `Verify: ${i.stmt}`, method: 'Test', env: 'Lab A', desc: '', inputs: [i.id], outputs: outsFor(i.id).map(o => o.id), hazards: [], sampling: false, sample: '', conf: '', rationale: '', status: 'In Progress', review: null, signs: [], runs: [] });
      });
      S.ver.forEach(p => {
        if (p.status !== 'Approved') signAll(p, approversFor('verification'));
        p.runs.forEach(r => { if (r.outcome !== 'Pass' && !r.disposition) r.disposition = { type: 'Rerun reference', ref: `Run ${p.runs.length + 1}`, by: 'LO', at: now() }; });
        if (latest(p)?.outcome !== 'Pass') p.runs.push({ n: p.runs.length + 1, at: now(), by: 'RK', outcome: 'Pass', product: 'Release candidate', observed: 'All acceptance criteria met.', report: 'DOC-0599', data: `run-${p.id}.csv` });
        if (DC.resultOf(p)?.outcome !== 'Pass') p.result = { outcome: 'Pass', note: 'All acceptance criteria met.', by: 'RK', at: now(), n: p.runs.length };
      });
      closeGate('verification');
    },
    validation: () => {
      S.needs.filter(n => !S.val.some(v => v.needs.includes(n.id))).forEach(n => S.val.push({ id: nextId('VAL', S.val), title: `Validate: ${n.stmt}`, method: 'Simulation', needs: [n.id], basis: 'Representative product', participants: '', setting: '', evidence: '', status: 'In Progress', review: null, signs: [], runs: [] }));
      S.val.forEach(p => {
        if (p.status !== 'Approved') signAll(p, approversFor('validation'));
        if (!latest(p) || (latest(p).outcome !== 'Pass' && !latest(p).capa)) p.runs.push({ n: p.runs.length + 1, at: now(), by: 'MC', outcome: 'Pass', observed: 'All user needs in scope met.' });
      });
      /* Record the overall result from the latest run where none is current */
      const decide = () => S.val.forEach(p => { const l = latest(p); if (l && !DC.resultOf(p)) p.result = { outcome: l.outcome, note: l.outcome === 'Pass' ? 'All user needs in scope met.' : `${l.outcome === 'Fail' ? 'User needs not met' : 'Met with findings'} · ${l.capa || 'see runs'}`, by: 'MC', at: now(), n: p.runs.length }; });
      decide();
      S.needs.filter(n => needCov(n) === 'Missing evidence').forEach(n => { const v = S.val.find(x => x.needs.includes(n.id)); if (v) v.runs.push({ n: v.runs.length + 1, at: now(), by: 'MC', outcome: 'Pass', observed: 'Validated.' }); });
      decide();
      closeGate('validation'); open('transfer');
    },
    transfer: () => STEPS.transfer()
  };
  const GATES = [
    ['planning', 'Design Planning', 'plan', 'plan'],
    ['inputs', 'Design Inputs', 'inputs', 'inputs-review'],
    ['outputs', 'Design Outputs', 'outputs', 'outputs-review'],
    ['verification', 'Design Verification', 'vv/ver', 'vv/ver'],
    ['validation', 'Design Validation', 'vv/val', 'vv/val'],
    ['transfer', 'Design Transfer', 'tr/TR-001/mrc', 'tr/TR-001/review'],
    ['pms', 'Post-market', 'pms', 'pmr']
  ];
  /* Gates with their own review and approval workflow (and an Approval demo level) */
  const OWN_GATE = ['inputs', 'outputs', 'transfer'];
  const LVL = { records: 'demo records', review: 'demo review data', approval: 'demo approval data' };
  const LVL_SUB = {
    records: 'Records in entry, not yet submitted',
    review: 'Submitted for review, part-way through',
    approval: 'Gate in approval, Quality has signed'
  };
  const buildTo = (key, lvl) => {
    replaceState(clone(UI.seed));
    DC.V.f = {};
    const i = GATES.findIndex(g => g[0] === key);
    GATES.slice(0, i).forEach(([k]) => { LOAD[k]('review'); APPROVE[k](); });
    LOAD[key](lvl);
    if (key !== 'planning' && key !== 'pms') open(key);
  };

  menuView('demo', () => `<div class="menu demo-menu" data-menu>
    <div class="mh">Demo data · stored in this browser</div>
    <button type="button" class="mi" data-act="demo.reset">${DC.ic('refresh')}<div><b>Reset to the starting state</b><small>Empty project · no records in any gate</small></div></button>
    <button type="button" class="mi" data-act="demo.clear">${DC.ic('trash')}<div><b>Clear browser storage</b><small>Delete everything this app saved here and reload</small></div></button>
    <div class="mh">Load demo data per gate</div>
    ${GATES.map(([k, name]) => `<div class="mrow"><span>${esc(name)}</span>
      <button type="button" class="mb" data-act="demo.gate" data-g="${k}" data-l="records" title="Load ${esc(name)} ${LVL.records}: ${LVL_SUB.records}">Records</button>
      <button type="button" class="mb" data-act="demo.gate" data-g="${k}" data-l="review" title="Load ${esc(name)} ${LVL.review}: ${LVL_SUB.review}">Review data</button>${OWN_GATE.includes(k) ? `
      <button type="button" class="mb" data-act="demo.gate" data-g="${k}" data-l="approval" title="Load ${esc(name)} ${LVL.approval}: ${LVL_SUB.approval}">Approval</button>` : ''}</div>`).join('')}
    <div class="mh">Full sample</div>
    <button type="button" class="mi" data-act="demo.sample">${DC.ic('folder')}<div><b>Load the sample project</b><small>Every gate part-way through</small></div></button>
  </div>`);

  act('demo.gate', d => {
    V.menu = null;
    const i = GATES.findIndex(g => g[0] === d.g);
    const [key, name, recRoute, revRoute] = GATES[i];
    const before = GATES.slice(0, i).map(g => g[1]);
    const TR_WHAT = { records: 'TR-001 is in its readiness checklist: some lines verified, some awaiting verification, one returned, one blocked and three not sent yet', review: 'TR-001 is in gate review: every line is verified, Quality has confirmed, the others are part-way, and one line has a flag', approval: 'TR-001 is under approval: every reviewer has confirmed, the outcome is Ready and Quality has signed' };
    const what = key === 'transfer' ? TR_WHAT[d.l] : d.l === 'records' ? 'its records are added in entry, not yet submitted'
      : OWN_GATE.includes(key) && d.l === 'approval' ? 'the gate is In Approval: every reviewer has confirmed and Quality has signed'
        : OWN_GATE.includes(key) ? 'the gate is In Review: Quality has confirmed, the others are part-way, and one record has an open flag'
          : 'its records are submitted for review and approval, some signed, some waiting, and some returned or flagged';
    confirmBox({
      title: `Load ${name} ${LVL[d.l]}?`,
      body: `Replaces the project data in this browser. ${esc(name)}: ${what}.${before.length ? ` Earlier gates (${esc(DC.andJoin(before))}) get their demo data and are approved with the required signatures.` : ''} Later gates stay empty. All records are fictional.`,
      ok: 'Load demo data', icon: 'folder',
      onOk: () => {
        buildTo(key, d.l);
        log('loaded demo data', name, LVL[d.l]);
        save();
        location.hash = d.l === 'records' ? recRoute : d.l === 'approval' ? `${key}-approval` : revRoute;
        toast(`${name} ${LVL[d.l]} loaded`, { sub: LVL_SUB[d.l], kind: 'ok' });
      }
    });
  });

  act('demo.reset', () => {
    V.menu = null;
    confirmBox({ title: 'Reset demo data?', body: 'Everything you created, signed or changed in this browser is removed and the project starts empty. Other open tabs pick this up too.', ok: 'Reset', icon: 'refresh',
      onOk: () => { replaceState(clone(UI.seed)); DC.V.f = {}; save(); location.hash = 'plan'; toast('Demo data reset', { sub: 'Empty project · start with the design and development plan', kind: 'ok' }); } });
  });
  act('demo.sample', () => {
    V.menu = null;
    confirmBox({ title: 'Load the sample project?', body: 'Replaces everything in this browser with a project part-way through: plan out for signature, inputs and outputs in progress. Other open tabs pick this up too.', ok: 'Load sample', icon: 'folder',
      onOk: () => { replaceState(clone(UI.sample)); DC.V.f = {}; save(); location.hash = 'dashboard'; toast('Sample project loaded', { kind: 'ok' }); } });
  });
  act('demo.clear', () => {
    V.menu = null;
    confirmBox({ title: 'Clear browser storage?', body: 'Deletes the saved demo data, the person you are acting as and the clean view setting from this browser, then reloads with an empty project. Close other tabs of this app first, or they may save their copy again.', ok: 'Clear and reload', icon: 'trash',
      onOk: () => {
        try { localStorage.removeItem('dc-ui-state'); sessionStorage.removeItem('dc-ui-me'); sessionStorage.removeItem('dc-ui-clean'); } catch { /* storage blocked */ }
        location.hash = 'dashboard';
        location.reload();
      } });
  });

  /* ---------- Start links ----------
     index.html?start=flag|review|sign|explore loads fresh demo data, acts
     as the person with something to do and opens that screen. The case
     study page uses these links. Runs before DC.start(). */
  const START = {
    flag: { me: 'TB', route: 'inputs-review-flag', load: () => buildTo('inputs', 'review') },
    review: { me: 'AC', route: 'inputs-review', load: () => buildTo('inputs', 'review') },
    sign: { me: 'DW', route: 'inputs-approval', load: () => buildTo('inputs', 'approval') },
    explore: { me: 'PN', route: 'dashboard', load: () => replaceState(clone(UI.sample)) }
  };
  const query = new URLSearchParams(location.search);
  const startKey = query.get('start');
  if (Object.hasOwn(START, startKey)) {
    const s = START[startKey];
    s.load();
    DC.setMe(s.me);
    save();
    /* Drop ?start, so a reload keeps the visitor's changes */
    query.delete('start');
    const rest = query.toString();
    history.replaceState(null, '', `${location.pathname}${rest ? `?${rest}` : ''}#${s.route}`);
  }
})();
