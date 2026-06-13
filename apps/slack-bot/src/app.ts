// ============================================
// Slack Bolt App — knowledge-os-varun
// Socket Mode for local dev, Events API for prod
// ============================================

import { App, LogLevel } from '@slack/bolt';
import { env } from '@knowledge-os-varun/config';
import { registerCommands } from './commands/index.js';
import { registerEvents } from './events/index.js';
import { registerShortcuts } from './shortcuts/index.js';

export function createSlackApp(): App {
  const app = new App({
    token: env.slack.botToken,
    appToken: env.slack.appToken,
    signingSecret: env.slack.signingSecret,
    socketMode: env.isDev,
    logLevel: env.isDev ? LogLevel.DEBUG : LogLevel.INFO,
  });

  // Register all handlers
  registerCommands(app);
  registerEvents(app);
  registerShortcuts(app);

  // Global error handler to prevent crashes
  app.error(async (error) => {
    console.error('Slack Bot Error:', error);
  });

  return app;
}
