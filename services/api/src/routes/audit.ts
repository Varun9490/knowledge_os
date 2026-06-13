// ============================================
// Audit Log Routes — knowledge-os-varun
// ============================================

import type { FastifyInstance } from 'fastify';
import { queryMany } from '@knowledge-os-varun/db';

export async function registerAuditRoutes(server: FastifyInstance) {
  server.get('/api/audit-logs', async (request) => {
    const { page = 1, per_page = 50, action, user_id } = request.query as Record<string, string>;
    const offset = (Number(page) - 1) * Number(per_page);

    let where = 'WHERE 1=1';
    const params: unknown[] = [];
    let idx = 1;

    if (action) { where += ` AND a.action = $${idx++}`; params.push(action); }
    if (user_id) { where += ` AND a.user_id = $${idx++}`; params.push(user_id); }

    const rows = await queryMany(
      `SELECT a.*, u.display_name as user_name
       FROM audit_logs a
       LEFT JOIN users u ON u.id = a.user_id
       ${where}
       ORDER BY a.created_at DESC
       LIMIT $${idx++} OFFSET $${idx++}`,
      [...params, Number(per_page), offset]
    );

    return { success: true, data: rows };
  });
}
