// ============================================
// Analytics Routes — knowledge-os-varun
// ============================================

import type { FastifyInstance } from 'fastify';
import { queryOne, queryMany } from '@knowledge-os-varun/db';

export async function registerAnalyticsRoutes(server: FastifyInstance) {
  // Overview dashboard stats
  server.get('/api/analytics/overview', async () => {
    const stats = await queryOne<Record<string, string>>(`
      SELECT
        (SELECT COUNT(*) FROM documents WHERE status = 'indexed') as total_documents,
        (SELECT COUNT(*) FROM chunks) as total_chunks,
        (SELECT COUNT(*) FROM questions) as total_questions,
        (SELECT COUNT(*) FROM answers) as total_answers,
        (SELECT COALESCE(AVG(confidence_score), 0) FROM answers) as avg_confidence,
        (SELECT COUNT(*) FROM sources WHERE is_active = true) as active_sources,
        (SELECT COUNT(*) FROM documents WHERE freshness_score < 0.3) as stale_documents,
        (SELECT COUNT(*) FROM contradictions WHERE is_resolved = false) as contradictions_open
    `);

    const topTopics = await queryMany(`
      SELECT topic, COUNT(*) as count
      FROM decisions
      GROUP BY topic
      ORDER BY count DESC
      LIMIT 10
    `);

    const recentActivity = await queryMany(`
      SELECT action as type, resource_type as description, created_at as timestamp
      FROM audit_logs
      ORDER BY created_at DESC
      LIMIT 20
    `);

    return {
      success: true,
      data: {
        ...stats,
        top_topics: topTopics,
        recent_activity: recentActivity,
      },
    };
  });

  // Most valuable documents
  server.get('/api/analytics/top-docs', async () => {
    const rows = await queryMany(`
      SELECT
        d.id, d.title, d.source_type, d.trust_level, d.freshness_score,
        COUNT(DISTINCT c2.id) as citation_count,
        d.word_count,
        d.last_accessed_at
      FROM documents d
      LEFT JOIN chunks ch ON ch.document_id = d.id
      LEFT JOIN citations c2 ON c2.chunk_id = ch.id
      WHERE d.status = 'indexed'
      GROUP BY d.id
      ORDER BY citation_count DESC
      LIMIT 20
    `);
    return { success: true, data: rows };
  });

  // Unanswered questions
  server.get('/api/questions', async (request) => {
    const { page = 1, per_page = 20 } = request.query as Record<string, string>;
    const offset = (Number(page) - 1) * Number(per_page);

    const rows = await queryMany(
      `SELECT q.*, u.display_name as user_name
       FROM questions q
       LEFT JOIN users u ON u.id = q.user_id
       WHERE q.is_answered = false
       ORDER BY q.ask_count DESC, q.created_at DESC
       LIMIT $1 OFFSET $2`,
      [Number(per_page), offset]
    );
    return { success: true, data: rows };
  });

  // Expert rankings
  server.get('/api/analytics/experts', async () => {
    const rows = await queryMany(`
      SELECT * FROM experts
      ORDER BY overall_score DESC
      LIMIT 50
    `);
    return { success: true, data: rows };
  });

  // Contradictions
  server.get('/api/contradictions', async () => {
    const rows = await queryMany(`
      SELECT
        c.*,
        da.title as document_a_title,
        db.title as document_b_title
      FROM contradictions c
      JOIN documents da ON da.id = c.document_a_id
      JOIN documents db ON db.id = c.document_b_id
      ORDER BY
        CASE c.severity
          WHEN 'critical' THEN 1
          WHEN 'high' THEN 2
          WHEN 'medium' THEN 3
          WHEN 'low' THEN 4
        END,
        c.created_at DESC
      LIMIT 50
    `);
    return { success: true, data: rows };
  });

  // Knowledge heatmap data
  server.get('/api/analytics/heatmap', async () => {
    const rows = await queryMany(`
      SELECT
        DATE_TRUNC('day', q.created_at) as day,
        COUNT(*) as query_count
      FROM questions q
      WHERE q.created_at > NOW() - INTERVAL '30 days'
      GROUP BY day
      ORDER BY day
    `);
    return { success: true, data: rows };
  });
}
