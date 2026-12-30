/* Turns a sentence into a rough first draft for the homepage, by looking for everyday words.
   It only guesses. The questions in builder.html are what make a plan accurate.
   No AI or outside service is used, and nothing leaves the page. */
(function (root) {
  'use strict';

  const node = typeof module !== 'undefined' && module.exports;
  const L = node ? require('./logic.js') : root.Logic;

  /* The first match wins, so the more specific kinds come first. */
  const TYPES = [
    ['mobile', /\b(mobile|phone|iphone|android|ios) ?(app|application)s?\b|\b(iphone|android)\b/],
    ['marketplace', /\bmarketplace\b|\b(sellers|vendors|landlords|freelancers|tutors|cleaners|babysitters|dog walkers|plumbers|handymen|coaches)\b/],
    ['store', /\bonline (store|shop)\b|\be-?commerce\b|\b(sell|selling|checkout|shopping cart)\b/],
    ['internal', /\b(dashboard|internal|employees?|expenses?|inventory|back office|timesheets?)\b|\b(my|our) (staff|team|company)\b/],
    ['saas', /\b(saas|software|crm|invoic\w+|subscriptions?)\b/],
    ['website', /\b(website|web site|landing page|portfolio|blog)\b/]
  ];
  const FEATURES = [
    ['booking', 'bookings', /\b(book|booking|bookings|appointments?|reserv\w+)\b(?! (club|shop|store))/],
    ['chat', 'messages', /\b(chat|messag\w+)\b/],
    ['reviews', 'reviews', /\b(reviews?|ratings?)\b/],
    ['search', 'search', /\b(find|search|discover|filter)\b/],
    ['catalogue', 'a list to browse', /\b(browse|catalog(ue)?|listings?|menu|products)\b/],
    ['reports', 'reports', /\b(reports?|charts?|analytics|dashboard|track|tracking)\b/],
    ['workflow', 'approvals and tasks', /\b(approv\w+|assign\w*|tasks?)\b/],
    ['profiles', 'profiles', /\b(profiles?|members?)\b/],
    ['forms', 'forms', /\b(forms?|contact|enquir\w+|inquir\w+|requests?)\b/]
  ];
  const SERVICES = [
    ['payments', 'payments', /\b(pay|pays|paid|payments?|sell|selling|checkout|subscriptions?|charge)\b/],
    ['email', 'email', /\b(emails?|newsletters?)\b/],
    ['push', 'alerts', /\b(notif\w+|remind\w*|alerts?|sms|text messages?)\b/],
    ['uploads', 'file uploads', /\b(upload\w*|photos?|receipts?|documents?|videos?)\b/],
    ['maps', 'maps', /\b(maps?|nearby|near me|directions)\b/],
    ['calendar', 'calendars', /\bcalendars?\b/],
    ['ai', 'AI', /(?<!\b(with|using) )\b(ai|gpt)\b|\bchatbot\b/]
  ];

  /* Returns null until there is something to go on, otherwise { state, heard }. */
  function sketch(input) {
    const words = String(input || '').toLowerCase();
    const type = TYPES.find(([, test]) => test.test(words));
    const features = FEATURES.filter(([, , test]) => test.test(words));
    const services = SERVICES.filter(([, , test]) => test.test(words));
    const health = /\b(patients?|medical|health|clinics?|doctors?|therap\w+)\b/.test(words);
    if (!type && !features.length && !services.length && !health) return null;

    const state = L.newState();
    if (type) state.answers.type = type[0];
    /* Start from what this kind of product usually has, then add what was mentioned. */
    const usual = type ? L.question('features').suggest(L.resolve(state)) : [];
    const wanted = L.cleanAnswer(L.question('features'), usual.concat(features.map(f => f[0])));
    if (wanted) state.answers.features = wanted;
    if (services.length) state.answers.services = services.map(s => s[0]);
    if (/\bvideos?\b/.test(words)) state.answers.fileKind = 'large';
    if (health) state.answers.sensitive = ['personal', 'health'];

    const heard = (type ? [L.answerText(L.question('type'), type[0]).replace(/ \(.*/, '').toLowerCase()] : [])
      .concat(features.map(f => f[1]), services.map(s => s[1]), health ? ['health information'] : []);
    return { state, heard };
  }

  const api = { sketch };
  if (node) module.exports = api; else root.Sketch = api;
})(typeof self !== 'undefined' ? self : this);
