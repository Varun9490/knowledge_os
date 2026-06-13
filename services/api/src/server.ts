// ============================================
// Fastify Server — knowledge-os-varun
// ============================================

import Fastify from 'fastify';
import cors from '@fastify/cors';
import { env } from '@knowledge-os-varun/config';
import { healthCheck, cache } from '@knowledge-os-varun/db';
import { generateRequestId } from '@knowledge-os-varun/utils';
import { registerDocumentRoutes } from './routes/documents.js';
import { registerSourceRoutes } from './routes/sources.js';
import { registerDecisionRoutes } from './routes/decisions.js';
import { registerAnalyticsRoutes } from './routes/analytics.js';
import { registerAuditRoutes } from './routes/audit.js';
import { registerAskRoutes } from './routes/ask.js';
import { registerFeedbackRoutes } from './routes/feedback.js';
import { registerSettingsRoutes } from './routes/settings.js';

import fastifyMultipart from '@fastify/multipart';

export async function createServer() {
  const server = Fastify({
    logger: {
      level: env.logLevel,
      transport: env.isDev
        ? { target: 'pino-pretty', options: { colorize: true } }
        : undefined,
    },
    genReqId: () => generateRequestId(),
  });

  // Support file uploads up to 50MB
  await server.register(fastifyMultipart, {
    limits: { fileSize: 50 * 1024 * 1024 }
  });

  // CORS for admin dashboard
  await server.register(cors, {
    origin: env.isDev ? true : ['http://localhost:5173'],
    credentials: true,
  });

  // Health check
  server.get('/api/health', async () => {
    const dbHealthy = await healthCheck();
    const redisHealthy = await cache.healthCheck();
    return {
      status: dbHealthy ? 'healthy' : 'degraded',
      timestamp: new Date().toISOString(),
      services: {
        database: dbHealthy ? 'up' : 'down',
        redis: redisHealthy ? 'up' : 'down',
        api: 'up',
      },
    };
  });

  // Register route modules
  await registerDocumentRoutes(server);
  await registerSourceRoutes(server);
  await registerDecisionRoutes(server);
  await registerAnalyticsRoutes(server);
  await registerAuditRoutes(server);
  await registerAskRoutes(server);
  await registerFeedbackRoutes(server);
  await registerSettingsRoutes(server);

  return server;
}
