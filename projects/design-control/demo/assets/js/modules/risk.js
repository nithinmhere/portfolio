/* ==========================================================
   Risk log (common module)
   Project risk entries captured on inputs and outputs, their
   mitigating outputs and coverage, add / edit, sync, export.
   No severity, probability or RPN here: that lives in the
   risk module.
   ========================================================== */
(() => {
  'use strict';
  const {
    S, V, PROJECT, ic, esc, pname, now, dt, ago, log, can,
    rec, nextId, hazCov, hazStage, activeInputs, activeOutputs,
    idc, ids, tag, banner, head, card, btn, empty, searchBox,
    E, fld, inp, sel, picks, sbtn, view, act, form, modalView, alias, open, close, modal, foot,
    toast, taskSource, filt
  } = DC;

  const F = () => filt('risk', { q: '' });
  const cov = c => (c === 'Mitigated' ? tag('Mitigated', 'ok', 'check') : c === 'Partial' ? tag('Partial', 'amber') : tag('No mitigation yet', 'red'));
  taskSource(k => (k === 'DW' ? S.hazards.filter(h => hazCov(h) === 'None').map(h => ({ text: `Find a mitigation for ${h.id}`, sub: h.hazard, go: `risk/${h.id}` })) : []));

  const page = hl => {
    const f = F();
    const q = f.q.toLowerCase();
    const list = S.hazards.filter(h => !q || [h.id, h.hazard, h.situation, h.origin, h.mitigations.join(' ')].join(' ').toLowerCase().includes(q));
    const n = c => S.hazards.filter(h => hazCov(h) === c).length;
    const grp = s => {
      const rows = list.filter(h => hazStage(h) === s);
      return rows.length ? `<tr class="group"><td colspan="6">${s}</td></tr>${rows.map(h => `<tr class="click ${hl === h.id ? 'sel' : ''}" id="row-${h.id}" data-act="haz.edit" data-id="${h.id}"><td>${idc(h.id)}</td><td class="cell2"><b>${esc(h.hazard)}</b><small>Added by ${esc(pname(h.by))} · ${ago(h.at)}</small></td><td class="m">${esc(h.situation)}</td><td>${idc(h.origin)}</td><td>${ids(h.mitigations)}</td><td>${cov(hazCov(h))}</td></tr>`).join('')}` : '';
    };
    return `${head('Risk log', `<b>${PROJECT.code}</b> · ${S.hazards.length} entries · Source data for the risk module`,
        btn('Export CSV', 'dl', '', 'haz.export') + btn('Sync now', 'refresh', '', 'haz.sync') + btn('Add risk entry', 'plus', 'dark', 'haz.new', {}, 'risk.edit'))}
      ${banner(`${S.riskSync ? `Synced to the risk module ${ago(S.riskSync)}` : 'Not synced to the risk module yet'} · ${S.hazards.length} entries. The log isn't a DHF chapter; the DHF references the risk management file.`, 'info', 'refresh')}
      <div class="grid4" style="margin-bottom:14px">
        <div class="stat"><div class="k">Entries</div><div class="v">${S.hazards.length}</div></div>
        <div class="stat"><div class="k">Mitigated</div><div class="v" style="color:var(--ok)">${n('Mitigated')}</div></div>
        <div class="stat"><div class="k">Partial</div><div class="v" style="color:var(--amber)">${n('Partial')}</div></div>
        <div class="stat ${n('None') ? 'alert' : ''}"><div class="k">No mitigation yet</div><div class="v" style="color:var(--red)">${n('None')}</div></div>
      </div>
      <div class="toolbar">${searchBox('hazq', f.q, 'Search hazards, situations or IDs…', 'haz.q')}</div>
      <table class="tbl"><thead><tr><th>ID</th><th>Hazard</th><th>Hazardous situation</th><th>Origin</th><th>Mitigated by</th><th>Coverage</th></tr></thead><tbody>${grp('Design Inputs')}${grp('Design Outputs')}</tbody></table>
      ${list.length ? '' : empty(S.hazards.length ? 'No risk entries match.' : 'No risk entries yet.')}
      <div class="small muted" style="margin-top:12px;display:flex;gap:8px;align-items:center">${ic('info')}No severity, probability or RPN fields in this module. Partial means a mitigating output is not yet approved.</div>`;
  };
  view('risk', p => ({ main: page(p[0]), after: root => { if (p[0]) root.querySelector(`#row-${p[0]}`)?.scrollIntoView({ block: 'center' }); } }), 'risk', 'Risk log');
  act('haz.q', (d, el) => { F().q = el.value; return 'skip'; });
  act('haz.sync', () => { S.riskSync = now(); log('synced risk log to the risk module', `${S.hazards.length} entries`); toast('Risk log synced', { sub: `${S.hazards.length} entries sent to the risk module`, kind: 'ok' }); });
  act('haz.export', () => DC.download(`risk-log-${PROJECT.code}.csv`, DC.csv([['ID', 'Hazard', 'Hazardous situation', 'Origin', 'Mitigated by', 'Coverage'], ...S.hazards.map(h => [h.id, h.hazard, h.situation, h.origin, h.mitigations.join(' '), hazCov(h)])]), 'text/csv'));

  const originOpts = () => [...activeInputs().map(r => [r.id, `${r.id} · ${r.stmt}`]), ...activeOutputs().map(o => [o.id, `${o.id} · ${o.title}`])];
  const outItems = () => activeOutputs().map(o => [o.id, `${idc(o.id)} ${esc(o.title)} <span class="muted small">· ${esc(o.status)}</span>`]);
  act('haz.new', () => open('haz', { id: null }));
  act('haz.edit', d => open('haz', { id: d.id }));
  modalView('haz', m => {
    const h = m.id ? rec(m.id) : { hazard: '', situation: '', origin: '', mitigations: [] };
    const ro = !can('risk.edit');
    return modal({
      form: 'haz', title: m.id ? `${m.id} · ${esc(h.hazard)}` : 'Add risk entry', sub: m.id ? `Origin ${h.origin} · ${hazStage(h)} · added by ${esc(pname(h.by))} ${dt(h.at)}` : 'Qualitative capture on a design input or output',
      body: `<div class="fields">
        ${fld('Hazard', inp('hazard', h.hazard, { err: E('haz', 'hazard') }), { req: 1, full: 1, err: E('haz', 'hazard') })}
        ${fld('Hazardous situation', inp('situation', h.situation, { err: E('haz', 'situation') }), { req: 1, full: 1, err: E('haz', 'situation') })}
        ${fld('Originating record', sel('origin', originOpts(), h.origin), { full: 1 })}
        ${fld('Mitigated by (design outputs)', picks('mitigations', outItems(), h.mitigations, { h: 220 }), { full: 1, hint: 'Coverage is Mitigated when every mitigating output is approved.' })}
      </div>${ro ? `<div class="banner lock" style="margin:14px 0 0">${ic('lock')}<span>Read-only. ${esc(DC.deny('risk.edit').why)}</span>${DC.actAs('DW')}</div>` : ''}`,
      foot: foot('', sbtn(m.id ? 'Save risk entry' : 'Add risk entry', 'check', 'dark', 'risk.edit'))
    });
  });
  form('haz', v => {
    const e = {};
    if (!v.hazard) e.hazard = 'Describe the hazard.';
    if (!v.situation) e.situation = 'Describe the hazardous situation.';
    if (Object.keys(e).length) return e;
    const id = V.modal.id;
    if (id) {
      Object.assign(rec(id), { hazard: v.hazard, situation: v.situation, origin: v.origin, mitigations: v.mitigations });
      log('edited risk entry', id, `Mitigated by ${v.mitigations.join(', ') || 'nothing'}`);
      toast(`${id} saved`, { sub: `Coverage: ${hazCov(rec(id))}` });
    } else {
      const nid = nextId('HAZ', S.hazards);
      S.hazards.push({ id: nid, hazard: v.hazard, situation: v.situation, origin: v.origin, mitigations: v.mitigations, by: V.me, at: now() });
      const o = rec(v.origin);
      if (o && o.risks && !o.risks.includes(nid)) o.risks.push(nid);
      log('added risk entry', nid, v.hazard);
      toast(`${nid} added`, { kind: 'ok' });
    }
    close();
  });

  alias('risk-log', 'risk');
})();
