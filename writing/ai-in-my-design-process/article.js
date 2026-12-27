/* Moves the drawings on the article page. Everything is already drawn in the markup, so without
   this script, or with reduced motion, the page simply shows the finished pictures. */
if (!matchMedia("(prefers-reduced-motion: reduce)").matches) {
  document.documentElement.classList.add("moves");

  /* Each drawing plays once, when it comes into view */
  const seen = new IntersectionObserver(entries => entries.forEach(entry => {
    if (!entry.isIntersecting) return;
    entry.target.classList.add("in");
    seen.unobserve(entry.target);
  }), { threshold: .35 });
  document.querySelectorAll(".d-rounds svg, .band .cycle, .d-shift, .closing").forEach(el => seen.observe(el));

  /* "Before AI": the canvas gains one layer for each stage of the list that has been reached */
  const canvas = document.querySelector(".d-canvas");
  const layers = [...canvas.querySelectorAll(".d-layer")];
  const rows = [...document.querySelectorAll(".prose .stages > div")];
  const oneColumn = matchMedia("(max-width:880px)");
  let shown = -1, queued = false;

  const update = () => {
    queued = false;
    let stage;
    if (oneColumn.matches) {   /* the canvas sits above the list, so it follows its own way up the screen */
      const { top } = canvas.getBoundingClientRect();
      stage = Math.floor((innerHeight * .8 - top) / (innerHeight * .6) * layers.length);
    } else {
      stage = rows.filter(row => row.getBoundingClientRect().top < innerHeight * .62).length;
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
