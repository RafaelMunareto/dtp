import { createServer } from 'node:http';
import { handleHealthRequest } from './health.js';
import { sendJson } from './http.js';
import { handleTravelByIdRequest, handleTravelsRequest } from './travels.js';

const port = Number(process.env.API_PORT || 3001);

const server = createServer(async (req, res) => {
  const url = new URL(req.url || '/', 'http://localhost');

  if (url.pathname === '/api/health') {
    return handleHealthRequest(req, res);
  }

  if (url.pathname === '/api/travels') {
    return handleTravelsRequest(req, res);
  }

  const travelMatch = url.pathname.match(/^\/api\/travels\/([^/]+)$/);

  if (travelMatch) {
    return handleTravelByIdRequest(req, res, decodeURIComponent(travelMatch[1]));
  }

  return sendJson(res, 404, { error: 'Rota nao encontrada.' });
});

server.listen(port, () => {
  console.log(`API local pronta em http://localhost:${port}`);
});
