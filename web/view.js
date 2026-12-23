// Step 6 · Drawing the assistant. Nothing here talks to the agent: assistant.js calls
// these functions when AG-UI events change the messages or the shared state.
//
// A2UI screens appear inside the chat, as the assistant's latest card. The seat
// map can pop out into a larger window (a <dialog>) for easier picking.

import { buildSurfaces, renderSurface } from "./a2ui.js";
import { trackBooking } from "./bookings.js"; // hold timer, "booking confirmed" card, My bookings
import { confirmBreakdown, liveBreakdown } from "./breakdown.js"; // "View price breakdown"
import { $, el } from "./dom.js";

let latestBooking = null; // for the Pay now card's breakdown
const STAGES = ["Choose a show", "Choose seats", "Add snacks", "Confirm payment", "Booked"];

const scrollThread = () => { $("thread").scrollTop = $("thread").scrollHeight; };

/** Chat bubbles from the AG-UI message list (user and assistant text only). */
export function renderMessages(messages) {
  const bubbles = messages
    .filter((m) => (m.role === "user" || m.role === "assistant") && typeof m.content === "string" && m.content.trim())
    .map((m) => {
      if (m.role === "user" && m.content.startsWith("A2UI action:")) {
        const { action } = JSON.parse(m.content.slice("A2UI action:".length));
        return el("li", `Tapped “${action.name.replaceAll("_", " ")}”`, "msg action");
      }
      return el("li", m.content, `msg ${m.role}`);
    });
  $("messages").replaceChildren(...bubbles);
  scrollThread();
}

/** The newest A2UI surface (as a chat card) and the booking steps, both read from AG-UI shared state. */
export function renderState(state, onA2UIAction) {
  const surfaces = [...buildSurfaces(state.a2ui)];
  if (surfaces.length) {
    const [surfaceId, surface] = surfaces.at(-1);
    // A click inside the pop-out (e.g. Hold seats) closes it, then goes to the agent as usual.
    const node = renderSurface(surfaceId, surface, (action) => { closeSeatMap(); onA2UIAction(action); });
    if (surfaceId === "seats") keepSeatCount(node, state.booking?.party_size ?? 2);
    if (surfaceId === "extras") liveBreakdown(node, state.booking);
    showSurface(surfaceId, node);
  }
  latestBooking = state.booking;
  renderBooking(state.booking);
  trackBooking(state.booking);
}

/** Seat map: at most `limit` seats stay ticked. Ticking one more unticks the oldest, like the booking pages.
 *  (Unticking goes through the same change event, so the browser's copy of the data model stays right.) */
function keepSeatCount(node, limit) {
  const ticked = [...node.querySelectorAll(".a2ui-checkbox input:checked")]; // pre-ticked seats count as oldest
  node.addEventListener("change", ({ target }) => {
    if (!target.matches(".a2ui-checkbox input")) return;
    const i = ticked.indexOf(target);
    if (i >= 0) ticked.splice(i, 1);
    if (!target.checked) return;
    ticked.push(target);
    while (ticked.length > limit) {
      const oldest = ticked.shift();
      oldest.checked = false;
      oldest.dispatchEvent(new Event("change", { bubbles: true }));
    }
  });
}

function showSurface(surfaceId, node) {
  const card = $("surface");
  const isNewSeatMap = surfaceId === "seats" && card.dataset.surface !== "seats";
  card.hidden = false;
  card.dataset.surface = surfaceId;
  if (surfaceId !== "seats") closeSeatMap();
  ($("seat-dialog").open ? $("seat-dialog-body") : $("surface-body")).replaceChildren(node);
  scrollThread();
  if (isNewSeatMap && matchMedia("(max-width: 640px)").matches) openSeatMap(); // small phones: go big
}

// ---------- Seat map pop-out ----------
// The same rendered surface moves between the chat card and the dialog, so ticks are kept.

function openSeatMap() {
  if (!$("surface-body").firstChild) return;
  $("seat-dialog-body").replaceChildren(...$("surface-body").childNodes);
  $("seat-dialog").showModal();
}

function closeSeatMap() {
  if ($("seat-dialog").open) $("seat-dialog").close();
}

$("expand-seats").addEventListener("click", openSeatMap);
$("seat-dialog-close").addEventListener("click", closeSeatMap);
$("seat-dialog").addEventListener("close", () => { // also runs on Esc
  if (!$("surface-body").firstChild) $("surface-body").replaceChildren(...$("seat-dialog-body").childNodes);
  $("seat-dialog-body").replaceChildren();
});

function renderBooking(booking) {
  if (!booking) return $("booking").replaceChildren();
  const reached = STAGES.indexOf(booking.stage);
  const steps = el("ol", undefined, "steps");
  steps.append(...STAGES.map((stage, i) =>
    el("li", stage, i < reached || booking.stage === "Booked" ? "done" : i === reached ? "current" : "")));

  const facts = [
    ["Movie", booking.movie], ["Date", booking.date],
    ["Show", booking.time && `${booking.time} · ${booking.place}`],
    ["Seats", booking.seats?.join(", ")], ["Snacks", booking.snacks?.length && `🍿 ${booking.snacks.join(", ")}`],
    ["Offer", booking.offer && `🏷 ${booking.offer} −₹${booking.discount}`],
    ["Total", booking.total && `₹${booking.total}`], ["Booking", booking.reference],
  ].filter(([, value]) => value);
  const list = el("dl");
  facts.forEach(([label, value]) => list.append(el("dt", label), el("dd", String(value))));
  $("booking").replaceChildren(steps, list);
}

export function showConfirm({ summary, total }) {
  $("confirm-total").textContent = `₹${total}`;
  $("confirm-summary").textContent = summary;
  const breakdown = confirmBreakdown(latestBooking, total);
  $("confirm-breakdown").replaceChildren(...(breakdown ? [breakdown] : []));
  $("confirm").hidden = false;
  scrollThread();
}

export const hideConfirm = () => { $("confirm").hidden = true; };

// What the customer sees while a tool runs (assistant.js passes the tool's name).
const ACTIVITY = {
  find_showtimes: "🔎 Finding showtimes…", show_seat_map: "💺 Opening the seat map…",
  hold_seats: "🔒 Holding your seats…", add_extras: "🧾 Working out your total…",
  book_tickets: "🎟 Issuing your e-ticket…",
};
export function showActivity(toolName) {
  $("activity").append(el("li", ACTIVITY[toolName] ?? `${toolName.replaceAll("_", " ")}…`));
  scrollThread();
}
export const clearActivity = () => $("activity").replaceChildren();

/** One colour-coded line per AG-UI event, so students can watch the protocol. */
export function logEvent(event) {
  const kind = /^TOOL_CALL/.test(event.type) ? "tool" : /^STATE/.test(event.type) ? "state"
    : /^TEXT_MESSAGE/.test(event.type) ? "text" : /^RUN_ERROR/.test(event.type) ? "error" : "run";
  $("event-log").append(el("li", event.type, `ev ev-${kind}`));
  $("event-count").textContent = $("event-log").childElementCount;
}

export const clearError = () => { $("error").hidden = true; };

/** Turn raw errors into a message the customer (or a student) can act on. */
export function showError(message = "") {
  const quota = /RESOURCE_EXHAUSTED|429|quota/i.test(message);
  const billing = /paid billing account/i.test(message);
  $("error").textContent = quota
    ? "Gemini's request limit is reached for this model. Try again in a minute, or set another GEMINI_MODEL in .env."
    : billing
      ? "Vertex AI needs a full (paid) billing account on this Google Cloud project. See docs/05-troubleshooting.md."
      : `Something went wrong: ${message.slice(0, 200)}`;
  $("error").hidden = false;
  scrollThread();
}

/** Clear chat: an empty thread again (the suggestion chips stay). */
export function reset() {
  closeSeatMap();
  renderMessages([]);
  const card = $("surface");
  card.hidden = true;
  delete card.dataset.surface;
  $("surface-body").replaceChildren();
  latestBooking = null;
  $("booking").replaceChildren();
  trackBooking({}); // stops the hold timer, hides "Booking confirmed"
  ["confirm", "my-bookings", "error"].forEach((id) => { $(id).hidden = true; });
  clearActivity();
  $("event-log").replaceChildren();
  $("event-count").textContent = "0";
  $("prompt").value = "";
}

export function setBusy(busy) {
  $("composer").querySelector("button").disabled = busy;
  document.body.classList.toggle("busy", busy);
  if (busy) scrollThread();
}
