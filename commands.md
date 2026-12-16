# Commands

Every command runs from the project folder (`cinebook-bot/`) unless it says otherwise.

## 1 · Set up (once)

```bash
python3 -m venv .venv
source .venv/bin/activate          # Windows: .venv\Scripts\activate
pip install -r requirements-dev.txt
```

## 2 · Run the booking site

```bash
source .venv/bin/activate
uvicorn app.server:app --reload    # open http://127.0.0.1:8000
```

Stop it with `Ctrl+C`. Port busy? Add `--port 8001`.

## 3 · Run the tests

```bash
pytest -q                          # 11 tests
pytest -q tests/test_extras.py     # one file
```

## 4 · Open the presentation

```bash
cd presentation
python3 -m http.server 8090        # open http://127.0.0.1:8090
```

Keys: `→` / `←` next and previous, `O` all slides, `T` light/dark, `F` full screen.

## 5 · Switch branches

```bash
git switch main                    # the booking site, no AI
git switch agui-assistant          # the site + the AI booking assistant + notebooks
```

After switching, run `pip install -r requirements-dev.txt` again: the assistant branch needs more packages.

## 6 · Run with Docker (optional)

```bash
docker build -t cinebook .
docker run --rm -p 8080:8080 cinebook   # open http://127.0.0.1:8080
```

## 7 · Deploy to Cloud Run (optional)

```bash
gcloud run deploy cinebook --source . --region asia-south1 --allow-unauthenticated --max-instances 1
```
