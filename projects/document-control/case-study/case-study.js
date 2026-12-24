/* Document Control case study: working demo, top bar and scroll effects */
{
  const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- Working demo ----------
     The start links point at the demo itself, so without this script (or with ctrl/cmd-click)
     they open it in a new tab instead. */
  const frame = document.getElementById("demo-frame");
  const start = document.getElementById("demo-start");
  start.addEventListener("click", event => {
    const link = event.target.closest("a");
    if (!link || event.ctrlKey || event.metaKey || event.shiftKey) return;
    event.preventDefault();
    frame.src = link.href;
    frame.hidden = false;
    start.hidden = true;
    frame.focus({ preventScroll: true });
    // Bring the whole app into view, below the sticky top bar.
    document.getElementById("demo-app").scrollIntoView({ block: "end", behavior: reduceMotion ? "auto" : "smooth" });
  });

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
