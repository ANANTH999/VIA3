import { query } from './db';
import { v4 as uuidv4 } from 'uuid';

/**
 * Record a domain event into the events table.  Events allow for auditing
 * and decoupled integrations.  An event consists of a type and an arbitrary
 * JSON payload.  All timestamps are generated server‑side.
 *
 * @param eventType A short string describing the event type, e.g. `project.created`
 * @param payload Arbitrary JSON payload associated with the event
 */
export async function recordEvent(eventType: string, payload: any): Promise<void> {
  const id = uuidv4();
  try {
    await query('INSERT INTO events (id, event_type, payload) VALUES ($1, $2, $3)', [id, eventType, payload]);
  } catch (err) {
    // Do not throw errors to callers – event recording should be best effort
    console.error('Failed to record event', eventType, err);
  }
}