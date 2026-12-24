/* ==========================================================
   Stage 2 — Design Inputs
   The Design Inputs gate moves through five states, shown as the
   status badge and the gate track at the top of every inputs page:

     Open         The gate is open (Design Planning is approved) and
                  has no records yet.
     In Progress  Design Owners add and complete requirements. The
                  project manager submits the whole set for review.
     In Review    Records are locked. Each reviewer opens every record
                  in their scope and marks it reviewed. The Risk
                  Manager records a risk assessment on each
                  risk-related input. Each reviewer then confirms
                  their review. When all have confirmed, the project
                  manager is notified and moves the gate to approval.
     In Approval  Each stage approver signs the gate with an
                  electronic signature.
     Approved     The last signature approves and locks every record
                  and opens Design Outputs.

   The project manager can return the gate to In Progress from
   review; the project manager or an approver can return it from
   approval. Review marks and risk assessments stay on records that
   are not edited afterwards, so reviewers only revisit what changed.

   Also here: the requirements register (search, filters, inline
   add), the record drawer, review flags with threads, inline hazard
   capture, and category coverage with N/A justifications.
   ========================================================== */
(() => {
  'use strict';
  const {
    S, V, PROJECT, ic, esc, uniq, pname, prole, isP, now, d8, ago, log, can, need,
    stageDef, stageOk, rec, nextId, editable, activeInputs, openFlags, outsFor, verFor, needsForInput, inputRisks, hazCov,
    av, st, idc, ids, vchips, tag, banner, head, card, kv, checks, meter, manifest, btn, go, actAs, seg, searchBox,
    E, fld, inp, txa, sel, radios, sbtn, view, act, form, modalView, drawerView, alias, open, close, modal, foot, drawer, xbtn,
    approvalCard, comments, historyList, prompt, toast, taskSource, badge, filt, readyFor, missing,
    openSign, confirmBox, andJoin, dt, who, empty, approversFor, approveStage, save
  } = DC;

  const F = () => filt('inputs', { q: '', cat: '', seg: 'all', add: false, cov: false, gate: false, hl: null });
  const catNames = () => S.categories.map(c => c.name);
  const srcOpts = () => [...S.needs.map(n => [n.id, `${n.id} · ${n.stmt}`]), ...S.sources.map(s => [s, s])];
  const FLAG_TYPES = ['Conflicting', 'Ambiguous', 'Not verifiable', 'Incomplete', 'Other'];
  const plural = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

  readyFor('REQ', r => [!r.stmt && 'Statement', !r.cat && 'Category', !r.crit && 'Acceptance criteria'].filter(Boolean));

  /* ======================================================
     Gate state: S.inputGate
       phase      entry | review | approval | approved
       round      increases when a major design change reopens the stage
       submitted  {by, at} when the gate went to review
       reviewers  frozen at submission
       marks      {reviewer: {REQ-id: {at, v}}}  "reviewed" per record
       risk       {REQ-id: {verdict, note, by, at, v}}  Risk Manager
       confirms   {reviewer: {at}}  "I have completed my review"
       approvers  frozen when the gate moves to approval
       signs      gate e-signatures
       returns    [{by, at, text, from}]
     A mark or assessment counts only while its v matches the record's
     edit counter r.v, so editing a record after a return clears it.
     ====================================================== */
  const fresh = round => ({ phase: 'entry', round, submitted: null, reviewers: [], marks: {}, risk: {}, confirms: {}, toApproval: null, approvers: [], signs: [], returns: [], approvedAt: null });
  const pmKey = () => (S.plan && S.plan.roles && isP(S.plan.roles.pm) ? S.plan.roles.pm : 'PN');
  const riskMgr = () => (S.plan && S.plan.roles && isP(S.plan.roles.risk) ? S.plan.roles.risk : 'DW');
  const independent = () => (S.cfg.inputs && isP(S.cfg.inputs.independent) ? S.cfg.inputs.independent : null);

  /* G() returns the gate and keeps the stage status in step with it */
  const G = () => {
    const stg = S.stages.inputs;
    let g = S.inputGate;
    if (!g) g = S.inputGate = fresh(1);
    if (g.phase === 'approved' && stg.status !== 'Approved') g = S.inputGate = fresh((g.round || 1) + 1); // reopened by a major design change
    if (stg.status === 'Approved' && g.phase !== 'approved') g.phase = 'approved';
    if (g.phase === 'entry') {
      if (stg.status === 'Planned' && stageOk('planning')) stg.status = 'Open';
      if (stg.status !== 'Planned') stg.status = activeInputs().length ? 'In Progress' : 'Open';
      /* Records are only "Under Review" while the whole gate is */
      S.inputs.forEach(r => { if (r.status === 'Under Review') Object.assign(r, { status: 'In Progress', review: null, signs: [] }); });
    }
    return g;
  };
  const phase = () => G().phase;
  const status = () => { G(); return S.stages.inputs.status; };
  const gateOpen = () => status() !== 'Planned';
  const canEnter = () => gateOpen() && phase() === 'entry';
  const isPM = () => V.me === pmKey();

  const ver = r => r.v || 0;
  const riskRel = r => inputRisks(r).length > 0 || r.cat === 'Risk-derived';
  const reviewersNow = () => uniq([...approversFor('inputs'), independent(), ...(activeInputs().some(riskRel) ? [riskMgr()] : [])].filter(k => k && isP(k)));
  const reviewers = () => (phase() === 'entry' ? reviewersNow() : G().reviewers);
  /* Gate sign-off: the stage approvers plus every reviewer. Each reviewer signs the gate too. */
  const approvers = () => uniq([...(G().approvers.length ? G().approvers : approversFor('inputs')), ...(reviewers() || [])]);
  /* The Risk Manager reviews only the risk-related inputs, unless they are also a stage approver or the independent reviewer */
  const riskOnly = k => k === riskMgr() && !approversFor('inputs').includes(k) && k !== independent();
  const scopeOf = k => activeInputs().filter(r => !riskOnly(k) || riskRel(r));
  const inScope = (k, r) => reviewers().includes(k) && r.status !== 'Cancelled' && (!riskOnly(k) || riskRel(r));
  const needsAssess = (k, r) => k === riskMgr() && riskRel(r);
  const markOf = (k, r) => { const m = (G().marks[k] || {})[r.id]; return m && m.v === ver(r) ? m : null; };
  const assessOf = r => { const a = G().risk[r.id]; return a && a.v === ver(r) ? a : null; };
  const doneBy = (k, r) => !!markOf(k, r) && (!needsAssess(k, r) || !!assessOf(r));
  const progOf = k => { const sc = scopeOf(k); return { done: sc.filter(r => doneBy(k, r)).length, total: sc.length }; };
  const confirmed = k => !!G().confirms[k];
  const waitingReviewers = () => reviewers().filter(k => !confirmed(k));
  const signedG = k => G().signs.some(s => s.who === k);
  const waitingApprovers = () => approvers().filter(k => !signedG(k));
  const reqFlags = () => openFlags().filter(f => f.target.startsWith('REQ'));
  const incomplete = () => activeInputs().filter(r => missing(r).length);
  const uncovered = () => S.categories.filter(c => c.required && !c.na && !activeInputs().some(r => r.cat === c.name));
  const badRisk = () => activeInputs().filter(r => riskRel(r) && assessOf(r) && assessOf(r).verdict !== 'Acceptable');
  const isReturned = r => editable(r) && !!r.returned; // per-record return: only on records reopened by design change control

  /* ---------- Readiness: what must be true before the gate moves to approval ---------- */
  const readiness = () => {
    const ins = activeInputs();
    const inc = incomplete();
    const cats = uncovered();
    const fl = reqFlags();
    const ph = phase();
    const rv = reviewers();
    const conf = rv.filter(confirmed);
    const rr = ins.filter(riskRel);
    const ra = rr.filter(assessOf);
    const bad = badRisk();
    const list = [
      [!ins.length || inc.length ? 'bad' : 'ok', 'Every design input complete', !ins.length ? 'No design inputs yet' : inc.length ? `Missing content on ${inc.map(r => r.id).join(', ')}` : `${plural(ins.length, 'record')} with statement, category and acceptance criteria`],
      [cats.length ? 'bad' : 'ok', 'Required categories covered', cats.length ? `${cats.map(c => c.name).join(', ')} need${cats.length === 1 ? 's' : ''} a record or an N/A justification` : 'A record or N/A for each'],
      [fl.length ? 'bad' : 'ok', 'No open review flags', fl.length ? `Open on ${uniq(fl.map(f => f.target)).join(', ')}` : 'All flags resolved'],
      [ph === 'entry' ? 'wait' : conf.length === rv.length ? 'ok' : 'bad', 'Every reviewer confirmed their review',
        ph === 'entry' ? `Starts when the gate is submitted · ${plural(rv.length, 'reviewer')}` : `${conf.length} of ${rv.length}${conf.length < rv.length ? ` · waiting on ${andJoin(rv.filter(k => !confirmed(k)).map(pname))}` : ''}`]
    ];
    if (rr.length) {
      list.push([ph === 'entry' ? 'wait' : bad.length || ra.length < rr.length ? 'bad' : 'ok', 'Risk assessment acceptable on every risk-related input',
        bad.length ? `Not acceptable: ${bad.map(r => r.id).join(', ')}` : `${ra.length} of ${rr.length} assessed by ${pname(riskMgr())}`]);
    }
    return list;
  };

  stageDef('inputs', {
    openStatus: 'Open',
    ownSignoff: 'inputs',
    checks: () => {
      const ph = phase();
      const ap = approvers();
      const n = ap.filter(signedG).length;
      return [...readiness(), [ph === 'approved' ? 'ok' : ph === 'approval' ? (n === ap.length ? 'ok' : 'bad') : 'wait', 'Approver signatures', ph === 'approval' || ph === 'approved' ? `${n} of ${ap.length}` : `${andJoin(ap.map(pname))} sign in approval`]];
    },
    progress: () => {
      const ins = activeInputs();
      const ph = phase();
      if (ph === 'review') { const rv = reviewers(); const c = rv.filter(confirmed).length; return { done: c, total: rv.length, label: `${c} of ${rv.length} reviewers confirmed` }; }
      if (ph === 'approval') { const ap = approvers(); const s = ap.filter(signedG).length; return { done: s, total: ap.length, label: `${s} of ${ap.length} approvers signed` }; }
      if (ph === 'approved') return { done: ins.length, total: ins.length, label: `${ins.length} inputs approved` };
      const ok = ins.length - incomplete().length;
      return { done: ok, total: ins.length, label: ins.length ? `${ok} of ${ins.length} inputs complete` : 'No inputs yet' };
    },
    risk: () => S.hazards.filter(h => h.origin.startsWith('REQ')).map(h => h.id)
  });

  /* The sidebar badge runs on every render: it also keeps the stage status in step */
  badge('inputs', () => { G(); return reqFlags().length; });

  /* ---------- Waiting on you ---------- */
  taskSource(k => (DC.isDO(k) ? openFlags().filter(f => f.target.startsWith('REQ')).map(f => ({ text: `Resolve the ${f.type.toLowerCase()} flag on ${f.target}`, sub: `Raised by ${pname(f.by)}`, go: `input/${f.target}` })) : []));
  taskSource(k => (DC.isDO(k) ? S.inputs.filter(isReturned).map(r => ({ text: `Rework ${r.id}, returned by ${pname(r.returned.by)}`, sub: r.returned.text, go: `input/${r.id}` })) : []));
  taskSource(k => {
    const g = G();
    const ins = activeInputs();
    if (!gateOpen()) return [];
    if (g.phase === 'entry') {
      return k === pmKey() && ins.length && !incomplete().length ? [{ text: 'Submit Design Inputs for review', sub: `${plural(ins.length, 'record')} complete`, go: 'inputs' }] : [];
    }
    if (g.phase === 'review') {
      const t = [];
      if (g.reviewers.includes(k) && !confirmed(k)) {
        const p = progOf(k);
        t.push({ text: p.done === p.total ? 'Confirm your design input review' : 'Review the design inputs', sub: `${p.done} of ${p.total} records reviewed${riskOnly(k) ? ' · risk-related inputs' : ''}`, go: 'inputs-review' });
      }
      if (k === pmKey() && !waitingReviewers().length) t.push({ text: 'Move Design Inputs to approval', sub: 'Every reviewer has confirmed', go: 'inputs-approval' });
      return t;
    }
    if (g.phase === 'approval' && approvers().includes(k) && !signedG(k)) return [{ text: 'Sign the Design Inputs gate', sub: `${plural(ins.length, 'design input')} · e-signature`, go: 'inputs-approval' }];
    return [];
  });

  /* ---------- Permissions for gate actions (null = allowed) ---------- */
  const entryGate = () => (!gateOpen()
    ? need(false, 'The Design Inputs gate is not open yet. It opens when Design Planning is approved.', pmKey())
    : phase() === 'approved' ? need(false, 'The Design Inputs gate is approved and its records are locked. Changes go through design change control.')
      : phase() !== 'entry' ? need(false, `The gate is ${status()}. Records are locked: nothing can be added or changed. ${pname(pmKey())} can return it to In Progress.`, pmKey())
        : 'author');
  const submitGate = () => {
    if (!isPM()) return need(false, `Only the project manager (${pname(pmKey())}) submits the gate for review.`, pmKey());
    if (!activeInputs().length) return need(false, 'Add design inputs first.');
    const inc = incomplete();
    if (inc.length) return need(false, `Complete first: ${inc.map(r => r.id).join(', ')} ${inc.length > 1 ? 'are' : 'is'} missing required content.`);
    const cats = uncovered();
    if (cats.length) return need(false, `Cover first: ${andJoin(cats.map(c => c.name))} ${cats.length > 1 ? 'need' : 'needs'} a record or an N/A justification.`);
    return null;
  };
  /* What still blocks the move to approval, apart from reviewer confirmations: open flags first */
  const approvalBlockers = () => {
    const fl = reqFlags();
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
    ? need(isPM(), `Only the project manager (${pname(pmKey())}) can return the gate from review.`, pmKey())
    : phase() === 'approval' ? need(isPM() || approvers().includes(V.me), 'Only the project manager or an approver can return the gate from approval.', pmKey())
      : need(false, 'The gate is not in review or approval.'));
  const signBlock = () => {
    if (phase() !== 'approval') return 'The gate is not in approval.';
    if (!approvers().includes(V.me)) return `Only the Design Inputs approvers (${andJoin(approvers().map(pname))}) sign this gate.`;
    if (signedG(V.me)) return 'You already signed.';
    const fl = reqFlags();
    if (fl.length) return `Open review flag on ${uniq(fl.map(f => f.target)).join(', ')} blocks approval. Resolve it first.`;
    return null;
  };
  const showReturn = () => (phase() === 'review' && isPM()) || (phase() === 'approval' && (isPM() || approvers().includes(V.me)));

  /* ---------- Gate transitions ---------- */
  const setRecs = s => activeInputs().forEach(r => { r.status = s; r.review = null; r.signs = []; delete r.approvedAt; });
  const approveGate = () => {
    const g = G();
    const at = now();
    g.phase = 'approved';
    g.approvedAt = at;
    activeInputs().forEach(r => {
      Object.assign(r, { status: 'Approved', approvedAt: at, review: { required: g.approvers.slice(), by: g.submitted ? g.submitted.by : pmKey(), at: g.submitted ? g.submitted.at : at }, signs: g.signs.map(s => ({ ...s })) });
      delete r.returned;
    });
    approveStage('inputs');
  };

  act('gate.in.submit', () => {
    if (submitGate()) return;
    const ins = activeInputs();
    const rv = reviewersNow();
    const cats = uncovered();
    /* Each return to In Progress makes the next submission a new revision */
    const g0 = G();
    const rev = g0.returns.length + 1;
    const last = g0.returns[g0.returns.length - 1];
    const revNote = last ? `<span class="note-rev"><b>Revision ${rev}</b> · Resubmission after ${esc(pname(last.by))} reopened the gate for editing from ${esc(last.from)} on ${d8(last.at)}: ${esc(last.text)}</span>` : '';
    confirmBox({
      title: `Submit Design Inputs for review${last ? ` · Revision ${rev}` : ''}`,
      body: `${revNote}<span class="rvlist ${revNote ? '' : 'first'}"><span class="rvlist-h">Reviewers · ${rv.length}</span>${rv.map(k => `<span class="rvrow">${av(k, 32)}<span class="rvrow-who"><b>${esc(pname(k))}</b><small>${esc(prole(k))}</small></span>${riskOnly(k) ? tag('Risk-related inputs · risk assessment', 'risk') : k === riskMgr() ? tag('Every input · risk assessment', 'risk') : tag('Every input')}</span>`).join('')}</span>`,
      ok: 'Submit for review', icon: 'send',
      onOk: () => {
        const g = G();
        Object.assign(g, { phase: 'review', submitted: { by: V.me, at: now(), rev }, reviewers: rv, confirms: {}, toApproval: null, approvers: [], signs: [] });
        setRecs('Under Review');
        S.stages.inputs.status = 'In Review';
        log(rev > 1 ? `resubmitted the gate for review (revision ${rev})` : 'submitted the gate for review', 'Design Inputs', `${plural(ins.length, 'record')} · reviewers: ${rv.map(pname).join(', ')}`);
      }
    });
  });
  act('gate.in.return', () => {
    const from = phase();
    prompt({
      title: 'Reopen Design Inputs for editing',
      sub: from === 'approval' ? 'Signatures collected so far are cleared, and every reviewer confirms again after resubmission.' : 'Review confirmations are cleared. Review marks stay on records that are not edited.',
      label: 'Reason', ph: 'What needs to change before the gate can go on?', submit: 'Reopen for editing', icon: 'undo', note: 'Shown to the Design Owners and saved to the audit log',
      onOk: t => reopenGate(t, from)
    });
  });
  /* Back to In Progress: records unlock, confirmations and signatures clear, the next submission is a new revision */
  const reopenGate = (t, from) => {
    const g = G();
    g.returns.push({ by: V.me, at: now(), text: t, from });
    Object.assign(g, { phase: 'entry', submitted: null, confirms: {}, toApproval: null, approvers: [], signs: [] });
    setRecs('In Progress');
    S.stages.inputs.status = 'In Progress';
    log(`reopened the gate for editing from ${from}`, 'Design Inputs', t);
  };
  /* Resolve flags (project manager, in review): confirm that the gate leaves review first,
     then reopen it and open the first flagged record on its Flags tab */
  act('input.resolveFlags', () => {
    const fl = reqFlags();
    if (!fl.length || phase() !== 'review' || !isPM()) return;
    const list = fl.map(f => `<span class="flagline">${ic('flag')} <b>${esc(f.target)}</b> · ${esc(f.type)} · raised by ${esc(pname(f.by))}</span>`).join('<br>');
    confirmBox({
      title: `Resolve ${plural(fl.length, 'open flag')}`,
      body: `${list}<br><br>To resolve ${fl.length === 1 ? 'this flag' : 'these flags'}, the gate leaves review and goes back to <b>In Progress</b>, so the records can be edited again. Review confirmations are cleared.<br><br>When the flags are resolved, submit the gate for review again. Reviewers review the edited records again.`,
      ok: 'Reopen and resolve', icon: 'undo', kind: 'red',
      onOk: () => {
        reopenGate(`Reopened to resolve ${plural(fl.length, 'open flag')}: ${uniq(fl.map(f => f.target)).join(', ')}`, 'review');
        Object.assign(F(), { seg: 'flag', gate: false, cov: false });
        V.drawer = { kind: 'input', id: fl[0].target, tab: 'flags', back: 'inputs' };
        location.hash = `input/${fl[0].target}`;
      }
    });
  });
  /* Reviewing: mark a record reviewed, optionally open the next one */
  const nextToReview = (k, afterId) => {
    const sc = scopeOf(k);
    const i = sc.findIndex(r => r.id === afterId);
    return [...sc.slice(i + 1), ...sc.slice(0, Math.max(i, 0))].find(r => r.id !== afterId && !doneBy(k, r)) || null;
  };
  /* Open the next record to review in the drawer, on the page the drawer was opened from
     (the register, or the review page). With none left, stay put. */
  const goNext = id => {
    const nx = nextToReview(V.me, id);
    if (!nx) return undefined;
    const onReview = /^#(inputs-review\b|input\/[^/]+\/review$)/.test(location.hash);
    const h = `input/${nx.id}${onReview ? '/review' : ''}`;
    if (location.hash.slice(1) === h) return undefined;
    save();
    location.hash = h;
    return 'skip';
  };
  act('gate.in.mark', d => {
    const r = rec(d.id);
    if (!r || phase() !== 'review' || !inScope(V.me, r) || confirmed(V.me)) return;
    (G().marks[V.me] ||= {})[r.id] = { at: now(), v: ver(r) };
    log('marked reviewed', r.id);
    if (d.next) return goNext(r.id);
  });
  act('gate.in.unmark', d => { if (confirmed(V.me)) return; delete (G().marks[V.me] || {})[d.id]; log('cleared review mark', d.id); });
  act('gate.in.next', d => goNext(d.id));
  form('gate.in.risk', (v, d) => {
    const r = rec(d.fid);
    if (!v.verdict) return { verdict: 'Choose an outcome.' };
    if (v.verdict !== 'Acceptable' && !v.note) return { note: 'Say what is not acceptable and what must change.' };
    const g = G();
    g.risk[r.id] = { verdict: v.verdict, note: v.note, by: V.me, at: now(), v: ver(r) };
    (g.marks[V.me] ||= {})[r.id] = { at: now(), v: ver(r) };
    log(`recorded risk assessment (${v.verdict})`, r.id, v.note);
  });
  act('gate.in.confirm', () => {
    const p = progOf(V.me);
    const risk = scopeOf(V.me).some(r => needsAssess(V.me, r));
    confirmBox({
      title: 'Confirm your review',
      body: `<b>I have completed my review of the ${plural(p.total, 'design input record')} in my scope${risk ? ' and recorded a risk assessment on each risk-related input' : ''}.</b><br><br>Your confirmation is recorded with your name and the time. When every reviewer has confirmed, ${esc(pname(pmKey()))} is notified to move the gate to approval.`,
      ok: 'Confirm review', icon: 'check', kind: 'green',
      onOk: () => {
        G().confirms[V.me] = { at: now() };
        log('confirmed review of design inputs', 'Design Inputs', plural(p.total, 'record'));
      }
    });
  });
  act('gate.in.unconfirm', () => { if (phase() !== 'review') return; delete G().confirms[V.me]; log('withdrew review confirmation', 'Design Inputs'); });
  act('gate.in.toApproval', () => {
    if (toApprovalGate()) return;
    const ap = approvers(); // stage approvers plus every reviewer
    confirmBox({
      title: 'Move Design Inputs to approval',
      body: `Every reviewer has confirmed. The gate becomes <b>In Approval</b> and ${esc(andJoin(ap.map(pname)))} ${ap.length > 1 ? 'are' : 'is'} asked to sign it with an electronic signature. Records stay locked.`,
      ok: 'Move to approval', icon: 'arrow',
      onOk: () => {
        Object.assign(G(), { phase: 'approval', toApproval: { by: V.me, at: now() }, approvers: ap, signs: [] });
        S.stages.inputs.status = 'In Approval';
        log('moved the gate to approval', 'Design Inputs', `Approvers: ${ap.map(pname).join(', ')}`);
      }
    });
  });
  act('gate.in.sign', () => {
    const g = G();
    const n = activeInputs().length;
    openSign({
      title: 'Sign the Design Inputs gate', sub: `${plural(n, 'design input')} · ${PROJECT.code}`,
      meaning: 'Approval', meanings: ['Approval'],
      note: waitingApprovers().length === 1 ? 'Last signature · approves all design inputs and opens Design Outputs.' : 'Approves all design inputs in this gate.',
      onSign: meaning => {
        g.signs.push({ who: V.me, meaning, at: now() });
        log(`signed the gate (${meaning})`, 'Design Inputs');
        if (waitingApprovers().length) return;
        approveGate();
      }
    });
  });

  /* ---------- Gate track and status bar (top of every inputs page) ---------- */
  const track = page => {
    const g = G();
    const ph = phase();
    const s = status();
    const ins = activeInputs();
    const rv = reviewers();
    const ap = approvers();
    const order = ['entry', 'review', 'approval', 'approved'];
    const cur = gateOpen() ? order.indexOf(ph) : -1;
    const steps = [
      { title: 'Record entry', route: 'inputs', page: 'entry',
        sub: !gateOpen() ? 'Opens when Design Planning is approved' : cur === 0 ? (s === 'Open' ? 'Design Owners add inputs' : `${plural(ins.length, 'record')} · ${incomplete().length ? `${incomplete().length} incomplete` : 'all complete'}`) : `Submitted by ${pname(g.submitted ? g.submitted.by : pmKey())}` },
      { title: 'Review', route: 'inputs-review', page: 'review',
        sub: cur === 1 ? `${rv.filter(confirmed).length} of ${rv.length} reviewers confirmed` : cur > 1 ? `${plural(rv.length, 'reviewer')} confirmed` : `${plural(rv.length, 'reviewer')} · records locked` },
      { title: 'Approval', route: 'inputs-approval', page: 'approval',
        sub: cur === 2 ? `${ap.filter(signedG).length} of ${ap.length} signed` : cur > 2 ? `Signed by ${plural(ap.length, 'approver')}` : `${plural(ap.length, 'approver')} e-sign` },
      { title: 'Approved', route: 'inputs-approval', page: 'approved',
        sub: cur === 3 ? (g.approvedAt ? d8(g.approvedAt) : 'Records locked') : 'Records lock · Outputs opens' }
    ];
    return `<nav class="gtrack" aria-label="Design Inputs gate">${steps.map((x, i) => {
      const state = cur > i || cur === 3 ? 'done' : cur === i ? 'now' : 'next';
      const label = state === 'now' ? st(s, 1) : '';
      return `<a href="#${x.route}" class="gstep ${state} ${x.page === page ? 'on' : ''}" ${x.page === page ? 'aria-current="page"' : ''}>
        <span class="sn">${state === 'done' ? ic('check') : i + 1}</span><div><b>${x.title}</b><small>${esc(x.sub)}</small>${label}</div></a>`;
    }).join('')}</nav>`;
  };
  const gateBar = page => {
    const g = G();
    const ph = phase();
    const s = status();
    const ins = activeInputs();
    const pm = pmKey();
    let cls = 'planned', icon = 'clock', text = '', acts = '', note = '';
    if (!gateOpen()) {
      text = '<b>Not open.</b> The Design Inputs gate opens when Design Planning is approved.';
      acts = go('Open Design Planning', 'cal', 'sm', 'plan');
    } else if (ph === 'entry') {
      const inc = incomplete();
      cls = s === 'Open' ? 'open' : 'progress';
      icon = s === 'Open' ? 'unlock' : 'pen';
      text = s === 'Open'
        ? '<b>The gate is open.</b> Design Owners add the design inputs. It moves to In Progress with the first record.'
        : `<b>In progress.</b> Design Owners are entering inputs: ${plural(ins.length, 'record')}, ${inc.length ? `<b>${inc.length} incomplete</b>` : 'all complete'}. When the set is ready, ${esc(pname(pm))} submits the gate for review. Records lock while it is in review.`;
      const last = g.returns[g.returns.length - 1];
      if (last) note = `${ic('undo')}<span>Returned from ${last.from} by <b>${esc(pname(last.by))}</b> on ${d8(last.at)}: ${esc(last.text)}</span>`;
      acts = s === 'Open'
        ? btn('Add input', 'plus', 'sm dark', 'input.new', {}, entryGate())
        : btn('Submit for review', 'send', 'sm dark', 'gate.in.submit', {}, submitGate());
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
          ? (page === 'review' ? `<span class="small muted">Your review: ${p.done} of ${p.total}</span>` : go(`Continue my review · ${p.done}/${p.total}`, 'eye', 'sm dark', 'inputs-review'))
          : btn('Confirm my review', 'check', 'sm green', 'gate.in.confirm'));
      }
      if (all) mine.push(btn('Move to approval', 'arrow', 'sm dark', 'gate.in.toApproval', {}, toApprovalGate()));
      else if (!rv.includes(V.me) || confirmed(V.me)) mine.push(`${tag(`Waiting on ${andJoin(waitingReviewers().map(DC.firstName))}`, 'amber')}${actAs(waitingReviewers()[0])}`);
      if (showReturn()) mine.push(btn('Reopen for editing', 'undo', 'sm ghost', 'gate.in.return', {}, returnGate()));
      acts = mine.join('');
    } else if (ph === 'approval') {
      const ap = approvers();
      const n = ap.filter(signedG).length;
      cls = 'approval'; icon = 'pen';
      text = `<b>In approval</b> since ${d8(g.toApproval.at)}. Each approver signs the gate with an electronic signature. <b>${n} of ${ap.length}</b> signed.`;
      const mine = [];
      if (ap.includes(V.me) && !signedG(V.me)) { if (page !== 'apanel') mine.push(btn('Sign the gate', 'pen', 'sm dark', 'gate.in.sign', {}, signBlock() ? need(false, signBlock()) : null)); } // the approval panel signs in its sign-off list
      else mine.push(`${tag(`Waiting on ${andJoin(waitingApprovers().map(DC.firstName))}`, 'amber')}${actAs(waitingApprovers()[0])}`);
      if (page !== 'approval' && page !== 'apanel' && page !== 'panel') mine.push(go('Open approval', 'arrow', 'sm', 'inputs-approval'));
      if (showReturn()) mine.push(btn('Reopen for editing', 'undo', 'sm ghost', 'gate.in.return', {}, returnGate()));
      acts = mine.join('');
    } else {
      cls = 'approved'; icon = 'lock';
      text = `<b>Approved</b>${g.approvedAt ? ` ${dt(g.approvedAt)}` : ''}. All ${plural(ins.length, 'design input')} are approved and locked. Changes go through design change control.`;
      acts = go('Open Design Outputs', 'box', 'sm', 'outputs');
    }
    return `<div class="gbar ${cls}">${ic(icon)}<div class="gt">${text}${note ? `<div class="gn">${note}</div>` : ''}</div><div class="acts">${acts}</div></div>`;
  };
  const pageHead = () => {
    const ins = activeInputs();
    const g = G();
    return head(`Design Inputs ${st(status())}`, `<b>${PROJECT.code}</b> · Design Inputs gate · ${plural(ins.length, 'record')}${g.round > 1 ? ` · round ${g.round}` : ''}`,
      btn('Export CSV', 'dl', '', 'input.export'));
  };

  /* ======================================================
     Page 1 · Record entry (register)
     ====================================================== */
  const filtered = () => {
    const f = F();
    const q = f.q.toLowerCase();
    return S.inputs.filter(r =>
      (!f.cat || r.cat === f.cat) &&
      (f.seg === 'all' || (f.seg === 'risk' && riskRel(r)) || (f.seg === 'flag' && openFlags(r.id).length) || (f.seg === 'inc' && r.status !== 'Cancelled' && missing(r).length)) &&
      (!q || [r.id, r.cat, r.stmt, r.crit, r.src].join(' ').toLowerCase().includes(q)));
  };
  /* ---------- Attachments ----------
     The prototype keeps each attachment's details (name, type, size, who, when)
     with the record, not the file itself: browser storage is too small for documents. */
  const ATTACH_MAX = 10 * 1024 * 1024;
  const ATTACH_EXT = ['.pdf', '.doc', '.docx', '.xls', '.xlsx', '.csv', '.txt', '.png', '.jpg', '.jpeg'];
  const fsize = b => b < 1024 ? `${b} B` : b < 1048576 ? `${Math.round(b / 1024)} KB` : `${(b / 1048576).toFixed(1)} MB`;
  const fext = n => n.includes('.') ? n.split('.').pop().toUpperCase() : 'File';
  const attachRow = (a, i) => `<div class="file att"><span class="ic">${ic('file')}</span><div><b title="${esc(a.name)}">${esc(a.name)}</b><small>${esc(fext(a.name))} · ${fsize(a.size)}${a.by ? ` · ${esc(pname(a.by))} · ${d8(a.at)}` : ''}</small></div>${typeof i === 'number' ? `<button type="button" class="x" data-act="input.attach.rm" data-i="${i}" aria-label="Remove ${esc(a.name)}">${ic('x')}</button>` : ''}</div>`;
  const attachField = files => fld('Attachments', `${files.length ? `<div class="files" style="margin:0 0 10px">${files.map((a, i) => attachRow(a, i)).join('')}</div>` : ''}
      <label class="attach">${ic('clip')}<span><b>Attach documents</b><small>PDF, Word, Excel, CSV, text or images · up to 10 MB each</small></span><input type="file" multiple accept="${ATTACH_EXT.join(',')}" data-change="input.attach"></label>`, { full: 1 });
  act('input.attach', (d, el) => {
    if (!V.modal || V.modal.kind !== 'input.new') return 'skip';
    const files = V.modal.files ||= [];
    const bad = [];
    for (const f of el.files) {
      const ext = f.name.includes('.') ? `.${f.name.split('.').pop().toLowerCase()}` : '';
      if (!ATTACH_EXT.includes(ext)) bad.push(`${f.name}: file type not allowed`);
      else if (f.size > ATTACH_MAX) bad.push(`${f.name}: larger than 10 MB`);
      else if (!files.some(x => x.name === f.name && x.size === f.size)) files.push({ name: f.name, size: f.size, type: f.type });
    }
    el.value = '';
    if (bad.length) toast(bad.length === 1 ? bad[0] : `${bad.length} files not attached`, { sub: bad.length > 1 ? bad.join(' · ') : 'Use PDF, Word, Excel, CSV, text or images up to 10 MB', kind: 'deny' });
  });
  act('input.attach.rm', d => { if (V.modal && V.modal.files) V.modal.files.splice(+d.i, 1); });

  /* Add input: a modal, as Add output is on Design Outputs */
  modalView('input.new', m => modal({
    form: 'input.create', title: 'Add design input', sub: `${nextId('REQ', S.inputs)} · ${PROJECT.code}`,
    body: `<div class="fields">
      ${fld('Category', sel('cat', catNames(), m.cat || 'Performance & safety'))}
      ${fld('Source', sel('src', srcOpts(), 'UN-004'))}
      ${fld('Statement', txa('stmt', '', { rows: 2, ph: 'The device shall…', err: E('input.create', 'stmt') }), { full: 1, req: 1, err: E('input.create', 'stmt') })}
      ${fld('Acceptance criteria', txa('crit', '', { rows: 2, ph: 'Measurable criteria', err: E('input.create', 'crit') }), { full: 1, req: 1, err: E('input.create', 'crit'), hint: 'Required. Verification tests against it.' })}
      ${attachField(m.files || [])}
    </div>`,
    foot: foot('Created as In Progress', sbtn('Create input', 'plus', 'dark', entryGate()))
  }));
  /* While the gate is in review the last register column changes:
     a reviewer sees "My review" (their own mark), anyone else, such as the
     project manager, sees "Record status" as how many reviewers marked it reviewed. */
  const myCol = () => phase() === 'review' && reviewers().includes(V.me);
  const revCount = () => phase() === 'review' && !reviewers().includes(V.me);
  const countCell = r => {
    const rv = reviewers().filter(k => inScope(k, r));
    if (!rv.length) return st(r.status);
    const ok = rv.filter(k => doneBy(k, r));
    const tip = `Reviewed: ${ok.map(pname).join(', ') || 'nobody yet'}${ok.length < rv.length ? ` · Waiting on: ${rv.filter(k => !doneBy(k, r)).map(pname).join(', ')}` : ''}`;
    const all = ok.length === rv.length;
    return `<span title="${esc(tip)}">${tag(`Reviewed ${ok.length}/${rv.length}`, all ? 'ok' : ok.length ? 'amber' : '', all ? 'check' : 'clock')}</span>`;
  };
  const myCell = r => {
    if (!inScope(V.me, r)) return '<span class="muted small">Not in my scope</span>';
    if (doneBy(V.me, r)) return tag('Reviewed', 'ok', 'check');
    if (needsAssess(V.me, r) && markOf(V.me, r)) return tag('Risk assessment due', 'risk', 'risk');
    return tag(needsAssess(V.me, r) ? 'To assess' : 'To review', 'amber');
  };
  const row = r => {
    const fl = openFlags(r.id).length;
    const f = F();
    const sel_ = V.drawer && V.drawer.kind === 'input' && V.drawer.id === r.id;
    const inc = phase() === 'entry' && r.status !== 'Cancelled' && missing(r).length;
    return `<tr class="click ${sel_ ? 'sel' : ''} ${f.hl === r.id ? 'hl' : ''} ${r.status === 'Cancelled' ? 'dim' : ''}" data-act="input.open" data-id="${r.id}">
      <td><span class="idlock">${idc(r.id)}${r.status === 'Approved' || r.status === 'Under Review' ? ic('lock', 'lk') : ''}</span></td><td>${tag(esc(r.cat), 'type', riskRel(r) ? 'risk' : 'inp')}</td><td>${esc(r.stmt)}${fl ? ` <span class="tag red" style="margin-left:6px">${ic('flag')}Flag</span>` : ''}${inc ? ` <span class="tag amber" style="margin-left:6px" title="Missing: ${esc(missing(r).join(', '))}">Incomplete</span>` : ''}${isReturned(r) ? ` <span class="tag amber" style="margin-left:6px" title="${esc(r.returned.text)}">${ic('undo')}Returned</span>` : ''}</td>
      <td>${r.crit ? esc(r.crit) : '<span class="tag red">Missing</span>'}</td>
      <td>${r.src.startsWith('UN') ? idc(r.src) : esc(r.src)}</td><td>${ids(inputRisks(r))}</td><td>${myCol() ? myCell(r) : revCount() ? countCell(r) : st(r.status)}</td></tr>`;
  };
  /* Coverage panel: the required categories side by side, each with what it
     needs next (a record or an N/A justification), then the optional ones. */
  /* Gate review panel: the gate's status and actions, my review, readiness and reviewers.
     Shown on the register in place of the record list, like Coverage. */
  /* One gate panel for review and approval: status and actions, my review, readiness, reviewers and sign-off.
     The approval actions (Sign) sit in the sign-off list, so the status bar leaves them out ('apanel'). */
  const gateInApproval = () => phase() === 'approval' || phase() === 'approved';
  const gatePanel = () => `<section class="card covp gatep">
      <div class="ch"><div><h3>${ic('shield')} ${gateInApproval() ? 'Gate approval' : 'Gate review'} ${st(status(), 1)}</h3></div>${xbtn('input.gate')}</div>
      ${gateBar('apanel')}
      ${myStrip(true)}
      <div class="stackv gatep-stack" style="gap:26px">
        ${gateInApproval() ? `<div><div class="small muted covp-lbl">Sign-off</div>${signoffBody()}</div>` : ''}
        <div><div class="small muted covp-lbl">Reviewers</div>${reviewersCard(true)}</div>
        ${gateInApproval() ? '' : `<div><div class="small muted covp-lbl">Sign-off</div>${signoffBody()}</div>`}
        <div><div class="small muted covp-lbl">Readiness checks</div>${checks(readiness())}</div>
      </div>
    </section>`;
  const covPanel = () => {
    const ins = activeInputs();
    const eg = entryGate();
    const cats = uncovered();
    const req = S.categories.filter(c => c.required);
    const opt = S.categories.filter(c => !c.required);
    const recsOf = c => ins.filter(r => r.cat === c.name);
    const reqCard = c => {
      const recs = recsOf(c);
      const na = !!c.na;
      const miss = !na && !recs.length;
      const inc = recs.filter(r => missing(r).length).length;
      const state = na ? tag('N/A', '', 'check') : miss ? tag('No record', 'red') : inc ? tag(`${inc} incomplete`, 'amber') : tag(plural(recs.length, 'record'), 'ok', 'check');
      const body = na ? `<p class="small muted covc-just" title="${esc(c.na.just)}">${esc(c.na.just)}</p>`
        : miss ? '<p class="small covc-miss">Needs a record or an N/A justification before review.</p>'
          : `<div class="small covc-ids">${ids(recs.map(r => r.id))}</div>`;
      const acts = na ? btn('Remove N/A', 'undo', 'sm ghost', 'cat.unna', { c: c.name }, eg)
        : miss ? `${btn('Add record', 'plus', 'sm dark', 'input.new', { cat: c.name }, eg)}${btn('Add justification', 'doc', 'sm', 'cat.na', { c: c.name }, eg)}`
          : `${btn('View records', 'filter', 'sm ghost', 'input.catview', { v: c.name })}${btn('Add record', 'plus', 'sm ghost', 'input.new', { cat: c.name }, eg)}`;
      return `<div class="covc ${miss ? 'miss' : ''} ${na ? 'na' : ''}">
        <b class="covc-name">${esc(c.name)}</b><div class="covc-state">${state}</div><div class="covc-body">${body}</div><div class="covc-acts">${acts}</div></div>`;
    };
    const chip = c => {
      const n = recsOf(c).length;
      return `<button type="button" class="covchip" data-act="input.catview" data-v="${esc(c.name)}" title="${c.na ? esc(`N/A: ${c.na.just}`) : `View ${esc(c.name)} records`}">${esc(c.name)}<span>${c.na ? 'N/A' : n}</span></button>`;
    };
    const done = req.length - cats.length;
    return `<section class="card covp">
      <div class="ch"><div><h3>${ic('grid')} Category coverage</h3><div class="desc">${cats.length
        ? `<span class="covp-warn">${done} of ${req.length} required categories covered.</span> Each required category needs a record or an N/A justification before the gate can go to review.`
        : `All ${req.length} required categories have a record or an N/A justification.`}</div></div>${xbtn('input.cov')}</div>
      <div class="small muted covp-lbl">Required</div>
      <div class="covp-req">${req.map(reqCard).join('')}</div>
      ${opt.length ? `<div class="small muted covp-lbl">Other categories</div><div class="covp-opt">${opt.map(chip).join('')}</div>` : ''}
    </section>`;
  };
  /* ---------- Demo records (fictional) ----------
     Added as drafts in record entry, covering every required category. */
  const DEMO = [
    ['Performance & safety', 'Deliver programmed flow rate', '±5% over 72 h at 1–999 mL/h', 'Customer'],
    ['Risk-derived', 'Detect downstream occlusion', 'Alarm within 30 s at 15 psi', 'Risk file'],
    ['Usability', 'Rate readable at bedside', 'Legible at 1 m, 100–1000 lux', 'Customer'],
    ['Security', 'Authenticated pairing only', 'Rejects unsigned and replayed pairing requests', 'Regulatory'],
    ['Environmental', 'Withstand hospital disinfectants', 'No cracking after 2,000 wipe cycles', 'Standards'],
    ['Labeling', 'Units shown with every value', '100% of dose screens show units', 'Standards']
  ];
  const demoLeft = () => DEMO.filter(([, stmt]) => !S.inputs.some(r => r.stmt === stmt));
  /* The user need each demo requirement traces to (needs come from the sample project) */
  const DEMO_NEED = {
    'Deliver programmed flow rate': 'UN-001', 'Detect downstream occlusion': 'UN-004', 'Rate readable at bedside': 'UN-002',
    'Authenticated pairing only': 'UN-005', 'Withstand hospital disinfectants': 'UN-003', 'Units shown with every value': 'UN-002'
  };
  /* Fictional supporting documents (name, size in bytes): details only, as for any attachment */
  const DEMO_DOCS = {
    'Deliver programmed flow rate': [['Flow accuracy rationale.pdf', 421888], ['Flow rate benchmark.xlsx', 90112]],
    'Detect downstream occlusion': [['Occlusion hazard analysis extract.pdf', 241664]],
    'Rate readable at bedside': [['Bedside lighting survey.pdf', 1258291]],
    'Run on battery during transport': [['Transport duration survey.pdf', 352256]],
    'Withstand hospital disinfectants': [['Disinfectant compatibility list.pdf', 317440]],
    'Authenticated pairing only': [['Pairing threat model.docx', 157696]],
    'Fluid path is biocompatible': [['Biocompatibility evaluation plan.pdf', 610304]],
    'Units shown with every value': [['Dose screen units checklist.xlsx', 47104]],
    'Alarm audible across a ward bay': [['Ward noise measurements.xlsx', 72704]],
    'Decimal point unambiguous on rate entry': [['Rate entry use-error summary.pdf', 198656]]
  };
  const demoDocs = (stmt, at = now()) => (DEMO_DOCS[stmt] || []).map(([name, size]) => ({
    name, size, type: name.endsWith('.pdf') ? 'application/pdf' : name.endsWith('.docx') ? 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' : 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    by: DC.firstDO(), at
  }));
  DC.demoInputDocs = demoDocs; // used by modules/demo.js for the sample project
  const linkDemoNeed = (id, stmt) => {
    const nid = DEMO_NEED[stmt];
    if (!nid) return;
    let n = S.needs.find(x => x.id === nid);
    if (!n) {
      const src = (UI.sample.needs || []).find(x => x.id === nid);
      if (!src) return;
      n = { id: nid, stmt: src.stmt, inputs: [] };
      S.needs.push(n);
      S.needs.sort((a, b) => a.id.localeCompare(b.id));
    }
    if (!n.inputs.includes(id)) n.inputs.push(id);
  };
  act('input.demo', () => {
    const add = demoLeft();
    if (!add.length || !canEnter()) return;
    const srcs = S.sources.length ? S.sources : ['Customer'];
    add.forEach(([cat, stmt, crit, src]) => {
      const id = nextId('REQ', S.inputs);
      S.inputs.push({ id, cat, stmt, crit, src: srcs.includes(src) ? src : srcs[0], risks: [], status: 'In Progress', review: null, signs: [], docs: demoDocs(stmt) });
      linkDemoNeed(id, stmt);
      log('created', id, `${stmt} (demo record)`);
    });
    Object.assign(F(), { add: false, seg: 'all', q: '', cat: '' });
    G();
    toast(`${plural(add.length, 'demo requirement')} added`, { sub: 'In record entry. The project manager submits the gate for review.', kind: 'ok' });
  });

  /* One status banner, as on Design Outputs: where the gate is and what happens next */
  /* Confirm my review, for a reviewer who has not confirmed yet; disabled until every record in scope is reviewed */
  /* Resolve flags: for the project manager only, while open flags exist on design inputs.
     Reviewers raise flags and confirm their review; the project manager reopens the gate,
     gets the flags resolved and resubmits. Opens the first flagged record on its Flags tab. */
  const resolveFlagsBtn = () => {
    const n = reqFlags().length;
    return n && isPM() ? btn(`Resolve ${plural(n, 'flag')}`, 'flag', 'sm red', 'input.resolveFlags') : '';
  };
  const myConfirm = () => {
    if (phase() !== 'review' || !reviewers().includes(V.me) || confirmed(V.me)) return '';
    const p = progOf(V.me);
    return btn('Confirm my review', 'check', 'sm green', 'gate.in.confirm', {}, p.done === p.total ? null : need(false, `Review every record in your scope first: ${p.total - p.done} left.`));
  };
  /* A glimpse of the gate on the Gate review button: reviewers confirmed in review, approvers signed in approval */
  const glimpse = (n, t, what, cls) => (t ? `<span class="gcount ${cls}" title="${n} of ${t} ${what}">${n}/${t}</span>` : '');
  const gateGlimpse = () => (phase() === 'review' ? glimpse(reviewers().filter(confirmed).length, reviewers().length, 'reviewers confirmed', 'review')
    : phase() === 'approval' ? glimpse(approvers().filter(signedG).length, approvers().length, 'approvers signed', 'approval') : '');
  const regBanner = () => {
    const g = G();
    const ph = phase();
    const ins = activeInputs();
    const pm = pmKey();
    const link = (to, label) => `<a class="link small right" href="#${to}">${label} →</a>`;
    if (!gateOpen()) return banner('The Design Inputs gate is not open yet. It opens when <b>Design Planning</b> is approved.', 'info', 'info', link('plan', 'Open Design Planning'));
    if (ph === 'entry') {
      const inc = incomplete();
      const last = g.returns[g.returns.length - 1];
      const ret = last ? ` Returned from ${last.from} by <b>${esc(pname(last.by))}</b>: ${esc(last.text)}` : '';
      if (!ins.length) return '';
      if (inc.length) return banner(`<b>${plural(inc.length, 'input')}</b> ${inc.length > 1 ? 'are' : 'is'} incomplete. The gate can't go to review until every input has a statement, category and acceptance criteria.${ret}`, 'red', 'risk', `<button type="button" class="link small right" data-act="input.seg" data-v="inc">Show incomplete →</button>`);
      const cats = uncovered();
      if (cats.length) return banner(`All ${plural(ins.length, 'input')} ${ins.length > 1 ? 'are' : 'is'} complete, but ${esc(andJoin(cats.map(c => c.name)))} ${cats.length > 1 ? 'categories have' : 'category has'} no record. Add a record or N/A justification before the gate can go to review.${ret}`, 'red', 'risk', `<button type="button" class="link small right" data-act="input.cov">Open coverage →</button>`);
      return banner(`All ${plural(ins.length, 'input')} ${ins.length > 1 ? 'are' : 'is'} complete. ${esc(pname(pm))} submits the gate for review. Records lock while it is in review.${ret}`, 'info', 'send', btn('Submit for review', 'send', 'sm dark', 'gate.in.submit', {}, submitGate()));
    }
    if (ph === 'review') {
      const rv = reviewers();
      const c = rv.filter(confirmed).length;
      const block = approvalBlockers();
      const next = c < rv.length ? '' : block.length ? ` The gate can't move to approval yet: ${esc(block.join('; '))}.` : ` ${esc(pname(pm))} can move the gate to approval.`;
      return banner(`<b>In review.</b> Records are locked. ${c} of ${plural(rv.length, 'reviewer')} confirmed.${next}`, c === rv.length && block.length ? 'red' : 'info', c === rv.length && block.length ? 'flag' : 'eye', `<div class="row right" style="gap:14px">${myConfirm()}${resolveFlagsBtn()}${showReturn() ? btn('Reopen for editing', 'undo', 'sm ghost', 'gate.in.return', {}, returnGate()) : ''}${c === rv.length ? btn('Move to approval', 'arrow', 'sm dark', 'gate.in.toApproval', {}, toApprovalGate()) : ''}</div>`);
    }
    if (ph === 'approval') {
      const ap = approvers();
      return banner(`<b>In approval.</b> Records are locked. ${ap.filter(signedG).length} of ${plural(ap.length, 'approver')} signed.`, 'info', 'pen', `<button type="button" class="link small right" data-act="input.gate">Open gate approval →</button>`);
    }
    return banner(`<b>Approved</b>${g.approvedAt ? ` ${d8(g.approvedAt)}` : ''}. Every input is locked. Changes go through design change control.`, 'lock', 'lock', `<button type="button" class="link small right" data-act="input.gate">View sign-off →</button>`);
  };
  const register = () => {
    const f = F();
    const rows = filtered();
    const flagged = reqFlags();
    const cats = uncovered();
    const ins = activeInputs();
    const eg = entryGate();
    /* Coverage replaces the register: only the coverage panel shows while it is open */
    const panel = f.gate ? 'gate' : f.cov ? 'cov' : '';
    const listTools = panel === 'gate' ? '' : (panel ? '' : searchBox('inq', f.q, 'Search inputs…', 'input.q', 'mini')) + seg([['All', S.inputs.length, 'all'], ['Risk-related', ins.filter(riskRel).length, 'risk'], [flagged.length ? `Flagged <span class="c flagc-n" title="${esc(`${plural(flagged.length, 'open flag')} on ${uniq(flagged.map(x => x.target)).join(', ')}`)}">${flagged.length}</span>` : 'Flagged', flagged.length ? null : 0, 'flag']], panel === 'cov' ? '' : f.seg, 'input.seg');
    return `${head(`Design Inputs ${st(status())}`, `<b>${PROJECT.code}</b> · ${ins.length} records · ${ins.filter(r => r.status === 'Approved').length} approved`,
        listTools + btn(`${f.cov ? 'Hide coverage' : 'Coverage'}${cats.length ? `<span class="info-dot" title="${esc(`Missing required: ${cats.map(c => c.name).join(', ')}`)}" aria-label="${esc(`${cats.length} required ${cats.length === 1 ? 'category has' : 'categories have'} no record`)}" role="img">${cats.length}</span>` : ''}`, 'grid', f.cov ? 'on' : '', 'input.cov') + btn(`${f.gate ? 'Hide ' : ''}${gateInApproval() ? (f.gate ? 'gate approval' : 'Gate approval') : (f.gate ? 'gate review' : 'Gate review')}${gateGlimpse()}`, 'shield', phase() === 'review' ? 'dark' : '', 'input.gate') + (phase() === 'review' || phase() === 'approval' ? '' : btn('Add input', 'plus', 'dark', 'input.new', {}, eg)))}
      ${panel === 'gate' ? gatePanel() : panel === 'cov' ? covPanel() : `${regBanner()}
      ${f.cat ? banner(`Showing <b>${esc(f.cat)}</b> records only.`, 'lock', 'filter', btn('Show all', 'x', 'sm ghost', 'input.catclear')) : ''}
      <table class="tbl"><thead><tr><th>ID</th><th>Category</th><th>Statement</th><th>Acceptance criteria</th><th>Source</th><th>${ic('lock')} Risk</th><th>${myCol() ? 'My review' : 'Record status'}</th></tr></thead>
      <tbody>${rows.map(row).join('') || (!S.inputs.length
        ? `<tr><td colspan="7" style="text-align:center;padding:96px 40px">${gateOpen() ? `<span class="inline-cta"><span class="muted">No design inputs yet.</span>${btn('Add records', 'plus', 'ghost bold textbtn', 'input.demo', {}, !demoLeft().length ? need(false, 'The demo records are already in the register.') : eg)}</span>` : '<span class="muted">The gate opens when Design Planning is approved.</span>'}</td></tr>`
        : `<tr><td colspan="7" class="m" style="text-align:center;padding:30px">No inputs match. ${btn('Clear filters', '', 'sm ghost', 'input.clear')}</td></tr>`)}</tbody></table>`}`;
  };

  /* ======================================================
     Page 2 · Review
     ====================================================== */
  const RF = () => filt('inputs-review', { seg: null });
  const scopeLabel = k => (riskOnly(k) ? tag('Risk-related inputs · risk assessment', 'risk', 'risk') : k === riskMgr() ? tag('Every input · risk assessment', 'risk', 'risk') : tag('Every input'));
  const roleLabel = k => [approversFor('inputs').includes(k) ? (k === 'LO' ? 'Quality · approver' : 'Approver') : '', k === independent() ? 'Independent' : '', k === riskMgr() ? 'Risk Manager' : ''].filter(Boolean).join(' · ') || prole(k);
  const riskCell = r => {
    if (!riskRel(r)) return '<span class="muted">—</span>';
    const a = assessOf(r);
    return a ? tag(a.verdict, a.verdict === 'Acceptable' ? 'ok' : 'red', a.verdict === 'Acceptable' ? 'check' : 'x') : tag('Not assessed', 'risk', 'risk');
  };
  const chips = r => `<div class="row" style="gap:6px">${reviewers().filter(k => inScope(k, r)).map(k => {
    const ok = doneBy(k, r);
    const m = markOf(k, r);
    return `<span class="sigchip ${ok ? 'ok' : ''}" title="${esc(pname(k))} · ${ok && m ? `reviewed ${dt(m.at)}` : 'not reviewed yet'}">${av(k, 22)}${ic(ok ? 'check' : 'clock')}</span>`;
  }).join('')}</div>`;
  const reviewRow = (r, page) => {
    const fl = openFlags(r.id);
    const mine = page === 'review' && inScope(V.me, r);
    const cell = !mine ? '' : doneBy(V.me, r) ? tag('Reviewed', 'ok', 'check')
      : phase() === 'review' && !confirmed(V.me) ? btn(needsAssess(V.me, r) ? 'Assess' : 'Review', 'eye', 'sm dark', 'input.review', { id: r.id }) : tag('Not reviewed', 'amber');
    return `<tr class="click ${V.drawer && V.drawer.id === r.id ? 'sel' : ''}" data-act="${page === 'review' ? 'input.review' : 'input.appr'}" data-id="${r.id}">
      <td>${idc(r.id)}</td>
      <td><b style="font-weight:600">${esc(r.stmt)}</b>${fl.length ? ` <span class="tag red" style="margin-left:6px">${ic('flag')}Flag</span>` : ''}<div class="small muted" style="margin-top:3px">${esc(r.crit) || '—'}</div></td>
      <td>${esc(r.cat)}</td>
      <td>${riskCell(r)}</td>
      <td>${chips(r)}</td>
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
    const rr = activeInputs().filter(riskRel);
    const ra = rr.filter(assessOf);
    const riskLine = rr.length ? `<div class="small" style="margin-top:12px;display:flex;gap:8px;align-items:center;flex-wrap:wrap">${ic('risk')}<b style="font-weight:600">Risk assessment</b> · ${esc(pname(riskMgr()))} ·
      ${tag(`${ra.filter(r => assessOf(r).verdict === 'Acceptable').length} acceptable`, 'ok')} ${badRisk().length ? tag(`${badRisk().length} not acceptable`, 'red') : ''} ${rr.length - ra.length ? tag(`${rr.length - ra.length} to assess`, 'risk') : ''}</div>` : '';
    const body = `<table class="tbl compact"><tbody>${rows || '<tr><td class="m">No reviewers. Set the stage approvers in Design Planning.</td></tr>'}</tbody></table>${riskLine}`;
    if (bare) return body;
    return card('Reviewers', body, '',
      ph === 'entry' ? `The review starts when ${esc(pname(pmKey()))} submits the gate. Each reviewer opens every record in their scope and marks it reviewed, then confirms.` : 'Each reviewer opens every record in their scope, marks it reviewed, then confirms their review.');
  };
  const myStrip = (panel = false) => {
    if (phase() !== 'review' || !reviewers().includes(V.me)) return '';
    const p = progOf(V.me);
    const c = G().confirms[V.me];
    const risk = riskOnly(V.me);
    const act_ = c ? `${tag(`You confirmed ${dt(c.at)}`, 'ok', 'check')}${btn('Withdraw', 'undo', 'sm ghost', 'gate.in.unconfirm')}`
      : `${panel && p.done < p.total ? btn(p.done ? 'Continue reviewing' : 'Start reviewing', 'eye', 'sm', 'gate.in.start') : ''}${btn('Confirm my review', 'check', 'sm green', 'gate.in.confirm', {}, p.done === p.total ? null : need(false, `Review every record in your scope first: ${p.total - p.done} left.`))}`;
    return `<div class="mystrip">${av(V.me, 34)}<div class="mt"><b>Your review</b><small>${risk ? 'You review the risk-related inputs and record a risk assessment on each.' : 'Open each record, read it and mark it reviewed. Raise a flag if something is wrong.'}</small></div>
      <div class="mm">${meter(p.total ? p.done / p.total * 100 : 0, c ? 'ok' : 'acc')}<span class="small m">${p.done} of ${p.total} reviewed</span></div><div class="row">${act_}</div></div>`;
  };
  const reviewPage = () => {
    const ph = phase();
    const top = `${pageHead()}${gateBar('review')}`;
    if (!gateOpen() || ph === 'entry') return `${top}${reviewersCard()}`;
    const amRev = reviewers().includes(V.me);
    const f = RF();
    const segV = f.seg || (amRev && ph === 'review' && !confirmed(V.me) ? (riskOnly(V.me) ? 'risk' : 'todo') : 'all');
    const ins = activeInputs();
    const todo = ins.filter(r => inScope(V.me, r) && !doneBy(V.me, r));
    const done = ins.filter(r => inScope(V.me, r) && doneBy(V.me, r));
    const list = { all: ins, todo, done, risk: ins.filter(riskRel), flag: ins.filter(r => openFlags(r.id).length) }[segV] || ins;
    const items = [...(amRev ? [['To review', todo.length, 'todo'], ['Reviewed by me', done.length, 'done']] : []), ['Risk-related', ins.filter(riskRel).length, 'risk'], ['Flagged', ins.filter(r => openFlags(r.id).length).length, 'flag'], ['All', ins.length, 'all']];
    const emptyMsg = { todo: 'Nothing left to review in your scope.', done: 'You have not marked any record reviewed yet.', risk: 'No risk-related inputs.', flag: 'No open flags.' }[segV] || 'No records.';
    return `${top}
      ${reviewersCard()}
      <div style="height:16px"></div>
      ${myStrip()}
      ${ph === 'review' && amRev ? banner('Check that each requirement is unambiguous, verifiable against its acceptance criteria, traceable to its source and does not conflict with another requirement. If it is not, raise a flag on it.', 'info', 'info') : ''}
      <div class="toolbar">${seg(items, segV, 'inrev.seg')}</div>
      ${list.length ? `<table class="tbl"><thead><tr><th>ID</th><th>Requirement and acceptance criteria</th><th>Category</th><th>Risk assessment</th><th>Reviewed by</th><th></th></tr></thead><tbody>${list.map(r => reviewRow(r, 'review')).join('')}</tbody></table>` : empty(emptyMsg)}`;
  };

  /* ======================================================
     Page 3 · Approval
     ====================================================== */
  /* Sign-off list: who signs before approval, the sign rows in approval, the signatures once approved */
  const signoffBody = () => {
    const ph = phase();
    const g = G();
    const ap = approvers();
    if (ph === 'approved') return `<div class="stackv">${g.signs.map(s => manifest(s.who, dt(s.at), s.meaning)).join('')}</div>`;
    if (ph !== 'approval') return `<div class="stackv">${ap.map(k => who(k, esc(roleLabel(k)))).join('') || '<span class="small muted">No approvers. Set the stage approvers in Design Planning.</span>'}</div><p class="small muted" style="margin-top:10px">They sign the gate with an electronic signature once it is in approval.</p>`;
    return `<p class="small muted" style="margin-bottom:10px">Each approver signs once. The signature approves every design input in this gate.</p>${ap.map(k => {
      const s = g.signs.find(x => x.who === k);
      return `<div class="sigrow">${who(k, s ? `${esc(s.meaning)} · ${dt(s.at)}` : esc(roleLabel(k)))}<div class="row">${s ? st('Approved', 1)
        : k === V.me ? btn('Sign', 'pen', 'sm dark', 'gate.in.sign', {}, signBlock() ? need(false, signBlock()) : null) : `${tag('Pending', 'amber')}${actAs(k)}`}</div></div>`;
    }).join('')}`;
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
    const ins = activeInputs();
    const rv = reviewers();
    const rr = ins.filter(riskRel);
    const cats = uniq(ins.map(r => r.cat));
    const pkg = card('Gate package', kv([
      ['Design inputs', `${plural(ins.length, 'record')} in ${plural(cats.length, 'category', 'categories')}${S.categories.filter(c => c.na).length ? ` · ${S.categories.filter(c => c.na).length} N/A` : ''}`],
      ['Submitted for review', g.submitted ? `${esc(pname(g.submitted.by))} · ${dt(g.submitted.at)}` : '—'],
      ['Reviews', `<div class="stackv" style="gap:6px">${rv.map(k => `<div class="row" style="gap:8px">${av(k, 22)}<span>${esc(pname(k))}</span>${G().confirms[k] ? tag(`Confirmed ${d8(G().confirms[k].at)}`, 'ok', 'check') : tag('Not confirmed', 'amber')}</div>`).join('')}</div>`],
      ['Risk assessment', rr.length ? `${esc(pname(riskMgr()))} · ${rr.filter(r => assessOf(r) && assessOf(r).verdict === 'Acceptable').length} of ${rr.length} acceptable` : 'No risk-related inputs'],
      ['Moved to approval', g.toApproval ? `${esc(pname(g.toApproval.by))} · ${dt(g.toApproval.at)}` : '—']
    ]));
    const signRows = ph === 'approved'
      ? `<div class="stackv">${g.signs.map(s => manifest(s.who, dt(s.at), s.meaning)).join('')}</div>`
      : ap.map(k => {
        const s = g.signs.find(x => x.who === k);
        return `<div class="sigrow">${who(k, s ? `${esc(s.meaning)} · ${dt(s.at)}` : esc(roleLabel(k)))}<div class="row">${s ? st('Approved', 1)
          : k === V.me ? btn('Sign', 'pen', 'sm dark', 'gate.in.sign', {}, signBlock() ? need(false, signBlock()) : null) : `${tag('Pending', 'amber')}${actAs(k)}`}</div></div>`;
      }).join('');
    const sign = card('Sign-off', `${ph === 'approval' ? '<p class="small muted" style="margin-bottom:10px">Each approver signs once. The signature approves every design input in this gate.</p>' : ''}${signRows}
      ${showReturn() ? `<div class="hr"></div><div class="row"><span class="small muted">Something needs to change?</span><span class="sp"></span>${btn('Reopen for editing', 'undo', 'sm ghost', 'gate.in.return', {}, returnGate())}</div>` : ''}`,
      ph === 'approved' ? tag('Locked', 'lockd', 'lock') : st(status(), 1));
    return `${top}<div class="with-rail"><div class="stackv">
        ${pkg}
        ${card('Readiness checks', checks(readiness()), '', 'Computed live from the records and the review.')}
        ${card('Design inputs in this gate', `<table class="tbl compact"><thead><tr><th>ID</th><th>Requirement</th><th>Category</th><th>Risk assessment</th><th>Reviewed by</th></tr></thead><tbody>${ins.map(r => reviewRow(r, 'approval')).join('')}</tbody></table>`)}
      </div><div class="rail">${sign}</div></div>`;
  };

  view('inputs', () => ({ main: register() }), 'inputs', 'Design inputs');
  view('inputs-review', () => ({ main: reviewPage() }), 'inputs', 'Design inputs · review');
  view('inputs-approval', () => ({ main: approvalPage() }), 'inputs', 'Design inputs · approval');
  view('input', p => {
    const from = p[1] === 'review' || p[1] === 'approval' ? p[1] : '';
    if (!V.drawer || V.drawer.id !== p[0]) V.drawer = { kind: 'input', id: p[0], tab: V.drawer?.tab || 'details', back: from ? `inputs-${from}` : 'inputs' };
    return { main: from === 'review' ? reviewPage() : from === 'approval' ? approvalPage() : register() };
  }, 'inputs', 'Design input');

  act('inrev.seg', d => { RF().seg = d.v; });
  act('input.review', d => { location.hash = `input/${d.id}/review`; return 'skip'; });
  act('input.appr', d => { location.hash = `input/${d.id}/approval`; return 'skip'; });
  act('input.q', (d, el) => { F().q = el.value; return 'skip'; });
  act('input.catsel', (d, el) => { F().cat = el.value; });
  act('input.cat', d => { F().cat = F().cat === d.v ? '' : d.v; });
  act('input.seg', d => { Object.assign(F(), { seg: d.v, cov: false }); });
  act('input.clear', () => { Object.assign(F(), { q: '', cat: '', seg: 'all' }); });
  act('input.cov', () => { F().cov = !F().cov; F().gate = false; if (!F().cov) F().cat = ''; });
  act('input.gate', () => { F().gate = !F().gate; F().cov = false; });
  /* From the gate panel: close it and open my next record to review in the drawer */
  act('gate.in.start', () => { F().gate = false; return goNext(''); });
  /* From the coverage panel: close it and show the register filtered to one category */
  act('input.catview', d => { Object.assign(F(), { cov: false, cat: d.v }); });
  act('input.catclear', () => { F().cat = ''; });
  act('input.new', d => { if (canEnter()) open('input.new', d.cat ? { cat: d.cat } : {}); });
  act('input.addrow', () => { if (canEnter()) open('input.new'); }); // older links
  act('input.open', d => { location.hash = `input/${d.id}`; return 'skip'; });
  act('input.export', () => {
    DC.download(`design-inputs-${PROJECT.code}.csv`, DC.csv([['ID', 'Category', 'Statement', 'Acceptance criteria', 'Source', 'Risks', 'Status', 'Risk assessment', 'Reviewed by'],
      ...S.inputs.map(r => [r.id, r.cat, r.stmt, r.crit, r.src, inputRisks(r).join(' '), r.status, assessOf(r) ? assessOf(r).verdict : '', reviewers().filter(k => doneBy(k, r)).map(pname).join('; ')])]), 'text/csv');
    log('exported', 'Design inputs CSV');
  });

  form('input.create', v => {
    if (!canEnter()) return {};
    const e = {};
    if (!v.stmt) e.stmt = 'Write the requirement statement.';
    if (!v.crit) e.crit = 'Required. Verification tests against it.';
    if (Object.keys(e).length) return e;
    const id = nextId('REQ', S.inputs);
    const docs = (V.modal.files || []).map(a => ({ ...a, by: V.me, at: now() }));
    S.inputs.push({ id, cat: v.cat, stmt: v.stmt, crit: v.crit, src: v.src, risks: [], status: 'In Progress', review: null, signs: [], docs });
    const n = DC.rec(v.src);
    if (n && n.inputs && !n.inputs.includes(id)) n.inputs.push(id);
    log('created', id, v.stmt);
    if (docs.length) log('attached', id, docs.map(a => a.name).join(', '));
    Object.assign(F(), { hl: id });
    close();
    G();
    toast(`${id} created`, { sub: 'The project manager submits the whole gate for review', kind: 'ok' });
  });

  /* ======================================================
     Record drawer
     ====================================================== */
  const tabs = (r, tab) => {
    const nf = S.flags.filter(f => f.target === r.id).length;
    const nr = inputRisks(r).length;
    return `<div class="tabs dtabs">${[['details', 'Details'], ['flags', `Review flags${nf ? ` · ${nf}` : ''}`], ['risk', `Risk${nr ? ` · ${nr}` : ''}`], ['history', 'History']]
      .map(([k, l]) => `<button type="button" class="${k === tab ? 'on' : ''}" data-act="drawer.tab" data-v="${k}">${l}</button>`).join('')}</div>`;
  };
  act('drawer.tab', d => { V.drawer.tab = d.v; });

  const riskForm = r => {
    const a = assessOf(r);
    const locked = confirmed(V.me);
    if (locked) return `<div class="small">${ic('risk')} Your risk assessment: ${a ? `${riskCell(r)}${a.note ? ` · ${esc(a.note)}` : ''}` : tag('Not assessed', 'risk')}</div>`;
    return `<form data-form="gate.in.risk" data-fid="${r.id}" novalidate>
      <div class="small" style="font-weight:600;margin-bottom:10px;display:flex;gap:8px;align-items:center">${ic('risk')} Risk assessment ${inputRisks(r).length ? ids(inputRisks(r)) : tag('Risk-derived input', 'risk')}</div>
      <div class="stackv">
        ${fld('Outcome', radios('verdict', [['Acceptable', 'Acceptable', 'Risk controls and acceptance criteria are adequate'], ['Not acceptable', 'Not acceptable', 'Needs rework before the gate can be approved']], a ? a.verdict : '', 'row2'), { req: 1, err: E('gate.in.risk', 'verdict') })}
        ${fld('Comment', txa('note', a ? a.note : '', { rows: 2, ph: 'The basis for your assessment, or what must change', err: E('gate.in.risk', 'note') }), { err: E('gate.in.risk', 'note') })}
      </div>
      <div class="row" style="margin-top:10px">${sbtn(a ? 'Update assessment' : 'Save assessment', 'check', 'sm dark')}<span class="sp"></span>${a ? btn('Next to review', 'arrow', 'sm', 'gate.in.next', { id: r.id }) : ''}</div>
      ${a ? `<div class="small muted" style="margin-top:8px">Saved ${dt(a.at)} · marked reviewed</div>` : ''}</form>`;
  };
  /* My review of a record: the card shows only my own status; the mark buttons sit in the drawer footer (reviewActs) */
  const reviewing = r => phase() === 'review' && inScope(V.me, r) && !confirmed(V.me);
  const reviewActs = r => {
    if (!reviewing(r) || needsAssess(V.me, r)) return '';
    return markOf(V.me, r)
      ? `${btn('Undo', 'undo', 'ghost', 'gate.in.unmark', { id: r.id })}${btn('Next to review', 'arrow', '', 'gate.in.next', { id: r.id })}`
      : btn('Mark reviewed', 'check', 'dark', 'gate.in.mark', { id: r.id });
  };
  /* Shown in review only when the Risk Manager owes a risk assessment on this record (a form).
     Otherwise the header tag carries my review status and the footer carries the mark buttons. */
  const reviewCard = r => reviewing(r) && needsAssess(V.me, r)
    ? `<div class="myrev">${riskForm(r)}</div>`
    : '';
  const detailsTab = r => {
    const ph = phase();
    const canEdit = editable(r) && can('author') && (ph === 'entry' ? gateOpen() : ph === 'approved');
    const fl = openFlags(r.id);
    const outs = outsFor(r.id);
    const vers = verFor(r.id);
    const needs = needsForInput(r.id);
    const topBanner = r.status === 'Approved'
      ? banner(`Approved and locked${r.approvedAt ? ` on ${d8(r.approvedAt)}` : ''}. Changes go through design change control, which pre-links this record.`, 'lock', 'lock', btn('Raise design change', 'chg', 'sm', 'change.new', { ids: r.id }, 'change.raise'))
      : ph === 'review' && !reviewers().includes(V.me) ? banner('The Design Inputs gate is in review. Records are locked: nothing can be changed.', 'info', 'lock', go('Review', 'eye', 'sm', 'inputs-review'))
        : isReturned(r) ? banner(`Returned by <b>${esc(pname(r.returned.by))}</b> on ${d8(r.returned.at)}: ${esc(r.returned.text)} Fix it and submit again.`, '', 'undo') : '';
    const body = canEdit ? `<form data-form="input.edit" data-fid="${r.id}" novalidate><div class="fields">
        ${fld('Category', sel('cat', catNames(), r.cat))}
        ${fld('Status', sel('status', ['Planned', 'In Progress', 'Delayed', 'Cancelled'], r.status))}
        ${fld('Statement', txa('stmt', r.stmt, { rows: 2, err: E('input.edit', 'stmt') }), { full: 1, req: 1, err: E('input.edit', 'stmt') })}
        ${fld('Acceptance criteria', txa('crit', r.crit, { rows: 2, err: E('input.edit', 'crit') }), { full: 1, req: 1, err: E('input.edit', 'crit'), hint: 'Verification protocols inherit this text.' })}
        ${fld('Source', sel('src', srcOpts(), r.src), { full: 1 })}
      </div><div class="row" style="margin-top:12px"><span class="sp"></span>${sbtn('Save changes', 'check', 'sm')}</div></form>`
      : kv([['Category', esc(r.cat)], ['Statement', esc(r.stmt)], ['Acceptance criteria', esc(r.crit) || '<span class="tag red">Missing</span>'], ['Source', r.src.startsWith('UN') ? idc(r.src) : esc(r.src)]]);
    const gatePart = ph === 'review' || ph === 'approval' ? '' : ph === 'approved' ? approvalCard(r, { blocked: fl.length ? `Open review flag on ${r.id} blocks approval. Resolve it first.` : '' }) : '';
    return `${topBanner}
      ${reviewCard(r) ? `${reviewCard(r)}<div style="height:14px"></div>` : ''}
      ${editable(r) && ph === 'entry' && gateOpen() && !can('author') ? `<div class="small muted" style="margin-bottom:12px">${ic('lock')} Read-only for ${esc(prole(V.me))}. ${actAs(DC.firstDO())}</div>` : ''}
      ${body}
      ${r.docs && r.docs.length ? `<div class="hr"></div><div class="small" style="font-weight:600;margin-bottom:8px">Attachments · ${r.docs.length}</div><div class="files" style="margin-top:0">${r.docs.map(a => attachRow(a)).join('')}</div>` : ''}
      ${gatePart ? `<div class="hr"></div>${gatePart}` : ''}
      <div class="hr"></div>
      <div class="small" style="font-weight:600;margin-bottom:8px">Traceability</div>
      ${kv([['User needs', ids(needs.map(n => n.id))],
        /* Design outputs and verification link to the input from their own stages: shown read-only once linked */
        ...(outs.length ? [['Design outputs', ids(outs.map(o => o.id))]] : r.noOutput ? [['Design outputs', `${tag('No output · justified', 'type')}<div class="small muted" style="margin-top:4px">${esc(r.noOutput.just)}</div>`]] : []),
        ...(vers.length ? [['Verification', vchips(vers.map(p => p.id))]] : []),
        ['Risk entries', ids(inputRisks(r))]])}
      ${r.comments && r.comments.length ? `<div class="hr"></div><div class="small" style="font-weight:600">Review comments</div>${comments(r)}` : ''}`;
  };
  form('input.edit', (v, d) => {
    const r = rec(d.fid);
    if (!editable(r) || !(phase() === 'entry' || phase() === 'approved')) return {};
    const e = {};
    if (!v.stmt) e.stmt = 'Statement is required.';
    if (!v.crit) e.crit = 'Acceptance criteria are required.';
    if (Object.keys(e).length) return e;
    const changed = ['cat', 'stmt', 'crit', 'src', 'status'].filter(k => r[k] !== v[k]);
    Object.assign(r, { cat: v.cat, stmt: v.stmt, crit: v.crit, src: v.src, status: v.status });
    const n = rec(v.src);
    if (n && n.inputs && !n.inputs.includes(r.id)) n.inputs.push(r.id);
    if (changed.length) {
      /* An edit clears review marks and risk assessments on this record */
      if (changed.some(k => k !== 'status')) r.v = ver(r) + 1;
      log('edited', r.id, `Changed ${changed.join(', ')}`);
      toast(`${r.id} saved`, { sub: changed.some(k => k !== 'status') && Object.values(G().marks).some(m => m[r.id]) ? 'Reviewers review this record again at the next submission' : '' });
    }
  });

  const flagCard = f => {
    const canResolve = DC.isDO(V.me); // only Design Owners resolve flags
    const resolving = canResolve && V.resolving === f.id;
    return `<div class="flagc ${f.status === 'Open' ? 'open' : ''}">
      <div class="row"><span class="tag ${f.status === 'Open' ? 'red' : ''}">${ic('flag')}${esc(f.type)}</span>${f.status === 'Open' ? tag('Open', 'amber') : tag('Resolved', 'ok', 'check')}<span class="small muted right">${f.id}</span></div>
      <div class="msg">${av(f.by)}<div class="body"><div class="meta"><b>${esc(pname(f.by))}</b> · ${esc(prole(f.by))} · raised ${ago(f.at)}</div><p>${esc(f.text)}</p></div></div>
      ${f.thread.map(m => `<div class="msg">${av(m.who)}<div class="body"><div class="meta"><b>${esc(pname(m.who))}</b> · ${esc(prole(m.who))} · ${ago(m.at)}</div><p>${esc(m.text)}</p></div></div>`).join('')}
      ${f.status === 'Resolved' ? `<div class="manifest" style="margin-top:6px">${ic('check')}<div><b>Resolution</b> · ${esc(f.resolution)}<br><span class="muted">${esc(pname(f.resolvedBy))} · ${d8(f.resolvedAt)}</span></div></div>`
        : resolving ? `<form data-form="flag.resolve" data-fid="${f.id}" class="reply" novalidate>
            ${fld('Resolution', txa('text', '', { rows: 3, ph: 'What was changed, e.g. Acceptance criteria updated to 2,000 wipe cycles, matching the IFU.', err: E('flag.resolve', 'text') }), { req: 1, err: E('flag.resolve', 'text') })}
            <div class="row" style="margin-top:8px"><span class="small muted">Saved on the flag with your name and date</span><span class="sp"></span>${btn('Cancel', '', 'sm ghost', 'flag.resolve.cancel')}${sbtn('Mark as resolved', 'check', 'sm dark')}</div>
          </form>`
          : canResolve ? `<div class="row" style="margin-top:10px"><span class="sp"></span>${btn('Resolve flag', 'check', 'sm dark', 'flag.resolve', { id: f.id })}</div>` : ''}
    </div>`;
  };
  DC.flagCard = flagCard; // shared with outputs
  const flagsTab = r => {
    const list = S.flags.filter(f => f.target === r.id).sort((a, b) => (a.status === 'Open' ? -1 : 1) - (b.status === 'Open' ? -1 : 1));
    return list.map(flagCard).join('') || DC.empty('No review flags on this record.');
  };
  const riskTab = r => {
    const hs = inputRisks(r).map(rec).filter(Boolean);
    const lockedNow = phase() === 'review' || phase() === 'approval';
    return `${hs.map(h => `<div class="file" style="margin-bottom:8px"><span class="ic" style="color:var(--risk)">${ic('risk')}</span><div style="flex:1"><b>${idc(h.id)} ${esc(h.hazard)}</b><small>${esc(h.situation)} · mitigated by ${h.mitigations.join(', ') || 'nothing yet'}</small></div>${h.mitigations.length ? (hazCov(h) === 'Mitigated' ? tag('Mitigated', 'ok', 'check') : tag('Partial', 'amber')) : tag('No mitigation', 'red')}</div>`).join('') || '<p class="small muted" style="margin-bottom:10px">No risk entries on this record.</p>'}
      ${riskRel(r) && phase() !== 'entry' ? `<div class="small" style="margin:10px 0;display:flex;gap:8px;align-items:center">${ic('shield')}<b style="font-weight:600">Gate risk assessment</b> ${riskCell(r)}${assessOf(r) && assessOf(r).note ? `<span class="muted">${esc(assessOf(r).note)}</span>` : ''}</div>` : ''}
      ${lockedNow ? `<p class="small muted" style="margin-top:12px">${ic('lock')} New risk entries on this record wait until the gate is back in progress or approved.</p>` : `<div class="card" style="border-color:#f1c3ae;margin-top:12px">
        <div class="ch"><div><h3>${ic('risk')} New risk entry on ${r.id}</h3><div class="desc">Qualitative capture. Severity and probability are analysed in the risk module.</div></div><span class="id haz" style="opacity:.6">${nextId('HAZ', S.hazards)}</span></div>
        <form data-form="haz.inline" data-fid="${r.id}" novalidate><div class="fields">
          ${fld('Hazard', inp('hazard', '', { ph: 'e.g. Replay of a captured pairing token', err: E('haz.inline', 'hazard') }), { req: 1, full: 1, err: E('haz.inline', 'hazard') })}
          ${fld('Hazardous situation', inp('situation', '', { ph: 'What happens to the patient or user', err: E('haz.inline', 'situation') }), { req: 1, full: 1, err: E('haz.inline', 'situation') })}
          ${DC.ro('Originating stage', 'Design Inputs', { cls: 'ro', lab: ` ${tag('Auto', '', 'lock')}` })}
          ${DC.ro('Originating record', `${idc(r.id)} ${esc(r.stmt)}`, { cls: 'ro', lab: ` ${tag('Auto', '', 'lock')}` })}
        </div><div class="row" style="margin-top:14px"><span class="sp"></span>${sbtn('Save risk entry', 'check', 'dark sm', 'risk.edit')}</div></form>
      </div>`}`;
  };
  form('haz.inline', (v, d) => {
    if (phase() === 'review' || phase() === 'approval') return {};
    const e = {};
    if (!v.hazard) e.hazard = 'Describe the hazard.';
    if (!v.situation) e.situation = 'Describe the hazardous situation.';
    if (Object.keys(e).length) return e;
    const id = nextId('HAZ', S.hazards);
    S.hazards.push({ id, hazard: v.hazard, situation: v.situation, origin: d.fid, mitigations: [], by: V.me, at: now() });
    const r = rec(d.fid);
    if (r.risks && !r.risks.includes(id)) r.risks.push(id);
    log('added risk entry', id, `On ${d.fid}: ${v.hazard}`);
    toast(`${id} added to the risk log`, { sub: 'Risk Manager notified · no mitigation yet', who: riskMgr() });
  });

  drawerView('input', dr => {
    const r = rec(dr.id);
    if (!r) return '';
    const tab = dr.tab || 'details';
    const fl = openFlags(r.id);
    const myTag = phase() === 'review' && inScope(V.me, r) ? (doneBy(V.me, r) ? tag('Reviewed by you', 'ok', 'check') : tag(needsAssess(V.me, r) ? 'Awaiting your risk assessment' : 'Awaiting your review', 'amber')) : '';
    return drawer({
      wide: 1,
      head: `<div class="row">${idc(r.id)}${st(r.status, 1)}${myTag}${fl.map(f => `<span class="tag red">${ic('flag')}${esc(f.type)}</span>`).join('')}${xbtn()}</div>
        <h2 style="margin-top:12px">${esc(r.stmt)}</h2><div class="small muted" style="margin-top:4px">${esc(r.cat)} · Acceptance criteria: ${esc(r.crit) || '—'}</div>
        ${tabs(r, tab)}`,
      body: tab === 'flags' ? flagsTab(r) : tab === 'risk' ? riskTab(r) : tab === 'history' ? historyList(r.id) : detailsTab(r),
      foot: `${btn('Raise flag', 'flag', '', 'flag.new', { id: r.id })}<span class="sp"></span>${reviewActs(r)}`
    });
  });

  /* ---------- Flags (shared with outputs) ---------- */
  act('flag.new', d => open('flag', { target: d.id }));
  modalView('flag', m => modal({
    form: 'flag', title: `Raise a review flag on ${m.target}`, sub: esc(DC.titleOf(rec(m.target))),
    body: `<div class="stackv">${fld('Type', radios('type', FLAG_TYPES.map(t => [t, t]), 'Conflicting', 'row3'))}
      ${fld('Comment', txa('text', '', { rows: 4, ph: 'What is wrong and what should change?', err: E('flag', 'text') }), { req: 1, err: E('flag', 'text') })}</div>`,
    foot: foot(`Raised as ${esc(pname(V.me))} · ${esc(prole(V.me))}. An open flag blocks approval.`, sbtn('Raise flag', 'flag'))
  }));
  form('flag', v => {
    if (!v.text) return { text: 'Explain the problem.' };
    const t = V.modal.target;
    const id = nextId('FLG', S.flags);
    S.flags.push({ id, target: t, type: v.type || 'Other', status: 'Open', by: V.me, at: now(), text: v.text, thread: [] });
    log(`raised a ${v.type || 'review'} flag on`, t, v.text);
    close();
    if (V.drawer && V.drawer.id === t) V.drawer.tab = 'flags';
    toast(`Flag raised on ${t}`, { sub: 'Design Owners notified · approval blocked', who: DC.firstDO() });
  });
  /* Resolve in place: "Resolve flag" opens a resolution box on the flag card, "Mark as resolved" saves it */
  act('flag.resolve', d => {
    const f = S.flags.find(x => x.id === d.id);
    if (!f || f.status !== 'Open' || !DC.isDO(V.me)) return;
    V.resolving = f.id;
    V.err = null;
  });
  act('flag.resolve.cancel', () => { V.resolving = null; V.err = null; });
  form('flag.resolve', (v, d) => {
    const f = S.flags.find(x => x.id === d.fid);
    if (!f || f.status !== 'Open' || !DC.isDO(V.me)) return {};
    if (!v.text) return { text: 'Describe how the flag was resolved.' };
    Object.assign(f, { status: 'Resolved', resolution: v.text, resolvedBy: V.me, resolvedAt: now() });
    V.resolving = null;
    log('resolved flag on', f.target, v.text);
    const left = openFlags().filter(x => x.target.split('-')[0] === f.target.split('-')[0]).length; // same stage's flags
    toast(`Flag on ${f.target} resolved`, { sub: left ? `${plural(left, 'open flag')} still block approval` : 'No open flags left', kind: 'ok' });
  });

  /* ---------- Category N/A ---------- */
  act('cat.na', d => { if (canEnter()) open('catna', { c: d.c }); });
  modalView('catna', m => modal({
    form: 'catna', title: 'Mark a category not applicable', sub: `${esc(m.c)} · ${PROJECT.code}`,
    body: `<div class="stackv">${fld('Justification', txa('just', '', { rows: 4, ph: 'Why no requirements of this kind apply to this product', err: E('catna', 'just') }), { req: 1, err: E('catna', 'just') })}
      ${kv([['Recorded by', DC.who(V.me)], ['Date', d8(now())], ['Reviewed at', 'Design Inputs gate review']])}</div>`,
    foot: foot('The justification is saved to the audit log', sbtn('Record justification', 'check'))
  }));
  form('catna', v => {
    if (!v.just) return { just: 'A justification is required.' };
    const c = S.categories.find(x => x.name === V.modal.c);
    c.na = { just: v.just, by: V.me, at: now() };
    log('recorded N/A for category', c.name, v.just);
    toast(`${c.name} marked not applicable`);
    close();
  });
  act('cat.unna', d => { if (!canEnter()) return; const c = S.categories.find(x => x.name === d.c); c.na = null; log('removed N/A for category', c.name); toast(`${c.name} is applicable again`); });

  /* ---------- Demo states (used by modules/demo.js) ----------
     review   — submitted two days ago: Quality has confirmed, the
                design lead is half way, the independent reviewer has
                not started, the Risk Manager has assessed two inputs.
     approval — every reviewer confirmed, flags resolved, the gate in
                approval with Quality's signature.
     approved — the gate approved with every signature. */
  const demoGate = level => {
    const g = S.inputGate = fresh(1);
    const ins = activeInputs();
    const t0 = Date.now() - 2 * 864e5;
    const at = h => new Date(t0 + h * 36e5).toISOString();
    ins.forEach(r => { Object.assign(r, { status: 'Under Review', review: null, signs: [] }); delete r.returned; delete r.comments; delete r.approvedAt; });
    const rv = reviewersNow();
    Object.assign(g, { phase: 'review', submitted: { by: pmKey(), at: at(0) }, reviewers: rv });
    S.stages.inputs.status = 'In Review';
    const full = level !== 'review';
    const rm = riskMgr();
    const markList = (k, list, h) => { g.marks[k] ||= {}; list.forEach((r, i) => { g.marks[k][r.id] = { at: at(h + i * 0.1), v: ver(r) }; }); };
    rv.filter(k => k !== rm || !riskOnly(k)).forEach((k, i) => {
      const sc = scopeOf(k);
      const n = full || i === 0 ? sc.length : i === 1 ? Math.ceil(sc.length / 2) : 0;
      markList(k, sc.slice(0, n), 3 + i * 4);
      if (n === sc.length) g.confirms[k] = { at: at(6 + i * 4) };
    });
    const rr = ins.filter(riskRel);
    rr.slice(0, full ? rr.length : 2).forEach((r, i) => {
      g.risk[r.id] = { verdict: 'Acceptable', note: 'Risk controls in the risk file cover this input. Acceptance criteria are verifiable.', by: rm, at: at(20 + i * 0.2), v: ver(r) };
      (g.marks[rm] ||= {})[r.id] = { at: at(20 + i * 0.2), v: ver(r) };
    });
    if (full && rv.includes(rm)) g.confirms[rm] = { at: at(24) };
    if (!full) return;
    const ap = uniq([...approversFor('inputs'), ...rv]);
    Object.assign(g, { phase: 'approval', toApproval: { by: pmKey(), at: at(26) }, approvers: ap, signs: [{ who: ap[0], meaning: 'Approval', at: at(30) }] });
    S.stages.inputs.status = 'In Approval';
    if (level === 'approved') { g.signs = ap.map((k, i) => ({ who: k, meaning: 'Approval', at: at(30 + i) })); approveGate(); }
  };
  DC.inputGateDemo = demoGate;

  /* ---------- Tour aliases ---------- */
  alias('inputs-register', 'inputs', () => { F().seg = 'all'; if (can('author') && canEnter()) open('input.new'); });
  alias('inputs-coverage', 'inputs', () => { F().cov = true; const c = S.categories.find(x => x.name === 'Packaging & sterilization'); if (c && !c.na && can('author') && canEnter()) open('catna', { c: c.name }); });
  alias('inputs-review-flag', 'input/REQ-014', () => { F().seg = 'flag'; V.drawer = { kind: 'input', id: 'REQ-014', tab: 'flags', back: 'inputs' }; });
  alias('risk-inline-capture', 'input/REQ-018', () => { F().seg = 'risk'; V.drawer = { kind: 'input', id: 'REQ-018', tab: 'risk', back: 'inputs' }; });
})();
