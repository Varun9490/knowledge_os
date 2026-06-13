// ============================================
// Slack Block Kit Views — knowledge-os-varun
// Builders for rich Slack message responses
// ============================================

import type { SlackAnswerResponse } from '@knowledge-os-varun/types';
import { TRUST_LABELS } from '@knowledge-os-varun/config';

/** Build a rich answer response with citations and action buttons */
export function buildAnswerBlocks(response: SlackAnswerResponse) {
  const confidenceEmoji =
    response.confidence === 'high' ? '🟢' :
    response.confidence === 'medium' ? '🟡' : '🔴';

  const blocks: Record<string, unknown>[] = [
    {
      type: 'section',
      text: {
        type: 'mrkdwn',
        text: response.answer,
      },
    },
    { type: 'divider' },
    {
      type: 'context',
      elements: [
        {
          type: 'mrkdwn',
          text: `${confidenceEmoji} *Confidence:* ${response.confidence}${response.is_cached ? ' · 📦 Cached' : ''}`,
        },
      ],
    },
  ];

  // Sources section
  if (response.sources.length > 0) {
    const sourceLines = response.sources.map((s, i) => {
      const trustLabel = TRUST_LABELS[s.trust_level] ?? 'Unknown';
      const link = s.url ? `<${s.url}|${s.title}>` : s.title;
      return `${i + 1}. ${link} — _${trustLabel}_ (${s.source_type})`;
    });

    blocks.push({
      type: 'section',
      text: {
        type: 'mrkdwn',
        text: `📚 *Sources:*\n${sourceLines.join('\n')}`,
      },
    });
  }

  // Freshness warning
  if (response.freshness_note) {
    blocks.push({
      type: 'context',
      elements: [
        {
          type: 'mrkdwn',
          text: `⏰ ${response.freshness_note}`,
        },
      ],
    });
  }

  // Action buttons
  blocks.push({
    type: 'actions',
    elements: [
      {
        type: 'button',
        text: { type: 'plain_text', text: '📄 View Sources' },
        action_id: 'view_sources',
        style: 'primary',
      },
      {
        type: 'button',
        text: { type: 'plain_text', text: '🔄 Regenerate' },
        action_id: 'regenerate_answer',
      },
      {
        type: 'button',
        text: { type: 'plain_text', text: '👍 Helpful' },
        action_id: 'feedback_helpful',
      },
      {
        type: 'button',
        text: { type: 'plain_text', text: '👎 Not Helpful' },
        action_id: 'feedback_not_helpful',
      },
    ],
  });

  return blocks;
}

/** Build a loading/thinking indicator */
export function buildThinkingBlocks(question: string) {
  return [
    {
      type: 'section',
      text: {
        type: 'mrkdwn',
        text: `🧠 *Searching knowledge base...*\n> ${question}`,
      },
    },
  ];
}

/** Build a thread summary response */
export function buildSummaryBlocks(summary: {
  summary: string;
  decisions: string[];
  action_items: string[];
  blockers: string[];
}) {
  const blocks: Record<string, unknown>[] = [
    {
      type: 'header',
      text: { type: 'plain_text', text: '📋 Thread Summary' },
    },
    {
      type: 'section',
      text: { type: 'mrkdwn', text: summary.summary },
    },
  ];

  if (summary.decisions.length > 0) {
    blocks.push({
      type: 'section',
      text: {
        type: 'mrkdwn',
        text: `✅ *Decisions:*\n${summary.decisions.map((d) => `• ${d}`).join('\n')}`,
      },
    });
  }

  if (summary.action_items.length > 0) {
    blocks.push({
      type: 'section',
      text: {
        type: 'mrkdwn',
        text: `📌 *Action Items:*\n${summary.action_items.map((a) => `• ${a}`).join('\n')}`,
      },
    });
  }

  if (summary.blockers.length > 0) {
    blocks.push({
      type: 'section',
      text: {
        type: 'mrkdwn',
        text: `🚫 *Blockers:*\n${summary.blockers.map((b) => `• ${b}`).join('\n')}`,
      },
    });
  }

  return blocks;
}

/** Build an error response */
export function buildErrorBlocks(message: string) {
  return [
    {
      type: 'section',
      text: {
        type: 'mrkdwn',
        text: `❌ *Error:* ${message}`,
      },
    },
  ];
}
