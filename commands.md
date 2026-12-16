# Commands

Every command runs from the project folder (`cinebook-bot/`) unless it says otherwise.

## 1 · Set up (once)

```bash
python3 -m venv .venv
source .venv/bin/activate          # Windows: .venv\Scripts\activate
pip install -r requirements.txt
cp .env.example .env               # then paste your GOOGLE_API_KEY into .env
```

Get a free Gemini API key at https://aistudio.google.com/apikey. Without a key, the booking pages still work,
but the assistant answers with an error.

## 2 · Run CineBook (booking pages + assistant)

```bash
source .venv/bin/activate
uvicorn app.server:app --reload    # open http://127.0.0.1:8000
```

Stop it with `Ctrl+C`. Port busy? Add `--port 8001`.

The first start creates `cinebook.db` (SQLite) and copies `app/movies.json` into it.

## 2b · The database

```bash
python -m app.db sync              # after editing app/movies.json: new movies show up without a restart
python -m app.db reset             # a fresh cinema: every customer's seats and bookings removed
sqlite3 cinebook.db "SELECT * FROM bookings"   # look inside (optional: needs the sqlite3 tool)
```

## 3 · Check it by hand

**Booking pages** (no model requests):

1. The home page lists 19 movies; the genre chips and the search filter them.
2. Book a show: poster → **Book tickets** → a date and a time → 2 seats → **Pay**.
3. At checkout, add a snack and try `SNACKS20`: the total drops by 20% of the snacks. `FREE` shows an error.
4. **Confirm and pay** shows the ticket; **My bookings** lists it.
5. Open the same show again: the seats you booked now show as sold.
6. Restart the server (save any `.py` file, or `Ctrl+C` and start again): those seats are still sold.
7. **My bookings → Cancel**: open the show again and the seats are free.

**Assistant** (one full booking uses about 7 Gemini requests). Run `python -m app.db reset` first, so D5 is free again:

1. Ask *"2 tickets for Ramayana tonight after 7 pm"*: showtime cards appear. Tap **Pick**.
2. D4 and D5 are ticked. Tap **Hold seats**: D5 "just sold" greys out and D3 + D4 get ticked. Hold again.
3. Tick a snack, type `SNACKS20`, open **View price breakdown**, then **Continue to pay** → **Pay now**.
4. The e-ticket appears; **Under the hood · AG-UI events** lists every event.
5. Type *"my bookings"*: the list opens in the chat (no model request).

Switch the theme (☾/☀) and narrow the window to phone width: everything still fits.

## 4 · Notebooks and the weather app

```bash
cd notebooks
jupyter lab                                  # open 01_agui_basics, 02_a2ui_basics, 03_weather_app
uvicorn weather_app.server:app --port 8001   # the weather app: http://127.0.0.1:8001
```

Re-run a notebook offline (no model requests), from `notebooks/`:

```bash
GOOGLE_API_KEY="" jupyter nbconvert --to notebook --execute --inplace 01_agui_basics.ipynb
```

## 5 · Open the presentation

Live version: https://anjanimalhotra.github.io/cinebook-bot/presentation/. To run it locally:

```bash
cd presentation
python3 -m http.server 8090        # open http://127.0.0.1:8090
```

Keys: `→` / `←` next and previous, `O` all slides, `T` light/dark, `F` full screen.

## 6 · Switch branches

```bash
git switch legacy                  # the booking site, no AI
git switch agui-assistant          # the site + the AI booking assistant + notebooks + assignment
git switch main                    # the same as agui-assistant
```

## 7 · Deploy to Cloud Run (optional)

Follow [docs/deploy.md](docs/deploy.md): it stores the API key in Secret Manager, then runs `gcloud run deploy`.
Cloud Run builds the `Dockerfile` for you: you don't need Docker installed.
