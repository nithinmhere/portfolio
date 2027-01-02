# Design Control — UX case study (v2)

A static portfolio case study: one page that introduces the product, its modules and, in seven tabs, what was designed for each stage.
The older page per gate is still in `gates/`, but the overview no longer links to it.
No build step. Open `index.html` in a browser.

## Structure

```
index.html                  Overview: product → modules → seven stage tabs → demo → timeline → outcome
gates/<gate>.html           One page per gate (thin shell, rendered from data.js)
assets/js/stages.js         The seven stage tabs on the overview: edit their text here
assets/js/data.js           Gate page content (gates/) and the stage names
assets/js/main.js           Shared top bar, module list, stage tabs, gate layout, interactive demo
assets/css/styles.css       The case study's own page styles, on top of the home page's
assets/css/screens.css      The product screens drawn in HTML
assets/screens/             Your UI screenshots go here
```

## Look and feel

The pages look like the portfolio's home page because they use its stylesheet: every page loads `../../../style.css` first and has
`<body class="front case">`. `front` turns on the home page's sections (the line down the middle, serif headlines that end on it,
the facts, links and top bar), and `styles.css` adds what only the case study has. So a change to the `.front` styles in `style.css`
also changes these pages: check both. The favicon, the stylesheet and the links back to the portfolio point three folders up.

## Interactive demo

The "Interactive demo" section on the overview runs `../demo` in an iframe, so the `demo` folder must be published next to `case-study`.
The button on the tablet opens `../demo/index.html?start=explore`: an empty project, as the project manager. Start links are defined in `../demo/assets/js/modules/demo.js`.
The tablet around it is drawn in CSS (`.tablet` in `styles.css`), landscape on desktop and upright on phones; there is no image to replace.
`main.js` shows the app at 80% inside the tablet (`ZOOM`), and smaller still on narrow screens. The demo itself is not changed.

## Adding screenshots

The hero is the same mockup as the Design Control card on the home page: `assets/images/design_control_mockup.webp` in the
portfolio's root folder. Replacing that file changes both.

The tablet in the "Interactive demo" section shows `hero-design-inputs.webp` before the demo starts: a 3200 × 1800 capture of
the Design Inputs register in `../demo` (sample project, fictional data). Replace that file with another 16:9 image to change it.

Each stage tab opens with a capture of `../demo` (demo data, fictional): `stage-planning.webp`, `stage-input.webp`, `stage-output.webp`,
`stage-verification.webp`, `stage-validation.webp`, `stage-transfer.webp` and `stage-pms.webp`. `shared-traceability.webp` is in the modules section.
They are 3200 × 1800: the top 900 px of the app at 1600 × 1000, at double density. The two screens below each one are drawn in `screens.js`.
A link to a stage opens its tab, for example `index.html#design-output`.

The `decision-*.webp` captures are from the earlier version of the page and are no longer used.

The "All projects" screen is still an HTML/CSS recreation. Save `projects-overview.png` into `assets/screens/` to replace it.

All 27 gate screens are drawn in HTML/CSS in `assets/js/screens.js` (styles: "Gate screens" in `screens.css`),
so they stay sharp at any size. Edit their text there; each entry is keyed by its file name without the extension.
A new screen with no entry there shows a labelled placeholder.

To use a real screenshot instead, save it into `assets/screens/` with the file name in the table below
(for example `inputs-register.png`) and it replaces the drawn screen automatically. Recommended size: 1600 × 1000 px.

| Gate | Files |
|---|---|
| Design Planning | `planning-plan-overview.png`, `planning-approvers.png`, `planning-signoff.png` |
| Design Input | `inputs-register.png`, `inputs-coverage.png`, `inputs-review-flag.png` |
| Design Output | `outputs-register.png`, `outputs-linking.png`, `outputs-locked.png` |
| Design Verification | `verification-protocol.png`, `verification-runs.png`, `verification-fail.png` |
| Design Validation | `validation-tabs.png`, `validation-protocol.png`, `validation-coverage.png` |
| Risk Management | `risk-inline-capture.png`, `risk-log.png`, `risk-signoff.png` |
| Design Transfer | `transfer-overview.png`, `transfer-readiness.png`, `transfer-freeze.png` |
| Traceability | `traceability-matrix.png`, `traceability-gaps.png`, `traceability-export.png` |
| Post-Market Surveillance | `pms-overview.png`, `pms-design-flag.png`, `pms-periodic-review.png` |

To rename a file or add a fourth screen, edit the `screens` list for that gate in `assets/js/data.js`.

## Before sharing outside the company

The content is based on a confidential requirements specification. Use anonymized or
illustrative data in screenshots, and get approval before publishing the case study externally.
