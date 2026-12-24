/* ==========================================================
   Stage 6 — Design Transfer
   Built to the Design Transfer gate workflow spec (23-Dec-2026),
   adapted to this prototype. There is no server here, so the
   spec's loading, error and concurrency states don't apply.

   A list of transfer records sits in front of four views inside
   each record, plus the MRC audit trail:
     Transfer record → Readiness checklist (MRC) → Review → Approval
   A record moves Open → MRC in progress → Under review → Under
   approval → Approved. The only loop is rework: the review reopens
   lines into a new revision. Hold is an outcome, not a state.
   Requirement refs: URS-DC-TRF-001 to 007, REV-001 to 005, LNK-007,
   CHG-001 to 004, PHM-002/004.

   Sites, documents, equipment, suppliers, training and CAPAs below
   are fictional placeholders until those modules exist.
   ========================================================== */
(() => {
  'use strict';
  const {
    S, V, UI, PROJECT, STAGES, ic, esc, uniq, pname, prole, isP, andJoin, now, today, d8, dt, clone, save, log, rec, filt,
    isDO, designOwners, need, stageDef, stageOk, approversFor, approveStage,
    av, who, st, idc, ids, tag, banner, head, card, ro, kv, checks, meter, empty, btn, go, actAs, searchBox,
    E, fld, inp, txa, sel, radios, picks, sbtn, view, act, form, modalView, alias, open, close, modal, foot,
    prompt, confirmBox, toast, taskSource, download, csv, render
  } = DC;

  /* Temporary (spec): records can start before V&V is approved.
     Set to true to restore the V&V block; keep the V&V required dialog. */
  const REQUIRE_VV_FOR_NEW_RECORD = false;

  /* ---------- Transfer types (fixed in v1.0): scope · authorizes · after approval ---------- */
  const TYPE_DEF = {
    Full: ['Every eligible output, fixed', 'Routine commercial production', 'Transfer stage closes; project becomes Transferred'],
    Partial: ['A declared subset not yet transferred', 'Production of in-scope outputs only', 'Project stays Active until all outputs are covered'],
    'Pilot run': ['Outputs the PM picks, plus planned quantity', 'The pilot build only; not for distribution', 'Project stays Active; Transfer stage stays open'],
    Retransfer: ['Outputs named in the approved change', 'Production of the changed scope', 'Project stays Transferred; supersedes the prior package']
  };
  const TYPES = Object.keys(TYPE_DEF);

  /* ---------- MRC template (tenant-configurable per type in the product) ----------
     req: M mandatory, C conditional. pilot: the requirement on a Pilot run when it differs.
     mod: module records accepted as evidence besides documents. pv: process validation step.
     locked: can't be marked Not Applicable. auto: when a conditional line becomes mandatory. */
  const MRC = [
    { id: 'L01', cat: 'Equipment', item: 'Production equipment installed and released for use', req: 'M', mod: 'equipment' },
    { id: 'L02', cat: 'Equipment', item: 'Test and measurement equipment calibrated', req: 'M', mod: 'equipment' },
    { id: 'L03', cat: 'Process validation', item: 'Installation qualification (IQ) report approved', req: 'M', pv: 'IQ' },
    { id: 'L04', cat: 'Process validation', item: 'Operational qualification (OQ) report approved', req: 'M', pv: 'OQ' },
    { id: 'L05', cat: 'Process validation', item: 'Performance qualification (PQ) report approved', req: 'M', pv: 'PQ', pilot: 'C', when: 'A Pilot run that already has PQ evidence' },
    { id: 'L06', cat: 'Documentation', item: 'Manufacturing procedures and work instructions released', req: 'M' },
    { id: 'L07', cat: 'Documentation', item: 'Production specification package complete', req: 'M', locked: true },
    { id: 'L08', cat: 'Materials', item: 'Bill of materials released and parts available', req: 'M', mod: 'supplier' },
    { id: 'L09', cat: 'Training', item: 'Operators trained on the current procedures', req: 'M', mod: 'training' },
    { id: 'L10', cat: 'Quality', item: 'Incoming, in-process and final inspection plans released', req: 'M' },
    { id: 'L11', cat: 'Labeling', item: 'Labels and IFU released for production', req: 'M', pilot: 'C', when: 'Pilot units are labeled' },
    { id: 'L12', cat: 'Supplier', item: 'External manufacturing site qualified and quality agreement signed', req: 'C', mod: 'supplier', when: 'The receiving site is external, such as a contract manufacturer', auto: 'Mandatory when the receiving site is external' },
    { id: 'L13', cat: 'Risk', item: 'Risk management file updated for production', req: 'M' },
    { id: 'L14', cat: 'Risk', item: 'Process FMEA approved', req: 'M' },
    { id: 'L15', cat: 'Quality', item: 'Nonconformance and CAPA routes set up for the line', req: 'M' },
    { id: 'L16', cat: 'Packaging', item: 'Packaging and sterilization processes validated', req: 'C', when: 'The device is sterile, or its packaging changed' },
    { id: 'L17', cat: 'Software', item: 'Production firmware load and version check verified', req: 'C', when: 'The device contains software' },
    { id: 'L18', cat: 'Regulatory', item: 'Registrations and submissions cover the transferred design', req: 'C', when: 'A Retransfer with regulatory impact, or a new market', auto: 'Mandatory on a Retransfer whose change has regulatory impact' },
    { id: 'L19', cat: 'Documentation', item: 'Service and installation documentation released', req: 'C', when: 'The device is installed or serviced in the field' },
    { id: 'L20', cat: 'Labeling', item: 'UDI assigned and registered', req: 'M', pilot: 'C', when: 'Pilot units carry a UDI' },
    { id: 'L21', cat: 'Process validation', item: 'Pilot run results reviewed and accepted', req: 'C', when: 'A Pilot run was approved earlier on this project', auto: 'Mandatory once a Pilot run is approved on the project' }
  ];
  const TPL = Object.fromEntries(MRC.map(x => [x.id, x]));
  const CATS = uniq(MRC.map(x => x.cat));

  /* ---------- Placeholder catalogs (fictional) ---------- */
  const SITES = [['Site A · Line 3', false], ['Site A · Production line FL-02', false], ['CM-East · contract manufacturer', true]];
  /* Document Control: [id, title, revision, status]. Only released documents can be linked. */
  const DOCS = [
    ['DOC-0221', 'SOP-221 Pump assembly', 'D', 'Released'],
    ['DOC-0224', 'SOP-224 Final test', 'B', 'Released'],
    ['DOC-0228', 'WI-12 Packaging work instruction', 'C', 'Obsolete'],
    ['DOC-0230', 'SOP-230 Packaging', 'B', 'Released'],
    ['DOC-0301', 'Risk management file', 'C', 'Released'],
    ['DOC-0470', 'Front panel label and IFU', 'B', 'Released'],
    ['DOC-0530', 'IQ report · Line 3 assembly cell', 'B', 'Released'],
    ['DOC-0531', 'OQ report · Line 3 assembly cell', 'A', 'Released'],
    ['DOC-0532', 'PQ report · Line 3, three lots', 'A', 'Released'],
    ['DOC-0533', 'Calibration record · flow bench FC-3', 'C', 'Released'],
    ['DOC-0545', 'Process FMEA · Line 3', 'A', 'Released'],
    ['DOC-0550', 'Inspection plans · incoming, in-process and final', 'B', 'Released'],
    ['DOC-0560', 'Nonconformance and CAPA routing · Line 3', 'A', 'Released'],
    ['DOC-0565', 'UDI assignment and registration record', 'A', 'Released'],
    ['DOC-0570', 'Production specification package index', 'A', 'Released'],
    ['DOC-0575', 'Firmware load and checksum procedure', 'A', 'Released'],
    ['DOC-0580', 'Service and installation manual', 'A', 'Released'],
    ['DOC-0585', 'Packaging and sterilization validation summary', 'A', 'Released'],
    ['DOC-0590', 'Registration status by market', 'A', 'Released'],
    ['DOC-0595', 'Pilot run report', 'A', 'Released']
  ];
  /* Module records: [module label, the only linkable status, records [id, title, status]] */
  const MODS = {
    equipment: ['Equipment', 'Current', [['EQ-0112', 'Flow calibration bench FC-3', 'Current'], ['EQ-0118', 'Final test station FT-1', 'Current'], ['EQ-0121', 'Line 3 assembly fixture AF-2', 'Current'], ['EQ-0090', 'Occlusion fixture OT-1', 'Retired']]],
    supplier: ['Supplier', 'Approved', [['SUP-031', 'Main board PCBA supplier', 'Approved'], ['SUP-044', 'PC/PBT resin supplier', 'Approved'], ['SUP-052', 'CM-East contract manufacturer', 'Approved'], ['SUP-060', 'Cable harness supplier', 'Pending']]],
    training: ['Training', 'Current', [['TRN-221', 'SOP-221 Pump assembly · rev D', 'Current'], ['TRN-224', 'SOP-224 Final test · rev B', 'Current'], ['TRN-230', 'SOP-230 Packaging · rev A', 'Superseded']]]
  };
  const KIND = { doc: 'Document Control', equipment: 'Equipment', supplier: 'Supplier', training: 'Training' };
  const CAPAS = [['CAPA-0042', 'Decimal rate misread in the usability study', 'Open'], ['CAPA-0047', 'Pairing token replay', 'Closed'], ['CAPA-0051', 'Final test station calibration drift', 'Closed']];
  /* Active design transfer signature meanings */
  const MEANINGS = ['Approval', 'Responsibility', 'Review'];
  const VERDICTS = [['Acceptable', 'Acceptable', 'No new or changed production risk'], ['Acceptable with conditions', 'Acceptable with conditions', 'Needs an action item'], ['Not acceptable', 'Not acceptable', 'Needs an action item']];
  const LSTATUS = ['Open', 'In Progress', 'Awaiting Verification', 'Verified', 'Blocked'];

  const docOf = ref => DOCS.find(d => d[0] === ref) || null;
  const modOf = (kind, ref) => (MODS[kind] ? MODS[kind][2].find(r => r[0] === ref) : null) || null;
  const linkable = (kind, r) => r[2] === MODS[kind][1];
  const evFrom = (kind, ref) => {
    if (kind === 'doc') { const d = docOf(ref); return { kind, ref, title: d ? d[1] : '', rev: d ? d[2] : '' }; }
    const r = modOf(kind, ref);
    return { kind, ref, title: r ? r[1] : '', rev: '' };
  };
  const obsolete = e => e.kind === 'doc' && !!docOf(e.ref) && docOf(e.ref)[3] !== 'Released';
  const capaOf = id => CAPAS.find(c => c[0] === id) || null;

  /* ---------- State ---------- */
  /* Older saved data held a single transfer object: start the new shape empty */
  const TS = () => { if (!S.transfer || !Array.isArray(S.transfer.records)) S.transfer = { seq: 0, records: [] }; return S.transfer; };
  const recs = () => TS().records;
  const R = id => recs().find(t => t.id === id) || null;
  const LN = (t, id) => (t ? t.lines.find(l => l.id === id) || null : null);
  const openRec = () => recs().find(t => t.state !== 'Approved') || null;
  const current = () => openRec() || recs()[recs().length - 1] || null;
  const done = () => recs().filter(t => t.state === 'Approved');

  /* ---------- Project roles (from the plan) ---------- */
  const roles = () => (S.plan && S.plan.roles) || {};
  const rk = k => (isP(roles()[k]) ? roles()[k] : null);
  const pmK = () => rk('pm') || 'PN';
  const isPM = (k = V.me) => k === pmK();
  const custom = () => (S.plan && S.plan.customRoles) || [];
  const indep = () => (S.cfg.transfer && isP(S.cfg.transfer.independent) ? S.cfg.transfer.independent : null);
  const regTeam = () => uniq([rk('reg'), ...custom().filter(c => /regulat/i.test(c.name || '')).map(c => c.who)].filter(k => k && isP(k)));
  const riskTeam = () => uniq([rk('risk'), ...custom().filter(c => /risk/i.test(c.name || '')).map(c => c.who)].filter(k => k && isP(k)));
  const team = () => uniq([pmK(), rk('quality'), rk('reg'), rk('risk'), ...designOwners(), ...custom().map(c => c.who),
    ...((S.plan && S.plan.responsibilities) || []).map(r => r.who), ...approversFor('transfer'), indep()].filter(k => k && isP(k)));
  const onPlan = (k = V.me) => team().includes(k);
  const respOf = k => uniq([isPM(k) ? 'Project Manager' : '', rk('quality') === k ? 'Quality Representative' : '', rk('reg') === k ? 'Regulatory Lead' : '',
    rk('risk') === k ? 'Risk Manager' : '', ...custom().filter(c => c.who === k).map(c => c.name), isDO(k) && !isPM(k) ? 'Design Owner' : '',
    indep() === k ? 'Independent reviewer' : ''].filter(Boolean));
  /* Approvers: the transfer approvers from the plan, project manager last. Someone holding several roles signs once. */
  const apprList = () => { const pm = pmK(); return uniq([...approversFor('transfer').filter(k => k !== pm), pm]); };

  /* ---------- Outputs and project state ---------- */
  const eligible = () => S.outputs.filter(o => o.status === 'Approved');
  const prodScope = t => t.type === 'Full' || t.type === 'Partial';
  const coveredIn = (oid, except) => done().find(t => t !== except && prodScope(t) && t.outputs.includes(oid)) || null;
  const coverage = () => { const el = eligible(); return { done: el.filter(o => coveredIn(o.id)).length, total: el.length }; };
  /* Transferred: an approved Full, or the Partial that completed coverage, closed the stage */
  const transferred = () => done().some(t => t.closedStage);
  const newTypes = () => (transferred() ? ['Retransfer'] : recs().some(t => t.type === 'Partial' && t.state !== 'Approved') ? ['Partial'] : ['Full', 'Partial', 'Pilot run']);
  const pkgName = t => `PSP-${t.id}-R${t.rev}`;

  /* ---------- Review and approval helpers ---------- */
  const reviewers = t => (t.review ? t.review.reviewers : []);
  const confirmedK = (t, k) => !!(t.review && t.review.confirms[k]);
  const allConfirmed = t => !!t.review && reviewers(t).every(k => confirmedK(t, k));
  const markedBy = (t, k, l) => !!(t.review && (t.review.marks[k] || {})[l.id]);
  const myLeft = (t, k) => t.lines.filter(l => !markedBy(t, k, l)).length;
  const riskRev = (t, k = V.me) => reviewers(t).includes(k) && riskTeam().includes(k);
  const chairNow = t => t.state === 'Review' && isPM() && allConfirmed(t);
  const hasAI = (t, src) => !!t.review && t.review.actions.some(a => a.src === src);
  const signOf = (t, k) => (t.approval ? t.approval.signs.find(s => s.who === k) : null) || null;
  const stateLabel = t => ({ Open: 'Open', MRC: t.rev > 1 ? 'Rework' : 'MRC in progress', Review: allConfirmed(t) ? 'Review completed' : 'Under review', Approval: 'Under approval', Approved: 'Approved' }[t.state] || t.state);

  /* ---------- Lines ---------- */
  const reqFor = (x, type) => (type === 'Pilot run' && x.pilot) || x.req;
  const external = site => SITES.some(([n, ext]) => ext && n === site) || /contract|external|\bcmo?\b/i.test(site || '');
  const regImpact = t => { const c = rec(t.change); return !!(c && c.reg && ['US', 'EU', 'UK'].some(m => c.reg[m] && !/^(no|not)\b/i.test(c.reg[m]))); };
  /* Conditional lines that become mandatory on their own. Evaluated here: the server does not yet. */
  const autoWhy = (t, id) => (id === 'L12' && external(t.site) ? 'Mandatory: the receiving site is external.'
    : id === 'L18' && t.type === 'Retransfer' && regImpact(t) ? 'Mandatory: the linked change has regulatory impact.'
      : id === 'L21' && done().some(x => x.type === 'Pilot run' && x.id !== t.id) ? 'Mandatory: a Pilot run was approved earlier on this project.' : '');
  const mkLine = (x, req, auto = '') => ({
    id: x.id, cat: x.cat, item: x.item, req: auto ? 'M' : req, auto, when: x.when || '', mod: x.mod || '', pv: x.pv || '', locked: !!(x.locked || auto), ps: false,
    owner: '', verifier: '', due: '', sent: null, status: 'Open', evidence: [], na: null, block: null, returned: null, verified: null,
    comments: [], rework: [], reworked: false, addedAt: null
  });
  const applic = l => (l.na ? 'N/A' : l.req === 'M' || l.evidence.length ? 'Applies' : 'Undecided');
  /* Why the owner can't submit the line for verification yet ('' = ready) */
  const gapOf = l => (!l.owner ? 'Assign an owner first.'
    : !l.verifier ? 'The project manager has to pick a verifier.'
      : l.verifier === l.owner ? 'The verifier is also the owner. Pick another verifier first.'
        : l.block ? 'Unblock the line first.'
          : l.evidence.some(obsolete) ? 'Relink the obsolete evidence first.'
            : !l.na && !l.evidence.length ? (l.req === 'C' ? 'Link the readiness evidence, or mark the conditional line Not Applicable.' : 'Link the readiness evidence first.') : '');
  const sendWhy = l => (!l.owner ? 'Assign an owner first.' : !l.verifier ? 'Assign a verifier first.' : l.verifier === l.owner ? 'The verifier is also the owner.'
    : !l.due ? 'Set a due date first.' : l.na ? 'N/A lines are never sent.' : '');
  const ownerWhy = k => (k === indep() ? 'Independent reviewers never own or verify a line (REV-003).' : '');
  const verifierWhy = (l, k) => (k === indep() ? 'Independent reviewers never own or verify a line (REV-003).'
    : k === l.owner ? 'The verifier is never the owner.'
      : l.cat === 'Risk' && !riskTeam().includes(k) ? 'Risk lines are verified by the Risk team only.'
        : l.cat === 'Regulatory' && !regTeam().includes(k) ? 'Regulatory lines are verified by a core member with a regulatory responsibility.' : '');
  /* What the viewer may do on a line */
  const acc = (t, l) => {
    const mrc = t.state === 'MRC';
    const plan = mrc && !l.sent;
    return {
      assign: plan && isDO(V.me),
      due: plan && isPM(),
      send: plan && isPM(),
      drop: plan && isPM() && (l.ps || (l.req === 'C' && !l.auto)),
      work: mrc && !!l.sent && V.me === l.owner && ['Open', 'In Progress', 'Blocked'].includes(l.status),
      verify: mrc && l.status === 'Awaiting Verification' && V.me === l.verifier,
      comment: t.state !== 'Approved' && (isPM() || isDO(V.me) || V.me === l.owner || V.me === l.verifier)
    };
  };

  /* MRC audit trail: every change on the record and its lines (also written to the project audit log) */
  const tlog = (t, action, o = {}) => {
    (t.log ||= []).unshift({ at: now(), who: o.who || V.me, rev: t.rev, action, line: o.line || '', reason: o.reason || '', from: o.from == null ? '' : String(o.from), to: o.to == null ? '' : String(o.to) });
    log(action, o.line ? `${t.id} · ${o.line}` : t.id, o.reason || (o.to ? `${o.from || '—'} → ${o.to}` : ''));
  };
  const goTo = route => { save(); location.hash = route; return 'skip'; };
  const back = (t, l) => { V.modal = { kind: 'tr.line', id: t.id, line: l.id }; V.err = null; };

  /* ---------- Outcome: Ready is guarded and resets itself when a blocker appears ---------- */
  const readyChecks = t => {
    const ls = t.lines;
    const ver = ls.filter(l => l.status === 'Verified').length;
    const blk = ls.filter(l => l.block).length;
    const rw = t.review ? Object.keys(t.review.rework).length : 0;
    const rv = reviewers(t);
    const c = rv.filter(k => confirmedK(t, k)).length;
    return [
      [ls.length && ver === ls.length ? 'ok' : 'bad', 'Every MRC line is verified', ls.length ? `${ver} of ${ls.length} verified` : 'No checklist yet'],
      [blk || rw ? 'bad' : 'ok', 'No blockers', blk ? `${blk} line${blk > 1 ? 's' : ''} blocked` : rw ? `${rw} line${rw > 1 ? 's' : ''} selected for rework` : 'No blocked line and none selected for rework'],
      [t.review && c === rv.length ? 'ok' : 'bad', 'Every reviewer has confirmed', t.review ? `${c} of ${rv.length} confirmed` : 'The record is not in review yet']
    ];
  };
  const syncOutcome = t => {
    if (t.outcome !== 'Ready' || t.state === 'Approved' || !readyChecks(t).some(c => c[0] === 'bad')) return false;
    t.outcome = 'Pending';
    tlog(t, 'reset the outcome to Pending: a blocker appeared', { from: 'Ready', to: 'Pending' });
    return true;
  };

  /* ---------- Send for approval: open checks ---------- */
  const needsAction = t => [...t.review.comments.filter(c => c.flag).map(c => `c:${c.id}`), ...t.review.risk.filter(a => a.verdict !== 'Acceptable').map(a => `r:${a.who}`)];
  const sendChecks = t => {
    const rv = reviewers(t);
    const c = rv.filter(k => confirmedK(t, k)).length;
    const miss = needsAction(t).filter(src => !hasAI(t, src));
    const openAI = t.review.actions.filter(a => a.status === 'Open');
    const ap = apprList();
    return [
      [c === rv.length ? 'ok' : 'bad', 'Every reviewer has confirmed', `${c} of ${rv.length} confirmed`],
      [t.outcome === 'Ready' ? 'ok' : 'bad', 'Transfer outcome is Ready', `Current outcome: ${t.outcome}`],
      [miss.length ? 'bad' : 'ok', 'Every flag and every risk assessment needing action has an action item', miss.length ? `${miss.length} without an action item` : 'All covered'],
      [openAI.length ? 'bad' : 'ok', 'No open action item', openAI.length ? `Open: ${openAI.map(a => a.id).join(', ')}` : 'None open'],
      [ap.length ? 'ok' : 'bad', 'The review has approvers', ap.length ? andJoin(ap.map(pname)) : 'Set the transfer approvers in Design Planning']
    ];
  };

  /* ---------- Tab locks and landing view ---------- */
  const TABS = [['record', 'Transfer record'], ['mrc', 'Readiness checklist'], ['review', 'Review'], ['approval', 'Approval']];
  const lockOf = (t, v) => {
    const s = t.state;
    if (s === 'Approved') return '';
    const frozen = s === 'Review' ? (allConfirmed(t) ? 'The review is completed.' : 'The record is under review.') : s === 'Approval' ? 'The record is under approval.' : '';
    if (v === 'record') return frozen;
    if (v === 'mrc') return s === 'Open' ? 'Click Proceed to MRC on the transfer record first.' : frozen;
    if (v === 'review') return s === 'Open' || (s === 'MRC' && t.rev === 1) ? 'Submit the record for review first.' : s === 'MRC' ? 'Rework the reopened lines, then submit the record for review again.' : '';
    if (v === 'approval') return s === 'Approval' ? '' : 'Send the review for approval first.';
    return '';
  };
  const landing = t => {
    const m = (V.trMem ||= {})[t.id];
    const recent = m && Date.now() - m.at < 5 * 60 * 1000 && !lockOf(t, m.view) ? m.view : '';
    if (t.state === 'Open') return 'record';
    if (t.state === 'MRC') return t.rev > 1 ? 'mrc' : recent || 'mrc';
    if (t.state === 'Review') return 'review';
    if (t.state === 'Approval') { const seen = (V.trSeen ||= {})[t.id]; V.trSeen[t.id] = true; return seen ? recent || 'approval' : 'approval'; }
    return recent || 'record';
  };

  /* ---------- Stage definition (dashboard, gates) ---------- */
  stageDef('transfer', {
    ownSignoff: 'transfer',
    checks: () => {
      const c = coverage();
      return [
        [stageOk('validation') ? 'ok' : 'bad', 'Design Validation approved', stageOk('validation') ? '' : 'Records can start before it (temporary setting)'],
        [transferred() ? 'ok' : 'bad', 'A Full transfer, or Partials covering every output, approved', `${c.done} of ${c.total} outputs transferred`]
      ];
    },
    progress: () => {
      const c = coverage();
      const t = openRec();
      return { done: c.done, total: c.total, label: transferred() ? `Transferred ${d8(S.stages.transfer.at)}` : t ? `${t.id} · ${stateLabel(t)}` : `${c.done} of ${c.total} outputs transferred` };
    }
  });

  /* ---------- Waiting on you ---------- */
  taskSource(k => {
    const t = openRec();
    if (!t || !onPlan(k)) return [];
    const out = [];
    const r = (v, l) => `tr/${t.id}/${v}${l ? `/${l}` : ''}`;
    const pm = isPM(k);
    if (t.state === 'Open' && pm) out.push({ text: `Pick the scope and proceed to MRC on ${t.id}`, sub: t.title || 'Untitled transfer', go: r('record') });
    if (t.state === 'MRC') {
      const plan = t.lines.filter(l => !l.sent);
      const noOV = plan.filter(l => !l.owner || !l.verifier).length;
      if (isDO(k) && noOV) out.push({ text: `Assign owners and verifiers on ${noOV} MRC line${noOV > 1 ? 's' : ''}`, sub: t.id, go: r('mrc') });
      if (pm) {
        const nd = plan.filter(l => !l.due).length;
        const ns = plan.filter(l => !sendWhy(l)).length;
        if (nd) out.push({ text: `Set due dates on ${nd} MRC line${nd > 1 ? 's' : ''}`, sub: t.id, go: r('mrc') });
        if (ns) out.push({ text: `Send ${ns} MRC line${ns > 1 ? 's' : ''} to their owners`, sub: t.id, go: r('mrc') });
        if (t.lines.length && t.lines.every(l => l.status === 'Verified')) out.push({ text: `Submit ${t.id} for review`, sub: 'Every line is verified', go: r('mrc') });
      }
      t.lines.filter(l => l.sent && l.owner === k && ['Open', 'In Progress', 'Blocked'].includes(l.status))
        .forEach(l => out.push({ text: `${l.returned ? 'Rework returned' : 'Work'} MRC line ${l.id}`, sub: l.item, go: r('mrc', l.id) }));
      t.lines.filter(l => l.status === 'Awaiting Verification' && l.verifier === k)
        .forEach(l => out.push({ text: `Verify MRC line ${l.id}`, sub: l.item, go: r('mrc', l.id) }));
    }
    if (t.state === 'Review') {
      if (reviewers(t).includes(k) && !confirmedK(t, k)) out.push({ text: `Review ${t.id} and confirm`, sub: `${myLeft(t, k)} of ${t.lines.length} lines left`, go: r('review') });
      if (pm && allConfirmed(t)) out.push({ text: Object.keys(t.review.rework).length ? `Reopen the lines selected for rework on ${t.id}` : `Send ${t.id} for approval`, sub: 'Every reviewer has confirmed', go: r('review') });
    }
    if (t.state === 'Approval' && t.approval.approvers.includes(k) && !signOf(t, k)
      && (!pm || t.approval.approvers.every(x => x === k || signOf(t, x)))) out.push({ text: `Sign ${t.id}`, sub: pm ? 'You sign last' : t.title, go: r('approval') });
    return out;
  });

  /* ======================================================
     Shared pieces
     ====================================================== */
  const ring = (n, total) => {
    const c = 2 * Math.PI * 18;
    return `<svg class="ring" viewBox="0 0 44 44" role="img" aria-label="${n} of ${total} lines verified"><circle cx="22" cy="22" r="18" class="bg"/><circle cx="22" cy="22" r="18" class="fg" stroke-dasharray="${(total ? n / total : 0) * c} ${c}" transform="rotate(-90 22 22)"/><text x="22" y="25.5" text-anchor="middle">${n}/${total}</text></svg>`;
  };
  const evChip = e => `<span class="id ${e.kind === 'doc' ? 'doc' : ''} ${obsolete(e) ? 'obs' : ''}" title="${esc(e.title)}${e.rev ? ` · rev ${esc(e.rev)}` : ''} · ${esc(KIND[e.kind])}${obsolete(e) ? ' · obsolete' : ''}">${esc(e.ref)}${e.rev ? ` rev ${esc(e.rev)}` : ''}</span>`;
  const siteList = () => `<datalist id="tr-sites">${SITES.map(([n]) => `<option value="${esc(n)}"></option>`).join('')}</datalist>`;
  const reqTag = l => (l.ps ? tag('Project-specific', 'blue')
    : l.req === 'M' ? `<span class="tag req" title="Mandatory${l.auto ? `: ${esc(l.auto)}` : ''}">M</span>` : `<span class="tag type" title="Conditional · applies when: ${esc(l.when)}">C</span>`);
  const lineTags = (t, l) => [
    reqTag(l),
    l.na ? tag('N/A', 'amber') : '',
    l.locked ? `<span class="tag lockd" title="${esc(l.auto || 'This line cannot be marked Not Applicable.')}">${ic('lock')}Locked</span>` : '',
    l.returned ? tag('Returned', 'red', 'undo') : '',
    t.review && t.review.rework[l.id] ? tag('Selected for rework', 'amber', 'undo') : '',
    l.reworked ? tag('Reworked', 'amber') : '',
    l.addedAt && Date.now() - new Date(l.addedAt) < 60000 ? tag('Added now', 'ok') : ''
  ].join('');
  const priorCard = () => card('Prior stage approvals', `<div class="stackv" style="gap:8px">${STAGES.filter(s => !['transfer', 'pms'].includes(s.key)).map(s => {
    const ok = stageOk(s.key);
    const w = S.waivers[s.key];
    const g = S.gates[s.key];
    const tip = w ? `Waived: ${w.just || ''}` : ok ? `Approved ${d8(S.stages[s.key].at)}${g && g.closedAt ? ` · gate closed ${d8(g.closedAt)}` : ''}` : 'Not yet approved';
    return `<a class="prior ${ok ? '' : 'pending'}" href="#${s.route}" title="${esc(tip)}">${ic(ok ? 'lock' : 'clock')}<b>${s.short}</b><span class="sp"></span>${w ? st('Waived', 1) : ok ? `<span class="small muted">${d8(S.stages[s.key].at)}</span>` : st(S.stages[s.key].status, 1)}</a>`;
  }).join('')}</div>`, tag('Read-only', 'lockd', 'lock'), 'From the Approval Engine.');

  /* Only the project manager creates records, one at a time; a Pilot run in progress blocks new ones */
  const createGate = () => {
    if (!isPM()) return need(false, `Only the project manager (${pname(pmK())}) creates transfer records.`, pmK());
    const pilot = recs().find(t => t.type === 'Pilot run' && t.state !== 'Approved');
    if (pilot) return need(false, `Pilot run ${pilot.id} is in progress. Approve it before starting another transfer record.`);
    const o = openRec();
    if (o) return need(false, `Only one transfer record can be open at a time. ${o.id} is ${stateLabel(o).toLowerCase()}.`);
    return null;
  };

  /* ======================================================
     Screen 1 · Transfer records list
     ====================================================== */
  const trCard = t => {
    const v = t.lines.filter(l => l.status === 'Verified').length;
    return `<div class="trcard" data-act="tr.open" data-id="${t.id}" role="link" tabindex="0" aria-label="Open ${t.id}">
      <div class="trc-main">
        <div class="row" style="gap:8px"><b class="mono">${t.id}</b>${tag(esc(t.type), 'type')}${st(stateLabel(t), 1)}${t.rev > 1 ? tag(`rev ${t.rev}`) : ''}${t.supersededBy ? tag(`Superseded by ${t.supersededBy}`) : ''}</div>
        <h4>${t.title ? esc(t.title) : '<span class="muted">Untitled transfer</span>'}</h4>
        ${t.desc ? `<p class="small">${esc(t.desc)}</p>` : ''}
        <div class="row small muted" style="gap:12px">${t.site ? `<span class="row" style="gap:5px">${ic('truck')}${esc(t.site)}</span>` : tag('No receiving site', 'amber')}<span>Created by ${esc(pname(t.by))} · ${d8(t.at)}</span><span>${t.lines.length ? `${t.lines.length} lines · ` : ''}${t.outputs.length} output${t.outputs.length === 1 ? '' : 's'} in scope</span></div>
        ${t.type === 'Pilot run' ? `<div class="small" style="color:var(--amber)">Pilot – not released for commercial production${t.qty ? ` · ${t.qty} units planned` : ''}</div>` : ''}
        ${t.state === 'Approved' && t.pkg ? `<div class="row" style="gap:10px;margin-top:4px">${btn('Summary', 'file', 'sm', 'tr.past', { id: t.id })}<span class="small muted">Package ${esc(t.pkg.name)} · approved ${d8(t.approvedAt)}</span></div>` : ''}
      </div>
      <div class="trc-side">${t.state !== 'Open' && t.lines.length ? ring(v, t.lines.length) : ''}<span class="small muted">Outcome</span>${st(t.outcome, 1)}</div>
    </div>`;
  };
  const listView = () => {
    const all = [...recs()].reverse();
    const cur = all.filter(t => t.state !== 'Approved');
    const past = all.filter(t => t.state === 'Approved');
    const cg = createGate();
    const cov = coverage();
    const newBtn = isPM() ? btn('New transfer record', 'plus', 'dark', 'tr.new', {}, cg) : '';
    const body = !all.length
      ? empty(`<b style="color:var(--ink)">No transfer records yet</b><div class="small" style="margin-top:6px">${isPM() ? 'Create the first record to start the transfer.' : `Waiting for ${esc(pname(pmK()))} to create the first transfer record.`}</div>`, newBtn)
      : `${cur.map(trCard).join('')}${past.length ? `<div class="fsec" style="margin:${cur.length ? '22px' : '0'} 0 10px">Approved transfers</div>${past.map(trCard).join('')}` : ''}`;
    return `${head(`Design Transfer ${st(transferred() ? 'Approved' : S.stages.transfer.status)}`,
      `<b>${PROJECT.code}</b> · ${all.length} transfer record${all.length === 1 ? '' : 's'} · project ${transferred() ? 'Transferred' : 'Active'} · ${cov.done} of ${cov.total} outputs transferred`,
      btn('Types and MRC templates', 'list', '', 'tr.dict') + newBtn)}
      <div class="with-rail"><div>${body}</div><div class="rail">${priorCard()}</div></div>`;
  };
  view('transfer', () => ({ main: listView() }), 'transfer', 'Design transfer');
  act('tr.open', d => goTo(`tr/${d.id}`));

  /* ---------- Screen 2 · New transfer record ---------- */
  act('tr.new', () => {
    if (createGate()) return;
    if (REQUIRE_VV_FOR_NEW_RECORD && !(stageOk('verification') && stageOk('validation'))) { open('tr.vv'); return; }
    open('tr.new', { type: newTypes().length === 1 ? newTypes()[0] : '', chg: '' });
  });
  modalView('tr.vv', () => modal({
    form: 'tr.noop', title: 'V&V approval required', sub: 'A transfer record starts once Design Verification and Design Validation are approved.',
    body: `<div class="stackv" style="gap:8px">${['verification', 'validation'].map(k => `<div class="prior ${stageOk(k) ? '' : 'pending'}">${ic(stageOk(k) ? 'lock' : 'clock')}<b>${DC.STAGE[k].name}</b><span class="sp"></span>${stageOk(k) ? st('Approved', 1) : tag('Not approved', 'amber')}</div>`).join('')}</div>`,
    foot: `<span class="sp"></span>${btn('Close', '', 'ghost', 'close')}`
  }));
  const changeChoices = () => S.changes.filter(c => ['Approved', 'Completed'].includes(c.status) && (c.reopens || []).includes('transfer'));
  const priorChoices = () => done().filter(x => prodScope(x) && !x.supersededBy);
  const changeSummary = c => `<div class="chgsum">${kv([
    ['Reason', esc(c.reason || '—')],
    ['Regulatory evaluation', c.reg ? ['US', 'EU', 'UK'].filter(m => c.reg[m]).map(m => `${m}: ${esc(c.reg[m])}`).join('<br>') : '—'],
    ['Affected outputs', ids((c.records || []).filter(x => x.startsWith('OUT')))],
    ['Re-verification', esc((c.impact && c.impact.rever) || '—')],
    ['Re-validation', esc((c.impact && c.impact.reval) || '—')]
  ])}</div>`;
  modalView('tr.new', m => {
    const types = newTypes();
    const chgs = changeChoices();
    const priors = priorChoices();
    const c = rec(m.chg);
    const e = n => E('tr.new', n);
    return modal({
      form: 'tr.new', wide: 1, title: 'New transfer record', sub: `${PROJECT.code} · project ${transferred() ? 'Transferred: Retransfer is the only type' : 'Active'}`,
      body: `<div class="fields">
        ${fld('Transfer title', inp('title', '', { attrs: 'maxlength="300"', ph: 'e.g. VP-200 release to Line 3', err: e('title') }), { req: 1, full: 1, err: e('title') })}
        ${fld('Transfer description', txa('desc', '', { rows: 2, ph: 'What is transferred, and to where', err: e('desc') }), { req: 1, full: 1, err: e('desc') })}
        ${fld('Transfer type', radios('type', types.map(x => [x, x, TYPE_DEF[x][1]]), m.type, types.length > 2 ? 'row3' : types.length === 2 ? 'row2' : ''), { req: 1, full: 1, err: e('type') })}
        ${fld('Receiving site', inp('site', '', { attrs: 'list="tr-sites" maxlength="200"', ph: 'e.g. Site A · Production line FL-02', err: e('site') }) + siteList(), { req: 1, full: 1, err: e('site'), hint: 'An external site, such as a contract manufacturer, makes the Supplier line (L12) mandatory.' })}
        <div class="full if-type if-pilot">${fld('Pilot quantity', inp('qty', '', { type: 'number', attrs: 'min="1" step="1"', ph: 'Units to build', err: e('qty') }), { req: 1, err: e('qty') })}</div>
        <div class="full if-type if-retr"><div class="fields">
          ${fld('Originating change record (DCH)', sel('change', chgs.map(x => [x.id, `${x.id} · ${x.title}`]), m.chg, { blank: chgs.length ? 'Choose an approved change' : 'No approved change names Design Transfer', attrs: 'data-change="tr.new.chg"', err: e('change') }), { req: 1, err: e('change') })}
          ${fld('Prior transfer record superseded (TR)', sel('prior', priors.map(x => [x.id, `${x.id} · ${x.type} · ${x.title || 'Untitled'}`]), '', { blank: priors.length ? 'Choose the record this one supersedes' : 'No approved Full or Partial record', err: e('prior') }), { req: 1, err: e('prior') })}
        </div>${c ? changeSummary(c) : ''}</div>
      </div>`,
      foot: foot('The record opens on the Transfer record view', sbtn('Create transfer record', 'plus'))
    });
  });
  act('tr.new.chg', (d, el) => { if (V.modal) V.modal.chg = el.value; });
  const defaultScope = t => (t.type === 'Full' ? eligible().map(o => o.id)
    : t.type === 'Retransfer' ? ((rec(t.change) || {}).records || []).filter(x => x.startsWith('OUT') && rec(x)) : []);
  form('tr.new', v => {
    if (createGate()) return {};
    const e = {};
    if (!v.title) e.title = 'Enter a title.'; else if (v.title.length > 300) e.title = 'Use at most 300 characters.';
    if (!v.desc) e.desc = 'Describe the transfer.';
    if (!newTypes().includes(v.type)) e.type = 'Choose a transfer type.';
    if (!v.site) e.site = 'Enter the receiving site.'; else if (v.site.length > 200) e.site = 'Use at most 200 characters.';
    if (v.type === 'Pilot run' && !(/^\d+$/.test(v.qty || '') && +v.qty > 0)) e.qty = 'Enter a whole number above 0.';
    if (v.type === 'Retransfer') {
      if (!changeChoices().some(c => c.id === v.change)) e.change = 'Pick the approved change that names Design Transfer.';
      if (!priorChoices().some(x => x.id === v.prior)) e.prior = 'Pick the approved record this one supersedes.';
    }
    if (Object.keys(e).length) return e;
    const ts = TS();
    ts.seq += 1;
    const t = {
      id: `TR-${String(ts.seq).padStart(3, '0')}`, rev: 1, type: v.type, title: v.title, desc: v.desc, site: v.site,
      qty: v.type === 'Pilot run' ? +v.qty : null, change: v.type === 'Retransfer' ? v.change : '', supersedes: v.type === 'Retransfer' ? v.prior : '',
      by: V.me, at: now(), state: 'Open', outputs: [], lines: [], outcome: 'Pending', hold: null, review: null, approval: null,
      revisions: [], log: [], approvedAt: null, pkg: null
    };
    t.outputs = defaultScope(t);
    recs().push(t);
    if (S.stages.transfer.status === 'Planned') S.stages.transfer.status = 'In Progress';
    tlog(t, 'created the transfer record', { to: t.type });
    close();
    save();
    location.hash = `tr/${t.id}/record`;
  });

  /* ---------- Types and MRC templates (everyone) ---------- */
  modalView('tr.dict', () => modal({
    form: 'tr.noop', wide: 1, title: 'Transfer types and MRC templates', sub: 'Types are fixed in v1.0. MRC templates per type are configured per tenant.',
    body: `<table class="tbl compact"><thead><tr><th>Type</th><th>Scope</th><th>Authorizes</th><th>After approval</th></tr></thead><tbody>${TYPES.map(x => `<tr><td><b style="font-weight:600">${x}</b></td>${TYPE_DEF[x].map(c => `<td>${esc(c)}</td>`).join('')}</tr>`).join('')}</tbody></table>
      <div class="hr"></div><div class="fsec">MRC template<small>M mandatory · C conditional, added by the project manager when it applies. Some conditional lines become mandatory on their own.</small></div>
      <table class="tbl compact"><thead><tr><th>Line</th><th>Category</th><th>Readiness item</th>${TYPES.map(x => `<th>${x}</th>`).join('')}</tr></thead><tbody>${MRC.map(x => `<tr><td class="mono small">${x.id}</td><td>${esc(x.cat)}</td><td>${esc(x.item)}${x.when ? `<div class="small muted">Applies when: ${esc(x.when)}</div>` : ''}${x.auto ? `<div class="small" style="color:var(--amber)">${esc(x.auto)}</div>` : ''}${x.locked ? '<div class="small muted">Locked: cannot be marked N/A</div>' : ''}</td>${TYPES.map(ty => `<td>${reqFor(x, ty) === 'M' ? '<span class="tag req">M</span>' : '<span class="tag type">C</span>'}</td>`).join('')}</tr>`).join('')}</tbody></table>`,
    foot: `<span class="sp"></span>${btn('Close', '', 'ghost', 'close')}`
  }));
  act('tr.dict', () => open('tr.dict'));
  form('tr.noop', () => ({}));

  /* ---------- Approved history entry ---------- */
  modalView('tr.past', m => {
    const t = R(m.id);
    if (!t) return '';
    return modal({
      form: 'tr.noop', title: `${t.id} · ${esc(t.type)}`, sub: esc(t.title || 'Untitled transfer'),
      body: kv([
        ['Type', esc(t.type)], ['Receiving site', esc(t.site || '—')], ['Title', esc(t.title || '—')], ['Record status', st(stateLabel(t), 1)],
        ['Frozen package', t.pkg ? `<b>${esc(t.pkg.name)}</b> · ${dt(t.pkg.at)}` : '—'],
        ['Outputs covered', t.pkg ? `<div class="stackv" style="gap:4px">${t.pkg.outputs.map(o => `<div>${idc(o.id)} ${esc(o.title)} <span class="mono small muted">${esc(o.identity)}</span></div>`).join('')}</div>` : '—'],
        ...(t.supersedes ? [['Supersedes', t.supersedes]] : []), ...(t.supersededBy ? [['Superseded by', t.supersededBy]] : [])
      ]),
      foot: `${btn('MRC audit trail', 'clock', '', 'tr.audit', { id: t.id })}<span class="sp"></span>${btn('Close', '', 'ghost', 'close')}${go('Open record', 'arrow', 'dark', `tr/${t.id}`)}`
    });
  });
  act('tr.past', d => open('tr.past', { id: d.id }));

  /* ---------- MRC audit trail ---------- */
  modalView('tr.audit', m => {
    const t = R(m.id);
    if (!t) return '';
    const q = (V.trAq || '').toLowerCase();
    const items = (t.log || []).filter(e => !q || [pname(e.who), e.action, e.line, (LN(t, e.line) || {}).item, e.reason, e.from, e.to, `rev ${e.rev}`].join(' ').toLowerCase().includes(q));
    return modal({
      form: 'tr.noop', wide: 1, title: 'MRC audit trail', sub: `${t.id} · every change saved on the record and its lines, newest first`,
      body: `${searchBox('tr-aq', V.trAq || '', 'Search person, action, line, reason or value', 'tr.aq')}
        ${items.length ? `<ul class="checks" style="margin-top:10px">${items.map(e => `<li><span class="dot wait">${ic('clock')}</span><div style="flex:1"><b style="font-weight:600">${esc(pname(e.who))}</b> ${esc(e.action)}${e.line ? ` · <span class="mono">${esc(e.line)}</span> ${esc((LN(t, e.line) || {}).item || '')}` : ''}
          ${e.reason ? `<small>Reason: ${esc(e.reason)}</small>` : ''}${e.from || e.to ? `<small>${esc(e.from || '—')} → ${esc(e.to || '—')}</small>` : ''}<small>${dt(e.at)} · rev ${e.rev}</small></div></li>`).join('')}</ul>`
          : `<p class="small muted" style="margin-top:12px">${q ? 'No entries match the search.' : 'No history yet.'}</p>`}`,
      foot: `<span class="small muted">${(t.log || []).length} entries · read-only compliance record</span><span class="sp"></span>${btn('Close', '', 'ghost', 'close')}`
    });
  });
  act('tr.audit', d => { V.trAq = ''; open('tr.audit', { id: d.id }); });
  act('tr.aq', (d, el) => { V.trAq = el.value; return 'skip'; });
  act('tr.export', d => {
    const t = R(d.id);
    if (!t || !t.pkg) return 'skip';
    download(`${t.pkg.name}.csv`, csv([['Record', 'Type', 'Package', 'Output', 'Title', 'Frozen version'], ...t.pkg.outputs.map(o => [t.id, t.type, t.pkg.name, o.id, o.title, o.identity])]), 'text/csv');
    log('exported', t.pkg.name);
  });

  /* ======================================================
     Record frame: header, view tabs, banners, sticky footer
     ====================================================== */
  const approvedBanner = t => {
    const cov = coverage();
    const msg = t.type === 'Pilot run' ? `<b>Pilot – not released for commercial production.</b> ${t.id} approved ${d8(t.approvedAt)}. The project stays Active; the pilot and PQ reports become evidence on the next Full record.`
      : t.type === 'Retransfer' ? `<b>${t.id} approved.</b> Supersedes the ${esc(t.supersedes || 'prior')} package${t.change ? `, linked to ${esc(t.change)}` : ''}. The project stays Transferred.`
        : t.closedStage ? `<b>${t.id} approved. Transfer stage closed.</b> The project is Transferred and Post-Market Monitoring has started.`
          : `<b>Partial ${t.id} approved. Record locked.</b> The project stays Active until the records cover every output (${cov.done} of ${cov.total}).`;
    const acts = `${btn('Export', 'dl', 'sm', 'tr.export', { id: t.id })}${isPM() && !createGate() ? btn('New transfer record', 'plus', 'sm dark', 'tr.new') : ''}`;
    return `<div class="banner ok">${ic('check')}<span>${msg} Package <b>${esc(t.pkg ? t.pkg.name : pkgName(t))}</b> frozen.</span><span class="row" style="margin-left:auto;gap:8px;flex-wrap:nowrap">${acts}</span></div>`;
  };
  const banners = t => [
    t.outcome === 'Hold' && t.hold && t.state !== 'Approved' ? banner(`<b>On hold.</b> ${esc(t.hold.reason)}${t.hold.capa ? ` · ${esc(t.hold.capa)}` : ''}. Send for approval is blocked until the hold is removed.`, 'red', 'flag') : '',
    t.state === 'Approved' ? approvedBanner(t) : '',
    t.state === 'MRC' && t.rev > 1 ? banner(`<b>Rework · rev ${t.rev}.</b> The review reopened ${t.lines.filter(l => l.reworked).length} line(s) into this revision; rev ${t.rev - 1} is sealed. Verify the reopened lines again, then submit the record for review again.`, 'info', 'undo') : '',
    t.supersededBy ? banner(`Superseded by ${esc(t.supersededBy)}.`, 'lock', 'lock') : ''
  ].join('');
  const recHead = (t, v) => `
    <div class="crumb"><a href="#transfer" class="row" style="gap:4px">${ic('chevl')}Design Transfer</a>${ic('chev')}<span>${t.id}</span></div>
    <div class="head"><div><h1>${t.id} · ${esc(t.type)} ${st(stateLabel(t))}</h1><div class="sub">${t.title ? `<b>${esc(t.title)}</b>` : 'Untitled transfer'} · ${t.site ? esc(t.site) : '<span style="color:var(--amber)">No receiving site</span>'} · rev ${t.rev}${t.type === 'Pilot run' && t.qty ? ` · ${t.qty} units planned` : ''}</div></div>
      <div class="actions">${btn('MRC audit trail', 'clock', '', 'tr.audit', { id: t.id })}</div></div>
    <nav class="tabs trtabs" aria-label="Transfer record views">${TABS.map(([k, label]) => {
      const why = lockOf(t, k);
      return why ? `<button type="button" class="off" data-deny="${esc(why)}" title="${esc(why)}" aria-disabled="true">${ic('lock')}${label}</button>`
        : `<a href="#tr/${t.id}/${k}" class="${k === v ? 'on' : ''}" ${k === v ? 'aria-current="page"' : ''}>${label}</a>`;
    }).join('')}</nav>`;

  /* "What to do next" per role and gate state */
  const nextSteps = t => {
    const k = V.me;
    const pm = isPM();
    const s = [];
    if (!onPlan()) return [`You are not on the plan for ${PROJECT.code}. You can read everything here, but you can't act on it.`];
    if (t.state === 'Open') s.push(pm ? 'Check the details and pick the output scope, then click Proceed to MRC.' : `Wait for ${pname(pmK())} to proceed to the readiness checklist.`);
    if (t.state === 'MRC') {
      const plan = t.lines.filter(l => !l.sent);
      const noOV = plan.filter(l => !l.owner || !l.verifier).length;
      if (isDO(k) && noOV) s.push(`Assign the owner and verifier on ${noOV} line(s).`);
      if (pm) {
        const nd = plan.filter(l => !l.due).length;
        const ns = plan.filter(l => !sendWhy(l)).length;
        if (nd) s.push(`Set the due date on ${nd} line(s).`);
        if (ns) s.push(`Send ${ns} line(s) to their owners.`);
      }
      const mine = t.lines.filter(l => acc(t, l).work).length;
      if (mine) s.push(`Work your ${mine} line(s): link evidence or mark N/A, then submit each for verification.`);
      const ver = t.lines.filter(l => acc(t, l).verify).length;
      if (ver) s.push(`Verify ${ver} line(s): accept, or return to the owner with a comment.`);
      if (pm) s.push(t.lines.every(l => l.status === 'Verified') ? 'Every line is verified: submit the record for review.' : 'When every line is verified, submit the record for review.');
    }
    if (t.state === 'Review') {
      if (reviewers(t).includes(k) && !confirmedK(t, k)) {
        const left = myLeft(t, k);
        s.push(left ? `Mark ${left} more line(s) reviewed, then confirm your review.` : 'Confirm your review.');
        if (riskRev(t) && !t.review.risk.some(a => a.who === k)) s.push('Add your risk assessment.');
      }
      if (pm) s.push(allConfirmed(t) ? 'As chair: select lines for rework, or set the outcome to Ready and send for approval.' : 'As chair: once every reviewer has confirmed, select lines for rework or send for approval.');
    }
    if (t.state === 'Approval' && t.approval.approvers.includes(k) && !signOf(t, k)) s.push(pm ? 'Sign last, once every other approver has signed.' : 'Sign the transfer with your signature meaning and password.');
    if (t.state === 'Approved') s.push(pm ? 'Create the next transfer record from the list or the banner when you need one.' : 'The record is approved. Everything is read-only.');
    return s.length ? s : ['Nothing is waiting on you here.'];
  };
  const helpBtn = t => `<span class="nxwrap" data-menu><button type="button" class="btn sm" data-act="menu" data-v="trhelp" aria-expanded="${V.menu === 'trhelp'}">${ic('info')}What to do next</button>${V.menu === 'trhelp'
    ? `<div class="nxhelp" role="dialog" aria-label="What to do next"><b>${esc(pname(V.me))}</b> <span class="small muted">${esc(respOf(V.me).join(', ') || prole(V.me))}</span><ul>${nextSteps(t).map(x => `<li>${esc(x)}</li>`).join('')}</ul></div>` : ''}</span>`;
  const footer = (t, v) => {
    if (t.state === 'Open' || t.state === 'Approved') return '';
    const pills = [];
    const acts = [];
    if (t.state === 'MRC') {
      const left = t.lines.filter(l => l.status !== 'Verified').length;
      pills.push(left ? tag(`${left} of ${t.lines.length} lines left to verify`, 'amber') : tag('Every line verified', 'ok', 'check'));
      const ret = t.lines.filter(l => l.returned).length;
      if (ret) pills.push(tag(`${ret} returned`, 'red', 'undo'));
      const blk = t.lines.filter(l => l.block).length;
      if (blk) pills.push(tag(`${blk} blocked`, 'red', 'lock'));
      acts.push(isPM() ? btn('Submit for review', 'send', 'dark', 'tr.submit', { id: t.id }) : '<span class="small muted">Waiting for the project manager to submit for review</span>');
    } else if (t.state === 'Review') {
      pills.push(tag('In gate review · record and lines frozen', 'amber', 'lock'));
      const rv = reviewers(t);
      const c = rv.filter(k => confirmedK(t, k)).length;
      pills.push(tag(`${c} of ${rv.length} reviewers confirmed`, c === rv.length ? 'ok' : ''));
      if (rv.includes(V.me) && !confirmedK(t, V.me)) acts.push(btn('Confirm my review', 'check', 'green', 'tr.confirm', { id: t.id }, myLeft(t, V.me) ? need(false, 'All MRC Lines not marked as reviewed') : null));
      if (isPM()) {
        const sel_ = Object.keys(t.review.rework).length;
        if (sel_) acts.push(btn(`Reopen selected lines · ${sel_}`, 'undo', 'dark', 'tr.reopen', { id: t.id }));
        else if (confirmedK(t, V.me)) acts.push(btn('Send for approval', 'arrow', 'dark', 'tr.toappr', { id: t.id }, t.outcome === 'Hold' ? need(false, 'The transfer is on Hold. Remove the hold first: it needs a linked closed CAPA.') : null));
      }
    } else if (t.state === 'Approval') {
      pills.push(tag('Under approval · record, lines and action items frozen', 'lockd', 'lock'));
      const ap = t.approval.approvers;
      pills.push(tag(`${ap.filter(k => signOf(t, k)).length} of ${ap.length} signed`));
      if (v !== 'approval') acts.push(go('Open approval', 'arrow', 'dark', `tr/${t.id}/approval`));
    }
    return `<div class="trfoot">${helpBtn(t)}${pills.join('')}<span class="sp"></span>${acts.join('')}</div>`;
  };

  /* ======================================================
     Screen 3 · Transfer record (details, scope, side cards)
     ====================================================== */
  const typeChoices = () => newTypes().filter(x => x !== 'Retransfer');
  const FIELD = { title: 'title', desc: 'description', type: 'type', site: 'receiving site', qty: 'pilot quantity' };
  const inlF = (t, f, label, shown, editable, full) => {
    const key = `${t.id}:${f}`;
    const cls = `f ${full ? 'full' : ''}`;
    if (V.trEdit === key && editable) {
      const err = E('tr.inl', 'v');
      const ctl = {
        title: inp('v', t.title, { attrs: 'maxlength="300"', err }),
        desc: txa('v', t.desc, { rows: 3, err }),
        site: inp('v', t.site, { attrs: 'list="tr-sites" maxlength="200"', ph: 'e.g. Site A · Production line FL-02', err }) + siteList(),
        qty: inp('v', t.qty || '', { type: 'number', attrs: 'min="1" step="1"', err }),
        type: sel('v', typeChoices(), t.type)
      }[f];
      return `<div class="${cls}"><label>${label}</label><form class="inl-form" data-form="tr.inl" data-fid="${key}" novalidate>${ctl}${err ? `<div class="hint err">${esc(err)}</div>` : ''}${f === 'type' ? '<div class="hint">Changing the type resets the output scope.</div>' : ''}
        <div class="row" style="margin-top:8px"><span class="small muted">${f === 'desc' ? 'Ctrl+Enter saves' : 'Enter saves'} · Esc cancels</span><span class="sp"></span>${btn('Cancel', '', 'sm ghost', 'tr.inl.x')}${sbtn('Save', 'check', 'sm dark')}</div></form></div>`;
    }
    return `<div class="${cls}"><label>${label}</label>${editable
      ? `<button type="button" class="v inl ${full ? 'ta' : ''}" data-act="tr.inl" data-id="${t.id}" data-f="${f}" title="Click to edit">${shown}</button>`
      : `<div class="v ${full ? 'ta' : ''}">${shown}</div>`}</div>`;
  };
  const retrBlock = t => {
    const c = rec(t.change);
    const p = R(t.supersedes);
    return `<div class="hr"></div><div class="fsec">Retransfer</div>${kv([
      ['Originating change', c ? `${idc(c.id)} ${esc(c.title)}` : esc(t.change || '—')],
      ['Supersedes', p ? `${p.id} · ${esc(p.type)} · package ${esc(p.pkg ? p.pkg.name : pkgName(p))}` : esc(t.supersedes || '—')]
    ])}${c ? changeSummary(c) : ''}`;
  };
  const scopeCard = t => {
    const el = eligible();
    const pm = isPM();
    const open_ = t.state === 'Open';
    const rows = el.map(o => {
      const by = coveredIn(o.id, t);
      const fixed = t.type === 'Full' ? 'A Full transfer covers every eligible output.'
        : t.type === 'Retransfer' ? "The scope comes from the linked change record and can't be changed here."
          : t.type === 'Partial' && by ? `Already transferred in ${by.id}.`
            : !open_ ? 'The scope is fixed after Proceed to MRC.' : !pm ? `Only ${pname(pmK())} picks the scope.` : '';
      const on = t.outputs.includes(o.id);
      return `<tr class="${on ? '' : 'dim2'}"><td style="width:40px" title="${esc(fixed)}"><input type="checkbox" class="cbx-n" aria-label="${esc(o.id)} in scope" ${on ? 'checked' : ''} ${fixed ? 'disabled' : `data-change="tr.scope" data-id="${t.id}" data-o="${o.id}"`}></td>
        <td>${idc(o.id)}</td><td>${esc(o.title)}</td><td class="mono small">${esc(o.identity)}</td><td style="text-align:right">${by ? tag(`Transferred · ${by.id}`, 'ok', 'check') : ''}</td></tr>`;
    }).join('');
    const otherPartial = recs().some(x => x !== t && x.type === 'Partial');
    const guide = t.type === 'Full' ? 'Every eligible output is in scope and fixed for a Full transfer.'
      : t.type === 'Retransfer' ? "The scope comes from the linked change record and can't be changed here."
        : t.type === 'Pilot run' ? `Select outputs for the Pilot run or ${open_ && pm ? `<button type="button" class="link" data-act="tr.scope.all" data-id="${t.id}">Select all</button>` : 'Select all'}.`
          : !otherPartial && el.length && el.every(o => t.outputs.includes(o.id)) ? 'Consider a Full transfer instead.' : 'Select the outputs this Partial covers.';
    const warn = V.trWarn === t.id && !t.outputs.length;
    const action = open_ ? (pm ? btn('Proceed to MRC', 'arrow', 'dark', 'tr.proceed', { id: t.id }) : '<span class="small muted">Waiting for the project manager</span>')
      : !lockOf(t, 'mrc') ? go('Go to MRC', 'arrow', 'dark', `tr/${t.id}/mrc`) : '';
    return card('Design output references', `${el.length ? `<table class="tbl compact"><thead><tr><th></th><th>Output</th><th>Title</th><th>Version</th><th></th></tr></thead><tbody>${rows}</tbody></table>` : empty('No approved design outputs are available for this transfer yet.')}
      <div class="trguide ${warn ? 'warn' : ''}">${ic(warn ? 'risk' : 'info')}<span class="small">${warn ? '<b>Pick at least one output first.</b> ' : ''}${guide}</span><span class="sp"></span>${action}</div>`,
    tag(`${t.outputs.length} of ${el.length} in scope`), 'The approved design outputs this transfer hands to production.');
  };

  /* ---------- Screen 4 · Transfer outcome ---------- */
  const outcomeCard = t => {
    const live = ['Open', 'MRC', 'Review'].includes(t.state);
    const why = !isPM() ? `Only the project manager (${pname(pmK())}) sets the outcome.` : !live ? (t.state === 'Approved' ? 'The record is approved.' : 'The outcome is fixed under approval.') : '';
    const opt = (o, sub) => {
      const on = t.outcome === o;
      const g = on ? '' : why || (t.outcome === 'Hold' ? 'Remove the hold first. It needs a linked closed CAPA.' : '');
      return `<button type="button" class="opt optbtn ${on ? 'on' : ''} ${g ? 'off' : ''}" ${on ? 'aria-pressed="true"' : g ? `data-deny="${esc(g)}"${!isPM() ? ` data-deny-who="${pmK()}"` : ''}` : `data-act="tr.out" data-id="${t.id}" data-v="${o}"`}><span class="r"></span><div>${o}<small>${sub}</small></div></button>`;
    };
    const h = t.hold;
    const cp = h && h.capa ? capaOf(h.capa) : null;
    const closed = !!(cp && cp[2] === 'Closed');
    const hold = t.outcome === 'Hold' && h ? `<div class="holdbox">${ic('flag')}<div style="flex:1"><b>On hold</b> · ${esc(pname(h.by))} · ${d8(h.at)}<p>${esc(h.reason)}</p>
      <div class="row">${cp ? `${tag(esc(cp[0]), closed ? 'ok' : 'amber')}<span class="small">${esc(cp[1])} · ${esc(cp[2])}</span>` : '<span class="small">No CAPA linked</span>'}</div>
      ${isPM() && live ? `<div class="row" style="margin-top:10px">${btn(cp ? 'Change CAPA' : 'Link CAPA', 'link', 'sm', 'tr.capa', { id: t.id })}${btn('Remove hold', 'unlock', 'sm dark', 'tr.unhold', { id: t.id }, closed ? null : need(false, cp ? `${cp[0]} is still open. Remove the hold once it is closed.` : 'Link a closed CAPA first.'))}</div>` : ''}</div></div>` : '';
    return card('Transfer outcome', `<div class="opts">${opt('Ready', 'Every line verified and every reviewer confirmed')}${opt('Pending', 'Work is still open')}${opt('Hold', 'Stops the transfer until a CAPA is closed')}</div>${hold}`, st(t.outcome, 1));
  };
  const pvCard = t => card('Process validation evidence', ['IQ', 'OQ', 'PQ'].map(k => {
    const l = t.lines.find(x => x.pv === k);
    const ev = l ? l.evidence : [];
    return `<div class="pvrow"><b>${k}</b><div class="row" style="gap:6px;justify-content:flex-end;flex:1">${l && l.na ? tag('N/A', 'amber')
      : ev.length ? `${ev.map(evChip).join('')}${btn('View', 'eye', 'sm ghost', 'tr.line', { id: t.id, line: l.id })}`
        : `<span class="tag amber pulse">${ic('clock')}Awaiting MRC upload</span>`}</div></div>`;
  }).join(''), '', 'From the IQ, OQ and PQ lines (L03 to L05).');
  const pkgCard = t => card('Handover package', t.pkg
    ? `<p class="small" style="margin-bottom:10px">Frozen as <b>${esc(t.pkg.name)}</b> · ${dt(t.pkg.at)}</p><div class="stackv" style="gap:6px">${t.pkg.outputs.map(o => `<div class="row" style="gap:6px">${idc(o.id)}<span class="small mono muted">${esc(o.identity)}</span></div>`).join('')}</div>`
    : `<p class="small muted">Will be frozen as <b style="color:var(--ink)">${pkgName(t)}</b> with ${t.outputs.length} output${t.outputs.length === 1 ? '' : 's'} when the last approver signs. A later change needs a design change.</p>`,
  t.pkg ? tag('Frozen', 'lockd', 'lock') : '');

  const recordView = t => {
    const canEd = t.state === 'Open' && isPM();
    const details = card('Transfer details', `<div class="fields">
        ${inlF(t, 'title', 'Transfer title', t.title ? esc(t.title) : '<span class="ph">Untitled transfer</span>', canEd, true)}
        ${inlF(t, 'type', 'Transfer type', esc(t.type), canEd && t.type !== 'Retransfer' && typeChoices().length > 1)}
        ${inlF(t, 'site', 'Receiving site', t.site ? esc(t.site) : tag('No receiving site', 'amber'), canEd)}
        ${t.type === 'Pilot run' ? inlF(t, 'qty', 'Pilot quantity', t.qty ? `${t.qty} units` : '<span class="ph">Not set</span>', canEd) : ''}
        ${inlF(t, 'desc', 'Transfer description', t.desc ? esc(t.desc) : '<span class="ph">No description</span>', canEd, true)}
        ${ro('Created', `${esc(pname(t.by))} · ${dt(t.at)}`)}
      </div>${t.type === 'Retransfer' ? retrBlock(t) : ''}`,
    canEd ? '<span class="small muted">Click a field to edit it</span>' : `<span class="small muted">${ic('lock')} ${t.state === 'Open' ? `Only ${esc(pname(pmK()))} edits the details` : 'Read-only after Proceed to MRC'}</span>`);
    return `<div class="with-rail"><div class="stackv">${details}${scopeCard(t)}</div><div class="rail">${outcomeCard(t)}${pvCard(t)}${pkgCard(t)}</div></div>`;
  };
  act('tr.inl', d => { V.trEdit = `${d.id}:${d.f}`; V.trFocus = true; V.err = null; });
  act('tr.inl.x', () => { V.trEdit = null; V.err = null; });
  form('tr.inl', (v, d) => {
    const [id, f] = d.fid.split(':');
    const t = R(id);
    if (!t || t.state !== 'Open' || !isPM() || !FIELD[f]) { V.trEdit = null; return; }
    const val = v.v || '';
    if (['title', 'desc', 'site'].includes(f) && !val) return { v: 'This field is required.' };
    if (f === 'title' && val.length > 300) return { v: 'Use at most 300 characters.' };
    if (f === 'site' && val.length > 200) return { v: 'Use at most 200 characters.' };
    if (f === 'qty' && !(/^\d+$/.test(val) && +val > 0)) return { v: 'Enter a whole number above 0.' };
    if (f === 'type' && !typeChoices().includes(val)) return { v: 'Choose a transfer type.' };
    const from = t[f];
    V.trEdit = null;
    if (String(from ?? '') === val) return;
    t[f] = f === 'qty' ? +val : val;
    /* Scope and checklist depend on the type: reload them */
    if (f === 'type') { t.outputs = defaultScope(t); if (val !== 'Pilot run') t.qty = null; V.trWarn = null; }
    tlog(t, `changed the ${FIELD[f]}`, { from: from ?? '', to: t[f] });
  });
  act('tr.scope', (d, el) => {
    const t = R(d.id);
    if (!t || t.state !== 'Open' || !isPM() || !['Partial', 'Pilot run'].includes(t.type) || (t.type === 'Partial' && coveredIn(d.o, t))) return;
    t.outputs = el.checked ? uniq([...t.outputs, d.o]) : t.outputs.filter(x => x !== d.o);
    t.outputs.sort();
    tlog(t, el.checked ? 'added an output to the scope' : 'removed an output from the scope', { to: d.o });
  });
  act('tr.scope.all', d => {
    const t = R(d.id);
    if (!t || t.state !== 'Open' || !isPM() || t.type !== 'Pilot run') return;
    t.outputs = eligible().map(o => o.id);
    tlog(t, 'selected every output for the Pilot run', { to: `${t.outputs.length} outputs` });
  });
  act('tr.proceed', d => {
    const t = R(d.id);
    if (!t || t.state !== 'Open' || !isPM()) return;
    if (!t.outputs.length) { V.trWarn = t.id; return; }
    t.lines = MRC.filter(x => reqFor(x, t.type) === 'M' || autoWhy(t, x.id)).map(x => mkLine(x, reqFor(x, t.type), autoWhy(t, x.id)));
    t.state = 'MRC';
    V.trWarn = null;
    tlog(t, 'proceeded to MRC: checklist generated', { to: `${t.lines.length} lines` });
    return goTo(`tr/${t.id}/mrc`);
  });

  /* Outcome actions */
  act('tr.out', d => {
    const t = R(d.id);
    if (!t || !isPM() || !['Open', 'MRC', 'Review'].includes(t.state) || t.outcome === 'Hold' || t.outcome === d.v) return;
    if (d.v === 'Hold') { open('tr.hold', { id: t.id }); return; }
    if (d.v === 'Ready' && readyChecks(t).some(c => c[0] === 'bad')) { open('tr.notready', { id: t.id }); return; }
    tlog(t, 'set the transfer outcome', { from: t.outcome, to: d.v });
    t.outcome = d.v;
  });
  modalView('tr.notready', m => {
    const t = R(m.id);
    return modal({ form: 'tr.noop', title: 'Transfer not ready yet', sub: `${t.id} · the outcome can be Ready only when every check passes`, body: checks(readyChecks(t)), foot: `<span class="small muted">Ready resets to Pending if a blocker appears later</span><span class="sp"></span>${btn('Close', '', 'ghost', 'close')}` });
  });
  modalView('tr.hold', m => modal({
    form: 'tr.hold', title: 'Put the transfer on Hold', sub: m.id,
    body: fld('Reason for hold', `<textarea class="in ta ${E('tr.hold', 'reason') ? 'err' : ''}" name="reason" rows="4" maxlength="2000" placeholder="Why the transfer stops, and what has to happen before it resumes"></textarea>`,
      { req: 1, err: E('tr.hold', 'reason'), hint: 'Up to 2,000 characters. Removing the hold needs a linked closed CAPA.' }),
    foot: foot('Blocks Send for approval while on Hold', sbtn('Put on Hold', 'flag', 'red'))
  }));
  form('tr.hold', v => {
    const t = R(V.modal.id);
    if (!t || !isPM() || !['Open', 'MRC', 'Review'].includes(t.state)) return {};
    if (!v.reason) return { reason: 'Give the reason for the hold.' };
    if (v.reason.length > 2000) return { reason: 'Use at most 2,000 characters.' };
    tlog(t, 'put the transfer on Hold', { from: t.outcome, to: 'Hold', reason: v.reason });
    t.outcome = 'Hold';
    t.hold = { reason: v.reason, by: V.me, at: now(), capa: '' };
    close();
  });
  act('tr.capa', d => { const t = R(d.id); if (t && t.hold && isPM()) open('tr.capa', { id: t.id }); });
  modalView('tr.capa', m => {
    const t = R(m.id);
    return modal({
      form: 'tr.capa', title: 'Link a CAPA to the hold', sub: `${t.id} · the hold can be removed once the linked CAPA is closed`,
      body: fld('CAPA', sel('capa', CAPAS.map(c => [c[0], `${c[0]} · ${c[1]} · ${c[2]}`]), t.hold ? t.hold.capa : '', { blank: 'Choose a CAPA', err: E('tr.capa', 'capa') }), { req: 1, err: E('tr.capa', 'capa'), hint: 'From the CAPA module (placeholder records).' }),
      foot: foot('', sbtn('Link CAPA', 'link'))
    });
  });
  form('tr.capa', v => {
    const t = R(V.modal.id);
    if (!t || !t.hold || !isPM()) return {};
    if (!capaOf(v.capa)) return { capa: 'Choose a CAPA.' };
    tlog(t, 'linked a CAPA to the hold', { from: t.hold.capa, to: v.capa });
    t.hold.capa = v.capa;
    close();
  });
  act('tr.unhold', d => {
    const t = R(d.id);
    if (!t || !t.hold || !isPM() || !['Open', 'MRC', 'Review'].includes(t.state)) return;
    const cp = capaOf(t.hold.capa);
    if (!cp || cp[2] !== 'Closed') return;
    (t.holds ||= []).push({ ...t.hold, removedBy: V.me, removedAt: now() });
    tlog(t, 'removed the hold', { from: 'Hold', to: 'Pending', reason: `${cp[0]} closed` });
    t.hold = null;
    t.outcome = 'Pending';
  });

  /* ======================================================
     Screen 5 · Readiness checklist (MRC)
     ====================================================== */
  const MF = () => filt('trmrc', { by: '', v: '', q: '', init: '' });
  const FILTERS = { status: 'Status', owner: 'Owner', verifier: 'Verifier', app: 'Applicability' };
  const matchLine = (l, f) => {
    if (f.q) {
      const s = `${l.id} ${l.item} ${l.cat} ${pname(l.owner)} ${pname(l.verifier)} ${l.evidence.map(e => e.ref).join(' ')}`.toLowerCase();
      if (!s.includes(f.q.toLowerCase())) return false;
    }
    if (f.by === 'status') return l.status === f.v;
    if (f.by === 'owner') return (l.owner || '_none') === f.v;
    if (f.by === 'verifier') return (l.verifier || '_none') === f.v;
    if (f.by === 'app') return applic(l) === f.v;
    if (f.by === 'toverify') return l.status === 'Awaiting Verification' && l.verifier === V.me;
    if (f.by === 'returned') return !!l.returned;
    return true;
  };
  const filterName = (t, f) => {
    const opt = (by, v) => (by === 'owner' || by === 'verifier' ? (v === '_none' ? 'Unassigned' : pname(v)) : v);
    const parts = [f.by === 'toverify' ? 'To verify' : f.by === 'returned' ? 'Returned' : f.by ? `${FILTERS[f.by]}: ${opt(f.by, f.v)}` : '', f.q ? `the search “${f.q}”` : ''].filter(Boolean);
    return parts.join(' and ') || 'these filters';
  };
  const fchip = (by, opts, f) => `<label class="fchip ${f.by === by ? 'on' : ''}"><span>${FILTERS[by]}</span><select data-change="trmrc.f" data-by="${by}" aria-label="Filter by ${FILTERS[by].toLowerCase()}"><option value="">All</option>${opts.map(([v, l]) => `<option value="${esc(v)}" ${f.by === by && f.v === v ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select></label>`;
  const personCell = (t, l, role, a) => {
    const k = l[role];
    const link = a.assign ? `<button type="button" class="link small" data-act="tr.pick" data-id="${t.id}" data-line="${l.id}" data-role="${role}">${k ? 'Change' : `Assign ${role}`}</button>` : '';
    return k ? `<div class="pcell">${av(k, 22)}<span class="small">${esc(pname(k))}</span>${link}</div>` : link || '<span class="muted small">—</span>';
  };
  const mrcRow = (t, l) => {
    const a = acc(t, l);
    const due = a.due ? `<input type="date" class="in sm" min="${today()}" value="${esc(l.due)}" data-change="tr.due" data-id="${t.id}" data-line="${l.id}" aria-label="Due date for ${l.id}">` : l.due ? `<span class="small">${d8(l.due)}</span>` : '';
    const ev = l.na ? `<span class="small muted" title="${esc(l.na.just)}">N/A · justification recorded</span>` : l.evidence.length ? `<div class="row" style="gap:4px">${l.evidence.map(e => `${evChip(e)}${obsolete(e) ? tag('Obsolete', 'red') : ''}`).join('')}</div>` : '<span class="small muted">No evidence linked.</span>';
    const send = a.send ? btn('Send to owner', 'send', 'sm dark', 'tr.send', { id: t.id, line: l.id }, sendWhy(l) ? need(false, sendWhy(l)) : null) : '';
    return `<tr class="${l.returned ? 'retl' : ''}">
      <td><div class="lt"><b>${esc(l.item)}</b><div class="row" style="gap:5px;margin-top:6px"><small class="mono">${l.id} · ${esc(l.cat)}</small>${lineTags(t, l)}</div></div></td>
      <td>${ev}</td>
      <td>${st(l.status, 1)}${l.sent ? '' : '<div class="small muted" style="margin-top:5px">Not sent</div>'}</td>
      <td>${personCell(t, l, 'verifier', a)}</td>
      <td>${personCell(t, l, 'owner', a)}</td>
      <td>${due}${l.due ? '' : `<div style="margin-top:${a.due ? '5px' : '0'}">${tag('No due date', 'amber')}</div>`}</td>
      <td><div class="row" style="justify-content:flex-end;gap:6px;flex-wrap:nowrap">${send}${btn('View', 'eye', 'sm', 'tr.line', { id: t.id, line: l.id })}</div></td></tr>`;
  };
  const mrcView = t => {
    const f = MF();
    /* Default for a verifier with work: To verify (once per record and person in this tab) */
    if (f.init !== `${t.id}:${V.me}`) {
      Object.assign(f, { init: `${t.id}:${V.me}`, by: t.state === 'MRC' && t.lines.some(l => l.status === 'Awaiting Verification' && l.verifier === V.me) ? 'toverify' : '', v: '' });
    }
    const list = t.lines.filter(l => matchLine(l, f));
    const counts = {};
    t.lines.forEach(l => { counts[l.owner || ''] = (counts[l.owner || ''] || 0) + 1; });
    const owners = Object.entries(counts).sort((a, b) => b[1] - a[1]).map(([k, n]) => (k
      ? `<span class="ownc" title="${esc(pname(k))} owns ${n} line${n > 1 ? 's' : ''}">${av(k, 22)}<b>${n}</b></span>`
      : `<span class="ownc" title="${n} line${n > 1 ? 's' : ''} without an owner"><span class="av" style="background:#c9c9d1;width:22px;height:22px;font-size:9px">—</span><b>${n}</b></span>`)).join('');
    const people = by => uniq(t.lines.map(l => l[by] || '_none')).map(k => [k, k === '_none' ? 'Unassigned' : pname(k)]);
    const toV = t.lines.filter(l => l.status === 'Awaiting Verification' && l.verifier === V.me).length;
    const ret = t.lines.filter(l => l.returned).length;
    const quick = (k, label, n) => `<button type="button" class="covchip ${f.by === k ? 'on' : ''}" data-act="trmrc.q" data-v="${k}" aria-pressed="${f.by === k}">${label}<span>${n}</span></button>`;
    const addB = t.state === 'MRC' ? btn('Add MRC line', 'plus', 'dark', 'tr.add', { id: t.id }, isPM() ? null : need(false, `Only the project manager (${pname(pmK())}) adds MRC lines.`, pmK())) : '';
    const ver = t.lines.filter(l => l.status === 'Verified').length;
    return `<section class="card mrc">
      <div class="ch"><div><h3>Manufacturing readiness checklist</h3><div class="desc">${t.lines.length} lines · ${ver} verified · rev ${t.rev}. Design Owners assign owners and verifiers; the project manager sets due dates and sends each line.</div></div>${addB}</div>
      <div class="toolbar mrcbar"><div class="row" style="gap:12px">${owners}</div><span class="sp"></span>
        ${quick('toverify', 'To verify', toV)}${quick('returned', 'Returned', ret)}
        ${fchip('status', LSTATUS.map(s => [s, s]), f)}${fchip('owner', people('owner'), f)}${fchip('verifier', people('verifier'), f)}${fchip('app', [['Applies', 'Applies'], ['Undecided', 'Undecided'], ['N/A', 'N/A']], f)}
        ${searchBox('trmrc-q', f.q, 'Search lines', 'trmrc.search', 'mini')}</div>
      ${list.length ? `<table class="tbl compact mrctbl"><thead><tr><th>Line</th><th>Evidence</th><th>Status</th><th>Verifier</th><th>Owner</th><th>Due</th><th></th></tr></thead><tbody>${list.map(l => mrcRow(t, l)).join('')}</tbody></table>`
        : empty(`No lines match ${esc(filterName(t, f))}.`, btn('Clear filters', 'x', 'sm', 'trmrc.clear'))}
    </section>`;
  };
  act('trmrc.f', (d, el) => { const f = MF(); if (el.value) Object.assign(f, { by: d.by, v: el.value }); else if (f.by === d.by) Object.assign(f, { by: '', v: '' }); });
  act('trmrc.q', d => { const f = MF(); Object.assign(f, { by: f.by === d.v ? '' : d.v, v: '' }); });
  act('trmrc.search', (d, el) => { MF().q = el.value; return 'skip'; });
  act('trmrc.clear', () => { Object.assign(MF(), { by: '', v: '', q: '' }); });

  /* Add MRC line: mandatory and conditional lines not yet on the checklist, or a project-specific line */
  act('tr.add', d => { const t = R(d.id); if (t && t.state === 'MRC' && isPM()) open('tr.add', { id: t.id }); });
  modalView('tr.add', m => {
    const t = R(m.id);
    const left = MRC.filter(x => !LN(t, x.id));
    const grp = (label, arr) => (arr.length ? `<div class="fsec" style="margin-top:4px">${label}</div><div class="stackv" style="gap:8px;margin-bottom:16px">${arr.map(x => {
      const auto = autoWhy(t, x.id);
      return `<div class="addl"><div><b>${esc(x.item)}</b><small>${x.id} · ${esc(x.cat)}${x.when ? ` · Applies when: ${esc(x.when)}` : ''}${auto ? ` · ${esc(auto)}` : ''}</small></div>${btn('Add', 'plus', 'sm', 'tr.add.one', { id: t.id, line: x.id })}</div>`;
    }).join('')}</div>` : '');
    const mand = left.filter(x => reqFor(x, t.type) === 'M' || autoWhy(t, x.id));
    const cond = left.filter(x => !mand.includes(x));
    return modal({
      form: 'tr.add', wide: 1, title: 'Add MRC line', sub: `${t.id} · ${esc(t.type)} template`,
      body: `${left.length ? grp('Mandatory', mand) + grp('Conditional', cond) : '<p class="small muted">Every MRC line is on the checklist.</p>'}
        <div class="hr"></div><div class="fsec">Project-specific line<small>Mandatory once added. It can be removed until the record is submitted for review.</small></div>
        <div class="fields">${fld('Category', sel('cat', CATS, '', { blank: 'Choose a category', err: E('tr.add', 'cat') }), { req: 1, err: E('tr.add', 'cat') })}
          ${fld('Readiness item', inp('item', '', { ph: 'e.g. Line clearance checklist released', attrs: 'maxlength="300"', err: E('tr.add', 'item') }), { req: 1, err: E('tr.add', 'item') })}</div>`,
      foot: foot('', sbtn('Add project-specific line', 'plus'))
    });
  });
  act('tr.add.one', d => {
    const t = R(d.id);
    const x = TPL[d.line];
    if (!t || !x || t.state !== 'MRC' || !isPM() || LN(t, x.id)) return;
    const auto = autoWhy(t, x.id);
    const l = mkLine(x, reqFor(x, t.type), auto);
    l.addedAt = now();
    t.lines.push(l);
    t.lines.sort((a, b) => a.id.localeCompare(b.id));
    tlog(t, `added the ${l.req === 'M' ? 'mandatory' : 'conditional'} line`, { line: l.id });
    syncOutcome(t);
    if (l.req === 'M') back(t, l); else close();
  });
  form('tr.add', v => {
    const t = R(V.modal.id);
    if (!t || t.state !== 'MRC' || !isPM()) return {};
    const e = {};
    if (!CATS.includes(v.cat)) e.cat = 'Choose a category.';
    if (!v.item) e.item = 'Describe the readiness item.';
    if (Object.keys(e).length) return e;
    t.psSeq = (t.psSeq || 0) + 1;
    const l = mkLine({ id: `P${String(t.psSeq).padStart(2, '0')}`, cat: v.cat, item: v.item }, 'M');
    Object.assign(l, { ps: true, addedAt: now() });
    t.lines.push(l);
    tlog(t, 'added a project-specific line', { line: l.id, to: v.item });
    syncOutcome(t);
    back(t, l);
  });

  /* Plan a line: owner and verifier (Design Owner), due date and send (project manager) */
  act('tr.pick', d => {
    const t = R(d.id);
    const l = LN(t, d.line);
    if (!l || !acc(t, l).assign) return;
    open('tr.pick', { id: t.id, line: l.id, role: d.role, back: !!(V.modal && V.modal.kind === 'tr.line') });
  });
  modalView('tr.pick', m => {
    const t = R(m.id);
    const l = LN(t, m.line);
    const rule = m.role === 'owner' ? 'Anyone on the plan except an independent reviewer.'
      : `Never the owner.${l.cat === 'Risk' ? ' Risk lines: the Risk team only.' : ''}${l.cat === 'Regulatory' ? ' Regulatory lines: a core member with a regulatory responsibility.' : ''} Independent reviewers never verify.`;
    return modal({
      form: 'tr.pick', title: `${m.role === 'owner' ? 'Assign owner' : 'Assign verifier'} · ${l.id}`, sub: `${esc(l.item)} · ${esc(rule)}`,
      body: `<div class="opts">${team().map(k => {
        const why = m.role === 'owner' ? ownerWhy(k) : verifierWhy(l, k);
        return `<label class="opt ${why ? 'dis' : ''}" title="${esc(why)}"><input type="radio" name="who" value="${k}" ${l[m.role] === k ? 'checked' : ''} ${why ? 'disabled' : ''}><span class="r"></span>${av(k, 24)}<div>${esc(pname(k))} <span class="muted">· ${esc(respOf(k).join(', ') || prole(k))}</span>${why ? `<small>${esc(why)}</small>` : ''}</div></label>`;
      }).join('')}</div>${E('tr.pick', 'who') ? `<div class="hint err">${esc(E('tr.pick', 'who'))}</div>` : ''}`,
      foot: foot('', sbtn('Assign', 'check'))
    });
  });
  form('tr.pick', v => {
    const m = V.modal;
    const t = R(m.id);
    const l = LN(t, m.line);
    if (!l || !acc(t, l).assign) return {};
    if (!v.who) return { who: 'Pick a person.' };
    const why = m.role === 'owner' ? ownerWhy(v.who) : verifierWhy(l, v.who);
    if (why) return { who: why };
    const from = l[m.role];
    l[m.role] = v.who;
    tlog(t, `assigned the ${m.role}`, { line: l.id, from: from ? pname(from) : '', to: pname(v.who) });
    if (m.role === 'owner' && l.verifier === v.who) { l.verifier = ''; tlog(t, 'cleared the verifier: it was the new owner', { line: l.id }); }
    if (m.back) back(t, l); else close();
  });
  act('tr.due', (d, el) => {
    const t = R(d.id);
    const l = LN(t, d.line);
    if (!l || !acc(t, l).due) return;
    if (el.value && el.value < today()) { toast('Pick today or a later day.', { kind: 'deny' }); return; }
    if (el.value === l.due) return 'skip';
    tlog(t, 'set the due date', { line: l.id, from: l.due, to: el.value });
    l.due = el.value;
  });
  act('tr.send', d => {
    const t = R(d.id);
    const l = LN(t, d.line);
    if (!l || !acc(t, l).send || sendWhy(l)) return;
    l.sent = { by: V.me, at: now() };
    tlog(t, 'sent the line to its owner: owner, verifier and due date fixed', { line: l.id, to: pname(l.owner) });
  });

  /* ======================================================
     Screen 6 · MRC line modal
     ====================================================== */
  const nextFor = (t, l, a) => {
    const gap = gapOf(l);
    if (a.work) return { text: gap ? `Your next step: ${gap.charAt(0).toLowerCase()}${gap.slice(1)}` : 'Your next step: submit the line for verification.' };
    if (a.verify) return { text: `Your next step: check the evidence${l.na ? ' and the N/A justification' : ''}, then accept the line or return it to the owner.` };
    if (a.assign && (!l.owner || !l.verifier)) return { text: 'Your next step: assign the owner and verifier.' };
    if (a.due && !l.due) return { text: 'Your next step: set the due date.' };
    if (a.send && !sendWhy(l)) return { text: 'Your next step: send the line to its owner.' };
    if (t.state === 'Approved') return { text: 'The record is approved. This line is read-only.' };
    if (t.state !== 'MRC') return { text: 'The record is in review or approval: lines are frozen.' };
    if (!l.sent) {
      if (!l.owner || !l.verifier) return { text: 'Waiting for a Design Owner to assign the owner and verifier.', who: designOwners()[0] };
      return { text: `Waiting for ${pname(pmK())} to ${l.due ? 'send the line to its owner' : 'set the due date and send the line'}.`, who: pmK() };
    }
    if (l.status === 'Awaiting Verification') return { text: `Waiting for ${pname(l.verifier)} to verify.`, who: l.verifier };
    if (l.status === 'Verified') return { text: `Verified by ${pname((l.verified && l.verified.by) || l.verifier)}${l.verified ? ` · ${d8(l.verified.at)}` : ''}.` };
    return { text: `Waiting for ${pname(l.owner)} to work the line.`, who: l.owner };
  };
  modalView('tr.line', m => {
    const t = R(m.id);
    const l = LN(t, m.line);
    if (!l) return modal({ form: 'tr.noop', title: 'Line not found', body: '<p class="small muted">This line is no longer on the checklist.</p>', foot: `<span class="sp"></span>${btn('Close', '', 'ghost', 'close')}` });
    const a = acc(t, l);
    const key = `${t.id}:${l.id}`;
    const d = { id: t.id, line: l.id };
    const gap = gapOf(l);
    const nx = nextFor(t, l, a);
    const person = role => `${l[role] ? `${av(l[role], 22)} ${esc(pname(l[role]))}` : '<span class="ph">Not assigned</span>'}${a.assign ? `<button type="button" class="link small" style="margin-left:auto" data-act="tr.pick" data-id="${t.id}" data-line="${l.id}" data-role="${role}">${l[role] ? 'Change' : 'Assign'}</button>` : ''}`;
    const props = `<div class="fields">
      ${ro('Requirement', `${l.ps ? 'Project-specific · mandatory' : l.req === 'M' ? 'Mandatory' : 'Conditional'}${l.locked ? ` ${tag('Locked', 'lockd', 'lock')}` : ''}`, { hint: l.auto ? esc(l.auto) : l.req === 'C' && l.when ? `When this line applies: ${esc(l.when)}` : '' })}
      ${ro('Status', `${st(l.status, 1)}${l.sent ? `<span class="small muted">Sent ${d8(l.sent.at)}</span>` : '<span class="small muted">Not sent to the owner yet</span>'}`, { hint: 'Set by the workflow, never by hand.' })}
      ${ro('Owner', person('owner'))}${ro('Verifier', person('verifier'))}
      ${ro('Due date', a.due ? `<input type="date" class="in sm" style="max-width:180px" min="${today()}" value="${esc(l.due)}" data-change="tr.due" data-id="${t.id}" data-line="${l.id}" aria-label="Due date">` : l.due ? d8(l.due) : tag('No due date', 'amber'))}
      ${ro('Applicability', esc(applic(l)))}
    </div>`;
    const evRows = l.evidence.map((e, i) => `<div class="file evf"><span class="ic">${ic(e.kind === 'doc' ? 'doc' : e.kind === 'training' ? 'user' : e.kind === 'supplier' ? 'truck' : 'gear')}</span><div><b>${esc(e.ref)}${e.rev ? ` · rev ${esc(e.rev)}` : ''} ${obsolete(e) ? tag('Obsolete', 'red') : ''}</b><small>${esc(e.title)} · ${esc(KIND[e.kind])}${e.by ? ` · linked by ${esc(pname(e.by))} ${d8(e.at)}` : ''}</small></div>${a.work ? btn('Unlink', 'x', 'sm red', 'tr.ev.rm', { ...d, i }) : ''}</div>`).join('');
    const naBox = l.na ? `<div class="nabox"><b>Not Applicable</b> · ${esc(pname(l.na.by))} · ${d8(l.na.at)}<p>${esc(l.na.just)}</p></div>` : '';
    const ownerActs = a.work ? `<div class="row lacts">
        ${l.na ? btn('Clear N/A', 'undo', 'sm', 'tr.na.x', d) : btn('Link evidence', 'link', 'sm', 'tr.ev', d, l.block ? need(false, 'Unblock the line first.') : null)}
        ${l.na ? '' : btn('Mark as Not Applicable', 'x', 'sm', 'tr.na', d, l.locked ? need(false, l.auto || 'This line is locked: it cannot be marked Not Applicable.') : null)}
        ${l.block ? btn('Unblock', 'unlock', 'sm', 'tr.unblock', d) : btn('Block line', 'lock', 'sm', 'tr.block', d)}
        <span class="sp"></span>${gap ? `<span class="small gapmsg">${esc(gap)}</span>` : ''}${btn('Submit for verification', 'send', 'sm dark', 'tr.lsubmit', d, gap ? need(false, gap) : null)}</div>` : '';
    const verActs = a.verify ? `<div class="row lacts"><span class="small muted">A recorded check, not an e-signature.</span><span class="sp"></span>${btn('Return to owner', 'undo', 'sm', 'tr.return', d)}${btn('Accept', 'check', 'sm green', 'tr.accept', d)}</div>` : '';
    const dropActs = !a.drop ? '' : V.trDrop === key
      ? `<div class="banner red" style="margin-top:12px">${ic('trash')}<span>${l.ps ? `Remove ${l.id} from the checklist? This cannot be undone.` : `Unlink ${l.id}? It is offered again in Add MRC line.`}</span>${btn('Cancel', '', 'sm ghost', 'tr.drop.x')}${btn(l.ps ? 'Remove line' : 'Unlink line', 'trash', 'sm red', 'tr.drop.ok', d)}</div>`
      : `<div class="row lacts"><span class="small muted">${l.ps ? 'Project-specific: can be removed until the record is submitted.' : 'Conditional: unlink it if it does not apply.'}</span><span class="sp"></span>${btn(l.ps ? 'Remove line' : 'Unlink line', 'trash', 'sm danger', 'tr.drop', d)}</div>`;
    const cms = l.comments.map(c => `<div class="msg">${av(c.who)}<div class="body"><div class="meta"><b>${esc(pname(c.who))}</b> · ${esc(c.kind || 'Comment')} · ${dt(c.at)}</div><p>${esc(c.text)}</p></div></div>`).join('') || '<p class="small muted">No comments yet.</p>';
    const hist = V.trHist !== key ? '' : (() => {
      const es = (t.log || []).filter(e => e.line === l.id);
      return es.length ? `<ul class="checks" style="margin-top:8px">${es.map((e, i) => `<li><span class="dot wait">${ic('clock')}</span><div style="flex:1"><b style="font-weight:600">${esc(pname(e.who))}</b> ${esc(e.action)}${e.reason ? `<small>${esc(e.reason)}</small>` : ''}<small>${dt(e.at)} · rev ${e.rev}</small>
        ${e.from || e.to ? (V.trChg === `${key}:${i}` ? `<small class="chg">${esc(e.from || '—')} → ${esc(e.to || '—')}</small>` : `<button type="button" class="link small" data-act="tr.chg" data-k="${key}:${i}">View changes</button>`) : ''}</div></li>`).join('')}</ul>`
        : '<p class="small muted" style="margin-top:8px">No history yet.</p>';
    })();
    return modal({
      form: 'tr.cmt', fid: key, wide: 1, title: esc(l.item), sub: `<span class="mono">${l.id}</span> · ${esc(l.cat)} · ${t.id} rev ${t.rev}`,
      body: `<div autofocus tabindex="-1"></div>
        ${banner(`${esc(nx.text)} ${nx.who && nx.who !== V.me ? actAs(nx.who) : ''}`, 'info', 'info')}
        ${l.returned ? banner(`<b>Returned by ${esc(pname(l.returned.by))}</b> · ${dt(l.returned.at)}: ${esc(l.returned.text)}`, '', 'undo') : ''}
        ${l.block ? banner(`<b>Blocked</b> by ${esc(pname(l.block.by))} · ${d8(l.block.at)}: ${esc(l.block.reason)}`, 'red', 'lock') : ''}
        ${l.rework.length ? `<div class="rwhist">${l.rework.map(r => `<div>${ic('undo')} Rev ${r.rev} · selected for rework by ${esc(pname(r.by))} · ${d8(r.at)}: ${esc(r.reason)}</div>`).join('')}</div>` : ''}
        ${props}
        <div class="hr"></div><div class="fsec">Evidence</div>${naBox}${evRows ? `<div class="stackv" style="gap:8px">${evRows}</div>` : l.na ? '' : '<p class="small muted">No evidence linked.</p>'}${ownerActs}${verActs}${dropActs}
        <div class="hr"></div><div class="fsec">Comments</div>${cms}
        ${a.comment ? `<div style="margin-top:10px">${txa('text', '', { rows: 2, ph: 'Add a comment', err: E('tr.cmt', 'text') })}<div class="row" style="margin-top:8px"><span class="sp"></span>${sbtn('Add comment', 'msg', 'sm')}</div></div>` : ''}
        <div class="hr"></div>${btn(V.trHist === key ? 'Hide activity history' : 'View activity history', 'clock', 'sm ghost', 'tr.hist', { k: key })}${hist}`,
      foot: `<span class="small muted">${esc(KIND.doc)} documents and module records only · read-only for everyone else</span><span class="sp"></span>${btn('Close', '', 'ghost', 'close')}`
    });
  });
  act('tr.line', d => { V.trDrop = null; open('tr.line', { id: d.id, line: d.line }); });
  act('tr.hist', d => { V.trHist = V.trHist === d.k ? null : d.k; V.trChg = null; });
  act('tr.chg', d => { V.trChg = V.trChg === d.k ? null : d.k; });
  form('tr.cmt', (v, d) => {
    const [id, ln] = d.fid.split(':');
    const t = R(id);
    const l = LN(t, ln);
    if (!l || !acc(t, l).comment) return {};
    if (!v.text) return { text: 'Write a comment.' };
    l.comments.push({ who: V.me, at: now(), text: v.text, kind: 'Comment' });
    tlog(t, 'commented on the line', { line: l.id, reason: v.text });
  });

  /* Owner: evidence, N/A, block, submit */
  const lineOf = d => { const t = R(d.id); return [t, LN(t, d.line)]; };
  act('tr.ev', d => { const [t, l] = lineOf(d); if (l && acc(t, l).work && !l.block) open('tr.ev', { id: t.id, line: l.id, src: 'doc' }); });
  act('tr.ev.src', d => { if (V.modal) V.modal.src = d.v; V.err = null; });
  modalView('tr.ev', m => {
    const t = R(m.id);
    const l = LN(t, m.line);
    const src = l.mod ? m.src || 'doc' : 'doc';
    const have = new Set(l.evidence.map(e => e.ref));
    const docs = DOCS.filter(x => x[3] === 'Released' && !have.has(x[0]));
    const err = E('tr.ev', 'ref');
    const tabs = l.mod ? `<div class="seg" style="margin-bottom:14px">${[['doc', 'Document Control'], ['mod', `${MODS[l.mod][0]} records`]].map(([k, label]) => `<button type="button" class="${src === k ? 'on' : ''}" data-act="tr.ev.src" data-v="${k}">${label}</button>`).join('')}</div>` : '';
    const pick = src === 'doc'
      ? fld('Released document', sel('ref', docs.map(x => [x[0], `${x[0]} · ${x[1]} · rev ${x[2]}`]), '', { blank: docs.length ? 'Choose a released document' : 'No released document left to link', err }), { req: 1, err, hint: 'Only released documents can be linked.' })
      : `<div class="opts">${MODS[l.mod][2].map(r => {
        const why = have.has(r[0]) ? 'Already linked.' : linkable(l.mod, r) ? '' : `Only ${MODS[l.mod][1].toLowerCase()} records can be linked. This one is ${r[2]}.`;
        return `<label class="opt ${why ? 'dis' : ''}" title="${esc(why)}"><input type="radio" name="ref" value="${r[0]}" ${why ? 'disabled' : ''}><span class="r"></span><div><span class="mono">${r[0]}</span> · ${esc(r[1])}<small>${esc(r[2])}${why ? ` · ${esc(why)}` : ''}</small></div></label>`;
      }).join('')}</div>${err ? `<div class="hint err">${esc(err)}</div>` : ''}`;
    return modal({
      form: 'tr.ev', title: 'Link evidence', sub: `<span class="mono">${l.id}</span> · ${esc(l.item)}`,
      body: `${tabs}${pick}${l.req === 'C' ? '<p class="small muted" style="margin-top:12px">Linking evidence resolves this conditional line as applying.</p>' : ''}`,
      foot: `<span class="sp"></span>${btn('Back', '', 'ghost', 'tr.line', { id: t.id, line: l.id })}${sbtn('Link evidence', 'link')}`
    });
  });
  form('tr.ev', v => {
    const m = V.modal;
    const t = R(m.id);
    const l = LN(t, m.line);
    if (!l || !acc(t, l).work || l.block) return {};
    const kind = l.mod && m.src === 'mod' ? l.mod : 'doc';
    if (!v.ref) return { ref: 'Pick the evidence to link.' };
    if (l.evidence.some(e => e.ref === v.ref)) return { ref: 'Already linked.' };
    if (kind === 'doc' && (!docOf(v.ref) || docOf(v.ref)[3] !== 'Released')) return { ref: 'Only released documents can be linked.' };
    if (kind !== 'doc' && (!modOf(kind, v.ref) || !linkable(kind, modOf(kind, v.ref)))) return { ref: 'This record cannot be linked.' };
    l.evidence.push({ ...evFrom(kind, v.ref), by: V.me, at: now() });
    if (l.status === 'Open') l.status = 'In Progress';
    tlog(t, 'linked evidence', { line: l.id, to: v.ref });
    back(t, l);
  });
  act('tr.ev.rm', d => {
    const [t, l] = lineOf(d);
    if (!l || !acc(t, l).work) return;
    const e = l.evidence.splice(+d.i, 1)[0];
    if (e) tlog(t, 'unlinked evidence', { line: l.id, from: e.ref, to: '' });
  });
  act('tr.na', d => {
    const [t, l] = lineOf(d);
    if (!l || !acc(t, l).work || l.locked || l.na) return;
    const n = l.evidence.length;
    prompt({
      title: 'Mark as Not Applicable', sub: `<span class="mono">${l.id}</span> · ${esc(l.item)}`, label: 'Justification', ph: 'Why this line does not apply to this transfer',
      submit: 'Mark N/A', icon: 'check', note: 'The verifier still checks the justification.',
      extra: n ? banner(`${n} linked evidence item${n > 1 ? 's are' : ' is'} unlinked first.`, '', 'risk') : '',
      onOk: txt => {
        if (l.evidence.length) tlog(t, 'unlinked evidence before marking N/A', { line: l.id, from: l.evidence.map(e => e.ref).join(', '), to: '' });
        l.evidence = [];
        l.na = { just: txt, by: V.me, at: now() };
        if (l.status === 'Open') l.status = 'In Progress';
        tlog(t, 'marked the line Not Applicable', { line: l.id, reason: txt });
        back(t, l);
      }
    });
  });
  act('tr.na.x', d => { const [t, l] = lineOf(d); if (l && acc(t, l).work && l.na) { l.na = null; tlog(t, 'cleared Not Applicable', { line: l.id }); } });
  act('tr.block', d => {
    const [t, l] = lineOf(d);
    if (!l || !acc(t, l).work || l.block) return;
    prompt({
      title: 'Block the line', sub: `<span class="mono">${l.id}</span> · ${esc(l.item)}`, label: 'Reason', ph: 'What is stopping the work', submit: 'Block line', icon: 'lock',
      onOk: txt => { tlog(t, 'blocked the line', { line: l.id, reason: txt, from: l.status, to: 'Blocked' }); l.block = { reason: txt, by: V.me, at: now() }; l.status = 'Blocked'; syncOutcome(t); back(t, l); }
    });
  });
  act('tr.unblock', d => { const [t, l] = lineOf(d); if (l && acc(t, l).work && l.block) { tlog(t, 'unblocked the line', { line: l.id, from: 'Blocked', to: 'In Progress' }); l.block = null; l.status = 'In Progress'; } });
  act('tr.lsubmit', d => {
    const [t, l] = lineOf(d);
    if (!l || !acc(t, l).work || gapOf(l)) return;
    tlog(t, 'submitted the line for verification', { line: l.id, from: l.status, to: 'Awaiting Verification' });
    l.status = 'Awaiting Verification';
    l.returned = null;
  });
  /* Verifier: accept (a recorded check, not an e-signature) or return with a comment */
  act('tr.accept', d => {
    const [t, l] = lineOf(d);
    if (!l || !acc(t, l).verify) return;
    l.status = 'Verified';
    l.verified = { by: V.me, at: now() };
    tlog(t, 'accepted the line', { line: l.id, from: 'Awaiting Verification', to: 'Verified' });
  });
  act('tr.return', d => {
    const [t, l] = lineOf(d);
    if (!l || !acc(t, l).verify) return;
    prompt({
      title: `Return ${l.id} to ${pname(l.owner)}`, sub: esc(l.item), label: 'Comment', ph: 'What the owner has to fix', submit: 'Return to owner', icon: 'undo',
      note: l.na ? 'The line loses its N/A: the owner revises the justification or works the line.' : 'The project manager is notified.',
      onOk: txt => {
        l.status = 'In Progress';
        l.returned = { by: V.me, at: now(), text: txt };
        if (l.na) l.na = null;
        l.comments.push({ who: V.me, at: now(), text: txt, kind: 'Returned' });
        tlog(t, 'returned the line to its owner', { line: l.id, reason: txt, from: 'Awaiting Verification', to: 'In Progress' });
        back(t, l);
      }
    });
  });
  /* Project manager, before sending: unlink a conditional line or remove a project-specific one */
  act('tr.drop', d => { V.trDrop = `${d.id}:${d.line}`; });
  act('tr.drop.x', () => { V.trDrop = null; });
  act('tr.drop.ok', d => {
    const [t, l] = lineOf(d);
    if (!l || !acc(t, l).drop) return;
    t.lines = t.lines.filter(x => x !== l);
    tlog(t, l.ps ? 'removed the project-specific line' : 'unlinked the conditional line', { line: l.id, reason: l.item });
    V.trDrop = null;
    close();
  });

  /* ======================================================
     Screen 7 · Submit for review (footer on the checklist)
     ====================================================== */
  act('tr.submit', d => {
    const t = R(d.id);
    if (!t || t.state !== 'MRC' || !isPM()) return;
    if (t.lines.some(l => l.status !== 'Verified')) { open('tr.notrev', { id: t.id }); return; }
    open('tr.reviewers', { id: t.id, picked: [] });
  });
  modalView('tr.notrev', m => {
    const t = R(m.id);
    const left = t.lines.filter(l => l.status !== 'Verified');
    return modal({
      form: 'tr.noop', title: 'Not ready for review yet', sub: `${left.length} line${left.length > 1 ? 's' : ''} left to verify`,
      body: checks(left.map(l => ['bad', `${l.id} · ${esc(l.item)}`, `${l.status}${l.owner ? ` · owner ${esc(pname(l.owner))}` : ' · no owner'}${l.sent ? '' : ' · not sent'}`])),
      foot: `<span class="small muted">Every line must be verified before the review</span><span class="sp"></span>${btn('Close', '', 'ghost', 'close')}`
    });
  });
  const touchesLine = (t, k) => t.lines.some(l => l.owner === k || l.verifier === k);
  modalView('tr.reviewers', m => {
    const t = R(m.id);
    const pm = pmK();
    const qa = rk('quality');
    const reg = rk('reg');
    const fixed = uniq([pm, qa, reg].filter(Boolean));
    const missingRoles = [qa ? '' : 'Quality Representative', reg ? '' : 'Regulatory Lead'].filter(Boolean);
    const label = k => (k === pm ? 'Project Manager' : k === qa ? 'QA Representative' : 'Regulatory Lead');
    const others = team().filter(k => !fixed.includes(k));
    const rows = fixed.map(k => `<div class="rvrow">${av(k, 30)}<div class="rvrow-who"><b>${k === V.me ? 'You' : esc(pname(k))} · ${label(k)}</b><small>${k === pm ? 'Chairs the review · always included' : 'Required · always selected'}</small></div>${tag('Included', 'lockd', 'lock')}</div>`).join('');
    return modal({
      form: 'tr.reviewers', title: 'Select reviewers', sub: `${t.id} rev ${t.rev} · every line is verified. The record type, details and lines lock once submitted.`,
      body: `${missingRoles.length ? banner(`Assign the ${andJoin(missingRoles)} in Design Planning → Responsibilities first: the review needs them.`, 'red', 'flag') : ''}
        <div class="rvlist" style="margin-top:0">${rows}</div>
        <div class="row" style="margin:16px 0 8px"><b style="font-weight:600">Other reviewers</b><span class="sp"></span>${others.length ? `<button type="button" class="link small" data-act="tr.rv.all">Select all</button>` : ''}</div>
        ${others.length ? picks('rv', others.map(k => [k, `${av(k, 22)} <b style="font-weight:600">${esc(pname(k))}</b> <span class="small muted">${esc(respOf(k).join(', ') || prole(k))}</span>`,
        k === indep() && touchesLine(t, k) ? 'Owns or verifies a line, so cannot review independently (REV-003).' : false]), m.picked || []) : '<p class="small muted">No one else is on the plan.</p>'}`,
      foot: foot('Sends the revision to the Design Transfer gate review', sbtn('Submit for review', 'send', 'dark', missingRoles.length ? need(false, `Assign the ${andJoin(missingRoles)} first.`) : null))
    });
  });
  act('tr.rv.all', () => {
    const t = R(V.modal.id);
    V.modal.picked = team().filter(k => ![pmK(), rk('quality'), rk('reg')].includes(k) && !(k === indep() && touchesLine(t, k)));
  });
  form('tr.reviewers', v => {
    const t = R(V.modal.id);
    if (!t || t.state !== 'MRC' || !isPM() || t.lines.some(l => l.status !== 'Verified') || !rk('quality') || !rk('reg')) return {};
    const picked = (v.rv || []).filter(k => team().includes(k) && !(k === indep() && touchesLine(t, k)));
    const rv = uniq([pmK(), rk('quality'), rk('reg'), ...picked]);
    t.state = 'Review';
    t.review = { at: now(), by: V.me, reviewers: rv, marks: {}, confirms: {}, comments: [], cseq: 0, risk: [], rework: {}, actions: [], aseq: 0 };
    tlog(t, 'submitted for review', { to: andJoin(rv.map(pname)) });
    close();
    save();
    location.hash = `tr/${t.id}/review`;
  });

  /* ======================================================
     Screen 8 · Review (gate review)
     ====================================================== */
  const lnRow = (t, l, on) => {
    const r = t.review;
    const amRev = r.reviewers.includes(V.me);
    const n = r.reviewers.filter(k => markedBy(t, k, l)).length;
    const ok = amRev ? markedBy(t, V.me, l) : n === r.reviewers.length;
    const rw = r.rework[l.id];
    const nC = r.comments.filter(c => c.line === l.id).length;
    return `<a class="lnrow ${on ? 'on' : ''}" href="#tr/${t.id}/review/${l.id}" ${on ? 'aria-current="true"' : ''}>
      ${rw ? `<span class="rvd rw" title="Selected for rework">${ic('undo')}</span>` : `<span class="rvd ${ok ? 'ok' : ''}" title="${ok ? 'Reviewed' : 'Not reviewed yet'}">${ok ? ic('check') : ''}</span>`}
      <span class="mono small">${l.id}</span><span class="lnt">${esc(l.item)}${l.reworked ? ` ${tag('Reworked', 'amber')}` : ''}</span>
      ${nC ? `<span class="small muted row" style="gap:3px;flex-wrap:nowrap">${ic('msg')}${nC}</span>` : ''}<span class="small muted" title="${n} of ${r.reviewers.length} reviewers marked it">${n}/${r.reviewers.length}</span></a>`;
  };
  const reviewList = t => {
    const r = t.review;
    const me = V.me;
    const amRev = r.reviewers.includes(me) && t.state === 'Review';
    const left = amRev ? myLeft(t, me) : 0;
    const first = t.lines.find(l => !markedBy(t, me, l));
    const strip = amRev ? `<div class="mystrip">${av(me, 34)}<div class="mt"><b>Your review</b><small>${confirmedK(t, me) ? `Confirmed ${dt(r.confirms[me].at)}. Final.` : left ? 'Open each line, comment if something needs action, and mark it reviewed. Then confirm your review.' : 'Every line is marked. Confirm your review in the footer.'}</small></div>
      <div class="mm">${meter((t.lines.length - left) / (t.lines.length || 1) * 100, confirmedK(t, me) ? 'ok' : 'acc')}<span class="small m">${t.lines.length - left} of ${t.lines.length}</span></div>
      <div class="row">${!confirmedK(t, me) && first ? go(left === t.lines.length ? 'Start reviewing' : 'Continue reviewing', 'eye', 'sm dark', `tr/${t.id}/review/${first.id}`) : ''}</div></div>` : '';
    const sum = card('Transfer summary', kv([
      ['Type', `${esc(t.type)} · rev ${t.rev}`], ['Title', esc(t.title)], ['Receiving site', esc(t.site)], ['Description', esc(t.desc)],
      ['Outputs in scope', ids(t.outputs)], ...(t.type === 'Pilot run' ? [['Planned quantity', `${t.qty} units`]] : []),
      ['Submitted for review', `${esc(pname(r.by))} · ${dt(r.at)}`]
    ]), tag('As saved on the record', 'lockd', 'lock'));
    return `${strip}${sum}${card('MRC lines', `<div class="lnlist">${t.lines.map(l => lnRow(t, l, false)).join('')}</div>`, '', 'Open a line to read its evidence, comment and mark it reviewed.')}`;
  };
  const reviewLine = (t, l) => {
    const r = t.review;
    const me = V.me;
    const i = t.lines.indexOf(l);
    const prev = t.lines[i - 1];
    const next = t.lines[i + 1];
    const amRev = t.state === 'Review' && r.reviewers.includes(me) && !confirmedK(t, me);
    const rw = r.rework[l.id];
    const d = { id: t.id, line: l.id };
    const cms = r.comments.filter(c => c.line === l.id);
    const nav = `<div class="row lnnav">${go('Back', 'chevl', 'sm ghost', `tr/${t.id}/review`)}<span class="sp"></span>
      ${prev ? go('Previous', 'chevl', 'sm', `tr/${t.id}/review/${prev.id}`) : ''}<span class="small m">${i + 1} of ${t.lines.length}</span>${next ? go('Next', 'chev', 'sm', `tr/${t.id}/review/${next.id}`) : ''}</div>`;
    const evRows = l.na ? `<div class="nabox"><b>Not Applicable</b> · ${esc(pname(l.na.by))}<p>${esc(l.na.just)}</p></div>`
      : l.evidence.map(e => `<div class="file evf"><span class="ic">${ic(e.kind === 'doc' ? 'doc' : 'gear')}</span><div><b>${esc(e.ref)}${e.rev ? ` · rev ${esc(e.rev)}` : ''}</b><small>${esc(e.title)} · ${esc(KIND[e.kind])}</small></div></div>`).join('') || '<p class="small muted">No evidence linked.</p>';
    const cmList = cms.map(c => {
      const ai = r.actions.find(a => a.src === `c:${c.id}`);
      return `<div class="msg">${av(c.who)}<div class="body"><div class="meta"><b>${esc(pname(c.who))}</b> · ${dt(c.at)} ${c.flag ? tag('Flag', 'red', 'flag') : ''}</div><p>${esc(c.text)}</p>
        <div class="row" style="margin-top:4px">${ai ? tag(`${ai.id} · ${ai.status}`, ai.status === 'Open' ? 'amber' : 'ok') : chairNow(t) ? btn('Create action item', 'plus', 'sm', 'tr.ai', { id: t.id, src: `c:${c.id}` }) : ''}</div></div></div>`;
    }).join('') || '<p class="small muted">No review comments yet.</p>';
    const bar = amRev
      ? `<form data-form="tr.rcmt" data-fid="${t.id}:${l.id}" novalidate class="revbar">${txa('text', '', { rows: 2, ph: 'Comment on this line', err: E('tr.rcmt', 'text') })}${E('tr.rcmt', 'text') ? `<div class="hint err">${esc(E('tr.rcmt', 'text'))}</div>` : ''}
          <div class="row" style="margin-top:8px"><label class="small row" style="gap:6px;cursor:pointer"><input type="checkbox" name="flag" value="1" class="cbx-n"> Needs action (flag)</label><span class="sp"></span>${sbtn('Comment', 'msg', 'sm')}
          ${markedBy(t, me, l) ? tag('Reviewed', 'ok', 'check') : btn('Mark as reviewed', 'check', 'sm green', 'tr.mark', d)}</div></form>`
      : chairNow(t) ? `<div class="revbar row">${rw ? `${tag('Selected for rework', 'amber', 'undo')}<span class="small">${esc(rw.reason)}</span><span class="sp"></span>${btn('Clear selection', 'x', 'sm ghost', 'tr.rw.x', d)}`
        : `<span class="small muted">As chair, send this line back to its owner in a new revision.</span><span class="sp"></span>${btn('Select for rework', 'undo', 'sm', 'tr.rw', d)}`}</div>`
        : `<p class="small muted revbar">${t.state !== 'Review' ? 'The review is closed. Read-only.' : r.reviewers.includes(me) ? 'You confirmed your review. Read-only.' : 'You are not a reviewer on this transfer. Read-only.'}${rw ? ` ${tag('Selected for rework', 'amber', 'undo')}` : ''}</p>`;
    return `${nav}<div class="revgrid"><div class="card" style="padding:10px"><div class="lnlist compact">${t.lines.map(x => lnRow(t, x, x === l)).join('')}</div></div>
      <div class="card"><div class="ch"><div><h3>${esc(l.item)}</h3><div class="desc"><span class="mono">${l.id}</span> · ${esc(l.cat)} · ${l.req === 'M' ? 'Mandatory' : 'Conditional'}</div></div>${st(l.status, 1)}</div>
        <div class="row" style="gap:5px;margin:-6px 0 12px">${lineTags(t, l)}</div>
        ${l.rework.length ? `<div class="rwhist">${l.rework.map(x => `<div>${ic('undo')} Rev ${x.rev} · rework by ${esc(pname(x.by))}: ${esc(x.reason)}</div>`).join('')}</div>` : ''}
        ${kv([['Owner', l.owner ? esc(pname(l.owner)) : '—'], ['Verifier', l.verifier ? esc(pname(l.verifier)) : '—'], ['Verified', l.verified ? `${esc(pname(l.verified.by))} · ${dt(l.verified.at)}` : '—']])}
        <div class="hr"></div><div class="fsec">Evidence</div><div class="stackv" style="gap:8px">${evRows}</div>
        ${l.comments.length ? `<div class="hr"></div><div class="fsec">MRC comments</div>${l.comments.map(c => `<div class="small" style="margin-top:6px"><b>${esc(pname(c.who))}</b> · ${esc(c.kind || 'Comment')} · ${d8(c.at)}: ${esc(c.text)}</div>`).join('')}` : ''}
        <div class="hr"></div><div class="fsec">Review comments</div>${cmList}
        <div class="hr"></div>${bar}</div></div>`;
  };
  const reviewersCard = t => {
    const r = t.review;
    const c = r.reviewers.filter(k => confirmedK(t, k)).length;
    return card('Reviewers', r.reviewers.map(k => {
      const n = t.lines.filter(l => markedBy(t, k, l)).length;
      const cf = r.confirms[k];
      return `<div class="sigrow">${who(k, esc(respOf(k).join(' · ') || prole(k)))}<div class="row" style="justify-content:flex-end;flex-wrap:nowrap">${cf ? tag(`Confirmed ${d8(cf.at)}`, 'ok', 'check') : `<span class="small m">${n}/${t.lines.length}</span>${t.state === 'Review' ? actAs(k) : ''}`}</div></div>`;
    }).join(''), tag(`${c} of ${r.reviewers.length}`, c === r.reviewers.length ? 'ok' : ''), 'Each reviewer marks every line reviewed, then confirms.');
  };
  const riskCard = t => {
    const r = t.review;
    const me = V.me;
    const mine = r.risk.find(a => a.who === me);
    const canAdd = t.state === 'Review' && riskRev(t) && !confirmedK(t, me) && !hasAI(t, `r:${me}`);
    const editing = canAdd && (!mine || V.trRiskEdit === t.id);
    const list = r.risk.filter(a => !(editing && a.who === me)).map(a => {
      const ai = r.actions.find(x => x.src === `r:${a.who}`);
      return `<div class="msg">${av(a.who)}<div class="body"><div class="meta"><b>${esc(pname(a.who))}</b> · ${d8(a.at)}</div><div style="margin-bottom:4px">${tag(esc(a.verdict), a.verdict === 'Acceptable' ? 'ok' : a.verdict === 'Not acceptable' ? 'red' : 'amber')}</div><p>${esc(a.text)}</p>
        <div class="row" style="margin-top:4px">${ai ? tag(`${ai.id} · ${ai.status}`, ai.status === 'Open' ? 'amber' : 'ok') : ''}${a.who === me && canAdd ? btn('Edit', 'pen', 'sm ghost', 'tr.risk.e', { id: t.id }) : ''}${chairNow(t) && a.verdict !== 'Acceptable' && !ai ? btn('Create action item', 'plus', 'sm', 'tr.ai', { id: t.id, src: `r:${a.who}` }) : ''}</div></div></div>`;
    }).join('');
    const formHtml = editing ? `<form data-form="tr.risk" data-fid="${t.id}" novalidate class="stackv">
        ${!mine && !myLeft(t, me) ? banner('Every line is marked. Add your risk assessment before you confirm.', 'info', 'risk') : ''}
        ${fld('Verdict', radios('verdict', VERDICTS, mine ? mine.verdict : ''), { req: 1, err: E('tr.risk', 'verdict') })}
        ${fld('Assessment', txa('text', mine ? mine.text : '', { rows: 3, ph: 'Production risks, residual risk and the risk file status', err: E('tr.risk', 'text') }), { req: 1, err: E('tr.risk', 'text') })}
        <div class="row"><span class="sp"></span>${mine ? btn('Cancel', '', 'sm ghost', 'tr.risk.x') : ''}${sbtn(mine ? 'Save assessment' : 'Add risk assessment', 'check', 'sm dark')}</div></form>` : '';
    const none = !list && !formHtml ? `<p class="small muted">No risk assessments yet.${riskTeam().length && t.state === 'Review' ? ` ${esc(andJoin(riskTeam().map(pname)))} adds one during the review.` : ''}</p>` : '';
    return card('Risk assessment', `${list}${formHtml}${none}`, '', riskRev(t) && canAdd ? 'You add one assessment. You can edit it until an action item is raised on it.' : '');
  };
  const actionsCard = t => {
    const r = t.review;
    const ch = chairNow(t);
    const src = a => (a.src.startsWith('c:') ? `comment on ${(r.comments.find(c => `c:${c.id}` === a.src) || {}).line || '—'}` : `risk assessment by ${pname(a.src.slice(2))}`);
    return card('Action items', r.actions.length ? r.actions.map(a => `<div class="sigrow"><div style="flex:1;min-width:0"><div class="row" style="gap:6px"><b style="font-weight:600">${a.id}</b>${tag(a.status, a.status === 'Open' ? 'amber' : a.status === 'Resolved' ? 'ok' : '')}</div>
        <div class="small" style="margin-top:4px">${esc(a.text)}</div><div class="small muted" style="margin-top:2px">Owner ${esc(pname(a.owner))} · from ${esc(src(a))}${a.note ? ` · ${esc(a.note)}` : ''}</div></div>
        ${ch && a.status === 'Open' ? `<div class="row" style="flex-wrap:nowrap">${btn('Resolve', 'check', 'sm', 'tr.ai.res', { id: t.id, ai: a.id })}${btn('Defer', 'clock', 'sm ghost', 'tr.ai.def', { id: t.id, ai: a.id })}</div>` : ''}</div>`).join('')
      : '<p class="small muted">No action items.</p>', t.state === 'Approval' || t.state === 'Approved' ? tag('Frozen', 'lockd', 'lock') : '',
    ch ? 'Create them from a flagged comment or a risk assessment that needs action.' : '');
  };
  const reviewView = (t, focus) => {
    if (!t.review) return empty('No review yet.');
    const l = focus ? LN(t, focus) : null;
    return `<div class="with-rail"><div class="stackv">${l ? reviewLine(t, l) : reviewList(t)}</div><div class="rail">${outcomeCard(t)}${reviewersCard(t)}${riskCard(t)}${actionsCard(t)}</div></div>`;
  };

  /* Review actions */
  form('tr.rcmt', (v, d) => {
    const [id, ln] = d.fid.split(':');
    const t = R(id);
    const l = LN(t, ln);
    if (!l || t.state !== 'Review' || !reviewers(t).includes(V.me) || confirmedK(t, V.me)) return {};
    if (!v.text) return { text: 'Write a comment.' };
    t.review.cseq += 1;
    const c = { id: `C${t.review.cseq}`, line: l.id, who: V.me, at: now(), text: v.text, flag: !!v.flag };
    t.review.comments.push(c);
    tlog(t, c.flag ? 'flagged the line in review' : 'commented in review', { line: l.id, reason: v.text });
  });
  act('tr.mark', d => {
    const [t, l] = lineOf(d);
    if (!l || t.state !== 'Review' || !reviewers(t).includes(V.me) || confirmedK(t, V.me) || markedBy(t, V.me, l)) return;
    (t.review.marks[V.me] ||= {})[l.id] = { at: now() };
    tlog(t, 'marked the line reviewed', { line: l.id });
    const nx = t.lines.slice(t.lines.indexOf(l) + 1).find(x => !markedBy(t, V.me, x)) || t.lines.find(x => !markedBy(t, V.me, x));
    return goTo(`tr/${t.id}/review${nx ? `/${nx.id}` : ''}`);
  });
  const doConfirm = t => { t.review.confirms[V.me] = { at: now() }; tlog(t, 'confirmed the review'); };
  act('tr.confirm', d => {
    const t = R(d.id);
    if (!t || t.state !== 'Review' || !reviewers(t).includes(V.me) || confirmedK(t, V.me) || myLeft(t, V.me)) return;
    const noRisk = riskRev(t) && !t.review.risk.some(a => a.who === V.me);
    confirmBox({
      title: noRisk ? 'Risk assessment missing' : 'Confirm your review?',
      body: noRisk ? 'You are on the Risk team and have not added a risk assessment for this transfer. Confirming is final: you can no longer add one.' : 'Confirming is final. You can no longer comment on or mark lines in this review.',
      ok: noRisk ? 'Confirm without it' : 'Confirm my review', icon: 'check', kind: noRisk ? 'dark' : 'green', onOk: () => doConfirm(t)
    });
  });
  act('tr.risk.e', d => { V.trRiskEdit = d.id; V.err = null; });
  act('tr.risk.x', () => { V.trRiskEdit = null; V.err = null; });
  form('tr.risk', (v, d) => {
    const t = R(d.fid);
    if (!t || t.state !== 'Review' || !riskRev(t) || confirmedK(t, V.me) || hasAI(t, `r:${V.me}`)) return {};
    const e = {};
    if (!VERDICTS.some(x => x[0] === v.verdict)) e.verdict = 'Choose a verdict.';
    if (!v.text) e.text = 'Write the assessment.';
    if (Object.keys(e).length) return e;
    const mine = t.review.risk.find(a => a.who === V.me);
    if (mine) Object.assign(mine, { verdict: v.verdict, text: v.text, at: now() });
    else t.review.risk.push({ who: V.me, verdict: v.verdict, text: v.text, at: now() });
    V.trRiskEdit = null;
    tlog(t, mine ? 'edited the risk assessment' : 'added a risk assessment', { to: v.verdict, reason: v.text });
  });
  act('tr.rw', d => {
    const [t, l] = lineOf(d);
    if (!l || !chairNow(t)) return;
    prompt({
      title: `Select ${l.id} for rework`, sub: esc(l.item), label: 'Reason', ph: 'What the owner has to change', submit: 'Select for rework', icon: 'undo',
      note: 'The line goes back to its owner when you reopen the selected lines.',
      onOk: txt => { t.review.rework[l.id] = { reason: txt, by: V.me, at: now() }; tlog(t, 'selected the line for rework', { line: l.id, reason: txt }); syncOutcome(t); }
    });
  });
  act('tr.rw.x', d => { const [t, l] = lineOf(d); if (l && chairNow(t) && t.review.rework[l.id]) { delete t.review.rework[l.id]; tlog(t, 'cleared the rework selection', { line: l.id }); } });
  /* Rework never mutates the sealed revision: it is kept, and the lines move to a new one */
  const reopen = t => {
    const sel_ = t.review.rework;
    const which = Object.keys(sel_);
    t.revisions.push({ rev: t.rev, sealedAt: now(), sealedBy: V.me, lines: clone(t.lines), review: clone(t.review), outcome: t.outcome });
    tlog(t, 'reopened the selected lines into a new revision', { from: `rev ${t.rev}`, to: `rev ${t.rev + 1} · ${which.join(', ')}` });
    t.lines.forEach(l => {
      const s = sel_[l.id];
      l.reworked = !!s;
      if (!s) return;
      l.rework.push({ rev: t.rev, reason: s.reason, by: s.by, at: s.at });
      Object.assign(l, { status: 'In Progress', verified: null, returned: null });
    });
    t.rev += 1;
    t.state = 'MRC';
    t.review = null;
    t.approval = null;
    if (t.outcome === 'Ready') t.outcome = 'Pending';
  };
  act('tr.reopen', d => {
    const t = R(d.id);
    if (!t || !chairNow(t)) return;
    const which = Object.keys(t.review.rework);
    if (!which.length) return;
    confirmBox({
      title: `Reopen ${which.length} selected line${which.length > 1 ? 's' : ''}?`,
      body: `Rev ${t.rev} is sealed as it stands. ${esc(andJoin(which))} move to rev ${t.rev + 1} and go back to their owners. They must be verified again before the next submission.`,
      ok: 'Reopen selected lines', icon: 'undo', onOk: () => { reopen(t); save(); location.hash = `tr/${t.id}/mrc`; }
    });
  });
  /* Action items: created by the chair from a flagged comment or a risk assessment that needs action */
  act('tr.ai', d => {
    const t = R(d.id);
    if (!t || !chairNow(t) || hasAI(t, d.src)) return;
    const c = d.src.startsWith('c:') ? t.review.comments.find(x => `c:${x.id}` === d.src) : null;
    const a = d.src.startsWith('r:') ? t.review.risk.find(x => `r:${x.who}` === d.src) : null;
    open('tr.ai', { id: t.id, src: d.src, text: c ? c.text : a ? a.text : '', owner: c ? (LN(t, c.line) || {}).owner || '' : a ? a.who : '' });
  });
  modalView('tr.ai', m => modal({
    form: 'tr.ai', title: 'Create action item', sub: `${m.id} · from ${m.src.startsWith('c:') ? 'a review comment' : 'a risk assessment'}`,
    body: `<div class="fields">${fld('Action', txa('text', m.text, { rows: 3, err: E('tr.ai', 'text') }), { req: 1, full: 1, err: E('tr.ai', 'text') })}
      ${fld('Owner', sel('owner', team().map(k => [k, `${pname(k)} · ${respOf(k).join(', ') || prole(k)}`]), m.owner, { blank: 'Choose', err: E('tr.ai', 'owner') }), { req: 1, err: E('tr.ai', 'owner') })}</div>`,
    foot: foot('Resolve or defer it before sending for approval', sbtn('Create action item', 'plus'))
  }));
  form('tr.ai', v => {
    const m = V.modal;
    const t = R(m.id);
    if (!t || !chairNow(t) || hasAI(t, m.src)) return {};
    const e = {};
    if (!v.text) e.text = 'Describe the action.';
    if (!team().includes(v.owner)) e.owner = 'Choose the owner.';
    if (Object.keys(e).length) return e;
    t.review.aseq += 1;
    const a = { id: `AI-${t.review.aseq}`, text: v.text, owner: v.owner, src: m.src, status: 'Open', by: V.me, at: now(), note: '' };
    t.review.actions.push(a);
    tlog(t, 'created an action item', { to: `${a.id} · ${pname(a.owner)}`, reason: a.text });
    close();
  });
  act('tr.ai.res', d => {
    const t = R(d.id);
    const a = t && t.review && t.review.actions.find(x => x.id === d.ai);
    if (!a || !chairNow(t) || a.status !== 'Open') return;
    prompt({
      title: `Resolve ${a.id}`, sub: esc(a.text), label: 'Resolution', ph: 'What was done', submit: 'Resolve', icon: 'check',
      onOk: txt => { Object.assign(a, { status: 'Resolved', note: txt, doneBy: V.me, doneAt: now() }); tlog(t, 'resolved the action item', { to: a.id, reason: txt }); }
    });
  });
  act('tr.ai.def', d => {
    const t = R(d.id);
    const a = t && t.review && t.review.actions.find(x => x.id === d.ai);
    if (a && chairNow(t) && a.status === 'Open') open('tr.defer', { id: t.id, ai: a.id, text: a.text });
  });
  modalView('tr.defer', m => modal({
    form: 'tr.defer', title: `Defer ${m.ai}`, sub: esc(m.text),
    body: `<div class="stackv">${fld('Reason', txa('reason', '', { rows: 3, ph: 'Why it can wait until after the transfer', err: E('tr.defer', 'reason') }), { req: 1, err: E('tr.defer', 'reason') })}
      <div><label class="opt"><input type="checkbox" name="noimpact" value="1"><span class="r box"></span><div>This item does not affect the product<small>Only items that don't affect the product can be deferred.</small></div></label>${E('tr.defer', 'noimpact') ? `<div class="hint err">${esc(E('tr.defer', 'noimpact'))}</div>` : ''}</div></div>`,
    foot: foot('', sbtn('Defer', 'clock'))
  }));
  form('tr.defer', v => {
    const m = V.modal;
    const t = R(m.id);
    const a = t && t.review && t.review.actions.find(x => x.id === m.ai);
    if (!a || !chairNow(t) || a.status !== 'Open') return {};
    const e = {};
    if (!v.reason) e.reason = 'Give the reason.';
    if (!v.noimpact) e.noimpact = 'Only items that don\'t affect the product can be deferred.';
    if (Object.keys(e).length) return e;
    Object.assign(a, { status: 'Deferred', note: v.reason, doneBy: V.me, doneAt: now() });
    tlog(t, 'deferred the action item', { to: a.id, reason: v.reason });
    close();
  });
  /* Send for approval: the chair, after confirming their own review, with no line selected for rework, not on Hold */
  act('tr.toappr', d => {
    const t = R(d.id);
    if (!t || t.state !== 'Review' || !isPM() || !confirmedK(t, V.me) || Object.keys(t.review.rework).length || t.outcome === 'Hold') return;
    if (sendChecks(t).some(c => c[0] === 'bad')) { open('tr.notappr', { id: t.id }); return; }
    const ap = apprList();
    confirmBox({
      title: 'Send the review for approval?',
      body: `The record, its lines and the action items freeze. ${esc(andJoin(ap.map(pname)))} sign under 21 CFR Part 11, with ${esc(pname(pmK()))} last. The last signature approves ${t.id}.`,
      ok: 'Send for approval', icon: 'arrow',
      onOk: () => { t.state = 'Approval'; t.approval = { at: now(), by: V.me, approvers: ap, signs: [] }; tlog(t, 'sent the review for approval', { to: andJoin(ap.map(pname)) }); save(); location.hash = `tr/${t.id}/approval`; }
    });
  });
  modalView('tr.notappr', m => {
    const t = R(m.id);
    const c = sendChecks(t);
    return modal({ form: 'tr.noop', title: 'Review not ready for approval', sub: `${c.filter(x => x[0] === 'bad').length} open check(s)`, body: checks(c), foot: `<span class="sp"></span>${btn('Close', '', 'ghost', 'close')}` });
  });

  /* ======================================================
     Screen 9 · Approval
     ====================================================== */
  const canSign = t => !!t && t.state === 'Approval' && t.approval.approvers.includes(V.me) && !signOf(t, V.me)
    && !(isPM() && t.approval.approvers.some(k => k !== V.me && !signOf(t, k)));
  const signRow = (t, k) => {
    const s = signOf(t, k);
    const chips = respOf(k).filter(x => x !== prole(k)).map(x => tag(esc(x))).join('');
    const others = t.approval ? t.approval.approvers.filter(x => x !== k && !signOf(t, x)) : [];
    const pmWait = isPM(k) && others.length;
    const action = s ? st('Approved', 1) : t.state !== 'Approval' ? ''
      : k === V.me ? btn('Sign', 'pen', 'sm dark', 'tr.sign', { id: t.id }, pmWait ? need(false, `The project manager signs last. Waiting on ${andJoin(others.map(pname))}.`) : null)
        : `${tag(pmWait ? 'Signs last' : 'Pending', 'amber')}${pmWait ? '' : actAs(k)}`;
    return `<div class="sigrow"><div style="min-width:0">${who(k, s ? `${esc(s.meaning)} · ${dt(s.at)}${s.note ? ` · ${esc(s.note)}` : ''}` : esc(prole(k)))}${chips ? `<div class="row" style="gap:4px;margin:6px 0 0 38px">${chips}</div>` : ""}</div><div class="row" style="flex-wrap:nowrap">${action}</div></div>`;
  };
  const approvalView = t => {
    const a = t.approval;
    const ap = a ? a.approvers : apprList();
    const r = t.review;
    const ais = r ? r.actions : [];
    const overview = card('Approval overview', kv([
      ['Record', `${t.id} · ${esc(t.type)} · rev ${t.rev}`], ['Title', esc(t.title)], ['Receiving site', esc(t.site)],
      ['Transfer outcome', st(t.outcome, 1)],
      ['Review', r ? `${r.reviewers.length} reviewers confirmed · submitted by ${esc(pname(r.by))} ${d8(r.at)}` : '—'],
      ['Risk assessment', r && r.risk.length ? r.risk.map(x => `${esc(pname(x.who))}: ${esc(x.verdict)}`).join(' · ') : 'None recorded'],
      ['Action items', ais.length ? `${ais.filter(x => x.status === 'Resolved').length} resolved · ${ais.filter(x => x.status === 'Deferred').length} deferred` : 'None'],
      ['Sent for approval', a ? `${esc(pname(a.by))} · ${dt(a.at)}` : '—'],
      ['Handover package', t.pkg ? `Frozen as <b>${esc(t.pkg.name)}</b> · ${dt(t.pkg.at)}` : `Freezes as <b>${pkgName(t)}</b> on the last signature`]
    ]), t.state === 'Approved' ? tag('Locked', 'lockd', 'lock') : st(stateLabel(t), 1));
    const outs = (t.pkg ? t.pkg.outputs : t.outputs.map(id => { const o = rec(id); return { id, title: o ? o.title : '', identity: o ? o.identity : '' }; }));
    const pkg = card(t.pkg ? 'Frozen outputs' : 'Outputs to freeze', `<table class="tbl compact"><thead><tr><th>Output</th><th>Title</th><th>Version</th></tr></thead><tbody>${outs.map(o => `<tr><td>${idc(o.id)}</td><td>${esc(o.title)}</td><td class="mono small">${esc(o.identity)}</td></tr>`).join('')}</tbody></table>`, t.pkg ? btn('Export', 'dl', 'sm', 'tr.export', { id: t.id }) : '');
    const n = a ? a.signs.length : 0;
    const signoff = card('Approver sign-off', `${a ? `<p class="small muted" style="margin-bottom:4px">Each approver signs once with a meaning and their password. ${esc(pname(pmK()))} signs last; the last signature approves the record.</p>` : '<p class="small muted" style="margin-bottom:4px">From the project\'s core team until the review is sent for approval.</p>'}
      ${ap.map(k => signRow(t, k)).join('') || '<p class="small muted">No approvers assigned yet.</p>'}
      ${t.state === 'Approval' && !ap.includes(V.me) ? '<p class="small muted" style="margin-top:10px">You are not an approver for this transfer. Only the approvers listed above can sign.</p>' : ''}`,
    a ? tag(`${n} of ${ap.length} signed`, n === ap.length ? 'ok' : '') : '');
    return `<div class="with-rail"><div class="stackv">${overview}${pkg}</div><div class="rail">${signoff}</div></div>`;
  };
  act('tr.sign', d => { const t = R(d.id); if (canSign(t)) open('tr.sign', { id: t.id }); });
  modalView('tr.sign', m => {
    const t = R(m.id);
    const last = t.approval.approvers.filter(k => !signOf(t, k)).length === 1;
    return modal({
      form: 'tr.sign', title: `Sign ${t.id}`, sub: `${esc(t.type)} · ${esc(t.title)} · rev ${t.rev}`,
      body: `<div class="stackv">
        ${fld('Meaning of signature', sel('meaning', MEANINGS.map(x => [x, x === 'Approval' ? 'Approval — I approve this transfer' : x === 'Review' ? 'Review — I have reviewed this transfer' : 'Responsibility — I am responsible for this content']), 'Approval'))}
        ${fld('Enter your password to sign', inp('pw', '', { type: 'password', ph: 'Password', err: E('tr.sign', 'pw'), attrs: 'autofocus' }), { req: 1, err: E('tr.sign', 'pw') })}
        ${isPM() ? fld('Notes', txa('note', '', { rows: 2, ph: 'Optional notes recorded with your approval' }), { hint: 'Only the project manager records notes.' }) : ''}
        <div class="manifest">${av(V.me, 26)}<div><b>${esc(pname(V.me))}</b> · ${esc(prole(V.me))}<br><span class="muted">${dt(now())}</span>${last ? `<div class="small" style="margin-top:4px">Last signature · approves ${t.id} and freezes ${pkgName(t)}.</div>` : ''}</div></div>
      </div>`,
      foot: foot('21 CFR Part 11 electronic signature', sbtn(last ? 'Sign and approve' : 'Sign', 'pen'))
    });
  });
  const approveRec = t => {
    t.state = 'Approved';
    t.approvedAt = now();
    t.pkg = { name: pkgName(t), at: now(), outputs: t.outputs.map(id => { const o = rec(id); return { id, title: o ? o.title : '', identity: o ? o.identity : '' }; }) };
    tlog(t, 'approved the transfer record: last signature');
    tlog(t, 'froze the handover package', { to: t.pkg.name });
    if (t.type === 'Retransfer' && t.supersedes) { const p = R(t.supersedes); if (p) p.supersededBy = t.id; }
    const closes = t.type === 'Full' || (t.type === 'Partial' && eligible().every(o => coveredIn(o.id)));
    if (closes && !transferred()) {
      t.closedStage = true;
      if (S.stages.transfer.status !== 'Approved') approveStage('transfer');
      S.pms.since = S.pms.since || now();
    }
  };
  form('tr.sign', v => {
    const t = R(V.modal.id);
    if (!canSign(t)) return {};
    if (!v.pw) return { pw: 'Enter your password to sign.' };
    const meaning = MEANINGS.includes(v.meaning) ? v.meaning : 'Approval';
    t.approval.signs.push({ who: V.me, meaning, at: now(), note: isPM() ? v.note || '' : '' });
    tlog(t, `signed (${meaning})`, { reason: isPM() ? v.note || '' : '' });
    close();
    if (t.approval.approvers.every(k => signOf(t, k))) approveRec(t);
  });

  /* ======================================================
     Record route: #tr/<id>[/<view>[/<line>]] and ?view= ?line= ?lineName=
     Deep links open the record, view and line, then clear themselves.
     ====================================================== */
  const focusInline = app => {
    if (!V.trFocus) return;
    V.trFocus = false;
    const el = app.querySelector('.inl-form .in');
    if (!el) return;
    el.focus();
    if (el.tagName !== 'SELECT' && el.type !== 'number') { const n = el.value.length; try { el.setSelectionRange(n, n); } catch { /* not a text field */ } }
  };
  view('tr', p => {
    const raw = p.join('/');
    const [path, qs = ''] = raw.split('?');
    const [id = '', vw = '', ln = ''] = path.split('/');
    const t = R(id);
    if (!t) return { main: `${head('Transfer record not found', `<b>${PROJECT.code}</b>`, '', '<a href="#transfer">Design Transfer</a>')}${empty(`There is no transfer record ${esc(id)}.`, go('Back to Design Transfer', 'truck', 'dark', 'transfer'))}` };
    const q = new URLSearchParams(qs);
    const byName = q.get('lineName');
    const lineQ = q.get('line') || ln || (byName ? (t.lines.find(l => l.item.toLowerCase() === byName.toLowerCase()) || {}).id || '' : '');
    let v = q.get('view') || vw;
    /* A line link without a view opens where the line lives: the checklist, or the review once it is frozen */
    if (!v && lineQ && LN(t, lineQ)) v = !lockOf(t, 'mrc') ? 'mrc' : t.state === 'Review' ? 'review' : '';
    if (!TABS.some(x => x[0] === v) || lockOf(t, v)) v = landing(t);
    /* Full: every eligible output is in scope, linked automatically while the record is open */
    if (t.state === 'Open' && t.type === 'Full') { const all = eligible().map(o => o.id); if (all.join() !== t.outputs.join()) { t.outputs = all; save(); } }
    if (syncOutcome(t)) save();
    (V.trMem ||= {})[t.id] = { view: v, at: Date.now() };
    const focus = v === 'review' && lineQ && LN(t, lineQ) ? lineQ : '';
    const canon = `tr/${t.id}/${v}${focus ? `/${focus}` : ''}`;
    let cur = '';
    try { cur = decodeURIComponent(location.hash.slice(1)); } catch { cur = location.hash.slice(1); }
    if (cur !== canon) { try { history.replaceState(null, '', `#${canon}`); } catch { /* ignore */ } }
    V.params = canon.split('/').slice(1);
    if (lineQ && !focus && LN(t, lineQ) && !V.modal) V.modal = { kind: 'tr.line', id: t.id, line: lineQ };
    const body = v === 'record' ? recordView(t) : v === 'mrc' ? mrcView(t) : v === 'review' ? reviewView(t, focus) : approvalView(t);
    return { main: `${recHead(t, v)}${banners(t)}${body}${footer(t, v)}`, after: focusInline };
  }, 'transfer', 'Transfer record');

  /* Inline edits: Esc cancels, Ctrl+Enter saves a description. Record cards open with Enter. */
  document.addEventListener('keydown', e => {
    const f = e.target.closest && e.target.closest('form.inl-form');
    if (f) {
      if (e.key === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); V.trEdit = null; V.err = null; render(); }
      else if (e.key === 'Enter' && (e.ctrlKey || e.metaKey) && e.target.tagName === 'TEXTAREA') { e.preventDefault(); f.requestSubmit(); }
      return;
    }
    if (e.key === 'Enter' && e.target.matches && e.target.matches('.trcard')) { e.preventDefault(); location.hash = `tr/${e.target.dataset.id}`; }
  }, true);

  /* ---------- Tour aliases (screens/<id>.html) ---------- */
  const toRec = view_ => () => { const t = current(); if (t) { V.route = 'tr'; V.params = [t.id, view_]; } };
  alias('transfer-overview', 'transfer');
  alias('transfer-readiness', 'transfer', toRec('mrc'));
  alias('transfer-freeze', 'transfer', toRec('approval'));
  alias('transfer-approval', 'transfer', toRec('approval'));

  /* ======================================================
     Demo data (fictional), used by modules/demo.js and the sample project.
     records  — TR-001 in its readiness checklist, part-way through
     review   — every line verified, the gate review part-way
     approval — every reviewer confirmed, outcome Ready, Quality has signed
     approved — approved and the package frozen
     ====================================================== */
  /* id: [owner, verifier, due in days, status at the records level, evidence, extra] */
  const DEMO_PLAN = {
    L01: ['TB', 'LO', 5, 'Verified', ['equipment:EQ-0121', 'equipment:EQ-0112']],
    L02: ['RK', 'LO', 5, 'Verified', ['equipment:EQ-0118', 'doc:DOC-0533']],
    L03: ['TB', 'LO', 6, 'Verified', ['doc:DOC-0530']],
    L04: ['TB', 'LO', 8, 'Verified', ['doc:DOC-0531']],
    L05: ['TB', 'LO', 10, 'Awaiting Verification', ['doc:DOC-0532']],
    L06: ['RK', 'LO', 7, 'In Progress', ['doc:DOC-0228'], { ret: 'WI-12 is linked at an obsolete revision. Link SOP-230 rev B instead.' }],
    L07: ['TB', 'LO', 12, 'In Progress', []],
    L08: ['MC', 'LO', 6, 'Verified', ['supplier:SUP-031', 'supplier:SUP-044']],
    L09: ['RK', 'LO', 9, 'Blocked', ['training:TRN-221'], { block: 'Waiting on the SOP-224 training session for the night shift.' }],
    L10: ['LO', 'TB', 8, 'Open', []],
    L11: ['MC', 'SO', 10, 'Awaiting Verification', ['doc:DOC-0470']],
    L13: ['TB', 'DW', 4, 'Verified', ['doc:DOC-0301']],
    L14: ['RK', 'DW', 0, 'Open', [], { unsent: 1 }],
    L15: ['', '', 0, 'Open', [], { unsent: 1 }],
    L17: ['MC', 'TB', 6, 'Verified', ['doc:DOC-0575'], { added: 1 }],
    L20: ['MC', 'LO', 0, 'Open', [], { unsent: 1 }]
  };
  const DEMO_DONE = { L06: ['doc:DOC-0230'], L07: ['doc:DOC-0570'], L09: ['training:TRN-221', 'training:TRN-224'], L10: ['doc:DOC-0550'], L14: ['doc:DOC-0545'], L15: ['doc:DOC-0560'], L20: ['doc:DOC-0565'] };
  const DEMO_FILL = { L15: ['LO', 'TB'] };
  const demoTransfer = (level, st0) => {
    const at = h => new Date(Date.now() + h * 3600000).toISOString();
    const day = n => new Date(Date.now() + n * 86400000).toISOString().slice(0, 10);
    const full = level !== 'records';
    const pm = (st0.plan && st0.plan.roles && st0.plan.roles.pm) || 'PN';
    const entries = [];
    const add = (h, by, action, o = {}) => entries.push({ at: at(h), who: by, rev: 1, action, line: o.line || '', reason: o.reason || '', from: o.from || '', to: o.to || '' });
    const t = {
      id: 'TR-001', rev: 1, type: 'Full', title: 'VP-200 release to Line 3',
      desc: 'Transfer of the approved VP-200 design to Line 3, including firmware 2.4.1, pairing service 1.3.0 and labeling rev B.',
      site: 'Site A · Line 3', qty: null, change: '', supersedes: '', by: pm, at: at(-240), state: 'MRC',
      outputs: st0.outputs.filter(o => o.status === 'Approved').map(o => o.id), lines: [], outcome: 'Pending', hold: null, review: null, approval: null,
      revisions: [], log: [], approvedAt: null, pkg: null
    };
    add(-240, pm, 'created the transfer record', { to: 'Full' });
    add(-236, pm, 'proceeded to MRC: checklist generated', { to: `${Object.keys(DEMO_PLAN).length - 1} lines` });
    MRC.forEach(x => {
      const p = DEMO_PLAN[x.id];
      if (!p) return;
      const [o, ver, due, status, ev, ex = {}] = p;
      const l = mkLine(x, reqFor(x, 'Full'));
      const fill = full && DEMO_FILL[x.id] ? DEMO_FILL[x.id] : [o, ver];
      l.owner = fill[0];
      l.verifier = fill[1];
      l.due = full ? day(due || 9) : due ? day(due) : '';
      if (ex.added) { l.addedAt = at(-230); add(-230, pm, 'added the conditional line', { line: x.id }); }
      if (full || !ex.unsent) { l.sent = { by: pm, at: at(-200) }; add(-200, pm, 'sent the line to its owner: owner, verifier and due date fixed', { line: x.id, to: pname(l.owner) }); }
      const evs = full ? DEMO_DONE[x.id] || ev : ev;
      l.evidence = evs.map(s => { const [k, r] = s.split(':'); return { ...evFrom(k, r), by: l.owner, at: at(-150) }; });
      evs.forEach(s => add(-150, l.owner, 'linked evidence', { line: x.id, to: s.split(':')[1] }));
      l.status = full ? 'Verified' : status;
      if (l.status === 'Verified') {
        l.verified = { by: l.verifier, at: at(-90) };
        add(-120, l.owner, 'submitted the line for verification', { line: x.id, from: 'In Progress', to: 'Awaiting Verification' });
        add(-90, l.verifier, 'accepted the line', { line: x.id, from: 'Awaiting Verification', to: 'Verified' });
      }
      if (l.status === 'Awaiting Verification') add(-30, l.owner, 'submitted the line for verification', { line: x.id, from: 'In Progress', to: 'Awaiting Verification' });
      if (!full && ex.ret) {
        l.returned = { by: l.verifier, at: at(-20), text: ex.ret };
        l.comments.push({ who: l.verifier, at: at(-20), text: ex.ret, kind: 'Returned' });
        add(-40, l.owner, 'submitted the line for verification', { line: x.id, from: 'In Progress', to: 'Awaiting Verification' });
        add(-20, l.verifier, 'returned the line to its owner', { line: x.id, reason: ex.ret, from: 'Awaiting Verification', to: 'In Progress' });
      }
      if (!full && ex.block) { l.block = { reason: ex.block, by: l.owner, at: at(-10) }; add(-10, l.owner, 'blocked the line', { line: x.id, reason: ex.block, from: 'In Progress', to: 'Blocked' }); }
      t.lines.push(l);
    });
    if (full) {
      const rv = uniq([pm, 'LO', 'SO', 'TB', 'DW']);
      const allIn = level !== 'review';
      t.state = 'Review';
      t.review = { at: at(-48), by: pm, reviewers: rv, marks: {}, confirms: {}, comments: [], cseq: 1, risk: [], rework: {}, actions: [], aseq: 0 };
      add(-48, pm, 'submitted for review', { to: andJoin(rv.map(pname)) });
      const mark = (k, n) => { t.review.marks[k] = Object.fromEntries(t.lines.slice(0, n).map(l => [l.id, { at: at(-40) }])); };
      const n = t.lines.length;
      mark('LO', n);
      mark('TB', allIn ? n : 9);
      mark('DW', allIn ? n : 6);
      mark('SO', allIn ? n : 0);
      mark(pm, allIn ? n : 0);
      t.review.confirms.LO = { at: at(-30) };
      add(-30, 'LO', 'confirmed the review');
      t.review.comments.push({ id: 'C1', line: 'L09', who: 'TB', at: at(-36), text: 'Confirm the training records cover the night shift before release.', flag: true });
      add(-36, 'TB', 'flagged the line in review', { line: 'L09', reason: 'Confirm the training records cover the night shift before release.' });
      if (allIn) {
        rv.forEach(k => { t.review.confirms[k] ||= { at: at(-20) }; });
        t.review.risk.push({ who: 'DW', verdict: 'Acceptable', text: 'The process FMEA covers Line 3. No new production risks; residual risk is unchanged.', at: at(-26) });
        t.review.actions.push({ id: 'AI-1', text: 'Attach the night shift training records to L09.', owner: 'RK', src: 'c:C1', status: 'Resolved', by: pm, at: at(-18), note: 'TRN-224 records for the night shift linked.', doneBy: pm, doneAt: at(-12) });
        t.review.aseq = 1;
        add(-18, pm, 'created an action item', { to: 'AI-1 · Ravi Kumar' });
        add(-12, pm, 'resolved the action item', { to: 'AI-1', reason: 'TRN-224 records for the night shift linked.' });
        add(-10, pm, 'set the transfer outcome', { from: 'Pending', to: 'Ready' });
        t.outcome = 'Ready';
        const ap = uniq([...uniq(['LO', ...((st0.cfg.transfer && st0.cfg.transfer.approvers) || [])]).filter(k => k !== pm), pm]);
        t.state = 'Approval';
        t.approval = { at: at(-6), by: pm, approvers: ap, signs: [{ who: 'LO', meaning: 'Approval', at: at(-2), note: '' }] };
        add(-6, pm, 'sent the review for approval', { to: andJoin(ap.map(pname)) });
        add(-2, 'LO', 'signed (Approval)');
      }
    }
    if (level === 'approved') {
      t.approval.signs = t.approval.approvers.map(k => t.approval.signs.find(s => s.who === k) || { who: k, meaning: 'Approval', at: at(-1), note: '' });
      t.state = 'Approved';
      t.approvedAt = at(-1);
      t.closedStage = true;
      t.pkg = { name: pkgName(t), at: at(-1), outputs: t.outputs.map(id => { const o = st0.outputs.find(x => x.id === id) || {}; return { id, title: o.title || '', identity: o.identity || '' }; }) };
      add(-1, pm, 'approved the transfer record: last signature');
      add(-1, pm, 'froze the handover package', { to: t.pkg.name });
    }
    t.log = entries.sort((a, b) => b.at.localeCompare(a.at));
    return { seq: 1, records: [t] };
  };
  DC.transferDemo = level => { S.transfer = demoTransfer(level, S); };
  /* The sample project's transfer: TR-001 part-way through its checklist */
  UI.sample.transfer = demoTransfer('records', UI.sample);
})();
