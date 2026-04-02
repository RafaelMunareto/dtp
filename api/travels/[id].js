import { handleTravelByIdRequest } from '../../server/travels.js';

export default async function handler(req, res) {
  const id = Array.isArray(req.query?.id) ? req.query.id[0] : req.query?.id;
  return handleTravelByIdRequest(req, res, id || '');
}
