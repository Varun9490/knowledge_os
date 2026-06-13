// ============================================
// Decision Routes — knowledge-os-varun
// ============================================

import type { FastifyInstance } from 'fastify';
import { queryMany, queryOne } from '@knowledge-os-varun/db';

export async function registerDecisionRoutes(server: FastifyInstance) {
  // List decisions with filters
  server.get('/api/decisions', async (request) => {
    const { status, topic, page = 1, per_page = 20 } = request.query as Record<string, string>;
    const offset = (Number(page) - 1) * Number(per_page);

    let where = 'WHERE 1=1';
    const params: unknown[] = [];
    let idx = 1;

    if (status) { where += ` AND d.status = $${idx++}`; params.push(status); }
    if (topic) { where += ` AND d.topic ILIKE $${idx++}`; params.push(`%${topic}%`); }

    const rows = await queryMany(
      `SELECT d.*, doc.title as document_title
       FROM decisions d
       LEFT JOIN documents doc ON doc.id = d.document_id
       ${where}
       ORDER BY d.decided_at DESC
       LIMIT $${idx++} OFFSET $${idx++}`,
      [...params, Number(per_page), offset]
    );

    return { success: true, data: rows };
  });

  // Get single decision
  server.get('/api/decisions/:id', async (request, reply) => {
    const { id } = request.params as { id: string };
    const decision = await queryOne(
      `SELECT d.*, doc.title as document_title
       FROM decisions d
       LEFT JOIN documents doc ON doc.id = d.document_id
       WHERE d.id = $1`,
      [id]
    );

    if (!decision) {
      return reply.status(404).send({ success: false, error: 'Decision not found' });
    }

    return { success: true, data: decision };
  });
}
