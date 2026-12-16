# Deploy CineBook to Google Cloud Run

One container serves the website, the movies API and the AG-UI endpoint. The Gemini key is kept in
**Secret Manager**, never in the image.

## Before you start

- A Google Cloud project with **billing enabled** (Cloud Run has a free tier, but billing must be on)
- The `gcloud` CLI: https://cloud.google.com/sdk/docs/install
- Your Gemini API key

## 1 · Sign in and pick a project

```bash
gcloud auth login
gcloud config set project YOUR_PROJECT_ID
gcloud services enable run.googleapis.com cloudbuild.googleapis.com artifactregistry.googleapis.com secretmanager.googleapis.com
```

## 2 · Store the Gemini key as a secret

```bash
printf '%s' 'PASTE_YOUR_KEY' | gcloud secrets create gemini-api-key --data-file=-
```

Let Cloud Run's service account read it:

```bash
PROJECT_NUMBER=$(gcloud projects describe $(gcloud config get-value project) --format='value(projectNumber)')
gcloud secrets add-iam-policy-binding gemini-api-key \
  --member="serviceAccount:${PROJECT_NUMBER}-compute@developer.gserviceaccount.com" \
  --role="roles/secretmanager.secretAccessor"
```

## 3 · Deploy from the project folder

```bash
gcloud run deploy cinebook \
  --source . \
  --region asia-south1 \
  --allow-unauthenticated \
  --set-secrets GOOGLE_API_KEY=gemini-api-key:latest \
  --set-env-vars GOOGLE_GENAI_USE_ENTERPRISE=FALSE,GEMINI_MODEL=gemini-3.5-flash-lite \
  --max-instances 1 \
  --timeout 300
```

Cloud Build builds the `Dockerfile`, and Cloud Run prints the site's URL when it's done.

| Flag | Why |
|---|---|
| `--set-secrets` | puts the key in the environment at runtime, from Secret Manager |
| `--max-instances 1` | chat sessions are in memory and the SQLite file is per instance, so all requests must reach the same instance |
| `--timeout 300` | lets a streaming AG-UI run stay open long enough |
| `--allow-unauthenticated` | makes the demo public; remove it to require Google sign-in |

## 4 · Check it

```bash
curl https://YOUR-SERVICE-URL/healthz       # {"status":"ok"}
```

Open the URL and book a ticket. Logs: `gcloud run services logs read cinebook --region asia-south1`

## Notes

- **Seats, bookings and chats reset** whenever Cloud Run starts a new instance: chats are in memory, and the
  SQLite file lives in the instance's `/tmp` (set by `CINEBOOK_DB` in the `Dockerfile`). That's fine for a demo.
  A real deployment needs a managed database such as Cloud SQL or Firestore (see `docs/architecture.md`).
- **Cost:** with `--max-instances 1` and the default scale-to-zero, an idle demo costs nothing.
- **Remove it:** `gcloud run services delete cinebook --region asia-south1`
