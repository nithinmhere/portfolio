/* ==========================================================
   The seven stage tabs on the overview (../../index.html): edit their text here.
   Each tab opens with a full-width capture of the demo ("lead"), then shows
   two of the drawn screens from screens.js ("screens", by file name).
   Every screen says what was required and what I designed for it.
   ========================================================== */
window.CASE_STAGES = [
  {
    id: "design-planning",
    tab: "Planning",
    title: "Design Planning",
    intro: "Planning sets the rules for the project: its scope, team, milestones and who approves each stage. It closes when Quality, Regulatory and R&D have signed the plan.",
    lead: {
      img: "stage-planning.webp",
      alt: "Stage approvers and invitees: one row per stage with its approvers, invitees and independent reviewer. Quality is locked onto every gate.",
      required: "Each gate needs its own set of approvers, chosen while the project is being planned. Quality has to be on every list.",
      designed: "I designed one screen with a row for every stage. The project manager picks approvers and invitees from the org chart. Quality is already filled in and locked, so it can't be left off."
    },
    screens: [
      {
        file: "planning-plan-overview",
        title: "The design and development plan",
        required: "The plan has to cover objectives, scope, target markets, milestones and responsibilities. It can't go for approval while a required part is missing.",
        designed: "I laid the plan out in sections, with a side rail that tracks what's complete. “Route for approval” stays off until everything is filled in, and the rail says what's missing."
      },
      {
        file: "planning-signoff",
        title: "Plan approval",
        required: "Quality, Regulatory and R&D approve the plan with an electronic signature.",
        designed: "I designed a sign-off panel that says what the signature means before anyone signs. The gate reviews in the later stages use the same panel."
      }
    ]
  },
  {
    id: "design-input",
    tab: "Design Input",
    title: "Design Input",
    intro: "Design inputs are the requirements the device has to meet. This is where the team writes them, reviews them and gets them approved.",
    lead: {
      img: "stage-input.webp",
      alt: "Design Inputs register for an infusion pump: requirements with category, statement, acceptance criteria, source, linked risks and status.",
      required: "Every requirement is its own record, with a category, a source, acceptance criteria and a status.",
      designed: "I designed a register with one row per requirement, so its criteria, source, linked risks and status can be read side by side. A requirement can't be saved without acceptance criteria."
    },
    screens: [
      {
        file: "inputs-coverage",
        title: "Category coverage",
        required: "Inputs fall into twelve categories. Regulatory, risk, usability and security have to be covered, or marked not applicable with a reason.",
        designed: "I put a coverage strip above the register. The four required categories show a warning until they have a record or a written reason."
      },
      {
        file: "inputs-review-flag",
        title: "Review flags",
        required: "Reviewers can flag an input as ambiguous or conflicting, and an open flag blocks approval.",
        designed: "I placed each flag on the row it's about, with its own comment thread. Open flags are listed as blockers when the stage goes for approval."
      }
    ]
  },
  {
    id: "design-output",
    tab: "Design Output",
    title: "Design Output",
    intro: "Design outputs are what the team produces from the inputs: specifications, drawings, parts lists, labels and software builds.",
    lead: {
      img: "stage-output.webp",
      alt: "Design Outputs register: specifications, drawings, software builds and labels, each with its identity, linked design inputs, mitigated hazards and status.",
      required: "Documents and software builds have to sit in one list. A build is identified by its version and hash, and is never stored as a file.",
      designed: "I designed one register where the fields follow the type of output. Documents are picked from Document Control, and builds ask for a version and hash."
    },
    screens: [
      {
        file: "outputs-linking",
        title: "Linking outputs to inputs",
        required: "Every input needs at least one output, or a recorded reason, before the gate can close.",
        designed: "I designed a panel that links the two from either side. A counter shows how many inputs are still unlinked."
      },
      {
        file: "outputs-locked",
        title: "After approval",
        required: "Approved records are locked, and can only change through change control.",
        designed: "I replaced the edit controls with a banner that says why the record is locked, and gave people a next step: “Raise design change”."
      }
    ]
  },
  {
    id: "design-verification",
    tab: "Verification",
    title: "Design Verification",
    intro: "Verification checks that the outputs meet the inputs: did we build it right? Verification and validation are one step in the process. I split them into two stages because they answer different questions.",
    lead: {
      img: "stage-verification.webp",
      alt: "Design Verification: a list of test protocols with method, linked inputs and outputs, number of runs, overall result and approval status.",
      required: "Each test protocol records its method, the inputs it tests and its outcome, and has to be approved.",
      designed: "I designed a list that shows what each protocol tests, how many times it has run, its overall result and whether it's approved."
    },
    screens: [
      {
        file: "verification-protocol",
        title: "Writing a protocol",
        required: "Acceptance criteria come from the linked input. Changing them needs a recorded reason.",
        designed: "I show the criteria locked, with the input they came from. Editing them opens a prompt for the reason and marks the field as overridden."
      },
      {
        file: "verification-runs",
        title: "Test runs",
        required: "Every run is kept, including the failed ones, and its evidence can't be deleted.",
        designed: "I designed a timeline with the result of each run. The latest run sets the status, and there is no delete control anywhere on it."
      }
    ]
  },
  {
    id: "design-validation",
    tab: "Validation",
    title: "Design Validation",
    intro: "Validation checks that the finished device does what its users need: did we build the right thing?",
    lead: {
      img: "stage-validation.webp",
      alt: "Design Validation: a list of validation protocols with method, linked user needs, product basis, overall result and approval status.",
      required: "Each protocol has to link to user needs, and run on representative product or initial production units.",
      designed: "I kept the same layout as verification, so the team doesn't have to learn a second one. Here each protocol links to user needs, and the product it was tested on is a required field."
    },
    screens: [
      {
        file: "validation-protocol",
        title: "A validation protocol",
        required: "Any result other than a pass needs a link to a corrective action (CAPA) or nonconformance.",
        designed: "I built the rule into the outcome control. It asks for the link and explains why as soon as someone picks a result that isn't a pass."
      },
      {
        file: "validation-coverage",
        title: "User-needs coverage",
        required: "Validation has to be complete before the design can be transferred.",
        designed: "I designed a view that lists every user need with its validation status, with the gaps at the top."
      }
    ]
  },
  {
    id: "design-transfer",
    tab: "Transfer",
    title: "Design Transfer",
    intro: "Transfer hands the approved design over to manufacturing. It starts once every earlier stage is approved.",
    lead: {
      img: "stage-transfer.webp",
      alt: "Manufacturing readiness checklist: each line has linked evidence, a status, a verifier, an owner and a due date. One line has been returned.",
      required: "Equipment, materials and procedures each need their own status and evidence before manufacturing takes over.",
      designed: "I designed a readiness checklist where every line has an owner, a verifier, a due date and linked evidence. Lines that were sent back stand out in the list."
    },
    screens: [
      {
        file: "transfer-overview",
        title: "Approval history",
        required: "The transfer shows the approval status and date of every earlier stage.",
        designed: "I put them in a read-only strip that fills in from the records, so nobody has to type them again."
      },
      {
        file: "transfer-freeze",
        title: "Freezing the package",
        required: "Approving the transfer freezes the approved outputs as the production package.",
        designed: "I added a preview that lists the exact outputs and versions, so people see what they're freezing before they sign."
      }
    ]
  },
  {
    id: "post-market-surveillance",
    tab: "PMS",
    title: "Post-Market Surveillance",
    intro: "PMS follows the device after launch and brings what happens in the field back to the design team. It has no gate and stays active.",
    lead: {
      img: "stage-pms.webp",
      alt: "Post-market monitoring: complaint and CAPA trends by month with their source and last refresh, above a table of trigger criteria and their current values.",
      required: "Complaint and CAPA trends for the device refresh every three or six months, or when someone asks for it.",
      designed: "I designed an overview with the trends at the top and the trigger criteria below, so the team can see how close each one is to needing attention."
    },
    screens: [
      {
        file: "pms-design-flag",
        title: "Design flags",
        required: "When a trend passes its trigger, the project gets a visible flag and the option to start a design change.",
        designed: "I designed a banner that stays on the project until someone acts on it, with the button to start the change inside it."
      },
      {
        file: "pms-periodic-review",
        title: "Periodic review",
        required: "Risk and post-market data are reviewed on a schedule, with a signed outcome.",
        designed: "I designed a review that comes pre-filled with everything since the last one. If the outcome is “Update required”, it drafts the design change."
      }
    ]
  }
];
