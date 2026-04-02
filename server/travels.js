import { randomUUID } from 'node:crypto';
import { ensureSchema, query } from './db.js';
import { readJsonBody, sendEmpty, sendJson } from './http.js';

function formatTravel(row) {
  return {
    id: row.id,
    data: typeof row.data === 'string' ? row.data : row.data.toISOString().slice(0, 10),
    paciente: row.paciente,
    horarioConsulta: row.horario_consulta,
    localEspera: row.local_espera,
    cidadeDestino: row.cidade_destino,
    horarioSaida: row.horario_saida,
    motorista: row.motorista,
    veiculo: row.veiculo,
    placa: row.placa,
    kmPercorridos: Number(row.km_percorridos),
  };
}

function normalizeText(value) {
  return typeof value === 'string' ? value.trim() : '';
}

function validateTravel(payload) {
  const data = {
    data: normalizeText(payload?.data),
    paciente: normalizeText(payload?.paciente),
    horarioConsulta: normalizeText(payload?.horarioConsulta),
    localEspera: normalizeText(payload?.localEspera),
    cidadeDestino: normalizeText(payload?.cidadeDestino),
    horarioSaida: normalizeText(payload?.horarioSaida),
    motorista: normalizeText(payload?.motorista),
    veiculo: normalizeText(payload?.veiculo),
    placa: normalizeText(payload?.placa),
    kmPercorridos: Number(payload?.kmPercorridos),
  };

  const invalidFields = Object.entries(data)
    .filter(([key, value]) => {
      if (key === 'kmPercorridos') {
        return Number.isNaN(value) || value < 0;
      }

      return value.length === 0;
    })
    .map(([key]) => key);

  if (invalidFields.length > 0) {
    return {
      error: `Campos invalidos: ${invalidFields.join(', ')}`,
    };
  }

  return { data };
}

async function listTravels() {
  await ensureSchema();

  const result = await query(
    `
      SELECT
        id,
        data,
        paciente,
        horario_consulta,
        local_espera,
        cidade_destino,
        horario_saida,
        motorista,
        veiculo,
        placa,
        km_percorridos
      FROM travels
      ORDER BY data DESC, created_at DESC
    `,
  );

  return result.rows.map(formatTravel);
}

async function createTravel(payload) {
  await ensureSchema();

  const result = await query(
    `
      INSERT INTO travels (
        id,
        data,
        paciente,
        horario_consulta,
        local_espera,
        cidade_destino,
        horario_saida,
        motorista,
        veiculo,
        placa,
        km_percorridos
      )
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
      RETURNING
        id,
        data,
        paciente,
        horario_consulta,
        local_espera,
        cidade_destino,
        horario_saida,
        motorista,
        veiculo,
        placa,
        km_percorridos
    `,
    [
      randomUUID(),
      payload.data,
      payload.paciente,
      payload.horarioConsulta,
      payload.localEspera,
      payload.cidadeDestino,
      payload.horarioSaida,
      payload.motorista,
      payload.veiculo,
      payload.placa,
      payload.kmPercorridos,
    ],
  );

  return formatTravel(result.rows[0]);
}

async function updateTravel(id, payload) {
  await ensureSchema();

  const result = await query(
    `
      UPDATE travels
      SET
        data = $2,
        paciente = $3,
        horario_consulta = $4,
        local_espera = $5,
        cidade_destino = $6,
        horario_saida = $7,
        motorista = $8,
        veiculo = $9,
        placa = $10,
        km_percorridos = $11
      WHERE id = $1
      RETURNING
        id,
        data,
        paciente,
        horario_consulta,
        local_espera,
        cidade_destino,
        horario_saida,
        motorista,
        veiculo,
        placa,
        km_percorridos
    `,
    [
      id,
      payload.data,
      payload.paciente,
      payload.horarioConsulta,
      payload.localEspera,
      payload.cidadeDestino,
      payload.horarioSaida,
      payload.motorista,
      payload.veiculo,
      payload.placa,
      payload.kmPercorridos,
    ],
  );

  return result.rows[0] ? formatTravel(result.rows[0]) : null;
}

async function deleteTravel(id) {
  await ensureSchema();

  const result = await query('DELETE FROM travels WHERE id = $1', [id]);
  return result.rowCount > 0;
}

function logServerError(error) {
  console.error('[api]', error);
}

export async function handleTravelsRequest(req, res) {
  if (req.method === 'OPTIONS') {
    return sendEmpty(res);
  }

  try {
    if (req.method === 'GET') {
      const travels = await listTravels();
      return sendJson(res, 200, travels);
    }

    if (req.method === 'POST') {
      const payload = await readJsonBody(req);
      const validation = validateTravel(payload);

      if (validation.error) {
        return sendJson(res, 400, { error: validation.error });
      }

      const createdTravel = await createTravel(validation.data);
      return sendJson(res, 201, createdTravel);
    }

    return sendJson(res, 405, { error: 'Metodo nao permitido.' });
  } catch (error) {
    logServerError(error);
    return sendJson(res, 500, { error: 'Falha ao acessar o banco de dados.' });
  }
}

export async function handleTravelByIdRequest(req, res, id) {
  if (req.method === 'OPTIONS') {
    return sendEmpty(res);
  }

  try {
    if (req.method === 'DELETE') {
      const deleted = await deleteTravel(id);

      if (!deleted) {
        return sendJson(res, 404, { error: 'Registro nao encontrado.' });
      }

      return sendEmpty(res);
    }

    if (req.method === 'PUT' || req.method === 'PATCH') {
      const payload = await readJsonBody(req);
      const validation = validateTravel(payload);

      if (validation.error) {
        return sendJson(res, 400, { error: validation.error });
      }

      const updatedTravel = await updateTravel(id, validation.data);

      if (!updatedTravel) {
        return sendJson(res, 404, { error: 'Registro nao encontrado.' });
      }

      return sendJson(res, 200, updatedTravel);
    }

    return sendJson(res, 405, { error: 'Metodo nao permitido.' });
  } catch (error) {
    logServerError(error);
    return sendJson(res, 500, { error: 'Falha ao processar o registro.' });
  }
}
