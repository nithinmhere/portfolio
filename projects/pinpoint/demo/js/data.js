"use strict";

/* ═════════════════════════════ What the demo shows ═════════════════════════════
   Everyone here is made up. The explanations are sample wording: a clinician has to review them before real use. */

const Data = (() => {
  /* What pain feels like. "draw" is how it is drawn on the body, so a kind of pain never depends on colour alone (see stage.js). */
  const FEELS = [
    { name: "Aching", draw: "solid" }, { name: "Sharp", draw: "stripes" }, { name: "Stabbing", draw: "stripes" }, { name: "Burning", draw: "cross" },
    { name: "Throbbing", draw: "rings" }, { name: "Tingling", draw: "dots" }, { name: "Numb", draw: "lines" }, { name: "Stiff", draw: "solid" }
  ];
  const DEPTHS = [{ id: "skin", name: "Skin" }, { id: "muscle", name: "Muscle" }, { id: "joint", name: "Joint or bone" }, { id: "deep", name: "Deep inside" }];

  /* Findings: the plain name comes first, because that is what the patient reads */
  const FINDINGS = [
    { name: "Pulled muscle", term: "Muscle strain", text: "Some fibres in this muscle have been stretched too far. They need time and gentle movement to heal." },
    { name: "Tight muscles", term: "Muscle tension", text: "These muscles are staying tight instead of letting go. That makes them ache, and it can cause pain nearby too." },
    { name: "Sprained ligament", term: "Ligament sprain", text: "A ligament is a strong band that holds a joint steady. This one has been overstretched." },
    { name: "Irritated tendon", term: "Tendinopathy", text: "A tendon joins muscle to bone. This one is sore because it has been doing more than it was ready for." },
    { name: "Irritated nerve", term: "Nerve root irritation", text: "A nerve is being squeezed or irritated where the pain starts. It carries the feeling along its path, so you notice it further away too." },
    { name: "Squeezed nerve at the wrist", term: "Carpal tunnel syndrome", text: "A nerve runs through a narrow passage in your wrist. When the passage swells, the nerve is squeezed and your fingers tingle or go numb." },
    { name: "Worn joint", term: "Osteoarthritis", text: "The smooth lining inside this joint has become thinner, so it can feel stiff and sore." },
    { name: "Swollen cushion near the joint", term: "Bursitis", text: "Small cushions of fluid help a joint move smoothly. One of them is swollen, so moving and pressing hurt." },
    { name: "Broken bone", term: "Fracture", text: "The bone is cracked or broken. It has to be kept still while it heals." },
    { name: "Bruise", term: "Contusion", text: "A knock has damaged small blood vessels under the skin. The colour and the soreness fade as it heals." },
    { name: "Not sure yet", term: "Needs more tests", text: "We need to find out more before we can say what is causing this. The next step will help us." }
  ];

  /* Places to pick by name, and for the sample marks. From a joint (or between two) go out in a direction until you reach the skin.
     x points away from the middle of the body; the ones with two sides are mirrored. [key, joint, joint 2, how far between, direction, shift] */
  const BOTH = [
    ["forehead", "skull", "crown", .62, [.35, 0, 1]], ["temple", "skull", "crown", .32, [1, .1, .45]], ["ear", "skull", "crown", .02, [1, 0, .02]], ["jaw", "skull", "crown", -.3, [.9, 0, .5]],
    ["neck-side", "neck", "skull", .4, [1, 0, -.1]], ["neck-back", "neck", "skull", .35, [.7, 0, -1]],
    ["collarbone", "neck", null, 0, [0, .1, 1], [.07, -.035, 0]], ["chest", "chest", "neck", .5, [0, 0, 1], [.08, 0, 0]], ["ribs-front", "chest", null, 0, [0, 0, 1], [.09, .03, 0]], ["ribs-side", "chest", null, 0, [1, 0, 0], [0, .05, 0]],
    ["abdomen-upper", "chest", null, 0, [0, 0, 1], [.05, -.01, 0]], ["abdomen-lower", "waist", null, 0, [0, 0, 1], [.06, 0, 0]], ["groin", "hip", null, 0, [0, 0, 1], [-.02, .015, 0]],
    ["upper-back", "chest", "neck", .75, [0, 0, -1], [.04, 0, 0]], ["shoulder-blade", "chest", "neck", .5, [0, 0, -1], [.085, 0, 0]], ["mid-back", "chest", null, 0, [0, 0, -1], [.05, .03, 0]],
    ["lower-back", "waist", null, 0, [0, 0, -1], [.045, .03, 0]], ["buttock", "hip", null, 0, [0, 0, -1], [0, .01, 0]], ["hip", "hip", null, 0, [1, 0, 0]],
    ["shoulder-front", "shoulder", null, 0, [.25, 0, 1]], ["shoulder-outer", "shoulder", null, 0, [1, .1, 0]], ["shoulder-top", "shoulder", null, 0, [0, 1, 0], [-.02, 0, 0]], ["shoulder-back", "shoulder", null, 0, [.3, .3, -1]],
    ["arm-front", "shoulder", "elbow", .6, [0, 0, 1]], ["arm-back", "shoulder", "elbow", .6, [0, 0, -1]], ["elbow-outer", "elbow", null, 0, [1, 0, .2]], ["elbow-inner", "elbow", null, 0, [-1, 0, 0]],
    ["forearm-back", "elbow", "wrist", .45, [1, 0, 0]], ["forearm-palm", "elbow", "wrist", .45, [-1, 0, .1]], ["wrist-palm", "wrist", null, 0, [-1, -.1, -.1]], ["wrist-back", "wrist", null, 0, [1, .1, .1]],
    ["palm", "wrist", "knuckles", .65, [-1, -.2, -.1]], ["hand-back", "wrist", "knuckles", .6, [1, .2, .1]], ["thumb", "thumb", null, 0, [-.6, 0, 1]], ["index", "index", null, 0, [1, .3, .2]],
    ["thigh-front", "hip", "knee", .5, [0, 0, 1]], ["thigh-back", "hip", "knee", .5, [0, 0, -1]], ["thigh-outer", "hip", "knee", .5, [1, 0, 0]], ["thigh-inner", "hip", "knee", .55, [-1, 0, 0]],
    ["knee-front", "knee", null, 0, [0, 0, 1]], ["knee-inner", "knee", null, 0, [-1, 0, .45]], ["knee-outer", "knee", null, 0, [1, 0, .3]], ["knee-back", "knee", null, 0, [0, 0, -1]],
    ["shin", "knee", "ankle", .5, [0, 0, 1]], ["calf", "knee", "ankle", .32, [0, 0, -1]], ["ankle-outer", "ankle", null, 0, [1, 0, 0]], ["ankle-inner", "ankle", null, 0, [-1, 0, 0]], ["heel", "ankle", null, 0, [0, -.45, -1]],
    ["foot-top", "ankle", "toe", .82, [0, 1, 0]], ["sole", "ankle", "toe", .6, [0, -1, 0]]
  ];
  const MIDDLE = [
    ["head-top", "crown", null, 0, [0, 1, 0]], ["head-back", "skull", "crown", .4, [0, 0, -1]], ["forehead-mid", "skull", "crown", .62, [0, 0, 1]], ["throat", "neck", null, 0, [0, -.05, 1], [0, .015, 0]], ["neck-nape", "neck", "skull", .35, [0, 0, -1]],
    ["breastbone", "chest", "neck", .5, [0, 0, 1]], ["abdomen-upper-mid", "chest", null, 0, [0, 0, 1], [0, .01, 0]], ["navel", "waist", null, 0, [0, 0, 1], [0, .065, 0]], ["abdomen-lower-mid", "waist", null, 0, [0, 0, 1], [0, -.005, 0]],
    ["upper-back-mid", "chest", "neck", .75, [0, 0, -1]], ["mid-back-mid", "chest", null, 0, [0, 0, -1], [0, .03, 0]], ["lower-back-mid", "waist", null, 0, [0, 0, -1], [0, .03, 0]], ["tailbone", "pelvis", null, 0, [0, 0, -1], [0, .03, 0]]
  ];

  /* key: "knee-inner.L", or "tailbone" for the ones in the middle */
  function find(body, key) {
    const [name, letter] = key.split("."), entry = (letter ? BOTH : MIDDLE).find(a => a[0] === name);
    if (!entry) return null;
    const [, a, b, t, way, shift = [0, 0, 0]] = entry, out = letter === "R" ? -1 : 1;
    const joint = j => body.joints[j] || body.joints[j + "." + letter];
    const A = joint(a), B = b ? joint(b) : A;
    const from = [0, 1, 2].map(k => A[k] + (B[k] - A[k]) * t + shift[k] * (k ? 1 : out));
    return body.outward(from, [way[0] * out, way[1], way[2]], b === "crown" || a === "crown")?.ref ?? null;
  }
  const keys = () => [...BOTH.flatMap(a => [a[0] + ".L", a[0] + ".R"]), ...MIDDLE.map(a => a[0])];

  /* ───────────── Sample patients ───────────── */

  const words = name => { const f = FINDINGS.find(f => f.name === name); return { finding: f.name, explain: f.text }; };
  const mark = (id, place, more) => ({ id, place, size: .035, level: null, feels: [], depth: "muscle", spread: null, story: "", finding: "", explain: "", next: "", note: "", ...more });

  /* bodies: { female, male } from surface.js. Places become { f, u, v } on the patient's own body. */
  function samples(bodies, now = new Date()) {
    const ago = days => { const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - days); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };
    const year = age => now.getFullYear() - age;

    const knee = { feels: ["Sharp"], depth: "joint", size: .03, story: "Twisted it while turning during a football match.", ...words("Sprained ligament") };
    const back = { feels: ["Burning"], depth: "deep", size: .036, spread: "calf.R", story: "Started after lifting a washing machine.", ...words("Irritated nerve") };
    const wrist = { feels: ["Tingling", "Numb"], depth: "joint", size: .026, spread: "index.R", story: "Came on slowly over the winter. Worst at night and after typing.", ...words("Squeezed nerve at the wrist") };

    const patients = [
      { id: "p1", name: "Meera Iyer", born: year(34), body: "female", reason: "Knee injury", visits: [
        { id: "p1a", date: ago(28), marks: [mark("k1", "knee-inner.L", { ...knee, level: 7, next: "Rest, ice and a knee support for two weeks." }), mark("k2", "calf.L", { feels: ["Aching"], level: 4, size: .045, story: "Walking differently to protect the knee.", ...words("Tight muscles") })] },
        { id: "p1b", date: ago(14), marks: [mark("k1", "knee-inner.L", { ...knee, level: 5, next: "Start gentle bending exercises, twice a day." }), mark("k2", "calf.L", { feels: ["Aching"], level: 2, size: .04, story: "Walking differently to protect the knee.", ...words("Tight muscles") })] },
        { id: "p1c", date: ago(0), marks: [mark("k1", "knee-inner.L", { ...knee, feels: ["Aching"], level: 3, size: .026, next: "Add step-ups. Back to light running in two weeks if it stays below 3.", note: "Mild laxity on valgus stress, firm end point. No effusion. Consider imaging if it stalls." })] }
      ] },
      { id: "p2", name: "Daniel Okafor", born: year(46), body: "male", reason: "Back pain into the leg", visits: [
        { id: "p2a", date: ago(10), marks: [mark("b1", "lower-back.R", { ...back, level: 8, next: "Keep moving in short walks. Avoid lifting." })] },
        { id: "p2b", date: ago(0), marks: [
          mark("b1", "lower-back.R", { ...back, level: 6, next: "Physiotherapy twice a week. Come back sooner if your foot feels weak.", note: "SLR positive on the right at 40°. Power and reflexes normal. No red flags." }),
          mark("b2", "buttock.R", { feels: ["Aching"], level: 4, size: .05, story: "Sore after sitting for more than half an hour.", ...words("Tight muscles"), next: "Stand up and stretch every 30 minutes." })] }
      ] },
      { id: "p3", name: "Aisha Rahman", born: year(52), body: "female", reason: "Tingling fingers", visits: [
        { id: "p3a", date: ago(0), marks: [mark("w1", "wrist-palm.R", { ...wrist, level: 5, next: "Wear a wrist splint at night for six weeks.", note: "Phalen positive at 30 s. Ask about thyroid history." })] }
      ] },
      { id: "p4", name: "Tom Hargreaves", born: year(61), body: "male", reason: "Shoulder pain", visits: [
        { id: "p4a", date: ago(21), marks: [mark("s1", "shoulder-outer.R", { feels: ["Aching", "Sharp"], level: 6, size: .045, depth: "joint", story: "Hurts when reaching overhead. Painted two ceilings in one weekend.", ...words("Irritated tendon"), next: "Three shoulder exercises a day. Avoid lifting above the head." })] }
      ] },
      { id: "p5", name: "Sofia Marques", born: year(29), body: "female", reason: "Headaches", visits: [
        { id: "p5a", date: ago(35), marks: [mark("h1", "neck-back.L", { feels: ["Stiff", "Aching"], level: 6, size: .04, ...words("Tight muscles"), story: "Long days at a laptop.", next: "Raise the screen to eye level." }), mark("h2", "temple.L", { feels: ["Throbbing"], level: 7, size: .025, ...words("Tight muscles"), next: "Keep a headache diary." })] },
        { id: "p5b", date: ago(0), marks: [mark("h1", "neck-back.L", { feels: ["Stiff"], level: 4, size: .04, ...words("Tight muscles"), story: "Long days at a laptop.", next: "Neck stretches, morning and evening." }), mark("h2", "temple.L", { feels: ["Throbbing"], level: 3, size: .022, ...words("Tight muscles"), next: "Keep the diary for four more weeks." })] }
      ] },
      { id: "p6", name: "Lukas Brandt", born: year(23), body: "male", reason: "Ankle, first visit", visits: [{ id: "p6a", date: ago(0), marks: [] }] }
    ];
    patients.forEach(p => p.visits.forEach(v => v.marks.forEach(m => {
      m.at = find(bodies[p.body], m.place);
      if (m.spread) m.spread = find(bodies[p.body], m.spread);
      delete m.place;
    })));
    return patients;
  }

  return { FEELS, DEPTHS, FINDINGS, find, keys, samples };
})();

if (typeof module !== "undefined") module.exports = Data;
