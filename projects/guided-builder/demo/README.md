# Guided Builder

A homepage and an interactive builder. The homepage is a finished design. The builder is still a black-and-white wireframe. It takes someone with no technical background from an idea to a technical blueprint, and explains every choice on the way.

**Run it:** open `index.html` (the homepage) in a browser. The builder is `builder.html`. There is nothing to install.
**Test it:** run `node --test` in this folder.

| File | What it holds |
| --- | --- |
| `js/questions.js` | Steps, questions, answers and the three example projects. Start here to change wording. |
| `js/catalog.js` | Technologies, the reasons for and against each one, and the cost tables |
| `js/logic.js` | Which questions to ask, recommendations, complexity, costs and conflicts |
| `js/app.js` | Builder screens and interaction |
| `js/sketch.js` | Reads the idea typed on the homepage and makes a first guess, by matching words |
| `js/home.js`, `css/home.css` | Homepage. Its technologies, reasons and prices come from `logic.js`, so they stay in step with the builder |
| `css/styles.css` | Builder layout. Solid lines are decided, dashed lines are estimates or chosen for the user. |

## How the homepage opens the builder

`builder.html#new`, `#resume`, `#idea=…` and `#example=tutor` (or `bakery`, `claims`). The part after `#` stays in the browser and is removed once read.

The contact address is in the help section of `index.html`.

## What is simulated

- **Recommendations** come from fixed rules in `catalog.js`. No AI or outside service is used.
- **Costs** are estimates. Supabase, Firebase, Vercel, Netlify, DigitalOcean, MongoDB, Auth0, Clerk and Resend starting prices were read from their public pages on 30 December 2026. Card fees, Apple's yearly fee, Azure, AWS and all prices at higher user numbers are approximations. Update `COSTS` and `PRICES_CHECKED` together.
- **Build times** are rough guides that have not been checked against real projects.
- **Save and continue** keeps one project in this browser. Nothing is sent anywhere.
- **Approve blueprint** ends the journey. Screen design, building and deployment are not part of this version.

## Before real users rely on it

- Ask experienced engineers to review the rules and cost ranges.
- Ask a legal adviser to review the GDPR, HIPAA, DPDP and PCI DSS notes. They are general information.
- If accounts or a server are added, project ideas and answers become personal data, so GDPR applies.

## Licences

Geist is under the SIL Open Font License (see `assets/fonts/OFL-Geist.txt`). There are no other dependencies.
