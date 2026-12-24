/* ==========================================================
   Audit log (common module)
   Every action anyone takes, newest first. Filter by person
   or text, export CSV.
   ========================================================== */
(() => {
  'use strict';
  const { S, P, PROJECT, esc, pname, prole, dt, ago, av, head, btn, seg, searchBox, view, act, filt, empty, routeOf } = DC;
  const F = () => filt('audit', { q: '', who: '' });

  const page = () => {
    const f = F();
    const q = f.q.toLowerCase();
    const list = S.audit.filter(a => (!f.who || a.who === f.who) && (!q || [pname(a.who), a.action, a.target, a.detail].join(' ').toLowerCase().includes(q)));
    const tgt = t => { const r = routeOf(t); return r && DC.rec(t) ? `<a class="id" href="#${r}">${esc(t)}</a>` : `<b style="font-weight:600">${esc(t)}</b>`; };
    return `${head('Audit log', `<b>${PROJECT.code}</b> · ${S.audit.length} entries · append-only`, btn('Export CSV', 'dl', '', 'audit.export'))}
      <div class="toolbar">${searchBox('auq', f.q, 'Search actions, records or people…', 'audit.q')}
        <div class="select"><select data-change="audit.who" aria-label="Person"><option value="">Everyone</option>${Object.keys(P).map(k => `<option value="${k}" ${f.who === k ? 'selected' : ''}>${esc(pname(k))} · ${esc(prole(k))}</option>`).join('')}</select></div></div>
      ${list.length ? `<table class="tbl"><thead><tr><th>When</th><th>Who</th><th>Action</th><th>Detail</th></tr></thead><tbody>
        ${list.slice(0, 300).map(a => `<tr><td class="m" style="white-space:nowrap">${dt(a.at)}<div class="small">${ago(a.at)}</div></td><td><div class="row">${av(a.who, 24)} ${esc(pname(a.who))}</div></td><td>${esc(a.action)} ${tgt(a.target)}</td><td class="m">${esc(a.detail || '')}</td></tr>`).join('')}
      </tbody></table>` : empty('No entries match.')}`;
  };
  view('audit', () => ({ main: page() }), 'audit', 'Audit log');
  act('audit.q', (d, el) => { F().q = el.value; return 'skip'; });
  act('audit.who', (d, el) => { F().who = el.value; });
  act('audit.export', () => DC.download(`audit-${PROJECT.code}.csv`, DC.csv([['When (UTC)', 'Who', 'Role', 'Action', 'Target', 'Detail'], ...S.audit.map(a => [a.at, pname(a.who), prole(a.who), a.action, a.target, a.detail || ''])]), 'text/csv'));
})();
