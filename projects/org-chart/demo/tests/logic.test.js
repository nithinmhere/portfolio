// Run from the projects/org-chart/demo folder: node --test
const test = require("node:test");
const assert = require("node:assert/strict");
const { newData, MODULES } = require("../js/data.js");
const L = require("../js/logic.js");
const buildPdf = require("../js/pdf.js");

const DAY = "2026-12-31";
const form = extra => ({ name: "Buyer", code: "OPS-009", titleId: "t4", deptId: "mfg", level: "4", parentId: "p9", description: "", ...extra });

test("sample data is consistent", () => {
  const db = newData();
  const roles = L.allRoles(MODULES).map(r => r.id);
  db.positions.forEach(p => {
    assert.ok(L.find(db.titles, p.titleId) && L.find(db.departments, p.deptId), p.name);
    if (p.parentId) assert.ok(L.position(db, p.parentId).level < p.level, p.name);
    p.roles.forEach(r => assert.ok(roles.includes(r), r));
  });
  db.users.forEach(u => assert.ok(db.assignments.filter(a => a.userId === u.id && a.primary).length <= 1, u.name));
  assert.deepEqual(L.metrics(db, DAY), { total: 16, filled: 12, vacant: 4, utilization: 75 });
  assert.equal(L.metrics(newData(true), DAY).utilization, 0);
});

test("position form rules", () => {
  const db = newData();
  const bad = L.savePosition(db, form({ name: "", code: "", titleId: "", deptId: "" }));
  assert.deepEqual(Object.keys(bad.errors), ["name", "code", "titleId", "deptId"]);
  assert.ok(L.savePosition(db, form({ name: "x" })).errors.name);
  assert.ok(L.savePosition(db, form({ code: "x".repeat(21) })).errors.code);
  assert.ok(L.savePosition(db, form({ description: "x".repeat(501) })).errors.description);
  assert.ok(L.savePosition(db, form({ level: "3", parentId: "p9" })).errors.parentId);
  assert.match(L.savePosition(db, form({ code: "md-001" })).error, /already in use/);
  assert.ok(L.savePosition(db, form({ parentId: "" })).ok, "Reports To is optional below Level 1");
  const top = L.savePosition(db, form({ code: "NEW", level: "1", parentId: "p1" }));
  assert.equal(L.position(db, top.id).parentId, null);
  assert.equal(L.searchPositions(db)[0].id, top.id, "newest first");
});

test("editing keeps the code and keeps reports below their manager", () => {
  const db = newData();
  assert.ok(L.savePosition(db, form({ name: "QM", code: "CHANGED", level: "3", parentId: "p2" }), "p5").ok);
  assert.equal(L.position(db, "p5").code, "QA-001");
  assert.ok(L.savePosition(db, form({ level: "4", parentId: "p2" }), "p5").errors.level);
});

test("deleting a position", () => {
  const db = newData();
  assert.match(L.deletePosition(db, "p5").error, /1 assigned user\b/);
  assert.ok(L.deletePosition(db, "p9").ok);
  assert.equal(L.position(db, "p15").parentId, "p4", "reports move up to the manager");
  assert.ok(L.deletePosition(db, "p12").ok, "an ended assignment does not block it");
  assert.ok(!db.assignments.some(a => a.posId === "p12"));
});

test("job titles", () => {
  const db = newData();
  assert.deepEqual(Object.keys(L.saveTitle(db, { name: "ab", code: "x" }).errors), ["name", "code"]);
  assert.match(L.saveTitle(db, { name: "manager", code: "ZZ" }).error, /already exists/);
  assert.match(L.saveTitle(db, { name: "Buyer", code: "mgr" }).error, /already in use/);
  assert.ok(L.saveTitle(db, { name: "Team Manager", code: "ignored" }, "t3").ok);
  assert.deepEqual(L.find(db.titles, "t3"), { id: "t3", name: "Team Manager", code: "MGR" });
  assert.ok(L.deleteTitle(db, "t3").error);
  assert.ok(L.deleteTitle(db, "t8").ok);
});

test("assigning a user", () => {
  const db = newData();
  assert.deepEqual(Object.keys(L.assign(db, { userId: "", posId: "" }, DAY).errors), ["posId", "userId"]);
  const first = L.assign(db, { userId: "chris", posId: "p12" }, DAY);
  assert.equal(first.primary, true, "first position is primary");
  assert.equal(L.find(db.assignments, first.id).end, null);
  assert.match(L.assign(db, { userId: "chris", posId: "p12" }, DAY).error, /already assigned/);
  const second = L.assign(db, { userId: "chris", posId: "p14" }, DAY);
  assert.equal(L.find(db.assignments, second.id).end, "2126-12-31");
  L.assign(db, { userId: "chris", posId: "p9", primary: true }, DAY);
  assert.equal(L.position(db, L.primaryOf(db, "chris", null, DAY).posId).id, "p9");
  assert.equal(L.find(db.assignments, first.id).primary, false);
  assert.ok(L.assign(db, { userId: "taylor", posId: "p12" }, DAY).ok, "can return after an ended assignment");
});

test("editing and removing an assignment", () => {
  const db = newData();
  const of = (user, pos) => db.assignments.find(a => a.userId === user && a.posId === pos);
  const a = of("priya", "p8");
  assert.ok(L.updateAssignment(db, a.id, { userId: "priya", primary: false }, DAY).unchanged);
  assert.ok(L.updateAssignment(db, a.id, { userId: "tom", primary: true }, DAY).errors.primary);
  assert.ok(L.updateAssignment(db, a.id, { userId: "danielw", primary: false }, DAY).error);
  assert.ok(L.updateAssignment(db, a.id, { userId: "priya", primary: true }, DAY).ok, "the same user can swap");
  assert.equal(of("priya", "p7").primary, false);
  assert.match(L.removeAssignment(db, a.id).error, /reassign primary first/);
  assert.ok(L.updateAssignment(db, a.id, { userId: "chris", primary: false }, DAY).ok);
  assert.equal(a.start, DAY);
  assert.equal(L.searchAssignments(db)[0].id, a.id, "edited row moves to the top");
  assert.ok(L.removeAssignment(db, a.id).ok);
});

test("roles and authorities", () => {
  const db = newData();
  const list = L.authorities(MODULES, ["doc-author", "doc-reviewer"]);
  assert.equal(list.length, new Set(list).size);
  assert.equal(list.length, 4);
  const result = L.saveRoles(db, "p10", ["doc-author", "doc-reviewer"]);
  assert.deepEqual([result.added, result.removed], [2, 1]);
});

test("department filter", () => {
  const db = newData();
  const mfg = new Map(L.chartNodes(db, "mfg").map(n => [n.id, n]));
  assert.deepEqual([...mfg.keys()], ["p4", "p9", "p15", "p16"]);
  assert.equal(mfg.get("p16").dimmed, true);
  assert.equal(mfg.get("p4").parentId, null);
  assert.equal(L.chartNodes(db, "trn").length, 0);
  assert.equal(L.chartNodes(db).length, 16);
});

/* Cards in a row must be a full column apart, and no line may run through a card. */
function checkLayout(nodes) {
  const { cards, lines } = L.layoutChart(nodes);
  assert.equal(cards.length, nodes.length);
  cards.forEach((a, i) => cards.slice(i + 1).forEach(b => {
    if (a.y === b.y) assert.ok(Math.abs(a.x - b.x) >= 300 - 1e-6, `${a.id} and ${b.id} overlap`);
  }));
  lines.forEach(({ from, to }) => cards.forEach(c => {
    if (c.y > from.y && c.y < to.y) assert.ok(Math.abs(c.x - to.x) >= 300 - 1e-6, `line to ${to.id} crosses ${c.id}`);
  }));
}
test("chart layout has no overlaps", () => {
  const db = newData();
  ["", ...db.departments.map(d => d.id)].forEach(dept => checkLayout(L.chartNodes(db, dept)));
  let seed = 7;
  const rnd = n => { seed = (seed * 1103515245 + 12345) % 2147483648; return Math.floor((seed / 2147483648) * n); };
  for (let round = 0; round < 200; round++) {
    const nodes = [];
    for (let i = 0; i < 25; i++) {
      const level = 1 + rnd(8);
      const above = nodes.filter(n => n.level < level);
      nodes.push({ id: `n${i}`, level, parentId: above.length && rnd(6) ? above[rnd(above.length)].id : null });
    }
    checkLayout(nodes);
  }
});

test("PDF offsets point at their objects", () => {
  const bytes = Buffer.concat(buildPdf({ title: "Chart (A)", subtitle: "s", footer: "f", jpeg: new Uint8Array([255, 216, 255, 217]), width: 200, height: 100 }).map(p => Buffer.from(p)));
  const text = bytes.toString("latin1");
  const start = Number(text.match(/startxref\n(\d+)/)[1]);
  assert.equal(text.slice(start, start + 4), "xref");
  [...text.slice(start).matchAll(/(\d{10}) 00000 n/g)].forEach((m, i) => assert.ok(text.slice(Number(m[1])).startsWith(`${i + 1} 0 obj`)));
});
