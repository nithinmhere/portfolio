/* ==========================================================
   Traceability matrix (common module)
   Generated live from record links: user need → input → risk
   → output → verification → validation. Gap mode, hover
   highlighting, print, CSV / JSON export, DHF snapshot.
   ========================================================== */
(() => {
  'use strict';
  const {
    S, V, PROJECT, ic, esc, pname, prole, now, dt, log,
    chains, allGaps, outcomeOf, outcomeDot, idc, st, tag, banner, head, btn, seg, searchBox,
    fld, radios, checkbox, sbtn, view, act, form, modalView, alias, open, close, modal, foot,
    toast, badge, filt
  } = DC;

  const F = () => filt('trace', { q: '', gaps: false });
  badge('trace', () => allGaps().length);

  const cell = arr => (arr.length ? `<div class="stack">${arr.map(x => `<span class="row" style="gap:4px">${idc(x)}${outcomeDot(['VER', 'VAL'].includes(x.split('-')[0]) ? outcomeOf(x) : null)}</span>`).join('')}</div>` : '<span class="id miss">missing</span>');
  const matrix = (rows, gapMode) => `<table class="mx"><thead><tr>
      <th>User need<small>Tier 1</small></th><th>Design input<small>Tier 2</small></th><th>Risk entry<small>Tier 3</small></th><th>Design output<small>Tier 4</small></th><th>Verification<small>Tier 5</small></th><th>Validation<small>Tier 6</small></th><th>Status</th></tr></thead><tbody>
    ${rows.map(c => {
      const gap = c.gaps.length;
      const allNoOut = c.ins.every(i => DC.rec(i).noOutput);
      return `<tr class="${gap ? 'gap' : ''}">
      <td>${c.need ? `${idc(c.need)}<div class="small muted" style="margin-top:4px">${esc(DC.rec(c.need).stmt)}</div>` : '<span class="small muted">Standards-derived</span>'}</td><td>${cell(c.ins)}</td><td>${c.haz.length ? cell(c.haz) : '<span class="muted">—</span>'}</td>
      <td>${c.outs.length ? cell(c.outs) : allNoOut ? '<span class="small muted">Justified · none</span>' : cell([])}</td><td>${c.ver.length ? cell(c.ver) : allNoOut ? '<span class="small muted">n/a</span>' : cell([])}</td><td>${c.need ? cell(c.val) : '<span class="small muted">n/a</span>'}</td>
      <td>${st(c.status, 1)}${gap && gapMode ? `<div class="blocks">${ic('risk')}Blocks a gate</div><div style="margin-top:8px"><a class="btn sm" href="#${c.gaps[0].go}">${ic('arrow')}Fix</a></div>` : ''}</td></tr>
      ${gap && gapMode ? `<tr class="gapnote"><td colspan="7">${c.gaps.map(g => `<a href="#${g.go}">${esc(g.t)}</a>`).join(' · ')}</td></tr>` : ''}`;
    }).join('')}
    </tbody></table>`;

  const lightUp = (root, id) => {
    root.querySelectorAll('.mx .lit').forEach(e => e.classList.remove('lit'));
    root.querySelectorAll('.mx tbody tr').forEach(r => r.classList.remove('lit', 'fade'));
    if (!id) return;
    root.querySelectorAll(`.mx .id[data-id="${CSS.escape(id)}"]`).forEach(e => { e.classList.add('lit'); e.closest('tr').classList.add('lit'); });
    root.querySelectorAll('.mx tbody tr:not(.lit):not(.gapnote)').forEach(r => r.classList.add('fade'));
  };

  const page = () => {
    const f = F();
    const all = chains();
    const q = f.q.toLowerCase();
    const match = c => !q || [c.need, ...c.ins, ...c.haz, ...c.outs, ...c.ver, ...c.val].some(x => x && (x.toLowerCase().includes(q) || (DC.titleOf(DC.rec(x)) || '').toLowerCase().includes(q)));
    const rows = all.filter(c => (!f.gaps || c.gaps.length) && match(c));
    const gaps = allGaps();
    const gapChains = all.filter(c => c.gaps.length).length;
    return `${head('Traceability Matrix', `<b>${PROJECT.code}</b> · Generated from record links · updated ${dt(now())}`, btn('Print', 'print', '', 'trace.print') + btn('Export', 'dl', 'dark', 'trace.export'))}
      ${f.gaps && gaps.length ? banner(`<b>${gapChains} chain${gapChains === 1 ? '' : 's'}</b> ${gapChains === 1 ? 'has' : 'have'} gaps, with ${gaps.length} open item${gaps.length === 1 ? '' : 's'} in total. Each one blocks a gate.`, 'red', 'risk') : ''}
      ${f.gaps && !gaps.length ? banner('No gaps. Every chain is complete or in progress without missing links.', 'ok', 'check') : ''}
      <div class="toolbar">${searchBox('trq', f.q, 'Search any ID or text…', 'trace.q')}${seg([['All chains', all.length, 'all'], ['Gaps only', gapChains, 'gaps']], f.gaps ? 'gaps' : 'all', 'trace.seg')}</div>
      ${rows.length ? matrix(rows, f.gaps) : DC.empty('No chains match.')}
      <div class="small muted" style="margin-top:12px;display:flex;gap:8px;align-items:center">${ic('info')}Hover any ID to highlight every chain it appears in. Click an ID to open the record. The matrix can't be edited by hand.</div>`;
  };
  view('trace', () => ({
    main: page(),
    after: root => {
      const mx = root.querySelector('.mx');
      if (!mx) return;
      mx.addEventListener('mouseover', e => { const t = e.target.closest('.id[data-id]'); if (t) lightUp(root, t.dataset.id); });
      mx.addEventListener('mouseleave', () => lightUp(root, null));
    }
  }), 'trace', 'Traceability matrix');
  act('trace.q', (d, el) => { F().q = el.value; return 'skip'; });
  act('trace.seg', d => { F().gaps = d.v === 'gaps'; });
  act('trace.print', () => { setTimeout(() => window.print(), 50); log('printed', 'Traceability matrix'); });

  const rowsFlat = () => chains().map(c => [c.need || 'STD', c.ins.join(' '), c.haz.join(' '), c.outs.join(' '), c.ver.map(x => `${x}(${outcomeOf(x)})`).join(' '), c.val.map(x => `${x}(${outcomeOf(x)})`).join(' ') || (c.need ? 'MISSING' : 'n/a'), c.status, c.gaps.map(g => g.t).join('; ')]);
  act('trace.export', () => open('trace.export'));
  modalView('trace.export', () => {
    const rows = rowsFlat();
    return modal({
      form: 'trace.export', wide: 1, title: 'Print and export',
      body: `<div style="display:grid;grid-template-columns:1.5fr 1fr;gap:22px">
        <div class="paperwrap"><div class="paper">
          <div class="ph1"><div><h4>Traceability matrix</h4><div class="muted">${PROJECT.code} · ${esc(PROJECT.name)}</div></div><div style="text-align:right" class="muted">Snapshot for DHF v${S.dhf.versions.length + 1}<br>${dt(now())}</div></div>
          <table><thead><tr><th>Need</th><th>Input</th><th>Risk</th><th>Output</th><th>Verification</th><th>Validation</th><th>Status</th></tr></thead><tbody>
            ${rows.map(r => `<tr>${r.slice(0, 7).map(x => `<td>${esc(x || '—')}</td>`).join('')}</tr>`).join('')}</tbody></table>
          <div class="pf"><span>Generated from record links. Not manually maintained.</span><span>Exported by ${esc(pname(V.me))}</span></div>
        </div></div>
        <div class="stackv">
          ${fld('Format', radios('format', [['pdf', 'PDF (print)'], ['csv', 'CSV'], ['json', 'JSON']], 'csv', 'row3'))}
          ${fld('Include', `<div class="opts">${checkbox('gapnotes', 'Gap notes', '', true)}${checkbox('sigs', 'Signature manifest', '', true)}</div>`)}
          ${checkbox('snapshot', 'Store snapshot with the DHF', 'Saved with the next DHF compile', true)}
        </div></div>`,
      foot: `<span class="sp"></span>${btn('Cancel', '', 'ghost', 'close')}${sbtn('Export', 'dl')}`
    });
  });
  form('trace.export', v => {
    const rows = rowsFlat();
    const header = ['Need', 'Inputs', 'Risks', 'Outputs', 'Verification', 'Validation', 'Status', ...(v.gapnotes ? ['Gaps'] : [])];
    const body = rows.map(r => (v.gapnotes ? r : r.slice(0, 7)));
    if (v.snapshot) { S.dhf.snapshots.push({ at: now(), by: V.me, rows: body, header }); log('stored traceability snapshot for the DHF', PROJECT.code); }
    close();
    if (v.format === 'pdf') { setTimeout(() => window.print(), 80); }
    else if (v.format === 'json') DC.download(`traceability-${PROJECT.code}.json`, JSON.stringify({ project: PROJECT.code, at: now(), by: pname(V.me), header, rows: body }, null, 2), 'application/json');
    else {
      let text = DC.csv([header, ...body]);
      if (v.sigs) text += `\n\nExported by,${pname(V.me)} (${prole(V.me)}),${now()}`;
      DC.download(`traceability-${PROJECT.code}.csv`, text, 'text/csv');
    }
    log(`exported traceability (${v.format})`, PROJECT.code);
    toast('Traceability exported', { sub: v.snapshot ? 'Snapshot stored for the next DHF compile' : '' });
  });

  alias('traceability-matrix', 'trace', () => { F().gaps = false; });
  alias('traceability-gaps', 'trace', () => { F().gaps = true; });
  alias('traceability-export', 'trace', () => open('trace.export'));
})();
