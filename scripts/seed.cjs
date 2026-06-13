// ============================================
// Database Seeder — knowledge-os-varun
// Inserts demo data for admin dashboard preview
// ============================================

const { Pool } = require('pg');
const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../.env'), override: true });

const pool = new Pool({
  connectionString: process.env.DATABASE_URL_VARUN,
  ssl: { rejectUnauthorized: false },
});

async function seed() {
  const client = await pool.connect();
  console.log('🌱 Seeding demo data...\n');

  try {
    await client.query('BEGIN');

    // 1. Create workspace
    const ws = await client.query(
      `INSERT INTO workspaces (slack_team_id, name, domain, settings)
       VALUES ('T0DEMO123', 'Knowledge OS Demo', 'knowledge-os-demo.slack.com', '{"auto_answer": false}')
       ON CONFLICT (slack_team_id) DO UPDATE SET name = 'Knowledge OS Demo'
       RETURNING id`
    );
    const wsId = ws.rows[0].id;
    console.log(`✅ Workspace: ${wsId}`);

    // 2. Create users
    const users = [
      ['U001', 'Sarah Chen', 'sarah@demo.com', 'admin'],
      ['U002', 'Alex Kim', 'alex@demo.com', 'member'],
      ['U003', 'Varun M', 'varun@demo.com', 'admin'],
      ['U004', 'Maria G', 'maria@demo.com', 'member'],
      ['U005', 'Jordan Lee', 'jordan@demo.com', 'member'],
      ['U006', 'David W', 'david@demo.com', 'member'],
    ];

    const userIds = {};
    for (const [slackId, name, email, role] of users) {
      const r = await client.query(
        `INSERT INTO users (workspace_id, slack_user_id, display_name, email, role)
         VALUES ($1, $2, $3, $4, $5)
         ON CONFLICT (workspace_id, slack_user_id) DO UPDATE SET display_name = $3
         RETURNING id`,
        [wsId, slackId, name, email, role]
      );
      userIds[slackId] = r.rows[0].id;
    }
    console.log(`✅ Users: ${Object.keys(userIds).length}`);

    // 3. Create sources
    const sources = [
      ['google_drive', 'Engineering Google Drive', 4, 60],
      ['notion', 'Notion — Product Wiki', 4, 120],
      ['slack_channel', '#engineering Channel', 2, 5],
      ['slack_channel', '#product Channel', 2, 5],
      ['gmail', 'Team Gmail', 3, 180],
      ['url', 'Company Blog', 3, 1440],
    ];

    const sourceIds = [];
    for (const [type, name, trust, interval] of sources) {
      const r = await client.query(
        `INSERT INTO sources (workspace_id, type, name, trust_level, sync_interval_minutes, is_active, last_synced_at)
         VALUES ($1, $2, $3, $4, $5, true, NOW() - interval '${Math.random() * 60} minutes')
         RETURNING id`,
        [wsId, type, name, trust, interval]
      );
      sourceIds.push(r.rows[0].id);
    }
    console.log(`✅ Sources: ${sourceIds.length}`);

    // 4. Create documents
    const docs = [
      ['Deployment Process v3', 'google_drive', 0, 4, 0.95, 'indexed', 3420],
      ['Q3 Product Roadmap', 'notion', 1, 4, 0.88, 'indexed', 5200],
      ['API Design Standards', 'google_drive', 0, 5, 0.32, 'indexed', 8100],
      ['Sprint Retro — Week 24', 'slack_thread', 2, 2, 0.97, 'indexed', 1240],
      ['Onboarding Checklist', 'google_docs', 0, 5, 0.74, 'indexed', 2800],
      ['Kubernetes Migration Plan', 'notion', 1, 4, 1.0, 'processing', 4500],
      ['Security Policy 2024', 'file_upload', 0, 5, 0.45, 'indexed', 6200],
      ['Team OKRs Q3', 'google_docs', 0, 4, 0.82, 'indexed', 1800],
      ['CI/CD Pipeline Guide', 'google_drive', 0, 4, 0.91, 'indexed', 4100],
      ['Database Backup Runbook', 'google_drive', 0, 5, 0.67, 'indexed', 2900],
      ['Incident Response Plan', 'notion', 1, 5, 0.78, 'indexed', 3600],
      ['HR Policy Handbook', 'file_upload', 0, 5, 0.55, 'indexed', 7400],
    ];

    const docIds = [];
    for (const [title, sourceType, srcIdx, trust, freshness, status, words] of docs) {
      const checksum = require('crypto').createHash('sha256').update(title).digest('hex').slice(0, 16);
      const r = await client.query(
        `INSERT INTO documents (workspace_id, source_id, source_type, title, checksum, trust_level, freshness_score, status, word_count, owner_user_id, scope)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, 'org')
         RETURNING id`,
        [wsId, sourceIds[srcIdx], sourceType, title, checksum, trust, freshness, status, words, userIds['U001']]
      );
      docIds.push(r.rows[0].id);
    }
    console.log(`✅ Documents: ${docIds.length}`);

    // 5. Create chunks for each document
    let totalChunks = 0;
    for (const docId of docIds) {
      const numChunks = 3 + Math.floor(Math.random() * 8);
      for (let i = 0; i < numChunks; i++) {
        await client.query(
          `INSERT INTO chunks (document_id, content, chunk_index, start_offset, end_offset, token_count)
           VALUES ($1, $2, $3, $4, $5, $6)`,
          [docId, `Chunk ${i} content for document (demo data — connect real sources for actual content)`, i, i * 500, (i + 1) * 500, 100 + Math.floor(Math.random() * 200)]
        );
        totalChunks++;
      }
    }
    console.log(`✅ Chunks: ${totalChunks}`);

    // 6. Create decisions
    const decisions = [
      ['Infrastructure', 'Migrate all services to Kubernetes by Q4', 'U001', 'active', 0],
      ['Engineering Standards', 'Adopt TypeScript strict mode across all repos', 'U002', 'active', 1],
      ['AI/ML', 'Use Gemini API for all LLM workloads', 'U003', 'active', 2],
      ['API', 'Deprecate legacy REST API by March', 'U005', 'pending', 3],
      ['Database', 'Standardize on PostgreSQL for all new services', 'U004', 'active', 4],
      ['Security', 'Use SSO for all internal tools', 'U006', 'superseded', 5],
    ];

    for (const [topic, text, userId, status, docIdx] of decisions) {
      await client.query(
        `INSERT INTO decisions (workspace_id, document_id, topic, decision_text, owner_user_id, status, tags)
         VALUES ($1, $2, $3, $4, $5, $6, $7)`,
        [wsId, docIds[docIdx], topic, text, userIds[userId], status, [topic.toLowerCase().replace(' ', '-')]]
      );
    }
    console.log(`✅ Decisions: ${decisions.length}`);

    // 7. Create contradictions
    const contras = [
      [0, 8, 'critical', 'Deployment requires approval vs. auto-deploy on merge', 'All production deployments require VP-level approval.', 'Merges to main automatically trigger production deployment.'],
      [8, 4, 'high', 'API rate limit discrepancy (100 vs 500 req/min)', 'Rate limiting: 100 requests per minute per client.', 'Our APIs support up to 500 requests per minute.'],
      [9, 10, 'medium', 'Database backup schedule inconsistency', 'Full backups are taken every 24 hours at 2 AM UTC.', 'Database backups occur every 6 hours.'],
    ];

    for (const [docAIdx, docBIdx, severity, desc, excerptA, excerptB] of contras) {
      // Get first chunk of each doc
      const chunkA = await client.query('SELECT id FROM chunks WHERE document_id = $1 LIMIT 1', [docIds[docAIdx]]);
      const chunkB = await client.query('SELECT id FROM chunks WHERE document_id = $1 LIMIT 1', [docIds[docBIdx]]);
      if (chunkA.rows[0] && chunkB.rows[0]) {
        await client.query(
          `INSERT INTO contradictions (workspace_id, document_a_id, chunk_a_id, document_b_id, chunk_b_id, description, excerpt_a, excerpt_b, severity)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
          [wsId, docIds[docAIdx], chunkA.rows[0].id, docIds[docBIdx], chunkB.rows[0].id, desc, excerptA, excerptB, severity]
        );
      }
    }
    console.log(`✅ Contradictions: ${contras.length}`);

    // 8. Create questions and answers
    const questions = [
      ['How does our deployment process work?', true, 'U001'],
      ['What are our TypeScript standards?', true, 'U002'],
      ['What is the SLA for production incidents?', false, 'U003'],
      ['How to request cloud budget increase?', false, 'U004'],
      ["What's the process for vendor evaluation?", false, 'U005'],
      ['Where is the data retention policy?', false, 'U006'],
      ['How to set up VPN for remote offices?', false, 'U001'],
    ];

    for (const [text, answered, userId] of questions) {
      const normalized = text.toLowerCase().replace(/[?!.]/g, '').trim();
      const q = await client.query(
        `INSERT INTO questions (workspace_id, user_id, question_text, normalized_text, is_answered)
         VALUES ($1, $2, $3, $4, $5) RETURNING id`,
        [wsId, userIds[userId], text, normalized, answered]
      );

      if (answered) {
        await client.query(
          `INSERT INTO answers (question_id, answer_text, confidence_score, model_used, generation_time_ms, chunk_ids_used)
           VALUES ($1, $2, $3, 'gemini-2.5-flash', $4, '{}')`,
          [q.rows[0].id, `Demo answer for: ${text}`, 0.85 + Math.random() * 0.1, 200 + Math.floor(Math.random() * 300)]
        );
      }
    }
    console.log(`✅ Questions: ${questions.length}`);

    // 9. Create experts
    const expertData = [
      ['U001', ['infrastructure', 'kubernetes', 'devops'], 0.94, 47, 312],
      ['U002', ['typescript', 'frontend', 'react'], 0.89, 38, 256],
      ['U003', ['ai-ml', 'gemini', 'rag'], 0.87, 29, 198],
      ['U004', ['database', 'postgresql', 'performance'], 0.82, 34, 187],
      ['U005', ['api-design', 'graphql', 'rest'], 0.78, 22, 145],
      ['U006', ['security', 'auth', 'compliance'], 0.75, 19, 98],
    ];

    for (const [userId, topics, score, docs, cites] of expertData) {
      await client.query(
        `INSERT INTO experts (workspace_id, user_id, name, topics, overall_score, authorship_score, citation_score, document_count)
         VALUES ($1, $2, (SELECT display_name FROM users WHERE id = $3), $4, $5, $6, $7, $8)`,
        [wsId, userIds[userId], userIds[userId], topics, score, score * 0.8, score * 0.6, docs]
      );
    }
    console.log(`✅ Experts: ${expertData.length}`);

    // 10. Create audit logs
    const auditActions = [
      ['U001', 'ask_question', 'retrieval', 'How does deployment work?', 0.92],
      [null, 'ingestion_complete', 'document', 'Deployment Guide v3 indexed (42 chunks)', null],
      ['U002', 'ask_question', 'retrieval', 'What are our TypeScript standards?', 0.88],
      [null, 'sync_completed', 'source', 'Google Drive sync — 14 documents processed', null],
      ['U003', 'submit_feedback', 'answer', 'Marked answer as helpful', null],
      ['U005', 'ask_question', 'retrieval', 'Where is the API deprecation timeline?', 0.45],
      [null, 'contradiction_detected', 'contradiction', 'Deployment approval conflict detected', null],
      ['U004', 'ask_question', 'retrieval', 'What is the DB backup schedule?', 0.71],
      [null, 'freshness_alert', 'document', 'API Standards freshness below 30%', null],
      ['U006', 'ingest_url', 'document', 'Ingested: https://wiki.internal/security-policy', null],
    ];

    for (const [userId, action, resource, detail, confidence] of auditActions) {
      await client.query(
        `INSERT INTO audit_logs (workspace_id, user_id, action, resource_type, question, confidence)
         VALUES ($1, $2, $3, $4, $5, $6)`,
        [wsId, userId ? userIds[userId] : null, action, resource, detail, confidence]
      );
    }
    console.log(`✅ Audit logs: ${auditActions.length}`);

    await client.query('COMMIT');
    console.log('\n🎉 Seeding complete!\n');

    // Verify
    const count = await client.query(`
      SELECT
        (SELECT COUNT(*) FROM workspaces) as workspaces,
        (SELECT COUNT(*) FROM users) as users,
        (SELECT COUNT(*) FROM sources) as sources,
        (SELECT COUNT(*) FROM documents) as documents,
        (SELECT COUNT(*) FROM chunks) as chunks,
        (SELECT COUNT(*) FROM decisions) as decisions,
        (SELECT COUNT(*) FROM contradictions) as contradictions,
        (SELECT COUNT(*) FROM questions) as questions,
        (SELECT COUNT(*) FROM experts) as experts,
        (SELECT COUNT(*) FROM audit_logs) as audit_logs
    `);
    console.log('📊 Database summary:', count.rows[0]);

  } catch (err) {
    await client.query('ROLLBACK');
    console.error('❌ Seeding failed:', err.message);
    console.error(err.stack);
  } finally {
    client.release();
    await pool.end();
  }
}

seed();
