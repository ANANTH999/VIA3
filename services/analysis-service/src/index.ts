import express, { Request, Response } from 'express';
import { v4 as uuidv4 } from 'uuid';
import { query } from '../../shared/db';
// We implement basic NLP heuristics locally rather than relying on external libraries.
import { recordEvent } from '../../shared/events';

/**
 * Analysis service performs summarisation and topic extraction on ingested
 * knowledge items for a project.  Tasks are persisted in the
 * `analysis_tasks` table and executed asynchronously.  A simple
 * fallback summariser is used if external LLM calls fail or no API key
 * is configured.
 */

const app = express();
app.use(express.json());

// Health
app.get('/health', (_req: Request, res: Response) => {
  res.json({ status: 'ok' });
});

// List analysis tasks
app.get('/analysis', async (_req: Request, res: Response) => {
  try {
    const rows = await query('SELECT * FROM analysis_tasks ORDER BY created_at ASC');
    res.json(rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'internal error' });
  }
});

/**
 * Fallback summariser: returns the first 3 sentences or 600 characters of the
 * text.  If `maxSentences` is provided, returns that many sentences.
 */
function fallbackSummarise(text: string, maxSentences = 3): string {
  const sentences = text.replace(/\n+/g, ' ').split(/(?<=[.!?])\s+/);
  const selected = sentences.slice(0, maxSentences).join(' ');
  return selected.length > 600 ? selected.slice(0, 600) + '…' : selected;
}

/**
 * Summarise text using a simple heuristic: select up to three sentences or
 * up to 600 characters.  This function does not call any external APIs.
 */
async function summarise(text: string): Promise<string> {
  return fallbackSummarise(text);
}

/**
 * Extract topics from text using a simple word frequency analysis.  We
 * filter out common stop words and return the top five words.
 */
function extractTopics(text: string): string[] {
  const stopWords = new Set(['the', 'and', 'to', 'of', 'in', 'a', 'for', 'on', 'with', 'is', 'that', 'this', 'it', 'as', 'at']);
  const words = text.toLowerCase().replace(/[^a-z0-9\s]/g, ' ').split(/\s+/);
  const freq: Record<string, number> = {};
  for (const w of words) {
    if (w && !stopWords.has(w)) {
      freq[w] = (freq[w] || 0) + 1;
    }
  }
  return Object.entries(freq)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5)
    .map(entry => entry[0]);
}

async function processAnalysisTask(taskId: string, projectId: string) {
  try {
    // Update status to processing
    await query('UPDATE analysis_tasks SET status = $2, updated_at = NOW() WHERE id = $1', [taskId, 'processing']);
    // Fetch knowledge items for project
    const items = await query<{ title: string; text: string }>('SELECT title, text FROM knowledge_items WHERE project_id = $1', [projectId]);
    if (items.length === 0) {
      await query('UPDATE analysis_tasks SET status = $2, error = $3, updated_at = NOW() WHERE id = $1', [taskId, 'failed', 'No knowledge items found']);
      await recordEvent('analysis.failed', { taskId, projectId, reason: 'no knowledge items' });
      return;
    }
    // Concatenate all texts
    const combined = items.map(i => i.text).join('\n\n');
    // Summarise
    const summary = await summarise(combined);
    // Extract topics
    const topics = extractTopics(combined);
    // Create dummy citations linking to knowledge items
    const citations = items.slice(0, Math.min(3, items.length)).map((item, idx) => ({
      id: idx + 1,
      title: item.title
    }));
    const result = { summary, topics, citations };
    // Update task record
    await query('UPDATE analysis_tasks SET status = $2, result = $3, updated_at = NOW() WHERE id = $1', [taskId, 'completed', result]);
    await recordEvent('analysis.completed', { taskId, projectId });
  } catch (err: any) {
    console.error('Error processing analysis task', taskId, err);
    await query('UPDATE analysis_tasks SET status = $2, error = $3, updated_at = NOW() WHERE id = $1', [taskId, 'failed', err.message]);
    await recordEvent('analysis.failed', { taskId, projectId, error: err.message });
  }
}

// Create analysis task
app.post('/analysis', async (req: Request, res: Response) => {
  const { projectId, taskType } = req.body;
  if (!projectId) {
    return res.status(400).json({ error: 'projectId is required' });
  }
  try {
    const id = uuidv4();
    await query('INSERT INTO analysis_tasks (id, project_id, status) VALUES ($1, $2, $3)', [id, projectId, 'pending']);
    // Kick off asynchronous processing
    processAnalysisTask(id, projectId);
    res.status(202).json({ id, projectId, status: 'pending' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'internal error' });
  }
});

// Get analysis task by ID
app.get('/analysis/:taskId', async (req: Request, res: Response) => {
  const taskId = req.params.taskId;
  try {
    const rows = await query('SELECT * FROM analysis_tasks WHERE id = $1', [taskId]);
    if (rows.length === 0) {
      return res.status(404).json({ error: 'analysis task not found' });
    }
    res.json(rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'internal error' });
  }
});

const port = parseInt(process.env.PORT || '4004', 10);
app.listen(port, () => {
  console.log(`Analysis service listening on port ${port}`);
});
