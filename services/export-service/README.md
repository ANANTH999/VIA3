# Export Service

The Export Service converts projects into distributable file formats such as PPTX, PDF and DOCX.  It coordinates with the Project Service and Visual Service to assemble slides and passes the final layouts through a QA gate before rendering.  In this skeleton implementation the service stores export tasks in memory and returns a placeholder file URL when completed.

## Endpoints

- `POST /export` – Create an export task.  Body: `{ projectId: string, format: 'pptx' | 'pdf' | 'docx' }`.  Returns a task object.
- `GET /export/:taskId` – Retrieve an export task with its status and download link when completed.
- `GET /export` – List all export tasks.
- `GET /health` – Liveness check.

## Development

Start the service on port `4009`:

```bash
cd services/export-service
npm install
npm start
```
