# Knowledge Service

The Knowledge Service indexes ingested content and exposes search capabilities across a project's knowledge base.  Future versions will integrate with a vector database for semantic search, but the initial version implements a simple full‑text match over in‑memory documents.

## Endpoints

- `POST /knowledge` – Create a knowledge item.  Body: `{ projectId: string, title: string, text: string }`.  Returns the created item.
- `GET /knowledge/search` – Search for knowledge items.  Query parameters: `projectId` and `q` (the query string).  Returns an array of matching items.
- `GET /health` – Liveness check.

## Development

Start the service on port `4005`:

```bash
cd services/knowledge-service
npm install
npm start
```
