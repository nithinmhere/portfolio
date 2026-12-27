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

/* Hero drafts: the first choice ends the intro animation, so the cards can move freely (.picked in style.css) */
addEventListener("DOMContentLoaded", () => {
  const drafts = document.querySelector(".drafts");
  drafts.addEventListener("change", () => drafts.classList.add("picked"));
});

addEventListener("DOMContentLoaded", () => {
  /* More selected work. Add href to a project once it has a case study to open. */
  const projects = [
    {
      name: "Eventzy",
      href: "projects/eventzy/case-study/index.html",
      img: "assets/images/bukup_app_casestudy.png",
      alt: "Eventzy event booking site on a desktop monitor, headline Book moments not just tickets",
      tags: ["Entertainment", "Web"],
      desc: "An event-booking experience built around the moment, not the ticket. Browse concerts, theatre, gaming, food events and meetups by category, and book in a few taps."
    },
    {
      name: "Focus",
      href: "projects/focus/case-study/index.html",
      img: "assets/images/focus_app_casestudy.png",
      alt: "Focus app on a phone, showing the New Community screen with members being added",
      tags: ["Technology", "Mobile"],
      desc: "A community app for goal-driven groups, from weight-loss challenges to study circles, with AI chats alongside."
    },
    {
      name: "Aimo",
      img: "assets/images/aimo_casestudy.png",
      alt: "Aimo learning app on a tablet: an animated boy asks children to find his elephant friend among four animal cards",
      tags: ["Edtech", "Tablet", "AI"],
      desc: "A voice-first learning companion for children. A friendly animated guide asks questions, and kids answer by speaking or tapping."
    },
    {
      name: "Temporary groups",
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
    <article class="card">
      <a href="${esc(p.href || "#work")}"${p.href ? ` target="_blank" rel="noopener"` : ""} aria-label="${esc(p.name)}${p.href ? " case study" : ""}">
        <div class="shot"><img src="${esc(p.img)}" alt="${esc(p.alt)}" loading="lazy">${p.href ? `<span class="open-ico" aria-hidden="true"><svg viewBox="0 0 20 20"><path d="M5.5 14.5l9-9M7 5.5h7.5V13"/></svg></span>` : ""}</div>
      </a>
      <div class="meta">
        <ul class="tags">${p.tags.map(t => `<li>${esc(t)}</li>`).join("")}</ul>
        <h3>${esc(p.name)}</h3>
        <p class="desc">${esc(p.desc)}</p>
        ${p.note ? `<p class="note">${esc(p.note)}</p>` : ""}
      </div>
    </article>`).join("");

  /* Copyright year: 2027, then it keeps up by itself */
  document.getElementById("yr").textContent = Math.max(2027, new Date().getFullYear());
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
