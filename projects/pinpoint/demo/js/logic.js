"use strict";

/* ═════════════════════════════ Rules ═════════════════════════════
   Pure rules with no page code, so they can be tested with node --test: naming a place on the body, the pain scale,
   visits, forms, and the words the patient reads. */

const Logic = (() => {
  const S = typeof Surface !== "undefined" ? Surface : require("./surface.js");

  /* ───────────── Naming a place ─────────────
     place: { point, normal, part } from surface.js. Left and right are always the patient's.
     Gives { side: "left" | "right" | "", noun, aspect } */

  function locate(place, joints) {
    const [x, y, z] = place.point, [nx, ny, nz] = place.normal;
    let [part, s] = place.part.split(".");
    const side = s === "L" ? "left" : s === "R" ? "right" : x > 0 ? "left" : "right";
    const letter = side === "left" ? "L" : "R", out = side === "left" ? 1 : -1;
    const J = name => joints[name] || joints[name + "." + letter];
    const ax = Math.abs(x), lateral = nx * out;                 // > 0 looks away from the middle of the body
    const is = (noun, aspect = "", where = side) => ({ side: where, noun, aspect });
    const near = (name, r) => S.distance(place.point, J(name)) < r;
    const around = () => {
      if (Math.abs(nz) >= Math.abs(lateral)) return nz > 0 ? "front" : "back";
      return lateral > 0 ? "outer side" : "inner side";
    };
    /* The palm's direction: across the hand, from the wrist, knuckles and thumb */
    const palmward = () => {
      const along = S.sub(J("knuckles"), J("wrist")), thumb = S.sub(J("thumb"), J("wrist"));
      return S.dot(S.cross(along, thumb), place.normal) * out > 0;
    };

    const torso = () => {
      const t = (y - joints.pelvis[1]) / (joints.neck[1] - joints.pelvis[1]);   // 0 at the pelvis, 1 at the base of the neck
      const mid = ax < .02;
      if (t < .2 && lateral > .72) return is("hip", "outer side");
      if (lateral > .86 && t < .4) return is("waist", "side");
      if (lateral > .74) return is("ribs", "side");
      if (nz < 0) {
        if (t < .13) return ax < .035 ? is("tailbone", "", "") : is("buttock");
        if (t < .42) return mid ? is("lower back", "middle", "") : is("lower back");
        if (ax > .05 && t > .55 && t < .9) return is("shoulder blade");
        if (t < .62) return mid ? is("mid back", "middle", "") : is("mid back");
        return mid ? is("upper back", "middle", "") : is("upper back");
      }
      if (t < .06) return ax < .035 ? is("pubic area", "", "") : is("groin");
      if (ax < .028 && t > .2 && t < .33) return is("navel area", "", "");
      if (t < .27) return ax < .03 ? is("lower abdomen", "middle", "") : is("lower abdomen");
      if (t < .56) return ax < .035 ? is("upper abdomen", "middle", "") : t > .42 && ax > .07 ? is("lower ribs", "front") : is("upper abdomen");
      if (t > .89) return ax < .02 ? is("throat", "base", "") : is("collarbone");
      return ax < .022 ? is("breastbone", "", "") : is("chest");
    };

    if (part === "torso") return torso();

    if (part === "shoulder" || (part === "upperarm" && near("shoulder", .078))) {
      if (part === "shoulder" && ax < Math.abs(J("shoulder")[0]) * .62) return torso();
      if (ny > .72) return is("shoulder", "top");
      return is("shoulder", around() === "inner side" ? "front" : around());
    }
    if (part === "upperarm" || part === "forearm") {
      if (near("elbow", .052)) return is("elbow", around());
      if (part === "upperarm") return is("upper arm", around());
      if (near("wrist", .042)) return is("wrist", palmward() ? "palm side" : "back");
      return is("forearm", palmward() ? "palm side" : "back");
    }
    if (part === "hand") return near("wrist", .034) ? is("wrist", palmward() ? "palm side" : "back") : is(palmward() ? "palm" : "back of the hand");
    if (part === "thumb") return is("thumb");
    if (/^(index|middle|ring|little)$/.test(part)) return is(part + " finger");

    if (part === "thigh" || part === "shin") {
      const up = part === "thigh", from = J(up ? "hip" : "knee")[1], to = J(up ? "knee" : "ankle")[1], t = (from - y) / (from - to);
      if (up && t < .2) {
        if (lateral > .6) return is("hip", "outer side");
        return nz < 0 ? is("buttock") : is("groin");
      }
      if (up ? t > .86 : t < .14) return is("knee", around());
      if (up) return is("thigh", around());
      if (t > .88) return is("ankle", around());
      return { front: is("shin"), back: is("calf") }[around()] || is("lower leg", around());
    }
    if (part === "foot") {
      if (y > J("ankle")[1] - .012) return is("ankle", around());
      if (ny < -.5) return is(z < J("ankle")[2] + .01 ? "heel" : "sole of the foot", z < J("ankle")[2] + .01 ? "underside" : "");
      if (z < J("ankle")[2] - .012) return is("heel");
      return is("foot", ny > .45 ? "top" : lateral > 0 ? "outer side" : "inner side");
    }
    if (part === "bigtoe") return is("big toe");
    if (part === "toes") return is("toes");

    if (part === "neck") return Math.abs(nx) > .8 ? is("neck", "side") : nz > 0 ? (ax < .022 ? is("throat", "", "") : is("neck", "front")) : ax < .015 ? is("back of the neck", "", "") : is("neck", "back");

    /* Head: u is 0 at the ear lobes and 1 at the crown */
    const u = (y - joints.skull[1]) / (joints.crown[1] - joints.skull[1]), deep = z - joints.skull[2];
    if (ny > .72 && u > .7) return is("top of the head", "", "");
    if (nz < -.35 || deep < -.045) return ax < .02 ? is("back of the head", "", "") : is("back of the head");
    if (ax > .066 && u > -.25 && u < .4 && deep < .02) return is("ear");
    if (Math.abs(nx) > .8 && deep < .025) return u < -.1 ? is("jaw") : u < .55 ? is("temple") : is("head", "side");
    if (u > .42) return Math.abs(nx) > .72 ? is("temple") : ax < .02 ? is("forehead", "", "") : is("forehead");
    if (ax < .019 && u > -.17) return is("nose", "", "");
    if (u > .08) return ax > .054 ? is("temple") : is("eye");
    if (u < -.4 && deep < .05) return ax < .022 ? is("throat", "", "") : is("neck", "front");
    if (u < -.42 && ax < .025) return is("chin", "", "");
    if (u < -.15 && u > -.42 && ax < .03) return is("mouth", "", "");
    return u < -.2 ? is("jaw") : is("cheek");
  }

  const capital = text => text.charAt(0).toUpperCase() + text.slice(1);
  const placeName = l => capital([l.side, l.noun].filter(Boolean).join(" ") + (l.aspect ? ", " + l.aspect : ""));
  const shortName = l => capital([l.side, l.noun].filter(Boolean).join(" "));

  /* ───────────── Pain scale ───────────── */

  const RAMP = ["#a9b8c2", "#f5cf6b", "#f3bf55", "#f1ad45", "#ee9a3b", "#ea8433", "#e46c2e", "#c93a26", "#b0252a", "#93172e", "#74102e"];
  const color = level => RAMP[level ?? 0];
  const light = hex => {
    const [r, g, b] = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255).map(c => c <= .04045 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4);
    return .2126 * r + .7152 * g + .0722 * b;
  };
  const contrast = (a, b) => { const [x, y] = [light(a), light(b)].sort((p, q) => q - p); return (x + .05) / (y + .05); };
  const INK = "#16202a";
  const inkOn = level => contrast(color(level), INK) >= contrast(color(level), "#ffffff") ? INK : "#ffffff";
  const levelWord = level => level == null ? "Not rated yet" : level === 0 ? "No pain" : level <= 3 ? "Mild" : level <= 6 ? "Moderate" : "Severe";

  /* ───────────── Marks, visits, patients ───────────── */

  const DEPTHS = ["skin", "muscle", "joint", "deep"];
  const inside = mark => mark.depth === "joint" || mark.depth === "deep";   // drawn under a see-through skin
  let made = 0;
  const id = prefix => prefix + Date.now().toString(36) + (made++).toString(36);
  const copy = value => JSON.parse(JSON.stringify(value));
  const day = (date = new Date()) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;

  const newMark = ref => ({ id: id("m"), at: ref, size: .035, level: null, feels: [], depth: "muscle", spread: null, story: "", finding: "", explain: "", next: "", note: "" });
  const lastVisit = patient => patient.visits[patient.visits.length - 1];
  const isOpen = (patient, visit, now = day()) => visit === lastVisit(patient) && visit.date === now;

  /* Today's visit starts from the last one: the same marks, waiting to be rated again. What was explained stays; the next step is new. */
  function startVisit(patient, now = day()) {
    const last = lastVisit(patient);
    if (last?.date === now) return last;
    const visit = { id: id("v"), date: now, marks: (last?.marks || []).filter(m => m.level !== 0).map(m => ({ ...copy(m), level: null, next: "" })) };
    patient.visits.push(visit);
    return visit;
  }

  /* What a mark was at the visit before this one */
  function before(patient, visit, markId) {
    for (let i = patient.visits.indexOf(visit) - 1; i >= 0; i--) {
      const mark = patient.visits[i].marks.find(m => m.id === markId);
      if (mark && mark.level != null) return mark;
    }
    return null;
  }
  const history = (patient, visit, markId) => patient.visits.slice(0, patient.visits.indexOf(visit) + 1)
    .map(v => ({ date: v.date, level: v.marks.find(m => m.id === markId)?.level })).filter(h => h.level != null);
  const worst = visit => visit.marks.reduce((most, m) => m.level != null && (most == null || m.level > most) ? m.level : most, null);

  function change(was, now) {
    if (was == null || now == null) return "";
    return now < was ? `down from ${was}` : now > was ? `up from ${was}` : `same as last time`;
  }

  /* Only the year of birth is asked for: enough for an age, and less to lose */
  function checkPatient(form, year = new Date().getFullYear()) {
    const errors = {}, name = String(form.name || "").trim(), born = Number(form.born);
    if (name.length < 2) errors.name = "Enter a name";
    else if (name.length > 60) errors.name = "Use 60 characters or fewer";
    if (!/^\d{4}$/.test(String(form.born || "").trim()) || born < year - 120 || born > year) errors.born = `Enter a year between ${year - 120} and ${year}`;
    if (form.body !== "female" && form.body !== "male") errors.body = "Choose a body";
    return Object.keys(errors).length ? { errors } : { ok: true, patient: { name, born, body: form.body, reason: String(form.reason || "").trim().slice(0, 120) } };
  }
  const age = (patient, year = new Date().getFullYear()) => year - patient.born;

  /* ───────────── The patient's words ─────────────
     Everything the patient view shows comes from here. The private note is not in it. */

  const DEEP = { skin: "on the skin", muscle: "in the muscle", joint: "in the joint or bone", deep: "deep inside" };
  const list = words => words.length < 2 ? words.join("") : words.slice(0, -1).join(", ") + " and " + words[words.length - 1];
  function forPatient(mark, name, previous, spreadName) {
    const feel = mark.feels.length ? list(mark.feels.map(f => f.toLowerCase())) : "";
    const lines = [];
    if (mark.level === 0) lines.push("No pain here today.");
    else lines.push(capital([feel || "pain", DEEP[mark.depth]].filter(Boolean).join(", ")) + ".");
    if (spreadName) lines.push(`It spreads to the ${spreadName.charAt(0).toLowerCase() + spreadName.slice(1)}.`);
    return {
      where: name, level: mark.level, was: previous?.level ?? null, feel: lines.join(" "),
      change: capital(change(previous?.level, mark.level)),
      story: mark.story, finding: mark.finding, explain: mark.explain, next: mark.next
    };
  }

  return { locate, placeName, shortName, RAMP, INK, color, contrast, inkOn, levelWord, DEPTHS, inside, id, copy, day, newMark, lastVisit, isOpen, startVisit, before, history, worst, change, checkPatient, age, forPatient };
})();

if (typeof module !== "undefined") module.exports = Logic;
