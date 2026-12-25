/* Document Control case study: working demo, top bar and scroll effects */
{
  const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- Working demo ----------
     The task links point at the demo itself, so without this script (or with ctrl/cmd-click)
     they open it in a new tab instead. "Explore the full module" (.try-main) always does. */
  const app = document.getElementById("try-app");
  const frame = document.getElementById("try-frame");
  const poster = document.getElementById("try-poster");
  const loader = document.getElementById("try-load");
  const tasks = [...document.querySelectorAll("#try-tasks a:not(.try-main)")];

  const setLoading = on => {
    loader.classList.toggle("on", on);
    loader.firstElementChild.textContent = on ? "Loading the demo" : ""; // read out by screen readers
  };

  const openTask = event => {
    if (event.ctrlKey || event.metaKey || event.shiftKey) return;
    event.preventDefault();
    const { href } = event.currentTarget;
    frame.hidden = false;
    poster.hidden = true;
    setLoading(true);
    frame.contentWindow.location.replace(href); // replace: the Back button still leaves the page
    document.getElementById("try-full").href = href;
    tasks.forEach(task => task.href === href ? task.setAttribute("aria-current", "true") : task.removeAttribute("aria-current"));
    frame.focus({ preventScroll: true });
    const fits = app.offsetHeight + 120 < innerHeight; // 120: top bar, bezels and a little air
    app.scrollIntoView({ block: fits ? "end" : "start", behavior: reduceMotion ? "auto" : "smooth" });
  };

  [...tasks, poster.querySelector("a")].forEach(link => link.addEventListener("click", openTask));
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
