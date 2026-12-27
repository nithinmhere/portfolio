/* Portfolio script. Loaded in <head> (not deferred) so the hero animation
   is armed before first paint; everything that touches the page waits for the DOM. */

/* Hero loading animation: hold it until fonts are ready, so the headline doesn't jump */
{
  const root = document.documentElement;
  const go = () => root.classList.add("go");
  root.classList.add("anim");
  addEventListener("DOMContentLoaded", () => {
    if (document.fonts) document.fonts.ready.then(go, go);
    else go();
  });
  setTimeout(go, 1500);
}

/* Top bar: its bottom line only shows once the page is scrolled (.at-top in style.css) */
{
  const update = () => document.documentElement.classList.toggle("at-top", scrollY <= 8);
  update();
  addEventListener("scroll", update, { passive: true });
}

/* Hero screen: AI drafts an app screen, Nithin corrects it, the finished screen appears; then it starts over.
   Each beat adds the next step class (s1, s2, ...); what a step looks like is in style.css under "Hero screen". */
addEventListener("DOMContentLoaded", () => {
  const demo = document.querySelector(".hero-screen");
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;   /* the finished screen stays up */

  /* [milliseconds, who speaks, what they say]; without a line, the last one stays */
  const beats = [
    [5000, "AI", "Sketching a first idea"],
    [4200, "Nithin", "Too much going on. Keep one thing."],
    [1900],
    [2300, "Nithin", "Let it breathe."],
    [2100],
    [4600, "AI", "Filling in the design"],
    [5600, "Nithin", "That’s the one. Ship it."],
    [1000]
  ];
  const who = demo.querySelector(".say b"), line = demo.querySelector(".line");
  const button = demo.querySelector(".say button");
  const ring = demo.querySelector(".mark path"), cursor = demo.querySelector(".cursor");

  const clear = () => {
    demo.classList.add("cut");
    beats.forEach((_, i) => demo.classList.remove("s" + (i + 1)));
    void demo.offsetWidth;
    demo.classList.remove("cut");
  };

  const say = (name, words) => {
    const me = name !== "AI";
    who.textContent = name;
    /* Word by word, each one clearing out of a blur; sentences stay together where they fit */
    let count = 0;
    const spans = (list, make) => list.flatMap((item, i) => {
      const span = document.createElement("span");
      span.append(...make(item, span));
      return i ? [" ", span] : [span];
    });
    line.replaceChildren(...spans(words.split(/(?<=\.) /), sentence => spans(sentence.split(" "), (word, span) => {
      span.animate({ opacity: [0, 1], filter: ["blur(5px)", "blur(0)"], transform: ["translateY(4px)", "none"] },
        { duration: 700, delay: count++ * (me ? 170 : 90), easing: "ease-out", fill: "backwards" });
      return [word];
    })));
    demo.classList.toggle("me", me);   /* warms the air, sets the line in serif */
  };

  /* AI's light flies through stops of [milliseconds, x, y, visible], its motes trailing behind.
     The times match the delays in style.css, so each piece appears as the light gets there. */
  const motes = [...demo.querySelectorAll(".motes i")];
  const fly = stops => {
    const total = stops.at(-1)[0];
    const frames = stops.map(([t, x, y, on = 1]) =>
      ({ offset: t / total, transform: `translate(${x}cqi,${y}cqi)`, opacity: on, easing: "cubic-bezier(.4,.1,.3,1)" }));
    motes.forEach((mote, i) => mote.animate(frames, { duration: total, delay: i * 55 }));
  };
  const sketch = [[0, 58, -6, 0], [550, 12.5, 12.5], [950, 22, 10], [1550, 50, 10], [1700, 22, 15.6], [2100, 41, 15.6],
    [2350, 16.5, 31.5], [2620, 39.5, 31.5], [2890, 16.5, 46.5], [3160, 39.5, 46.5], [3400, 6, 66.5], [3950, 50, 66.5], [4500, 60, 58, 0]];
  const round = Array.from({ length: 25 }, (_, i) => {   /* once round the picture */
    const a = Math.PI * (1 + i / 12);
    return [350 + i * 68, 28 + 23 * Math.cos(a), 26 + 23 * Math.sin(a)];
  });
  const colour = [[0, -4, 34, 0], ...round, [2250, 12, 59], [2800, 44, 59], [3000, 17, 73], [3500, 39, 73], [4100, 54, 66, 0]];

  /* The cursor comes in, then follows the circle as it's drawn (.9s in, 1.6s round: same as .s2 .mark path) */
  const circle = () => {
    const n = 24, length = ring.getTotalLength();
    const at = (x, y, offset, easing = "linear") => ({ transform: `translate(${x}cqi,${y}cqi)`, offset, easing });
    const path = Array.from({ length: n + 1 }, (_, i) => {
      const p = ring.getPointAtLength(length * i / n);
      return at(p.x, p.y, Math.min(1, (.9 + 1.6 * (i / n)) / 2.5));   /* over 1, even by rounding, is an error */
    });
    cursor.animate([at(57, 49, 0, "cubic-bezier(.45,.05,.2,1)"), ...path], 2500);
  };

  let beat = 0, timer, since, left = 900, running = false, paused = false, inView = false;
  const wait = ms => { left = ms; since = performance.now(); timer = setTimeout(next, ms); };
  const next = () => {
    if (beat === beats.length) { clear(); beat = 0; }
    const [ms, name, words] = beats[beat++];
    demo.classList.add("s" + beat);
    if (words) say(name, words);
    if (beat === 1) fly(sketch);
    if (beat === 2) circle();
    if (beat === 6) fly(colour);
    wait(ms);
  };

  /* Runs only while it's on screen, in the front tab and not paused; otherwise it freezes mid-step */
  const sync = () => {
    const run = inView && !paused && !document.hidden;
    if (run === running) return;
    running = run;
    const moving = demo.getAnimations({ subtree: true }).filter(a => a.effect.target !== demo);
    if (run) { moving.forEach(a => a.play()); wait(left); }
    else { clearTimeout(timer); left = Math.max(0, left - (performance.now() - since)); moving.forEach(a => a.pause()); }
  };

  clear();
  who.textContent = "AI";
  line.textContent = "Starting from scratch";
  demo.classList.remove("me");
  button.hidden = false;
  button.addEventListener("click", () => {
    paused = !paused;
    button.classList.toggle("paused", paused);
    button.setAttribute("aria-label", paused ? "Play animation" : "Pause animation");
    sync();
  });
  document.addEventListener("visibilitychange", sync);
  new IntersectionObserver(([e]) => { inView = e.isIntersecting; sync(); }, { threshold: .25 }).observe(demo);
});

addEventListener("DOMContentLoaded", () => {
  /* More selected work, most important first. "size" sets how much room a project gets (lead, large or medium;
     see "More work" in style.css). Add href to a project once it has a case study to open, and demo once it has a working demo. */
  const projects = [
    {
      name: "Eventzy",
      size: "lead",
      href: "projects/eventzy/case-study/index.html",
      demo: "projects/eventzy/demo/index.html",
      img: "assets/images/bukup_app_casestudy.png",
      alt: "Eventzy event booking site on a desktop monitor, headline Book moments not just tickets",
      tags: ["Entertainment", "Web"],
      desc: "An event-booking experience built around the moment, not the ticket. Browse concerts, theatre, gaming, food events and meetups by category, and book in a few taps."
    },
    {
      name: "Focus",
      size: "large",
      href: "projects/focus/case-study/index.html",
      img: "assets/images/focus_app_casestudy.png",
      alt: "Focus app on a phone, showing the New Community screen with members being added",
      tags: ["Technology", "Mobile"],
      desc: "A community app for goal-driven groups, from weight-loss challenges to study circles, with AI chats alongside."
    },
    {
      name: "Temporary groups",
      size: "medium",
      href: "projects/whatsapp/case-study/index.html",
      img: "assets/images/whatsapp_casestudy.png",
      alt: "Phone showing a New group screen with a Group type dialog: permanent, or temporary for 24 hours, 7 days or 90 days",
      tags: ["Concept", "Mobile"],
      desc: "A feature concept for a messaging app: group chats that close themselves after 24 hours, 7 days or 90 days.",
      note: "Unofficial concept, not affiliated with WhatsApp."
    }
  ];

  const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  document.getElementById("projects").innerHTML = projects.map(p => `
    <article class="card ${esc(p.size)}">
      <a href="${esc(p.href || "#work")}"${p.href ? ` target="_blank" rel="noopener"` : ""} aria-label="${esc(p.name)}${p.href ? " case study" : ""}">
        <div class="shot"><img src="${esc(p.img)}" alt="${esc(p.alt)}" loading="lazy">${p.href ? `<span class="open-ico" aria-hidden="true"><svg viewBox="0 0 20 20"><path d="M5.5 14.5l9-9M7 5.5h7.5V13"/></svg></span>` : ""}</div>
      </a>
      <div class="meta">
        <ul class="tags">${p.tags.map(t => `<li>${esc(t)}</li>`).join("")}</ul>
        <h3>${esc(p.name)}</h3>
        <div class="blurb">
          <p class="desc">${esc(p.desc)}</p>
          ${p.note ? `<p class="note">${esc(p.note)}</p>` : ""}
          ${p.demo ? `<div class="cta">${p.href ? `<a class="btn primary dc-more" href="${esc(p.href)}" target="_blank" rel="noopener" aria-label="View ${esc(p.name)} case study">View case study <span aria-hidden="true">→</span></a>` : ""}<a class="btn demo" href="${esc(p.demo)}" target="_blank" rel="noopener" aria-label="Try the working demo of ${esc(p.name)}"><svg viewBox="0 0 12 14" aria-hidden="true"><path d="M1 1.500v11l10-5.500z"/></svg>Try the working demo</a></div>` : ""}
        </div>
      </div>
    </article>`).join("");

  /* Copyright year: 2027, then it keeps up by itself */
  document.getElementById("yr").textContent = Math.max(2027, new Date().getFullYear());
});

/* Design Control: pick a phase to read about it. Wording follows projects/design-control/case-study/assets/js/data.js */
addEventListener("DOMContentLoaded", () => {
  const phases = [
    /* [name, page in case-study/gates, what happens] */
    ["Planning", "design-planning", "Scope, team, milestones and approvers are set before any design work begins."],
    ["Inputs", "design-input", "Requirements become testable records, each with acceptance criteria."],
    ["Outputs", "design-output", "Inputs turn into measurable specifications, drawings, builds and labels."],
    ["Verification", "design-verification", "Tests prove that outputs meet inputs, and every run is kept, including the failed ones."],
    ["Validation", "design-validation", "The finished device is checked against user needs and its intended use."],
    ["Transfer", "design-transfer", "The approved design is confirmed ready for manufacturing, then handed over."],
    ["Post-market", "post-market-surveillance", "The device is monitored after launch, and real-world findings feed back into design."]
  ];
  const rail = document.querySelector(".rail"), panel = document.querySelector(".phase");
  const buttons = [...rail.querySelectorAll("button")];
  const put = (name, text) => { panel.querySelector(name).textContent = text; };
  buttons.forEach((button, at) => button.addEventListener("click", () => {
    const [name, page, what] = phases[at];
    rail.style.setProperty("--at", at);
    buttons.forEach((b, i) => {
      b.setAttribute("aria-pressed", i === at);
      b.classList.toggle("past", i < at);
    });
    put(".phase-what", what);
    put(".phase-link", "See " + name);
    panel.querySelector("a").href = "projects/design-control/case-study/gates/" + page + ".html";
    panel.classList.remove("swap");
    void panel.offsetWidth;   /* restarts the entrance */
    panel.classList.add("swap");
  }));

  const mess = document.querySelector(".mess");
  new IntersectionObserver(([e]) => mess.classList.toggle("live", e.isIntersecting)).observe(mess);
});

/* Smooth scrolling for the mouse wheel and the in-page links (Lenis, MIT, in assets/vendor/lenis).
   Touch scrolling stays native, and Lenis steps aside when the visitor prefers reduced motion. */
addEventListener("DOMContentLoaded", () => {
  if (!window.Lenis) return;
  const lenis = new Lenis({ autoRaf: true, lerp: 0.1 });

  /* In-page links. Lenis's own "anchors" option leaves the browser's jump in place, which flashes the
     target before the glide starts, so cancel the jump here and keep what it did: URL hash and focus. */
  document.addEventListener("click", e => {
    if (e.defaultPrevented || e.button || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
    const link = e.target.closest('a[href^="#"]');
    const target = link && document.getElementById(link.hash.slice(1));
    if (!target) return;
    e.preventDefault();
    if (location.hash !== link.hash) history.pushState(null, "", link.hash);
    if (!target.hasAttribute("tabindex")) target.setAttribute("tabindex", "-1");
    target.focus({ preventScroll: true });
    lenis.scrollTo(target);
  });

  /* The walkthrough is an iframe, so the page never sees wheel events over it. Pass them on. */
  const frame = document.querySelector(".dc-embed");
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const passWheel = () => {
    try {
      frame.contentWindow.document.addEventListener("wheel", e => {
        if (e.ctrlKey || reduced.matches) return;
        e.preventDefault();
        frame.dispatchEvent(new WheelEvent("wheel", {
          deltaX: e.deltaX, deltaY: e.deltaY, deltaMode: e.deltaMode,
          shiftKey: e.shiftKey, bubbles: true, cancelable: true
        }));
      }, { passive: false });
    } catch { /* opened from disk (file://): the frame is off limits and scrolls natively */ }
  };
  if (frame) {
    frame.addEventListener("load", passWheel);
    try { if (frame.contentDocument.readyState === "complete" && frame.contentWindow.location.href !== "about:blank") passWheel(); } catch {}
  }
});

/* Size the embedded Design Control walkthrough to its content */
addEventListener("message", e => {
  const frame = document.querySelector(".dc-embed");
  const d = e.data;
  if (!frame || e.source !== frame.contentWindow || !d || d.type !== "dc-demo:height") return;
  const h = Number(d.height);
  if (Number.isFinite(h) && h > 100 && h < 5000) {
    frame.style.aspectRatio = "auto";
    frame.style.height = h + "px";
  }
});
