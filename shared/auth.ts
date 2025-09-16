import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';

/**
 * Middleware to authenticate requests using a JWT.  The token should be provided
 * via the `Authorization: Bearer <token>` header.  If valid, the decoded
 * payload is attached to `req.user`.  Otherwise a 401 response is returned.
 */
export function authMiddleware(req: Request, res: Response, next: NextFunction) {
  const authHeader = req.headers['authorization'];
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'missing authorization header' });
  }
  const token = authHeader.slice('Bearer '.length);
  try {
    const secret = process.env.JWT_SECRET || 'change-me-secret';
    const payload = jwt.verify(token, secret) as any;
    // Attach only selected claims to req.user
    req.user = {
      id: payload.sub,
      email: payload.email,
      name: payload.name,
      role: payload.role
    };
    return next();
  } catch (err) {
    console.error('JWT verification failed:', err);
    return res.status(401).json({ error: 'invalid token' });
  }
}

/**
 * Higher‑order middleware to enforce a minimum role.  Roles are compared
 * lexicographically by privilege: `admin` > `member` > `viewer`.  If the
 * authenticated user does not meet the required role, a 403 is returned.
 *
 * Usage: `app.get('/admin', authMiddleware, requireRole('admin'), handler)`
 */
export function requireRole(minRole: 'viewer' | 'member' | 'admin') {
  const order = { viewer: 0, member: 1, admin: 2 };
  return function (req: Request, res: Response, next: NextFunction) {
    const user = req.user as any;
    if (!user) {
      return res.status(401).json({ error: 'unauthenticated' });
    }
    const userRole: 'viewer' | 'member' | 'admin' = user.role || 'viewer';
    if (order[userRole] < order[minRole]) {
      return res.status(403).json({ error: 'forbidden' });
    }
    return next();
  };
}