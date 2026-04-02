import 'dotenv/config';
import { Pool } from 'pg';

let schemaPromise;

function getConnectionString() {
  const connectionString =
    process.env.DATABASE_URL ||
    process.env.POSTGRES_URL ||
    process.env.POSTGRES_PRISMA_URL ||
    process.env.DATABASE_URL_UNPOOLED ||
    process.env.POSTGRES_URL_NON_POOLING;

  if (!connectionString) {
    return connectionString;
  }

  const url = new URL(connectionString);

  if (url.searchParams.get('sslmode') === 'require' && !url.searchParams.has('uselibpqcompat')) {
    url.searchParams.set('uselibpqcompat', 'true');
  }

  return url.toString();
}

export function getPool() {
  const connectionString = getConnectionString();

  if (!connectionString) {
    throw new Error('DATABASE_URL ou POSTGRES_URL nao configurada.');
  }

  if (!globalThis.__dtpPool) {
    globalThis.__dtpPool = new Pool({
      connectionString,
      max: 5,
      ssl: {
        rejectUnauthorized: false,
      },
    });
  }

  return globalThis.__dtpPool;
}

export async function query(text, params) {
  return getPool().query(text, params);
}

export async function ensureSchema() {
  if (!schemaPromise) {
    schemaPromise = query(
      `
        CREATE TABLE IF NOT EXISTS travels (
          id TEXT PRIMARY KEY,
          data DATE NOT NULL,
          paciente TEXT NOT NULL,
          horario_consulta VARCHAR(5) NOT NULL,
          local_espera TEXT NOT NULL,
          cidade_destino TEXT NOT NULL,
          horario_saida VARCHAR(5) NOT NULL,
          motorista TEXT NOT NULL,
          veiculo TEXT NOT NULL,
          placa TEXT NOT NULL,
          km_percorridos NUMERIC(10, 1) NOT NULL CHECK (km_percorridos >= 0),
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        )
      `,
    ).catch(error => {
      schemaPromise = undefined;
      throw error;
    });
  }

  await schemaPromise;
}
