# Commands

Every command runs from the project folder (`cinebook-bot/`) unless it says otherwise.

## 1 · Set up (once)

```bash
python3 -m venv .venv
source .venv/bin/activate          # Windows: .venv\Scripts\activate
pip install -r requirements.txt
```

## 2 · Run the booking site

```bash
source .venv/bin/activate
uvicorn app.server:app --reload    # open http://127.0.0.1:8000
```

Stop it with `Ctrl+C`. Port busy? Add `--port 8001`.

## 3 · Check it by hand

With the site running:

1. The home page lists 19 movies; the genre chips and the search filter them.
2. Book a show: poster → **Book tickets** → a date and a time → 2 seats → **Pay**.
3. At checkout, add a snack and try `SNACKS20`: the total drops by 20% of the snacks. `FREE` shows an error.
4. **Confirm and pay** shows the ticket; **Download ticket** saves a PNG; **My bookings** lists it.
5. Open the same show again: the seats you booked now show as sold.
6. Switch the theme (☾/☀) and narrow the window to phone width: everything still fits.

## 4 · Open the presentation

```bash
cd presentation
python3 -m http.server 8090        # open http://127.0.0.1:8090
```

Keys: `→` / `←` next and previous, `O` all slides, `T` light/dark, `F` full screen.

## 5 · Switch branches

```bash
git switch legacy                  # the booking site, no AI
git switch agui-assistant          # the site + the AI booking assistant + notebooks + assignment
git switch main                    # the same as agui-assistant
```

After switching, run `pip install -r requirements.txt` again: the assistant branch needs more packages.

## 6 · Deploy to Cloud Run (optional)

```bash
gcloud run deploy cinebook --source . --region asia-south1 --allow-unauthenticated --max-instances 1
```

Cloud Run builds the `Dockerfile` for you: you don't need Docker installed.
