/* ==========================================================
   Demo data, one block per gate (fictional).
   Loaded only with the demo data panel (see main.js). modules/demo-panel.js adds
   these records when a gate's box is ticked, and sets their
   status, reviews and signatures.
   ========================================================== */
window.DC_DEMO = {
  /* ---------- Design Planning ---------- */
  planning: {
    plan: {
      objectives: 'Bring a volumetric infusion pump with authenticated wireless pairing to US and EU markets, replacing the VP-100 platform.',
      scope: 'Pump hardware, firmware, pairing service, labeling and IFU. Excludes the hospital drug library server.',
      markets: 'United States · 510(k); European Union · MDR Class IIb; United Kingdom · UKCA',
      roles: { pm: 'PN', risk: 'DW', reg: 'SO', quality: 'LO' },
      designOwners: ['TB', 'MC', 'RK'],
      customRoles: [
        { name: 'Design Lead', who: 'TB' },
        { name: 'R&D Lead', who: 'MC' },
        { name: 'Independent Reviewer', who: 'AC' },
        { name: 'Project Owner', who: 'JM' }
      ],
      governing: [
        { title: 'Risk management plan', ref: 'DOC-0301 · rev C · Released · Document Control' },
        { title: 'Post-market surveillance plan', ref: 'DOC-0302 · rev A · Released · Document Control' }
      ],
      custom: [
        { title: 'Clinical evidence strategy', body: 'Equivalence to VP-100 for flow performance. New clinical data limited to the summative usability study for the redesigned rate screen.' }
      ]
    },
    /* Default milestone → [owner, target date in days from now] */
    milestones: { 'MS-1': ['TB', 30], 'MS-2': ['MC', 75], 'MS-3': ['TB', 120], 'MS-4': ['MC', 150], 'MS-5': ['JM', 180] },
    cfg: {
      planning: { approvers: ['LO', 'SO', 'MC'], invitees: [], independent: null },
      inputs: { approvers: ['LO', 'TB'], invitees: ['SO'], independent: 'AC' },
      outputs: { approvers: ['LO', 'TB'], invitees: ['DW'], independent: 'AC' },
      verification: { approvers: ['LO', 'TB'], invitees: ['DW', 'Test house · external'], independent: 'AC' },
      validation: { approvers: ['LO', 'TB', 'SO'], invitees: ['Clinical advisor · external'], independent: 'AC' },
      transfer: { approvers: ['LO', 'TB', 'JM'], invitees: ['Manufacturing engineering'], independent: 'AC' }
    }
  },

  /* ---------- Design Inputs ---------- */
  inputs: {
    needs: [
      { id: 'UN-001', stmt: 'Deliver the prescribed therapy accurately', inputs: ['REQ-001'] },
      { id: 'UN-002', stmt: 'Read pump state at the bedside', inputs: ['REQ-003', 'REQ-008', 'REQ-010'] },
      { id: 'UN-003', stmt: 'Survive routine hospital cleaning', inputs: ['REQ-005'] },
      { id: 'UN-004', stmt: 'Notice a delivery interruption quickly', inputs: ['REQ-002', 'REQ-009', 'REQ-011'] },
      { id: 'UN-005', stmt: 'Prevent unauthorized therapy changes', inputs: ['REQ-006'] },
      { id: 'UN-006', stmt: 'Keep running during patient transport', inputs: ['REQ-004'] }
    ],
    /* docs: [file name, size in bytes] */
    records: [
      { id: 'REQ-001', cat: 'Performance & safety', stmt: 'Deliver programmed flow rate', crit: '±5% over 72 h at 1–999 mL/h', src: 'UN-001', risks: ['HAZ-001'], docs: [['Flow accuracy rationale.pdf', 421888], ['Flow rate benchmark.xlsx', 90112]] },
      { id: 'REQ-002', cat: 'Risk-derived', stmt: 'Detect downstream occlusion', crit: 'Alarm within 30 s at 15 psi', src: 'Risk file', risks: ['HAZ-002'], docs: [['Occlusion hazard analysis extract.pdf', 241664]] },
      { id: 'REQ-003', cat: 'Usability', stmt: 'Rate readable at bedside', crit: 'Legible at 1 m, 100–1000 lux', src: 'UN-002', risks: [], docs: [['Bedside lighting survey.pdf', 1258291]] },
      { id: 'REQ-004', cat: 'Performance & safety', stmt: 'Run on battery during transport', crit: '≥ 6 h at 25 mL/h from full charge', src: 'UN-006', risks: ['HAZ-005'], docs: [['Transport duration survey.pdf', 352256]] },
      { id: 'REQ-005', cat: 'Environmental', stmt: 'Withstand hospital disinfectants', crit: 'No cracking after 500 wipe cycles', src: 'UN-003', risks: ['HAZ-003'], docs: [['Disinfectant compatibility list.pdf', 317440]] },
      { id: 'REQ-006', cat: 'Security', stmt: 'Authenticated pairing only', crit: 'Rejects unsigned and replayed pairing requests', src: 'UN-005', risks: ['HAZ-004', 'HAZ-006'], docs: [['Pairing threat model.docx', 157696]] },
      { id: 'REQ-007', cat: 'Biocompatibility', stmt: 'Fluid path is biocompatible', crit: 'Passes ISO 10993-5, -10 and -23', src: 'Standards', risks: [], docs: [['Biocompatibility evaluation plan.pdf', 610304]] },
      { id: 'REQ-008', cat: 'Labeling', stmt: 'Units shown with every value', crit: '100% of dose screens show units', src: 'Standards', risks: [], docs: [['Dose screen units checklist.xlsx', 47104]] },
      { id: 'REQ-009', cat: 'User-need derived', stmt: 'Alarm audible across a ward bay', crit: '≥ 65 dB(A) at 1 m', src: 'UN-004', risks: ['HAZ-002'], docs: [['Ward noise measurements.xlsx', 72704]] },
      { id: 'REQ-010', cat: 'Usability', stmt: 'Decimal point unambiguous on rate entry', crit: '100% of rate screens show a leading zero and a separate decimal field', src: 'UN-002', risks: [], docs: [['Rate entry use-error summary.pdf', 198656]] },
      { id: 'REQ-011', cat: 'Performance & safety', stmt: 'Stop infusion when the door opens', crit: 'Flow stops within 1 s of the door opening', src: 'UN-004', risks: [], docs: [] },
      { id: 'REQ-012', cat: 'Regulatory', stmt: 'Carry a unique device identifier', crit: 'UDI on the device and its label reads on two scanner models', src: 'Regulatory', risks: [], docs: [] }
    ],
    flag: {
      id: 'FLG-001', target: 'REQ-005', type: 'Conflicting', by: 'AC',
      text: '500 cycles conflicts with the IFU cleaning instruction: daily cleaning over a 5-year service life is about 1,825 cycles. One of the two needs to change.',
      thread: [
        { who: 'TB', text: 'Agreed. Proposing 2,000 cycles, which covers 5 years of daily cleaning with margin.' },
        { who: 'DW', text: 'HAZ-003 stays linked. I\'ll note the new criteria in the risk log.' }
      ]
    },
    /* How the flag is settled when the gate is approved */
    resolution: 'Acceptance criteria updated to 2,000 wipe cycles, matching the 5-year service life in the IFU.',
    resolvedCrit: 'No cracking after 2,000 wipe cycles',
    riskNote: 'Risk controls in the risk file cover this input. Acceptance criteria are verifiable.'
  },

  /* ---------- Risk entries: raised on an input or an output, mitigated once Design Outputs has data ---------- */
  hazards: [
    { id: 'HAZ-001', hazard: 'Flow rate drift', situation: 'Patient receives more drug than prescribed', origin: 'REQ-001', mitigations: ['OUT-001', 'OUT-003'] },
    { id: 'HAZ-002', hazard: 'Undetected downstream occlusion', situation: 'Therapy stops without an alarm', origin: 'REQ-002', mitigations: ['OUT-003', 'OUT-006'] },
    { id: 'HAZ-003', hazard: 'Housing cracks under disinfectants', situation: 'Fluid ingress reaches live electronics', origin: 'REQ-005', mitigations: ['OUT-002'] },
    { id: 'HAZ-004', hazard: 'Unauthorized device pairing', situation: 'Therapy settings changed remotely', origin: 'REQ-006', mitigations: ['OUT-007'] },
    { id: 'HAZ-005', hazard: 'Battery depletes in transport', situation: 'Infusion stops mid-transfer', origin: 'REQ-004', mitigations: ['OUT-004'] },
    { id: 'HAZ-006', hazard: 'Replay of a captured pairing token', situation: 'Attacker re-pairs and changes the rate', origin: 'REQ-006', mitigations: ['OUT-007'] },
    { id: 'HAZ-007', hazard: 'Units misread on display', situation: 'Dose programmed in the wrong unit', origin: 'OUT-005', mitigations: ['OUT-005'] },
    { id: 'HAZ-008', hazard: 'Watchdog reset during delivery', situation: 'Infusion pauses after a firmware fault', origin: 'OUT-003', mitigations: ['OUT-003'] }
  ],

  /* ---------- Design Outputs ---------- */
  outputs: {
    records: [
      { id: 'OUT-001', type: 'Specification', title: 'Flow control algorithm spec', identity: 'DOC-0388 · rev B', inputs: ['REQ-001'], crit: 'Closed-loop control holds ±5% across 1–999 mL/h.', essential: 'Defines dose accuracy.' },
      { id: 'OUT-002', type: 'Drawing', title: 'Pump housing assembly', identity: 'DOC-0412 · rev D · PDF', inputs: ['REQ-005'], crit: 'Dimensions and material per drawing; wall thickness ≥ 2.2 mm at the battery door boss.', essential: 'Housing seals the electronics from fluid ingress.' },
      { id: 'OUT-003', type: 'Software build', title: 'Pump firmware', identity: 'v2.4.1 · tag fw-2.4.1 · 9f3c2a1', inputs: ['REQ-001', 'REQ-002', 'REQ-009'], crit: 'Unit and integration suites pass at 100%. Flow control loop holds ±5% across 1–999 mL/h.', essential: 'Occlusion detection, flow control loop and alarm manager. Changes trigger full regression.' },
      { id: 'OUT-004', type: 'BOM', title: 'Main board bill of materials', identity: 'DOC-0455 · rev A', inputs: ['REQ-004'], crit: 'All parts from qualified suppliers.', essential: 'Battery and charger circuit.' },
      { id: 'OUT-005', type: 'Label', title: 'Front panel label and IFU units', identity: 'DOC-0470 · rev B', inputs: ['REQ-003', 'REQ-008', 'REQ-010', 'REQ-012'], crit: 'Units on every dose value; UDI carrier legible at 20 cm.', essential: 'Prevents unit and decimal misreads.' },
      { id: 'OUT-006', type: 'Test protocol', title: 'Occlusion test method', identity: 'DOC-0478 · rev A', inputs: ['REQ-002'], crit: 'Method repeatable to ±2 s.', essential: '', essentialNA: 'Test method. Defines no characteristic of the device itself.' },
      { id: 'OUT-007', type: 'Software build', title: 'Pairing service', identity: 'v1.3.0 · tag svc-1.3.0 · 41be09d', inputs: ['REQ-006'], crit: 'Rejects unsigned and replayed pairing requests.', essential: 'Prevents remote therapy changes.' },
      { id: 'OUT-008', type: 'Specification', title: 'Fluid path materials spec', identity: 'DOC-0481 · rev A', inputs: ['REQ-007'], crit: 'Materials listed with ISO 10993 evidence.', essential: 'Fluid-contact materials limited to the listed grades.' },
      { id: 'OUT-009', type: 'Software build', title: 'Door interlock module', identity: 'v1.0.0 · tag door-1.0.0 · 5c1e7a0', inputs: ['REQ-011'], crit: 'Flow stops within 1 s of the door opening.', essential: 'Stops free flow when the door opens.' }
    ],
    flag: {
      id: 'FLG-002', target: 'OUT-007', type: 'Not verifiable', by: 'AC',
      text: 'The acceptance criteria say "rejects replayed pairing requests" but do not define the replay window. Verification can\'t test against an open-ended criterion.',
      thread: [{ who: 'MC', text: 'Proposing a 30 s window, matching the token lifetime in the pairing spec.' }]
    },
    resolution: 'Acceptance criteria now define the replay window: requests older than 30 s are rejected.',
    resolvedCrit: 'Rejects unsigned pairing requests, and replayed requests older than 30 s.',
    riskNote: 'The output implements the linked risk controls, and verification covers them.'
  },

  /* ---------- Design Verification: runs are added when the gate is approved ---------- */
  verification: {
    records: [
      { id: 'VER-001', title: 'Flow accuracy across rate range', method: 'Test', env: 'Lab A · 23 ± 2 °C', desc: 'Run 12 pumps at 1, 25, 250 and 999 mL/h for 72 h, gravimetric measurement.', inputs: ['REQ-001'], outputs: ['OUT-001', 'OUT-003'], hazards: ['HAZ-001'], sampling: true, sample: '12 pumps', conf: '95% / 80%', rationale: 'Variable data, tolerance interval method.',
        runs: [{ by: 'RK', outcome: 'Pass', product: 'Firmware 2.4.1', observed: 'All 12 pumps within ±3.1% over 72 h.', report: 'DOC-0495', data: 'flow-run1.csv' }] },
      { id: 'VER-002', title: 'Downstream occlusion alarm time', method: 'Test', env: 'Lab A', desc: 'Clamp the downstream line at 1, 25 and 999 mL/h and time the alarm.', inputs: ['REQ-002'], outputs: ['OUT-003', 'OUT-006'], hazards: ['HAZ-002'], sampling: true, sample: '11 pumps', conf: '95% / 75%', rationale: 'Attribute test, zero failures.',
        runs: [{ by: 'RK', outcome: 'Pass', product: 'Firmware 2.4.1', observed: 'Worst-case alarm at 21 s.', report: 'DOC-0497', data: 'occl-run1.csv' }] },
      { id: 'VER-003', title: 'Disinfectant wipe resistance', method: 'Test', env: 'Lab B · 23 ± 2 °C · 50% RH', desc: 'Wipe housings with the three listed hospital disinfectants in rotation and inspect for cracking after each 100-cycle block.', inputs: ['REQ-005'], outputs: ['OUT-002'], hazards: ['HAZ-003'], sampling: true, sample: '14 housings', conf: '95% / 80%', rationale: 'Attribute test with zero failures allowed. n = 14 demonstrates 80% reliability at 95% confidence (0.80¹⁴ ≤ 0.05).',
        runs: [
          { by: 'RK', outcome: 'Fail', product: 'Housing rev D · lot 1', observed: '2 of 14 housings cracked near the battery door boss. The lot was molded below the specified melt temperature.', report: 'DOC-0491', data: 'wipe-run1.csv', disposition: { type: 'CAPA or nonconformance', ref: 'NC-0117', by: 'LO' } },
          { by: 'RK', outcome: 'Pass', product: 'Housing rev D · lot 2', observed: '14 of 14 housings passed 2,000 cycles with no cracking.', report: 'DOC-0502', data: 'wipe-run2.csv' }
        ], note: 'Run 1 failed and was dispositioned. Run 2 met all acceptance criteria.' },
      { id: 'VER-004', title: 'Battery runtime in transport mode', method: 'Test', env: 'Lab A', desc: 'Full charge, 25 mL/h, measure runtime to low-battery alarm.', inputs: ['REQ-004'], outputs: ['OUT-004'], hazards: ['HAZ-005'], sampling: true, sample: '6 pumps', conf: '90% / 70%', rationale: 'Variable data, tolerance interval method.',
        runs: [{ by: 'TB', outcome: 'Pass', product: 'Main board rev A', observed: 'Minimum runtime 7 h 10 min.', report: 'DOC-0503', data: 'batt-run1.csv' }] },
      { id: 'VER-005', title: 'Pairing request rejection', method: 'Test', env: 'RF shielded room', desc: 'Send signed, unsigned and replayed pairing requests before and after idle timeouts.', inputs: ['REQ-006'], outputs: ['OUT-007'], hazards: ['HAZ-004', 'HAZ-006'], sampling: true, sample: '20 requests of each type', conf: '—', rationale: 'Security test, every unsigned or replayed request must be rejected.',
        runs: [{ by: 'RK', outcome: 'Pass', product: 'Pairing service 1.3.0', observed: '20 of 20 unsigned and 20 of 20 replayed requests rejected.', report: 'DOC-0498', data: 'pairing-run1.pcap' }] },
      { id: 'VER-006', title: 'Units and rate display on dose screens', method: 'Inspection', env: 'Usability lab', desc: 'Walk every dose-entry and dose-display screen. Confirm units, leading zeros and legibility at 1 m.', inputs: ['REQ-003', 'REQ-008', 'REQ-010'], outputs: ['OUT-005'], hazards: ['HAZ-007'], sampling: false, sample: '', conf: '', rationale: '',
        runs: [{ by: 'TB', outcome: 'Pass', product: 'Firmware 2.4.1', observed: '34 of 34 screens show units and a leading zero. All legible at 1 m.', report: 'DOC-0506', data: 'screens.csv' }] },
      { id: 'VER-007', title: 'UDI presence and readability', method: 'Inspection', env: 'Labeling bench', desc: 'Scan the UDI on device and label with two scanner models.', inputs: ['REQ-012'], outputs: ['OUT-005'], hazards: [], sampling: false, sample: '', conf: '', rationale: '',
        runs: [{ by: 'RK', outcome: 'Pass', product: 'Label rev B', observed: '30 of 30 scans read on both scanners.', report: 'DOC-0499', data: 'udi-scan.csv' }] },
      { id: 'VER-008', title: 'Firmware flow control and alarm regression', method: 'Test', env: 'CI hardware-in-the-loop rig', desc: 'Automated regression of flow control and the alarm manager, with sound level measured at 1 m.', inputs: ['REQ-001', 'REQ-009'], outputs: ['OUT-003'], hazards: ['HAZ-008'], sampling: false, sample: '', conf: '', rationale: '',
        runs: [{ by: 'MC', outcome: 'Pass', product: 'Firmware 2.4.1', observed: '1,204 of 1,204 cases pass. Alarm at 68 dB(A).', report: 'DOC-0505', data: 'hil-1182.xml' }] },
      { id: 'VER-009', title: 'Door interlock stop time', method: 'Test', env: 'Lab A', desc: 'Open the door at 1, 250 and 999 mL/h and time the flow stop.', inputs: ['REQ-011'], outputs: ['OUT-009'], hazards: [], sampling: false, sample: '', conf: '', rationale: '',
        runs: [{ by: 'RK', outcome: 'Pass', product: 'Door module 1.0.0', observed: 'Worst-case stop at 0.4 s.', report: 'DOC-0508', data: 'door-run1.csv' }] },
      { id: 'VER-010', title: 'Fluid path biocompatibility', method: 'Analysis', env: 'External lab report review', desc: 'Review ISO 10993 reports for each fluid path material.', inputs: ['REQ-007'], outputs: ['OUT-008'], hazards: [], sampling: false, sample: '', conf: '', rationale: '',
        runs: [{ by: 'TB', outcome: 'Pass', product: 'Materials spec rev A', observed: 'All reports pass -5, -10 and -23.', report: 'DOC-0507', data: 'bio-summary.pdf' }] }
    ]
  },

  /* ---------- Design Validation ---------- */
  validation: {
    records: [
      { id: 'VAL-001', title: 'Simulated-use flow delivery', method: 'Simulation', needs: ['UN-001'], basis: 'Initial production units', participants: '6 nurses', setting: 'Simulated ICU', evidence: 'DOC-0520',
        runs: [{ by: 'MC', outcome: 'Pass', observed: 'All programmed therapies delivered within tolerance.' }] },
      { id: 'VAL-002', title: 'Summative usability study', method: 'Usability', needs: ['UN-002', 'UN-004'], basis: 'Representative product', participants: '15 ICU and ward nurses', setting: 'Simulated ward, 3 sessions', evidence: 'DOC-0521',
        runs: [
          { by: 'MC', outcome: 'Conditional', observed: '2 of 15 nurses misread the decimal rate on the training card.', capa: 'CAPA-0042' },
          { by: 'MC', outcome: 'Pass', observed: '15 of 15 nurses read the rate correctly with the revised training card.' }
        ], note: 'Run 1 met with findings under CAPA-0042. Run 2 met all user needs in scope.' },
      { id: 'VAL-003', title: 'Cleaning and disinfection in use', method: 'Simulation', needs: ['UN-003'], basis: 'Representative product', participants: '4 cleaning staff', setting: 'Hospital reprocessing room', evidence: 'DOC-0522',
        runs: [{ by: 'TB', outcome: 'Pass', observed: 'No damage after the simulated service life.' }] },
      { id: 'VAL-004', title: 'Transport battery runtime', method: 'Simulation', needs: ['UN-006'], basis: 'Initial production units', participants: '3 transport nurses', setting: 'Inter-ward transport route', evidence: 'DOC-0523',
        runs: [{ by: 'TB', outcome: 'Pass', observed: 'All transports completed on battery.' }] },
      { id: 'VAL-005', title: 'Remote access abuse cases', method: 'Simulation', needs: ['UN-005'], basis: 'Representative product', participants: 'Red team, 2 testers', setting: 'Hospital network replica', evidence: 'DOC-0524',
        runs: [{ by: 'MC', outcome: 'Pass', observed: 'No therapy change was possible from an unpaired device.' }] }
    ]
  },

  /* ---------- Design Transfer: TR-001 and its readiness checklist ----------
     line: [owner, verifier, due in days, status with Records ticked, evidence, extra] */
  transfer: {
    title: 'VP-200 release to Line 3',
    desc: 'Transfer of the approved VP-200 design to Line 3, including firmware 2.4.1, pairing service 1.3.0 and labeling rev B.',
    site: 'Site A · Line 3',
    lines: {
      L01: ['TB', 'LO', 5, 'Verified', ['equipment:EQ-0121', 'equipment:EQ-0112']],
      L02: ['RK', 'LO', 5, 'Verified', ['equipment:EQ-0118', 'doc:DOC-0533']],
      L03: ['TB', 'LO', 6, 'Verified', ['doc:DOC-0530']],
      L04: ['TB', 'LO', 8, 'Verified', ['doc:DOC-0531']],
      L05: ['TB', 'LO', 10, 'Awaiting Verification', ['doc:DOC-0532']],
      L06: ['RK', 'LO', 7, 'In Progress', ['doc:DOC-0228'], { ret: 'WI-12 is linked at an obsolete revision. Link SOP-230 rev B instead.' }],
      L07: ['TB', 'LO', 12, 'In Progress', []],
      L08: ['MC', 'LO', 6, 'Verified', ['supplier:SUP-031', 'supplier:SUP-044']],
      L09: ['RK', 'LO', 9, 'Blocked', ['training:TRN-221'], { block: 'Waiting on the SOP-224 training session for the night shift.' }],
      L10: ['LO', 'TB', 8, 'Open', []],
      L11: ['MC', 'SO', 10, 'Awaiting Verification', ['doc:DOC-0470']],
      L13: ['TB', 'DW', 4, 'Verified', ['doc:DOC-0301']],
      L14: ['RK', 'DW', 0, 'Open', [], { unsent: 1 }],
      L15: ['', '', 0, 'Open', [], { unsent: 1 }],
      L17: ['MC', 'TB', 6, 'Verified', ['doc:DOC-0575'], { added: 1 }],
      L20: ['MC', 'LO', 0, 'Open', [], { unsent: 1 }]
    },
    /* From review on, every line is verified: evidence and people that were still missing */
    done: { L06: ['doc:DOC-0230'], L07: ['doc:DOC-0570'], L09: ['training:TRN-221', 'training:TRN-224'], L10: ['doc:DOC-0550'], L14: ['doc:DOC-0545'], L15: ['doc:DOC-0560'], L20: ['doc:DOC-0565'] },
    fill: { L15: ['LO', 'TB'] }
  },

  /* ---------- Post-market: the last six months ---------- */
  pms: {
    parts: 'VP-200-US, VP-200-EU',
    series: { occl: [0.06, 0.08, 0.10, 0.12, 0.15, 0.18], flow: [0.01, 0.02, 0.02, 0.03, 0.02, 0.03], capa: [0, 1, 0, 1, 1, 1], mdr: [0, 0, 0, 0, 0, 0] }
  }
};
