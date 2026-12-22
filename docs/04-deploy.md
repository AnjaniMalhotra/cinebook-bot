# Deploy CineBook to Google Cloud Run

One container serves the website, the movies API and the AG-UI endpoint. Gemini runs on **Vertex AI** in
the same project: Cloud Run's service account calls it, so there is no key to store.

```mermaid
flowchart LR
    subgraph Build["Once, when you deploy"]
        src["Your project folder<br/>gcloud run deploy --source ."] --> cb["Cloud Build<br/>builds the Dockerfile"]
        cb --> ar[("Artifact Registry<br/>stores the image")]
    end
    subgraph Project["Your Google Cloud project"]
        ar --> run
        subgraph run["Cloud Run service: cinebook (one container)"]
            site["website<br/>web/"]
            api["/api/...<br/>booking pages"]
            agui["/agent<br/>AG-UI"]
            sqlite[("SQLite in /tmp<br/>reset on restart")]
        end
        agui -->|"as the service account<br/>(roles/aiplatform.user)"| vertex(["Gemini on Vertex AI"])
    end
    users(["Visitors"]) -->|"https://cinebook-....run.app"| site
```

## Before you start

- A Google Cloud project with a **full (paid) billing account**: Gemini on Vertex AI needs one, and Cloud Run
  needs billing on (Cloud Run itself has a free tier). No project yet? [commands.md](../commands.md), section 0,
  creates one, links billing and turns on every API this page needs
- The `gcloud` CLI: https://cloud.google.com/sdk/docs/install

## 1 · Sign in and pick a project

```bash
gcloud auth login
gcloud config set project YOUR_PROJECT_ID
gcloud services enable run.googleapis.com cloudbuild.googleapis.com artifactregistry.googleapis.com aiplatform.googleapis.com
```

## 2 · Let Cloud Run call Gemini

Cloud Run runs as the project's default compute service account. Give it the **Vertex AI User** role:

```bash
PROJECT_ID=$(gcloud config get-value project)
PROJECT_NUMBER=$(gcloud projects describe $PROJECT_ID --format='value(projectNumber)')
gcloud projects add-iam-policy-binding $PROJECT_ID \
  --member="serviceAccount:${PROJECT_NUMBER}-compute@developer.gserviceaccount.com" \
  --role="roles/aiplatform.user"
```

## 3 · Deploy from the project folder

```bash
gcloud run deploy cinebook \
  --source . \
  --region asia-south1 \
  --allow-unauthenticated \
  --set-env-vars GOOGLE_GENAI_USE_ENTERPRISE=TRUE,GOOGLE_CLOUD_PROJECT=$PROJECT_ID,GOOGLE_CLOUD_LOCATION=global,GEMINI_MODEL=gemini-3.5-flash-lite \
  --max-instances 1 \
  --timeout 300
```

Cloud Build builds the `Dockerfile`, and Cloud Run prints the site's URL when it's done.

| Flag | Why |
|---|---|
| `--set-env-vars` | tells ADK to use Gemini on Vertex AI in this project; the service account signs the requests |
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
  A real deployment needs a managed database such as Cloud SQL or Firestore (see `docs/01-architecture.md`).
- **Cost:** with `--max-instances 1` and the default scale-to-zero, an idle demo costs nothing.
- **Using a Gemini API key instead:** store it in Secret Manager (`gcloud secrets create gemini-api-key --data-file=-`),
  give the service account `roles/secretmanager.secretAccessor` on it, and deploy with
  `--set-secrets GOOGLE_API_KEY=gemini-api-key:latest --set-env-vars GOOGLE_GENAI_USE_ENTERPRISE=FALSE`.
- **Remove it:** `gcloud run services delete cinebook --region asia-south1`. To remove the built images too, or
  delete the whole project when the course is over, see [commands.md](../commands.md), section 9.
