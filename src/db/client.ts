import { Pool } from 'pg';
import { drizzle, type NodePgDatabase } from 'drizzle-orm/node-postgres';
import { getConnectionString } from '@netlify/database';
import * as schema from './schema';

const DEFAULT_DATABASE_URL = 'postgresql://postgres:postgres@127.0.0.1:5433/api_intelligence_hub';

declare global {
  var __aihPgPool: Pool | undefined;
  var __aihPgPoolUrl: string | undefined;
  var __aihDb: NodePgDatabase<typeof schema> | undefined;
}

export function getDatabaseUrl(): string {
  try {
    const fromNetlify = getConnectionString();
    if (fromNetlify) return fromNetlify;
  } catch {
    // Outside Netlify runtime or local development
  }
  const netlifyEnv = (
    globalThis as { Netlify?: { env?: { get?: (k: string) => string | undefined } } }
  ).Netlify?.env;
  const envUrl =
    netlifyEnv?.get?.('NETLIFY_DB_URL') ||
    process.env.NETLIFY_DB_URL ||
    netlifyEnv?.get?.('NETLIFY_DATABASE_URL') ||
    process.env.NETLIFY_DATABASE_URL ||
    process.env.DATABASE_URL;
  if (envUrl) return envUrl;
  return DEFAULT_DATABASE_URL;
}

function isLocalDatabaseUrl(url: string): boolean {
  return url.includes('127.0.0.1') || url.includes('localhost');
}

export function getPool(): Pool {
  const connectionString = getDatabaseUrl();
  if (!globalThis.__aihPgPool || globalThis.__aihPgPoolUrl !== connectionString) {
    const isLocal = isLocalDatabaseUrl(connectionString);
    globalThis.__aihPgPool = new Pool({
      connectionString,
      max: isLocal ? 12 : 5,
      idleTimeoutMillis: 30000,
      connectionTimeoutMillis: 15000,
      ssl: isLocal ? undefined : { rejectUnauthorized: false },
    });
    globalThis.__aihPgPoolUrl = connectionString;
    globalThis.__aihDb = undefined;
  }
  return globalThis.__aihPgPool;
}

export function getDb(): NodePgDatabase<typeof schema> {
  const pool = getPool();
  if (!globalThis.__aihDb) {
    globalThis.__aihDb = drizzle(pool, { schema });
  }
  return globalThis.__aihDb;
}

export const db: NodePgDatabase<typeof schema> = new Proxy({} as NodePgDatabase<typeof schema>, {
  get(_target, prop, receiver) {
    const instance = getDb();
    const value = Reflect.get(instance, prop, receiver);
    return typeof value === 'function' ? value.bind(instance) : value;
  },
});

export type AppDatabase = NodePgDatabase<typeof schema>;
