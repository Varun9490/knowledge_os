// ============================================
// Slack Bot Entry Point — knowledge-os-varun
// ============================================

import { createSlackApp } from './app.js';

async function main() {
  const app = createSlackApp();

  const port = Number(process.env.PORT) || 3000;
  await app.start(port);
  console.log('\n🤖 Knowledge OS Slack Bot is running!');
  console.log('📡 Socket Mode connected\n');

  // Graceful shutdown
  for (const signal of ['SIGINT', 'SIGTERM']) {
    process.on(signal, async () => {
      console.log(`\n🛑 Received ${signal}, shutting down Slack bot...`);
      await app.stop();
      process.exit(0);
    });
  }
}

main().catch((err) => {
  console.error('Failed to start Slack bot:', err);
  process.exit(1);
});
