import express, { Request, Response } from 'express';
import { randomBytes, pbkdf2Sync } from 'crypto';
import jwt from 'jsonwebtoken';
import { v4 as uuidv4 } from 'uuid';
import { query } from '../../shared/db';

// DB record for a user
interface UserRecord {
  id: string;
  organisation_id: string | null;
  email: string;
  name: string;
  password_hash: string;
  salt: string;
  role: string;
  created_at: Date;
  updated_at: Date;
}

// Generate a JWT for a given user record
function generateToken(user: Partial<UserRecord>): string {
  const secret = process.env.JWT_SECRET || 'change-me-secret';
  const payload = {
    sub: user.id,
    email: user.email,
    name: user.name,
    role: user.role
  };
  return jwt.sign(payload, secret, { expiresIn: '1h' });
}

// Hash a password with a unique salt
function hashPassword(password: string, salt?: string): { salt: string; hash: string } {
  const _salt = salt || randomBytes(16).toString('hex');
  const hash = pbkdf2Sync(password, _salt, 10000, 64, 'sha512').toString('hex');
  return { salt: _salt, hash };
}

const app = express();
app.use(express.json());

// Liveness endpoint
app.get('/health', (_req: Request, res: Response) => {
  res.json({ status: 'ok' });
});

// Register a new user
app.post('/register', async (req: Request, res: Response) => {
  const { email, name, password } = req.body;
  if (!email || !password) {
    return res.status(400).json({ error: 'email and password are required' });
  }
  try {
    // Check for existing user
    const existing: UserRecord[] = await query<UserRecord>('SELECT * FROM users WHERE email = $1', [email]);
    if (existing.length > 0) {
      return res.status(409).json({ error: 'user already exists' });
    }
    const { salt, hash } = hashPassword(password);
    const id = uuidv4();
    const displayName = name || email.split('@')[0];
    await query('INSERT INTO users (id, organisation_id, email, name, password_hash, salt, role) VALUES ($1, NULL, $2, $3, $4, $5, $6)', [id, email, displayName, hash, salt, 'member']);
    const token = generateToken({ id, email, name: displayName, role: 'member' });
    return res.status(201).json({ token });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'internal error' });
  }
});

// Authenticate a user
app.post('/login', async (req: Request, res: Response) => {
  const { email, password } = req.body;
  if (!email || !password) {
    return res.status(400).json({ error: 'email and password are required' });
  }
  try {
    const rows: UserRecord[] = await query<UserRecord>('SELECT * FROM users WHERE email = $1', [email]);
    if (rows.length === 0) {
      return res.status(401).json({ error: 'invalid credentials' });
    }
    const user = rows[0];
    const { hash } = hashPassword(password, user.salt);
    if (hash !== user.password_hash) {
      return res.status(401).json({ error: 'invalid credentials' });
    }
    const token = generateToken({ id: user.id, email: user.email, name: user.name, role: user.role });
    return res.json({ token });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'internal error' });
  }
});

// Start the server
const port = parseInt(process.env.PORT || '4001', 10);
app.listen(port, () => {
  console.log(`Auth service listening on port ${port}`);
});
