// Step 5 · A small A2UI v1.0 renderer for the components CineBook uses.
//
// The agent sends a flat list of components (each with an id) and a separate
// data model. This file rebuilds the tree from "root" and draws it with plain
// DOM elements. Anything outside the catalog is refused, never executed.
//
// Two-way binding: ticking a CheckBox or typing in a TextField writes to a local copy of the data model.
// A Button's action context is read from that copy when it is clicked.
//
// Spec: https://a2ui.org · Production renderers: @a2ui/react, @a2ui/lit, @a2ui/angular

const A2UI_VERSION = "1.0";
const CATALOG = new Set(["Column", "Row", "Card", "Text", "Button", "CheckBox", "TextField", "Divider"]);
const localData = new Map(); // surfaceId -> { from, data }: the browser's copy of each data model

/** Apply A2UI messages in order. Returns surfaces in the order they were created. */
export function buildSurfaces(messages = []) {
  const surfaces = new Map();
  for (const [index, msg] of messages.entries()) {
    if (msg.createSurface) surfaces.set(msg.createSurface.surfaceId, { components: {}, data: {} });
    if (msg.updateComponents) {
      const surface = surfaces.get(msg.updateComponents.surfaceId);
      for (const c of msg.updateComponents.components) surface.components[c.id] = c; // add or replace by id
    }
    if (msg.updateDataModel) {
      const { surfaceId, path = "/", value } = msg.updateDataModel;
      const surface = surfaces.get(surfaceId);
      surface.data = setAt(surface.data, path, value);
      surface.dataStamp = index; // which agent message last set the data
    }
    if (msg.deleteSurface) surfaces.delete(msg.deleteSurface.surfaceId);
  }
  return surfaces;
}

/** Draw one surface. onAction receives a spec-shaped A2UI action message. */
export function renderSurface(surfaceId, surface, onAction) {
  // Any data update from the agent replaces the browser's copy (and the user's unsent ticks).
  const serverCopy = `${surface.dataStamp}:${JSON.stringify(surface.data)}`;
  if (localData.get(surfaceId)?.from !== serverCopy) {
    localData.set(surfaceId, { from: serverCopy, data: structuredClone(surface.data) });
  }
  const local = localData.get(surfaceId);
  const resolve = (v) => (v && typeof v === "object" && "@path" in v ? getAt(local.data, v["@path"]) : v);

  const draw = (id) => {
    const c = surface.components[id];
    if (!c) return document.createComment(`${id} not received yet`);
    if (!CATALOG.has(c.component)) return el("p", "a2ui-refused", id, `Refused unknown component "${c.component}".`);

    switch (c.component) {
      case "Column":
      case "Row": {
        const box = el("div", `a2ui-${c.component.toLowerCase()}`, id);
        (c.children ?? []).forEach((child) => box.append(draw(child)));
        return box;
      }
      case "Card": {
        const card = el("div", "a2ui-card", id);
        card.append(draw(c.child));
        return card;
      }
      case "Text":
        return el("p", `a2ui-text ${c.variant ?? "body"}`, id, String(resolve(c.text) ?? ""));
      case "Divider":
        return el("hr", "a2ui-divider", id);
      case "CheckBox": {
        const label = el("label", "a2ui-checkbox", id);
        const input = document.createElement("input");
        input.type = "checkbox";
        input.checked = Boolean(resolve(c.value));
        input.addEventListener("change", () => { local.data = setAt(local.data, c.value["@path"], input.checked); });
        label.append(input, el("span", "", null, String(resolve(c.label) ?? "")));
        return label;
      }
      case "TextField": {
        const label = el("label", "a2ui-textfield", id);
        const input = document.createElement("input");
        input.value = String(resolve(c.value) ?? "");
        input.placeholder = String(resolve(c.placeholder) ?? "");
        input.addEventListener("input", () => { local.data = setAt(local.data, c.value["@path"], input.value); });
        label.append(el("span", "", null, String(resolve(c.label) ?? "")), input);
        return label;
      }
      case "Button": {
        const button = el("button", `a2ui-button ${c.variant ?? "default"}`, id);
        button.type = "button";
        button.append(draw(c.child));
        button.addEventListener("click", () => {
          const event = c.action?.event ?? {};
          onAction({
            version: A2UI_VERSION,
            action: { name: event.name, surfaceId, sourceComponentId: id,
                      timestamp: new Date().toISOString(), context: resolveDeep(event.context ?? {}, resolve) },
          });
        });
        return button;
      }
    }
  };

  const root = el("div", `a2ui-surface surface-${surfaceId}`);
  root.append(draw("root"));
  return root;
}

// ---------- helpers ----------

function el(tag, className, a2uiId, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (a2uiId) node.dataset.a2uiId = a2uiId; // lets CSS style a component by its id
  if (text !== undefined) node.textContent = text; // textContent: never parsed as HTML
  return node;
}

const getAt = (data, path) => path.split("/").filter(Boolean).reduce((obj, key) => obj?.[key], data);

function setAt(data, path, value) {
  const keys = path.split("/").filter(Boolean);
  if (keys.length === 0) return structuredClone(value);
  const copy = structuredClone(data ?? {});
  let cursor = copy;
  for (const key of keys.slice(0, -1)) cursor = cursor[key] ??= {};
  cursor[keys.at(-1)] = structuredClone(value);
  return copy;
}

function resolveDeep(value, resolve) {
  if (value && typeof value === "object" && "@path" in value) return resolve(value);
  if (Array.isArray(value)) return value.map((v) => resolveDeep(v, resolve));
  if (value && typeof value === "object") {
    return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, resolveDeep(v, resolve)]));
  }
  return value;
}
