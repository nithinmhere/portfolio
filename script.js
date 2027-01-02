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
  /* The Works section, most important first. Three to a row; the first six show, and a "View more" button brings in the rest.
     "id" is what the case studies link back to. Add href to a project once it has a case study to open, and demo once it has an interactive demo.
     In a "desc", *stars* around a phrase make it dark; the rest stays grey.
     The picture fills its tile: "at" is the part that stays in view when the sides are cut off, "wall" the colour behind it until it loads,
     and onWhite is for a picture on plain white, which would vanish into the page. */
  const projects = [
    {
      id: "design-control",
      name: "Design Control (QMS)",
      href: "projects/design-control/case-study/index.html",
      demo: "projects/design-control/demo/index.html",
      img: "assets/images/design_control_mockup.webp",
      at: "33% 50%",
      wall: "#98a1ae",
      alt: "Design Control app on a desktop monitor, showing the design inputs of an infusion pump in progress",
      desc: "Design Control is a module within an *electronic quality management system (eQMS)* platform that helps *medical device* design and manufacturing organizations manage the *entire product development lifecycle*, from initial planning through to market release."
    },
    {
      id: "focus",
      name: "Focus",
      href: "projects/focus/case-study/index.html",
      demo: "projects/focus/demo/index.html",
      img: "assets/images/focus_app_casestudy_v2.png",
      at: "36% 50%",
      wall: "#b4b6ba",
      alt: "Focus app on a phone, showing the New Community screen with members being added",
      desc: "A productivity app that helps people stay accountable to their goals through community-driven groups, with AI-powered support."
    },
    {
      id: "document-control",
      name: "Document Control",
      href: "projects/document-control/case-study/index.html",
      demo: "projects/document-control/demo/index.html",
      img: "assets/images/document_control_monitor.webp",
      at: "43% 50%",
      wall: "#e9e9ea",
      alt: "Document Control app on a desktop monitor seen from below on an aluminium plinth, showing the quality manager’s list of drafts with two documents that need action",
      desc: "Document Control is a module within an *electronic quality management system (eQMS)* platform that helps *medical device* organizations manage *controlled documents* in compliance with *ISO 13485 and FDA 21 CFR Part 820* through structured review, approval, and release workflows."
    },
    {
      name: "Eventzy",
      href: "projects/eventzy/case-study/index.html",
      demo: "projects/eventzy/demo/index.html",
      img: "assets/images/eventzy_billboard.webp",
      alt: "Eventzy digital billboard in a grey studio, with a performer at a microphone, the orange ticket logo and the headline Host it. Manage it. Be there.",
      desc: "An event hosting and management platform for both sides of the ticket. Organizers create events and track sales, and attendees find concerts, theatre, food events and meetups to book."
    },
    {
      name: "Temporary groups",
      href: "projects/whatsapp/case-study/index.html",
      img: "assets/images/whatsapp_casestudy.png",
      at: "36% 50%",
      onWhite: true,
      alt: "Phone showing a New group screen with a Group type dialog: permanent, or temporary for 24 hours, 7 days or 90 days",
      desc: "A feature concept for a messaging app: group chats that close themselves after 24 hours, 7 days or 90 days."
    }
  ];

  const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  const arrow = `<svg class="ne" aria-hidden="true"><use href="#ne"/></svg>`;
  const shown = 6;
  const grid = document.getElementById("projects");
  grid.innerHTML = projects.map((p, i) => `
    <article class="piece${p.onWhite ? " on-white" : ""}"${p.id ? ` id="${esc(p.id)}"` : ""}${i < shown ? "" : " hidden"} style="--at:${esc(p.at || "50% 50%")};--wall:${esc(p.wall || "#dfe0e2")}">
      <a href="${esc(p.href || "#work")}"${p.href ? ` target="_blank" rel="noopener"` : ""} aria-label="${esc(p.name)}${p.href ? " case study" : ""}">
        <span class="shot"><img src="${esc(p.img)}" alt="${esc(p.alt)}" loading="lazy"></span>
        <h3>${esc(p.name)}</h3>
      </a>
      <p class="desc">${esc(p.desc).replace(/\*(.+?)\*/g, "<b>$1</b>")}</p>
      ${p.href || p.demo ? `<p class="links">${p.href ? `<a class="btn solid" href="${esc(p.href)}" target="_blank" rel="noopener" aria-label="View ${esc(p.name)} case study">Case study${arrow}</a>` : ""}${p.demo ? `<a class="btn outline" href="${esc(p.demo)}" target="_blank" rel="noopener" aria-label="Try the interactive demo of ${esc(p.name)}">Interactive demo${arrow}</a>` : ""}</p>` : ""}
    </article>`).join("");

  /* "View more" shows the rest and goes away. Coming back from a case study to a project in the rest shows them right away. */
  const rest = [...grid.children].slice(shown);
  const showRest = () => rest.forEach(piece => { piece.hidden = false; });
  if (rest.some(piece => piece.id && "#" + piece.id === location.hash)) showRest();
  else if (rest.length) {
    grid.insertAdjacentHTML("afterend", `<p class="links more"><button class="btn outline" type="button" aria-controls="projects">View more</button></p>`);
    const more = grid.nextElementSibling;
    more.firstElementChild.addEventListener("click", () => {
      showRest();
      more.remove();
      rest[0].querySelector("a").focus({ preventScroll: true });   /* the button had the focus, so hand it to the first new project */
    });
  }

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
