const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const L = require("../js/logic.js");
const { TALENT } = require("../js/data.js");
const today = new Date(2027, 0, 2);

test("reads a talent ID however it is typed", () => {
  for (const s of ["OB-2041", "ob 2041", " ob2041 ", "2041", "#2041"]) assert.equal(L.toId(s), "OB-2041", s);
  for (const s of ["", "204", "20411", "XX-2041", "ines"]) assert.equal(L.toId(s), null, s);
});

test("finds people by ID or name", () => {
  const name = q => (L.findTalent(TALENT, q) || {}).name;
  assert.equal(name("2058"), "Teo Marchetti");
  assert.equal(name("adaeze"), "Adaeze Cole");
  assert.equal(name("pell"), "Graham Pell");
  for (const q of ["9999", "", "a", "zz", "\\", ".*"]) assert.equal(name(q), undefined, q);
});

test("filters by what people do", () => {
  assert.equal(L.filterTalent(TALENT, "all").length, TALENT.length);
  for (const kind of ["model", "actor"]) {
    const some = L.filterTalent(TALENT, kind);
    assert.ok(some.length > 0 && some.length < TALENT.length && some.every(t => t.does.includes(kind)));
  }
});

test("works out age, including the day before a birthday", () => {
  assert.equal(L.ageOn("2009-01-02", today), 18);
  assert.equal(L.ageOn("2009-01-03", today), 17);
  for (const s of ["", "2001-02-30", "2030-01-01", "1850-01-01", "soon"]) assert.equal(L.ageOn(s, today), null, s);
});

test("checks an application", () => {
  const ok = { name: "Sam Doe", email: "sam@example.com", born: "1999-05-04", city: "Leeds", consent: true };
  assert.deepEqual(L.checkApplication(ok, today), {});
  assert.deepEqual(Object.keys(L.checkApplication({}, today)), ["name", "email", "born", "city", "consent"]);
  const minor = { ...ok, born: "2012-05-04" };
  assert.deepEqual(Object.keys(L.checkApplication(minor, today)), ["guardian", "guardianEmail"]);
  assert.deepEqual(L.checkApplication({ ...minor, guardian: "Alex Doe", guardianEmail: "alex@example.com" }, today), {});
});

test("escapes text for the page", () => assert.equal(L.esc(`<a b="c">'&`), "&lt;a b=&quot;c&quot;&gt;&#39;&amp;"));

test("every person has a unique ID, a description and a picture", () => {
  assert.equal(new Set(TALENT.map(t => t.id)).size, TALENT.length);
  for (const t of TALENT) {
    assert.ok(t.alt && t.height && t.base, t.id);
    assert.ok(fs.existsSync(path.join(__dirname, "../assets/img", t.id.toLowerCase() + ".webp")), t.id);
  }
});
