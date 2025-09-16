import express, { Request, Response } from 'express';
import { v4 as uuidv4 } from 'uuid';
import { query } from '../../shared/db';
// We implement simple NLP heuristics without external packages.
import { recordEvent } from '../../shared/events';

/**
 * Generation service produces slide outlines and content from analysed
 * knowledge items and user prompts.  It persists tasks in the
 * `generation_tasks` table and inserts generated slides into the
 * `slides` and `blocks` tables.  A fallback LLM summariser is used to
 * craft content when no OpenAI key is configured.
 */

const app = express();
app.use(express.json());

// Health
app.get('/health', (_req: Request, res: Response) => {
  res.json({ status: 'ok' });
});

// List generation tasks
app.get('/generate', async (_req: Request, res: Response) => {
  try {
    const rows = await query('SELECT * FROM generation_tasks ORDER BY created_at ASC');
    res.json(rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'internal error' });
  }
});

// Fallback summariser reused from analysis service
function fallbackSummarise(text: string, maxSentences = 3): string {
  const sentences = text.replace(/\n+/g, ' ').split(/(?<=[.!?])\s+/);
  const selected = sentences.slice(0, maxSentences).join(' ');
  return selected.length > 600 ? selected.slice(0, 600) + '…' : selected;
}

// Expand a topic into slide content using a simple heuristic.  Without
// external LLMs we simply combine the user prompt and topic into a
// descriptive sentence.
async function expandTopic(topic: string, prompt: string): Promise<string> {
  return `${prompt}: ${topic}`;
}

// Extract major topics for generation from analysis summary using word
// frequency.  Filters out common stop words.
function extractTopicsForGeneration(summary: string, count = 3): string[] {
  const stopWords = new Set(['the', 'and', 'to', 'of', 'in', 'a', 'for', 'on', 'with', 'is', 'that', 'this', 'it', 'as', 'at']);
  const words = summary.toLowerCase().replace(/[^a-z0-9\s]/g, ' ').split(/\s+/);
  const freq: Record<string, number> = {};
  for (const w of words) {
    if (w && !stopWords.has(w)) freq[w] = (freq[w] || 0) + 1;
  }
  return Object.entries(freq)
    .sort((a, b) => b[1] - a[1])
    .slice(0, count)
    .map(entry => entry[0]);
}

async function processGenerationTask(taskId: string, projectId: string, prompt: string) {
  try {
    // Update status to processing
    await query('UPDATE generation_tasks SET status = $2, updated_at = NOW() WHERE id = $1', [taskId, 'processing']);
    // Get latest completed analysis for this project
    const analyses = await query<{ id: string; result: any }>('SELECT id, result FROM analysis_tasks WHERE project_id = $1 AND status = $2 ORDER BY updated_at DESC LIMIT 1', [projectId, 'completed']);
    let summaryText = '';
    if (analyses.length > 0 && analyses[0].result && analyses[0].result.summary) {
      summaryText = analyses[0].result.summary;
    } else {
      // If no analysis, summarise knowledge items directly
      const items = await query<{ text: string }>('SELECT text FROM knowledge_items WHERE project_id = $1', [projectId]);
      const combined = items.map(i => i.text).join('\n\n');
      summaryText = fallbackSummarise(combined, 5);
    }
    // Determine topics
    const topics = extractTopicsForGeneration(summaryText, 3);
    // Create slide contents
    const slides: { title: string; content: string }[] = [];
    slides.push({ title: 'Overview', content: summaryText });
    for (const topic of topics) {
      const content = await expandTopic(topic, prompt);
      slides.push({ title: topic.charAt(0).toUpperCase() + topic.slice(1), content });
    }
    slides.push({ title: 'Conclusion', content: `This concludes the presentation about ${prompt}.` });
    // Persist slides into generation_tasks result and optionally into slides table
    const result = { slides };
    await query('UPDATE generation_tasks SET status = $2, result = $3, updated_at = NOW() WHERE id = $1', [taskId, 'completed', result]);
    // Insert into slides & blocks tables
    for (let i = 0; i < slides.length; i++) {
      const slideId = uuidv4();
      await query('INSERT INTO slides (id, project_id, title, "index") VALUES ($1, $2, $3, $4)', [slideId, projectId, slides[i].title, i]);
      // Insert a single text block per slide
      const blockId = uuidv4();
      await query('INSERT INTO blocks (id, slide_id, type, data, x, y, w, h) VALUES ($1, $2, $3, $4, $5, $6, $7, $8)', [blockId, slideId, 'text', { content: slides[i].content }, 0, 0, 10, 5]);
    }
    await recordEvent('generation.completed', { taskId, projectId });
  } catch (err: any) {
    console.error('Error processing generation task', taskId, err);
    await query('UPDATE generation_tasks SET status = $2, error = $3, updated_at = NOW() WHERE id = $1', [taskId, 'failed', err.message]);
    await recordEvent('generation.failed', { taskId, projectId, error: err.message });
  }
}

// Create a generation task
app.post('/generate', async (req: Request, res: Response) => {
  const { projectId, prompt } = req.body;
  if (!projectId || !prompt) {
    return res.status(400).json({ error: 'projectId and prompt are required' });
  }
  try {
    const id = uuidv4();
    await query('INSERT INTO generation_tasks (id, project_id, prompt, status) VALUES ($1, $2, $3, $4)', [id, projectId, prompt, 'pending']);
    processGenerationTask(id, projectId, prompt);
    res.status(202).json({ id, projectId, prompt, status: 'pending' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'internal error' });
  }
});

// Get a generation task by id
app.get('/generate/:taskId', async (req: Request, res: Response) => {
  const taskId = req.params.taskId;
  try {
    const rows = await query('SELECT * FROM generation_tasks WHERE id = $1', [taskId]);
    if (rows.length === 0) {
      return res.status(404).json({ error: 'generation task not found' });
    }
    res.json(rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'internal error' });
  }
});

const port = parseInt(process.env.PORT || '4006', 10);
app.listen(port, () => {
  console.log(`Generation service listening on port ${port}`);
});
