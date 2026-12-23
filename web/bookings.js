// Step 3 · My bookings and ticket downloads.
//
// The list is remembered in this browser's localStorage (there are no user
// accounts in this demo). Cancelling asks the server to put the seats back on
// sale: POST /api/bookings/<reference>/cancel.

import { api, el, niceDate } from "./dom.js";

const STORE = "cinebook-bookings"; // localStorage key

const load = () => { try { return JSON.parse(localStorage.getItem(STORE)) ?? []; } catch { return []; } };
const save = (list) => { try { localStorage.setItem(STORE, JSON.stringify(list)); } catch { /* private mode */ } };

/** Save a confirmed booking for My bookings: { reference, movie, date (YYYY-MM-DD), time, place, seats, snacks, offer, total }. */
export function remember(booking) {
  save([{ ...booking, status: "confirmed" }, ...load()]);
}

const showDay = (b) => new Date(b.date.length === 10 ? `${b.date}T00:00` : b.date);

// ---------- My bookings (#/bookings) ----------

/** Upcoming, past and cancelled bookings. `refresh` redraws the list after a cancellation. */
export function bookingsList(refresh) {
  const list = load();
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const upcoming = list.filter((b) => b.status === "confirmed" && showDay(b) >= today);
  const past = list.filter((b) => b.status === "cancelled" || showDay(b) < today);

  const parts = [el("p", "Upcoming", "mb-label")];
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
