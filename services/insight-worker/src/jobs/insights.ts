// ============================================
// Insight Jobs — knowledge-os-varun
// Scheduled analytics and detection jobs
// ============================================

import { query, queryMany } from '@knowledge-os-varun/db';
import { computeFreshnessScore } from '@knowledge-os-varun/utils';

/** Recompute freshness scores for all documents */
export async function computeFreshnessJob(workspaceId: string): Promise<number> {
  const docs = await queryMany<Record<string, unknown>>(
    `SELECT id, last_synced_at FROM documents WHERE workspace_id = $1 AND status = 'indexed'`,
    [workspaceId]
  );

  let updated = 0;
  for (const doc of docs) {
    const score = computeFreshnessScore(new Date(doc.last_synced_at as string));
    await query(
      `UPDATE documents SET freshness_score = $1 WHERE id = $2`,
      [score, doc.id]
    );
    updated++;
  }

  console.log(`[Insight] Updated freshness scores for ${updated} documents`);
  return updated;
}

/** Detect duplicate documents based on checksum similarity */
export async function detectDuplicatesJob(workspaceId: string): Promise<number> {
  const duplicates = await queryMany(
    `SELECT checksum, COUNT(*) as count, array_agg(id) as doc_ids, array_agg(title) as titles
     FROM documents
     WHERE workspace_id = $1 AND status = 'indexed'
     GROUP BY checksum
     HAVING COUNT(*) > 1`,
    [workspaceId]
  );

  console.log(`[Insight] Found ${duplicates.length} duplicate document groups`);
  return duplicates.length;
}

/** Find expert candidates based on authorship and citation metrics */
export async function findExpertsJob(workspaceId: string): Promise<number> {
  // Find users who own the most-cited documents
  const experts = await queryMany(
    `SELECT
       u.id as user_id,
       u.display_name as name,
       COUNT(DISTINCT d.id) as document_count,
       COUNT(DISTINCT cit.id) as citation_count,
       ARRAY_AGG(DISTINCT dec.topic) FILTER (WHERE dec.topic IS NOT NULL) as topics
     FROM users u
     JOIN documents d ON d.owner_user_id = u.id
     LEFT JOIN chunks ch ON ch.document_id = d.id
     LEFT JOIN citations cit ON cit.chunk_id = ch.id
     LEFT JOIN decisions dec ON dec.document_id = d.id
     WHERE u.workspace_id = $1
     GROUP BY u.id
     HAVING COUNT(DISTINCT d.id) >= 1
     ORDER BY citation_count DESC`,
    [workspaceId]
  );

  for (const exp of experts) {
    const docCount = Number(exp.document_count ?? 0);
    const citCount = Number(exp.citation_count ?? 0);
    const authorshipScore = Math.min(1, docCount / 20);
    const citationScore = Math.min(1, citCount / 50);
    const overallScore = authorshipScore * 0.4 + citationScore * 0.6;

    await query(
      `INSERT INTO experts (workspace_id, user_id, name, topics, authorship_score, citation_score, overall_score, document_count)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
       ON CONFLICT (workspace_id, user_id) DO UPDATE SET
         topics = EXCLUDED.topics,
         authorship_score = EXCLUDED.authorship_score,
         citation_score = EXCLUDED.citation_score,
         overall_score = EXCLUDED.overall_score,
         document_count = EXCLUDED.document_count,
         updated_at = NOW()`,
      [workspaceId, exp.user_id, exp.name, exp.topics ?? [], authorshipScore, citationScore, overallScore, docCount]
    );
  }

  console.log(`[Insight] Updated ${experts.length} expert profiles`);
  return experts.length;
}

/** Analyze unanswered questions for gaps */
export async function unansweredAnalysisJob(workspaceId: string): Promise<number> {
  const unanswered = await queryMany(
    `SELECT question_text, ask_count, created_at
     FROM questions
     WHERE workspace_id = $1 AND is_answered = false
     ORDER BY ask_count DESC
     LIMIT 100`,
    [workspaceId]
  );

  console.log(`[Insight] Found ${unanswered.length} unanswered questions`);
  return unanswered.length;
}
