/* ==========================================================
   Case study content — one entry per gate.
   Source: Design Control URS (MOD-09) Rev 1.1. Requirement IDs
   are shortened (e.g. "PLN-001" = URS-DC-PLN-001).
   Screenshots: drop files into assets/screens/ using the
   "file" names below; placeholders disappear automatically.
   ========================================================== */
window.CASE = {
  title: "Design Control",
  gates: [
    /* ------------------------------------------------------ 01 */
    {
      slug: "design-planning",
      title: "Design Planning",
      short: "Defining scope, team, milestones and approvers before any design work begins.",
      type: "Stage · closes on signed approval",
      typeClass: "",
      clause: "ISO 13485 §7.3.2 · 21 CFR 820.30(b)",
      refs: ["PLN-001", "PLN-002", "PLN-003", "PLN-004", "PLN-005", "PLN-006", "PLN-007", "PRJ-001", "PRJ-002", "PRJ-004", "PHM-002"],
      lifecycle: {
        after: "Project creation, with an auto-generated DP-YYYY-XXXX code",
        closes: "Signed plan approval by Quality, Regulatory and R&D. There is no gate meeting",
        feeds: "Approver lists, review points and risk criteria for every later stage"
      },
      overview: [
        "Planning is where a design project gets its rules. The plan sets objectives, scope and target markets, declares who is on the team, defines who approves each later stage and fixes the risk ground rules.",
        "It's the only stage that closes on a signature rather than a gate meeting. Once Quality, Regulatory and R&D have signed, Design Inputs unlocks. Everything the team does later is checked against what was agreed here."
      ],
      problems: [
        { title: "Plans written as free documents", text: "Plans lived in Word files. Nothing checked that review points, risk acceptance criteria or approvers existed before work began, so gaps surfaced at the first gate instead of on day one." },
        { title: "Approver lists that could drop Quality", text: "Project managers assembled approver lists by hand for each stage. Quality could be left off, and a gate without Quality isn't valid under ISO 13485." },
        { title: "Milestones that didn't fit the project", text: "An earlier draft of the spec forced a preset milestone list. New designs, modifications and line extensions need different milestones, so teams worked around the presets." }
      ],
      requirements: [
        { text: "Three mandatory sections: project plan (objectives, scope, target markets, timelines), milestones and responsibilities, plus user-defined custom sections.", refs: ["PLN-001"] },
        { text: "User-defined milestones with title, owner, target date and status. No forced presets.", refs: ["PLN-002"] },
        { text: "An approver list for every stage, always including Quality, who can't be removed.", refs: ["PLN-003"] },
        { text: "Review points, risk team, risk acceptance criteria and per-stage risk deliverables defined, or approval is blocked.", refs: ["PLN-007"] },
        { text: "Approval routed to Quality, Regulatory and R&D through the Approval Engine with a Part 11 signature.", refs: ["PLN-006"] },
        { text: "Plan updates with re-approval as the design progresses. Prior versions stay readable.", refs: ["PLN-004"] },
        { text: "Team declared at plan level. Only declared members can open project records.", refs: ["PRJ-004"] },
        { text: "Stage waivers, such as Validation on a line extension, need a justification and Quality approval.", refs: ["PHM-002"] }
      ],
      challenges: [
        { title: "A form that is also a gatekeeper", text: "The plan must flex to any project type yet block approval when a required element is missing. Too strict and PMs fight the form; too loose and audits find the gaps." },
        { title: "Rules users shouldn't discover by failing", text: "Quality is mandatory, Planning closes without a meeting, waivers need justification. Nobody should learn these from an error message." },
        { title: "One record, three audiences", text: "PMs write the plan, approvers sign it, and auditors read it months later. Each needs a different reading of the same record." }
      ],
      solution: {
        intro: "I designed the plan as a sectioned record with a live completeness rail, so it tells the project manager what's missing before they try to route it.",
        steps: [
          { title: "Sectioned plan with a completeness rail", text: "Each required section shows its state in a side rail. \u201cRoute for approval\u201d stays disabled until every element, including review points and risk criteria, has content, and the rail names exactly what's missing." },
          { title: "Approver builder with a locked Quality row", text: "Per-stage approver lists are built from org chart positions. Quality is pre-filled with a lock and no remove control, so the rule is visible instead of enforced by an error." },
          { title: "Free milestones on a shared status set", text: "Milestones are a repeatable list with owner, date and the same seven statuses used across the whole module: Planned, In Progress, Completed, Delayed, Cancelled, Under Review and Approved." },
          { title: "Approval as signature, not meeting", text: "Routing opens the shared sign-off panel, with the signature meaning stated before signing. When every selected approver has signed, Planning closes and Design Inputs unlocks." }
        ]
      },
      decisions: [
        { title: "Disable, then explain", why: "A disabled button alone is frustrating. <b>Pairing it with the rail turns a blocked action into a to-do list</b>, so users always know the next step." },
        { title: "Show the lock, hide the delete", why: "Removing the delete control for Quality <b>prevents the error instead of reporting it</b>, and the lock icon explains why at a glance." },
        { title: "Waivers live inside the plan", why: "Waiving a stage needs a justification and Quality approval at plan time, so <b>the waiver sits next to the stage list</b> instead of in a separate settings screen." },
        { title: "One custom-section pattern everywhere", why: "The title-plus-content pattern for plan custom sections is <b>reused on every stage record</b>, so users learn it once." }
      ],
      screens: [
        { file: "planning-plan-overview.png", title: "Plan overview with completeness rail", text: "The plan reads as one scrolling record. The rail on the right tracks required sections and blocks routing until they're complete.", points: ["Selecting a rail item jumps to its section", "Incomplete items say what's missing in plain language", "\u201cRoute for approval\u201d enables only when the rail is complete"] },
        { file: "planning-approvers.png", title: "Per-stage approver builder", text: "One row per stage with its approvers and invitees. Quality is pre-filled and locked on every row.", points: ["Approvers come from org chart positions, not typed names", "Regulatory joins per stage by invite", "Waived stages show their justification inline"] },
        { file: "planning-signoff.png", title: "Plan approval and signature", text: "The shared sign-off panel, used here for the plan and later for every gate review.", points: ["Signature meaning is shown before signing", "Re-authentication at the moment of signing", "Signed approval closes Planning with no meeting record"] }
      ],
      impact: {
        usability: "Project managers see what's missing before routing, instead of after a rejection.",
        efficiency: "A plan can't bounce back for a missing section or approver, which removes a whole review loop.",
        compliance: "Quality is on every approver list, review points and risk criteria are defined up front, and the plan carries a Part 11 signature.",
        experience: "The status set, section pattern and sign-off panel introduced here appear again in every later stage."
      }
    },

    /* ------------------------------------------------------ 02 */
    {
      slug: "design-input",
      title: "Design Input",
      short: "Capturing, documenting, reviewing and approving design requirements as a register of testable records.",
      type: "Stage · closes through a gate review",
      typeClass: "",
      clause: "ISO 13485 §7.3.3 · 21 CFR 820.30(c)",
      refs: ["INP-001", "INP-002", "INP-003", "UND-001", "UND-002", "RSK-001", "RSK-002", "PHM-005"],
      lifecycle: {
        after: "Signed design and development plan",
        closes: "Gate review with every approver on the stage list, under Part 11 signature",
        feeds: "Design outputs, verification protocols and the traceability matrix"
      },
      overview: [
        "Design inputs are the requirements the device must meet. They come from user needs, standards, regulations, risk analysis, usability and security. Every later stage tests against them.",
        "If an input can't be measured, it can't be verified. So the quality of this stage decides whether the rest of the lifecycle is even possible."
      ],
      problems: [
        { title: "Requirements written as paragraphs", text: "Inputs were captured as long text per category. A paragraph can't be linked to an output or tested on its own, so traceability broke at the very first tier." },
        { title: "No measurable acceptance criteria", text: "Requirements often had no pass/fail limit. Verification engineers had to invent criteria later, which is exactly the kind of gap auditors flag." },
        { title: "Missing categories noticed too late", text: "Usability, security or regulatory inputs were sometimes missing entirely, and nobody noticed until the gate review." }
      ],
      requirements: [
        { text: "A repeatable register with one record per atomic requirement, each carrying category, statement, source, acceptance criteria and status.", refs: ["INP-001"] },
        { text: "A twelve-category taxonomy, including usability, security, risk-derived, biocompatibility, packaging and sterilization, and labeling.", refs: ["INP-001"] },
        { text: "Acceptance criteria mandatory on every record, because verification tests against them.", refs: ["INP-001"] },
        { text: "Regulatory, risk-derived, usability and security categories covered, or a recorded not-applicable justification.", refs: ["INP-002"] },
        { text: "Reviewers can flag inputs as ambiguous or conflicting. Open flags block approval.", refs: ["INP-003"] },
        { text: "Risk-related inputs carry at least one linked risk entry.", refs: ["INP-001", "RSK-002"] },
        { text: "User needs and intended use captured as structured records and used as the source tier.", refs: ["UND-001"] },
        { text: "A missing risk management file link is flagged at the Inputs gate.", refs: ["RSK-001"] }
      ],
      challenges: [
        { title: "Spreadsheet speed, regulatory rigor", text: "Teams enter dozens of requirements, each with five or more fields. The register has to feel as quick as a spreadsheet without losing any rule." },
        { title: "Coverage at a glance", text: "Users need to see which of the twelve categories are covered, and which mandatory ones are not, without counting rows." },
        { title: "Review without leaving the record", text: "Reviewers must flag a problem on one specific requirement, and authors must resolve it in context." }
      ],
      solution: {
        intro: "I designed the inputs stage as a dense, table-first register with inline editing, a category coverage strip and review flags that live on the row.",
        steps: [
          { title: "Register table with inline rows", text: "Requirements are added as new rows without opening a modal. Required columns are marked, and a row won't save without acceptance criteria." },
          { title: "Category coverage strip", text: "A strip above the table shows all twelve categories. The four mandatory ones show a warning until they have a record or a not-applicable justification." },
          { title: "Flags on the row", text: "Reviewers flag a row as ambiguous or conflicting. The flag carries a thread, and the stage approval lists open flags as blockers." },
          { title: "Risk link from the row", text: "Marking a row as risk-related asks for a HAZ entry, which can be created inline without leaving the register." }
        ]
      },
      decisions: [
        { title: "Table first, drawer for detail", why: "Authors scan and compare requirements, which tables do best. <b>A side drawer holds source, evidence and history</b> without losing the user's place." },
        { title: "Acceptance criteria as a column, not a tab", why: "Putting criteria next to the statement <b>makes missing ones visible</b> and nudges authors to write testable requirements." },
        { title: "Not-applicable is a deliberate act", why: "A justification field instead of a skip checkbox <b>turns leaving out a mandatory category into a recorded decision</b>." },
        { title: "Files are evidence, not requirements", why: "Attachments come from Document Control and display as evidence, so nobody <b>uploads a requirements document in place of writing requirements</b>." }
      ],
      screens: [
        { file: "inputs-register.png", title: "Design inputs register", text: "The working view for authors: one row per requirement, with criteria, source, risk link and status side by side.", points: ["Inline add with required-field validation", "Filters for category, risk-related and flagged rows", "Status uses the shared seven-value set"] },
        { file: "inputs-coverage.png", title: "Category coverage and N/A justification", text: "Coverage of the twelve categories above the table, with the four mandatory categories called out.", points: ["Mandatory categories warn until covered", "Not-applicable opens a justification, recorded with user and date", "Selecting a category filters the table"] },
        { file: "inputs-review-flag.png", title: "Review flag on a requirement", text: "Reviewers raise issues on the exact row, and authors resolve them in a thread.", points: ["Flag type: ambiguous or conflicting", "The resolution is recorded on the flag", "Open flags are listed as approval blockers"] }
      ],
      impact: {
        usability: "Authors write testable requirements because the register asks for criteria at the moment of writing.",
        efficiency: "Verification starts from agreed criteria instead of a negotiation about what \u201cpass\u201d means.",
        compliance: "Mandatory categories are covered or justified, and every risk-related input is linked to a risk entry.",
        experience: "A familiar table interaction for a highly regulated task, with review happening in place."
      }
    },

    /* ------------------------------------------------------ 03 */
    {
      slug: "design-output",
      title: "Design Output",
      short: "Translating inputs into measurable specifications, drawings, builds and labels.",
      type: "Stage · closes through a gate review",
      typeClass: "",
      clause: "ISO 13485 §7.3.4 · 21 CFR 820.30(d)",
      refs: ["OUT-001", "OUT-002", "OUT-003", "OUT-004", "LNK-002", "LNK-003", "LNK-007", "LCK-001"],
      lifecycle: {
        after: "Approved Inputs gate",
        closes: "Gate review. Every input must link to at least one output, or carry a justification",
        feeds: "Verification protocols, the transfer package and the DHF"
      },
      overview: [
        "Outputs are what the design team produces: specifications, released drawings, BOMs, test protocols, labels and software builds. Each one must answer one or more inputs and be approved before release.",
        "This is where the matrix starts to branch. One input can need several outputs, and one output can satisfy several inputs."
      ],
      problems: [
        { title: "Outputs disconnected from inputs", text: "Outputs were filed in folders. Proving that every input had an answering output meant a manual cross-check before each gate." },
        { title: "Software doesn't fit a document folder", text: "Builds were forced into document uploads, which lost the version and hash that actually identify a build." },
        { title: "Verification status typed by hand", text: "Teams copied test results onto output records, so an output could say \u201cverified\u201d while its protocol said otherwise." }
      ],
      requirements: [
        { text: "Outputs recorded per type: specifications, released drawing PDFs, BOMs, test protocols and labels, linked from Document Control.", refs: ["OUT-001"] },
        { text: "Software builds recorded by build identity, version and hash or tag, never stored as files.", refs: ["OUT-001"] },
        { text: "Many-to-many links between inputs and outputs. Every input linked before the gate closes, or justified.", refs: ["OUT-002"] },
        { text: "Acceptance criteria on every output, and approval before release.", refs: ["OUT-003"] },
        { text: "Characteristics essential for safe use identified, or a not-applicable justification.", refs: ["OUT-004"] },
        { text: "Linked verification and validation shown as read-only derived fields, never typed.", refs: ["OUT-001"] },
        { text: "Released Document Control documents only. No local upload path.", refs: ["LNK-002", "LNK-003"] },
        { text: "Records lock on approval and change only through change control.", refs: ["LCK-001"] }
      ],
      challenges: [
        { title: "Two kinds of output, one register", text: "Documents and software builds have different identity fields, but teams need them in one list." },
        { title: "Many-to-many without confusion", text: "Linking dozens of inputs and outputs in both directions has to stay readable." },
        { title: "Locked but still explorable", text: "After approval, records lock. Users still need to inspect them and know how to start a change." }
      ],
      solution: {
        intro: "I designed a typed output register with a two-way link panel and a gap counter, and made every verification status derived rather than entered.",
        steps: [
          { title: "Type-aware create flow", text: "Choosing a type reshapes the form. Document types open the Document Control picker, which shows released documents only. Build types ask for version and hash." },
          { title: "Link panel with a gap counter", text: "A side panel links outputs and inputs in both directions. A counter shows unlinked inputs, which block the gate unless justified." },
          { title: "Derived V&V columns", text: "Verification and validation columns fill from protocol links and can't be edited, so they always match the evidence." },
          { title: "Locked state with a way forward", text: "Approved outputs show a lock banner and a \u201cRaise design change\u201d action instead of edit controls." }
        ]
      },
      decisions: [
        { title: "Lead with the gaps", why: "The gate cares about unlinked inputs, so <b>the default view highlights inputs with no output</b> rather than celebrating the linked ones." },
        { title: "Keep CAD out of the system", why: "Source CAD stays in engineering tools and the register stores released PDFs. <b>This scope ruling kept the register light</b> and avoided a second file store." },
        { title: "Read-only should look read-only", why: "Derived fields use a distinct grey style and a lock, so <b>nobody hunts for an edit control that doesn't exist</b>." }
      ],
      screens: [
        { file: "outputs-register.png", title: "Typed output register", text: "Documents, builds and labels in one register, each with its own identity fields.", points: ["Type chip on every row", "Build rows show version and hash, not a file", "Derived V&V columns in a read-only style"] },
        { file: "outputs-linking.png", title: "Input–output link panel", text: "Two-way linking with the gap counter that drives gate readiness.", points: ["Link from either side", "Unlinked inputs are filtered by default", "Justify an unlinked input inline"] },
        { file: "outputs-locked.png", title: "Approved output and change entry point", text: "What users see after approval: the record, its lock and the next step.", points: ["Lock banner explains why editing is off", "\u201cRaise design change\u201d pre-links this record", "Version history stays one click away"] }
      ],
      impact: {
        usability: "Linking and gap-finding happen in one place instead of in a spreadsheet cross-check.",
        efficiency: "Gate readiness is visible at any time, so there's no pre-gate reconciliation sprint.",
        compliance: "Every input is answered or justified, builds are identified by hash, and only released documents are linked.",
        experience: "Locks explain themselves and always offer the next step."
      }
    },

    /* ------------------------------------------------------ 04 */
    {
      slug: "design-verification",
      title: "Design Verification",
      short: "Proving outputs meet inputs, with every test run and its evidence kept for good.",
      type: "V&V stage · closes through a gate review",
      typeClass: "",
      clause: "ISO 13485 §7.3.6 · 21 CFR 820.30(f)",
      refs: ["VNV-001", "VNV-002", "VNV-004", "VNV-005", "SIG-001"],
      lifecycle: {
        after: "Approved Outputs gate",
        closes: "The V&V gate, with a disposition recorded for every fail or conditional result",
        feeds: "The traceability matrix, output records (derived status) and Transfer"
      },
      overview: [
        "Verification answers \u201cdid we build it right?\u201d. Protocols test outputs against the acceptance criteria of the inputs they trace to.",
        "Verification and validation share one V&V stage but have separate record screens, because they answer different questions and trace to different tiers."
      ],
      problems: [
        { title: "Criteria retyped into protocols", text: "Engineers copied acceptance criteria from requirements into test protocols. Copies drifted, and nobody could tell which version a test had used." },
        { title: "Failed runs disappeared", text: "A failed run was overwritten by the passing rerun, which hid exactly the history auditors ask to see." },
        { title: "Sample sizes without rationale", text: "Sample sizes appeared without a statistical rationale, a common and avoidable audit finding." }
      ],
      requirements: [
        { text: "Protocol records with auto ID, title, method (Test, Inspection, Analysis, Demonstration), test environment, linked inputs and optional outputs.", refs: ["VNV-005"] },
        { text: "Acceptance criteria pulled automatically from the linked input, editable only with a recorded justification.", refs: ["VNV-005"] },
        { text: "Plan, method and criteria mandatory. Sampling needs a statistical rationale and a sample size. Saving is blocked otherwise.", refs: ["VNV-002"] },
        { text: "Signed reports enter through Document Control. Raw data attaches as immutable files.", refs: ["VNV-004"] },
        { text: "Every executed run retained, failed runs included. No run evidence can be deleted.", refs: ["VNV-004"] },
        { text: "A failed outcome needs a CAPA or nonconformance link, and the gate needs a disposition for every fail.", refs: ["VNV-004"] },
        { text: "Outcome Pass, Fail or Conditional, approved under Part 11 signature.", refs: ["VNV-005", "SIG-001"] }
      ],
      challenges: [
        { title: "Immutable but readable", text: "Keeping every run creates long histories. Users need the current result at a glance without losing the trail." },
        { title: "Strict saving rules", text: "The spec blocks saving with any mandatory element empty, so the form has to get users to a valid record quickly." },
        { title: "Failure as a workflow, not a dead end", text: "A fail isn't the end of the story. It's the start of a CAPA, a rerun or a design change." }
      ],
      solution: {
        intro: "I built protocols around a run timeline. The protocol defines the test once, and each execution adds a run that can never be removed.",
        steps: [
          { title: "Criteria inherited, overrides explained", text: "Criteria appear locked with their source input. Editing opens a justification prompt and marks the field as overridden." },
          { title: "Mandatory fields first", text: "Plan, method and criteria sit at the top so a valid record exists early. Sampling rationale and sample size only appear once sampling is switched on." },
          { title: "Run timeline", text: "Runs stack in date order with outcome chips. The latest run drives the status, and earlier runs stay visible with no delete control." },
          { title: "Fail opens the disposition flow", text: "Marking a run as Fail asks for a CAPA or nonconformance link before saving and adds a disposition item to the gate checklist." }
        ]
      },
      decisions: [
        { title: "Always show where data came from", why: "Inherited criteria show their source input ID, so <b>reviewers can trust the value without checking it</b>." },
        { title: "No delete, anywhere", why: "Runs have no delete control at all. <b>Corrections happen by adding a run</b>, which is how an auditor expects history to work." },
        { title: "Progressive disclosure for sampling", why: "Most protocols don't sample. <b>Showing sampling fields only when relevant</b> keeps the form short without weakening the rule." }
      ],
      screens: [
        { file: "verification-protocol.png", title: "Verification protocol", text: "The protocol definition: method, environment, linked inputs and inherited criteria.", points: ["Criteria locked with their source REQ ID", "Override requires a justification", "Sampling fields appear on demand"] },
        { file: "verification-runs.png", title: "Run timeline", text: "Every execution in order, with evidence and outcome.", points: ["Latest run drives the protocol status", "Signed report from Document Control, raw data as immutable files", "No delete control on any run"] },
        { file: "verification-fail.png", title: "Failed run and disposition", text: "What happens the moment a run fails.", points: ["CAPA or nonconformance link required to save", "Disposition added to the V&V gate checklist", "Options: deviation, rerun, design change or CAPA"] }
      ],
      impact: {
        usability: "Engineers stop retyping criteria and can see where every value came from.",
        efficiency: "Fail-to-CAPA happens in one flow instead of across modules and emails.",
        compliance: "Complete run history, justified overrides and sampling rationale on every protocol that needs one.",
        experience: "Failure is treated as a normal, guided step rather than a dead end."
      }
    },

    /* ------------------------------------------------------ 05 */
    {
      slug: "design-validation",
      title: "Design Validation",
      short: "Proving the finished device meets user needs and its intended use.",
      type: "V&V stage · enforced at Transfer",
      typeClass: "",
      clause: "ISO 13485 §7.3.7 · 21 CFR 820.30(g)",
      refs: ["UND-002", "VNV-001", "VNV-003", "VNV-004", "VNV-005"],
      lifecycle: {
        after: "Runs within the V&V stage, alongside verification",
        closes: "The V&V gate. The Transfer gate also enforces that validation is complete",
        feeds: "The user-needs tier of the matrix and Design Transfer"
      },
      overview: [
        "Validation answers \u201cdid we build the right thing?\u201d. It traces to user needs instead of inputs, and runs on representative product or initial production units.",
        "It reuses the verification protocol pattern but changes what it anchors to. That one difference shapes most of the design."
      ],
      problems: [
        { title: "Validation traced to the wrong tier", text: "Validation evidence was linked to requirements rather than user needs, which left the needs tier unproven in the matrix." },
        { title: "Unclear test basis", text: "Whether a study ran on representative or production-equivalent units wasn't recorded, so it was hard to defend later." },
        { title: "\u201cMostly passed\u201d accepted", text: "Conditional results went through without follow-up, when anything short of a pass should open a CAPA." }
      ],
      requirements: [
        { text: "Validation protocols link to user needs, and the matrix includes the user-needs tier.", refs: ["UND-002", "VNV-005"] },
        { text: "Method dropdown seeded with Clinical, Usability, Simulation, Biocompatibility, Shelf-life and Sterilization.", refs: ["VNV-005"] },
        { text: "Validation runs on representative product or initial production units.", refs: ["VNV-003"] },
        { text: "Separate validation screen within the single V&V stage.", refs: ["VNV-001"] },
        { text: "Any outcome other than Pass needs a CAPA or nonconformance link.", refs: ["VNV-004"] },
        { text: "Validation without a user-need reference is flagged and blocked at the V&V gate.", refs: ["UND-002"] },
        { text: "The Transfer gate enforces validation completion.", refs: ["VNV-003"] }
      ],
      challenges: [
        { title: "Same pattern, different anchor", text: "Validation must feel like verification so users don't relearn it, while making the different anchor impossible to miss." },
        { title: "V versus V", text: "Even experienced teams mix up verification and validation. The interface has to keep them apart without a lecture." },
        { title: "Studies that run for weeks", text: "Clinical and usability studies span weeks. The record has to work as a live tracker, not just a final report." }
      ],
      solution: {
        intro: "I mirrored the verification protocol, then changed the anchor, the vocabulary and the outcome rule, so the two screens feel like siblings that can't be confused.",
        steps: [
          { title: "Sibling tabs with a question", text: "The V&V stage opens on two tabs, each subtitled with its question: \u201cDid we build it right?\u201d and \u201cDid we build the right thing?\u201d." },
          { title: "User-need anchor", text: "The link picker on a validation protocol shows user needs only, so the wrong tier can't be selected." },
          { title: "Product basis up front", text: "A required field records whether the study uses representative product or initial production units." },
          { title: "Stricter outcome rule", text: "Here Conditional also needs a CAPA or nonconformance link, and the outcome control explains why when it's selected." }
        ]
      },
      decisions: [
        { title: "Explain with the question, not the term", why: "A one-line question under each tab <b>does more than a glossary</b> to stop teams filing evidence on the wrong screen." },
        { title: "Reuse the run timeline", why: "Validation keeps the same run history pattern as verification. <b>One mental model across both</b> means less training." },
        { title: "Coverage from the user's side", why: "A user-needs view shows which needs still lack validation, <b>framing completeness the way the regulation does</b>." }
      ],
      screens: [
        { file: "validation-tabs.png", title: "V&V stage with sibling tabs", text: "Verification and validation side by side, each with its guiding question.", points: ["Tab subtitles stop wrong-screen filing", "Shared run timeline pattern", "Stage progress across both tabs"] },
        { file: "validation-protocol.png", title: "Validation protocol", text: "Anchored to user needs, with method and product basis recorded.", points: ["User-need-only link picker", "Product basis is a required field", "Conditional outcome needs a CAPA link"] },
        { file: "validation-coverage.png", title: "User-needs coverage", text: "Which needs are validated, in progress or missing evidence.", points: ["Gaps sorted to the top", "Each need opens its validation chain", "Feeds the V&V and Transfer gate checks"] }
      ],
      impact: {
        usability: "Teams file evidence on the right screen and against the right tier the first time.",
        efficiency: "Gaps in validation coverage show up during the study, not at the Transfer gate.",
        compliance: "Every user need is validated on a recorded product basis, and anything short of a pass is followed up.",
        experience: "Two closely related tasks feel familiar but stay distinct."
      }
    },

    /* ------------------------------------------------------ 06 */
    {
      slug: "risk-management",
      title: "Risk Management",
      short: "Capturing hazards where they arise, on inputs and outputs, and feeding the risk management file.",
      type: "Continuous · runs across stages",
      typeClass: "cont",
      clause: "ISO 14971 · ISO 13485 §7.1",
      refs: ["RSK-001", "RSK-002", "RSK-003", "RSK-004", "REV-001", "PLN-007", "CHG-003"],
      lifecycle: {
        after: "Ground rules set in the plan: risk team, acceptance criteria and deliverables",
        closes: "It doesn't. Risk runs continuously and is confirmed current at every sign-off",
        feeds: "The project risk log, sent to the risk module as source data for the RMF"
      },
      overview: [
        "Risk management isn't a stage. It runs alongside design from the first input to the last change.",
        "In this module, hazards are captured qualitatively on inputs and outputs, then compiled into a project risk log. Quantitative analysis and the risk management file live in the dedicated risk module, so Design Control is the capture point, not a second risk tool."
      ],
      problems: [
        { title: "Risk lived in a separate world", text: "The risk analysis sat in its own spreadsheet. Designers couldn't see which requirements related to which hazards." },
        { title: "Mitigations couldn't be traced", text: "Nobody could show which output implemented which mitigation without a manual cross-reference." },
        { title: "Scoring at the wrong moment", text: "Asking for severity and probability at capture slowed designers down and duplicated analysis owned by the risk team." }
      ],
      requirements: [
        { text: "Every project links to its ISO 14971 risk management file. A missing link is flagged at the Inputs gate.", refs: ["RSK-001"] },
        { text: "One or many risk entries per input and output, each with a HAZ ID, hazard or hazardous situation, originating stage and record.", refs: ["RSK-002"] },
        { text: "Capture on Inputs and Outputs only. Outputs that implement a mitigation link the risk entry.", refs: ["RSK-002"] },
        { text: "A project risk log that can be viewed and exported, exposed to the risk module, and kept out of the DHF.", refs: ["RSK-003"] },
        { text: "Qualitative only. No severity, probability or RPN fields in this release.", refs: ["RSK-004"] },
        { text: "The Risk Manager joins reviews with risk-linked records, and sign-off confirms the risk file is current.", refs: ["REV-001"] },
        { text: "Every design change answers whether it affects an existing hazard or control.", refs: ["CHG-003"] }
      ],
      challenges: [
        { title: "Lightweight but traceable", text: "Capture must take seconds, yet each entry must carry enough context to trace and to feed formal analysis." },
        { title: "Two modules, one truth", text: "Design Control captures and the risk module analyzes. The handover can't create two versions of the same hazard." },
        { title: "Visible to all, owned by one", text: "Everyone needs to see risk links. Only the Risk Manager owns the content." }
      ],
      solution: {
        intro: "I designed risk as a layer, not a page: a HAZ identity that shows up wherever design work happens, backed by a single project risk log.",
        steps: [
          { title: "Add a hazard from the row", text: "An inline popover on any input or output creates a HAZ entry, with stage and source record filled in automatically." },
          { title: "HAZ chips everywhere", text: "The same orange chip appears in the register, matrix, protocols and changes. Selecting it opens the entry." },
          { title: "Project risk log", text: "All entries grouped by originating stage, with mitigation coverage and the feed status to the risk module." },
          { title: "Risk checkpoint in every sign-off", text: "The shared review panel adds the Risk Manager when risk-linked records are in scope and asks for confirmation that the risk file is current." }
        ]
      },
      decisions: [
        { title: "Qualitative by design", why: "A scoring field was proposed and rejected in the screen review. <b>Scoring stays in the risk module</b>, which avoids two sources of truth." },
        { title: "One color means risk", why: "Orange is reserved for hazards across the whole product, so <b>risk links are recognizable in any table</b> without a legend." },
        { title: "The risk log stays out of the DHF", why: "The DHF references the released risk management file instead of a raw log, <b>keeping the regulatory record authoritative</b>." }
      ],
      screens: [
        { file: "risk-inline-capture.png", title: "Inline hazard capture", text: "Creating a HAZ entry from an input row without leaving the register.", points: ["Stage and source record filled automatically", "Hazard and hazardous situation in plain text", "No scoring fields, by design"] },
        { file: "risk-log.png", title: "Project risk log", text: "Every hazard in the project, where it came from and what mitigates it.", points: ["Grouped by originating stage", "Mitigation coverage per entry", "Export and feed status to the risk module"] },
        { file: "risk-signoff.png", title: "Risk checkpoint in sign-off", text: "How risk shows up inside the shared review component.", points: ["Risk Manager auto-invited when risk-linked records are in scope", "Confirmation that the risk file is reviewed and current", "Approval blocked without the confirmation"] }
      ],
      impact: {
        usability: "Designers record hazards where they notice them, in seconds.",
        efficiency: "The risk team gets structured source data instead of chasing designers for context.",
        compliance: "Every risk-related input and mitigating output is linked, and every sign-off confirms the risk file is current.",
        experience: "Risk feels part of design work, not a separate chore."
      }
    },

    /* ------------------------------------------------------ 07 */
    {
      slug: "design-transfer",
      title: "Design Transfer",
      short: "Ensuring the approved design is ready for manufacturing, then handing it over.",
      type: "Stage · closes through a gate review",
      typeClass: "",
      clause: "ISO 13485 §7.3.8 · 21 CFR 820.30(h)",
      refs: ["TRF-001", "TRF-002", "TRF-003", "VNV-003", "PRJ-005"],
      lifecycle: {
        after: "Every prior stage approved, including validation",
        closes: "Gate review. Approval freezes the output set as the production specification package",
        feeds: "Manufacturing and the post-market monitoring stage"
      },
      overview: [
        "Transfer moves the approved design into production. It opens only when every previous stage is approved, checks manufacturing readiness and hands manufacturing a frozen production specification package.",
        "After Transfer, gated-stage records become read-only except through change control, and the project moves into post-market monitoring."
      ],
      problems: [
        { title: "Readiness as one text box", text: "Manufacturing readiness was described in a single free-text field, so nobody could tell which item was done and which was still open." },
        { title: "Re-typing project history", text: "Teams re-entered earlier approval dates from meeting minutes, which introduced errors right where accuracy mattered most." },
        { title: "Holds without a reason", text: "Transfers could stall on \u201cHold\u201d with no linked issue to resolve." }
      ],
      requirements: [
        { text: "Transfer enabled only after all prior stages are approved.", refs: ["TRF-001"] },
        { text: "Approval status and date for Planning, Inputs, Outputs and V&V auto-populated as read-only fields.", refs: ["TRF-003"] },
        { text: "Readiness as repeatable checklist lines (equipment, materials, SOPs), each with status and evidence.", refs: ["TRF-002"] },
        { text: "Process validation evidence (IQ, OQ, PQ) and training records linked from Document Control, plus a linked risk management file.", refs: ["TRF-003"] },
        { text: "Outcome Ready, Pending or Hold, as its own control. Hold needs a CAPA or nonconformance link.", refs: ["TRF-003"] },
        { text: "Approval freezes the approved output set as the production specification package.", refs: ["TRF-002"] },
        { text: "The Transfer gate enforces validation completion.", refs: ["VNV-003"] }
      ],
      challenges: [
        { title: "A whole project on one screen", text: "Transfer has to summarize months of approvals without overwhelming the reviewer." },
        { title: "Read-only beside editable", text: "Locked history and live checklist items share the screen, and the difference must be obvious." },
        { title: "Making \u201cfreeze\u201d tangible", text: "Users need to know exactly what will be frozen before they approve." }
      ],
      solution: {
        intro: "I designed Transfer as a handover dossier: locked history at the top, a live readiness checklist in the middle and a freeze preview before sign-off.",
        steps: [
          { title: "Approval history header", text: "Prior stage approvals render as a locked strip with status and date, pulled from the records and never typed." },
          { title: "Readiness checklist lines", text: "Each line is an item with its own owner, status and linked evidence. Lines can be added freely, and the summary counts what's open." },
          { title: "Outcome as its own control", text: "Ready, Pending or Hold sits apart from the checklist. Choosing Hold asks for a CAPA or nonconformance link." },
          { title: "Freeze preview", text: "Before approval, a preview lists exactly which outputs and versions will form the production specification package." }
        ]
      },
      decisions: [
        { title: "History is pulled, never typed", why: "Auto-populated approvals <b>remove the copy-paste errors</b> that make transfer records unreliable." },
        { title: "Preview before you freeze", why: "An irreversible action deserves a preview. <b>Seeing the exact package builds confidence</b> and catches surprises." },
        { title: "Separate outcome from progress", why: "Checklist progress and transfer outcome are different questions. <b>Keeping them apart stops \u201c90% done\u201d being read as Ready</b>." }
      ],
      screens: [
        { file: "transfer-overview.png", title: "Transfer overview", text: "The handover dossier: locked history, readiness and outcome.", points: ["Read-only approval strip with status and dates", "Readiness summary with open items", "Outcome control separate from the checklist"] },
        { file: "transfer-readiness.png", title: "Manufacturing readiness checklist", text: "Equipment, materials, SOPs and training, each with its own status and evidence.", points: ["Add lines freely", "IQ, OQ and PQ evidence linked from Document Control", "Training records tracked separately"] },
        { file: "transfer-freeze.png", title: "Freeze preview and approval", text: "Exactly what manufacturing will receive, before anyone signs.", points: ["Output list with versions", "Hold requires a CAPA or nonconformance link", "Signed approval freezes the package"] }
      ],
      impact: {
        usability: "Reviewers see the whole project's approval history without opening a single earlier record.",
        efficiency: "Readiness items are tracked to closure instead of chased through a text field.",
        compliance: "Validation is enforced, the package is frozen and every Hold has a documented reason.",
        experience: "An irreversible step feels safe because its result is visible in advance."
      }
    },

    /* ------------------------------------------------------ 08 */
    {
      slug: "traceability",
      title: "Traceability",
      short: "Keeping needs, inputs, risks, outputs, verification and validation linked, live.",
      type: "Common sub-module · every stage",
      typeClass: "common",
      clause: "ISO 13485 §7.3.10 · 21 CFR 820.30(j)",
      refs: ["TRC-001", "TRC-002", "UND-002", "DHF-001", "DSH-001", "NFR-003"],
      lifecycle: {
        after: "Builds itself as soon as the first user need is recorded",
        closes: "Never. It's a deliverable, captured as a snapshot in each DHF version",
        feeds: "Gate checks, the dashboard compliance figures and the DHF"
      },
      overview: [
        "Traceability proves that every user need became a requirement, every requirement became an output, and every output was tested.",
        "Here it isn't a stage or a task. It's a live matrix built from the links people make while they work, reachable from every stage."
      ],
      problems: [
        { title: "The pre-audit spreadsheet", text: "The matrix was a spreadsheet rebuilt by hand before audits. By then, half its references pointed at outdated documents." },
        { title: "Gaps found too late", text: "Missing links surfaced at gate reviews or audits instead of while the work was still in progress." },
        { title: "IDs nobody could follow", text: "Inconsistent identifiers made it hard to tell a requirement from a test at a glance." }
      ],
      requirements: [
        { text: "A live, auto-populated matrix across six tiers: user needs, inputs, risk entries, outputs, verification and validation.", refs: ["TRC-001"] },
        { text: "Generated from record links and never maintained by hand.", refs: ["TRC-001"] },
        { text: "Interactive, printable and exportable, and reachable from every stage.", refs: ["TRC-001"] },
        { text: "Fixed ID prefixes: UN, REQ, HAZ, OUT, VER, VAL, DCH and TR.", refs: ["TRC-002"] },
        { text: "A matrix snapshot included in every DHF export.", refs: ["DHF-001"] },
        { text: "Dashboard compliance computed from linked and approved records, never typed.", refs: ["DSH-001"] },
        { text: "Matrix renders within 3 seconds at 500 records per tier.", refs: ["NFR-003"] }
      ],
      challenges: [
        { title: "Six tiers on one screen", text: "Many-to-many links multiply quickly. The matrix must stay readable at hundreds of records per tier." },
        { title: "Signal versus noise", text: "Most of the matrix is fine most of the time. What matters is the gaps." },
        { title: "A tool that's also a deliverable", text: "The same matrix is used interactively by teams and handed over formally in the DHF." }
      ],
      solution: {
        intro: "I designed the matrix as chains rather than a grid, with a gap mode and hover tracing, and kept it strictly read-only.",
        steps: [
          { title: "One row per chain", text: "Each row follows a chain from need to validation. Many-to-many links stack as chips inside a cell instead of duplicating rows." },
          { title: "Gap mode", text: "One toggle filters to broken chains and says which gate each gap will block." },
          { title: "Hover to trace", text: "Hovering a row highlights its full chain and dims the rest, so a single path can be read across six tiers." },
          { title: "Print and snapshot layouts", text: "A print layout for review meetings, and a frozen snapshot that travels with each DHF version." }
        ]
      },
      decisions: [
        { title: "No editing in the matrix", why: "Links are made on the records themselves. <b>A read-only matrix can never drift</b> from the data it describes." },
        { title: "Typed prefixes as visual anchors", why: "Monospace ID chips with fixed prefixes <b>make tier membership readable</b> before anyone reads the text." },
        { title: "Always one click away", why: "The matrix sits in the navigation on every stage, so <b>checking a trace never interrupts the task</b>." }
      ],
      screens: [
        { file: "traceability-matrix.png", title: "Live traceability matrix", text: "Six tiers, one row per chain, generated from links.", points: ["Stacked chips for many-to-many links", "Status per chain", "Hover highlights a full chain"] },
        { file: "traceability-gaps.png", title: "Gap mode", text: "Only the chains that will block a gate.", points: ["Each gap names the gate it blocks", "Jump straight to the record that needs a link", "Count updates live as links are made"] },
        { file: "traceability-export.png", title: "Print and DHF snapshot", text: "The formal version of the same matrix.", points: ["Print layout for review meetings", "Snapshot stored with each DHF version", "Export for submission packages"] }
      ],
      impact: {
        usability: "Anyone can follow a requirement from need to validation in one view.",
        efficiency: "The pre-audit matrix rebuild disappears entirely.",
        compliance: "The matrix always reflects the records, and each DHF carries a frozen snapshot.",
        experience: "Gaps become a to-do list while there is still time to act."
      }
    },

    /* ------------------------------------------------------ 09 */
    {
      slug: "post-market-surveillance",
      title: "Post-Market Surveillance",
      short: "Monitoring the device after launch and feeding real-world findings back into design.",
      type: "Stage · ungated, always on",
      typeClass: "",
      clause: "ISO 13485 §8.2.1 · EU MDR Art. 83–86",
      refs: ["PMM-001", "PMM-002", "PMM-003", "PMM-004", "PMM-005", "CHG-001", "NTF-001"],
      lifecycle: {
        after: "Approved Design Transfer",
        closes: "No gate. The project shows Completed and the DHF is marked complete, while monitoring continues",
        feeds: "Design changes, driven by complaints, trends and periodic reviews"
      },
      overview: [
        "Commercialization and Post-Market Monitoring follows Transfer. It has no gate and blocks nothing, but it isn't optional.",
        "Its job is to close the loop: bring complaint, CAPA and post-market surveillance data back to the design team, and turn signals into design changes."
      ],
      problems: [
        { title: "Design teams blind after launch", text: "Post-market data lived in other modules. Designers rarely saw complaint or CAPA trends for the device they had built." },
        { title: "Signals without action", text: "Even when a trend crossed a threshold, nothing connected it to a design re-evaluation." },
        { title: "Periodic reviews on paper", text: "Risk and PMS reviews were compiled by hand, and their outcomes didn't link to any change." }
      ],
      requirements: [
        { text: "A required stage after Transfer, with no gate review and nothing blocked.", refs: ["PMM-001"] },
        { text: "PSUR and PMS report references, and data feeds scoped to the device or part number.", refs: ["PMM-001"] },
        { text: "Complaint and CAPA trends refreshed every three or six months, with manual refresh too.", refs: ["PMM-002"] },
        { text: "Trigger criteria that raise a visible design flag and offer to start a design change.", refs: ["PMM-003"] },
        { text: "A periodic risk and PMS review with pre-filled data and a signed outcome. \u201cUpdate required\u201d drafts a design change.", refs: ["PMM-005"] },
        { text: "Project marked Completed and the DHF marked complete when all stages finish.", refs: ["PMM-004"] },
        { text: "Change reasons include complaint, trend signal, PMCF finding and field or vigilance report.", refs: ["CHG-001"] }
      ],
      challenges: [
        { title: "A stage that never ends", text: "Every other stage closes. This one runs for the device's whole life and has to stay useful without becoming noise." },
        { title: "Data owned elsewhere", text: "Complaints, CAPAs and PMS reports come from other modules. The stage must show them clearly without duplicating them." },
        { title: "Urgency without alarm fatigue", text: "A real signal must stand out, and routine data must stay calm." }
      ],
      solution: {
        intro: "I designed monitoring as a calm overview that only raises its voice when a trigger is crossed, with a review record that turns findings into a draft change.",
        steps: [
          { title: "Monitoring overview", text: "Trend cards scoped to the part number, each showing its source module, last refresh and a manual refresh action." },
          { title: "Design flag banner", text: "A crossed trigger raises a persistent banner on the project, visible to the whole team, with a \u201cStart design change\u201d action and a notification." },
          { title: "Periodic review record", text: "Generated on the PMS plan's cadence and pre-filled with data since the last review. The outcome and signature remain human decisions." },
          { title: "From review to draft change", text: "Choosing \u201cUpdate required\u201d creates a draft design change already linked to the review and its evidence." }
        ]
      },
      decisions: [
        { title: "Flag the project, not just the person", why: "A notification can be missed. <b>A banner on the project keeps the signal visible</b> until someone acts on it." },
        { title: "No gate, but a cadence", why: "Instead of a gate, <b>the review rhythm from the PMS plan</b> gives the stage structure without blocking anything." },
        { title: "Pre-filled, not pre-decided", why: "The system gathers the data, but <b>the outcome stays a signed human judgment</b>, as regulators expect." }
      ],
      screens: [
        { file: "pms-overview.png", title: "Monitoring overview", text: "Complaint, CAPA and PMS data for this device, at a glance.", points: ["Scoped to device or part number", "Source module and last refresh on every card", "Three- or six-month cadence, plus manual refresh"] },
        { file: "pms-design-flag.png", title: "Design flag", text: "What the team sees when a trigger criterion is exceeded.", points: ["Persistent project banner", "\u201cStart design change\u201d pre-links the signal", "In-app and email notification"] },
        { file: "pms-periodic-review.png", title: "Periodic risk and PMS review", text: "A review record pre-filled with everything since the last review.", points: ["Complaints, vigilance, trends and PMCF findings", "Outcome: no change, or update required", "Part 11 signature, then an auto-drafted change"] }
      ],
      impact: {
        usability: "Designers see real-world performance of their device without leaving Design Control.",
        efficiency: "A finding becomes a linked draft change in one step, with its evidence attached.",
        compliance: "Feedback reaches design as ISO 13485 §8.2.1 requires, with signed, periodic review records.",
        experience: "The product stays calm by default and speaks up only when it matters."
      }
    }
  ]
};
