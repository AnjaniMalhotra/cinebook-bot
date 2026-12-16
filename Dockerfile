# CineBook for Cloud Run: one container serves the website and its JSON API.
FROM python:3.12-slim

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    PORT=8080

WORKDIR /srv

# Install dependencies first so this layer is cached between code changes.
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

COPY app ./app
COPY web ./web

# Don't run as root.
RUN useradd --create-home cinebook
USER cinebook

# Cloud Run sets PORT.
CMD exec uvicorn app.server:app --host 0.0.0.0 --port ${PORT}
