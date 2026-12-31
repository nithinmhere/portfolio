"use strict";

/* ═════════════════════════════ Tab 3: User Assignment ═════════════════════════════ */

function assignmentsToolbar() {
  const f = ui.assignments;
  const positions = [...db.positions].sort((a, b) => a.name.localeCompare(b.name));
  return `<label class="sr" for="asg-pos">Position</label><select class="input" id="asg-pos">${options(positions, f.posId, "All positions")}</select>`
    + searchField("asg-search", "Search assignments", f.q)
    + button("Assign user", "asg-new", { kind: "primary", iconName: "plus" });
}

function assignmentsBody() {
  const f = ui.assignments;
  const rows = Logic.searchAssignments(db, f);
  if (!rows.length) return emptyState("No assignments found", f.q || f.posId ? button("Clear filters", "asg-clear") : "");
  return `<div class="table-wrap"><table class="table">
    <thead><tr><th scope="col">User name</th><th scope="col">Position</th><th scope="col">Primary</th><th scope="col">Start date</th><th scope="col">Position assignment</th><th scope="col"><span class="sr">Actions</span></th></tr></thead>
    <tbody>${rows.map(a => {
      const p = Logic.position(db, a.posId);
      const who = `${nameOf("users", a.userId)}, ${p.name}`;
      const active = Logic.isActive(a);
      return `<tr>
        <td>${userButton(a.userId)}</td>
        <td>${esc(p.name)}<div class="sub">${esc(p.code)}</div></td>
        <td>${a.primary ? `<span class="is-primary">${icon("star")}Primary</span>` : '<span class="muted">Secondary</span>'}</td>
        <td class="num">${dateText(a.start)}</td>
        <td>${chip(active ? "Active" : "Inactive", active ? "green" : "red")}${active ? "" : `<div class="sub">Ended ${dateText(a.end)}</div>`}</td>
        <td class="actions">${iconButton(`Edit ${who}`, "asg-edit", "pen", a.id)}${iconButton(`Remove ${who}`, "asg-remove", "trash", a.id)}</td>
      </tr>`;
    }).join("")}</tbody></table></div>`;
}

act["asg-clear"] = () => { ui.assignments = { q: "", posId: "" }; render(); $("#asg-search").focus(); };
act["asg-new"] = () => openAssign({ posId: ui.assignments.posId });
act["asg-edit"] = el => openAssign({ id: el.dataset.id });
act["asg-remove"] = async el => {
  const a = Logic.find(db.assignments, el.dataset.id);
  const who = nameOf("users", a.userId);
  if (!a.primary && !await confirmBox({ title: "Remove assignment", text: `Remove ${who} from ${nameOf("positions", a.posId)}?`, ok: "Remove", danger: true })) return;
  const result = Logic.removeAssignment(db, a.id);
  if (result.error) return toast(result.error, "bad");
  changed(`${who} removed from ${nameOf("positions", a.posId)}.`);
};
