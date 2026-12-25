/* ==========================================================
   Project dashboard (common module)
   Live stage track, compliance, gaps, what is waiting on the
   current role, milestones and recent activity.
   ========================================================== */
(() => {
  'use strict';
  const {
    S, V, P, PROJECT, STAGES, STAGE, ic, esc, pname, prole, d8, ago, stageOk, allGaps, hazCov,
    av, st, tag, head, card, chk, meter, btn, go, actAs, view, tasksFor, routeOf
  } = DC;

  const page = () => {
    const recs = [...S.inputs, ...S.outputs, ...S.ver, ...S.val].filter(r => r.status !== 'Cancelled');
    const appr = recs.filter(r => r.status === 'Approved').length;
    const gaps = allGaps();
    const openAI = Object.values(S.gates).flatMap(g => g.actions).filter(a => a.status !== 'Completed');
    const noMit = S.hazards.filter(h => hazCov(h) === 'None').length;
    const mine = tasksFor(V.me);
    const others = Object.keys(P).filter(k => k !== V.me).map(k => [k, tasksFor(k).length]).filter(([, n]) => n).sort((a, b) => b[1] - a[1]);
    const stageCard = (s, i) => {
      const pr = s.progress ? s.progress() : { done: 0, total: 0, label: '' };
      const status = S.waivers[s.key] ? 'Waived' : S.stages[s.key].status;
      const now = ['Open', 'In Progress', 'Under Review', 'In Review', 'In Approval'].includes(status);
      return `<a class="stage ${now ? 'now' : ''}" href="#${s.route}"><div class="k">Stage ${i + 1}</div><b>${s.name}</b>${st(status, 1)}${meter(pr.total ? pr.done / pr.total * 100 : 0, stageOk(s.key) ? 'ok' : 'acc')}<div class="d">${esc(pr.label)}</div></a>`;
    };
    return `${head(`${esc(PROJECT.name)} ${tag('Active', 'ok')}`, `<b>${PROJECT.code}</b> · New design · Project manager ${esc(pname(S.plan.roles.pm))}${P[S.plan.roles.reg] ? ` · Regulatory lead ${esc(pname(S.plan.roles.reg))}` : ''}`,
        go('Traceability', 'trace', '', 'trace') + btn('Raise design change', 'chg', 'dark', 'change.new', {}, 'change.raise'))}
      <div class="track">${STAGES.map(stageCard).join('')}</div>
      <div class="grid4" style="margin-top:14px">
        <div class="stat"><div class="k">${ic('check')}Compliance</div><div class="v">${recs.length ? Math.round(appr / recs.length * 100) : 0}% <small>${appr} of ${recs.length} records</small></div><div class="s">Approved records across inputs, outputs and protocols</div></div>
        <a class="stat ${gaps.length ? 'alert' : ''}" href="#traceability-gaps"><div class="k" style="${gaps.length ? 'color:var(--risk)' : ''}">${ic('risk')}Open gaps</div><div class="v">${gaps.length} <small>${gaps.length ? 'block a gate' : 'none'}</small></div><div class="s">From the live traceability matrix</div></a>
        <div class="stat"><div class="k">${ic('list')}Open action items</div><div class="v">${openAI.length} <small>${openAI.filter(a => a.status === 'Deferred').length} deferred</small></div><div class="s">From gate reviews</div></div>
        <a class="stat" href="#risk"><div class="k">${ic('shield')}Risk entries</div><div class="v">${S.hazards.length} <small>${noMit} without mitigation</small></div><div class="s">${S.riskSync ? `Synced to the risk module ${ago(S.riskSync)}` : 'Not synced yet'}</div></a>
      </div>
      <div style="display:grid;grid-template-columns:1.25fr 1fr;gap:14px;margin-top:14px">
        <div>
          ${card(`Waiting on you ${mine.length ? `<span class="badge">${mine.length}</span>` : ''}`, mine.length
            ? `<ul class="checks">${mine.slice(0, 8).map(t => `<li><span class="dot wait">${ic('clock')}</span><div style="flex:1"><a class="link" href="#${t.go}">${esc(t.text)}</a>${t.sub ? `<small>${esc(t.sub)}</small>` : ''}</div></li>`).join('')}</ul>${mine.length > 8 ? `<div class="small muted">+${mine.length - 8} more</div>` : ''}`
            : `<p class="prose">Nothing is waiting on ${esc(pname(V.me))} (${esc(prole(V.me))}).</p>`,
            `<span class="small muted">${esc(pname(V.me))} · ${esc(prole(V.me))}</span>`,
            others.length ? `Others: ${others.slice(0, 4).map(([k, n]) => `${esc(pname(k).split(' ')[0])} ${n}`).join(' · ')}` : '')}
          ${others.length ? `<div class="row" style="margin:8px 0 0">${others.slice(0, 5).map(([k, n]) => `<button type="button" class="tag type" data-act="me.set" data-k="${k}">${av(k, 18)} Act as ${esc(pname(k).split(' ')[0])} · ${n}</button>`).join('')}</div>` : ''}
          ${card('Gaps to close', gaps.length ? `<ul class="checks">${gaps.slice(0, 6).map(g => chk('bad', `<a href="#${g.go}">${esc(g.t)}</a>`)).join('')}</ul>${gaps.length > 6 ? `<div class="small muted">+${gaps.length - 6} more</div>` : ''}` : '<p class="prose">No gaps in the traceability matrix.</p>', `<a class="link small" href="#traceability-gaps">Open gap mode →</a>`)}
          ${card('Compliance by stage', STAGES.filter(s => s.key !== 'pms').map(s => { const p = s.progress(); return `
            <a href="#${s.route}" style="display:grid;grid-template-columns:190px 1fr 90px;gap:14px;align-items:center;padding:7px 0;font-size:14px">
              <span>${s.name}</span>${meter(p.total ? p.done / p.total * 100 : 0, p.done === p.total && p.total ? 'ok' : 'acc')}<span class="muted" style="text-align:right">${p.done} / ${p.total}</span></a>`; }).join(''),
            '', 'Computed from linked and approved record counts. Never entered by hand.')}
        </div>
        <div>
          ${card('Milestones', `<table class="tbl compact"><tbody>
            ${S.plan.milestones.map(m => `<tr><td>${esc(m.title)}</td><td>${av(m.owner, 24)}</td><td class="m">${d8(m.date)}</td><td>${st(m.status, 1)}</td></tr>`).join('')}
          </tbody></table>`, `<a class="link small" href="#plan">Plan →</a>`)}
          ${card('Recent activity', `<div>${S.audit.slice(0, 7).map(a => `<div class="msg" style="padding:10px 0">${av(a.who, 26)}<div class="body"><p style="font-size:14px"><b style="font-weight:600;color:var(--ink)">${esc(pname(a.who))}</b> ${esc(a.action)} ${routeOf(a.target) && DC.rec(a.target) ? `<a class="link" href="#${routeOf(a.target)}">${esc(a.target)}</a>` : esc(a.target)}</p><div class="meta" style="margin:2px 0 0">${ago(a.at)} · Audit log</div></div></div>`).join('')}</div>`, `<a class="link small" href="#audit">All →</a>`)}
        </div>
      </div>`;
  };
  view('dashboard', () => ({ main: page() }), 'dashboard', 'Project dashboard');
})();
