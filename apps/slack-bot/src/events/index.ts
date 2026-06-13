// ============================================
// Event Handlers — knowledge-os-varun
// ============================================

import type { App } from '@slack/bolt';
import { buildAnswerBlocks } from '../views/blocks.js';
import { env } from '@knowledge-os-varun/config';

export function registerEvents(app: App) {
  async function handleFiles(event: any, say: any): Promise<boolean> {
    if (!event.files || event.files.length === 0) return false;
    
    await say({ thread_ts: event.ts, text: `⏳ Processing ${event.files.length} file(s)...` });

    for (const file of event.files) {
      try {
        let fileRes = await fetch(file.url_private_download, {
          headers: { Authorization: `Bearer ${env.slack.botToken}` },
          redirect: 'manual'
        });

        if (fileRes.status === 301 || fileRes.status === 302 || fileRes.status === 307 || fileRes.status === 308) {
          const redirectUrl = fileRes.headers.get('location');
          if (redirectUrl) {
            fileRes = await fetch(redirectUrl);
          }
        }

        if (!fileRes.ok) {
          throw new Error(`Failed to download file from Slack: ${fileRes.status} ${fileRes.statusText}`);
        }

        const buffer = await fileRes.arrayBuffer();

        const formData = new FormData();
        const blob = new Blob([buffer], { type: file.mimetype });
        formData.append('file', blob, file.name);

        const apiRes = await fetch('http://localhost:3001/api/documents/upload', {
          method: 'POST',
          body: formData as any
        });

        if (apiRes.ok) {
          await say({ thread_ts: event.ts, text: `✅ Successfully ingested document: *${file.name}*` });
        } else {
          const errText = await apiRes.text();
          await say({ thread_ts: event.ts, text: `❌ Failed to ingest *${file.name}*: ${errText}` });
        }
      } catch (err: any) {
        console.error("File upload error:", err);
        await say({ thread_ts: event.ts, text: `❌ Failed to process *${file.name}*` });
      }
    }
    return true;
  }

  async function handleQuestion(event: any, say: any) {
    if (await handleFiles(event, say)) return;
    if (!event.text) return; // Ignore events without text (like message_changed)
    
    const question = event.text.replace(/<@[A-Z0-9]+>/g, '').trim();

    if (!question) {
      await say({
        thread_ts: event.ts,
        text: '👋 Hi! Ask me a question about your company knowledge. Example: `@KnowledgeOS How does our deployment process work?`',
      });
      return;
    }

    try {
      // Show thinking indicator
      const { buildThinkingBlocks, buildErrorBlocks } = await import('../views/blocks.js');
      
      const msg = await say({
        thread_ts: event.ts,
        blocks: buildThinkingBlocks(question) as any,
        text: 'Thinking...'
      });

      // Call internal API
      const response = await fetch('http://localhost:3001/api/ask', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          question,
          workspace_id: '00000000-0000-0000-0000-000000000000', // Use default workspace UUID
          user_id: event.user,
          channel_id: event.channel,
          scope: 'org',
        }),
      });

      const result: any = await response.json();

      if (!result.success) {
        await app.client.chat.update({
          channel: msg.channel as string,
          ts: msg.ts as string,
          blocks: buildErrorBlocks(result.error || 'Failed to process request') as any,
          text: 'Error processing request',
        });
        return;
      }

      // Update message with actual answer
      const blocks = buildAnswerBlocks(result.data);
      await app.client.chat.update({
        channel: msg.channel as string,
        ts: msg.ts as string,
        blocks: blocks as any,
        text: 'Knowledge OS Answer',
      });

    } catch (err) {
      console.error('Error sending message:', err);
      await say({ thread_ts: event.ts, text: '❌ Sorry, I encountered an error. Please ensure I have the `chat:write` scope in the Slack Developer Dashboard.' }).catch((e: any) => console.error("Could not send error message either:", e));
    }
  }

  // Handle @KnowledgeOS mentions for Q&A (in public/private channels)
  app.event('app_mention', async ({ event, say }) => {
    await handleQuestion(event, say);
  });

  // Auto-answer suggestions for monitored channels and handle Direct Messages
  app.event('message', async ({ event, say }) => {
    // Ignore bot messages and edited messages
    if ('bot_id' in event && event.bot_id) return;
    if ('subtype' in event && event.subtype === 'message_changed') return;

    if (await handleFiles(event, say)) return;

    // Handle Direct Messages as questions
    if ('channel_type' in event && event.channel_type === 'im') {
      await handleQuestion(event, say);
      return;
    }

    // Auto-answer suggestions for public channels
    // Placeholder: only trigger on messages that end with ?
    if ('text' in event && event.text?.endsWith('?')) {
      // In production: check if we have high-confidence answer
      // For now, this is a no-op to avoid spam
    }
  });
}
