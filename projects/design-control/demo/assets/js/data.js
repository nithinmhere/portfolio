/* ==========================================================
   Design Control — prototype seed data
   Illustrative only. People, products, document numbers and
   records are fictional.
   seed — the starting state: an empty project. The project
          manager fills in the plan, milestones, responsibilities
          and approvers; every other record is created in the app.
   The app keeps your changes in the browser (localStorage). Open
   index.html?start=explore to start over.
   ========================================================== */
(() => {
  /* Bump when the shape of the state changes: saved state with an
     older version is discarded and the app starts from the seed. */
  const VERSION = 16;

  window.UI = {
    org: 'Medtech',
    title: 'Design Control',

    /* People: key → [name, organizational chart position, avatar colour].
       Project roles and the Design Owner badge are set per project in the plan. */
    people: {
      PN: ['Priya Nair', 'Project Manager', '#6b5cf6'],
      TB: ['Tom Becker', 'Senior Design Engineer', '#2f6bdc'],
      LO: ['Lena Ortiz', 'Quality', '#1f9d55'],
      SO: ['Sam Okafor', 'Regulatory Lead', '#b7741a'],
      MC: ['Mei Chen', 'R&D Lead', '#d2602a'],
      DW: ['Daniel Weiss', 'Risk Manager', '#c93c3c'],
      AC: ['Ana Costa', 'Independent reviewer', '#0e7490'],
      RK: ['Ravi Kumar', 'Author', '#3b3b42'],
      JM: ['Jonas Meyer', 'Project Owner', '#7c3aed']
    },

    project: { code: 'DP-2026-0014', name: 'VP-200 Volumetric infusion pump', short: 'VP-200 Infusion pump' },

    /* Platform rail: the main eQMS sidebar, collapsed to icons. Display only, nothing in it can be clicked.
       [label, icon]; labels are not shown. '|' pushes the items after it to the bottom. */
    platform: {
      on: 'Design Control',
      items: [
        ['Dashboard', 'grid'],
        ['Inbox', 'inbox'],
        ['CAPA', 'wrench'],
        ['Document Control', 'file'],
        ['Design Control', 'design'],
        ['Training', 'cap'],
        ['Org chart', 'org'],
        '|',
        ['Settings', 'gear']
      ]
    },

    /* Sidebar: [nav key, label, icon] or a group label */
    nav: [
      ['dashboard', 'Dashboard', 'grid'],
      ['planning', 'Design Planning', 'cal'],
      ['inputs', 'Design Inputs', 'inp'],
      ['outputs', 'Design Outputs', 'box'],
      ['verification', 'Design Verification', 'ver'],
      ['validation', 'Design Validation', 'val'],
      ['transfer', 'Design Transfer', 'truck'],
      ['pms', 'PMS', 'pulse'],
      'Common',
      ['trace', 'Traceability Matrix', 'trace'],
      ['dhf', 'Design History File', 'folder'],
      ['changes', 'Design Changes', 'chg'],
      ['risk', 'Risk log', 'risk'],
      ['audit', 'Audit log', 'clock']
    ],

    /* Screen tour (bottom bar prev / next). Each id also has screens/<id>.html,
       which opens the live app at that screen. */
    screens: [
      { id: 'dashboard', group: 'Project', title: 'Project dashboard' },
      { id: 'planning-plan-overview', group: 'Design Planning', title: 'Plan overview' },
      { id: 'planning-approvers', group: 'Design Planning', title: 'Per-stage approver builder' },
      { id: 'planning-signoff', group: 'Design Planning', title: 'Plan approval and signature' },
      { id: 'inputs-register', group: 'Design Inputs', title: 'Design inputs register' },
      { id: 'inputs-coverage', group: 'Design Inputs', title: 'Category coverage and N/A justification' },
      { id: 'inputs-review', group: 'Design Inputs', title: 'Gate review: reviewers mark each record and confirm' },
      { id: 'inputs-approval', group: 'Design Inputs', title: 'Gate approval and e-signatures' },
      { id: 'inputs-review-flag', group: 'Design Inputs', title: 'Review flag on a requirement' },
      { id: 'outputs-register', group: 'Design Outputs', title: 'Design outputs register' },
      { id: 'outputs-coverage', group: 'Design Outputs', title: 'Input and risk coverage' },
      { id: 'outputs-review', group: 'Design Outputs', title: 'Gate review: reviewers mark each output and confirm' },
      { id: 'outputs-approval', group: 'Design Outputs', title: 'Gate approval and e-signatures' },
      { id: 'outputs-linking', group: 'Design Outputs', title: 'Input–output link panel' },
      { id: 'outputs-locked', group: 'Design Outputs', title: 'Approved output and change entry point' },
      { id: 'verification-protocol', group: 'Design Verification', title: 'Verification protocol' },
      { id: 'verification-runs', group: 'Design Verification', title: 'Run timeline' },
      { id: 'verification-fail', group: 'Design Verification', title: 'Failed run and disposition' },
      { id: 'validation-tabs', group: 'Design Validation', title: 'V&V stage with sibling tabs' },
      { id: 'validation-protocol', group: 'Design Validation', title: 'Validation protocol' },
      { id: 'validation-coverage', group: 'Design Validation', title: 'User-needs coverage' },
      { id: 'risk-inline-capture', group: 'Risk Management', title: 'Inline hazard capture' },
      { id: 'risk-log', group: 'Risk Management', title: 'Project risk log' },
      { id: 'risk-signoff', group: 'Risk Management', title: 'Risk checkpoint in gate sign-off' },
      { id: 'transfer-overview', group: 'Design Transfer', title: 'Transfer records' },
      { id: 'transfer-readiness', group: 'Design Transfer', title: 'Manufacturing readiness checklist (MRC)' },
      { id: 'transfer-freeze', group: 'Design Transfer', title: 'Review and Part 11 approval' },
      { id: 'traceability-matrix', group: 'Traceability', title: 'Live traceability matrix' },
      { id: 'traceability-gaps', group: 'Traceability', title: 'Gap mode' },
      { id: 'traceability-export', group: 'Traceability', title: 'Print and DHF snapshot' },
      { id: 'pms-overview', group: 'Post-Market Surveillance', title: 'Monitoring overview' },
      { id: 'pms-design-flag', group: 'Post-Market Surveillance', title: 'Design flag' },
      { id: 'pms-periodic-review', group: 'Post-Market Surveillance', title: 'Periodic risk and PMS review' },
      { id: 'dhf', group: 'Common', title: 'Design History File' },
      { id: 'changes', group: 'Common', title: 'Design changes' },
      { id: 'audit', group: 'Common', title: 'Audit log' }
    ],

    /* ============ Starting state: an empty project ============ */
    seed: {
      version: VERSION,

      stages: {
        planning: { status: 'In Progress' },
        inputs: { status: 'Planned' },
        outputs: { status: 'Planned' },
        verification: { status: 'Planned' },
        validation: { status: 'Planned' },
        transfer: { status: 'Planned' },
        pms: { status: 'Planned' }
      },

      /* Quality is locked on every stage; the project manager adds the rest */
      cfg: {
        planning: { approvers: ['LO'], invitees: [], independent: null },
        inputs: { approvers: ['LO'], invitees: [], independent: null },
        outputs: { approvers: ['LO'], invitees: [], independent: null },
        verification: { approvers: ['LO'], invitees: [], independent: null },
        validation: { approvers: ['LO'], invitees: [], independent: null },
        transfer: { approvers: ['LO'], invitees: [], independent: null }
      },
      waivers: {},

      plan: {
        version: 1,
        status: 'In Progress',
        review: null,
        signs: [],
        /* Project roles, not org chart positions. The creator is the project manager. */
        roles: { pm: 'PN', risk: '', reg: '', quality: '' },
        /* Design Owner badge: who can add and edit records on this project */
        designOwners: [],
        objectives: '',
        scope: '',
        markets: '',
        timeline: '',
        /* Default milestones, one per design stage. The project manager sets owners and dates. */
        milestones: [
          { id: 'MS-1', title: 'Design inputs approved', owner: 'PN', date: '', status: 'Planned' },
          { id: 'MS-2', title: 'Design outputs approved', owner: 'PN', date: '', status: 'Planned' },
          { id: 'MS-3', title: 'Design verification complete', owner: 'PN', date: '', status: 'Planned' },
          { id: 'MS-4', title: 'Design validation complete', owner: 'PN', date: '', status: 'Planned' },
          { id: 'MS-5', title: 'Design transfer to production', owner: 'PN', date: '', status: 'Planned' }
        ],
        responsibilities: [],
        governing: [],
        custom: [],
        editedBy: 'PN', editedAt: null
      },

      /* Input categories are configuration, not records */
      categories: [
        { name: 'User-need derived', required: false, na: null },
        { name: 'Standards', required: false, na: null },
        { name: 'Customer needs', required: false, na: null },
        { name: 'Regulatory', required: true, na: null },
        { name: 'Risk-derived', required: true, na: null },
        { name: 'Usability', required: true, na: null },
        { name: 'Security', required: true, na: null },
        { name: 'Performance & safety', required: false, na: null },
        { name: 'Environmental', required: false, na: null },
        { name: 'Packaging & sterilization', required: false, na: null },
        { name: 'Biocompatibility', required: false, na: null },
        { name: 'Labeling', required: false, na: null }
      ],
      sources: ['Regulatory', 'Standards', 'Risk file', 'Customer'],

      inputs: [],
      flags: [],
      outputs: [],
      hazards: [],
      riskSync: null,
      needs: [],
      ver: [],
      val: [],
      gates: {},
      changes: [],

      /* Transfer records live in stages/transfer.js: { seq, records: [TR] } */
      transfer: { seq: 0, records: [] },

      /* Post-market: trigger criteria are configuration. No monitoring
         data, flags or periodic reviews until they are created in the app. */
      pms: {
        parts: '', cadence: 'Every 3 months',
        months: [],
        series: { occl: [], flow: [], capa: [], mdr: [] },
        triggers: [
          { key: 'occl', name: 'Occlusion-alarm complaints', unit: '/ 1,000 units / month', thr: 0.25 },
          { key: 'flow', name: 'Flow accuracy complaints', unit: '/ 1,000 units / month', thr: 0.10 },
          { key: 'capa', name: 'Design-related CAPAs opened', unit: 'per month', thr: 2 },
          { key: 'mdr', name: 'Vigilance or MDR reports', unit: 'serious incidents', thr: 0.5 }
        ],
        lastRefresh: null, flags: [], reviews: []
      },

      dhf: { complete: null, versions: [], snapshots: [] },

      audit: []
    }
  };
})();
