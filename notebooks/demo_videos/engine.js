// A tiny timeline for the demo videos. Every change is a Web Animation with a start time (seconds),
// so the page plays by itself in a browser, and render.js can jump to any frame to record the video.
// Rule: elements start hidden (class "fx"); animations keep their end state (fill: "forwards").

const stage = document.getElementById("stage");
const $ = (selector) => document.querySelector(selector);

function make(html, parent = stage) {               // add HTML to the stage, return the new element
  const holder = document.createElement("div");
  holder.innerHTML = html.trim();
  const el = holder.firstElementChild;
  parent.appendChild(el);
  return el;
}

function A(el, frames, t, d = 0.5, easing = "cubic-bezier(.2,.8,.2,1)") {
  if (typeof el === "string") el = $(el);
  el.animate(frames, { delay: t * 1000, duration: d * 1000, fill: "forwards", easing });
}
const show = (el, t, d = 0.5, dy = 14) =>
  A(el, [{ opacity: 0, transform: `translateY(${dy}px)` }, { opacity: 1, transform: "none" }], t, d);
const pop = (el, t, d = 0.45) =>
  A(el, [{ opacity: 0, transform: "scale(.6)" }, { opacity: 1, transform: "scale(1.06)", offset: 0.7 },
         { opacity: 1, transform: "scale(1)" }], t, d);
const hide = (el, t, d = 0.35) => A(el, [{ opacity: 1 }, { opacity: 0 }], t, d, "ease-in");
const glow = (el, t, d = 1.4, color = "255,192,0") =>
  A(el, [{ boxShadow: `0 0 0 0 rgba(${color},0)` }, { boxShadow: `0 0 0 10px rgba(${color},.65)`, offset: 0.3 },
         { boxShadow: `0 0 0 0 rgba(${color},0)` }], t, d, "ease-out");
const swap = (oldEl, newEl, t) => { hide(oldEl, t, 0.25); pop(newEl, t + 0.15); };

function where(el) {                                 // an element's box, in stage pixels
  const s = stage.getBoundingClientRect(), r = el.getBoundingClientRect(), k = s.width / 1920;
  return { x: (r.left - s.left) / k, y: (r.top - s.top) / k, w: r.width / k, h: r.height / k };
}
const middle = (el) => { const b = where(el); return { x: b.x + b.w / 2, y: b.y + b.h / 2 }; };

// JSON with colours. ⟦ … ⟧ marks a part to point at (amber), ⟪ … ⟫ a bad part (red).
function hl(line) {
  const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  const cut = line.search(/(^\s*|\s\s)(#|\/\/) /);            // a comment: "# …" or "// …"
  const body = cut < 0 ? line : line.slice(0, cut), note = cut < 0 ? "" : line.slice(cut);
  const coloured = esc(body).replace(/"(?:[^"\\]|\\.)*"(\s*:)?|\b(?:true|false|null|True|False|None)\b|-?\b\d+(?:\.\d+)?\b/g,
    (m, colon) => `<span class="${m[0] === '"' ? (colon ? "k" : "s") : "n"}">${m}</span>`);
  return (coloured + (note ? `<span class="c">${esc(note)}</span>` : ""))
    .replace(/⟦/g, '<span class="p">').replace(/⟧/g, "</span>")
    .replace(/⟪/g, '<span class="bad">').replace(/⟫/g, "</span>")
    .replace(/✓(.*)$/, '<span class="ok">✓$1</span>');
}

// A code panel: lines appear one by one from t, and the panel leaves at tEnd.
function code(box, title, lines, t, tEnd, step = 0.09) {
  const el = make(`<div class="code fx" style="left:${box[0]}px;top:${box[1]}px;width:${box[2]}px;height:${box[3]}px"></div>`);
  if (title) make(`<div class="ttl">${title}</div>`, el);
  const rows = lines.map((line) => make(`<div class="ln">${hl(line) || " "}</div>`, el));
  show(el, t, 0.4, 8);
  rows.forEach((row, i) => A(row, [{ opacity: 0, transform: "translateX(-10px)" }, { opacity: 1, transform: "none" }],
                              t + 0.3 + i * step, 0.3));
  if (tEnd) hide(el, tEnd);
  return { el, rows };
}

// A message flying along the wire from x0 to x1 (x1 < x0 flies back).
function packet(label, t, y, x0, x1, cls = "", d = 1.3) {
  const el = make(`<div class="packet fx ${cls}" style="top:${y}px">${label}</div>`);
  const w = el.offsetWidth;
  A(el, [{ opacity: 0, transform: `translateX(${x0 - w / 2}px) scale(.8)` },
         { opacity: 1, transform: `translateX(${x0 - w / 2 + (x1 - x0) * 0.12}px) scale(1)`, offset: 0.15 },
         { opacity: 1, transform: `translateX(${x1 - w / 2 - (x1 - x0) * 0.1}px) scale(1)`, offset: 0.85 },
         { opacity: 0, transform: `translateX(${x1 - w / 2}px) scale(.8)` }], t, d, "ease-in-out");
  return el;
}

// A small chip carrying a value from one element to another.
function fly(text, fromEl, toEl, t, d = 0.9, style = "") {
  const a = middle(fromEl), b = middle(toEl);
  const el = make(`<div class="fly fx" style="${style}">${text}</div>`);
  const w = el.offsetWidth, h = el.offsetHeight;
  const at = (p, s = 1) => `translate(${p.x - w / 2}px, ${p.y - h / 2}px) scale(${s})`;
  A(el, [{ opacity: 0, transform: at(a, 0.7) }, { opacity: 1, transform: at(a, 1.1), offset: 0.2 },
         { opacity: 1, transform: at(b, 1), offset: 0.85 }, { opacity: 0, transform: at(b, 0.8) }], t, d, "ease-in-out");
  return el;
}

// The mouse pointer: moveTo(x, y, t) glides there, click(t) shows a ripple.
const pointer = { x: 1900, y: 1100 };
let cursorEl = null;
function cursorAt(x, y, t) {
  cursorEl = make(`<svg class="cursor fx" viewBox="0 0 24 24"><path d="M4 2 L4 20 L9 15 L12.5 22 L15.5 20.5 L12 13.8 L19 13.8 Z"
    fill="#1d1b2e" stroke="#fff" stroke-width="1.5" stroke-linejoin="round"/></svg>`);
  Object.assign(pointer, { x, y });
  A(cursorEl, [{ opacity: 0, transform: `translate(${x}px,${y}px)` }, { opacity: 1, transform: `translate(${x}px,${y}px)` }], t, 0.3);
}
function moveTo(x, y, t, d = 1) {
  A(cursorEl, [{ opacity: 1, transform: `translate(${pointer.x}px,${pointer.y}px)` },
               { opacity: 1, transform: `translate(${x}px,${y}px)` }], t, d, "cubic-bezier(.5,0,.2,1)");
  Object.assign(pointer, { x, y });
}
function click(t) {
  const r = make(`<div class="ripple fx" style="left:${pointer.x - 30 + 6}px;top:${pointer.y - 30 + 6}px"></div>`);
  A(r, [{ opacity: 1, transform: "scale(.2)" }, { opacity: 0, transform: "scale(1.4)" }], t, 0.6, "ease-out");
}
const cursorOff = (t) => hide(cursorEl, t);

// One scene: header, notebook cell and caption, shown from t0 and gone at t1.
function scene({ t0, t1, chip, title, cell, caption }) {
  const items = [
    make(`<div class="head fx"><span class="chip">${chip}</span><span class="htitle">${title}</span></div>`),
    cell && make(`<div class="cellref fx">${cell}</div>`),
    caption && make(`<div class="cap fx"><span>${caption}</span></div>`),
  ].filter(Boolean);
  items.forEach((el, i) => { show(el, t0 + i * 0.15, 0.5, 10); if (t1) hide(el, t1 - 0.35); });
}

// Play: in a normal browser it simply runs (click to replay). render.js calls window.__seek(t) per frame.
function start(duration) {
  window.DURATION = duration;
  const fit = () => { stage.style.transform = `scale(${Math.min(innerWidth / 1920, innerHeight / 1080)})`; };
  fit(); addEventListener("resize", fit);
  window.__seek = (t) => document.getAnimations().forEach((a) => { a.pause(); a.currentTime = t * 1000; });
  if (location.search.includes("render")) { window.__seek(0); return; }
  addEventListener("click", () => document.getAnimations().forEach((a) => { a.currentTime = 0; a.play(); }));
}
