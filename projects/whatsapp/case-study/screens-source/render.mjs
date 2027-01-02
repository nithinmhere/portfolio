/* Exports the pictures drawn in screens.html: the six phone screens, the case study's cover, and the hand photo on white in two sizes.
   Needs Node 22 or newer, Google Chrome and an internet connection (the fonts come from Google Fonts).
     node projects/whatsapp/case-study/screens-source/render.mjs
   Add file names to export only those: render.mjs cover chats
   If Chrome is somewhere else, set CHROME to its path. */
import { spawn } from "node:child_process";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

const chrome = process.env.CHROME || {
  win32: "C:/Program Files/Google/Chrome/Application/chrome.exe",
  darwin: "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
}[process.platform] || "google-chrome";

const page = new URL("screens.html", import.meta.url).href;
const images = new URL("../images/", import.meta.url);
const phone = { width: 488, height: 920, scale: 1.75 };
const names = process.argv.slice(2);
const jobs = [
  ...["chats", "select-contact", "members", "group-type", "lifespan", "created"].map(name => ({ query: "only=" + name, to: new URL(name + ".webp", images), ...phone })),
  { query: "photo=cover&wide", to: new URL("cover.webp", images), width: 2680, height: 1508, scale: 1 },
  { query: "photo=cover", to: new URL("cover-hand.webp", images), width: 1420, height: 1683, scale: 1 },
  { query: "photo=home", to: new URL("../../../../assets/images/whatsapp_casestudy.png", import.meta.url), width: 1328, height: 900, scale: 1 }
].filter(job => !names.length || names.includes(job.to.pathname.split("/").pop().replace(/\.\w+$/, "")));

const profile = await mkdtemp(join(tmpdir(), "screens-"));
const browser = spawn(chrome, ["--headless=new", "--no-first-run", "--remote-debugging-port=0", "--user-data-dir=" + profile, "about:blank"], { stdio: ["ignore", "ignore", "pipe"] });
const limit = setTimeout(() => { console.error("Gave up after a minute"); browser.kill(); process.exit(1); }, 60000);
try {
  const port = await new Promise((found, failed) => {
    let log = "";
    browser.on("error", failed);
    browser.on("exit", () => failed(new Error("Chrome closed before it was ready\n" + log)));
    browser.stderr.on("data", data => { log += data; const m = log.match(/127\.0\.0\.1:(\d+)/); if (m) found(m[1]); });
  });

  const tab = (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find(target => target.type === "page");
  const socket = new WebSocket(tab.webSocketDebuggerUrl);
  await new Promise(opened => { socket.onopen = opened; });
  let id = 0, loaded;
  const waiting = new Map();
  socket.onmessage = ({ data }) => {
    const m = JSON.parse(data);
    if (m.method === "Page.loadEventFired") loaded?.();
    if (!waiting.has(m.id)) return;
    const [done, failed] = waiting.get(m.id);
    waiting.delete(m.id);
    m.error || m.result.exceptionDetails ? failed(new Error(JSON.stringify(m.error || m.result.exceptionDetails))) : done(m.result);
  };
  const send = (method, params = {}) => new Promise((done, failed) => { waiting.set(++id, [done, failed]); socket.send(JSON.stringify({ id, method, params })); });
  await send("Page.enable");
  await send("Emulation.setDefaultBackgroundColorOverride", { color: { r: 0, g: 0, b: 0, a: 0 } });

  /* One after the other: Chrome doesn't draw tabs that are in the background */
  for (const job of jobs) {
    await send("Emulation.setDeviceMetricsOverride", { width: job.width, height: job.height, deviceScaleFactor: job.scale, mobile: false });
    const load = new Promise(done => { loaded = done; });
    await send("Page.navigate", { url: page + "?" + job.query });
    await load;
    await send("Runtime.evaluate", { expression: "ready", awaitPromise: true });
    const { data } = await send("Page.captureScreenshot", job.to.pathname.endsWith(".png") ? { format: "png" } : { format: "webp", quality: 92 });
    await writeFile(job.to, Buffer.from(data, "base64"));
    console.log("saved", decodeURIComponent(job.to.pathname.split("/").pop()));
  }
  socket.close();
} finally {
  clearTimeout(limit);
  const closed = new Promise(done => browser.once("exit", done));
  if (browser.exitCode === null && browser.kill()) await closed;
  await rm(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }).catch(() => {});
}
