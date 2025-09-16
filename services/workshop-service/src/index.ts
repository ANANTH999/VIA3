import express, { Request, Response } from 'express';
import { v4 as uuidv4 } from 'uuid';
import { query } from '../../shared/db';
import { recordEvent } from '../../shared/events';

/**
 * Workshop service coordinates collaborative sessions on projects.  It
 * persists data in the `workshops` table, including participants as a
 * PostgreSQL UUID array.  Additional endpoints support adding and
 * listing participants.
 */

const app = express();
app.use(express.json());

// Health
app.get('/health', (_req: Request, res: Response) => {
  res.json({ status: 'ok' });
});

// List workshops
app.get('/workshops', async (_req: Request, res: Response) => {
  try {
    const rows = await query('SELECT * FROM workshops ORDER BY created_at ASC');
    res.json(rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'internal error' });
  }
});

// Create workshop
app.post('/workshops', async (req: Request, res: Response) => {
  const { projectId, name } = req.body;
  if (!projectId || !name) {
    return res.status(400).json({ error: 'projectId and name are required' });
  }
  try {
    const id = uuidv4();
    await query('INSERT INTO workshops (id, project_id, name, participants) VALUES ($1, $2, $3, $4)', [id, projectId, name, []]);
    await recordEvent('workshop.created', { id, projectId, name });
    res.status(201).json({ id, projectId, name, participants: [] });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'internal error' });
  }
});

// Get workshop by id
app.get('/workshops/:workshopId', async (req: Request, res: Response) => {
  const workshopId = req.params.workshopId;
  try {
    const rows = await query('SELECT * FROM workshops WHERE id = $1', [workshopId]);
    if (rows.length === 0) {
      return res.status(404).json({ error: 'workshop not found' });
    }
    res.json(rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'internal error' });
  }
});

// Add participants to workshop
app.post('/workshops/:workshopId/participants', async (req: Request, res: Response) => {
  const workshopId = req.params.workshopId;
  const { participants } = req.body;
  if (!Array.isArray(participants) || participants.length === 0) {
    return res.status(400).json({ error: 'participants must be a non-empty array of user IDs' });
  }
  try {
    // Use array concatenation (||) to append participants
    await query('UPDATE workshops SET participants = participants || $2::uuid[] , updated_at = NOW() WHERE id = $1', [workshopId, participants]);
    await recordEvent('workshop.participants_added', { workshopId, participants });
    const updated = await query('SELECT * FROM workshops WHERE id = $1', [workshopId]);
    res.json(updated[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'internal error' });
  }
});

const port = parseInt(process.env.PORT || '4010', 10);
app.listen(port, () => {
  console.log(`Workshop service listening on port ${port}`);
});
