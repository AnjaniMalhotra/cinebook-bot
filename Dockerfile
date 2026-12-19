# CineBook for Cloud Run: one container serves the website, its JSON API and the AG-UI endpoint.
# The SQLite database lives in /tmp (writable on Cloud Run); it starts fresh with each new instance.
FROM python:3.12-slim

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    PORT=8080 \
    CINEBOOK_DB=/tmp/cinebook.db

WORKDIR /srv

# Install dependencies first so this layer is cached between code changes.
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

COPY app ./app
COPY web ./web

# Don't run as root.
RUN useradd --create-home cinebook
USER cinebook

# Cloud Run sets PORT; Gemini runs on Vertex AI as the service account (see docs/04-deploy.md).
CMD exec uvicorn app.server:app --host 0.0.0.0 --port ${PORT}
