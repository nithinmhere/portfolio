/* The guide's reasoning: which questions to ask, what to recommend, how complex it is and what it costs.
   Pure functions with no page access, so they can be tested with Node. */
(function (root) {
  'use strict';

  const node = typeof module !== 'undefined' && module.exports;
  const Q = node ? require('./questions.js') : root.Questions;
  const C = node ? require('./catalog.js') : root.Catalog;
  const { STEPS, QUESTIONS, SAMPLES } = Q;
  const { DECISIONS, COSTS } = C;

  /* Where the browser keeps the project. The homepage reads it too, to offer "Continue". */
  const STORAGE_KEY = 'guided-builder-wireframe-v1';
  const TIERS = ['u1', 'u2', 'u3', 'u4'];
  const has = (list, id) => Array.isArray(list) && list.includes(id);
  const own = (o, k) => !!o && Object.prototype.hasOwnProperty.call(o, k);
  const question = id => QUESTIONS.find(q => q.id === id);
  const decision = id => DECISIONS.find(d => d.id === id);
  const stepIndex = id => STEPS.findIndex(s => s.id === id);
  const text = (v, c) => (typeof v === 'function' ? v(c) : v);

  function newState() {
    return { step: 'start', reached: 0, answers: {}, assumed: {}, picks: {}, approved: false };
  }

  /* Returns a valid answer, or undefined. Saved data can be old or edited by hand. */
  function cleanAnswer(q, value) {
    if (q.type === 'text') {
      if (!value || typeof value !== 'object') return undefined;
      const out = {};
      q.fields.forEach(f => { out[f.id] = String(value[f.id] == null ? '' : value[f.id]).slice(0, f.max); });
      return out;
    }
    const ids = q.options.map(o => o.id);
    if (q.type === 'multi') {
      if (!Array.isArray(value)) return undefined;
      const kept = ids.filter(id => value.includes(id));
      const real = kept.length > 1 ? kept.filter(id => id !== 'none') : kept;
      return real.length ? real : undefined;
    }
    return ids.includes(value) ? value : undefined;
  }

  function cleanState(raw) {
    const state = newState();
    if (!raw || typeof raw !== 'object') return state;
    QUESTIONS.forEach(q => {
      const value = own(raw.answers, q.id) ? cleanAnswer(q, raw.answers[q.id]) : undefined;
      if (value === undefined) return;
      state.answers[q.id] = value;
      if (own(raw.assumed, q.id) && raw.assumed[q.id] === true) state.assumed[q.id] = true;
    });
    DECISIONS.forEach(d => {
      const p = own(raw.picks, d.id) ? raw.picks[d.id] : null;
      const known = id => d.options.some(o => o.id === id);
      if (p && known(p.id) && known(p.rec)) state.picks[d.id] = { id: p.id, rec: p.rec };
    });
    if (stepIndex(raw.step) >= 0) state.step = raw.step;
    if (Number.isInteger(raw.reached)) state.reached = Math.max(0, Math.min(STEPS.length - 1, raw.reached));
    if (stepIndex(state.step) > state.reached) state.reached = stepIndex(state.step);
    if (stepIndex(raw.last) >= 0 && stepIndex(raw.last) <= state.reached) state.last = raw.last;
    state.approved = raw.approved === true;
    return state;
  }

  /* ---------- Reading the answers ---------- */

  function linkExample(c) {
    const n = c.name;
    const booking = has(c.features, 'booking');
    if (c.type === 'marketplace') return `In ${n}, each ${booking ? 'booking' : 'sale'} links a buyer, a seller and a payment. PostgreSQL saves all three together or not at all, so they never disagree.`;
    if (c.type === 'store') return `In ${n}, each order links a customer, some products and a payment. PostgreSQL saves them together or not at all, so they never disagree.`;
    if (c.type === 'internal') return `In ${n}, each request links the person who sent it, the person who approves it and the details. PostgreSQL keeps those links correct.`;
    if (booking) return `In ${n}, each booking links a person, a time and a place. PostgreSQL can refuse two bookings for the same slot.`;
    return `In ${n}, records belong to each other, and PostgreSQL refuses changes that would break those links.`;
  }

  /* Works through the steps in order. Unanswered questions get the guide's suggestion,
     so every rule below can rely on every answer being present. */
  function resolve(state) {
    const c = { pick: {}, rec: {}, ranked: {}, answered: new Set(), visible: new Set(), assumed: state.assumed, services: [], features: [], sensitive: [], methods: [] };
    const idea = state.answers.idea || {};
    c.idea = idea;
    c.name = (idea.name || '').trim() || 'your project';

    STEPS.forEach(step => {
      QUESTIONS.filter(q => q.step === step.id).forEach(q => {
        const visible = !q.show || q.show(c);
        if (visible) c.visible.add(q.id);
        if (q.type === 'text') {
          if (state.answers[q.id]) c.answered.add(q.id);
          return;
        }
        if (!visible) { c[q.id] = q.type === 'multi' ? [] : null; return; }
        if (state.answers[q.id] !== undefined) { c.answered.add(q.id); c[q.id] = state.answers[q.id]; }
        else c[q.id] = q.suggest(c);
      });
      if (step.id === 'discovery') {
        c.staticOnly = c.accounts === 'no' && !['mobile', 'saas', 'marketplace'].includes(c.type) &&
          c.features.every(f => ['pages', 'forms', 'catalogue', 'search'].includes(f)) &&
          c.services.every(s => ['email', 'maps', 'none'].includes(s));
        c.linkedLikely = ['marketplace', 'store', 'saas', 'internal'].includes(c.type) || ['booking', 'workflow', 'reports'].some(f => has(c.features, f));
        c.linkExample = linkExample(c);
      }
      DECISIONS.filter(d => d.step === step.id).forEach(d => {
        const ranked = rank(d, c);
        const saved = state.picks[d.id];
        c.ranked[d.id] = ranked;
        c.rec[d.id] = ranked[0].id;
        c.pick[d.id] = saved && ranked.some(r => r.id === saved.id) ? saved.id : ranked[0].id;
      });
    });
    return c;
  }

  /* Scores each available option and keeps the reasons for and against it. */
  function rank(d, c) {
    const list = d.options.filter(o => !o.show || o.show(c)).map((o, order) => {
      const hits = d.rules.filter(r => r[1] === o.id && r[0](c));
      const reasons = sign => hits.filter(r => Math.sign(r[2]) === sign).sort((a, b) => Math.abs(b[2]) - Math.abs(a[2])).map(r => r[3](c));
      return { id: o.id, option: o, order, score: hits.reduce((n, r) => n + r[2], 0), forIt: reasons(1), against: reasons(-1) };
    }).sort((a, b) => b.score - a.score || a.order - b.order);
    list.forEach((r, i) => {
      const gap = list[0].score - r.score;
      r.fit = i === 0 ? 'Best fit' : gap <= 3 ? 'Good fit' : gap <= 10 ? 'Possible' : 'Poor fit';
    });
    return list;
  }

  const stepQuestions = (c, stepId) => QUESTIONS.filter(q => q.step === stepId && c.visible.has(q.id));
  const stepDecisions = stepId => DECISIONS.filter(d => d.step === stepId);
  const unanswered = (c, stepId) => stepQuestions(c, stepId).filter(q => !c.answered.has(q.id));
  const picked = (c, id) => decision(id).options.find(o => o.id === c.pick[id]);

  /* A confirmed choice needs another look when later answers change the advice behind it. */
  function needsReview(state, c, id) {
    const saved = state.picks[id];
    return !!saved && (saved.id !== c.pick[id] || (saved.rec !== c.rec[id] && saved.id !== c.rec[id]));
  }

  function stepStatus(state, c, stepId) {
    const i = stepIndex(stepId);
    if (i > state.reached) return 'locked';
    if (stepId === 'blueprint') return state.approved ? 'done' : 'open';
    if (stepDecisions(stepId).some(d => needsReview(state, c, d.id)) || conflicts(c).some(x => x.step === stepId)) return 'review';
    if (unanswered(c, stepId).length || stepDecisions(stepId).some(d => !state.picks[d.id])) return 'open';
    return i < state.reached ? 'done' : 'open';
  }

  /* ---------- Complexity ---------- */

  const DRIVERS = [
    ['accounts', c => c.accounts === 'yes', 1, 'Users have accounts'],
    ['type', c => c.type === 'mobile', 1, 'It is a phone app'],
    ['services', c => has(c.services, 'payments'), 1, 'It takes payments'],
    ['payModel', c => c.payModel === 'split', 2, 'Payments are split between people'],
    ['services', c => has(c.services, 'ai'), 1, 'It uses AI'],
    ['services', c => c.services.length > 3, 1, 'It connects to several other services'],
    ['stage', c => c.stage === 'commercial', 2, 'It is a complete product, not a first version'],
    ['count', c => c.count === 'some', 1, 'It launches with 4 to 7 features'],
    ['count', c => c.count === 'many', 3, 'It launches with 8 or more features'],
    ['users', c => c.users === 'u3', 1, 'It expects thousands of users'],
    ['users', c => c.users === 'u4', 2, 'It expects a very large audience'],
    ['interact', c => c.interact === 'yes', 1, 'Users interact with each other'],
    ['realtime', c => c.realtime === 'live', 2, 'Changes must appear instantly'],
    ['sensitive', c => has(c.sensitive, 'health') || has(c.sensitive, 'money'), 2, 'It holds health or financial information'],
    ['logic', c => c.logic === 'some', 1, 'It follows a few business rules'],
    ['logic', c => c.logic === 'complex', 3, 'It follows many connected rules'],
    ['jobs', c => c.jobs === 'heavy', 2, 'It runs long or heavy jobs'],
    ['api', c => c.api === 'yes', 1, 'Other companies connect to it'],
    ['roles', c => c.roles === 'several', 1, 'It has several user roles'],
    ['protect', c => c.protect === 'extra', 1, 'It needs extra data protection'],
    ['uptime', c => c.uptime === 'always', 1, 'It must always stay online']
  ];
  const LEVELS = [
    { id: 'simple', name: 'Simple', max: 3, time: '2 to 6 weeks', about: 'One experienced person could build this.' },
    { id: 'moderate', name: 'Moderately complex', max: 10, time: '2 to 4 months', about: 'Usually needs a small team, or one person for longer.' },
    { id: 'high', name: 'Highly complex', max: Infinity, time: '5 to 9 months or more', about: 'Needs a team with experience, and is best launched in stages.' }
  ];

  function complexity(c) {
    const drivers = DRIVERS.filter(([id, test]) => c.answered.has(id) && test(c)).map(([id, , points, label]) => ({ id, points, label }));
    const score = drivers.reduce((n, d) => n + d.points, 0);
    return { score, drivers: drivers.sort((a, b) => b.points - a.points), level: LEVELS.find(l => score <= l.max) };
  }

  function simplify(c) {
    const tips = [];
    if (c.payModel === 'split') tips.push('Start with simple payments and pay sellers yourself while numbers are small.');
    if (c.realtime === 'live') tips.push('Launch with updates on refresh. Add instant updates once people ask for them.');
    if (c.count === 'many') tips.push('Launch with your three most important features and add the rest in stages.');
    if (c.stage === 'commercial') tips.push('Release to a small group first, then polish it with their feedback.');
    if (has(c.services, 'ai')) tips.push('Leave AI for a later version, once the basics work well.');
    if (c.logic === 'complex') tips.push('Automate the most common rule first and handle rare cases by hand.');
    return tips.slice(0, 3);
  }

  /* ---------- Monthly cost ---------- */

  function costs(c) {
    const tier = TIERS.indexOf(c.users);
    const lines = [];
    const add = (group, label, now, later, note) => lines.push({ group, label, now, later, note });
    const table = (group, label, key, note, t = tier) => add(group, label, COSTS[key][t], COSTS[key][t + 1], note);
    const flat = (group, label, range, note) => add(group, label, range, range, note);
    /* Visitors to a simple website rarely send forms or open maps, so those extras use one range lower. */
    const light = c.staticOnly ? Math.max(0, tier - 1) : tier;
    const web = c.pick.webHost, data = c.pick.dataHost, db = c.pick.database, backend = c.pick.backend;

    if (web === 'stores') flat('Hosting', 'App store fees', [8, 11], 'About $99 a year for Apple, plus $25 once for Google.');
    else if (web === 'vercel' && c.stage === 'test') add('Hosting', 'Vercel', [0, 0], COSTS.vercel[tier + 1], 'The free plan suits a personal test. Business use needs a paid plan.');
    else table('Hosting', picked(c, 'webHost').name, { netlify: 'netlify', vercel: 'vercel', digitalocean: 'doWeb', azure: 'azureWeb', aws: 'awsWeb' }[web], web === 'vercel' ? 'Allows for one developer. Each extra one adds $20.' : 'Delivers your screens to visitors.');

    const cloud = data === 'aws' || data === 'azure';
    if (data === 'supabase') {
      if (c.users === 'u1' && c.uptime === 'relaxed') add('Backend', 'Supabase', [0, 0], COSTS.supabase[1], 'Free plan. It pauses after a week without activity.');
      else table('Backend', 'Supabase', 'supabase', 'Backend, database, sign-in and file storage together.');
    } else if (data === 'firebase') table('Backend', 'Firebase', 'firebase', 'Charged for what you use, after a free allowance.');
    else if (data !== 'none') table('Backend', `${picked(c, 'dataHost').name} server`, { digitalocean: 'doServer', azure: 'azureServer', aws: 'awsServer' }[data], 'Runs your backend code.');

    const bundled = (data === 'supabase' && db === 'postgres') || (data === 'firebase' && db === 'firestore');
    if (db !== 'none' && !bundled) {
      if (db === 'mongo') table('Database', 'MongoDB', 'mongo', 'Hosted by the makers of MongoDB.');
      else if (db === 'firestore') table('Database', 'Firestore', 'firebase', 'Charged each time information is read or saved.');
      else table('Database', `Managed ${picked(c, 'database').name}`, cloud ? 'cloudData' : 'doData', 'Includes daily backups.');
    }
    if (c.jobs === 'heavy') table('Backend', 'Server for heavy jobs', 'heavy', 'Keeps long jobs from slowing your users down.');
    if (c.fileKind === 'large') table('Backend', 'Storing and playing large files', 'files', 'Rises quickly with video.');

    if (c.uptime === 'always' && data !== 'none' && data !== 'firebase') {
      const base = lines.filter(l => (l.group === 'Backend' && /Supabase|server$/.test(l.label)) || l.group === 'Database');
      const sum = key => [0, 1].map(i => base.reduce((n, l) => n + l[key][i], 0));
      add('Safety', 'Second copy, always ready', sum('now'), sum('later'), 'Takes over if the first one fails.');
    }
    if (c.envs === 'two' && data !== 'none') flat('Safety', 'Private testing copy', data === 'firebase' ? [0, 5] : data === 'supabase' ? [10, 25] : cloud ? [30, 60] : [20, 35], 'A small copy for trying changes.');

    if (c.pick.auth === 'service') table('Sign-in', 'Sign-in service', 'service', has(c.methods, 'sso') ? 'Company sign-in may need a higher plan.' : 'Free at first with most providers.');
    else if (has(c.methods, 'sso')) add('Sign-in', 'Company sign-in', [0, 15], [15, 100], 'Often included for the first few users.');

    if (has(c.services, 'email')) table('Extras', 'Sending emails', 'email', 'Free for about 3,000 a month.', light);
    if (has(c.services, 'push')) table('Extras', 'Texts and phone alerts', 'push', 'Phone alerts are nearly free. Texts are not.');
    if (has(c.services, 'maps')) table('Extras', 'Maps', 'maps', 'Free at first, then per use.', light);
    if (has(c.services, 'ai')) table('Extras', 'AI', 'ai', 'Depends on how much people use it. Set a limit.');
    if (c.domain === 'custom') flat('Extras', 'Web address', [1, 2], 'About $10 to $20 a year.');

    const total = key => [0, 1].map(i => lines.reduce((n, l) => n + l[key][i], 0));
    return { lines, now: total('now'), later: total('later'), excluded: excluded(c) };
  }

  function excluded(c) {
    const out = ['Paying people to design, build and maintain it'];
    if (has(c.services, 'payments')) out.push(c.payModel === 'split' ? 'Card fees, usually around 3% of each sale, plus payout fees for sellers' : 'Card fees, usually around 3% of each sale');
    if (has(c.sensitive, 'health')) out.push('Higher plans that meet health information rules. These can cost several hundred dollars a month');
    if (c.protect === 'extra') out.push('Independent security checks');
    if (c.owner === 'team') out.push('Extra hosting seats for each developer');
    out.push('Local taxes and currency changes');
    return out;
  }

  /* ---------- Choices that do not work together ---------- */

  function conflicts(c) {
    const out = [];
    const p = c.pick;
    const add = (step, message, ...fixes) => out.push({ step, message, fixes: fixes.map(([d, id]) => ({ decision: d, id, label: `Use ${decision(d).options.find(o => o.id === id).name}` })) });
    if (p.frontend === 'html' && c.screen === 'app') add('frontend', 'You said people will work inside your product. Building those screens in plain HTML usually takes longer and costs more to change.', ['frontend', c.rec.frontend]);
    if (c.appStore === 'store' && p.frontend !== 'native') add('frontend', `You want to be in the app stores, but ${picked(c, 'frontend').name} makes a website.`, ['frontend', 'native']);
    if (p.backend === 'none' && !c.staticOnly) add('backend', 'You chose features that need to save information, but no backend to save it.', ['backend', c.rec.backend]);
    if (p.backend === 'supabase' && p.database !== 'postgres') add('database', `Supabase only works with PostgreSQL. To use ${picked(c, 'database').name}, you would need a different backend.`, ['database', 'postgres'], ['backend', 'node']);
    if (p.backend === 'firebase' && p.database !== 'firestore') add('database', `Firebase comes with Firestore. Using ${picked(c, 'database').name} means paying for and connecting a second service.`, ['database', 'firestore'], ['backend', 'supabase']);
    return out.map(x => ({ ...x, fixes: x.fixes.filter(f => f.id !== p[f.decision]) }));
  }

  /* ---------- Legal and growth notes ---------- */

  function privacy(c) {
    const out = [];
    const personal = has(c.sensitive, 'personal') || has(c.sensitive, 'health') || has(c.sensitive, 'money') || c.accounts === 'yes';
    if (personal && (c.region === 'eu' || c.region === 'mixed')) out.push({ name: 'GDPR', text: 'People in Europe and the UK can ask to see, correct or delete their information.' });
    if (personal && c.region === 'india') out.push({ name: 'DPDP Act', text: 'People in India must give clear consent and be able to withdraw it.' });
    if (has(c.sensitive, 'health')) out.push({ name: 'Health rules', text: 'In the United States, HIPAA may apply. You would need signed agreements with every provider that holds health information.' });
    if (has(c.services, 'payments')) out.push({ name: 'PCI DSS', text: 'Let your payment provider collect card details, so they never reach your own systems.' });
    return out;
  }

  function limits(c) {
    const out = [];
    const add = (when, then) => out.push({ when, then });
    if (c.pick.backend === 'none') add('If you want accounts, saved orders or bookings', 'you will need to add a backend. Your pages can stay as they are.');
    if (c.pick.backend === 'supabase') add('If you pass about 50,000 active users or your rules become complicated', 'move the busiest parts to your own backend. Your PostgreSQL data can move with you.');
    if (c.pick.backend === 'firebase') add('If usage grows quickly', 'the bill grows with it. Set spending alerts, and expect a rebuild if you ever leave Google.');
    if (['node', 'dotnet', 'django'].includes(c.pick.backend)) add('If one server is no longer enough', 'add more servers side by side. Ask your developers to plan for this from the start.');
    if (c.pick.database === 'mongo' || c.pick.database === 'firestore') { if (c.shape === 'linked' || c.reports === 'yes') add('If you need detailed reports', 'you may have to copy information into a second database.'); }
    if (c.pick.database === 'postgres' || c.pick.database === 'mysql') { if (c.volume !== 'small') add('If searches begin to slow down', 'a specialist can usually tune the database before you pay for a bigger one.'); }
    if (c.fileKind === 'large') add('If people upload a lot of video', 'storage could cost more than everything else. Limit file sizes and lengths.');
    if (has(c.services, 'ai')) add('If AI becomes popular with users', 'cost rises with every request. Set a monthly limit for each person.');
    if (c.pick.frontend === 'html') add('If pages need to become interactive', 'rebuild those pages in a toolkit such as Vue or React.');
    if (c.uptime !== 'always') add('If going offline starts to cost you money', 'add a second copy that takes over by itself.');
    return out;
  }

  /* ---------- Words ---------- */

  const label = (id, value) => { const o = question(id).options.find(x => x.id === value); return o ? o.label : ''; };
  function answerText(q, value) {
    if (value === undefined || value === null) return '';
    if (q.type === 'text') return (value.name || '').trim() || 'Untitled project';
    if (q.type === 'multi') return value.map(v => label(q.id, v)).join(', ');
    return label(q.id, value);
  }

  const join = list => (list.length < 2 ? list.join('') : `${list.slice(0, -1).join(', ')} and ${list[list.length - 1]}`);
  function describe(c) {
    const kind = { website: 'a website', saas: 'online software', mobile: 'a mobile app', marketplace: 'a marketplace', store: 'an online store', internal: 'an internal tool', other: 'a digital product' }[c.type];
    const who = { public: 'the general public', business: 'other businesses', team: 'your own team', community: 'a group or community' }[c.audience];
    const doing = { pages: 'read information', forms: 'send requests', catalogue: 'browse items', search: 'search and filter', booking: 'make bookings', chat: 'message each other', profiles: 'keep a profile', reviews: 'leave reviews', reports: 'see reports', workflow: 'assign and approve work', admin: '' };
    const actions = c.features.map(f => doing[f]).filter(Boolean);
    const n = c.name === 'your project' ? 'Your project' : c.name;
    const parts = [`${n} is ${kind} for ${who}.`];
    if (actions.length) parts.push(`People can ${join(actions)}.`);
    parts.push({ yes: 'They sign in to their own account.', staff: 'Only your team signs in.', no: 'Nobody needs to sign in.' }[c.accounts]);
    if (c.payModel) parts.push({ once: 'They pay for each purchase.', subscription: 'They pay a regular subscription.', split: 'Payments are shared between sellers and you.' }[c.payModel]);
    return parts.join(' ');
  }

  const money = ([lo, hi]) => {
    const f = n => `$${Math.round(n).toLocaleString('en-US')}`;
    return hi === 0 ? 'Free' : lo === hi ? f(lo) : `${f(lo)} to ${f(hi)}`;
  };

  /* What one change did to the plan. Costs appear once we know the number of users,
     and advice only for the decisions listed, so early answers stay free of noise. */
  function compare(before, after, decisionIds) {
    const out = [];
    const a = complexity(before), b = complexity(after);
    if (a.level.id !== b.level.id) out.push(`Complexity is now ${b.level.name.toLowerCase()} (was ${a.level.name.toLowerCase()}).`);
    else if (a.score !== b.score) out.push(b.score > a.score ? 'A little more to build.' : 'A little less to build.');
    const x = costs(before).now, y = costs(after).now;
    if (after.answered.has('users') && before.answered.has('users') && (x[0] !== y[0] || x[1] !== y[1])) out.push(`Monthly estimate is now ${money(y)} (was ${money(x)}).`);
    DECISIONS.filter(d => decisionIds.includes(d.id)).forEach(d => {
      if (before.rec[d.id] !== after.rec[d.id]) out.push(`${d.label}: we now suggest ${d.options.find(o => o.id === after.rec[d.id]).name}.`);
    });
    return out;
  }

  function sampleState(id) {
    const sample = SAMPLES.find(s => s.id === id);
    const state = newState();
    if (!sample) return state;
    state.answers = JSON.parse(JSON.stringify(sample.answers));
    const c = resolve(state);
    DECISIONS.forEach(d => { state.picks[d.id] = { id: c.rec[d.id], rec: c.rec[d.id] }; });
    state.reached = STEPS.length - 1;
    state.step = STEPS[0].id;
    return state;
  }

  const api = { STORAGE_KEY, newState, cleanState, cleanAnswer, resolve, rank, question, decision, stepIndex, stepQuestions, stepDecisions, unanswered, picked, needsReview, stepStatus, complexity, simplify, costs, conflicts, privacy, limits, answerText, describe, compare, money, sampleState, text, LEVELS };
  if (node) module.exports = api; else root.Logic = api;
})(typeof self !== 'undefined' ? self : this);
