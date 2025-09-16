import express, { Request, Response } from 'express';
import { v4 as uuidv4 } from 'uuid';
import { query } from '../../shared/db';
import { recordEvent } from '../../shared/events';
import { authMiddleware, requireRole } from '../../shared/auth';

/**
 * Knowledge service stores extracted text fragments that can be searched and
 * referenced by other services.  It leverages Postgres full‑text search for
 * efficient querying.
 */

const app = express();
app.use(express.json());
// Apply authentication middleware to all knowledge routes.
app.use(authMiddleware);

/**
 * Compute a 26‑dimensional vector representing the relative frequency of each
 * letter a–z in the provided text.  Non‑alphabetic characters are ignored.
 * The vector entries sum to 1 if the text contains alphabetic characters.
 */
function computeLetterFrequencyVector(text: string): number[] {
  const vec = Array(26).fill(0);
  let count = 0;
  for (const ch of text.toLowerCase()) {
    const idx = ch.charCodeAt(0) - 97;
    if (idx >= 0 && idx < 26) {
      vec[idx] += 1;
      count += 1;
    }
  }
  if (count > 0) {
    return vec.map((v) => v / count);
  }
  return vec;
}

/**
 * Compute cosine similarity between two numeric vectors of equal length.  If
 * either vector has zero magnitude the result is zero.
 */
function cosineSimilarity(a: number[], b: number[]): number {
  let dot = 0;
  let normA = 0;
  let normB = 0;
  for (let i = 0; i < a.length; i++) {
    dot += a[i] * b[i];
    normA += a[i] * a[i];
    normB += b[i] * b[i];
  }
  if (normA === 0 || normB === 0) return 0;
  return dot / (Math.sqrt(normA) * Math.sqrt(normB));
}

// Health
app.get('/health', (_req: Request, res: Response) => {
  res.json({ status: 'ok' });
});

// List knowledge items for a project
app.get('/knowledge', async (req: Request, res: Response) => {
  const projectId = req.query.projectId as string;
  if (!projectId) {
    return res.status(400).json({ error: 'projectId is required' });
  }
  try {
    const rows = await query('SELECT * FROM knowledge_items WHERE project_id = $1 ORDER BY created_at ASC', [projectId]);
    res.json(rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'internal error' });
  }
});

// Add a new knowledge item
app.post('/knowledge', async (req: Request, res: Response) => {
  const { projectId, title, text } = req.body;
  if (!projectId || !title || !text) {
    return res.status(400).json({ error: 'projectId, title and text are required' });
  }
  try {
    const id = uuidv4();
    await query('INSERT INTO knowledge_items (id, project_id, title, text) VALUES ($1, $2, $3, $4)', [id, projectId, title, text]);
    // Compute simple letter-frequency embedding and persist it
    const vector = computeLetterFrequencyVector(text);
    await query('INSERT INTO knowledge_vectors (item_id, vector) VALUES ($1, $2)', [id, vector]);
    await recordEvent('knowledge.created', { id, projectId, title });
    res.status(201).json({ id, projectId, title, text });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'internal error' });
  }
});

// Search knowledge items using full‑text search
app.get('/knowledge/search', async (req: Request, res: Response) => {
  const projectId = req.query.projectId as string;
  const q = req.query.q as string;
  if (!projectId || !q) {
    return res.status(400).json({ error: 'projectId and q are required query parameters' });
  }
  try {
    // Use plainto_tsquery for simple search; weight title higher than text
    const results = await query(
      `SELECT id, project_id, title, text, ts_rank_cd(
         setweight(to_tsvector('english', coalesce(title, '')), 'A') ||
         setweight(to_tsvector('english', coalesce(text, '')), 'B'),
         plainto_tsquery('english', $2)
       ) AS rank
       FROM knowledge_items
       WHERE project_id = $1
       AND (
         setweight(to_tsvector('english', coalesce(title, '')), 'A') ||
         setweight(to_tsvector('english', coalesce(text, '')), 'B')
       ) @@ plainto_tsquery('english', $2)
       ORDER BY rank DESC
       LIMIT 20`,
      [projectId, q]
    );
    res.json(results);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'internal error' });
  }
});

// Semantic search using letter‑frequency embeddings.  Computes similarity between
// the query text and stored knowledge vectors and returns the top matches.
app.get('/knowledge/vector-search', async (req: Request, res: Response) => {
  const projectId = req.query.projectId as string;
  const q = req.query.q as string;
  if (!projectId || !q) {
    return res.status(400).json({ error: 'projectId and q are required query parameters' });
  }
  try {
    const queryVec = computeLetterFrequencyVector(q);
    const rows = await query<any>(
      `SELECT kv.item_id, kv.vector, ki.title, ki.text
       FROM knowledge_vectors kv
       JOIN knowledge_items ki ON kv.item_id = ki.id
       WHERE ki.project_id = $1`,
      [projectId]
    );
    const scores = rows.map((r: any) => {
      const vec: number[] = r.vector;
      const sim = cosineSimilarity(queryVec, vec);
      return { id: r.item_id, title: r.title, text: r.text, score: sim };
    });
    scores.sort((a: any, b: any) => b.score - a.score);
    res.json(scores.slice(0, 10));
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'internal error' });
  }
});

const port = parseInt(process.env.PORT || '4005', 10);
app.listen(port, () => {
  console.log(`Knowledge service listening on port ${port}`);
});
