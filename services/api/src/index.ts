// ============================================
// API Entry Point — knowledge-os-varun
// ============================================

import { env } from '@knowledge-os-varun/config';
import { createServer } from './server.js';

async function main() {
  const server = await createServer();

  try {
    await server.listen({ port: env.api.port, host: env.api.host });
    console.log(`\n🧠 Knowledge OS API running at http://${env.api.host}:${env.api.port}`);
    console.log(`📊 Health check: http://localhost:${env.api.port}/api/health\n`);
  } catch (err) {
    server.log.error(err);
    process.exit(1);
  }

  // Graceful shutdown
  for (const signal of ['SIGINT', 'SIGTERM']) {
    process.on(signal, async () => {
      console.log(`\n🛑 Received ${signal}, shutting down...`);
      await server.close();
      process.exit(0);
    });
  }
}

main();
