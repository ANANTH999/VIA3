import { Pool } from 'pg';

/**
 * Shared database connection pool.  Each service imports this module to
 * execute queries against the shared PostgreSQL database.  The connection
 * string should be provided via the `DATABASE_URL` environment variable.
 */
const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
});

export async function query<T = any>(text: string, params?: any[]): Promise<T[]> {
  const result = await pool.query(text, params);
  return result.rows as T[];
}

export default pool;
