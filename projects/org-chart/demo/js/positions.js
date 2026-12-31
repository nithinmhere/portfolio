"use strict";

/* ═════════════════════════════ Tab 1: Position Setup ═════════════════════════════ */

function positionsToolbar() {
  const f = ui.positions;
  const titles = [...db.titles].sort((a, b) => a.name.localeCompare(b.name));
  return button("Job titles", "titles-open")
    + `<label class="sr" for="pos-title">Job title</label><select class="input" id="pos-title">${options(titles, f.titleId, "All titles")}</select>`
    + searchField("pos-search", "Search positions", f.q)
    + button("Add position", "pos-new", { kind: "primary", iconName: "plus" });
}

// Two items, then "+n more" with the full list.
function shortList(items, html, act, id) {
  return items.slice(0, 2).map(html).join("")
    + (items.length > 2 ? `<button type="button" class="more" data-act="${act}" data-id="${esc(id)}" aria-haspopup="true">+${items.length - 2} more</button>` : "");
}
const roleNames = p => Logic.allRoles(MODULES).filter(r => p.roles.includes(r.id)).map(r => r.name);

function positionsBody() {
  const rows = Logic.searchPositions(db, ui.positions);
  if (!rows.length) {
    const filtered = ui.positions.q || ui.positions.titleId;
    return emptyState("No positions found", filtered ? button("Clear filters", "pos-clear") : "");
  }
  return `<div class="table-wrap"><table class="table">
    <thead><tr><th scope="col">Position name</th><th scope="col">Roles</th><th scope="col">Title / function</th><th scope="col">Department</th><th scope="col">Approval level</th><th scope="col">Users</th><th scope="col"><span class="sr">Actions</span></th></tr></thead>
    <tbody>${rows.map(p => {
      const people = Logic.assignmentsOf(db, p.id);
      return `<tr class="click" data-act="pos-view" data-id="${p.id}">
        <td><button type="button" class="link strong" data-act="pos-users" data-id="${p.id}" title="See who is assigned">${esc(p.name)}</button><div class="sub">${esc(p.code)}</div></td>
        <td><div class="chips">${shortList(roleNames(p), name => chip(name), "roles-more", p.id) || '<span class="faint">No roles assigned</span>'}</div></td>
        <td>${esc(nameOf("titles", p.titleId))}</td>
        <td><button type="button" class="link" data-act="dept-view" data-id="${p.deptId}">${esc(nameOf("departments", p.deptId))}</button></td>
        <td><span class="level lv${Math.min(p.level, 5)}">Level ${p.level}</span></td>
        <td><div class="people">${people.length ? shortList(people, a => userButton(a.userId), "users-more", p.id) : button("Assign user", "pos-assign", { kind: "small", iconName: "plus", data: { id: p.id } })}</div></td>
        <td class="actions">${iconButton(`View ${p.name}`, "pos-view", "eye", p.id)}${iconButton(`Edit ${p.name}`, "pos-edit", "pen", p.id)}</td>
      </tr>`;
    }).join("")}</tbody></table></div>`;
}

act["pos-clear"] = () => { ui.positions = { q: "", titleId: "" }; render(); $("#pos-search").focus(); };
act["pos-users"] = el => { ui.assignments = { q: "", posId: el.dataset.id }; go("assignments"); };
act["pos-assign"] = el => openAssign({ posId: el.dataset.id, lock: true });
act["roles-more"] = el => openMenu(el, `<ul class="menu-list">${roleNames(Logic.position(db, el.dataset.id)).map(name => `<li>${esc(name)}</li>`).join("")}</ul>`, "All roles");
act["users-more"] = el => openMenu(el, `<div class="menu-people">${Logic.assignmentsOf(db, el.dataset.id).map(a => userButton(a.userId)).join("")}</div>`, "All users");

/* ───────────── Details ───────────── */

function positionDialog({ id }) {
  const p = Logic.position(db, id);
  return {
    title: p.name,
    body: details([
      ["Position code", codeChip(p.code)],
      ["Approval level", `<span class="level lv${Math.min(p.level, 5)}">Level ${p.level}</span>`],
      ["Title / functional area", esc(nameOf("titles", p.titleId))],
      ["Department", esc(nameOf("departments", p.deptId))],
      ["Reports to", esc(nameOf("positions", p.parentId))],
      ["Assigned users", `<div class="people">${Logic.assignmentsOf(db, id).map(a => userButton(a.userId, a.primary ? primaryStar : "")).join("") || chip("Vacant", "red")}</div>`],
      ["Assigned roles", `<div class="chips">${roleNames(p).map(name => chip(name)).join("") || '<span class="faint">No roles assigned</span>'}</div>`, "full"],
      ["Position description", esc(p.description), "full"],
    ]),
    foot: button("Close", "close", { kind: "left" }) + button("Delete", "pos-delete", { kind: "danger-quiet", data: { id } }) + button("Edit position", "pos-edit", { kind: "primary", data: { id } }),
  };
}

act["pos-view"] = el => openDialog(positionDialog, { id: el.dataset.id }, { wide: true });

act["pos-delete"] = async (el, dlg) => {
  const p = Logic.position(db, el.dataset.id);
  const reports = db.positions.filter(other => other.parentId === p.id).length;
  const moves = reports ? ` ${plural(reports, "position reports", "positions report")} here and will move up to ${p.parentId ? nameOf("positions", p.parentId) : "the top of the chart"}.` : "";
  if (!await confirmBox({ title: "Delete position", text: `Delete ${p.name} (${p.code})?${moves} This cannot be undone.`, ok: "Delete", danger: true })) return;
  const result = Logic.deletePosition(db, p.id);
  if (result.error) return toast(result.error, "bad");
  dlg?.close();
  changed(`${p.name} deleted.`);
};

/* ───────────── Create / edit ───────────── */

function positionForm({ id }) {
  const p = id ? Logic.position(db, id) : { name: "", code: "", titleId: "", deptId: "", level: 1, parentId: null, description: "" };
  const text = (name, max) => `<input class="input" id="f-${name}" value="${esc(p[name])}" maxlength="${max}" autocomplete="off"${name === "name" ? " autofocus" : ""}${name === "code" && id ? " disabled" : ""}>`;
  return {
    title: id ? "Edit position" : "Create new position",
    form: "position",
    body: `<div class="form-grid">
      ${field("name", "Position name", text("name", 100), { required: true })}
      ${field("titleId", "Job grade / title", `<div class="combo" id="title-combo" data-value="${esc(p.titleId)}">
          <input class="input" id="f-titleId" role="combobox" aria-expanded="false" aria-controls="title-list" aria-autocomplete="list" autocomplete="off" placeholder="Search job titles" value="${esc(nameOf("titles", p.titleId))}">
          ${icon("chevronDown")}
          <div class="combo-pop" hidden><ul id="title-list" role="listbox" aria-label="Job titles"></ul>${button("Add new job title", "title-new", { kind: "quiet", iconName: "plus" })}</div>
        </div>`, { required: true })}
      ${field("code", "Position code", text("code", 20), { required: true, hint: id ? "The code cannot be changed." : "" })}
      ${field("deptId", "Department", `<select class="input" id="f-deptId">${options(db.departments, p.deptId, "Select department")}</select>`, { required: true })}
      ${field("level", "Organizational level", `<select class="input" id="f-level">${options(Logic.LEVELS.map(n => ({ id: n, name: n === 1 ? "Level 1 (top)" : `Level ${n}` })), p.level)}</select>`, { required: true })}
      ${field("parentId", "Reports to", `<select class="input" id="f-parentId"></select>`)}
      ${field("description", "Position description", `<textarea class="input" id="f-description" rows="3" maxlength="500">${esc(p.description)}</textarea>`, { cls: "full" })}
    </div>`,
    foot: button("Cancel", "close") + button(id ? "Save changes" : "Create position", "", { kind: "primary", type: "submit" }),
  };
}

// Only positions above the chosen level can be reported to. Level 1 reports to nobody.
function fillParents(dlg, value) {
  const level = Number($("#f-level", dlg).value);
  const select = $("#f-parentId", dlg);
  const list = Logic.parentsFor(db, level, dlg.ctx.id).map(p => ({ id: p.id, name: `L${p.level}  ${p.name}` }));
  select.innerHTML = options(list, value, level === 1 ? "Nobody (top level)" : list.length ? "Select position" : "No positions above this level");
  select.disabled = level === 1;
}

function openPositionForm(id = null) {
  const dlg = openDialog(positionForm, { id }, { wide: true });
  fillParents(dlg, id && Logic.position(db, id).parentId);
  $("#f-level", dlg).addEventListener("change", () => fillParents(dlg, $("#f-parentId", dlg).value));
  setupCombo(dlg);
}

act["pos-new"] = () => openPositionForm();
act["pos-edit"] = (el, dlg) => { dlg?.close(); openPositionForm(el.dataset.id); };

submit.position = (form, dlg) => {
  const { id } = dlg.ctx;
  const values = { titleId: $("#title-combo", dlg).dataset.value };
  ["name", "code", "deptId", "level", "parentId", "description"].forEach(name => { values[name] = $(`#f-${name}`, dlg).value; });
  if (!showResult(Logic.savePosition(db, values, id), form)) return;
  dlg.close();
  changed(id ? "Position updated." : `${values.name.trim()} created.`);
};

/* Searchable job title list. Arrow keys move, Enter picks, Escape closes the list only. */
function setupCombo(dlg) {
  const combo = $("#title-combo", dlg);
  const input = $("#f-titleId", dlg);
  const pop = $(".combo-pop", combo);
  const list = $("ul", pop);
  let at = -1;

  const draw = q => {
    const items = db.titles.filter(t => t.name.toLowerCase().includes(q.trim().toLowerCase())).sort((a, b) => a.name.localeCompare(b.name));
    list.innerHTML = items.map((t, i) => `<li role="option" id="title-opt-${i}" data-value="${esc(t.id)}" aria-selected="${t.id === combo.dataset.value}">${esc(t.name)}${icon("check")}</li>`).join("") || '<li class="faint" role="presentation">No job titles found</li>';
    move(-1);
  };
  const move = next => {
    const items = $$("[role=option]", list);
    at = items.length ? Math.max(-1, Math.min(next, items.length - 1)) : -1;
    items.forEach((item, i) => item.classList.toggle("at", i === at));
    if (at < 0) return input.removeAttribute("aria-activedescendant");
    input.setAttribute("aria-activedescendant", items[at].id);
    items[at].scrollIntoView({ block: "nearest" });
  };
  const show = open => {
    if (open && pop.hidden) draw("");
    pop.hidden = !open;
    input.setAttribute("aria-expanded", open);
  };
  const pick = id => {
    combo.dataset.value = id;
    input.value = nameOf("titles", id);
    clearError(input);
    show(false);
  };
  combo.pick = pick;

  input.addEventListener("click", () => show(true));
  input.addEventListener("input", () => { show(true); draw(input.value); });
  input.addEventListener("keydown", event => {
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      if (pop.hidden) return show(true);
      move(at + (event.key === "ArrowDown" ? 1 : -1));
    } else if (event.key === "Enter" && !pop.hidden) {
      event.preventDefault();
      const item = $$("[role=option]", list)[Math.max(at, 0)];
      if (item) pick(item.dataset.value);
    } else if (event.key === "Escape" && !pop.hidden) {
      event.preventDefault();
      show(false);
    }
  });
  list.addEventListener("mousedown", event => event.preventDefault()); // keep focus in the field
  list.addEventListener("click", event => { const item = event.target.closest("[role=option]"); if (item) pick(item.dataset.value); });
  combo.addEventListener("focusout", event => {
    if (combo.contains(event.relatedTarget)) return;
    input.value = nameOf("titles", combo.dataset.value); // drop text that was never picked
    show(false);
  });
}

/* ───────────── Job titles ───────────── */

function titlesDialog(ctx) {
  if (ctx.editId) {
    const t = Logic.find(db.titles, ctx.editId);
    const used = db.positions.filter(p => p.titleId === t.id).length;
    return {
      title: "Edit job title",
      form: "title",
      body: field("name", "Title name", `<input class="input" id="f-name" value="${esc(t.name)}" maxlength="100" autocomplete="off">`, { required: true })
        + field("code", "Title code", `<input class="input" id="f-code" value="${esc(t.code)}" disabled>`, { hint: "The code cannot be changed." })
        + (used ? `<p class="notice amber">${icon("alert")}<span>The new name will appear on ${plural(used, "position")} with this title.</span></p>` : ""),
      foot: button("Back", "titles-back") + button("Save changes", "", { kind: "primary", type: "submit" }),
    };
  }
  const q = ctx.q.trim().toLowerCase();
  const rows = db.titles.filter(t => `${t.name} ${t.code}`.toLowerCase().includes(q)).sort((a, b) => a.name.localeCompare(b.name));
  return {
    title: "Manage job titles",
    sub: "Titles used by a position can be renamed but not deleted.",
    body: searchField("titles-search", "Search job titles", ctx.q) + (rows.length
      ? `<ul class="rows">${rows.map(t => `<li><div><b>${esc(t.name)}</b><small>${esc(t.code)}</small></div>
          ${iconButton(`Edit ${t.name}`, "title-edit", "pen", t.id)}${Logic.titleInUse(db, t.id) ? '<span class="icon-gap"></span>' : iconButton(`Delete ${t.name}`, "title-delete", "trash", t.id)}</li>`).join("")}</ul>`
      : emptyState("No job titles found")),
    foot: button("Close", "close") + button("Add job title", "title-new", { kind: "primary", iconName: "plus" }),
  };
}

function newTitleDialog({ name }) {
  return {
    title: "Create job title",
    form: "title",
    body: field("name", "Title name", `<input class="input" id="f-name" value="${esc(name)}" maxlength="100" autocomplete="off" autofocus>`, { required: true })
      + field("code", "Title code", '<input class="input" id="f-code" maxlength="20" autocomplete="off">', { required: true }),
    foot: button("Cancel", "close") + button("Create job title", "", { kind: "primary", type: "submit" }),
  };
}

act["titles-open"] = () => {
  const dlg = openDialog(titlesDialog, { q: "", editId: null });
  dlg.addEventListener("input", event => {
    if (event.target.id !== "titles-search") return;
    dlg.ctx.q = event.target.value;
    refreshDialog(dlg);
  });
};
act["titles-back"] = (el, dlg) => { dlg.ctx.editId = null; refreshDialog(dlg); $("h2", dlg).focus(); };
act["title-edit"] = (el, dlg) => { dlg.ctx.editId = el.dataset.id; refreshDialog(dlg); $("#f-name", dlg).focus(); };
act["title-new"] = (el, parent) => {
  const typed = $("#f-titleId", parent)?.value ?? ""; // carry over a title that was typed but not found
  openDialog(newTitleDialog, { parent, name: db.titles.some(t => t.name === typed) ? "" : typed });
};
act["title-delete"] = async (el, dlg) => {
  const name = nameOf("titles", el.dataset.id);
  if (!await confirmBox({ title: "Delete job title", text: `Delete the job title ${name}?`, ok: "Delete", danger: true })) return;
  const result = Logic.deleteTitle(db, el.dataset.id);
  if (result.error) return toast(result.error, "bad");
  if (ui.positions.titleId === el.dataset.id) ui.positions.titleId = "";
  refreshDialog(dlg);
  changed(`${name} deleted.`);
};

submit.title = (form, dlg) => {
  const { editId, parent } = dlg.ctx;
  const result = Logic.saveTitle(db, { name: $("#f-name", dlg).value, code: $("#f-code", dlg).value }, editId);
  if (!showResult(result, form)) return;
  if (editId) act["titles-back"](null, dlg);
  else {
    dlg.close();
    const combo = $("#title-combo", parent);
    if (combo) { combo.pick(result.id); $("#f-titleId", parent).focus(); } // back in the position form, already chosen
    else refreshDialog(parent);
  }
  changed(editId ? "Job title updated." : `${nameOf("titles", result.id)} created.`);
};
