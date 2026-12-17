/* Beyond the Chat Box: deck engine + interactive explainers.
   Plain JavaScript, no dependencies. Every demo is a simulation, so the deck works offline. */
(() => {
  "use strict";
  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };

  /* ================= icons ================= */
  const P = {
    grid: '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
    expand: '<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>',
    moon: '<path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
    zap: '<path d="M13 2 4 14h7l-1 8 9-12h-7z"/>',
    layout: '<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 9h18M9 21V9"/>',
    chat: '<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    text: '<path d="M4 6h16M4 10h16M4 14h16M4 18h10"/>',
    pause: '<rect x="6" y="4" width="4" height="16" rx="1"/><rect x="14" y="4" width="4" height="16" rx="1"/>',
    unlink: '<path d="M9 17H7a5 5 0 0 1 0-10h2M15 7h2a5 5 0 0 1 4 8M8 12h3M3 3l18 18"/>',
    spark: '<path d="M12 3l1.8 4.7 4.7 1.8-4.7 1.8L12 16l-1.8-4.7L5.5 9.5l4.7-1.8z"/><path d="M19 15l.7 1.8 1.8.7-1.8.7L19 20l-.7-1.8-1.8-.7 1.8-.7z"/>',
    tool: '<path d="M14.7 6.3a4 4 0 0 0-5.4 5.4L3 18l3 3 6.3-6.3a4 4 0 0 0 5.4-5.4l-2.5 2.5-2.4-.6-.6-2.4z"/>',
    users: '<circle cx="9" cy="8" r="3.5"/><path d="M2 20c0-3.5 3-5.5 7-5.5s7 2 7 5.5M16 4.5a3.5 3.5 0 0 1 0 7M22 20c0-3-1.8-5-4.5-5.4"/>',
    user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 4-6 8-6s8 2 8 6"/>',
    building: '<rect x="4" y="3" width="16" height="18" rx="1.5"/><path d="M9 7h1M14 7h1M9 11h1M14 11h1M9 15h1M14 15h1M10 21v-3h4v3"/>',
    monitor: '<rect x="2" y="3" width="20" height="14" rx="2"/><path d="M8 21h8M12 17v4"/>',
    eye: '<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
    sync: '<path d="M21 12a9 9 0 0 1-15.5 6.3L3 16M3 12a9 9 0 0 1 15.5-6.3L21 8M21 3v5h-5M3 21v-5h5"/>',
    check: '<circle cx="12" cy="12" r="9"/><path d="m8 12 3 3 5-6"/>',
    play: '<path d="M7 4l13 8-13 8z"/>',
    code: '<path d="m8 7-5 5 5 5M16 7l5 5-5 5"/>',
    out: '<path d="M7 17 17 7M8 7h9v9"/>',
    file: '<path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z"/><path d="M14 3v6h6M10 13l-2 2 2 2M14 13l2 2-2 2"/>',
    boxes: '<rect x="3" y="3" width="8" height="8" rx="1.5"/><rect x="13" y="3" width="8" height="8" rx="1.5"/><rect x="3" y="13" width="8" height="8" rx="1.5"/><rect x="13" y="13" width="8" height="8" rx="1.5"/>',
    arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>',
    left: '<path d="M19 12H5M11 6l-6 6 6 6"/>',
    swap: '<path d="M4 9h16l-4-4M20 15H4l4 4"/>',
    shield: '<path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z"/><path d="m9 12 2 2 4-4"/>',
    brush: '<path d="M18 3l3 3-9 9-3-3zM9 12l-3 3c-2 0-3 1.5-3 4 2.5 0 4-1 4-3l3-3"/>',
    devices: '<rect x="2" y="4" width="14" height="11" rx="1.5"/><rect x="17" y="8" width="5" height="12" rx="1"/><path d="M6 19h7"/>',
    plus: '<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M12 8v8M8 12h8"/>',
    database: '<ellipse cx="12" cy="5" rx="8" ry="3"/><path d="M4 5v14c0 1.7 3.6 3 8 3s8-1.3 8-3V5M4 12c0 1.7 3.6 3 8 3s8-1.3 8-3"/>',
    pin: '<path d="M12 21s-7-6.5-7-12a7 7 0 0 1 14 0c0 5.5-7 12-7 12z"/><circle cx="12" cy="9" r="2.5"/>',
    thermo: '<path d="M10 4a2 2 0 0 1 4 0v10a4 4 0 1 1-4 0z"/><path d="M12 9v6"/>',
    x: '<path d="M6 6l12 12M18 6 6 18"/>',
    reset: '<path d="M3 12a9 9 0 1 0 3-6.7L3 8M3 3v5h5"/>',
    send: '<path d="M22 2 11 13M22 2l-7 20-4-9-9-4z"/>',
    layers: '<path d="m12 3 9 5-9 5-9-5z"/><path d="m3 13 9 5 9-5"/>',
    plug: '<path d="M9 2v6M15 2v6M6 8h12v4a6 6 0 0 1-12 0zM12 18v4"/>',
    server: '<rect x="3" y="3" width="18" height="7" rx="2"/><rect x="3" y="14" width="18" height="7" rx="2"/><path d="M7 6.5h.01M7 17.5h.01"/>',
    globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/>',
    wire: '<path d="M3 12h4l3-7 4 14 3-7h4"/>',
    ticket: '<path d="M3 8a2 2 0 0 0 2-2h14a2 2 0 0 0 2 2v8a2 2 0 0 0-2 2H5a2 2 0 0 0-2-2z"/><path d="M13 6v2M13 11v2M13 16v2"/>',
    film: '<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M7 3v18M17 3v18M3 8h4M3 16h4M17 8h4M17 16h4"/>',
    calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',
    seat: '<path d="M6 11V6a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v5"/><rect x="4" y="11" width="16" height="5" rx="1"/><path d="M6 16v4M18 16v4"/>',
    cup: '<path d="M6 9h12l-1.5 12h-9z"/><path d="M8 9a2 2 0 1 1 3-2 2 2 0 1 1 3 0 2 2 0 1 1 3 2"/>',
    tag: '<path d="M3 12V4h8l10 10-8 8z"/><circle cx="7.5" cy="7.5" r="1.5"/>',
    card: '<rect x="2" y="5" width="20" height="14" rx="2"/><path d="M2 10h20M6 15h4"/>',
    home: '<path d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z"/>',
    list: '<path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/>',
    link: '<path d="M10 14a5 5 0 0 0 7 0l3-3a5 5 0 0 0-7-7l-1 1M14 10a5 5 0 0 0-7 0l-3 3a5 5 0 0 0 7 7l1-1"/>',
    cursor: '<path d="M4 4l7 17 2.5-7.5L21 11z"/>',
    pen: '<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M13 7l4 4"/>',
  };
  const svgIcon = (n) => `<svg viewBox="0 0 24 24" aria-hidden="true">${P[n] || ""}</svg>`;
  const ic = (n, cls = "") => `<i class="ic ${cls}">${svgIcon(n)}</i>`;
  const paint = (root = document) => root.querySelectorAll("i.ic[data-i]").forEach((i) => { i.innerHTML = svgIcon(i.dataset.i); i.removeAttribute("data-i"); });
  paint();

  /* ================= stage, theme, live badge ================= */
  const deck = $("deck");
  function fit() { const s = Math.min(innerWidth / 1600, innerHeight / 900) * (document.fullscreenElement ? 1 : 0.97); deck.style.transform = `translate(-50%, -50%) scale(${s})`; }
  addEventListener("resize", fit); document.addEventListener("fullscreenchange", fit); fit();

  const themeIcon = () => { $("btn-theme").innerHTML = ic(document.documentElement.dataset.theme === "light" ? "moon" : "sun"); };
  function toggleTheme() {
    const t = document.documentElement.dataset.theme === "light" ? "dark" : "light";
    document.documentElement.dataset.theme = t;
    try { localStorage.setItem("deck-theme", t); } catch (e) { /* private mode: fine */ }
    themeIcon(); emit("STATE_DELTA", `/theme → ${t}`);
  }
  $("btn-theme").onclick = toggleTheme; themeIcon();

  let evCount = 0;
  /** The deck narrates itself as AG-UI events (bottom-left toast + top-right counter). */
  function emit(type, text) {
    evCount++; $("ev-count").textContent = evCount;
    $("toast-ev").textContent = type; $("toast-txt").textContent = text;
    const t = $("toast"); t.classList.remove("pop"); void t.offsetWidth; t.classList.add("pop");
  }

  /* ================= deck engine ================= */
  const slides = [...document.querySelectorAll(".slide")];
  let current = 0;
  $("rail-total").textContent = `/ ${String(slides.length).padStart(2, "0")}`;
  function go(i) {
    i = Math.max(0, Math.min(slides.length - 1, i));
    const changed = i !== current;
    slides.forEach((s, k) => { s.classList.toggle("active", k === i); s.classList.toggle("past", k < i); });
    current = i;
    $("rail-num").textContent = String(i + 1).padStart(2, "0");
    $("progress").style.width = `${((i + 1) / slides.length) * 1504}px`;
    $("btn-prev").disabled = i === 0; $("btn-next").disabled = i === slides.length - 1;
    if (location.hash !== `#/${i + 1}`) history.replaceState(null, "", `#/${i + 1}`);
    document.title = `${slides[i].dataset.label} · AG-UI & A2UI`;
    if (changed) emit("STATE_DELTA", `/slide → ${i + 1} · ${slides[i].dataset.label}`);
    hooks[i]?.();
  }
  const hooks = {};
  const onEnter = (label, fn) => { const i = slides.findIndex((s) => s.dataset.label === label); if (i >= 0) hooks[i] = fn; };
  const anchor = (a) => slides.findIndex((s) => s.dataset.anchor === a);
  $("btn-prev").onclick = () => go(current - 1);
  $("btn-next").onclick = () => go(current + 1);
  const toggleFull = () => (document.fullscreenElement ? document.exitFullscreen?.() : document.documentElement.requestFullscreen?.().catch(() => {}));
  $("btn-full").onclick = toggleFull;

  const ov = $("overview");
  slides.forEach((s, i) => {
    const b = el("button", "ov-item", `<small>${String(i + 1).padStart(2, "0")}</small><span>${esc(s.dataset.label)}</span>`);
    b.onclick = () => { ov.classList.remove("open"); go(i); };
    $("ov-grid").append(b);
  });
  const openOv = () => { [...$("ov-grid").children].forEach((b, i) => b.classList.toggle("cur", i === current)); ov.classList.add("open"); };
  $("btn-overview").onclick = openOv; $("ov-close").onclick = () => ov.classList.remove("open");

  document.addEventListener("keydown", (e) => {
    const t = e.target;
    if (t.matches?.("input, select, textarea") || e.metaKey || e.ctrlKey || e.altKey) return;
    const k = e.key;
    if (k === "Escape") return ov.classList.remove("open");
    if (k === "o" || k === "O") return ov.classList.contains("open") ? ov.classList.remove("open") : openOv();
    if (k === "f" || k === "F") return toggleFull();
    if (k === "t" || k === "T") return toggleTheme();
    if (ov.classList.contains("open")) return;
    if (k === "ArrowRight" || k === "PageDown" || (k === " " && !t.matches?.("button"))) { e.preventDefault(); go(current + 1); }
    else if (k === "ArrowLeft" || k === "PageUp") { e.preventDefault(); go(current - 1); }
    else if (k === "Home") go(0); else if (k === "End") go(slides.length - 1);
  });
  let touch = null;
  document.addEventListener("touchstart", (e) => { touch = [e.touches[0].clientX, e.touches[0].clientY]; }, { passive: true });
  document.addEventListener("touchend", (e) => {
    if (!touch) return;
    const dx = e.changedTouches[0].clientX - touch[0], dy = e.changedTouches[0].clientY - touch[1];
    if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.6 && !e.target.closest("input")) go(current + (dx < 0 ? 1 : -1));
    touch = null;
  });
  addEventListener("hashchange", () => { const n = parseInt(location.hash.slice(2), 10); if (n && n - 1 !== current) go(n - 1); });

  /* ================= agenda ================= */
  [["01", "The problem", "clock", "problem", "", "Why one text box is not enough"],
   ["02", "AG-UI", "zap", "agui", "c", "The live line between your app and the agent"],
   ["03", "A2UI", "layout", "a2ui", "v", "Screens sent as safe data, never as code"],
   ["04", "Architecture", "server", "arch", "c", "Every part, and how one message travels"],
   ["05", "Case study", "ticket", "case", "v", "CineBook: a ticket booked in one chat"]].forEach(([n, t, i, a, c, d]) => {
    const b = el("button", "glass pad card-t hover-lift stop", `<span class="num">${n}</span><div class="tile ${c}" style="width:76px;height:76px">${ic(i, "xl")}</div><div><h3>${t}</h3><p style="margin-top:8px">${d}</p></div><span class="go">Jump in ${ic("arrow", "sm")}</span>`);
    b.onclick = () => go(anchor(a));
    $("agenda").append(b);
  });

  /* ================= protocol map ================= */
  const ORBIT = {
    mcp: ["tool", "", "MCP · Model Context Protocol", "Anthropic · 2024", "Connects an agent to <b>tools and data</b>: files, databases, APIs.", "the agent's toolbox"],
    a2a: ["users", "", "A2A · Agent2Agent", "Google · 2025", "Lets one agent <b>hand a task to another</b> agent, even one built differently.", "colleagues passing work"],
    agui: ["zap", "c", "AG-UI · Agent–User Interaction", "CopilotKit · 2025", "Connects an agent to <b>the app a person is using</b>, live, while it works.", "a phone call, not a letter"],
    a2ui: ["layout", "v", "A2UI · Agent-to-User Interface", "Google · 2025", "Describes <b>what the screen should show</b>, as safe data the app draws itself.", "flat-pack instructions"],
  };
  function showOrbit(k) {
    document.querySelectorAll("#orbit .node").forEach((n) => n.classList.toggle("on", n.dataset.k === k));
    const [i, c, t, by, d, a] = ORBIT[k];
    $("orbit-detail").innerHTML = `<div class="row" style="gap:18px"><div class="tile ${c}">${ic(i, "lg")}</div><div><h3 style="font-size:26px">${t}</h3><div class="muted" style="font-size:15px;margin-top:4px">${by}</div></div></div>
      <p class="explain" style="font-size:22px;margin:26px 0 20px">${d}</p><div class="chip">${ic("spark", "sm")}Think of it as ${a}</div>`;
  }
  document.querySelectorAll("#orbit .node").forEach((n) => { n.onclick = () => showOrbit(n.dataset.k); n.onmouseenter = () => showOrbit(n.dataset.k); });
  showOrbit("agui");

  /* ================= AG-UI: six capabilities, each with a live mini-preview ================= */
  let capRun = 0;
  const scr = () => $("cap-screen");
  const userB = (t, box = scr()) => { const b = el("div", "bubble user"); b.textContent = t; box.append(b); return b; };
  async function typeInto(b, text, ms = 45, tok, ref = () => capRun) { for (const w of text.split(/(?<= )/)) { if (tok !== ref()) return; b.textContent += w; await sleep(ms); } b.classList.remove("caret"); }
  const CAPS = [
    { ic: "chat", t: "Streaming chat", s: "words arrive as they're written", x: "The reply streams in word by word, so people start reading straight away.", ev: ["TEXT_MESSAGE_START", "TEXT_MESSAGE_CONTENT", "TEXT_MESSAGE_END"],
      run: async (k) => { userB("Explain photosynthesis in one line"); await sleep(400); const b = el("div", "bubble bot caret"); scr().append(b);
        await typeInto(b, "Plants use sunlight, water and air to make their own food, and give us oxygen in return.", 70, k); } },
    { ic: "tool", t: "Tool progress", s: "see which tool is running", x: "When the agent uses a tool, the app can show it: what's running, and when it's done.", ev: ["TOOL_CALL_START", "TOOL_CALL_ARGS", "TOOL_CALL_END", "TOOL_CALL_RESULT"],
      run: async (k) => { userB("Find flights to Goa on Friday"); await sleep(400);
        const c = el("div", "toolchip", `<span class="spinner"></span>search_flights(to: "Goa", day: "Fri")…`); scr().append(c); await sleep(1800); if (k !== capRun) return;
        c.innerHTML = `${ic("check", "sm")}search_flights · 3 results`; await sleep(300);
        const b = el("div", "bubble bot caret"); scr().append(b); await typeInto(b, "I found 3 flights. The cheapest leaves at 9:40.", 60, k); } },
    { ic: "sync", t: "Shared state", s: "one set of data, both sides", x: "The agent and the app read and write the same state. Only the changes travel.", ev: ["STATE_SNAPSHOT", "STATE_DELTA"],
      run: async (k) => {
        scr().innerHTML = `<div class="sync-panes"><div class="pane"><b>${ic("spark", "sm")} Agent</b><div id="sp-a"></div></div><span class="dim" style="text-align:center">${ic("swap", "lg")}</span><div class="pane"><b>${ic("monitor", "sm")} App</b><div id="sp-b"></div></div></div><p class="muted" id="sp-note" style="margin:14px 0 0"></p>`;
        const A = $("sp-a"), B = $("sp-b"), note = $("sp-note");
        const line = (box, t, c) => { const d = el("div", "", t); d.style.color = c; d.style.animation = "rise .4s ease both"; box.append(d); };
        await sleep(500); if (k !== capRun) return; line(A, "city: Pune", "var(--ag)"); note.textContent = "The agent's tool saves the city…";
        await sleep(900); if (k !== capRun) return; line(B, "city: Pune", "var(--ag)"); note.textContent = "…and the app has it too (STATE_DELTA).";
        await sleep(1200); if (k !== capRun) return; line(B, "unit: °F", "var(--a2)"); note.textContent = "The user switches to °F in the app…";
        await sleep(900); if (k !== capRun) return; line(A, "unit: °F", "var(--a2)"); note.textContent = "…and the agent sees it on the next run."; } },
    { ic: "check", t: "Human in the loop", s: "the agent pauses and asks", x: "Before a risky step the agent calls a tool that lives in the app, like a confirm dialog. The run waits for you.", ev: ["TOOL_CALL_START", "RUN_FINISHED", "→ new run"],
      run: async (k) => { userB("Email the weekly report to the team"); await sleep(600); if (k !== capRun) return;
        const d = el("div", "dialog", `<div class="row" style="gap:10px">${ic("pause")}<b>Send "Weekly report" to 12 people?</b></div><div class="row" style="margin-top:12px"><button class="btn go">Approve</button><button class="btn">Cancel</button></div>`);
        scr().append(d);
        const [yes, no] = d.querySelectorAll("button");
        const answer = (ok) => { d.querySelectorAll("button").forEach((b) => (b.disabled = true)); const b = el("div", "bubble bot"); b.textContent = ok ? "Approved. Sent to the team ✓" : "Okay, I won't send it."; scr().append(b); emit("TOOL_CALL_RESULT", ok ? "approved: true" : "approved: false"); };
        yes.onclick = () => answer(true); no.onclick = () => answer(false); } },
    { ic: "layout", t: "Generative UI", s: "cards and forms, not paragraphs", x: "The agent sends a blueprint (A2UI) and the app draws a real card, form or list.", ev: ["STATE_DELTA", "A2UI: createSurface · updateComponents · updateDataModel"],
      run: async (k) => { userB("Compare the two phone plans"); await sleep(500);
        const card = el("div", "a2-card"); scr().append(card);
        const parts = [`<p class="a2-text h2">Plan comparison</p>`, `<div class="a2-row" style="gap:20px;margin-top:6px"><div><p class="a2-text caption">Basic</p><p class="a2-text" style="font:800 28px var(--head)">₹299</p></div><div><p class="a2-text caption">Plus</p><p class="a2-text" style="font:800 28px var(--head)">₹499</p></div></div>`,
          `<p class="a2-text caption">Plus adds 50 GB and international roaming</p>`, `<div class="a2-row"><span class="a2-btn primary">Choose Plus</span><span class="a2-btn">Choose Basic</span></div>`];
        for (const p of parts) { if (k !== capRun) return; const d = el("div", "", p); d.style.animation = "rise .45s ease both"; card.append(d); await sleep(450); } } },
    { ic: "pen", t: "Live drafts", s: "watch the work fill in", x: "The state streams while the agent is still working, so you can see a draft grow before it's finished.", ev: ["STATE_DELTA ×n"],
      run: async (k) => { userB("Draft a short leave request"); await sleep(400);
        const doc = el("div", "glass draft"); doc.style.padding = "16px"; doc.style.marginTop = "8px"; scr().append(doc);
        const parts = ["Dear Manager,", " I'd like to request leave", " from 12 to 14 March", " for a family function.", " I'll hand over my tasks to Riya.", " Thank you."];
        let html = "";
        for (const p of parts) { if (k !== capRun) return; doc.innerHTML = html + `<mark>${esc(p)}</mark>`; html += esc(p); await sleep(650); }
        doc.innerHTML = html; } },
  ];
  let capI = 0;
  function showCap(i) {
    capI = i; const c = CAPS[i]; const k = ++capRun;
    [...$("cap-list").children].forEach((b, j) => b.classList.toggle("on", j === i));
    $("cap-title").textContent = c.t; $("cap-explain").textContent = c.x;
    $("cap-events").innerHTML = c.ev.map((e) => `<span class="chip c mono">${esc(e)}</span>`).join("");
    scr().innerHTML = ""; c.run(k); emit(c.ev[0].split(" ")[0], c.t);
  }
  CAPS.forEach((c, i) => { const b = el("button", "pick", `<div class="tile c sm">${ic(c.ic)}</div><div><b>${c.t}</b><small>${c.s}</small></div>`); b.onclick = () => showCap(i); $("cap-list").append(b); });
  $("cap-replay").onclick = () => showCap(capI);
  onEnter("What AG-UI lets you build", () => showCap(capI));

  /* ================= AG-UI: event families ================= */
  const FAMS = [["play", "Lifecycle", "start & finish", ["RUN_STARTED", "RUN_FINISHED", "RUN_ERROR"]],
    ["text", "Text", "words as they're written", ["TEXT_MESSAGE_START", "TEXT_MESSAGE_CONTENT", "TEXT_MESSAGE_END"]],
    ["tool", "Tools", "the agent uses a tool", ["TOOL_CALL_START", "TOOL_CALL_ARGS", "TOOL_CALL_END", "TOOL_CALL_RESULT"]],
    ["sync", "State", "shared data changed", ["STATE_SNAPSHOT", "STATE_DELTA", "MESSAGES_SNAPSHOT"]],
    ["plug", "Custom", "anything else", ["RAW", "CUSTOM"]]];
  FAMS.forEach(([i, t, d, evs]) => $("fams").insertAdjacentHTML("beforeend",
    `<div class="glass pad fam" style="min-height:330px"><div class="tile c sm">${ic(i)}</div><div><h3>${t}</h3><p style="margin:4px 0 0;font-size:17px;color:var(--ink-2)">${d}</p></div><div class="slot">${evs.map((e) => `<span class="chip mono" data-ev="${e}">${e}</span>`).join("")}</div></div>`));
  const RUN = [["RUN_STARTED", "The agent starts working"], ["TOOL_CALL_START", "It decides to check the weather"], ["TOOL_CALL_ARGS", "…for Pune"], ["TOOL_CALL_END", "Tool call sent"],
    ["TOOL_CALL_RESULT", "31°C, sunny"], ["STATE_DELTA", "Shared data updated"], ["TEXT_MESSAGE_START", "A reply begins"], ["TEXT_MESSAGE_CONTENT", "\"Tomorrow in Pune…\""],
    ["TEXT_MESSAGE_CONTENT", "\"…sunny, 31°C.\""], ["TEXT_MESSAGE_END", "Reply complete"], ["RUN_FINISHED", "Done"]];
  let famBusy = false;
  $("fam-play").onclick = async () => {
    if (famBusy) return; famBusy = true; $("fam-play").disabled = true;
    document.querySelectorAll("#fams .chip").forEach((c) => c.classList.remove("lit"));
    for (const [e, say] of RUN) { document.querySelector(`#fams [data-ev="${e}"]`).classList.add("lit"); $("fam-now").innerHTML = `<span class="mono ag">${e}</span> · ${esc(say)}`; emit(e, say); await sleep(700); }
    famBusy = false; $("fam-play").disabled = false;
  };

  /* ================= A2UI: six concepts on one card ================= */
  let a2data = { city: "Pune · Tomorrow", temp: "31°C", sky: "Sunny · light breeze" };
  const tag = (t, b) => `<span class="tagl">${t}</span>${b ? `<span class="tagl b">@ ${b}</span>` : ""}`;
  function a2card() {
    return `<div class="a2-card" data-c>${tag("Card")}
      <p class="a2-text h2" data-c data-bind>${tag("Text", "/city")}${esc(a2data.city)}</p>
      <p class="a2-text h1" data-c data-bind>${tag("Text", "/temp")}${esc(a2data.temp)}</p>
      <p class="a2-text caption" data-c data-bind>${tag("Text", "/sky")}${esc(a2data.sky)}</p>
      <div class="a2-row"><button class="a2-btn primary" data-c data-act="show_week">${tag("Button")}Next 5 days</button><button class="a2-btn" data-c data-act="toggle_unit">${tag("Button")}°C / °F</button></div></div>`;
  }
  const A2C = [
    { ic: "layout", t: "Surface", s: "a region the agent owns", x: "A <b>surface</b> is a region of the screen the agent may fill. It has an id, here <b>weather</b>.", cls: "hl-surface", side: () => `<div class="chip v mono">surfaceId: "weather"</div><p class="muted">One chat can show many surfaces: a card, a form, a seat map.</p>` },
    { ic: "boxes", t: "Components", s: "the parts, by id", x: "The parts of the screen: <b>Card, Text, Button</b>. Sent as a flat list, each with an id, so one part can be replaced on its own.", cls: "hl-components", side: () => `<div class="stack" style="display:flex;flex-direction:column;gap:6px">${["root · Card", "place · Text", "temp · Text", "sky · Text", "week · Button", "unit · Button"].map((x) => `<span class="chip mono">${x}</span>`).join("")}</div>` },
    { ic: "grid", t: "Catalog", s: "the parts the app agrees to draw", x: "The <b>catalog</b> is the menu of parts the app knows how to draw. Anything else is refused, so no unknown code ever runs.", cls: "", side: () => `<div class="palette">${["Card", "Row", "Column", "Text", "Button", "CheckBox", "TextField", "Image", "Divider"].map((p) => `<span class="chip v ${["Card", "Text", "Button"].includes(p) ? "" : "off"}">${p}</span>`).join("")}<span class="chip no">&lt;script&gt;</span></div><p class="muted">Lit = used in this card.</p>` },
    { ic: "database", t: "Data model", s: "the values, kept apart", x: "The <b>data model</b> holds the values. Layout and data travel separately, so updating a number doesn't resend the screen.", cls: "", side: () => `<div style="display:flex;flex-direction:column;gap:6px">${Object.entries(a2data).map(([k, v]) => `<span class="chip mono">/${k}: ${esc(v)}</span>`).join("")}</div>` },
    { ic: "link", t: "Binding", s: "a part points at a value", x: "A part can <b>point at</b> a value: this text shows <b>/temp</b>. Change the value and the screen updates itself.", cls: "hl-binding", side: () => `<button class="btn go" id="a2-bump">${ic("thermo", "sm")}Change /temp</button><p class="muted">Only the data changes; the parts stay the same.</p>` },
    { ic: "cursor", t: "Action", s: "a click goes back to the agent", x: "A button carries an <b>action</b>. Clicking it sends a named event back to the agent, which starts a new run.", cls: "hl-actions", side: () => `<p class="muted">Click a button on the card.</p><div id="a2-act"></div>` },
  ];
  let a2I = 0;
  function showA2(i) {
    a2I = i; const c = A2C[i];
    [...$("a2-list").children].forEach((b, j) => b.classList.toggle("on", j === i));
    $("a2-explain").innerHTML = c.x;
    const s = $("a2-surface"); s.className = "surface " + c.cls; s.innerHTML = a2card();
    $("a2-side").innerHTML = c.side();
    s.querySelectorAll("[data-act]").forEach((b) => b.onclick = () => {
      const name = b.dataset.act; emit("CUSTOM", `A2UI action: ${name}`);
      const box = $("a2-act"); if (box) box.innerHTML = `<div class="chip v mono" style="animation:rise .3s ease both">${ic("send", "sm")}action: ${name}</div><p class="muted">→ sent to the agent as a new run</p>`;
    });
    const bump = $("a2-bump");
    if (bump) bump.onclick = () => { const t = 18 + Math.floor(Math.random() * 20); a2data = { ...a2data, temp: `${t}°C` }; emit("STATE_DELTA", `/temp → ${t}°C`); const keep = a2I; showA2(keep); const sf = $("a2-surface"); sf.classList.remove("flash"); void sf.offsetWidth; sf.classList.add("flash"); };
  }
  A2C.forEach((c, i) => { const b = el("button", "pick v", `<div class="tile v sm">${ic(c.ic)}</div><div><b>${c.t}</b><small>${c.s}</small></div>`); b.onclick = () => showA2(i); $("a2-list").append(b); });
  showA2(0);

  /* ================= mini A2UI renderer (v1.0 basic catalog subset) ================= */
  const CATALOG = new Set(["Column", "Row", "Card", "Text", "Button", "Divider"]);
  const getAt = (o, p) => p.split("/").filter(Boolean).reduce((x, k) => (x == null ? x : x[k]), o);
  function setAt(obj, path, value) {
    const parts = path.split("/").filter(Boolean);
    if (!parts.length) return structuredClone(value);
    const copy = structuredClone(obj); let o = copy;
    parts.slice(0, -1).forEach((p) => { o[p] ??= {}; o = o[p]; });
    o[parts.at(-1)] = structuredClone(value); return copy;
  }
  function buildSurface(messages) {
    let s = null;
    for (const m of messages) {
      if (m.createSurface) s = { components: {}, data: {} };
      if (!s) continue;
      if (m.updateComponents) m.updateComponents.components.forEach((c) => { s.components[c.id] = c; });
      if (m.updateDataModel) s.data = setAt(s.data, m.updateDataModel.path || "/", m.updateDataModel.value);
    }
    return s;
  }
  function renderSurface(surface, onAction, look = {}) {
    if (!surface) return el("p", "muted", "Nothing yet.");
    const resolve = (v) => (v && typeof v === "object" && "@path" in v ? getAt(surface.data, v["@path"]) : v);
    const draw = (id) => {
      const c = surface.components[id];
      if (!c) return el("p", "dim", id === "root" ? "Surface open, waiting for parts…" : "");
      if (!CATALOG.has(c.component)) return el("p", "a2-refused", `${ic("x", "sm")}Unknown part "${esc(c.component)}" refused. Nothing ran.`);
      switch (c.component) {
        case "Column": case "Row": { const b = el("div", c.component === "Row" ? "a2-row" : "a2-col"); (c.children || []).forEach((ch) => b.append(draw(ch))); return b; }
        case "Card": { const b = el("div", "a2-card"); b.append(draw(c.child)); return b; }
        case "Divider": return el("div", "a2-divider");
        case "Text": { const v = resolve(c.text); const p = el("p", `a2-text ${c.variant === "caption" ? "caption" : ""} ${look[id] || ""}`); p.textContent = v ?? "…"; if (v == null) p.classList.add("dim"); return p; }
        case "Button": {
          const b = el("button", `a2-btn ${c.variant === "primary" ? "primary" : ""}`); b.append(draw(c.child));
          b.onclick = () => c.action?.event && onAction?.(c.action.event.name, Object.fromEntries(Object.entries(c.action.event.context || {}).map(([k, v]) => [k, resolve(v)])));
          return b;
        }
      }
    };
    return draw("root");
  }
  const LOOK = { place: "h2", temp: "h1" };
  function weatherMessages(data) {
    return [
      { version: "1.0", createSurface: { surfaceId: "weather", catalogId: "https://a2ui.org/specification/v1_0/catalogs/basic/catalog.json" } },
      { version: "1.0", updateComponents: { surfaceId: "weather", components: [
        { id: "root", component: "Card", child: "body" },
        { id: "body", component: "Column", children: ["place", "temp", "sky", "actions"] },
        { id: "place", component: "Text", text: { "@path": "/city" } },
        { id: "temp", component: "Text", text: { "@path": "/temp" } },
        { id: "sky", component: "Text", variant: "caption", text: { "@path": "/sky" } },
        { id: "actions", component: "Row", children: ["week", "unit"] },
        { id: "week", component: "Button", child: "week_label", variant: "primary", action: { event: { name: "show_week", context: { city: { "@path": "/city" } } } } },
        { id: "week_label", component: "Text", text: "Next 5 days" },
        { id: "unit", component: "Button", child: "unit_label", action: { event: { name: "toggle_unit", context: {} } } },
        { id: "unit_label", component: "Text", text: "°C / °F" },
      ] } },
      { version: "1.0", updateDataModel: { surfaceId: "weather", path: "/", value: data } },
    ];
  }
  const flash = (n) => { n.classList.remove("flash"); void n.offsetWidth; n.classList.add("flash"); };

  /* ================= A2UI: three messages playground ================= */
  let pgEvil = false, pgUpTo = 3;
  const pgTiles = [...document.querySelectorAll("#bp-tiles .pick")];
  const light = (which) => pgTiles.forEach((t, i) => t.classList.toggle("on", which.includes(i)));
  const pgSay = (icn, t) => { $("pg-out").innerHTML = `<span class="row" style="gap:10px">${ic(icn, "sm")}<span>${t}</span></span>`; };
  function pgDraw() {
    let msgs = weatherMessages({ city: $("pg-city").value || "—", temp: `${$("pg-temp").value}°C`, sky: "Sunny · light breeze" }).slice(0, pgUpTo);
    if (pgEvil) { msgs[1].updateComponents.components[1].children.push("evil"); msgs[1].updateComponents.components.push({ id: "evil", component: "Script" }); }
    $("pg-surface").replaceChildren(renderSurface(buildSurface(msgs), (name, ctx) => { pgSay("send", `Sent back to the agent: <b class="a2">${esc(name)}</b>${ctx.city ? ` · city: ${esc(ctx.city)}` : ""}`); emit("CUSTOM", `A2UI action: ${name}`); }, LOOK));
  }
  const onData = () => { pgUpTo = 3; light([2]); pgDraw(); flash($("pg-surface")); pgSay("database", "Only message <b>3</b> changed. The parts stayed the same."); emit("STATE_DELTA", "updateDataModel"); };
  $("pg-city").addEventListener("input", onData); $("pg-temp").addEventListener("input", onData);
  $("pg-evil").onclick = () => { pgEvil = !pgEvil; pgUpTo = 3; light(pgEvil ? [1] : [0, 1, 2]); pgDraw(); pgSay(pgEvil ? "shield" : "reset", pgEvil ? "Not in the catalog, so it's refused. Google's validator rejects it on the server too." : "Removed the unknown part."); };
  let pgBusy = false;
  $("pg-build").onclick = async () => {
    if (pgBusy) return; pgBusy = true; pgEvil = false;
    const say = [["plus", "1 · <b>createSurface</b>: a space opens."], ["boxes", "2 · <b>updateComponents</b>: the parts arrive, still empty."], ["database", "3 · <b>updateDataModel</b>: values fill the parts."]];
    for (let n = 1; n <= 3; n++) { pgUpTo = n; light([n - 1]); pgDraw(); flash($("pg-surface")); pgSay(...say[n - 1]); emit("STATE_DELTA", say[n - 1][1].replace(/<[^>]+>/g, "")); await sleep(1400); }
    light([0, 1, 2]); pgBusy = false;
  };
  light([0, 1, 2]); pgDraw(); pgSay("eye", "Press <b>Build step by step</b>, change the data, or click the card's buttons.");

  /* ================= mix & match ================= */
  const mix = { ag: true, a2: true }; let mixRun = 0;
  const MIX = {
    "00": ["Plain chatbot", "The user waits in silence, then reads a paragraph."],
    "10": ["Live, but still text", "Progress and streaming words, but the result is still a paragraph."],
    "01": ["Nice UI, but it arrives at the end", "A2UI can travel without AG-UI, but nothing shows until the end, and clicks need their own wiring."],
    "11": ["The full experience", "Live progress, a real card, and buttons that talk back to the agent."],
  };
  function mixState() {
    $("sw-ag").classList.toggle("on", mix.ag); $("sw-a2").classList.toggle("on", mix.a2);
    const [t, x] = MIX[`${+mix.ag}${+mix.a2}`]; $("mix-title").textContent = t; $("mix-text").textContent = x;
  }
  async function mixPlay() {
    const k = ++mixRun, s = $("mix-screen"); s.innerHTML = "";
    const add = (n) => { s.append(n); return n; };
    const ub = add(el("div", "bubble user")); ub.textContent = "What's the weather in Pune tomorrow?";
    let wait = null;
    if (mix.ag) { await sleep(300); const c = add(el("div", "toolchip", `<span class="spinner"></span>Checking the weather…`)); await sleep(1500); if (k !== mixRun) return; c.innerHTML = `${ic("check", "sm")}Weather checked`; }
    else { wait = add(el("div", "row muted", `<span class="spinner"></span>waiting…`)); await sleep(2400); if (k !== mixRun) return; wait.remove(); }
    if (mix.a2) {
      const box = add(el("div", "surface")); box.dataset.label = "A2UI card";
      box.append(renderSurface(buildSurface(weatherMessages({ city: "Pune · Tomorrow", temp: "31°C", sky: "Sunny · light breeze" })), (n) => { emit("CUSTOM", `A2UI action: ${n}`); const b = add(el("div", "bubble bot")); b.textContent = mix.ag ? `→ "${n}" sent to the agent, new run started.` : `→ "${n}": without AG-UI, the app needs its own way to send this.`; }, LOOK));
      box.style.animation = "rise .5s ease both";
    }
    const text = mix.a2 ? "Here's tomorrow in Pune." : "Tomorrow in Pune the maximum will be around 31°C, minimum 22°C, sunny with a light breeze and no rain expected through the day.";
    const b = add(el("div", "bubble bot" + (mix.ag ? " caret" : "")));
    if (mix.ag) await typeInto(b, text, 55, k, () => mixRun); else b.textContent = text;
  }
  $("sw-ag").onclick = () => { mix.ag = !mix.ag; mixState(); mixPlay(); emit("STATE_DELTA", `/agui → ${mix.ag ? "on" : "off"}`); };
  $("sw-a2").onclick = () => { mix.a2 = !mix.a2; mixState(); mixPlay(); emit("STATE_DELTA", `/a2ui → ${mix.a2 ? "on" : "off"}`); };
  $("mix-play").onclick = mixPlay; mixState();
  onEnter("Mix and match", mixPlay);

  /* ================= side by side ================= */
  let token = 0;
  function parseCity(msg) {
    const m = msg.match(/\b(?:in|at|for)\s+([A-Za-z][A-Za-z .'-]*?)(?=\s+(?:tomorrow|today|tonight|this|on|next|now)\b|[?.!,]|$)/i);
    return (m ? m[1] : "your city").trim().replace(/\b\w/g, (x) => x.toUpperCase());
  }
  function fakeWeather(city) {
    let h = 0; for (const ch of city.toLowerCase()) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
    const pune = city.toLowerCase() === "pune", max = pune ? 31 : 22 + (h % 14);
    return { sky: pune ? "Sunny" : ["Sunny", "Partly cloudy", "Light rain", "Mostly sunny", "Cloudy"][h % 5], max, min: max - 9, wind: 6 + (h % 15), days: ["Thu", "Fri", "Sat", "Sun", "Mon"].map((d, i) => `${d} ${max - 2 + ((h >> i) % 5)}°`) };
  }
  const logChip = (n, text, kind = "c") => { const l = $("sbs-l" + n); l.append(el("span", `chip mono ${kind}`, esc(text))); while (l.scrollHeight > l.clientHeight + 2 && l.children.length > 1) l.firstChild.remove(); };
  const bubble = (n, cls, text) => { const b = el("div", "bubble " + cls); b.textContent = text; $("sbs-c" + n).append(b); return b; };
  async function stream(n, text, t) {
    const b = bubble(n, "bot caret", ""); logChip(n, "TEXT_MESSAGE_START");
    for (const w of text.split(/(?<= )/)) { if (t !== token) return; b.textContent += w; await sleep(55); }
    logChip(n, "TEXT_MESSAGE_CONTENT ×" + text.split(" ").length); logChip(n, "TEXT_MESSAGE_END"); b.classList.remove("caret");
  }
  async function toolPart(n, city, t, t0) {
    await sleep(120); if (t !== token) return false;
    logChip(n, "RUN_STARTED"); $("sbs-t" + n).textContent = ((performance.now() - t0) / 1000).toFixed(2) + " s";
    await sleep(150);
    const chip = el("div", "toolchip", `<span class="spinner"></span>Checking the weather for ${esc(city)}…`); $("sbs-c" + n).append(chip);
    logChip(n, "TOOL_CALL_START"); await sleep(1300); if (t !== token) return false;
    logChip(n, "TOOL_CALL_RESULT"); chip.className = "toolchip done"; chip.innerHTML = `${ic("check", "sm")}Weather checked`;
    return true;
  }
  async function sbsRun() {
    const t = ++token, msg = $("sbs-input").value.trim() || "What's the weather in Pune tomorrow?";
    const city = parseCity(msg), w = fakeWeather(city), t0 = performance.now();
    [1, 2, 3].forEach((n) => { $("sbs-c" + n).innerHTML = ""; $("sbs-l" + n).innerHTML = ""; $("sbs-t" + n).textContent = "…"; bubble(n, "user", msg); });
    emit("RUN_STARTED", "three apps, one question");
    const long = `Tomorrow in ${city} the maximum temperature is expected to be around ${w.max}°C, minimum ${w.min}°C. ${w.sky}, wind about ${w.wind} km/h. Next days: ${w.days.join(", ")}.`;
    (async () => {
      logChip(1, "POST /chat", "");
      const wt = el("div", "row muted", '<span class="spinner"></span><span>waiting… <b>0.0 s</b></span>'); $("sbs-c1").append(wt);
      const tick = setInterval(() => { wt.querySelector("b").textContent = ((performance.now() - t0) / 1000).toFixed(1) + " s"; }, 100);
      await sleep(3200); clearInterval(tick); if (t !== token) return;
      wt.remove(); bubble(1, "bot", long); logChip(1, "200 OK · one reply", ""); $("sbs-t1").textContent = "3.20 s";
    })();
    (async () => { if (!(await toolPart(2, city, t, t0))) return; logChip(2, "STATE_DELTA"); await stream(2, long, t); if (t === token) logChip(2, "RUN_FINISHED"); })();
    (async () => {
      if (!(await toolPart(3, city, t, t0))) return;
      logChip(3, "STATE_DELTA · card", "v");
      let msgs = weatherMessages({ city: `${city} · Tomorrow`, temp: `${w.max}°C`, sky: `${w.sky} · wind ${w.wind} km/h` }), f = false;
      const box = el("div", "surface"); box.dataset.label = "A2UI card"; box.style.margin = "12px 0 4px"; $("sbs-c3").append(box);
      const draw = () => box.replaceChildren(renderSurface(buildSurface(msgs), onAction, LOOK));
      async function onAction(name) {
        logChip(3, "action: " + name, "v"); emit("CUSTOM", `A2UI action: ${name}`); await sleep(150); logChip(3, "RUN_STARTED"); await sleep(300);
        if (name === "show_week") {
          msgs = msgs.concat([
            { version: "1.0", updateComponents: { surfaceId: "weather", components: [
              { id: "body", component: "Column", children: ["place", "temp", "sky", "week_row", "actions"] },
              { id: "week_row", component: "Row", children: ["d0", "d1", "d2", "d3", "d4"] },
              ...[0, 1, 2, 3, 4].map((i) => ({ id: "d" + i, component: "Text", variant: "caption", text: { "@path": `/week/${i}` } }))] } },
            { version: "1.0", updateDataModel: { surfaceId: "weather", path: "/week", value: w.days } }]);
          logChip(3, "STATE_DELTA · +5 days", "v");
        } else {
          f = !f; msgs = msgs.concat([{ version: "1.0", updateDataModel: { surfaceId: "weather", path: "/temp", value: f ? `${Math.round(w.max * 9 / 5 + 32)}°F` : `${w.max}°C` } }]);
          logChip(3, "STATE_DELTA · data only", "v");
        }
        draw(); flash(box); logChip(3, "RUN_FINISHED");
      }
      draw(); await stream(3, `Here's tomorrow in ${city}.`, t); if (t === token) logChip(3, "RUN_FINISHED");
    })();
  }
  $("sbs-send").onclick = sbsRun;
  $("sbs-input").addEventListener("keydown", (e) => { if (e.key === "Enter") sbsRun(); });
  [1, 2, 3].forEach((n) => { $("sbs-c" + n).innerHTML = '<p class="muted" style="margin:auto;text-align:center">Press <b>Send to all three</b></p>'; });

  /* ================= diagrams ================= */
  const NS = "http://www.w3.org/2000/svg";
  const svgEl = (tag, attrs = {}, text) => { const e = document.createElementNS(NS, tag); Object.entries(attrs).forEach(([k, v]) => e.setAttribute(k, v)); if (text != null) e.textContent = text; return e; };
  /* Connectors are right-angled paths from the side of one box to the side of the next, with rounded corners.
     mode: "hv" (default: across, down, across), "vh" (up/down first, then across) or a number (a bus lane at that y, over the boxes). */
  function route(A, B, mode) {
    const sx = Math.sign(B.x - A.x), sy = Math.sign(B.y - A.y), aw = A.w / 2, ah = A.h / 2, bw = B.w / 2, bh = B.h / 2;
    if (typeof mode === "number") return [[A.x, A.y - ah], [A.x, mode], [B.x, mode], [B.x, B.y - bh]];
    if (A.y === B.y) return [[A.x + sx * aw, A.y], [B.x - sx * bw, B.y]];
    if (A.x === B.x) return [[A.x, A.y + sy * ah], [B.x, B.y - sy * bh]];
    if (mode === "vh") return [[A.x, A.y + sy * ah], [A.x, B.y], [B.x - sx * bw, B.y]];
    const mx = (A.x + sx * aw + B.x - sx * bw) / 2;
    return [[A.x + sx * aw, A.y], [mx, A.y], [mx, B.y], [B.x - sx * bw, B.y]];
  }
  function roundedPath(pts, r = 12) {
    let d = `M${pts[0][0]} ${pts[0][1]}`;
    for (let i = 1; i < pts.length - 1; i++) {
      const [px, py] = pts[i - 1], [cx, cy] = pts[i], [nx, ny] = pts[i + 1];
      const l1 = Math.hypot(cx - px, cy - py), l2 = Math.hypot(nx - cx, ny - cy), k = Math.min(r, l1 / 2, l2 / 2);
      d += ` L${cx - ((cx - px) / l1) * k} ${cy - ((cy - py) / l1) * k} Q${cx} ${cy} ${cx + ((nx - cx) / l2) * k} ${cy + ((ny - cy) / l2) * k}`;
    }
    const [lx, ly] = pts[pts.length - 1];
    return d + ` L${lx} ${ly}`;
  }
  const GRAD = `<defs><linearGradient id="pk-grad" x1="0" y1="0" x2="1" y2="1"><stop offset="0" style="stop-color:var(--ag)"/><stop offset="1" style="stop-color:var(--a2)"/></linearGradient>
    <marker id="arrow" viewBox="0 0 10 10" refX="8.5" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 1 L9 5 L0 9z" style="fill:var(--muted)"/></marker>
    <marker id="arrow-new" viewBox="0 0 10 10" refX="8.5" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 1 L9 5 L0 9z" style="fill:var(--a2)"/></marker></defs>`;
  function buildDiagram(svg, { zones, nodes, edges, h = 270 }) {
    svg.innerHTML = GRAD;
    zones.forEach((z) => { svg.append(svgEl("rect", { class: "zone", x: z.x, y: 10, width: z.w, height: h - 20, rx: 16 })); svg.append(svgEl("text", { class: "zone-label", x: z.x + 14, y: 30 }, z.label)); });
    nodes.forEach((n) => { n.w = n.w || 130; n.h = 50; });
    const byId = Object.fromEntries(nodes.map((n) => [n.id, n])), edgeEls = {}, nodeEls = {};
    edges.forEach(([a, b, mode]) => {
      const l = svgEl("path", { class: "edge", d: roundedPath(route(byId[a], byId[b], mode)) }); svg.append(l); edgeEls[`${a}|${b}`] = edgeEls[`${b}|${a}`] = l;
    });
    nodes.forEach((n) => {
      const w = n.w, hh = n.h, x0 = n.x - w / 2, g = svgEl("g", { class: "nd" });
      g.append(svgEl("rect", { x: x0, y: n.y - hh / 2, width: w, height: hh, rx: 12 }));
      const icon = svgEl("g", { class: "nic", transform: `translate(${x0 + 11} ${n.y - 10}) scale(.84)` }); icon.innerHTML = P[n.ic] || ""; g.append(icon);
      g.append(svgEl("text", { class: "lab", x: x0 + 39, y: n.y - 2 }, n.label));
      g.append(svgEl("text", { class: "sub", x: x0 + 39, y: n.y + 13 }, n.sub));
      svg.append(g); nodeEls[n.id] = g;
    });
    return { byId, edgeEls, nodeEls };
  }
  const ZONES = [{ x: 6, w: 306, label: "BROWSER" }, { x: 320, w: 100, label: "NETWORK" }, { x: 428, w: 352, label: "SERVER" }, { x: 788, w: 206, label: "OUTSIDE" }];
  const NODES = [
    { id: "ui", x: 80, y: 70, label: "Chat UI", sub: "what you see", ic: "chat" },
    { id: "render", x: 80, y: 226, label: "A2UI renderer", sub: "draws the UI", ic: "layout" },
    { id: "client", x: 235, y: 148, label: "AG-UI client", sub: "HttpAgent", ic: "monitor" },
    { id: "wire", x: 370, y: 148, w: 90, label: "HTTP", sub: "+ stream", ic: "wire" },
    { id: "endpoint", x: 515, y: 148, w: 140, label: "Endpoint", sub: "FastAPI /agent", ic: "server" },
    { id: "bridge", x: 515, y: 226, w: 140, label: "ag-ui-adk", sub: "translator", ic: "swap" },
    { id: "runner", x: 695, y: 226, w: 140, label: "ADK agent", sub: "the loop", ic: "sync" },
    { id: "tool", x: 695, y: 70, w: 140, label: "Tool", sub: "your code", ic: "tool" },
    { id: "llm", x: 891, y: 226, w: 140, label: "LLM", sub: "Gemini", ic: "spark" },
    { id: "api", x: 891, y: 70, w: 140, label: "Data / API", sub: "weather service", ic: "globe" },
  ];
  const EDGES = [["ui", "client"], ["render", "client"], ["client", "wire"], ["wire", "endpoint"], ["endpoint", "bridge"], ["bridge", "runner"], ["runner", "llm"], ["runner", "tool"], ["tool", "api"]];
  const ARCH_TIPS = {
    ui: ["Where you type and read.", "your typing", "your message"], render: ["Turns the agent's blueprint into real buttons and cards.", "A2UI blueprint", "native UI"],
    client: ["Sends your message, listens to the stream, updates the page.", "your message", "messages + state"], wire: ["One request up. The reply stays open and streams events down.", "one request", "many events"],
    endpoint: ["The door on the server: one URL, /agent.", "HTTP request", "event stream"], bridge: ["Translates between AG-UI and Google ADK, both ways.", "AG-UI input", "AG-UI events"],
    runner: ["Runs the loop: ask the LLM, run the tool it picks, repeat until done.", "your message", "text, tool calls, state"], tool: ["Plain code that does real work and builds the UI blueprint.", "arguments", "data + blueprint"],
    llm: ["The brain: understands you and decides the next step.", "the conversation", "text or a tool choice"], api: ["Where real data lives.", "a request", "raw data"],
  };
  const archD = buildDiagram($("arch-svg"), { zones: ZONES, nodes: NODES, edges: EDGES });
  (function hover() {
    const show = (id) => {
      Object.entries(archD.nodeEls).forEach(([k, g]) => g.classList.toggle("on", k === id));
      Object.values(archD.edgeEls).forEach((e) => e.classList.remove("on"));
      EDGES.filter(([a, b]) => a === id || b === id).forEach(([a, b]) => archD.edgeEls[`${a}|${b}`].classList.add("on"));
      const n = archD.byId[id], [d, i, o] = ARCH_TIPS[id];
      $("arch-tip").innerHTML = `<div class="tile c">${ic(n.ic, "lg")}</div><div style="flex:1"><h3>${n.label}</h3><p>${d}</p></div><span class="chip">${ic("arrow", "sm")}in: ${i}</span><span class="chip c">${ic("send", "sm")}out: ${o}</span>`;
    };
    Object.entries(archD.nodeEls).forEach(([id, g]) => { g.addEventListener("mouseenter", () => show(id)); g.addEventListener("click", () => show(id)); });
    show("client");
  })();

  function makeJourney(prefix, diagram, steps) {
    const svg = $(prefix + "-svg"), packet = svgEl("g", { class: "packet" });
    packet.append(svgEl("circle", { class: "halo", r: 13 }), svgEl("circle", { class: "core", r: 7 }));
    svg.append(packet);
    let step = 0, auto = null, anim = null, pos = { ...diagram.byId[steps[0].n] };
    const place = (p) => packet.setAttribute("transform", `translate(${p.x} ${p.y - 25})`);
    place(pos);
    steps.forEach((s, i) => { const b = el("button"); b.title = s.t; b.onclick = () => { stop(); show(i); }; $(prefix + "-dots").append(b); });
    function move(target) {
      cancelAnimationFrame(anim); const from = { ...pos }, t0 = performance.now();
      const tick = (now) => { const k = Math.min(1, (now - t0) / 650), e = k < .5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
        pos = { x: from.x + (target.x - from.x) * e, y: from.y + (target.y - from.y) * e }; place(pos); if (k < 1) anim = requestAnimationFrame(tick); };
      anim = requestAnimationFrame(tick);
    }
    function show(i) {
      const prev = steps[step]; step = Math.max(0, Math.min(steps.length - 1, i));
      const s = steps[step], n = diagram.byId[s.n];
      Object.entries(diagram.nodeEls).forEach(([k, g]) => { g.classList.toggle("on", k === s.n); g.classList.toggle("dim", k !== s.n); });
      Object.values(diagram.edgeEls).forEach((e) => e.classList.remove("on"));
      diagram.edgeEls[`${prev.n}|${s.n}`]?.classList.add("on");
      move(n);
      [...$(prefix + "-dots").children].forEach((d, k) => { d.classList.toggle("on", k === step); d.classList.toggle("done", k < step); });
      $(prefix + "-text").innerHTML = `<div class="jr-step"><div class="tile c">${ic(n.ic, "lg")}</div><div><div class="n">STEP ${step + 1} OF ${steps.length} · ${esc(n.label.toUpperCase())}</div><h3>${s.t}</h3><p>${s.p}</p>${s.file ? `<div class="filetag">${ic("file", "sm")}${esc(s.file)}</div>` : ""}</div></div>`;
      $(prefix + "-facts").innerHTML = s.f.map(([i2, k, v, plain]) => `<div class="fact">${ic(i2)}<span class="k">${k}</span><span class="v ${plain ? "plain" : ""}">${esc(v)}</span></div>`).join("");
      $(prefix + "-prev").disabled = step === 0;
      const evf = s.f.find((f) => f[1] === "Event"); if (evf && i !== 0) emit(evf[2].split(" ")[0], s.t);
    }
    const stop = () => { clearInterval(auto); auto = null; $(prefix + "-auto").innerHTML = `${ic("play", "sm")}Auto`; };
    $(prefix + "-next").onclick = () => { stop(); show(step === steps.length - 1 ? 0 : step + 1); };
    $(prefix + "-prev").onclick = () => { stop(); show(step - 1); };
    $(prefix + "-auto").onclick = () => { if (auto) return stop(); $(prefix + "-auto").innerHTML = `${ic("pause", "sm")}Pause`; if (step === steps.length - 1) show(0); auto = setInterval(() => (step >= steps.length - 1 ? stop() : show(step + 1)), 3800); };
    Object.entries(diagram.nodeEls).forEach(([id, g]) => g.addEventListener("click", () => { const i = steps.findIndex((s) => s.n === id); if (i >= 0) { stop(); show(i); } }));
    show(0);
  }

  const WEATHER = [
    { n: "ui", t: "You type a question", p: "Just text in a box.", f: [["chat", "You type", "What's the weather in Pune tomorrow?", 1]] },
    { n: "client", t: "The client packs a run", p: "Your message, plus which chat it belongs to.", f: [["send", "Sends", "RunAgentInput"], ["list", "Contains", "threadId · messages · state"]] },
    { n: "wire", t: "One request, line stays open", p: "Events will stream back on the same line.", f: [["send", "Request", "POST /agent"], ["wire", "Reply", "event stream (SSE)"]] },
    { n: "endpoint", t: "Server says \"started\"", p: "So the page shows progress straight away.", f: [["zap", "Event", "RUN_STARTED"], ["eye", "You see", "agent is working…", 1]] },
    { n: "bridge", t: "Translated for Google ADK", p: "The chat becomes an ADK session.", f: [["swap", "From", "AG-UI message"], ["arrow", "To", "ADK session + message"]] },
    { n: "llm", t: "The LLM decides", p: "It can't know the weather, so it picks a tool.", f: [["spark", "Decides", "call get_weather"], ["list", "With", "city = \"Pune\""]] },
    { n: "bridge", t: "You see it happening", p: "The tool choice streams to the page right away.", f: [["zap", "Event", "TOOL_CALL_START"], ["eye", "You see", "Checking the weather…", 1]] },
    { n: "tool", t: "The tool runs", p: "Plain code, not the model.", f: [["tool", "Calls", "get_weather(city=\"Pune\")"]] },
    { n: "api", t: "Real data comes back", p: "From the weather service.", f: [["globe", "Asks", "forecast for Pune"], ["database", "Gets back", "31°C · sunny · wind 12 km/h", 1]] },
    { n: "tool", t: "Saves data and builds the card", p: "Shared state + an A2UI blueprint.", f: [["database", "Saves", "state.weather"], ["layout", "Builds", "A2UI card → state.a2ui"]] },
    { n: "wire", t: "Changes and reply stream down", p: "Only what changed is sent.", f: [["sync", "Event", "STATE_DELTA"], ["text", "Then", "TEXT_MESSAGE_* · RUN_FINISHED"]] },
    { n: "render", t: "The card appears", p: "Drawn with the app's own parts.", f: [["layout", "Draws", "Card · Text · Button"], ["eye", "You see", "Pune · 31°C · [Next 5 days]", 1]] },
    { n: "ui", t: "You tap a button, and it loops", p: "The tap goes back as a new run.", f: [["send", "Sends", "action: show_week"], ["sync", "Then", "back to step 2", 1]] },
  ];
  makeJourney("jr", buildDiagram($("jr-svg"), { zones: ZONES, nodes: NODES, edges: EDGES }), WEATHER);

  /* ================= case study ================= */
  const PAGES = [["home", "Home", 1], ["film", "Movie", 2], ["calendar", "Date", 1], ["pin", "Cinema", 2], ["clock", "Time", 1], ["users", "People", 1],
    ["seat", "Seats", 4], ["cup", "Snacks", 2], ["tag", "Offer", 2], ["card", "Payment", 3], ["ticket", "Ticket", 1]];
  const drawMaze = () => { $("maze").innerHTML = PAGES.map(([i, t], k) => `${k ? `<span class="ar">${ic("arrow", "sm")}</span>` : ""}<div class="pg glass">${ic(i, "lg")}${t}</div>`).join(""); $("mz-pages").textContent = "0"; $("mz-clicks").textContent = "0"; };
  drawMaze();
  let mz = false;
  $("mz-play").onclick = async () => {
    if (mz) return; mz = true; drawMaze();
    const pgs = [...$("maze").querySelectorAll(".pg")]; let clicks = 0;
    for (let k = 0; k < PAGES.length; k++) { pgs.forEach((p) => p.classList.remove("on")); pgs[k].classList.add("on"); clicks += PAGES[k][2]; $("mz-pages").textContent = k + 1; $("mz-clicks").textContent = clicks; await sleep(420); }
    mz = false;
  };
  $("vs-before").innerHTML = PAGES.map(([i, t]) => `<span class="s">${ic(i, "sm")}${t}</span>`).join("");
  $("vs-after").innerHTML = [["layout", "Show cards"], ["seat", "Seat map"], ["cup", "Snacks & code"], ["check", "Confirm"], ["ticket", "E-ticket"], ["list", "My bookings"]].map(([i, t]) => `<span class="s">${ic(i, "sm")}${t}</span>`).join("");

  const CB_NODES = [
    { id: "ui", x: 80, y: 70, label: "You", sub: "chat box", ic: "user" },
    { id: "render", x: 80, y: 226, label: "Cards & seats", sub: "A2UI renderer", ic: "layout" },
    { id: "client", x: 235, y: 148, label: "AG-UI client", sub: "assistant.js", ic: "monitor" },
    { id: "wire", x: 370, y: 148, w: 90, label: "/agent", sub: "server.py", ic: "server" },
    { id: "agent", x: 515, y: 148, w: 140, label: "ADK agent", sub: "agent.py", ic: "sync" },
    { id: "guard", x: 515, y: 226, w: 140, label: "Guard", sub: "guards.py", ic: "shield" },
    { id: "tools", x: 695, y: 226, w: 140, label: "Tools", sub: "tools · checkout", ic: "tool" },
    { id: "data", x: 695, y: 148, w: 140, label: "Cinema data", sub: "SQLite · extras", ic: "database" },
    { id: "llm", x: 891, y: 70, w: 140, label: "Gemini", sub: "the LLM", ic: "spark" },
  ];
  const CB_EDGES = [["ui", "client"], ["render", "client"], ["ui", "render"], ["client", "wire"], ["wire", "agent"], ["agent", "guard"], ["guard", "tools"], ["tools", "data"], ["agent", "llm", "vh"]];
  const CB = [
    { n: "ui", t: "You ask", p: "One sentence instead of five pages.", f: [["chat", "You type", "Book 2 tickets for Dune: Part Three tonight", 1]] },
    { n: "wire", t: "Sent to the agent", p: "Same chat = same session on the server.", f: [["send", "Request", "POST /agent"], ["list", "Carries", "threadId · your message"]], file: "web/assistant.js → app/server.py" },
    { n: "llm", t: "Gemini understands", p: "It pulls out what matters and picks a tool.", f: [["film", "Movie", "Dune: Part Three", 1], ["users", "People", "2", 1], ["spark", "Picks", "find_showtimes"]] },
    { n: "client", t: "You see progress", p: "Before the tool even finishes.", f: [["zap", "Event", "TOOL_CALL_START"], ["eye", "You see", "finding showtimes…", 1]] },
    { n: "tools", t: "find_showtimes runs", p: "Plain Python looks up tonight's shows.", f: [["tool", "Calls", "find_showtimes(movie, party_size=2)"]], file: "app/tools.py" },
    { n: "data", t: "Shows come back", p: "From the cinema data, with prices.", f: [["database", "Returns", "tonight's shows at 6 cinemas", 1]], file: "app/cinema.py · app/db.py" },
    { n: "render", t: "Show cards appear", p: "Built by code, validated, sent in state. No extra model call.", f: [["layout", "A2UI", "date chips + one card per show"], ["eye", "You see", "19:15 · 21:40 … [Pick]", 1]], file: "app/ui.py" },
    { n: "tools", t: "You tap Pick", p: "The tap goes back as an action.", f: [["tool", "Calls", "show_seat_map(show_id)"], ["seat", "Returns", "seat map, best seats D5 D6 ticked", 1]], file: "app/seatmap.py" },
    { n: "render", t: "You tap Hold: one seat just sold", p: "Only that seat is redrawn; the next best are ticked.", f: [["tool", "Calls", "hold_seats(show_id, [D5, D6])"], ["sync", "Update", "seat D5 replaced by id → D6 D7"], ["eye", "You see", "booking panel updates live", 1]], file: "app/tools.py" },
    { n: "data", t: "Snacks and offer code", p: "Money is always computed by code.", f: [["tool", "Calls", "add_extras([popcorn], \"SNACKS20\")"], ["card", "Returns", "total from bill()", 1]], file: "app/checkout.py · app/extras.py" },
    { n: "client", t: "Confirm payment", p: "A tool that runs in your browser. The run pauses for you.", f: [["pause", "Agent asks", "confirm_payment(total)"], ["check", "You", "approve", 1]], file: "web/assistant.js" },
    { n: "guard", t: "The guard checks", p: "Booking is blocked unless payment was approved.", f: [["shield", "Checks", "confirm_payment approved?"], ["check", "Result", "allowed", 1]], file: "app/guards.py" },
    { n: "render", t: "Your e-ticket", p: "Booked, shown as a ticket, saved to My bookings.", f: [["tool", "Calls", "book_tickets()"], ["ticket", "You see", "e-ticket + booking reference", 1], ["list", "Also", "listed in My bookings", 1]], file: "app/checkout.py · web/bookings.js" },
  ];
  makeJourney("cb", buildDiagram($("cb-svg"), { zones: ZONES, nodes: CB_NODES, edges: CB_EDGES }), CB);

  /* ================= case study: tech stack before and after ================= */
  // Tinted boxes = the tech CineBook runs on. The "after" picture keeps every box where it was and adds one lane on top.
  function buildStack(svg, { tiles, edges, outside }) {
    svg.innerHTML = GRAD;
    [{ x: 8, w: 310, label: "BROWSER" }, { x: 332, w: 480, label: "GOOGLE CLOUD RUN · ONE DOCKER CONTAINER" }, { x: 826, w: 166, label: "OUTSIDE" }]
      .forEach((z) => { svg.append(svgEl("rect", { class: "zone", x: z.x, y: 8, width: z.w, height: 344, rx: 18 })); svg.append(svgEl("text", { class: "zone-label", x: z.x + 14, y: 344 }, z.label)); });
    if (outside) outside.forEach((t, k) => svg.append(svgEl("text", { class: "zone-note", x: 909, y: 170 + k * 20 }, t)));
    tiles.forEach((t) => { t.w = 124; t.h = 80; });
    const byId = Object.fromEntries(tiles.map((t) => [t.id, t]));
    edges.forEach(([a, b, mode, label, isNew]) => {
      const pts = route(byId[a], byId[b], mode);
      svg.append(svgEl("path", { class: "edge flow" + (isNew ? " new" : ""), d: roundedPath(pts), "marker-end": `url(#${isNew ? "arrow-new" : "arrow"})` }));
      if (label) { const [p, q] = pts.length > 2 ? [pts[1], pts[2]] : pts; svg.append(svgEl("text", { class: "elab" + (isNew ? " new" : ""), x: (p[0] + q[0]) / 2 + (p[0] === q[0] ? 8 : 0), y: (p[1] + q[1]) / 2 - (p[0] === q[0] ? -4 : 7), "text-anchor": p[0] === q[0] ? "start" : "middle" }, label)); }
    });
    tiles.forEach((t, k) => {
      const g = svgEl("g", { class: `st ${t.kind}`, style: `animation-delay:${0.15 + k * 0.08}s` });
      g.append(svgEl("rect", { x: t.x - 62, y: t.y - 40, width: 124, height: 80, rx: 16 }));
      const icon = svgEl("g", { class: "nic", transform: `translate(${t.x - 12} ${t.y - 32})` }); icon.innerHTML = P[t.ic] || ""; g.append(icon);
      g.append(svgEl("text", { class: "lab", x: t.x, y: t.y + 12, "text-anchor": "middle" }, t.label));
      g.append(svgEl("text", { class: "sub", x: t.x, y: t.y + 29, "text-anchor": "middle" }, t.sub));
      if (t.kind === "new") { g.append(svgEl("rect", { class: "badge", x: t.x + 24, y: t.y - 49, width: 42, height: 18, rx: 9 })); g.append(svgEl("text", { class: "badge-t", x: t.x + 45, y: t.y - 36.5, "text-anchor": "middle" }, "NEW")); }
      svg.append(g);
    });
  }
  const LEGACY = [
    { id: "customer", x: 80, y: 84, ic: "user", label: "Customer", sub: "wants 2 tickets", kind: "person" },
    { id: "pages", x: 80, y: 186, ic: "monitor", label: "Booking pages", sub: "HTML · CSS · JS", kind: "web" },
    { id: "mine", x: 80, y: 288, ic: "list", label: "My bookings", sub: "localStorage", kind: "web" },
    { id: "api", x: 412, y: 186, ic: "server", label: "FastAPI", sub: "booking_api.py", kind: "server" },
    { id: "rules", x: 572, y: 186, ic: "tool", label: "Business rules", sub: "seats · prices", kind: "server" },
    { id: "sqlite", x: 732, y: 186, ic: "database", label: "SQLite", sub: "cinebook.db", kind: "data" },
    { id: "movies", x: 732, y: 288, ic: "file", label: "movies.json", sub: "the catalogue", kind: "data" },
  ];
  const LEGACY_EDGES = [["customer", "pages"], ["pages", "mine"], ["pages", "api", null, "fetch JSON · /api"], ["api", "rules"], ["rules", "sqlite", null, "SQL"], ["movies", "sqlite", null, "sync on start"]];
  buildStack($("before-svg"), { tiles: LEGACY, edges: LEGACY_EDGES, outside: ["No outside", "services.", "Nothing leaves", "the container."] });
  buildStack($("after-svg"), {
    tiles: [...LEGACY,
      { id: "chat", x: 244, y: 84, ic: "chat", label: "Assistant", sub: "AG-UI + A2UI", kind: "new" },
      { id: "agent", x: 412, y: 84, ic: "sync", label: "ADK agent", sub: "agent.py", kind: "new" },
      { id: "tools", x: 572, y: 84, ic: "shield", label: "Tools + guard", sub: "tools · guards", kind: "new" },
      { id: "llm", x: 909, y: 84, ic: "spark", label: "Gemini", sub: "the LLM", kind: "new" }],
    edges: [...LEGACY_EDGES, ["customer", "chat", null, "", 1], ["chat", "agent", null, "/agent", 1], ["agent", "tools", null, "", 1],
      ["tools", "rules", null, "same rules", 1], ["agent", "llm", 24, "asks the LLM", 1]],
  });

  /* ================= start ================= */
  const start = parseInt(location.hash.slice(2), 10);
  current = -1; go(start ? start - 1 : 0);
  emit("RUN_STARTED", "deck connected");
})();
