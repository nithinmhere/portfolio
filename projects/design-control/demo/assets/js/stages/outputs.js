/* ==========================================================
   Stage 3 — Design Outputs
   Same gate workflow and screens as Design Inputs. The gate moves
   through five states, shown as the status badge and the status
   bar at the top of every outputs page:

     Open         Design Inputs is approved; no outputs yet.
     In Progress  Design Owners add outputs, link each one to the
                  inputs it implements, and link the risk entries it
                  mitigates. The project manager submits the set.
     In Review    Records are locked. Each reviewer opens every output
                  in their scope and marks it reviewed. The Risk
                  Manager records a risk assessment on each
                  risk-related output. Reviewers raise flags on
                  problems, then confirm their review.
     In Approval  The stage approvers and every reviewer e-sign the gate.
     Approved     The last signature approves and locks every output
                  and opens Design Verification.

   Output-specific rules:
     - Typed records. Documents (drawings, specifications, BOMs, labels,
       test protocols) reference a released Document Control document.
       Software builds are referenced by version, tag and commit hash;
       no file is stored.
     - Acceptance criteria, contained or referenced, on every output.
     - Characteristics essential for safe and proper use, or an N/A
       justification, on every output.
     - Many-to-many links to design inputs. Every input needs an output
       or a recorded justification before the gate can go to review.
     - Every risk entry needs a mitigating output before review.
     - Verification and validation are derived from protocol links,
       read-only here.
   ========================================================== */
(() => {
  'use strict';
  const {
    S, V, PROJECT, ic, esc, uniq, pname, prole, isP, now, d8, ago, log, can, need,
    stageDef, stageOk, rec, nextId, editable, activeInputs, activeOutputs, openFlags, outsFor, verForOut, valForOut, hazCov,
    av, st, idc, ids, vchips, tag, banner, head, card, kv, checks, meter, manifest, btn, go, actAs, seg, searchBox, toggle,
    E, fld, inp, txa, sel, radios, picks, sbtn, view, act, form, modalView, drawerView, alias, open, close, modal, foot, drawer, xbtn,
    approvalCard, comments, historyList, prompt, toast, taskSource, badge, filt, readyFor, missing,
    openSign, confirmBox, andJoin, dt, who, empty, approversFor, approveStage, save
  } = DC;

  const F = () => filt('outputs', { q: '', seg: 'all', inp: '', cov: false, gate: false, hl: null });
  const plural = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

  const TYPES = ['Drawing', 'Specification', 'BOM', 'Label', 'Test protocol', 'Software build', 'Other'];
  const typeIcon = { Drawing: 'doc', Specification: 'file', 'Software build': 'build', BOM: 'list', Label: 'doc', 'Test protocol': 'ver', Other: 'box' };
  const isBuild = o => o.type === 'Software build';
  /* Identity rules: documents by a released Document Control number, builds by version, tag and commit hash */
  const identityGap = o => {
    if (!o.identity) return 'Identity';
    if (isBuild(o)) return /\b[0-9a-f]{7,40}\b/i.test(o.identity) ? '' : 'Build commit hash';
    if (o.type === 'Other') return '';
    return /DOC-\d+/i.test(o.identity) ? '' : 'Released Document Control reference (DOC-…)';
  };
  readyFor('OUT', o => [!o.title && 'Title', identityGap(o), !o.crit && 'Acceptance criteria',
    !o.essential && !o.essentialNA && 'Essential characteristics or N/A justification', !o.inputs.length && 'At least one linked design input'].filter(Boolean));

  /* ======================================================
     Gate state: S.outputGate (same shape as the Design Inputs gate)
       phase      entry | review | approval | approved
       round      increases when a major design change reopens the stage
       submitted  {by, at, rev}
       reviewers  frozen at submission
       marks      {reviewer: {OUT-id: {at, v}}}
       risk       {OUT-id: {verdict, note, by, at, v}}  Risk Manager
       confirms   {reviewer: {at}}
       approvers  frozen when the gate moves to approval
       signs      gate e-signatures
       returns    [{by, at, text, from}]
     A mark or assessment counts only while its v matches o.v.
     ====================================================== */
  const fresh = round => ({ phase: 'entry', round, submitted: null, reviewers: [], marks: {}, risk: {}, confirms: {}, toApproval: null, approvers: [], signs: [], returns: [], approvedAt: null });
  const pmKey = () => (S.plan && S.plan.roles && isP(S.plan.roles.pm) ? S.plan.roles.pm : 'PN');
  const riskMgr = () => (S.plan && S.plan.roles && isP(S.plan.roles.risk) ? S.plan.roles.risk : 'DW');
  const independent = () => (S.cfg.outputs && isP(S.cfg.outputs.independent) ? S.cfg.outputs.independent : null);

  const G = () => {
    const stg = S.stages.outputs;
    let g = S.outputGate;
    if (!g) g = S.outputGate = fresh(1);
    if (g.phase === 'approved' && stg.status !== 'Approved') g = S.outputGate = fresh((g.round || 1) + 1); // reopened by a major design change
    if (stg.status === 'Approved' && g.phase !== 'approved') g.phase = 'approved';
    if (g.phase === 'entry') {
      if (stg.status === 'Planned' && stageOk('inputs')) stg.status = 'Open';
      if (stg.status !== 'Planned') stg.status = activeOutputs().length ? 'In Progress' : 'Open';
      S.outputs.forEach(o => { if (o.status === 'Under Review') Object.assign(o, { status: 'In Progress', review: null, signs: [] }); });
    }
    return g;
  };
  const phase = () => G().phase;
  const status = () => { G(); return S.stages.outputs.status; };
  const gateOpen = () => status() !== 'Planned';
  const canEnter = () => gateOpen() && phase() === 'entry';
  const isPM = () => V.me === pmKey();

  const ver = o => o.v || 0;
  const outRisks = o => S.hazards.filter(h => h.mitigations.includes(o.id) || h.origin === o.id).map(h => h.id);
  const mitigates = o => S.hazards.filter(h => h.mitigations.includes(o.id)).map(h => h.id);
  const riskRel = o => outRisks(o).length > 0;
  const reviewersNow = () => uniq([...approversFor('outputs'), independent(), ...(activeOutputs().some(riskRel) ? [riskMgr()] : [])].filter(k => k && isP(k)));
  const reviewers = () => (phase() === 'entry' ? reviewersNow() : G().reviewers);
  /* Gate sign-off: the stage approvers plus every reviewer */
  const approvers = () => uniq([...(G().approvers.length ? G().approvers : approversFor('outputs')), ...(reviewers() || [])]);
  /* The Risk Manager reviews only the risk-related outputs, unless they are also a stage approver or the independent reviewer */
  const riskOnly = k => k === riskMgr() && !approversFor('outputs').includes(k) && k !== independent();
  const scopeOf = k => activeOutputs().filter(o => !riskOnly(k) || riskRel(o));
  const inScope = (k, o) => reviewers().includes(k) && o.status !== 'Cancelled' && (!riskOnly(k) || riskRel(o));
  const needsAssess = (k, o) => k === riskMgr() && riskRel(o);
  const markOf = (k, o) => { const m = (G().marks[k] || {})[o.id]; return m && m.v === ver(o) ? m : null; };
  const assessOf = o => { const a = G().risk[o.id]; return a && a.v === ver(o) ? a : null; };
  const doneBy = (k, o) => !!markOf(k, o) && (!needsAssess(k, o) || !!assessOf(o));
  const progOf = k => { const sc = scopeOf(k); return { done: sc.filter(o => doneBy(k, o)).length, total: sc.length }; };
  const confirmed = k => !!G().confirms[k];
  const waitingReviewers = () => reviewers().filter(k => !confirmed(k));
  const signedG = k => G().signs.some(s => s.who === k);
  const waitingApprovers = () => approvers().filter(k => !signedG(k));
  const outFlags = () => openFlags().filter(f => f.target.startsWith('OUT'));
  const incomplete = () => activeOutputs().filter(o => missing(o).length);
  const unlinked = () => activeInputs().filter(i => !i.noOutput && !outsFor(i.id).length);
  const liveMits = h => h.mitigations.filter(m => rec(m) && rec(m).status !== 'Cancelled');
  const noMit = () => S.hazards.filter(h => !liveMits(h).length);
  const gaps = () => unlinked().length + noMit().length;
  const badRisk = () => activeOutputs().filter(o => riskRel(o) && assessOf(o) && assessOf(o).verdict !== 'Acceptable');
  const isReturned = o => editable(o) && !!o.returned;
  const locked = o => o.status === 'Approved' || o.status === 'Under Review';

  /* ---------- Readiness: what must be true before the gate moves to approval ---------- */
  const readiness = () => {
    const outs = activeOutputs();
    const inc = incomplete();
    const unl = unlinked();
    const nm = noMit();
    const fl = outFlags();
    const ph = phase();
    const rv = reviewers();
    const conf = rv.filter(confirmed);
    const rr = outs.filter(riskRel);
    const ra = rr.filter(assessOf);
    const bad = badRisk();
    const list = [
      [stageOk('inputs') ? 'ok' : 'bad', 'Design Inputs approved', stageOk('inputs') ? (S.stages.inputs.at ? d8(S.stages.inputs.at) : 'Approved') : 'The gate can go to review once Design Inputs is approved'],
      [!outs.length || inc.length ? 'bad' : 'ok', 'Every design output complete', !outs.length ? 'No design outputs yet' : inc.length ? `Missing content on ${inc.map(o => o.id).join(', ')}` : `${plural(outs.length, 'record')} with identity, acceptance criteria, essential characteristics and linked inputs`],
      [unl.length ? 'bad' : 'ok', 'Every design input has an output or a justification', unl.length ? `No output: ${unl.map(i => i.id).join(', ')}` : `${plural(activeInputs().length, 'input')} covered`],
      [nm.length ? 'bad' : 'ok', 'Every risk entry has a mitigating output', nm.length ? `No mitigation: ${nm.map(h => h.id).join(', ')}` : `${plural(S.hazards.length, 'risk entry', 'risk entries')} linked`],
      [fl.length ? 'bad' : 'ok', 'No open review flags', fl.length ? `Open on ${uniq(fl.map(f => f.target)).join(', ')}` : 'All flags resolved'],
      [ph === 'entry' ? 'wait' : conf.length === rv.length ? 'ok' : 'bad', 'Every reviewer confirmed their review',
        ph === 'entry' ? `Starts when the gate is submitted · ${plural(rv.length, 'reviewer')}` : `${conf.length} of ${rv.length}${conf.length < rv.length ? ` · waiting on ${andJoin(rv.filter(k => !confirmed(k)).map(pname))}` : ''}`]
    ];
    if (rr.length) {
      list.push([ph === 'entry' ? 'wait' : bad.length || ra.length < rr.length ? 'bad' : 'ok', 'Risk assessment acceptable on every risk-related output',
        bad.length ? `Not acceptable: ${bad.map(o => o.id).join(', ')}` : `${ra.length} of ${rr.length} assessed by ${pname(riskMgr())}`]);
    }
    return list;
  };

  stageDef('outputs', {
    openStatus: 'Open',
    ownSignoff: 'outputs',
    checks: () => {
      const ph = phase();
      const ap = approvers();
      const n = ap.filter(signedG).length;
      return [...readiness().slice(1), [ph === 'approved' ? 'ok' : ph === 'approval' ? (n === ap.length ? 'ok' : 'bad') : 'wait', 'Approver signatures', ph === 'approval' || ph === 'approved' ? `${n} of ${ap.length}` : `${andJoin(ap.map(pname))} sign in approval`]];
    },
    progress: () => {
      const outs = activeOutputs();
      const ph = phase();
      if (ph === 'review') { const rv = reviewers(); const c = rv.filter(confirmed).length; return { done: c, total: rv.length, label: `${c} of ${rv.length} reviewers confirmed` }; }
      if (ph === 'approval') { const ap = approvers(); const s = ap.filter(signedG).length; return { done: s, total: ap.length, label: `${s} of ${ap.length} approvers signed` }; }
      if (ph === 'approved') return { done: outs.length, total: outs.length, label: `${outs.length} outputs approved` };
      const ok = outs.length - incomplete().length;
      return { done: ok, total: outs.length, label: outs.length ? `${ok} of ${outs.length} outputs complete` : 'No outputs yet' };
    },
    risk: () => S.hazards.filter(h => h.mitigations.length || h.origin.startsWith('OUT')).map(h => h.id)
  });

  badge('outputs', () => { G(); return outFlags().length; });

  /* ---------- Waiting on you ---------- */
  taskSource(k => (DC.isDO(k) ? outFlags().map(f => ({ text: `Resolve the ${f.type.toLowerCase()} flag on ${f.target}`, sub: `Raised by ${pname(f.by)}`, go: `output/${f.target}` })) : []));
  taskSource(k => {
    const g = G();
    const outs = activeOutputs();
    if (!gateOpen()) return [];
    if (g.phase === 'entry') {
      return k === pmKey() && outs.length && !incomplete().length && !gaps() && stageOk('inputs') ? [{ text: 'Submit Design Outputs for review', sub: `${plural(outs.length, 'record')} complete · every input covered`, go: 'outputs' }] : [];
    }
    if (g.phase === 'review') {
      const t = [];
      if (g.reviewers.includes(k) && !confirmed(k)) {
        const p = progOf(k);
        t.push({ text: p.done === p.total ? 'Confirm your design output review' : 'Review the design outputs', sub: `${p.done} of ${p.total} records reviewed${riskOnly(k) ? ' · risk-related outputs' : ''}`, go: 'outputs-review' });
      }
      if (k === pmKey() && !waitingReviewers().length) t.push({ text: 'Move Design Outputs to approval', sub: 'Every reviewer has confirmed', go: 'outputs-approval' });
      return t;
    }
    if (g.phase === 'approval' && approvers().includes(k) && !signedG(k)) return [{ text: 'Sign the Design Outputs gate', sub: `${plural(outs.length, 'design output')} · e-signature`, go: 'outputs-approval' }];
    return [];
  });

  /* ---------- Permissions for gate actions (null = allowed) ---------- */
  const entryGate = () => (!gateOpen()
    ? need(false, 'The Design Outputs gate is not open yet. It opens when Design Inputs is approved.', pmKey())
    : phase() === 'approved' ? need(false, 'The Design Outputs gate is approved and its records are locked. Changes go through design change control.')
      : phase() !== 'entry' ? need(false, `The gate is ${status()}. Records are locked: nothing can be added or changed. ${pname(pmKey())} can reopen it for editing.`, pmKey())
        : 'author');
  const submitGate = () => {
    if (!isPM()) return need(false, `Only the project manager (${pname(pmKey())}) submits the gate for review.`, pmKey());
    if (!stageOk('inputs')) return need(false, 'Design Inputs must be approved before the Outputs gate can go to review.');
    if (!activeOutputs().length) return need(false, 'Add design outputs first.');
    const inc = incomplete();
    if (inc.length) return need(false, `Complete first: ${inc.map(o => o.id).join(', ')} ${inc.length > 1 ? 'are' : 'is'} missing required content.`);
    const unl = unlinked();
    if (unl.length) return need(false, `Cover first: ${unl.map(i => i.id).join(', ')} ${unl.length > 1 ? 'need' : 'needs'} an output or a justification.`);
    const nm = noMit();
    if (nm.length) return need(false, `Link a mitigating output first: ${nm.map(h => h.id).join(', ')}.`);
    return null;
  };
  const approvalBlockers = () => {
    const fl = outFlags();
    const out = fl.length ? [`resolve ${plural(fl.length, 'open flag')} on ${uniq(fl.map(f => f.target)).join(', ')}`] : [];
    readiness().filter(c => c[0] === 'bad' && c[1] !== 'Every reviewer confirmed their review' && c[1] !== 'No open review flags')
      .forEach(c => out.push(c[2].charAt(0).toLowerCase() + c[2].slice(1)));
    return out;
  };
  const toApprovalGate = () => {
    if (!isPM()) return need(false, `Only the project manager (${pname(pmKey())}) moves the gate to approval.`, pmKey());
    const bad = readiness().filter(c => c[0] === 'bad');
    return bad.length ? need(false, `Resolve first: ${bad.map(c => c[1]).join('; ')}`) : null;
  };
  const returnGate = () => (phase() === 'review'
    ? need(isPM(), `Only the project manager (${pname(pmKey())}) can reopen the gate from review.`, pmKey())
    : phase() === 'approval' ? need(isPM() || approvers().includes(V.me), 'Only the project manager or an approver can reopen the gate from approval.', pmKey())
      : need(false, 'The gate is not in review or approval.'));
  const signBlock = () => {
    if (phase() !== 'approval') return 'The gate is not in approval.';
    if (!approvers().includes(V.me)) return `Only the Design Outputs approvers (${andJoin(approvers().map(pname))}) sign this gate.`;
    if (signedG(V.me)) return 'You already signed.';
    const fl = outFlags();
    if (fl.length) return `Open review flag on ${uniq(fl.map(f => f.target)).join(', ')} blocks approval. Resolve it first.`;
    return null;
  };
  const showReturn = () => (phase() === 'review' && isPM()) || (phase() === 'approval' && (isPM() || approvers().includes(V.me)));

  /* ---------- Gate transitions ---------- */
  const setRecs = s => activeOutputs().forEach(o => { o.status = s; o.review = null; o.signs = []; delete o.approvedAt; });
  const approveGate = () => {
    const g = G();
    const at = now();
    g.phase = 'approved';
    g.approvedAt = at;
    activeOutputs().forEach(o => {
      Object.assign(o, { status: 'Approved', approvedAt: at, review: { required: g.approvers.slice(), by: g.submitted ? g.submitted.by : pmKey(), at: g.submitted ? g.submitted.at : at }, signs: g.signs.map(s => ({ ...s })) });
      delete o.returned;
    });
    approveStage('outputs');
  };
  const scopeTag = k => (riskOnly(k) ? tag('Risk-related outputs · risk assessment', 'risk') : k === riskMgr() ? tag('Every output · risk assessment', 'risk') : tag('Every output'));

  act('gate.out.submit', () => {
    if (submitGate()) return;
    const outs = activeOutputs();
    const rv = reviewersNow();
    const g0 = G();
    const rev = g0.returns.length + 1;
    const last = g0.returns[g0.returns.length - 1];
    const revNote = last ? `<span class="note-rev"><b>Revision ${rev}</b> · Resubmission after ${esc(pname(last.by))} reopened the gate for editing from ${esc(last.from)} on ${d8(last.at)}: ${esc(last.text)}</span>` : '';
    confirmBox({
      title: `Submit Design Outputs for review${last ? ` · Revision ${rev}` : ''}`,
      body: `${revNote}<span class="rvlist ${revNote ? '' : 'first'}"><span class="rvlist-h">Reviewers · ${rv.length}</span>${rv.map(k => `<span class="rvrow">${av(k, 32)}<span class="rvrow-who"><b>${esc(pname(k))}</b><small>${esc(prole(k))}</small></span>${scopeTag(k)}</span>`).join('')}</span>`,
      ok: 'Submit for review', icon: 'send',
      onOk: () => {
        const g = G();
        Object.assign(g, { phase: 'review', submitted: { by: V.me, at: now(), rev }, reviewers: rv, confirms: {}, toApproval: null, approvers: [], signs: [] });
        setRecs('Under Review');
        S.stages.outputs.status = 'In Review';
        log(rev > 1 ? `resubmitted the gate for review (revision ${rev})` : 'submitted the gate for review', 'Design Outputs', `${plural(outs.length, 'record')} · reviewers: ${rv.map(pname).join(', ')}`);
      }
    });
  });
  act('gate.out.return', () => {
    const from = phase();
    prompt({
      title: 'Reopen Design Outputs for editing',
      sub: from === 'approval' ? 'Signatures collected so far are cleared, and every reviewer confirms again after resubmission.' : 'Review confirmations are cleared. Review marks stay on records that are not edited.',
      label: 'Reason', ph: 'What needs to change before the gate can go on?', submit: 'Reopen for editing', icon: 'undo', note: 'Shown to the Design Owners and saved to the audit log',
      onOk: t => reopenGate(t, from)
    });
  });
  const reopenGate = (t, from) => {
    const g = G();
    g.returns.push({ by: V.me, at: now(), text: t, from });
    Object.assign(g, { phase: 'entry', submitted: null, confirms: {}, toApproval: null, approvers: [], signs: [] });
    setRecs('In Progress');
    S.stages.outputs.status = 'In Progress';
    log(`reopened the gate for editing from ${from}`, 'Design Outputs', t);
  };
  /* Resolve flags (project manager, in review): confirm the gate leaves review, then open the first flagged output */
  act('out.resolveFlags', () => {
    const fl = outFlags();
    if (!fl.length || phase() !== 'review' || !isPM()) return;
    const list = fl.map(f => `<span class="flagline">${ic('flag')} <b>${esc(f.target)}</b> · ${esc(f.type)} · raised by ${esc(pname(f.by))}</span>`).join('<br>');
    confirmBox({
      title: `Resolve ${plural(fl.length, 'open flag')}`,
      body: `${list}<br><br>To resolve ${fl.length === 1 ? 'this flag' : 'these flags'}, the gate leaves review and goes back to <b>In Progress</b>, so the outputs can be edited again. Review confirmations are cleared.<br><br>When the flags are resolved, submit the gate for review again. Reviewers review the edited outputs again.`,
      ok: 'Reopen and resolve', icon: 'undo', kind: 'red',
      onOk: () => {
        reopenGate(`Reopened to resolve ${plural(fl.length, 'open flag')}: ${uniq(fl.map(f => f.target)).join(', ')}`, 'review');
        Object.assign(F(), { seg: 'flag', gate: false, cov: false, inp: '' });
        V.drawer = { kind: 'output', id: fl[0].target, tab: 'flags', back: 'outputs' };
        location.hash = `output/${fl[0].target}`;
      }
    });
  });
  /* Reviewing */
  const nextToReview = (k, afterId) => {
    const sc = scopeOf(k);
    const i = sc.findIndex(o => o.id === afterId);
    return [...sc.slice(i + 1), ...sc.slice(0, Math.max(i, 0))].find(o => o.id !== afterId && !doneBy(k, o)) || null;
  };
  const goNext = id => {
    const nx = nextToReview(V.me, id);
    if (!nx) return undefined;
    const onReview = /^#(outputs-review\b|output\/[^/]+\/review$)/.test(location.hash);
    const h = `output/${nx.id}${onReview ? '/review' : ''}`;
    if (location.hash.slice(1) === h) return undefined;
    save();
    location.hash = h;
    return 'skip';
  };
  act('gate.out.mark', d => {
    const o = rec(d.id);
    if (!o || phase() !== 'review' || !inScope(V.me, o) || confirmed(V.me)) return;
    (G().marks[V.me] ||= {})[o.id] = { at: now(), v: ver(o) };
    log('marked reviewed', o.id);
    if (d.next) return goNext(o.id);
  });
  act('gate.out.unmark', d => { if (confirmed(V.me)) return; delete (G().marks[V.me] || {})[d.id]; log('cleared review mark', d.id); });
  act('gate.out.next', d => goNext(d.id));
  act('gate.out.start', () => { F().gate = false; return goNext(''); });
  form('gate.out.risk', (v, d) => {
    const o = rec(d.fid);
    if (!o || phase() !== 'review' || !needsAssess(V.me, o) || confirmed(V.me)) return {};
    if (!v.verdict) return { verdict: 'Choose an outcome.' };
    if (v.verdict !== 'Acceptable' && !v.note) return { note: 'Say what is not acceptable and what must change.' };
    const g = G();
    g.risk[o.id] = { verdict: v.verdict, note: v.note, by: V.me, at: now(), v: ver(o) };
    (g.marks[V.me] ||= {})[o.id] = { at: now(), v: ver(o) };
    log(`recorded risk assessment (${v.verdict})`, o.id, v.note);
  });
  act('gate.out.confirm', () => {
    const p = progOf(V.me);
    const risk = scopeOf(V.me).some(o => needsAssess(V.me, o));
    confirmBox({
      title: 'Confirm your review',
      body: `<b>I have completed my review of the ${plural(p.total, 'design output record')} in my scope${risk ? ' and recorded a risk assessment on each risk-related output' : ''}.</b><br><br>Your confirmation is recorded with your name and the time. When every reviewer has confirmed, ${esc(pname(pmKey()))} is notified to move the gate to approval.`,
      ok: 'Confirm review', icon: 'check', kind: 'green',
      onOk: () => {
        G().confirms[V.me] = { at: now() };
        log('confirmed review of design outputs', 'Design Outputs', plural(p.total, 'record'));
      }
    });
  });
  act('gate.out.unconfirm', () => { if (phase() !== 'review') return; delete G().confirms[V.me]; log('withdrew review confirmation', 'Design Outputs'); });
  act('gate.out.toApproval', () => {
    if (toApprovalGate()) return;
    const ap = approvers();
    confirmBox({
      title: 'Move Design Outputs to approval',
      body: `Every reviewer has confirmed. The gate becomes <b>In Approval</b> and ${esc(andJoin(ap.map(pname)))} ${ap.length > 1 ? 'are' : 'is'} asked to sign it with an electronic signature. Records stay locked.`,
      ok: 'Move to approval', icon: 'arrow',
      onOk: () => {
        Object.assign(G(), { phase: 'approval', toApproval: { by: V.me, at: now() }, approvers: ap, signs: [] });
        S.stages.outputs.status = 'In Approval';
        log('moved the gate to approval', 'Design Outputs', `Approvers: ${ap.map(pname).join(', ')}`);
      }
    });
  });
  act('gate.out.sign', () => {
    const g = G();
    const n = activeOutputs().length;
    openSign({
      title: 'Sign the Design Outputs gate', sub: `${plural(n, 'design output')} · ${PROJECT.code}`,
      meaning: 'Approval', meanings: ['Approval'],
      note: waitingApprovers().length === 1 ? 'Last signature · approves all design outputs and opens Design Verification.' : 'Approves all design outputs in this gate.',
      onSign: meaning => {
        g.signs.push({ who: V.me, meaning, at: now() });
        log(`signed the gate (${meaning})`, 'Design Outputs');
        if (waitingApprovers().length) return;
        approveGate();
      }
    });
  });

  /* ---------- Status bar (top of the review and approval pages, and the gate panel) ---------- */
  const gateBar = page => {
    const g = G();
    const ph = phase();
    const s = status();
    const outs = activeOutputs();
    const pm = pmKey();
    let cls = 'planned', icon = 'clock', text = '', acts = '', note = '';
    if (!gateOpen()) {
      text = '<b>Not open.</b> The Design Outputs gate opens when Design Inputs is approved.';
      acts = go('Open Design Inputs', 'inp', 'sm', 'inputs');
    } else if (ph === 'entry') {
      const inc = incomplete();
      cls = s === 'Open' ? 'open' : 'progress';
      icon = s === 'Open' ? 'unlock' : 'pen';
      text = s === 'Open'
        ? '<b>The gate is open.</b> Design Owners add the design outputs and link each one to the inputs it implements. It moves to In Progress with the first record.'
        : `<b>In progress.</b> Design Owners are entering outputs: ${plural(outs.length, 'record')}, ${inc.length ? `<b>${inc.length} incomplete</b>` : 'all complete'}${gaps() ? `, <b>${plural(gaps(), 'coverage gap')}</b>` : ''}. When the set is ready, ${esc(pname(pm))} submits the gate for review. Records lock while it is in review.`;
      const last = g.returns[g.returns.length - 1];
      if (last) note = `${ic('undo')}<span>Reopened from ${last.from} by <b>${esc(pname(last.by))}</b> on ${d8(last.at)}: ${esc(last.text)}</span>`;
      acts = s === 'Open'
        ? btn('Add output', 'plus', 'sm dark', 'out.new', {}, entryGate())
        : btn('Submit for review', 'send', 'sm dark', 'gate.out.submit', {}, submitGate());
    } else if (ph === 'review') {
      const rv = reviewers();
      const c = rv.filter(confirmed).length;
      const all = c === rv.length;
      cls = 'review'; icon = 'eye';
      text = `<b>In review</b> since ${d8(g.submitted.at)}, submitted by ${esc(pname(g.submitted.by))}. Records are locked: nothing can be added or changed. <b>${c} of ${rv.length}</b> reviewers confirmed.${all ? (approvalBlockers().length ? ` Every reviewer has confirmed, but the gate can't move to approval yet: ${esc(approvalBlockers().join('; '))}.` : ` Every reviewer has confirmed: ${esc(pname(pm))} moves the gate to approval.`) : ''}`;
      const mine = [];
      if (rv.includes(V.me) && !confirmed(V.me) && page !== 'panel' && page !== 'apanel') {
        const p = progOf(V.me);
        mine.push(p.done < p.total
          ? (page === 'review' ? `<span class="small muted">Your review: ${p.done} of ${p.total}</span>` : go(`Continue my review · ${p.done}/${p.total}`, 'eye', 'sm dark', 'outputs-review'))
          : btn('Confirm my review', 'check', 'sm green', 'gate.out.confirm'));
      }
      mine.push(resolveFlagsBtn());
      if (all) mine.push(btn('Move to approval', 'arrow', 'sm dark', 'gate.out.toApproval', {}, toApprovalGate()));
      else if (!rv.includes(V.me) || confirmed(V.me)) mine.push(`${tag(`Waiting on ${andJoin(waitingReviewers().map(DC.firstName))}`, 'amber')}${actAs(waitingReviewers()[0])}`);
      if (showReturn()) mine.push(btn('Reopen for editing', 'undo', 'sm ghost', 'gate.out.return', {}, returnGate()));
      acts = mine.join('');
    } else if (ph === 'approval') {
      const ap = approvers();
      const n = ap.filter(signedG).length;
      cls = 'approval'; icon = 'pen';
      text = `<b>In approval</b> since ${d8(g.toApproval.at)}. Each approver signs the gate with an electronic signature. <b>${n} of ${ap.length}</b> signed.`;
      const mine = [];
      if (ap.includes(V.me) && !signedG(V.me)) { if (page !== 'apanel') mine.push(btn('Sign the gate', 'pen', 'sm dark', 'gate.out.sign', {}, signBlock() ? need(false, signBlock()) : null)); }
      else mine.push(`${tag(`Waiting on ${andJoin(waitingApprovers().map(DC.firstName))}`, 'amber')}${actAs(waitingApprovers()[0])}`);
      if (page !== 'approval' && page !== 'apanel' && page !== 'panel') mine.push(go('Open approval', 'arrow', 'sm', 'outputs-approval'));
      if (showReturn()) mine.push(btn('Reopen for editing', 'undo', 'sm ghost', 'gate.out.return', {}, returnGate()));
      acts = mine.join('');
    } else {
      cls = 'approved'; icon = 'lock';
      text = `<b>Approved</b>${g.approvedAt ? ` ${dt(g.approvedAt)}` : ''}. All ${plural(outs.length, 'design output')} are approved and locked. Changes go through design change control.`;
      acts = go('Open Design Verification', 'ver', 'sm', 'vv/ver');
    }
    return `<div class="gbar ${cls}">${ic(icon)}<div class="gt">${text}${note ? `<div class="gn">${note}</div>` : ''}</div><div class="acts">${acts}</div></div>`;
  };
  const pageHead = () => {
    const outs = activeOutputs();
    const g = G();
    return head(`Design Outputs ${st(status())}`, `<b>${PROJECT.code}</b> · Design Outputs gate · ${plural(outs.length, 'record')}${g.round > 1 ? ` · round ${g.round}` : ''}`,
      btn('Export CSV', 'dl', '', 'out.export'));
  };

  /* ======================================================
     Page 1 · Record entry (register)
     ====================================================== */
  const filtered = () => {
    const f = F();
    const q = f.q.toLowerCase();
    return S.outputs.filter(o =>
      (!f.inp || o.inputs.includes(f.inp)) &&
      (f.seg === 'all' || (f.seg === 'risk' && riskRel(o)) || (f.seg === 'flag' && openFlags(o.id).length) || (f.seg === 'inc' && o.status !== 'Cancelled' && missing(o).length)) &&
      (!q || [o.id, o.type, o.title, o.identity, o.crit, o.inputs.join(' ')].join(' ').toLowerCase().includes(q)));
  };
  /* While the gate is in review the last column changes: a reviewer sees "My review",
     anyone else (such as the project manager) sees how many reviewers marked the output reviewed */
  const myCol = () => phase() === 'review' && reviewers().includes(V.me);
  const revCount = () => phase() === 'review' && !reviewers().includes(V.me);
  const countCell = o => {
    const rv = reviewers().filter(k => inScope(k, o));
    if (!rv.length) return st(o.status);
    const ok = rv.filter(k => doneBy(k, o));
    const tip = `Reviewed: ${ok.map(pname).join(', ') || 'nobody yet'}${ok.length < rv.length ? ` · Waiting on: ${rv.filter(k => !doneBy(k, o)).map(pname).join(', ')}` : ''}`;
    const all = ok.length === rv.length;
    return `<span title="${esc(tip)}">${tag(`Reviewed ${ok.length}/${rv.length}`, all ? 'ok' : ok.length ? 'amber' : '', all ? 'check' : 'clock')}</span>`;
  };
  const myCell = o => {
    if (!inScope(V.me, o)) return '<span class="muted small">Not in my scope</span>';
    if (doneBy(V.me, o)) return tag('Reviewed', 'ok', 'check');
    if (needsAssess(V.me, o) && markOf(V.me, o)) return tag('Risk assessment due', 'risk', 'risk');
    return tag(needsAssess(V.me, o) ? 'To assess' : 'To review', 'amber');
  };
  const identityCell = o => `<span class="${isBuild(o) ? 'mono' : 'small'}" style="color:var(--ink-2)">${esc(o.identity) || '<span class="tag red">Missing</span>'}</span>`;
  const row = o => {
    const fl = openFlags(o.id).length;
    const f = F();
    const sel_ = V.drawer && V.drawer.kind === 'output' && V.drawer.id === o.id;
    const inc = phase() === 'entry' && o.status !== 'Cancelled' && missing(o).length;
    const vv = [...verForOut(o.id).map(p => p.id), ...valForOut(o.id).map(p => p.id)];
    return `<tr class="click ${sel_ ? 'sel' : ''} ${f.hl === o.id ? 'hl' : ''} ${o.status === 'Cancelled' ? 'dim' : ''}" data-act="out.open" data-id="${o.id}">
      <td><span class="idlock">${idc(o.id)}${locked(o) ? ic('lock', 'lk') : ''}</span></td>
      <td>${tag(esc(o.type), 'type', typeIcon[o.type])}</td>
      <td>${esc(o.title)}${fl ? ` <span class="tag red" style="margin-left:6px">${ic('flag')}Flag</span>` : ''}${inc ? ` <span class="tag amber" style="margin-left:6px" title="Missing: ${esc(missing(o).join(', '))}">Incomplete</span>` : ''}${isReturned(o) ? ` <span class="tag amber" style="margin-left:6px" title="${esc(o.returned.text)}">${ic('undo')}Returned</span>` : ''}</td>
      <td>${identityCell(o)}</td>
      <td>${ids(o.inputs)}</td>
      <td>${ids(mitigates(o))}</td>
      <td class="derived-c">${vchips(vv)}</td>
      <td>${myCol() ? myCell(o) : revCount() ? countCell(o) : st(o.status)}</td></tr>`;
  };

  /* One gate panel for review and approval, shown in place of the register (like Coverage) */
  const gateInApproval = () => phase() === 'approval' || phase() === 'approved';
  const gatePanel = () => `<section class="card covp gatep">
      <div class="ch"><div><h3>${ic('shield')} ${gateInApproval() ? 'Gate approval' : 'Gate review'} ${st(status(), 1)}</h3></div>${xbtn('out.gate')}</div>
      ${gateBar('apanel')}
      ${myStrip(true)}
      <div class="stackv gatep-stack" style="gap:26px">
        ${gateInApproval() ? `<div><div class="small muted covp-lbl">Sign-off</div>${signoffBody()}</div>` : ''}
        <div><div class="small muted covp-lbl">Reviewers</div>${reviewersCard(true)}</div>
        ${gateInApproval() ? '' : `<div><div class="small muted covp-lbl">Sign-off</div>${signoffBody()}</div>`}
        <div><div class="small muted covp-lbl">Readiness checks</div>${checks(readiness())}</div>
      </div>
    </section>`;

  /* Coverage panel: every design input needs an output or a justification,
     and every risk entry needs a mitigating output, before review */
  const covPanel = () => {
    const eg = entryGate();
    const ins = activeInputs();
    const unl = unlinked();
    const nm = noMit();
    const inCard = i => {
      const outs = outsFor(i.id);
      const na = i.noOutput;
      const miss = !na && !outs.length;
      const state = na ? tag('No output · justified', '', 'check') : miss ? tag('No output', 'red') : tag(plural(outs.length, 'output'), 'ok', 'check');
      const body = na ? `<p class="small muted covc-just" title="${esc(na.just)}">${esc(na.just)}</p>`
        : miss ? '<p class="small covc-miss">Needs an output or a justification before review.</p>'
          : `<div class="small covc-ids">${ids(outs.map(o => o.id))}</div>`;
      const acts = na ? btn('Remove justification', 'undo', 'sm ghost', 'out.unjust', { id: i.id }, eg)
        : miss ? `${btn('Add output', 'plus', 'sm dark', 'out.new', { ids: i.id }, eg)}${btn('Link existing', 'link', 'sm', 'out.linkfor', { id: i.id }, eg)}${btn('Justify', 'doc', 'sm ghost', 'out.just', { id: i.id }, eg)}`
          : `${btn('View outputs', 'filter', 'sm ghost', 'out.inpview', { v: i.id })}${btn('Link', 'link', 'sm ghost', 'out.linkfor', { id: i.id }, eg)}`;
      return `<div class="covc rec ${miss ? 'miss' : ''} ${na ? 'na' : ''}">
        <div class="covc-rec">${idc(i.id)}<b class="covc-name">${esc(i.stmt)}</b></div><div class="covc-state">${state}</div><div class="covc-body">${body}</div><div class="covc-acts">${acts}</div></div>`;
    };
    const hazCard = h => {
      const ms = liveMits(h);
      const miss = !ms.length;
      const state = miss ? tag('No mitigation', 'red') : hazCov(h) === 'Mitigated' ? tag('Mitigated', 'ok', 'check') : tag(`${plural(ms.length, 'output')} linked`, 'ok', 'check');
      const body = miss ? `<p class="small covc-miss">${esc(h.situation)}. Needs a mitigating output before review.</p>` : `<div class="small covc-ids">${ids(ms)}</div>`;
      return `<div class="covc rec ${miss ? 'miss' : ''}">
        <div class="covc-rec">${idc(h.id)}<b class="covc-name">${esc(h.hazard)}</b></div><div class="covc-state">${state}</div><div class="covc-body">${body}</div>
        <div class="covc-acts">${btn(miss ? 'Link mitigating output' : 'Edit links', 'link', miss ? 'sm dark' : 'sm ghost', 'haz.mit', { id: h.id }, eg)}</div></div>`;
    };
    const covered = ins.length - unl.length;
    return `<section class="card covp">
      <div class="ch"><div><h3>${ic('grid')} Coverage</h3><div class="desc">${gaps()
        ? `<span class="covp-warn">${covered} of ${ins.length} inputs covered${S.hazards.length ? ` · ${S.hazards.length - nm.length} of ${S.hazards.length} risk entries mitigated` : ''}.</span> Every input needs an output or a justification, and every risk entry needs a mitigating output, before the gate can go to review.`
        : `Every design input has an output or a justification${S.hazards.length ? ', and every risk entry has a mitigating output' : ''}.`}</div></div>${xbtn('out.cov')}</div>
      <div class="small muted covp-lbl">Design inputs · ${ins.length}</div>
      <div class="covp-req">${ins.map(inCard).join('') || '<p class="small muted">No design inputs.</p>'}</div>
      ${S.hazards.length ? `<div class="small muted covp-lbl">Risk entries · ${S.hazards.length}</div><div class="covp-req">${S.hazards.map(hazCard).join('')}</div>` : ''}
    </section>`;
  };

  /* Resolve flags: project manager only, while open flags exist on design outputs */
  const resolveFlagsBtn = () => {
    const n = outFlags().length;
    return n && isPM() && phase() === 'review' ? btn(`Resolve ${plural(n, 'flag')}`, 'flag', 'sm red', 'out.resolveFlags') : '';
  };
  const myConfirm = () => {
    if (phase() !== 'review' || !reviewers().includes(V.me) || confirmed(V.me)) return '';
    const p = progOf(V.me);
    return btn('Confirm my review', 'check', 'sm green', 'gate.out.confirm', {}, p.done === p.total ? null : need(false, `Review every record in your scope first: ${p.total - p.done} left.`));
  };
  const glimpse = (n, t, what, cls) => (t ? `<span class="gcount ${cls}" title="${n} of ${t} ${what}">${n}/${t}</span>` : '');
  const gateGlimpse = () => (phase() === 'review' ? glimpse(reviewers().filter(confirmed).length, reviewers().length, 'reviewers confirmed', 'review')
    : phase() === 'approval' ? glimpse(approvers().filter(signedG).length, approvers().length, 'approvers signed', 'approval') : '');
  const regBanner = () => {
    const g = G();
    const ph = phase();
    const outs = activeOutputs();
    const pm = pmKey();
    const link = (to, label) => `<a class="link small right" href="#${to}">${label} →</a>`;
    if (!gateOpen()) return banner('The Design Outputs gate is not open yet. It opens when <b>Design Inputs</b> is approved.', 'info', 'info', link('inputs', 'Open Design Inputs'));
    if (ph === 'entry') {
      const inc = incomplete();
      const unl = unlinked();
      const nm = noMit();
      const last = g.returns[g.returns.length - 1];
      const ret = last ? ` Reopened from ${last.from} by <b>${esc(pname(last.by))}</b>: ${esc(last.text)}` : '';
      if (!outs.length) return '';
      if (inc.length) return banner(`<b>${plural(inc.length, 'output')}</b> ${inc.length > 1 ? 'are' : 'is'} incomplete. The gate can't go to review until every output has an identity, acceptance criteria, essential characteristics (or N/A) and at least one linked input.${ret}`, 'red', 'risk', `<button type="button" class="link small right" data-act="out.seg" data-v="inc">Show incomplete →</button>`);
      if (unl.length || nm.length) return banner(`All ${plural(outs.length, 'output')} ${outs.length > 1 ? 'are' : 'is'} complete, but ${[unl.length ? `${plural(unl.length, 'design input')} ${unl.length > 1 ? 'have' : 'has'} no output` : '', nm.length ? `${plural(nm.length, 'risk entry', 'risk entries')} ${nm.length > 1 ? 'have' : 'has'} no mitigating output` : ''].filter(Boolean).join(' and ')}. Close the gaps before the gate can go to review.${ret}`, 'red', 'risk', `<button type="button" class="link small right" data-act="out.cov">Open coverage →</button>`);
      if (!stageOk('inputs')) return banner(`All ${plural(outs.length, 'output')} ${outs.length > 1 ? 'are' : 'is'} complete and every input is covered. The gate can go to review once <b>Design Inputs</b> is approved.${ret}`, 'info', 'clock', link('inputs', 'Open Design Inputs'));
      return banner(`All ${plural(outs.length, 'output')} ${outs.length > 1 ? 'are' : 'is'} complete and every input is covered. ${esc(pname(pm))} submits the gate for review. Records lock while it is in review.${ret}`, 'info', 'send', btn('Submit for review', 'send', 'sm dark', 'gate.out.submit', {}, submitGate()));
    }
    if (ph === 'review') {
      const rv = reviewers();
      const c = rv.filter(confirmed).length;
      const block = approvalBlockers();
      const next = c < rv.length ? '' : block.length ? ` The gate can't move to approval yet: ${esc(block.join('; '))}.` : ` ${esc(pname(pm))} can move the gate to approval.`;
      return banner(`<b>In review.</b> Records are locked. ${c} of ${plural(rv.length, 'reviewer')} confirmed.${next}`, c === rv.length && block.length ? 'red' : 'info', c === rv.length && block.length ? 'flag' : 'eye', `<div class="row right" style="gap:14px">${myConfirm()}${resolveFlagsBtn()}${showReturn() ? btn('Reopen for editing', 'undo', 'sm ghost', 'gate.out.return', {}, returnGate()) : ''}${c === rv.length ? btn('Move to approval', 'arrow', 'sm dark', 'gate.out.toApproval', {}, toApprovalGate()) : ''}</div>`);
    }
    if (ph === 'approval') {
      const ap = approvers();
      return banner(`<b>In approval.</b> Records are locked. ${ap.filter(signedG).length} of ${plural(ap.length, 'approver')} signed.`, 'info', 'pen', `<button type="button" class="link small right" data-act="out.gate">Open gate approval →</button>`);
    }
    return banner(`<b>Approved</b>${g.approvedAt ? ` ${d8(g.approvedAt)}` : ''}. Every output is locked. Changes go through design change control.`, 'lock', 'lock', `<button type="button" class="link small right" data-act="out.gate">View sign-off →</button>`);
  };
  const register = () => {
    const f = F();
    const rows = filtered();
    const flagged = outFlags();
    const outs = activeOutputs();
    const eg = entryGate();
    const panel = f.gate ? 'gate' : f.cov ? 'cov' : '';
    const gp = gaps();
    const listTools = panel === 'gate' ? '' : (panel ? '' : searchBox('outq', f.q, 'Search outputs…', 'out.q', 'mini')) + seg([['All', S.outputs.length, 'all'], ['Risk-related', outs.filter(riskRel).length, 'risk'], [flagged.length ? `Flagged <span class="c flagc-n" title="${esc(`${plural(flagged.length, 'open flag')} on ${uniq(flagged.map(x => x.target)).join(', ')}`)}">${flagged.length}</span>` : 'Flagged', flagged.length ? null : 0, 'flag']], panel === 'cov' ? '' : f.seg, 'out.seg');
    return `${head(`Design Outputs ${st(status())}`, `<b>${PROJECT.code}</b> · ${outs.length} records · ${outs.filter(o => o.status === 'Approved').length} approved`,
        listTools + btn(`${f.cov ? 'Hide coverage' : 'Coverage'}${gp ? `<span class="info-dot" title="${esc(`${plural(unlinked().length, 'input')} without an output · ${plural(noMit().length, 'risk entry', 'risk entries')} without a mitigation`)}" aria-label="${esc(`${gp} coverage gaps`)}" role="img">${gp}</span>` : ''}`, 'grid', f.cov ? 'on' : '', 'out.cov')
        + btn(`${f.gate ? 'Hide ' : ''}${gateInApproval() ? (f.gate ? 'gate approval' : 'Gate approval') : (f.gate ? 'gate review' : 'Gate review')}${gateGlimpse()}`, 'shield', phase() === 'review' ? 'dark' : '', 'out.gate')
        + (phase() === 'review' || phase() === 'approval' ? '' : btn('Add output', 'plus', 'dark', 'out.new', {}, eg)))}
      ${panel === 'gate' ? gatePanel() : panel === 'cov' ? covPanel() : `${regBanner()}
      ${f.inp ? banner(`Showing outputs linked to <b>${esc(f.inp)}</b> only.`, 'lock', 'filter', btn('Show all', 'x', 'sm ghost', 'out.inpclear')) : ''}
      <table class="tbl"><thead><tr><th>ID</th><th>Type</th><th>Title</th><th>Identity</th><th>Design inputs</th><th>Mitigates</th><th>${ic('lock')} V&amp;V</th><th>${myCol() ? 'My review' : 'Record status'}</th></tr></thead>
      <tbody>${rows.map(row).join('') || (!S.outputs.length
        ? `<tr><td colspan="8" style="text-align:center;padding:96px 40px">${gateOpen() ? `<span class="inline-cta"><span class="muted">No design outputs yet.</span>${btn('Add output', 'plus', 'ghost bold textbtn', 'out.new', {}, eg)}</span>` : '<span class="muted">The gate opens when Design Inputs is approved.</span>'}</td></tr>`
        : `<tr><td colspan="8" class="m" style="text-align:center;padding:30px">No outputs match. ${btn('Clear filters', '', 'sm ghost', 'out.clear')}</td></tr>`)}</tbody></table>
      <div class="small muted" style="margin-top:12px;display:flex;gap:8px;align-items:center">${ic('info')}Verification and validation are derived from protocol links and can't be edited here. Documents link from Document Control; builds are referenced by version, tag and commit hash, and no file is stored.</div>`}`;
  };

  /* ======================================================
     Page 2 · Review
     ====================================================== */
  const RF = () => filt('outputs-review', { seg: null });
  const scopeLabel = k => (riskOnly(k) ? tag('Risk-related outputs · risk assessment', 'risk', 'risk') : k === riskMgr() ? tag('Every output · risk assessment', 'risk', 'risk') : tag('Every output'));
  const roleLabel = k => [approversFor('outputs').includes(k) ? (k === 'LO' ? 'Quality · approver' : 'Approver') : '', k === independent() ? 'Independent' : '', k === riskMgr() ? 'Risk Manager' : ''].filter(Boolean).join(' · ') || prole(k);
  const riskCell = o => {
    if (!riskRel(o)) return '<span class="muted">—</span>';
    const a = assessOf(o);
    return a ? tag(a.verdict, a.verdict === 'Acceptable' ? 'ok' : 'red', a.verdict === 'Acceptable' ? 'check' : 'x') : tag('Not assessed', 'risk', 'risk');
  };
  const chips = o => `<div class="row" style="gap:6px">${reviewers().filter(k => inScope(k, o)).map(k => {
    const ok = doneBy(k, o);
    const m = markOf(k, o);
    return `<span class="sigchip ${ok ? 'ok' : ''}" title="${esc(pname(k))} · ${ok && m ? `reviewed ${dt(m.at)}` : 'not reviewed yet'}">${av(k, 22)}${ic(ok ? 'check' : 'clock')}</span>`;
  }).join('')}</div>`;
  const reviewRow = (o, page) => {
    const fl = openFlags(o.id);
    const mine = page === 'review' && inScope(V.me, o);
    const cell = !mine ? '' : doneBy(V.me, o) ? tag('Reviewed', 'ok', 'check')
      : phase() === 'review' && !confirmed(V.me) ? btn(needsAssess(V.me, o) ? 'Assess' : 'Review', 'eye', 'sm dark', 'out.review', { id: o.id }) : tag('Not reviewed', 'amber');
    return `<tr class="click ${V.drawer && V.drawer.id === o.id ? 'sel' : ''}" data-act="${page === 'review' ? 'out.review' : 'out.appr'}" data-id="${o.id}">
      <td>${idc(o.id)}</td>
      <td><b style="font-weight:600">${esc(o.title)}</b>${fl.length ? ` <span class="tag red" style="margin-left:6px">${ic('flag')}Flag</span>` : ''}<div class="small muted" style="margin-top:3px">${esc(o.identity)} · ${esc(o.crit) || '—'}</div></td>
      <td>${tag(esc(o.type), 'type', typeIcon[o.type])}</td>
      <td>${ids(o.inputs)}</td>
      <td>${riskCell(o)}</td>
      <td>${chips(o)}</td>
      ${page === 'review' ? `<td><div class="row" style="justify-content:flex-end">${cell}</div></td>` : ''}</tr>`;
  };
  const reviewersCard = (bare = false) => {
    const ph = phase();
    const rv = reviewers();
    const rows = rv.map(k => {
      const p = progOf(k);
      const c = G().confirms[k];
      const state = ph === 'entry' ? '' : c ? tag(`Confirmed ${d8(c.at)}`, 'ok', 'check') : p.done === p.total && p.total ? tag('Ready to confirm', 'amber') : p.done ? tag('In progress', 'blue') : tag('Not started');
      return `<tr><td style="width:300px">${who(k, esc(roleLabel(k)))}</td><td>${scopeLabel(k)}</td>
        <td style="width:220px">${ph === 'entry' ? `<span class="small muted">${plural(p.total, 'record')}</span>` : `<div class="row" style="gap:10px">${meter(p.total ? p.done / p.total * 100 : 0, c ? 'ok' : 'acc')}<span class="small m" style="white-space:nowrap">${p.done} / ${p.total}</span></div>`}</td>
        <td style="text-align:right">${state}${ph === 'review' && !c ? actAs(k) : ''}</td></tr>`;
    }).join('');
    const rr = activeOutputs().filter(riskRel);
    const ra = rr.filter(assessOf);
    const riskLine = rr.length ? `<div class="small" style="margin-top:12px;display:flex;gap:8px;align-items:center;flex-wrap:wrap">${ic('risk')}<b style="font-weight:600">Risk assessment</b> · ${esc(pname(riskMgr()))} ·
      ${tag(`${ra.filter(o => assessOf(o).verdict === 'Acceptable').length} acceptable`, 'ok')} ${badRisk().length ? tag(`${badRisk().length} not acceptable`, 'red') : ''} ${rr.length - ra.length ? tag(`${rr.length - ra.length} to assess`, 'risk') : ''}</div>` : '';
    const body = `<table class="tbl compact"><tbody>${rows || '<tr><td class="m">No reviewers. Set the stage approvers in Design Planning.</td></tr>'}</tbody></table>${riskLine}`;
    if (bare) return body;
    return card('Reviewers', body, '',
      ph === 'entry' ? `The review starts when ${esc(pname(pmKey()))} submits the gate. Each reviewer opens every output in their scope and marks it reviewed, then confirms.` : 'Each reviewer opens every output in their scope, marks it reviewed, then confirms their review.');
  };
  const myStrip = (panel = false) => {
    if (phase() !== 'review' || !reviewers().includes(V.me)) return '';
    const p = progOf(V.me);
    const c = G().confirms[V.me];
    const risk = riskOnly(V.me);
    const act_ = c ? `${tag(`You confirmed ${dt(c.at)}`, 'ok', 'check')}${btn('Withdraw', 'undo', 'sm ghost', 'gate.out.unconfirm')}`
      : `${panel && p.done < p.total ? btn(p.done ? 'Continue reviewing' : 'Start reviewing', 'eye', 'sm', 'gate.out.start') : ''}${btn('Confirm my review', 'check', 'sm green', 'gate.out.confirm', {}, p.done === p.total ? null : need(false, `Review every record in your scope first: ${p.total - p.done} left.`))}`;
    return `<div class="mystrip">${av(V.me, 34)}<div class="mt"><b>Your review</b><small>${risk ? 'You review the risk-related outputs and record a risk assessment on each.' : 'Open each output, check it against its linked inputs and mark it reviewed. Raise a flag if something is wrong.'}</small></div>
      <div class="mm">${meter(p.total ? p.done / p.total * 100 : 0, c ? 'ok' : 'acc')}<span class="small m">${p.done} of ${p.total} reviewed</span></div><div class="row">${act_}</div></div>`;
  };
  const reviewPage = () => {
    const ph = phase();
    const top = `${pageHead()}${gateBar('review')}`;
    if (!gateOpen() || ph === 'entry') return `${top}${reviewersCard()}`;
    const amRev = reviewers().includes(V.me);
    const f = RF();
    const segV = f.seg || (amRev && ph === 'review' && !confirmed(V.me) ? (riskOnly(V.me) ? 'risk' : 'todo') : 'all');
    const outs = activeOutputs();
    const todo = outs.filter(o => inScope(V.me, o) && !doneBy(V.me, o));
    const done = outs.filter(o => inScope(V.me, o) && doneBy(V.me, o));
    const list = { all: outs, todo, done, risk: outs.filter(riskRel), flag: outs.filter(o => openFlags(o.id).length) }[segV] || outs;
    const items = [...(amRev ? [['To review', todo.length, 'todo'], ['Reviewed by me', done.length, 'done']] : []), ['Risk-related', outs.filter(riskRel).length, 'risk'], ['Flagged', outs.filter(o => openFlags(o.id).length).length, 'flag'], ['All', outs.length, 'all']];
    const emptyMsg = { todo: 'Nothing left to review in your scope.', done: 'You have not marked any output reviewed yet.', risk: 'No risk-related outputs.', flag: 'No open flags.' }[segV] || 'No records.';
    return `${top}
      ${reviewersCard()}
      <div style="height:16px"></div>
      ${myStrip()}
      ${ph === 'review' && amRev ? banner('Check that each output meets the acceptance criteria of the inputs it links to, that its identity points to a released document or a tagged build, that its essential characteristics are identified, and that it implements the risk controls it claims. If not, raise a flag on it.', 'info', 'info') : ''}
      <div class="toolbar">${seg(items, segV, 'outrev.seg')}</div>
      ${list.length ? `<table class="tbl"><thead><tr><th>ID</th><th>Output, identity and acceptance criteria</th><th>Type</th><th>Design inputs</th><th>Risk assessment</th><th>Reviewed by</th><th></th></tr></thead><tbody>${list.map(o => reviewRow(o, 'review')).join('')}</tbody></table>` : empty(emptyMsg)}`;
  };

  /* ======================================================
     Page 3 · Approval
     ====================================================== */
  const signRowsOf = () => {
    const g = G();
    return approvers().map(k => {
      const s = g.signs.find(x => x.who === k);
      return `<div class="sigrow">${who(k, s ? `${esc(s.meaning)} · ${dt(s.at)}` : esc(roleLabel(k)))}<div class="row">${s ? st('Approved', 1)
        : k === V.me ? btn('Sign', 'pen', 'sm dark', 'gate.out.sign', {}, signBlock() ? need(false, signBlock()) : null) : `${tag('Pending', 'amber')}${actAs(k)}`}</div></div>`;
    }).join('');
  };
  const signoffBody = () => {
    const ph = phase();
    const g = G();
    const ap = approvers();
    if (ph === 'approved') return `<div class="stackv">${g.signs.map(s => manifest(s.who, dt(s.at), s.meaning)).join('')}</div>`;
    if (ph !== 'approval') return `<div class="stackv">${ap.map(k => who(k, esc(roleLabel(k)))).join('') || '<span class="small muted">No approvers. Set the stage approvers in Design Planning.</span>'}</div><p class="small muted" style="margin-top:10px">They sign the gate with an electronic signature once it is in approval.</p>`;
    return `<p class="small muted" style="margin-bottom:10px">Each approver signs once. The signature approves every design output in this gate.</p>${signRowsOf()}`;
  };
  const approvalPage = () => {
    const ph = phase();
    const g = G();
    const top = `${pageHead()}${gateBar('approval')}`;
    const ap = approvers();
    if (!gateOpen() || ph === 'entry' || ph === 'review') {
      return `${top}<div class="grid2">
        ${card('Readiness checks', checks(readiness()), '', 'Computed live. Every check must pass before the project manager can move the gate to approval.')}
        ${card('Approvers', `<div class="stackv">${ap.map(k => who(k, esc(roleLabel(k)))).join('')}</div>`, '', 'They sign the gate with an electronic signature once it is in approval.')}</div>`;
    }
    const outs = activeOutputs();
    const rv = reviewers();
    const rr = outs.filter(riskRel);
    const types = uniq(outs.map(o => o.type));
    const just = activeInputs().filter(i => i.noOutput).length;
    const pkg = card('Gate package', kv([
      ['Design outputs', `${plural(outs.length, 'record')} · ${esc(types.join(', '))}`],
      ['Input coverage', `${plural(activeInputs().length - just, 'input')} linked${just ? ` · ${just} justified without an output` : ''}`],
      ['Risk entries', `${plural(S.hazards.length, 'entry', 'entries')} with a mitigating output`],
      ['Submitted for review', g.submitted ? `${esc(pname(g.submitted.by))} · ${dt(g.submitted.at)}` : '—'],
      ['Reviews', `<div class="stackv" style="gap:6px">${rv.map(k => `<div class="row" style="gap:8px">${av(k, 22)}<span>${esc(pname(k))}</span>${G().confirms[k] ? tag(`Confirmed ${d8(G().confirms[k].at)}`, 'ok', 'check') : tag('Not confirmed', 'amber')}</div>`).join('')}</div>`],
      ['Risk assessment', rr.length ? `${esc(pname(riskMgr()))} · ${rr.filter(o => assessOf(o) && assessOf(o).verdict === 'Acceptable').length} of ${rr.length} acceptable` : 'No risk-related outputs'],
      ['Moved to approval', g.toApproval ? `${esc(pname(g.toApproval.by))} · ${dt(g.toApproval.at)}` : '—']
    ]));
    const sign = card('Sign-off', `${ph === 'approved' ? `<div class="stackv">${g.signs.map(s => manifest(s.who, dt(s.at), s.meaning)).join('')}</div>` : `<p class="small muted" style="margin-bottom:10px">Each approver signs once. The signature approves every design output in this gate.</p>${signRowsOf()}`}
      ${showReturn() ? `<div class="hr"></div><div class="row"><span class="small muted">Something needs to change?</span><span class="sp"></span>${btn('Reopen for editing', 'undo', 'sm ghost', 'gate.out.return', {}, returnGate())}</div>` : ''}`,
      ph === 'approved' ? tag('Locked', 'lockd', 'lock') : st(status(), 1));
    return `${top}<div class="with-rail"><div class="stackv">
        ${pkg}
        ${card('Design outputs in this gate', `<table class="tbl compact"><thead><tr><th>ID</th><th>Output</th><th>Type</th><th>Design inputs</th><th>Risk assessment</th><th>Reviewed by</th></tr></thead><tbody>${outs.map(o => reviewRow(o, 'approval')).join('')}</tbody></table>`)}
        ${card('Readiness checks', checks(readiness()), '', 'Computed live from the records and the review.')}
      </div><div class="rail">${sign}</div></div>`;
  };

  view('outputs', () => ({ main: register() }), 'outputs', 'Design outputs');
  view('outputs-review', () => ({ main: reviewPage() }), 'outputs', 'Design outputs · review');
  view('outputs-approval', () => ({ main: approvalPage() }), 'outputs', 'Design outputs · approval');
  view('output', p => {
    const from = p[1] === 'review' || p[1] === 'approval' ? p[1] : '';
    if (!V.drawer || V.drawer.id !== p[0]) V.drawer = { kind: 'output', id: p[0], tab: V.drawer?.tab || 'details', back: from ? `outputs-${from}` : 'outputs' };
    return { main: from === 'review' ? reviewPage() : from === 'approval' ? approvalPage() : register() };
  }, 'outputs', 'Design output');

  act('outrev.seg', d => { RF().seg = d.v; });
  act('out.review', d => { location.hash = `output/${d.id}/review`; return 'skip'; });
  act('out.appr', d => { location.hash = `output/${d.id}/approval`; return 'skip'; });
  act('out.open', d => { location.hash = `output/${d.id}`; return 'skip'; });
  act('out.q', (d, el) => { F().q = el.value; return 'skip'; });
  act('out.seg', d => { Object.assign(F(), { seg: d.v, cov: false }); });
  act('out.clear', () => { Object.assign(F(), { q: '', inp: '', seg: 'all' }); });
  act('out.cov', () => { F().cov = !F().cov; F().gate = false; });
  act('out.gate', () => { F().gate = !F().gate; F().cov = false; });
  act('out.inpview', d => { Object.assign(F(), { cov: false, inp: d.v, seg: 'all' }); });
  act('out.inpclear', () => { F().inp = ''; });
  act('out.linkfor', d => { if (!canEnter()) return; Object.assign(LF(), { mode: 'in', sel: d.id, unl: false, just: null }); location.hash = 'linking'; return 'skip'; });
  act('out.export', () => {
    DC.download(`design-outputs-${PROJECT.code}.csv`, DC.csv([['ID', 'Type', 'Title', 'Identity', 'Acceptance criteria', 'Essential characteristics', 'Design inputs', 'Mitigates', 'Verification', 'Validation', 'Status', 'Risk assessment', 'Reviewed by'],
      ...S.outputs.map(o => [o.id, o.type, o.title, o.identity, o.crit, o.essential || (o.essentialNA ? `N/A: ${o.essentialNA}` : ''), o.inputs.join(' '), mitigates(o).join(' '), verForOut(o.id).map(p => p.id).join(' '), valForOut(o.id).map(p => p.id).join(' '), o.status, assessOf(o) ? assessOf(o).verdict : '', reviewers().filter(k => doneBy(k, o)).map(pname).join('; ')])]), 'text/csv');
    log('exported', 'Design outputs CSV');
  });

  /* ---------- Add output ---------- */
  const inputItems = () => activeInputs().map(r => [r.id, `${idc(r.id)} ${esc(r.stmt)} <span class="muted small">· ${esc(r.status)}</span>`]);
  const IDENTITY_HINT = 'Documents: released Document Control number and revision, e.g. DOC-0490 · rev A. Software builds: version · tag · commit hash; no file is stored.';
  act('out.new', d => { if (canEnter() && can('author')) open('out.new', { pre: d.ids ? d.ids.split(',') : [] }); });
  modalView('out.new', m => modal({
    form: 'out.new', title: 'Add design output', sub: `${nextId('OUT', S.outputs)} · ${PROJECT.code}`,
    body: `<div class="fields">
      ${fld('Type', sel('type', TYPES, 'Specification'))}
      ${fld('Title', inp('title', '', { err: E('out.new', 'title'), ph: 'e.g. Door sensor interlock spec' }), { req: 1, err: E('out.new', 'title') })}
      ${fld('Identity', inp('identity', '', { err: E('out.new', 'identity'), ph: 'DOC-0490 · rev A   or   v1.0.0 · tag door-1.0.0 · 5c1e7a0' }), { full: 1, req: 1, err: E('out.new', 'identity'), hint: IDENTITY_HINT })}
      ${fld('Acceptance criteria', txa('crit', '', { rows: 2, ph: 'Contained here, or a reference to the document that holds them', err: E('out.new', 'crit') }), { full: 1, req: 1, err: E('out.new', 'crit') })}
      ${fld('Essential for safe and proper use', txa('essential', '', { rows: 2, ph: 'Characteristics essential for safe and proper use of the device' }), { full: 1, hint: 'Or leave empty and record why none apply below.' })}
      ${fld('Not applicable: justification', txa('essentialNA', '', { rows: 2, ph: 'Why this output carries no essential characteristic' }), { full: 1 })}
      ${fld('Linked design inputs', picks('inputs', inputItems(), m.pre, { h: 200, err: E('out.new', 'inputs') }), { full: 1, req: 1, err: E('out.new', 'inputs') })}
    </div>`,
    foot: foot('Created as In Progress. Documents link from Document Control.', sbtn('Create output', 'plus', 'dark', entryGate()))
  }));
  form('out.new', v => {
    if (!canEnter()) return {};
    const e = {};
    if (!v.title) e.title = 'Give the output a title.';
    if (!v.identity) e.identity = 'Identity is required.';
    else { const gap = identityGap({ type: v.type, identity: v.identity }); if (gap) e.identity = `Add the ${gap.charAt(0).toLowerCase()}${gap.slice(1)}.`; }
    if (!v.crit) e.crit = 'Acceptance criteria are required, contained or referenced.';
    if (!v.inputs.length) e.inputs = 'Link at least one design input.';
    if (Object.keys(e).length) return e;
    const id = nextId('OUT', S.outputs);
    S.outputs.push({ id, type: v.type, title: v.title, identity: v.identity, inputs: v.inputs, crit: v.crit, essential: v.essential, essentialNA: v.essential ? '' : v.essentialNA, rev: 1, status: 'In Progress', review: null, signs: [] });
    log('created', id, `${v.type}: ${v.title}`);
    Object.assign(F(), { hl: id, cov: false });
    close();
    G();
    toast(`${id} created`, { sub: `Linked to ${v.inputs.join(', ')}`, kind: 'ok' });
  });

  /* ---------- Input justification (no output needed) ---------- */
  act('out.just', d => { if (canEnter()) open('out.just', { id: d.id }); });
  modalView('out.just', m => modal({
    form: 'out.just', title: `No design output for ${esc(m.id)}`, sub: esc(DC.titleOf(rec(m.id))),
    body: `<div class="stackv">${fld('Justification', txa('just', '', { rows: 4, ph: 'e.g. Met through supplier declarations held by purchasing. Checked at incoming inspection.', err: E('out.just', 'just') }), { req: 1, err: E('out.just', 'just') })}
      ${kv([['Recorded by', who(V.me)], ['Date', d8(now())], ['Reviewed at', 'Design Outputs gate review']])}</div>`,
    foot: foot('The justification is saved to the audit log', sbtn('Record justification', 'check'))
  }));
  form('out.just', v => {
    if (!canEnter()) return {};
    if (!v.just) return { just: 'A justification is required.' };
    const i = rec(V.modal.id);
    i.noOutput = { just: v.just, by: V.me, at: now() };
    log('recorded no-output justification', i.id, v.just);
    toast(`${i.id} justified · no design output`, { sub: 'Coverage updated' });
    close();
  });
  act('out.unjust', d => { if (!canEnter()) return; const i = rec(d.id); i.noOutput = null; log('removed no-output justification', i.id); toast(`${i.id} needs an output again`); });

  /* ---------- Mitigating outputs for a risk entry ---------- */
  act('haz.mit', d => { if (canEnter()) open('haz.mit', { id: d.id }); });
  modalView('haz.mit', m => {
    const h = rec(m.id);
    return modal({
      form: 'haz.mit', title: `Mitigating outputs for ${esc(h.id)}`, sub: `${esc(h.hazard)} · ${esc(h.situation)}`,
      body: fld('Outputs that implement a control for this risk', picks('outs', activeOutputs().map(o => [o.id, `${idc(o.id)} ${esc(o.title)} <span class="muted small">· ${esc(o.type)}</span>`, locked(o) ? `${o.id} is ${o.status.toLowerCase()}. Changing its links needs a design change.` : '']), h.mitigations, { h: 300 }), { full: 1 }),
      foot: foot('Saved to the risk log. The Risk Manager is notified.', sbtn('Save links', 'link'))
    });
  });
  form('haz.mit', v => {
    if (!canEnter()) return {};
    const h = rec(V.modal.id);
    const keep = h.mitigations.filter(id => rec(id) && locked(rec(id)));
    const before = h.mitigations.join();
    h.mitigations = uniq([...keep, ...v.outs]);
    if (before !== h.mitigations.join()) {
      h.mitigations.forEach(id => { const o = rec(id); if (o && editable(o)) o.v = ver(o) + 1; });
      log('updated mitigating outputs on', h.id, h.mitigations.join(', ') || 'none');
      toast(`${h.id} mitigations saved`, { sub: h.mitigations.length ? `Mitigated by ${h.mitigations.join(', ')}` : 'No mitigating output', who: riskMgr() });
    }
    close();
  });

  /* ======================================================
     Record drawer
     ====================================================== */
  const tabs = (o, tab) => {
    const nf = S.flags.filter(f => f.target === o.id).length;
    const nr = outRisks(o).length;
    return `<div class="tabs dtabs">${[['details', 'Details'], ['flags', `Review flags${nf ? ` · ${nf}` : ''}`], ['risk', `Risk${nr ? ` · ${nr}` : ''}`], ['history', 'History']]
      .map(([k, l]) => `<button type="button" class="${k === tab ? 'on' : ''}" data-act="drawer.tab" data-v="${k}">${l}</button>`).join('')}</div>`;
  };
  const riskForm = o => {
    const a = assessOf(o);
    if (confirmed(V.me)) return `<div class="small">${ic('risk')} Your risk assessment: ${a ? `${riskCell(o)}${a.note ? ` · ${esc(a.note)}` : ''}` : tag('Not assessed', 'risk')}</div>`;
    return `<form data-form="gate.out.risk" data-fid="${o.id}" novalidate>
      <div class="small" style="font-weight:600;margin-bottom:10px;display:flex;gap:8px;align-items:center">${ic('risk')} Risk assessment ${ids(outRisks(o))}</div>
      <div class="stackv">
        ${fld('Outcome', radios('verdict', [['Acceptable', 'Acceptable', 'The output implements its risk controls and they can be verified'], ['Not acceptable', 'Not acceptable', 'A control is missing or inadequate. Needs rework before approval']], a ? a.verdict : '', 'row2'), { req: 1, err: E('gate.out.risk', 'verdict') })}
        ${fld('Comment', txa('note', a ? a.note : '', { rows: 2, ph: 'The basis for your assessment, or what must change', err: E('gate.out.risk', 'note') }), { err: E('gate.out.risk', 'note') })}
      </div>
      <div class="row" style="margin-top:10px">${sbtn(a ? 'Update assessment' : 'Save assessment', 'check', 'sm dark')}<span class="sp"></span>${a ? btn('Next to review', 'arrow', 'sm', 'gate.out.next', { id: o.id }) : ''}</div>
      ${a ? `<div class="small muted" style="margin-top:8px">Saved ${dt(a.at)} · marked reviewed</div>` : ''}</form>`;
  };
  const reviewing = o => phase() === 'review' && inScope(V.me, o) && !confirmed(V.me);
  const reviewActs = o => {
    if (!reviewing(o) || needsAssess(V.me, o)) return '';
    return markOf(V.me, o)
      ? `${btn('Undo', 'undo', 'ghost', 'gate.out.unmark', { id: o.id })}${btn('Next to review', 'arrow', '', 'gate.out.next', { id: o.id })}`
      : btn('Mark reviewed', 'check', 'dark', 'gate.out.mark', { id: o.id });
  };
  const reviewCard = o => (reviewing(o) && needsAssess(V.me, o) ? `<div class="myrev">${riskForm(o)}</div>` : '');
  const identityView = o => isBuild(o)
    ? `<span class="mono">${esc(o.identity)}</span><div class="small muted" style="margin-top:4px">Build system reference · no file stored</div>`
    : `${esc(o.identity) || '<span class="tag red">Missing</span>'}${o.type !== 'Other' ? `<div class="small muted" style="margin-top:4px">${ic('lock')} Released · Document Control</div>` : ''}`;
  const detailsTab = o => {
    const ph = phase();
    const canEdit = editable(o) && can('author') && (ph === 'entry' ? gateOpen() : ph === 'approved');
    const fl = openFlags(o.id);
    const vers = verForOut(o.id).map(p => p.id);
    const vals = valForOut(o.id).map(p => p.id);
    const raised = S.hazards.filter(h => h.origin === o.id).map(h => h.id);
    const topBanner = o.status === 'Approved'
      ? banner(`Approved and locked${o.approvedAt ? ` on ${d8(o.approvedAt)}` : ''}. Changes go through design change control, which pre-links this record.`, 'lock', 'lock', btn('Raise design change', 'chg', 'sm', 'change.new', { ids: o.id }, 'change.raise'))
      : ph === 'review' && !reviewers().includes(V.me) ? banner('The Design Outputs gate is in review. Records are locked: nothing can be changed.', 'info', 'lock', go('Review', 'eye', 'sm', 'outputs-review'))
        : isReturned(o) ? banner(`Returned by <b>${esc(pname(o.returned.by))}</b> on ${d8(o.returned.at)}: ${esc(o.returned.text)} Fix it and submit again.`, '', 'undo') : '';
    const miss = missing(o);
    const body = canEdit ? `<form data-form="out.edit" data-fid="${o.id}" novalidate><div class="fields">
        ${fld('Type', sel('type', TYPES, o.type))}
        ${fld('Status', sel('status', ['Planned', 'In Progress', 'Delayed', 'Cancelled'], o.status))}
        ${fld('Title', inp('title', o.title, { err: E('out.edit', 'title') }), { full: 1, req: 1, err: E('out.edit', 'title') })}
        ${fld('Identity', inp('identity', o.identity, { err: E('out.edit', 'identity') }), { full: 1, req: 1, err: E('out.edit', 'identity'), hint: IDENTITY_HINT })}
        ${fld('Acceptance criteria', txa('crit', o.crit, { rows: 2, err: E('out.edit', 'crit') }), { full: 1, req: 1, err: E('out.edit', 'crit'), hint: 'Contained here, or a reference to the document that holds them.' })}
        ${fld('Essential for safe and proper use', txa('essential', o.essential, { rows: 2 }), { full: 1 })}
        ${fld('Not applicable: justification', txa('essentialNA', o.essentialNA || '', { rows: 2, ph: 'Only if no essential characteristic applies' }), { full: 1 })}
        ${fld('Linked design inputs', picks('inputs', inputItems(), o.inputs, { h: 180, err: E('out.edit', 'inputs') }), { full: 1, req: 1, err: E('out.edit', 'inputs') })}
      </div><div class="row" style="margin-top:12px">${miss.length ? `<span class="small" style="color:var(--amber-ink, #8a5a00)">Missing: ${esc(miss.join(', '))}</span>` : ''}<span class="sp"></span>${sbtn('Save changes', 'check', 'sm')}</div></form>`
      : kv([['Type', esc(o.type)], ['Identity', identityView(o)], ['Revision', `rev ${o.rev || 1}`],
        ['Acceptance criteria', esc(o.crit) || '<span class="tag red">Missing</span>'],
        ['Essential for safe use', o.essential ? esc(o.essential) : o.essentialNA ? `${tag('N/A', '', 'check')} <span class="small muted">${esc(o.essentialNA)}</span>` : '<span class="tag red">Missing</span>']]);
    const gatePart = ph === 'approved' ? approvalCard(o, { blocked: fl.length ? `Open review flag on ${o.id} blocks approval. Resolve it first.` : '' }) : '';
    const revs = (o.history || []).length ? `<div class="hr"></div><div class="small" style="font-weight:600;margin-bottom:8px">Revisions</div><ul class="checks">${[...o.history.map(h => [h.v, h.note, h.at, 'wait']), [`rev ${o.rev || 1}`, `current · ${o.status}`, o.approvedAt, o.status === 'Approved' ? 'ok' : 'wait']].reverse().map(([v, n, at, s]) => `<li><span class="dot ${s}">${ic(s === 'ok' ? 'check' : 'clock')}</span><div><b style="font-weight:600">${esc(v)}</b> · ${esc(n)}<small>${at ? d8(at) : '—'}</small></div></li>`).join('')}</ul>` : '';
    return `${topBanner}
      ${reviewCard(o) ? `${reviewCard(o)}<div style="height:14px"></div>` : ''}
      ${editable(o) && ph === 'entry' && gateOpen() && !can('author') ? `<div class="small muted" style="margin-bottom:12px">${ic('lock')} Read-only for ${esc(prole(V.me))}. ${actAs(DC.firstDO())}</div>` : ''}
      ${body}
      ${gatePart ? `<div class="hr"></div>${gatePart}` : ''}
      <div class="hr"></div>
      <div class="small" style="font-weight:600;margin-bottom:8px">Traceability</div>
      ${kv([['Design inputs', ids(o.inputs)], ['Mitigates', ids(mitigates(o))], ...(raised.length ? [['Risk entries raised here', ids(raised)]] : []),
        ['Verification', `${vchips(vers)} <span class="small muted">derived</span>`], ['Validation', `${vchips(vals)} <span class="small muted">derived</span>`]])}
      ${revs}
      ${o.comments && o.comments.length ? `<div class="hr"></div><div class="small" style="font-weight:600">Review comments</div>${comments(o)}` : ''}`;
  };
  form('out.edit', (v, d) => {
    const o = rec(d.fid);
    if (!editable(o) || !(phase() === 'entry' || phase() === 'approved')) return {};
    const e = {};
    if (!v.title) e.title = 'Title is required.';
    if (!v.identity) e.identity = 'Identity is required.';
    else { const gap = identityGap({ type: v.type, identity: v.identity }); if (gap) e.identity = `Add the ${gap.charAt(0).toLowerCase()}${gap.slice(1)}.`; }
    if (!v.crit) e.crit = 'Acceptance criteria are required.';
    if (!v.inputs.length) e.inputs = 'Link at least one design input.';
    if (Object.keys(e).length) return e;
    const na = v.essential ? '' : v.essentialNA;
    const changed = ['type', 'status', 'title', 'identity', 'crit', 'essential'].filter(k => (o[k] || '') !== v[k]);
    if ((o.essentialNA || '') !== na) changed.push('essentialNA');
    if (o.inputs.join() !== v.inputs.join()) changed.push('inputs');
    Object.assign(o, { type: v.type, status: v.status, title: v.title, identity: v.identity, crit: v.crit, essential: v.essential, essentialNA: na, inputs: v.inputs });
    if (changed.length) {
      if (changed.some(k => k !== 'status')) o.v = ver(o) + 1; // an edit clears review marks and risk assessments on this output
      log('edited', o.id, `Changed ${changed.join(', ')}`);
      toast(`${o.id} saved`, { sub: changed.some(k => k !== 'status') && Object.values(G().marks).some(m => m[o.id]) ? 'Reviewers review this output again at the next submission' : '' });
    }
  });

  const flagsTab = o => {
    const list = S.flags.filter(f => f.target === o.id).sort((a, b) => (a.status === 'Open' ? -1 : 1) - (b.status === 'Open' ? -1 : 1));
    return list.map(DC.flagCard).join('') || empty('No review flags on this output.');
  };
  const riskTab = o => {
    const hs = outRisks(o).map(rec).filter(Boolean);
    const lockedNow = phase() === 'review' || phase() === 'approval';
    const canEdit = editable(o) && canEnter() && can('author');
    const hazRow = h => `<div class="file" style="margin-bottom:8px"><span class="ic" style="color:var(--risk)">${ic('risk')}</span><div style="flex:1"><b>${idc(h.id)} ${esc(h.hazard)}</b><small>${esc(h.situation)} · ${h.origin === o.id ? 'raised on this output' : `from ${esc(h.origin)}`} · mitigated by ${liveMits(h).join(', ') || 'nothing yet'}</small></div>${h.mitigations.includes(o.id) ? tag('Mitigates', 'ok', 'check') : tag('Not a mitigation', '')}</div>`;
    return `${hs.map(hazRow).join('') || '<p class="small muted" style="margin-bottom:10px">This output mitigates no risk entry.</p>'}
      ${riskRel(o) && phase() !== 'entry' ? `<div class="small" style="margin:10px 0;display:flex;gap:8px;align-items:center">${ic('shield')}<b style="font-weight:600">Gate risk assessment</b> ${riskCell(o)}${assessOf(o) && assessOf(o).note ? `<span class="muted">${esc(assessOf(o).note)}</span>` : ''}</div>` : ''}
      ${lockedNow ? `<p class="small muted" style="margin-top:12px">${ic('lock')} Risk links on this output wait until the gate is back in progress.</p>` : canEdit ? `
      <div class="card" style="margin-top:12px">
        <div class="ch"><div><h3>${ic('link')} Risk entries this output mitigates</h3><div class="desc">Link every risk entry whose control this output implements.</div></div></div>
        <form data-form="out.mit" data-fid="${o.id}" novalidate>${picks('haz', S.hazards.map(h => [h.id, `${idc(h.id)} ${esc(h.hazard)} <span class="muted small">· ${esc(h.situation)}</span>`]), mitigates(o), { h: 220 })}
        <div class="row" style="margin-top:12px"><span class="sp"></span>${sbtn('Save links', 'link', 'sm', 'risk.edit')}</div></form>
      </div>
      <div class="card" style="border-color:#f1c3ae;margin-top:12px">
        <div class="ch"><div><h3>${ic('risk')} New risk entry on ${o.id}</h3><div class="desc">Qualitative capture. Severity and probability are analysed in the risk module.</div></div><span class="id haz" style="opacity:.6">${nextId('HAZ', S.hazards)}</span></div>
        <form data-form="haz.out" data-fid="${o.id}" novalidate><div class="fields">
          ${fld('Hazard', inp('hazard', '', { ph: 'e.g. Watchdog reset during delivery', err: E('haz.out', 'hazard') }), { req: 1, full: 1, err: E('haz.out', 'hazard') })}
          ${fld('Hazardous situation', inp('situation', '', { ph: 'What happens to the patient or user', err: E('haz.out', 'situation') }), { req: 1, full: 1, err: E('haz.out', 'situation') })}
          ${DC.ro('Originating stage', 'Design Outputs', { cls: 'ro', lab: ` ${tag('Auto', '', 'lock')}` })}
          ${DC.ro('Originating record', `${idc(o.id)} ${esc(o.title)}`, { cls: 'ro', lab: ` ${tag('Auto', '', 'lock')}` })}
        </div><div class="row" style="margin-top:14px"><span class="sp"></span>${sbtn('Save risk entry', 'check', 'dark sm', 'risk.edit')}</div></form>
      </div>` : ''}`;
  };
  form('out.mit', (v, d) => {
    const o = rec(d.fid);
    if (!o || !editable(o) || !canEnter()) return {};
    const want = v.haz;
    const changed = [];
    S.hazards.forEach(h => {
      const has = h.mitigations.includes(o.id);
      if (want.includes(h.id) && !has) { h.mitigations.push(o.id); changed.push(`+${h.id}`); }
      if (!want.includes(h.id) && has) { h.mitigations = h.mitigations.filter(x => x !== o.id); changed.push(`−${h.id}`); }
    });
    if (changed.length) { o.v = ver(o) + 1; log('updated mitigation links on', o.id, changed.join(' ')); toast(`${o.id} risk links saved`, { sub: changed.join(' '), who: riskMgr() }); }
    else toast('No link changes');
  });
  form('haz.out', (v, d) => {
    if (!canEnter()) return {};
    const e = {};
    if (!v.hazard) e.hazard = 'Describe the hazard.';
    if (!v.situation) e.situation = 'Describe the hazardous situation.';
    if (Object.keys(e).length) return e;
    const id = nextId('HAZ', S.hazards);
    S.hazards.push({ id, hazard: v.hazard, situation: v.situation, origin: d.fid, mitigations: [], by: V.me, at: now() });
    log('added risk entry', id, `On ${d.fid}: ${v.hazard}`);
    toast(`${id} added to the risk log`, { sub: 'Risk Manager notified · link a mitigating output before review', who: riskMgr() });
  });

  drawerView('output', dr => {
    const o = rec(dr.id);
    if (!o) return '';
    const tab = dr.tab || 'details';
    const fl = openFlags(o.id);
    const myTag = phase() === 'review' && inScope(V.me, o) ? (doneBy(V.me, o) ? tag('Reviewed by you', 'ok', 'check') : tag(needsAssess(V.me, o) ? 'Awaiting your risk assessment' : 'Awaiting your review', 'amber')) : '';
    return drawer({
      wide: 1,
      head: `<div class="row">${idc(o.id)}${tag(esc(o.type), 'type', typeIcon[o.type])}${st(o.status, 1)}${myTag}${fl.map(f => `<span class="tag red">${ic('flag')}${esc(f.type)}</span>`).join('')}${xbtn()}</div>
        <h2 style="margin-top:12px">${esc(o.title)}</h2><div class="small muted" style="margin-top:4px"><span class="${isBuild(o) ? 'mono' : ''}">${esc(o.identity)}</span> · Acceptance criteria: ${esc(o.crit) || '—'}</div>
        ${tabs(o, tab)}`,
      body: tab === 'flags' ? flagsTab(o) : tab === 'risk' ? riskTab(o) : tab === 'history' ? historyList(o.id) : detailsTab(o),
      foot: `${btn('Raise flag', 'flag', '', 'flag.new', { id: o.id })}<span class="sp"></span>${reviewActs(o)}`
    });
  });

  /* ======================================================
     Link panel (inputs ↔ outputs, many-to-many)
     Editable only while the gate is in record entry.
     ====================================================== */
  const LF = () => filt('link', { mode: 'in', sel: null, unl: true, just: null });
  const linkingPage = () => {
    const f = LF();
    const unl = unlinked();
    const canLink = can('author') && canEnter();
    let left, right, selRec;
    if (f.mode === 'in') {
      const list = activeInputs().filter(i => !f.unl || !outsFor(i.id).length);
      if (!f.sel || !list.some(i => i.id === f.sel)) f.sel = list[0]?.id || null;
      selRec = f.sel && rec(f.sel);
      left = list.map(i => {
        const just = i.noOutput;
        const on = i.id === f.sel;
        return `<div class="item ${on ? 'sel' : ''}" data-act="link.sel" data-id="${i.id}"><span class="rb ${on ? 'on' : ''}"></span><div class="txt">${idc(i.id)} &nbsp;${esc(i.stmt)}<small>${esc(i.cat)} · ${esc(i.status)} · ${outsFor(i.id).length ? `${plural(outsFor(i.id).length, 'output')}` : just ? 'Justified · no output' : '<span style="color:var(--red)">No output</span>'}</small>
          ${just ? `<div class="justify"><div class="small"><b>Justification</b> · ${esc(just.just)}</div><div class="small muted">${esc(pname(just.by))} · ${d8(just.at)}</div>${canLink ? btn('Remove justification', 'undo', 'sm ghost', 'link.unjust', { id: i.id }, 'author') : ''}</div>`
            : f.just === i.id && canLink ? `<form class="justify" data-form="link.just" data-fid="${i.id}" novalidate>${fld('Justification for no design output', txa('just', '', { rows: 3, ph: 'e.g. Met through supplier declarations held by purchasing. Checked at incoming inspection.', err: E('link.just', 'just') }), { req: 1, err: E('link.just', 'just') })}<div class="row" style="margin-top:10px">${sbtn('Save justification', '', 'sm dark')}${btn('Cancel', '', 'sm ghost', 'link.justopen', { id: '' })}</div></form>`
              : !outsFor(i.id).length && on && canLink ? `<div style="margin-top:8px">${btn('No output needed…', 'x', 'sm ghost', 'link.justopen', { id: i.id }, 'author')}</div>` : ''}
        </div></div>`;
      }).join('') || `<div class="empty" style="margin:14px">Every input has an output. ${btn('Show all', '', 'sm ghost', 'link.unl')}</div>`;
      const cur = selRec ? outsFor(selRec.id).map(o => o.id) : [];
      right = selRec ? `<form data-form="link.save" data-fid="${selRec.id}" data-mode="in" novalidate>${activeOutputs().map(o => {
        const lk = locked(o) || !canLink;
        return `<label class="item pick-item ${lk ? 'lock' : ''}" title="${locked(o) ? 'Locked: approved or under review. Linking needs a design change.' : ''}"><input type="checkbox" name="outs[]" value="${o.id}" ${cur.includes(o.id) ? 'checked' : ''} ${lk ? 'disabled' : ''}><span class="cb"></span><div class="txt">${idc(o.id)} &nbsp;${esc(o.title)}<small>${esc(o.type)} · links ${o.inputs.join(', ') || 'nothing'}${locked(o) ? ` · ${ic('lock')} ${esc(o.status)}` : ''}</small></div></label>`;
      }).join('')}
        <div class="lfoot">${canLink ? btn('New output for this input', 'plus', 'sm ghost', 'out.new', { ids: selRec.id }, 'author') : ''}<span class="sp"></span>${canLink ? sbtn('Save links', 'link', 'dark sm', 'author') : ''}</div></form>` : '';
    } else {
      const list = activeOutputs();
      if (!f.sel || !list.some(o => o.id === f.sel)) f.sel = list[0]?.id || null;
      selRec = f.sel && rec(f.sel);
      left = list.map(o => `<div class="item ${o.id === f.sel ? 'sel' : ''}" data-act="link.sel" data-id="${o.id}"><span class="rb ${o.id === f.sel ? 'on' : ''}"></span><div class="txt">${idc(o.id)} &nbsp;${esc(o.title)}<small>${esc(o.type)} · ${esc(o.status)}${locked(o) ? ` · ${ic('lock')} locked` : ''}</small></div></div>`).join('');
      const lk = selRec && (locked(selRec) || !canLink);
      right = selRec ? `<form data-form="link.save" data-fid="${selRec.id}" data-mode="out" novalidate>${selRec && locked(selRec) ? `<div class="banner lock" style="margin:12px">${ic('lock')}<span>${selRec.id} is ${esc(selRec.status.toLowerCase())}. Links are read-only.</span></div>` : ''}
        ${activeInputs().map(i => `<label class="item pick-item ${lk ? 'lock' : ''}"><input type="checkbox" name="ins[]" value="${i.id}" ${selRec.inputs.includes(i.id) ? 'checked' : ''} ${lk ? 'disabled' : ''}><span class="cb"></span><div class="txt">${idc(i.id)} &nbsp;${esc(i.stmt)}<small>${esc(i.cat)} · ${esc(i.status)}</small></div></label>`).join('')}
        <div class="lfoot"><span class="sp"></span>${lk ? '' : sbtn('Save links', 'link', 'dark sm', 'author')}</div></form>` : '';
    }
    return `${head('Link inputs to outputs', `<b>${PROJECT.code}</b> · Many-to-many: one input can link to several outputs`,
        seg([['Inputs → Outputs', null, 'in'], ['Outputs → Inputs', null, 'out']], f.mode, 'link.mode') + go('Done', 'check', 'dark', 'outputs'), `<a href="#outputs">Design Outputs</a>${ic('chev')}Link panel`)}
      ${!canEnter() && gateOpen() ? banner(`The Design Outputs gate is ${esc(status())}. Links are locked until the gate is back in progress.`, 'lock', 'lock')
        : unl.length ? banner(`<b>${plural(unl.length, 'input')}</b> ${unl.length > 1 ? 'have' : 'has'} no output: ${unl.map(i => i.id).join(', ')}. The gate can't go to review until each one is linked or has a recorded justification.`, 'red', 'risk')
          : banner('Every design input is linked to an output or has a justification.', 'ok', 'check')}
      ${canEnter() && !can('author') ? banner(`Read-only for ${esc(prole(V.me))}. ${actAs(DC.firstDO())}`, 'lock', 'lock') : ''}
      <div class="lp">
        <div class="col"><div class="ch"><b>${f.mode === 'in' ? 'Design inputs' : 'Design outputs'}</b>${f.mode === 'in' ? tag(`${unl.length} unlinked`, unl.length ? 'red' : 'ok') : ''}
          ${f.mode === 'in' ? `<span class="right row small muted">Unlinked only ${toggle(f.unl, 'link.unl')}</span>` : ''}</div>${left}</div>
        <div class="mid"><span>${ic('link')}</span></div>
        <div class="col"><div class="ch"><b>${f.mode === 'in' ? 'Design outputs' : 'Design inputs'}</b><span class="right small muted">${selRec ? `For ${selRec.id} · select one or many` : 'Select an item on the left'}</span></div>${right}</div>
      </div>
      <div class="card tight" style="margin-top:14px;display:flex;align-items:center;gap:14px">${ic('info')}<span class="small muted">Approved and under-review outputs are locked. To link one, raise a design change or create a new output.</span><span class="sp"></span><span class="small">Gap counter <b>${unl.length}</b></span></div>`;
  };
  view('linking', () => ({ main: linkingPage() }), 'outputs', 'Input–output links');
  act('link.mode', d => { const f = LF(); f.mode = d.v; f.sel = null; f.just = null; });
  act('link.sel', (d, el, e) => { if (e.target.closest('form, button, a')) return 'skip'; LF().sel = d.id; LF().just = null; });
  act('link.unl', () => { LF().unl = !LF().unl; });
  act('link.justopen', d => { LF().just = d.id || null; V.err = null; });
  form('link.just', (v, d) => {
    if (!canEnter()) return {};
    if (!v.just) return { just: 'A justification is required.' };
    rec(d.fid).noOutput = { just: v.just, by: V.me, at: now() };
    LF().just = null;
    log('recorded no-output justification', d.fid, v.just);
    toast(`${d.fid} justified · no design output`, { sub: 'Gap counter updated' });
  });
  act('link.unjust', d => { if (!canEnter()) return; rec(d.id).noOutput = null; log('removed no-output justification', d.id); });
  form('link.save', (v, d) => {
    if (!canEnter()) return {};
    if (d.mode === 'in') {
      const id = d.fid;
      const want = v.outs;
      const changed = [];
      activeOutputs().forEach(o => {
        if (locked(o)) return;
        const has = o.inputs.includes(id);
        if (want.includes(o.id) && !has) { o.inputs.push(id); o.v = ver(o) + 1; changed.push(`+${o.id}`); }
        if (!want.includes(o.id) && has) { o.inputs = o.inputs.filter(x => x !== id); o.v = ver(o) + 1; changed.push(`−${o.id}`); }
      });
      if (changed.length) { log('updated links on', id, changed.join(' ')); toast(`${id} links saved`, { sub: changed.join(' ') }); }
      else toast('No link changes');
    } else {
      const o = rec(d.fid);
      if (locked(o)) return {};
      const before = o.inputs.join();
      o.inputs = v.ins;
      if (before !== o.inputs.join()) { o.v = ver(o) + 1; log('updated links on', o.id, `Inputs: ${o.inputs.join(', ')}`); toast(`${o.id} links saved`); }
    }
  });

  /* ---------- Demo states (used by modules/demo.js) ----------
     review   — submitted two days ago: Quality has confirmed, the
                design lead is half way, the independent reviewer has
                not started, the Risk Manager has assessed two outputs.
     approval — every reviewer confirmed, the gate in approval with
                Quality's signature.
     approved — the gate approved with every signature. */
  const demoGate = level => {
    const g = S.outputGate = fresh(1);
    const outs = activeOutputs();
    const t0 = Date.now() - 2 * 864e5;
    const at = h => new Date(t0 + h * 36e5).toISOString();
    outs.forEach(o => { Object.assign(o, { status: 'Under Review', review: null, signs: [] }); delete o.returned; delete o.comments; delete o.approvedAt; });
    const rv = reviewersNow();
    Object.assign(g, { phase: 'review', submitted: { by: pmKey(), at: at(0) }, reviewers: rv });
    S.stages.outputs.status = 'In Review';
    const full = level !== 'review';
    const rm = riskMgr();
    const markList = (k, list, h) => { g.marks[k] ||= {}; list.forEach((o, i) => { g.marks[k][o.id] = { at: at(h + i * 0.1), v: ver(o) }; }); };
    rv.filter(k => k !== rm || !riskOnly(k)).forEach((k, i) => {
      const sc = scopeOf(k);
      const n = full || i === 0 ? sc.length : i === 1 ? Math.ceil(sc.length / 2) : 0;
      markList(k, sc.slice(0, n), 3 + i * 4);
      if (n === sc.length) g.confirms[k] = { at: at(6 + i * 4) };
    });
    const rr = outs.filter(riskRel);
    rr.slice(0, full ? rr.length : 2).forEach((o, i) => {
      g.risk[o.id] = { verdict: 'Acceptable', note: 'The output implements the linked risk controls, and verification covers them.', by: rm, at: at(20 + i * 0.2), v: ver(o) };
      (g.marks[rm] ||= {})[o.id] = { at: at(20 + i * 0.2), v: ver(o) };
    });
    if (full && rv.includes(rm)) g.confirms[rm] = { at: at(24) };
    if (!full) return;
    const ap = uniq([...approversFor('outputs'), ...rv]);
    Object.assign(g, { phase: 'approval', toApproval: { by: pmKey(), at: at(26) }, approvers: ap, signs: [{ who: ap[0], meaning: 'Approval', at: at(30) }] });
    S.stages.outputs.status = 'In Approval';
    if (level === 'approved') { g.signs = ap.map((k, i) => ({ who: k, meaning: 'Approval', at: at(30 + i) })); approveGate(); }
  };
  DC.outputGateDemo = demoGate;

  /* ---------- Tour aliases ---------- */
  alias('outputs-register', 'outputs', () => { Object.assign(F(), { seg: 'all', cov: false, gate: false, inp: '' }); });
  alias('outputs-coverage', 'outputs', () => { Object.assign(F(), { cov: true, gate: false }); });
  alias('outputs-linking', 'linking', () => { LF().mode = 'in'; LF().unl = true; });
  alias('outputs-locked', 'output/OUT-007', () => { V.drawer = { kind: 'output', id: 'OUT-007', tab: 'details', back: 'outputs' }; });
})();
