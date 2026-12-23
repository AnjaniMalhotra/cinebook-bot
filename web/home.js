// Step 4 · The home page around the assistant: a featured-movies banner, "Now showing"
// with genre filters and search, the chat open / minimise / clear, and the
// light/dark theme switch. Book buttons open the booking pages (pages.js).
// Nothing here is part of AG-UI or A2UI.

import { ask, clearChat } from "./assistant.js";
import "./bookings.js"; // My bookings, the seat-hold timer and ticket downloads (browser only)
import { $, el, link } from "./dom.js";

let movies = [];
let genre = "All";

const details = (movie) => [`★ ${movie.rating}`, movie.certificate, movie.runtime, movie.genre].filter(Boolean).join(" · ");

/** "Ramayana Part 1" -> "R", "Kabhi Khushi Kabhie Gham" -> "KK", "The Hunger Games: Sunrise…" -> "HG". */
function initials(title) {
  const words = title.split(":")[0].split(/\s+/).filter((w) => /^[a-z]/i.test(w) && !["The", "Part"].includes(w));
  return words.slice(0, 2).map((w) => w[0].toUpperCase()).join("");
}

/** The drawn artwork: the title's initials in a ring, on the genre's colours (styles.css). */
function monogram(movie) {
  const art = el("div", undefined, "art");
  art.append(el("span", initials(movie.title), "monogram"));
  return art;
}

/** A drawn poster. A real image in web/posters/<id>.jpg covers it when you add one (see web/posters/README.md). */
export function poster(movie) {
  const art = el("div", undefined, "poster");
  art.dataset.genre = movie.genre; // picks the colours
  art.append(monogram(movie), el("strong", movie.title), el("em", movie.tagline));
  if (movie.certificate) art.append(el("span", movie.certificate, "cert"));
  addPosterImage(art, movie.id);
  return art;
}

export function addPosterImage(box, id) {
  const img = el("img", undefined, "poster-img");
  img.alt = "";
  img.loading = "lazy";
  img.addEventListener("load", () => box.classList.add("has-image"));
  img.addEventListener("error", () => img.remove()); // no file: keep the drawn poster
  img.src = `posters/${id}.jpg`;
  box.prepend(img);
}

function movieCard(movie) {
  const info = el("div", undefined, "info");
  info.append(el("h3", movie.title), el("p", details(movie), "meta"), el("p", `from ₹${movie.from_price}`, "price"));
  const card = el("article", undefined, "movie");
  card.dataset.genre = movie.genre;
  card.dataset.title = movie.title.toLowerCase();
  const art = link(undefined, `#/movie/${movie.id}`, "poster-link");
  art.setAttribute("aria-label", `${movie.title}: details`);
  art.append(poster(movie));
  card.append(art, info, bookLink(movie));
  return card;
}

const bookLink = (movie) => link("Book tickets", `#/movie/${movie.id}/shows/0`, "btn primary");

// ---------- Featured banner ----------

function buildBanner() {
  const slides = movies.slice(0, 3).map((movie, i) => {
    const slide = el("article", undefined, "slide");
    slide.dataset.genre = movie.genre;
    slide.hidden = i !== 0;
    const copy = el("div", undefined, "slide-copy");
    const more = link("Details", `#/movie/${movie.id}`, "btn ghost light");
    const actions = el("div", undefined, "row");
    actions.append(bookLink(movie), more);
    copy.append(el("p", "In cinemas now", "eyebrow"), el("h2", movie.title), el("p", details(movie), "meta"),
      el("p", movie.tagline, "tagline"), actions);
    slide.append(monogram(movie), copy);
    addPosterImage(slide, movie.id);
    return slide;
  });
  const dots = slides.map((_, i) => {
    const dot = el("button", undefined, i === 0 ? "dot on" : "dot");
    dot.type = "button";
    dot.setAttribute("aria-label", `Show ${movies[i].title}`);
    dot.addEventListener("click", () => show(i));
    return dot;
  });
  $("slides").replaceChildren(...slides);
  $("dots").replaceChildren(...dots);

  let current = 0;
  function show(i) {
    current = i;
    slides.forEach((s, j) => { s.hidden = j !== i; });
    dots.forEach((d, j) => d.classList.toggle("on", j === i));
  }
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (!calm) setInterval(() => { if (!$("slides").matches(":hover")) show((current + 1) % slides.length); }, 6000);
}

// ---------- Now showing: genre chips + search ----------

function buildFilters() {
  const genres = ["All", ...new Set(movies.map((m) => m.genre))];
  $("filters").replaceChildren(...genres.map((g) => {
    const chip = el("button", g, g === genre ? "filter on" : "filter");
    chip.type = "button";
    chip.addEventListener("click", () => {
      genre = g;
      [...$("filters").children].forEach((c) => c.classList.toggle("on", c === chip));
      applyFilters();
    });
    return chip;
  }));
}

function applyFilters() {
  const query = $("search-input").value.trim().toLowerCase();
  for (const card of $("movies").children) {
    card.hidden = (genre !== "All" && card.dataset.genre !== genre) || !card.dataset.title.includes(query);
  }
}

$("search-input").addEventListener("input", () => {
  if (location.hash.startsWith("#/")) location.hash = "#now-showing"; // search from a booking page
  else if ($("search-input").value) $("now-showing").scrollIntoView({ behavior: "smooth" });
  applyFilters();
});
$("search").addEventListener("submit", (event) => { // Enter on a single match books it
  event.preventDefault();
  const matches = [...$("movies").children].filter((card) => !card.hidden);
  if (matches.length === 1) location.hash = matches[0].querySelector(".poster-link").hash;
});

async function loadMovies() {
  try {
    movies = await (await fetch("/api/movies")).json();
    $("movies").replaceChildren(...movies.map(movieCard));
    buildBanner();
    buildFilters();
  } catch {
    $("movies").textContent = "Couldn't load movies. Is the server running?";
  }
}

// ---------- Chat open / minimise (desktop: open on load; phones: closed on load) ----------

export function openChat() {
  document.body.classList.remove("chat-min");
  document.body.classList.add("chat-open");
}
$("chat-launcher").addEventListener("click", openChat);
$("chat-close").addEventListener("click", () => {
  document.body.classList.remove("chat-open");
  document.body.classList.add("chat-min");
});
$("chat-clear").addEventListener("click", clearChat);

// Suggestion chips (data-ask) ask the assistant; My bookings buttons in the chat open the list there.
// (The header's My bookings is a link to the full page, #/bookings.)
document.addEventListener("click", (event) => {
  if (event.target.closest("[data-my-bookings]")) return openChat();
  const button = event.target.closest("[data-ask]");
  if (!button) return;
  openChat();
  ask(button.dataset.ask);
});

// ---------- Theme: follows the system until the visitor picks one ----------

$("theme-toggle").addEventListener("click", () => {
  const root = document.documentElement;
  const current = root.dataset.theme ?? (matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");
  root.dataset.theme = current === "dark" ? "light" : "dark";
  try { localStorage.setItem("cinebook-theme", root.dataset.theme); } catch { /* private mode: not remembered */ }
});

loadMovies();
