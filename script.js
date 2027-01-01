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
  /* The two major projects. "id" is what the case studies link back to. Design Control's picture is a mockup that fills its tile;
     Document Control's is a screenshot, which style.css sets in a coloured tile. */
  const majors = [
    {
      id: "design-control",
      name: "Design Control",
      size: "first",
      href: "projects/design-control/case-study/index.html",
      demo: "projects/design-control/demo/index.html",
      img: "assets/images/design_control_mockup.webp",
      alt: "Design Control app on a desktop monitor, showing the design inputs of an infusion pump in progress",
      desc: "Design Control is a module within an eQMS platform that helps medical device design and manufacturing organizations manage the entire product development lifecycle, from initial planning through to market release."
    },
    {
      id: "document-control",
      name: "Document Control",
      size: "second",
      href: "projects/document-control/case-study/index.html",
      demo: "projects/document-control/demo/index.html",
      img: "assets/images/document_control.png",
      alt: "Document Control app: a sterilization validation protocol waiting for the quality manager’s review",
      desc: "Document Control is an eQMS module that helps medical device organizations manage controlled documents in compliance with ISO 13485 and FDA 21 CFR Part 820 through structured review, approval, and release workflows."
    }
  ];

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
      desc: "An event hosting and management platform for both sides of the ticket. Organizers create events and track sales, and attendees find concerts, theatre, food events and meetups to book."
    },
    {
      name: "Focus",
      size: "large",
      href: "projects/focus/case-study/index.html",
      demo: "projects/focus/demo/index.html",
      img: "assets/images/focus_app_casestudy_v2.png",
      alt: "Focus app on a phone, showing the New Community screen with members being added",
      desc: "A productivity app that helps people stay accountable to their goals through community-driven groups, with AI-powered support."
    },
    {
      name: "Temporary groups",
      size: "medium",
      href: "projects/whatsapp/case-study/index.html",
      img: "assets/images/whatsapp_casestudy.png",
      alt: "Phone showing a New group screen with a Group type dialog: permanent, or temporary for 24 hours, 7 days or 90 days",
      desc: "A feature concept for a messaging app: group chats that close themselves after 24 hours, 7 days or 90 days."
    }
  ];

  const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  const arrow = `<svg class="ne" aria-hidden="true"><use href="#ne"/></svg>`;
  const draw = (list, where) => document.getElementById(where).innerHTML = list.map(p => `
    <article class="piece ${esc(p.size)}"${p.id ? ` id="${esc(p.id)}"` : ""}>
      <a href="${esc(p.href || "#work")}"${p.href ? ` target="_blank" rel="noopener"` : ""} aria-label="${esc(p.name)}${p.href ? " case study" : ""}">
        <span class="shot"><img src="${esc(p.img)}" alt="${esc(p.alt)}" loading="lazy"></span>
        <h3>${esc(p.name)}</h3>
      </a>
      <p class="desc">${esc(p.desc)}</p>
      ${p.href || p.demo ? `<p class="links">${p.href ? `<a class="btn solid" href="${esc(p.href)}" target="_blank" rel="noopener" aria-label="View ${esc(p.name)} case study">Case study${arrow}</a>` : ""}${p.demo ? `<a class="btn outline" href="${esc(p.demo)}" target="_blank" rel="noopener" aria-label="Try the interactive demo of ${esc(p.name)}">Interactive demo${arrow}</a>` : ""}</p>` : ""}
    </article>`).join("");
  draw(majors, "majors");
  draw(projects, "projects");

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
});
