# Design Control — UX case study (v2)

A static, multi-page portfolio case study: a homepage plus one page per Design Control gate.
No build step. Open `index.html` in a browser.

## Structure

```
index.html                  Overview: problem → solution → design decisions → workflow → demo → timeline → outcome
gates/<gate>.html           One page per gate (thin shell, rendered from data.js)
assets/js/data.js           All gate content: edit text here
assets/js/main.js           Shared top bar, sidebar, gate layout, workflow line, interactive demo
assets/css/styles.css       All styles
assets/screens/             Your UI screenshots go here
```

## Look and feel

The pages share one visual language with `../../document-control/case-study`: Geist, a grey page with full-width dark bands,
an oversized title behind a monitor, and the home page's oranges for accents. The two stylesheets are separate, so repeat a
change of look in both. The favicon and the links back to the portfolio point three folders up.

## Interactive demo

The "Interactive demo" section on the overview runs `../demo` in an iframe, so the `demo` folder must be published next to `case-study`.
The button on the tablet opens `../demo/index.html?start=explore`: an empty project, as the project manager. Start links are defined in `../demo/assets/js/modules/demo.js`.
The tablet around it is drawn in CSS (`.tablet` in `styles.css`), landscape on desktop and upright on phones; there is no image to replace.
`main.js` shows the app at 80% inside the tablet (`ZOOM`), and smaller still on narrow screens. The demo itself is not changed.

## Adding screenshots

The hero monitor shows `hero-design-inputs.webp`, a 3200 × 1800 capture of the Design Inputs register in `../demo`
(sample project, fictional data). Replace that file with another 16:9 image to change it.

The four "Key design decisions" screens are captures of `../demo` (demo data, fictional), 3200 px wide:
`decision-planning.webp`, `decision-inputs.webp`, `decision-review.webp`, `decision-approvals.webp`.
The numbered callouts are placed over each image in `index.html` as percentages; adjust them if a new capture moves things.

The "All projects" screen is still an HTML/CSS recreation. Save `projects-overview.png` into `assets/screens/` to replace it.

All 27 gate screens are drawn in HTML/CSS in `assets/js/screens.js` (styles: "Gate screens" in `styles.css`),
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
