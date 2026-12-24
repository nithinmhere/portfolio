/* ==========================================================
   Design Control — prototype seed data
   Illustrative only. People, products, document numbers and
   records are fictional.
   seed   — the starting state: an empty project. The project
            manager fills in the plan, milestones, responsibilities
            and approvers; every other record is created in the app.
   sample — a project part-way through, used by "Demo data →
            Load the sample project" and the "Jump ahead" presets.
   The app keeps your changes in the browser (localStorage). Use
   "Demo data → Reset" in the bottom bar to start over.
   ========================================================== */
(() => {
  // Signature helpers for the seed
  const T = (d, h = '10:00') => `${d}T${h}:00Z`;
  const approved = (d, req = ['LO', 'TB']) => ({ status: 'Approved', review: { required: req, by: 'TB', at: T(d, '09:00') }, signs: req.map((w, i) => ({ who: w, meaning: 'Approval', at: T(d, `1${i}:00`) })), approvedAt: T(d, '12:00') });
  const reviewing = (d, req = ['LO', 'TB'], signed = []) => ({ status: 'Under Review', review: { required: req, by: 'TB', at: T(d, '09:00') }, signs: signed.map(w => ({ who: w, meaning: 'Approval', at: T(d, '11:00') })) });
  const draft = (status = 'In Progress') => ({ status, review: null, signs: [] });

  /* Bump when the shape of the state changes: saved state with an
     older version is discarded and the app starts from the seed. */
  const VERSION = 15;

  window.UI = {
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

      /* The post-market feed simulates the complaint and CAPA systems.
         It only shows once the project reaches that stage. */
      pms: {
        parts: '', cadence: 'Every 3 months',
        months: ['Nov', 'Dec', 'Jan', 'Feb', 'Mar', 'Apr'],
        series: { occl: [0.06, 0.08, 0.10, 0.12, 0.15, 0.18], flow: [0.01, 0.02, 0.02, 0.03, 0.02, 0.03], capa: [0, 1, 0, 1, 1, 1], mdr: [0, 0, 0, 0, 0, 0] },
        next: { occl: [0.24, 0.31, 0.42, 0.47], flow: [0.03, 0.02, 0.04, 0.03], capa: [1, 2, 1, 2], mdr: [0, 1, 0, 0] },
        triggers: [
          { key: 'occl', name: 'Occlusion-alarm complaints', unit: '/ 1,000 units / month', thr: 0.25 },
          { key: 'flow', name: 'Flow accuracy complaints', unit: '/ 1,000 units / month', thr: 0.10 },
          { key: 'capa', name: 'Design-related CAPAs opened', unit: 'per month', thr: 2 },
          { key: 'mdr', name: 'Vigilance or MDR reports', unit: 'serious incidents', thr: 0.5 }
        ],
        lastRefresh: null, flags: [],
        reviews: [
          { id: 'PMR-2027-01', due: '2027-05-15', status: 'Planned', outcome: null, signs: [], note: '' }
        ]
      },

      dhf: { complete: null, versions: [], snapshots: [] },

      audit: []
    },

    /* ======== Sample project: part-way through, for demos ======== */
    sample: {
      version: VERSION,

      stages: {
        planning: { status: 'Under Review' },
        inputs: { status: 'In Progress' },
        outputs: { status: 'In Progress' },
        verification: { status: 'In Progress' },
        validation: { status: 'In Progress' },
        transfer: { status: 'In Progress' },
        pms: { status: 'Planned' }
      },

      /* Who approves, who is invited, who reviews independently, per stage */
      cfg: {
        planning: { approvers: ['LO', 'SO', 'MC'], invitees: [], independent: null },
        inputs: { approvers: ['LO', 'TB'], invitees: ['SO'], independent: 'AC' },
        outputs: { approvers: ['LO', 'TB'], invitees: ['DW'], independent: 'AC' },
        verification: { approvers: ['LO', 'TB'], invitees: ['DW', 'Test house · external'], independent: 'AC' },
        validation: { approvers: ['LO', 'TB', 'SO'], invitees: ['Clinical advisor · external'], independent: 'AC' },
        transfer: { approvers: ['LO', 'TB', 'JM'], invitees: ['Manufacturing engineering'], independent: 'AC' }
      },
      waivers: {},

      plan: {
        version: 2,
        status: 'Under Review',
        review: { required: ['LO', 'SO', 'MC'], by: 'PN', at: T('2026-12-16', '09:10') },
        signs: [
          { who: 'LO', meaning: 'Approval', at: T('2026-12-17', '14:02') },
          { who: 'SO', meaning: 'Approval', at: T('2026-12-18', '10:31') }
        ],
        roles: { pm: 'PN', risk: 'DW', reg: 'SO', quality: 'LO' },
        designOwners: ['TB', 'MC', 'RK'],
        objectives: 'Bring a volumetric infusion pump with authenticated wireless pairing to US and EU markets, replacing the VP-100 platform.',
        scope: 'Pump hardware, firmware, pairing service, labeling and IFU. Excludes the hospital drug library server.',
        markets: 'United States · 510(k); European Union · MDR Class IIb; United Kingdom · UKCA',
        timeline: 'Feb 2026 → Transfer target 30 Nov 2026',
        milestones: [
          { id: 'MS-1', title: 'Design inputs frozen', owner: 'TB', date: '2026-05-28', status: 'Completed' },
          { id: 'MS-2', title: 'Firmware feature complete', owner: 'MC', date: '2026-07-31', status: 'Completed' },
          { id: 'MS-3', title: 'V&V evidence complete', owner: 'TB', date: '2027-01-29', status: 'In Progress' },
          { id: 'MS-4', title: 'Summative usability report', owner: 'MC', date: '2027-01-15', status: 'Delayed' },
          { id: 'MS-5', title: 'Production release', owner: 'JM', date: '2027-03-31', status: 'Planned' }
        ],
        responsibilities: [
          { who: 'PN', resp: 'Owns the plan, approver lists and schedule', pos: 'Org chart · PMO-02' },
          { who: 'TB', resp: 'Technical content of all design records', pos: 'Org chart · ENG-11' },
          { who: 'LO', resp: 'Attends and approves every gate', pos: 'Org chart · QA-03' },
          { who: 'DW', resp: 'Risk linkage content and risk file currency', pos: 'Org chart · QA-07' }
        ],
        governing: [
          { title: 'Risk management plan', ref: 'DOC-0301 · rev C · Released · Document Control' },
          { title: 'Post-market surveillance plan', ref: 'DOC-0302 · rev A · Released · Document Control' }
        ],
        custom: [
          { title: 'Clinical evidence strategy', body: 'Equivalence to VP-100 for flow performance. New clinical data limited to the summative usability study for the redesigned rate screen.' }
        ],
        editedBy: 'PN', editedAt: T('2026-12-16', '08:40')
      },

      categories: [
        { name: 'User-need derived', required: false, na: null },
        { name: 'Standards', required: false, na: null },
        { name: 'Customer needs', required: false, na: { just: 'Single-customer requirements are captured as user needs. No separate customer specification exists for this product.', by: 'RK', at: T('2026-04-02') } },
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

      inputs: [
        { id: 'REQ-004', cat: 'Performance & safety', stmt: 'Deliver programmed flow rate', crit: '±5% over 72 h at 1–999 mL/h', src: 'UN-001', risks: ['HAZ-002'], ...approved('2026-05-20') },
        { id: 'REQ-005', cat: 'Risk-derived', stmt: 'Detect downstream occlusion', crit: 'Alarm within 30 s at 15 psi', src: 'Risk file', risks: ['HAZ-003'], ...approved('2026-05-21') },
        { id: 'REQ-009', cat: 'Usability', stmt: 'Rate readable at bedside', crit: 'Legible at 1 m, 100–1000 lux', src: 'UN-002', risks: [], ...reviewing('2026-12-15', ['LO', 'TB'], ['TB']) },
        { id: 'REQ-011', cat: 'Performance & safety', stmt: 'Run on battery during transport', crit: '≥ 6 h at 25 mL/h from full charge', src: 'UN-006', risks: ['HAZ-011'], ...approved('2026-05-22') },
        { id: 'REQ-014', cat: 'Environmental', stmt: 'Withstand hospital disinfectants', crit: 'No cracking after 500 wipe cycles', src: 'UN-003', risks: ['HAZ-007'], ...draft('Delayed') },
        { id: 'REQ-018', cat: 'Security', stmt: 'Authenticated pairing only', crit: 'Rejects unsigned pairing requests', src: 'Regulatory', risks: ['HAZ-009'], ...draft() },
        { id: 'REQ-019', cat: 'Biocompatibility', stmt: 'Fluid path is biocompatible', crit: 'Passes ISO 10993-5, -10 and -23', src: 'Standards', risks: [], ...approved('2026-05-22') },
        { id: 'REQ-021', cat: 'Labeling', stmt: 'Units shown with every value', crit: '100% of dose screens show units', src: 'Standards', risks: [], ...draft('Planned') },
        { id: 'REQ-022', cat: 'User-need derived', stmt: 'Alarm audible across a ward bay', crit: '≥ 65 dB(A) at 1 m', src: 'UN-004', risks: ['HAZ-003'], ...approved('2026-05-23') },
        { id: 'REQ-025', cat: 'Usability', stmt: 'Decimal point unambiguous on rate entry', crit: 'No decimal misreads in the summative usability study', src: 'UN-002', risks: [], ...draft(),
          comments: [{ who: 'LO', at: T('2026-12-16', '14:10'), text: 'Define the study size and the pass threshold, so verification has something measurable to test against.', kind: 'Returned' }],
          returned: { by: 'LO', at: T('2026-12-16', '14:10'), text: 'Define the study size and the pass threshold, so verification has something measurable to test against.' } },
        { id: 'REQ-027', cat: 'Performance & safety', stmt: 'Stop infusion when the door opens', crit: 'Flow stops within 1 s of the door opening', src: 'UN-004', risks: [], ...draft() },
      ],

      flags: [
        {
          id: 'FLG-001', target: 'REQ-014', type: 'Conflicting', status: 'Open', by: 'AC', at: T('2026-12-17', '10:20'),
          text: '500 cycles conflicts with the IFU cleaning instruction: daily cleaning over a 5-year service life is about 1,825 cycles. One of the two needs to change.',
          thread: [
            { who: 'TB', at: T('2026-12-18', '16:05'), text: 'Agreed. Proposing 2,000 cycles, which covers 5 years of daily cleaning with margin. VER-008 will need its sample re-run.' },
            { who: 'DW', at: T('2026-12-19', '08:12'), text: 'HAZ-007 stays linked. I\'ll note the new criteria in the risk log.' }
          ]
        }
      ],

      outputs: [
        { id: 'OUT-003', type: 'Drawing', title: 'Pump housing assembly', identity: 'DOC-0412 · rev D · PDF', inputs: ['REQ-014'], crit: 'Dimensions and material per drawing; wall thickness ≥ 2.2 mm at the battery door boss.', essential: 'Housing seals the electronics from fluid ingress.', rev: 4, ...approved('2026-09-16') },
        { id: 'OUT-005', type: 'Specification', title: 'Flow control algorithm spec', identity: 'DOC-0388 · rev B', inputs: ['REQ-004'], crit: 'Closed-loop control holds ±5% across 1–999 mL/h.', essential: 'Defines dose accuracy.', rev: 2, ...approved('2026-08-12') },
        { id: 'OUT-007', type: 'Software build', title: 'Pump firmware', identity: 'v2.4.1 · tag fw-2.4.1 · 9f3c2a1', inputs: ['REQ-004', 'REQ-005', 'REQ-022'], crit: 'Unit and integration suites pass at 100%. Flow control loop holds ±5% across 1–999 mL/h (VER-002).', essential: 'Occlusion detection, flow control loop and alarm manager. Changes trigger full regression.', rev: 3, history: [{ v: 'v2.2.0', at: T('2026-06-11'), note: 'Approved' }, { v: 'v2.3.0', at: T('2026-07-02'), note: 'Approved · iteration review' }], ...approved('2026-08-14') },
        { id: 'OUT-009', type: 'BOM', title: 'Main board bill of materials', identity: 'DOC-0455 · rev A', inputs: ['REQ-011'], crit: 'All parts from qualified suppliers.', essential: 'Battery and charger circuit.', rev: 1, ...approved('2026-08-12') },
        { id: 'OUT-011', type: 'Label', title: 'Front panel label and IFU units', identity: 'DOC-0470 · rev A', inputs: ['REQ-009', 'REQ-025'], crit: 'Units on every dose value; UDI carrier legible at 20 cm.', essential: 'Prevents unit and decimal misreads.', rev: 1, ...reviewing('2026-12-14', ['LO', 'TB'], ['TB']) },
        { id: 'OUT-012', type: 'Test protocol', title: 'Occlusion test method', identity: 'DOC-0478 · rev A', inputs: ['REQ-005'], crit: 'Method repeatable to ±2 s.', essential: '', essentialNA: 'Test method. Defines no characteristic of the device itself.', rev: 1, ...approved('2026-08-12') },
        { id: 'OUT-014', type: 'Software build', title: 'Pairing service', identity: 'v1.2.0 · tag svc-1.2.0 · 41be09d', inputs: ['REQ-018'], crit: 'Rejects unsigned and replayed pairing requests.', essential: 'Prevents remote therapy changes.', rev: 1, ...draft() },
        { id: 'OUT-015', type: 'Specification', title: 'Fluid path materials spec', identity: 'DOC-0481 · rev A', inputs: ['REQ-019'], crit: 'Materials listed with ISO 10993 evidence.', essential: 'Fluid-contact materials limited to the listed grades.', rev: 1, ...approved('2026-08-13') }
      ],

      hazards: [
        { id: 'HAZ-002', hazard: 'Flow rate drift', situation: 'Patient receives more drug than prescribed', origin: 'REQ-004', mitigations: ['OUT-005', 'OUT-007'], by: 'DW', at: T('2026-04-20') },
        { id: 'HAZ-003', hazard: 'Undetected downstream occlusion', situation: 'Therapy stops without an alarm', origin: 'REQ-005', mitigations: ['OUT-007', 'OUT-012'], by: 'DW', at: T('2026-04-20') },
        { id: 'HAZ-007', hazard: 'Housing cracks under disinfectants', situation: 'Fluid ingress reaches live electronics', origin: 'REQ-014', mitigations: ['OUT-003'], by: 'DW', at: T('2026-04-22') },
        { id: 'HAZ-009', hazard: 'Unauthorized device pairing', situation: 'Therapy settings changed remotely', origin: 'REQ-018', mitigations: ['OUT-014'], by: 'DW', at: T('2026-04-25') },
        { id: 'HAZ-011', hazard: 'Battery depletes in transport', situation: 'Infusion stops mid-transfer', origin: 'REQ-011', mitigations: ['OUT-009'], by: 'DW', at: T('2026-04-25') },
        { id: 'HAZ-013', hazard: 'Units misread on display', situation: 'Dose programmed in the wrong unit', origin: 'OUT-011', mitigations: [], by: 'DW', at: T('2026-12-14') },
        { id: 'HAZ-015', hazard: 'Watchdog reset during delivery', situation: 'Infusion pauses after a firmware fault', origin: 'OUT-007', mitigations: ['OUT-007'], by: 'DW', at: T('2026-07-30') },
        { id: 'HAZ-016', hazard: 'Replay of a captured pairing token', situation: 'Attacker re-pairs and changes the rate', origin: 'REQ-018', mitigations: [], by: 'DW', at: T('2026-12-18') }
      ],
      riskSync: T('2026-12-19', '09:00'),

      needs: [
        { id: 'UN-001', stmt: 'Deliver the prescribed therapy accurately', inputs: ['REQ-004'] },
        { id: 'UN-002', stmt: 'Read pump state at the bedside', inputs: ['REQ-009', 'REQ-025'] },
        { id: 'UN-003', stmt: 'Survive routine hospital cleaning', inputs: ['REQ-014'] },
        { id: 'UN-004', stmt: 'Notice a delivery interruption quickly', inputs: ['REQ-005', 'REQ-022', 'REQ-027'] },
        { id: 'UN-005', stmt: 'Prevent unauthorized therapy changes', inputs: ['REQ-018'] },
        { id: 'UN-006', stmt: 'Keep running during patient transport', inputs: ['REQ-011'] }
      ],

      ver: [
        { id: 'VER-002', title: 'Flow accuracy across rate range', method: 'Test', env: 'Lab A · 23 ± 2 °C', desc: 'Run 12 pumps at 1, 25, 250 and 999 mL/h for 72 h, gravimetric measurement.', inputs: ['REQ-004'], outputs: ['OUT-005', 'OUT-007'], hazards: ['HAZ-002'], sampling: true, sample: '12 pumps', conf: '95% / 80%', rationale: 'Variable data, tolerance interval method.', ...approved('2026-08-20'),
          runs: [{ n: 1, at: T('2026-09-14'), by: 'RK', outcome: 'Pass', product: 'Firmware 2.4.1', observed: 'All 12 pumps within ±3.1% over 72 h.', report: 'DOC-0495', data: 'flow-run1.csv' }] },
        { id: 'VER-004', title: 'Downstream occlusion alarm time', method: 'Test', env: 'Lab A', desc: 'Clamp the downstream line at 1, 25 and 999 mL/h and time the alarm.', inputs: ['REQ-005'], outputs: ['OUT-007', 'OUT-012'], hazards: ['HAZ-003'], sampling: true, sample: '10 pumps', conf: '95% / 75%', rationale: 'Attribute test, zero failures.', ...approved('2026-08-20'),
          runs: [{ n: 1, at: T('2026-09-18'), by: 'RK', outcome: 'Pass', product: 'Firmware 2.4.1', observed: 'Worst-case alarm at 21 s.', report: 'DOC-0497', data: 'occl-run1.csv' }] },
        { id: 'VER-006', title: 'UDI presence and readability', method: 'Inspection', env: 'Labeling bench', desc: 'Scan UDI on device and label with two scanner models.', inputs: [], outputs: ['OUT-011'], hazards: [], sampling: false, sample: '', conf: '', rationale: '', ...approved('2026-09-01'),
          runs: [{ n: 1, at: T('2026-09-22'), by: 'RK', outcome: 'Pass', product: 'Label rev A', observed: '30 of 30 scans read on both scanners.', report: 'DOC-0499', data: 'udi-scan.csv' }] },
        { id: 'VER-008', title: 'Disinfectant wipe resistance', method: 'Test', env: 'Lab B · 23 ± 2 °C · 50% RH', desc: 'Wipe housings with the three listed hospital disinfectants in rotation and inspect for cracking after each 50-cycle block.', inputs: ['REQ-014'], outputs: ['OUT-003'], hazards: ['HAZ-007'], sampling: true, sample: '14 housings', conf: '95% / 80%', rationale: 'Attribute test with zero failures allowed. n = 14 demonstrates 80% reliability at 95% confidence (0.80¹⁴ ≤ 0.05).', ...approved('2026-08-25'),
          runs: [
            { n: 1, at: T('2026-09-02'), by: 'RK', outcome: 'Fail', product: 'Housing rev C (PC)', observed: '2 of 14 housings cracked between 380 and 420 cycles near the battery door boss.', report: 'DOC-0491', data: 'wipe-run1.csv', disposition: { type: 'Design change reference', ref: 'DCH-003 · NC-0117', by: 'LO', at: T('2026-09-05') } },
            { n: 2, at: T('2026-10-06'), by: 'RK', outcome: 'Pass', product: 'Housing rev D (PC/PBT)', observed: '14 of 14 housings passed 500 cycles with no cracking.', report: 'DOC-0502', data: 'wipe-run2.csv' }
          ] },
        { id: 'VER-010', title: 'Battery runtime in transport mode', method: 'Test', env: 'Lab A', desc: 'Full charge, 25 mL/h, measure runtime to low-battery alarm.', inputs: ['REQ-011'], outputs: ['OUT-009'], hazards: ['HAZ-011'], sampling: true, sample: '6 pumps', conf: '90% / 70%', rationale: 'Variable data.', ...approved('2026-08-22'),
          runs: [{ n: 1, at: T('2026-09-25'), by: 'TB', outcome: 'Pass', product: 'Main board rev A', observed: 'Minimum runtime 7 h 10 min.', report: 'DOC-0503', data: 'batt-run1.csv' }] },
        { id: 'VER-012', title: 'Firmware flow control regression', method: 'Test', env: 'CI hardware-in-the-loop rig', desc: 'Automated regression of flow control and alarm manager.', inputs: ['REQ-004', 'REQ-022'], outputs: ['OUT-007'], hazards: [], sampling: false, sample: '', conf: '', rationale: '', ...approved('2026-08-22'),
          runs: [{ n: 1, at: T('2026-12-19', '08:00'), by: 'MC', outcome: 'Pass', product: 'Firmware 2.4.1', observed: '1,204 of 1,204 cases pass.', report: 'DOC-0505', data: 'hil-1182.xml' }] },
        { id: 'VER-014', title: 'Pairing request rejection', method: 'Test', env: 'RF shielded room', desc: 'Send signed, unsigned and replayed pairing requests before and after idle timeouts.', inputs: ['REQ-018'], outputs: ['OUT-014'], hazards: ['HAZ-009'], sampling: true, sample: '20 requests', conf: '—', rationale: 'Security test, every unsigned request must be rejected.', ...approved('2026-09-10'),
          runs: [
            { n: 1, at: T('2026-09-20'), by: 'RK', outcome: 'Pass', product: 'Pairing service 1.1.0', observed: '20 of 20 unsigned requests rejected.', report: 'DOC-0498', data: 'pairing-run1.pcap' },
            { n: 2, at: T('2026-12-19', '06:30'), by: 'RK', outcome: 'Fail', product: 'Pairing service 1.2.0', observed: '3 of 20 unsigned pairing requests were accepted after a 30-minute idle timeout.', report: 'DOC-0510', data: 'pairing-run2.pcap' }
          ] },
        { id: 'VER-016', title: 'Units on dose screens', method: 'Inspection', env: 'Usability lab', desc: 'Walk every dose-entry and dose-display screen and confirm units are shown.', inputs: ['REQ-009', 'REQ-021', 'REQ-025'], outputs: ['OUT-011'], hazards: ['HAZ-013'], sampling: false, sample: '', conf: '', rationale: '', ...draft(), runs: [] },
        { id: 'VER-018', title: 'Fluid path biocompatibility', method: 'Analysis', env: 'External lab report review', desc: 'Review ISO 10993 reports for each fluid path material.', inputs: ['REQ-019'], outputs: ['OUT-015'], hazards: [], sampling: false, sample: '', conf: '', rationale: '', ...approved('2026-08-28'),
          runs: [{ n: 1, at: T('2026-10-01'), by: 'TB', outcome: 'Pass', product: 'Materials spec rev A', observed: 'All reports pass -5, -10 and -23.', report: 'DOC-0507', data: 'bio-summary.pdf' }] }
      ],

      val: [
        { id: 'VAL-001', title: 'Simulated-use flow delivery', method: 'Simulation', needs: ['UN-001'], basis: 'Initial production units', participants: '6 nurses', setting: 'Simulated ICU', evidence: 'DOC-0520', ...approved('2026-09-01', ['LO', 'TB', 'SO']),
          runs: [{ n: 1, at: T('2026-10-20'), by: 'MC', outcome: 'Pass', observed: 'All programmed therapies delivered within tolerance.' }] },
        { id: 'VAL-002', title: 'Summative usability study', method: 'Usability', needs: ['UN-002', 'UN-004'], basis: 'Representative product', participants: '15 ICU and ward nurses', setting: 'Simulated ward, 3 sessions', evidence: 'DOC-0521', ...approved('2026-09-05', ['LO', 'TB', 'SO']),
          runs: [{ n: 1, at: T('2026-11-02'), by: 'MC', outcome: 'Conditional', observed: '2 of 15 nurses misread the decimal rate.', capa: 'CAPA-0042' }] },
        { id: 'VAL-003', title: 'Cleaning and disinfection in use', method: 'Simulation', needs: ['UN-003'], basis: 'Representative product', participants: '4 cleaning staff', setting: 'Hospital reprocessing room', evidence: 'DOC-0522', ...approved('2026-09-05', ['LO', 'TB', 'SO']),
          runs: [{ n: 1, at: T('2026-10-28'), by: 'TB', outcome: 'Pass', observed: 'No damage after the simulated service life.' }] },
        { id: 'VAL-004', title: 'Transport battery runtime', method: 'Simulation', needs: ['UN-006'], basis: 'Initial production units', participants: '3 transport nurses', setting: 'Inter-ward transport route', evidence: 'DOC-0523', ...approved('2026-09-05', ['LO', 'TB', 'SO']),
          runs: [{ n: 1, at: T('2026-10-30'), by: 'TB', outcome: 'Pass', observed: 'All transports completed on battery.' }] },
        { id: 'VAL-005', title: 'Remote access abuse cases', method: 'Simulation', needs: ['UN-005'], basis: 'Representative product', participants: 'Red team, 2 testers', setting: 'Hospital network replica', evidence: '', ...draft(), runs: [] }
      ],

      gates: {},

      changes: [
        { id: 'DCH-003', title: 'Housing material PC → PC/PBT', reason: 'Risk finding', desc: 'Housing cracked in VER-008 run 1. Change the resin to PC/PBT and raise the boss wall thickness.', records: ['OUT-003', 'VER-008'], capa: 'NC-0117', cls: 'Major', reopens: ['outputs', 'verification'],
          impact: { rever: 'Yes · VER-008', reval: 'No · cleaning validation unaffected', hazards: ['HAZ-007'] },
          reg: { US: 'No new 510(k) · letter to file', EU: 'Not a significant change', UK: 'No regulator notification', by: 'SO', at: T('2026-09-08') },
          status: 'Completed', by: 'LO', at: T('2026-09-05'), review: { required: ['LO', 'SO'], by: 'TB', at: T('2026-09-08') },
          signs: [{ who: 'LO', meaning: 'Approval', at: T('2026-09-09') }, { who: 'SO', meaning: 'Approval', at: T('2026-09-09') }], implementedAt: T('2026-09-10') },
        { id: 'DCH-005', title: 'Pairing token expiry', reason: 'CAPA', desc: 'Expire pairing tokens after 10 minutes idle and reject replayed tokens.', records: ['REQ-018', 'OUT-014', 'VER-014'], capa: 'CAPA-0047', cls: 'Minor', reopens: [],
          impact: { rever: 'Yes · VER-014', reval: 'No · recorded justification', hazards: ['HAZ-009'] },
          reg: { US: 'No new 510(k) · documented letter to file', EU: 'Not a significant change · no notified body notification', UK: 'No regulator notification', by: 'SO', at: T('2026-12-18') },
          status: 'Under Review', by: 'TB', at: T('2026-12-12'), review: { required: ['LO'], by: 'TB', at: T('2026-12-18', '15:00') }, signs: [] }
      ],

      /* Filled at load by stages/transfer.js: TR-001 part-way through its readiness checklist */
      transfer: { seq: 0, records: [] },

      pms: {
        parts: 'VP-200-US, VP-200-EU', cadence: 'Every 3 months',
        months: ['Nov', 'Dec', 'Jan', 'Feb', 'Mar', 'Apr'],
        series: { occl: [0.06, 0.08, 0.10, 0.12, 0.15, 0.18], flow: [0.01, 0.02, 0.02, 0.03, 0.02, 0.03], capa: [0, 1, 0, 1, 1, 1], mdr: [0, 0, 0, 0, 0, 0] },
        next: { occl: [0.24, 0.31, 0.42, 0.47], flow: [0.03, 0.02, 0.04, 0.03], capa: [1, 2, 1, 2], mdr: [0, 1, 0, 0] },
        triggers: [
          { key: 'occl', name: 'Occlusion-alarm complaints', unit: '/ 1,000 units / month', thr: 0.25 },
          { key: 'flow', name: 'Flow accuracy complaints', unit: '/ 1,000 units / month', thr: 0.10 },
          { key: 'capa', name: 'Design-related CAPAs opened', unit: 'per month', thr: 2 },
          { key: 'mdr', name: 'Vigilance or MDR reports', unit: 'serious incidents', thr: 0.5 }
        ],
        lastRefresh: null, flags: [],
        reviews: [
          { id: 'PMR-2027-01', due: '2027-05-15', status: 'Planned', outcome: null, signs: [], note: '' }
        ]
      },

      dhf: {
        complete: null,
        versions: [
          { v: 'v1', at: T('2026-06-02'), by: 'PN', summary: 'Initial compile · plan and design inputs baseline', status: 'Superseded', counts: { inputs: 11, outputs: 0, ver: 0, val: 0, hazards: 5, signatures: 26 } },
          { v: 'v2', at: T('2026-09-18'), by: 'PN', summary: 'DCH-003 housing material change · Outputs and Verification reopened', status: 'Issued', counts: { inputs: 12, outputs: 7, ver: 8, val: 4, hazards: 6, signatures: 51 } }
        ],
        snapshots: []
      },

      audit: [
        { at: T('2026-12-19', '08:12'), who: 'DW', action: 'replied on flag', target: 'REQ-014' },
        { at: T('2026-12-19', '08:00'), who: 'MC', action: 'recorded a passing run on', target: 'VER-012' },
        { at: T('2026-12-19', '06:30'), who: 'RK', action: 'recorded a failed run on', target: 'VER-014' },
        { at: T('2026-12-18', '15:00'), who: 'TB', action: 'submitted for approval', target: 'DCH-005' },
        { at: T('2026-12-18', '10:31'), who: 'SO', action: 'signed (Approval)', target: 'Plan v2' },
        { at: T('2026-12-18', '09:40'), who: 'DW', action: 'added risk entry', target: 'HAZ-016' },
        { at: T('2026-12-17', '14:02'), who: 'LO', action: 'signed (Approval)', target: 'Plan v2' },
        { at: T('2026-12-17', '10:20'), who: 'AC', action: 'raised a Conflicting flag on', target: 'REQ-014' },
        { at: T('2026-12-16', '09:10'), who: 'PN', action: 'routed for approval', target: 'Plan v2' }
      ]
    }
  };

  /* Overall results already decided in the sample project. VER-014 (latest run failed,
     no disposition yet) and the protocols not yet run are left for the demo. */
  const DECIDED = {
    'VER-002': 'Pass', 'VER-004': 'Pass', 'VER-006': 'Pass', 'VER-008': 'Pass', 'VER-010': 'Pass', 'VER-012': 'Pass', 'VER-018': 'Pass',
    'VAL-001': 'Pass', 'VAL-002': 'Conditional', 'VAL-003': 'Pass', 'VAL-004': 'Pass'
  };
  const NOTES = { 'VER-008': 'Run 1 failed and was dispositioned. Run 2 met all acceptance criteria.' };
  [...window.UI.sample.ver, ...window.UI.sample.val].forEach(p => {
    const o = DECIDED[p.id];
    const l = p.runs[p.runs.length - 1];
    if (!o || !l) return;
    const note = NOTES[p.id] || (o === 'Pass' ? (p.id.startsWith('VER') ? 'All acceptance criteria met.' : 'All user needs in scope met.') : `Met with findings · ${l.capa}`);
    p.result = { outcome: o, note, by: l.by, at: l.at, n: p.runs.length };
  });
})();
