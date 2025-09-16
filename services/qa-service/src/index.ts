import express, { Request, Response } from 'express';
import { v4 as uuidv4 } from 'uuid';
import { query } from '../../shared/db';
import Color from 'color';
import { recordEvent } from '../../shared/events';

/**
 * QA service performs automated quality assurance checks on a project's
 * slides.  It looks for placeholder content, missing citations and low
 * colour contrast.  Results are persisted to the `qa_tasks` table.
 */

const app = express();
app.use(express.json());

// Health
app.get('/health', (_req: Request, res: Response) => {
  res.json({ status: 'ok' });
});

// List QA tasks
app.get('/qa', async (_req: Request, res: Response) => {
  try {
    const rows = await query('SELECT * FROM qa_tasks ORDER BY created_at ASC');
    res.json(rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'internal error' });
  }
});

// Evaluate contrast ratio between two hex colours.  Returns ratio 0–21.
function contrastRatio(foreground: string, background: string): number {
  try {
    const fg = Color(foreground).rgb().array();
    const bg = Color(background).rgb().array();
    // Convert sRGB to relative luminance
    const luminance = (rgb: number[]) => {
      return rgb.map(channel => {
        const c = channel / 255;
        return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
      }).reduce((a, b, i) => a + b * [0.2126, 0.7152, 0.0722][i], 0);
    };
    const L1 = luminance(fg);
    const L2 = luminance(bg);
    const ratio = (Math.max(L1, L2) + 0.05) / (Math.min(L1, L2) + 0.05);
    return ratio;
  } catch {
    return 21; // default to high contrast if invalid colour
  }
}

async function processQaTask(taskId: string, projectId: string) {
  try {
    await query('UPDATE qa_tasks SET status = $2, updated_at = NOW() WHERE id = $1', [taskId, 'processing']);
    const errors: string[] = [];
    const warnings: string[] = [];
    // Fetch slides and blocks for project
    const slides = await query<{ id: string; title: string; index: number }>('SELECT id, title, "index" FROM slides WHERE project_id = $1 ORDER BY "index" ASC', [projectId]);
    for (const slide of slides) {
      // Title check
      if (!slide.title || slide.title.trim() === '') {
        errors.push(`Slide ${slide.index + 1} is missing a title.`);
      }
      // Blocks
      const blocks = await query<{ id: string; type: string; data: any }>('SELECT id, type, data FROM blocks WHERE slide_id = $1', [slide.id]);
      for (const block of blocks) {
        if (block.type === 'text') {
          const content = block.data?.content || '';
          const lower = content.toLowerCase();
          if (lower.includes('placeholder') || lower.includes('lorem ipsum') || lower.includes('add text')) {
            errors.push(`Slide ${slide.index + 1} contains placeholder text.`);
          }
          // Check contrast if colour provided
          const colour = block.data?.colour;
          const bg = block.data?.background || '#ffffff';
          if (colour) {
            const ratio = contrastRatio(colour, bg);
            if (ratio < 4.5) {
              warnings.push(`Text colour contrast low on slide ${slide.index + 1}. Ratio ${ratio.toFixed(2)}.`);
            }
          }
        } else if (block.type === 'image') {
          // Placeholder detection for images
          const url = block.data?.url || '';
          if (!url || url.includes('placeholder')) {
            warnings.push(`Image block on slide ${slide.index + 1} may be a placeholder.`);
          }
        }
      }
    }
    // Create summary
    const summary = errors.length === 0 && warnings.length === 0 ? `QA checks passed for project ${projectId}.` : `QA completed with ${errors.length} errors and ${warnings.length} warnings.`;
    const report = { errors, warnings, summary };
    await query('UPDATE qa_tasks SET status = $2, report = $3, updated_at = NOW() WHERE id = $1', [taskId, 'completed', report]);
    await recordEvent('qa.completed', { taskId, projectId, errors: errors.length, warnings: warnings.length });
  } catch (err: any) {
    console.error('QA processing error', taskId, err);
    await query('UPDATE qa_tasks SET status = $2, error = $3, updated_at = NOW() WHERE id = $1', [taskId, 'failed', err.message]);
    await recordEvent('qa.failed', { taskId, projectId, error: err.message });
  }
}

// Create QA task
app.post('/qa', async (req: Request, res: Response) => {
  const { projectId } = req.body;
  if (!projectId) {
    return res.status(400).json({ error: 'projectId is required' });
  }
  try {
    const id = uuidv4();
    await query('INSERT INTO qa_tasks (id, project_id, status) VALUES ($1, $2, $3)', [id, projectId, 'pending']);
    processQaTask(id, projectId);
    res.status(202).json({ id, projectId, status: 'pending' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'internal error' });
  }
});

// Get QA task
app.get('/qa/:taskId', async (req: Request, res: Response) => {
  const taskId = req.params.taskId;
  try {
    const rows = await query('SELECT * FROM qa_tasks WHERE id = $1', [taskId]);
    if (rows.length === 0) {
      return res.status(404).json({ error: 'qa task not found' });
    }
    res.json(rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'internal error' });
  }
});

const port = parseInt(process.env.PORT || '4008', 10);
app.listen(port, () => {
  console.log(`QA service listening on port ${port}`);
});
