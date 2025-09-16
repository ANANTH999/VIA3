# Generation Service

The Generation Service creates draft slide outlines and content based on analysis results and user prompts.  In the full application it orchestrates calls to large language models and templates to produce rich, structured outputs.  This initial version simply returns placeholder slide objects to illustrate the contract.

## Endpoints

- `POST /generate` – Create a generation task.  Body: `{ projectId: string, prompt: string }`.  Returns a task object with ID and status.
- `GET /generate/:taskId` – Fetch a generation task and its output when completed.
- `GET /generate` – List all generation tasks.
- `GET /health` – Liveness check.

## Development

Launch the service on port `4006`:

```bash
cd services/generation-service
npm install
npm start
```
