// The home page: a featured-movies banner, "Now showing" with genre filters
// and search, and the light/dark theme switch. Book buttons open the booking
// pages (pages.js).

import { $, el, link } from "./dom.js";

let movies = [];
let genre = "All";

const details = (movie) => [`★ ${movie.rating}`, movie.certificate, movie.runtime, movie.genre].filter(Boolean).join(" · ");

/** Poster art is pure CSS (styles.css), one look per movie id. A real image in
 *  web/posters/<id>.jpg is used instead when you add one (see web/posters/README.md). */
export function poster(movie) {
  const art = el("div", undefined, `poster poster-${movie.id}`);
  art.dataset.genre = movie.genre; // a genre colour until a real poster is added
  art.append(el("div", undefined, "art"), el("strong", movie.title), el("em", movie.tagline));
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
    const slide = el("article", undefined, `slide poster-${movie.id}`);
    slide.dataset.genre = movie.genre;
    slide.hidden = i !== 0;
    const copy = el("div", undefined, "slide-copy");
    const more = link("Details", `#/movie/${movie.id}`, "btn ghost light");
    const actions = el("div", undefined, "row");
    actions.append(bookLink(movie), more);
    copy.append(el("p", "In cinemas now", "eyebrow"), el("h2", movie.title), el("p", details(movie), "meta"),
      el("p", movie.tagline, "tagline"), actions);
    slide.append(el("div", undefined, "art"), copy);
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

// ---------- Theme: follows the system until the visitor picks one ----------

$("theme-toggle").addEventListener("click", () => {
  const root = document.documentElement;
  const current = root.dataset.theme ?? (matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");
  root.dataset.theme = current === "dark" ? "light" : "dark";
  try { localStorage.setItem("cinebook-theme", root.dataset.theme); } catch { /* private mode: not remembered */ }
});

loadMovies();
