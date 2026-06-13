// ============================================
// Insight Worker Entry — knowledge-os-varun
// Uses Upstash Redis for job queue (polling)
// ============================================

import { getRedis, cache } from '@knowledge-os-varun/db';
import { computeFreshnessJob, detectDuplicatesJob, findExpertsJob, unansweredAnalysisJob } from './jobs/insights.js';

const QUEUE_KEY = 'kos:queue:insight';

async function pollForJobs() {
  const redis = getRedis();

  console.log('📊 Insight worker started (Upstash polling mode)');

  while (true) {
    try {
      const jobData = await redis.lpop<string>(QUEUE_KEY);

      if (jobData) {
        const job = typeof jobData === 'string' ? JSON.parse(jobData) : jobData;
        const { type, workspace_id } = job;

        console.log(`[Insight] Processing: ${type}`);

        try {
          switch (type) {
            case 'compute-freshness':
              await computeFreshnessJob(workspace_id);
              break;
            case 'detect-duplicates':
              await detectDuplicatesJob(workspace_id);
              break;
            case 'find-experts':
              await findExpertsJob(workspace_id);
              break;
            case 'unanswered-analysis':
              await unansweredAnalysisJob(workspace_id);
              break;
            default:
              console.warn(`[Insight] Unknown type: ${type}`);
          }
          await cache.incr('kos:stats:insight_completed');
        } catch (err) {
          console.error(`[Insight] Failed:`, (err as Error).message);
          await cache.incr('kos:stats:insight_failed');
        }
      }

      await new Promise((r) => setTimeout(r, 5000));
    } catch (err) {
      console.error('[Insight] Poll error:', (err as Error).message);
      await new Promise((r) => setTimeout(r, 10000));
    }
  }
}

pollForJobs();

process.on('SIGTERM', () => {
  console.log('🛑 Insight worker shutting down...');
  process.exit(0);
});
