/* The technologies the guide can recommend, and the reasons for or against each one.
   A rule: [test(c), option id, points, reason]. Positive points count for an option,
   negative points against it. The reasons are shown to the user, so write them plainly.
   Vendor prices were read from the vendors' public pages on the date in PRICES_CHECKED. */
(function (root) {
  'use strict';

  const PRICES_CHECKED = '30 December 2026';
  const has = (list, id) => Array.isArray(list) && list.includes(id);
  const custom = c => ['node', 'dotnet', 'django'].includes(c.pick.backend);
  const name = c => c.name;

  const DECISIONS = [
    /* ==================== Frontend ==================== */
    {
      id: 'frontend', step: 'frontend', label: 'Frontend', title: 'How your screens should be built',
      matters: 'This decides how quickly pages open, who you can hire, and how easy later changes will be.',
      options: [
        { id: 'html', name: 'HTML, CSS and JavaScript', what: 'The basic building blocks of every web page, with nothing added.',
          pros: ['Opens very quickly', 'Cheap to host', 'Almost nothing to update'], cons: ['Slow to build complicated screens', 'Repeated parts are changed by hand'],
          cost: 'Free. Hosting is often free too.', scale: 'Handles huge numbers of readers, but not complicated features.', upkeep: 'Very low. Pages can run for years untouched.', learn: 'Easiest to learn', licence: 'Open web standards, no licence needed' },
        { id: 'react', name: 'React with Next.js', what: 'The most widely used toolkit for interactive websites. Next.js adds pages that search engines read easily.',
          pros: ['Easiest skill to hire for', 'Ready-made parts for almost anything'], cons: ['More than a simple site needs', 'Changes often, so it needs regular updates'],
          cost: 'Free to use. Developers are easy to find.', scale: 'Suits small products and very large ones.', upkeep: 'Medium. Plan updates a few times a year.', learn: 'Takes a few months to learn well', licence: 'MIT (free for commercial use)' },
        { id: 'vue', name: 'Vue with Nuxt', what: 'A toolkit for interactive websites that stays close to ordinary HTML.',
          pros: ['Easier to read and learn than React', 'Official tools work well together'], cons: ['Fewer developers to hire', 'Fewer ready-made parts'],
          cost: 'Free to use. Developers can take longer to find.', scale: 'Suits small and large products.', upkeep: 'Medium, with fewer pieces to manage than React.', learn: 'Takes a few weeks to be productive', licence: 'MIT (free for commercial use)' },
        { id: 'svelte', name: 'Svelte with SvelteKit', what: 'A newer toolkit that sends very little code to the browser.',
          pros: ['Fast on older phones', 'Less code to write'], cons: ['Smallest hiring pool here', 'Fewer ready-made parts'],
          cost: 'Free to use. Specialists are harder to find.', scale: 'Runs well at any size. Finding people is the limit.', upkeep: 'Medium.', learn: 'Takes a few weeks to be productive', licence: 'MIT (free for commercial use)' },
        { id: 'native', name: 'React Native with Expo', show: c => c.type === 'mobile', what: 'One set of code that becomes a real app on both iPhone and Android.',
          pros: ['One build for both app stores', 'Uses the camera, alerts and other phone features'], cons: ['Store review before each release', 'Needs testing on many phones'],
          cost: 'Free to use. Apple and Google charge store fees.', scale: 'Used by apps with millions of users.', upkeep: 'Medium to high. New phone versions need updates every year.', learn: 'Takes a few months to learn well', licence: 'MIT (free for commercial use)' }
      ],
      rules: [
        [c => c.screen === 'read', 'html', 5, c => `People will mostly read ${name(c)}, and plain pages open fastest.`],
        [c => c.type === 'website', 'html', 2, () => 'A website like yours does not need a larger toolkit.'],
        [c => c.owner === 'self', 'html', 2, () => 'You want few technical chores, and plain pages rarely need updates.'],
        [c => c.screen === 'app', 'html', -6, () => 'People will work inside it, and those screens are slow and costly to build by hand.'],
        [c => c.screen === 'browse', 'html', -1, () => 'Searching and forms are possible, but take longer to build this way.'],
        [c => c.accounts === 'yes', 'html', -2, () => 'Personal accounts mean many changing screens, which this makes harder.'],
        [c => c.screen === 'app', 'react', 4, () => 'People will work inside it, and React is made for busy, interactive screens.'],
        [c => c.screen === 'browse', 'react', 2, () => 'Search, filters and forms can use well-tested, ready-made parts.'],
        [c => c.owner === 'freelancer', 'react', 2, () => 'You will rely on outside help, and React developers are the easiest to find or replace.'],
        [c => c.owner === 'team', 'react', 1, () => 'It gives your team the widest choice when hiring.'],
        [c => c.accounts === 'yes', 'react', 1, () => 'It handles screens that change for each signed-in person.'],
        [c => c.screen === 'read', 'react', -3, () => 'People will mostly read, so most of what React offers would go unused.'],
        [c => c.owner === 'self', 'react', -2, () => 'It needs regular updates, and you would like few technical chores.'],
        [c => c.screen === 'app', 'vue', 3, () => 'It handles busy, interactive screens well.'],
        [c => c.screen === 'browse', 'vue', 3, () => 'It is a comfortable size for search, filters and forms.'],
        [c => c.owner === 'self', 'vue', 2, () => 'It is the easiest interactive toolkit to read and look after yourself.'],
        [c => c.owner === 'freelancer', 'vue', -1, () => 'It can take longer to find another freelancer who knows it.'],
        [c => c.screen === 'read', 'vue', -2, () => 'It is more than mostly-reading pages need.'],
        [c => c.screen === 'app' || c.screen === 'browse', 'svelte', 2, () => 'Screens respond quickly, even on older phones.'],
        [c => c.owner === 'team' && c.stage !== 'commercial' && c.screen !== 'read', 'svelte', 3, () => 'Your own developers can learn it quickly, and there is less code to look after in a small product.'],
        [c => c.owner === 'freelancer', 'svelte', -2, () => 'Few freelancers know it, which makes a handover risky.'],
        [c => c.stage === 'commercial', 'svelte', -1, () => 'A growing team would find it harder to hire for.'],
        [c => c.appStore === 'store', 'native', 14, () => 'You want an app in both stores, and this builds the two together.'],
        [c => c.appStore === 'web', 'native', -8, () => 'You said a phone-friendly website is fine, so store apps would add cost for little gain.'],
        [c => c.appStore === 'store', 'html', -8, () => 'This makes a website, which cannot go straight into the app stores.'],
        [c => c.appStore === 'store', 'react', -5, () => 'This makes a website, which cannot go straight into the app stores.'],
        [c => c.appStore === 'store', 'vue', -5, () => 'This makes a website, which cannot go straight into the app stores.'],
        [c => c.appStore === 'store', 'svelte', -5, () => 'This makes a website, which cannot go straight into the app stores.']
      ]
    },

    /* ==================== Backend ==================== */
    {
      id: 'backend', step: 'backend', label: 'Backend', title: 'What should run behind the scenes',
      matters: 'This choice has the biggest effect on monthly cost, on how much you maintain, and on how far you can customise.',
      options: [
        { id: 'none', name: 'No backend', what: 'Just finished pages. A form service passes messages to your inbox.',
          pros: ['Nothing to maintain or break into', 'Often free'], cons: ['Cannot remember visitors', 'Must be added later if you need accounts'],
          cost: 'Free.', scale: 'Handles very large numbers of readers.', upkeep: 'None.', licence: 'Not applicable' },
        { id: 'supabase', name: 'Supabase', what: 'A ready-made backend with a database, sign-in, file storage and live updates included.',
          pros: ['Much less to build', 'Your data stays in PostgreSQL, so you can move it elsewhere'], cons: ['Very complicated rules become awkward', 'Free projects pause after a week without activity'],
          cost: 'Free to start, then from $25 a month.', scale: 'Comfortable for tens of thousands of users. You pay for more power as you grow.', upkeep: 'Low. Updates and backups are handled for you.', licence: 'Mostly Apache 2.0 (free for commercial use)' },
        { id: 'firebase', name: 'Firebase', what: 'Google’s ready-made backend, best known for phone apps and instant updates.',
          pros: ['Excellent live updates', 'Generous free daily allowance'], cons: ['Reports and linked records are harder', 'Moving away later means rebuilding'],
          cost: 'Free allowance, then you pay for what you use.', scale: 'Grows by itself, and so does the bill.', upkeep: 'Low. Set a spending alert on day one.', licence: 'Paid Google service, not open source' },
        { id: 'node', name: 'Node.js (Express or NestJS)', what: 'Your own backend, written in JavaScript, the same language as the web.',
          pros: ['Few limits on what you can build', 'One language for the whole product'], cons: ['You build and maintain more yourself', 'Quality depends on your developers'],
          cost: 'Free to use. Servers start at about $5 a month, plus developer time.', scale: 'Very good when well built.', upkeep: 'Medium to high. Needs a developer for updates.', licence: 'MIT (free for commercial use)' },
        { id: 'dotnet', name: '.NET', what: 'Microsoft’s toolkit for dependable business software, written in C#.',
          pros: ['Strong at strict business rules', 'Works closely with Microsoft sign-in and Azure'], cons: ['Slower to start', 'Fewer freelancers for small jobs'],
          cost: 'Free to use. Servers and experienced developers cost more.', scale: 'Excellent. Common in banks and large companies.', upkeep: 'Medium. Each version is supported for years.', licence: 'MIT (free for commercial use)' },
        { id: 'django', name: 'Python with Django', what: 'A complete Python toolkit that includes an admin area.',
          pros: ['Admin screens come ready-made', 'Best choice for data and AI work'], cons: ['A second language beside the frontend', 'Live updates need extra setup'],
          cost: 'Free to use. Servers start at about $5 a month, plus developer time.', scale: 'Very good. Used by large, busy sites.', upkeep: 'Medium. Regular, predictable updates.', licence: 'BSD (free for commercial use)' }
      ],
      rules: [
        [c => c.staticOnly, 'none', 30, c => `Nothing in ${name(c)} needs to remember who a visitor is, so you can skip this cost.`],
        [c => !c.staticOnly, 'none', -20, () => 'Your features need somewhere to save information.'],
        [c => c.staticOnly, 'supabase', -6, () => 'You would pay for sign-in and storage you do not need yet.'],
        [c => c.staticOnly, 'firebase', -6, () => 'You would set up sign-in and storage you do not need yet.'],
        [c => c.staticOnly, 'node', -8, () => 'You would look after a server that has almost nothing to do.'],
        [c => c.staticOnly, 'dotnet', -8, () => 'You would look after a server that has almost nothing to do.'],
        [c => c.staticOnly, 'django', -8, () => 'You would look after a server that has almost nothing to do.'],

    [c => c.control === 'managed', 'supabase', 3, () => 'You want the provider to handle updates and backups.'],
        [c => c.linkedLikely, 'supabase', 3, c => `${name(c)} links people to things, and its database is made for linked records.`],
        [c => c.logic !== 'complex' && c.accounts !== 'no', 'supabase', 2, () => 'Sign-in and simple rules are ready to use, so you launch sooner.'],
        [c => c.realtime === 'live', 'supabase', 1, () => 'Live updates are included.'],
        [c => c.stage !== 'commercial', 'supabase', 1, () => 'A small first version fits its starter plan.'],
        [c => !c.staticOnly, 'supabase', 1, () => 'Its database, sign-in and file storage come ready to use, so there is less to build.'],
        [c => c.logic === 'complex', 'supabase', -4, () => 'Your many connected rules would be hard to test and change here.'],
        [c => c.jobs === 'heavy', 'supabase', -3, () => 'Long, heavy jobs would need a separate server.'],
        [c => c.control === 'full', 'supabase', -6, () => 'You asked for complete control, and this is run for you.'],

        [c => c.realtime === 'live', 'firebase', 3, () => 'Instant updates are what it does best.'],
        [c => c.type === 'mobile', 'firebase', 3, () => 'It works well with phone apps, even on a weak connection.'],
        [c => c.control === 'managed', 'firebase', 2, () => 'Google runs everything for you.'],
        [c => has(c.services, 'push'), 'firebase', 1, () => 'Phone alerts are included.'],
        [c => c.linkedLikely, 'firebase', -3, c => `${name(c)} links people to things, and that is harder to keep consistent here.`],
        [c => has(c.features, 'reports'), 'firebase', -2, () => 'The reports you want would need an extra tool.'],
        [c => c.logic === 'complex', 'firebase', -5, () => 'Your many connected rules would be spread out and hard to follow.'],
        [c => c.jobs === 'heavy', 'firebase', -3, () => 'Long, heavy jobs would need a separate server.'],
        [c => c.users === 'u4', 'firebase', -1, () => 'With many users, paying per use makes the bill hard to predict.'],
        [c => c.control === 'full', 'firebase', -6, () => 'You asked for complete control, and this is run for you.'],

        [c => c.logic === 'complex', 'node', 4, () => 'Your many connected rules need code of their own.'],
        [c => c.logic === 'some', 'node', 1, () => 'It can handle your rules exactly as you describe them.'],
        [c => c.jobs === 'heavy', 'node', 3, () => 'It can run long jobs separately, without slowing users down.'],
        [c => c.api === 'yes', 'node', 2, () => 'Partners need a stable connection, and you would control it fully.'],
        [c => c.control === 'full', 'node', 5, () => 'You decide exactly how everything runs.'],
        [c => c.control === 'some', 'node', 2, () => 'You own the code while someone else maintains the servers.'],
        [c => c.skill === 'js', 'node', 4, () => 'Your developers already know the language.'],
        [c => c.skill === 'dotnet' || c.skill === 'python', 'node', -3, () => 'Your developers would have to learn a new language first.'],
        [c => c.control === 'managed', 'node', -2, () => 'Your side would need to look after more than you wanted.'],
        [c => c.owner === 'self', 'node', -4, () => 'It needs a developer, and you plan to look after things yourself.'],

        [c => c.skill === 'dotnet', 'dotnet', 7, () => 'Your developers already know it, so they can start at once.'],
        [c => c.logic === 'complex', 'dotnet', 3, () => 'Its strict structure helps keep many connected rules correct.'],
        [c => c.control === 'full', 'dotnet', 3, () => 'You decide exactly how everything runs.'],
        [c => c.api === 'yes', 'dotnet', 2, () => 'It is a dependable base for other companies to connect to.'],
        [c => c.audience === 'team' || c.audience === 'business', 'dotnet', 1, () => 'It suits business software and Microsoft work accounts.'],
        [c => c.skill !== 'dotnet', 'dotnet', -1, () => 'You have not mentioned C# developers, and small jobs are harder to hire for.'],
        [c => c.control === 'managed', 'dotnet', -3, () => 'Your side would need to look after more than you wanted.'],
        [c => c.owner === 'self', 'dotnet', -5, () => 'It needs a developer, and you plan to look after things yourself.'],
        [c => c.skill === 'js' || c.skill === 'python', 'dotnet', -3, () => 'Your developers would have to learn a new language first.'],

        [c => c.skill === 'python', 'django', 7, () => 'Your developers already know Python.'],
        [c => c.logic === 'complex', 'django', 3, () => 'It keeps many connected rules organised.'],
        [c => has(c.services, 'ai'), 'django', 2, () => 'You want AI features, and most AI tools are made for Python.'],
        [c => has(c.features, 'admin'), 'django', 1, () => 'The admin area you want comes almost ready-made.'],
        [c => c.jobs === 'heavy', 'django', 2, () => 'It is well suited to processing large amounts of data.'],
        [c => c.control === 'full', 'django', 3, () => 'You decide exactly how everything runs.'],
        [c => c.realtime === 'live', 'django', -1, () => 'Instant updates need extra setup.'],
        [c => c.control === 'managed', 'django', -3, () => 'Your side would need to look after more than you wanted.'],
        [c => c.owner === 'self', 'django', -4, () => 'It needs a developer, and you plan to look after things yourself.'],
        [c => c.skill === 'js' || c.skill === 'dotnet', 'django', -3, () => 'Your developers would have to learn a new language first.']
      ]
    },

    /* ==================== Database ==================== */
    {
      id: 'database', step: 'database', label: 'Database', title: 'Where to keep your information',
      matters: 'Moving to a different kind of database later is slow and risky, so this is worth getting right.',
      options: [
        { id: 'none', name: 'No database', show: c => c.pick.backend === 'none', what: 'Your pages hold all the information. You edit them when something changes.',
          pros: ['Nothing to back up or protect', 'Free'], cons: ['Cannot save what visitors enter'], cost: 'Free.', scale: 'Not a limit while you only publish pages.', upkeep: 'None.', licence: 'Not applicable' },
        { id: 'postgres', name: 'PostgreSQL', what: 'A dependable database that keeps linked information in tables, a little like connected spreadsheets.',
          pros: ['Keeps linked records correct', 'Strong reports', 'Offered by almost every host'], cons: ['Needs planning before you start', 'Large changes need a developer'],
          cost: 'Free to use. Hosting is included with Supabase, or from about $15 a month.', scale: 'Handles millions of records on one server.', upkeep: 'Low when hosted for you.', licence: 'PostgreSQL Licence (free for commercial use)' },
        { id: 'mysql', name: 'MySQL', what: 'A long-established table database, used by a large part of the web.',
          pros: ['Very widely known', 'Fast for simple lookups'], cons: ['Fewer advanced features than PostgreSQL', 'Less flexible with varied information'],
          cost: 'Free to use. Hosting from about $15 a month.', scale: 'Very good, especially for reading.', upkeep: 'Low when hosted for you.', licence: 'GPL or paid. Using it hosted is usually fine, but get advice before shipping it inside your own product.' },
        { id: 'mongo', name: 'MongoDB', what: 'Stores each item as its own flexible document, so items need not match.',
          pros: ['Easy to change as you learn', 'Natural fit for varied content'], cons: ['Linked records take more care', 'Easy to end up with untidy data'],
          cost: 'Free for 512 MB, then up to $30 a month on the flexible plan.', scale: 'Excellent for very large amounts of data.', upkeep: 'Low when hosted for you.', licence: 'SSPL, not a standard open-source licence. Hosted use is normal, but get advice before offering it as a service.' },
        { id: 'firestore', name: 'Firebase Firestore', what: 'Google’s document database that updates every screen instantly.',
          pros: ['Instant updates', 'Works offline on phones'], cons: ['Weak at reports', 'Charged each time information is read'],
          cost: 'Free for 50,000 reads a day, then charged per use.', scale: 'Grows by itself. Watch the cost of reads.', upkeep: 'Very low.', licence: 'Paid Google service, not open source' }
      ],
      rules: [
        [c => c.pick.backend === 'none', 'none', 30, () => 'You chose not to have a backend, so there is nothing to store.'],
        [c => c.pick.backend === 'supabase', 'postgres', 20, () => 'Supabase is built on PostgreSQL, so it is already included.'],
        [c => c.pick.backend === 'firebase', 'firestore', 20, () => 'It comes with Firebase, which you chose as your backend.'],
        [c => c.pick.backend !== 'firebase', 'firestore', -6, () => 'It works best with Firebase, which you did not choose.'],
        [c => c.pick.backend === 'supabase', 'mysql', -5, () => 'Supabase does not work with it, so you would need a different backend.'],
        [c => c.pick.backend === 'supabase', 'mongo', -5, () => 'Supabase does not work with it, so you would need a different backend.'],
        [c => c.pick.backend === 'firebase', 'postgres', -5, () => 'Firebase brings its own database, so this would be a second service to pay for and connect.'],
        [c => c.pick.backend === 'firebase', 'mysql', -5, () => 'Firebase brings its own database, so this would be a second service to pay for and connect.'],
        [c => c.pick.backend === 'firebase', 'mongo', -5, () => 'Firebase brings its own database, so this would be a second service to pay for and connect.'],
        [c => c.shape === 'linked', 'postgres', 4, c => c.linkExample],
        [c => c.reports === 'yes', 'postgres', 2, () => 'It answers questions that combine information, so your reports are simple to add.'],
        [c => has(c.sensitive, 'money'), 'postgres', 2, () => 'Financial changes either finish completely or not at all, so totals stay right.'],
        [c => c.shape === 'flexible', 'postgres', 1, () => 'It can also hold flexible items, though that is not its main strength.'],
        [() => true, 'postgres', 1, () => 'Almost every host and developer can work with it.'],
        [c => c.shape === 'linked', 'mysql', 3, () => 'It also keeps linked records correct.'],
        [c => c.reports === 'yes', 'mysql', 1, () => 'It handles everyday reports.'],
        [c => c.shape === 'flexible', 'mysql', -1, () => 'Items that vary do not fit neatly into its tables.'],
        [c => c.shape === 'flexible', 'mongo', 5, () => 'Your items vary, and each document can have its own fields.'],
        [c => c.volume === 'large', 'mongo', 1, () => 'It spreads very large amounts of data across servers.'],
        [c => c.shape === 'linked', 'mongo', -3, () => 'Your records belong together, and you would have to keep them in step yourself.'],
        [c => c.reports === 'yes', 'mongo', -1, () => 'Reports that combine records take more work.'],
        [c => c.realtime === 'live', 'firestore', 2, () => 'Changes appear on every screen instantly.'],
        [c => c.shape === 'flexible', 'firestore', 2, () => 'Your items vary, and it does not force them to match.'],
        [c => c.shape === 'linked', 'firestore', -3, () => 'Your records belong together, so the same facts would be copied in several places.'],
        [c => c.reports === 'yes', 'firestore', -3, () => 'The reports you want would need a second tool.']
      ]
    },

    /* ==================== Sign-in ==================== */
    {
      id: 'auth', step: 'security', label: 'Sign-in', title: 'Who should run your sign-in',
      matters: 'Sign-in is where most attacks happen. Proven tools are nearly always safer than starting from nothing.',
      options: [
        { id: 'none', name: 'No sign-in', show: c => c.accounts === 'no', what: 'Everyone sees the same pages. No accounts to protect.',
          pros: ['Nothing for attackers to steal', 'Nothing to maintain'], cons: ['Cannot personalise anything'], cost: 'Free.', scale: 'No limit.', upkeep: 'None.', licence: 'Not applicable' },
        { id: 'builtin', name: 'Sign-in from your backend', show: c => c.accounts !== 'no', what: 'Uses the tested sign-in that comes with your backend, or its standard add-on.',
          pros: ['Users and data stay together', 'Usually no extra bill'], cons: ['Basic screens you will want to restyle', 'Company sign-in takes more setup'],
          cost: 'Usually included. Supabase and Firebase both cover 50,000 users a month free.', scale: 'Comfortable for most products.', upkeep: 'Low.', licence: 'Same as your backend' },
        { id: 'service', name: 'A specialist service (Auth0 or Clerk)', show: c => c.accounts !== 'no', what: 'A separate company runs sign-in for you, with finished screens.',
          pros: ['Company sign-in is ready to use', 'Finished sign-in screens'], cons: ['Another monthly bill as you grow', 'Another company holds your users’ details'],
          cost: 'Free to start, then from about $20 to $35 a month.', scale: 'Excellent, though the price rises with users.', upkeep: 'Very low.', licence: 'Paid services, not open source' },
        { id: 'own', name: 'Build your own', show: c => c.accounts !== 'no', what: 'Your developers write sign-in from the beginning.',
          pros: ['Complete control'], cons: ['Small mistakes can expose every user', 'You handle resets, lockouts and attacks'],
          cost: 'No fee, but weeks of expert time and yearly security checks.', scale: 'Depends on who builds it.', upkeep: 'High, and it never ends.', licence: 'Your own code' }
      ],
      rules: [
        [c => c.accounts === 'no', 'none', 30, () => 'You said nobody needs to sign in.'],
        [c => ['supabase', 'firebase'].includes(c.pick.backend), 'builtin', 6, c => `${c.pick.backend === 'supabase' ? 'Supabase' : 'Firebase'} already includes sign-in, so there is nothing more to buy.`],
        [c => custom(c), 'builtin', 4, () => 'Your backend has a well-tested sign-in add-on.'],
        [c => c.roles === 'several', 'builtin', 1, () => 'Keeping users beside your data makes several roles easier to check.'],
        [c => has(c.methods, 'sso') && c.pick.backend !== 'dotnet', 'builtin', -2, () => 'Company sign-in is possible, but takes more setup.'],
        [c => has(c.methods, 'sso') && c.pick.backend === 'dotnet', 'builtin', 2, () => '.NET connects directly to Microsoft work accounts.'],
        [c => has(c.methods, 'sso'), 'service', 5, () => 'Company sign-in is what these services do best.'],
        [c => c.mfa === 'all', 'service', 1, () => 'The second step for everyone comes with finished screens.'],
        [c => c.stage === 'commercial', 'service', 1, () => 'It saves build time on a complete product.'],
        [c => !has(c.methods, 'sso'), 'service', -1, () => 'You did not ask for company sign-in, the main reason to pay for this.'],
        [c => c.users === 'u4', 'service', -2, () => 'With this many users, the price climbs quickly.'],
        [() => true, 'own', -5, () => 'This is one of the easiest places to make a serious mistake.'],
        [c => c.control === 'full', 'own', 2, () => 'It would give you the full control you asked for.'],
        [c => !has(c.sensitive, 'none'), 'own', -3, () => 'You hold private information, so a mistake here would do real harm.']
      ]
    },

    /* ==================== Hosting ==================== */
    {
      id: 'webHost', step: 'hosting', label: 'Frontend hosting', title: 'Where your screens should live',
      matters: 'This decides how quickly your pages open around the world.',
      options: [
        { id: 'stores', name: 'App Store and Google Play', show: c => c.pick.frontend === 'native', what: 'People download your app from the stores on their phone.',
          pros: ['Where people look for apps', 'Handles downloads and updates'], cons: ['Each release is reviewed', 'Stores take a share of digital sales'],
          cost: 'About $99 a year for Apple and $25 once for Google.', scale: 'No practical limit.', upkeep: 'Medium. Store rules change every year.', licence: 'Store agreements apply' },
        { id: 'netlify', name: 'Netlify', what: 'Simple hosting that publishes your site whenever you save a change.',
          pros: ['Easy to use', 'Works with every frontend here'], cons: ['Usage is counted in credits, which takes getting used to', 'Costs rise with heavy traffic'],
          cost: 'Free to start. Paid plans are $9 or $20 a month.', scale: 'Good for small and medium products.', upkeep: 'Very low.', licence: 'Paid service, not open source' },
        { id: 'vercel', name: 'Vercel', what: 'Hosting from the makers of Next.js, designed to open pages quickly everywhere.',
          pros: ['The smoothest home for React and Next.js', 'Grows by itself on busy days'], cons: ['The free plan is meant for personal projects', 'Charged per developer'],
          cost: 'From $20 a month per developer for business use.', scale: 'Excellent. Set a spending limit.', upkeep: 'Very low.', licence: 'Paid service, not open source' },
        { id: 'digitalocean', name: 'DigitalOcean', what: 'Straightforward servers with clear monthly prices.',
          pros: ['Easy to predict the bill', 'Keeps frontend and backend together'], cons: ['Fewer automatic extras', 'Needs some technical knowledge'],
          cost: 'Free for simple pages. Servers from $5 a month.', scale: 'Good. You choose when to upgrade.', upkeep: 'Low to medium.', licence: 'Paid service, not open source' },
        { id: 'azure', name: 'Azure', what: 'Microsoft’s cloud, common in larger companies.',
          pros: ['Works closely with .NET and Microsoft accounts', 'Strong security certificates'], cons: ['Many settings to learn', 'Bills can be hard to read'],
          cost: 'Free for simple sites. Business use is priced by size.', scale: 'Excellent.', upkeep: 'Medium to high. Needs a trained person.', licence: 'Paid service, not open source' },
        { id: 'aws', name: 'AWS', what: 'Amazon’s cloud, the largest choice of services anywhere.',
          pros: ['Can run almost anything', 'Very dependable when set up well'], cons: ['Hardest to learn', 'Easy to overspend by accident'],
          cost: 'Charged per use. Allow $5 to $50 a month at first.', scale: 'Excellent.', upkeep: 'High. Needs a specialist.', licence: 'Paid service, not open source' }
      ],
      rules: [
        [c => c.pick.frontend === 'native', 'stores', 30, () => 'You are building a phone app, so people will get it from the stores.'],
        [c => c.pick.frontend === 'html', 'netlify', 5, () => 'It publishes plain pages with almost no setup.'],
        [c => c.pick.frontend === 'vue' || c.pick.frontend === 'svelte', 'netlify', 4, () => 'It works well with the frontend you chose.'],
        [c => c.pick.frontend === 'react', 'netlify', 2, () => 'It runs React, though new Next.js features arrive later.'],
        [c => c.owner === 'self', 'netlify', 2, () => 'It is the simplest to look after by yourself.'],
        [c => c.pick.frontend === 'react', 'vercel', 5, () => 'It is made by the team behind Next.js, which you chose.'],
        [c => c.pick.frontend === 'vue' || c.pick.frontend === 'svelte', 'vercel', 3, () => 'It works well with the frontend you chose.'],
        [c => c.growth === 'spiky', 'vercel', 1, () => 'It copes with sudden busy days by itself.'],
        [c => c.pick.frontend === 'html', 'vercel', -1, () => 'You would pay for features plain pages do not use.'],
        [c => custom(c), 'digitalocean', 2, () => 'Your frontend and backend could share one simple bill.'],
        [c => c.owner === 'self', 'digitalocean', -1, () => 'It expects a little technical knowledge.'],
        [c => c.pick.backend === 'dotnet', 'azure', 7, () => 'It is the natural home for .NET, which you chose.'],
        [c => has(c.methods, 'sso'), 'azure', 1, () => 'It connects to Microsoft work accounts.'],
        [c => c.owner !== 'team', 'azure', -4, () => 'It needs a trained person, and you have no technical team.'],
        [c => c.uptime === 'always', 'aws', 2, () => 'It has the tools to stay online through a serious fault.'],
        [c => c.users === 'u4', 'aws', 3, () => 'It suits the very large audience you expect.'],
        [c => c.owner !== 'team', 'aws', -5, () => 'It needs a specialist, and you have no technical team.']
      ]
    },
    {
      id: 'dataHost', step: 'hosting', label: 'Backend hosting', title: 'Where your backend and database should live',
      matters: 'This holds your information, so reliability and backups matter most.',
      options: [
        { id: 'none', name: 'Nothing to host', show: c => c.pick.backend === 'none', what: 'With no backend, your pages are all you need.', pros: ['No cost', 'No upkeep'], cons: ['You will need this if you add accounts later'],
          cost: 'Free.', scale: 'Not a limit.', upkeep: 'None.', licence: 'Not applicable' },
        { id: 'supabase', name: 'Supabase Cloud', show: c => c.pick.backend === 'supabase', what: 'Supabase runs your backend and database for you.',
          pros: ['Ready in minutes', 'Backups on paid plans'], cons: ['The free plan pauses when unused', 'Fewer settings to change'],
          cost: 'Free to try, then from $25 a month.', scale: 'Good. Move to a larger plan with a short pause.', upkeep: 'Low.', licence: 'Paid service on open-source software' },
        { id: 'firebase', name: 'Firebase (Google Cloud)', show: c => c.pick.backend === 'firebase', what: 'Google runs your backend and database. Firebase cannot be hosted anywhere else.',
          pros: ['Nothing to set up', 'Grows by itself'], cons: ['You cannot move it to another host', 'The bill changes with use'],
          cost: 'Free allowance, then charged per use.', scale: 'Excellent.', upkeep: 'Very low.', licence: 'Paid Google service' },
        { id: 'digitalocean', name: 'DigitalOcean', show: c => custom(c), what: 'Simple servers and managed databases with clear prices.',
          pros: ['Easy to predict the bill', 'Backups included with managed databases'], cons: ['Fewer options for very large products', 'You choose when to upgrade'],
          cost: 'From about $20 a month: $5 for the server and $15 for the database.', scale: 'Good up to tens of thousands of users.', upkeep: 'Medium.', licence: 'Paid service' },
        { id: 'azure', name: 'Azure', show: c => custom(c), what: 'Microsoft’s cloud, with managed servers and databases.',
          pros: ['Best support for .NET', 'Strong security certificates'], cons: ['Many settings to learn', 'Costs more at a small size'],
          cost: 'Allow about $30 to $100 a month at first.', scale: 'Excellent.', upkeep: 'Medium to high.', licence: 'Paid service' },
        { id: 'aws', name: 'AWS', show: c => custom(c) || c.pick.backend === 'supabase', what: 'Amazon’s cloud, with a service for almost every need.',
          pros: ['Handles very large products', 'Available in most countries'], cons: ['Hardest to learn', 'Easy to overspend by accident'],
          cost: 'Allow about $30 to $100 a month at first.', scale: 'Excellent.', upkeep: 'High. Needs a specialist.', licence: 'Paid service' }
      ],
      rules: [
        [c => c.pick.backend === 'none', 'none', 30, () => 'You have no backend, so there is nothing more to host.'],
        [c => c.pick.backend === 'firebase', 'firebase', 30, () => 'This comes with your backend choice.'],
        [c => c.pick.backend === 'supabase', 'supabase', 10, () => 'The company that makes your backend also runs it, so there is nothing to install.'],
        [c => c.pick.backend === 'supabase', 'aws', -6, () => 'You would have to install and update Supabase yourself.'],
        [c => custom(c), 'digitalocean', 4, () => 'It runs your own backend without needing a specialist.'],
        [c => c.growth !== 'spiky', 'digitalocean', 1, () => 'Your visitor numbers change slowly, so a fixed price works well.'],
        [c => c.growth === 'spiky', 'digitalocean', -1, () => 'You would have to add power before each busy day.'],
        [c => c.users === 'u4', 'digitalocean', -3, () => 'You expect more users than it handles comfortably.'],
        [c => c.pick.backend === 'dotnet', 'azure', 7, () => 'It is the natural home for .NET, which you chose.'],
        [c => c.uptime === 'always', 'azure', 2, () => 'It can keep a second copy ready in case of a fault.'],
        [c => c.owner !== 'team', 'azure', -4, () => 'It needs a trained person, and you have no technical team.'],
        [c => c.uptime === 'always', 'aws', 3, () => 'It can keep a second copy ready in case of a fault.'],
        [c => c.users === 'u4', 'aws', 4, () => 'It suits the very large audience you expect.'],
        [c => c.growth === 'spiky', 'aws', 2, () => 'It can add and remove power by itself.'],
        [c => c.owner !== 'team', 'aws', -5, () => 'It needs a specialist, and you have no technical team.']
      ]
    }
  ];

  /* ---------- Monthly costs in US dollars, [low, high] for each user range ----------
     u1 under 500 · u2 500 to 5,000 · u3 5,000 to 50,000 · u4 over 50,000 · fifth value: about ten times u4 */
  const COSTS = {
    supabase:   [[25, 25], [25, 35], [25, 85], [85, 400], [400, 1800]],
    firebase:   [[0, 5], [0, 25], [25, 120], [120, 600], [600, 3000]],
    netlify:    [[0, 9], [0, 20], [20, 40], [40, 200], [200, 900]],
    vercel:     [[20, 20], [20, 20], [20, 40], [40, 200], [200, 900]],
    doWeb:      [[0, 5], [0, 5], [5, 12], [12, 60], [60, 300]],
    azureWeb:   [[0, 10], [0, 10], [10, 25], [25, 150], [150, 700]],
    awsWeb:     [[1, 5], [5, 15], [15, 50], [50, 250], [250, 1200]],
    doServer:   [[5, 12], [12, 25], [25, 80], [80, 350], [350, 1500]],
    azureServer:[[13, 55], [30, 80], [80, 250], [250, 1000], [1000, 4000]],
    awsServer:  [[15, 40], [30, 80], [80, 250], [250, 1000], [1000, 4000]],
    doData:     [[15, 15], [15, 30], [30, 60], [60, 250], [250, 1000]],
    cloudData:  [[15, 30], [25, 60], [60, 200], [200, 800], [800, 3000]],
    mongo:      [[0, 30], [8, 30], [57, 120], [120, 600], [600, 2500]],
    heavy:      [[10, 25], [15, 50], [50, 200], [200, 900], [900, 4000]],
    files:      [[5, 15], [15, 60], [60, 300], [300, 1500], [1500, 7000]],
    email:      [[0, 0], [0, 20], [20, 35], [35, 100], [100, 500]],
    push:       [[0, 10], [5, 40], [40, 250], [250, 1200], [1200, 6000]],
    maps:       [[0, 0], [0, 20], [20, 150], [150, 800], [800, 4000]],
    ai:         [[5, 20], [20, 100], [100, 700], [700, 4000], [4000, 20000]],
    service:    [[0, 35], [0, 35], [20, 150], [150, 1200], [1200, 6000]]
  };

  const api = { DECISIONS, COSTS, PRICES_CHECKED };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Catalog = api;
})(typeof self !== 'undefined' ? self : this);
