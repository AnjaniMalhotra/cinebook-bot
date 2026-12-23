// Step 3 · My bookings, the seat-hold timer, the "booking confirmed" card and ticket downloads.
//
// Browser-only UI, kept apart from the AG-UI and A2UI code on purpose. It watches
// the shared "booking" state (view.js passes it in) and remembers confirmed
// bookings in this browser's localStorage (there are no user accounts in this demo).
// Cancelling asks the server to put the seats back on sale (POST /api/bookings/<ref>/cancel).
// The 1-hour hold timer is browser-only: it doesn't release seats on the server.

import { $, api, el, niceDate } from "./dom.js";

const HOLD_MINUTES = 60;           // "we hold your seats for 1 hour"
const STORE = "cinebook-bookings"; // localStorage key
let hold = null;                   // { key, movie, seats, endsAt } while seats wait for payment
let ticking = null;

const load = () => { try { return JSON.parse(localStorage.getItem(STORE)) ?? []; } catch { return []; } };
const save = (list) => { try { localStorage.setItem(STORE, JSON.stringify(list)); } catch { /* private mode */ } };
const scrollThread = () => { $("thread").scrollTop = $("thread").scrollHeight; };

/** Save a confirmed booking for My bookings (once per reference):
 *  { reference, movie, date (YYYY-MM-DD), time, place, seats, snacks, offer, total }. */
export function remember(booking) {
  const list = load();
  if (!list.some((b) => b.reference === booking.reference)) save([{ ...booking, status: "confirmed" }, ...list]);
}

// ---------- Following the assistant's booking (view.js calls this on every state change) ----------

export function trackBooking(booking) {
  if (!booking) return;
  if (["Add snacks", "Confirm payment"].includes(booking.stage) && booking.seats?.length) startHold(booking);
  else if (booking.stage !== "Booked") stopHold();
  if (booking.stage === "Booked" && booking.reference) confirmed(booking);
  else $("booked").hidden = true;
}

function startHold(booking) {
  const key = `${booking.show_id}:${booking.seats.join(",")}`;
  if (hold?.key === key) return; // the same hold: keep its timer running
  hold = { key, movie: booking.movie, seats: booking.seats, endsAt: Date.now() + HOLD_MINUTES * 60_000 };
  clearInterval(ticking);
  ticking = setInterval(tick, 1000);
  tick();
}

function stopHold() {
  hold = null;
  clearInterval(ticking);
  $("hold-timer").textContent = "";
  $("confirm-yes").disabled = false;
}

function tick() {
  if (!hold) return;
  const left = Math.max(0, hold.endsAt - Date.now());
  const mm = String(Math.floor(left / 60_000)).padStart(2, "0"), ss = String(Math.floor(left / 1000) % 60).padStart(2, "0");
  const expired = left === 0;
  $("hold-timer").textContent = expired
    ? "⌛ Your hold has expired. Pick your seats again."
    : `⏳ ${hold.seats.join(", ")} held for you for ${mm}:${ss}. Hurry, pay before the timer runs out!`;
  $("hold-timer").classList.toggle("expired", expired);
  $("confirm-yes").disabled = expired;
  document.querySelectorAll(".hold-countdown").forEach((node) => { node.textContent = expired ? "expired" : `${mm}:${ss} left`; });
  if (expired) clearInterval(ticking);
}

/** The assistant booked it: remember it and show the "Booking confirmed" card in the chat. */
function confirmed(booking) {
  stopHold();
  const b = { reference: booking.reference, movie: booking.movie, date: booking.iso_date, time: booking.time,
              place: booking.place, seats: booking.seats, snacks: booking.snacks ?? [], offer: booking.offer ?? "",
              total: booking.total };
  remember(b);
  $("booked-text").textContent = `${b.movie} · ${niceDate(b.date)} · ${b.time} · Seats ${b.seats.join(", ")}. `
    + `Your e-ticket ${b.reference} has been sent to your registered mobile number and email.`;
  $("booked-download").onclick = () => downloadTicket(b);
  $("booked").hidden = false;
  scrollThread();
}

const showDay = (b) => new Date(b.date.length === 10 ? `${b.date}T00:00` : b.date);

// ---------- My bookings: the same list in the chat panel and on its own page (#/bookings) ----------

function showMyBookings() {
  $("my-bookings-list").replaceChildren(...bookingsList(showMyBookings));
  $("my-bookings").hidden = false;
  tick();
  scrollThread();
}

/** On hold, upcoming, past and cancelled bookings. `refresh` redraws the list after a cancellation. */
export function bookingsList(refresh) {
  const list = load();
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const upcoming = list.filter((b) => b.status === "confirmed" && showDay(b) >= today);
  const past = list.filter((b) => b.status === "cancelled" || showDay(b) < today);

  const parts = [];
  if (hold && hold.endsAt > Date.now()) {
    const row = el("div", undefined, "mb-item hold");
    row.append(el("strong", `${hold.movie} · seats on hold`),
      el("span", `Seats ${hold.seats.join(", ")} · finish paying with the assistant`, "muted"), el("span", "", "hold-countdown"));
    parts.push(el("p", "On hold", "mb-label"), row);
  }
  parts.push(el("p", "Upcoming", "mb-label"));
  if (!upcoming.length) parts.push(el("p", "No upcoming bookings. Book a movie and it shows up here.", "muted"));
  upcoming.forEach((b) => parts.push(bookingRow(b, refresh)));
  if (past.length) {
    parts.push(el("p", "Past and cancelled", "mb-label"));
    past.forEach((b) => parts.push(bookingRow(b, refresh)));
  }
  parts.push(el("p", "Demo: bookings are remembered in this browser only.", "mb-note"));
  return parts;
}

function bookingRow(b, refresh) {
  const row = el("div", undefined, `mb-item ${b.status}`);
  row.append(el("strong", b.movie), el("span", `${niceDate(b.date)} · ${b.time} · ${b.place}`, "muted"),
    el("span", `Seats ${b.seats.join(", ")} · ₹${b.total}${b.offer ? ` (${b.offer})` : ""} · ${b.reference}`, "muted"));
  if (b.snacks?.length) row.append(el("span", `🍿 ${b.snacks.join(", ")}`, "muted"));
  if (b.status === "cancelled") {
    row.append(el("span", `Cancelled · ₹${b.total} refund on its way`, "mb-status"));
    return row;
  }
  const actions = el("div", undefined, "mb-actions");
  const download = el("button", "⬇ Ticket", "mb-btn");
  download.onclick = () => downloadTicket(b);
  const cancel = el("button", "Cancel booking", "mb-btn danger");
  cancel.onclick = () => {
    const ask = el("div", undefined, "mb-confirm");
    ask.append(el("span", `Cancel ${b.movie}? ₹${b.total} goes back to your original payment method in 5–7 working days.`));
    const yes = el("button", "Yes, cancel", "mb-btn danger"), no = el("button", "Keep it", "mb-btn");
    yes.onclick = async () => {
      yes.disabled = true;
      try {
        await api(`/api/bookings/${encodeURIComponent(b.reference)}/cancel`, { method: "POST" });
      } catch (problem) { // the server couldn't be reached: keep the booking, say why
        yes.disabled = false;
        ask.querySelector("span").textContent = `Couldn't cancel just now: ${problem.message}`;
        return;
      }
      save(load().map((x) => (x.reference === b.reference ? { ...x, status: "cancelled" } : x)));
      if ($("booked-text").textContent.includes(b.reference)) $("booked").hidden = true;
      refresh();
    };
    no.onclick = () => ask.remove();
    ask.append(yes, no);
    actions.replaceWith(ask);
  };
  actions.append(download, cancel);
  row.append(actions);
  return row;
}

// ---------- the ticket as an image file ----------

export function downloadTicket(b) {
  const canvas = Object.assign(document.createElement("canvas"), { width: 900, height: 420 });
  const c = canvas.getContext("2d");
  const paper = c.createLinearGradient(0, 0, 900, 420);
  paper.addColorStop(0, "#f4776b"); paper.addColorStop(0.55, "#e5483e"); paper.addColorStop(1, "#c9374f");
  c.fillStyle = paper;
  c.beginPath(); c.roundRect(10, 10, 880, 400, 28); c.fill();
  c.fillStyle = "#ffffff";
  c.font = "600 18px 'JetBrains Mono', monospace";
  c.fillText(`CINEBOOK · ADMIT ${b.seats.length}`, 50, 64);
  c.font = "600 50px Poppins, sans-serif";
  c.fillText(b.movie, 50, 140, 800);
  c.font = "500 24px Inter, sans-serif";
  c.fillText(`${niceDate(b.date)} · ${b.time}`, 50, 186);
  c.fillText(b.place, 50, 222);
  c.strokeStyle = "rgba(255, 255, 255, .6)"; c.setLineDash([8, 8]); c.beginPath(); c.moveTo(50, 252); c.lineTo(850, 252); c.stroke(); c.setLineDash([]);
  c.font = "600 32px Poppins, sans-serif";
  c.fillText(`SEATS ${b.seats.join(", ")}`, 50, 302);
  c.fillText(`₹${b.total}`, 850 - c.measureText(`₹${b.total}`).width, 302);
  c.font = "500 18px 'JetBrains Mono', monospace";
  const food = b.snacks?.length ? ` · 🍿 ${b.snacks.join(", ")}` : "";
  c.fillText(`Booking ${b.reference} · show this at the door${food}`, 50, 340, 800);
  for (let x = 50; x < 850; x += 6) c.fillRect(x, 360, (x * 7) % 3 + 1, 30); // a barcode-looking stripe
  canvas.toBlob((blob) => {
    const link = Object.assign(document.createElement("a"), { href: URL.createObjectURL(blob), download: `CineBook-${b.reference}.png` });
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 1000);
  });
}

// ---------- Opening My bookings in the chat: a button, a chip, or just asking ----------

const ABOUT_BOOKINGS = /\b(my (bookings?|tickets?|orders?)|upcoming (bookings?|shows?|tickets?)|booking history|cancel (my |a |the )?(booking|ticket)s?|cancellation)\b/i;

document.addEventListener("click", (event) => {
  if (event.target.closest("[data-my-bookings]")) showMyBookings();
});
$("my-bookings-close").addEventListener("click", () => { $("my-bookings").hidden = true; });

// Questions about bookings are answered here, in the browser (no model request).
// Runs before assistant.js's submit handler, and stops it for these messages only.
document.addEventListener("submit", (event) => {
  const input = $("prompt");
  if (event.target.id !== "composer" || !ABOUT_BOOKINGS.test(input.value)) return;
  event.preventDefault();
  event.stopPropagation();
  input.value = "";
  showMyBookings();
}, true);
