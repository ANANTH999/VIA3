import express, { Request, Response } from 'express';
import { v4 as uuidv4 } from 'uuid';
import { query } from '../../shared/db';
import { recordEvent } from '../../shared/events';
import { authMiddleware } from '../../shared/auth';

/**
 * Graph service exposes a simple knowledge graph API for projects.  Nodes and edges
 * are stored in Postgres tables and are scoped to a project.  All routes
 * require authentication.
 */

const app = express();
app.use(express.json());
app.use(authMiddleware);

// Health check
app.get('/health', (_req: Request, res: Response) => {
  res.json({ status: 'ok' });
});

// List nodes for a project
app.get('/graph/nodes', async (req: Request, res: Response) => {
  const projectId = req.query.projectId as string;
  if (!projectId) {
    return res.status(400).json({ error: 'projectId is required' });
  }
  try {
    const nodes = await query('SELECT * FROM graph_nodes WHERE project_id = $1 ORDER BY created_at ASC', [projectId]);
    res.json(nodes);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'internal error' });
  }
});

// Create a graph node
app.post('/graph/nodes', async (req: Request, res: Response) => {
  const { projectId, label, properties } = req.body;
  if (!projectId || !label) {
    return res.status(400).json({ error: 'projectId and label are required' });
  }
  try {
    const id = uuidv4();
    await query('INSERT INTO graph_nodes (id, project_id, label, properties) VALUES ($1, $2, $3, $4)', [id, projectId, label, properties || null]);
    await recordEvent('graph.node.created', { id, projectId, label });
    res.status(201).json({ id, projectId, label, properties: properties || null });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'internal error' });
  }
});

// Get a node by id
app.get('/graph/nodes/:id', async (req: Request, res: Response) => {
  const id = req.params.id;
  try {
    const rows = await query('SELECT * FROM graph_nodes WHERE id = $1', [id]);
    if (rows.length === 0) {
      return res.status(404).json({ error: 'node not found' });
    }
    res.json(rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'internal error' });
  }
});

// List edges for a project
app.get('/graph/edges', async (req: Request, res: Response) => {
  const projectId = req.query.projectId as string;
  if (!projectId) {
    return res.status(400).json({ error: 'projectId is required' });
  }
  try {
    const edges = await query(
      `SELECT ge.*, gn1.label AS source_label, gn2.label AS target_label
       FROM graph_edges ge
       JOIN graph_nodes gn1 ON ge.source_id = gn1.id
       JOIN graph_nodes gn2 ON ge.target_id = gn2.id
       WHERE gn1.project_id = $1 AND gn2.project_id = $1
       ORDER BY ge.created_at ASC`,
      [projectId]
    );
    res.json(edges);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'internal error' });
  }
});

// Create an edge
app.post('/graph/edges', async (req: Request, res: Response) => {
  const { sourceId, targetId, relation, properties } = req.body;
  if (!sourceId || !targetId || !relation) {
    return res.status(400).json({ error: 'sourceId, targetId and relation are required' });
  }
  try {
    // Verify nodes exist
    const nodes = await query('SELECT id, project_id FROM graph_nodes WHERE id IN ($1, $2)', [sourceId, targetId]);
    if (nodes.length !== 2) {
      return res.status(400).json({ error: 'source or target node not found' });
    }
    // Ensure nodes belong to the same project
    const projId1 = nodes[0].project_id;
    const projId2 = nodes[1].project_id;
    if (projId1 !== projId2) {
      return res.status(400).json({ error: 'source and target must belong to the same project' });
    }
    const id = uuidv4();
    await query('INSERT INTO graph_edges (id, source_id, target_id, relation, properties) VALUES ($1, $2, $3, $4, $5)', [id, sourceId, targetId, relation, properties || null]);
    await recordEvent('graph.edge.created', { id, projectId: projId1, sourceId, targetId, relation });
    res.status(201).json({ id, sourceId, targetId, relation, properties: properties || null });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'internal error' });
  }
});

// Get an edge by id
app.get('/graph/edges/:id', async (req: Request, res: Response) => {
  const id = req.params.id;
  try {
    const rows = await query('SELECT * FROM graph_edges WHERE id = $1', [id]);
    if (rows.length === 0) {
      return res.status(404).json({ error: 'edge not found' });
    }
    res.json(rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'internal error' });
  }
});

const port = parseInt(process.env.PORT || '4011', 10);
app.listen(port, () => {
  console.log(`Graph service listening on port ${port}`);
});
