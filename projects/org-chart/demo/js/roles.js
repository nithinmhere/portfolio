"use strict";

/* ═════════════════════════════ Tab 2: Role Assignment ═════════════════════════════
   ui.roles.draft holds the ticks until they are saved. */

const byLevel = list => list.sort((a, b) => a.level - b.level || a.name.localeCompare(b.name));

function rolesState() {
  const r = ui.roles;
  if (!Logic.position(db, r.posId)) {
    r.posId = byLevel(Logic.searchPositions(db))[0]?.id ?? null; // the first position is selected on open
    r.draft = null;
  }
  const p = Logic.position(db, r.posId);
  if (p && !r.draft) {
    r.draft = [...p.roles];
    r.only = "";
    r.open = new Set(MODULES.filter((m, i) => (p.roles.length ? m.roles.some(role => p.roles.includes(role.id)) : i === 0)).map(m => m.id));
  }
  return { r, p };
}
function rolesChanged() {
  const { r, p } = rolesState();
  return Boolean(p) && (r.draft.length !== p.roles.length || r.draft.some(id => !p.roles.includes(id)));
}

function rolesBody() {
  const { r, p: selected } = rolesState();
  if (!selected) return emptyState("No positions found", button("Create position", "roles-create", { kind: "primary", iconName: "plus" }));

  const positions = byLevel(Logic.searchPositions(db, { q: r.q }));
  const list = positions.map(p => {
    const people = Logic.assignmentsOf(db, p.id).length;
    const on = p.id === selected.id;
    return `<li class="${on ? "on" : ""}">
      <button type="button" class="pick" id="pick-${p.id}" data-act="roles-pick" data-id="${p.id}"${on ? ' aria-current="true"' : ""}><b>${esc(p.name)}</b><small>${esc(p.code)}, Level ${p.level}, ${esc(nameOf("departments", p.deptId))}</small></button>
      <div class="pick-meta"><button type="button" class="tag ${people ? "green" : "red"}" data-act="roles-users" data-id="${p.id}" aria-label="${people ? plural(people, "active user") : "Vacant"}, ${esc(p.name)}">${people ? plural(people, "active user") : "Vacant"}</button><span>${plural(p.roles.length, "role")}</span></div>
    </li>`;
  }).join("");

  const needle = r.roleQ.trim().toLowerCase();
  const modules = MODULES.map(m => {
    const shown = m.roles.filter(role => !needle || `${m.name} ${role.name}`.toLowerCase().includes(needle));
    if (!shown.length) return "";
    const open = Boolean(needle) || r.open.has(m.id);
    const ticked = m.roles.filter(role => r.draft.includes(role.id)).length;
    return `<div class="module">
      <button type="button" class="module-head" id="mod-${m.id}" data-act="roles-module" data-id="${m.id}" aria-expanded="${open}">${icon("chevronRight")}<b>${esc(m.name)}</b><span class="tag ${ticked ? "blue" : ""}">${ticked ? `${ticked}/${m.roles.length}` : "No roles assigned"}</span></button>
      ${open ? `<div class="module-roles">${shown.map(role => `<label class="check"><input type="checkbox" id="role-${role.id}" data-role="${role.id}"${r.draft.includes(role.id) ? " checked" : ""}><span>${esc(role.name)}</span></label>`).join("")}</div>` : ""}
    </div>`;
  }).join("");

  const draftRoles = Logic.allRoles(MODULES).filter(role => r.draft.includes(role.id));
  if (!r.draft.includes(r.only)) r.only = "";
  const powers = Logic.authorities(MODULES, r.only ? [r.only] : r.draft);
  const dirty = rolesChanged();

  return `<div class="roles">
    <section class="pane" aria-labelledby="pane-1">
      <header><h3 id="pane-1">Select position</h3>${searchField("roles-q", "Search position", r.q)}</header>
      <div class="pane-body" data-scroll="positions">${list ? `<ul class="picks">${list}</ul>` : emptyState("No positions found")}</div>
    </section>
    <section class="pane" aria-labelledby="pane-2">
      <header><h3 id="pane-2">Assign module roles</h3>${searchField("roles-role-q", "Search role", r.roleQ)}</header>
      <div class="pane-body" data-scroll="modules">${modules || emptyState("No roles found")}</div>
    </section>
    <section class="pane" aria-labelledby="pane-3">
      <header><h3 id="pane-3">Assigned roles preview</h3>
        <label class="sr" for="roles-only">Show authorities of</label><select class="input" id="roles-only"${draftRoles.length ? "" : " disabled"}>${options(draftRoles, r.only, "All roles")}</select></header>
      <div class="pane-body pad" data-scroll="preview">
        <p class="preview-title"><b>${esc(selected.name)}</b> (${plural(draftRoles.length, "role")})</p>
        <div class="chips">${draftRoles.map(role => `<button type="button" class="chip press" id="only-${role.id}" data-act="roles-only" data-id="${role.id}" aria-pressed="${r.only === role.id}">${esc(role.name)}</button>`).join("") || '<span class="faint">No roles assigned. Tick a role to see what it allows.</span>'}</div>
        <h4>Inherited authorities <span class="tag">${powers.length}</span></h4>
        <ul class="powers">${powers.map(name => `<li>${icon("check")}${esc(name)}</li>`).join("")}</ul>
      </div>
      <footer>${dirty ? '<span class="unsaved" role="status">Unsaved changes</span>' : ""}
        <button type="button" class="btn" id="roles-reset" data-act="roles-reset"${selected.roles.length || r.draft.length ? "" : " disabled"}>Reset roles</button>
        <button type="button" class="btn primary" id="roles-save" data-act="roles-save"${dirty ? "" : " disabled"}>${selected.roles.length ? "Update" : "Save"} role assignment</button></footer>
    </section>
  </div>`;
}

function positionUsersDialog({ id }) {
  const group = (title, active) => {
    const rows = Logic.assignmentsOf(db, id, active);
    return `<h3>${title} <span class="tag">${rows.length}</span></h3>` + (rows.length
      ? `<ul class="rows">${rows.map(a => `<li>${avatar(nameOf("users", a.userId), "xs")}<div><b>${esc(nameOf("users", a.userId))}</b><small>${dateText(a.start)}${active ? "" : ` to ${dateText(a.end)}`}</small></div>${active && a.primary ? chip("Primary", "blue") : ""}</li>`).join("")}</ul>`
      : '<p class="faint">None</p>');
  };
  return { title: "Assigned users", sub: esc(nameOf("positions", id)), body: group("Active", true) + group("Inactive", false), foot: button("Close", "close") };
}

act["roles-users"] = el => openDialog(positionUsersDialog, { id: el.dataset.id });
act["roles-create"] = () => { go("positions"); openPositionForm(); };
act["roles-pick"] = async el => {
  const { id } = el.dataset;
  if (id === ui.roles.posId) return;
  if (rolesChanged() && !await confirmBox({
    title: "Discard unsaved changes?",
    text: `The role changes for ${nameOf("positions", ui.roles.posId)} have not been saved.`,
    ok: "Discard changes", cancel: "Keep editing", danger: true,
  })) return;
  Object.assign(ui.roles, { posId: id, draft: null });
  renderBody();
};
act["roles-module"] = el => {
  const { open } = ui.roles;
  if (!open.delete(el.dataset.id)) open.add(el.dataset.id);
  renderBody();
};
act["roles-only"] = el => { ui.roles.only = ui.roles.only === el.dataset.id ? "" : el.dataset.id; renderBody(); };
act["roles-save"] = () => {
  const { r, p } = rolesState();
  const { added, removed } = Logic.saveRoles(db, p.id, r.draft);
  changed(`Roles saved for ${p.name}: ${[added && `${added} added`, removed && `${removed} removed`].filter(Boolean).join(", ")}.`);
  $("#main-root").focus({ preventScroll: true }); // the save button is now disabled
};
act["roles-reset"] = async () => {
  const { r, p } = rolesState();
  const saved = p.roles.length;
  if (!await confirmBox({
    title: "Reset roles",
    text: saved ? `Remove all ${plural(saved, "saved role")} from ${p.name}? This takes effect immediately.` : "Clear the roles you ticked?",
    ok: "Reset roles", danger: true,
  })) return;
  if (saved) Logic.saveRoles(db, p.id, []);
  r.draft = [];
  changed(saved ? `All roles removed from ${p.name}.` : "Ticked roles cleared.");
};

function rolesInput(el) {
  const r = ui.roles;
  if (el.id === "roles-q") r.q = el.value;
  else if (el.id === "roles-role-q") r.roleQ = el.value;
  else if (el.id === "roles-only") r.only = el.value;
  else if (el.dataset.role) r.draft = el.checked ? [...r.draft, el.dataset.role] : r.draft.filter(id => id !== el.dataset.role);
  else return;
  renderBody();
}
