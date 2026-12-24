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

addEventListener("DOMContentLoaded", () => {
  /* More selected work */
  const projects = [
    {
      name: "Bukup",
      img: "assets/images/bukup_app_casestudy.png",
      alt: "Bukup event booking site on a desktop monitor, headline Book moments not just tickets",
      tags: ["Entertainment", "Web"],
      desc: "An event-booking experience built around the moment, not the ticket. Browse concerts, theatre, gaming, food events and meetups by category, and book in a few taps."
    },
    {
      name: "Aimo",
      img: "assets/images/aimo_casestudy.png",
      alt: "Aimo learning app on a tablet: an animated boy asks children to find his elephant friend among four animal cards",
      tags: ["Edtech", "Tablet", "AI"],
      desc: "A voice-first learning companion for children. A friendly animated guide asks questions, and kids answer by speaking or tapping."
    },
    {
      name: "Focus",
      img: "assets/images/focus_app_casestudy.png",
      alt: "Focus app on a phone, showing the New Community screen with members being added",
      tags: ["Technology", "Mobile"],
      desc: "A community app for goal-driven groups, from weight-loss challenges to study circles, with AI chats alongside."
    },
    {
      name: "Temporary groups",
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
      <a href="#work" aria-label="${esc(p.name)}">
        <div class="shot"><img src="${esc(p.img)}" alt="${esc(p.alt)}" loading="lazy"></div>
      </a>
      <div class="meta">
        <ul class="tags">${p.tags.map(t => `<li>${esc(t)}</li>`).join("")}</ul>
        <h3>${esc(p.name)}</h3>
        <p class="desc">${esc(p.desc)}</p>
        ${p.note ? `<p class="note">${esc(p.note)}</p>` : ""}
      </div>
    </article>`).join("");

  document.getElementById("yr").textContent = new Date().getFullYear();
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
