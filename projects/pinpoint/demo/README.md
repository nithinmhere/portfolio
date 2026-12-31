# Pinpoint

An interactive demo of a 3D body chart. A doctor marks where a patient hurts on a female or male body, explains it to the patient on a screen of its own, and follows it from visit to visit.

**Run it:** open `index.html` in a browser. There is nothing to install.
**Test it:** run `node --test` in this folder.

| File | What it holds |
| --- | --- |
| `js/data.js` | Sample patients, kinds of pain, findings with their plain explanations, and the places you can pick by name. Start here to change what the demo shows. |
| `js/logic.js` | All rules: naming a place, the pain scale, visits, form checks, and the words the patient reads. No page code. |
| `js/surface.js` | The body's surface: what a click hits, where a mark is, the way from one mark to another. No page code. |
| `js/stage.js` | The 3D view: camera, pins, and the shader that paints the marks |
| `js/app.js` | State, panels, dialogs and events |
| `js/body-data.js` | The two bodies. Made by `tools/build-body.mjs`, not by hand. |

`index.html#p2` opens a patient (`p1` to `p6`), `#p2/show` opens what the patient sees.

## How it works

- **Left and right are always the patient's.** +x is the patient's left everywhere in the code. The tests check the side of every named place, and of every third triangle on both bodies.
- **A mark is kept as a triangle and a position in it.** Both bodies share their triangles, so changing a patient's body keeps every mark in its place.
- **Kinds of pain have patterns, not only colours.** `FEELS` in `data.js` sets the pattern, the shader in `stage.js` paints it, and `.draw` in the stylesheet shows it on the buttons.
- **"Joint or bone" and "Deep inside" turn the skin to glass**, with the sore spot glowing underneath.
- **Closed visits can't be changed.** A new visit carries over the marks that still hurt, to be rated again.
- **The private note is never in the patient's view or the summary.** While the patient is looking, the other patients' names are taken out of the page too.

## Before real use

This is a concept with made-up patients. It is not a medical device and gives no medical advice. It would need, at least:

- **Privacy and security.** Pain records are health data (HIPAA in the US, special category data under GDPR in the EU and UK). The demo has no accounts and no server: what you enter stays in this browser tab and is forgotten when it closes. Real use needs sign-in, access control, encryption, an audit trail and a legal review.
- **Clinical review** of the place names, the findings and their explanations.
- **Tests with clinicians and patients.**

## Licences

- Three.js 0.188 and its OrbitControls: MIT (`assets/vendor/three/LICENSE`). `tools/three-entry.js` lists what is bundled, and how.
- Bodies: MakeHuman's base mesh, targets and skeleton weights, CC0. MakeHuman's program code is AGPL; none of it is used.
- Atkinson Hyperlegible Next: SIL Open Font License (`assets/fonts`).
