// Run from the projects/guided-builder/demo folder: node --test
const test = require('node:test');
const assert = require('node:assert/strict');
const { STEPS, QUESTIONS, REUSED, SAMPLES } = require('../js/questions.js');
const { DECISIONS, COSTS } = require('../js/catalog.js');
const L = require('../js/logic.js');

/* Repeatable random numbers, so a failure can be reproduced. */
function random(seed) {
  let s = seed;
  return () => { s = (s * 1664525 + 1013904223) % 4294967296; return s / 4294967296; };
}
function randomState(seed) {
  const rnd = random(seed);
  const state = L.newState();
  QUESTIONS.forEach(q => {
    if (q.type === 'text') { state.answers[q.id] = { name: 'Test', problem: '' }; return; }
    const ids = q.options.map(o => o.id);
    const value = q.type === 'multi' ? ids.filter(() => rnd() > .6) : ids[Math.floor(rnd() * ids.length)];
    const clean = L.cleanAnswer(q, value);
    if (clean !== undefined) state.answers[q.id] = clean;
  });
  return state;
}
const everyState = fn => { for (let i = 1; i <= 3000; i++) fn(randomState(i), i); };

test('content is complete: every option explains its benefit, drawback and cost', () => {
  for (const q of QUESTIONS) {
    assert.ok(STEPS.some(s => s.id === q.step), q.id);
    assert.ok(q.why, q.id);
    if (q.type === 'text') continue;
    assert.ok(q.suggest && q.because, q.id);
    for (const o of q.options) for (const k of ['label', 'desc', 'good', 'watch', 'cost']) assert.ok(o[k], `${q.id}.${o.id}.${k}`);
  }
  for (const d of DECISIONS) {
    for (const o of d.options) for (const k of ['name', 'what', 'pros', 'cons', 'cost', 'scale', 'upkeep', 'licence']) assert.ok(o[k] && o[k].length, `${d.id}.${o.id}.${k}`);
    for (const r of d.rules) assert.ok(d.options.some(o => o.id === r[1]), `${d.id} rule names an unknown option: ${r[1]}`);
  }
  for (const ids of Object.values(REUSED)) for (const id of ids) assert.ok(L.question(id), id);
  for (const [k, rows] of Object.entries(COSTS)) { assert.equal(rows.length, 5, k); rows.forEach(([lo, hi]) => assert.ok(lo <= hi, k)); }
});

test('any mix of answers gives one usable recommendation, with a reason, for every decision', () => {
  everyState((state, seed) => {
    const c = L.resolve(state);
    for (const d of DECISIONS) {
      const best = c.ranked[d.id][0];
      assert.ok(best, `${seed} ${d.id}`);
      assert.ok(best.forIt.length, `${seed} ${d.id} recommends ${best.id} without a reason`);
      for (const r of c.ranked[d.id]) for (const text of r.forIt.concat(r.against)) assert.ok(text && !/undefined|null/.test(text), `${seed} ${d.id}.${r.id}`);
    }
  });
});

test('following the recommendations never creates a conflict', () => {
  everyState((state, seed) => assert.deepEqual(L.conflicts(L.resolve(state)), [], String(seed)));
});

test('costs are always valid numbers, and growing never makes the total cheaper', () => {
  everyState((state, seed) => {
    const k = L.costs(L.resolve(state));
    for (const l of k.lines) for (const n of l.now.concat(l.later)) assert.ok(Number.isFinite(n) && n >= 0, `${seed} ${l.label}`);
    assert.ok(k.now[0] <= k.now[1] && k.later[0] <= k.later[1], String(seed));
    assert.ok(k.later[0] >= k.now[0] && k.later[1] >= k.now[1], String(seed));
  });
});

test('costs stay valid for every choice someone can make by hand', () => {
  for (const sample of SAMPLES) for (const d of DECISIONS) {
    const base = L.sampleState(sample.id);
    for (const r of L.resolve(base).ranked[d.id]) {
      base.picks[d.id] = { id: r.id, rec: r.id };
      const c = L.resolve(base);
      for (const l of L.costs(c).lines) assert.ok(l.now && l.later, `${sample.id} ${d.id} ${r.id} ${l.label}`);
      for (const x of L.conflicts(c)) assert.ok(x.fixes.length, `${sample.id} ${r.id} has no way out`);
    }
  }
});

test('examples answer every question they are asked', () => {
  for (const s of SAMPLES) {
    const state = L.sampleState(s.id);
    const c = L.resolve(state);
    for (const step of STEPS) assert.deepEqual(L.unanswered(c, step.id).map(q => q.id), [], `${s.id} ${step.id}`);
    for (const id of Object.keys(state.answers)) assert.ok(c.visible.has(id), `${s.id} answers a question that is never asked: ${id}`);
    assert.deepEqual(L.conflicts(c), []);
  }
});

test('advice follows the project, not popularity', () => {
  const rec = id => L.resolve(L.sampleState(id)).rec;
  assert.deepEqual(rec('bakery'), { frontend: 'html', backend: 'none', database: 'none', auth: 'none', webHost: 'netlify', dataHost: 'none' });
  assert.equal(rec('claims').backend, 'dotnet');
  assert.equal(rec('claims').dataHost, 'azure');
  assert.equal(rec('tutor').backend, 'supabase');
  assert.equal(rec('tutor').database, 'postgres');
});

test('follow-up questions appear only when they are relevant', () => {
  const state = L.sampleState('tutor');
  assert.ok(L.resolve(state).visible.has('payModel'));
  state.answers.services = ['email'];
  const c = L.resolve(state);
  assert.ok(!c.visible.has('payModel'));
  assert.equal(c.payModel, null);
  const bakery = L.resolve(L.sampleState('bakery'));
  for (const step of ['backend', 'database', 'security']) assert.equal(L.stepQuestions(bakery, step).length, 0, step);
});

test('a choice that does not fit is reported with a way to fix it', () => {
  const state = L.sampleState('tutor');
  state.picks.database = { id: 'mongo', rec: 'postgres' };
  const found = L.conflicts(L.resolve(state));
  assert.equal(found.length, 1);
  assert.equal(found[0].fixes[0].id, 'postgres');
  assert.equal(L.stepStatus(state, L.resolve(state), 'database'), 'review');
});

test('a confirmed choice is marked for another look when the advice changes', () => {
  const state = L.sampleState('tutor');
  assert.equal(L.stepStatus(state, L.resolve(state), 'backend'), 'done');
  Object.assign(state.answers, { logic: 'complex', control: 'full', jobs: 'heavy' });
  const c = L.resolve(state);
  assert.equal(c.pick.backend, 'supabase', 'the choice itself is kept');
  assert.equal(L.stepStatus(state, c, 'backend'), 'review');
  state.picks.backend = { id: c.rec.backend, rec: c.rec.backend };
  assert.equal(L.stepStatus(state, L.resolve(state), 'backend'), 'done');
});

test('a choice that stops being possible is replaced and marked', () => {
  const state = L.sampleState('tutor');
  state.picks.backend = { id: 'node', rec: 'supabase' };
  const c = L.resolve(state);
  assert.notEqual(c.pick.dataHost, 'supabase');
  assert.ok(L.needsReview(state, c, 'dataHost'));
});

test('complexity counts only what has been answered', () => {
  const state = L.newState();
  assert.equal(L.complexity(L.resolve(state)).score, 0);
  state.answers.type = 'mobile';
  assert.equal(L.complexity(L.resolve(state)).score, 1);
});

test('saved data keeps known values and drops everything else', () => {
  assert.deepEqual(L.cleanState(null), L.newState());
  const s = L.cleanState({ step: '<img>', reached: 99, answers: { type: 'constructor', features: ['chat', 'x'], services: ['none', 'ai'], idea: { name: 'n'.repeat(500) } }, picks: { backend: { id: 'toString', rec: 'node' } }, approved: 'yes' });
  assert.equal(s.step, 'start');
  assert.equal(s.reached, STEPS.length - 1);
  assert.equal(s.answers.type, undefined);
  assert.deepEqual(s.answers.features, ['chat']);
  assert.deepEqual(s.answers.services, ['ai']);
  assert.equal(s.answers.idea.name.length, 40);
  assert.deepEqual(s.picks, {});
  assert.equal(s.approved, false);
});
