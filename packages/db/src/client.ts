// ============================================
// Database Client — knowledge-os-varun
// Uses pg with connection pooling and pgvector
// ============================================

import { Pool, type PoolConfig, type QueryResult } from 'pg';
import { env } from '@knowledge-os-varun/config';

let pool: Pool | null = null;

/** Get or create the connection pool */
export function getPool(): Pool {
  if (!pool) {
    // Use connection string URL (supports Neon Postgres with SSL)
    const config: PoolConfig = {
      connectionString: env.database.url,
      max: env.database.maxConnections,
      idleTimeoutMillis: 30000,
      connectionTimeoutMillis: 10000,
      ssl: env.database.url.includes('neon.tech') ? { rejectUnauthorized: false } : undefined,
    };

    pool = new Pool(config);

    pool.on('error', (err) => {
      console.error('[DB] Unexpected pool error:', err);
    });

    pool.on('connect', async (client) => {
      // Register pgvector type on each new connection
      await client.query('SET search_path TO public');
    });
  }

  return pool;
}

/** Execute a parameterized query */
export async function query<T extends Record<string, unknown> = Record<string, unknown>>(
  text: string,
  params?: unknown[]
): Promise<QueryResult<T>> {
  const pool = getPool();
  const start = Date.now();
  const result = await pool.query<T>(text, params);
  const duration = Date.now() - start;

  if (env.isDev && duration > 100) {
    console.warn(`[DB] Slow query (${duration}ms):`, text.slice(0, 100));
  }

  return result;
}

/** Execute a query and return the first row or null */
export async function queryOne<T extends Record<string, unknown> = Record<string, unknown>>(
  text: string,
  params?: unknown[]
): Promise<T | null> {
  const result = await query<T>(text, params);
  return result.rows[0] ?? null;
}

/** Execute a query and return all rows */
export async function queryMany<T extends Record<string, unknown> = Record<string, unknown>>(
  text: string,
  params?: unknown[]
): Promise<T[]> {
  const result = await query<T>(text, params);
  return result.rows;
}

/** Run a transaction with automatic rollback on error */
export async function transaction<T>(
  fn: (query: (text: string, params?: unknown[]) => Promise<QueryResult>) => Promise<T>
): Promise<T> {
  const pool = getPool();
  const client = await pool.connect();

  try {
    await client.query('BEGIN');
    const result = await fn((text, params) => client.query(text, params));
    await client.query('COMMIT');
    return result;
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

/** Check database health */
export async function healthCheck(): Promise<boolean> {
  try {
    const result = await query('SELECT 1 as ok');
    return result.rows.length > 0;
  } catch {
    return false;
  }
}

/** Gracefully close the pool */
export async function closePool(): Promise<void> {
  if (pool) {
    await pool.end();
    pool = null;
  }
}

/** Vector similarity search helper */
export async function vectorSearch(
  embedding: number[],
  limit: number = 20,
  workspaceId: string,
  scope?: string
): Promise<Array<Record<string, unknown>>> {
  const vectorStr = `[${embedding.join(',')}]`;

  let scopeFilter = '';
  const params: unknown[] = [vectorStr, workspaceId, limit];

  if (scope) {
    scopeFilter = 'AND d.scope = $4';
    params.push(scope);
  }

  const sql = `
    SELECT
      c.id as chunk_id,
      c.document_id,
      c.content,
      c.parent_chunk_id,
      c.metadata as chunk_metadata,
      d.title as document_title,
      d.source_type,
      d.trust_level,
      d.freshness_score,
      d.url,
      e.vector <=> $1::vector as distance
    FROM embeddings e
    JOIN chunks c ON c.id = e.chunk_id
    JOIN documents d ON d.id = c.document_id
    WHERE d.workspace_id = $2
      AND d.status = 'indexed'
      ${scopeFilter}
    ORDER BY e.vector <=> $1::vector
    LIMIT $3
  `;

  return queryMany(sql, params);
}

/** Full-text keyword search helper */
export async function keywordSearch(
  searchQuery: string,
  limit: number = 20,
  workspaceId: string,
  scope?: string
): Promise<Array<Record<string, unknown>>> {
  let scopeFilter = '';
  const params: unknown[] = [searchQuery, workspaceId, limit];

  if (scope) {
    scopeFilter = 'AND d.scope = $4';
    params.push(scope);
  }

  const sql = `
    SELECT
      c.id as chunk_id,
      c.document_id,
      c.content,
      c.parent_chunk_id,
      c.metadata as chunk_metadata,
      d.title as document_title,
      d.source_type,
      d.trust_level,
      d.freshness_score,
      d.url,
      ts_rank_cd(to_tsvector('english', c.content), websearch_to_tsquery('english', $1)) as rank
    FROM chunks c
    JOIN documents d ON d.id = c.document_id
    WHERE d.workspace_id = $2
      AND d.status = 'indexed'
      AND to_tsvector('english', c.content) @@ websearch_to_tsquery('english', $1)
      ${scopeFilter}
    ORDER BY rank DESC
    LIMIT $3
  `;

  return queryMany(sql, params);
}
