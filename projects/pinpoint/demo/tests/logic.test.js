// Run from the projects/pinpoint/demo folder: node --test
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const BODY = require("../js/body-data.js");
const S = require("../js/surface.js");
const L = require("../js/logic.js");
const D = require("../js/data.js");

const bodies = { female: S.create(BODY, "female"), male: S.create(BODY, "male") };
const each = run => Object.values(bodies).forEach(run);
const nameAt = (body, ref) => L.locate(body.at(ref), body.joints);
const patient = visits => ({ id: "p", name: "Test", born: 1990, body: "female", visits });
const mark = (id, level, more) => ({ ...L.newMark({ f: 1, u: .2, v: .2 }), id, level, ...more });

/* ───────────── Left and right: the mistake this product can't make ───────────── */

test("the patient's left is +x, on every joint and every part", () => each(b => {
  for (const [name, p] of Object.entries(b.joints)) {
    if (name.endsWith(".L")) assert.ok(p[0] > .02, name);
    if (name.endsWith(".R")) assert.ok(p[0] < -.02, name);
  }
  b.partOf.forEach((part, i) => {
    const x = b.position[i * 3], name = b.parts[part];
    if (/(arm|hand|thumb|index|middle|ring|little|shin|foot|toe)\w*\.L$/.test(name)) assert.ok(x > 0, name);
    if (/(arm|hand|thumb|index|middle|ring|little|shin|foot|toe)\w*\.R$/.test(name)) assert.ok(x < 0, name);
  });
}));

test("every place picked by name is on the side its key says, on both bodies", () => each(b => {
  for (const key of D.keys()) {
    const ref = D.find(b, key);
    assert.ok(ref && b.valid(ref), key);
    const place = nameAt(b, ref), x = b.at(ref).point[0];
    if (key.endsWith(".L")) assert.ok(x > 0 && place.side === "left", `${b.sex} ${key}: ${L.placeName(place)}`);
    else if (key.endsWith(".R")) assert.ok(x < 0 && place.side === "right", `${b.sex} ${key}: ${L.placeName(place)}`);
    else assert.equal(place.side, "", `${b.sex} ${key}: ${L.placeName(place)}`);
  }
}));

test("nothing on the skin is named after the wrong side", () => each(b => {
  for (let f = 0; f < b.triangles.length / 3; f += 3) {
    const at = b.at({ f, u: .33, v: .33 }), { side } = L.locate(at, b.joints);
    if (side && Math.abs(at.point[0]) > .004) assert.equal(side, at.point[0] > 0 ? "left" : "right", `${b.sex} triangle ${f}`);
  }
}));

test("left and right places have the same names, mirrored", () => each(b => {
  for (const key of D.keys().filter(k => k.endsWith(".L"))) {
    const l = nameAt(b, D.find(b, key)), r = nameAt(b, D.find(b, key.replace(".L", ".R")));
    assert.deepEqual([l.noun, l.aspect], [r.noun, r.aspect], `${b.sex} ${key}`);
  }
}));

/* ───────────── Naming ───────────── */

test("places are called what a patient would call them", () => {
  const expected = {
    "knee-inner.L": "Left knee, inner side", "knee-front.R": "Right knee, front", "calf.R": "Right calf", "shin.L": "Left shin", "lower-back.R": "Right lower back",
    "lower-back-mid": "Lower back, middle", "shoulder-blade.L": "Left shoulder blade", "chest.R": "Right chest", "wrist-palm.R": "Right wrist, palm side", "palm.L": "Left palm",
    "hand-back.R": "Right back of the hand", "index.R": "Right index finger", "ankle-outer.L": "Left ankle, outer side", "ankle-inner.L": "Left ankle, inner side", "heel.R": "Right heel",
    "sole.L": "Left sole of the foot", "foot-top.R": "Right foot, top", "thigh-inner.L": "Left thigh, inner side", "temple.L": "Left temple", "neck-nape": "Back of the neck", "throat": "Throat",
    "tailbone": "Tailbone", "navel": "Navel area", "breastbone": "Breastbone", "head-top": "Top of the head", "forehead-mid": "Forehead", "shoulder-top.R": "Right shoulder, top", "ribs-side.L": "Left ribs, side"
  };
  each(b => { for (const [key, name] of Object.entries(expected)) assert.equal(L.placeName(nameAt(b, D.find(b, key))), name, `${b.sex} ${key}`); });
});

/* ───────────── The surface ───────────── */

test("a ray from the front finds the front, and a place survives being kept and read back", () => each(b => {
  const hit = b.hit([0, 1.1, 3], [0, 0, -1]);
  assert.ok(hit.normal[2] > .5 && hit.point[2] > 0);
  assert.ok(S.distance(b.at(JSON.parse(JSON.stringify(hit.ref))).point, hit.point) < 1e-3);
  assert.equal(b.hit([2, 1, 3], [0, 0, -1]), null);
}));

test("a mark stays in place when the body is changed", () => {
  for (const key of D.keys()) {
    const ref = D.find(bodies.female, key), a = nameAt(bodies.female, ref), b = nameAt(bodies.male, ref);
    assert.equal(a.side, b.side, key);
  }
});

test("broken places are refused", () => {
  const b = bodies.male;
  for (const ref of [null, {}, { f: -1, u: 0, v: 0 }, { f: 1e9, u: 0, v: 0 }, { f: 1, u: .9, v: .9 }, { f: 1.5, u: 0, v: 0 }]) assert.ok(!b.valid(ref), JSON.stringify(ref));
});

test("pain that spreads follows the skin, without jumping to the other leg", () => each(b => {
  const from = D.find(b, "lower-back.R"), to = D.find(b, "calf.R"), way = b.path(from, to);
  assert.ok(way.length > 20);
  assert.ok(S.distance(way[0].point, b.at(from).point) < .02 && S.distance(way.at(-1).point, b.at(to).point) < .03);
  way.forEach((p, i) => { assert.ok(p.point[0] < 0, "stays on the right"); if (i) assert.ok(S.distance(p.point, way[i - 1].point) < .035, "no jumps"); });
}));

test("thickness is the size of a body part", () => each(b => {
  assert.ok(b.thickness(D.find(b, "knee-inner.L")) > .06 && b.thickness(D.find(b, "knee-inner.L")) < .18);
  assert.ok(b.thickness(D.find(b, "lower-back-mid")) > .1);
}));

/* ───────────── Pain scale ───────────── */

test("numbers on the pain scale are readable on every colour", () => {
  assert.equal(L.RAMP.length, 11);
  L.RAMP.forEach((c, n) => assert.ok(L.contrast(c, L.inkOn(n)) >= 4.5, `${n}: ${L.contrast(c, L.inkOn(n)).toFixed(2)}`));
});

test("the stylesheet and the 3D body use the same colours", () => {
  const css = fs.readFileSync(path.join(__dirname, "../css/styles.css"), "utf8");
  L.RAMP.forEach((c, n) => {
    const [, color, text] = css.match(new RegExp(`\\.lv-${n} \\{ --c: (#\\w+); --t: (#\\w+);`));
    assert.equal(color, c, `level ${n}`);
    assert.ok(L.contrast(color, text === "#fff" ? "#ffffff" : text) >= 4.5, `level ${n} text`);
  });
});

test("levels have words, and changes are put plainly", () => {
  assert.deepEqual([null, 0, 1, 3, 4, 6, 7, 10].map(L.levelWord), ["Not rated yet", "No pain", "Mild", "Mild", "Moderate", "Moderate", "Severe", "Severe"]);
  assert.deepEqual([L.change(7, 5), L.change(3, 5), L.change(4, 4), L.change(null, 4), L.change(4, null)], ["down from 7", "up from 3", "same as last time", "", ""]);
});

/* ───────────── Visits ───────────── */

test("today's visit starts from the last one, to be rated again", () => {
  const p = patient([{ id: "a", date: "2026-12-01", marks: [mark("m1", 6, { next: "Rest", story: "Fell", note: "n" }), mark("m2", 0)] }]);
  const v = L.startVisit(p, "2026-12-31");
  assert.equal(p.visits.length, 2);
  assert.deepEqual(v.marks.map(m => [m.id, m.level, m.next, m.story]), [["m1", null, "", "Fell"]], "pain that was gone is not carried over");
  v.marks[0].story = "changed";
  assert.equal(p.visits[0].marks[0].story, "Fell", "the closed visit is not touched");
  assert.equal(L.startVisit(p, "2026-12-31"), v, "one visit a day");
});

test("only today's visit can be changed", () => {
  const p = patient([{ id: "a", date: "2026-12-01", marks: [] }, { id: "b", date: "2026-12-31", marks: [] }]);
  assert.ok(L.isOpen(p, p.visits[1], "2026-12-31"));
  assert.ok(!L.isOpen(p, p.visits[0], "2026-12-31"));
  assert.ok(!L.isOpen(p, p.visits[1], "2027-01-01"));
});

test("history follows one mark through the visits", () => {
  const p = patient([{ id: "a", date: "2026-12-01", marks: [mark("m", 7)] }, { id: "b", date: "2026-12-10", marks: [mark("m", null), mark("n", 9)] }, { id: "c", date: "2026-12-31", marks: [mark("m", 3)] }]);
  assert.deepEqual(L.history(p, p.visits[2], "m").map(h => h.level), [7, 3]);
  assert.equal(L.before(p, p.visits[2], "m").level, 7, "skips a visit where it was not rated");
  assert.equal(L.before(p, p.visits[0], "m"), null);
  assert.equal(L.worst(p.visits[1]), 9);
  assert.equal(L.worst({ marks: [] }), null);
});

/* ───────────── Forms and privacy ───────────── */

test("patient form", () => {
  assert.deepEqual(Object.keys(L.checkPatient({}, 2026).errors), ["name", "born", "body"]);
  for (const born of ["1900", "2027", "19x0", "", "-5"]) assert.ok(L.checkPatient({ name: "Ann Lee", born, body: "female" }, 2026).errors?.born, born);
  assert.deepEqual(L.checkPatient({ name: "  Ann Lee ", born: "1980", body: "male", reason: " x " }, 2026).patient, { name: "Ann Lee", born: 1980, body: "male", reason: "x" });
});

test("the private note never reaches the patient's words", () => {
  const out = L.forPatient(mark("m", 6, { note: "SECRET", feels: ["Burning", "Numb"], depth: "deep", finding: "Irritated nerve" }), "Right lower back", { level: 8 }, "Right calf");
  assert.ok(!JSON.stringify(out).includes("SECRET"));
  assert.equal(out.feel, "Burning and numb, deep inside. It spreads to the right calf.");
  assert.equal(out.change, "Down from 8");
  assert.equal(L.forPatient(mark("m", 0), "x").feel, "No pain here today.");
});

/* ───────────── Sample data ───────────── */

test("sample patients are complete and end up where they say", () => {
  const now = new Date(2026, 11, 31), list = D.samples(bodies, now);
  assert.equal(list.length, 6);
  const feels = D.FEELS.map(f => f.name), depths = D.DEPTHS.map(d => d.id), findings = D.FINDINGS.map(f => f.name);
  assert.deepEqual(depths, L.DEPTHS);
  for (const p of list) {
    assert.ok(L.checkPatient({ ...p, born: String(p.born) }, 2026).ok, p.name);
    p.visits.forEach((v, i) => {
      if (i) assert.ok(v.date > p.visits[i - 1].date, p.name);
      assert.ok(v.date <= "2026-12-31");
      for (const m of v.marks) {
        assert.ok(bodies[p.body].valid(m.at) && (!m.spread || bodies[p.body].valid(m.spread)), p.name);
        assert.ok(m.level >= 0 && m.level <= 10 && depths.includes(m.depth) && m.feels.every(f => feels.includes(f)) && (!m.finding || findings.includes(m.finding)), p.name);
      }
    });
  }
  assert.equal(L.placeName(nameAt(bodies.female, list[0].visits[0].marks[0].at)), "Left knee, inner side");
});
