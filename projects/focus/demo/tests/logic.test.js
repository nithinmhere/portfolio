const test = require("node:test");
const assert = require("node:assert/strict");
const L = require("../js/logic.js");

test("reads a time span", () => {
  for (const [text, days] of [["in 3 months", 90], ["a 6-week plan", 42], ["10 days", 10], ["within a year", 365], ["two weeks", 14], ["99 years", 730], ["learn guitar", null], ["0 days", null]])
    assert.equal(L.parseDays(text), days, text);
});

test("splits time so it adds up and nobody gets zero", () => {
  for (let total = 4; total < 60; total++) {
    const parts = L.split(total, [1, 5, 2, 1]);
    assert.equal(parts.reduce((a, b) => a + b), total);
    assert.ok(parts.every(p => p >= 1));
  }
});

test("the question from the design gives a UI/UX plan of 12 weeks", () => {
  const { plan } = L.answer("Hey, I have a goal to learn UIUX Designing in 3 months. How should I break it down?");
  assert.equal(plan.title, "UIUX Study");
  assert.deepEqual(plan.points.slice(0, 2).map(p => p.name), ["Color Theory", "Typography"]);
  assert.equal(L.totalLabel(plan.points), "12 Weeks");
});

test("a very short time keeps fewer checkpoints", () => {
  const { plan } = L.answer("learn python in 2 days");
  assert.equal(plan.points.length, 2);
  assert.equal(L.totalDays(plan.points), 2);
});

test("an unknown goal keeps the person's own words", () => {
  assert.equal(L.answer("Hey, I want to learn guitar in 6 weeks", null, { topic: "uiux" }).plan.title, "Learn guitar");
  assert.equal(L.answer("Learn guitar in 6 weeks").plan.key, "general");
});

test("a goal from the form keeps its name and uses the community's topic", () => {
  const { plan } = L.answer("How to break down this goal", null, { title: "UI Study", topic: "uiux" });
  assert.equal(plan.title, "UI Study");
  assert.equal(plan.key, "uiux");
  assert.equal(L.answer("How to break down this goal", null, { title: "Learn guitar", topic: "uiux" }).plan.key, "general");
  assert.equal(L.answer("How to break down this goal", null, { topic: "uiux" }).plan.key, "uiux");
});

test("follow-ups change the plan on screen", () => {
  const last = L.makePlan("learn python in 8 weeks");
  assert.equal(L.totalDays(L.answer("make it shorter", last).plan.points), 28);
  assert.equal(L.totalDays(L.answer("I need more time", last).plan.points), 84);
  assert.equal(L.totalDays(L.answer("make it 6 weeks", last).plan.points), 42);
  assert.equal(L.answer("add a step", last).plan.points.length, last.points.length + 1);
  assert.match(L.answer("any resources?", last).text, /Python/);
  assert.equal(last.points.length, 4, "the first plan is left alone");
});

test("a new topic starts a new plan", () => {
  const last = L.makePlan("learn python in 8 weeks");
  assert.equal(L.answer("lose weight fast", last).plan.key, "weight");
});

test("small talk gets words, not a plan", () => {
  for (const text of ["hello", "thanks", "ok", "???"]) assert.ok(!L.answer(text).plan, text);
});

test("community letters", () => {
  assert.equal(L.badge("UIUX Study"), "UIUX");
  assert.equal(L.badge("Morning Runners"), "MR");
  assert.equal(L.badge("  "), "");
});

test("escapes typed text", () => {
  assert.equal(L.esc(`<img src=x onerror="a('b')">&`), "&lt;img src=x onerror=&quot;a(&#39;b&#39;)&quot;&gt;&amp;");
});

const club = () => ({ admin: "liya", members: [{ id: "liya" }, { id: "sara" }], requests: [] });

test("asking to join waits for an answer, and only once", () => {
  const c = club();
  assert.equal(L.request(c, "arjun", "Hi"), true);
  assert.deepEqual(c.requests, [{ who: "arjun", note: "Hi" }]);
  assert.equal(c.members.length, 2, "asking doesn't make you a member");
  for (const who of ["arjun", "sara", "liya"]) assert.equal(L.request(c, who), false, who);
  assert.equal(c.requests.length, 1);
});

test("the admin's answer settles a request", () => {
  const c = club();
  L.request(c, "arjun"); L.request(c, "helen");
  assert.equal(L.settle(c, "arjun", true), true);
  assert.equal(L.settle(c, "helen", false), true);
  assert.deepEqual(c.members.map(m => m.id), ["liya", "sara", "arjun"]);
  assert.deepEqual(c.requests, []);
  assert.equal(L.settle(c, "arjun", true), false, "no request left to answer");
  assert.equal(c.members.length, 3);
  assert.equal(L.request(c, "helen"), true, "someone declined can ask again");
});

test("says who is waiting", () => {
  assert.equal(L.waiting(["Anjali"]), "Anjali wants to join");
  assert.equal(L.waiting(["Anjali", "Sara"]), "Anjali and Sara want to join");
  assert.equal(L.waiting(["Anjali", "Sara", "Arjun"]), "Anjali and 2 more want to join");
});

test("the sample communities fit the joining rules", () => {
  globalThis.window = {};
  require("../js/data.js");
  const D = globalThis.window.DATA, all = [...D.communities, ...D.discover];
  delete globalThis.window;
  assert.equal(new Set(all.map(c => c.id)).size, all.length, "ids are unique");
  for (const c of all) {
    const ids = c.members.map(m => m.id);
    assert.ok(c.admin === "you" ? D.communities.includes(c) : ids.includes(c.admin), c.name + " has an admin who is in it");
    for (const r of c.requests || []) assert.ok(c.admin === "you" && D.people[r.who] && !ids.includes(r.who), c.name + ": " + r.who);
  }
  for (const a of D.alerts) assert.ok(!a.ask || D.communities.find(c => c.id === a.c).requests.some(r => r.who === a.who), a.text);
});
