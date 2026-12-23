// Step 7 · "View price breakdown" for the assistant: on the snacks + offer code card, and on the Pay now card.
//
// On the add-ons card the breakdown updates live as snacks are ticked or a code is typed. It asks the
// server for the bill (POST /api/quote, the same route the booking pages use): no model request, and the
// browser never works out money itself. When the customer taps Continue to pay, the add_extras tool
// still decides the final total, with the same code (app/extras.py).

import { api, el, post } from "./dom.js";

let open = false; // stays open across redraws once the customer opens it

/** The <details> box: a summary line with the total, then one row per line of the bill. */
function breakdownBox() {
  const box = el("details", undefined, "breakdown");
  box.open = open;
  box.addEventListener("toggle", () => { open = box.open; });
  const summary = el("summary");
  summary.append(el("span", "View price breakdown"), el("strong", ""));
  box.append(summary, el("dl"), el("p", "", "breakdown-note"));
  return box;
}

/** Fill the box from a bill ({ticket_cost, snack_cost, fee, discount, offer, total}). */
function fill(box, bill, { seats, price, snacks = [], note = "" }) {
  const rows = [
    [`Tickets · ${seats} × ₹${price}`, `₹${bill.ticket_cost}`],
    ...(bill.snack_cost ? [[`Snacks · ${snacks.join(", ")}`, `₹${bill.snack_cost}`]] : []),
    ["Convenience fee", `₹${bill.fee}`],
    ...(bill.discount ? [[`Offer ${bill.offer}`, `−₹${bill.discount}`, "saving"]] : []),
    ["Taxes (GST)", "Included in prices"],
    ["Amount payable", `₹${bill.total}`, "total"],
  ];
  box.querySelector("summary strong").textContent = `₹${bill.total}`;
  box.querySelector("dl").replaceChildren(...rows.flatMap(([label, value, className]) =>
    [el("dt", label, className), el("dd", value, className)]));
  const message = box.querySelector(".breakdown-note");
  message.textContent = note;
  message.className = `breakdown-note ${note.startsWith("✕") ? "bad" : "ok"}`;
  message.hidden = !note;
}

const quote = (order) => api("/api/quote", post(order));

/** Add-ons card (A2UI surface "extras"): a live breakdown just above Continue to pay. */
export function liveBreakdown(node, booking) {
  if (!booking?.seats?.length || !booking.show_id) return;
  const box = breakdownBox();
  node.querySelector('[data-a2ui-id="continue"]')?.before(box);

  const ticked = () => [...node.querySelectorAll('[data-a2ui-id^="snack_"] input:checked')].map((input) => input.parentElement);
  let latest = 0, typing = null;
  async function update() {
    const call = ++latest; // ignore answers that arrive after a newer change
    const snacks = ticked();
    const code = node.querySelector(".a2ui-textfield input")?.value.trim() ?? "";
    const order = { show_id: booking.show_id, seats: booking.seats, offer_code: code,
                    snacks: snacks.map((label) => label.dataset.a2uiId.slice("snack_".length)) };
    let bill, note = code ? `✓ ${code.toUpperCase()} applied` : "";
    try {
      bill = await quote(order);
    } catch (problem) { // e.g. a code that doesn't apply: show why, and the price without it
      note = `✕ ${problem.message}`;
      bill = await quote({ ...order, offer_code: "" }).catch(() => null);
    }
    if (call !== latest || !bill) return;
    fill(box, bill, { seats: booking.seats.length, price: booking.price, note,
                      snacks: snacks.map((label) => label.textContent.split(" · ")[0]) });
  }
  node.addEventListener("change", update);
  node.addEventListener("input", () => { clearTimeout(typing); typing = setTimeout(update, 350); });
  update();
}

/** Pay now card: the breakdown of the total the agent is asking the customer to approve. */
export function confirmBreakdown(booking, total) {
  const box = breakdownBox();
  if (booking?.total !== total || booking.ticket_cost === undefined) return null; // nothing reliable to show
  fill(box, booking, { seats: booking.seats.length, price: booking.price, snacks: booking.snacks ?? [] });
  return box;
}
