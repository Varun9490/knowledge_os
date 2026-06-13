// ============================================
// Feedback Routes — knowledge-os-varun
// ============================================

import type { FastifyInstance } from 'fastify';
import { queryOne } from '@knowledge-os-varun/db';

export async function registerFeedbackRoutes(server: FastifyInstance) {
  server.post('/api/feedback', async (request, reply) => {
    const { answer_id, user_id, type, comment } = request.body as Record<string, string>;

    if (!answer_id || !user_id || !type) {
      return reply.status(400).send({ success: false, error: 'answer_id, user_id, and type are required' });
    }

    const validTypes = ['helpful', 'not_helpful', 'outdated', 'incorrect_citation'];
    if (!validTypes.includes(type)) {
      return reply.status(400).send({ success: false, error: `Invalid feedback type. Use: ${validTypes.join(', ')}` });
    }

    const result = await queryOne(
      `INSERT INTO feedback (answer_id, user_id, type, comment)
       VALUES ($1, $2, $3, $4)
       RETURNING *`,
      [answer_id, user_id, type, comment || null]
    );

    return { success: true, data: result };
  });
}
