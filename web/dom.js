// Step 1 · Small helpers shared by the site's scripts: building elements, formatting, calling the API.

export const $ = (id) => document.getElementById(id);

/** A new element. Text goes in as textContent, so it is never parsed as HTML. */
export function el(tag, text, className) {
  const node = document.createElement(tag);
  if (text !== undefined) node.textContent = text;
  if (className) node.className = className;
  return node;
}

/** An element holding other elements. */
export const h = (tag, className, children) => { const node = el(tag, undefined, className); node.append(...children); return node; };
export const link = (text, href, className) => Object.assign(el("a", text, className), { href });
export const back = (href, text) => link(`‹ ${text}`, href, "back");
export const tags = (items, className = "tag") => h("div", "tags", items.map((t) => el("span", t, className)));

export const join = (...parts) => parts.filter(Boolean).join(" · ");
export const plural = (n, word) => `${n} ${word}${n === 1 ? "" : "s"}`;
export const rating = (movie) => `★ ${movie.rating}/10`;

/** "19:15" -> "7:15 PM" */
export function ampm(time) {
  const [hour, minute] = time.split(":").map(Number);
  return `${hour % 12 || 12}:${String(minute).padStart(2, "0")} ${hour < 12 ? "AM" : "PM"}`;
}

/** "2026-12-17" -> "Thu, 17 Dec" (read as a local date, not UTC midnight) */
export const niceDate = (iso) =>
  new Date(iso.length === 10 ? `${iso}T00:00` : iso).toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short" });

/** GET (or POST with `post(body)`) a JSON route. Errors carry the server's message for the customer. */
export async function api(url, options) {
  const response = await fetch(url, options);
  const body = await response.json();
  if (!response.ok) throw new Error(typeof body.detail === "string" ? body.detail : "Something went wrong. Please try again.");
  return body;
}

export const post = (body) => ({ method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
