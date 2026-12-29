/* ==========================================================
   Demo data panel (hidden with index.html?demo=off: see main.js)
   One row per gate with three boxes: Records, In review, Approved.
   Ticking a box fills the steps before it. Unticking goes back one
   step. Boxes are read from the project itself, so work done by
   hand in the app shows here too.
   - A gate stays locked until the one before it is approved.
   - Taking back an approval clears the later gates (asks first).
   - Demo records carry demo: true. Unticking Records removes only those.
   ========================================================== */
(() => {
  'use strict';
  const { S, V, UI, P, ic, esc, uniq, andJoin, pname, isP, now, d8, clone, log, rec, missing, approversFor, stageOk,
    activeInputs, activeOutputs, outsFor, latest, resultOf, needCov, act, confirmBox, toast, panelView } = DC;
  const D = window.DC_DEMO;

  /* What the panel remembers: id changes, and the plan and monitoring data before it filled them */
  const mem = () => (S.demo ||= { ids: {}, plan: null, pms: null });
  const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  const live = r => r.status !== 'Cancelled';
  const DAY = 864e5;
  const day = n => new Date(Date.now() + n * DAY).toISOString().slice(0, 10);

  /* ---------- Time ----------
     A gate's activity is spread between the approval of the gate before it
     (two days ago at most) and now. at(0) is the start, at(1) is now. */
  const clock = key => {
    const pv = DC.prevStage(key);
    const end = Date.now();
    const from = Math.min(end, Math.max(end - 2 * DAY, pv && S.stages[pv.key].at ? +new Date(S.stages[pv.key].at) : 0));
    return f => new Date(from + (end - from) * f).toISOString();
  };

  /* ---------- Records ---------- */
  const COLL = { REQ: 'inputs', OUT: 'outputs', VER: 'ver', VAL: 'val', HAZ: 'hazards', UN: 'needs', FLG: 'flags' };
  const num = id => parseInt(String(id).split('-')[1], 10) || 0;
  /* A demo id the user already took gets the next free number; links follow */
  const reserve = (pfx, items) => {
    const taken = new Set(S[COLL[pfx]].map(r => r.id));
    let n = Math.max(0, ...[...taken, ...items.map(r => r.id)].map(num));
    items.forEach(r => { mem().ids[r.id] = taken.has(r.id) ? `${pfx}-${String(++n).padStart(3, '0')}` : r.id; });
  };
  const relink = o => JSON.parse(JSON.stringify(o).replace(/\b(REQ|OUT|VER|VAL|HAZ|UN|FLG)-\d{3}\b/g, m => mem().ids[m] || m));
  const add = (pfx, items, extra = {}) => {
    const c = S[COLL[pfx]];
    c.push(...items.map(r => ({ ...relink(r), ...clone(extra), demo: true })));
    c.sort((a, b) => num(a.id) - num(b.id));
  };
  const drop = pfx => { S[COLL[pfx]] = S[COLL[pfx]].filter(r => !r.demo); };
  const hasDemo = pfx => S[COLL[pfx]].some(r => r.demo);
  const DRAFT = { status: 'In Progress', review: null, signs: [] };
  /* Remove links to records that are gone */
  const prune = () => {
    const ok = id => !!rec(id);
    S.hazards = S.hazards.filter(h => ok(h.origin));
    S.hazards.forEach(h => { h.mitigations = h.mitigations.filter(ok); });
    S.needs.forEach(n => { n.inputs = n.inputs.filter(ok); });
    S.inputs.forEach(r => { r.risks = (r.risks || []).filter(ok); if (/^UN-/.test(r.src) && !ok(r.src)) r.src = S.sources[0] || 'Customer'; });
    S.outputs.forEach(o => { o.inputs = o.inputs.filter(ok); });
    S.ver.forEach(p => ['inputs', 'outputs', 'hazards'].forEach(k => { p[k] = (p[k] || []).filter(ok); }));
    S.val.forEach(p => { p.needs = p.needs.filter(ok); });
    S.flags = S.flags.filter(f => ok(f.target));
  };

  /* ---------- Stage status ---------- */
  const setStage = (key, status) => { S.stages[key] = status === 'Approved' ? { status, at: now() } : { status }; };
  const MS = { inputs: 'MS-1', outputs: 'MS-2', verification: 'MS-3', validation: 'MS-4', transfer: 'MS-5' };
  const milestone = (key, status) => { const m = S.plan.milestones.find(x => x.id === MS[key]); if (m) m.status = status; };
  const openStage = key => { if (S.stages[key].status === 'Planned') setStage(key, DC.STAGE[key].openStatus || 'In Progress'); };
  const approveGate = key => {
    setStage(key, 'Approved');
    milestone(key, 'Completed');
    let nx = DC.nextStage(key);
    while (nx && S.waivers[nx.key]) nx = DC.nextStage(nx.key);
    if (nx) openStage(nx.key);
  };

  /* ---------- Design Planning ---------- */
  const isBlank = (v, seed) => v == null || v === '' || (Array.isArray(v) && !v.length) || same(v, seed);
  const planning = {
    level: () => (S.plan.status === 'Approved' ? 3 : S.plan.status === 'Under Review' ? 2 : mem().plan ? 1 : 0),
    fill: () => {
      /* Only blank fields are filled; what each one held is kept, to put it back */
      const m = mem().plan = { plan: {}, cfg: {} };
      const put = (obj, seed, set, store) => Object.entries(set).forEach(([k, v]) => {
        if (!isBlank(obj[k], seed[k])) return;
        store[k] = { was: obj[k] ?? null, set: v };
        obj[k] = clone(v);
      });
      const ms = UI.seed.plan.milestones.map(x => ({ ...x, owner: D.planning.milestones[x.id][0], date: day(D.planning.milestones[x.id][1]) }));
      put(S.plan, UI.seed.plan, { ...D.planning.plan, timeline: `${d8(day(0))} → Transfer target ${d8(day(180))}`, milestones: ms }, m.plan);
      put(S.cfg, UI.seed.cfg, D.planning.cfg, m.cfg);
      const set = now();
      m.plan.editedAt = { was: S.plan.editedAt, set };
      S.plan.editedAt = set;
    },
    review: () => {
      const at = clock('planning');
      const req = approversFor('planning');
      Object.assign(S.plan, { status: 'Under Review', review: { required: req, by: S.plan.roles.pm, at: at(0.3) }, signs: req.slice(0, -1).map((who, i) => ({ who, meaning: 'Approval', at: at(0.5 + i * 0.1) })) });
      delete S.plan.approvedAt;
    },
    approve: () => {
      const p = S.plan;
      p.review.required.filter(k => !p.signs.some(s => s.who === k)).forEach(who => p.signs.push({ who, meaning: 'Approval', at: now() }));
      Object.assign(p, { status: 'Approved', approvedAt: now() });
    },
    unreview: () => { Object.assign(S.plan, { status: 'In Progress', review: null, signs: [] }); delete S.plan.approvedAt; },
    unfill: () => {
      const m = mem().plan;
      if (!m) return;
      [[S.plan, m.plan], [S.cfg, m.cfg]].forEach(([obj, store]) => Object.entries(store).forEach(([k, { was, set }]) => { if (same(obj[k], set)) { if (was == null) delete obj[k]; else obj[k] = was; } }));
      mem().plan = null;
    },
    idle: 'In Progress'
  };

  /* ---------- Design Inputs and Design Outputs: reviewers confirm, then approvers sign the gate ---------- */
  const ownGate = (key, pfx, gateKey, active) => {
    const K = DC.gateKit[key];
    const data = D[key];
    const flagsOf = () => S.flags.filter(f => f.target.startsWith(pfx));
    const demoTarget = () => rec(mem().ids[data.flag.target] || data.flag.target);

    const openFlags = at => {
      flagsOf().filter(f => f.demoResolved).forEach(f => { f.status = 'Open'; ['resolution', 'resolvedBy', 'resolvedAt', 'demoResolved'].forEach(k => delete f[k]); });
      const t = demoTarget();
      if (t && t.demo && t.crit === data.resolvedCrit) t.crit = data.records.find(r => r.id === data.flag.target).crit;
      if (!t || !live(t) || flagsOf().some(f => f.demo)) return;
      reserve('FLG', [data.flag]);
      add('FLG', [{ ...data.flag, status: 'Open', at: at(0.5), thread: data.flag.thread.map((x, i) => ({ ...x, at: at(0.6 + i * 0.1) })) }]);
    };
    const resolveFlags = () => flagsOf().filter(f => f.status === 'Open').forEach(f => {
      Object.assign(f, { status: 'Resolved', resolution: f.demo ? data.resolution : 'Resolved with the demo data.', resolvedBy: DC.firstDO(), resolvedAt: now(), demoResolved: true });
      const t = demoTarget();
      if (f.demo && t && t.crit === data.records.find(r => r.id === data.flag.target).crit) t.crit = data.resolvedCrit;
    });

    /* full: complete the review and sign the gate. Otherwise the review is part-way. */
    const run = full => {
      const at = clock(key);
      const old = S[gateKey];
      const keep = full && old && ['review', 'approval'].includes(old.phase) ? old : null;
      const recs = active();
      const rv = keep ? keep.reviewers : K.reviewersNow();
      const rm = K.riskMgr();
      const g = S[gateKey] = { ...K.fresh(old ? old.round : 1), returns: old ? old.returns : [], ...(keep ? { marks: keep.marks, risk: keep.risk, confirms: keep.confirms } : {}),
        phase: 'review', reviewers: rv, submitted: keep ? keep.submitted : { by: K.pmKey(), at: at(0.1), rev: (old ? old.returns.length : 0) + 1 } };
      const mark = (k, list, f) => { g.marks[k] ||= {}; list.forEach((r, i) => { const m = g.marks[k][r.id]; if (!m || m.v !== K.ver(r)) g.marks[k][r.id] = { at: at(f + i * 0.004), v: K.ver(r) }; }); };
      const risky = recs.filter(K.riskRel);
      const assessed = risky.slice(0, full ? risky.length : 2);
      assessed.forEach((r, i) => {
        const a = g.risk[r.id];
        if (!a || a.v !== K.ver(r) || a.verdict !== 'Acceptable') g.risk[r.id] = { verdict: 'Acceptable', note: data.riskNote, by: rm, at: at(0.7 + i * 0.01), v: K.ver(r) };
      });
      rv.forEach((k, i) => {
        const sc = K.scopeOf(k).filter(r => k !== rm || !K.riskRel(r) || assessed.includes(r));
        /* Part-way: the first reviewer is done, the second is half way, the others have started */
        const n = full || i === 0 ? sc.length : i === 1 ? Math.ceil(sc.length / 2) : Math.min(k === rm ? 2 : 5, sc.length);
        mark(k, sc.slice(0, n), 0.2 + i * 0.1);
        if (full || (i === 0 && n === K.scopeOf(k).length)) g.confirms[k] ||= { at: at(0.3 + i * 0.1) };
      });
      recs.forEach(r => { Object.assign(r, { status: 'Under Review', review: null, signs: [] }); delete r.returned; delete r.approvedAt; });
      if (!full) { setStage(key, 'In Review'); return; }
      const ap = uniq([...approversFor(key), ...rv]);
      const signs = ap.map((who, i) => (keep && keep.signs.find(s => s.who === who)) || { who, meaning: 'Approval', at: at(0.85 + i * 0.02) });
      Object.assign(g, { phase: 'approved', toApproval: (keep && keep.toApproval) || { by: K.pmKey(), at: at(0.8) }, approvers: ap, signs, approvedAt: now() });
      recs.forEach(r => Object.assign(r, { status: 'Approved', approvedAt: g.approvedAt, review: { required: ap.slice(), by: g.submitted.by, at: g.submitted.at }, signs: clone(signs) }));
    };
    return {
      level: () => (S.stages[key].status === 'Approved' ? 3 : S[gateKey] && ['review', 'approval'].includes(S[gateKey].phase) ? 2 : hasDemo(pfx) ? 1 : 0),
      review: () => { openFlags(clock(key)); run(false); },
      approve: () => { resolveFlags(); run(true); },
      unreview: () => {
        S.flags = S.flags.filter(f => !(f.demo && f.target.startsWith(pfx)));
        flagsOf().filter(f => f.demoResolved).forEach(f => { f.status = 'Open'; delete f.demoResolved; });
        const t = demoTarget();
        if (t && t.crit === data.resolvedCrit) t.crit = data.records.find(r => r.id === data.flag.target).crit;
        const old = S[gateKey];
        S[gateKey] = { ...K.fresh(old ? old.round : 1), returns: old ? old.returns : [] };
        active().forEach(r => { Object.assign(r, clone(DRAFT)); delete r.approvedAt; });
      }
    };
  };
  const hazardsOf = pfx => D.hazards.filter(h => h.origin.startsWith(pfx));
  const inputs = {
    ...ownGate('inputs', 'REQ', 'inputGate', activeInputs),
    fill: () => {
      const hz = hazardsOf('REQ');
      const by = DC.firstDO();
      reserve('REQ', D.inputs.records); reserve('UN', D.inputs.needs); reserve('HAZ', hz);
      add('UN', D.inputs.needs);
      add('REQ', D.inputs.records.map(r => ({ ...r, docs: r.docs.map(([name, size]) => ({ name, size, by, at: now(),
        type: name.endsWith('.pdf') ? 'application/pdf' : name.endsWith('.docx') ? 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' : 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' })) })), DRAFT);
      add('HAZ', hz.map(h => ({ ...h, mitigations: [] })), { by: S.plan.roles.risk || 'DW', at: now() });
    },
    unfill: () => { drop('REQ'); drop('UN'); S.hazards = S.hazards.filter(h => !h.demo); prune(); },
    clear: () => { S.inputs = []; S.needs = []; S.hazards = []; S.flags = S.flags.filter(f => !f.target.startsWith('REQ')); S.inputGate = null; S.categories = clone(UI.seed.categories); },
    own: () => S.inputs.filter(r => !r.demo).length,
    idle: 'In Progress'
  };
  const outGate = ownGate('outputs', 'OUT', 'outputGate', activeOutputs);
  /* The gate needs every input and risk entry covered, the user's own included */
  const cover = () => {
    activeInputs().filter(i => !i.noOutput && !outsFor(i.id).length).forEach(i => { i.noOutput = { just: 'Demo data: met through supplier declarations, checked at incoming inspection.', by: DC.firstDO(), at: now(), demo: true }; });
    S.hazards.filter(h => !h.mitigations.some(m => rec(m) && live(rec(m)))).forEach(h => { const o = h.origin.startsWith('OUT') ? rec(h.origin) : outsFor(h.origin)[0] || activeOutputs()[0]; if (o) { h.mitigations.push(o.id); h.demoMit = o.id; } });
  };
  const uncover = () => {
    S.inputs.forEach(i => { if (i.noOutput && i.noOutput.demo) delete i.noOutput; });
    S.hazards.forEach(h => { if (h.demoMit) { h.mitigations = h.mitigations.filter(m => m !== h.demoMit); delete h.demoMit; } });
  };
  const outputs = {
    ...outGate,
    fill: () => {
      const hz = hazardsOf('OUT');
      reserve('OUT', D.outputs.records); reserve('HAZ', hz);
      add('OUT', D.outputs.records, { rev: 1, ...DRAFT });
      add('HAZ', hz, { by: S.plan.roles.risk || 'DW', at: now() });
      hazardsOf('REQ').forEach(h => { const x = rec(mem().ids[h.id]); if (x && x.demo) x.mitigations = uniq([...x.mitigations, ...relink(h.mitigations)]); });
      prune();
    },
    review: () => { cover(); outGate.review(); },
    approve: () => { cover(); outGate.approve(); },
    unreview: () => { outGate.unreview(); uncover(); },
    unfill: () => { drop('OUT'); S.hazards = S.hazards.filter(h => !(h.demo && h.origin.startsWith('OUT'))); prune(); },
    clear: () => { S.outputs = []; S.flags = S.flags.filter(f => !f.target.startsWith('OUT')); S.outputGate = null; S.inputs.forEach(i => { delete i.noOutput; }); prune(); },
    own: () => S.outputs.filter(r => !r.demo).length,
    idle: 'In Progress'
  };

  /* ---------- Verification and Validation: each protocol is signed, run and decided, then the gate review closes ---------- */
  const vvGate = (key, pfx, code, extraProtocols) => {
    const data = D[key];
    const list = () => S[COLL[pfx]];
    const act_ = () => list().filter(live);
    const strip = p => {
      p.runs = p.runs.filter(r => !r.demo);
      p.runs.forEach(r => { if (r.disposition && r.disposition.demo) delete r.disposition; });
      if (p.result && (p.result.demo || p.result.n !== p.runs.length)) delete p.result;
      delete p.approvedAt; delete p.returned;
    };
    return {
      level: () => (S.stages[key].status === 'Approved' ? 3 : S.gates[key] || list().some(p => ['Under Review', 'Approved'].includes(p.status)) ? 2 : hasDemo(pfx) ? 1 : 0),
      fill: () => { reserve(pfx, data.records); add(pfx, data.records.map(({ runs, note, ...p }) => ({ ...p, runs: [] })), DRAFT); prune(); },
      /* A third approved, a third part-signed, a third waiting */
      review: () => {
        const at = clock(key);
        delete S.gates[key];
        act_().forEach((p, i) => {
          strip(p);
          const req = approversFor(key);
          const n = i % 3 === 0 ? req.length : i % 3 === 1 ? req.length - 1 : 0;
          Object.assign(p, { status: n === req.length ? 'Approved' : 'Under Review', review: { required: req, by: DC.firstDO(), at: at(0.2) }, signs: req.slice(0, n).map((who, j) => ({ who, meaning: 'Approval', at: at(0.4 + j * 0.1) })) });
          if (n === req.length) p.approvedAt = at(0.7);
        });
        setStage(key, 'In Progress');
      },
      approve: () => {
        const at = clock(key);
        extraProtocols();
        act_().forEach(p => {
          const req = p.review ? p.review.required : approversFor(key);
          p.review ||= { required: req, by: DC.firstDO(), at: at(0.1) };
          req.filter(k => !p.signs.some(s => s.who === k)).forEach((who, j) => p.signs.push({ who, meaning: 'Approval', at: at(0.2 + j * 0.05) }));
          p.approvedAt ||= at(0.4);
          p.status = 'Approved';
          const src = data.records.find(r => p.demo && mem().ids[r.id] === p.id);
          const push = (r, f) => p.runs.push({ n: p.runs.length + 1, at: at(f), ...relink(r), demo: true });
          if (src && !p.runs.length) {
            src.runs.forEach((r, i) => push(r.disposition ? { ...r, disposition: { ...r.disposition, at: at(0.55 + i * 0.1) } } : r, 0.5 + i * 0.1));
          } else {
            p.runs.forEach(r => { if (pfx === 'VER' && r.outcome !== 'Pass' && !r.disposition) r.disposition = { type: 'Rerun reference', ref: `Run ${p.runs.length + 1}`, by: 'LO', at: at(0.6), demo: true }; });
            if (latest(p)?.outcome !== 'Pass') push(pfx === 'VER' ? { by: DC.firstDO(), outcome: 'Pass', product: 'Release candidate', observed: 'All acceptance criteria met.', report: 'DOC-0599', data: `run-${p.id}.csv` } : { by: DC.firstDO(), outcome: 'Pass', observed: 'All user needs in scope met.' }, 0.7);
          }
          if (resultOf(p)?.outcome !== 'Pass') p.result = { outcome: 'Pass', note: (src && src.note) || (pfx === 'VER' ? 'All acceptance criteria met.' : 'All user needs in scope met.'), by: latest(p).by, at: at(0.8), n: p.runs.length, demo: true };
        });
        /* The gate review: everyone present, action items closed, decision recorded, every approver signed */
        const c = S.cfg[key];
        const g = S.gates[key] ||= { id: `GR-${code}-${String(Object.keys(S.gates).length + 1).padStart(2, '0')}`, openedBy: S.plan.roles.pm, at: at(0.85), att: {}, actions: [], signs: [] };
        uniq([...approversFor(key), ...c.invitees, c.independent, 'DW']).filter(k => k && isP(k)).forEach(k => { g.att[k] = 'Present'; });
        g.actions.forEach(a => { if (a.status === 'Open') a.status = 'Completed'; });
        g.riskConfirmed ||= { who: S.plan.roles.risk || 'DW', at: at(0.9) };
        approversFor(key).filter(k => !g.signs.some(s => s.who === k)).forEach(who => g.signs.push({ who, meaning: 'Approval', at: at(0.95) }));
        Object.assign(g, { status: 'Approved', decision: 'Approved', closedAt: now() });
      },
      unreview: () => { delete S.gates[key]; list().forEach(p => { strip(p); if (live(p)) Object.assign(p, clone(DRAFT)); }); },
      unfill: () => { drop(pfx); prune(); },
      clear: () => { S[COLL[pfx]] = []; delete S.gates[key]; },
      own: () => list().filter(p => !p.demo).length,
      idle: 'In Progress'
    };
  };
  const verification = vvGate('verification', 'VER', 'VER', () => {
    activeInputs().filter(i => !i.noOutput && !S.ver.some(p => live(p) && p.inputs.includes(i.id))).forEach(i => S.ver.push({ id: DC.nextId('VER', S.ver), title: `Verify: ${i.stmt}`, method: 'Test', env: 'Lab A', desc: '', inputs: [i.id], outputs: outsFor(i.id).map(o => o.id), hazards: [], sampling: false, sample: '', conf: '', rationale: '', ...clone(DRAFT), runs: [], demo: true }));
  });
  const validation = vvGate('validation', 'VAL', 'VAL', () => {
    S.needs.filter(n => needCov(n) === 'Missing evidence' && !S.val.some(p => live(p) && p.needs.includes(n.id))).forEach(n => S.val.push({ id: DC.nextId('VAL', S.val), title: `Validate: ${n.stmt}`, method: 'Simulation', needs: [n.id], basis: 'Representative product', participants: '', setting: '', evidence: '', ...clone(DRAFT), runs: [], demo: true }));
  });

  /* ---------- Design Transfer: TR-001, rebuilt for each step ---------- */
  const buildTransfer = level => {
    const K = DC.transferKit;
    const T = D.transfer;
    const c = clock('transfer');
    const at = h => c(1 + h / 240); // h: hours before now on a ten-day transfer, squeezed into the gate's own time
    const full = level > 1;
    const pm = S.plan.roles.pm || 'PN';
    const entries = [];
    const note = (h, by, action, o = {}) => entries.push({ at: at(h), who: by, rev: 1, action, line: '', reason: '', from: '', to: '', ...o });
    const t = {
      id: 'TR-001', rev: 1, type: 'Full', title: T.title, desc: T.desc, site: T.site, qty: null, change: '', supersedes: '', by: pm, at: at(-240), state: 'MRC',
      outputs: S.outputs.filter(o => o.status === 'Approved').map(o => o.id), lines: [], outcome: 'Pending', hold: null, review: null, approval: null,
      revisions: [], log: [], approvedAt: null, pkg: null, demo: true
    };
    note(-240, pm, 'created the transfer record', { to: 'Full' });
    note(-236, pm, 'proceeded to MRC: checklist generated', { to: `${Object.keys(T.lines).length - 1} lines` });
    K.MRC.filter(x => T.lines[x.id]).forEach(x => {
      const [o, vr, due, status, ev, ex = {}] = T.lines[x.id];
      const l = K.mkLine(x, K.reqFor(x, 'Full'));
      const line = x.id;
      [l.owner, l.verifier] = (full && T.fill[line]) || [o, vr];
      l.due = full ? day(due || 9) : due ? day(due) : '';
      if (ex.added) { l.addedAt = at(-230); note(-230, pm, 'added the conditional line', { line }); }
      if (full || !ex.unsent) { l.sent = { by: pm, at: at(-200) }; note(-200, pm, 'sent the line to its owner: owner, verifier and due date fixed', { line, to: pname(l.owner) }); }
      const evs = (full && T.done[line]) || ev;
      l.evidence = evs.map(s => ({ ...K.evFrom(...s.split(':')), by: l.owner, at: at(-150) }));
      evs.forEach(s => note(-150, l.owner, 'linked evidence', { line, to: s.split(':')[1] }));
      l.status = full ? 'Verified' : status;
      const submitted = h => note(h, l.owner, 'submitted the line for verification', { line, from: 'In Progress', to: 'Awaiting Verification' });
      if (l.status === 'Verified') {
        l.verified = { by: l.verifier, at: at(-90) };
        submitted(-120);
        note(-90, l.verifier, 'accepted the line', { line, from: 'Awaiting Verification', to: 'Verified' });
      }
      if (l.status === 'Awaiting Verification') submitted(-30);
      if (!full && ex.ret) {
        l.returned = { by: l.verifier, at: at(-20), text: ex.ret };
        l.comments.push({ who: l.verifier, at: at(-20), text: ex.ret, kind: 'Returned' });
        submitted(-40);
        note(-20, l.verifier, 'returned the line to its owner', { line, reason: ex.ret, from: 'Awaiting Verification', to: 'In Progress' });
      }
      if (!full && ex.block) { l.block = { reason: ex.block, by: l.owner, at: at(-10) }; note(-10, l.owner, 'blocked the line', { line, reason: ex.block, from: 'In Progress', to: 'Blocked' }); }
      t.lines.push(l);
    });
    if (full) {
      const all = level > 2;
      const rv = uniq([pm, 'LO', 'SO', 'TB', 'DW']);
      const n = t.lines.length;
      const q = 'Confirm the training records cover the night shift before release.';
      t.state = 'Review';
      t.review = { at: at(-48), by: pm, reviewers: rv, marks: {}, confirms: {}, comments: [], cseq: 1, risk: [], rework: {}, actions: [], aseq: 0 };
      note(-48, pm, 'submitted for review', { to: andJoin(rv.map(pname)) });
      const seen = { LO: n, TB: 9, DW: 6 };
      rv.forEach(k => { t.review.marks[k] = Object.fromEntries(t.lines.slice(0, all ? n : seen[k] || 0).map(l => [l.id, { at: at(-40) }])); });
      t.review.confirms.LO = { at: at(-30) };
      note(-30, 'LO', 'confirmed the review');
      t.review.comments.push({ id: 'C1', line: 'L09', who: 'TB', at: at(-36), text: q, flag: true });
      note(-36, 'TB', 'flagged the line in review', { line: 'L09', reason: q });
      if (all) {
        rv.forEach(k => { t.review.confirms[k] ||= { at: at(-20) }; });
        t.review.risk.push({ who: 'DW', verdict: 'Acceptable', text: 'The process FMEA covers Line 3. No new production risks; residual risk is unchanged.', at: at(-26) });
        t.review.actions.push({ id: 'AI-1', text: 'Attach the night shift training records to L09.', owner: 'RK', src: 'c:C1', status: 'Resolved', by: pm, at: at(-18), note: 'TRN-224 records for the night shift linked.', doneBy: pm, doneAt: at(-12) });
        t.review.aseq = 1;
        note(-18, pm, 'created an action item', { to: `AI-1 · ${pname('RK')}` });
        note(-12, pm, 'resolved the action item', { to: 'AI-1', reason: 'TRN-224 records for the night shift linked.' });
        note(-10, pm, 'set the transfer outcome', { from: 'Pending', to: 'Ready' });
        const ap = uniq([...approversFor('transfer').filter(k => k !== pm), pm]);
        Object.assign(t, { outcome: 'Ready', state: 'Approved', closedStage: true, approvedAt: at(0), approval: { at: at(-6), by: pm, approvers: ap, signs: ap.map((who, i) => ({ who, meaning: 'Approval', at: at(-3 + i * 0.5), note: '' })) } });
        t.pkg = { name: K.pkgName(t), at: at(0), outputs: t.outputs.map(id => { const o = rec(id); return { id, title: o.title, identity: o.identity }; }) };
        note(-6, pm, 'sent the review for approval', { to: andJoin(ap.map(pname)) });
        ap.forEach((k, i) => note(-3 + i * 0.5, k, 'signed (Approval)'));
        note(0, pm, 'approved the transfer record: last signature');
        note(0, pm, 'froze the handover package', { to: t.pkg.name });
      }
    }
    t.log = entries.sort((a, b) => b.at.localeCompare(a.at));
    S.transfer = { seq: 1, records: [t] };
  };
  const ownTr = () => S.transfer.records.filter(t => !t.demo).length;
  const transfer = {
    level: () => { const t = S.transfer.records; const l = t[t.length - 1]; return S.stages.transfer.status === 'Approved' ? 3 : !l ? 0 : l.state === 'Approved' ? 3 : ['Review', 'Approval'].includes(l.state) ? 2 : 1; },
    fill: () => buildTransfer(1),
    review: () => buildTransfer(2),
    approve: () => { buildTransfer(3); S.pms.since ||= now(); },
    unreview: () => buildTransfer(1),
    unfill: () => { S.transfer = { seq: 0, records: [] }; },
    clear: () => { S.transfer = { seq: 0, records: [] }; },
    own: ownTr,
    /* One transfer record is open at a time, so demo data can't sit next to the user's own */
    block: () => (ownTr() ? 'Design Transfer already has a record you made. Continue it in the app, or untick Approved on Design Validation to clear it.' : ''),
    idle: 'In Progress'
  };

  /* ---------- Post-market ---------- */
  const ownPms = () => !mem().pms && (S.pms.months.length || S.pms.reviews.length ? 1 : 0);
  const pms = {
    level: () => { const r = S.pms.reviews; return r.some(x => x.status === 'Approved') ? 3 : r.some(x => x.status === 'Under Review') ? 2 : S.pms.months.length ? 1 : 0; },
    fill: () => {
      mem().pms = clone(S.pms);
      const m = Array.from({ length: 6 }, (_, i) => { const d = new Date(); d.setUTCDate(1); d.setUTCMonth(d.getUTCMonth() - 5 + i); return d8(d.toISOString()).split(' ')[1]; });
      Object.assign(S.pms, { parts: S.pms.parts || D.pms.parts, months: m, series: clone(D.pms.series), lastRefresh: now(), since: S.pms.since || now() });
    },
    review: () => { S.pms.reviews = [{ id: `PMR-${new Date().getUTCFullYear()}-01`, due: day(30), status: 'Under Review', outcome: null, signs: [], demo: true }]; },
    approve: () => { const r = S.pms.reviews.find(x => x.status === 'Under Review'); Object.assign(r, { status: 'Approved', outcome: 'No change required', signs: [{ who: 'LO', meaning: 'Approval', at: now() }] }); },
    unreview: () => { S.pms.reviews = []; },
    unfill: () => { if (mem().pms) S.pms = mem().pms; mem().pms = null; },
    clear: () => { S.pms = clone(UI.seed.pms); mem().pms = null; },
    own: ownPms,
    block: () => (ownPms() ? 'Post-market already has data you added in the app. Untick Approved on Design Transfer to clear it.' : ''),
    idle: 'In Progress'
  };

  /* ---------- Gates in order, with the page each step opens ---------- */
  const GATES = [
    ['planning', planning, ['plan', 'plan', 'plan', 'plan'], 'cal'],
    ['inputs', inputs, ['inputs', 'inputs', 'inputs-review', 'inputs-approval'], 'inp'],
    ['outputs', outputs, ['outputs', 'outputs', 'outputs-review', 'outputs-approval'], 'box'],
    ['verification', verification, ['vv/ver', 'vv/ver', 'vv/ver', 'gate/verification'], 'ver'],
    ['validation', validation, ['vv/val', 'vv/val', 'vv/val', 'gate/validation'], 'val'],
    ['transfer', transfer, ['transfer', 'tr/TR-001/mrc', 'tr/TR-001/review', 'tr/TR-001/approval'], 'truck'],
    ['pms', pms, ['pms', 'pms', 'pmr', 'pms'], 'pulse']
  ].map(([key, g, routes, icon]) => ({ key, ...g, routes, icon, name: key === 'pms' ? 'Post-market' : DC.STAGE[key].name }));
  const STEPS = ['Records', 'In review', 'Approved'];

  const lockOf = i => {
    if (S.waivers[GATES[i].key]) return 'Waived in the plan';
    const pv = GATES[i - 1];
    return pv && !stageOk(pv.key) ? `Approve ${pv.name} first` : '';
  };
  const used = g => g.level() > 0 || g.own() > 0;

  /* Move a gate to a step: 0 empty, 1 records, 2 in review, 3 approved */
  const moveTo = (i, to) => {
    const g = GATES[i];
    let at = g.level();
    if (to > at) {
      if (g.key !== 'pms') openStage(g.key);
      if (at < 1) g.fill();
      if (at < 2 && to > 1) g.review();
      if (to === 3) { g.approve(); if (g.key !== 'pms') approveGate(g.key); }
    } else {
      if (at === 3) {
        GATES.slice(i + 1).reverse().forEach(x => { x.clear(); setStage(x.key, 'Planned'); milestone(x.key, 'Planned'); });
        milestone(g.key, 'Planned');
        if (g.key !== 'pms') setStage(g.key, g.idle);
        if (to === 2) g.review();
        at = 2;
      }
      if (to < 2) { g.unreview(); if (g.key !== 'pms') setStage(g.key, g.idle); }
      if (to < 1) g.unfill();
    }
    if (g.key === 'planning' && to < 3) setStage('planning', to === 2 ? 'Under Review' : 'In Progress');
    log(to ? `set demo data to ${STEPS[to - 1]}` : 'removed demo data', g.name);
    /* Show the result: open the page for this step, with no filters or drawer left over */
    V.f = {}; V.drawer = null; V.modal = null;
    location.hash = g.routes[to];
  };

  act('demo.step', (d, el) => {
    const i = GATES.findIndex(g => g.key === d.g);
    const g = GATES[i];
    const n = +d.n;
    const to = el.checked ? n : n - 1;
    const why = lockOf(i) || (g.block ? g.block() : '');
    if (why) { toast(why, { kind: 'deny' }); return; }
    if (to > g.level()) {
      const list = { inputs: S.inputs, outputs: S.outputs, verification: S.ver, validation: S.val }[g.key] || [];
      const inc = to > 1 ? list.filter(r => !r.demo && live(r) && missing(r).length) : [];
      if (inc.length) { toast(`Complete your own records first: ${inc.map(r => r.id).join(', ')}`, { sub: 'They are missing required content', kind: 'deny' }); return; }
      moveTo(i, to);
      return;
    }
    const later = g.level() === 3 ? GATES.slice(i + 1).filter(used) : [];
    if (!later.length) { moveTo(i, to); return; }
    const own = later.reduce((a, x) => a + x.own(), 0);
    confirmBox({
      title: `Take back the ${g.name} approval?`,
      body: `Later gates depend on it, so ${esc(andJoin(later.map(x => x.name)))} will be cleared and go back to Planned.${own ? ` <b>This includes ${own} record${own > 1 ? 's' : ''} you added yourself.</b>` : ''}`,
      ok: 'Clear later gates', icon: 'undo', onOk: () => moveTo(i, to)
    });
  });
  act('demo.panel', () => { V.demo = !V.demo; });

  /* ---------- Panel ---------- */
  const row = (g, i) => {
    const lv = g.level();
    const lock = lockOf(i);
    return `<div class="dp-row ${lock ? 'locked' : ''}" role="group" aria-label="${esc(g.name)}">
      <a class="dp-name" href="#${g.routes[lv]}">${ic(lock ? 'lock' : g.icon)}<span><b>${esc(g.name)}</b>${lock ? `<small>${esc(lock)}</small>` : ''}</span></a>
      ${STEPS.map((s, n) => `<label class="dp-box"><input type="checkbox" id="dp-${g.key}-${n + 1}" data-change="demo.step" data-g="${g.key}" data-n="${n + 1}" aria-label="${esc(g.name)}: ${s}" ${lv > n ? 'checked' : ''} ${lock ? 'disabled' : ''}></label>`).join('')}</div>`;
  };
  panelView(() => (V.demo
    ? `<section class="demo-panel" aria-label="Demo data">
        <div class="dp-head"><div><b>Demo data</b><small>Tick a step to fill it, untick to go back</small></div><button type="button" class="btn sm ghost" data-act="demo.panel" title="Close" aria-label="Close demo data">${ic('x')}</button></div>
        <div class="dp-row dp-cols" aria-hidden="true"><span>Gate</span>${STEPS.map(s => `<span>${s}</span>`).join('')}</div>
        ${GATES.map(row).join('')}
      </section>`
    : `<button type="button" class="demo-btn" data-act="demo.panel">${ic('data')}Demo data</button>`));
})();
