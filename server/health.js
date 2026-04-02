import { ensureSchema, query } from './db.js';
import { sendJson } from './http.js';

export async function handleHealthRequest(_req, res) {
  try {
    await ensureSchema();
    await query('SELECT 1');
    return sendJson(res, 200, { ok: true, database: 'connected' });
  } catch (error) {
    console.error('[health]', error);
    return sendJson(res, 500, { ok: false, error: 'Database unavailable' });
  }
}
