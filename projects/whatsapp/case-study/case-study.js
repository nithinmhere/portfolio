/* Temporary groups case study: the current section in the menu, the headlines' letters and the smooth scrolling, as on the home page (stars.js),
   and this page's own parts: the violet lines that draw themselves, and the finished group that leaves the list.
   Smooth scrolling needs Lenis (MIT, in the portfolio's assets/vendor/lenis). Without any of this the page still shows everything, standing still. */
(() => {
  "use strict";

  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- Show the current section in the menu ---------- */
  const links = [...document.querySelectorAll(".bar nav a")];
  const onScroll = () => {
    const current = links.findLast(link => document.querySelector(link.hash).getBoundingClientRect().top < innerHeight * .35);
    links.forEach(link => link === current ? link.setAttribute("aria-current", "true") : link.removeAttribute("aria-current"));
  };
  addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  /* ---------- Letters that come into focus ---------- */
  /* Screen readers get the whole sentence; the single letters are only for the eye */
  function splitLetters(el) {
    const sentence = document.createElement("span");
    sentence.className = "sr";
    sentence.textContent = [...el.childNodes].map(node => node.textContent || " ").join("").replace(/\s+/g, " ").trim();   // a <br> counts as a space
    const letters = document.createElement("span");
    letters.setAttribute("aria-hidden", "true");
    let i = 0;
    for (const node of [...el.childNodes]) {
      if (node.nodeType !== Node.TEXT_NODE) { letters.append(node); continue; }
      for (const part of node.data.split(/(\s+)/)) {
        if (!part.trim()) { letters.append(part && " "); continue; }
        const word = document.createElement("span");
        word.className = "word";
        for (const ch of part) {
          const char = document.createElement("span");
          char.className = "char";
          char.textContent = ch;
          char.style.setProperty("--i", i++);
          word.append(char);
        }
        letters.append(word);
      }
    }
    el.style.setProperty("--step", Math.min(40, 1100 / i) + "ms");   // no headline takes more than about a second and a half
    el.replaceChildren(sentence, letters);
  }

  if (!calm && "IntersectionObserver" in window) {
    const whenSeen = (elements, options, show) => {
      const watch = new IntersectionObserver(seen => seen.forEach(entry => {
        if (!entry.isIntersecting) return;
        show(entry.target);
        watch.unobserve(entry.target);
      }), options);
      elements.forEach(el => watch.observe(el));
    };
    const headlines = document.querySelectorAll(".blur-in");
    headlines.forEach(splitLetters);
    whenSeen(headlines, { rootMargin: "0px 0px -10% 0px" }, el => el.classList.add("seen"));
    /* The violet lines wait to be drawn, and the finished group to leave the list */
    const waiting = document.querySelectorAll(".draw, .flow-box, .clears");
    waiting.forEach(el => el.classList.add("waiting"));
    whenSeen(waiting, { threshold: .4 }, el => el.classList.remove("waiting"));
  }

  /* ---------- Smooth scrolling ---------- */
  /* Mouse wheel and in-page links. Touch scrolling stays native, and nothing glides when the visitor prefers reduced motion. */
  const lenis = window.Lenis && !calm
    ? new Lenis({ duration: 2, easing: t => Math.min(1, 1.001 - Math.pow(2, -10 * t)), smoothWheel: true, autoRaf: true })
    : null;
  document.addEventListener("click", e => {
    if (e.defaultPrevented || e.button || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
    const link = e.target.closest('a[href^="#"]');
    const target = link && document.getElementById(link.hash.slice(1));
    if (!target) return;
    e.preventDefault();
    if (location.hash !== link.hash) history.pushState(null, "", link.hash);
    if (!target.hasAttribute("tabindex")) target.setAttribute("tabindex", "-1");
    target.focus({ preventScroll: true });
    if (lenis) lenis.scrollTo(target === document.body ? 0 : target);
    else target.scrollIntoView();
  });
})();
