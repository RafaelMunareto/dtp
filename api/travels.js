import { handleTravelsRequest } from '../server/travels.js';

export default async function handler(req, res) {
  return handleTravelsRequest(req, res);
}
