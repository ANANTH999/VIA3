# QA Service

The QA Service performs automated quality checks on generated content to ensure it meets brand guidelines, accessibility rules and citation requirements.  In the full application it will inspect slides and blocks to verify colour contrast, font sizes, citation presence and more.  This initial version simply records QA tasks and returns a placeholder report.

## Endpoints

- `POST /qa` – Create a QA task.  Body: `{ projectId: string }`.  Returns a task object.
- `GET /qa/:taskId` – Retrieve a QA task and its report when completed.
- `GET /qa` – List all QA tasks.
- `GET /health` – Liveness check.

## Development

Launch the service on port `4008`:

```bash
cd services/qa-service
npm install
npm start
```
