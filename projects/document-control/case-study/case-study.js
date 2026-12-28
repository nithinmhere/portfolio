/* Document Control case study: interactive demo, top bar and scroll effects */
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

  /* ---------- Top bar: background, reading progress and current section ---------- */
  const topbar = document.getElementById("topbar");
  const progress = document.getElementById("progress");
  const links = [...topbar.querySelectorAll(".topnav a")];
  const onScroll = () => {
    const page = document.documentElement;
    const max = page.scrollHeight - page.clientHeight;
    progress.style.width = `${max > 0 ? (page.scrollTop / max) * 100 : 0}%`;
    topbar.classList.toggle("scrolled", page.scrollTop > 8);
    const current = links.findLast(link => document.querySelector(link.hash).getBoundingClientRect().top < innerHeight * .35);
    links.forEach(link => link.classList.toggle("on", link === current));
  };
  addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  /* ---------- Reveal on scroll ---------- */
  const reveals = document.querySelectorAll(".reveal");
  if (reduceMotion || !("IntersectionObserver" in window)) {
    reveals.forEach(el => el.classList.add("in"));
  } else {
    const observer = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        entry.target.classList.add("in");
        observer.unobserve(entry.target);
      }
    }, { threshold: .1, rootMargin: "0px 0px -40px 0px" });
    reveals.forEach(el => observer.observe(el));
  }
}
