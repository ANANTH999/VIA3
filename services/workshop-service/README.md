# Workshop Service

The Workshop Service orchestrates collaborative workshop sessions for creating and refining presentations.  Participants can join a workshop, make edits, branch presentations and remix ideas.  In this skeleton implementation the service simply stores workshop metadata; no real‑time collaboration is provided.

## Endpoints

- `POST /workshops` – Create a new workshop.  Body: `{ projectId: string, name: string }`.
- `GET /workshops` – List all workshops.
- `GET /workshops/:workshopId` – Retrieve a workshop by its ID.
- `GET /health` – Liveness check.

## Development

Launch the service on port `4010`:

```bash
cd services/workshop-service
npm install
npm start
```
