/* Document Control case study: interactive demo, top bar and tiles */
{
  const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- Interactive demo ----------
     The button on the tablet points at the demo itself, so without this script
     (or with ctrl/cmd-click) it opens in a new tab instead. */
  const app = document.getElementById("try-app");
  const frame = document.getElementById("try-frame");
  const poster = document.getElementById("try-poster");
  const loader = document.getElementById("try-load");

  const setLoading = on => {
    loader.classList.toggle("on", on);
    loader.firstElementChild.textContent = on ? "Loading the demo" : ""; // read out by screen readers
  };

  const openDemo = event => {
    if (event.ctrlKey || event.metaKey || event.shiftKey) return;
    event.preventDefault();
    const { href } = event.currentTarget;
    frame.hidden = false;
    poster.hidden = true;
    setLoading(true);
    frame.contentWindow.location.replace(href); // replace: the Back button still leaves the page
    frame.focus({ preventScroll: true });
    const fits = app.offsetHeight + 120 < innerHeight; // 120: top bar, bezels and a little air
    app.scrollIntoView({ block: fits ? "end" : "start", behavior: reduceMotion ? "auto" : "smooth" });
  };

  poster.querySelector("a").addEventListener("click", openDemo);
  frame.addEventListener("load", () => setLoading(false));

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
