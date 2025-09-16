import express, { Request, Response } from 'express';
import { query } from '../../shared/db';
import { v4 as uuidv4 } from 'uuid';

/**
 * Visual service exposes UI‑agnostic resources like block libraries,
 * themes and brand kits.  Brand kits are stored in Postgres and are
 * organisation scoped.  Themes can be derived from brand kits.
 */

const app = express();
app.use(express.json());

// Health
app.get('/health', (_req: Request, res: Response) => {
  res.json({ status: 'ok' });
});

// Block library definitions
app.get('/library', (_req: Request, res: Response) => {
  const library = [
    {
      type: 'text',
      name: 'Text Box',
      default: { w: 4, h: 1.5, fontSize: 18, colour: '#333333' }
    },
    {
      type: 'image',
      name: 'Image',
      default: { w: 4, h: 3 }
    },
    {
      type: 'chart',
      name: 'Chart',
      default: { w: 5, h: 3, chartType: 'bar' }
    },
    {
      type: 'list',
      name: 'Bullet List',
      default: { w: 4, h: 2 }
    },
    {
      type: 'table',
      name: 'Table',
      default: { w: 5, h: 2, rows: 3, columns: 3 }
    }
  ];
  res.json(library);
});

// Themes derived from brand kits or defaults
app.get('/themes', async (req: Request, res: Response) => {
  const organisationId = req.query.organisationId as string;
  try {
    if (organisationId) {
      const rows = await query('SELECT id, name, primary_colour, secondary_colour FROM brand_kits WHERE organisation_id = $1', [organisationId]);
      const themes = rows.map((row: any) => ({
        id: row.id,
        name: row.name,
        primary: row.primary_colour || '#3F51B5',
        secondary: row.secondary_colour || '#E91E63',
        background: '#FFFFFF',
        text: '#212121'
      }));
      return res.json(themes);
    }
    // Default fallback themes
    return res.json([
      {
        id: 'light',
        name: 'Light Theme',
        primary: '#3F51B5',
        secondary: '#E91E63',
        background: '#FFFFFF',
        text: '#212121'
      },
      {
        id: 'dark',
        name: 'Dark Theme',
        primary: '#2196F3',
        secondary: '#FFC107',
        background: '#121212',
        text: '#FFFFFF'
      }
    ]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'internal error' });
  }
});

// List brand kits for an organisation
app.get('/brand-kits', async (req: Request, res: Response) => {
  const organisationId = req.query.organisationId as string;
  if (!organisationId) {
    return res.status(400).json({ error: 'organisationId is required' });
  }
  try {
    const rows = await query('SELECT * FROM brand_kits WHERE organisation_id = $1 ORDER BY created_at ASC', [organisationId]);
    res.json(rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'internal error' });
  }
});

// Create a brand kit
app.post('/brand-kits', async (req: Request, res: Response) => {
  const { organisationId, name, primary, secondary, fonts, logoUrl } = req.body;
  if (!organisationId || !name) {
    return res.status(400).json({ error: 'organisationId and name are required' });
  }
  try {
    const id = uuidv4();
    await query('INSERT INTO brand_kits (id, organisation_id, name, primary_colour, secondary_colour, fonts, logo_url) VALUES ($1, $2, $3, $4, $5, $6, $7)', [id, organisationId, name, primary || null, secondary || null, fonts || null, logoUrl || null]);
    res.status(201).json({ id, organisationId, name, primary: primary || null, secondary: secondary || null, fonts: fonts || null, logoUrl: logoUrl || null });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'internal error' });
  }
});

// Get a brand kit by id
app.get('/brand-kits/:id', async (req: Request, res: Response) => {
  const id = req.params.id;
  try {
    const rows = await query('SELECT * FROM brand_kits WHERE id = $1', [id]);
    if (rows.length === 0) {
      return res.status(404).json({ error: 'brand kit not found' });
    }
    res.json(rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'internal error' });
  }
});

const port = parseInt(process.env.PORT || '4007', 10);
app.listen(port, () => {
  console.log(`Visual service listening on port ${port}`);
});
