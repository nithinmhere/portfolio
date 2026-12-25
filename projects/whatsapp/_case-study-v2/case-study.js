/* Runs the page like a temporary group: one lifespan setting drives the timer, the demo and the ending. */
const root = document.documentElement;
root.classList.add("js");
const $ = id => document.getElementById(id);
const form = document.querySelector(".dialog");
const ring = document.querySelector(".ring");
const isPermanent = () => form.elements.type.value === "permanent";
const span = () => Number(form.elements.span.value);
const links = [...document.querySelectorAll(".chats a")];
const sections = links.map(a => document.querySelector(a.hash));
const days = n => `${n} ${n === 1 ? "day" : "days"}`;

/* The time left follows the scroll position, from the full lifespan at the top to zero at the end */
function tick() {
  const max = root.scrollHeight - innerHeight;
  const p = max > 0 ? Math.min(1, Math.max(0, scrollY / max)) : 0;
  const left = p > .995 ? 0 : Math.ceil(span() * (1 - p));
  ring.style.setProperty("--p", p.toFixed(4));
  const text = isPermanent() ? "Permanent group" : left ? `${days(left)} left` : "Time is up";
  if ($("left").textContent !== text) $("left").textContent = text;

  /* Chat list: highlight the last section to pass mid-screen, and clear its unread dot */
  const current = sections.findLastIndex(s => s.getBoundingClientRect().top < innerHeight / 2);
  links.forEach((a, i) => {
    a.classList.toggle("on", i === current);
    if (i === current) { a.classList.add("read"); a.setAttribute("aria-current", "true"); }
    else a.removeAttribute("aria-current");
  });
}

function update() {
  const perm = isPermanent(), n = span();
  root.classList.toggle("permanent", perm);
  $("spans").disabled = perm;
  document.querySelectorAll("[data-span]").forEach(el => { el.textContent = days(n); });
  const end = new Date();
  end.setDate(end.getDate() + n);
  $("r-label").textContent = perm ? "This group would be deleted" : "Created today, this group would be deleted on";
  $("r-date").textContent = perm ? "Never" : end.toLocaleDateString("en", { month: "short", day: "numeric" });
  $("r-msg").textContent = perm
    ? "This group chat is permanent. You can make a group temporary when you create it."
    : `The lifetime of this group chat is set to ${days(n)}. Afterward, all messages and this group will be deleted.`;
  $("e-msg").textContent = perm
    ? "You made this group permanent. It stays in the chat list like any other group."
    : `The ${days(n)} are up. In the app, this group would now be deleted and every member notified.`;
  $("keep").textContent = perm ? "Make it temporary again" : "Make this group permanent";
  tick();
}

form.addEventListener("change", update);
form.addEventListener("submit", e => e.preventDefault());
$("keep").hidden = false;
$("keep").addEventListener("click", () => {
  form.elements.type.value = isPermanent() ? "temporary" : "permanent";
  update();
});
addEventListener("scroll", tick, { passive: true });
addEventListener("resize", tick);
update();
