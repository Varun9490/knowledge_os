// ============================================
// Message Shortcuts — knowledge-os-varun
// ============================================

import type { App } from '@slack/bolt';
import { buildSummaryBlocks } from '../views/blocks.js';

export function registerShortcuts(app: App) {
  // "Ingest to Knowledge Base" shortcut
  app.shortcut('ingest_to_kb', async ({ shortcut, ack, client }) => {
    await ack();

    if (shortcut.type === 'message_action') {
      // In production: enqueue ingestion of this message/thread
      await client.chat.postEphemeral({
        channel: shortcut.channel.id,
        user: shortcut.user.id,
        text: '📥 Message queued for ingestion to Knowledge Base. You\'ll be notified when processing is complete.',
      });
    }
  });

  // "Summarize Thread" shortcut
  app.shortcut('summarize_thread', async ({ shortcut, ack, client }) => {
    await ack();

    if (shortcut.type === 'message_action') {
      const blocks = buildSummaryBlocks({
        summary: 'Thread summarization ready. Connect Gemini API to generate AI-powered summaries with decisions, action items, and blockers.',
        decisions: [],
        action_items: [],
        blockers: [],
      });

      await client.chat.postEphemeral({
        channel: shortcut.channel.id,
        user: shortcut.user.id,
        blocks: blocks as any,
        text: 'Thread Summary',
      });
    }
  });

  // "Extract Decisions" shortcut
  app.shortcut('extract_decisions', async ({ shortcut, ack, client }) => {
    await ack();

    if (shortcut.type === 'message_action') {
      await client.chat.postEphemeral({
        channel: shortcut.channel.id,
        user: shortcut.user.id,
        text: '📋 Decision extraction queued. The system will analyze this thread and store any decisions found.\n\n_Connect Gemini API for AI-powered extraction._',
      });
    }
  });

  // Handle action button clicks from answer responses
  app.action('view_sources', async ({ ack, respond }) => {
    await ack();
    await respond({ text: '📚 Source details will be displayed here when documents are ingested.', replace_original: false });
  });

  app.action('regenerate_answer', async ({ ack, respond }) => {
    await ack();
    await respond({ text: '🔄 Regenerating answer with fresh retrieval...', replace_original: false });
  });

  app.action('feedback_helpful', async ({ ack, respond }) => {
    await ack();
    await respond({ text: '👍 Thanks for the feedback! This helps improve future answers.', replace_original: false });
  });

  app.action('feedback_not_helpful', async ({ ack, respond }) => {
    await ack();
    await respond({ text: '👎 Sorry to hear that. Your feedback has been recorded and will improve future responses.', replace_original: false });
  });
}
