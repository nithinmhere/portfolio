/* Focus case study: top bar and tiles, interview drawings, wireframe slider and the dark mode switch */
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

  /* The optional branch of the user flow draws itself when it comes into view */
  const flow = document.querySelector(".flow-box");
  if ("IntersectionObserver" in window) new IntersectionObserver(([entry], watch) => {
    if (!entry.isIntersecting) return;
    flow.classList.add("seen");
    watch.disconnect();
  }, { threshold: .4 }).observe(flow);
  else flow.classList.add("seen");

  /* ---------- Interviews: the drawing follows the question being read ---------- */
  const drawing = document.querySelector(".asks svg");
  const pictures = [...drawing.querySelectorAll(".q")], questions = [...document.querySelectorAll(".questions li")];
  const oneColumn = matchMedia("(max-width: 900px)");
  const follow = () => {
    let at;
    if (oneColumn.matches) {   // the drawing sits above the list there, so it follows its own way up the screen
      const { top } = drawing.getBoundingClientRect();
      at = Math.floor((innerHeight * .75 - top) / (innerHeight * .7) * pictures.length);
    } else at = questions.filter(row => row.getBoundingClientRect().top < innerHeight * .55).length - 1;
    at = Math.max(0, Math.min(pictures.length - 1, at));
    pictures.forEach((picture, i) => picture.classList.toggle("on", i === at));
  };
  addEventListener("scroll", follow, { passive: true });
  addEventListener("resize", follow);
  follow();

  /* ---------- Wireframes: drag to uncover the final screen ---------- */
  document.querySelectorAll(".cmp input").forEach(range => range.addEventListener("input", () => {
    range.parentElement.classList.add("held");
    range.parentElement.style.setProperty("--cut", range.value + "%");
  }));

  /* ---------- Dark mode switch ---------- */
  const mode = document.querySelector(".switch");
  mode.addEventListener("click", () => {
    const dark = mode.getAttribute("aria-checked") !== "true";
    mode.setAttribute("aria-checked", dark);
    document.getElementById("modes").classList.toggle("day", !dark);
  });
}
