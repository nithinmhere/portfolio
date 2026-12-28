/* Article page. Everything is already drawn in the markup, so without this script, or with
   reduced motion, the page simply shows the finished pictures. */

/* Top bar: underline the part being read */
{
  const links = [...document.querySelectorAll(".topbar nav a")];
  const parts = links.map(link => document.getElementById(link.hash.slice(1)));
  const update = () => {
    const at = parts.filter(part => part.getBoundingClientRect().top < innerHeight * .4).length - 1;
    links.forEach((link, i) => {
      link.classList.toggle("on", i === at);
      if (i === at) link.setAttribute("aria-current", "true");
      else link.removeAttribute("aria-current");
    });
  };
  addEventListener("scroll", update, { passive: true });
  addEventListener("resize", update);
  update();
}

if (!matchMedia("(prefers-reduced-motion: reduce)").matches) {
  document.documentElement.classList.add("moves");

  /* Tiles open and drawings play once, when they come into view. A closed tile is clipped away,
     which an observer counts as out of view, so its parent is watched instead */
  const seen = new IntersectionObserver(entries => entries.forEach(entry => {
    if (!entry.isIntersecting) return;
    const el = entry.target;
    (el.matches(".shift") ? el : el.querySelector(".tile")).classList.add("in");
    seen.unobserve(el);
  }), { threshold: .15 });
  document.querySelectorAll(".article .tile").forEach(tile => seen.observe(tile.parentElement));
  seen.observe(document.querySelector(".shift"));

  /* "Before AI": the canvas gains one layer for each stage of the list that has been reached */
  const canvas = document.querySelector(".d-canvas");
  const layers = [...canvas.querySelectorAll(".d-layer")];
  const rows = [...document.querySelectorAll(".steps > div")];
  const oneColumn = matchMedia("(max-width:900px)");
  let shown = -1, queued = false;

  const update = () => {
    queued = false;
    let stage;
    if (oneColumn.matches) {   /* the canvas sits above the list, so it follows its own way up the screen */
      const { top } = canvas.getBoundingClientRect();
      stage = Math.floor((innerHeight * .8 - top) / (innerHeight * .6) * layers.length);
    } else {
      stage = rows.filter(row => row.getBoundingClientRect().top < innerHeight * .5).length;
    }
    stage = Math.max(1, Math.min(layers.length, stage));
    if (stage === shown) return;
    shown = stage;
    canvas.dataset.stage = stage;
    layers.forEach((layer, i) => layer.classList.toggle("off", i >= stage));
    rows.forEach((row, i) => row.classList.toggle("now", i === stage - 1));
  };
  const queue = () => { if (!queued) { queued = true; requestAnimationFrame(update); } };
  addEventListener("scroll", queue, { passive: true });
  addEventListener("resize", queue);
  update();
}
