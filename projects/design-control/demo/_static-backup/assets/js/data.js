/* ==========================================================
   Design Control — UI prototype data
   Illustrative only. People, products, document numbers and
   records are fictional. Edit records here; screens read them.
   ========================================================== */
window.UI = {
  title: 'Design Control',

  /* ---------------- People: [name, role, avatar colour] ---------------- */
  people: {
    PN: ['Priya Nair', 'Project Manager', '#6b5cf6'],
    TB: ['Tom Becker', 'Design Owner', '#2f6bdc'],
    LO: ['Lena Ortiz', 'Quality', '#1f9d55'],
    SO: ['Sam Okafor', 'Regulatory Lead', '#b7741a'],
    MC: ['Mei Chen', 'R&D Lead', '#d2602a'],
    DW: ['Daniel Weiss', 'Risk Manager', '#c93c3c'],
    AC: ['Ana Costa', 'Independent reviewer', '#0e7490'],
    RK: ['Ravi Kumar', 'Author', '#3b3b42'],
    JM: ['Jonas Meyer', 'Project Owner', '#7c3aed']
  },

  /* ---------------- Project and records ---------------- */
  project: { code: 'DP-2026-0014', name: 'VP-200 Volumetric infusion pump' },

  // [id, category, statement, acceptance criteria, source, risks, status]
  inputs: [
    ['REQ-002', 'Regulatory', 'Carry UDI on device and label', 'UDI-DI and PI machine-readable on both', 'Regulatory', [], 'Approved'],
    ['REQ-004', 'Performance & safety', 'Deliver programmed flow rate', '±5% over 72 h at 1–999 mL/h', 'UN-001', ['HAZ-002'], 'Approved'],
    ['REQ-005', 'Risk-derived', 'Detect downstream occlusion', 'Alarm within 30 s at 15 psi', 'Risk file', ['HAZ-003'], 'Approved'],
    ['REQ-009', 'Usability', 'Rate readable at bedside', 'Legible at 1 m, 100–1000 lux', 'UN-002', [], 'Under Review'],
    ['REQ-011', 'Performance & safety', 'Run on battery during transport', '≥ 6 h at 25 mL/h from full charge', 'UN-006', ['HAZ-011'], 'Approved'],
    ['REQ-014', 'Environmental', 'Withstand hospital disinfectants', 'No cracking after 500 wipe cycles', 'UN-003', ['HAZ-007'], 'Delayed'],
    ['REQ-018', 'Security', 'Authenticated pairing only', 'Rejects unsigned pairing requests', 'Regulatory', ['HAZ-009'], 'In Progress'],
    ['REQ-019', 'Biocompatibility', 'Fluid path is biocompatible', 'Passes ISO 10993-5, -10 and -23', 'Standards', [], 'Approved'],
    ['REQ-021', 'Labeling', 'Units shown with every value', '100% of dose screens show units', 'Standards', [], 'Planned'],
    ['REQ-022', 'User-need derived', 'Alarm audible across a ward bay', '≥ 65 dB(A) at 1 m', 'UN-004', ['HAZ-003'], 'Approved']
  ],
  flagged: ['REQ-014'],

  // [category, count or 'na', required, warn]
  categories: [
    ['User-need derived', 6], ['Standards', 5], ['Customer needs', 'na'], ['Regulatory', 4, 1], ['Risk-derived', 7, 1], ['Usability', 3, 1, 'warn'],
    ['Security', 3, 1], ['Performance & safety', 6], ['Environmental', 4], ['Packaging & sterilization', 0], ['Biocompatibility', 2], ['Labeling', 2]
  ],

  // [id, type, title, identity, inputs, ver, val, status]
  outputs: [
    ['OUT-003', 'Drawing', 'Pump housing assembly', 'DOC-0412 · rev D · PDF', ['REQ-014'], ['VER-008'], ['VAL-003'], 'Approved'],
    ['OUT-005', 'Specification', 'Flow control algorithm spec', 'DOC-0388 · rev B', ['REQ-004'], ['VER-002'], ['VAL-001'], 'Approved'],
    ['OUT-007', 'Software build', 'Pump firmware', 'v2.4.1 · tag fw-2.4.1 · 9f3c2a1', ['REQ-004', 'REQ-005', 'REQ-022'], ['VER-002', 'VER-004', 'VER-012'], ['VAL-001', 'VAL-002'], 'Approved'],
    ['OUT-009', 'BOM', 'Main board bill of materials', 'DOC-0455 · rev A', ['REQ-011'], ['VER-010'], ['VAL-004'], 'Approved'],
    ['OUT-011', 'Label', 'Front panel label and IFU units', 'DOC-0470 · rev A', ['REQ-009', 'REQ-021'], ['VER-016'], ['VAL-002'], 'Under Review'],
    ['OUT-012', 'Test protocol', 'Occlusion test method', 'DOC-0478 · rev A', ['REQ-005'], ['VER-004'], [], 'Approved'],
    ['OUT-014', 'Software build', 'Pairing service', 'v1.2.0 · tag svc-1.2.0 · 41be09d', ['REQ-018'], ['VER-014'], [], 'In Progress'],
    ['OUT-015', 'Specification', 'Fluid path materials spec', 'DOC-0481 · rev A', ['REQ-019'], ['VER-018'], [], 'Approved']
  ],
  // Latest outcome per verification / validation protocol
  outcomes: { 'VER-002': 'Pass', 'VER-004': 'Pass', 'VER-008': 'Pass', 'VER-010': 'Pass', 'VER-012': 'Pass', 'VER-014': 'Fail', 'VER-016': 'Planned', 'VER-018': 'Pass', 'VAL-001': 'Pass', 'VAL-002': 'Conditional', 'VAL-003': 'Pass', 'VAL-004': 'Pass', 'VAL-005': 'Planned' },

  // [id, hazard, hazardous situation, stage, origin, mitigated by, coverage]
  hazards: [
    ['HAZ-002', 'Flow rate drift', 'Patient receives more drug than prescribed', 'Design Inputs', 'REQ-004', ['OUT-005', 'OUT-007'], 'Mitigated'],
    ['HAZ-003', 'Undetected downstream occlusion', 'Therapy stops without an alarm', 'Design Inputs', 'REQ-005', ['OUT-007', 'OUT-012'], 'Mitigated'],
    ['HAZ-007', 'Housing cracks under disinfectants', 'Fluid ingress reaches live electronics', 'Design Inputs', 'REQ-014', ['OUT-003'], 'Mitigated'],
    ['HAZ-009', 'Unauthorized device pairing', 'Therapy settings changed remotely', 'Design Inputs', 'REQ-018', ['OUT-014'], 'Partial'],
    ['HAZ-011', 'Battery depletes in transport', 'Infusion stops mid-transfer', 'Design Inputs', 'REQ-011', ['OUT-009'], 'Mitigated'],
    ['HAZ-013', 'Units misread on display', 'Dose programmed in the wrong unit', 'Design Outputs', 'OUT-011', [], 'None'],
    ['HAZ-015', 'Watchdog reset during delivery', 'Infusion pauses after a firmware fault', 'Design Outputs', 'OUT-007', ['OUT-007'], 'Mitigated'],
    ['HAZ-016', 'Replay of a captured pairing token', 'Attacker re-pairs and changes the rate', 'Design Inputs', 'REQ-018', [], 'None']
  ],

  // [need, statement, inputs, validation, status, blocks]
  needs: [
    ['UN-005', 'Prevent unauthorized therapy changes', ['REQ-018'], ['VAL-005'], 'Missing evidence', 'V&V gate'],
    ['UN-002', 'Read pump state at the bedside', ['REQ-009', 'REQ-025'], ['VAL-002'], 'Conditional', 'V&V gate'],
    ['UN-004', 'Notice a delivery interruption quickly', ['REQ-005', 'REQ-022'], ['VAL-002'], 'Conditional', 'V&V gate'],
    ['UN-001', 'Deliver the prescribed therapy accurately', ['REQ-004'], ['VAL-001'], 'Validated', ''],
    ['UN-003', 'Survive routine hospital cleaning', ['REQ-014'], ['VAL-003'], 'Validated', ''],
    ['UN-006', 'Keep running during patient transport', ['REQ-011'], ['VAL-004'], 'Validated', '']
  ],

  // Traceability chains: [need, inputs, risks, outputs, ver, val, status, gap]
  chains: [
    ['UN-001', ['REQ-004'], ['HAZ-002'], ['OUT-005', 'OUT-007'], ['VER-002', 'VER-012'], ['VAL-001'], 'Completed', ''],
    ['UN-002', ['REQ-009', 'REQ-025'], ['HAZ-013'], ['OUT-011'], ['VER-016'], ['VAL-002'], 'In Progress', ''],
    ['UN-003', ['REQ-014'], ['HAZ-007'], ['OUT-003'], ['VER-008'], ['VAL-003'], 'Completed', ''],
    ['UN-004', ['REQ-005', 'REQ-022'], ['HAZ-003'], ['OUT-007', 'OUT-012'], ['VER-004'], ['VAL-002'], 'In Progress', ''],
    ['UN-005', ['REQ-018'], ['HAZ-009', 'HAZ-016'], ['OUT-014'], ['VER-014'], [], 'Delayed', 'No validation evidence for UN-005 · VER-014 failed without disposition'],
    ['UN-006', ['REQ-011'], ['HAZ-011'], ['OUT-009'], ['VER-010'], ['VAL-004'], 'Completed', ''],
    ['', ['REQ-019'], [], ['OUT-015'], ['VER-018'], [], 'Completed', ''],
    ['', ['REQ-021'], ['HAZ-013'], ['OUT-011'], ['VER-016'], [], 'Delayed', 'VER-016 not executed · HAZ-013 has no mitigating output']
  ],

  /* ---------------- Sidebar: [nav key, label, icon, badge] or a group label ---------------- */
  nav: [
    ['dashboard', 'Dashboard', 'grid'],
    ['planning', 'Design Planning', 'cal'],
    ['inputs', 'Design Inputs', 'inp'],
    ['outputs', 'Design Outputs', 'box'],
    ['verification', 'Design Verification', 'ver'],
    ['validation', 'Design Validation', 'val'],
    ['transfer', 'Design Transfer', 'truck'],
    ['pms', 'Commercialization and Post-Market Monitoring', 'pulse'],
    'Common',
    ['trace', 'Traceability Matrix', 'trace', '4'],
    ['dhf', 'Design History File', 'folder'],
    ['changes', 'Design Changes', 'chg'],
    ['risk', 'Risk log', 'risk']
  ],

  /* ---------------- Screens ----------------
     One page per screen: index.html is the dashboard, every other id has
     screens/<id>.html. The id matches the case study's screenshot file name.
     Order here is the prev / next order. */
  screens: [
    { id: 'dashboard', nav: 'dashboard', group: 'Project', title: 'Project dashboard' },
    { id: 'planning-plan-overview', nav: 'planning', group: 'Design Planning', title: 'Plan overview with completeness rail' },
    { id: 'planning-approvers', nav: 'planning', group: 'Design Planning', title: 'Per-stage approver builder' },
    { id: 'planning-signoff', nav: 'planning', group: 'Design Planning', title: 'Plan approval and signature' },
    { id: 'inputs-register', nav: 'inputs', group: 'Design Inputs', title: 'Design inputs register' },
    { id: 'inputs-coverage', nav: 'inputs', group: 'Design Inputs', title: 'Category coverage and N/A justification' },
    { id: 'inputs-review-flag', nav: 'inputs', group: 'Design Inputs', title: 'Review flag on a requirement' },
    { id: 'outputs-register', nav: 'outputs', group: 'Design Outputs', title: 'Typed output register' },
    { id: 'outputs-linking', nav: 'outputs', group: 'Design Outputs', title: 'Input–output link panel' },
    { id: 'outputs-locked', nav: 'outputs', group: 'Design Outputs', title: 'Approved output and change entry point' },
    { id: 'verification-protocol', nav: 'verification', group: 'Design Verification', title: 'Verification protocol' },
    { id: 'verification-runs', nav: 'verification', group: 'Design Verification', title: 'Run timeline' },
    { id: 'verification-fail', nav: 'verification', group: 'Design Verification', title: 'Failed run and disposition' },
    { id: 'validation-tabs', nav: 'validation', group: 'Design Validation', title: 'V&V stage with sibling tabs' },
    { id: 'validation-protocol', nav: 'validation', group: 'Design Validation', title: 'Validation protocol' },
    { id: 'validation-coverage', nav: 'validation', group: 'Design Validation', title: 'User-needs coverage' },
    { id: 'risk-inline-capture', nav: 'risk', group: 'Risk Management', title: 'Inline hazard capture' },
    { id: 'risk-log', nav: 'risk', group: 'Risk Management', title: 'Project risk log' },
    { id: 'risk-signoff', nav: 'risk', group: 'Risk Management', title: 'Risk checkpoint in sign-off' },
    { id: 'transfer-overview', nav: 'transfer', group: 'Design Transfer', title: 'Transfer overview' },
    { id: 'transfer-readiness', nav: 'transfer', group: 'Design Transfer', title: 'Manufacturing readiness checklist' },
    { id: 'transfer-freeze', nav: 'transfer', group: 'Design Transfer', title: 'Freeze preview and approval' },
    { id: 'traceability-matrix', nav: 'trace', group: 'Traceability', title: 'Live traceability matrix' },
    { id: 'traceability-gaps', nav: 'trace', group: 'Traceability', title: 'Gap mode' },
    { id: 'traceability-export', nav: 'trace', group: 'Traceability', title: 'Print and DHF snapshot' },
    { id: 'pms-overview', nav: 'pms', group: 'Post-Market Surveillance', title: 'Monitoring overview' },
    { id: 'pms-design-flag', nav: 'pms', group: 'Post-Market Surveillance', title: 'Design flag' },
    { id: 'pms-periodic-review', nav: 'pms', group: 'Post-Market Surveillance', title: 'Periodic risk and PMS review' },
    { id: 'dhf', nav: 'dhf', group: 'Common', title: 'Design History File' },
    { id: 'changes', nav: 'changes', group: 'Common', title: 'Design changes' }
  ]
};
