// ============================================
// Ingestion Worker Entry — knowledge-os-varun
// Uses Upstash Redis for job queue (polling)
// ============================================

import { getRedis, cache } from '@knowledge-os-varun/db';
import { processIngestionJob } from './processors/ingest.js';

const QUEUE_KEY = 'kos:queue:ingestion';

async function pollForJobs() {
  const redis = getRedis();

  console.log('🔄 Ingestion worker started (Upstash polling mode)');

  while (true) {
    try {
      // Pop a job from the list
      const jobData = await redis.lpop<string>(QUEUE_KEY);

      if (jobData) {
        const job = typeof jobData === 'string' ? JSON.parse(jobData) : jobData;
        console.log(`[Ingestion] Processing job: ${job.type}`);

        try {
          const result = await processIngestionJob({ data: job } as any);
          console.log(`[Ingestion] Job completed:`, result);
          await cache.incr('kos:stats:ingestion_completed');
        } catch (err) {
          console.error(`[Ingestion] Job failed:`, (err as Error).message);
          await cache.incr('kos:stats:ingestion_failed');
        }
      }

      // Wait 2 seconds before polling again
      await new Promise((r) => setTimeout(r, 2000));
    } catch (err) {
      console.error('[Ingestion] Poll error:', (err as Error).message);
      await new Promise((r) => setTimeout(r, 5000));
    }
  }
}

pollForJobs();

// Graceful shutdown
process.on('SIGTERM', () => {
  console.log('🛑 Ingestion worker shutting down...');
  process.exit(0);
});
