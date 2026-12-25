/* ==========================================================
   Project dashboard (common module)
   Stage links, compliance, gaps, what is waiting on the
   current role, milestones and recent activity.
   ========================================================== */
(() => {
  'use strict';
  const {
    S, V, P, PROJECT, STAGES, esc, pname, d8, ago, stageOk, allGaps, hazCov, av,
    st, tag, head, meter, btn, go, view, tasksFor, routeOf
  } = DC;

  const page = () => {
    const recs = [...S.inputs, ...S.outputs, ...S.ver, ...S.val].filter(r => r.status !== 'Cancelled');
    const appr = recs.filter(r => r.status === 'Approved').length;
    const gaps = allGaps();
    const openAI = Object.values(S.gates).flatMap(g => g.actions).filter(a => a.status !== 'Completed');
    const noMit = S.hazards.filter(h => hazCov(h) === 'None').length;
    const mine = tasksFor(V.me);
    const others = Object.keys(P).filter(k => k !== V.me).map(k => [k, tasksFor(k).length]).filter(([, n]) => n).sort((a, b) => b[1] - a[1]);
    /* One quiet link per stage. Status is the dot; the detail is in the tooltip. */
    const stageLink = s => {
      const status = S.waivers[s.key] ? 'Waived' : S.stages[s.key].status;
      const ok = stageOk(s.key), now = !ok && status !== 'Planned';
      const label = s.key === 'pms' ? 'Post-market' : s.name.replace(/^Design /, '');
      const tip = [s.name, status, s.progress && s.progress().label].filter(Boolean).join(' · ');
      return `<a class="${ok ? 'ok' : now ? 'now' : ''}" href="#${s.route}" title="${esc(tip)}" aria-label="${esc(tip)}"${now ? ' aria-current="step"' : ''}>${esc(label)}</a>`;
    };
    /* Open layout: no cards. Sections are separated by space and one thin line. */
    const fig = (k, v, s, o = {}) => { const el = o.href ? 'a' : 'div'; return `<${el} class="fig ${o.cls || ''}"${o.href ? ` href="#${o.href}"` : ''} title="${esc(o.tip || '')}"><span class="k">${k}</span><b>${v}</b><small>${s}</small></${el}>`; };
    const sect = (title, body, link) => `<section><header><h3>${title}</h3>${link ? `<a class="link small" href="#${link[0]}">${link[1]} →</a>` : ''}</header>${body}</section>`;
    const more = n => n > 0 ? `<div class="small muted">+${n} more</div>` : '';
    return `${head(`${esc(PROJECT.name)} ${tag('Active', 'ok')}`, `<b>${PROJECT.code}</b> · New design · Project manager ${esc(pname(S.plan.roles.pm))}${P[S.plan.roles.reg] ? ` · Regulatory lead ${esc(pname(S.plan.roles.reg))}` : ''}`,
        go('Traceability', 'trace', '', 'trace') + btn('Raise design change', 'chg', 'dark', 'change.new', {}, 'change.raise'))}
      <nav class="stagenav" aria-label="Design stages">${STAGES.map(stageLink).join('')}</nav>
      <div class="dash">
        <div class="dash-figs">
          ${fig('Compliance', `${recs.length ? Math.round(appr / recs.length * 100) : 0}%`, `${appr} of ${recs.length} records approved`, { tip: 'Approved records across inputs, outputs and protocols' })}
          ${fig('Open gaps', gaps.length, gaps.length ? 'Block a gate' : 'None in the traceability matrix', { href: 'traceability-gaps', cls: gaps.length ? 'alert' : '', tip: 'From the live traceability matrix' })}
          ${fig('Open action items', openAI.length, `${openAI.filter(a => a.status === 'Deferred').length} deferred`, { tip: 'From gate reviews' })}
          ${fig('Risk entries', S.hazards.length, `${noMit} without mitigation`, { href: 'risk', tip: S.riskSync ? `Synced to the risk module ${ago(S.riskSync)}` : 'Not synced to the risk module yet' })}
        </div>
        <div class="dash-cols">
          <div>
            ${sect(`Waiting on you${mine.length ? ` <span class="badge">${mine.length}</span>` : ''}`, `${mine.length
              ? `<ul class="dash-list">${mine.slice(0, 8).map(t => `<li><a href="#${t.go}">${esc(t.text)}</a>${t.sub ? `<small>${esc(t.sub)}</small>` : ''}</li>`).join('')}</ul>${more(mine.length - 8)}`
              : '<p class="muted">Nothing is waiting on you.</p>'}
              ${others.length ? `<div class="dash-others"><span class="muted">Waiting on others</span>${others.slice(0, 5).map(([k, n]) => `<button type="button" data-act="me.set" data-k="${k}" title="Act as ${esc(pname(k))}" aria-label="Act as ${esc(pname(k))}, ${n} waiting">${av(k, 20)}${esc(pname(k).split(' ')[0])} <span class="muted">${n}</span></button>`).join('')}</div>` : ''}`)}
            ${sect('Gaps to close', gaps.length
              ? `<ul class="dash-list bad">${gaps.slice(0, 6).map(g => `<li><a href="#${g.go}">${esc(g.t)}</a></li>`).join('')}</ul>${more(gaps.length - 6)}`
              : '<p class="muted">No gaps in the traceability matrix.</p>', ['traceability-gaps', 'Open gap mode'])}
            ${sect('Compliance by stage', `<div title="Computed from linked and approved record counts. Never entered by hand.">${STAGES.filter(s => s.key !== 'pms').map(s => { const p = s.progress(); return `
              <a class="dash-prog" href="#${s.route}"><span>${s.name}</span>${meter(p.total ? p.done / p.total * 100 : 0, p.done === p.total && p.total ? 'ok' : 'acc')}<span class="muted">${p.done} / ${p.total}</span></a>`; }).join('')}</div>`)}
          </div>
          <div>
            ${sect('Milestones', S.plan.milestones.length
              ? S.plan.milestones.map(m => `<div class="dash-ms"><span>${esc(m.title)}</span><span class="muted">${d8(m.date)}</span>${st(m.status, 1)}${av(m.owner, 22)}</div>`).join('')
              : '<p class="muted">No milestones yet.</p>', ['plan', 'Plan'])}
            ${sect('Recent activity', S.audit.length
              ? S.audit.slice(0, 7).map(a => `<div class="dash-act">${av(a.who, 22)}<p><b>${esc(pname(a.who))}</b> ${esc(a.action)} ${routeOf(a.target) && DC.rec(a.target) ? `<a class="link" href="#${routeOf(a.target)}">${esc(a.target)}</a>` : esc(a.target)}</p><small>${ago(a.at)}</small></div>`).join('')
              : '<p class="muted">No activity yet.</p>', ['audit', 'All'])}
          </div>
        </div>
      </div>`;
  };
  view('dashboard', () => ({ main: page() }), 'dashboard', 'Project dashboard');
})();
