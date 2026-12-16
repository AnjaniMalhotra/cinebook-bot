/* Beyond the Chat Box: deck engine + interactive pieces.
   Plain JavaScript, no dependencies. Every demo is a simulation, so the deck works offline. */
(() => {
  "use strict";

  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };

  /* ---------------- icons (24×24 line icons) ---------------- */
  const P = {
    grid: '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
    expand: '<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>',
    zap: '<path d="M13 2 4 14h7l-1 8 9-12h-7z"/>',
    layout: '<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 9h18M9 21V9"/>',
    chat: '<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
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
    book: '<path d="M4 4h6a3 3 0 0 1 3 3v13a2 2 0 0 0-2-2H4zM20 4h-6a3 3 0 0 0-3 3v13a2 2 0 0 1 2-2h7z"/>',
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
    send2: '<path d="M5 12h14M13 6l6 6-6 6"/>',
    list: '<path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/>',
  };
  const svgIcon = (n) => `<svg viewBox="0 0 24 24" aria-hidden="true">${P[n] || ""}</svg>`;
  const ic = (n, cls = "") => `<i class="ic ${cls}">${svgIcon(n)}</i>`;
  const paintIcons = (root = document) => root.querySelectorAll("i.ic[data-i]").forEach((i) => { i.innerHTML = svgIcon(i.dataset.i); i.removeAttribute("data-i"); });
  paintIcons();

  /* ---------------- deck engine ---------------- */
  const slides = [...document.querySelectorAll(".slide")];
  let current = 0;
  function go(i) {
    i = Math.max(0, Math.min(slides.length - 1, i));
    slides.forEach((s, k) => s.classList.toggle("active", k === i));
    current = i;
    $("counter").textContent = `${i + 1} / ${slides.length}`;
    $("progress").style.width = `${((i + 1) / slides.length) * 100}%`;
    $("chapter").textContent = slides[i].dataset.chapter || "";
    $("btn-prev").disabled = i === 0;
    $("btn-next").disabled = i === slides.length - 1;
    if (location.hash !== `#/${i + 1}`) history.replaceState(null, "", `#/${i + 1}`);
    document.title = `${slides[i].dataset.title} · AG-UI & A2UI`;
    slides[i].scrollTop = 0;
  }
  const anchor = (a) => slides.findIndex((s) => s.dataset.anchor === a);
  $("btn-prev").onclick = () => go(current - 1);
  $("btn-next").onclick = () => go(current + 1);
  const toggleFull = () => (document.fullscreenElement ? document.exitFullscreen?.() : document.documentElement.requestFullscreen?.().catch(() => {}));
  $("btn-full").onclick = toggleFull;

  const ov = $("overview");
  slides.forEach((s, i) => {
    const b = el("button", "", `<small>${i + 1} · ${esc(s.dataset.chapter || "")}</small>${esc(s.dataset.title)}`);
    b.onclick = () => { ov.classList.remove("open"); go(i); };
    $("ov-grid").append(b);
  });
  const openOv = () => { [...$("ov-grid").children].forEach((b, i) => b.classList.toggle("on", i === current)); ov.classList.add("open"); };
  $("btn-overview").onclick = openOv;
  $("ov-close").onclick = () => ov.classList.remove("open");

  document.addEventListener("keydown", (e) => {
    const t = e.target;
    if (t.matches?.("input, select, textarea") || e.metaKey || e.ctrlKey || e.altKey) return;
    const k = e.key;
    if (k === "Escape") return ov.classList.remove("open");
    if (k === "o" || k === "O") return ov.classList.contains("open") ? ov.classList.remove("open") : openOv();
    if (k === "f" || k === "F") return toggleFull();
    if (ov.classList.contains("open")) return;
    if (k === "ArrowRight" || k === "PageDown" || (k === " " && !t.matches?.("button"))) { e.preventDefault(); go(current + 1); }
    else if (k === "ArrowLeft" || k === "PageUp") { e.preventDefault(); go(current - 1); }
    else if (k === "Home") go(0);
    else if (k === "End") go(slides.length - 1);
  });
  let touch = null;
  document.addEventListener("touchstart", (e) => { touch = [e.touches[0].clientX, e.touches[0].clientY]; }, { passive: true });
  document.addEventListener("touchend", (e) => {
    if (!touch) return;
    const dx = e.changedTouches[0].clientX - touch[0], dy = e.changedTouches[0].clientY - touch[1];
    if (Math.abs(dx) > 70 && Math.abs(dx) > Math.abs(dy) * 1.6 && !e.target.closest("input, .sbs-log")) go(current + (dx < 0 ? 1 : -1));
    touch = null;
  });
  window.addEventListener("hashchange", () => { const n = parseInt(location.hash.slice(2), 10); if (n && n - 1 !== current) go(n - 1); });

  /* ---------------- agenda ---------------- */
  [["1", "The problem", "clock", "problem"], ["2", "AG-UI", "zap", "agui"], ["3", "A2UI", "layout", "a2ui"],
   ["4", "Architecture", "server", "sbs"], ["5", "Case study", "ticket", "case"]].forEach(([n, t, i, a]) => {
    const b = el("button", "", `<div class="tile-ic ${n === "3" ? "b" : "a"}">${ic(i, "lg")}</div><div><div class="num">${n}</div><h3>${t}</h3></div>`);
    b.onclick = () => go(anchor(a));
    $("agenda").append(b);
  });

  /* ---------------- protocol map ---------------- */
  const ORBIT = {
    mcp: ["tool", "MCP", "Anthropic · 2024", "Connects an agent to <b>tools and data</b>.", "The agent's toolbox."],
    a2a: ["users", "A2A", "Google · 2025", "Lets one agent <b>hand work to another</b> agent.", "Colleagues passing a task."],
    agui: ["zap", "AG-UI", "CopilotKit · 2025", "Connects an agent to <b>the app a person uses</b>, live.", "A phone call, not a letter."],
    a2ui: ["layout", "A2UI", "Google · 2025", "Describes <b>what the screen should show</b>, as data.", "Flat-pack instructions: the app owns the parts."],
  };
  function showOrbit(k) {
    document.querySelectorAll("#orbit .node").forEach((n) => n.classList.toggle("on", n.dataset.k === k));
    const [i, t, by, d, a] = ORBIT[k];
    $("orbit-detail").innerHTML = `<div class="row" style="gap:14px"><div class="tile-ic ${k === "a2ui" ? "b" : "a"}">${ic(i, "lg")}</div><div><h3 style="font-size:24px">${t}</h3><div class="small dim">${by}</div></div></div>
      <p style="font-size:17px;margin:18px 0 12px">${d}</p><div class="row small muted">${ic("spark", "sm")}<span>Think of it as: ${a}</span></div>`;
  }
  document.querySelectorAll("#orbit .node").forEach((n) => { n.onclick = () => showOrbit(n.dataset.k); n.onmouseenter = () => showOrbit(n.dataset.k); });
  showOrbit("agui");

  /* ---------------- AG-UI event families ---------------- */
  const FAMILIES = [
    ["play", "Lifecycle", "start & finish", ["RUN_STARTED", "RUN_FINISHED", "RUN_ERROR"]],
    ["text", "Text", "words as they're written", ["TEXT_MESSAGE_START", "TEXT_MESSAGE_CONTENT", "TEXT_MESSAGE_END"]],
    ["tool", "Tools", "the agent uses a tool", ["TOOL_CALL_START", "TOOL_CALL_ARGS", "TOOL_CALL_END", "TOOL_CALL_RESULT"]],
    ["sync", "State", "shared data changed", ["STATE_SNAPSHOT", "STATE_DELTA", "MESSAGES_SNAPSHOT"]],
    ["plug", "Custom", "anything else", ["RAW", "CUSTOM"]],
  ];
  FAMILIES.forEach(([i, t, d, evs]) => {
    $("ev-groups").insertAdjacentHTML("beforeend", `<div class="card ev-group"><div class="head"><div class="tile-ic a">${ic(i)}</div><div><h3>${t}</h3><p>${d}</p></div></div>
      <div class="slot">${evs.map((e) => `<span class="chip mono" data-ev="${e}">${e}</span>`).join("")}</div></div>`);
  });
  const RUN = [["RUN_STARTED", "The agent starts working"], ["TOOL_CALL_START", "It decides to check the weather"], ["TOOL_CALL_ARGS", "…for Pune"],
    ["TOOL_CALL_END", "Tool call sent"], ["TOOL_CALL_RESULT", "31°C, sunny"], ["STATE_DELTA", "Shared data updated"],
    ["TEXT_MESSAGE_START", "A reply begins"], ["TEXT_MESSAGE_CONTENT", "\"Tomorrow in Pune…\""], ["TEXT_MESSAGE_CONTENT", "\"…sunny, 31°C.\""],
    ["TEXT_MESSAGE_END", "Reply complete"], ["RUN_FINISHED", "Done"]];
  let evBusy = false;
  $("ev-play").onclick = async () => {
    if (evBusy) return; evBusy = true; $("ev-play").disabled = true;
    document.querySelectorAll("#ev-groups .chip").forEach((c) => c.classList.remove("lit"));
    for (const [e, say] of RUN) {
      document.querySelector(`#ev-groups [data-ev="${e}"]`).classList.add("lit");
      $("ev-now").innerHTML = `<span class="mono a">${e}</span> · ${esc(say)}`;
      await sleep(650);
    }
    evBusy = false; $("ev-play").disabled = false;
  };

  /* ---------------- mini A2UI renderer (v1.0 basic catalog subset) ---------------- */
  const CATALOG = new Set(["Column", "Row", "Card", "Text", "Button", "Divider"]);
  const getAt = (o, p) => p.split("/").filter(Boolean).reduce((x, k) => (x == null ? x : x[k]), o);
  function setAt(obj, path, value) {
    const parts = path.split("/").filter(Boolean);
    if (!parts.length) return structuredClone(value);
    const copy = structuredClone(obj); let o = copy;
    parts.slice(0, -1).forEach((p) => { o[p] ??= {}; o = o[p]; });
    o[parts.at(-1)] = structuredClone(value);
    return copy;
  }
  function buildSurface(messages) {
    let s = null;
    for (const m of messages) {
      if (m.createSurface) s = { components: {}, data: {} };
      if (m.updateComponents) m.updateComponents.components.forEach((c) => { s.components[c.id] = c; });
      if (m.updateDataModel) s.data = setAt(s.data, m.updateDataModel.path || "/", m.updateDataModel.value);
    }
    return s;
  }
  function renderSurface(surface, onAction, look = {}) {
    const resolve = (v) => (v && typeof v === "object" && "@path" in v ? getAt(surface.data, v["@path"]) : v);
    const draw = (id) => {
      const c = surface.components[id];
      if (!c) return document.createComment(id);
      if (!CATALOG.has(c.component)) return el("p", "a2-refused", `${ic("x", "sm")}Unknown part "${esc(c.component)}" refused. Nothing ran.`);
      switch (c.component) {
        case "Column": case "Row": { const b = el("div", c.component === "Row" ? "a2-row" : "a2-col"); (c.children || []).forEach((ch) => b.append(draw(ch))); return b; }
        case "Card": { const b = el("div", "a2-card"); b.append(draw(c.child)); return b; }
        case "Divider": return el("div", "a2-divider");
        case "Text": { const p = el("p", `a2-text ${c.variant === "caption" ? "caption" : ""} ${look[id] || ""}`); p.textContent = resolve(c.text) ?? ""; return p; }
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
  const flash = (node) => { node.classList.remove("flash"); void node.offsetWidth; node.classList.add("flash"); };

  /* ---------------- A2UI playground ---------------- */
  let pgEvil = false;
  const tiles = [...document.querySelectorAll("#bp-tiles .msgtile")];
  const lightTiles = (which) => tiles.forEach((t, i) => t.classList.toggle("lit", which.includes(i)));
  function pgDraw(changed) {
    const msgs = weatherMessages({ city: $("pg-city").value || "—", temp: `${$("pg-temp").value}°C`, sky: "Sunny · light breeze" });
    if (pgEvil) { msgs[1].updateComponents.components[1].children.push("evil"); msgs[1].updateComponents.components.push({ id: "evil", component: "Script" }); }
    $("pg-surface").replaceChildren(renderSurface(buildSurface(msgs), (name, ctx) => {
      $("pg-out").innerHTML = `<span class="row">${ic("send", "sm")} Sent back to the agent: <span class="chip b mono">${esc(name)}</span>${ctx.city ? `<span class="chip mono">city: ${esc(ctx.city)}</span>` : ""}</span>`;
    }, LOOK));
    if (changed) { lightTiles([2]); flash($("pg-surface")); $("pg-out").innerHTML = `<span class="row">${ic("database", "sm")} Only message 3 changed.</span>`; }
  }
  $("pg-city").addEventListener("input", () => pgDraw(true));
  $("pg-temp").addEventListener("input", () => pgDraw(true));
  $("pg-evil").onclick = () => { pgEvil = true; lightTiles([1]); pgDraw(false); $("pg-out").innerHTML = `<span class="row">${ic("shield", "sm")} Not in the catalog, so it's refused. Google's validator rejects it too.</span>`; };
  $("pg-reset").onclick = () => { pgEvil = false; $("pg-city").value = "Pune"; $("pg-temp").value = 31; lightTiles([0, 1, 2]); pgDraw(false); $("pg-out").innerHTML = `<span class="row">${ic("eye", "sm")} Try the card's buttons.</span>`; };
  $("pg-reset").click();

  /* ---------------- side by side ---------------- */
  let token = 0;
  const SKIES = ["Sunny", "Partly cloudy", "Light rain", "Mostly sunny", "Cloudy"];
  function parseCity(msg) {
    const m = msg.match(/\b(?:in|at|for)\s+([A-Za-z][A-Za-z .'-]*?)(?=\s+(?:tomorrow|today|tonight|this|on|next|now)\b|[?.!,]|$)/i);
    return (m ? m[1] : "your city").trim().replace(/\b\w/g, (x) => x.toUpperCase());
  }
  function fakeWeather(city) {
    let h = 0; for (const ch of city.toLowerCase()) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
    const max = city.toLowerCase() === "pune" ? 31 : 22 + (h % 14);
    return { sky: city.toLowerCase() === "pune" ? "Sunny" : SKIES[h % 5], max, min: max - 9, wind: 6 + (h % 15), days: ["Thu", "Fri", "Sat", "Sun", "Mon"].map((d, i) => `${d} ${max - 2 + ((h >> i) % 5)}°`) };
  }
  const logChip = (n, text, kind = "a") => { const l = $("sbs-l" + n); l.append(el("span", `chip mono ${kind}`, esc(text))); l.scrollTop = l.scrollHeight; };
  const bubble = (n, cls, text) => { const b = el("div", "bubble " + cls); b.textContent = text; $("sbs-c" + n).append(b); return b; };
  async function stream(n, text, t) {
    const b = bubble(n, "bot caret", ""); logChip(n, "TEXT_MESSAGE_START");
    for (const w of text.split(/(?<= )/)) { if (t !== token) return; b.textContent += w; await sleep(60); }
    logChip(n, "TEXT_MESSAGE_CONTENT ×" + text.split(" ").length); logChip(n, "TEXT_MESSAGE_END");
    b.classList.remove("caret");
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
    const long = `Tomorrow in ${city} the maximum temperature is expected to be around ${w.max}°C, minimum ${w.min}°C. ${w.sky}, wind about ${w.wind} km/h. Next days: ${w.days.join(", ")}.`;

    (async () => { // plain chatbot
      logChip(1, "POST /chat", "");
      const wt = el("div", "wait", '<span class="spinner"></span><span>waiting… <b>0.0 s</b></span>'); $("sbs-c1").append(wt);
      const tick = setInterval(() => { wt.querySelector("b").textContent = ((performance.now() - t0) / 1000).toFixed(1) + " s"; }, 100);
      await sleep(3200); clearInterval(tick); if (t !== token) return;
      wt.remove(); bubble(1, "bot", long); logChip(1, "200 OK · one reply", ""); $("sbs-t1").textContent = "3.20 s";
    })();
    (async () => { // + AG-UI
      if (!(await toolPart(2, city, t, t0))) return;
      logChip(2, "STATE_DELTA");
      await stream(2, long, t); if (t === token) logChip(2, "RUN_FINISHED");
    })();
    (async () => { // + AG-UI + A2UI
      if (!(await toolPart(3, city, t, t0))) return;
      logChip(3, "STATE_DELTA · card", "b");
      let msgs = weatherMessages({ city: `${city} · Tomorrow`, temp: `${w.max}°C`, sky: `${w.sky} · wind ${w.wind} km/h` });
      let f = false;
      const box = el("div", "surface"); box.dataset.label = "A2UI card"; box.style.margin = "10px 0 4px"; $("sbs-c3").append(box);
      const draw = () => box.replaceChildren(renderSurface(buildSurface(msgs), onAction, LOOK));
      async function onAction(name) {
        logChip(3, "action: " + name, "b"); await sleep(150); logChip(3, "RUN_STARTED");
        await sleep(300);
        if (name === "show_week") {
          msgs = msgs.concat([
            { version: "1.0", updateComponents: { surfaceId: "weather", components: [
              { id: "body", component: "Column", children: ["place", "temp", "sky", "week_row", "actions"] },
              { id: "week_row", component: "Row", children: ["d0", "d1", "d2", "d3", "d4"] },
              ...[0, 1, 2, 3, 4].map((i) => ({ id: "d" + i, component: "Text", variant: "caption", text: { "@path": `/week/${i}` } }))] } },
            { version: "1.0", updateDataModel: { surfaceId: "weather", path: "/week", value: w.days } }]);
          logChip(3, "STATE_DELTA · +5 days", "b");
        } else {
          f = !f;
          msgs = msgs.concat([{ version: "1.0", updateDataModel: { surfaceId: "weather", path: "/temp", value: f ? `${Math.round(w.max * 9 / 5 + 32)}°F` : `${w.max}°C` } }]);
          logChip(3, "STATE_DELTA · data only", "b");
        }
        draw(); flash(box); logChip(3, "RUN_FINISHED");
      }
      draw();
      await stream(3, `Here's tomorrow in ${city}.`, t); if (t === token) logChip(3, "RUN_FINISHED");
    })();
  }
  $("sbs-send").onclick = sbsRun;
  $("sbs-input").addEventListener("keydown", (e) => { if (e.key === "Enter") sbsRun(); });
  [1, 2, 3].forEach((n) => { $("sbs-c" + n).innerHTML = '<p class="small dim" style="margin:auto;text-align:center">Press <b>Send to all three</b></p>'; });

  /* ---------------- diagram builder (nodes with icons) ---------------- */
  const NS = "http://www.w3.org/2000/svg";
  const svgEl = (tag, attrs = {}, text) => { const e = document.createElementNS(NS, tag); Object.entries(attrs).forEach(([k, v]) => e.setAttribute(k, v)); if (text != null) e.textContent = text; return e; };
  function buildDiagram(svg, { zones, nodes, edges, h = 270 }) {
    svg.innerHTML = "";
    zones.forEach((z) => { svg.append(svgEl("rect", { class: "zone", x: z.x, y: 12, width: z.w, height: h - 22, rx: 14 })); svg.append(svgEl("text", { class: "zone-label", x: z.x + 12, y: 30 }, z.label)); });
    const byId = Object.fromEntries(nodes.map((n) => [n.id, n])), edgeEls = {}, nodeEls = {};
    edges.forEach(([a, b, bend]) => {
      const A = byId[a], B = byId[b];
      const d = bend ? `M${A.x} ${A.y} Q${(A.x + B.x) / 2} ${Math.min(A.y, B.y) + bend} ${B.x} ${B.y}` : `M${A.x} ${A.y} L${B.x} ${B.y}`;
      const l = svgEl("path", { class: "edge", d }); svg.append(l); edgeEls[`${a}|${b}`] = edgeEls[`${b}|${a}`] = l;
    });
    nodes.forEach((n) => {
      const w = n.w || 140, hh = 50, x0 = n.x - w / 2;
      const g = svgEl("g", { class: "nd" });
      g.append(svgEl("rect", { x: x0, y: n.y - hh / 2, width: w, height: hh, rx: 11 }));
      const icon = svgEl("g", { class: "nic", transform: `translate(${x0 + 10} ${n.y - 10}) scale(.84)` }); icon.innerHTML = P[n.ic] || ""; g.append(icon);
      g.append(svgEl("text", { class: "lab", x: x0 + 38, y: n.y - 2 }, n.label));
      g.append(svgEl("text", { class: "sub", x: x0 + 38, y: n.y + 13 }, n.sub));
      svg.append(g); nodeEls[n.id] = g;
    });
    return { byId, edgeEls, nodeEls };
  }
  function hoverTips(diagram, edges, tipEl, tips) {
    const show = (id) => {
      Object.entries(diagram.nodeEls).forEach(([k, g]) => g.classList.toggle("on", k === id));
      Object.values(diagram.edgeEls).forEach((e) => e.classList.remove("on"));
      edges.filter(([a, b]) => a === id || b === id).forEach(([a, b]) => diagram.edgeEls[`${a}|${b}`].classList.add("on"));
      const n = diagram.byId[id], [d, i, o] = tips[id];
      tipEl.innerHTML = `<div class="tile-ic a">${ic(n.ic, "lg")}</div><div style="flex:1"><h3>${n.label}</h3><p>${d}</p>
        <div class="row small" style="margin-top:10px"><span class="chip">${ic("arrow", "sm")}in: ${i}</span><span class="chip a">${ic("send", "sm")}out: ${o}</span></div></div>`;
    };
    Object.entries(diagram.nodeEls).forEach(([id, g]) => { g.addEventListener("mouseenter", () => show(id)); g.addEventListener("click", () => show(id)); });
    return show;
  }

  /* ---------------- generic architecture ---------------- */
  const ZONES = [{ x: 8, w: 304, label: "BROWSER" }, { x: 320, w: 100, label: "NETWORK" }, { x: 428, w: 352, label: "SERVER" }, { x: 788, w: 204, label: "OUTSIDE" }];
  const NODES = [
    { id: "ui", x: 85, y: 92, label: "Chat UI", sub: "what you see", ic: "chat" },
    { id: "render", x: 85, y: 205, label: "A2UI renderer", sub: "draws the UI", ic: "layout" },
    { id: "client", x: 237, y: 148, label: "AG-UI client", sub: "HttpAgent", ic: "monitor" },
    { id: "wire", x: 370, y: 148, w: 90, label: "HTTP", sub: "+ stream", ic: "wire" },
    { id: "endpoint", x: 512, y: 92, label: "Endpoint", sub: "FastAPI /agent", ic: "server" },
    { id: "bridge", x: 512, y: 205, label: "ag-ui-adk", sub: "translator", ic: "swap" },
    { id: "runner", x: 692, y: 92, label: "ADK agent", sub: "the loop", ic: "sync" },
    { id: "tool", x: 692, y: 205, label: "Tool", sub: "your code", ic: "tool" },
    { id: "llm", x: 890, y: 92, label: "LLM", sub: "Gemini", ic: "spark" },
    { id: "api", x: 890, y: 205, label: "Data / API", sub: "weather service", ic: "globe" },
  ];
  const EDGES = [["ui", "client"], ["render", "client"], ["client", "wire"], ["wire", "endpoint"], ["endpoint", "bridge"], ["bridge", "runner"], ["runner", "llm"], ["runner", "tool"], ["tool", "api"]];
  const ARCH_TIPS = {
    ui: ["Where you type and read.", "your typing", "your message"],
    render: ["Turns the agent's blueprint into real buttons and cards.", "A2UI blueprint", "native UI"],
    client: ["Sends your message, listens to the event stream, updates the page.", "your message", "messages + state"],
    wire: ["One request goes up. The reply stays open and streams events down.", "one request", "many events"],
    endpoint: ["The door on the server: one URL, /agent.", "HTTP request", "event stream"],
    bridge: ["Translates between AG-UI and Google ADK, both ways.", "AG-UI input", "AG-UI events"],
    runner: ["Runs the loop: ask the LLM, run the tool it picks, repeat until done.", "your message", "text, tool calls, state"],
    tool: ["Plain code that does real work and builds the UI blueprint.", "arguments", "data + blueprint"],
    llm: ["The brain: understands you and decides the next step.", "the conversation", "text or a tool choice"],
    api: ["Where real data lives.", "a request", "raw data"],
  };
  const archD = buildDiagram($("arch-svg"), { zones: ZONES, nodes: NODES, edges: EDGES });
  hoverTips(archD, EDGES, $("arch-tip"), ARCH_TIPS)("client");

  /* ---------------- step-by-step journeys ---------------- */
  function makeJourney(prefix, diagram, steps) {
    const svg = $(prefix + "-svg");
    const packet = svgEl("g", { class: "packet" });
    packet.append(svgEl("circle", { class: "halo", r: 12 }), svgEl("circle", { r: 6 }));
    svg.append(packet);
    let step = 0, auto = null, anim = null, pos = { ...diagram.byId[steps[0].n] };
    const place = (p) => packet.setAttribute("transform", `translate(${p.x} ${p.y - 34})`);
    place(pos);
    steps.forEach((s, i) => { const b = el("button"); b.title = s.t; b.onclick = () => { stop(); show(i); }; $(prefix + "-dots").append(b); });
    function move(target) {
      cancelAnimationFrame(anim);
      const from = { ...pos }, t0 = performance.now();
      const tick = (now) => {
        const k = Math.min(1, (now - t0) / 600), e = k < .5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
        pos = { x: from.x + (target.x - from.x) * e, y: from.y + (target.y - from.y) * e }; place(pos);
        if (k < 1) anim = requestAnimationFrame(tick);
      };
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
      $(prefix + "-text").innerHTML = `<div class="jr-step"><div class="tile-ic a">${ic(n.ic, "lg")}</div><div><div class="n">Step ${step + 1} of ${steps.length} · ${esc(n.label)}</div><h3>${s.t}</h3><p>${s.p}</p>${s.file ? `<div class="filetag">${ic("file", "sm")}${esc(s.file)}</div>` : ""}</div></div>`;
      $(prefix + "-facts").innerHTML = s.f.map(([i, k, v, plain]) => `<div class="fact">${ic(i)}<span class="k">${k}</span><span class="v ${plain ? "plain" : ""}">${esc(v)}</span></div>`).join("");
      $(prefix + "-prev").disabled = step === 0;
    }
    const stop = () => { clearInterval(auto); auto = null; $(prefix + "-auto").innerHTML = `${ic("play", "sm")}Auto`; };
    $(prefix + "-next").onclick = () => { stop(); show(step === steps.length - 1 ? 0 : step + 1); };
    $(prefix + "-prev").onclick = () => { stop(); show(step - 1); };
    $(prefix + "-auto").onclick = () => {
      if (auto) return stop();
      $(prefix + "-auto").innerHTML = `${ic("pause", "sm")}Pause`;
      if (step === steps.length - 1) show(0);
      auto = setInterval(() => (step >= steps.length - 1 ? stop() : show(step + 1)), 3800);
    };
    Object.entries(diagram.nodeEls).forEach(([id, g]) => g.addEventListener("click", () => { const i = steps.findIndex((s) => s.n === id); if (i >= 0) { stop(); show(i); } }));
    show(0);
  }

  // Generic weather example. Facts: [icon, label, value, plainText?]
  const WEATHER = [
    { n: "ui", t: "You type a question", p: "Just text in a box.", f: [["chat", "You type", "What's the weather in Pune tomorrow?", 1]] },
    { n: "client", t: "The client packs a run", p: "Your message, plus which chat it belongs to.", f: [["send", "Sends", "RunAgentInput"], ["list", "Contains", "threadId · messages · state"]] },
    { n: "wire", t: "One request, line stays open", p: "Events will stream back on the same line.", f: [["send", "Request", "POST /agent"], ["wire", "Reply", "event stream (SSE)"]] },
    { n: "endpoint", t: "Server says \"started\"", p: "So the page can show progress straight away.", f: [["zap", "Event", "RUN_STARTED"], ["eye", "You see", "agent is working…", 1]] },
    { n: "bridge", t: "Translated for Google ADK", p: "The chat becomes an ADK session.", f: [["swap", "From", "AG-UI message"], ["arrow", "To", "ADK session + message"]] },
    { n: "llm", t: "The LLM decides", p: "It can't know the weather, so it picks a tool.", f: [["spark", "Decides", "call get_weather"], ["list", "With", "city = \"Pune\""]] },
    { n: "bridge", t: "You see it happening", p: "The tool choice streams to the page right away.", f: [["zap", "Event", "TOOL_CALL_START"], ["eye", "You see", "Checking the weather…", 1]] },
    { n: "tool", t: "The tool runs", p: "Plain code, not the model.", f: [["tool", "Calls", "get_weather(city=\"Pune\")"]] },
    { n: "api", t: "Real data comes back", p: "From the weather service.", f: [["globe", "Asks", "forecast for Pune"], ["database", "Gets back", "31°C · sunny · wind 12 km/h", 1]] },
    { n: "tool", t: "Tool saves data and builds the card", p: "Shared state + an A2UI blueprint.", f: [["database", "Saves", "state.weather"], ["layout", "Builds", "A2UI card → state.a2ui"]] },
    { n: "wire", t: "Changes and reply stream down", p: "Only what changed is sent.", f: [["sync", "Event", "STATE_DELTA"], ["text", "Event", "TEXT_MESSAGE_* · RUN_FINISHED"]] },
    { n: "render", t: "The card appears", p: "Drawn with the app's own parts.", f: [["layout", "Draws", "Card · Text · Button"], ["eye", "You see", "Pune · 31°C · [Next 5 days]", 1]] },
    { n: "ui", t: "You tap a button, and it loops", p: "The tap goes back as a new run.", f: [["send", "Sends", "action: show_week"], ["sync", "Then", "back to step 2", 1]] },
  ];
  makeJourney("jr", buildDiagram($("jr-svg"), { zones: ZONES, nodes: NODES, edges: EDGES }), WEATHER);

  /* ---------------- case study: maze + before/after ---------------- */
  const PAGES = [["home", "Home", 1], ["film", "Movie", 2], ["calendar", "Date", 1], ["pin", "Cinema", 2], ["clock", "Time", 1],
    ["users", "People", 1], ["seat", "Seats", 4], ["cup", "Snacks", 2], ["tag", "Offer", 2], ["card", "Payment", 3], ["ticket", "Ticket", 1]];
  const drawMaze = () => {
    $("maze").innerHTML = PAGES.map(([i, t], k) => `${k ? `<span class="ar">${ic("arrow", "sm")}</span>` : ""}<div class="pg">${ic(i)}${t}</div>`).join("");
    $("mz-pages").textContent = "0"; $("mz-clicks").textContent = "0";
  };
  drawMaze();
  let mz = false;
  $("mz-play").onclick = async () => {
    if (mz) return; mz = true; drawMaze();
    const pgs = [...$("maze").querySelectorAll(".pg")]; let clicks = 0;
    for (let k = 0; k < PAGES.length; k++) {
      pgs.forEach((p) => p.classList.remove("on")); pgs[k].classList.add("on");
      clicks += PAGES[k][2]; $("mz-pages").textContent = k + 1; $("mz-clicks").textContent = clicks;
      await sleep(450);
    }
    mz = false;
  };
  $("vs-before").innerHTML = PAGES.map(([i, t]) => `<span class="s">${ic(i)}${t}</span>`).join("");
  $("vs-after").innerHTML = [["layout", "Show cards"], ["seat", "Seat map"], ["cup", "Snacks & code"], ["check", "Confirm"], ["ticket", "E-ticket"], ["list", "My bookings"]]
    .map(([i, t]) => `<span class="s">${ic(i)}${t}</span>`).join("");

  /* ---------------- case study: the booking journey ---------------- */
  const CB_ZONES = [{ x: 8, w: 304, label: "BROWSER" }, { x: 320, w: 100, label: "NETWORK" }, { x: 428, w: 352, label: "SERVER" }, { x: 788, w: 204, label: "OUTSIDE" }];
  const CB_NODES = [
    { id: "ui", x: 85, y: 92, label: "You", sub: "chat box", ic: "user" },
    { id: "render", x: 85, y: 205, label: "Cards & seats", sub: "A2UI renderer", ic: "layout" },
    { id: "client", x: 237, y: 148, label: "AG-UI client", sub: "assistant.js", ic: "monitor" },
    { id: "wire", x: 370, y: 148, w: 90, label: "/agent", sub: "server.py", ic: "server" },
    { id: "agent", x: 512, y: 92, label: "ADK agent", sub: "agent.py", ic: "sync" },
    { id: "guard", x: 512, y: 205, label: "Guard", sub: "guards.py", ic: "shield" },
    { id: "tools", x: 692, y: 92, label: "Tools", sub: "tools · checkout", ic: "tool" },
    { id: "data", x: 692, y: 205, label: "Cinema data", sub: "cinema · extras", ic: "database" },
    { id: "llm", x: 890, y: 148, label: "Gemini", sub: "the LLM", ic: "spark" },
  ];
  const CB_EDGES = [["ui", "client"], ["render", "client"], ["client", "wire"], ["wire", "agent"], ["agent", "guard"], ["agent", "tools"], ["guard", "tools"], ["tools", "data"], ["agent", "llm", -75], ["ui", "render"]];
  const CB = [
    { n: "ui", t: "You ask", p: "One sentence instead of five pages.", f: [["chat", "You type", "Book 2 tickets for Dune: Part Three tonight", 1]] },
    { n: "wire", t: "Sent to the agent", p: "Same chat = same session on the server.", f: [["send", "Request", "POST /agent"], ["list", "Carries", "threadId · your message"]], file: "web/assistant.js → app/server.py" },
    { n: "llm", t: "Gemini understands", p: "It pulls out what matters and picks a tool.", f: [["film", "Movie", "Dune: Part Three", 1], ["users", "People", "2", 1], ["spark", "Picks", "find_showtimes"]] },
    { n: "client", t: "You see progress", p: "Before the tool even finishes.", f: [["zap", "Event", "TOOL_CALL_START"], ["eye", "You see", "finding showtimes…", 1]] },
    { n: "tools", t: "find_showtimes runs", p: "Plain Python looks up tonight's shows.", f: [["tool", "Calls", "find_showtimes(movie, party_size=2)"]], file: "app/tools.py" },
    { n: "data", t: "Shows come back", p: "From the cinema data, with prices.", f: [["database", "Returns", "tonight's shows at 6 cinemas", 1]], file: "app/cinema.py" },
    { n: "render", t: "Show cards appear", p: "Built by code, validated, sent in state. No extra model call.", f: [["layout", "A2UI", "date chips + one card per show"], ["eye", "You see", "19:15 · 21:40 … [Pick]", 1]], file: "app/ui.py" },
    { n: "tools", t: "You tap Pick", p: "The tap goes back as an action.", f: [["tool", "Calls", "show_seat_map(show_id)"], ["seat", "Returns", "seat map, best seats D5 D6 ticked", 1]], file: "app/seatmap.py" },
    { n: "render", t: "You tap Hold: one seat just sold", p: "Only that seat is redrawn; the next best are ticked.", f: [["tool", "Calls", "hold_seats(show_id, [D5, D6])"], ["sync", "Update", "seat D5 replaced by id → D6 D7"], ["eye", "You see", "booking panel updates live", 1]], file: "app/tools.py" },
    { n: "data", t: "Snacks and offer code", p: "Money is always computed by code.", f: [["tool", "Calls", "add_extras([popcorn], \"SNACKS20\")"], ["card", "Returns", "total from bill()", 1]], file: "app/checkout.py · app/extras.py" },
    { n: "client", t: "Confirm payment", p: "A tool that runs in your browser. The run pauses for you.", f: [["pause", "Agent asks", "confirm_payment(total)"], ["check", "You", "approve", 1]], file: "web/assistant.js" },
    { n: "guard", t: "The guard checks", p: "Booking is blocked unless payment was approved.", f: [["shield", "Checks", "confirm_payment approved?"], ["check", "Result", "allowed", 1]], file: "app/guards.py" },
    { n: "render", t: "Your e-ticket", p: "Booked, shown as a ticket, saved to My bookings.", f: [["tool", "Calls", "book_tickets()"], ["ticket", "You see", "e-ticket + booking reference", 1], ["list", "Also", "listed in My bookings", 1]], file: "app/checkout.py · web/bookings.js" },
  ];
  makeJourney("cb", buildDiagram($("cb-svg"), { zones: CB_ZONES, nodes: CB_NODES, edges: CB_EDGES }), CB);

  /* ---------------- start ---------------- */
  const start = parseInt(location.hash.slice(2), 10);
  go(start ? start - 1 : 0);
})();
