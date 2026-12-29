# Design Control — interactive UI prototype

A working, in-browser prototype of the Design Control module (eQMS). Records can be created,
edited, routed for review, flagged, signed and approved, with each person's role enforced.
There is no build step and no server. Open `index.html` in a browser. It is designed at 1600 × 1000.
The app shows at 90% scale (`--zoom` at the top of `styles.css`), except inside the case study frame and in print.

## Structure

```
index.html                     The app (hash routes, e.g. index.html#inputs, #output/OUT-007)
screens/<screen>.html          Old per-screen pages: each redirects to index.html#<screen>
assets/js/data.js              People, project, nav, screen list and the empty seed
assets/js/demo-data.js         Fictional records for the demo data panel
assets/js/main.js              Loader: loads common.js, then each stage and module, then starts
assets/js/common.js            Reusable functions (see below)
assets/js/stages/<gate>.js     One file per gate:
                                 planning, inputs, outputs, verification, validation, transfer, pms
assets/js/modules/<name>.js    Cross-stage modules:
                                 gate-review, risk, traceability, changes, dhf, audit, dashboard, demo, demo-panel
assets/css/styles.css          Design tokens and components
_static-backup/                The earlier static version, kept for reference
```

### common.js

Every stage and module file uses these. They are exposed on the `window.DC` global.

- **State**: `S` (project data), `V` (UI state), `save`, `commit`, `log` (audit trail), `rec(id)`, `nextId`.
- **Roles and permissions**: `can(cap)`, `deny(cap)`, `need`, `CAPS`.
- **Stages**: `stageDef`, `stageOk`, `approveStage`.
- **Review workflow**: `submitRec`, `signRec`, `rejectRec`, `withdrawRec`, and `approvalCard` (the sign/return panel).
- **Traceability**: `chains`, `allGaps`, `outsFor`, `verFor`, and related helpers.
- **UI pieces**: `btn`, `card`, `head`, `tag`, `st`, `kv`, form fields (`fld`, `inp`, `sel`, `txa`, `radios`, `picks`), modals, drawers, `openSign`, `prompt`, `confirmBox`, `toast`.
- **Registries**:
  - `view` (a page)
  - `act` (a click action)
  - `form` (a submit handler)
  - `modalView` and `drawerView`
  - `alias` (maps an old screen id to a route)
  - `taskSource` ("waiting on you" items)
  - `badge` (sidebar counts)

A new gate file registers its views, actions and forms with these. `main.js` loads it.

## Using it

- **Platform rail**: the narrow navy strip on the far left stands for the main sidebar of the wider eQMS, collapsed to icons. It is display only and cannot be clicked. Its icons are in `UI.platform` in `assets/js/data.js`.
- **Switch role**: use the "Acting as" card at the bottom of the sidebar. Everyone on the project is listed with their organizational chart position. Design Owner is not a position: it is a badge the project manager gives per project (Design Planning → Responsibilities), and only badge holders can add and edit design records.
  - Each browser tab can act as a different person.
  - An action your role can't take explains why when you click it, and offers "Act as …" for someone who can.
- **Waiting on you**: the dashboard and sidebar badges list each person's pending reviews, signatures and tasks.
- **Signing**: the e-signature dialog asks for a password. It accepts any text and never stores it. Never type a real password.
- **Starting state**: an empty project with no records in any gate. Design Planning is the only gate in progress; the others are planned. The project manager fills in the plan (project plan, milestones, responsibilities, risk planning, governing plans) and the stage approvers; every other record is created in the app.
- **Start links**: `index.html?start=flag|review|sign|explore` resets to the empty project and opens the dashboard as the project manager. The case study's "Interactive demo" section uses them. They replace whatever project data is saved in the browser. They are handled in `assets/js/modules/demo.js`.
- **Demo data panel**: a "Demo data" button at the bottom right, for presenting. It shows for every visitor, on your own computer and on the published site. Open `index.html?demo=off` to hide it.
  - Each gate has three boxes: **Records**, **In review** and **Approved**. Ticking one also fills the steps before it and opens that page. Unticking goes back one step.
  - Boxes show the real state of the project, so a gate signed by hand is ticked too.
  - A gate is locked until the one before it is approved. Taking back an approval clears the later gates, after a warning.
  - Unticking Records removes demo records only. Records you made stay. Your own incomplete records have to be completed before a gate can go to review.
  - The records are in `assets/js/demo-data.js`, one block per gate. The logic is in `assets/js/modules/demo-panel.js`.

### What you can do

- **Planning**:
  - Edit the plan, its milestones and responsibilities.
  - Route the plan for approval and sign it.
  - Set the approvers for each stage (Quality is always required) and record waivers.
- **Inputs** work in two levels, shown as tabs at the top of the stage:
  - **Level 1 · Record entry** (`#inputs`): Design Owners add and complete requirements, then submit them, one at a time or with "Submit ready for review". A returned requirement comes back here with the reviewer's reason.
  - **Level 2 · Review and approval** (`#inputs-review`): the stage approvers see what is in review, what is waiting on them, what was returned and what is approved. They sign or return each requirement, or sign everything waiting on them at once. A requirement is approved and locked when every approver has signed.
  - Add inputs, mark categories N/A, then submit, review and approve them.
  - Raise, reply to and resolve flags. An open flag blocks approval.
  - Capture hazards inline.
- **Outputs**:
  - Add and edit outputs, and link them to inputs, or record a justification instead.
  - Approved outputs are locked.
- **Verification and validation**:
  - Create protocols and execute runs.
  - A failed run needs a disposition, which Quality records. Validation runs need a CAPA.
  - View user-need coverage.
- **Gate reviews**:
  - Record attendance and check readiness.
  - Track action items, confirm the risk checkpoint and record the decision.
  - Each approver signs.
- **Transfer**: the project manager creates a transfer record (Full, Partial, Pilot run or Retransfer) and picks the output scope. Design Owners assign an owner and verifier to each readiness checklist (MRC) line; the project manager sets due dates and sends the lines. Owners link evidence or mark a line N/A, verifiers accept or return it. Once every line is verified, the record goes to gate review (reviewers mark lines, comment, add risk assessments; the project manager chairs, reopens lines for rework or sends for approval), then the approvers e-sign with the project manager last. The last signature freezes the handover package.
- **Post-market**:
  - Refresh monitoring data (simulated values, one month at a time). A trend over its trigger raises a design flag.
  - Start a design change from the flag and run periodic reviews.
- **Design changes**:
  - A change goes through classify, impact, regulatory evaluation, approve and implement.
  - Implementing reopens the affected records with a new revision. A Major change also reopens stages.
- **Traceability, risk log, DHF and audit log**:
  - Fix gaps from the matrix and export it.
  - Compile DHF revisions.
  - Search and export the audit log.

## Data and persistence

- **Where data lives**: data is kept in the browser's localStorage (`dc-ui-state`), so changes survive a reload.
  - Open tabs stay in sync.
  - The app opens on an empty project. A start link (see above) returns to it.
  - The acting role is per tab (sessionStorage `dc-ui-me`).
- **It's a prototype**: there is no backend, no real authentication, and nothing leaves the browser. Signatures and permissions are simulated. They show the intended flow and are not a validated Part 11 control.
- **Fictional data**: all people, products, document numbers and records are fictional. Use only fictional or anonymised data here, never real patient, client or personal data.

## Adding a screen or action

1. Register a page in the relevant `stages/` or `modules/` file:
   `DC.view('name', params => ({ main: html }), 'navKey', 'Title')`. It is then served at `index.html#name/param`.
2. Add a click action with `DC.act('my.action', dataset => { …; })`. In markup, use `data-act="my.action"`.
3. Handle a form with `DC.form('my.form', values => errors || undefined)`. If it returns nothing, the change is saved and the page re-renders.
4. A new file must be added to the list in `assets/js/main.js`.
