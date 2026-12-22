# Commands

Every command runs from the project folder (`cinebook-bot/`) unless it says otherwise.

## 0 · A brand-new Google Cloud project, from zero

Skip this if you already have a project with billing. Otherwise, install the `gcloud` CLI
(https://cloud.google.com/sdk/docs/install), then:

```bash
gcloud auth login                                      # opens the browser: sign in with your Google account

# 1. Create the project. The id must be unique across Google Cloud: 6–30 lowercase letters, digits, hyphens.
gcloud projects create cinebook-course-12345 --name="CineBook course"
gcloud config set project cinebook-course-12345        # make it the default for every command below

# 2. Link a billing account (Vertex AI needs a full, paid one: see the note in section 1)
gcloud billing accounts list                           # copy the ACCOUNT_ID, e.g. 0X0X0X-0X0X0X-0X0X0X
gcloud billing projects link cinebook-course-12345 --billing-account=0X0X0X-0X0X0X-0X0X0X

# 3. Turn on Vertex AI (Gemini)
gcloud services enable aiplatform.googleapis.com

# 4. Let the code on your computer call Gemini as you ("Application Default Credentials")
gcloud auth application-default login                  # opens the browser again: allow it
gcloud auth application-default set-quota-project cinebook-course-12345
```

Check where you are at any time:

```bash
gcloud auth list                                       # which Google account is active (marked *)
gcloud config list                                     # the default project and region
gcloud services list --enabled                         # which APIs are on
gcloud billing projects describe cinebook-course-12345 # billingEnabled: true?
```

## 1 · Set up (once)

```bash
python3 -m venv .venv
source .venv/bin/activate          # Windows: .venv\Scripts\activate
pip install -r requirements.txt
```

Using [uv](https://docs.astral.sh/uv/)? It is faster and fetches Python 3.12 for you:

```bash
uv venv .venv --python 3.12
uv pip install -r requirements.txt
```

**Windows:** activate with `.venv\Scripts\activate` (PowerShell or Command Prompt) and type `python` where this
file says `python3`. Everything else is the same.

The booking site needs no AI. **The notebooks** call Gemini; set it up like this (section 0 starts a project from zero):

```bash
cp .env.example .env               # then set your project id in it (below)
```

**Gemini on Vertex AI.** You need a Google Cloud project with a **full (paid) billing account**. A free-trial account
gets `403 ... eligible paid billing account`: in the Cloud Console, **Billing → Activate full account** (any trial
credit is still used first). For a brand-new project, section 0 already did the `gcloud` steps. For a project you
already have:

```bash
gcloud auth login
gcloud config set project YOUR_PROJECT_ID
gcloud services enable aiplatform.googleapis.com
gcloud auth application-default login
gcloud auth application-default set-quota-project YOUR_PROJECT_ID
```

Then in `.env`:

```bash
GOOGLE_GENAI_USE_ENTERPRISE=TRUE
GOOGLE_CLOUD_PROJECT=YOUR_PROJECT_ID
GOOGLE_CLOUD_LOCATION=global
```

Check that it works (one small model request):

```bash
python -c "from dotenv import load_dotenv; load_dotenv('.env'); from google import genai; c = genai.Client(); print(c.models.generate_content(model='gemini-3.5-flash-lite', contents='Say hi').text)"
```

Your sign-in stays on your machine (`~/.config/gcloud/`), not in the project folder, and `.env` holds no secret.

## 2 · Run the booking site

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

With the site running:

1. The home page lists 19 movies; the genre chips and the search filter them.
2. Book a show: poster → **Book tickets** → a date and a time → 2 seats → **Pay**.
3. At checkout, add a snack and try `SNACKS20`: the total drops by 20% of the snacks. `FREE` shows an error.
4. **Confirm and pay** shows the ticket; **Download ticket** saves a PNG; **My bookings** lists it.
5. Open the same show again: the seats you booked now show as sold.
6. Restart the server (save any `.py` file, or `Ctrl+C` and start again): those seats are still sold.
7. **My bookings → Cancel**: open the show again and the seats are free.
8. Switch the theme (☾/☀) and narrow the window to phone width: everything still fits.

## 4 · The notebooks and the weather app

```bash
cd notebooks
jupyter lab                                  # 01_agui_basics → 02_a2ui_basics → 03_weather_app, in that order
uvicorn weather_app.server:app --port 8001   # after notebook 03: the same weather app as files, http://127.0.0.1:8001
```

The agents run on Gemini through Vertex AI (real LLM calls). Notebooks 01 and 03 make about 4 model requests each;
02 makes none.

Re-run a notebook from the command line and save its outputs, from `notebooks/`:

```bash
jupyter nbconvert --to notebook --execute --inplace 01_agui_basics.ipynb
```

## 5 · Switch branches

```bash
git switch notebooks               # the AG-UI and A2UI notebooks + the weather app
git switch legacy                  # + CineBook, the booking site with no AI
git switch agui-assistant          # + CineBook's AI booking assistant
git switch main                    # + the presentation and the assignment: everything
```

## 6 · Deploy to Cloud Run (optional)

```bash
gcloud run deploy cinebook --source . --region asia-south1 --allow-unauthenticated --max-instances 1
```

Cloud Run builds the `Dockerfile` for you: you don't need Docker installed.
