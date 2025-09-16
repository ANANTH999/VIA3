# Analysis Service

The Analysis Service is responsible for deriving insights from ingested documents.  It will summarise content, extract topics, generate citations and prepare data for the Generation Service.  In this initial version the service simply records analysis tasks and returns a dummy summary after a short delay.  Future versions should integrate with a vector database and LLM worker to produce high‑quality analyses.

## Endpoints

- `POST /analysis` – Initiate analysis.  Body: `{ projectId: string, taskType?: 'summary' }`.  Responds with a task object containing an ID and status.
- `GET /analysis/:taskId` – Retrieve the status or result of an analysis task.
- `GET /analysis` – List all analysis tasks.
- `GET /health` – Liveness check.

## Development

Start the service on port `4004`:

```bash
cd services/analysis-service
npm install
npm start
```
