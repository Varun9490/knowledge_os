// ============================================
// Settings Routes — knowledge-os-varun
// ============================================

import type { FastifyInstance } from 'fastify';
import { queryOne, query } from '@knowledge-os-varun/db';

export async function registerSettingsRoutes(server: FastifyInstance) {
  // Get workspace settings
  server.get('/api/settings', async (request) => {
    const { workspace_id } = request.query as Record<string, string>;

    const workspace = await queryOne(
      'SELECT * FROM workspaces WHERE id = $1',
      [workspace_id]
    );

    return { success: true, data: workspace };
  });

  // Update workspace settings
  server.put('/api/settings', async (request, reply) => {
    const { workspace_id, settings } = request.body as Record<string, unknown>;

    if (!workspace_id || !settings) {
      return reply.status(400).send({ success: false, error: 'workspace_id and settings are required' });
    }

    const result = await queryOne(
      `UPDATE workspaces SET settings = $2 WHERE id = $1 RETURNING *`,
      [workspace_id, JSON.stringify(settings)]
    );

    return { success: true, data: result };
  });
}
