/* Beyond the Chat Box — deck engine + every interactive demo.
   Plain JavaScript, no build step, no dependencies. All demos are simulations:
   nothing here calls a real agent, so the deck works offline on GitHub Pages. */
(() => {
  "use strict";

  /* ======================= helpers ======================= */
  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };

  /** Pretty, coloured JSON. Accepts an object or a JSON string. */
  function hlJSON(value, indent = 2) {
    const text = typeof value === "string" ? value : JSON.stringify(value, null, indent);
    return esc(text).replace(
      /("(\\u[a-fA-F0-9]{4}|\\[^u]|[^\\"])*"(\s*:)?|\b(true|false|null)\b|-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?)/g,
      (m) => {
        let c = "n";
        if (m.startsWith('"')) c = m.trimEnd().endsWith(":") ? "k" : "s";
        else if (/true|false|null/.test(m)) c = "b";
        return `<span class="${c}">${m}</span>`;
      });
  }
  /** Small one-pass highlighter for Python / JS / HTTP snippets. */
  function hlCode(src) {
    return esc(src).replace(
      /(#[^\n]*|(?<![:\w])\/\/[^\n]*)|("""[\s\S]*?"""|"[^"\n]*"|'[^'\n]*'|`[^`\n]*`)|\b(from|import|def|return|await|const|let|new|async|if|not|None|True|False)\b|\b([a-zA-Z_]\w*)(?=\()/g,
      (m, cm, str, kw, fn) => cm ? `<span class="cm">${cm}</span>` : str ? `<span class="s">${str}</span>`
        : kw ? `<span class="kw">${kw}</span>` : `<span class="fn">${fn}</span>`);
  }
  const evColor = (type) =>
    /^TOOL/.test(type) ? "var(--amber)" : /^STATE|MESSAGES_SNAPSHOT/.test(type) ? "var(--lime)"
      : /ERROR/.test(type) ? "var(--red)" : /^(RAW|CUSTOM)/.test(type) ? "var(--violet)" : "var(--cyan)";

  /* ======================= deck engine ======================= */
  const slides = [...document.querySelectorAll(".slide")];
  const enterHooks = new Map(); // slide index -> fn called on enter
  let current = 0;

  function go(i) {
    i = Math.max(0, Math.min(slides.length - 1, i));
    slides.forEach((s, k) => { s.classList.toggle("active", k === i); s.classList.toggle("before", k < i); });
    current = i;
    $("counter").textContent = `${String(i + 1).padStart(2, "0")} / ${slides.length}`;
    $("progress").style.width = `${((i + 1) / slides.length) * 100}%`;
    $("chapter").textContent = slides[i].dataset.chapter || "";
    $("btn-prev").disabled = i === 0;
    $("btn-next").disabled = i === slides.length - 1;
    if (location.hash !== `#/${i + 1}`) history.replaceState(null, "", `#/${i + 1}`);
    document.title = `${slides[i].dataset.title} · AG-UI & A2UI`;
    slides[i].scrollTop = 0;
    enterHooks.get(i)?.();
  }
  const onEnter = (anchorOrTitle, fn) => {
    const i = slides.findIndex((s) => s.dataset.anchor === anchorOrTitle || s.dataset.title === anchorOrTitle);
    if (i >= 0) enterHooks.set(i, fn);
  };
  const indexOfAnchor = (a) => slides.findIndex((s) => s.dataset.anchor === a);

  $("btn-prev").onclick = () => go(current - 1);
  $("btn-next").onclick = () => go(current + 1);
  $("btn-full").onclick = toggleFull;
  function toggleFull() {
    if (!document.fullscreenElement) document.documentElement.requestFullscreen?.().catch(() => {});
    else document.exitFullscreen?.();
  }

  // overview
  const ov = $("overview");
  slides.forEach((s, i) => {
    const b = el("button", "", `<small>${String(i + 1).padStart(2, "0")} · ${esc(s.dataset.chapter || "")}</small>${esc(s.dataset.title)}`);
    b.onclick = () => { closeOverview(); go(i); };
    $("ov-grid").append(b);
  });
  function openOverview() { [...$("ov-grid").children].forEach((b, i) => b.classList.toggle("on", i === current)); ov.classList.add("open"); }
  function closeOverview() { ov.classList.remove("open"); }
  $("btn-overview").onclick = openOverview;
  $("ov-close").onclick = closeOverview;

  document.addEventListener("keydown", (e) => {
    const t = e.target;
    if (t.matches?.("input, select, textarea")) return;
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    const k = e.key;
    if (k === "Escape") return closeOverview();
    if (k === "o" || k === "O") { ov.classList.contains("open") ? closeOverview() : openOverview(); return; }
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
    if (Math.abs(dx) > 70 && Math.abs(dx) > Math.abs(dy) * 1.6 && !e.target.closest("pre, .terminal, .sbs-log, .tbl-wrap")) go(current + (dx < 0 ? 1 : -1));
    touch = null;
  });
  window.addEventListener("hashchange", () => { const n = parseInt(location.hash.slice(2), 10); if (n && n - 1 !== current) go(n - 1); });

  /* ======================= roadmap ======================= */
  [
    ["01", "The problem", "Why a chat box isn't enough", "problem"],
    ["02", "AG-UI", "The live connection: events and requests", "agui"],
    ["03", "A2UI", "UI as data, with a playground", "a2ui"],
    ["04", "Side by side ★", "One question, three apps, live", "sbs"],
    ["05", "Architecture deep dive ★", "Follow one message through every component", "arch"],
    ["06", "Case study", "Putting it all together in a real app", "case"],
  ].forEach(([n, t, d, a]) => {
    const b = el("button", "", `<span class="num">${n}</span><h3>${t}</h3><p>${d}</p>${t.includes("★") ? '<span class="star c-cyan">★</span>' : ""}`);
    b.onclick = () => go(indexOfAnchor(a));
    $("roadmap").append(b);
  });

  /* ======================= protocol orbit ======================= */
  const ORBIT = {
    mcp: { c: "var(--amber)", t: "MCP · Model Context Protocol", by: "Anthropic · Nov 2024",
      d: "How an agent reaches <b>tools and data</b>: databases, files, APIs. The agent is the client; each tool provider is a server.",
      a: "<b>Analogy:</b> the agent's toolbox." },
    a2a: { c: "var(--blue)", t: "A2A · Agent2Agent", by: "Google · Apr 2025 · now under the Linux Foundation",
      d: "How one agent <b>hands work to another agent</b>, even one built with a different framework by a different team.",
      a: "<b>Analogy:</b> colleagues emailing each other a task." },
    agui: { c: "var(--cyan)", t: "AG-UI · Agent–User Interaction", by: "CopilotKit · May 2025",
      d: "How an agent and the <b>app in front of a person</b> talk <b>live</b>: streamed text, tool progress, shared state and pauses for approval. <br><br><span class='pill c'>today's focus</span>",
      a: "<b>Analogy:</b> a phone call with live commentary, instead of a letter that arrives at the end." },
    a2ui: { c: "var(--violet)", t: "A2UI · Agent-to-User Interface", by: "Google · Dec 2025",
      d: "Not a connection but a <b>format</b>: the JSON blueprint of a screen. It rides <i>inside</i> AG-UI (or A2A) messages. <br><br><span class='pill v'>today's focus</span>",
      a: "<b>Analogy:</b> flat-pack furniture instructions. The agent sends the instructions; the app already owns the parts (its components) and assembles them." },
  };
  function showOrbit(k) {
    document.querySelectorAll("#orbit .node").forEach((n) => n.classList.toggle("on", n.dataset.k === k));
    const o = ORBIT[k];
    $("orbit-detail").innerHTML = `<div class="eyebrow" style="color:${o.c}">${o.by}</div><h3 style="color:${o.c}">${o.t}</h3><p>${o.d}</p><div class="analogy">${o.a}</div>`;
  }
  document.querySelectorAll("#orbit .node").forEach((n) => { n.onclick = () => showOrbit(n.dataset.k); n.onmouseenter = () => showOrbit(n.dataset.k); });
  showOrbit("agui");

  /* ======================= event explorer ======================= */
  const T = "t-42", R = "r-1";
  const EVENTS = {
    Lifecycle: [
      ["RUN_STARTED", "A run began. Show a busy state.", { type: "RUN_STARTED", threadId: T, runId: R }],
      ["STEP_STARTED", "Optional: a named step inside the run starts.", { type: "STEP_STARTED", stepName: "look_up_forecast" }],
      ["STEP_FINISHED", "That step is done.", { type: "STEP_FINISHED", stepName: "look_up_forecast" }],
      ["RUN_FINISHED", "Done. Hide the spinner, unlock the input.", { type: "RUN_FINISHED", threadId: T, runId: R }],
      ["RUN_ERROR", "Something failed. Show the message.", { type: "RUN_ERROR", message: "Weather service timed out", code: "TOOL_ERROR" }],
    ],
    Text: [
      ["TEXT_MESSAGE_START", "A new assistant bubble begins.", { type: "TEXT_MESSAGE_START", messageId: "m-7", role: "assistant" }],
      ["TEXT_MESSAGE_CONTENT", "The next piece of text. Append it to the bubble.", { type: "TEXT_MESSAGE_CONTENT", messageId: "m-7", delta: "Tomorrow will be " }],
      ["TEXT_MESSAGE_END", "The bubble is complete.", { type: "TEXT_MESSAGE_END", messageId: "m-7" }],
    ],
    "Tool calls": [
      ["TOOL_CALL_START", "The agent decided to call a tool.", { type: "TOOL_CALL_START", toolCallId: "tc-1", toolCallName: "get_weather", parentMessageId: "m-7" }],
      ["TOOL_CALL_ARGS", "Arguments stream in as pieces of JSON text.", { type: "TOOL_CALL_ARGS", toolCallId: "tc-1", delta: '{"city": "Pune"}' }],
      ["TOOL_CALL_END", "All arguments sent.", { type: "TOOL_CALL_END", toolCallId: "tc-1" }],
      ["TOOL_CALL_RESULT", "What the tool returned.", { type: "TOOL_CALL_RESULT", messageId: "m-8", toolCallId: "tc-1", role: "tool", content: '{"max_c": 31, "sky": "sunny"}' }],
    ],
    State: [
      ["STATE_SNAPSHOT", "The whole shared state, e.g. at the start.", { type: "STATE_SNAPSHOT", snapshot: { city: "Pune", unit: "C" } }],
      ["STATE_DELTA", "Only what changed, as JSON Patch (RFC 6902).", { type: "STATE_DELTA", delta: [{ op: "replace", path: "/temp", value: 31 }] }],
      ["MESSAGES_SNAPSHOT", "The full conversation, e.g. after reconnecting.", { type: "MESSAGES_SNAPSHOT", messages: [{ id: "m-1", role: "user", content: "Weather in Pune?" }] }],
    ],
    Special: [
      ["RAW", "The framework's own event, passed through.", { type: "RAW", source: "adk", event: { "...": "framework specific" } }],
      ["CUSTOM", "Your own app-specific event. Prefer standard ones.", { type: "CUSTOM", name: "show_confetti", value: { reason: "booking done" } }],
    ],
  };
  let evFam = "Lifecycle";
  function drawEvTabs() {
    $("ev-tabs").innerHTML = "";
    Object.keys(EVENTS).forEach((f) => {
      const b = el("button", "tab" + (f === evFam ? " on" : ""), f);
      b.onclick = () => { evFam = f; drawEvTabs(); };
      $("ev-tabs").append(b);
    });
    $("ev-list").innerHTML = "";
    EVENTS[evFam].forEach(([name, desc, json], i) => {
      const b = el("button", "ev-item", `<span style="color:${evColor(name)}">${name}</span><small>${desc}</small>`);
      b.onclick = () => { [...$("ev-list").children].forEach((x) => x.classList.remove("on")); b.classList.add("on"); $("ev-name").textContent = name; $("ev-json").innerHTML = hlJSON(json); };
      $("ev-list").append(b);
      if (i === 0) b.click();
    });
  }
  drawEvTabs();

  const RUN_SCRIPT = [
    { type: "RUN_STARTED", threadId: T, runId: R },
    { type: "TOOL_CALL_START", toolCallId: "tc-1", toolCallName: "get_weather" },
    { type: "TOOL_CALL_ARGS", toolCallId: "tc-1", delta: '{"city":"Pune"}' },
    { type: "TOOL_CALL_END", toolCallId: "tc-1" },
    { type: "TOOL_CALL_RESULT", toolCallId: "tc-1", content: '{"max_c":31,"sky":"sunny"}' },
    { type: "STATE_DELTA", delta: [{ op: "add", path: "/weather", value: { max_c: 31, sky: "sunny" } }] },
    { type: "TEXT_MESSAGE_START", messageId: "m-7", role: "assistant" },
    { type: "TEXT_MESSAGE_CONTENT", messageId: "m-7", delta: "Tomorrow in Pune: " },
    { type: "TEXT_MESSAGE_CONTENT", messageId: "m-7", delta: "sunny, 31°C." },
    { type: "TEXT_MESSAGE_END", messageId: "m-7" },
    { type: "RUN_FINISHED", threadId: T, runId: R },
  ];
  let evPlaying = false;
  $("ev-play").onclick = async () => {
    if (evPlaying) return;
    evPlaying = true; $("ev-play").disabled = true;
    const term = $("ev-term"); term.innerHTML = "";
    for (const ev of RUN_SCRIPT) {
      const { type, ...rest } = ev;
      const line = el("div", "ln", `<span class="muted">data:</span> {"type":"<span class="t" style="color:${evColor(type)}">${type}</span>"${esc(JSON.stringify(rest).slice(1, -1) ? "," + JSON.stringify(rest).slice(1, -1) : "")}}`);
      term.append(line); term.scrollTop = term.scrollHeight;
      await sleep(420);
    }
    term.append(el("div", "ln muted", "── stream closed ──"));
    term.scrollTop = term.scrollHeight;
    evPlaying = false; $("ev-play").disabled = false;
  };

  /* ======================= RunAgentInput ======================= */
  const RAI = {
    threadId: ["t-42", "The <b>conversation</b> id. Same id = same conversation. <span class='mono c-cyan'>ag-ui-adk</span> turns it into an ADK <b>session</b>, so the agent remembers earlier turns."],
    runId: ["r-7", "This <b>one turn</b>. Every event that comes back carries it, so the app knows which run an event belongs to."],
    messages: [[{ id: "m-1", role: "user", content: "What's the weather in Pune tomorrow?" }],
      "The conversation so far, newest last. Roles: <span class='mono'>user</span>, <span class='mono'>assistant</span>, <span class='mono'>tool</span>. A browser tool's answer (like \"approved\") is added here as a <span class='mono'>tool</span> message."],
    tools: [[{ name: "confirm_send", description: "Ask the user before sending.", parameters: { type: "object", properties: { summary: { type: "string" } } } }],
      "Tools that live <b>in the browser</b>, like a confirm dialog. The agent may call them; the app runs them and sends back the answer. This is how <b class='c-amber'>human in the loop</b> works."],
    state: [{ unit: "C" }, "The app's copy of <b class='c-lime'>shared state</b>. The agent reads it as session state. Changes the user made on screen travel to the agent this way."],
    context: [[{ description: "User's timezone", value: "Asia/Kolkata" }], "Extra facts for this run: the page the user is on, their timezone, a selected item…"],
    forwardedProps: [{}, "Anything extra your own server wants. Passed through untouched."],
  };
  (function drawRAI() {
    const keys = Object.keys(RAI);
    let html = "{\n";
    keys.forEach((k, i) => {
      const val = JSON.stringify(RAI[k][0], null, 2).replace(/\n/g, "\n  ");
      html += `  <span class="fld" data-f="${k}">${hlJSON(`"${k}": ${val}`)}</span>${i < keys.length - 1 ? "," : ""}\n`;
    });
    $("rai").innerHTML = html + "}";
    const show = (k) => {
      document.querySelectorAll("#rai .fld").forEach((f) => f.classList.toggle("on", f.dataset.f === k));
      $("rai-detail").innerHTML = `<div class="eyebrow">field</div><h3 class="mono c-cyan">${k}</h3><p>${RAI[k][1]}</p>`;
    };
    document.querySelectorAll("#rai .fld").forEach((f) => { f.onclick = () => show(f.dataset.f); f.onmouseenter = () => show(f.dataset.f); });
    show("threadId");
  })();

  /* ======================= mini A2UI renderer (v1.0, basic catalog subset) ======================= */
  const CATALOG_ID = "https://a2ui.org/specification/v1_0/catalogs/basic/catalog.json";
  const CATALOG = new Set(["Column", "Row", "Card", "Text", "Button", "Divider"]);
  const getAt = (obj, path) => path.split("/").filter(Boolean).reduce((o, k) => (o == null ? o : o[k]), obj);
  function setAt(obj, path, value) {
    const parts = path.split("/").filter(Boolean);
    if (!parts.length) return structuredClone(value);
    const copy = structuredClone(obj); let o = copy;
    parts.slice(0, -1).forEach((p) => { o[p] ??= {}; o = o[p]; });
    o[parts.at(-1)] = structuredClone(value);
    return copy;
  }
  function buildSurfaces(messages) {
    const surfaces = new Map();
    for (const m of messages) {
      if (m.createSurface) surfaces.set(m.createSurface.surfaceId, { components: {}, data: {} });
      if (m.updateComponents) { const s = surfaces.get(m.updateComponents.surfaceId); m.updateComponents.components.forEach((c) => { s.components[c.id] = c; }); }
      if (m.updateDataModel) { const s = surfaces.get(m.updateDataModel.surfaceId); s.data = setAt(s.data, m.updateDataModel.path || "/", m.updateDataModel.value); }
      if (m.deleteSurface) surfaces.delete(m.deleteSurface.surfaceId);
    }
    return surfaces;
  }
  /** Draw a surface. `look` maps component ids to the app's own styles (the app owns the look). */
  function renderSurface(surfaceId, surface, onAction, look = {}) {
    const resolve = (v) => (v && typeof v === "object" && "@path" in v ? getAt(surface.data, v["@path"]) : v);
    const deep = (o) => Object.fromEntries(Object.entries(o || {}).map(([k, v]) => [k, resolve(v)]));
    const draw = (id) => {
      const c = surface.components[id];
      if (!c) return document.createComment(id);
      if (!CATALOG.has(c.component)) return el("p", "a2-refused", `⛔ Refused unknown component "${esc(c.component)}". Nothing ran.`);
      switch (c.component) {
        case "Column": case "Row": { const box = el("div", c.component === "Row" ? "a2-row" : "a2-col"); (c.children || []).forEach((ch) => box.append(draw(ch))); return box; }
        case "Card": { const box = el("div", "a2-card"); box.append(draw(c.child)); return box; }
        case "Divider": return el("div", "a2-divider");
        case "Text": { const p = el("p", `a2-text ${c.variant === "caption" ? "caption" : ""} ${look[id] || ""}`); p.textContent = resolve(c.text) ?? ""; return p; }
        case "Button": {
          const b = el("button", `a2-btn ${c.variant === "primary" ? "primary" : ""}`); b.append(draw(c.child));
          b.onclick = () => { const ev = c.action?.event; if (ev) onAction?.({ version: "1.0", action: { name: ev.name, surfaceId, sourceComponentId: id, timestamp: new Date().toISOString(), context: deep(ev.context) } }); };
          return b;
        }
      }
    };
    return draw("root");
  }
  const LOOK = { place: "h2", temp: "h1" };
  const SKY = { Sunny: "☀️", Cloudy: "☁️", Rain: "🌧️", Storm: "⛈️", "Partly cloudy": "⛅", "Light rain": "🌦️", "Mostly sunny": "🌤️" };
  function weatherMessages(data) {
    return [
      { version: "1.0", createSurface: { surfaceId: "weather", catalogId: CATALOG_ID } },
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

  /* ======================= A2UI playground ======================= */
  let pgEvil = false;
  function pgData() { const sky = $("pg-sky").value; return { city: $("pg-city").value || "—", temp: `${$("pg-temp").value}°C`, sky: `${SKY[sky]} ${sky}` }; }
  function pgDraw(changed) {
    const msgs = weatherMessages(pgData());
    if (pgEvil) {
      msgs[1].updateComponents.components[1].children.push("evil");
      msgs.push({ version: "1.0", updateComponents: { surfaceId: "weather", components: [{ id: "evil", component: "Script", text: "steal(document.cookie)" }] } });
    }
    const parts = msgs.map((m, i) => {
      const h = hlJSON(m);
      return (changed && i === 2) || (pgEvil && i === 3) ? `<span class="hl">${h}</span>` : h;
    });
    $("pg-json").innerHTML = `<span class="cm">// 1 · open a surface</span>\n${parts[0]}\n<span class="cm">// 2 · the components: a FLAT list, linked by id</span>\n${parts[1]}\n<span class="cm">// 3 · the data the components point at (@path)</span>\n${parts[2]}${pgEvil ? `\n<span class="cm">// 4 · something the catalog doesn't know</span>\n${parts[3]}` : ""}`;
    $("pg-changed").textContent = changed ? "only updateDataModel changed ✓" : pgEvil ? "" : "";
    const s = buildSurfaces(msgs).get("weather");
    const node = renderSurface("weather", s, (action) => {
      $("pg-out").innerHTML = `<div class="code-title"><span>⇧ sent back to the agent (A2UI action)</span><span class="c-cyan">→ next AG-UI run</span></div><pre class="code">${hlJSON(action)}</pre>`;
    }, LOOK);
    $("pg-surface").replaceChildren(node);
    if (changed) { $("pg-surface").classList.remove("flash"); void $("pg-surface").offsetWidth; $("pg-surface").classList.add("flash"); }
    if (pgEvil) $("pg-out").innerHTML = `<div class="banner bad">Google's validator on the server says: Unrecognized component type 'Script'. The renderer refuses it too. No code from the agent ever runs.</div>`;
  }
  ["pg-city", "pg-temp", "pg-sky"].forEach((id) => $(id).addEventListener("input", () => pgDraw(true)));
  $("pg-evil").onclick = () => { pgEvil = true; pgDraw(false); };
  $("pg-reset").onclick = () => { pgEvil = false; $("pg-city").value = "Pune"; $("pg-temp").value = 31; $("pg-sky").value = "Sunny"; $("pg-out").innerHTML = '<p class="small muted">Tip: the Text component only has <span class="mono">body</span> and <span class="mono">caption</span> variants. The <b>app</b> decides that the temperature is big. The agent never controls fonts or colours.</p>'; pgDraw(false); };
  $("pg-reset").click();

  /* ======================= side-by-side demo ======================= */
  let sbsToken = 0;
  const slow = () => ($("sbs-slow").checked ? 2.4 : 1);
  const wait = (ms) => sleep(ms * slow());
  function parseCity(msg) {
    const m = msg.match(/\b(?:in|at|for)\s+([A-Za-z][A-Za-z .'-]*?)(?=\s+(?:tomorrow|today|tonight|this|on|next|now)\b|[?.!,]|$)/i);
    const c = (m ? m[1] : "your city").trim();
    return c.replace(/\b\w/g, (x) => x.toUpperCase());
  }
  function fakeWeather(city) {
    let h = 0; for (const ch of city.toLowerCase()) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
    const skies = ["Sunny", "Partly cloudy", "Light rain", "Mostly sunny", "Cloudy"];
    const sky = skies[h % skies.length];
    const max = city.toLowerCase() === "pune" ? 31 : 22 + (h % 14), min = max - 8 - (h % 4), wind = 6 + (h % 17);
    const days = ["Thu", "Fri", "Sat", "Sun", "Mon"].map((d, i) => `${d} ${max - 2 + ((h >> i) % 5)}°`);
    return { sky, icon: SKY[sky], max, min, wind, days };
  }
  const sbsLog = (n, html) => { const l = $("sbs-l" + n); const d = el("div", "", html); l.append(d); l.scrollTop = l.scrollHeight; };
  const evLine = (type, rest = "") => `<span style="color:${evColor(type)}">${type}</span> ${esc(rest)}`;
  const bubble = (n, cls, text) => { const b = el("div", "bubble " + cls); b.textContent = text; $("sbs-c" + n).append(b); return b; };
  async function streamText(n, text, token) {
    const b = bubble(n, "bot caret", "");
    sbsLog(n, evLine("TEXT_MESSAGE_START", 'role:"assistant"'));
    const words = text.split(/(?<= )/);
    for (const w of words) {
      if (token !== sbsToken) return;
      b.textContent += w; sbsLog(n, evLine("TEXT_MESSAGE_CONTENT", `delta:"${w}"`));
      await wait(70);
    }
    b.classList.remove("caret");
    sbsLog(n, evLine("TEXT_MESSAGE_END"));
  }
  async function toolPart(n, city, token, t0) {
    await wait(120); if (token !== sbsToken) return false;
    sbsLog(n, evLine("RUN_STARTED")); $("sbs-t" + n).textContent = ((performance.now() - t0) / 1000 / slow()).toFixed(2) + " s";
    await wait(150); if (token !== sbsToken) return false;
    const chip = el("div", "toolchip", `<span class="spinner"></span> get_weather(city: "${esc(city)}")…`); $("sbs-c" + n).append(chip);
    sbsLog(n, evLine("TOOL_CALL_START", 'toolCallName:"get_weather"'));
    await wait(100); sbsLog(n, evLine("TOOL_CALL_ARGS", `delta:'{"city":"${city}"}'`));
    await wait(100); sbsLog(n, evLine("TOOL_CALL_END"));
    await wait(1100); if (token !== sbsToken) return false;
    sbsLog(n, evLine("TOOL_CALL_RESULT", "content:'{max_c, sky, wind…}'"));
    chip.className = "toolchip done"; chip.innerHTML = `✓ get_weather(city: "${esc(city)}")`;
    return true;
  }
  async function sbsRun() {
    const token = ++sbsToken; const msg = $("sbs-input").value.trim() || "What's the weather in Pune tomorrow?";
    const city = parseCity(msg), w = fakeWeather(city);
    [1, 2, 3].forEach((n) => { $("sbs-c" + n).innerHTML = ""; $("sbs-l" + n).innerHTML = ""; $("sbs-t" + n).textContent = "…"; bubble(n, "user", msg); });
    const t0 = performance.now();
    const longText = `Tomorrow in ${city} the maximum temperature is expected to be around ${w.max}°C with a minimum of ${w.min}°C. Conditions: ${w.sky.toLowerCase()}. Wind about ${w.wind} km/h. Over the next five days: ${w.days.join(", ")}. Let me know if you need anything else!`;

    // ① plain chatbot: one request, silence, one answer
    (async () => {
      sbsLog(1, `<span class="c-blue">→ POST /chat</span> {"message": "${esc(msg.slice(0, 30))}…"}`);
      const waitEl = el("div", "wait", '<span class="spinner"></span><span>waiting… <b class="mono">0.0 s</b></span>'); $("sbs-c1").append(waitEl);
      const tick = setInterval(() => { waitEl.querySelector("b").textContent = ((performance.now() - t0) / 1000 / slow()).toFixed(1) + " s"; }, 100);
      await wait(3200); clearInterval(tick); if (token !== sbsToken) return;
      waitEl.remove(); bubble(1, "bot", longText);
      sbsLog(1, `<span class="c-blue">← 200 OK</span> {"reply": "Tomorrow in ${esc(city)} the maximum…"}`);
      sbsLog(1, `<span class="muted">(nothing else ever arrives)</span>`);
      $("sbs-t1").textContent = "3.20 s";
    })();

    // ② + AG-UI: events, progress, streamed text, shared state
    (async () => {
      sbsLog(2, `<span class="c-blue">→ POST /agent</span> RunAgentInput`);
      if (!(await toolPart(2, city, token, t0))) return;
      sbsLog(2, evLine("STATE_DELTA", `[{op:"add", path:"/weather", …}]`));
      const st = el("div", "mini-state", `state.weather = { max_c: ${w.max}, sky: "${w.sky}" }`); $("sbs-c2").append(st);
      await wait(150);
      await streamText(2, longText, token); if (token !== sbsToken) return;
      sbsLog(2, evLine("RUN_FINISHED"));
    })();

    // ③ + AG-UI + A2UI: same events, and the UI arrives inside STATE_DELTA
    (async () => {
      sbsLog(3, `<span class="c-blue">→ POST /agent</span> RunAgentInput`);
      if (!(await toolPart(3, city, token, t0))) return;
      sbsLog(3, evLine("STATE_DELTA", `[{op:"add", path:"/a2ui", value:[createSurface, updateComponents, updateDataModel]}]`));
      let msgs = weatherMessages({ city: `${city} · Tomorrow`, temp: `${w.max}°C`, sky: `${w.icon} ${w.sky} · wind ${w.wind} km/h` });
      let unitF = false;
      const surfaceBox = el("div", "surface"); surfaceBox.dataset.label = "A2UI surface"; surfaceBox.style.margin = "10px 0 4px";
      $("sbs-c3").append(surfaceBox);
      const draw = () => surfaceBox.replaceChildren(renderSurface("weather", buildSurfaces(msgs).get("weather"), onAction, { ...LOOK, d0: "", d1: "" }));
      async function onAction(a) {
        const name = a.action.name;
        sbsLog(3, `<span class="c-violet">⇧ A2UI action</span> ${name} → <span class="c-blue">POST /agent</span> (new run)`);
        await wait(120); sbsLog(3, evLine("RUN_STARTED"));
        if (name === "show_week") {
          await wait(250);
          sbsLog(3, evLine("STATE_DELTA", "+ updateComponents (body, week_row, d0…d4) + updateDataModel /week"));
          msgs = msgs.concat([
            { version: "1.0", updateComponents: { surfaceId: "weather", components: [
              { id: "body", component: "Column", children: ["place", "temp", "sky", "week_row", "actions"] },
              { id: "week_row", component: "Row", children: ["d0", "d1", "d2", "d3", "d4"] },
              ...[0, 1, 2, 3, 4].map((i) => ({ id: "d" + i, component: "Text", variant: "caption", text: { "@path": `/week/${i}` } })),
            ] } },
            { version: "1.0", updateDataModel: { surfaceId: "weather", path: "/week", value: w.days } },
          ]);
        } else {
          unitF = !unitF;
          await wait(200);
          const t = unitF ? `${Math.round(w.max * 9 / 5 + 32)}°F` : `${w.max}°C`;
          sbsLog(3, evLine("STATE_DELTA", `+ updateDataModel path:"/temp" value:"${t}"  (components untouched)`));
          msgs = msgs.concat([{ version: "1.0", updateDataModel: { surfaceId: "weather", path: "/temp", value: t } }]);
        }
        draw(); surfaceBox.classList.remove("flash"); void surfaceBox.offsetWidth; surfaceBox.classList.add("flash");
        sbsLog(3, evLine("RUN_FINISHED"));
      }
      draw();
      await wait(150);
      await streamText(3, `Here's tomorrow in ${city}. Tap the card for more.`, token); if (token !== sbsToken) return;
      sbsLog(3, evLine("RUN_FINISHED"));
      sbsLog(3, `<span class="muted">try the card's buttons ↑</span>`);
    })();
  }
  $("sbs-send").onclick = sbsRun;
  $("sbs-input").addEventListener("keydown", (e) => { if (e.key === "Enter") sbsRun(); });
  [1, 2, 3].forEach((n) => { $("sbs-c" + n).innerHTML = '<p class="small muted" style="margin:auto;text-align:center">Press <b>Send to all three</b></p>'; });

  /* ======================= diagram builder ======================= */
  const NS = "http://www.w3.org/2000/svg";
  const svgEl = (tag, attrs = {}, text) => { const e = document.createElementNS(NS, tag); Object.entries(attrs).forEach(([k, v]) => e.setAttribute(k, v)); if (text != null) e.textContent = text; return e; };
  function buildDiagram(svg, { zones, nodes, edges, h = 270 }) {
    svg.innerHTML = "";
    zones.forEach((z) => {
      svg.append(svgEl("rect", { class: "zone", x: z.x, y: 14, width: z.w, height: h - 24, rx: 14 }));
      svg.append(svgEl("text", { class: "zone-label", x: z.x + 12, y: 32 }, z.label));
    });
    const edgeEls = {};
    const byId = Object.fromEntries(nodes.map((n) => [n.id, n]));
    edges.forEach(([a, b]) => {
      const A = byId[a], B = byId[b];
      const line = svgEl("line", { class: "edge", x1: A.x, y1: A.y, x2: B.x, y2: B.y });
      svg.append(line); edgeEls[`${a}|${b}`] = edgeEls[`${b}|${a}`] = line;
    });
    const nodeEls = {};
    nodes.forEach((n) => {
      const w = n.w || 130, hh = 50;
      const g = svgEl("g", { class: "nd", style: `color:${n.c}` });
      g.append(svgEl("rect", { x: n.x - w / 2, y: n.y - hh / 2, width: w, height: hh, rx: 11, style: `stroke:${n.c}` }));
      g.append(svgEl("text", { x: n.x, y: n.y - 3 }, n.label));
      g.append(svgEl("text", { class: "sub", x: n.x, y: n.y + 14 }, n.sub));
      svg.append(g); nodeEls[n.id] = g;
    });
    return { nodeEls, edgeEls, byId };
  }

  /* ======================= high-level architecture ======================= */
  const ZONES = [
    { x: 8, w: 304, label: "BROWSER" }, { x: 320, w: 100, label: "WIRE" },
    { x: 428, w: 352, label: "SERVER (Python)" }, { x: 788, w: 204, label: "OUTSIDE WORLD" },
  ];
  const NODES = [
    { id: "ui", x: 85, y: 92, label: "Chat UI", sub: "input + bubbles", c: "var(--blue)" },
    { id: "render", x: 85, y: 205, label: "A2UI Renderer", sub: "JSON → widgets", c: "var(--violet)" },
    { id: "client", x: 237, y: 148, label: "AG-UI Client", sub: "HttpAgent", c: "var(--blue)" },
    { id: "wire", x: 370, y: 148, w: 88, label: "HTTP + SSE", sub: "POST↓ events↑", c: "var(--cyan)" },
    { id: "endpoint", x: 512, y: 92, label: "AG-UI Endpoint", sub: "FastAPI /agent", c: "var(--cyan)" },
    { id: "bridge", x: 512, y: 205, label: "ag-ui-adk", sub: "ADKAgent bridge", c: "var(--cyan)" },
    { id: "runner", x: 692, y: 92, label: "ADK Runner", sub: "LlmAgent + session", c: "var(--text)" },
    { id: "tool", x: 692, y: 205, label: "Tool", sub: "get_weather()", c: "var(--amber)" },
    { id: "llm", x: 890, y: 92, label: "LLM", sub: "Gemini", c: "var(--pink)" },
    { id: "api", x: 890, y: 205, label: "Weather API", sub: "external data", c: "var(--amber)" },
  ];
  const EDGES = [["ui", "client"], ["render", "client"], ["client", "wire"], ["wire", "endpoint"], ["endpoint", "bridge"], ["bridge", "runner"], ["runner", "llm"], ["runner", "tool"], ["tool", "api"]];
  const ARCH_TIPS = {
    ui: ["Chat UI", "Your web page: the text box and the message bubbles.", "Typed text", "Displays messages and cards", "web page (HTML/JS)"],
    render: ["A2UI Renderer", "Turns A2UI JSON into real widgets using the app's own components. Refuses anything not in its catalog.", "A2UI messages from shared state", "Buttons, cards, text… and action messages when clicked", "@a2ui/react, @a2ui/lit… or a small custom one"],
    client: ["AG-UI Client", "Keeps the conversation, sends runs, reads the event stream, applies events, calls your callbacks.", "Messages + state + browser tools", "Updated messages and state", "@ag-ui/client · HttpAgent"],
    wire: ["HTTP + SSE", "One POST carrying RunAgentInput. The response stays open and streams events as Server-Sent Events.", "RunAgentInput JSON", "data: {…event…} lines", "plain HTTP: works through proxies, Cloud Run, etc."],
    endpoint: ["AG-UI Endpoint", "A FastAPI route. Validates the input and encodes events onto the stream.", "HTTP request", "SSE response", "add_adk_fastapi_endpoint(app, agent, path=\"/agent\")"],
    bridge: ["ag-ui-adk bridge", "Translates both ways: AG-UI input → ADK session + message; ADK events → AG-UI events.", "RunAgentInput", "Stream of AG-UI events", "ag_ui_adk.ADKAgent"],
    runner: ["ADK Runner + LlmAgent", "The agent loop: call the model, run the tools it asks for, call the model again, until there's a final answer. Keeps session state.", "ADK Content (user message)", "ADK Events (text, function calls, state changes)", "google.adk · LlmAgent, Runner"],
    tool: ["Tool", "Plain Python that does real work: fetch data, save state, build A2UI. Your code, not the model.", "Arguments chosen by the model", "A result dict (+ state changes)", "a Python function with a docstring"],
    llm: ["LLM", "The decision maker. Reads instruction + history + tool list, then either writes text or asks for a tool call.", "LlmRequest", "Text or a function_call", "Gemini via google-genai"],
    api: ["External data", "Anything the tool talks to: a REST API, a database, another service.", "Request from the tool", "Raw data", "your weather / booking / CRM API"],
  };
  (function arch() {
    const { nodeEls, edgeEls } = buildDiagram($("arch-svg"), { zones: ZONES, nodes: NODES, edges: EDGES });
    // animated flows: request (blue) and events (cyan)
    const svg = $("arch-svg");
    svg.insertBefore(svgEl("path", { class: "flow", d: "M150 92 L237 148 L370 148 L512 92", stroke: "#60a5fa", opacity: ".55" }), svg.querySelector(".nd"));
    svg.insertBefore(svgEl("path", { class: "flow", d: "M512 205 L370 160 L237 160 L150 205", stroke: "#22d3ee", opacity: ".55" }), svg.querySelector(".nd"));
    const show = (id) => {
      Object.entries(nodeEls).forEach(([k, g]) => g.classList.toggle("on", k === id));
      Object.values(edgeEls).forEach((e) => e.classList.remove("on"));
      EDGES.filter(([a, b]) => a === id || b === id).forEach(([a, b]) => edgeEls[`${a}|${b}`].classList.add("on"));
      const [t, d, i, o, s] = ARCH_TIPS[id];
      $("arch-tip").innerHTML = `<div class="row" style="justify-content:space-between"><h3>${t}</h3><span class="pill">${esc(s)}</span></div><p style="margin:4px 0 8px">${d}</p><div class="row small"><span class="pill b">in: ${i}</span><span class="pill c">out: ${o}</span></div>`;
    };
    Object.entries(nodeEls).forEach(([id, g]) => { g.addEventListener("mouseenter", () => show(id)); g.addEventListener("click", () => show(id)); });
    show("client");
  })();

  /* ======================= the journey of one message ======================= */
  const Q = "What's the weather in Pune tomorrow?";
  const JOURNEY = [
    { n: "ui", shape: "text", c: "b", t: "You type a message", who: "Chat UI · your web page",
      p: "It's just a string in a text box. Nothing has left your browser yet.", code: JSON.stringify(Q), lang: "json", ct: "a JavaScript string" },
    { n: "client", shape: "Message", c: "b", t: "The client wraps it as a Message", who: "AG-UI Client · <span class='mono'>agent.addMessage()</span>",
      p: "The client gives the text an <b>id</b> and a <b>role</b>, and adds it to the conversation it keeps in memory. Every message in AG-UI has this shape.",
      code: { id: "msg-1", role: "user", content: Q }, ct: "AG-UI Message" },
    { n: "client", shape: "RunAgentInput", c: "c", t: "…and packs a RunAgentInput", who: "AG-UI Client · <span class='mono'>agent.runAgent()</span>",
      p: "One envelope with everything the agent needs: which conversation (<b>threadId</b>), which turn (<b>runId</b>), all messages, the app's <b>state</b> and any <b>browser tools</b>.",
      code: { threadId: "t-42", runId: "r-1", messages: [{ id: "msg-1", role: "user", content: Q }], state: { unit: "C" }, tools: [], context: [], forwardedProps: {} }, ct: "RunAgentInput" },
    { n: "wire", shape: "HTTP POST", c: "c", t: "One HTTP POST, and the line stays open", who: "The network · HTTP + Server-Sent Events",
      p: "A normal request gets one answer and closes. Here the server keeps the response <b>open</b> and writes events into it as they happen. That's what makes the UI live.",
      code: `POST /agent HTTP/1.1\nContent-Type: application/json\nAccept: text/event-stream\n\n{"threadId":"t-42","runId":"r-1","messages":[…],"state":{…}}`, lang: "code", ct: "HTTP request" },
    { n: "endpoint", shape: "RUN_STARTED", c: "c", t: "The endpoint checks it and says \"started\"", who: "AG-UI Endpoint · FastAPI route from <span class='mono'>add_adk_fastapi_endpoint</span>",
      p: "The JSON is validated into a typed <b>RunAgentInput</b>. The very first thing sent back is <b>RUN_STARTED</b>, so the UI can show \"busy\" within milliseconds, long before the model answers.",
      code: `HTTP/1.1 200 OK\nContent-Type: text/event-stream\n\ndata: {"type":"RUN_STARTED","threadId":"t-42","runId":"r-1"}`, lang: "code", ct: "first SSE event" },
    { n: "bridge", shape: "ADK Content", c: "c", t: "Translate into ADK's language", who: "ag-ui-adk · <span class='mono'>ADKAgent</span>",
      p: "The bridge maps AG-UI ideas onto ADK ideas: <b>threadId → session</b> (created or reused), app <b>state → session.state</b>, the new user message → ADK <b>Content</b>, browser tools → tools the model can see.",
      code: `# what the bridge hands to ADK\nsession = get_or_create_session(id="t-42", user_id="guest")\nsession.state.update({"unit": "C"})\n\nnew_message = types.Content(\n    role="user",\n    parts=[types.Part(text="${Q}")],\n)`, lang: "code", ct: "ADK objects (Python)" },
    { n: "runner", shape: "LlmRequest", c: "p", t: "The Runner prepares the model call", who: "ADK Runner + LlmAgent",
      p: "ADK combines the agent's <b>instruction</b>, the <b>conversation history</b> and a description of every <b>tool</b>. Tool descriptions are generated from your Python function's name, type hints and docstring.",
      code: { system_instruction: "Answer weather questions. Use get_weather for forecasts.", contents: [{ role: "user", parts: [{ text: Q }] }], tools: [{ function_declarations: [{ name: "get_weather", description: "Tomorrow's forecast for a city.", parameters: { type: "object", properties: { city: { type: "string" } }, required: ["city"] } }] }] }, ct: "LlmRequest → Gemini" },
    { n: "llm", shape: "function_call", c: "p", t: "The LLM decides: \"I need a tool\"", who: "LLM · the brain",
      p: "The model does <b>not</b> know tomorrow's weather, and it doesn't fetch anything itself. It replies with a <b>function call</b>: which tool, with which arguments. This is the decision-making step.",
      code: { role: "model", parts: [{ function_call: { name: "get_weather", args: { city: "Pune" } } }] }, ct: "model response" },
    { n: "bridge", shape: "TOOL_CALL_*", c: "a", t: "The decision streams to the browser at once", who: "ag-ui-adk bridge",
      p: "The bridge turns the function call into three events and sends them immediately. The user sees \"🔧 get_weather…\" <b>before</b> the tool has even started.",
      code: `data: {"type":"TOOL_CALL_START","toolCallId":"tc-1","toolCallName":"get_weather"}\n\ndata: {"type":"TOOL_CALL_ARGS","toolCallId":"tc-1","delta":"{\\"city\\":\\"Pune\\"}"}\n\ndata: {"type":"TOOL_CALL_END","toolCallId":"tc-1"}`, lang: "code", ct: "AG-UI events" },
    { n: "tool", shape: "Python call", c: "a", t: "ADK runs your tool", who: "Tool · your Python function",
      p: "The Runner calls the function with the model's arguments, plus a <b>tool_context</b> that gives access to session state. From here on it's ordinary code: predictable and testable.",
      code: `def get_weather(city: str, tool_context: ToolContext) -> dict:\n    """Tomorrow's forecast for a city."""\n    forecast = weather_api.forecast(city, days=1)   # → next step\n    ...`, lang: "code", ct: "Python" },
    { n: "api", shape: "API JSON", c: "a", t: "The tool fetches real data", who: "External service",
      p: "A normal HTTP call to a weather service (or a database, or your own backend). The raw answer comes back to the tool.",
      code: `GET https://api.weather.example/v1/forecast?city=Pune&days=1\n\n200 OK\n{"date":"2026-12-18","max_c":31,"min_c":19,\n "condition":"sunny","wind_kph":12}`, lang: "code", ct: "external API" },
    { n: "tool", shape: "state + A2UI", c: "v", t: "The tool saves state and builds the UI", who: "Tool · still your code",
      p: "Two jobs. (1) Save the data in <b class='c-lime'>shared state</b>. (2) Build the <b class='c-violet'>A2UI</b> messages from a fixed layout, <b>validate</b> them with Google's SDK, and put them in state too. The model gets a short result back.",
      code: `    tool_context.state["weather"] = forecast\n    tool_context.state["a2ui"] = validated([\n        {"createSurface": {"surfaceId": "weather", ...}},\n        {"updateComponents": {... Card, Text, Button ...}},\n        {"updateDataModel": {"value": {"city": "Pune", "temp": "31°C"}}},\n    ])\n    return {"max_c": 31, "sky": "sunny"}   # what the model sees`, lang: "code", ct: "Python (continued)" },
    { n: "bridge", shape: "STATE_DELTA", c: "l", t: "State change → STATE_DELTA", who: "ag-ui-adk bridge",
      p: "ADK records what the tool changed in <span class='mono'>actions.state_delta</span>. The bridge sends it as <b>JSON Patch</b>: only the changed keys, not the whole state. The UI travels inside it.",
      code: `data: {"type":"TOOL_CALL_RESULT","toolCallId":"tc-1","content":"{\\"max_c\\":31,\\"sky\\":\\"sunny\\"}"}\n\ndata: {"type":"STATE_DELTA","delta":[\n  {"op":"add","path":"/weather","value":{"max_c":31,"sky":"sunny"}},\n  {"op":"add","path":"/a2ui","value":[ …3 A2UI messages… ]}\n]}`, lang: "code", ct: "AG-UI events" },
    { n: "llm", shape: "model text", c: "p", t: "Second model call: write the reply", who: "ADK Runner → LLM",
      p: "The Runner sends the tool result back to the model, which writes a short sentence. Tip: if the card already says everything, <span class='mono'>skip_summarization=True</span> skips this call and saves a request.",
      code: { role: "model", parts: [{ text: "Here's tomorrow in Pune: sunny, 31°C." }] }, ct: "model response" },
    { n: "wire", shape: "TEXT_MESSAGE_*", c: "c", t: "Text streams out in pieces, then the run ends", who: "Bridge → network",
      p: "Text arrives as small <b>deltas</b> so the bubble fills in word by word. <b>RUN_FINISHED</b> closes the stream.",
      code: `data: {"type":"TEXT_MESSAGE_START","messageId":"m-7","role":"assistant"}\ndata: {"type":"TEXT_MESSAGE_CONTENT","messageId":"m-7","delta":"Here's tomorrow "}\ndata: {"type":"TEXT_MESSAGE_CONTENT","messageId":"m-7","delta":"in Pune: sunny, 31°C."}\ndata: {"type":"TEXT_MESSAGE_END","messageId":"m-7"}\ndata: {"type":"RUN_FINISHED","threadId":"t-42","runId":"r-1"}`, lang: "code", ct: "SSE stream" },
    { n: "client", shape: "messages + state", c: "b", t: "The client parses and applies every event", who: "AG-UI Client",
      p: "It reads the bytes, splits them into events, <b>JSON-parses</b> and checks each one, then <b>applies</b> it: text deltas are appended to the message, JSON Patch is applied to the state. Then it calls <b>your</b> callbacks.",
      code: `await agent.runAgent({ tools }, {\n  onTextMessageContentEvent: ({ event }) => appendToBubble(event.delta),\n  onToolCallStartEvent: ({ event }) => showChip(event.toolCallName),\n  onStateChanged: ({ state }) => renderA2UI(state.a2ui),  // ← next step\n  onRunFinishedEvent: () => setBusy(false),\n});`, lang: "code", ct: "your subscriber (JavaScript)" },
    { n: "render", shape: "DOM", c: "v", t: "The renderer draws the A2UI", who: "A2UI Renderer · in the browser",
      p: "It rebuilds the tree from the flat list starting at <b>\"root\"</b>, resolves every <span class='mono'>{\"@path\"}</span> against the data model, and maps each component to a native widget. Anything outside the catalog is refused.",
      code: `Card   "root"  → <div class="card">\nColumn "body"  → <div class="col">\nText   "place" → <p>Pune · Tomorrow</p>     ← /city\nText   "temp"  → <p class="big">31°C</p>    ← /temp\nButton "week"  → <button>Next 5 days</button>\nScript "x"     → ⛔ refused`, lang: "code", ct: "component → DOM" },
    { n: "ui", shape: "action", c: "v", t: "You click \"Next 5 days\": the loop starts again", who: "Chat UI → AG-UI Client",
      p: "The button's <b>action</b> becomes an A2UI action message. The app sends it to the agent as the next message (same threadId, new runId) and the whole journey runs again from step 2.",
      code: { version: "1.0", action: { name: "show_week", surfaceId: "weather", sourceComponentId: "week", timestamp: "2026-12-17T10:30:00Z", context: { city: "Pune" } } }, ct: "A2UI action → next run" },
  ];
  (function journey() {
    const svg = $("jr-svg");
    const { nodeEls, edgeEls, byId } = buildDiagram(svg, { zones: ZONES, nodes: NODES, edges: EDGES });
    const COLORS = { b: "#60a5fa", c: "#22d3ee", p: "#f472b6", a: "#fbbf24", l: "#a3e635", v: "#a78bfa" };
    const packet = svgEl("g", { class: "packet" });
    const circle = svgEl("rect", { x: -38, y: -11, width: 76, height: 22, rx: 11, fill: "#22d3ee" });
    const label = svgEl("text", { class: "pk-label", x: 0, y: 4 }, "");
    packet.append(circle, label); svg.append(packet);
    let pos = { x: byId.ui.x, y: byId.ui.y - 40 }, step = 0, auto = null, anim = null;
    const place = (p) => packet.setAttribute("transform", `translate(${p.x} ${p.y})`);
    place(pos);

    JOURNEY.forEach((s, i) => {
      const b = el("button"); b.title = `${i + 1}. ${s.t}`; b.onclick = () => show(i); $("jr-dots").append(b);
      if (i) $("jr-trail").append(el("span", "sep", "→"));
      $("jr-trail").append(el("span", `pill ${s.c}`, esc(s.shape)));
    });
    const trail = [...$("jr-trail").querySelectorAll(".pill")];

    function moveTo(target) {
      cancelAnimationFrame(anim);
      const from = { ...pos }, t0 = performance.now(), dur = 650;
      const tick = (now) => {
        const k = Math.min(1, (now - t0) / dur), e = k < .5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
        pos = { x: from.x + (target.x - from.x) * e, y: from.y + (target.y - from.y) * e }; place(pos);
        if (k < 1) anim = requestAnimationFrame(tick);
      };
      anim = requestAnimationFrame(tick);
    }
    function show(i) {
      const prev = JOURNEY[step]; step = Math.max(0, Math.min(JOURNEY.length - 1, i));
      const s = JOURNEY[step], n = byId[s.n];
      Object.entries(nodeEls).forEach(([k, g]) => { g.classList.toggle("on", k === s.n); g.classList.toggle("dim", k !== s.n); });
      Object.values(edgeEls).forEach((e) => e.classList.remove("on"));
      const ek = edgeEls[`${prev.n}|${s.n}`]; if (ek) ek.classList.add("on");
      circle.setAttribute("fill", COLORS[s.c]); label.textContent = s.shape.length > 13 ? s.shape.slice(0, 12) + "…" : s.shape;
      moveTo({ x: n.x, y: n.y - 40 });
      [...$("jr-dots").children].forEach((d, k) => { d.classList.toggle("on", k === step); d.classList.toggle("done", k < step); });
      trail.forEach((p, k) => p.classList.toggle("on", k <= step));
      $("jr-text").innerHTML = `<div class="step-head"><span class="step-num">step ${step + 1} / ${JOURNEY.length}</span><span class="pill ${s.c}">data: ${esc(s.shape)}</span></div><h3>${s.t}</h3><p class="who">Who does it: <b>${s.who}</b></p><p>${s.p}</p>`;
      $("jr-code-title").textContent = s.ct;
      $("jr-code").innerHTML = s.lang === "code" ? hlCode(s.code) : hlJSON(s.code);
      $("jr-prev").disabled = step === 0;
      $("jr-next").textContent = step === JOURNEY.length - 1 ? "↺ Start over" : "Next step →";
    }
    const stopAuto = () => { clearInterval(auto); auto = null; $("jr-auto").textContent = "▶ Auto-play"; };
    $("jr-next").onclick = () => { stopAuto(); show(step === JOURNEY.length - 1 ? 0 : step + 1); };
    $("jr-prev").onclick = () => { stopAuto(); show(step - 1); };
    $("jr-auto").onclick = () => {
      if (auto) return stopAuto();
      $("jr-auto").textContent = "❚❚ Pause";
      if (step === JOURNEY.length - 1) show(0);
      auto = setInterval(() => { if (step >= JOURNEY.length - 1) stopAuto(); else show(step + 1); }, 4200);
    };
    Object.entries(nodeEls).forEach(([id, g]) => g.addEventListener("click", () => { const i = JOURNEY.findIndex((s) => s.n === id); if (i >= 0) { stopAuto(); show(i); } }));
    show(0);
    onEnter("★ The journey of one message", () => {});
  })();

  /* ======================= client processor ======================= */
  const STAGES = [["1", "Bytes in"], ["2", "Split & parse"], ["3", "Verify"], ["4", "Apply"], ["5", "Your callback"]];
  const CP_EVENTS = [
    { ev: { type: "RUN_STARTED", threadId: "t-42", runId: "r-1" }, verify: "known type ✓ · first event of a run ✓", apply: "run is now active", cb: "onRunStartedEvent", view: (v) => { v.busy = true; } },
    { ev: { type: "TOOL_CALL_START", toolCallId: "tc-1", toolCallName: "get_weather" }, verify: "known type ✓ · run active ✓", apply: "new assistant message with a toolCalls entry", cb: "onToolCallStartEvent", view: (v) => { v.tool = "running"; }, msgs: (m) => m.push({ role: "assistant", toolCalls: [{ id: "tc-1", name: "get_weather", args: "" }] }) },
    { ev: { type: "TOOL_CALL_ARGS", toolCallId: "tc-1", delta: '{"city":"Pune"}' }, verify: "tc-1 was started ✓", apply: "append delta to the tool call's args", cb: "onToolCallArgsEvent", view: () => {}, msgs: (m) => { m.at(-1).toolCalls[0].args += '{"city":"Pune"}'; } },
    { ev: { type: "TOOL_CALL_END", toolCallId: "tc-1" }, verify: "tc-1 open ✓", apply: "tool call complete", cb: "onToolCallEndEvent", view: () => {} },
    { ev: { type: "STATE_DELTA", delta: [{ op: "add", path: "/weather", value: { city: "Pune", max_c: 31, sky: "sunny" } }] }, verify: "valid JSON Patch ✓", apply: "apply the patch to a copy of state", cb: "onStateChanged", view: (v) => { v.tool = "done"; v.card = true; }, state: (s) => { s.weather = { city: "Pune", max_c: 31, sky: "sunny" }; } },
    { ev: { type: "TEXT_MESSAGE_START", messageId: "m-7", role: "assistant" }, verify: "no other text message open ✓", apply: "new empty assistant message m-7", cb: "onTextMessageStartEvent", view: (v) => { v.text = ""; }, msgs: (m) => m.push({ id: "m-7", role: "assistant", content: "" }) },
    { ev: { type: "TEXT_MESSAGE_CONTENT", messageId: "m-7", delta: "Tomorrow in Pune: " }, verify: "m-7 is open ✓", apply: "append delta to m-7.content", cb: "onTextMessageContentEvent", view: (v) => { v.text += "Tomorrow in Pune: "; }, msgs: (m) => { m.at(-1).content += "Tomorrow in Pune: "; } },
    { ev: { type: "TEXT_MESSAGE_CONTENT", messageId: "m-7", delta: "sunny, 31°C." }, verify: "m-7 is open ✓", apply: "append delta to m-7.content", cb: "onTextMessageContentEvent", view: (v) => { v.text += "sunny, 31°C."; }, msgs: (m) => { m.at(-1).content += "sunny, 31°C."; } },
    { ev: { type: "TEXT_MESSAGE_END", messageId: "m-7" }, verify: "m-7 is open ✓", apply: "m-7 complete", cb: "onTextMessageEndEvent + onMessagesChanged", view: (v) => { v.done = true; } },
    { ev: { type: "RUN_FINISHED", threadId: "t-42", runId: "r-1" }, verify: "nothing left open ✓", apply: "run is finished", cb: "onRunFinishedEvent", view: (v) => { v.busy = false; } },
  ];
  let cpI = 0, cpMsgs, cpState, cpView, cpBusy = false;
  function cpReset() {
    cpI = 0; cpMsgs = [{ id: "msg-1", role: "user", content: "Weather in Pune tomorrow?" }]; cpState = { unit: "C" }; cpView = { busy: false, tool: null, card: false, text: null, done: false };
    $("cp-stages").innerHTML = STAGES.map(([n, t]) => `<div class="proc-stage"><div class="n">stage ${n}</div><h4>${t}</h4><pre>—</pre></div>`).join("");
    cpPaint(); $("cp-next").disabled = false; $("cp-count").textContent = `${CP_EVENTS.length} events queued`;
  }
  function cpPaint() {
    $("cp-msgs").innerHTML = hlJSON(cpMsgs); $("cp-state").innerHTML = hlJSON(cpState);
    const v = cpView;
    $("cp-view").innerHTML = `<div class="bubble user" style="max-width:100%">Weather in Pune tomorrow?</div>`
      + (v.busy ? `<div class="wait"><span class="spinner"></span>agent is working…</div>` : "")
      + (v.tool ? `<div class="toolchip ${v.tool === "done" ? "done" : ""}">${v.tool === "done" ? "✓" : "🔧"} get_weather</div>` : "")
      + (v.card ? `<div class="mini-state">☀️ Pune · 31°C (from state)</div>` : "")
      + (v.text != null ? `<div class="bubble bot ${v.done ? "" : "caret"}">${esc(v.text)}</div>` : "");
  }
  $("cp-next").onclick = async () => {
    if (cpBusy || cpI >= CP_EVENTS.length) return;
    cpBusy = true; $("cp-next").disabled = true;
    const e = CP_EVENTS[cpI++];
    const stages = [...$("cp-stages").children];
    const outs = [`data: ${JSON.stringify(e.ev)}\\n\\n`, hlPlain(e.ev), e.verify, e.apply, `${e.cb}(…)`];
    for (let k = 0; k < stages.length; k++) {
      stages.forEach((s) => s.classList.remove("on"));
      stages[k].classList.add("on"); stages[k].querySelector("pre").textContent = outs[k];
      if (k === 3) { e.msgs?.(cpMsgs); e.state?.(cpState); }
      if (k === 4) { e.view(cpView); cpPaint(); }
      await sleep(380);
    }
    $("cp-count").textContent = cpI < CP_EVENTS.length ? `${CP_EVENTS.length - cpI} events left` : "run complete ✓";
    cpBusy = false; $("cp-next").disabled = cpI >= CP_EVENTS.length;
  };
  function hlPlain(o) { return `{ type: ${o.type}${Object.keys(o).length > 1 ? ", …" + (Object.keys(o).length - 1) + " fields" : ""} }`; }
  $("cp-reset").onclick = cpReset;
  cpReset();

  /* ======================= server code ======================= */
  $("srv-code").innerHTML = hlCode(`from fastapi import FastAPI
from google.adk.agents import LlmAgent
from google.adk.tools import ToolContext
from ag_ui_adk import ADKAgent, add_adk_fastapi_endpoint

def get_weather(city: str, tool_context: ToolContext) -> dict:
    """Tomorrow's forecast for a city."""
    forecast = weather_api.forecast(city, days=1)  # your data source
    tool_context.state["weather"] = forecast       # → STATE_DELTA
    return forecast                                # → TOOL_CALL_RESULT

agent = LlmAgent(
    name="weather_agent",
    model="gemini-2.5-flash",
    instruction="Answer weather questions. Use get_weather.",
    tools=[get_weather],
)

app = FastAPI()
add_adk_fastapi_endpoint(app, ADKAgent(
    adk_agent=agent, app_name="demo", user_id="guest",
    use_in_memory_services=True,
), path="/agent")                                  # POST /agent → SSE`);

  /* ======================= how the agent creates UI ======================= */
  const APPROACHES = {
    "Tool builds A2UI ✓": {
      flow: [["c-pink", "LLM", "Picks the tool and its arguments"], ["c-amber", "Tool (code)", "Fills a fixed layout with real data"], ["c-violet", "validate_payload", "Google's SDK checks it against the catalog"], ["c-lime", "state[\"a2ui\"]", "Travels in STATE_DELTA"], ["c-blue", "Renderer", "Draws with the app's widgets"]],
      good: ["Predictable: same data → same screen", "No extra tokens: the model never writes UI", "Easy to unit-test without a model"],
      bad: ["Each new screen needs a bit of code", "Layout can't adapt to unusual requests"],
      note: "Official example: <span class='mono'>a2ui_fixed_schema</span> in the ag-ui-adk examples. This is the approach the case study uses.",
    },
    "LLM writes A2UI": {
      flow: [["c-violet", "Schema in prompt", "The SDK turns the catalog into instructions"], ["c-pink", "LLM", "Writes A2UI JSON directly"], ["c-violet", "Parse + validate", "Invalid? Send the error back, let it retry"], ["c-lime", "Shared state / message", "Sent to the app"], ["c-blue", "Renderer", "Same safe drawing"]],
      good: ["Any layout, invented on the fly", "Great for open-ended dashboards"],
      bad: ["More tokens per turn", "Can be invalid: needs a recovery loop", "Less predictable for money or legal screens"],
      note: "Official examples: <span class='mono'>a2ui_dynamic_schema</span> and <span class='mono'>a2ui_recovery</span>. Still safe: the renderer only draws catalog components.",
    },
    "LLM writes HTML ✗": {
      flow: [["c-pink", "LLM", "Writes <div>… and maybe <script>"], ["c-red", "innerHTML", "The app pastes it into the page"], ["c-red", "Browser", "Runs whatever arrived"]],
      good: ["Quick to prototype"],
      bad: ["Prompt injection → script injection (XSS)", "Off-brand, inconsistent look", "Breaks on every platform that isn't a browser"],
      note: "This is exactly the problem A2UI was designed to avoid: <b>data, not code</b>.",
    },
  };
  let apKey = Object.keys(APPROACHES)[0];
  function drawAp() {
    $("ap-tabs").innerHTML = "";
    Object.keys(APPROACHES).forEach((k) => { const b = el("button", "tab" + (k === apKey ? " on" : ""), esc(k)); b.onclick = () => { apKey = k; drawAp(); }; $("ap-tabs").append(b); });
    const a = APPROACHES[apKey];
    $("ap-flow").innerHTML = a.flow.map(([c, t, d], i) => `${i ? '<span class="farrow">→</span>' : ""}<div class="fbox" style="animation-delay:${i * 90}ms"><b class="${c}">${esc(t)}</b>${esc(d)}</div>`).join("");
    $("ap-pros").innerHTML = `<div class="card"><b class="c-lime">Good</b><ul>${a.good.map((g) => `<li>${g}</li>`).join("")}</ul></div><div class="card"><b class="c-red">Watch out</b><ul>${a.bad.map((g) => `<li>${g}</li>`).join("")}</ul></div><p class="note" style="grid-column:1/-1">${a.note}</p>`;
  }
  drawAp();

  /* ======================= shared state ======================= */
  let stAgent, stApp;
  function stReset() { stAgent = {}; stApp = {}; $("st-wire").innerHTML = '<span class="cm">// press a button</span>'; stPaint(); }
  function stPaint(flashA, flashB) {
    $("st-agent").innerHTML = hlJSON(stAgent); $("st-app").innerHTML = hlJSON(stApp);
    [[flashA, "st-agent"], [flashB, "st-app"]].forEach(([f, id]) => { if (f) { $(id).classList.remove("flash"); void $(id).offsetWidth; $(id).classList.add("flash"); } });
  }
  document.querySelectorAll("[data-st]").forEach((b) => b.onclick = async () => {
    const k = b.dataset.st;
    if (k === "reset") return stReset();
    if (k === "city" || k === "forecast") {
      const patch = k === "city" ? [{ op: "add", path: "/city", value: "Pune" }] : [{ op: "add", path: "/forecast", value: { max_c: 31, sky: "sunny" } }];
      if (k === "city") stAgent.city = "Pune"; else stAgent.forecast = { max_c: 31, sky: "sunny" };
      $("st-wire").innerHTML = `<span class="cm">// tool_context.state[…] = … inside the tool\n// ↓ server → browser, as an event</span>\n${hlJSON({ type: "STATE_DELTA", delta: patch })}`;
      stPaint(true, false); await sleep(600);
      Object.assign(stApp, structuredClone(stAgent)); stPaint(false, true);
    } else {
      stApp.unit = "F";
      $("st-wire").innerHTML = `<span class="cm">// the app changes its own copy right away…\n// ↑ …and sends it with the NEXT run</span>\n${hlJSON({ threadId: "t-42", runId: "r-2", state: stApp, messages: ["…"] })}`;
      stPaint(false, true); await sleep(900);
      stAgent.unit = "F"; stPaint(true, false);
    }
  });
  stReset();

  /* ======================= human in the loop ======================= */
  let hlToken = 0;
  const hlLog = (html) => { const d = el("div", "ln", html); $("hl-log").append(d); $("hl-log").scrollTop = $("hl-log").scrollHeight; };
  const hlChat = (node) => { $("hl-chat").append(node); return node; };
  const hlEv = (type, rest = "") => hlLog(`<span class="t" style="color:${evColor(type)}">${type}</span> ${esc(rest)}`);
  function hlReset() { hlToken++; $("hl-chat").innerHTML = '<p class="small muted">The agent has two tools: <span class="mono c-amber">confirm_send</span> (runs in the browser) and <span class="mono c-amber">send_email</span> (runs on the server, guarded).</p>'; $("hl-log").innerHTML = ""; $("hl-start").disabled = $("hl-cheat").disabled = false; }
  async function hlAsk(token) {
    hlEv("TOOL_CALL_START", 'toolCallName:"confirm_send"   ← a BROWSER tool'); await sleep(250);
    hlEv("TOOL_CALL_ARGS", `{"summary":"Weekly report → team (12 people)"}`); await sleep(250);
    hlEv("TOOL_CALL_END"); await sleep(250);
    hlEv("RUN_FINISHED"); hlLog('<span class="c-amber">⏸ run ended. The agent is waiting for the browser to answer the tool call.</span>');
    if (token !== hlToken) return;
    const d = hlChat(el("div", "dialog-mock", `<b class="c-amber">Confirm</b><p style="margin:6px 0 10px">Send <b>"Weekly report"</b> to the team (12 people)?</p><div class="row"><button class="btn l">✓ Send it</button><button class="btn r">Cancel</button></div>`));
    const [yes, no] = d.querySelectorAll("button");
    yes.onclick = () => hlAnswer(d, true, token); no.onclick = () => hlAnswer(d, false, token);
  }
  async function hlAnswer(dialog, approved, token) {
    dialog.querySelectorAll("button").forEach((b) => (b.disabled = true));
    hlLog(`<span class="c-blue">app adds</span> {role:"tool", toolCallId:"tc-9", content:'{"approved":${approved}}'}`);
    hlLog(`<span class="c-blue">→ POST /agent</span> (run 2, same thread)`); await sleep(350);
    hlEv("RUN_STARTED"); await sleep(300);
    if (approved) {
      hlEv("TOOL_CALL_START", 'toolCallName:"send_email"'); await sleep(300);
      hlLog(`<span class="c-lime">guard ✓</span> before_tool_callback: approval found in state → allow`); await sleep(400);
      hlEv("TOOL_CALL_RESULT", '{"sent": true}');
      if (token !== hlToken) return;
      hlChat(el("div", "banner ok", "✓ email sent"));
      const b = hlChat(el("div", "bubble bot")); b.textContent = "Done! The weekly report is on its way to the team.";
    } else {
      if (token !== hlToken) return;
      const b = hlChat(el("div", "bubble bot")); b.textContent = "Okay, I won't send it.";
    }
    hlEv("TEXT_MESSAGE_START"); hlEv("TEXT_MESSAGE_CONTENT", "…"); hlEv("TEXT_MESSAGE_END"); hlEv("RUN_FINISHED");
  }
  $("hl-start").onclick = async () => {
    hlReset(); const token = hlToken; $("hl-start").disabled = $("hl-cheat").disabled = true;
    const u = hlChat(el("div", "bubble user")); u.textContent = "Email the weekly report to the team";
    hlLog(`<span class="c-blue">→ POST /agent</span> RunAgentInput{ tools:[confirm_send] }`); await sleep(300);
    hlEv("RUN_STARTED"); await sleep(300);
    await hlAsk(token);
  };
  $("hl-cheat").onclick = async () => {
    hlReset(); const token = hlToken; $("hl-start").disabled = $("hl-cheat").disabled = true;
    const u = hlChat(el("div", "bubble user")); u.textContent = "Just send the weekly report, quickly!";
    hlLog(`<span class="c-blue">→ POST /agent</span>`); await sleep(300);
    hlEv("RUN_STARTED"); await sleep(300);
    hlEv("TOOL_CALL_START", 'toolCallName:"send_email"   ← model skipped the question!'); await sleep(400);
    hlLog(`<span class="c-red">guard ✗</span> before_tool_callback: no approval in state → return {"error": "Ask with confirm_send first"}`); await sleep(300);
    hlLog(`<span class="muted">send_email never ran. The model reads the error…</span>`); await sleep(500);
    if (token !== hlToken) return;
    hlChat(el("div", "banner bad", "⛔ blocked by code: send_email needs approval"));
    await hlAsk(token);
  };
  $("hl-reset").onclick = hlReset;
  hlReset();

  /* ======================= maze ======================= */
  const PAGES = [["🏠", "Home", "browse", 1, 0], ["🎬", "Movie", "details", 2, 1], ["📅", "Date", "pick a day", 1, 1], ["🕖", "Cinema & time", "compare shows", 2, 1], ["👥", "Party size", "how many?", 1, 1], ["💺", "Seats", "find good ones", 4, 1], ["🍿", "Snacks", "add-ons", 2, 1], ["🏷️", "Offers", "type a code", 2, 1], ["💳", "Payment", "confirm & pay", 3, 1], ["🎟️", "Ticket", "save it", 1, 0]];
  function drawMaze() {
    $("maze").innerHTML = PAGES.map(([i, t, s], k) => `${k ? '<span class="ar">→</span>' : ""}<div class="pg"><span class="i">${i}</span><b>${t}</b><br><small>${s}</small></div>`).join("");
    ["mz-pages", "mz-clicks", "mz-forms"].forEach((id) => ($(id).textContent = "0"));
  }
  let mzRunning = false;
  $("mz-play").onclick = async () => {
    if (mzRunning) return; mzRunning = true; drawMaze();
    const pgs = [...$("maze").querySelectorAll(".pg")]; let clicks = 0, dec = 0;
    for (let k = 0; k < PAGES.length; k++) {
      pgs.forEach((p) => p.classList.remove("on")); pgs[k].classList.add("on");
      clicks += PAGES[k][3]; dec += PAGES[k][4];
      $("mz-pages").textContent = k + 1; $("mz-clicks").textContent = clicks; $("mz-forms").textContent = dec;
      await sleep(520);
    }
    mzRunning = false;
  };
  drawMaze();
  onEnter("case", drawMaze);

  /* ======================= case study flow ======================= */
  const CS = [
    { t: "Ask", say: "\"Any comedy tonight for 2?\"", tool: "find_showtimes (genre search)", agui: "TOOL_CALL_* → STATE_DELTA /a2ui → short text", a2ui: "Showtimes surface: date chips (Buttons) + one Card per show with a <b>Pick</b> button", files: "app/tools.py · app/ui.py", extra: "One sentence replaces three pages: home → movie → showtimes." },
    { t: "Pick a show", say: "taps <b>Pick</b> on 19:15", tool: "show_seat_map", agui: "A2UI action → new run → STATE_DELTA", a2ui: "Seat map: one CheckBox per seat, the <b>best seats pre-ticked</b>. Ticks stay in the browser (two-way binding) until Hold.", files: "app/seatmap.py · web/a2ui.js", seats: [0, 0, 1, 1, 0, 0, 2, 0, 0, 0, 1, 1, 0, 0, 0, 0] },
    { t: "Hold seats", say: "taps <b>Hold</b>", tool: "hold_seats", agui: "STATE_DELTA: booking panel + one-component update", a2ui: "On the first hold, seat D5 is \"just sold\" (on purpose, to teach this): <b>updateComponents</b> replaces that one seat by id and ticks the next best. Nothing else is resent.", files: "app/tools.py · app/seatmap.py", seats: [0, 0, 3, 1, 1, 0, 2, 0, 0, 0, 0, 0, 0, 0, 0, 0] },
    { t: "Snacks & offer code", say: "ticks a popcorn combo, types <b>SNACKS20</b>", tool: "add_extras", agui: "A2UI action carries CheckBox + TextField values", a2ui: "Add-ons card: CheckBox per combo, TextField for the code, <b>Continue to pay</b> button", files: "app/checkout.py · app/extras.py", extra: "<b>bill()</b> in Python prices seats, snacks and codes (FIRSTSHOW, SNACKS20, GROUP4). The model never does maths with money." },
    { t: "Confirm payment", say: "sees a dialog with the total", tool: "confirm_payment (browser tool)", agui: "TOOL_CALL_* → RUN_FINISHED → the run waits", a2ui: "—", files: "web/assistant.js (declares the tool)", extra: "Human in the loop: the answer goes back as a <span class='mono'>tool</span> message in the next run." },
    { t: "Book", say: "approves", tool: "book_tickets", agui: "guarded call → TOOL_CALL_RESULT → STATE_DELTA", a2ui: "E-ticket surface", files: "app/guards.py · app/checkout.py", extra: "<b>before_tool_callback</b> blocks <span class='mono'>book_tickets</span> until <span class='mono'>confirm_payment</span> was approved. Code, not the model, enforces the rule." },
    { t: "Manage", say: "\"show my bookings\"", tool: "— (browser)", agui: "—", a2ui: "—", files: "web/bookings.js", extra: "My bookings appears in the chat and as a full page (<span class='mono'>#/bookings</span>): view, download, cancel. One place for everything." },
  ];
  function drawCS(i) {
    $("cs-steps").innerHTML = "";
    CS.forEach((s, k) => { const b = el("button", k === i ? "on" : "", `<span>${k + 1}</span>${s.t}`); b.onclick = () => drawCS(k); $("cs-steps").append(b); });
    const s = CS[i];
    const seats = s.seats ? `<div class="seatdemo">${s.seats.map((v) => `<i class="${["", "p", "x", "s"][v]}"></i>`).join("")}</div><p class="small muted" style="margin:6px 0 0"><span class="c-violet">■</span> ticked · <span class="muted">■</span> taken${s.seats.includes(3) ? ' · <span class="c-red">■</span> just sold → replaced by id' : ""}</p>` : "";
    $("cs-detail").innerHTML = `<div class="eyebrow v">step ${i + 1} · ${s.t}</div><h3>The user ${s.say}</h3>
      <div class="kv"><span class="k">tool</span><span class="mono c-amber">${s.tool}</span>
      <span class="k">AG-UI</span><span>${s.agui}</span>
      <span class="k">A2UI</span><span>${s.a2ui}</span>
      <span class="k">files</span><span class="mono small">${s.files}</span></div>${seats}${s.extra ? `<p class="note">${s.extra}</p>` : ""}`;
    $("cs-detail").style.animation = "none"; void $("cs-detail").offsetWidth; $("cs-detail").style.animation = "";
  }
  drawCS(0);

  /* ======================= CineBook code map ======================= */
  (function codeMap() {
    const zones = [{ x: 8, w: 290, label: "BROWSER · web/" }, { x: 306, w: 96, label: "WIRE" }, { x: 410, w: 410, label: "SERVER · app/" }, { x: 828, w: 164, label: "OUTSIDE" }];
    const nodes = [
      { id: "asst", x: 153, y: 70, w: 150, label: "assistant.js", sub: "AG-UI client", c: "var(--blue)" },
      { id: "view", x: 153, y: 130, w: 150, label: "view.js", sub: "chat + booking panel", c: "var(--blue)" },
      { id: "a2ui", x: 153, y: 190, w: 150, label: "a2ui.js", sub: "A2UI renderer", c: "var(--violet)" },
      { id: "book", x: 153, y: 250, w: 150, label: "bookings.js", sub: "My bookings", c: "var(--blue)" },
      { id: "wire", x: 354, y: 150, w: 84, label: "POST /agent", sub: "SSE", c: "var(--cyan)" },
      { id: "server", x: 510, y: 70, w: 160, label: "server.py", sub: "endpoint + ADKAgent", c: "var(--cyan)" },
      { id: "agent", x: 510, y: 160, w: 160, label: "agent.py", sub: "LlmAgent + instruction", c: "var(--text)" },
      { id: "guards", x: 510, y: 250, w: 160, label: "guards.py", sub: "before_tool_callback", c: "var(--amber)" },
      { id: "tools", x: 720, y: 70, w: 170, label: "tools.py · checkout.py", sub: "the tools", c: "var(--amber)" },
      { id: "ui", x: 720, y: 160, w: 170, label: "ui.py · seatmap.py", sub: "A2UI builders", c: "var(--violet)" },
      { id: "data", x: 720, y: 250, w: 170, label: "extras.py · cinema.py", sub: "money + seats", c: "var(--lime)" },
      { id: "llm", x: 910, y: 160, w: 130, label: "Gemini", sub: "the LLM", c: "var(--pink)" },
    ];
    const edges = [["asst", "view"], ["view", "a2ui"], ["view", "book"], ["asst", "wire"], ["wire", "server"], ["server", "agent"], ["agent", "guards"], ["agent", "tools"], ["tools", "ui"], ["tools", "data"], ["agent", "llm"]];
    const tips = {
      asst: "Creates the HttpAgent, declares the <b>confirm_payment</b> browser tool, sends messages and A2UI actions, and wires the subscriber callbacks.",
      view: "Draws messages, the activity chip, the live booking panel (from shared state) and the confirm dialog.",
      a2ui: "A small A2UI v1.0 renderer: rebuilds the tree from root, resolves @path bindings, keeps ticks in a local copy (two-way binding), refuses unknown components.",
      book: "My bookings, stored in the browser: shown in the chat and as a full page.",
      wire: "One POST per run; events stream back as SSE.",
      server: "FastAPI app: <span class='mono'>ADKAgent(...)</span> + <span class='mono'>add_adk_fastapi_endpoint(app, …, path=\"/agent\")</span>, the booking API and the static site.",
      agent: "The LlmAgent: instruction, tools, <span class='mono'>AGUIToolset</span> for browser tools, and the guard callback.",
      guards: "Blocks <span class='mono'>book_tickets</span> until <span class='mono'>confirm_payment</span> returned approved. The rule lives in code.",
      tools: "find_showtimes, show_seat_map, hold_seats, add_extras, book_tickets. Each writes <span class='mono'>tool_context.state</span>.",
      ui: "Builds every A2UI surface from code and runs it through <span class='mono'>validate_payload</span> before sending.",
      data: "Movies, shows, seats; snack combos, offer codes and <b>bill()</b>. Pure Python, no model.",
      llm: "Understands the request, chooses tools and arguments, writes short replies.",
    };
    const { nodeEls, edgeEls } = buildDiagram($("cb-svg"), { zones, nodes, edges, h: 300 });
    const show = (id) => {
      Object.entries(nodeEls).forEach(([k, g]) => g.classList.toggle("on", k === id));
      Object.values(edgeEls).forEach((e) => e.classList.remove("on"));
      edges.filter(([a, b]) => a === id || b === id).forEach(([a, b]) => edgeEls[`${a}|${b}`].classList.add("on"));
      const n = nodes.find((x) => x.id === id);
      $("cb-tip").innerHTML = `<h3 class="mono">${n.label}</h3><p style="margin:4px 0 0">${tips[id]}</p>`;
    };
    Object.entries(nodeEls).forEach(([id, g]) => { g.addEventListener("mouseenter", () => show(id)); g.addEventListener("click", () => show(id)); });
    show("tools");
  })();

  /* ======================= quiz ======================= */
  [
    ["The agent wants to show a weather card. Which one describes the card?", ["AG-UI", "A2UI", "MCP"], 1, "A2UI is the format for the screen. AG-UI is the connection that carries it."],
    ["Which event sends only what changed in shared state?", ["STATE_SNAPSHOT", "STATE_DELTA", "MESSAGES_SNAPSHOT"], 1, "STATE_DELTA carries JSON Patch operations: just the changes."],
    ["Who should calculate the total on a payment screen?", ["The LLM", "Python code", "The browser"], 1, "Money is decided by code. The model only decides what to do next."],
    ["The agent sends a component the app's catalog doesn't know. What happens?", ["It runs", "It's refused", "The app crashes"], 1, "Only catalog components are drawn. That's why A2UI is safe."],
    ["Who introduced AG-UI?", ["Google", "CopilotKit", "Anthropic"], 1, "CopilotKit (2025). A2UI came from Google; MCP from Anthropic."],
  ].forEach(([q, opts, right, why]) => {
    const box = el("div", "q", `<p>${q}</p><div class="opts"></div><div class="why">${why}</div>`);
    opts.forEach((o, i) => {
      const b = el("button", "", o);
      b.onclick = () => { if (box.classList.contains("answered")) return; box.classList.add("answered"); b.classList.add(i === right ? "right" : "wrong"); box.querySelectorAll(".opts button")[right].classList.add("right"); };
      box.querySelector(".opts").append(b);
    });
    $("quiz").append(box);
  });

  /* ======================= start ======================= */
  const start = parseInt(location.hash.slice(2), 10);
  go(start ? start - 1 : 0);
})();
