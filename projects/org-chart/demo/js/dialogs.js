"use strict";

/* ═════════════════════════════ Shared dialogs ═════════════════════════════
   User and department details, and assign/edit user. Used by more than one tab. */

const details = rows => `<dl class="details">${rows.map(([label, html, cls = ""]) => `<div class="${cls}"><dt>${esc(label)}</dt><dd>${html || '<span class="faint">None</span>'}</dd></div>`).join("")}</dl>`;
const userButton = (userId, extra = "") => `<button type="button" class="person" data-act="user-view" data-id="${esc(userId)}">${avatar(nameOf("users", userId), "xs")}<span>${esc(nameOf("users", userId))}</span>${extra}</button>`;
const primaryStar = `<span class="star" title="Primary position">${icon("star")}<span class="sr">Primary</span></span>`;

function userDialog({ id }) {
  const user = Logic.find(db.users, id);
  const rows = db.assignments.filter(a => a.userId === id)
    .sort((a, b) => Logic.isActive(b) - Logic.isActive(a) || b.primary - a.primary)
    .map(a => {
      const p = Logic.position(db, a.posId);
      return `<li><div><b>${esc(p.name)}</b><small>${esc(nameOf("departments", p.deptId))}, since ${dateText(a.start)}</small></div>
        ${Logic.isActive(a) ? chip(a.primary ? "Primary" : "Secondary", a.primary ? "blue" : "") : chip("Inactive", "red")}</li>`;
    }).join("");
  return {
    title: user.name,
    sub: esc(user.email),
    body: `<h3>Positions</h3>${rows ? `<ul class="rows">${rows}</ul>` : '<p class="faint">Not assigned to a position yet.</p>'}`,
    foot: button("Close", "close"),
  };
}

function departmentDialog({ id }) {
  const d = Logic.find(db.departments, id);
  const positions = db.positions.filter(p => p.deptId === id).sort((a, b) => a.level - b.level);
  const people = new Set(positions.flatMap(p => Logic.assignmentsOf(db, p.id).map(a => a.userId)));
  return {
    title: d.name,
    sub: esc(d.description),
    body: details([["Department code", codeChip(d.code)], ["People", String(people.size)]])
      + `<h3>Positions</h3><ul class="rows">${positions.map(p => {
        const n = Logic.assignmentsOf(db, p.id).length;
        return `<li><div><b>${esc(p.name)}</b><small>${esc(p.code)}, Level ${p.level}</small></div>${n ? chip(plural(n, "user")) : chip("Vacant", "red")}</li>`;
      }).join("")}</ul>`,
    foot: button("Close", "close"),
  };
}

act["user-view"] = el => openDialog(userDialog, { id: el.dataset.id });
act["dept-view"] = el => openDialog(departmentDialog, { id: el.dataset.id });

/* ───────────── Assign / edit user ─────────────
   ctx: { id } to edit, { posId, lock } to assign from a position. */

function assignDialog({ id, posId = "", lock = false }) {
  const a = id ? Logic.find(db.assignments, id) : null;
  const positions = [...db.positions].sort((x, y) => x.name.localeCompare(y.name)).map(p => ({ id: p.id, name: `${p.name} (${p.code})` }));
  const users = [...db.users].sort((x, y) => x.name.localeCompare(y.name));
  return {
    title: a ? "Edit assignment" : "Assign user to position",
    form: "assign",
    body: field("posId", "Position", `<select class="input" id="f-posId"${a || lock ? " disabled" : ' autofocus'}>${options(positions, a?.posId ?? posId, "Select position")}</select>`, { required: true })
      + field("userId", "User", `<select class="input" id="f-userId"${a || lock ? " autofocus" : ""}>${options(users, a?.userId, "Select user")}</select>`, { required: true })
      + `<p class="notice" id="assign-date"></p>
        <div class="field" data-field="primary" id="assign-primary"><label class="check"><input type="checkbox" id="f-primary"${a?.primary ? " checked" : ""}><span>Primary position<small>The user's main position for reporting. A user has one.</small></span></label><p class="error" id="e-primary" role="alert" hidden></p></div>`,
    foot: button("Cancel", "close") + button(a ? "Save changes" : "Assign user", "", { kind: "primary", type: "submit" }),
  };
}

const readAssign = dlg => ({ posId: $("#f-posId", dlg).value, userId: $("#f-userId", dlg).value, primary: $("#f-primary", dlg).checked });

function updateAssignDialog(dlg) {
  const form = readAssign(dlg);
  const a = dlg.ctx.id ? Logic.find(db.assignments, dlg.ctx.id) : null;
  const start = a && a.userId === form.userId ? a.start : Logic.today();
  $("#assign-date", dlg).innerHTML = `${icon("info")}<span>The user ${start < Logic.today() ? "has been" : "will be"} assigned to this position ${start < Logic.today() ? "since" : "effective from"} <b>${dateText(start)}</b>.</span>`;
  // A first position is made primary automatically, so there is nothing to choose.
  $("#assign-primary", dlg).hidden = !a && !(form.userId && Logic.primaryOf(db, form.userId));
  const conflict = a ? Logic.primaryConflict(db, a.id, form) : false;
  const note = $("#e-primary", dlg);
  note.hidden = !conflict;
  note.textContent = conflict ? `${nameOf("users", form.userId)} already has a primary position. Untick Primary position to save.` : "";
  $("[type=submit]", dlg).disabled = conflict;
}

function openAssign(ctx) {
  const dlg = openDialog(assignDialog, ctx);
  updateAssignDialog(dlg);
  dlg.addEventListener("change", () => updateAssignDialog(dlg));
}

submit.assign = (form, dlg) => {
  const values = readAssign(dlg);
  const { id } = dlg.ctx;
  if (!id && $("#assign-primary", dlg).hidden) values.primary = false;
  const result = id ? Logic.updateAssignment(db, id, values) : Logic.assign(db, values);
  if (!showResult(result, form)) return;
  dlg.close();
  if (result.unchanged) return;
  changed(id ? "Assignment updated." : `${nameOf("users", values.userId)} assigned to ${nameOf("positions", values.posId)}${result.primary ? " as their primary position" : ""}.`);
};
