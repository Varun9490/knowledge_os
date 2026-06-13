// ============================================
// Slash Command Handlers — knowledge-os-varun
// ============================================

import type { App } from '@slack/bolt';
import { buildAnswerBlocks, buildThinkingBlocks, buildErrorBlocks } from '../views/blocks.js';

/** Parse /kb command into subcommand and args */
function parseKBCommand(text: string): { subcommand: string; args: string } {
  const trimmed = text.trim();
  const spaceIndex = trimmed.indexOf(' ');
  if (spaceIndex === -1) {
    return { subcommand: trimmed.toLowerCase(), args: '' };
  }
  return {
    subcommand: trimmed.slice(0, spaceIndex).toLowerCase(),
    args: trimmed.slice(spaceIndex + 1).trim(),
  };
}

export function registerCommands(app: App) {
  // Main /kb command router
  app.command('/kb', async ({ command, ack, say, respond }) => {
    await ack();

    const { subcommand, args } = parseKBCommand(command.text);

    switch (subcommand) {
      case 'ask': {
        if (!args) {
          await respond({ text: '❓ Please provide a question. Usage: `/kb ask <your question>`' });
          return;
        }

        // Show thinking indicator
        await respond({
          blocks: buildThinkingBlocks(args) as any,
          response_type: 'ephemeral',
        });

        // In production: enqueue retrieval job, then update message
        // For now, return a demo response
        const demoResponse = buildAnswerBlocks({
          answer: `📖 *Answer for:* "${args}"\n\nThe retrieval pipeline is scaffolded and ready. Connect your Gemini API key and ingest documents to enable AI-powered knowledge retrieval.\n\nThe system will use hybrid search (vector + keyword), multi-query rewriting, and reranking to find the best answer grounded in your company's knowledge base.`,
          confidence: 'medium',
          sources: [],
          freshness_note: null,
          is_cached: false,
        });

        await say({ blocks: demoResponse as any, text: 'Knowledge OS Answer' });
        break;
      }

      case 'summarize': {
        await respond({
          text: '📋 Thread summarization is ready. Use this command in a thread to summarize the conversation.\n\n_Connect Gemini API to enable AI-powered summaries._',
        });
        break;
      }

      case 'ingest': {
        if (!args) {
          await respond({ text: '📥 Usage: `/kb ingest <url>` — Ingest a URL into the knowledge base.' });
          return;
        }
        await respond({
          text: `📥 *Ingestion queued:* ${args}\n\nThe document will be fetched, parsed, chunked, and embedded. You'll be notified when processing is complete.`,
        });
        break;
      }

      case 'sources': {
        await respond({
          text: '📂 *Connected Sources:*\n\n_No sources connected yet. Use the admin dashboard to add data source connectors._\n\n🔗 Admin Console: `http://localhost:5173`',
        });
        break;
      }

      case 'decisions': {
        await respond({
          text: '📋 *Recent Decisions:*\n\n_No decisions extracted yet. Ingest documents or use `/kb summarize` in a thread to extract decisions._',
        });
        break;
      }

      case 'compare': {
        if (!args) {
          await respond({ text: '🔍 Usage: `/kb compare <topic>` — Compare information across sources.' });
          return;
        }
        await respond({
          text: `🔍 *Cross-source comparison for:* "${args}"\n\n_This feature searches across all connected sources and highlights agreements and contradictions._`,
        });
        break;
      }

      case 'expert': {
        if (!args) {
          await respond({ text: '🧑‍🔬 Usage: `/kb expert <topic>` — Find the domain expert for a topic.' });
          return;
        }
        await respond({
          text: `🧑‍🔬 *Expert Finder for:* "${args}"\n\n_The system analyzes authorship, contributions, and citations to identify domain experts. Ingest more documents to improve accuracy._`,
        });
        break;
      }

      case 'timeline': {
        if (!args) {
          await respond({ text: '📅 Usage: `/kb timeline <project>` — View project decision timeline.' });
          return;
        }
        await respond({
          text: `📅 *Timeline for:* "${args}"\n\n_This feature builds a chronological view of decisions, updates, and milestones related to a project._`,
        });
        break;
      }

      default: {
        await respond({
          blocks: buildErrorBlocks(
            `Unknown subcommand: \`${subcommand}\`\n\n*Available commands:*\n` +
            '• `/kb ask <question>` — Ask a knowledge question\n' +
            '• `/kb summarize` — Summarize current thread\n' +
            '• `/kb ingest <url>` — Ingest a URL\n' +
            '• `/kb sources` — List connected sources\n' +
            '• `/kb decisions` — Show recent decisions\n' +
            '• `/kb compare <topic>` — Compare across sources\n' +
            '• `/kb expert <topic>` — Find domain expert\n' +
            '• `/kb timeline <project>` — Project timeline'
          ) as any,
        });
      }
    }
  });
}
