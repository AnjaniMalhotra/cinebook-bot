// Step 2 · The booking pages, for people who'd rather click than chat: pick a movie, a show, seats, snacks, then pay.
//   #/movie/<id>             movie details and "Book tickets"
//   #/movie/<id>/shows/<day> date strip and every cinema's showtimes
//   #/show/<show id>         "How many seats?", then the seat map and a Pay bar
//   #/checkout               snacks, offer code, order summary, pay, booking confirmed
//   #/bookings               My bookings: upcoming, on hold, past and cancelled
// They call the JSON routes in app/booking_api.py (no agent, no model requests).
// The seats are the same ones the assistant uses: book here, and they're sold there.

import { ask } from "./assistant.js";
import { bookingsList, downloadTicket, remember } from "./bookings.js";
import { $, ampm, api, back, el, h, join, link, niceDate, plural, post, rating, tags } from "./dom.js";
import { addPosterImage, openChat, poster } from "./home.js";

const FILLING_FAST = 15; // free seats left
let order = null;        // { show, seats } from the seat page to checkout

// ---------- Movie ----------

async function moviePage(id) {
  const { movie, shows } = await api(`/api/movies/${id}/shows?day=0`);
  const formats = [...new Set(shows.map((s) => s.screen.split(" · ")[1] ?? "2D"))];
  const cinemas = new Set(shows.map((s) => s.cinema)).size;

  const hero = el("section", undefined, "movie-hero");
  const backdrop = el("div", undefined, "backdrop");
  backdrop.dataset.genre = movie.genre;
  addPosterImage(backdrop, id);
  const copy = el("div", undefined, "movie-copy");
  const helper = el("button", "✨ Book with the assistant", "btn ghost");
  helper.onclick = () => bookWithAssistant(movie.title);
  copy.append(el("p", "In cinemas now", "eyebrow"), el("h1", movie.title),
    tags([rating(movie), movie.certificate, movie.runtime, movie.genre].filter(Boolean)), tags(formats, "tag format"),
    el("p", movie.languages, "meta"), el("p", movie.tagline, "tagline"),
    h("div", "row", [link("Book tickets", `#/movie/${id}/shows/0`, "btn primary big"), helper]));
  hero.append(backdrop, poster(movie), copy);

  const about = el("section", undefined, "facts");
  about.append(fact("Today", plural(shows.length, "show")), fact("Cinemas", cinemas),
    fact("Tickets from", `₹${Math.min(...shows.map((s) => s.price))}`), fact("Languages", movie.languages.split(",").length));
  return [hero, about];
}

function fact(label, value) {
  const box = el("div", undefined, "fact");
  box.append(el("strong", String(value)), el("span", label));
  return box;
}

// ---------- Showtimes ----------

async function showsPage(id, day) {
  day = Number(day);
  const { movie, days, shows } = await api(`/api/movies/${id}/shows?day=${day}`);
  const head = el("header", undefined, "page-head");
  head.append(back(`#/movie/${id}`, "Movie details"), el("h1", movie.title),
    tags([rating(movie), movie.certificate, movie.runtime, movie.genre, movie.languages].filter(Boolean)));

  const dates = el("nav", undefined, "date-strip");
  dates.setAttribute("aria-label", "Choose a date");
  days.forEach((label, d) => {
    const date = new Date(Date.now() + d * 86_400_000);
    const chip = link("", `#/movie/${id}/shows/${d}`, d === day ? "date on" : "date");
    chip.title = label;
    if (d === day) chip.setAttribute("aria-current", "date");
    chip.append(el("small", date.toLocaleDateString("en-IN", { weekday: "short" })), el("strong", String(date.getDate())),
      el("small", date.toLocaleDateString("en-IN", { month: "short" })));
    dates.append(chip);
  });
  const legend = el("p", undefined, "chip-legend");
  legend.append(el("span", "Available", "ok"), el("span", "Filling fast", "fast"));
  const bar = el("div", undefined, "date-bar");
  bar.append(dates, legend);

  const now = new Date().toTimeString().slice(0, 5);
  const byCinema = Map.groupBy(shows, (s) => s.cinema);
  const rows = [...byCinema].map(([cinema, list]) => {
    const row = el("article", undefined, "cinema-row");
    const name = el("div", undefined, "cinema-name");
    name.append(el("strong", cinema), el("span", "M-Ticket · Food & beverages · Free cancellation up to 2 hours before", "muted"));
    const times = el("div", undefined, "times");
    times.append(...list.map((s) => {
      const off = (day === 0 && s.time <= now) ? "Started" : s.free === 0 ? "Housefull" : "";
      const chip = off ? el("span", undefined, "time off") : link("", `#/show/${encodeURIComponent(s.id)}`, s.free <= FILLING_FAST ? "time fast" : "time");
      chip.title = off || `₹${s.price} · ${plural(s.free, "seat")} left`;
      chip.append(el("strong", ampm(s.time)), el("small", off || s.screen.split(" · ")[1] || `₹${s.price}`));
      return chip;
    }));
    row.append(name, times);
    return row;
  });
  return [head, bar, rows.length ? h("div", "cinema-list", rows) : el("p", "No shows on this day. Try another date.", "muted")];
}

// ---------- Seats ----------

async function seatsPage(showId) {
  const show = await api(`/api/shows/${encodeURIComponent(showId)}`);
  let count = 2;
  const picked = new Set();

  const head = el("header", undefined, "page-head");
  const change = el("button", "", "btn ghost small");
  change.onclick = async () => { const n = await howMany(show.movie); if (n) { count = n; clear(); update(); } };
  head.append(back(`#/movie/${show.movie_id}/shows/${show.day}`, "Showtimes"), el("h1", show.movie),
    el("p", join(show.cinema, show.screen, show.date, ampm(show.time)), "meta"), change);

  const hall = el("div", undefined, "hall");
  hall.append(el("div", "Screen this way", "screen-bar"));
  for (const r of show.rows) {
    const line = el("div", undefined, "seat-row");
    line.append(el("span", r, "row-label"));
    for (let n = 1; n <= show.per_row; n++) {
      const id = `${r}${n}`;
      const seat = el("button", String(n), n === show.per_row / 2 ? "seat aisle" : "seat");
      seat.type = "button";
      seat.dataset.seat = id;
      seat.setAttribute("aria-label", `Seat ${id}`);
      seat.setAttribute("aria-pressed", "false");
      if (show.taken.includes(id)) Object.assign(seat, { disabled: true, className: `${seat.className} sold`, title: "Sold" });
      seat.onclick = () => toggle(id);
      line.append(seat);
    }
    hall.append(line);
  }
  const legend = el("ul", undefined, "legend");
  legend.innerHTML = '<li><i class="free"></i>Available</li><li><i class="picked"></i>Selected</li><li><i class="sold"></i>Sold</li>';

  const bar = el("div", undefined, "pay-bar");
  const info = el("span"), pay = el("button", "", "btn primary big");
  bar.append(info, pay);
  pay.onclick = () => { order = { show, seats: [...picked].sort() }; location.hash = "#/checkout"; };

  const seatButton = (id) => hall.querySelector(`[data-seat="${id}"]`);
  function toggle(id) {
    if (picked.has(id)) picked.delete(id);
    else {
      if (picked.size >= count) { const first = [...picked][0]; picked.delete(first); seatButton(first).setAttribute("aria-pressed", "false"); }
      picked.add(id);
    }
    seatButton(id).setAttribute("aria-pressed", String(picked.has(id)));
    update();
  }
  function clear() { picked.forEach((id) => seatButton(id).setAttribute("aria-pressed", "false")); picked.clear(); }
  function update() {
    change.textContent = `✎ ${plural(count, "ticket")}`;
    info.textContent = picked.size ? `${[...picked].sort().join(", ")} · ₹${picked.size * show.price}` : `Pick ${plural(count, "seat")} · ₹${show.price} each`;
    pay.disabled = picked.size !== count;
    pay.textContent = pay.disabled ? `${picked.size} of ${count} selected` : `Pay ₹${count * show.price + show.fee}`;
  }
  update();
  setTimeout(async () => { // ask once the seat map is on screen behind the dialog
    const n = await howMany(show.movie);
    if (!n) return history.back();
    count = n;
    update();
  });
  return [head, h("div", "hall-wrap", [hall]), legend, bar];
}

// ---------- Checkout: snacks, an offer code, then pay ----------
// The page never works out money itself: every change asks the server for the bill (POST /api/quote).

async function checkoutPage() {
  if (!order) { location.hash = "#top"; return []; }
  const { show, seats } = order;
  const { snacks: menu, offers } = await api("/api/extras");
  const chosen = new Set();
  let code = "", bill = null;

  const snackList = el("div", undefined, "snacks");
  snackList.append(...menu.map((s) => {
    const card = el("button", undefined, "snack");
    card.type = "button";
    card.setAttribute("aria-pressed", "false");
    card.append(snackPhoto(s.id), el("strong", s.name), el("span", s.detail, "muted"), el("span", `₹${s.price}`, "snack-price"));
    card.onclick = () => {
      chosen.has(s.id) ? chosen.delete(s.id) : chosen.add(s.id);
      card.setAttribute("aria-pressed", String(chosen.has(s.id)));
      reprice(code);
    };
    return card;
  }));

  const offerForm = el("form", undefined, "offer-form");
  const input = Object.assign(el("input"), { placeholder: "Offer code", autocomplete: "off", ariaLabel: "Offer code" });
  offerForm.append(input, el("button", "Apply", "btn ghost"));
  offerForm.onsubmit = (e) => { e.preventDefault(); reprice(input.value.trim().toUpperCase()); };
  const offerNote = el("p", "", "offer-note");
  const offerChips = h("div", "tags", Object.entries(offers).map(([c, about]) => {
    const chip = el("button", undefined, "tag offer");
    chip.type = "button";
    chip.append(el("b", c), ` · ${about}`);
    chip.onclick = () => { input.value = c; offerForm.requestSubmit(); };
    return chip;
  }));

  const lines = el("div", undefined, "bill");
  const line = (label, value, className) => { const row = el("p", undefined, className); row.append(el("span", label), el("strong", value)); return row; };
  const pay = el("button", "", "btn primary big");
  const error = el("p", "", "page-error");
  error.hidden = true;

  async function reprice(tryCode, keepNote = false) {
    try {
      bill = await api("/api/quote", post({ show_id: show.id, seats, snacks: [...chosen], offer_code: tryCode }));
      code = tryCode;
      if (!keepNote) {
        offerNote.textContent = code ? `✓ ${code} applied: you save ₹${bill.discount}` : "";
        offerNote.className = "offer-note ok";
      }
    } catch (problem) {
      offerNote.textContent = problem.message;
      offerNote.className = "offer-note bad";
      if (tryCode) return reprice("", true); // price it without the code, keep the reason on screen
      if (!bill) throw problem;
    }
    lines.replaceChildren(line(`Tickets · ${seats.length} × ₹${show.price}`, `₹${bill.ticket_cost}`),
      ...(bill.snack_cost ? [line("Snacks", `₹${bill.snack_cost}`)] : []), line("Convenience fee", `₹${bill.fee}`),
      ...(bill.discount ? [line(`Offer ${bill.offer}`, `−₹${bill.discount}`, "discount")] : []),
      line("Taxes (GST)", "Included in prices"), line("Amount payable", `₹${bill.total}`, "total"));
    pay.textContent = `Confirm and pay ₹${bill.total}`;
  }
  await reprice("");

  const extrasCard = el("section", undefined, "extras-card");
  extrasCard.append(el("p", "Grab a bite", "eyebrow"), el("h2", "Add snacks"),
    el("p", "Collect them at the counter, no queue for payment.", "muted small"), snackList,
    el("p", "Offers", "eyebrow"), offerForm, offerNote, offerChips);

  const card = el("section", undefined, "summary");
  card.append(el("p", "Booking summary", "eyebrow"), el("h2", show.movie),
    el("p", join(show.date, ampm(show.time)), "meta"), el("p", join(show.cinema, show.screen), "meta"),
    line(`Seats (${seats.length})`, seats.join(", "), "seats"), lines, pay, error,
    el("p", "Demo checkout: no real payment is taken. Your e-ticket goes to your registered mobile number and email.", "muted small"));

  pay.onclick = async () => {
    pay.disabled = true;
    try {
      const booked = await api("/api/book", post({ show_id: show.id, seats, snacks: [...chosen], offer_code: code }));
      order = null;
      const booking = { reference: booked.reference, movie: show.movie, date: show.iso_date, time: show.time,
        place: join(show.cinema, show.screen), seats, total: booked.total, offer: booked.offer,
        snacks: menu.filter((s) => chosen.has(s.id)).map((s) => s.name) };
      remember(booking);
      $("page").replaceChildren(confirmed(booking));
      scrollTo({ top: 0 });
    } catch (problem) {
      pay.disabled = false;
      error.textContent = problem.message;
      error.hidden = false;
      error.append(" ", link("Pick other seats", `#/show/${encodeURIComponent(show.id)}`));
    }
  };
  return [back(`#/show/${encodeURIComponent(show.id)}`, "Seats"), h("div", "checkout", [extrasCard, card])];
}

/** An optional photo from web/snacks/<id>.jpg (see web/snacks/README.md). Without the file, the card shows text only. */
function snackPhoto(id) {
  const img = Object.assign(el("img", undefined, "snack-img"), { alt: "", loading: "lazy", src: `snacks/${id}.jpg` });
  img.addEventListener("error", () => img.remove());
  return img;
}

function confirmed(b) {
  const ticket = el("section", undefined, "ticket-card");
  ticket.append(el("p", `Admit ${b.seats.length}`, "eyebrow"), el("h2", b.movie),
    el("p", join(niceDate(b.date), ampm(b.time)), "meta"),
    el("p", b.place, "meta"), el("p", `Seats ${b.seats.join(", ")}`, "ticket-seats"),
    ...(b.snacks?.length ? [el("p", `🍿 ${b.snacks.join(", ")}`, "meta")] : []),
    el("p", `${b.reference} · ₹${b.total}${b.offer ? ` · ${b.offer} applied` : ""}`, "ticket-ref"));
  const download = el("button", "⬇ Download ticket", "btn primary");
  download.onclick = () => downloadTicket(b);
  return h("section", "booked-page", [el("p", "🎉", "big-emoji"), el("h1", "Booking confirmed!"),
    el("p", "Your e-ticket has been sent to your registered mobile number and email.", "muted"),
    ticket, h("div", "row", [download, link("🎟 My bookings", "#/bookings", "btn ghost"), link("Browse more movies", "#top", "btn ghost")])]);
}

// ---------- My bookings ----------

function bookingsPage() {
  const head = el("header", undefined, "page-head");
  head.append(back("#top", "Movies"), el("h1", "My bookings"),
    el("p", "Everything you've booked in this browser, on these pages or with the assistant.", "meta"));
  const list = el("div", undefined, "bookings-page");
  const draw = () => list.replaceChildren(...bookingsList(draw));
  draw();
  return [head, list];
}

// ---------- "How many seats?" (the dialog in index.html) ----------

let answer = null;
const selectSeats = (n) => `Select ${plural(n, "seat")}`;
let goLabel = selectSeats; // the dialog's button text, e.g. "Select 3 seats"
const count = () => Number($("party-count").textContent);
function setCount(n) {
  $("party-count").textContent = Math.min(10, Math.max(1, n));
  document.querySelectorAll("#party-quick button").forEach((b) => b.classList.toggle("on", Number(b.textContent) === count()));
  $("party-go").textContent = goLabel(count());
}

/** Resolves with the number picked, or null if the dialog is closed. */
function howMany(title, label = selectSeats) {
  goLabel = label;
  $("party-title").textContent = title;
  setCount(2);
  $("party-dialog").showModal();
  return new Promise((resolve) => { answer = resolve; });
}
function finish(value) { const resolve = answer; answer = null; resolve?.(value); }

$("party-minus").addEventListener("click", () => setCount(count() - 1));
$("party-plus").addEventListener("click", () => setCount(count() + 1));
$("party-quick").addEventListener("click", (e) => { if (e.target.matches("button")) setCount(Number(e.target.textContent)); });
$("party-close").addEventListener("click", () => $("party-dialog").close());
$("party-go").addEventListener("click", () => { finish(count()); $("party-dialog").close(); });
$("party-dialog").addEventListener("close", () => finish(null));

/** "Book with the assistant" on a movie page: ask how many, then hand over to the chat. */
async function bookWithAssistant(title) {
  const n = await howMany(title, (k) => `Ask the assistant for ${k}`);
  if (!n) return;
  openChat();
  ask(`${plural(n, "ticket")} for ${title} today`);
}

// ---------- The router: the hash picks the page; anything else shows the home page ----------

const ROUTES = [
  [/^#\/movie\/([\w-]+)$/, moviePage],
  [/^#\/movie\/([\w-]+)\/shows\/(\d)$/, showsPage],
  [/^#\/show\/([^/]+)$/, (id) => seatsPage(decodeURIComponent(id))],
  [/^#\/checkout$/, checkoutPage],
  [/^#\/bookings$/, bookingsPage],
];

async function route() {
  const [match, page] = ROUTES.map(([pattern, fn]) => [location.hash.match(pattern), fn]).find(([m]) => m) ?? [];
  $("home").hidden = Boolean(match);
  $("page").hidden = !match;
  if (!match) return;
  scrollTo({ top: 0 });
  $("page").replaceChildren(el("p", "Loading…", "muted"));
  try {
    $("page").replaceChildren(...await page(...match.slice(1)));
  } catch (problem) {
    $("page").replaceChildren(el("p", problem.message, "page-error"), link("‹ Back to movies", "#top", "back"));
  }
}

addEventListener("hashchange", route);
route();
