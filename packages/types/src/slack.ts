// ============================================
// Slack-specific Types — knowledge-os-varun
// ============================================

/** Slack slash command payload */
export interface SlackCommandPayload {
  command: string;
  text: string;
  user_id: string;
  user_name: string;
  channel_id: string;
  channel_name: string;
  team_id: string;
  team_domain: string;
  trigger_id: string;
  response_url: string;
}

/** Parsed KB command with subcommand */
export interface KBCommand {
  subcommand: 'ask' | 'summarize' | 'ingest' | 'sources' | 'decisions' | 'compare' | 'expert' | 'timeline';
  args: string;
  raw: string;
}

/** Slack Block Kit answer response */
export interface SlackAnswerResponse {
  answer: string;
  confidence: 'high' | 'medium' | 'low';
  sources: SlackSourceReference[];
  freshness_note: string | null;
  is_cached: boolean;
}

export interface SlackSourceReference {
  title: string;
  url: string | null;
  source_type: string;
  trust_level: number;
  last_updated: string;
  excerpt: string;
}

/** Thread summary result */
export interface ThreadSummaryResult {
  summary: string;
  decisions: string[];
  action_items: string[];
  blockers: string[];
  risks: string[];
  participant_count: number;
  message_count: number;
}

/** Slack message shortcut types */
export type ShortcutType = 'ingest_to_kb' | 'summarize_thread' | 'extract_decisions';
