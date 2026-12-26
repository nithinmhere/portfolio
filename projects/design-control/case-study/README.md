# Design Control — UX case study (v2)

A static, multi-page portfolio case study: a homepage plus one page per Design Control gate.
No build step. Open `index.html` in a browser.

## Structure

```
index.html                  Overview: problem → solution → design decisions → workflow → demo → timeline → outcome
gates/<gate>.html           One page per gate (thin shell, rendered from data.js)
assets/js/data.js           All gate content: edit text here
assets/js/main.js           Gate page layout, workflow line, interactive demo
assets/css/styles.css       What this case study adds to the portfolio home page's styles
assets/screens/             Your UI screenshots go here
```

## Look and feel

The pages load the portfolio home page's own `home.css` and `script.js` (three folders up), so the typeface, colours,
navigation, full-width titles, tick rows, buttons and orange backdrops are the home page's. Change them there and both
pages follow. `styles.css` only holds what the home page doesn't have. This also means the folder can't be moved or
published on its own: it needs the portfolio around it.

The backdrops behind the screens are mixes of the home page's Design Control orange: `peach`, `coral`, `ember` and `dusk`
in `styles.css`, set as a class on each `.media`.

## Interactive demo

The "Interactive demo" section on the overview runs `../demo` in an iframe, so the `demo` folder must be published next to `case-study`.
The button on the tablet opens `../demo/index.html?start=explore`: an empty project, as the project manager. Start links are defined in `../demo/assets/js/modules/demo.js`.
The tablet around it is drawn in CSS (`.tablet` in `styles.css`), landscape on desktop and upright on phones; there is no image to replace.
`main.js` shows the app at 80% inside the tablet (`ZOOM`), and smaller still on narrow screens. The demo itself is not changed.

## Adding screenshots

The hero shows `hero-design-inputs.webp`, a 3200 × 1800 capture of the Design Inputs register in `../demo`
(sample project, fictional data). Replace that file with another 16:9 image to change it.

The four "Key design decisions" screens are captures of `../demo` (demo data, fictional), 3200 px wide:
`decision-planning.webp`, `decision-inputs.webp`, `decision-review.webp`, `decision-approvals.webp`.
The numbered callouts are placed over each image in `index.html` as percentages; adjust them if a new capture moves things.

The "All projects" screen is still an HTML/CSS recreation. Save `projects-overview.png` into `assets/screens/` to replace it.

Each gate page shows labelled placeholders. Save a screenshot into `assets/screens/`
with the file name shown on the placeholder (for example `inputs-register.png`) and it
replaces the placeholder automatically. Recommended size: 1600 × 1000 px.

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
