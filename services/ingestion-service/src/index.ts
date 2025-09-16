import express, { Request, Response } from 'express';
import { v4 as uuidv4 } from 'uuid';
import { query } from '../../shared/db';
import fs from 'fs';
import path from 'path';
import { recordEvent } from '../../shared/events';

/**
 * Ingestion service handles file and URL ingestion.  It accepts uploads via
 * multipart/form‑data as well as external URLs.  For each ingestion task
 * it attempts to extract text from the source and store it in the
 * `knowledge_items` table for later analysis.
 */

// Directory for potential uploads (unused in current implementation)
const uploadDir = process.env.UPLOAD_DIR || path.join(__dirname, '..', '..', '..', 'uploads');
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

const app = express();
app.use(express.json());

// Health endpoint
app.get('/health', (_req: Request, res: Response) => {
  res.json({ status: 'ok' });
});

// List all ingestion tasks
app.get('/ingest', async (_req: Request, res: Response) => {
  try {
    const rows = await query('SELECT * FROM ingestion_tasks ORDER BY created_at ASC');
    res.json(rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'internal error' });
  }
});

/**
 * Process an ingestion task by saving the provided text into
 * `knowledge_items`.  This simplified implementation does not support file
 * uploads or remote URLs due to package constraints.  The request
 * body must include a `title` and `text` field.
 */
async function processTask(taskId: string, projectId: string, title: string, text: string) {
  try {
    await query('UPDATE ingestion_tasks SET status = $2, updated_at = NOW() WHERE id = $1', [taskId, 'processing']);
    // Insert knowledge item
    await query('INSERT INTO knowledge_items (id, project_id, title, text) VALUES ($1, $2, $3, $4)', [uuidv4(), projectId, title, text]);
    await query('UPDATE ingestion_tasks SET status = $2, updated_at = NOW() WHERE id = $1', [taskId, 'completed']);
    await recordEvent('ingestion.completed', { taskId, projectId, title });
  } catch (err: any) {
    console.error('Error processing ingestion task', taskId, err);
    await query('UPDATE ingestion_tasks SET status = $2, error = $3, updated_at = NOW() WHERE id = $1', [taskId, 'failed', err.message]);
    await recordEvent('ingestion.failed', { taskId, projectId, error: err.message });
  }
}

// Create a new ingestion task
app.post('/ingest', async (req: Request, res: Response) => {
  const { projectId, title, text } = req.body;
  if (!projectId || !title || !text) {
    return res.status(400).json({ error: 'projectId, title and text are required' });
  }
  try {
    const id = uuidv4();
    await query('INSERT INTO ingestion_tasks (id, project_id, source_type, source_url, status) VALUES ($1, $2, $3, $4, $5)', [id, projectId, 'text', null, 'pending']);
    processTask(id, projectId, title, text);
    res.status(202).json({ id, projectId, status: 'pending' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'internal error' });
  }
});

// Get a specific ingestion task
app.get('/ingest/:taskId', async (req: Request, res: Response) => {
  const taskId = req.params.taskId;
  try {
    const rows = await query('SELECT * FROM ingestion_tasks WHERE id = $1', [taskId]);
    if (rows.length === 0) {
      return res.status(404).json({ error: 'task not found' });
    }
    res.json(rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'internal error' });
  }
});

const port = parseInt(process.env.PORT || '4003', 10);
app.listen(port, () => {
  console.log(`Ingestion service listening on port ${port}`);
});
