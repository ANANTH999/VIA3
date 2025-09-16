# Ingestion Service

The Ingestion Service accepts user uploaded files and web links, extracts their content and emits events to downstream services.  In this initial version the service simply records ingestion tasks in memory and immediately marks them as completed; no actual extraction is performed.  Future versions will integrate with language model workers and vector databases to persist embeddings and parsed text.

## Endpoints

- `POST /ingest` – Initiate ingestion.  Body: `{ projectId: string, sourceType: 'file' | 'url', sourceUrl?: string }`.  Responds with a task object containing an ID and status.
- `GET /ingest/:taskId` – Retrieve a single ingestion task.
- `GET /ingest` – List all ingestion tasks.
- `GET /health` – Liveness check.

## Development

Start the service on port `4003` with:

```bash
cd services/ingestion-service
npm install
npm start
```
