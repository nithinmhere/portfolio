/* ==========================================================
   Design Control — common.js
   Reusable pieces shared by every stage and module file:
   state and persistence, roles and permissions, audit log,
   record lookups and derived traceability, the review and
   e-signature workflow, UI primitives, form controls,
   modals / drawers / toasts, render loop, shell and router.
   Stage files register views with DC.view(), actions with
   DC.act(), forms with DC.form() and modals with DC.modal().
   ========================================================== */
(() => {
  'use strict';
  const UI = window.UI;
  const DC = window.DC = {};

  /* ---------------- Icons ---------------- */
  const I = {
    grid: '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
    inbox: '<path d="M3 13h5l1.5 3h5L16 13h5"/><path d="M6 5h12l3 8v5a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-5z"/>',
    wrench: '<path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.8-3.8a6 6 0 0 1-8 8l-6.9 6.9a2.1 2.1 0 0 1-3-3l6.9-6.9a6 6 0 0 1 8-8z"/>',
    design: '<path d="M12 3 3 7.5l9 4.5 9-4.5z"/><path d="m3 12 9 4.5 9-4.5M3 16.5 12 21l9-4.5"/>',
    cap: '<path d="M12 4 1.5 9.5 12 15l10.5-5.5z"/><path d="M6 12v5c3.5 2.7 8.5 2.7 12 0v-5"/>',
    org: '<rect x="8.5" y="3" width="7" height="5" rx="1.2"/><rect x="2.5" y="16" width="7" height="5" rx="1.2"/><rect x="14.5" y="16" width="7" height="5" rx="1.2"/><path d="M12 8v4M6 16v-4h12v4"/>',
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
    unlock: '<rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 7.5-2"/>',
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
    upright: '<path d="M7 17 17 7M8 7h9v9"/>',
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
    clip: '<path d="M21 11.5 12.5 20a5 5 0 0 1-7-7l8.5-8.5a3.3 3.3 0 0 1 4.7 4.7L10.2 17.7a1.7 1.7 0 0 1-2.4-2.4L15.5 7.6"/>',
    more: '<circle cx="5" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/>',
    user: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
    filter: '<path d="M3 5h18l-7 8v6l-4 2v-8z"/>',
    trash: '<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>',
    send: '<path d="M22 2 11 13M22 2l-7 20-4-9-9-4z"/>',
    undo: '<path d="M9 14 4 9l5-5"/><path d="M4 9h11a5 5 0 0 1 0 10h-3"/>',
    swap: '<path d="M7 7h13l-4-4M17 17H4l4 4"/>',
    play: '<path d="M7 4l13 8-13 8z"/>',
    msg: '<path d="M21 12a8 8 0 0 1-11.5 7.2L4 21l1.8-5.5A8 8 0 1 1 21 12z"/>'
  };
  const ic = (n, cls = '') => `<svg class="i ${cls}" viewBox="0 0 24 24" aria-hidden="true">${I[n] || ''}</svg>`;

  /* ---------------- Basic helpers ---------------- */
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const uniq = a => [...new Set(a)];
  const P = UI.people;
  const PROJECT = UI.project;
  const pname = k => (P[k] ? P[k][0] : k);
  const prole = k => (P[k] ? P[k][1] : 'External');
  const isP = k => !!P[k];
  const firstName = k => pname(k).split(' ')[0];
  const listJoin = arr => arr.length <= 1 ? (arr[0] || '') : `${arr.slice(0, -1).join(', ')} or ${arr[arr.length - 1]}`;
  const andJoin = arr => arr.length <= 1 ? (arr[0] || '') : `${arr.slice(0, -1).join(', ')} and ${arr[arr.length - 1]}`;
  const prefix = id => String(id).split('-')[0];

  /* ---------------- Dates ---------------- */
  const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const pad = n => String(n).padStart(2, '0');
  const now = () => new Date().toISOString();
  const today = () => now().slice(0, 10);
  const d8 = iso => {
    if (!iso) return '—';
    const d = new Date(iso.length === 10 ? `${iso}T00:00:00Z` : iso);
    if (isNaN(d)) return esc(iso);
    return `${pad(d.getUTCDate())} ${MON[d.getUTCMonth()]} ${d.getUTCFullYear()}`;
  };
  const dt = iso => { if (!iso) return '—'; const d = new Date(iso); return `${d8(iso)} · ${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())} UTC`; };
  const ago = iso => {
    const s = (Date.now() - new Date(iso)) / 1000;
    if (s < 60) return 'just now';
    if (s < 3600) return `${Math.floor(s / 60)} min ago`;
    if (s < 86400) return `${Math.floor(s / 3600)} h ago`;
    if (s < 172800) return 'yesterday';
    return d8(iso);
  };

  /* ---------------- State (persisted) ---------------- */
  const KEY = 'dc-ui-state';
  const ME_KEY = 'dc-ui-me';
  const clone = o => JSON.parse(JSON.stringify(o));
  const S = {};
  const readStored = () => {
    try { const s = JSON.parse(localStorage.getItem(KEY) || 'null'); return s && s.version === UI.seed.version ? s : null; } catch { return null; }
  };
  const replaceState = obj => { Object.keys(S).forEach(k => delete S[k]); Object.assign(S, obj); };
  replaceState(readStored() || clone(UI.seed));
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch { /* storage full or blocked */ } };
  const resetState = () => { replaceState(clone(UI.seed)); save(); };

  /* ---------------- View state (this tab only) ---------------- */
  const V = {
    me: (() => { try { const m = sessionStorage.getItem(ME_KEY); return P[m] ? m : 'PN'; } catch { return 'PN'; } })(),
    route: 'dashboard', params: [], screen: null,
    modal: null, drawer: null, menu: null, err: null, f: {}, toasts: []
  };
  const filt = (page, defaults) => (V.f[page] ||= { ...defaults });
  const setMe = k => { V.me = k; try { sessionStorage.setItem(ME_KEY, k); } catch { /* ignore */ } };

  /* ---------------- Audit log ---------------- */
  const log = (action, target = '', detail = '') => {
    S.audit.unshift({ at: now(), who: V.me, action, target, detail });
    if (S.audit.length > 500) S.audit.length = 500;
  };

  /* ---------------- Roles and permissions ----------------
     'DO' in a list means everyone with the Design Owner badge on this
     project. The badge is project functionality, given by the project
     manager in the plan, not an organizational chart position. */
  /* The project manager is always a Design Owner on their project. */
  const designOwners = () => {
    const pm = S.plan && S.plan.roles && S.plan.roles.pm;
    return [...new Set([pm, ...((S.plan && S.plan.designOwners) || [])])].filter(k => P[k]);
  };
  const isDO = k => designOwners().includes(k);
  const firstDO = () => designOwners()[0] || 'PN';
  const CAPS = {
    'plan.edit': [['PN'], 'edit the plan and route it for approval'],
    'approvers.edit': [['PN'], 'change stage approvers'],
    author: [['DO'], 'create and edit design records'],
    'risk.edit': [['DW', 'DO'], 'add or edit risk entries'],
    'flag.resolve': [['DO', 'LO', 'PN'], 'resolve review flags'],
    'run.exec': [['DO'], 'execute protocol runs'],
    disposition: [['LO'], 'record dispositions on failed runs'],
    result: [['DO', 'LO'], 'record the overall result of a protocol'],
    'gate.manage': [['PN', 'LO'], 'run gate reviews'],
    'gate.actions': [['PN', 'LO', 'DO'], 'manage gate action items'],
    'risk.confirm': [['DW', 'LO'], 'confirm the risk management file'],
    'change.raise': [['DO', 'PN', 'MC', 'LO', 'DW', 'SO'], 'raise design changes'],
    'change.classify': [['LO'], 'classify design changes'],
    'change.reg': [['SO'], 'record the regulatory evaluation'],
    'change.impl': [['PN', 'DO'], 'implement approved design changes'],
    dhf: [['PN', 'LO'], 'compile the DHF'],
    'transfer.edit': [['PN', 'DO', 'JM'], 'edit the transfer'],
    'pms.edit': [['PN', 'LO', 'SO'], 'manage post-market monitoring'],
    'pms.review': [['LO', 'SO', 'DW'], 'sign periodic reviews']
  };
  const capKeys = cap => uniq(CAPS[cap][0].flatMap(k => (k === 'DO' ? designOwners() : [k])));
  const can = cap => capKeys(cap).includes(V.me);
  const roleList = keys => listJoin(uniq(keys.map(k => (k === 'DO' ? 'a Design Owner on this project' : prole(k)))));
  const deny = cap => {
    const noDO = CAPS[cap][0].includes('DO') && !designOwners().length;
    return {
      ok: false,
      why: `Only ${roleList(CAPS[cap][0])} can ${CAPS[cap][1]}.${noDO ? ' No one has the Design Owner badge yet. The project manager gives it under Design Planning → Responsibilities.' : ''}`,
      who: capKeys(cap)[0] || 'PN'
    };
  };
  /* gate(): normalise a permission check. Accepts a capability name,
     a {ok, why, who} object, or nothing. Returns null when allowed. */
  const gateOf = g => {
    if (!g) return null;
    if (typeof g === 'string') return can(g) ? null : deny(g);
    return g.ok === false ? g : null;
  };
  const need = (ok, why, who) => ({ ok: !!ok, why, who });

  /* ---------------- Stages ---------------- */
  const STAGES = [
    { key: 'planning', name: 'Design Planning', route: 'plan', nav: 'planning', short: 'Planning' },
    { key: 'inputs', name: 'Design Inputs', route: 'inputs', nav: 'inputs', short: 'Inputs' },
    { key: 'outputs', name: 'Design Outputs', route: 'outputs', nav: 'outputs', short: 'Outputs' },
    { key: 'verification', name: 'Design Verification', route: 'vv/ver', nav: 'verification', short: 'Verification' },
    { key: 'validation', name: 'Design Validation', route: 'vv/val', nav: 'validation', short: 'Validation' },
    { key: 'transfer', name: 'Design Transfer', route: 'transfer', nav: 'transfer', short: 'Transfer' },
    { key: 'pms', name: 'Commercialization and Post-Market Monitoring', route: 'pms', nav: 'pms', short: 'Post-market' }
  ];
  const STAGE = Object.fromEntries(STAGES.map(s => [s.key, s]));
  /* Stage files add: checks() → [[state, text, sub]], progress() → {done,total,label}, risk() → hazard ids,
     openStatus (the status a stage gets when the one before it is approved; default 'In Progress') */
  const stageDef = (key, def) => Object.assign(STAGE[key], def);
  const stageOk = key => S.stages[key].status === 'Approved' || !!S.waivers[key];
  const prevStage = key => { const i = STAGES.findIndex(s => s.key === key); return i > 0 ? STAGES[i - 1] : null; };
  const nextStage = key => { const i = STAGES.findIndex(s => s.key === key); return STAGES[i + 1] || null; };
  const stageOfKind = { REQ: 'inputs', OUT: 'outputs', VER: 'verification', VAL: 'validation' };
  /* Quality is always on the list and can't be removed */
  const approversFor = key => uniq(['LO', ...(S.cfg[key]?.approvers || [])]);
  const approveStage = key => {
    S.stages[key].status = 'Approved';
    S.stages[key].at = now();
    const nx = nextStage(key);
    if (nx && S.stages[nx.key].status === 'Planned') S.stages[nx.key].status = nx.openStatus || 'In Progress';
    log('approved stage', STAGE[key].name);
  };

  /* ---------------- Records ---------------- */
  const COLL = { REQ: 'inputs', OUT: 'outputs', VER: 'ver', VAL: 'val', HAZ: 'hazards', UN: 'needs', DCH: 'changes', FLG: 'flags' };
  const rec = id => { const c = COLL[prefix(id)]; return c ? (S[c] || []).find(r => r.id === id) || null : null; };
  const nextId = (pfx, list, width = 3) => {
    const max = list.reduce((m, r) => Math.max(m, parseInt(String(r.id).split('-')[1], 10) || 0), 0);
    return `${pfx}-${String(max + 1).padStart(width, '0')}`;
  };
  const routeOf = id => ({ REQ: `input/${id}`, OUT: `output/${id}`, VER: `ver/${id}`, VAL: `val/${id}`, HAZ: `risk/${id}`, UN: `coverage/${id}`, DCH: `change/${id}` }[prefix(id)] || null);
  const titleOf = r => r ? (r.stmt || r.title || r.hazard || '') : '';
  const editable = r => r && ['Planned', 'In Progress', 'Delayed'].includes(r.status);

  /* ---------------- Derived: links, coverage, traceability ---------------- */
  const activeInputs = () => S.inputs.filter(r => r.status !== 'Cancelled');
  const activeOutputs = () => S.outputs.filter(r => r.status !== 'Cancelled');
  const openFlags = id => S.flags.filter(f => f.status === 'Open' && (!id || f.target === id));
  const latest = p => (p && p.runs && p.runs.length ? p.runs[p.runs.length - 1] : null);
  /* Overall result: the decision on a protocol after its runs. A run added after the decision makes it out of date. */
  const resultOf = p => (p && p.result && p.result.n === (p.runs || []).length ? p.result : null);
  const outcomeOf = id => { const p = rec(id); if (!p) return null; const res = resultOf(p); return res ? res.outcome : latest(p) ? 'Pending' : 'Not run'; };
  const outsFor = reqId => activeOutputs().filter(o => o.inputs.includes(reqId));
  const verFor = reqId => S.ver.filter(p => p.inputs.includes(reqId));
  const verForOut = outId => S.ver.filter(p => p.outputs.includes(outId));
  const needInputs = n => uniq([...n.inputs, ...S.inputs.filter(i => i.src === n.id).map(i => i.id)]).filter(id => rec(id) && rec(id).status !== 'Cancelled');
  const needsForInput = reqId => S.needs.filter(n => needInputs(n).includes(reqId));
  const valForNeed = nId => S.val.filter(v => v.needs.includes(nId));
  const valForOut = outId => {
    const o = rec(outId);
    const ns = S.needs.filter(n => needInputs(n).some(i => o.inputs.includes(i))).map(n => n.id);
    return S.val.filter(v => v.needs.some(x => ns.includes(x)));
  };
  const inputRisks = r => uniq([...(r.risks || []), ...S.hazards.filter(h => h.origin === r.id).map(h => h.id)]);
  const hazCov = h => !h.mitigations.length ? 'None' : h.mitigations.every(m => rec(m)?.status === 'Approved') ? 'Mitigated' : 'Partial';
  const hazStage = h => (prefix(h.origin) === 'OUT' ? 'Design Outputs' : 'Design Inputs');
  const needCov = n => {
    const os = valForNeed(n.id).map(v => resultOf(v)?.outcome);
    return os.includes('Pass') ? 'Validated' : os.includes('Conditional') ? 'Conditional' : 'Missing evidence';
  };

  const chain = (need, ins) => {
    const outs = activeOutputs().filter(o => o.inputs.some(i => ins.includes(i))).map(o => o.id);
    const haz = S.hazards.filter(h => ins.includes(h.origin) || outs.includes(h.origin) || ins.some(i => (rec(i).risks || []).includes(h.id))).map(h => h.id);
    const ver = S.ver.filter(p => p.inputs.some(i => ins.includes(i))).map(p => p.id);
    const val = need ? valForNeed(need).map(v => v.id) : [];
    const gaps = [];
    ins.forEach(i => {
      const r = rec(i);
      if (r.noOutput) return;
      if (!outsFor(i).length) gaps.push({ t: `${i} has no design output`, go: 'outputs-linking' });
      if (!verFor(i).length) gaps.push({ t: `${i} has no verification protocol`, go: 'vv/ver' });
    });
    ver.forEach(p => {
      const l = latest(rec(p));
      if (!l) gaps.push({ t: `${p} not executed`, go: `ver/${p}` });
      else if (l.outcome === 'Fail' && !l.disposition) gaps.push({ t: `${p} failed without a disposition`, go: `ver/${p}` });
    });
    if (need && needCov(rec(need)) === 'Missing evidence') gaps.push({ t: `No validation evidence for ${need}`, go: val[0] ? `val/${val[0]}` : `coverage/${need}` });
    haz.forEach(h => { if (hazCov(rec(h)) === 'None') gaps.push({ t: `${h} has no mitigating output`, go: `risk/${h}` }); });
    const all = [...ins, ...outs, ...ver, ...val];
    const status = gaps.length ? 'Gap'
      : all.every(x => rec(x).status === 'Approved') && ver.every(p => resultOf(rec(p))?.outcome === 'Pass') ? 'Completed' : 'In Progress';
    return { need, ins, haz, outs, ver, val, gaps, status };
  };
  const chains = () => {
    const used = new Set();
    const rows = S.needs.map(n => { const ins = needInputs(n); ins.forEach(i => used.add(i)); return chain(n.id, ins); });
    activeInputs().filter(i => !used.has(i.id)).forEach(i => rows.push(chain('', [i.id])));
    return rows;
  };
  const allGaps = () => {
    const seen = new Map();
    chains().forEach(c => c.gaps.forEach(g => { if (!seen.has(g.t)) seen.set(g.t, g); }));
    return [...seen.values()];
  };

  /* ---------------- Review workflow (shared by every record type) ---------------- */
  const signed = (r, k) => (r.signs || []).some(s => s.who === k);
  const pendingOf = r => (r.review ? r.review.required.filter(k => !signed(r, k)) : []);
  const READY = {}; // per record prefix: r → [missing items]
  const readyFor = (pfx, fn) => { READY[pfx] = fn; };
  const missing = r => (READY[prefix(r.id)] ? READY[prefix(r.id)](r) : []);
  const submitRec = r => {
    r.status = 'Under Review';
    r.review = { required: approversFor(stageOfKind[prefix(r.id)]), by: V.me, at: now() };
    r.signs = [];
    delete r.returned;
    log('submitted for review', r.id);
  };
  const signRec = (r, meaning, label = r.id, onDone) => {
    r.signs.push({ who: V.me, meaning, at: now() });
    log(`signed (${meaning})`, label);
    if (!pendingOf(r).length) {
      r.status = 'Approved';
      r.approvedAt = now();
      log('approved', label);
      toast(`${label} approved`, { sub: 'All required signatures recorded', kind: 'ok' });
      if (onDone) onDone();
    } else {
      toast(`Signed ${label}`, { sub: `Waiting on ${andJoin(pendingOf(r).map(pname))}` });
    }
  };
  const rejectRec = (r, text, label = r.id) => {
    r.status = 'In Progress';
    r.review = null;
    r.signs = [];
    (r.comments ||= []).push({ who: V.me, at: now(), text, kind: 'Returned' });
    r.returned = { by: V.me, at: now(), text };
    log('returned for rework', label, text);
  };
  const withdrawRec = (r, label = r.id) => { r.status = 'In Progress'; r.review = null; r.signs = []; log('withdrew from review', label); };

  /* ---------------- Primitives ---------------- */
  const da = (o = {}) => Object.entries(o).filter(([, v]) => v != null).map(([k, v]) => ` data-${k}="${esc(v)}"`).join('');
  const av = (k, s = 28) => isP(k)
    ? `<span class="av" title="${esc(pname(k))} · ${esc(prole(k))}" style="background:${P[k][2]};width:${s}px;height:${s}px;font-size:${Math.round(s * 0.39)}px">${k}</span>`
    : `<span class="av" style="background:#9a9aa3;width:${s}px;height:${s}px;font-size:${Math.round(s * 0.39)}px">EX</span>`;
  const who = (k, sub) => `<div class="who">${av(k)}<div><b>${esc(pname(k))}${k === V.me ? ' <span class="you">you</span>' : ''}</b><small>${sub ?? esc(prole(k))}</small></div></div>`;
  const ST = { Approved: 'approved', Completed: 'completed', 'Under Review': 'review', 'In Review': 'review', 'In Approval': 'approval', 'In Progress': 'progress', Delayed: 'delayed', Planned: 'planned', Cancelled: 'cancelled', Pass: 'pass', Fail: 'fail', Conditional: 'cond', Gap: 'fail', Open: 'open', Issued: 'approved', Superseded: 'planned', Rejected: 'fail', Waived: 'planned', 'Not run': 'planned', Pending: 'delayed', Ready: 'approved', Hold: 'fail', Frozen: 'approved',
    /* Design Transfer record and MRC line states */
    'MRC in progress': 'progress', Rework: 'delayed', 'Under review': 'review', 'Review completed': 'completed', 'Under approval': 'approval', 'Awaiting Verification': 'review', Verified: 'approved', Blocked: 'fail' };
  const st = (s, sm) => `<span class="st ${ST[s] || 'planned'} ${sm ? 'sm' : ''}">${esc(s)}</span>`;
  const ID_CLS = { HAZ: 'haz', UN: 'un', OUT: 'out', VER: 'ver', VAL: 'val', DOC: 'doc' };
  const idc = x => {
    const cls = ID_CLS[prefix(x)] || '';
    const r = routeOf(x);
    return r && rec(x) ? `<a class="id ${cls}" href="#${r}" data-id="${esc(x)}">${esc(x)}</a>` : `<span class="id ${cls}" data-id="${esc(x)}">${esc(x)}</span>`;
  };
  const ids = (arr, empty = '<span class="muted">—</span>') => (arr && arr.length ? `<div class="row">${arr.map(idc).join('')}</div>` : empty);
  const dotC = { Pass: 'var(--ok)', Fail: 'var(--red)', Conditional: 'var(--amber)', 'Not run': 'var(--faint)' };
  const outcomeDot = o => (o ? `<span title="${esc(o)}" class="odot" style="background:${dotC[o] || 'var(--faint)'}"></span>` : '');
  const vchips = arr => (arr.length ? `<div class="row">${arr.map(x => `${idc(x)}${outcomeDot(outcomeOf(x))}`).join('')}</div>` : '<span class="muted">—</span>');
  const tag = (t, cls = '', icon) => `<span class="tag ${cls}">${icon ? ic(icon) : ''}${t}</span>`;
  const banner = (html, cls = '', icon = 'risk', action = '') => `<div class="banner ${cls}">${ic(icon)}<span>${html}</span>${action}</div>`;
  const head = (title, sub, actions = '', crumb = '') => `
    ${crumb ? `<div class="crumb">${crumb}</div>` : ''}
    <div class="head"><div><h1>${title}</h1><div class="sub">${sub}</div></div><div class="actions">${actions}</div></div>`;
  const card = (title, body, extra = '', desc = '', cls = '') => `
    <section class="card ${cls}">${title ? `<div class="ch"><div><h3>${title}</h3>${desc ? `<div class="desc">${desc}</div>` : ''}</div>${extra}</div>` : ''}${body}</section>`;
  const ro = (label, value, o = {}) => `
    <div class="f ${o.full ? 'full' : ''}"><label>${label}${o.req ? '<span class="req">*</span>' : ''}${o.lab || ''}</label>
      <div class="v ${o.cls || ''}">${value || '<span class="ph">—</span>'}</div>
      ${o.hint ? `<div class="hint ${o.hintCls || ''}">${o.hint}</div>` : ''}</div>`;
  const chk = (state, t, sub) => `<li class="${state === 'bad' ? 'bad' : ''}"><span class="dot ${state}">${ic(state === 'ok' ? 'check' : state === 'bad' ? 'x' : 'clock')}</span><div>${t}${sub ? `<small>${sub}</small>` : ''}</div></li>`;
  const checks = list => `<ul class="checks">${list.map(c => chk(...c)).join('')}</ul>`;
  const meter = (pct, cls = '') => `<div class="meter ${cls}"><i style="width:${Math.max(0, Math.min(100, pct))}%"></i></div>`;
  const fileRow = (icon, name, sub, end = 'lock') => `<div class="file"><span class="ic">${ic(icon)}</span><div><b>${name}</b><small>${sub}</small></div>${ic(end, 'end')}</div>`;
  const manifest = (k, when, meaning) => `<div class="manifest">${av(k, 26)}<div><b>${esc(pname(k))}</b> · ${esc(prole(k))}<br><span class="muted">${when} · Meaning: ${esc(meaning)}</span></div>${ic('pen', 'right')}</div>`;
  /* The risk management file linked in the plan's governing plans, or '' */
  const rmf = () => (S.plan.governing.find(g => /risk management/i.test(g.title)) || {}).ref || '';
  const empty = (t, action = '') => `<div class="empty">${t}${action ? `<div style="margin-top:12px">${action}</div>` : ''}</div>`;
  const kv = pairs => `<dl class="kv">${pairs.map(([a, b]) => `<dt>${a}</dt><dd>${b}</dd>`).join('')}</dl>`;

  /* Action button. g = capability name or need(ok, why, who). A blocked
     button stays clickable and explains why (with an "Act as" shortcut). */
  const btn = (label, icon, kind = '', act = '', data = {}, g = null) => {
    const d = gateOf(g);
    const attrs = d
      ? `data-deny="${esc(d.why)}"${d.who ? ` data-deny-who="${d.who}"` : ''} aria-disabled="true" title="${esc(d.why)}"`
      : act ? `data-act="${act}"${da(data)}` : '';
    return `<button type="button" class="btn ${kind} ${d ? 'off' : ''}" ${attrs}>${icon ? ic(icon) : ''}${label}</button>`;
  };
  const go = (label, icon, kind, route) => `<a class="btn ${kind}" href="#${route}">${icon ? ic(icon) : ''}${label}</a>`;
  const actAs = k => (k && k !== V.me && isP(k) ? `<button type="button" class="link small actas" data-act="me.set" data-k="${k}">Act as ${esc(firstName(k))}</button>` : '');
  /* Segmented filter */
  const seg = (items, on, act, data = {}) => `<div class="seg">${items.map(([t, c, v]) => `<button type="button" class="${v === on ? 'on' : ''}" data-act="${act}" data-v="${esc(v)}"${da(data)}>${t}${c != null ? ` <span class="c">${c}</span>` : ''}</button>`).join('')}</div>`;
  /* Search field. cls 'mini' renders it as an icon button that expands
     on focus and stays open while it holds a query. */
  const searchBox = (id, value, ph, act, cls = '') => `<label class="search ${cls}" title="${esc(ph)}">${ic('search')}<input id="${id}" type="search" value="${esc(value)}" placeholder="${esc(ph)}" aria-label="${esc(ph)}" data-input="${act}" autocomplete="off"></label>`;
  const toggle = (on, act, data = {}, g) => {
    const d = gateOf(g);
    return `<button type="button" class="toggle ${on ? 'on' : ''}" role="switch" aria-checked="${!!on}" ${d ? `data-deny="${esc(d.why)}"${d.who ? ` data-deny-who="${d.who}"` : ''}` : `data-act="${act}"${da(data)}`}></button>`;
  };

  /* ---------------- Form controls ---------------- */
  const E = (key, name) => (V.err && V.err.key === key ? V.err.f[name] || '' : '');
  const fld = (label, control, o = {}) => `<div class="f ${o.full ? 'full' : ''}"><label>${label}${o.req ? '<span class="req">*</span>' : ''}${o.lab || ''}</label>${control}${o.err ? `<div class="hint err">${esc(o.err)}</div>` : o.hint ? `<div class="hint">${o.hint}</div>` : ''}</div>`;
  const inp = (name, val = '', o = {}) => `<input class="in ${o.err ? 'err' : ''} ${o.cls || ''}" name="${name}" value="${esc(val)}" type="${o.type || 'text'}" ${o.ph ? `placeholder="${esc(o.ph)}"` : ''} ${o.id ? `id="${o.id}"` : ''} ${o.attrs || ''} autocomplete="off">`;
  const txa = (name, val = '', o = {}) => `<textarea class="in ta ${o.err ? 'err' : ''}" name="${name}" rows="${o.rows || 3}" ${o.ph ? `placeholder="${esc(o.ph)}"` : ''}>${esc(val)}</textarea>`;
  const sel = (name, options, val, o = {}) => `<select class="in ${o.err ? 'err' : ''} ${o.cls || ''}" name="${name}" ${o.attrs || ''}>${o.blank != null ? `<option value="">${esc(o.blank)}</option>` : ''}${options.map(op => {
    const [v, l] = Array.isArray(op) ? op : [op, op];
    return `<option value="${esc(v)}" ${String(v) === String(val ?? '') ? 'selected' : ''}>${esc(l)}</option>`;
  }).join('')}</select>`;
  const radios = (name, options, val, cls = '') => `<div class="opts ${cls}">${options.map(([v, l, sub]) => `<label class="opt"><input type="radio" name="${name}" value="${esc(v)}" ${v === val ? 'checked' : ''} data-reflect><span class="r"></span><div>${l}${sub ? `<small>${sub}</small>` : ''}</div></label>`).join('')}</div>`;
  const checkbox = (name, label, sub, on) => `<label class="opt"><input type="checkbox" name="${name}" value="1" ${on ? 'checked' : ''}><span class="r box"></span><div>${label}${sub ? `<small>${sub}</small>` : ''}</div></label>`;
  /* Multi-select list; items: [value, html, disabled?] */
  const picks = (name, items, selected = [], o = {}) => items.length
    ? `<div class="picks ${o.err ? 'err' : ''}" style="${o.h ? `max-height:${o.h}px` : ''}">${items.map(([v, h, dis]) => `<label class="pick ${dis ? 'dis' : ''}" ${dis ? `title="${esc(dis === true ? 'Locked' : dis)}"` : ''}><input type="checkbox" name="${name}[]" value="${esc(v)}" ${selected.includes(v) ? 'checked' : ''} ${dis ? 'disabled' : ''}><span class="cbx"></span><span class="pt">${h}</span></label>`).join('')}</div>`
    : '<div class="empty small">Nothing to pick yet</div>';
  const personOpts = (keys = Object.keys(P)) => keys.map(k => [k, `${pname(k)} · ${prole(k)}`]);
  /* Submit button for a modal or inline form (role-gated) */
  const sbtn = (label, icon, kind = 'dark', g = null) => {
    const d = gateOf(g);
    return d ? btn(label, icon, kind, '', {}, d) : `<button type="submit" class="btn ${kind}">${icon ? ic(icon) : ''}${label}</button>`;
  };
  const formVals = form => {
    const o = {};
    for (const [k, v] of new FormData(form)) {
      if (k.endsWith('[]')) (o[k.slice(0, -2)] ||= []).push(v);
      else o[k] = typeof v === 'string' ? v.trim() : v;
    }
    form.querySelectorAll('[name$="[]"]').forEach(el => { o[el.name.slice(0, -2)] ||= []; });
    return o;
  };

  /* ---------------- Registries ---------------- */
  const VIEWS = {}, ACT = {}, FORM = {}, MODALS = {}, DRAWERS = {}, ALIAS = {};
  const view = (name, fn, nav, title) => { VIEWS[name] = { fn, nav, title }; };
  const act = (name, fn) => { ACT[name] = fn; };
  const form = (name, fn) => { FORM[name] = fn; };
  const modalView = (kind, fn) => { MODALS[kind] = fn; };
  const drawerView = (kind, fn) => { DRAWERS[kind] = fn; };
  const alias = (screenId, route, init) => { ALIAS[screenId] = { route, init }; };
  const open = (kind, data = {}) => { V.modal = { kind, ...data }; V.err = null; };
  const close = () => { V.modal = null; V.err = null; };

  /* ---------------- Modal / drawer frames ---------------- */
  const modal = ({ form: fkey, title, sub = '', body, foot, wide, fid, attrs = '' }) => `
    <div class="scrim" data-act="close"></div>
    <form class="modal ${wide ? 'wide' : ''}" data-form="${fkey}" ${fid ? `data-fid="${esc(fid)}"` : ''} novalidate ${attrs}>
      <div class="dh"><div class="row"><h2>${title}</h2><button type="button" class="x" data-act="close" aria-label="Close">${ic('x')}</button></div>${sub ? `<div class="small muted" style="margin-top:4px">${sub}</div>` : ''}</div>
      <div class="db">${body}</div>
      <div class="df">${foot}</div>
    </form>`;
  const foot = (note, submit) => `<span class="small muted">${note || ''}</span><span class="sp"></span>${btn('Cancel', '', 'ghost', 'close')}${submit}`;
  const drawer = ({ head: h, body, foot: ft = '', wide }) => `
    <div class="scrim light" data-act="drawer.close"></div>
    <aside class="drawer ${wide ? 'wide' : ''}">
      <div class="dh">${h}</div>
      <div class="db">${body}</div>
      ${ft ? `<div class="df">${ft}</div>` : ''}
    </aside>`;
  const xbtn = (actName = 'drawer.close') => `<button type="button" class="x" data-act="${actName}" aria-label="Close">${ic('x')}</button>`;

  /* E-signature (21 CFR Part 11 style). No password is stored or checked.
     Shows only what the signer does: meaning, password, their own manifestation.
     Who else has signed is on the main screen, not here. */
  const openSign = ({ title, sub = '', meaning = 'Approval', meanings = ['Approval', 'Review', 'Responsibility'], note = '', minimal = false, onSign }) => {
    V.modal = { kind: 'sign', title, sub, meaning, meanings, note, minimal, onSign };
    V.err = null;
  };
  modalView('sign', m => modal({
    form: 'sign', title: m.title, sub: m.sub,
    body: `
      <div class="stackv">
        ${fld('Meaning of signature', sel('meaning', m.meanings.map(x => [x, x === 'Approval' ? 'Approval — I approve this record' : x === 'Review' ? 'Review — I have reviewed this record' : x === 'Responsibility' ? 'Responsibility — I am responsible for this content' : x]), m.meaning))}
        ${fld('Enter your password to sign', inp('pw', '', { type: 'password', err: E('sign', 'pw'), ph: 'Password', attrs: 'autofocus' }), { req: 1, err: E('sign', 'pw') })}
        ${m.minimal ? '' : `<div class="manifest">${av(V.me, 26)}<div><b>${esc(pname(V.me))}</b> · ${esc(prole(V.me))}<br><span class="muted">${dt(now())} · ${esc(m.meaning)}</span>${m.note ? `<div class="small" style="margin-top:4px">${m.note}</div>` : ''}</div></div>`}
      </div>`,
    foot: foot('21 CFR Part 11 electronic signature', sbtn('Sign', 'pen'))
  }));
  form('sign', v => {
    if (!v.pw) return { pw: 'Enter your password to sign.' };
    const m = V.modal;
    close();
    m.onSign(v.meaning || m.meaning);
  });

  /* Generic one-field prompt (reasons, comments, justifications) */
  const prompt = ({ title, sub = '', label, value = '', ph = '', submit = 'Save', icon = 'check', note = '', optional = false, onOk, extra = '' }) => {
    V.modal = { kind: 'prompt', title, sub, label, value, ph, submit, icon, note, optional, onOk, extra };
    V.err = null;
  };
  modalView('prompt', m => modal({
    form: 'prompt', title: m.title, sub: m.sub,
    body: `<div class="stackv">${fld(m.label, txa('text', m.value, { ph: m.ph, err: E('prompt', 'text') }), { req: !m.optional, err: E('prompt', 'text') })}${m.extra}</div>`,
    foot: foot(m.note, sbtn(m.submit, m.icon))
  }));
  form('prompt', v => {
    const m = V.modal;
    if (!m.optional && !v.text) return { text: 'This field is required.' };
    close();
    m.onOk(v.text, v);
  });
  /* Confirm dialog */
  const confirmBox = ({ title, body, ok = 'Confirm', icon = 'check', kind = 'dark', onOk }) => { V.modal = { kind: 'confirm', title, body, ok, icon, okKind: kind, onOk }; };
  modalView('confirm', m => modal({ form: 'confirm', title: m.title, body: `<p class="prose">${m.body}</p>`, foot: foot('', sbtn(m.ok, m.icon, m.okKind)) }));
  form('confirm', () => { const m = V.modal; close(); m.onOk(); });

  /* ---------------- Shared review panel ---------------- */
  /* approvalPanel(record, {label, blocked, onApproved}) — shows who must sign, sign / return buttons */
  const approvalCard = (r, o = {}) => {
    const label = o.label || r.id;
    const signAct = o.signAct || 'rec.sign';
    const data = o.data || { id: r.id };
    if (r.status === 'Approved') {
      return card('Approval', `<div class="stackv">${(r.signs || []).map(s => manifest(s.who, dt(s.at), s.meaning)).join('') || '<span class="muted">Approved</span>'}</div>`, tag('Locked', 'lockd', 'lock'));
    }
    if (!r.review) {
      const miss = missing(r);
      return card('Approval', `
        <p class="small muted" style="margin-bottom:12px">Not submitted. Approvers: ${andJoin(approversFor(stageOfKind[prefix(r.id)] || 'inputs').map(pname))}.</p>
        ${miss.length ? checks(miss.map(m => ['bad', m])) : checks([['ok', 'Required content complete']])}
        <div style="margin-top:12px">${btn('Submit for review', 'send', 'dark', o.submitAct || 'rec.submit', data, miss.length ? need(false, `Complete first: ${miss.join(', ')}`) : (o.submitGate || 'author'))}</div>`);
    }
    const blocked = o.blocked;
    const rows = r.review.required.map(k => {
      const s = (r.signs || []).find(x => x.who === k);
      const mine = k === V.me;
      return `<div class="sigrow">${who(k, s ? `${esc(s.meaning)} · ${dt(s.at)}` : esc(prole(k)))}
        <div class="row">${s ? st('Approved', 1) : mine
          ? btn('Sign', 'pen', 'sm dark', signAct, data, blocked ? need(false, blocked) : null) + btn('Return', 'undo', 'sm ghost', 'rec.reject', { id: r.id, label })
          : `${tag('Pending', 'amber')}${actAs(k)}`}</div></div>`;
    }).join('');
    return card('Approval', `${blocked ? banner(esc(blocked), 'red', 'flag') : ''}${rows}
      <div class="row" style="margin-top:12px"><span class="small muted">Submitted by ${esc(pname(r.review.by))} · ${d8(r.review.at)}</span><span class="sp"></span>${btn('Withdraw', 'undo', 'sm ghost', o.withdrawAct || 'rec.withdraw', data, 'author')}</div>`,
      st('Under Review', 1));
  };
  /* ---------------- Overall result (verification and validation protocols) ----------------
     The person deciding looks at every run and records whether the protocol succeeded.
     The result is the protocol's outcome for gates, coverage and traceability. */
  const RESULTS = {
    VER: [['Pass', 'Pass', 'Protocol successful'], ['Fail', 'Fail', 'Protocol not successful']],
    VAL: [['Pass', 'Pass', 'User needs met'], ['Conditional', 'Conditional', 'Met with findings · CAPA linked'], ['Fail', 'Fail', 'User needs not met']]
  };
  const resultBlocked = p => {
    const l = latest(p);
    if (p.status !== 'Approved') return 'Decided after the protocol is approved and run.';
    if (!l) return 'Execute at least one run first.';
    if (prefix(p.id) === 'VER' && l.outcome !== 'Pass' && !l.disposition) return `Run ${l.n} failed without a disposition. Quality records it first.`;
    return '';
  };
  const resultCard = p => {
    const res = resultOf(p);
    const l = latest(p);
    const blocked = resultBlocked(p);
    const editing = V.resEdit === p.id || (!res && !blocked);
    const counts = ['Pass', 'Conditional', 'Fail'].map(o => [o, p.runs.filter(r => r.outcome === o).length]).filter(x => x[1]);
    const evidence = l ? `${p.runs.length} run${p.runs.length > 1 ? 's' : ''} · ${counts.map(([o, n]) => `${n} ${o.toLowerCase()}`).join(' · ')} · latest run ${esc(l.outcome)}` : 'No runs yet';
    const stale = p.result && !res && l ? banner(`Runs changed after the result was recorded (now ${p.runs.length}, was ${p.result.n}). Decide again.`, 'info', 'info') : '';
    const decided = res ? `<div class="manifest">${st(res.outcome, 1)}<div><b>${esc(res.note)}</b><br><span class="muted">Decided by ${esc(pname(res.by))} · ${dt(res.at)} · based on ${res.n} run${res.n > 1 ? 's' : ''}</span></div></div>` : '';
    const formHtml = `<form data-form="res.save" data-fid="${p.id}" novalidate class="stackv">
        ${fld('Result', radios('outcome', RESULTS[prefix(p.id)], res ? res.outcome : '', RESULTS[prefix(p.id)].length > 2 ? 'row3' : 'row2'), { req: 1, err: E('res.save', 'outcome') })}
        ${fld('Conclusion', txa('note', res ? res.note : '', { rows: 2, ph: 'What the runs show, and why the protocol does or does not succeed', err: E('res.save', 'note') }), { req: 1, err: E('res.save', 'note') })}
        <div class="row"><span class="small muted">${evidence}</span><span class="sp"></span>${res ? btn('Cancel', '', 'ghost', 'res.cancel') : ''}${sbtn('Record result', 'check', 'dark', 'result')}</div>
      </form>`;
    const body = blocked && !res ? `<p class="small muted">${esc(blocked)}</p>`
      : editing ? `${stale}${formHtml}`
      : `${decided}<div class="small muted" style="margin-top:10px">${evidence}</div>`;
    const change = res && !editing && !blocked ? btn('Change', 'pen', 'sm ghost', 'res.edit', { id: p.id }, 'result') : '';
    return card('Overall result', body, change, 'Decide whether the protocol succeeded, based on all of its runs.');
  };
  act('res.edit', d => { V.resEdit = d.id; V.err = null; });
  act('res.cancel', () => { V.resEdit = null; V.err = null; });
  form('res.save', (v, d) => {
    const p = rec(d.fid);
    if (!p || resultBlocked(p) || !can('result')) return {};
    const l = latest(p);
    const e = {};
    if (!v.outcome) e.outcome = 'Choose a result.';
    else if (v.outcome === 'Pass' && l.outcome !== 'Pass') e.outcome = `Pass needs a passing latest run. Run ${l.n} is ${l.outcome}.`;
    else if (v.outcome === 'Conditional' && l.outcome === 'Fail') e.outcome = `Run ${l.n} failed. Choose Fail, or run the protocol again.`;
    if (!v.note) e.note = 'Write the conclusion.';
    if (Object.keys(e).length) return e;
    const changed = !!p.result;
    p.result = { outcome: v.outcome, note: v.note, by: V.me, at: now(), n: p.runs.length };
    V.resEdit = null;
    log(`${changed ? 'changed' : 'recorded'} the overall result (${v.outcome}) on`, p.id, v.note);
  });

  const comments = r => (r.comments && r.comments.length
    ? `<div>${r.comments.map(c => `<div class="msg">${av(c.who)}<div class="body"><div class="meta"><b>${esc(pname(c.who))}</b> · ${esc(c.kind || 'Comment')} · ${ago(c.at)}</div><p>${esc(c.text)}</p></div></div>`).join('')}</div>` : '');
  const historyList = id => {
    const items = S.audit.filter(a => a.target === id || (a.detail && String(a.detail).includes(id)));
    return items.length ? `<ul class="checks">${items.slice(0, 30).map(a => `<li><span class="dot wait">${ic('clock')}</span><div><b style="font-weight:600">${esc(pname(a.who))}</b> ${esc(a.action)} ${esc(a.target)}${a.detail ? `<small>${esc(a.detail)}</small>` : ''}<small>${dt(a.at)}</small></div></li>`).join('')}</ul>` : '<p class="small muted">No recorded activity yet.</p>';
  };

  /* Common record actions (inputs, outputs, protocols) */
  act('rec.submit', d => {
    const r = rec(d.id); const miss = missing(r);
    if (miss.length) { toast(`Complete first: ${miss.join(', ')}`, { kind: 'deny' }); return; }
    submitRec(r);
    toast(`${r.id} submitted for review`, { sub: `Waiting on ${andJoin(pendingOf(r).map(pname))}` });
  });
  act('rec.sign', d => {
    const r = rec(d.id);
    openSign({
      title: `Sign ${r.id}`, sub: `${esc(titleOf(r))} · ${PROJECT.code}`,
      note: pendingOf(r).length === 1 ? 'Last signature · approves and locks the record.' : '',
      onSign: meaning => signRec(r, meaning)
    });
  });
  act('rec.reject', d => {
    const r = rec(d.id);
    prompt({ title: `Return ${d.label || r.id} for rework`, label: 'Reason', ph: 'What needs to change before you can approve?', submit: 'Return for rework', icon: 'undo', note: 'Signatures collected so far are cleared',
      onOk: t => { const by = r.review?.by || firstDO(); rejectRec(r, t, d.label || r.id); toast(`${d.label || r.id} returned to ${pname(by)}`, { sub: 'Back in record entry for rework', who: by }); } });
  });
  act('rec.withdraw', d => { const r = rec(d.id); withdrawRec(r); toast(`${r.id} withdrawn from review`); });
  act('rec.status', (d, el) => { const r = rec(d.id); r.status = el.value; log(`set status to ${el.value}`, r.id); });

  /* ---------------- Toasts ---------------- */
  let tid = 0;
  const toast = (msg, o = {}) => {
    const t = { id: ++tid, msg, sub: o.sub, who: o.who, kind: o.kind || '' };
    V.toasts.push(t);
    if (V.toasts.length > 2) V.toasts = V.toasts.slice(-2); // keep only the latest few so they never bury the page
    drawToasts();
    setTimeout(() => { V.toasts = V.toasts.filter(x => x !== t); drawToasts(); }, o.ms || (o.who ? 5000 : 3000));
  };
  const drawToasts = () => {
    let el = document.querySelector('.toasts');
    if (!el) { el = document.createElement('div'); el.className = 'toasts'; el.setAttribute('aria-live', 'polite'); document.body.appendChild(el); }
    el.innerHTML = V.toasts.map(t => `<div class="toast ${t.kind}">${ic(t.kind === 'deny' ? 'lock' : t.kind === 'ok' ? 'check' : 'bell')}<div>${esc(t.msg)}${t.sub ? `<small>${esc(t.sub)}</small>` : ''}${t.who && t.who !== V.me && isP(t.who) ? `<button type="button" class="tl" data-act="me.set" data-k="${t.who}">Act as ${esc(pname(t.who))} · ${esc(prole(t.who))}</button>` : ''}</div></div>`).join('');
  };

  /* ---------------- Tasks waiting on a person ---------------- */
  const TASKS = [];
  const taskSource = fn => TASKS.push(fn);
  const tasksFor = k => TASKS.flatMap(fn => fn(k) || []);
  taskSource(k => [...S.inputs, ...S.outputs, ...S.ver, ...S.val]
    .filter(r => r.status === 'Under Review' && r.review && r.review.required.includes(k) && !signed(r, k))
    .map(r => ({ text: `Review and sign ${r.id}`, sub: titleOf(r), go: routeOf(r.id) })));

  /* ---------------- Shell ---------------- */
  const NAVROUTE = { dashboard: 'dashboard', planning: 'plan', inputs: 'inputs', outputs: 'outputs', verification: 'vv/ver', validation: 'vv/val', transfer: 'transfer', pms: 'pms', trace: 'trace', dhf: 'dhf', changes: 'changes', risk: 'risk', audit: 'audit' };
  const BADGES = {};
  const badge = (navKey, fn) => { BADGES[navKey] = fn; };
  /* Medtech mark: a medical plus made of two folded ribbons. The tab icon, assets/img/medtech-mark.svg, is the same artwork on a white tile so it shows on dark tabs */
  const LOGO = '<svg class="mark" viewBox="0 0 32 32" aria-hidden="true"><defs><linearGradient id="medtech-ribbon"><stop stop-color="#35b8e6"/><stop offset="1" stop-color="#4a7cf5"/></linearGradient></defs><path fill="#1c2756" d="M12 3a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2C19.7 8.2 16.5 10.5 12 11.5z"/><path fill="url(#medtech-ribbon)" d="M3 12C12.5 12 19.6 9 20 3C20 13 13.5 20 3 20a2 2 0 0 1-2-2v-4a2 2 0 0 1 2-2z"/><g transform="rotate(180 16 16)"><path fill="#1c2756" d="M12 3a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2C19.7 8.2 16.5 10.5 12 11.5z"/><path fill="url(#medtech-ribbon)" d="M3 12C12.5 12 19.6 9 20 3C20 13 13.5 20 3 20a2 2 0 0 1-2-2v-4a2 2 0 0 1 2-2z"/></g></svg>';
  /* Platform rail: the eQMS main sidebar, collapsed. It only shows where this module sits, so it is hidden from screen readers and takes no clicks */
  const RAIL = `<div class="prail" aria-hidden="true">${UI.platform.items.map(n => n === '|' ? '<i class="sp"></i>' : `<span class="${n[0] === UI.platform.on ? 'on' : ''}">${ic(n[1])}</span>`).join('')}</div>`;
  const side = navId => {
    const mine = tasksFor(V.me).length;
    return `<aside class="side">
    <a class="brand" href="#dashboard">${LOGO}<span class="brand-t"><b>${esc(UI.org)}</b><small>${esc(UI.title)}</small></span></a>
    <div class="proj"><span class="thumb"></span><div><b>${esc(PROJECT.short)}</b><small>${PROJECT.code}</small></div>${ic('updown')}</div>
    <nav class="nav">${UI.nav.map(n => {
      if (typeof n === 'string') return `<div class="lbl">${esc(n)}</div>`;
      const b = BADGES[n[0]] ? BADGES[n[0]]() : 0;
      const stg = STAGES.find(s => s.nav === n[0]);
      const sdot = stg ? `<span class="sdot ${stageOk(stg.key) ? 'ok' : ST[S.stages[stg.key].status] || ''}" title="${esc(S.waivers[stg.key] ? 'Waived' : S.stages[stg.key].status)}">${stageOk(stg.key) ? ic('check') : ''}</span>` : '';
      return `<a href="#${NAVROUTE[n[0]]}" class="${n[0] === navId ? 'on' : ''}" ${n[0] === navId ? 'aria-current="page"' : ''} title="${esc(n[1])}">${ic(n[2])}<span>${esc(n[1])}</span>${b ? `<span class="n">${b}</span>` : sdot}</a>`;
    }).join('')}</nav>
    <button type="button" class="side-foot me" data-act="menu" data-v="role" data-menu title="Switch role">
      ${av(V.me)}<div><small class="lbl2">Acting as</small><b style="font-weight:600">${esc(pname(V.me))}</b><small>${esc(prole(V.me))}${isDO(V.me) ? ' · Design Owner' : ''}</small></div>
      ${mine ? `<span class="badge" title="${mine} waiting on you">${mine}</span>` : ''}${ic('swap', 'right')}
    </button>
  </aside>`;
  };
  /* Top bar: where you are, what is waiting on you, and the signed-in person (follows the role switch) */
  const topbar = navId => {
    const mine = tasksFor(V.me).length;
    const here = UI.nav.find(n => n[0] === navId);
    const wait = mine ? `${mine} waiting on you` : 'Nothing is waiting on you';
    return `<header class="topbar">
    <div class="tb-path"><span>${esc(PROJECT.code)}</span>${here ? `<i>/</i><b>${esc(here[1])}</b>` : ''}</div>
    <a class="tb-bell" href="#dashboard" title="${wait}" aria-label="${wait}">${ic('bell')}${mine ? `<span class="badge">${mine}</span>` : ''}</a>
    <button type="button" class="tb-user" data-act="menu" data-v="user" data-menu title="Switch role" aria-haspopup="true" aria-expanded="${V.menu === 'user'}">
      <span class="tb-who"><b>${esc(pname(V.me))}</b><small>${esc(prole(V.me))}</small></span>${av(V.me)}
    </button>
  </header>`;
  };
  const roleMenu = (cls = '') => `<div class="menu role-menu ${cls}" data-menu>
    <div class="mh">Switch role · this tab only</div>
    ${Object.keys(P).map(k => { const n = tasksFor(k).length; return `<button type="button" class="mi ${k === V.me ? 'on' : ''}" data-act="me.set" data-k="${k}">${av(k, 26)}<div><b>${esc(pname(k))}</b><small>${esc(prole(k))}${isDO(k) ? ' · Design Owner' : ''}</small></div>${n ? `<span class="badge">${n}</span>` : ''}</button>`; }).join('')}
    <div class="mnote">Tip: open a second tab to work as two people at once. Changes sync between tabs.</div>
  </div>`;
  const MENUS = { role: () => roleMenu(), user: () => roleMenu('from-top') };
  const menuView = (name, fn) => { MENUS[name] = fn; };
  /* A floating panel over every page: the demo data panel */
  let panel = () => '';
  const panelView = fn => { panel = fn; };

  /* Screen tour bar */
  const SCREENS = UI.screens;
  /* ---------------- Render loop ---------------- */
  let app;
  const fieldKey = (el) => {
    const f = el.closest('form[data-form]');
    if (!f) return null;
    return `${f.dataset.form}|${f.dataset.fid || ''}|${el.name}${el.type === 'checkbox' || el.type === 'radio' ? `|${el.value}` : ''}`;
  };
  /* Keep what the user typed (only edited fields) across re-renders */
  const snapshot = () => {
    const out = {};
    if (!app) return out;
    app.querySelectorAll('form[data-form] [name]').forEach(el => {
      const k = fieldKey(el);
      if (!k || el.type === 'password') return;
      if (el.type === 'checkbox' || el.type === 'radio') { if (el.checked !== el.defaultChecked) out[k] = el.checked; }
      else if (el.tagName === 'SELECT') { const def = [...el.options].find(o => o.defaultSelected); if (el.value !== (def ? def.value : el.options[0]?.value)) out[k] = el.value; }
      else if (el.value !== el.defaultValue) out[k] = el.value;
    });
    return out;
  };
  const restore = snap => {
    if (!Object.keys(snap).length) return;
    app.querySelectorAll('form[data-form] [name]').forEach(el => {
      const k = fieldKey(el);
      if (!(k in snap)) return;
      if (el.type === 'checkbox' || el.type === 'radio') el.checked = snap[k]; else el.value = snap[k];
    });
  };
  const reflectAll = () => app.querySelectorAll('[data-reflect]:checked').forEach(reflect);
  const reflect = el => { const f = el.closest('form'); if (f) f.setAttribute(`data-v-${el.name}`, el.value); };

  const render = () => {
    if (!app) return;
    const mainEl = app.querySelector('.main');
    const keep = { main: mainEl ? mainEl.scrollTop : 0, drawer: app.querySelector('.drawer .db')?.scrollTop || 0 };
    const snap = snapshot();
    const ae = document.activeElement;
    const focus = ae && ae.id && app.contains(ae) ? { id: ae.id, s: ae.selectionStart, e: ae.selectionEnd } : null;
    const v = VIEWS[V.route] || VIEWS.notfound;
    let out;
    try { out = v.fn(V.params) || {}; } catch (err) { console.error(err); out = { main: banner(`This screen hit an error: ${esc(err.message)}. Open the dashboard to continue.`, 'red') }; }
    let over = '';
    try {
      if (V.drawer && DRAWERS[V.drawer.kind]) over += DRAWERS[V.drawer.kind](V.drawer);
      if (V.modal && MODALS[V.modal.kind]) over += MODALS[V.modal.kind](V.modal);
    } catch (err) { console.error(err); over = ''; V.modal = null; }
    const navId = typeof v.nav === 'function' ? v.nav(V.params) : v.nav;
    app.innerHTML = `<div class="app">${RAIL}${side(navId)}${topbar(navId)}<main class="main">${out.main || ''}</main>${over}${V.menu && MENUS[V.menu] ? MENUS[V.menu]() : ''}</div>${panel()}`;
    document.body.classList.toggle('overlay', !!(V.modal || V.drawer));
    restore(snap);
    reflectAll();
    if (V.keepScroll) {
      const m = app.querySelector('.main'); if (m) m.scrollTop = keep.main;
      const d = app.querySelector('.drawer .db'); if (d) d.scrollTop = keep.drawer;
    }
    V.keepScroll = true;
    if (focus) { const el = document.getElementById(focus.id); if (el) { el.focus(); try { el.setSelectionRange(focus.s, focus.e); } catch { /* not a text field */ } } }
    else if (V.modal) { const f = app.querySelector('.modal [autofocus], .modal input:not([type=hidden]):not([type=radio]):not([type=checkbox]), .modal textarea'); if (f && !V.modalFocused) { f.focus(); V.modalFocused = true; } }
    if (!V.modal) V.modalFocused = false;
    if (out.after) out.after(app);
    const scr = SCREENS.find(s => s.id === V.screen);
    document.title = `${scr ? scr.title : v.title || 'Design Control'} · Design Control`;
  };
  const commit = () => { save(); render(); };

  /* ---------------- Router ---------------- */
  const parse = () => {
    let raw = '';
    try { raw = decodeURIComponent(location.hash.slice(1)); } catch { raw = location.hash.slice(1); }
    raw = raw || 'dashboard';
    V.modal = null; V.drawer = null; V.err = null; V.menu = null; V.idx = false; V.keepScroll = false;
    V.screen = SCREENS.some(s => s.id === raw) ? raw : null;
    const a = ALIAS[raw];
    const route = a ? a.route : raw;
    const [name, ...params] = route.split('/');
    V.route = VIEWS[name] ? name : 'notfound';
    V.params = params;
    if (a && a.init) a.init();
  };

  /* ---------------- Events ---------------- */
  const bind = () => {
    document.addEventListener('click', e => {
      if (V.idx && e.target.closest('[data-stop]') && !e.target.closest('a')) return;
      const t = e.target.closest('a[href], [data-act], [data-deny]');
      if (V.menu && !e.target.closest('[data-menu]')) { V.menu = null; if (!t) { render(); return; } }
      if (!t) return;
      if (t.matches('a[href]') && !t.dataset.act) { V.menu = null; return; }
      /* A form control nested inside a clickable row keeps its own behaviour */
      const ctl = e.target.closest('input, textarea, select, label, button, a, form');
      if (ctl && ctl !== t && t.contains(ctl)) return;
      if (t.dataset.deny != null) { e.preventDefault(); toast(t.dataset.deny, { who: t.dataset.denyWho, kind: 'deny' }); return; }
      const fn = ACT[t.dataset.act];
      if (!fn) return;
      e.preventDefault();
      const r = fn({ ...t.dataset }, t, e);
      if (r !== 'skip') commit();
    });
    document.addEventListener('submit', e => {
      const f = e.target.closest('form[data-form]');
      if (!f) return;
      e.preventDefault();
      const fn = FORM[f.dataset.form];
      if (!fn) return;
      const res = fn(formVals(f), { ...f.dataset }, f);
      if (res && typeof res === 'object') { V.err = { key: f.dataset.form, f: res }; render(); return; }
      V.err = null;
      f.reset();
      commit();
    });
    document.addEventListener('change', e => {
      const el = e.target;
      if (el.matches('[data-reflect]')) reflect(el);
      const a = el.dataset && el.dataset.change;
      if (a && ACT[a]) { const r = ACT[a]({ ...el.dataset }, el, e); if (r !== 'skip') commit(); }
    });
    document.addEventListener('input', e => {
      const el = e.target;
      const a = el.dataset && el.dataset.input;
      if (a && ACT[a]) { ACT[a]({ ...el.dataset }, el, e); render(); }
    });
    document.addEventListener('keydown', e => {
      if (e.key === 'Escape') {
        if (V.menu || V.idx) { V.menu = null; V.idx = false; render(); return; }
        if (V.modal) { close(); render(); return; }
        if (V.drawer) { ACT['drawer.close']({}); render(); return; }
      }
    });
    window.addEventListener('hashchange', () => { parse(); render(); });
    /* Another tab changed the data: pick it up */
    window.addEventListener('storage', e => {
      if (e.key !== KEY) return;
      const s = readStored();
      if (!s) return;
      replaceState(s);
      render();
      toast('Updated from another tab', { sub: S.audit[0] ? `${pname(S.audit[0].who)} ${S.audit[0].action} ${S.audit[0].target}` : '' });
    });
  };

  /* Built-in actions */
  act('close', () => close());
  act('drawer.close', () => {
    const back = V.drawer && V.drawer.back;
    V.drawer = null;
    if (back && location.hash.slice(1) !== back) { location.hash = back; return 'skip'; }
  });
  act('me.set', d => {
    if (!P[d.k]) return;
    setMe(d.k);
    V.menu = null;
    if (V.modal && V.modal.kind === 'sign') close();
    const n = tasksFor(d.k).length;
    toast(`Acting as ${pname(d.k)} · ${prole(d.k)}`, { sub: n ? `${n} item${n > 1 ? 's' : ''} waiting on you` : 'Nothing waiting on you', kind: 'ok' });
  });
  act('menu', d => { V.menu = V.menu === d.v ? null : d.v; });
  act('idx', () => { V.idx = true; });
  act('idx.close', (d, el, e) => { if (e.target.closest('[data-stop]')) return 'skip'; V.idx = false; });
  act('go', d => { location.hash = d.to; return 'skip'; });

  view('notfound', () => ({ main: `${head('Not found', 'This record or screen does not exist.')}${empty('Nothing here.', go('Back to the dashboard', 'grid', 'dark', 'dashboard'))}` }), '');

  /* Download a file built in the browser */
  const download = (name, text, type = 'text/plain') => {
    const url = URL.createObjectURL(new Blob([text], { type }));
    const a = document.createElement('a');
    a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };
  const csv = rows => rows.map(r => r.map(c => { const s = String(c ?? ''); return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; }).join(',')).join('\n');

  /* ---------------- Start ---------------- */
  const start = () => {
    app = document.getElementById('app');
    if (!app) return;
    bind();
    parse();
    render();
  };

  Object.assign(DC, {
    UI, S, V, P, PROJECT, STAGES, STAGE, CAPS, I, designOwners, isDO, firstDO,
    ic, esc, uniq, pname, prole, isP, firstName, listJoin, andJoin, prefix,
    now, today, d8, dt, ago, clone, save, resetState, replaceState, filt, setMe, log,
    can, deny, gateOf, need, stageDef, stageOk, prevStage, nextStage, approversFor, approveStage, stageOfKind,
    rec, nextId, routeOf, titleOf, editable,
    activeInputs, activeOutputs, openFlags, latest, resultOf, outcomeOf, outsFor, verFor, verForOut, needInputs, needsForInput, valForNeed, valForOut,
    inputRisks, hazCov, hazStage, needCov, chains, allGaps,
    signed, pendingOf, readyFor, missing, submitRec, signRec, rejectRec, withdrawRec,
    da, av, who, st, idc, ids, outcomeDot, vchips, tag, banner, head, card, ro, chk, checks, meter, fileRow, manifest, empty, kv,
    btn, go, actAs, seg, searchBox, toggle,
    E, fld, inp, txa, sel, radios, checkbox, picks, personOpts, sbtn, formVals,
    view, act, form, modalView, drawerView, alias, open, close, modal, foot, drawer, xbtn,
    openSign, prompt, confirmBox, approvalCard, resultCard, comments, historyList,
    toast, taskSource, tasksFor, badge, menuView, panelView, rmf, render, commit, download, csv, start
  });
})();
