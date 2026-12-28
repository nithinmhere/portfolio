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

/* Top bar: its menu links stay hidden at the top of the page and appear once it is scrolled (.at-top in style.css) */
{
  const update = () => document.documentElement.classList.toggle("at-top", scrollY <= 100);
  update();
  addEventListener("scroll", update, { passive: true });
}

addEventListener("DOMContentLoaded", () => {
  /* More selected work, most important first. "size" sets how much room a project gets (lead, large or medium;
     see "More work" in style.css). Add href to a project once it has a case study to open, and demo once it has an interactive demo. */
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

  const arrow = `<svg class="ne" aria-hidden="true"><use href="#ne"/></svg>`;
  document.getElementById("projects").innerHTML = projects.map(p => `
    <article class="piece ${esc(p.size)}">
      <a href="${esc(p.href || "#work")}"${p.href ? ` target="_blank" rel="noopener"` : ""} aria-label="${esc(p.name)}${p.href ? " case study" : ""}">
        <span class="shot"><img src="${esc(p.img)}" alt="${esc(p.alt)}" loading="lazy"></span>
        <span class="cap">${esc(p.tags.join(", "))}${p.href ? arrow : ""}</span>
        <h3>${esc(p.name)}</h3>
      </a>
      <p class="desc">${esc(p.desc)}</p>
      ${p.note ? `<p class="fine">${esc(p.note)}</p>` : ""}
      ${p.demo ? `<p class="links">${p.href ? `<a href="${esc(p.href)}" target="_blank" rel="noopener" aria-label="View ${esc(p.name)} case study">Case study${arrow}</a>` : ""}<a href="${esc(p.demo)}" target="_blank" rel="noopener" aria-label="Try the interactive demo of ${esc(p.name)}">Interactive demo${arrow}</a></p>` : ""}
    </article>`).join("");

  /* Tiles open the first time they come into view (.seen in style.css) */
  const watch = new IntersectionObserver(seen => seen.forEach(e => {
    if (!e.isIntersecting) return;
    e.target.querySelector(".shot").classList.add("seen");
    watch.unobserve(e.target);
  }), { threshold: 0.1 });
  document.querySelectorAll(".shot").forEach(shot => watch.observe(shot.parentElement));

  /* Year in the footer: 2027, then it keeps up by itself */
  document.querySelectorAll(".yr").forEach(el => { el.textContent = Math.max(2027, new Date().getFullYear()); });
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
    buttons.forEach((b, i) => b.setAttribute("aria-pressed", i === at));
    put(".phase-what", what);
    put(".phase-link", "See " + name);
    panel.querySelector("a").href = "projects/design-control/case-study/gates/" + page + ".html";
    panel.classList.remove("swap");
    void panel.offsetWidth;   /* restarts the entrance */
    panel.classList.add("swap");
  }));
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
