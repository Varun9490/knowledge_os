// ============================================
// Source Routes — knowledge-os-varun
// ============================================

import type { FastifyInstance } from 'fastify';
import { queryMany, queryOne, query } from '@knowledge-os-varun/db';

export async function registerSourceRoutes(server: FastifyInstance) {
  // List all sources
  server.get('/api/sources', async () => {
    const rows = await queryMany(
      `SELECT s.*,
        (SELECT COUNT(*) FROM documents d WHERE d.source_id = s.id) as document_count,
        (SELECT COUNT(*) FROM source_sync_jobs j WHERE j.source_id = s.id AND j.status = 'running') as active_jobs
       FROM sources s
       ORDER BY s.updated_at DESC`
    );
    return { success: true, data: rows };
  });

  // Add new source
  server.post('/api/sources', async (request, reply) => {
    const { workspace_id, type, name, config = {}, trust_level = 3, sync_interval_minutes = 60 } =
      request.body as Record<string, unknown>;

    if (!workspace_id || !type || !name) {
      return reply.status(400).send({ success: false, error: 'workspace_id, type, and name are required' });
    }

    const result = await queryOne(
      `INSERT INTO sources (workspace_id, type, name, config, trust_level, sync_interval_minutes)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING *`,
      [workspace_id, type, name, JSON.stringify(config), trust_level, sync_interval_minutes]
    );

    return { success: true, data: result };
  });

  // Trigger source sync
  server.post('/api/sources/:id/sync', async (request) => {
    const { id } = request.params as { id: string };

    const job = await queryOne(
      `INSERT INTO source_sync_jobs (source_id, status)
       VALUES ($1, 'pending')
       RETURNING *`,
      [id]
    );

    // In production: enqueue BullMQ sync job
    return { success: true, data: { message: 'Sync job queued', job } };
  });

  // Get sync job history for a source
  server.get('/api/sources/:id/jobs', async (request) => {
    const { id } = request.params as { id: string };
    const rows = await queryMany(
      `SELECT * FROM source_sync_jobs
       WHERE source_id = $1
       ORDER BY started_at DESC
       LIMIT 50`,
      [id]
    );
    return { success: true, data: rows };
  });
}
