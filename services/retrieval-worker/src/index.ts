// ============================================
// Retrieval Worker Entry — knowledge-os-varun
// Uses Upstash Redis for job queue (polling)
// ============================================

import { getRedis, cache } from '@knowledge-os-varun/db';
import { env } from '@knowledge-os-varun/config';
import { executeRetrievalPipeline } from './pipeline/retrieval.js';

const QUEUE_KEY = 'kos:queue:retrieval';

async function pollForJobs() {
  const redis = getRedis();

  console.log('🔍 Retrieval worker started (Upstash polling mode)');

  while (true) {
    try {
      const jobData = await redis.lpop<string>(QUEUE_KEY);

      if (jobData) {
        const job = typeof jobData === 'string' ? JSON.parse(jobData) : jobData;
        const { question, workspace_id, user_id, channel_id, scope = 'org' } = job;

        console.log(`[Retrieval] Processing: "${question}"`);

        try {
          const result = await executeRetrievalPipeline({
            workspace_id,
            user_id,
            question,
            channel_id,
            scope,
            max_results: env.retrieval.topK,
            include_sources: [],
            exclude_sources: [],
          });

          // Store result in Redis for the API to pick up
          await cache.set(`kos:result:${job.request_id}`, result, 300);
          await cache.incr('kos:stats:retrieval_completed');
          console.log(`[Retrieval] Completed in ${result.total_time_ms}ms`);
        } catch (err) {
          console.error(`[Retrieval] Failed:`, (err as Error).message);
          await cache.incr('kos:stats:retrieval_failed');
        }
      }

      await new Promise((r) => setTimeout(r, 1000));
    } catch (err) {
      console.error('[Retrieval] Poll error:', (err as Error).message);
      await new Promise((r) => setTimeout(r, 5000));
    }
  }
}

pollForJobs();

process.on('SIGTERM', () => {
  console.log('🛑 Retrieval worker shutting down...');
  process.exit(0);
});
