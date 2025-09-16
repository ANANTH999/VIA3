import express, { Request, Response } from 'express';
import { v4 as uuidv4 } from 'uuid';
import { query } from '../../shared/db';
import fs from 'fs';
import path from 'path';
import PptxGenJS from 'pptxgenjs';
import { recordEvent } from '../../shared/events';

type ExportFormat = 'pptx' | 'pdf' | 'docx';

/**
 * Export service creates downloadable presentation files from projects.  It
 * supports PPTX, PDF and DOCX.  Tasks are persisted in the
 * `export_tasks` table.  Generated files are stored in the `exports`
 * directory relative to the project root.
 */

const app = express();
app.use(express.json());

// Directory for export files
const exportDir = process.env.EXPORT_DIR || path.join(__dirname, '..', '..', '..', 'exports');
if (!fs.existsSync(exportDir)) {
  fs.mkdirSync(exportDir, { recursive: true });
}
// Serve static downloads
app.use('/downloads', express.static(exportDir));

// Health
app.get('/health', (_req: Request, res: Response) => {
  res.json({ status: 'ok' });
});

// List export tasks
app.get('/export', async (_req: Request, res: Response) => {
  try {
    const rows = await query('SELECT * FROM export_tasks ORDER BY created_at ASC');
    res.json(rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'internal error' });
  }
});

// Helper to fetch slides and blocks for a project
async function getProjectSlides(projectId: string) {
  const slides = await query<{ id: string; title: string; index: number }>('SELECT id, title, "index" FROM slides WHERE project_id = $1 ORDER BY "index" ASC', [projectId]);
  const result: { title: string; blocks: any[] }[] = [];
  for (const slide of slides) {
    const blocks = await query<any>('SELECT type, data, x, y, w, h FROM blocks WHERE slide_id = $1', [slide.id]);
    result.push({ title: slide.title, blocks });
  }
  return result;
}

// Generate a PPTX file and return the absolute path
async function generatePptx(taskId: string, projectId: string): Promise<string> {
  const pptx = new PptxGenJS();
  pptx.defineLayout({ name: '16x9', width: 10, height: 5.625 });
  pptx.layout = '16x9';
  const slidesData = await getProjectSlides(projectId);
  for (const slideData of slidesData) {
    const slide = pptx.addSlide();
    // Title
    slide.addText(slideData.title || '', { x: 0.5, y: 0.4, w: 9, h: 0.8, fontSize: 24, bold: true });
    // Render blocks sequentially vertically
    let currentY = 1.4;
    for (const block of slideData.blocks) {
      if (block.type === 'text') {
        slide.addText(block.data?.content || '', { x: 0.5, y: currentY, w: 9, h: 0.7, fontSize: 14, wrap: true });
        currentY += 0.8;
      } else if (block.type === 'image' && block.data?.url) {
        try {
          const imgPath = block.data.url.startsWith('http') ? block.data.url : path.resolve(block.data.url);
          slide.addImage({ path: imgPath, x: 0.5, y: currentY, w: 3, h: 2 });
          currentY += 2.2;
        } catch {
          // ignore missing images
        }
      }
    }
  }
  const fileName = `${taskId}.pptx`;
  const filePath = path.join(exportDir, fileName);
  await pptx.writeFile({ fileName: filePath });
  return filePath;
}

// Generate a simple text file for non-PPT exports and return the path
async function generateTxt(taskId: string, projectId: string, extension: string): Promise<string> {
  const slidesData = await getProjectSlides(projectId);
  let contents = '';
  slidesData.forEach((slide, idx) => {
    contents += `Slide ${idx + 1}: ${slide.title}\n`;
    slide.blocks.forEach(block => {
      if (block.type === 'text') {
        contents += `${block.data?.content || ''}\n`;
      }
    });
    contents += '\n';
  });
  const fileName = `${taskId}.${extension}`;
  const filePath = path.join(exportDir, fileName);
  await fs.promises.writeFile(filePath, contents, 'utf8');
  return filePath;
}

async function processExportTask(taskId: string, projectId: string, format: ExportFormat) {
  try {
    await query('UPDATE export_tasks SET status = $2, updated_at = NOW() WHERE id = $1', [taskId, 'processing']);
    let filePath = '';
    if (format === 'pptx') {
      filePath = await generatePptx(taskId, projectId);
    } else if (format === 'docx') {
      // Create a simple text file with .docx extension (placeholder)
      filePath = await generateTxt(taskId, projectId, 'docx');
    } else if (format === 'pdf') {
      // Create a simple text file with .pdf extension (placeholder)
      filePath = await generateTxt(taskId, projectId, 'pdf');
    }
    const relPath = path.relative(exportDir, filePath);
    const fileUrl = `/downloads/${relPath}`;
    await query('UPDATE export_tasks SET status = $2, file_url = $3, updated_at = NOW() WHERE id = $1', [taskId, 'completed', fileUrl]);
    await recordEvent('export.completed', { taskId, projectId, format });
  } catch (err: any) {
    console.error('Export error', taskId, err);
    await query('UPDATE export_tasks SET status = $2, error = $3, updated_at = NOW() WHERE id = $1', [taskId, 'failed', err.message]);
    await recordEvent('export.failed', { taskId, projectId, error: err.message });
  }
}

// Create export task
app.post('/export', async (req: Request, res: Response) => {
  const { projectId, format } = req.body;
  if (!projectId || !format) {
    return res.status(400).json({ error: 'projectId and format are required' });
  }
  if (!['pptx', 'pdf', 'docx'].includes(format)) {
    return res.status(400).json({ error: 'invalid format' });
  }
  try {
    const id = uuidv4();
    await query('INSERT INTO export_tasks (id, project_id, format, status) VALUES ($1, $2, $3, $4)', [id, projectId, format, 'pending']);
    processExportTask(id, projectId, format);
    res.status(202).json({ id, projectId, format, status: 'pending' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'internal error' });
  }
});

// Get export task
app.get('/export/:taskId', async (req: Request, res: Response) => {
  const taskId = req.params.taskId;
  try {
    const rows = await query('SELECT * FROM export_tasks WHERE id = $1', [taskId]);
    if (rows.length === 0) {
      return res.status(404).json({ error: 'export task not found' });
    }
    res.json(rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'internal error' });
  }
});

const port = parseInt(process.env.PORT || '4009', 10);
app.listen(port, () => {
  console.log(`Export service listening on port ${port}`);
});
