/* Temporary groups case study: top bar and tiles, as in the Document Control case study */
{
  /* ---------- Underline the current section in the top bar ---------- */
  const links = [...document.querySelectorAll("#topbar nav a")];
  const onScroll = () => {
    const current = links.findLast(link => document.querySelector(link.hash).getBoundingClientRect().top < innerHeight * .35);
    links.forEach(link => link.classList.toggle("on", link === current));
  };
  addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  /* ---------- Tiles open the first time they come into view, as on the home page ---------- */
  const tiles = document.querySelectorAll(".tile");
  if ("IntersectionObserver" in window) {
    const watch = new IntersectionObserver(seen => seen.forEach(entry => {
      if (!entry.isIntersecting) return;
      entry.target.querySelector(".tile").classList.add("seen");
      watch.unobserve(entry.target);
    }), { threshold: .1 });
    tiles.forEach(tile => watch.observe(tile.parentElement)); // the tile itself is clipped to nothing until it opens
  } else {
    tiles.forEach(tile => tile.classList.add("seen"));
  }
}
