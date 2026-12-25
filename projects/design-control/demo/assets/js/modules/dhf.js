/* ==========================================================
   Design History File (common module)
   Immutable compiled versions, live contents of the next
   version, compile, export, and DHF completion.
   ========================================================== */
(() => {
  'use strict';
  const {
    S, V, PROJECT, STAGES, ic, esc, pname, now, d8, dt, log, need,
    stageOk, idc, st, tag, head, card, btn, av, banner, checks,
    fld, txa, sbtn, view, act, form, modalView, open, close, modal, foot, toast
  } = DC;

  const counts = () => ({
    inputs: S.inputs.filter(r => r.status === 'Approved').length,
    outputs: S.outputs.filter(r => r.status === 'Approved').length,
    ver: S.ver.filter(r => r.status === 'Approved').length,
    runs: S.ver.reduce((a, p) => a + p.runs.length, 0) + S.val.reduce((a, p) => a + p.runs.length, 0),
    val: S.val.filter(r => r.status === 'Approved').length,
    hazards: S.hazards.length,
    signatures: [...S.inputs, ...S.outputs, ...S.ver, ...S.val, ...S.changes].reduce((a, r) => a + (r.signs || []).length, 0) + (S.plan.signs || []).length + Object.values(S.gates).reduce((a, g) => a + g.signs.length, 0) + (S.transfer.signs || []).length
  });
  const gated = () => STAGES.filter(s => s.key !== 'pms');

  const page = () => {
    const d = S.dhf;
    const c = counts();
    const next = `v${d.versions.length + 1}`;
    const allDone = gated().every(s => stageOk(s.key));
    return `${head(`Design History File ${d.complete ? st('Completed') : ''}`, `<b>${PROJECT.code}</b> · Current issued version ${d.versions.filter(v => v.status === 'Issued').map(v => v.v).join('') || '—'} · ${next} draft`,
        btn('Export current DHF (JSON)', 'dl', '', 'dhf.export') + btn('Compile DHF', 'refresh', 'dark', 'dhf.compile', {}, d.complete ? need(false, 'The DHF is marked complete.') : 'dhf'))}
      ${d.complete ? banner(`DHF marked complete by ${esc(pname(d.complete.by))} · ${dt(d.complete.at)}.`, 'ok', 'check') : ''}
      ${card('Revision index', `<table class="tbl"><thead><tr><th>Version</th><th>Date</th><th>Change summary</th><th>Compiled by</th><th>Status</th><th></th></tr></thead><tbody>
        <tr><td><span class="id">${next}</span></td><td class="m">—</td><td>Draft · everything approved since the last compile</td><td class="m">—</td><td>${st('In Progress', 1)}</td><td></td></tr>
        ${d.versions.slice().reverse().map(v => `<tr><td><span class="id">${v.v}</span></td><td class="m">${d8(v.at)}</td><td>${esc(v.summary)}</td><td>${av(v.by, 24)}</td><td>${st(v.status, 1)}</td><td>${btn('', 'dl', 'sm ghost', 'dhf.dl', { v: v.v })}</td></tr>`).join('')}
        </tbody></table>`, '', 'Each version is an immutable snapshot. Later document supersessions never change an issued version.')}
      <div class="grid2" style="margin-top:14px">
        ${card(`Contents of ${next}`, `<table class="tbl compact"><tbody>${[
          ['Design and development plan', `1 record · v${S.plan.version} · ${S.plan.status}`],
          ['Design inputs', `${c.inputs} approved of ${S.inputs.length}`],
          ['Design outputs', `${c.outputs} approved of ${S.outputs.length}`],
          ['Verification', `${c.ver} protocols · ${S.ver.reduce((a, p) => a + p.runs.length, 0)} runs`],
          ['Validation', `${c.val} protocols · ${S.val.reduce((a, p) => a + p.runs.length, 0)} runs`],
          ['Traceability matrix snapshot', d.snapshots.length ? `${d.snapshots.length} stored · latest ${d8(d.snapshots[d.snapshots.length - 1].at)}` : 'Generated at compile'],
          ['Risk management file reference', DC.rmf() ? esc(DC.rmf()) : 'Not linked yet'],
          ['Design changes', `${S.changes.filter(x => x.status === 'Completed').length} implemented`],
          ['Signature manifest', `${c.signatures} signatures`]
        ].map(([a, b]) => `<tr><td>${a}</td><td class="m" style="text-align:right">${b}</td></tr>`).join('')}</tbody></table>`)}
        ${card('Completion', `<p class="prose" style="margin-bottom:12px">The DHF can be marked complete once all stages are complete. Compiling takes a single action and pulls in approved records only.</p>
          ${checks(gated().map(s => [stageOk(s.key) ? 'ok' : 'bad', s.name, S.waivers[s.key] ? 'Waived' : S.stages[s.key].status]))}
          <div style="margin-top:14px">${btn('Mark DHF complete', 'check', 'dark', 'dhf.complete', {}, d.complete ? need(false, 'Already complete.') : !allDone ? need(false, 'Every stage must be approved first.') : 'dhf')}</div>`)}
      </div>`;
  };
  view('dhf', () => ({ main: page() }), 'dhf', 'Design History File');

  act('dhf.compile', () => open('dhf.compile'));
  modalView('dhf.compile', () => modal({
    form: 'dhf.compile', title: `Compile DHF v${S.dhf.versions.length + 1}`, sub: 'Pulls in approved records only. The previous version becomes superseded.',
    body: `${fld('Change summary', txa('summary', '', { rows: 3, ph: 'e.g. V&V evidence, transfer package' }), { req: 1 })}`,
    foot: foot('Immutable once compiled', sbtn('Compile', 'refresh', 'dark', 'dhf'))
  }));
  form('dhf.compile', v => {
    if (!v.summary) return { summary: 'Summarise what changed.' };
    const d = S.dhf;
    d.versions.forEach(x => { if (x.status === 'Issued') x.status = 'Superseded'; });
    const ver = `v${d.versions.length + 1}`;
    d.versions.push({ v: ver, at: now(), by: V.me, summary: v.summary, status: 'Issued', counts: counts(), trace: d.snapshots.length ? d.snapshots[d.snapshots.length - 1] : DC.chains().map(c => ({ need: c.need, ins: c.ins, outs: c.outs, ver: c.ver, val: c.val, status: c.status })) });
    log('compiled DHF', ver, v.summary);
    close();
    toast(`DHF ${ver} issued`, { kind: 'ok' });
  });
  act('dhf.dl', d => { const v = S.dhf.versions.find(x => x.v === d.v); DC.download(`DHF-${PROJECT.code}-${v.v}.json`, JSON.stringify(v, null, 2), 'application/json'); log('exported', `DHF ${v.v}`); });
  act('dhf.export', () => {
    const snap = { project: DC.PROJECT, exportedAt: now(), exportedBy: pname(V.me), stages: S.stages, plan: S.plan, inputs: S.inputs, outputs: S.outputs, verification: S.ver, validation: S.val, hazards: S.hazards, needs: S.needs, changes: S.changes, transfer: S.transfer, audit: S.audit };
    DC.download(`DHF-${PROJECT.code}-current.json`, JSON.stringify(snap, null, 2), 'application/json');
    log('exported', 'Current DHF');
  });
  act('dhf.complete', () => DC.openSign({
    title: 'Mark the DHF complete', sub: `${PROJECT.code} · all stages approved`, meaning: 'Approval',
    note: 'Marks the DHF complete. Later changes go through change control.',
    onSign: meaning => { S.dhf.complete = { by: V.me, at: now(), meaning }; log('marked DHF complete', PROJECT.code); toast('DHF marked complete', { kind: 'ok' }); }
  }));
})();
