# Design Control walkthrough

A self-contained, cursor-free "screen recording" of the Design Control app, built in plain HTML, CSS and JavaScript. No build step and no dependencies.

## Files

| File | What it is |
| --- | --- |
| `index.html` | Standalone page. Open it directly, or embed it with an `<iframe>`. |
| `dc-demo.css` | All styles, scoped under `.dcd` so they don't leak into the host page. |
| `dc-demo.js` | Builds the UI into every `[data-dc-demo]` element and runs the player. |

## Use it

**As an iframe (simplest, fully isolated):**

```html
<iframe src="design-control-demo/index.html" title="Design Control walkthrough" style="width:100%;border:0"></iframe>
```

Inside an iframe the page posts its height to the parent as
`{ type: "dc-demo:height", height }`. Listen for it to size the frame:

```js
addEventListener("message", e => {
  const f = document.querySelector("iframe");
  if (e.source === f.contentWindow && e.data?.type === "dc-demo:height") f.style.height = e.data.height + "px";
});
```

**Inline in any page:**

```html
<link rel="stylesheet" href="design-control-demo/dc-demo.css">
<div data-dc-demo></div>
<script src="design-control-demo/dc-demo.js"></script>
```

Fonts: the component uses Geist and Instrument Sans when the page loads them, and falls back to system fonts otherwise.

## Controls

- Plays when scrolled into view, pauses when out of view, and loops.
- Play/pause button and one progress bar per step; click a step to jump to it.
- With "reduce motion" turned on, it doesn't autoplay: each step shows as a still frame.
- From script: `element.dcDemo.show(i)`, `.play()`, `.pause()`.

## The story

1. Phases — sidebar statuses fill in.
2. Requirements — design inputs appear.
3. Submit — the design owner submits for review; records lock.
4. Raise a flag — a reviewer flags REQ-001. Reviewers can't resolve flags.
5. Reviews in — all four reviewers confirm; the open flag blocks the gate.
6. Reopen — only the project manager reopens the gate; records unlock.
7. Resolve — the design owner fixes the input and resolves the flag.
8. Gate passed — resubmitted, confirmed 4 of 4, next phase opens.
9. Traceability — links and gaps across outputs, verification, validation, risk.
10. Audit log — every step recorded.

All names, times and records are demo data.
