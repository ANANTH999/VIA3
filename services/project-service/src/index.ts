import express, { Request, Response } from 'express';
import { v4 as uuidv4 } from 'uuid';
import { query } from '../../shared/db';

interface ProjectRow {
  id: string;
  organisation_id: string | null;
  owner_id: string | null;
  name: string;
  description: string | null;
  created_at: Date;
  updated_at: Date;
}

interface SlideRow {
  id: string;
  project_id: string;
  title: string;
  index: number;
  created_at: Date;
  updated_at: Date;
}

interface BlockRow {
  id: string;
  slide_id: string;
  type: string;
  data: any;
  x: number;
  y: number;
  w: number;
  h: number;
  created_at: Date;
  updated_at: Date;
}

const app = express();
app.use(express.json());

// Health
app.get('/health', (_: Request, res: Response) => {
  res.json({ status: 'ok' });
});

// List all projects
app.get('/projects', async (_req: Request, res: Response) => {
  try {
    const rows = await query<ProjectRow>('SELECT id, name, description FROM projects ORDER BY created_at ASC');
    res.json(rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'internal error' });
  }
});

// Create a project
app.post('/projects', async (req: Request, res: Response) => {
  const { name, description } = req.body;
  if (!name) {
    return res.status(400).json({ error: 'name is required' });
  }
  try {
    const id = uuidv4();
    await query('INSERT INTO projects (id, organisation_id, owner_id, name, description) VALUES ($1, NULL, NULL, $2, $3)', [id, name, description || null]);
    const project: ProjectRow = {
      id,
      organisation_id: null,
      owner_id: null,
      name,
      description: description || null,
      created_at: new Date(),
      updated_at: new Date(),
    };
    res.status(201).json(project);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'internal error' });
  }
});

// Get a project by id (with slides and blocks nested)
app.get('/projects/:projectId', async (req: Request, res: Response) => {
  const projectId = req.params.projectId;
  try {
    const projectsResult = await query<ProjectRow>('SELECT * FROM projects WHERE id = $1', [projectId]);
    if (projectsResult.length === 0) {
      return res.status(404).json({ error: 'project not found' });
    }
    const project = projectsResult[0];
    // Fetch slides
    const slides: SlideRow[] = await query<SlideRow>('SELECT * FROM slides WHERE project_id = $1 ORDER BY index ASC', [projectId]);
    // For each slide fetch blocks
    const slideWithBlocks = await Promise.all(
      slides.map(async (slide) => {
        const blocks: BlockRow[] = await query<BlockRow>('SELECT * FROM blocks WHERE slide_id = $1 ORDER BY created_at ASC', [slide.id]);
        return { ...slide, blocks };
      })
    );
    res.json({ ...project, slides: slideWithBlocks });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'internal error' });
  }
});

// Update a project
app.put('/projects/:projectId', async (req: Request, res: Response) => {
  const projectId = req.params.projectId;
  const { name, description } = req.body;
  try {
    const exists = await query<ProjectRow>('SELECT id FROM projects WHERE id = $1', [projectId]);
    if (exists.length === 0) {
      return res.status(404).json({ error: 'project not found' });
    }
    await query('UPDATE projects SET name = COALESCE($2, name), description = COALESCE($3, description), updated_at = NOW() WHERE id = $1', [projectId, name || null, description !== undefined ? description : null]);
    const updated = await query<ProjectRow>('SELECT id, name, description FROM projects WHERE id = $1', [projectId]);
    res.json(updated[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'internal error' });
  }
});

// Delete a project
app.delete('/projects/:projectId', async (req: Request, res: Response) => {
  const projectId = req.params.projectId;
  try {
    const exists = await query<ProjectRow>('SELECT id FROM projects WHERE id = $1', [projectId]);
    if (exists.length === 0) {
      return res.status(404).json({ error: 'project not found' });
    }
    await query('DELETE FROM projects WHERE id = $1', [projectId]);
    res.status(204).send();
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'internal error' });
  }
});

// List slides for a project
app.get('/projects/:projectId/slides', async (req: Request, res: Response) => {
  const projectId = req.params.projectId;
  try {
    const rows: SlideRow[] = await query<SlideRow>('SELECT * FROM slides WHERE project_id = $1 ORDER BY index ASC', [projectId]);
    // Append blocks for each slide
    const slidesWithBlocks = await Promise.all(rows.map(async (slide) => {
      const blocks: BlockRow[] = await query<BlockRow>('SELECT * FROM blocks WHERE slide_id = $1 ORDER BY created_at ASC', [slide.id]);
      return { ...slide, blocks };
    }));
    res.json(slidesWithBlocks);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'internal error' });
  }
});

// Create a slide for a project
app.post('/projects/:projectId/slides', async (req: Request, res: Response) => {
  const projectId = req.params.projectId;
  const { title } = req.body;
  if (!title) {
    return res.status(400).json({ error: 'title is required' });
  }
  try {
    // Verify project exists
    const projectExists = await query<ProjectRow>('SELECT id FROM projects WHERE id = $1', [projectId]);
    if (projectExists.length === 0) {
      return res.status(404).json({ error: 'project not found' });
    }
    // Determine next index
    const countResult = await query<{ count: string }>('SELECT COUNT(*) FROM slides WHERE project_id = $1', [projectId]);
    const index = parseInt(countResult[0].count, 10);
    const id = uuidv4();
    await query('INSERT INTO slides (id, project_id, title, "index") VALUES ($1, $2, $3, $4)', [id, projectId, title, index]);
    const slide: SlideRow = {
      id,
      project_id: projectId,
      title,
      index,
      created_at: new Date(),
      updated_at: new Date()
    };
    res.status(201).json({ ...slide, blocks: [] });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'internal error' });
  }
});

// Get a slide
app.get('/slides/:slideId', async (req: Request, res: Response) => {
  const slideId = req.params.slideId;
  try {
    const slides = await query<SlideRow>('SELECT * FROM slides WHERE id = $1', [slideId]);
    if (slides.length === 0) {
      return res.status(404).json({ error: 'slide not found' });
    }
    const slide = slides[0];
    const blocks = await query<BlockRow>('SELECT * FROM blocks WHERE slide_id = $1 ORDER BY created_at ASC', [slideId]);
    res.json({ ...slide, blocks });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'internal error' });
  }
});

// Update a slide (title only)
app.put('/slides/:slideId', async (req: Request, res: Response) => {
  const slideId = req.params.slideId;
  const { title } = req.body;
  if (!title) {
    return res.status(400).json({ error: 'title is required' });
  }
  try {
    const slideExists = await query<SlideRow>('SELECT id FROM slides WHERE id = $1', [slideId]);
    if (slideExists.length === 0) {
      return res.status(404).json({ error: 'slide not found' });
    }
    await query('UPDATE slides SET title = $2, updated_at = NOW() WHERE id = $1', [slideId, title]);
    const slide = await query<SlideRow>('SELECT * FROM slides WHERE id = $1', [slideId]);
    const blocks = await query<BlockRow>('SELECT * FROM blocks WHERE slide_id = $1 ORDER BY created_at ASC', [slideId]);
    res.json({ ...slide[0], blocks });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'internal error' });
  }
});

// Delete a slide
app.delete('/slides/:slideId', async (req: Request, res: Response) => {
  const slideId = req.params.slideId;
  try {
    const slideExists = await query<SlideRow>('SELECT id FROM slides WHERE id = $1', [slideId]);
    if (slideExists.length === 0) {
      return res.status(404).json({ error: 'slide not found' });
    }
    await query('DELETE FROM slides WHERE id = $1', [slideId]);
    res.status(204).send();
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'internal error' });
  }
});

// List blocks on a slide
app.get('/slides/:slideId/blocks', async (req: Request, res: Response) => {
  const slideId = req.params.slideId;
  try {
    const blocks = await query<BlockRow>('SELECT * FROM blocks WHERE slide_id = $1 ORDER BY created_at ASC', [slideId]);
    res.json(blocks);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'internal error' });
  }
});

// Create a block
app.post('/slides/:slideId/blocks', async (req: Request, res: Response) => {
  const slideId = req.params.slideId;
  const { type, data, x, y, w, h } = req.body;
  if (!type) {
    return res.status(400).json({ error: 'type is required' });
  }
  try {
    const slideExists = await query<SlideRow>('SELECT id FROM slides WHERE id = $1', [slideId]);
    if (slideExists.length === 0) {
      return res.status(404).json({ error: 'slide not found' });
    }
    const id = uuidv4();
    await query('INSERT INTO blocks (id, slide_id, type, data, x, y, w, h) VALUES ($1, $2, $3, $4, $5, $6, $7, $8)', [id, slideId, type, data || null, x || 0, y || 0, w || 1, h || 1]);
    const block: BlockRow = {
      id,
      slide_id: slideId,
      type,
      data: data || null,
      x: x || 0,
      y: y || 0,
      w: w || 1,
      h: h || 1,
      created_at: new Date(),
      updated_at: new Date()
    };
    res.status(201).json(block);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'internal error' });
  }
});

// Update a block
app.put('/blocks/:blockId', async (req: Request, res: Response) => {
  const blockId = req.params.blockId;
  const { data, x, y, w, h } = req.body;
  try {
    const blockExists = await query<BlockRow>('SELECT * FROM blocks WHERE id = $1', [blockId]);
    if (blockExists.length === 0) {
      return res.status(404).json({ error: 'block not found' });
    }
    const block = blockExists[0];
    await query('UPDATE blocks SET data = COALESCE($2, data), x = COALESCE($3, x), y = COALESCE($4, y), w = COALESCE($5, w), h = COALESCE($6, h), updated_at = NOW() WHERE id = $1', [blockId, data !== undefined ? data : null, x, y, w, h]);
    const updated = await query<BlockRow>('SELECT * FROM blocks WHERE id = $1', [blockId]);
    res.json(updated[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'internal error' });
  }
});

// Delete a block
app.delete('/blocks/:blockId', async (req: Request, res: Response) => {
  const blockId = req.params.blockId;
  try {
    const exists = await query<BlockRow>('SELECT id FROM blocks WHERE id = $1', [blockId]);
    if (exists.length === 0) {
      return res.status(404).json({ error: 'block not found' });
    }
    await query('DELETE FROM blocks WHERE id = $1', [blockId]);
    res.status(204).send();
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'internal error' });
  }
});

// Start the service
const port = parseInt(process.env.PORT || '4002', 10);
app.listen(port, () => {
  console.log(`Project service listening on port ${port}`);
});
