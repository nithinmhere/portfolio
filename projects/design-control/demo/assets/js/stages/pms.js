/* ==========================================================
   Stage 7 — Commercialization and Post-Market Monitoring
   No gate. Monitoring scope, trend refresh (simulated data
   pull), trigger criteria, design flags with notifications,
   start a design change from a flag, and the signed periodic
   risk and PMS review.
   ========================================================== */
(() => {
  'use strict';
  const {
    S, V, PROJECT, ic, esc, pname, prole, now, d8, dt, log, can, need, gateOf, andJoin,
    stageDef, nextId, st, idc, tag, banner, head, card, kv, checks, chk, fileRow, btn, actAs, empty,
    E, fld, inp, sel, radios, sbtn, view, act, form, modalView, alias, open, close, modal, foot,
    openSign, toast, taskSource, badge
  } = DC;

  const M = () => S.pms;
  const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const active = () => S.stages.pms.status !== 'Planned';
  /* Latest monthly value, or null before the first refresh */
  const cur = key => { const s = M().series[key]; return s.length ? s[s.length - 1] : null; };
  const review = () => M().reviews[M().reviews.length - 1] || null;
  const openFlag = () => M().flags.find(f => f.status === 'Open');
  const fmt = (key, v) => (v == null ? '—' : key === 'capa' || key === 'mdr' ? String(v) : v.toFixed(2));

  stageDef('pms', {
    ownSignoff: 'pms',
    checks: () => [['ok', 'No gate review', 'Monitoring blocks nothing']],
    progress: () => ({ done: active() ? 1 : 0, total: 1, label: active() ? `Monitoring since ${d8(M().since || S.stages.transfer.at)}` : 'After Transfer · no gate' })
  });
  badge('pms', () => (openFlag() ? 1 : 0));
  taskSource(k => {
    const t = [];
    if (openFlag() && ['PN', 'TB', 'DW'].includes(k)) t.push({ text: 'Design flag: re-evaluation required', sub: `${openFlag().name} above trigger`, go: 'pms' });
    M().reviews.filter(r => r.status === 'Under Review' && ['LO', 'SO', 'DW'].includes(k)).forEach(r => t.push({ text: `Sign periodic review ${r.id}`, sub: `Due ${d8(r.due)}`, go: 'pmr' }));
    return t;
  });

  /* ---------- Charts ---------- */
  const bars = (vals, max, thr) => {
    const top = Math.max(max, ...vals) * 1.05 || 1;
    return `<div class="thr"><div class="bars">${vals.map(v => `<i class="${thr != null && v > thr ? 'hi' : ''}" style="height:${Math.max(2, v / top * 100)}%" title="${v}"></i>`).join('')}</div>${thr != null ? `<div class="line" style="bottom:${thr / top * 86}px"><span>Trigger ${thr}</span></div>` : ''}</div>
      <div class="chart-x">${M().months.slice(-vals.length).map(m => `<span>${m}</span>`).join('')}</div>`;
  };
  const src = s => `<div class="small muted" style="margin-top:12px;display:flex;gap:6px;align-items:center">${ic('data')}${s} · ${M().lastRefresh ? `refreshed ${dt(M().lastRefresh)}` : 'not refreshed yet'}</div>`;

  const pmsHead = () => head(`Commercialization and Post-Market Monitoring ${st(active() ? 'In Progress' : 'Planned', 1)}`, `<b>${PROJECT.code}</b> · ${active() ? `Monitoring since ${d8(M().since || S.stages.transfer.at)}` : 'Starts after Design Transfer'} · No gate review`,
    btn('Settings', 'gear', '', 'pms.settings', {}, 'pms.edit') + btn('Refresh now', 'refresh', 'dark', 'pms.refresh', {}, active() ? 'pms.edit' : need(false, 'Monitoring starts when Design Transfer is signed.')));

  const pmsPage = () => {
    const m = M();
    const f = openFlag();
    const tr = m.triggers;
    const occ = tr.find(t => t.key === 'occl');
    const noData = '<p class="small muted">No monitoring data yet.</p>';
    const flagBanner = f ? banner(`<b>Design flag · re-evaluation required.</b> ${esc(f.name)} reached ${fmt(f.key, f.value)} ${esc(f.unit)}, above the ${f.thr} trigger. Notified ${esc(andJoin(f.notified.map(pname)))}.`, 'flag', 'flag',
      `<span class="row" style="margin-left:auto">${f.change ? `<a class="btn accent" href="#change/${f.change}">${ic('chg')}Open ${f.change}</a>` : btn('Start design change', 'chg', 'accent', 'pms.change', { id: f.id }, 'change.raise')}${btn('Close flag', 'check', 'ghost', 'pms.close', { id: f.id }, 'pms.edit')}</span>`) : '';
    return `${flagBanner}${pmsHead()}
      ${!active() ? banner('Monitoring is not active yet. It starts automatically when a Full transfer, or the Partial that covers the last output, is approved and its package frozen.', 'info', 'info') : ''}
      <div class="row" style="margin-bottom:16px">${tag(m.parts ? `Part numbers ${esc(m.parts)}` : 'Part numbers not set', 'type')}${tag(`${esc(m.cadence)}`, 'type', 'clock')}${tag(m.lastRefresh ? `Last refresh ${d8(m.lastRefresh)}` : 'Not refreshed yet', 'type', 'refresh')}</div>
      <div class="grid3">
        ${card('Complaint trend', `<div class="bignum">${fmt('occl', cur('occl'))} <span>occlusion alarm / 1,000 units / month</span></div>${m.series.occl.length ? bars(m.series.occl.slice(-6), occ.thr, occ.thr) : noData}${src('Complaints · MOD-08')}`, '', '', cur('occl') > occ.thr ? 'stat alert' : '')}
        ${card('CAPA trend', `<div class="bignum">${fmt('capa', cur('capa'))} <span>design-related CAPAs this month</span></div>${m.series.capa.length ? bars(m.series.capa.slice(-6), 3, null) : noData}${src('CAPA module')}`)}
        ${card('Reports', `<div class="stackv">${m.reviews.map(r => `<a href="#pmr" class="file"><span class="ic">${ic('clock')}</span><div><b>Periodic review</b><small>${r.id} · ${r.status} · due ${d8(r.due)}</small></div>${ic('chev', 'end')}</a>`).join('') || `<p class="small muted">No reports or periodic reviews yet.</p>${active() ? '<a class="link small" href="#pmr">Periodic review →</a>' : ''}`}</div>${src('Risk documentation · MOD-11')}`)}
      </div>
      ${card('Trigger criteria', `<table class="tbl compact"><thead><tr><th>Indicator</th><th>Trigger</th><th>Current</th><th>Status</th></tr></thead><tbody>
        ${tr.map(t => { const c = cur(t.key); const over = c > t.thr; return `<tr class="${over ? 'sel' : ''}"><td>${esc(t.name)}</td><td class="m">&gt; ${t.thr} ${esc(t.unit)}</td><td style="${over ? 'color:var(--red);font-weight:600' : ''}">${fmt(t.key, c)}</td><td>${c == null ? tag('No data') : over ? tag('Exceeded', 'red', 'risk') : tag('Within', 'ok')}</td></tr>`; }).join('')}
        </tbody></table>`, btn('Edit criteria', 'pen', 'sm ghost', 'pms.settings', {}, 'pms.edit'), 'When a trigger is exceeded, the project gets a design flag and the team is notified.')}
      ${m.flags.length ? card('Design flag history', `<table class="tbl compact"><tbody>${m.flags.slice().reverse().map(x => `<tr><td>${x.id}</td><td>${esc(x.name)} · ${fmt(x.key, x.value)}</td><td class="m">${dt(x.at)}</td><td>${x.change ? idc(x.change) : ''}</td><td>${x.status === 'Open' ? tag('Open', 'red') : tag('Closed', 'ok')}</td></tr>`).join('')}</tbody></table>`) : ''}`;
  };
  view('pms', () => ({ main: pmsPage() }), 'pms', 'Post-market monitoring');

  act('pms.refresh', () => {
    const m = M();
    const last = m.months[m.months.length - 1];
    m.months.push(last ? MON[(MON.indexOf(last) + 1) % 12] : MON[new Date().getUTCMonth()]);
    Object.keys(m.series).forEach(k => {
      const prev = cur(k) ?? 0;
      const v = Math.max(0, +(prev + (Math.random() - 0.4) * (k === 'occl' || k === 'flow' ? 0.06 : 1)).toFixed(k === 'occl' || k === 'flow' ? 2 : 0));
      m.series[k].push(v);
    });
    m.lastRefresh = now();
    log('refreshed post-market data', PROJECT.code, `Month ${m.months[m.months.length - 1]}`);
    const over = m.triggers.filter(t => cur(t.key) > t.thr);
    const fresh = over.filter(t => !m.flags.some(f => f.status === 'Open' && f.key === t.key));
    if (fresh.length) {
      fresh.forEach(t => {
        const f = { id: `PMF-${String(m.flags.length + 1).padStart(3, '0')}`, key: t.key, name: t.name, unit: t.unit, value: cur(t.key), thr: t.thr, at: now(), status: 'Open', notified: ['PN', 'TB', 'DW'] };
        m.flags.push(f);
        log('raised design flag', f.id, `${t.name} ${fmt(t.key, f.value)} > ${t.thr}`);
      });
      toast(`Design flag sent to ${andJoin(['PN', 'TB', 'DW'].map(pname))}`, { sub: `${fresh.map(t => t.name).join(', ')} above trigger · in-app and email`, who: 'PN' });
    } else toast(`Data refreshed · ${m.months[m.months.length - 1]}`, { sub: over.length ? 'Open flags still exceeded' : 'All indicators within limits', kind: 'ok' });
  });
  act('pms.change', d => {
    const f = M().flags.find(x => x.id === d.id);
    DC.openChange({ title: `Address ${f.name.toLowerCase()} trend`, reason: 'Trend signal', desc: `${f.name} reached ${fmt(f.key, f.value)} ${f.unit}, above the ${f.thr} trigger (${f.id}).`, records: [], pmsFlag: f.id });
  });
  act('pms.close', d => {
    const f = M().flags.find(x => x.id === d.id);
    DC.prompt({ title: `Close design flag ${f.id}`, label: 'Outcome of the re-evaluation', ph: 'e.g. Addressed by DCH-007', submit: 'Close flag',
      onOk: t => { f.status = 'Closed'; f.closedBy = V.me; f.closedAt = now(); f.note = t; log('closed design flag', f.id, t); } });
  });

  act('pms.settings', () => open('pms.settings'));
  modalView('pms.settings', () => {
    const m = M();
    return modal({
      form: 'pms.settings', title: 'Monitoring settings and trigger criteria', sub: 'Cadence as set in the PMS plan',
      body: `<div class="fields">${fld('Part numbers', inp('parts', m.parts))}${fld('Cadence', sel('cadence', ['Every month', 'Every 3 months', 'Every 6 months'], m.cadence))}
        ${m.triggers.map(t => fld(`${esc(t.name)} · trigger`, inp(`thr_${t.key}`, t.thr, { type: 'number', attrs: 'step="0.01" min="0"' }), { hint: `Above this ${esc(t.unit)} raises a design flag` })).join('')}</div>`,
      foot: foot('Saved to the audit log', sbtn('Save settings', 'check'))
    });
  });
  form('pms.settings', v => {
    const m = M();
    m.parts = v.parts; m.cadence = v.cadence;
    m.triggers.forEach(t => { const n = parseFloat(v[`thr_${t.key}`]); if (!isNaN(n)) t.thr = n; });
    log('updated monitoring settings', PROJECT.code);
    close();
    toast('Monitoring settings saved');
  });

  /* ---------- Periodic review ---------- */
  const pmrPage = () => {
    const m = M();
    const r = review();
    const mayStart = can('pms.edit');
    const startBtn = () => btn('Start review', 'arrow', 'dark sm', 'pmr.start', {}, !active() ? need(false, 'Periodic reviews start when Design Transfer is signed.') : mayStart ? null : DC.deny('pms.edit'));
    if (!r) return `${head('Periodic risk and PMS review', `<b>${PROJECT.code}</b>`, '', `<a href="#pms">Post-Market Monitoring</a>${ic('chev')}Periodic review`)}${empty('No periodic reviews yet.', startBtn())}`;
    const counts = { occl: m.series.occl.slice(-6).reduce((a, b) => a + b, 0) };
    const over = m.triggers.filter(t => cur(t.key) > t.thr);
    return `${head(`Periodic risk and PMS review ${st(r.status)}`, `<b>${r.id}</b> · Due ${d8(r.due)} · Cadence as set in the PMS plan`, btn('Export', 'dl', '', 'pmr.export'),
        `<a href="#pms">Post-Market Monitoring</a>${ic('chev')}${r.id}`)}
      ${r.status === 'Planned' ? banner('This review has not started. Starting it pre-fills everything since the last review.', 'info', 'info', startBtn()) : banner(`Pre-filled with everything since the last review${m.lastRefresh ? `. Sources refreshed ${dt(m.lastRefresh)}` : ''}.`, 'info', 'refresh')}
      <div class="with-rail"><div class="stackv">
        <div class="grid2">
          ${card('Complaints', `<table class="tbl compact"><tbody>${m.triggers.slice(0, 2).map(t => `<tr><td>${esc(t.name)}</td><td style="text-align:right">${fmt(t.key, cur(t.key))}</td></tr>`).join('')}<tr><td>Occlusion-alarm rate, 6-month sum</td><td style="text-align:right">${counts.occl.toFixed(2)}</td></tr></tbody></table>`)}
          ${card('Vigilance and MDR reports', `<ul class="checks">${cur('mdr') > 0 ? chk('bad', 'Serious incident reported this period', 'Review the vigilance file') : chk('ok', 'No serious incidents this period')}${chk('ok', 'No field safety corrective actions')}</ul>`)}
        </div>
        <div class="grid2">
          ${card('Trend signals', `<ul class="checks">${over.length ? over.map(t => chk('bad', `${esc(t.name)} above trigger`, `${fmt(t.key, cur(t.key))} vs ${t.thr}`)).join('') : chk('ok', 'All indicators within limits')}</ul>`)}
          ${card('Design flags', m.flags.length ? `<ul class="checks">${m.flags.map(f => chk(f.status === 'Open' ? 'bad' : 'ok', `${f.id} · ${esc(f.name)}`, `${f.status}${f.change ? ` · ${f.change}` : ''}`)).join('')}</ul>` : '<p class="small muted">No design flags this period.</p>')}
        </div>
        ${card('Risk management file', DC.rmf() ? fileRow('doc', 'Risk management file', esc(DC.rmf()), 'link') : '<p class="small muted">Not linked in the plan yet.</p>')}
      </div><div class="rail">
        ${card('Review outcome', r.status === 'Approved'
          ? `${kv([['Outcome', esc(r.outcome)], ['Signed', r.signs.map(s => `${esc(pname(s.who))} · ${dt(s.at)}`).join('<br>')]])}${r.change ? `<div style="margin-top:10px">${idc(r.change)} created</div>` : ''}`
          : `<form data-form="pmr.sign" novalidate>${radios('outcome', [['No change required', 'No change required'], ['Update required', 'Update required', 'Signing creates a draft design change linked to this review']], r.outcome || (over.length ? 'Update required' : 'No change required'))}
            <div class="stackv" style="margin-top:16px">${fld('Meaning of signature', sel('meaning', ['Review', 'Approval'], 'Review'))}
              ${fld('Password', inp('pw', '', { type: 'password', ph: 'Password', err: E('pmr.sign', 'pw') }), { req: 1, err: E('pmr.sign', 'pw'), hint: 'Prototype: any text is accepted, nothing is stored.' })}</div>
            <div style="margin-top:14px" class="full-btn">${sbtn('Sign review', 'pen', 'dark', r.status !== 'Under Review' ? need(false, 'Start the review first.') : 'pms.review')}</div></form>`)}
      </div></div>`;
  };
  view('pmr', () => ({ main: pmrPage() }), 'pms', 'Periodic review');
  act('pmr.start', () => {
    if (!active()) return;
    if (!review()) M().reviews.push({ id: `PMR-${new Date().getUTCFullYear()}-01`, due: '', status: 'Planned', outcome: null, signs: [] });
    const r = review();
    r.status = 'Under Review'; log('started periodic review', r.id); toast(`${r.id} started`, { sub: 'Quality, Regulatory or the Risk Manager signs it', who: 'LO' });
  });
  form('pmr.sign', v => {
    if (!v.pw) return { pw: 'Enter your password to sign.' };
    const m = M();
    const r = m.reviews[m.reviews.length - 1];
    r.outcome = v.outcome; r.signs.push({ who: V.me, meaning: v.meaning, at: now() }); r.status = 'Approved';
    log(`signed periodic review (${v.meaning})`, r.id, v.outcome);
    if (v.outcome === 'Update required') {
      const id = DC.createChange({ title: `Update from periodic review ${r.id}`, reason: 'Periodic review', desc: `Raised by signing ${r.id}.`, records: [] });
      r.change = id;
      toast(`${r.id} signed · ${id} drafted`, { sub: 'Quality classifies the change next', who: 'LO' });
    } else toast(`${r.id} signed · no change required`, { kind: 'ok' });
    const d = r.due ? new Date(r.due) : new Date(); d.setUTCMonth(d.getUTCMonth() + 6);
    m.reviews.push({ id: `PMR-${d.getUTCFullYear()}-${String(m.reviews.length + 1).padStart(2, '0')}`, due: d.toISOString().slice(0, 10), status: 'Planned', outcome: null, signs: [] });
  });
  act('pmr.export', () => { const r = review(); DC.download(`${r.id}.json`, JSON.stringify({ review: r, triggers: M().triggers, series: M().series, months: M().months, flags: M().flags }, null, 2), 'application/json'); });

  /* ---------- Tour aliases ---------- */
  alias('pms-overview', 'pms');
  alias('pms-design-flag', 'pms', () => { if (!openFlag()) setTimeout(() => toast(active() ? 'No open design flag. Press "Refresh now" until a trigger is exceeded.' : 'Monitoring starts after Design Transfer.'), 0); });
  alias('pms-periodic-review', 'pmr');
})();
