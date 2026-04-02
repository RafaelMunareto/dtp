import { handleHealthRequest } from '../server/health.js';

export default async function handler(req, res) {
  return handleHealthRequest(req, res);
}
