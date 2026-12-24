/* ==========================================================
   Gate review (shared by every gated stage)
   Readiness checks come from each stage file (stageDef checks).
   This file adds the meeting: participants and attendance,
   action items, the risk checkpoint, the decision, and one
   e-signature per stage approver. The last signature closes
   the stage and opens the next one.
   ========================================================== */
(() => {
  'use strict';
  const {
    S, V, PROJECT, STAGE, ic, esc, uniq, pname, prole, isP, now, d8, dt, log, can, need, gateOf, andJoin,
    stageOk, prevStage, approversFor, approveStage, signed,
    av, who, st, idc, ids, tag, banner, head, card, kv, checks, chk, btn, go, actAs, empty, seg,
    E, fld, inp, sel, radios, sbtn, personOpts, view, act, form, modalView, alias, open, close, modal, foot,
    openSign, prompt, confirmBox, taskSource, filt
  } = DC;

  const CODES = { inputs: 'INP', outputs: 'OUT', verification: 'VER', validation: 'VAL' };
  const riskScope = key => (STAGE[key].risk ? STAGE[key].risk() : []);
  const participants = key => {
    const c = S.cfg[key];
    return uniq([...approversFor(key), ...c.invitees.filter(isP), c.independent, ...(riskScope(key).length ? ['DW'] : [])].filter(Boolean));
  };
  const readiness = key => {
    const pv = prevStage(key);
    return [...(pv ? [[stageOk(pv.key) ? 'ok' : 'bad', `${pv.name} approved`, stageOk(pv.key) ? (S.waivers[pv.key] ? 'Waived' : d8(S.stages[pv.key].at)) : 'Required before this gate']] : []), ...(STAGE[key].checks ? STAGE[key].checks() : [])];
  };
  const governance = key => {
    const g = S.gates[key]; const c = S.cfg[key];
    const att = k => g.att[k] === 'Present';
    const risk = riskScope(key);
    const openAI = g.actions.filter(a => a.status === 'Open');
    return [
      [att('LO') ? 'ok' : 'bad', 'Quality attending', att('LO') ? '' : 'Mark Lena Ortiz present'],
      [c.independent && att(c.independent) ? 'ok' : 'bad', 'Independent participant present', c.independent ? `${pname(c.independent)}${att(c.independent) ? '' : ' · not marked present'}` : 'No independent reviewer set for this stage'],
      ...(risk.length ? [
        [att('DW') ? 'ok' : 'bad', 'Risk Manager participating', 'Auto-invited · risk-linked records in scope'],
        [g.riskConfirmed ? 'ok' : 'bad', 'Risk file confirmation', g.riskConfirmed ? `${pname(g.riskConfirmed.who)} · ${d8(g.riskConfirmed.at)}` : 'Tick the confirmation to sign']] : []),
      [openAI.length ? 'bad' : 'ok', 'Action items closed or deferred', openAI.length ? `${openAI.length} open: ${openAI.map(a => a.id).join(', ')}` : ''],
      [g.decision ? 'ok' : 'bad', 'Decision recorded', g.decision || 'Choose a decision']
    ];
  };
  const signBlock = key => {
    const g = S.gates[key];
    if (!g || g.status !== 'Open') return 'This gate review is not open.';
    if (!approversFor(key).includes(V.me)) return `Only the ${STAGE[key].name} approvers (${andJoin(approversFor(key).map(pname))}) sign this gate.`;
    if (signed(g, V.me)) return 'You already signed.';
    if (!g.decision) return 'Record the decision first.';
    if (g.decision !== 'Rejected') {
      const bad = [...readiness(key), ...governance(key)].filter(c => c[0] === 'bad');
      if (bad.length) return `Resolve first: ${bad.map(b => b[1]).join('; ')}`;
    }
    return null;
  };

  taskSource(k => Object.entries(S.gates).flatMap(([key, g]) => {
    if (!STAGE[key] || STAGE[key].ownSignoff || g.status !== 'Open') return [];
    const t = [];
    if (approversFor(key).includes(k) && !signed(g, k) && g.decision && (g.decision === 'Rejected' || ![...readiness(key), ...governance(key)].some(c => c[0] === 'bad'))) t.push({ text: `Sign the ${STAGE[key].name} gate`, sub: `Decision: ${g.decision}`, go: `gate/${key}` });
    if (k === 'DW' && riskScope(key).length && !g.riskConfirmed) t.push({ text: `Confirm the risk file for the ${STAGE[key].short} gate`, sub: `${riskScope(key).length} risk entries in scope`, go: `gate/${key}` });
    g.actions.filter(a => a.status === 'Open' && a.owner === k).forEach(a => t.push({ text: `Action item ${a.id}`, sub: a.text, go: `gate/${key}` }));
    return t;
  }));

  const gatePage = key => {
    const s = STAGE[key];
    if (!s) return empty('Unknown stage.');
    if (s.ownSignoff || key === 'planning') {
      const own = key === 'inputs' || key === 'outputs';
      return `${head(`${s.name} sign-off`, `<b>${PROJECT.code}</b>`)}${empty(`${s.name} has no gate review meeting. ${key === 'planning' ? 'The signed plan closes the stage.' : key === 'transfer' ? 'Its review and approval run inside each transfer record: an approved Full transfer, or Partials that cover every output, close the stage.' : own ? `Its gate runs on the ${s.name} pages: every reviewer confirms their review, then the approvers e-sign the gate.` : 'The monitoring stage blocks nothing.'}`, go(`Open ${s.name}`, 'arrow', 'dark', own ? `${key}-approval` : s.route))}`;
    }
    const g = S.gates[key];
    const tabs = `<div class="seg" style="margin-bottom:18px">${['verification', 'validation'].map(k => `<a href="#gate/${k}" class="${k === key ? 'on' : ''}">${STAGE[k].short} ${S.gates[k] ? st(S.gates[k].status, 1) : ''}</a>`).join('')}</div>`;
    if (S.waivers[key]) return `${head(`${s.name} gate review`, `<b>${PROJECT.code}</b>`)}${tabs}${banner(`This stage is waived: ${esc(S.waivers[key].just)}`, 'info', 'info')}`;
    if (!g) {
      return `${head(`${s.name} gate review ${st('Planned')}`, `<b>${PROJECT.code}</b> · Stage-gate review`, btn('Open gate review', 'arrow', 'dark', 'gate.open', { stage: key }, 'gate.manage'))}${tabs}
        <div class="grid2">
          ${card('Readiness checks', checks(readiness(key)), '', 'Computed from the records. The gate can open early; signing needs every check to pass.')}
          ${card('Participants', `<div class="stackv">${participants(key).map(k => who(k, `${esc(prole(k))} · ${approversFor(key).includes(k) ? 'approver' : k === S.cfg[key].independent ? 'independent' : 'invitee'}`)).join('')}</div>`, `<a class="link small" href="#approvers">Edit</a>`)}
        </div>`;
    }
    const c = S.cfg[key];
    const risk = riskScope(key);
    const ready = readiness(key);
    const gov = governance(key);
    const manage = can('gate.manage');
    const roleTag = k => k === 'LO' ? tag('Required · Quality', 'lockd', 'lock') : approversFor(key).includes(k) ? tag('Approver') : k === c.independent ? tag('Independent · no stage responsibility', 'blue') : k === 'DW' && risk.length ? tag('Auto-invited · risk-linked records in scope', 'risk', 'risk') : tag('Invited');
    const attCell = k => {
      const a = g.att[k] || 'Invited';
      if (g.status !== 'Open') return a === 'Present' ? tag('Present', 'ok', 'check') : tag(a);
      if (manage || k === V.me) return seg([['Present', null, 'Present'], ['Absent', null, 'Absent']], a, 'gate.att', { stage: key, k });
      return a === 'Present' ? tag('Present', 'ok', 'check') : tag(a);
    };
    const aiRow = a => `<tr><td>${idc(a.id)}</td><td>${esc(a.text)}</td><td>${av(a.owner, 22)}</td><td class="m">${a.due ? d8(a.due) : '—'}</td>
      <td style="width:160px">${g.status === 'Open' && (can('gate.actions') || a.owner === V.me) ? sel('status', ['Open', 'Completed', 'Deferred'], a.status, { cls: 'sm', attrs: `data-change="gate.ai" data-stage="${key}" data-id="${a.id}"` }) : a.status === 'Deferred' ? tag(`Deferred · due ${d8(a.due)}`, 'amber') : st(a.status === 'Open' ? 'In Progress' : 'Completed', 1)}</td></tr>`;
    const signRows = approversFor(key).map(k => {
      const sg = (g.signs || []).find(x => x.who === k);
      return `<div class="sigrow">${who(k, sg ? `${esc(sg.meaning)} · ${dt(sg.at)}` : esc(prole(k)))}<div class="row">${sg ? st('Approved', 1) : g.status !== 'Open' ? '' : k === V.me ? btn('Sign', 'pen', 'sm dark', 'gate.sign', { stage: key }, signBlock(key) ? need(false, signBlock(key)) : null) : `${tag('Pending', 'amber')}${actAs(k)}`}</div></div>`;
    }).join('');
    const statusBanner = g.status === 'Approved' ? banner(`Gate approved ${dt(g.closedAt)} · ${esc(g.decision)}. ${s.name} is closed.`, 'ok', 'check')
      : g.status === 'Rejected' ? banner(`Gate rejected ${dt(g.closedAt)}. Fix the findings and reopen the review.`, 'red', 'x', btn('Reopen review', 'refresh', 'sm', 'gate.reopen', { stage: key }, 'gate.manage')) : '';
    return `${head(`${s.name} gate review ${st(g.status)}`, `<b>${g.id}</b> · ${PROJECT.code} · opened ${d8(g.at)} by ${esc(pname(g.openedBy))} · Stage-gate review`,
        btn('Minutes', 'doc', '', 'gate.minutes', { stage: key }) + go(`Open ${s.short}`, 'arrow', '', s.route))}
      ${tabs}${statusBanner}
      <div class="with-rail"><div class="stackv">
        ${card('Participants', `<table class="tbl compact"><tbody>${participants(key).map(k => `<tr><td style="width:280px">${who(k)}</td><td>${roleTag(k)}</td><td style="text-align:right">${attCell(k)}</td></tr>`).join('')}
          ${c.invitees.filter(x => !isP(x)).map(x => `<tr><td>${tag(esc(x), 'type')}</td><td>${tag('External invitee')}</td><td></td></tr>`).join('')}</tbody></table>`)}
        ${card('Readiness checks', checks(ready), '', 'Computed live from the records in this stage.')}
        ${card('Action items', `<table class="tbl compact"><tbody>${g.actions.map(aiRow).join('') || '<tr><td class="m">No action items</td></tr>'}</tbody></table>
          ${g.status === 'Open' ? `<div style="margin-top:12px">${btn('Add action item', 'plus', 'sm', 'gate.ainew', { stage: key }, 'gate.actions')}</div>` : ''}`)}
        ${risk.length ? card(`${ic('shield')} Risk checkpoint`, `
          ${kv([['In scope', `${risk.length} risk entries &nbsp;${ids(risk)}`], ['Risk management file', `${idc('DOC-0301')} rev C · Released · Risk module status ${tag('Current', 'ok')}`]])}
          <div style="margin-top:16px">${g.riskConfirmed
            ? `<div class="opt on"><span class="r box"></span><div>The risk management file has been reviewed and is current for the records in scope.<small>Confirmed by ${esc(pname(g.riskConfirmed.who))} · ${dt(g.riskConfirmed.at)}</small></div>${g.status === 'Open' && can('risk.confirm') ? btn('Undo', 'undo', 'sm ghost', 'gate.risk', { stage: key, v: '0' }) : ''}</div>`
            : `<button type="button" class="opt optbtn" ${can('risk.confirm') && g.status === 'Open' ? `data-act="gate.risk" data-stage="${key}" data-v="1"` : `data-deny="${esc(DC.deny('risk.confirm').why)}" data-deny-who="DW"`}><span class="r box"></span><div>I confirm the risk management file has been reviewed and is current for the records in scope.<small>Required before anyone can sign this gate</small></div></button>`}</div>`, '', '', 'card-risk') : ''}
      </div><div class="rail">
        ${card('Sign-off', `
          ${g.status === 'Open' ? `<form data-form="gate.decision" data-fid="${key}" novalidate>${radios('decision', [['Approved', 'Approved'], ['Approved with conditions', 'Approved with conditions', 'Carries deferred action items'], ['Rejected', 'Rejected', 'Stage stays open']], g.decision || '')}
            <div class="row" style="margin-top:10px">${g.decision ? `<span class="small muted">Recorded: ${esc(g.decision)}</span>` : '<span class="small muted">No decision yet</span>'}<span class="sp"></span>${manage ? sbtn('Record decision', 'check', 'sm') : ''}</div></form>` : kv([['Decision', esc(g.decision)]])}
          <ul class="checks" style="margin-top:12px">${gov.map(x => chk(...x)).join('')}</ul>
          <div class="hr"></div>
          <div class="small" style="font-weight:600;margin-bottom:4px">Approver signatures</div>${signRows}`)}
      </div></div>`;
  };
  view('gate', p => ({ main: gatePage(p[0]) }), p => STAGE[p[0]]?.nav || 'dashboard', 'Gate review');

  act('gate.open', d => {
    const key = d.stage;
    S.gates[key] = { id: `GR-${CODES[key] || 'GEN'}-${String(Object.keys(S.gates).length + 1).padStart(2, '0')}`, status: 'Open', openedBy: V.me, at: now(), att: {}, actions: [], riskConfirmed: null, decision: null, signs: [] };
    log('opened gate review', STAGE[key].name);
  });
  act('gate.att', d => { const g = S.gates[d.stage]; g.att[d.k] = d.v; log(`marked ${d.v.toLowerCase()} at ${STAGE[d.stage].short} gate`, pname(d.k)); });
  act('gate.ai', (d, el) => {
    const a = S.gates[d.stage].actions.find(x => x.id === d.id);
    if (el.value === 'Deferred') {
      prompt({ title: `Defer ${a.id}`, label: 'New due date (YYYY-MM-DD)', value: a.due || '', submit: 'Defer', icon: 'clock',
        onOk: t => { a.status = 'Deferred'; a.due = t.slice(0, 10); log('deferred action item', a.id, `Due ${a.due}`); DC.commit(); } });
      return;
    }
    a.status = el.value;
    log(`set action item to ${el.value}`, a.id);
  });
  act('gate.ainew', d => open('gate.ai', { stage: d.stage }));
  modalView('gate.ai', m => modal({
    form: 'gate.ai', title: 'Add action item', sub: `${STAGE[m.stage].name} gate review`,
    body: `<div class="fields">${fld('Action', inp('text', '', { err: E('gate.ai', 'text') }), { req: 1, full: 1, err: E('gate.ai', 'text') })}${fld('Owner', sel('owner', personOpts(), DC.firstDO()))}${fld('Due date', inp('due', '', { type: 'date' }))}</div>`,
    foot: foot('', sbtn('Add', 'plus'))
  }));
  form('gate.ai', v => {
    if (!v.text) return { text: 'Describe the action.' };
    const all = Object.values(S.gates).flatMap(g => g.actions);
    const id = DC.nextId('AI', all);
    S.gates[V.modal.stage].actions.push({ id, text: v.text, owner: v.owner, due: v.due, status: 'Open' });
    log('added action item', id, v.text);
    close();
  });
  act('gate.risk', d => {
    const g = S.gates[d.stage];
    g.riskConfirmed = d.v === '1' ? { who: V.me, at: now() } : null;
    log(d.v === '1' ? 'confirmed risk file at gate' : 'withdrew risk file confirmation at gate', STAGE[d.stage].name);
  });
  form('gate.decision', (v, d) => {
    const g = S.gates[d.fid];
    if (!v.decision) return {};
    if (g.decision !== v.decision) g.signs = [];
    g.decision = v.decision;
    log(`recorded gate decision: ${v.decision}`, STAGE[d.fid].name);
  });
  act('gate.sign', d => {
    const key = d.stage; const g = S.gates[key];
    openSign({
      title: `Sign ${STAGE[key].name} gate`, sub: `${g.id} · Decision: ${esc(g.decision)}`, meaning: g.decision === 'Rejected' ? 'Review' : 'Approval',
      note: approversFor(key).filter(k => !signed(g, k)).length === 1 ? (g.decision === 'Rejected' ? 'Last signature · records the rejection. The stage stays open.' : `Last signature · closes ${STAGE[key].name} and opens the next stage.`) : '',
      onSign: meaning => {
        g.signs.push({ who: V.me, meaning, at: now() });
        log(`signed gate (${meaning})`, STAGE[key].name);
        const pend = approversFor(key).filter(k => !signed(g, k));
        if (pend.length) return;
        g.closedAt = now();
        if (g.decision === 'Rejected') { g.status = 'Rejected'; log('rejected gate', STAGE[key].name); }
        else { g.status = 'Approved'; approveStage(key); }
      }
    });
  });
  act('gate.reopen', d => { const g = S.gates[d.stage]; Object.assign(g, { status: 'Open', decision: null, signs: [], riskConfirmed: null, closedAt: null }); log('reopened gate review', STAGE[d.stage].name); });
  act('gate.minutes', d => {
    const key = d.stage; const g = S.gates[key];
    if (!g) return 'skip';
    const lines = [`${STAGE[key].name} gate review ${g.id}`, `${PROJECT.code} · ${PROJECT.name}`, `Status: ${g.status} · Decision: ${g.decision || '—'}`, '', 'Participants:', ...participants(key).map(k => `- ${pname(k)} (${prole(k)}): ${g.att[k] || 'Invited'}`), '', 'Readiness:', ...readiness(key).map(c => `- [${c[0] === 'ok' ? 'x' : ' '}] ${c[1]}${c[2] ? ` — ${c[2]}` : ''}`), '', 'Action items:', ...g.actions.map(a => `- ${a.id} ${a.text} · ${pname(a.owner)} · ${a.status}${a.due ? ` · due ${a.due}` : ''}`), '', 'Signatures:', ...g.signs.map(s => `- ${pname(s.who)} · ${s.meaning} · ${s.at}`)];
    DC.download(`${g.id}-minutes.txt`, lines.join('\n'));
    log('exported minutes', g.id);
  });

  alias('risk-signoff', 'gate/verification');
})();
