/* Every step and question in the guide. Edit wording here.
   A question may have:
     show(c)     only asked when this returns true
     suggest(c)  the answer used for "Not sure? Choose for me"
     because(c)  the reason given for that suggestion
   `c` holds all answers so far (see resolve() in logic.js). */
(function (root) {
  'use strict';

  const has = (list, id) => Array.isArray(list) && list.includes(id);
  const opt = (id, label, desc, good, watch, cost) => ({ id, label, desc, good, watch, cost });

  const STEPS = [
    { id: 'discovery', about: 'What you want to make, and who it is for', name: 'Your idea', title: 'Let’s start with your idea', intro: 'Tell us what you want to make, in everyday words. There are no wrong answers, and you can change anything later.' },
    { id: 'scope', about: 'How big the first version should be', name: 'Scope', title: 'How big should the first version be?', intro: 'Size affects time and cost more than any technology does. These questions help you start with the right amount.' },
    { id: 'frontend', about: 'How the screens should be built', name: 'Frontend', title: 'What people see and use', intro: 'The frontend is every screen, button and form your users touch. We will suggest how it should be built.' },
    { id: 'backend', about: 'What runs behind the scenes', name: 'Backend', title: 'What happens behind the scenes', intro: 'The backend does the work users never see: saving information, checking rules and sending emails.' },
    { id: 'database', about: 'Where information is kept', name: 'Database', title: 'Where your information lives', intro: 'A database is an organised store for everything your product needs to remember.' },
    { id: 'security', about: 'Who can get in, and what they can do', name: 'Sign-in', title: 'Who gets in, and what they can do', intro: 'Good security protects your users without getting in their way.' },
    { id: 'hosting', about: 'Where it runs, and what that costs', name: 'Hosting', title: 'Putting it on the internet', intro: 'Hosting is the computer space your product runs on. It is the main thing you pay for every month.' },
    { id: 'blueprint', about: 'Your finished plan, ready to approve', name: 'Blueprint', title: 'Your blueprint', intro: 'Everything you decided, in one place. Check it, change what you like, then approve it.' }
  ];

  const FEATURE_HINTS = {
    website: ['pages', 'forms'], saas: ['profiles', 'reports', 'admin'], mobile: ['profiles', 'search'],
    marketplace: ['catalogue', 'search', 'profiles', 'reviews', 'admin'], store: ['catalogue', 'search', 'admin'],
    internal: ['reports', 'workflow', 'admin'], other: ['pages', 'forms']
  };
  const SERVICE_HINTS = {
    website: ['email'], saas: ['payments', 'email'], mobile: ['push'], marketplace: ['payments', 'email'],
    store: ['payments', 'email'], internal: ['email'], other: ['email']
  };

  const QUESTIONS = [
    /* ---------- 1. Your idea ---------- */
    {
      id: 'idea', step: 'discovery', type: 'text', title: 'What do you want to make?',
      why: 'We use your words to explain every later choice in terms of your project.',
      fields: [
        { id: 'name', label: 'Project name', hint: 'A working title is fine.', example: 'For example: TutorNest', max: 40 },
        { id: 'problem', label: 'What problem does it solve, and for whom?', hint: 'One or two sentences.', example: 'For example: Parents struggle to find trusted local tutors and book a time that suits them.', max: 280, long: true }
      ]
    },
    {
      id: 'type', step: 'discovery', type: 'single', title: 'Which of these is closest to it?',
      why: 'Each kind of product needs different things. This decides which questions we ask next.',
      suggest: () => 'other', because: () => 'We will keep the options open and learn more from your next answers.',
      options: [
        opt('website', 'Website', 'Pages people visit to read about something', 'Quickest and cheapest to launch', 'Needs rework if visitors later need accounts', 'Often free to $20 a month'),
        opt('saas', 'Online software (SaaS)', 'A tool people sign in to, often with a subscription', 'Regular income, updates reach everyone at once', 'Needs accounts, billing and ongoing support', 'Usually $25 a month and up'),
        opt('mobile', 'Mobile app', 'Something people use mainly on their phone', 'Always at hand, can send alerts', 'App stores add review time and rules', 'Adds yearly store fees'),
        opt('marketplace', 'Marketplace', 'Brings buyers and sellers together', 'Grows as each side attracts the other', 'You build for two groups, and money moves between them', 'Payment and support costs grow with sales'),
        opt('store', 'Online store', 'Sells your own products or services', 'A well-understood path with clear income', 'Stock, delivery and refunds need planning', 'Card fees on each sale'),
        opt('internal', 'Dashboard or internal tool', 'Helps a team track or manage work', 'Few users, so it stays inexpensive', 'Must fit how the team already works', 'Usually under $50 a month'),
        opt('other', 'Something else', 'None of these quite fits', 'Keeps your options open', 'Our advice will be more general', 'Depends on later answers')
      ]
    },
    {
      id: 'audience', step: 'discovery', type: 'single', title: 'Who will use it most?',
      why: 'A public product must be easy to find and join. A team tool must be private and quick to use.',
      suggest: c => ({ internal: 'team', saas: 'business' }[c.type] || 'public'),
      because: () => 'This is the most common audience for the kind of product you chose.',
      options: [
        opt('public', 'The general public', 'Anyone can find it and use it', 'The largest possible audience', 'Must work for every device and ability', 'Grows with visitors'),
        opt('business', 'Other businesses', 'Companies and the people who work there', 'Fewer, higher-value customers', 'They often ask about security and company sign-in', 'Company sign-in can cost extra'),
        opt('team', 'My own team', 'Colleagues inside one organisation', 'You can ask users directly what they need', 'Holds private company information', 'Low, because user numbers are small'),
        opt('community', 'A group or community', 'Members of a club, school or network', 'Members help shape it', 'Needs rules for membership and content', 'Usually low')
      ]
    },
    {
      id: 'features', step: 'discovery', type: 'multi', title: 'What should people be able to do?',
      why: 'Each feature adds work. Naming them now stops surprises later.',
      hint: 'Choose any that apply.',
      suggest: c => FEATURE_HINTS[c.type] || FEATURE_HINTS.other,
      because: () => 'Most products of this kind start with these features.',
      common: c => FEATURE_HINTS[c.type] || [],
      options: [
        opt('pages', 'Read information pages', 'About, help, news or articles', 'Simple and useful for search engines', 'Someone has to keep them current', 'Almost nothing'),
        opt('forms', 'Send a form or request', 'Contact, sign-up or enquiry', 'An easy way to hear from people', 'Attracts spam without protection', 'Almost nothing'),
        opt('catalogue', 'Browse a list of items', 'Products, people, places or jobs', 'Helps people compare', 'Needs good photos and descriptions', 'Low'),
        opt('search', 'Search and filter', 'Find the right thing quickly', 'Vital once there are many items', 'Advanced search takes more work', 'Low at first'),
        opt('booking', 'Book a time or place', 'Appointments, classes or rooms', 'Saves back-and-forth messages', 'Must prevent double booking', 'Low, but more build time'),
        opt('chat', 'Message each other', 'Private or group conversations', 'Keeps people in your product', 'Needs reporting and blocking tools', 'Adds live-update costs'),
        opt('profiles', 'Have a personal profile', 'Name, photo and preferences', 'Makes the product feel personal', 'Holds personal information', 'Low'),
        opt('reviews', 'Leave ratings or reviews', 'Share experiences with others', 'Builds trust', 'Needs moderation', 'Low'),
        opt('reports', 'See charts and reports', 'Totals, trends and exports', 'Turns information into decisions', 'Depends on well-organised data', 'Low to medium'),
        opt('workflow', 'Assign and approve work', 'Tasks, stages and sign-off', 'Makes responsibility clear', 'The rules can become complicated', 'Mostly build time'),
        opt('admin', 'Manage everything as an admin', 'A private area for you', 'You will not need a developer for daily changes', 'Easy to forget when planning', 'Mostly build time')
      ]
    },
    {
      id: 'accounts', step: 'discovery', type: 'single', title: 'Will people need to sign in?',
      why: 'Accounts let you remember people, but they also make you responsible for their information.',
      suggest: c => (c.type === 'website' ? 'no' : c.type === 'store' ? 'staff' : 'yes'),
      because: c => (c.type === 'website' ? 'Most websites work well without accounts.' : c.type === 'store' ? 'Shoppers buy more easily when they do not have to register.' : 'The features you chose depend on knowing who is using them.'),
      options: [
        opt('yes', 'Yes, users have accounts', 'People sign up and come back to their own information', 'Personal, saved experiences', 'You must protect personal information', 'Often free up to 50,000 users'),
        opt('staff', 'Only my team signs in', 'Visitors browse freely and staff manage the content', 'Simple for visitors', 'Visitors cannot save anything', 'Usually free'),
        opt('no', 'No sign-in at all', 'Everyone sees the same thing', 'Least to build and protect', 'Harder to add later', 'Nothing')
      ]
    },
    {
      id: 'services', step: 'discovery', type: 'multi', title: 'Does it need any of these extras?',
      why: 'These usually come from other companies. Connecting to them is faster and safer than building your own.',
      hint: 'Choose any that apply.',
      suggest: c => SERVICE_HINTS[c.type] || SERVICE_HINTS.other,
      because: () => 'These are the usual extras for this kind of product.',
      common: c => SERVICE_HINTS[c.type] || [],
      options: [
        opt('payments', 'Take payments', 'Cards and digital wallets', 'The provider handles card details', 'Refunds and disputes need a process', 'A fee on each sale'),
        opt('email', 'Send emails', 'Confirmations, reminders and receipts', 'Reaches everyone', 'Can land in spam if set up badly', 'Often free up to 3,000 a month'),
        opt('push', 'Send texts or phone alerts', 'For things that cannot wait', 'Seen within minutes', 'Too many will annoy people', 'Texts are charged per message'),
        opt('uploads', 'Upload files', 'Photos, documents or video', 'Less paperwork', 'Files need size limits and virus checks', 'Grows with storage'),
        opt('maps', 'Show maps or locations', 'Find places nearby', 'Easy to understand', 'Location is personal information', 'Free at first, then per use'),
        opt('calendar', 'Connect to calendars', 'Google or Outlook', 'Avoids missed appointments', 'Google and Microsoft may review your app', 'Mostly build time'),
        opt('ai', 'Use AI', 'Writing, summarising or answering', 'Can save users a lot of time', 'Can be wrong, so people must check it', 'Charged per use'),
        opt('none', 'None of these', 'Keep it simple for now', 'Less to set up', 'You can add them later', 'Nothing')
      ]
    },
    {
      id: 'payModel', step: 'discovery', type: 'single', title: 'How will the money move?',
      show: c => has(c.services, 'payments'),
      why: 'You chose payments. A single payment is simple. Splitting money between people is not.',
      suggest: c => ({ marketplace: 'split', saas: 'subscription' }[c.type] || 'once'),
      because: () => 'This is how products of this kind usually charge.',
      options: [
        opt('once', 'One payment at a time', 'People pay for each item or booking', 'Simplest to build and explain', 'Income varies month to month', 'A fee on each sale'),
        opt('subscription', 'Regular subscription', 'People pay monthly or yearly', 'Predictable income', 'Failed cards and cancellations need handling', 'A fee on each payment, sometimes a billing fee too'),
        opt('split', 'Split between sellers and me', 'Buyers pay, sellers receive, you keep a share', 'You earn as sellers earn', 'Sellers must prove their identity', 'Extra fees for each payout')
      ]
    },
    {
      id: 'fileKind', step: 'discovery', type: 'single', title: 'What will people upload?',
      show: c => has(c.services, 'uploads'),
      why: 'You chose uploads. A minute of video can take as much space as hundreds of documents.',
      suggest: () => 'small', because: () => 'Photos and documents cover most needs at first.',
      options: [
        opt('small', 'Photos and documents', 'Small files, a few at a time', 'Included in most hosting plans', 'Large photos should be shrunk automatically', 'Little or nothing'),
        opt('large', 'Video or very large files', 'Recordings, footage or design files', 'Richer content', 'Slow on weak connections', 'Can become your largest bill')
      ]
    },

    /* ---------- 2. Scope ---------- */
    {
      id: 'stage', step: 'scope', type: 'single', title: 'What do you need this first version to do?',
      why: 'A version that tests an idea can skip a lot that a commercial product cannot.',
      suggest: () => 'mvp', because: () => 'Starting small lets you learn from real users before you spend more.',
      options: [
        opt('test', 'Test an idea', 'Something basic to show a few people', 'Fast and cheap to learn from', 'Not ready for paying customers', 'Often free'),
        opt('mvp', 'Launch a simple first version (MVP)', 'Only the essentials, but good enough for real use', 'Real feedback without a large bill', 'You must say no to some features', 'Low'),
        opt('commercial', 'Launch a complete product', 'Polished, supported and ready to sell', 'Ready to compete from day one', 'Takes much longer before anyone uses it', 'Highest, both to build and to run')
      ]
    },
    {
      id: 'count', step: 'scope', type: 'single',
      title: c => (c.features.length > 1 ? `You picked ${c.features.length} features. How many must be there on day one?` : 'How many features must be there on day one?'),
      why: 'Each feature needs designing, building and testing. The rest can follow after launch.',
      suggest: c => (c.stage === 'commercial' && c.features.length > 7 ? 'many' : c.features.length > 3 && c.stage !== 'test' ? 'some' : 'few'),
      because: () => 'This fits the features you picked and the kind of launch you want.',
      options: [
        opt('few', '1 to 3', 'Just the heart of the product', 'Quickest way to launch', 'Some users will ask for more', 'Lowest build cost'),
        opt('some', '4 to 7', 'A well-rounded first version', 'Covers most everyday needs', 'Needs careful planning', 'Medium build cost'),
        opt('many', '8 or more', 'A broad product from the start', 'Fewer gaps at launch', 'More to test, fix and explain', 'Highest build cost')
      ]
    },
    {
      id: 'users', step: 'scope', type: 'single', title: 'How many people might use it each month in the first year?',
      why: 'We use this for every cost estimate. A guess is fine, because most tools can grow with you.',
      suggest: c => (c.audience === 'team' || c.stage === 'test' ? 'u1' : 'u2'),
      because: () => 'Most new products reach this range in their first year.',
      options: [
        opt('u1', 'Fewer than 500', 'A team, a club or early testers', 'Free plans often cover it', 'Little feedback to learn from', 'Often free to $25 a month'),
        opt('u2', '500 to 5,000', 'A healthy first year for most products', 'Fits standard starter plans', 'Support requests begin to add up', 'Roughly $25 to $75 a month'),
        opt('u3', '5,000 to 50,000', 'An established audience', 'Strong proof of demand', 'Speed and monitoring matter', 'Roughly $75 to $400 a month'),
        opt('u4', 'More than 50,000', 'A large launch or existing customer base', 'Lower cost per user', 'Needs people looking after it', 'Several hundred dollars a month and up')
      ]
    },
    {
      id: 'interact', step: 'scope', type: 'single', title: 'Will users interact with each other?',
      show: c => c.accounts === 'yes',
      why: 'When people can contact each other, you also need privacy settings, reporting and moderation.',
      suggest: c => (c.type === 'marketplace' || has(c.features, 'chat') || has(c.features, 'reviews') ? 'yes' : 'no'),
      because: c => (c.type === 'marketplace' || has(c.features, 'chat') || has(c.features, 'reviews') ? 'The features you chose connect people to each other.' : 'Nothing you chose so far depends on it.'),
      options: [
        opt('yes', 'Yes', 'They message, book, share or review', 'Gives people a reason to return', 'You are responsible for keeping people safe', 'More build and support time'),
        opt('no', 'No', 'Each person uses it on their own', 'Simpler and more private', 'Grows more slowly by word of mouth', 'No extra cost')
      ]
    },
    {
      id: 'realtime', step: 'scope', type: 'single', title: 'How quickly must changes appear on screen?',
      show: c => c.accounts !== 'no',
      why: 'Instant updates need a connection that stays open for every user, which costs more to build and run.',
      suggest: c => (has(c.features, 'chat') ? 'live' : 'soon'),
      because: c => (has(c.features, 'chat') ? 'You chose messaging, and people expect messages to arrive at once.' : 'Very few products truly need instant updates.'),
      options: [
        opt('live', 'Instantly', 'Like a chat or a live score', 'Feels lively and connected', 'Harder to build and test', 'Adds a little per active user'),
        opt('soon', 'Within a minute, or on refresh', 'Like email or online banking', 'Fine for most products', 'Two people may briefly see different things', 'No extra cost')
      ]
    },
    {
      id: 'sensitive', step: 'scope', type: 'multi', title: 'Will it hold any private information?',
      why: 'Some information is protected by law. Knowing now is far cheaper than fixing it later.',
      hint: 'Choose any that apply.',
      suggest: c => (c.accounts === 'yes' ? ['personal'] : ['none']),
      because: c => (c.accounts === 'yes' ? 'Accounts include names and email addresses, which count as personal information.' : 'Without user accounts you will hold very little.'),
      options: [
        opt('personal', 'Personal details', 'Names, addresses or contact details', 'Needed for most accounts', 'Privacy laws such as GDPR may apply', 'Mostly setup time'),
        opt('health', 'Health information', 'Medical records, symptoms or treatment', 'Makes health services possible', 'Strict rules such as HIPAA may apply', 'Higher hosting and legal costs'),
        opt('money', 'Financial records', 'Invoices, salaries or bank details', 'Useful for business tools', 'Card details must stay with your payment provider', 'Extra security work'),
        opt('business', 'Business-critical information', 'Contracts, stock or private plans', 'One reliable source for the team', 'Losing it could stop work', 'Better backups'),
        opt('none', 'None of these', 'Nothing private', 'Least to protect', 'Review this if you add accounts', 'Nothing')
      ]
    },
    {
      id: 'region', step: 'scope', type: 'single', title: 'Where will most of those people live?',
      show: c => c.sensitive.some(s => s === 'personal' || s === 'health' || s === 'money'),
      why: 'Privacy rules depend on where people live. They can also decide where information must be stored.',
      suggest: () => 'mixed', because: () => 'Planning for several regions is the safest assumption.',
      options: [
        opt('eu', 'Europe or the UK', 'GDPR and UK GDPR', 'One clear set of rules', 'People can ask to see or delete their information', 'Setup and legal advice'),
        opt('us', 'United States', 'Rules vary by state and industry', 'Widest choice of providers', 'Health information has its own law', 'Setup and legal advice'),
        opt('india', 'India', 'Digital Personal Data Protection Act', 'Local hosting is widely available', 'Consent must be clear and easy to withdraw', 'Setup and legal advice'),
        opt('mixed', 'Several places, or not sure', 'We will plan for the stricter rules', 'Ready to grow into new countries', 'Slightly more work at the start', 'Setup and legal advice')
      ]
    },

    /* ---------- 3. Frontend ---------- */
    {
      id: 'appStore', step: 'frontend', type: 'single', title: 'Must people download it from an app store?',
      show: c => c.type === 'mobile',
      why: 'You chose a mobile app. A website can also sit on a phone’s home screen, and it costs less to build.',
      suggest: () => 'store', because: () => 'Most people look for mobile apps in a store.',
      options: [
        opt('store', 'Yes, App Store and Google Play', 'A true phone app', 'Best phone features and visibility', 'Each release goes through store review', 'About $99 a year for Apple, $25 once for Google'),
        opt('web', 'No, a phone-friendly website is fine', 'Opens from a link and can be added to the home screen', 'One version for every device', 'Fewer phone features', 'No store fees')
      ]
    },
    {
      id: 'screen', step: 'frontend', type: 'single', title: 'What will people mostly do on screen?',
      why: 'Reading needs very little code. Working inside a tool all day needs much more.',
      suggest: c => (c.type === 'website' ? 'read' : c.type === 'store' || c.type === 'marketplace' ? 'browse' : 'app'),
      because: () => 'This is typical for the kind of product you chose.',
      options: [
        opt('read', 'Mostly read', 'Pages, articles and pictures', 'Loads fast and rarely breaks', 'Limited interaction', 'Lowest'),
        opt('browse', 'Browse, search and fill in forms', 'Like booking a hotel', 'Familiar to everyone', 'Forms need careful testing', 'Medium'),
        opt('app', 'Work inside it', 'Like online banking or a project tool', 'Can handle complicated jobs', 'More to design, build and maintain', 'Highest')
      ]
    },
    {
      id: 'seo', step: 'frontend', type: 'single', title: 'Should people find it through Google?',
      why: 'Search engines prefer pages that are ready the moment they open, which changes how we build them.',
      suggest: c => (c.audience === 'team' ? 'no' : 'yes'),
      because: c => (c.audience === 'team' ? 'Your team will already know where to find it.' : 'Search is a free way for new people to discover you.'),
      options: [
        opt('yes', 'Yes, that matters', 'New visitors should find us by searching', 'Free, long-lasting visitors', 'Takes months to show results', 'Some extra build time'),
        opt('no', 'No, people will have a link', 'Private, or shared directly', 'Simpler to build', 'You need another way to reach people', 'No extra cost')
      ]
    },
    {
      id: 'owner', step: 'frontend', type: 'single', title: 'Who will look after it once it is live?',
      why: 'Software needs regular updates. The best choice is one the people looking after it can manage.',
      suggest: () => 'freelancer', because: () => 'Most first products are looked after by outside help.',
      options: [
        opt('self', 'Me, with little technical help', 'I want as few chores as possible', 'No one to hire', 'Difficult problems may need paid help', 'Your time'),
        opt('freelancer', 'A freelancer or agency', 'Someone I can call when needed', 'Skilled help without a full-time salary', 'Choose popular tools so others can take over', 'Paid by the hour or month'),
        opt('team', 'Our own developers', 'We have, or will hire, a technical team', 'Full knowledge stays with you', 'The largest ongoing cost', 'Salaries')
      ]
    },

    /* ---------- 4. Backend ---------- */
    {
      id: 'logic', step: 'backend', type: 'single', title: 'How complicated are the rules it must follow?',
      show: c => !c.staticOnly,
      why: 'Ready-made backends handle simple rules well. Complicated rules need code written for you.',
      suggest: c => (has(c.features, 'workflow') || has(c.features, 'booking') || c.payModel === 'split' ? 'some' : 'simple'),
      because: c => (has(c.features, 'workflow') || has(c.features, 'booking') || c.payModel === 'split' ? 'Bookings, approvals and shared payments all follow a few rules.' : 'Most first versions mainly save and show information.'),
      options: [
        opt('simple', 'Simple', 'Save information and show it again', 'Quick to build', 'Less room for unusual needs', 'Lowest'),
        opt('some', 'A few rules', '“No double bookings” or “managers approve over $500”', 'Handles most real businesses', 'Write the rules down before building', 'Medium'),
        opt('complex', 'Many connected rules', 'Pricing engines, insurance or scheduling for hundreds of people', 'Can become your advantage', 'Needs experienced developers', 'Highest')
      ]
    },
    {
      id: 'jobs', step: 'backend', type: 'single', title: 'Should it do work on its own, with nobody watching?',
      show: c => !c.staticOnly,
      why: 'Reminders and reports have to run even when nobody has the product open.',
      suggest: c => (has(c.services, 'email') || has(c.services, 'push') || has(c.features, 'booking') ? 'scheduled' : 'none'),
      because: c => (has(c.services, 'email') || has(c.services, 'push') || has(c.features, 'booking') ? 'Your reminders and messages need to go out on time.' : 'Nothing you chose needs it yet.'),
      options: [
        opt('none', 'No', 'It only reacts when someone uses it', 'Nothing extra to look after', 'No automatic reminders', 'Nothing'),
        opt('scheduled', 'Yes, small regular jobs', 'Reminders, weekly reports or tidying up', 'Saves manual work', 'Someone should notice if a job fails', 'Usually included'),
        opt('heavy', 'Yes, long or heavy jobs', 'Converting video or processing thousands of records', 'Handles large workloads', 'Needs its own computing power', 'Adds a separate server')
      ]
    },
    {
      id: 'api', step: 'backend', type: 'single', title: 'Will other companies’ software need to connect to yours?',
      show: c => !c.staticOnly,
      why: 'That connection is called an API. Once others depend on it, you have to keep it stable.',
      suggest: c => (c.audience === 'business' && c.stage === 'commercial' ? 'yes' : 'no'),
      because: () => 'You can add this later without starting again.',
      options: [
        opt('no', 'No, or not yet', 'Only our own product uses it', 'Free to change things', 'Partners cannot connect yet', 'Nothing'),
        opt('yes', 'Yes', 'Partners or customers will connect their systems', 'Fits into customers’ existing tools', 'Needs documentation and support', 'More build time')
      ]
    },
    {
      id: 'control', step: 'backend', type: 'single', title: 'How much control do you need over the server?',
      show: c => !c.staticOnly,
      why: 'More control means more freedom, but also more jobs such as security updates and backups.',
      suggest: c => (c.owner === 'team' && c.stage === 'commercial' ? 'some' : 'managed'),
      because: c => (c.owner === 'team' && c.stage === 'commercial' ? 'Your developers can use the freedom without running every machine.' : 'It leaves you with the fewest technical chores.'),
      options: [
        opt('managed', 'Look after it for me', 'The provider handles updates and backups', 'Fewest chores', 'You work within the provider’s limits', 'Predictable monthly plan'),
        opt('some', 'Some control', 'Our own code on servers someone else maintains', 'Good balance', 'Needs a developer', 'Medium'),
        opt('full', 'Complete control', 'We decide exactly how everything runs', 'No limits', 'You are responsible when it breaks', 'Highest, mostly in people')
      ]
    },
    {
      id: 'skill', step: 'backend', type: 'single', title: 'What do your developers already know?',
      show: c => !c.staticOnly && c.owner === 'team',
      why: 'You said your own developers will look after it. Familiar tools mean faster work and fewer mistakes.',
      suggest: () => 'unsure', because: () => 'We will not favour any language. Ask your developers when you can.',
      options: [
        opt('js', 'JavaScript or TypeScript', 'The language of the web', 'Same language for frontend and backend', 'Many ways to do the same thing', 'Large hiring pool'),
        opt('dotnet', 'C# and .NET', 'Common in larger companies', 'Structured and dependable', 'Fewer freelancers use it', 'Often higher day rates'),
        opt('python', 'Python', 'Popular for data and AI', 'Readable, excellent for data', 'A second language beside the frontend', 'Large hiring pool'),
        opt('unsure', 'Not sure', 'We have not asked or hired yet', 'Keeps your options open', 'Our advice is less specific', 'No effect')
      ]
    },

    /* ---------- 5. Database ---------- */
    {
      id: 'shape', step: 'database', type: 'single', title: 'What does your information look like?',
      show: c => c.pick.backend !== 'none',
      why: 'This matters more than anything else here. Databases are built around the shape of information.',
      suggest: c => (['marketplace', 'store', 'saas', 'internal'].includes(c.type) || has(c.features, 'booking') || has(c.features, 'workflow') ? 'linked' : 'flexible'),
      because: c => (['marketplace', 'store', 'saas', 'internal'].includes(c.type) || has(c.features, 'booking') || has(c.features, 'workflow') ? 'Your product links people to things, such as a customer to an order.' : 'Your items look independent of each other.'),
      options: [
        opt('linked', 'Records that belong together', 'A customer has orders, and each order has items', 'Keeps everything consistent', 'Needs some planning first', 'No direct effect'),
        opt('flexible', 'Separate items that vary', 'Articles, notes or forms with different fields', 'Easy to change as you learn', 'Combining information is harder', 'No direct effect')
      ]
    },
    {
      id: 'volume', step: 'database', type: 'single', title: 'How much information will you store?',
      show: c => c.pick.backend !== 'none',
      why: 'Small amounts fit on starter plans. Very large amounts change what you pay and how you organise it.',
      suggest: c => ({ u1: 'small', u2: 'small', u3: 'medium', u4: 'large' }[c.users]),
      because: () => 'This matches the number of users you expect.',
      options: [
        opt('small', 'Thousands of records', 'Like a large spreadsheet', 'Fits starter plans', 'None worth worrying about', 'Free to $25 a month'),
        opt('medium', 'Hundreds of thousands', 'A busy shop’s orders over several years', 'Every option here can handle it', 'Searches need tuning', 'Roughly $25 to $100 a month'),
        opt('large', 'Millions or more', 'Sensor readings or a large app’s activity', 'Rich history to learn from', 'Needs regular expert attention', 'Often over $100 a month')
      ]
    },
    {
      id: 'reports', step: 'database', type: 'single', title: 'Will you ask it questions that combine information?',
      show: c => c.pick.backend !== 'none',
      why: '“Which customers spent the most last month?” is easy for some databases and hard for others.',
      suggest: c => (has(c.features, 'reports') || c.sensitive.includes('money') ? 'yes' : 'little'),
      because: c => (has(c.features, 'reports') || c.sensitive.includes('money') ? 'You need reports or financial records, and both depend on this.' : 'You did not ask for reports.'),
      options: [
        opt('yes', 'Yes, regularly', 'Reports, totals and trends', 'Answers appear in seconds', 'Information must be well organised', 'Low'),
        opt('little', 'Rarely', 'Mostly look things up one at a time', 'Any database will do', 'Reports may need extra work later', 'Nothing')
      ]
    },

    /* ---------- 6. Sign-in and security ---------- */
    {
      id: 'methods', step: 'security', type: 'multi', title: 'How should people sign in?',
      show: c => c.accounts !== 'no', hint: 'Choose any that apply. Two is usually enough.',
      why: 'Every extra step at sign-in loses some people. Offering a familiar way in helps.',
      suggest: c => (c.accounts === 'staff' ? ['email'] : ['email', 'social']),
      because: c => (c.accounts === 'staff' ? 'A small team does not need several ways in.' : 'Together these suit almost everyone.'),
      options: [
        opt('email', 'Email and password', 'The method everyone knows', 'Works for everyone', 'People forget and reuse passwords', 'Usually included'),
        opt('social', 'Google or another account', 'One tap with an account they already have', 'Fast, with no new password', 'Not everyone wants to link accounts', 'Usually included'),
        opt('link', 'A code or link by email', 'No password at all', 'Nothing to remember or steal', 'Depends on email arriving quickly', 'A few more emails'),
        opt('sso', 'Company sign-in (SSO)', 'Staff use their work account', 'Large customers often insist on it', 'Each customer needs setting up', 'Often a paid extra')
      ]
    },
    {
      id: 'roles', step: 'security', type: 'single', title: 'Should different people see different things?',
      show: c => c.accounts !== 'no',
      why: 'Clear permissions stop private information from reaching the wrong person.',
      suggest: c => (c.type === 'marketplace' || has(c.features, 'workflow') ? 'several' : 'admin'),
      because: c => (c.type === 'marketplace' ? 'Buyers, sellers and admins each need their own view.' : has(c.features, 'workflow') ? 'People who request and people who approve need different permissions.' : 'You will want an admin area that users cannot open.'),
      options: [
        opt('same', 'Everyone is equal', 'All accounts can do the same things', 'Simplest', 'No protected admin area', 'Nothing'),
        opt('admin', 'Users and admins', 'Admins can manage content and people', 'Covers most first versions', 'Give admin access to very few people', 'A little build time'),
        opt('several', 'Several roles', 'Such as buyer, seller, manager and admin', 'Precise control', 'Every screen must be tested for each role', 'More build and test time')
      ]
    },
    {
      id: 'mfa', step: 'security', type: 'single', title: 'Who should confirm sign-in with a second step?',
      show: c => c.accounts !== 'no',
      why: 'A code from a phone app stops most break-ins, even when a password has been stolen.',
      suggest: c => (c.sensitive.includes('health') || c.sensitive.includes('money') ? 'all' : 'admins'),
      because: c => (c.sensitive.includes('health') || c.sensitive.includes('money') ? 'You hold health or financial information, so every account is worth protecting.' : 'Admin accounts can see everything, so they matter most.'),
      options: [
        opt('none', 'Nobody', 'Password or link only', 'Quickest sign-in', 'One stolen password is enough to get in', 'Nothing'),
        opt('admins', 'Admins only', 'Protects the most powerful accounts', 'Strong protection where it counts', 'Admins need a phone app', 'Usually included'),
        opt('all', 'Everyone', 'Every user confirms with a second step', 'Best protection', 'Some people will find it a nuisance', 'App codes are usually included, text messages cost extra')
      ]
    },
    {
      id: 'protect', step: 'security', type: 'single', title: 'How carefully should stored information be protected?',
      show: c => c.accounts !== 'no' || !c.sensitive.includes('none'),
      why: 'Good providers already scramble stored information. Some projects need to go further.',
      suggest: c => (c.sensitive.includes('health') || c.sensitive.includes('money') ? 'extra' : 'standard'),
      because: c => (c.sensitive.includes('health') || c.sensitive.includes('money') ? 'The information you hold could cause real harm if it leaked.' : 'The protection that comes with good providers suits your project.'),
      options: [
        opt('standard', 'Standard protection', 'Encrypted storage and daily backups', 'Included with good providers', 'No record of who viewed what', 'Usually included'),
        opt('extra', 'Extra protection', 'Adds a record of every access and extra encryption for private fields', 'Shows who saw what, and when', 'More to build and check', 'More build time')
      ]
    },

    /* ---------- 7. Hosting ---------- */
    {
      id: 'growth', step: 'hosting', type: 'single', title: 'How do you expect visitor numbers to change?',
      why: 'Steady numbers suit a fixed monthly price. Sudden peaks suit a service that grows by itself.',
      suggest: () => 'gradual', because: () => 'Most new products grow a little at a time.',
      options: [
        opt('steady', 'Stay about the same', 'A team tool or local business', 'Easy to budget', 'Unexpected attention could slow it down', 'Fixed price'),
        opt('gradual', 'Grow gradually', 'More people each month', 'Time to upgrade when needed', 'Review your plan every few months', 'Rises slowly'),
        opt('spiky', 'Jump suddenly at times', 'Ticket sales, news or campaigns', 'Handles your best days', 'A busy day can mean a bigger bill', 'Changes month to month')
      ]
    },
    {
      id: 'uptime', step: 'hosting', type: 'single', title: 'What happens if it goes offline for an hour?',
      why: 'Staying online through any fault means paying for a second copy that is always ready.',
      suggest: c => (c.sensitive.includes('health') ? 'always' : c.stage === 'test' ? 'relaxed' : 'normal'),
      because: c => (c.sensitive.includes('health') ? 'People may rely on health information at any time.' : 'Good providers are rarely offline, even without a second copy.'),
      options: [
        opt('relaxed', 'Nobody minds much', 'We can try again later', 'Cheapest', 'Free plans may sleep when nobody visits', 'Lowest'),
        opt('normal', 'It is annoying, but manageable', 'We would want it fixed the same day', 'Reliable enough for most businesses', 'Short outages can still happen', 'Standard plans'),
        opt('always', 'It is serious', 'We lose sales, or people cannot get help', 'Keeps going when something fails', 'More moving parts to look after', 'Roughly doubles server and database costs')
      ]
    },
    {
      id: 'domain', step: 'hosting', type: 'single', title: 'Do you want your own web address?',
      why: 'Your own address looks professional and stays yours, even if you change hosting.',
      suggest: c => (c.stage === 'test' ? 'free' : 'custom'),
      because: c => (c.stage === 'test' ? 'A free address is enough while you test.' : 'It costs little and people will trust it more.'),
      options: [
        opt('custom', 'Yes, such as yourname.com', 'A name you own and renew each year', 'Professional and memorable', 'Must be renewed every year', 'Usually $10 to $20 a year'),
        opt('free', 'Not yet, a free address is fine', 'Such as yourname.hosting-company.app', 'Nothing to buy or set up', 'Looks temporary', 'Free')
      ]
    },
    {
      id: 'envs', step: 'hosting', type: 'single', title: 'Do you want a private copy for testing changes?',
      why: 'You can try changes on the private copy before your users see them.',
      suggest: c => (c.stage === 'test' || c.staticOnly ? 'one' : 'two'),
      because: c => (c.stage === 'test' || c.staticOnly ? 'One copy is enough for something this simple.' : 'Real users should never meet a half-finished change.'),
      options: [
        opt('two', 'Yes, one for testing and one live', 'Developers call these staging and production', 'Mistakes stay private', 'Two copies to keep in step', 'Adds roughly $10 to $50 a month'),
        opt('one', 'No, just the live one', 'Changes go straight to users', 'Simplest and cheapest', 'Users may see mistakes', 'Nothing')
      ]
    }
  ];

  /* Answers from earlier steps that a step reuses instead of asking again. */
  const REUSED = {
    scope: ['type', 'features'], frontend: ['type', 'users'], backend: ['users', 'realtime', 'owner', 'services'],
    database: ['users', 'realtime', 'sensitive'], security: ['accounts', 'sensitive', 'region'], hosting: ['stage', 'users', 'owner']
  };

  /* Example projects. Unlisted answers use the guide's own suggestions. */
  const SAMPLES = [
    {
      id: 'tutor', label: 'Tutor marketplace', note: 'Accounts, bookings, chat and split payments',
      answers: {
        idea: { name: 'TutorNest', problem: 'Parents struggle to find trusted local tutors and book a time that suits them.' },
        type: 'marketplace', audience: 'public', features: ['catalogue', 'search', 'booking', 'chat', 'profiles', 'reviews', 'admin'],
        accounts: 'yes', services: ['payments', 'email', 'calendar'], payModel: 'split', stage: 'mvp', count: 'some', users: 'u2',
        interact: 'yes', realtime: 'live', sensitive: ['personal'], region: 'eu', screen: 'browse', seo: 'yes', owner: 'freelancer',
        logic: 'some', jobs: 'scheduled', api: 'no', control: 'managed', shape: 'linked', volume: 'small', reports: 'little',
        methods: ['email', 'social'], roles: 'several', mfa: 'admins', protect: 'standard', growth: 'gradual', uptime: 'normal', domain: 'custom', envs: 'two'
      }
    },
    {
      id: 'bakery', label: 'Bakery website', note: 'A few pages, no accounts',
      answers: {
        idea: { name: 'Crumb & Co', problem: 'Local customers cannot see our opening hours, menu or how to order a cake.' },
        type: 'website', audience: 'public', features: ['pages', 'forms'], accounts: 'no', services: ['email', 'maps'], stage: 'mvp', count: 'few',
        users: 'u2', sensitive: ['none'], screen: 'read', seo: 'yes', owner: 'self', growth: 'steady', uptime: 'normal', domain: 'custom', envs: 'one'
      }
    },
    {
      id: 'claims', label: 'Company expenses tool', note: 'Private team tool with approvals and a .NET team',
      answers: {
        idea: { name: 'ClaimDesk', problem: 'Our finance team loses hours chasing receipts and approvals by email.' },
        type: 'internal', audience: 'team', features: ['forms', 'reports', 'workflow', 'admin'], accounts: 'yes', services: ['email', 'uploads'], fileKind: 'small',
        stage: 'commercial', count: 'some', users: 'u2', interact: 'yes', realtime: 'soon', sensitive: ['personal', 'money', 'business'], region: 'mixed',
        screen: 'app', seo: 'no', owner: 'team', logic: 'complex', jobs: 'scheduled', api: 'yes', control: 'some', skill: 'dotnet',
        shape: 'linked', volume: 'medium', reports: 'yes', methods: ['sso'], roles: 'several', mfa: 'all', protect: 'extra',
        growth: 'steady', uptime: 'normal', domain: 'custom', envs: 'two'
      }
    }
  ];

  const api = { STEPS, QUESTIONS, REUSED, SAMPLES };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Questions = api;
})(typeof self !== 'undefined' ? self : this);
