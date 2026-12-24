/* ==========================================================
   Design Control — UI prototype: icons, components, screens, shell
   Data lives in data.js. Each page sets data-screen on <body>.
   Keys: ← / → previous / next screen · I screen index · H hide chrome
   Add ?clean to any page URL to hide the chrome for screenshots.
   ========================================================== */
(() => {
  "use strict";

  /* ---------------- Icons ---------------- */
  const I = {
    grid: '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
    cal: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',
    inp: '<path d="M14 4h5a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-5"/><path d="M3 12h11M10 8l4 4-4 4"/>',
    box: '<path d="M21 8 12 3 3 8v8l9 5 9-5z"/><path d="M3 8l9 5 9-5M12 13v8"/>',
    ver: '<rect x="3" y="3" width="18" height="18" rx="3"/><path d="m8 12 3 3 5-6"/>',
    val: '<circle cx="9" cy="8" r="4"/><path d="M2 21a7 7 0 0 1 14 0"/><path d="m16 11 2 2 4-4"/>',
    truck: '<path d="M2 6h12v10H2zM14 10h4l4 4v2h-8z"/><circle cx="6" cy="18" r="2"/><circle cx="18" cy="18" r="2"/>',
    pulse: '<path d="M3 12h4l3-8 4 16 3-8h4"/>',
    trace: '<circle cx="6" cy="6" r="2.5"/><circle cx="18" cy="6" r="2.5"/><circle cx="12" cy="18" r="2.5"/><path d="M6 8.5v2a3 3 0 0 0 3 3h6a3 3 0 0 0 3-3v-2M12 13.5v2"/>',
    folder: '<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',
    chg: '<path d="M20 11a8 8 0 0 0-14.6-4.5M4 13a8 8 0 0 0 14.6 4.5"/><path d="M20 4v4h-4M4 20v-4h4"/>',
    risk: '<path d="M12 3 2 20h20z"/><path d="M12 10v4M12 17.5v.01"/>',
    lock: '<rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
    dl: '<path d="M12 4v12M7 11l5 5 5-5M4 20h16"/>',
    flag: '<path d="M5 21V4M5 4h11l-2 4 2 4H5"/>',
    pen: '<path d="M4 20h4L19 9a2.8 2.8 0 0 0-4-4L4 16z"/>',
    doc: '<path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z"/><path d="M14 3v6h6"/>',
    data: '<ellipse cx="12" cy="5" rx="8" ry="3"/><path d="M4 5v14c0 1.7 3.6 3 8 3s8-1.3 8-3V5M4 12c0 1.7 3.6 3 8 3s8-1.3 8-3"/>',
    bell: '<path d="M6 16v-5a6 6 0 0 1 12 0v5l2 2H4z"/><path d="M10 21h4"/>',
    chev: '<path d="m9 6 6 6-6 6"/>',
    chevl: '<path d="m15 6-6 6 6 6"/>',
    chevd: '<path d="m6 9 6 6 6-6"/>',
    updown: '<path d="m7 9 5-5 5 5M7 15l5 5 5-5"/>',
    check: '<path d="m5 12 5 5 9-10"/>',
    x: '<path d="M6 6l12 12M18 6 6 18"/>',
    arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>',
    link: '<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8v.01"/>',
    refresh: '<path d="M20 11a8 8 0 1 0-2.3 5.7"/><path d="M20 4v7h-7"/>',
    print: '<path d="M6 9V3h12v6"/><rect x="3" y="9" width="18" height="8" rx="2"/><path d="M6 14h12v7H6z"/>',
    build: '<path d="m8 9-4 3 4 3M16 9l4 3-4 3M14 5l-4 14"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    shield: '<path d="M12 3 4 6v6c0 5 3.5 8 8 9 4.5-1 8-4 8-9V6z"/>',
    eye: '<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
    list: '<path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/>',
    gear: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>',
    file: '<path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z"/><path d="M14 3v6h6M8 13h8M8 17h5"/>',
    more: '<circle cx="5" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/>'
  };
  const ic = (n, cls = '') => `<svg class="i ${cls}" viewBox="0 0 24 24" aria-hidden="true">${I[n] || ''}</svg>`;

  /* ---------------- Data (from data.js) ---------------- */
  const D = window.UI || {};
  const {
    people: P, project: PROJECT, inputs: INPUTS, flagged: FLAGGED, categories: CATS,
    outputs: OUTPUTS, outcomes: OUTC, hazards: HAZ, needs: NEEDS, chains: CHAINS, nav: NAV
  } = D;

  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const av = (k, s = 28) => `<span class="av" style="background:${P[k][2]};width:${s}px;height:${s}px;font-size:${Math.round(s * .39)}px">${k}</span>`;
  const who = (k, sub) => `<div class="who">${av(k)}<div><b>${esc(P[k][0])}</b><small>${sub ?? esc(P[k][1])}</small></div></div>`;

  /* ---------------- Primitives ---------------- */
  const ST = { Approved: 'approved', Completed: 'completed', 'Under Review': 'review', 'In Progress': 'progress', Delayed: 'delayed', Planned: 'planned', Cancelled: 'cancelled', Pass: 'pass', Fail: 'fail', Conditional: 'cond' };
  const st = (s, sm) => `<span class="st ${ST[s] || 'planned'} ${sm ? 'sm' : ''}">${s}</span>`;
  const idc = x => {
    const p = x.split('-')[0];
    const map = { HAZ: 'haz', UN: 'un', OUT: 'out', VER: 'ver', VAL: 'val', DOC: 'doc' };
    return `<span class="id ${map[p] || ''}" data-id="${x}">${x}</span>`;
  };
  const ids = (arr, empty = '<span class="muted">—</span>') => arr.length ? `<div class="row">${arr.map(idc).join('')}</div>` : empty;
  const btn = (label, icon, kind = '', attrs = '') => `<button class="btn ${kind}" ${attrs}>${icon ? ic(icon) : ''}${label}</button>`;
  const tag = (t, cls = '', icon) => `<span class="tag ${cls}">${icon ? ic(icon) : ''}${t}</span>`;
  const banner = (html, cls = '', icon = 'risk', action = '') => `<div class="banner ${cls}">${ic(icon)}<span>${html}</span>${action}</div>`;
  const head = (title, sub, actions = '', crumb = '') => `
    ${crumb ? `<div class="crumb">${crumb}</div>` : ''}
    <div class="head"><div><h1>${title}</h1><div class="sub">${sub}</div></div><div class="actions">${actions}</div></div>`;
  const card = (title, body, extra = '', desc = '', cls = '') => `
    <section class="card ${cls}">${title ? `<div class="ch"><div><h3>${title}</h3>${desc ? `<div class="desc">${desc}</div>` : ''}</div>${extra}</div>` : ''}${body}</section>`;
  const f = (label, value, o = {}) => `
    <div class="f ${o.full ? 'full' : ''}"><label>${label}${o.req ? '<span class="req">*</span>' : ''}${o.lab || ''}</label>
      <div class="v ${o.cls || ''}">${value}${o.dd ? `<span class="dd">${ic('chevd')}</span>` : ''}</div>
      ${o.hint ? `<div class="hint ${o.hintCls || ''}">${o.hint}</div>` : ''}</div>`;
  const opt = (t, sub, on, box) => `<div class="opt ${on ? 'on' : ''}"><span class="r ${box ? 'box' : ''}"></span><div>${t}${sub ? `<small>${sub}</small>` : ''}</div></div>`;
  const chk = (state, t, sub) => `<li class="${state === 'bad' ? 'bad' : ''}"><span class="dot ${state}">${ic(state === 'ok' ? 'check' : state === 'bad' ? 'x' : 'clock')}</span><div>${t}${sub ? `<small>${sub}</small>` : ''}</div></li>`;
  const meter = (pct, cls = '') => `<div class="meter ${cls}"><i style="width:${pct}%"></i></div>`;
  const seg = (items, on) => `<div class="seg">${items.map(([t, c], i) => `<button class="${i === on ? 'on' : ''}">${t}${c != null ? ` <span class="c">${c}</span>` : ''}</button>`).join('')}</div>`;
  const search = ph => `<div class="search">${ic('search')}${ph}</div>`;
  const fileRow = (icon, name, sub, end = 'lock') => `<div class="file"><span class="ic">${ic(icon)}</span><div><b>${name}</b><small>${sub}</small></div>${ic(end, 'end')}</div>`;
  const manifest = (k, when, meaning) => `<div class="manifest">${av(k, 26)}<div><b>${esc(P[k][0])}</b> · ${esc(P[k][1])}<br><span class="muted">${when} · Meaning: ${meaning}</span></div>${ic('pen', 'right')}</div>`;
  const outcome = o => {
    if (!o) return '';
    const c = { Pass: 'var(--ok)', Fail: 'var(--red)', Conditional: 'var(--amber)', Planned: 'var(--faint)', 'In Progress': 'var(--blue)' }[o];
    return `<span title="${o}" style="display:inline-block;width:7px;height:7px;border-radius:50%;background:${c};margin-left:-2px"></span>`;
  };

  /* ---------------- Record helpers ---------------- */
  const vchips = arr => arr.length ? `<div class="row">${arr.map(x => `${idc(x)}${outcome(OUTC[x])}`).join('')}</div>` : '<span class="muted">—</span>';
  const cov = c => c === 'Mitigated' ? tag('Mitigated', 'ok', 'check') : c === 'Partial' ? tag('Partial', 'amber') : tag('No mitigation yet', 'red');

  /* ==========================================================
     Screen renderers, keyed by screen id (titles and order live in data.js)
     ========================================================== */
  const RENDER = {};
  const screen = (id, render) => { RENDER[id] = render; };


  /* ---------------- Dashboard ---------------- */
  screen('dashboard', () => {
    const stages = [
      ['Design Planning', 'Approved', 'Signed 12 Mar 2026', 100],
      ['Design Inputs', 'Approved', 'Gate 28 May 2026', 100],
      ['Design Outputs', 'Approved', 'Gate 14 Aug 2026', 100],
      ['Design Verification', 'In Progress', '14 of 18 protocols passed', 78, 1],
      ['Design Validation', 'In Progress', '3 of 6 needs validated', 50, 1],
      ['Design Transfer', 'Planned', 'Target 30 Nov 2026', 0],
      ['Commercialization and Post-Market Monitoring', 'Planned', 'After Transfer · no gate', 0]
    ];
    const comp = [['Design Planning', 7, 7], ['Design Inputs', 42, 42], ['Design Outputs', 23, 23], ['Design Verification', 14, 18], ['Design Validation', 3, 6], ['Design Transfer', 0, 14]];
    return {
      main: `
        ${head(`${PROJECT.name} ${tag('Active', 'ok')}`, `<b>${PROJECT.code}</b> · New design · Risk level High · Project manager Priya Nair · Regulatory lead Sam Okafor`,
          btn('Add files', 'link') + btn('Raise design change', 'chg', 'dark'))}
        <div class="track">${stages.map(([n, s, d, p, now], i) => `
          <div class="stage ${now ? 'now' : ''}"><div class="k">Stage ${i + 1}</div><b>${n}</b>${st(s, 1)}${meter(p, p === 100 ? 'ok' : 'acc')}<div class="d">${d}</div></div>`).join('')}
        </div>
        <div class="grid4" style="margin-top:14px">
          <div class="stat"><div class="k">${ic('check')}Compliance</div><div class="v">82% <small>89 of 110 records</small></div><div class="s">Linked and approved records, all stages</div></div>
          <div class="stat alert"><div class="k" style="color:var(--risk)">${ic('risk')}Open gaps</div><div class="v">4 <small>block the V&amp;V gate</small></div><div class="s">From the live traceability matrix</div></div>
          <div class="stat"><div class="k">${ic('list')}Open action items</div><div class="v">3 <small>1 deferred</small></div><div class="s">Deferred item due 20 Nov 2026</div></div>
          <div class="stat"><div class="k">${ic('shield')}Risk entries</div><div class="v">8 <small>2 without mitigation</small></div><div class="s">Synced to the risk module 09:00</div></div>
        </div>
        <div style="display:grid;grid-template-columns:1.25fr 1fr;gap:14px;margin-top:14px">
          <div>
            ${card('Gaps to close before the V&amp;V gate', `
              <ul class="checks">
                ${chk('bad', `${idc('UN-005')} has no validation evidence`, 'VAL-005 drafted, not executed · Design Validation')}
                ${chk('bad', `${idc('VER-014')} failed without a disposition`, 'Run 2 · 02 Oct 2026 · CAPA or nonconformance link required')}
                ${chk('bad', `${idc('HAZ-013')} has no mitigating output`, 'Raised on OUT-011 · Risk Manager notified')}
                ${chk('bad', `${idc('VER-016')} not executed`, 'Linked to REQ-021 · owner Ravi Kumar')}
              </ul>`, `<a class="link small" href="#traceability-gaps">Open gap mode →</a>`)}
            ${card('Compliance by stage', comp.map(([n, a, b]) => `
              <div style="display:grid;grid-template-columns:190px 1fr 90px;gap:14px;align-items:center;padding:7px 0;font-size:14px">
                <span>${n}</span>${meter(b ? a / b * 100 : 0, a === b ? 'ok' : 'acc')}<span class="muted" style="text-align:right">${a} / ${b}</span></div>`).join(''),
              '', 'Computed from linked and approved record counts. Never entered by hand.')}
          </div>
          <div>
            ${card('Milestones', `<table class="tbl compact"><tbody>
              ${[['V&V evidence complete', 'TB', '06 Nov 2026', 'In Progress'], ['Summative usability report', 'MC', '30 Oct 2026', 'Delayed'], ['Transfer readiness review', 'PN', '20 Nov 2026', 'Planned'], ['Production release', 'JM', '30 Nov 2026', 'Planned']]
                .map(([t, o, d, s]) => `<tr><td>${t}</td><td>${av(o, 24)}</td><td class="m">${d}</td><td>${st(s, 1)}</td></tr>`).join('')}
            </tbody></table>`, `<a class="link small" href="#planning-plan-overview">Plan →</a>`)}
            ${card('Recent activity', `<div>
              ${[['LO', 'approved', 'VER-012 Firmware flow control', '1 h ago'], ['RK', 'recorded a failed run on', 'VER-014 run 2', '3 h ago'], ['DW', 'added', 'HAZ-016 on REQ-018', 'yesterday'], ['TB', 'linked', 'OUT-011 to REQ-021', 'yesterday']]
                .map(([k, a, t, w]) => `<div class="msg" style="padding:10px 0">${av(k, 26)}<div class="body"><p style="font-size:14px"><b style="font-weight:600;color:var(--ink)">${P[k][0]}</b> ${a} ${t}</p><div class="meta" style="margin:2px 0 0">${w} · Audit log</div></div></div>`).join('')}
            </div>`)}
          </div>
        </div>`
    };
  });

  /* ---------------- Planning ---------------- */
  const planBody = complete => {
    const sec = (n, t, body, extra = '') => card(`<span class="num">${n}</span>${t}`, body, extra);
    const rd = complete
      ? `<table class="tbl compact"><tbody>${[['Design Inputs', 'Preliminary hazard list, risk entries on risk-related inputs'], ['Design Outputs', 'Mitigation links on outputs, updated risk log'], ['V&amp;V', 'Effectiveness of controls, residual risk review'], ['Design Transfer', 'Risk management report, RMF released']].map(([a, b]) => `<tr><td style="width:180px">${a}</td><td class="m">${b}</td></tr>`).join('')}</tbody></table>`
      : `<table class="tbl compact"><tbody>${[['Design Inputs', 'Preliminary hazard list, risk entries on risk-related inputs'], ['Design Outputs', 'Mitigation links on outputs, updated risk log'], ['V&amp;V', 'Effectiveness of controls, residual risk review']].map(([a, b]) => `<tr><td style="width:180px">${a}</td><td class="m">${b}</td></tr>`).join('')}
         <tr><td>Design Transfer</td><td><div class="row"><span class="tag red">Not defined</span><span class="small muted">Add the risk deliverables required at Transfer</span></div></td></tr></tbody></table>`;
    const main = `
      ${sec(1, 'Project plan', `<div class="fields">
        ${f('Objectives', 'Bring a volumetric infusion pump with authenticated wireless pairing to US and EU markets, replacing the VP-100 platform.', { full: 1, cls: 'ta' })}
        ${f('Scope', 'Pump hardware, firmware, pairing service, labeling and IFU. Excludes the hospital drug library server.', { full: 1 })}
        ${f('Target markets', `${tag('United States · 510(k)')} ${tag('European Union · MDR Class IIb')} ${tag('United Kingdom · UKCA')}`)}
        ${f('Timeline', 'Feb 2026 → Transfer target 30 Nov 2026')}
      </div>`)}
      ${sec(2, 'Milestones', `<table class="tbl compact"><thead><tr><th>Milestone</th><th>Owner</th><th>Target date</th><th>Status</th></tr></thead><tbody>
        ${[['Design inputs frozen', 'TB', '28 May 2026', 'Completed'], ['Firmware feature complete', 'MC', '31 Jul 2026', 'Completed'], ['V&V evidence complete', 'TB', '06 Nov 2026', 'In Progress'], ['Production release', 'JM', '30 Nov 2026', 'Planned']]
          .map(([t, o, d, s]) => `<tr><td>${t}</td><td>${who(o)}</td><td class="m">${d}</td><td>${st(s, 1)}</td></tr>`).join('')}
        </tbody></table><div style="margin-top:12px">${btn('Add milestone', 'plus', 'sm')}</div>`, '', '')}
      ${sec(3, 'Responsibilities', `<table class="tbl compact"><tbody>
        ${[['PN', 'Owns the plan, approver lists and schedule', 'Org chart · PMO-02'], ['TB', 'Technical content of all design records', 'Org chart · ENG-11'], ['LO', 'Attends and approves every gate', 'Org chart · QA-03'], ['DW', 'Risk linkage content and risk file currency', 'Org chart · QA-07']]
          .map(([k, r, pos]) => `<tr><td style="width:260px">${who(k)}</td><td class="m">${r}</td><td>${tag(pos, 'type', 'user')}</td></tr>`).join('')}
        </tbody></table>`)}
      ${sec(4, 'Review points and risk planning', `<div class="fields" style="margin-bottom:14px">
        ${f('Risk team', `${av('DW', 22)} Daniel Weiss ${av('TB', 22)} Tom Becker ${av('LO', 22)} Lena Ortiz`)}
        ${f('Risk acceptance criteria', `${idc('DOC-0301')} Risk management plan · section 5`)}
        </div><div class="f"><label>Risk deliverables per stage<span class="req">*</span></label></div>${rd}`)}
      ${sec(5, 'Governing plans', `<div class="files" style="margin-top:0">
        ${fileRow('doc', 'Risk management plan', 'DOC-0301 · rev C · Released · Document Control', 'link')}
        ${fileRow('doc', 'Post-market surveillance plan', 'DOC-0302 · rev A · Released · Document Control', 'link')}
      </div>`)}
      ${sec(6, 'Clinical evidence strategy', `<p class="prose">Equivalence to VP-100 for flow performance. New clinical data limited to the summative usability study for the redesigned rate screen.</p>`, tag('Custom section'))}`;
    const items = [
      ['ok', 'Project plan', 'Objectives, scope, markets, timeline'],
      ['ok', 'Milestones', '4 user-defined milestones'],
      ['ok', 'Responsibilities', '9 members tagged from the org chart'],
      complete ? ['ok', 'Review points and risk planning', 'Risk deliverables set for every stage'] : ['bad', 'Review points and risk planning', 'Risk deliverables missing for Design Transfer'],
      ['ok', 'Governing plans', 'RMP and PMS plan linked as released documents'],
      ['ok', 'Stage approvers', 'Quality on every stage']
    ];
    const rail = `
      ${card('Plan completeness', `${meter(complete ? 100 : 84, complete ? 'ok' : 'acc')}<div class="small muted" style="margin:8px 0 6px">${complete ? '6 of 6 required items complete' : '5 of 6 required items complete'}</div>
        <ul class="checks">${items.map(i => chk(...i)).join('')}</ul>
        <div style="margin-top:14px">${complete ? btn('Route for approval', 'arrow', 'dark', 'style="width:100%;justify-content:center"') : btn('Route for approval', 'arrow', 'off', 'disabled style="width:100%;justify-content:center"')}</div>
        ${complete ? '' : '<div class="hint small muted" style="margin-top:8px;text-align:center">Complete the risk deliverables to route</div>'}`)}
      ${card('Approval routing', `<div class="stackv">
        ${who('LO', 'Quality · required')}${who('SO', 'Regulatory')}${who('MC', 'R&amp;D')}</div>
        <div class="small muted" style="margin-top:14px">Signed approval closes Design Planning. No gate review meeting.</div>`, tag('Locked', 'lockd', 'lock'))}`;
    return `${head(`Design and development plan ${st(complete ? 'Under Review' : 'In Progress')}`, `<b>${PROJECT.code}</b> · Plan v2 · Last edited by Priya Nair, 2 h ago`, btn('Export', 'dl') + btn('Add files', 'link'))}
      <div class="with-rail"><div class="stackv">${main}</div><div class="rail">${rail}</div></div>`;
  };
  screen('planning-plan-overview', () => ({ main: planBody(false) }));

  screen('planning-approvers', () => {
    const q = `<span class="tag lockd" title="Quality can't be removed">${ic('lock')}${av('LO', 18)} Lena Ortiz · Quality</span>`;
    const p = (k, extra = '') => `<span class="tag">${av(k, 18)} ${P[k][0]}${extra}</span>`;
    const rows = [
      ['Design Planning', 'Signed plan approval', `${q}${p('SO')}${p('MC')}`, '<span class="muted">—</span>', '<span class="muted">Not required</span>'],
      ['Design Inputs', 'Gate review', `${q}${p('TB')}`, `${p('SO', ' · invite')}`, p('AC')],
      ['Design Outputs', 'Gate review', `<span style="position:relative">${q}<span class="tip">Quality can't be removed from an approver list</span></span>${p('TB')}`, `${p('DW', ' · auto')}`, p('AC')],
      ['Design Verification', 'Gate review', `${q}${p('TB')}`, `${p('DW', ' · auto')}${tag('Test house · external', 'type')}`, p('AC')],
      ['Design Validation', 'Gate review', `${q}${p('TB')}${p('SO')}`, `${tag('Clinical advisor · external', 'type')}`, p('AC')],
      ['Design Transfer', 'Gate review', `${q}${p('TB')}${p('JM')}`, `${tag('Manufacturing engineering', 'type')}`, p('AC')]
    ];
    return {
      main: `${head('Stage approvers and invitees', `<b>${PROJECT.code}</b> · Set by the project manager during planning · Phase template: New design`, btn('Phase template', 'gear') + btn('Save', 'check', 'dark'))}
        ${banner('Quality is pre-filled and locked on every stage. Regulatory joins per stage by invite. The Risk Manager is invited automatically when risk-linked records are in scope.', 'info', 'info')}
        <div class="card" style="padding:6px 18px"><table class="tbl"><thead><tr><th>Stage</th><th>Closes on</th><th>Approvers</th><th>Invitees</th><th>Independent reviewer</th><th></th></tr></thead><tbody>
          ${rows.map(([s, c, a, i, r]) => `<tr><td style="font-weight:500">${s}</td><td class="m">${c}</td><td><div class="row">${a}</div></td><td><div class="row">${i}</div></td><td>${r}</td><td><button class="btn sm ghost">${ic('plus')}Add</button></td></tr>`).join('')}
          <tr><td style="font-weight:500">Commercialization and Post-Market Monitoring</td><td class="m">No gate</td><td colspan="4" class="m">The monitoring stage carries no gate review and blocks nothing.</td></tr>
        </tbody></table></div>
        <div class="grid2" style="margin-top:14px">
          ${card('Stage waivers', `<p class="prose">No stages waived for this project. Waiving a stage, or re-including one, needs a recorded justification and Quality approval at plan approval.</p><div style="margin-top:12px">${btn('Waive a stage', 'x', 'sm')}</div>`)}
          ${card('Where approvers come from', `<p class="prose">Approvers resolve from Organizational Chart positions, never typed names. If a position changes hands, the list updates and the audit log records it.</p>`)}
        </div>`
    };
  });

  screen('planning-signoff', () => ({
    main: planBody(true),
    over: `<div class="scrim"></div><div class="modal">
      <div class="dh"><div class="row"><h2>Sign plan approval</h2><span class="x">${ic('x')}</span></div><div class="small muted" style="margin-top:4px">Design and development plan v2 · ${PROJECT.code}</div></div>
      <div class="db">
        <div class="stackv" style="margin-bottom:18px">
          <div class="row" style="justify-content:space-between">${who('LO', 'Quality · required approver')}${st('Approved', 1)}</div>
          <div class="row" style="justify-content:space-between">${who('SO', 'Regulatory')}${st('Approved', 1)}</div>
          <div class="row" style="justify-content:space-between">${who('MC', 'R&amp;D · you')}${st('Under Review', 1)}</div>
        </div>
        <div class="stackv">
          ${f('Meaning of signature', '<b style="font-weight:600">Approval</b>&nbsp;— I approve this plan as the basis for design and development', { dd: 1 })}
          ${f('Re-enter your password to sign', '<span style="letter-spacing:.2em">••••••••••</span>', { req: 1, cls: 'focus', hint: 'Signing as mei.chen. A password is required at every signature.' })}
          <div><div class="f"><label>Signature manifestation preview</label></div>${manifest('MC', '19 Dec 2026 · 11:06 UTC', 'Approval')}</div>
        </div>
        <div class="banner info" style="margin:16px 0 0">${ic('info')}<span>Your signature completes the plan approval and closes Design Planning. No gate review meeting is recorded for this stage.</span></div>
      </div>
      <div class="df"><span class="small muted">21 CFR Part 11 electronic signature</span><span class="sp"></span>${btn('Cancel', '', 'ghost')}${btn('Sign and approve', 'pen', 'dark')}</div>
    </div>`
  }));

  /* ---------------- Inputs ---------------- */
  const inputsHead = (extra = '') => head('Design Inputs', `<b>${PROJECT.code}</b> · 42 records · Inputs gate in 6 days`, btn('Export') + btn('Add requirement', 'plus', 'dark') + extra);
  const inputsToolbar = (on = 0) => `<div class="toolbar">${search('Search requirements…')}<div class="select">${ic('filter')}All categories ${ic('chevd')}</div>${seg([['All', 42], ['Risk-related', 14], ['Flagged', 1]], on)}</div>`;
  const inputRow = (r, o = {}) => {
    const [id, cat, stm, crit, src, risks, s] = r;
    const fl = FLAGGED.includes(id);
    return `<tr class="${o.sel === id ? 'sel' : ''}">
      <td>${idc(id)}</td><td>${esc(cat)}</td><td>${esc(stm)}${fl ? ` <span class="tag red" style="margin-left:6px">${ic('flag')}Flag</span>` : ''}</td><td>${esc(crit)}</td>
      <td>${src.startsWith('UN') ? idc(src) : esc(src)}</td><td>${ids(risks)}</td><td>${st(s)}</td></tr>${o.after && o.after[id] ? o.after[id] : ''}`;
  };
  const inputsTable = (o = {}) => `<table class="tbl"><thead><tr><th>ID</th><th>Category</th><th>Statement</th><th>Acceptance criteria</th><th>Source</th><th>Risk</th><th>Status</th></tr></thead>
    <tbody>${o.pre || ''}${(o.rows || INPUTS).map(r => inputRow(r, o)).join('')}</tbody></table>`;

  screen('inputs-register', () => {
    const add = `<tr class="addrow"><td><span class="id" style="opacity:.6">REQ-027</span></td>
      <td><div class="cellin">Performance &amp; safety ${ic('chevd', 'right')}</div></td>
      <td><div class="cellin">Stop infusion when the door opens</div></td>
      <td><div class="cellin err"><span class="ph">Acceptance criteria</span></div><div class="small" style="color:var(--red);margin-top:4px">Required. Verification tests against it.</div></td>
      <td><div class="cellin">${idc('UN-004')}</div></td><td><div class="cellin"><span class="ph">+ Link</span></div></td>
      <td><div class="row">${btn('Save', '', 'sm off', 'disabled')}${btn('', 'x', 'sm ghost')}</div></td></tr>`;
    return { main: `${inputsHead()}${banner('1 open review flag on REQ-014 blocks input approval. Resolve it before the Inputs gate.', '', 'flag', `<a class="link small right" href="#inputs-review-flag">Open flag →</a>`)}${inputsToolbar(0)}${inputsTable({ pre: add })}` };
  });

  screen('inputs-coverage', () => {
    const tiles = CATS.map(([n, c, mand, warn]) => {
      const na = c === 'na', empty = c === 0;
      const cls = `${mand ? 'mand' : ''} ${warn ? 'warn' : ''} ${na ? 'na' : ''} ${empty ? 'empty on' : ''}`;
      const right = na ? '<span class="muted">N/A recorded</span>' : empty ? '<span style="color:var(--muted)">Empty</span>' : warn ? '<span style="color:var(--amber)">0 approved</span>' : '<span style="color:var(--ok)">Covered</span>';
      return `<div class="tile ${cls}">${mand ? '<div class="mk">Required</div>' : ''}<div class="t">${esc(n)}</div><div class="c">${na ? '—' : c}${right}</div></div>`;
    }).join('');
    return {
      main: `${inputsHead()}${banner('Usability has 3 records but none approved yet. Required categories need an approved record or a not-applicable justification before the gate.')}
        <div class="tiles">${tiles}</div>${inputsToolbar(0)}${inputsTable({ rows: INPUTS.slice(0, 6) })}`,
      over: `<div class="scrim"></div><div class="modal">
        <div class="dh"><div class="row"><h2>Mark a category not applicable</h2><span class="x">${ic('x')}</span></div><div class="small muted" style="margin-top:4px">Packaging &amp; sterilization · ${PROJECT.code}</div></div>
        <div class="db stackv">
          ${f('Justification', 'VP-200 is supplied non-sterile and is reusable, so no sterilization requirements apply. Distribution packaging is covered by REQ-016 (ISTA 3A) under Environmental.', { req: 1, cls: 'ta focus' })}
          <div class="kv small"><dt>Recorded by</dt><dd>${who('RK')}</dd><dt>Date</dt><dd>19 Dec 2026</dd><dt>Reviewed at</dt><dd>Design Inputs gate</dd></div>
        </div>
        <div class="df"><span class="small muted">The justification is saved to the audit log</span><span class="sp"></span>${btn('Cancel', '', 'ghost')}${btn('Record justification', 'check', 'dark')}</div>
      </div>`
    };
  });

  screen('inputs-review-flag', () => ({
    main: `${inputsHead()}${banner('1 open review flag on REQ-014 blocks input approval.', '', 'flag')}${inputsToolbar(2)}${inputsTable({ sel: 'REQ-014' })}`,
    over: `<div class="scrim" style="background:rgba(18,18,22,.12)"></div><div class="drawer">
      <div class="dh"><div class="row">${idc('REQ-014')}<span class="tag red">${ic('flag')}Conflicting</span><span class="tag amber">Open</span><span class="x">${ic('x')}</span></div>
        <h2 style="margin-top:12px">Withstand hospital disinfectants</h2><div class="small muted" style="margin-top:4px">Acceptance criteria: No cracking after 500 wipe cycles</div></div>
      <div class="db">
        <div class="msg">${av('AC')}<div class="body"><div class="meta"><b>Ana Costa</b> · Independent reviewer · raised 2 days ago</div><p>500 cycles conflicts with the IFU cleaning instruction: daily cleaning over a 5-year service life is about 1,825 cycles. One of the two needs to change.</p></div></div>
        <div class="msg">${av('TB')}<div class="body"><div class="meta"><b>Tom Becker</b> · Design Owner · yesterday</div><p>Agreed. Proposing 2,000 cycles, which covers 5 years of daily cleaning with margin. VER-008 will need its sample re-run.</p></div></div>
        <div class="msg">${av('DW')}<div class="body"><div class="meta"><b>Daniel Weiss</b> · Risk Manager · 3 h ago</div><p>HAZ-007 stays linked. I'll note the new criteria in the risk log.</p></div></div>
        <div class="hr"></div>
        ${f('Resolution', 'Acceptance criteria updated to 2,000 wipe cycles, matching the 5-year service life in the IFU.', { req: 1, cls: 'ta focus', hint: 'Saved on the flag with your name and date.' })}
        <div class="card tight" style="margin-top:16px;background:#fafafb"><div class="small" style="font-weight:600;margin-bottom:8px">Approval blockers</div>
          <ul class="checks">${chk('bad', 'Open flag on REQ-014', 'Resolve to unblock input approval')}${chk('ok', 'Acceptance criteria present on all rows')}</ul></div>
      </div>
      <div class="df">${btn('Reply', '', '')}<span class="sp"></span>${btn('Resolve flag', 'check', 'dark')}</div>
    </div>`
  }));

  /* ---------------- Outputs ---------------- */
  const outHead = () => head('Design Outputs', `<b>${PROJECT.code}</b> · 23 records · Outputs gate approved 14 Aug 2026`, btn('Export') + btn('Add output', 'plus', 'dark'));
  const typeIcon = { Drawing: 'doc', Specification: 'file', 'Software build': 'build', BOM: 'list', Label: 'doc', 'Test protocol': 'ver' };

  screen('outputs-register', () => ({
    main: `${outHead()}
      <div class="toolbar">${search('Search outputs…')}${seg([['All', 23], ['Documents', 15], ['Builds', 4], ['Labels', 2], ['Protocols', 2]], 0)}</div>
      <table class="tbl"><thead><tr><th>ID</th><th>Type</th><th>Title</th><th>Identity</th><th>Inputs</th><th>${ic('lock')} Verification</th><th>${ic('lock')} Validation</th><th>Status</th></tr></thead><tbody>
      ${OUTPUTS.map(([id, t, ti, idn, inp, ver, val, s]) => `<tr><td>${idc(id)}</td><td>${tag(t, 'type', typeIcon[t])}</td><td>${esc(ti)}</td>
        <td><span class="${t === 'Software build' ? 'mono' : 'small'}" style="color:var(--ink-2)">${esc(idn)}</span></td><td>${ids(inp)}</td>
        <td style="background:#fafafb">${vchips(ver)}</td><td style="background:#fafafb">${vchips(val)}</td><td>${st(s)}</td></tr>`).join('')}
      </tbody></table>
      <div class="small muted" style="margin-top:12px;display:flex;gap:8px;align-items:center">${ic('info')}Verification and validation columns are derived from protocol links and can't be edited here. Builds are referenced by version and hash; no file is stored.</div>`
  }));

  screen('outputs-linking', () => {
    const inItem = (id, t, sub, o = {}) => `<div class="item ${o.sel ? 'sel' : ''}"><span class="cb ${o.sel ? 'on' : ''}"></span><div class="txt">${idc(id)} &nbsp;${t}<small>${sub}</small>${o.just || ''}</div></div>`;
    const outItem = (id, t, sub, on) => `<div class="item ${on ? 'sel' : ''}"><span class="cb ${on ? 'on' : ''}"></span><div class="txt">${idc(id)} &nbsp;${t}<small>${sub}</small></div></div>`;
    return {
      main: `${head('Link inputs to outputs', `<b>${PROJECT.code}</b> · Outputs gate in 9 days`, seg([['Inputs → Outputs'], ['Outputs → Inputs']], 0) + btn('Done', 'check', 'dark'))}
        ${banner('<b>3 inputs</b> have no output. The Outputs gate is blocked until each one is linked or has a recorded justification.', 'red', 'risk')}
        <div class="lp">
          <div class="col"><div class="ch"><b>Design inputs</b>${tag('3 unlinked', 'red')}<span class="right row small muted">Unlinked only <span class="toggle on"></span></span></div>
            ${inItem('REQ-021', 'Units shown with every value', 'Labeling · Planned', { sel: 1 })}
            ${inItem('REQ-027', 'Stop infusion when the door opens', 'Performance &amp; safety · In Progress')}
            ${inItem('REQ-028', 'Restricted substances compliance', 'Regulatory · Approved', { just: `<div class="justify"><div class="f"><label>Justification for no design output<span class="req">*</span></label><div class="v ta focus" style="min-height:60px">Met through supplier declarations held by purchasing. No design output is produced. Checked at incoming inspection.</div></div><div class="row" style="margin-top:10px">${btn('Save justification', '', 'sm dark')}${btn('Cancel', '', 'sm ghost')}</div></div>` })}
          </div>
          <div class="mid"><span>${ic('link')}</span></div>
          <div class="col"><div class="ch"><b>Design outputs</b><span class="right small muted">Select one or many</span></div>
            ${outItem('OUT-011', 'Front panel label and IFU units', 'Label · links REQ-009', 1)}
            ${outItem('OUT-007', 'Pump firmware v2.4.1', 'Software build · links REQ-004, REQ-005, REQ-022')}
            ${outItem('OUT-005', 'Flow control algorithm spec', 'Specification · links REQ-004')}
            ${outItem('OUT-003', 'Pump housing assembly', 'Drawing · links REQ-014')}
            ${outItem('OUT-014', 'Pairing service v1.2.0', 'Software build · links REQ-018')}
          </div>
        </div>
        <div class="card tight" style="margin-top:14px;display:flex;align-items:center;gap:14px">
          ${idc('REQ-021')} ${ic('arrow')} ${idc('OUT-011')}<span class="small muted">Many-to-many: one input can link to several outputs.</span>
          <span class="sp"></span><span class="small">Gap counter <b>3 → 2</b></span>${btn('Link selected', 'link', 'dark')}</div>`
    };
  });

  screen('outputs-locked', () => ({
    main: `${head(`Pump firmware ${st('Approved')}`, `${idc('OUT-007')} &nbsp;Software build · v2.4.1`, btn('Version history', 'clock') + btn('Raise design change', 'chg', 'dark'),
      `<a href="#outputs-register">Design Outputs</a>${ic('chev')}OUT-007`)}
      ${banner('Approved and locked on 14 Aug 2026 at the Outputs gate. Editing is off. Changes go through design change control, which pre-links this record.', 'lock', 'lock')}
      <div class="with-rail"><div class="stackv">
        ${card('Build identity', `<dl class="kv"><dt>Version</dt><dd>2.4.1</dd><dt>Tag</dt><dd class="mono">fw-2.4.1</dd><dt>Commit hash</dt><dd class="mono">9f3c2a1e7b04d2c6</dd><dt>Build system</dt><dd>CI pipeline · build #1182 <span class="muted">(reference only, no file stored)</span></dd><dt>Released</dt><dd>12 Aug 2026</dd></dl>`, tag('Read-only', 'lockd', 'lock'))}
        <div class="grid2">
          ${card('Acceptance criteria', `<p class="prose">Unit and integration suites pass at 100%. Flow control loop holds ±5% across 1–999 mL/h (VER-002).</p>`)}
          ${card('Essential for safe use', `<p class="prose">Occlusion detection, flow control loop and alarm manager. Changes trigger full regression.</p>`)}
        </div>
        ${card('Traceability', `<dl class="kv"><dt>Design inputs</dt><dd>${ids(['REQ-004', 'REQ-005', 'REQ-022'])}</dd><dt>Verification</dt><dd>${vchips(['VER-002', 'VER-004', 'VER-012'])} <span class="small muted">derived</span></dd><dt>Validation</dt><dd>${vchips(['VAL-001', 'VAL-002'])} <span class="small muted">derived</span></dd><dt>Mitigates</dt><dd>${ids(['HAZ-002', 'HAZ-003', 'HAZ-015'])}</dd></dl>`)}
        ${card('Approval', `<div class="stackv">${manifest('TB', '14 Aug 2026 · 10:12 UTC', 'Responsibility')}${manifest('LO', '14 Aug 2026 · 11:40 UTC', 'Approval')}</div>`)}
      </div><div class="rail">
        ${card('Version history', `<ul class="checks">
          <li><span class="dot ok">${ic('check')}</span><div><b style="font-weight:600">v2.4.1</b> · current<small>Approved 14 Aug 2026 · Outputs gate</small></div></li>
          <li><span class="dot wait">${ic('clock')}</span><div>v2.3.0 · superseded<small>Approved 02 Jul 2026 · iteration review</small></div></li>
          <li><span class="dot wait">${ic('clock')}</span><div>v2.2.0 · superseded<small>Approved 11 Jun 2026</small></div></li></ul>`, `<a class="link small">Compare</a>`)}
        ${card('How this record changes', `<ul class="checks">${chk('wait', 'Raise a design change', 'OUT-007 is pre-linked')}${chk('wait', 'Impact assessment', 'Minor or major, Quality approves')}${chk('wait', 'Outputs reopen', 'Major changes only')}${chk('wait', 'New version approved', 'DHF version increments')}</ul>`)}
      </div></div>`
  }));

  /* ---------------- Verification & Validation ---------------- */
  const vvTabs = active => `<div class="tabs big">
    <a href="#verification-runs" class="${active === 'ver' ? 'on' : ''}"><b>Design Verification · 18 protocols</b><small>Did we build it right? Traces to design inputs.</small></a>
    <a href="#validation-tabs" class="${active === 'val' ? 'on' : ''}"><b>Design Validation · 5 protocols</b><small>Did we build the right thing? Traces to user needs.</small></a></div>`;

  screen('verification-protocol', () => ({
    main: `${head(`Disinfectant wipe resistance ${st('In Progress')}`, `${idc('VER-008')} &nbsp;Verification protocol · Design Verification`, btn('Save draft') + btn('Route for approval', 'arrow', 'dark'),
      `<a href="#verification-runs">Design Verification</a>${ic('chev')}VER-008`)}
      <div class="with-rail"><div class="stackv">
        ${card('Protocol', `<div class="fields">
          ${f('Protocol ID', 'VER-008', { cls: 'ro', lab: ` ${tag('Auto', '', 'lock')}` })}
          ${f('Method', 'Test', { req: 1, dd: 1, hint: 'Test · Inspection · Analysis · Demonstration' })}
          ${f('Title', 'Disinfectant wipe resistance', { req: 1 })}
          ${f('Test environment', 'Lab B · 23 ± 2 °C · 50% RH', { req: 1 })}
          ${f('Description', 'Wipe housings with the three listed hospital disinfectants in rotation and inspect for cracking after each 50-cycle block.', { full: 1, cls: 'ta' })}
          ${f('Linked design inputs', `${idc('REQ-014')} Withstand hospital disinfectants <span class="link small right">+ Add</span>`, { req: 1 })}
          ${f('Linked design outputs', `${idc('OUT-003')} Pump housing assembly <span class="link small right">+ Add</span>`, { lab: ' <span class="muted">· optional</span>' })}
        </div>`)}
        ${card('Acceptance criteria', `${f('Criteria for REQ-014', `No cracking after 500 wipe cycles <span class="tag lockd right">${ic('lock')}From REQ-014</span>`, { cls: 'ro', hint: 'Inherited from the linked input, so the test always uses the current requirement. <a>Override with a justification</a>' })}`)}
        ${card('Sampling', `<div class="fields">
          ${f('Sample size', '14 housings', { req: 1 })}
          ${f('Confidence / reliability', '95% / 80%', { req: 1 })}
          ${f('Statistical rationale', 'Attribute test with zero failures allowed. n = 14 demonstrates 80% reliability at 95% confidence (0.80¹⁴ ≤ 0.05).', { req: 1, full: 1, cls: 'ta' })}
        </div>`, `<span class="row small muted">Sampling applies <span class="toggle on"></span></span>`)}
        ${card('Risk and approval', `<div class="fields">
          ${f('Risk mitigation verified', `${idc('HAZ-007')} Housing cracks under disinfectants`)}
          ${f('Approvers', `${av('LO', 22)} Lena Ortiz · Quality ${av('TB', 22)} Tom Becker`, { hint: 'Signed under Part 11 through the Approval Engine' })}
        </div>`)}
      </div><div class="rail">
        ${card('Ready to save', `<ul class="checks">${chk('ok', 'Plan and description')}${chk('ok', 'Method')}${chk('ok', 'Acceptance criteria', 'Inherited from REQ-014')}${chk('ok', 'Sample size and rationale')}</ul>
          <div class="small muted" style="margin-top:10px">Saving is blocked while any required element is empty.</div>`)}
        ${card('Runs', `<p class="prose">No runs yet. Runs open once the protocol is approved.</p><div style="margin-top:12px">${btn('Execute run', 'arrow', 'off', 'disabled')}</div>`)}
      </div></div>`
  }));

  screen('verification-runs', () => ({
    main: `${head(`Disinfectant wipe resistance ${st('Pass')}`, `${idc('VER-008')} &nbsp;Latest run drives the protocol status · 2 runs`, btn('Export') + btn('Execute run 3', 'arrow', 'dark'),
      `<a href="#verification-runs">Design Verification</a>${ic('chev')}VER-008`)}
      ${vvTabs('ver')}
      <div class="with-rail"><div class="tl">
        <div class="ev pass cur"><div class="eh"><b>Run 2</b>${st('Pass', 1)}<span class="small muted">06 Oct 2026 · Housing rev D (PC/PBT)</span><span class="right small muted">Executed by Ravi Kumar · reviewed by Lena Ortiz</span></div>
          <p class="prose" style="margin-top:10px">14 of 14 housings passed 500 cycles with no cracking.</p>
          <div class="files">${fileRow('doc', 'Signed test report', 'DOC-0502 · rev A · Released · Document Control', 'link')}${fileRow('data', 'wipe-run2.csv', 'Raw data · immutable · sha256 3be1…c09f')}</div></div>
        <div class="ev fail"><div class="eh"><b>Run 1</b>${st('Fail', 1)}<span class="small muted">02 Sep 2026 · Housing rev C (PC)</span><span class="right small muted">Executed by Ravi Kumar · reviewed by Lena Ortiz</span></div>
          <p class="prose" style="margin-top:10px">2 of 14 housings cracked between 380 and 420 cycles near the battery door boss.</p>
          <div class="files">${fileRow('doc', 'Signed test report', 'DOC-0491 · rev A · Released · Document Control', 'link')}${fileRow('data', 'wipe-run1.csv', 'Raw data · immutable · sha256 a71d…4e22')}</div>
          <div class="manifest" style="margin-top:12px">${ic('check')}<div><b>Disposition</b> · Design change ${idc('DCH-003')} housing material, and nonconformance ${idc('NC-0117')}<br><span class="muted">Recorded by Lena Ortiz · 05 Sep 2026</span></div></div></div>
      </div><div class="rail">
        ${card('Protocol', `<dl class="kv" style="grid-template-columns:110px 1fr;font-size:14px"><dt>Method</dt><dd>Test</dd><dt>Inputs</dt><dd>${idc('REQ-014')}</dd><dt>Outputs</dt><dd>${idc('OUT-003')}</dd><dt>Criteria</dt><dd>No cracking after 500 wipe cycles</dd><dt>Sample</dt><dd>14 · 95/80</dd></dl>`)}
        ${card('Run evidence', `<ul class="checks">${chk('ok', 'Every run is kept', 'Failed runs included, in the DHF')}${chk('ok', 'No delete control', 'Runs and evidence are permanent')}${chk('ok', 'Signed reports via Document Control')}${chk('ok', 'Raw data as immutable files')}</ul>`)}
      </div></div>`
  }));

  screen('verification-fail', () => ({
    main: `${head(`Pairing request rejection ${st('Fail')}`, `${idc('VER-014')} &nbsp;Run 2 · ${idc('REQ-018')} Rejects unsigned pairing requests`, btn('Cancel', '', 'ghost') + btn('Save run', 'check', 'off', 'disabled'),
      `<a href="#verification-runs">Design Verification</a>${ic('chev')}VER-014${ic('chev')}Run 2`)}
      ${banner('This run failed. Record a disposition and link a CAPA or nonconformance before you can save.', 'red', 'risk')}
      <div class="with-rail"><div class="stackv">
        ${card('Outcome', `<div class="opts row3">${opt('Pass')}${opt('Fail', 'Criteria not met', 1)}${opt('Conditional')}</div>
          <div class="fields" style="margin-top:16px">
            ${f('Observed result', '3 of 20 unsigned pairing requests were accepted after a 30-minute idle timeout.', { full: 1, cls: 'ta' })}
            ${f('Signed report', `${idc('DOC-0510')} rev A ${tag('Pending release', 'amber')}`, { hint: 'Enters through Document Control under the design control folder' })}
            ${f('Raw data', `${ic('data')} pairing-run2.pcap · immutable`)}
          </div>`)}
        ${card('Disposition', `<div class="opts row4">${opt('Justified deviation')}${opt('Rerun reference')}${opt('Design change reference')}${opt('CAPA or nonconformance', '', 1)}</div>
          <div style="margin-top:16px">${f('CAPA or nonconformance link', '<span class="ph">Search CAPA-… or NC-…</span>' + `<span class="dd">${ic('search')}</span>`, { req: 1, cls: 'err', hint: 'Required when a verification outcome is Fail.', hintCls: 'err' })}</div>`)}
      </div><div class="rail">
        ${card('V&amp;V gate checklist', `<ul class="checks">
          ${chk('ok', 'All protocols approved', '18 of 18')}
          ${chk('bad', 'Disposition for VER-014 run 2', 'New · added by this failed run')}
          ${chk('bad', 'UN-005 validation evidence', 'VAL-005 not executed')}
          ${chk('wait', 'Risk file reviewed and current', 'Confirmed at sign-off')}
          ${chk('ok', 'Independent reviewer invited', 'Ana Costa')}</ul>`, tag('Blocked', 'red'))}
      </div></div>`
  }));

  screen('validation-tabs', () => {
    const rows = [
      ['VAL-001', 'Simulated-use flow delivery', 'Simulation', ['UN-001'], 'Initial production units', 'Pass', 'Approved'],
      ['VAL-002', 'Summative usability study', 'Usability', ['UN-002', 'UN-004'], 'Representative product', 'Conditional', 'Under Review'],
      ['VAL-003', 'Cleaning and disinfection in use', 'Simulation', ['UN-003'], 'Representative product', 'Pass', 'Approved'],
      ['VAL-004', 'Transport battery runtime', 'Simulation', ['UN-006'], 'Initial production units', 'Pass', 'Approved'],
      ['VAL-005', 'Remote access abuse cases', 'Simulation', ['UN-005'], 'Representative product', '', 'Planned']
    ];
    return {
      main: `${head('Verification and Validation', `<b>${PROJECT.code}</b> · One stage, two record screens · V&amp;V gate in 12 days`, btn('Export') + btn('New protocol', 'plus', 'dark'))}
        <div class="grid2" style="margin-bottom:18px">
          <div class="stat"><div class="k">Design Verification</div><div class="v">14 <small>of 18 protocols passed</small></div>${meter(78, 'acc')}</div>
          <div class="stat"><div class="k">Design Validation</div><div class="v">3 <small>of 6 user needs validated</small></div>${meter(50, 'acc')}</div>
        </div>
        ${vvTabs('val')}
        <table class="tbl"><thead><tr><th>ID</th><th>Title</th><th>Method</th><th>User needs</th><th>Product basis</th><th>Latest outcome</th><th>Status</th></tr></thead><tbody>
          ${rows.map(([id, t, m, un, b, o, s]) => `<tr><td>${idc(id)}</td><td>${t}</td><td>${m}</td><td>${ids(un)}</td><td class="m">${b}</td><td>${o ? st(o, 1) : '<span class="muted">No runs</span>'}</td><td>${st(s)}</td></tr>`).join('')}
        </tbody></table>`
    };
  });

  screen('validation-protocol', () => ({
    main: `${head(`Summative usability study ${st('Under Review')}`, `${idc('VAL-002')} &nbsp;Validation protocol · Design Validation`, btn('Save') + btn('Route for approval', 'arrow', 'dark'),
      `<a href="#validation-tabs">Design Validation</a>${ic('chev')}VAL-002`)}
      <div class="with-rail"><div class="stackv">
        ${card('Protocol', `<div class="fields">
          ${f('Protocol ID', 'VAL-002', { cls: 'ro' })}
          ${f('Method', 'Usability', { req: 1, dd: 1, hint: 'Clinical · Usability · Simulation · Biocompatibility · Shelf-life · Sterilization' })}
          <div class="f full" style="position:relative"><label>Linked user needs<span class="req">*</span></label>
            <div class="v focus">${idc('UN-002')} ${idc('UN-004')}<span class="ph">Search user needs…</span></div>
            <div class="dropdown">
              ${NEEDS.slice().sort((a, b) => a[0].localeCompare(b[0])).map(([id, t]) => `<div class="ddi ${id === 'UN-002' || id === 'UN-004' ? 'on' : ''}"><span class="cbx"></span>${idc(id)} ${esc(t)}</div>`).join('')}
              <div class="ddn">${ic('info')}Only user needs can be linked to a validation protocol.</div>
            </div>
          </div>
        </div>`)}
        ${card('Product basis', `<div class="opts" style="grid-template-columns:1fr 1fr">${opt('Representative product', 'Firmware 2.4.1 · housing rev D · production-equivalent build', 1)}${opt('Initial production units', 'Lot numbers recorded at execution')}</div>`, tag('Required', 'req'))}
        ${card('Outcome', `<div class="opts row3">${opt('Pass')}${opt('Fail')}${opt('Conditional', '2 of 15 nurses misread the decimal rate', 1)}</div>
          <div style="margin-top:16px">${f('CAPA or nonconformance link', `${idc('CAPA-0042')} Decimal entry confusion on rate screen <span class="tag ok right">${ic('check')}Linked</span>`, { req: 1, hint: 'Required for any validation outcome other than Pass.' })}</div>`)}
      </div><div class="rail">
        ${card('Study', `<dl class="kv" style="grid-template-columns:110px 1fr;font-size:14px"><dt>Participants</dt><dd>15 ICU and ward nurses</dd><dt>Setting</dt><dd>Simulated ward, 3 sessions</dd><dt>Evidence</dt><dd>${idc('DOC-0521')} rev A</dd></dl>`)}
        ${card('Approval', `<div class="stackv">${who('LO', 'Quality · required')}${who('SO', 'Regulatory · invited')}</div>`)}
      </div></div>`
  }));

  screen('validation-coverage', () => {
    const cls = s => s === 'Missing evidence' ? 'red' : s === 'Conditional' ? 'amber' : 'ok';
    const exp = `<tr class="expand"><td colspan="7"><div class="chain">${idc('UN-002')}${ic('arrow')}${ids(['REQ-009', 'REQ-025'])}${ic('arrow')}${idc('OUT-011')}${ic('arrow')}${idc('VER-016')}${outcome('Planned')}${ic('arrow')}${idc('VAL-002')} ${st('Conditional', 1)} <span class="muted">· CAPA-0042 linked</span></div></td></tr>`;
    return {
      main: `${head('User-needs coverage', `<b>${PROJECT.code}</b> · Validation traced to user needs · feeds the V&amp;V and Transfer gate checks`, btn('Export'))}
        ${vvTabs('val')}
        <div class="grid4" style="margin-bottom:16px">
          <div class="stat"><div class="k">User needs</div><div class="v">6</div></div>
          <div class="stat"><div class="k">Validated</div><div class="v" style="color:var(--ok)">3</div></div>
          <div class="stat"><div class="k">Conditional</div><div class="v" style="color:var(--amber)">2</div></div>
          <div class="stat alert"><div class="k">Missing evidence</div><div class="v" style="color:var(--red)">1</div></div>
        </div>
        <table class="tbl"><thead><tr><th>Need</th><th>Statement</th><th>Inputs</th><th>Validation</th><th>Coverage</th><th>Blocks</th><th></th></tr></thead><tbody>
          ${NEEDS.map(([id, t, inp, val, s, b]) => `<tr class="${id === 'UN-002' ? 'sel' : ''}"><td>${idc(id)}</td><td>${esc(t)}</td><td>${ids(inp)}</td><td>${vchips(val)}</td><td>${tag(s, cls(s))}</td><td class="m">${b || '—'}</td><td>${ic(id === 'UN-002' ? 'chevd' : 'chev')}</td></tr>${id === 'UN-002' ? exp : ''}`).join('')}
        </tbody></table>`
    };
  });

  /* ---------------- Risk ---------------- */
  screen('risk-inline-capture', () => {
    const form = `<tr class="expand"><td colspan="7" style="padding:4px 10px 18px">
      <div class="card" style="border-color:#f1c3ae">
        <div class="ch"><div><h3>${ic('risk')} New risk entry on REQ-018</h3><div class="desc">Qualitative capture. Severity and probability are analysed in the risk module.</div></div>${idc('HAZ-016')}</div>
        <div class="fields">
          ${f('Hazard', 'Replay of a captured pairing token', { req: 1, cls: 'focus' })}
          ${f('Hazardous situation', 'An attacker re-pairs and changes the infusion rate', { req: 1 })}
          ${f('Originating stage', 'Design Inputs', { cls: 'ro', lab: ` ${tag('Auto', '', 'lock')}` })}
          ${f('Originating record', `${idc('REQ-018')} Authenticated pairing only`, { cls: 'ro', lab: ` ${tag('Auto', '', 'lock')}` })}
        </div>
        <div class="row" style="margin-top:16px"><span class="small muted">Already linked: ${idc('HAZ-009')}</span><span class="sp"></span>${btn('Cancel', '', 'ghost sm')}${btn('Save risk entry', 'check', 'dark sm')}</div>
      </div></td></tr>`;
    return { main: `${inputsHead()}${inputsToolbar(1)}${inputsTable({ rows: INPUTS.filter(r => r[6] !== 'Planned').slice(0, 7), sel: 'REQ-018', after: { 'REQ-018': form } })}` };
  });

  const riskTable = () => {
    const grp = s => `<tr class="group"><td colspan="6">${s}</td></tr>` + HAZ.filter(h => h[3] === s).map(([id, hz, hs, , o, m, c]) =>
      `<tr><td>${idc(id)}</td><td class="cell2"><b>${esc(hz)}</b></td><td class="m">${esc(hs)}</td><td>${idc(o)}</td><td>${ids(m)}</td><td>${cov(c)}</td></tr>`).join('');
    return `<table class="tbl"><thead><tr><th>ID</th><th>Hazard</th><th>Hazardous situation</th><th>Origin</th><th>Mitigated by</th><th>Coverage</th></tr></thead><tbody>${grp('Design Inputs')}${grp('Design Outputs')}</tbody></table>`;
  };
  screen('risk-log', () => ({
    main: `${head('Risk log', `<b>${PROJECT.code}</b> · 8 entries · Source data for the risk module`, btn('Export', 'dl') + btn('Sync now', 'refresh'))}
      ${banner('Synced to the risk module at 09:00 today · 8 entries. The log isn\'t a DHF chapter; the DHF references the RMF (DOC-0301 rev C).', 'info', 'refresh')}
      <div class="grid4" style="margin-bottom:6px">
        <div class="stat"><div class="k">Entries</div><div class="v">8</div></div>
        <div class="stat"><div class="k">Mitigated</div><div class="v" style="color:var(--ok)">5</div></div>
        <div class="stat"><div class="k">Partial</div><div class="v" style="color:var(--amber)">1</div></div>
        <div class="stat alert"><div class="k">No mitigation yet</div><div class="v" style="color:var(--red)">2</div></div>
      </div>
      ${riskTable()}
      <div class="small muted" style="margin-top:12px;display:flex;gap:8px;align-items:center">${ic('info')}No severity, probability or RPN fields in this module. Risk is captured on inputs and outputs only.</div>`
  }));

  screen('risk-signoff', () => ({
    main: `${head(`Design Outputs gate review ${st('Under Review')}`, `<b>GR-OUT-01</b> · ${PROJECT.code} · 14 Aug 2026 · Stage-gate review`, btn('Minutes', 'doc'))}
      <div class="with-rail"><div class="stackv">
        ${card('Participants', `<table class="tbl compact"><tbody>
          ${[['LO', tag('Required · Quality', 'lockd', 'lock')], ['TB', tag('Approver')], ['DW', tag('Auto-invited · risk-linked records in scope', 'risk', 'risk')], ['AC', tag('Independent · no stage responsibility', 'blue')], ['SO', tag('Invited')]]
            .map(([k, t]) => `<tr><td style="width:300px">${who(k)}</td><td>${t}</td><td style="text-align:right">${tag('Present', 'ok', 'check')}</td></tr>`).join('')}</tbody></table>`)}
        ${card('Action items', `<table class="tbl compact"><tbody>
          <tr><td>${idc('AI-031')}</td><td>Add units to the bolus confirmation screen</td><td>${av('MC', 22)}</td><td>${st('Completed', 1)}</td></tr>
          <tr><td>${idc('AI-032')}</td><td>Confirm alarm volume at ICU noise levels</td><td>${av('TB', 22)}</td><td>${tag('Deferred · due 20 Nov 2026', 'amber')}</td></tr></tbody></table>`)}
        ${card(`${ic('shield')} Risk checkpoint`, `
          <dl class="kv" style="margin-bottom:16px"><dt>In scope</dt><dd>6 outputs implement mitigations for 5 risk entries &nbsp;${ids(['HAZ-002', 'HAZ-003', 'HAZ-007', 'HAZ-011', 'HAZ-015'])}</dd>
          <dt>Risk management file</dt><dd>${idc('DOC-0301')} rev C · Released 10 Aug 2026 · Risk module status ${tag('Current', 'ok')}</dd></dl>
          ${opt('I confirm the risk management file has been reviewed and is current for the records in scope.', 'Required before anyone can sign this gate', 0, 1)}`, '', '', 'card-risk')}
      </div><div class="rail">
        ${card('Sign-off', `<div class="opts">${opt('Approved', '', 1)}${opt('Approved with conditions', 'Carries deferred action items')}${opt('Rejected')}</div>
          <ul class="checks" style="margin-top:12px">${chk('ok', 'Quality attending')}${chk('ok', 'Independent participant present')}${chk('ok', 'Risk Manager participating')}${chk('ok', 'Action items closed or deferred')}${chk('bad', 'Risk file confirmation', 'Tick the confirmation to sign')}</ul>
          <div style="margin-top:14px">${btn('Sign gate approval', 'pen', 'off', 'disabled style="width:100%;justify-content:center"')}</div>`)}
      </div></div>`
  }));

  /* ---------------- Transfer ---------------- */
  const strip = () => `<div class="strip">${[['Design Planning', '12 Mar 2026'], ['Design Inputs', '28 May 2026'], ['Design Outputs', '14 Aug 2026'], ['Design Verification', '30 Oct 2026'], ['Design Validation', '06 Nov 2026']]
    .map(([n, d]) => `<div><span class="k">${ic('lock')}${n}</span>${st('Approved', 1)}<small>${d}</small></div>`).join('')}</div>`;
  const outcomeCtl = on => `<div class="opts">${opt('Ready', 'Hand over to production', on === 0)}${opt('Pending', 'Open readiness lines remain', on === 1)}${opt('Hold', 'Requires a CAPA or nonconformance link', on === 2)}</div>`;
  const transferHead = (extra = '') => head(`Design Transfer ${st('In Progress')}`, `<b>${PROJECT.code}</b> · Checklist <b>TR-001</b> · Handover to production`, btn('Preview package', 'eye') + btn('Sign transfer', 'pen', 'off', 'disabled') + extra);

  screen('transfer-overview', () => ({
    main: `${transferHead()}
      ${card('Prior stage approvals', strip(), tag('Auto-populated · read-only', 'lockd', 'lock'))}
      <div class="with-rail" style="margin-top:14px"><div class="stackv">
        ${card('Transfer details', `<div class="fields">
          ${f('Transfer type', 'Full transfer to internal production', { dd: 1 })}
          ${f('Transfer title', 'VP-200 release to Line 3')}
          ${f('Description', 'Transfer of the approved VP-200 design to Line 3, including firmware 2.4.1, pairing service 1.3.0 and labeling rev B.', { full: 1, cls: 'ta' })}
          ${f('Design output references', `${tag('8 outputs')} <span class="link small right">Edit</span>`)}
          ${f('Risk management file', `${idc('DOC-0301')} rev C · Released <span class="link small right">Risk module view ↗</span>`)}
          ${f('Process validation evidence', `${idc('DOC-0530')} IQ ${idc('DOC-0531')} OQ ${idc('DOC-0532')} PQ ${tag('PQ pending', 'amber')}`, { full: 1 })}
        </div>`)}
        <div class="grid2">
          ${card('Manufacturing readiness', `<div class="v" style="font-size:30px;font-weight:600">11 <span class="small muted" style="font-size:13px;font-weight:500">of 14 lines ready</span></div>${meter(79, 'acc')}
            <ul class="checks" style="margin-top:8px">${chk('bad', 'PQ report', 'In progress · due 18 Nov')}${chk('bad', 'Final test station calibration', 'Planned')}${chk('bad', 'Packaging SOP-230', 'Under review')}</ul>`, `<a class="link small" href="#transfer-readiness">Open →</a>`)}
          ${card('Training records', `<div class="v" style="font-size:30px;font-weight:600">9 <span class="small muted" style="font-size:13px;font-weight:500">of 12 operators trained</span></div>${meter(75, 'acc')}<p class="small muted" style="margin-top:12px">Tracked separately from the transfer outcome.</p>`)}
        </div>
      </div><div class="rail">
        ${card('Transfer outcome', `${outcomeCtl(1)}<div class="small muted" style="margin-top:12px">The outcome is its own decision, separate from the checklist and training.</div>`)}
      </div></div>`
  }));

  screen('transfer-readiness', () => {
    const g = (name, rows) => `<tr class="group"><td colspan="5">${name}</td></tr>` + rows.map(([t, o, e, s]) => `<tr><td>${t}</td><td>${av(o, 24)}</td><td>${e}</td><td>${st(s, 1)}</td><td>${ic('more')}</td></tr>`).join('');
    return {
      main: `${head('Manufacturing readiness', `<b>TR-001</b> · ${PROJECT.code} · 14 lines · 11 ready`, btn('Export') + btn('Add line', 'plus', 'dark'), `<a href="#transfer-overview">Design Transfer</a>${ic('chev')}Readiness`)}
        <div class="with-rail"><div>
          <table class="tbl"><thead><tr><th>Line</th><th>Owner</th><th>Linked evidence</th><th>Status</th><th></th></tr></thead><tbody>
          ${g('Equipment', [['Flow calibration bench FC-3', 'TB', idc('VER-002') + ' ' + idc('DOC-0533'), 'Approved'], ['Occlusion test fixture OT-2', 'TB', idc('VER-004'), 'Approved'], ['Final test station FT-1 calibration', 'RK', '<span class="link small">+ Link evidence</span>', 'Planned']])}
          ${g('Materials', [['Housing resin PC/PBT, qualified supplier', 'MC', idc('DOC-0540'), 'Approved'], ['Main board PCBA supplier audit', 'LO', idc('DOC-0541'), 'Approved']])}
          ${g('SOPs', [['Assembly SOP-221', 'TB', idc('DOC-0221'), 'Approved'], ['Final test SOP-224', 'RK', idc('DOC-0224'), 'Approved'], ['Packaging SOP-230', 'RK', idc('DOC-0230'), 'Under Review']])}
          ${g('Process validation', [['Installation qualification', 'TB', idc('DOC-0530'), 'Approved'], ['Operational qualification', 'TB', idc('DOC-0531'), 'Approved'], ['Performance qualification', 'TB', idc('DOC-0532'), 'In Progress']])}
          </tbody></table>
        </div><div class="rail">
          ${card('Readiness', `<div class="v" style="font-size:30px;font-weight:600">11 / 14</div>${meter(79, 'acc')}<p class="small muted" style="margin-top:10px">Each line has its own status and evidence. IQ, OQ and PQ reports link from Document Control.</p>`)}
          ${card('Training records', `<table class="tbl compact"><tbody>${[['SOP-221', '6 / 6'], ['SOP-224', '3 / 4'], ['SOP-230', '0 / 2']].map(([a, b]) => `<tr><td>${a}</td><td class="m" style="text-align:right">${b}</td></tr>`).join('')}</tbody></table>`, tag('Separate', 'type'))}
        </div></div>`
    };
  });

  screen('transfer-freeze', () => {
    const pkg = [['OUT-003', 'Pump housing assembly', 'DOC-0412 · rev D'], ['OUT-005', 'Flow control algorithm spec', 'DOC-0388 · rev B'], ['OUT-007', 'Pump firmware', 'v2.4.1 · 9f3c2a1'], ['OUT-009', 'Main board BOM', 'DOC-0455 · rev B'], ['OUT-011', 'Front panel label and IFU units', 'DOC-0470 · rev B'], ['OUT-012', 'Occlusion test method', 'DOC-0478 · rev A'], ['OUT-014', 'Pairing service', 'v1.3.0 · 7ad21c4'], ['OUT-015', 'Fluid path materials spec', 'DOC-0481 · rev A']];
    return {
      main: `${transferHead()}${card('Prior stage approvals', strip(), tag('Auto-populated · read-only', 'lockd', 'lock'))}`,
      over: `<div class="scrim"></div><div class="modal wide">
        <div class="dh"><div class="row"><h2>Production specification package</h2><span class="x">${ic('x')}</span></div><div class="small muted" style="margin-top:4px">Exactly what production receives. Signing freezes these versions.</div></div>
        <div class="db" style="display:grid;grid-template-columns:1.3fr 1fr;gap:22px">
          <div><table class="tbl compact"><thead><tr><th>Output</th><th>Title</th><th>Frozen version</th></tr></thead><tbody>
            ${pkg.map(([a, b, c]) => `<tr><td>${idc(a)}</td><td>${b}</td><td class="mono">${c}</td></tr>`).join('')}</tbody></table>
            <div class="small muted" style="margin-top:12px;display:flex;gap:8px;align-items:center">${ic('lock')}After signing, a change to any of these needs a design change.</div></div>
          <div class="stackv">
            <div><div class="f"><label>Transfer outcome</label></div>${outcomeCtl(0)}</div>
            ${f('Re-enter your password to sign', '<span style="letter-spacing:.2em">••••••••••</span>', { req: 1, cls: 'focus' })}
            ${manifest('JM', '19 Dec 2026 · 15:20 UTC', 'Approval')}
          </div>
        </div>
        <div class="df"><span class="small muted">Signed under 21 CFR Part 11 · handed to the production module</span><span class="sp"></span>${btn('Cancel', '', 'ghost')}${btn('Sign and freeze package', 'lock', 'dark')}</div>
      </div>`
    };
  });

  /* ---------------- Traceability ---------------- */
  const mxCell = arr => arr.length ? `<div class="stack">${arr.map(x => `<span class="row" style="gap:4px">${idc(x)}${outcome(OUTC[x])}</span>`).join('')}</div>` : '<span class="id miss">missing</span>';
  const matrix = (rows, gapMode) => `<table class="mx"><thead><tr>
      <th>User need<small>Tier 1</small></th><th>Design input<small>Tier 2</small></th><th>Risk entry<small>Tier 3</small></th><th>Design output<small>Tier 4</small></th><th>Verification<small>Tier 5</small></th><th>Validation<small>Tier 6</small></th><th>Status</th></tr></thead><tbody>
    ${rows.map(([un, inp, hz, out, ver, val, s, gap]) => `<tr class="${gap ? 'gap' : ''}">
      <td>${un ? idc(un) : '<span class="small muted">Standards-derived</span>'}</td><td>${mxCell(inp)}</td><td>${hz.length ? mxCell(hz) : '<span class="muted">—</span>'}</td>
      <td>${mxCell(out)}</td><td>${mxCell(ver)}</td><td>${un ? mxCell(val) : '<span class="small muted">n/a</span>'}</td>
      <td>${st(s === 'Delayed' ? 'Delayed' : s, 1)}${gap && gapMode ? `<div class="blocks">${ic('risk')}Blocks V&amp;V gate</div>` : ''}${gap && gapMode ? `<div style="margin-top:8px">${btn('Fix', 'arrow', 'sm')}</div>` : ''}</td></tr>
      ${gap && gapMode ? `<tr><td colspan="7" style="background:#fffafa;font-size:13px;color:var(--red);padding:8px 14px">${esc(gap)}</td></tr>` : ''}`).join('')}
    </tbody></table>`;
  const traceHead = () => head('Traceability Matrix', `<b>${PROJECT.code}</b> · Generated from record links · updated just now`, btn('Print', 'print') + btn('Export', 'dl', 'dark'));

  screen('traceability-matrix', () => ({
    main: `${traceHead()}<div class="toolbar">${search('Search any ID or text…')}${seg([['All chains', 8], ['Gaps only', 4]], 0)}</div>${matrix(CHAINS)}
      <div class="small muted" style="margin-top:12px;display:flex;gap:8px;align-items:center">${ic('info')}Hover any ID to highlight every chain it appears in. The matrix can't be edited by hand.</div>`,
    after: root => lightUp(root, 'OUT-007')
  }));
  screen('traceability-gaps', () => ({
    main: `${traceHead()}${banner('<b>2 chains</b> have gaps, with 4 open items in total. Each one blocks the V&amp;V gate.', 'red', 'risk')}
      <div class="toolbar">${search('Search any ID or text…')}${seg([['All chains', 8], ['Gaps only', 2]], 1)}</div>${matrix(CHAINS.filter(c => c[7]), true)}`
  }));
  screen('traceability-export', () => ({
    main: `${traceHead()}${matrix(CHAINS)}`,
    over: `<div class="scrim"></div><div class="modal wide">
      <div class="dh"><div class="row"><h2>Print and export</h2><span class="x">${ic('x')}</span></div></div>
      <div class="db" style="display:grid;grid-template-columns:1.5fr 1fr;gap:22px">
        <div class="paperwrap"><div class="paper">
          <div class="ph1"><div><h4>Traceability matrix</h4><div class="muted">${PROJECT.code} · ${PROJECT.name}</div></div><div style="text-align:right" class="muted">Snapshot for DHF v3<br>19 Dec 2026 · 10:42 UTC</div></div>
          <table><thead><tr><th>Need</th><th>Input</th><th>Risk</th><th>Output</th><th>Verification</th><th>Validation</th><th>Status</th></tr></thead><tbody>
            ${CHAINS.map(([un, inp, hz, out, ver, val, s]) => `<tr><td>${un || 'STD'}</td><td>${inp.join(', ')}</td><td>${hz.join(', ') || '—'}</td><td>${out.join(', ')}</td><td>${ver.join(', ')}</td><td>${val.join(', ') || (un ? 'MISSING' : 'n/a')}</td><td>${s}</td></tr>`).join('')}
          </tbody></table>
          <div style="margin-top:14px;font-weight:600">Signature manifest</div>
          <table style="margin-top:6px"><tbody><tr><td>Lena Ortiz · Quality · Approval · 14 Aug 2026 11:40 UTC</td></tr><tr><td>Tom Becker · Design Owner · Responsibility · 14 Aug 2026 10:12 UTC</td></tr></tbody></table>
          <div class="pf"><span>Generated from record links. Not manually maintained.</span><span>Page 1 of 3</span></div>
        </div></div>
        <div class="stackv">
          <div><div class="f"><label>Format</label></div><div class="opts row3">${opt('PDF', '', 1)}${opt('CSV')}${opt('XLSX')}</div></div>
          <div><div class="f"><label>Include</label></div><div class="opts">${opt('Status per chain', '', 1, 1)}${opt('Signature manifest', '', 1, 1)}${opt('Gap notes', '', 0, 1)}</div></div>
          <div class="opt on" style="align-items:center"><div style="flex:1">Store snapshot with the DHF<small>Saved with DHF v3 at the next compile</small></div><span class="toggle on"></span></div>
        </div>
      </div>
      <div class="df"><span class="sp"></span>${btn('Print', 'print')}${btn('Export PDF', 'dl', 'dark')}</div>
    </div>`
  }));

  /* ---------------- Post-market ---------------- */
  const pmsHead = () => head('Commercialization and Post-Market Monitoring', `<b>${PROJECT.code}</b> · Monitoring since 13 Nov 2026 · No gate review`, btn('Settings', 'gear') + btn('Refresh now', 'refresh', 'dark'));
  const pmsScope = () => `<div class="row" style="margin-bottom:16px">${tag('Part numbers VP-200-US, VP-200-EU', 'type')}${tag('Every 3 months · next pull 01 Jul 2027', 'type', 'clock')}${tag('Last refresh 01 Apr 2027', 'type', 'refresh')}</div>`;
  const bars = (vals, max, hiFrom, thr) => `<div class="thr"><div class="bars">${vals.map((v, i) => `<i class="${i >= hiFrom ? 'hi' : ''}" style="height:${v / max * 100}%"></i>`).join('')}</div>${thr != null ? `<div class="line" style="bottom:${thr / max * 86}px"><span>Trigger ${thr}</span></div>` : ''}</div>
    <div class="chart-x">${['Nov', 'Dec', 'Jan', 'Feb', 'Mar', 'Apr'].map(m => `<span>${m}</span>`).join('')}</div>`;
  const src = (s, d = '01 Apr 2027') => `<div class="small muted" style="margin-top:12px;display:flex;gap:6px;align-items:center">${ic('data')}${s} · refreshed ${d}</div>`;
  const triggers = flagged => `<table class="tbl compact"><thead><tr><th>Indicator</th><th>Trigger</th><th>Current</th><th>Status</th></tr></thead><tbody>
    <tr class="${flagged ? 'sel' : ''}"><td>Occlusion-alarm complaints</td><td class="m">&gt; 0.25 / 1,000 units / month</td><td style="${flagged ? 'color:var(--red);font-weight:600' : ''}">${flagged ? '0.42' : '0.18'}</td><td>${flagged ? tag('Exceeded', 'red', 'risk') : tag('Within', 'ok')}</td></tr>
    <tr><td>Flow accuracy complaints</td><td class="m">&gt; 0.10 / 1,000 units / month</td><td>0.03</td><td>${tag('Within', 'ok')}</td></tr>
    <tr><td>Design-related CAPAs opened</td><td class="m">&gt; 2 per quarter</td><td>1</td><td>${tag('Within', 'ok')}</td></tr>
    <tr><td>Vigilance or MDR reports</td><td class="m">≥ 1 serious incident</td><td>${flagged ? '1' : '0'}</td><td>${flagged ? tag('Review', 'amber') : tag('Within', 'ok')}</td></tr></tbody></table>`;
  const pmsCards = flagged => `
    <div class="grid3">
      ${card('Complaint trend', `<div class="v" style="font-size:28px;font-weight:600">${flagged ? '0.42' : '0.18'} <span class="small muted" style="font-size:13px;font-weight:500">occlusion alarm / 1,000 units / month</span></div>${bars(flagged ? [.06, .09, .12, .2, .31, .42] : [.06, .08, .1, .12, .15, .18], .5, flagged ? 4 : 9, .25)}${src('Complaints · MOD-08')}`, '', '', flagged ? 'stat alert' : '')}
      ${card('CAPA trend', `<div class="v" style="font-size:28px;font-weight:600">2 <span class="small muted" style="font-size:13px;font-weight:500">open · 1 linked to design</span></div>${bars([0, 1, 0, 1, 1, 2], 3, 9)}${src('CAPA module')}`)}
      ${card('Reports', `<div class="stackv">${fileRow('doc', 'PMS report', 'PMS-RPT-2027-01 · Released', 'link')}${fileRow('doc', 'PSUR', 'PSUR-2027-01 · due Nov 2027', 'link')}${fileRow('clock', 'Periodic review', 'PMR-2027-02 · due 15 May 2027', 'chev')}</div>${src('Risk documentation · MOD-11')}`)}
    </div>
    ${card('Trigger criteria', triggers(flagged), `<a class="link small">Edit criteria</a>`, 'When a trigger is exceeded, the project gets a design flag and the team is notified.')}`;

  screen('pms-overview', () => ({ main: `${pmsHead()}${pmsScope()}${pmsCards(false)}` }));
  screen('pms-design-flag', () => ({
    main: `${banner('<b>Design flag · re-evaluation required.</b> Occlusion-alarm complaints reached 0.42 per 1,000 units per month, above the 0.25 trigger.', 'flag', 'flag', btn('Start design change', 'chg', 'accent'))}
      ${pmsHead()}${pmsScope()}${pmsCards(true)}`,
    over: `<div class="toast">${ic('bell')}<div>Design flag sent to Priya Nair, Tom Becker and Daniel Weiss<small>In-app and email · 01 Apr 2027 06:02 UTC</small></div></div>`
  }));
  screen('pms-periodic-review', () => ({
    main: `${head(`Periodic risk and PMS review ${st('Under Review')}`, `<b>PMR-2027-02</b> · Due 15 May 2027 · Covers 13 Nov 2026 – 15 May 2027 · Cadence from PMS plan DOC-0302`, btn('Export', 'dl'),
      `<a href="#pms-overview">Post-Market Monitoring</a>${ic('chev')}PMR-2027-02`)}
      ${banner('Pre-filled with everything since the last review. Sources refreshed 15 May 2027 06:00 UTC.', 'info', 'refresh')}
      <div class="with-rail"><div class="stackv">
        <div class="grid2">
          ${card('Complaints', `<table class="tbl compact"><tbody>${[['Occlusion alarm delayed', 14], ['Display hard to read', 6], ['Battery runtime', 3], ['Other', 1]].map(([a, b]) => `<tr><td>${a}</td><td style="text-align:right">${b}</td></tr>`).join('')}</tbody></table>`, tag('24 total'))}
          ${card('Vigilance and MDR reports', `<ul class="checks">${chk('bad', `${idc('MDR-2027-0031')} Occlusion alarm delayed`, 'No patient harm · reported 02 Mar 2027')}${chk('ok', 'No field safety corrective actions')}</ul>`)}
        </div>
        <div class="grid2">
          ${card('Trend signals', `<ul class="checks">${chk('bad', 'Occlusion-alarm complaints above trigger', '0.42 vs 0.25 · design flag raised 01 Apr')}${chk('ok', 'Flow accuracy within limits')}</ul>`)}
          ${card('PMCF findings', `<p class="prose">User survey, n = 48: 2 ICU nurses report the alarm is hard to hear over ventilators.</p>`)}
        </div>
        ${card('Risk management file', `${fileRow('doc', 'Risk management file', 'DOC-0301 · rev C · Released · linked HAZ-003', 'link')}`)}
      </div><div class="rail">
        ${card('Review outcome', `<div class="opts">${opt('No change required')}${opt('Update required', 'Signing creates draft design change DCH-007, linked to this review', 1)}</div>
          <div class="stackv" style="margin-top:16px">
            ${f('Meaning of signature', 'Review', { dd: 1 })}
            ${f('Password', '<span style="letter-spacing:.2em">••••••••••</span>', { req: 1, cls: 'focus' })}
          </div>
          <div style="margin-top:14px">${btn('Sign review', 'pen', 'dark', 'style="width:100%;justify-content:center"')}</div>`)}
      </div></div>`
  }));

  /* ---------------- DHF and changes ---------------- */
  screen('dhf', () => ({
    main: `${head('Design History File', `<b>${PROJECT.code}</b> · Current issued version v2 · v3 draft`, btn('Export PDF + ZIP', 'dl') + btn('Compile DHF', 'refresh', 'dark'))}
      ${card('Revision index', `<table class="tbl"><thead><tr><th>Version</th><th>Date</th><th>Change summary</th><th>Compiled by</th><th>Status</th></tr></thead><tbody>
        <tr><td>${idc('v3')}</td><td class="m">—</td><td>V&amp;V evidence, transfer package</td><td class="m">—</td><td>${st('In Progress', 1)}</td></tr>
        <tr><td>${idc('v2')}</td><td class="m">18 Sep 2026</td><td>${idc('DCH-003')} Housing material change · Outputs and Verification reopened</td><td>${av('PN', 24)}</td><td>${st('Approved', 1)}</td></tr>
        <tr><td>${idc('v1')}</td><td class="m">14 Aug 2026</td><td>Initial compile at the Outputs gate</td><td>${av('PN', 24)}</td><td>${tag('Superseded')}</td></tr></tbody></table>`, '', 'Each version is an immutable snapshot. Later document supersessions never change an issued version.')}
      <div class="grid2" style="margin-top:14px">
        ${card('Contents of v3', `<table class="tbl compact"><tbody>${[['Design and development plan', '1 record · v2'], ['Design inputs', '42 records'], ['Design outputs', '23 records'], ['Verification', '18 protocols · 26 runs'], ['Validation', '5 protocols · 6 runs'], ['Traceability matrix snapshot', 'Generated at compile'], ['Risk management file reference', 'DOC-0301 rev C'], ['Signature manifest', '64 signatures']].map(([a, b]) => `<tr><td>${a}</td><td class="m" style="text-align:right">${b}</td></tr>`).join('')}</tbody></table>`)}
        ${card('Completion', `<p class="prose">The DHF can be marked complete once all stages are complete. Compiling takes a single action and pulls in approved records only.</p><div style="margin-top:14px">${btn('Mark DHF complete', 'check', 'off', 'disabled')}</div>`)}
      </div>`
  }));
  screen('changes', () => ({
    main: `${head('Design Changes', `<b>${PROJECT.code}</b> · One change record per DHF`, btn('Export') + btn('Raise design change', 'plus', 'dark'))}
      <table class="tbl"><thead><tr><th>ID</th><th>Title</th><th>Reason</th><th>Class</th><th>Reopens</th><th>Gateway</th><th>Status</th></tr></thead><tbody>
        <tr><td>${idc('DCH-003')}</td><td>Housing material PC → PC/PBT</td><td>Risk finding</td><td>${tag('Major', 'red')}</td><td class="m">Outputs, Verification</td><td>Change</td><td>${st('Approved')}</td></tr>
        <tr class="sel"><td>${idc('DCH-005')}</td><td>Pairing token expiry</td><td>CAPA</td><td>${tag('Minor', 'blue')}</td><td class="m">—</td><td>Change</td><td>${st('Under Review')}</td></tr>
        <tr><td>${idc('DCH-007')}</td><td>Louder occlusion alarm in ICU mode</td><td>Trend signal</td><td class="m">Not classified</td><td class="m">—</td><td class="m">—</td><td>${st('Planned')}</td></tr>
      </tbody></table>
      <div class="grid2" style="margin-top:16px">
        ${card('DCH-005 impact assessment', `<dl class="kv"><dt>Affected records</dt><dd>${ids(['REQ-018', 'OUT-014', 'VER-014'])}</dd><dt>Re-verification</dt><dd>Yes · VER-014</dd><dt>Re-validation</dt><dd>No · recorded justification</dd><dt>Affects a hazard?</dt><dd>Yes · ${idc('HAZ-009')}</dd><dt>Originating CAPA</dt><dd>${idc('CAPA-0047')}</dd></dl>`)}
        ${card('Regulatory evaluation per market', `<table class="tbl compact"><tbody>
          <tr><td>United States</td><td class="m">No new 510(k) · documented letter to file</td></tr>
          <tr><td>European Union</td><td class="m">Not a significant change · no notified body notification</td></tr>
          <tr><td>United Kingdom</td><td class="m">No regulator notification</td></tr></tbody></table>`, tag('Quality approval pending', 'amber'))}
      </div>`
  }));


  /* ==========================================================
     Shell: one page per screen, prev / next, screen index
     ========================================================== */
  const doc = document.body;
  const ROOT = doc.dataset.root || '';
  const SCREENS = (D.screens || []).filter(s => RENDER[s.id]);
  const pageHref = s => s.id === 'dashboard' ? `${ROOT}index.html` : `${ROOT}screens/${s.id}.html`;
  const app = document.getElementById('app');
  if (!app) return;

  /* Old single-page links (index.html#inputs-register) open the screen's own page */
  const legacy = location.hash.slice(1);
  if (doc.dataset.screen === 'dashboard' && legacy && legacy !== 'dashboard') {
    const target = SCREENS.find(s => s.id === legacy);
    if (target) { location.replace(pageHref(target) + location.search); return; }
  }

  /* Hidden chrome (?clean or H) carries over to the next page for this tab */
  const CLEAN_KEY = 'dc-ui-clean';
  const store = {
    get: () => { try { return sessionStorage.getItem(CLEAN_KEY) === '1'; } catch { return false; } },
    set: on => { try { sessionStorage.setItem(CLEAN_KEY, on ? '1' : '0'); } catch { /* storage unavailable */ } }
  };
  const setClean = on => { doc.classList.toggle('clean', on); store.set(on); };
  if (/[?&]clean/.test(location.search)) store.set(true);
  doc.classList.toggle('clean', store.get());

  const idx = SCREENS.findIndex(s => s.id === doc.dataset.screen);
  if (idx < 0) {
    app.innerHTML = `<p style="padding:40px">Screen not found. <a href="${ROOT}index.html">Back to the dashboard</a></p>`;
    return;
  }
  const s = SCREENS[idx];
  const prev = SCREENS[(idx - 1 + SCREENS.length) % SCREENS.length];
  const next = SCREENS[(idx + 1) % SCREENS.length];
  const navHref = key => { const t = SCREENS.find(x => x.nav === key); return t ? pageHref(t) : '#'; };

  const side = navId => `<aside class="side">
    <a class="brand" href="${ROOT}index.html"><span class="mark">DC</span>${esc(D.title || 'Design Control')}</a>
    <div class="proj"><span class="thumb"></span><div><b>VP-200 Infusion pump</b><small>${PROJECT.code}</small></div>${ic('updown')}</div>
    <nav class="nav">${NAV.map(n => typeof n === 'string' ? `<div class="lbl">${esc(n)}</div>` :
      `<a href="${navHref(n[0])}" class="${n[0] === navId ? 'on' : ''}" ${n[0] === navId ? 'aria-current="page"' : ''} title="${esc(n[1])}">${ic(n[2])}<span>${esc(n[1])}</span>${n[3] ? `<span class="n">${n[3]}</span>` : ''}</a>`).join('')}</nav>
    <div class="side-foot">${av('PN')}<div><b style="font-weight:600">${esc(P.PN[0])}</b><small>${esc(P.PN[1])}</small></div></div>
  </aside>`;

  function lightUp(root, id) {
    root.querySelectorAll('.mx .lit').forEach(e => e.classList.remove('lit'));
    root.querySelectorAll('.mx tbody tr').forEach(r => r.classList.remove('lit', 'fade'));
    if (!id) return;
    root.querySelectorAll(`.mx .id[data-id="${id}"]`).forEach(e => {
      e.classList.add('lit');
      e.closest('tr').classList.add('lit');
    });
    root.querySelectorAll('.mx tbody tr:not(.lit)').forEach(r => r.classList.add('fade'));
  }

  const out = RENDER[s.id]();
  const groups = [...new Set(SCREENS.map(x => x.group))];
  app.innerHTML = `<div class="app">${side(s.nav)}<main class="main">${out.main}</main>${out.over || ''}</div>
    <div class="proto">
      <a href="${pageHref(prev)}" title="Previous: ${esc(prev.title)} (←)">${ic('chevl')}</a>
      <div class="t">${idx + 1} / ${SCREENS.length} · ${esc(s.title)}<small>${s.id}.png</small></div>
      <a href="${pageHref(next)}" title="Next: ${esc(next.title)} (→)">${ic('chev')}</a>
      <button data-idx title="Screen index (I)">${ic('list')}Screens</button>
      <button data-hide title="Hide (H)">${ic('eye')}</button>
    </div>
    <div class="idx"><div class="pane"><h2>Screens</h2><p>Each screen matches a slot in the case study. Use ?clean in the URL or press H to hide this bar before taking a screenshot at 1600 × 1000.</p><div class="cols">
      ${groups.map(g => `<div class="grp"><b>${esc(g)}</b>${SCREENS.filter(x => x.group === g).map(x => `<a href="${pageHref(x)}" class="${x.id === s.id ? 'on' : ''}">${esc(x.title)}<small>${x.id}.png</small></a>`).join('')}</div>`).join('')}
    </div></div></div>`;
  if (out.after) out.after(app);
  document.title = `${s.title} · Design Control`;

  const mx = app.querySelector('.mx');
  if (mx) {
    mx.addEventListener('mouseover', e => { const t = e.target.closest('.id[data-id]'); if (t) lightUp(app, t.dataset.id); });
    mx.addEventListener('mouseleave', () => lightUp(app, null));
  }

  app.addEventListener('click', e => {
    if (e.target.closest('[data-idx]')) app.querySelector('.idx').classList.add('open');
    if (e.target.closest('[data-hide]')) setClean(true);
    if (e.target.classList.contains('idx')) e.target.classList.remove('open');
  });
  document.addEventListener('keydown', e => {
    if (e.target.matches('input, textarea') || e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.key === 'ArrowRight') location.href = pageHref(next);
    if (e.key === 'ArrowLeft') location.href = pageHref(prev);
    if (e.key.toLowerCase() === 'h') setClean(!doc.classList.contains('clean'));
    if (e.key.toLowerCase() === 'i') app.querySelector('.idx')?.classList.toggle('open');
    if (e.key === 'Escape') app.querySelector('.idx')?.classList.remove('open');
  });
})();
