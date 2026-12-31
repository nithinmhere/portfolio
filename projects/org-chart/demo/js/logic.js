"use strict";

/* ═════════════════════════════ Rules ═════════════════════════════
   Pure rules with no page code, so they can be tested with node --test.
   "db" is the object from newData(). Functions that change it return one of:
     { ok: true, ... }      done
     { errors: { field } }  the form is not valid; messages go under the fields
     { error: "..." }       refused, as the server would; shown as a toast */

const Logic = (() => {
  const LEVELS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
  const COLUMN = 300; // px between cards in a row
  const ROW = 250;    // px between approval levels

  const pad = n => String(n).padStart(2, "0");
  function today(date = new Date()) {
    return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
  }
  const yearsLater = (day, years) => `${Number(day.slice(0, 4)) + years}${day.slice(4)}`;

  const find = (list, id) => list.find(item => item.id === id) ?? null;
  const position = (db, id) => find(db.positions, id);
  const same = (a, b) => a.trim().toLowerCase() === b.trim().toLowerCase();
  const has = (text, q) => text.toLowerCase().includes(q);

  /* ───────────── Reading ───────────── */

  const isActive = (a, day = today()) => !a.end || a.end >= day;

  // Assignments of a position: primary first, then by start date.
  function assignmentsOf(db, posId, active = true, day = today()) {
    return db.assignments
      .filter(a => a.posId === posId && isActive(a, day) === active)
      .sort((a, b) => b.primary - a.primary || a.start.localeCompare(b.start));
  }

  function primaryOf(db, userId, exceptId = null, day = today()) {
    return db.assignments.find(a => a.userId === userId && a.primary && a.id !== exceptId && isActive(a, day)) ?? null;
  }

  function metrics(db, day = today()) {
    const total = db.positions.length;
    const filled = db.positions.filter(p => assignmentsOf(db, p.id, true, day).length).length;
    return { total, filled, vacant: total - filled, utilization: total ? Math.round((filled / total) * 100) : 0 };
  }

  function allRoles(modules) {
    return modules.flatMap(m => m.roles);
  }

  // Authorities of the given roles, each listed once.
  function authorities(modules, roleIds) {
    return [...new Set(allRoles(modules).filter(r => roleIds.includes(r.id)).flatMap(r => r.functions))];
  }

  function searchPositions(db, { q = "", titleId = "" } = {}) {
    const needle = q.trim().toLowerCase();
    return db.positions
      .filter(p => (!titleId || p.titleId === titleId)
        && (!needle || has(p.name, needle) || has(p.code, needle) || has(find(db.departments, p.deptId)?.name ?? "", needle)))
      .sort((a, b) => b.seq - a.seq);
  }

  function searchAssignments(db, { q = "", posId = "" } = {}) {
    const needle = q.trim().toLowerCase();
    return db.assignments
      .filter(a => {
        const p = position(db, a.posId);
        return (!posId || a.posId === posId)
          && (!needle || has(find(db.users, a.userId)?.name ?? "", needle) || has(p.name, needle) || has(p.code, needle));
      })
      .sort((a, b) => b.seq - a.seq);
  }

  /* ───────────── Job titles ───────────── */

  const titleInUse = (db, id) => db.positions.some(p => p.titleId === id);

  function saveTitle(db, form, id = null) {
    const name = form.name.trim();
    const code = form.code.trim();
    const errors = {};
    if (!name) errors.name = "Enter a title name.";
    else if (name.length < 3 || name.length > 100) errors.name = "Use 3 to 100 characters.";
    if (!id && !code) errors.code = "Enter a title code.";
    else if (!id && (code.length < 2 || code.length > 20)) errors.code = "Use 2 to 20 characters.";
    if (Object.keys(errors).length) return { errors };
    if (db.titles.some(t => t.id !== id && same(t.name, name))) return { error: `The job title "${name}" already exists.` };
    if (id) {
      find(db.titles, id).name = name; // the code is locked
      return { ok: true, id };
    }
    if (db.titles.some(t => same(t.code, code))) return { error: `The title code "${code}" is already in use.` };
    const title = { id: `t-${++db.seq}`, name, code };
    db.titles.push(title);
    return { ok: true, id: title.id };
  }

  function deleteTitle(db, id) {
    if (titleInUse(db, id)) return { error: "This job title is used by a position, so it cannot be deleted." };
    db.titles = db.titles.filter(t => t.id !== id);
    return { ok: true };
  }

  /* ───────────── Positions ───────────── */

  // Positions a new or edited position at this level can report to.
  function parentsFor(db, level, selfId = null) {
    return db.positions
      .filter(p => p.level < level && p.id !== selfId)
      .sort((a, b) => a.level - b.level || a.name.localeCompare(b.name));
  }

  function savePosition(db, form, id = null) {
    const name = form.name.trim();
    const code = form.code.trim();
    const description = form.description.trim();
    const level = Number(form.level);
    const parentId = level === 1 ? null : form.parentId || null;
    const errors = {};
    if (!name) errors.name = "Enter a position name.";
    else if (name.length < 2 || name.length > 100) errors.name = "Use 2 to 100 characters.";
    if (!id && !code) errors.code = "Enter a position code.";
    else if (!id && code.length > 20) errors.code = "Use up to 20 characters.";
    if (!find(db.titles, form.titleId)) errors.titleId = "Choose a job title.";
    if (!find(db.departments, form.deptId)) errors.deptId = "Choose a department.";
    if (!LEVELS.includes(level)) errors.level = "Choose a level from 1 to 10.";
    else if (id) {
      const reports = db.positions.filter(p => p.parentId === id && p.level <= level);
      if (reports.length) errors.level = `${reports[0].name} (Level ${reports[0].level}) reports here, so this must be above Level ${reports[0].level}.`;
    }
    if (parentId && !errors.level && !parentsFor(db, level, id).some(p => p.id === parentId)) errors.parentId = "Choose a position above this level.";
    if (description.length > 500) errors.description = "Use up to 500 characters.";
    if (Object.keys(errors).length) return { errors };

    const values = { name, titleId: form.titleId, deptId: form.deptId, level, parentId, description };
    if (id) {
      Object.assign(position(db, id), values); // the code is locked
      return { ok: true, id };
    }
    if (db.positions.some(p => same(p.code, code))) return { error: `The position code "${code}" is already in use.` };
    const seq = ++db.seq;
    db.positions.push({ id: `p-${seq}`, code, ...values, roles: [], seq });
    return { ok: true, id: `p-${seq}` };
  }

  // Positions that reported to the deleted one move up to its manager.
  function deletePosition(db, id) {
    const count = assignmentsOf(db, id).length;
    if (count) return { error: `This position still has ${count} assigned ${count === 1 ? "user" : "users"}. Remove them first.` };
    const { parentId } = position(db, id);
    db.positions.forEach(p => { if (p.parentId === id) p.parentId = parentId; });
    db.positions = db.positions.filter(p => p.id !== id);
    db.assignments = db.assignments.filter(a => a.posId !== id); // only ended ones are left
    return { ok: true };
  }

  function saveRoles(db, posId, roleIds) {
    const p = position(db, posId);
    const added = roleIds.filter(r => !p.roles.includes(r)).length;
    const removed = p.roles.filter(r => !roleIds.includes(r)).length;
    p.roles = [...roleIds];
    return { ok: true, added, removed };
  }

  /* ───────────── Assignments ───────────── */

  function setPrimary(a, primary) {
    a.primary = primary;
    a.end = primary ? null : yearsLater(a.start, 100);
  }

  const alreadyThere = (db, userId, posId, exceptId, day) =>
    db.assignments.some(a => a.id !== exceptId && a.userId === userId && a.posId === posId && isActive(a, day));

  // A first assignment is always primary. After that, "primary" moves the main position here.
  function assign(db, { userId, posId, primary = false }, day = today()) {
    const errors = {};
    if (!position(db, posId)) errors.posId = "Choose a position.";
    if (!find(db.users, userId)) errors.userId = "Choose a user.";
    if (Object.keys(errors).length) return { errors };
    if (alreadyThere(db, userId, posId, null, day)) return { error: `${find(db.users, userId).name} is already assigned to this position.` };
    const current = primaryOf(db, userId, null, day);
    const makePrimary = !current || primary;
    if (current && makePrimary) setPrimary(current, false);
    const seq = ++db.seq;
    const a = { id: `a-${seq}`, userId, posId, start: day, seq };
    setPrimary(a, makePrimary);
    db.assignments.push(a);
    return { ok: true, id: a.id, primary: makePrimary };
  }

  // A different user who already has a primary position cannot be made primary here.
  function primaryConflict(db, id, { userId, primary }, day = today()) {
    const a = find(db.assignments, id);
    return Boolean(primary && userId && userId !== a.userId && primaryOf(db, userId, id, day));
  }

  function updateAssignment(db, id, { userId, primary }, day = today()) {
    const a = find(db.assignments, id);
    if (!find(db.users, userId)) return { errors: { userId: "Choose a user." } };
    if (a.userId === userId && a.primary === primary) return { ok: true, unchanged: true };
    if (primaryConflict(db, id, { userId, primary }, day)) return { errors: { primary: "This user already has a primary position." } };
    if (alreadyThere(db, userId, a.posId, id, day)) return { error: `${find(db.users, userId).name} is already assigned to this position.` };
    if (primary) {
      const current = primaryOf(db, userId, id, day);
      if (current) setPrimary(current, false);
    }
    if (a.userId !== userId) a.start = day;
    a.userId = userId;
    setPrimary(a, primary);
    a.seq = ++db.seq; // moves to the top of the table
    return { ok: true };
  }

  function removeAssignment(db, id) {
    if (find(db.assignments, id).primary) return { error: "Primary user cannot be deleted. Please reassign primary first." };
    db.assignments = db.assignments.filter(a => a.id !== id);
    return { ok: true };
  }

  /* ───────────── Chart ───────────── */

  // Which positions to draw. Other departments show, dimmed, only below a selected position.
  function chartNodes(db, deptId = "") {
    const byId = new Map(db.positions.map(p => [p.id, p]));
    const above = p => {
      const list = [];
      for (let up = byId.get(p.parentId); up; up = byId.get(up.parentId)) list.push(up);
      return list;
    };
    const mine = p => !deptId || p.deptId === deptId;
    const visible = new Set(db.positions.filter(p => mine(p) || above(p).some(mine)).map(p => p.id));
    return db.positions.filter(p => visible.has(p.id)).map(p => ({
      id: p.id,
      level: p.level,
      parentId: above(p).find(up => visible.has(up.id))?.id ?? null, // nearest visible ancestor
      dimmed: !mine(p),
    }));
  }

  /* Places cards by centre x and by approval level. Each branch is packed beside the last one, and a
     line that skips a level keeps its column free, so lines never cross a card or another line. */
  function layoutChart(nodes) {
    if (!nodes.length) return { cards: [], lines: [], width: 0, height: 0 };
    const top = Math.min(...nodes.map(n => n.level));
    const children = new Map(nodes.map(n => [n.id, []]));
    const roots = [];
    nodes.forEach(n => (n.parentId ? children.get(n.parentId) : roots).push(n));

    // A branch: x of each card, and the leftmost and rightmost x used in each row.
    const widen = (branch, row, from, to) => {
      const span = branch.rows.get(row);
      branch.rows.set(row, span ? [Math.min(span[0], from), Math.max(span[1], to)] : [from, to]);
    };
    const shift = (branch, by) => ({
      x: new Map([...branch.x].map(([id, x]) => [id, x + by])),
      rows: new Map([...branch.rows].map(([row, [from, to]]) => [row, [from + by, to + by]])),
    });
    const merge = (into, branch) => {
      branch.x.forEach((x, id) => into.x.set(id, x));
      branch.rows.forEach(([from, to], row) => widen(into, row, from, to));
    };
    const build = node => {
      const all = { x: new Map(), rows: new Map() };
      const kids = children.get(node.id);
      kids.forEach(kid => {
        const branch = build(kid);
        for (let row = node.level + 1; row < kid.level; row++) widen(branch, row, 0, 0);
        const gaps = [...branch.rows].filter(([row]) => all.rows.has(row)).map(([row, [from]]) => all.rows.get(row)[1] - from + COLUMN);
        merge(all, shift(branch, gaps.length ? Math.max(...gaps) : 0));
      });
      const centre = kids.length ? (all.x.get(kids[0].id) + all.x.get(kids.at(-1).id)) / 2 : 0;
      const placed = shift(all, -centre);
      placed.x.set(node.id, 0);
      widen(placed, node.level, 0, 0);
      return placed;
    };

    const forest = { x: new Map(), rows: new Map() };
    const edge = (branch, side) => Math[side ? "max" : "min"](...[...branch.rows.values()].map(span => span[side]));
    roots.forEach(root => {
      const branch = build(root);
      merge(forest, shift(branch, forest.x.size ? edge(forest, 1) - edge(branch, 0) + COLUMN : 0));
    });

    const left = edge(forest, 0);
    const cards = nodes.map(n => ({ ...n, x: forest.x.get(n.id) - left, y: (n.level - top) * ROW }));
    const at = new Map(cards.map(c => [c.id, c]));
    return {
      cards,
      lines: cards.filter(c => c.parentId).map(c => ({ from: at.get(c.parentId), to: c })),
      width: edge(forest, 1) - left,
      height: Math.max(...cards.map(c => c.y)),
    };
  }

  return {
    LEVELS, today, find, position, isActive, assignmentsOf, primaryOf, metrics, allRoles, authorities,
    searchPositions, searchAssignments, titleInUse, saveTitle, deleteTitle, parentsFor, savePosition, deletePosition,
    saveRoles, assign, primaryConflict, updateAssignment, removeAssignment, chartNodes, layoutChart,
  };
})();

if (typeof module !== "undefined") module.exports = Logic;
