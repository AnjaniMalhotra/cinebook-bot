# Commands

Every command runs from the project folder (`cinebook-bot/`) unless it says otherwise.

| § | For |
|---|---|
| [0](#0--a-brand-new-google-cloud-project-from-zero) | a brand-new Google Cloud project: create it, link billing, turn on the APIs |
| [1](#1--set-up-once) | Python, the packages and Gemini (Vertex AI or an API key) |
| [2](#2--run-cinebook-booking-pages--assistant) – [3](#3--check-it-by-hand) | run it, then check it by hand |
| [4](#4--notebooks-and-the-weather-app) – [8](#8--share-the-project-as-a-zip) | notebooks, slides, branches, Cloud Run, a zip copy |
| [9](#9--clean-up-and-delete-the-project) | clean up: stop billing, delete the service or the whole project |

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

# 3. Turn on the APIs
gcloud services enable aiplatform.googleapis.com       # Vertex AI: Gemini for the assistant (needed to run locally)
gcloud services enable run.googleapis.com cloudbuild.googleapis.com artifactregistry.googleapis.com
                                                       # Cloud Run, Cloud Build, Artifact Registry: only to deploy (section 7)

# 4. Let the app on your computer call Gemini as you ("Application Default Credentials")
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

Then put the project id in `.env` (section 1, option A). Working on several projects? `gcloud config set project
OTHER_ID` switches the default, and `gcloud config set account you@example.com` switches the signed-in account.

## 1 · Set up (once)

```bash
python3 -m venv .venv
source .venv/bin/activate          # Windows: .venv\Scripts\activate
pip install -r requirements.txt
cp .env.example .env               # then set up Gemini (below)
```

Using [uv](https://docs.astral.sh/uv/)? It is faster and fetches Python 3.12 for you:

```bash
uv venv .venv --python 3.12
uv pip install -r requirements.txt
```

**Windows:** activate with `.venv\Scripts\activate` (PowerShell or Command Prompt) and type `python` where this
file says `python3`. Everything else is the same.

The assistant needs Gemini. **Option A (Vertex AI) is what this project uses**; option B is a fallback for anyone
without a Cloud project. Without either, the booking pages still work,
but the assistant answers with an error.

### Option A · Gemini on Vertex AI (your Google Cloud project, no key)

You need a Google Cloud project with a **full (paid) billing account** and the `gcloud` CLI
(https://cloud.google.com/sdk/docs/install). A free-trial account gets `403 ... eligible paid billing account`:
in the Cloud Console, **Billing → Activate full account** (any trial credit is still used first).

For a brand-new project, section 0 already did these. For a project you already have:

```bash
gcloud auth login                                  # sign in with the Google account that owns the project
gcloud config set project YOUR_PROJECT_ID
gcloud services enable aiplatform.googleapis.com   # the Vertex AI API (once per project)
gcloud auth application-default login              # lets the app use your sign-in ("ADC") locally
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

Your sign-in stays on your machine (`~/.config/gcloud/`), not in the project folder, and `.env` holds no secret. Vertex AI is billed to
the project (flash-lite costs very little for a class's worth of testing).

### Option B · A Gemini API key

Get a free key at https://aistudio.google.com/apikey, then in `.env` set `GOOGLE_GENAI_USE_ENTERPRISE=FALSE` and
`GOOGLE_API_KEY=your-key`. The free tier allows about 20 requests per model per day.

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

**Assistant** (one full booking uses about 9 Gemini requests, one per tool call or reply). Run `python -m app.db reset` first, so D5 is free again:

1. Ask *"2 tickets for Ramayana tonight after 7 pm"*: showtime cards appear. Tap **Pick**.
2. D4 and D5 are ticked. Tap **Hold seats**: D5 "just sold" greys out and D3 + D4 get ticked. Hold again.
3. Tick a snack, type `SNACKS20`, open **View price breakdown**, then **Continue to pay** → **Pay now**.
4. The e-ticket appears; **Under the hood · AG-UI events** lists every event.
5. Type *"my bookings"*: the list opens in the chat (no model request).

Switch the theme (☾/☀) and narrow the window to phone width: everything still fits.

## 4 · Notebooks and the weather app

```bash
cd notebooks
jupyter lab                                  # 01_agui_basics → 02_a2ui_basics → 03_weather_app, in that order
uvicorn weather_app.server:app --port 8001   # after notebook 03: the same weather app as files, http://127.0.0.1:8001
```

The notebooks' agents run on Gemini through Vertex AI (real LLM calls), so set up `.env` and
`gcloud auth application-default login` first (section 0). Notebooks 01 and 03 make about 4 model requests each.

Re-run a notebook from the command line and save its outputs, from `notebooks/`:

```bash
jupyter nbconvert --to notebook --execute --inplace 01_agui_basics.ipynb
```

## 5 · Open the presentation

Live version: https://anjanimalhotra.github.io/cinebook-bot/presentation/. To run it locally:

```bash
cd presentation
python3 -m http.server 8090        # open http://127.0.0.1:8090
```

Keys: `→` / `←` next and previous, `O` all slides, `T` light/dark, `F` full screen.

## 6 · Switch branches

(Only in a `git clone`; a zip copy has just the finished project, the same as `main`.) Each branch is built on the one before:

```bash
git switch notebooks               # the AG-UI and A2UI notebooks + the weather app
git switch legacy                  # + CineBook, the booking site with no AI
git switch agui-assistant          # + CineBook's AI booking assistant
git switch main                    # + the presentation and the assignment: everything
```

## 7 · Deploy to Cloud Run (optional)

Follow [docs/04-deploy.md](docs/04-deploy.md): it lets Cloud Run use Gemini on Vertex AI (no key to store), then runs `gcloud run deploy`.
Cloud Run builds the `Dockerfile` for you: you don't need Docker installed.

## 8 · Share the project as a zip

```bash
git archive --format=zip --prefix=cinebook-bot/ -o cinebook-bot.zip main
```

`git archive` packs only the files in git, so `.venv/`, `.env`, `cinebook.db` and other local files stay out.
`*.zip` is git-ignored, so the zip is never pushed. Teammates unzip it and follow section 1.

## 9 · Clean up and delete the project

**Stop paying for the online copy, keep the project** (if you deployed in section 7):

```bash
gcloud run services delete cinebook --region asia-south1                        # the Cloud Run service
gcloud artifacts repositories delete cloud-run-source-deploy --location asia-south1   # the images it built
```

**Delete the whole project** when the course is over. This stops all billing for it and removes everything inside
(the service, the images, the enabled APIs):

```bash
gcloud projects delete cinebook-course-12345     # asks you to confirm
gcloud projects undelete cinebook-course-12345   # changed your mind? Works for 30 days
```

**Tidy your computer:**

```bash
gcloud auth application-default revoke           # remove the app's sign-in (ADC)
gcloud config unset project                      # forget the default project
python -m app.db reset                           # empty cinebook.db (or just delete the file)
```

Delete the `.venv/` folder to remove the installed packages; `.env` holds only settings, no secret, when you use Vertex AI.
