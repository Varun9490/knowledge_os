# 🧠 Knowledge OS _varun

> **Project:** `knowledge-os-varun`  
> A Slack-native Knowledge Operating System that unifies company memory across docs, threads, email, and connected tools — then answers with citations, permissions, and continuous sync.

---

## Overview

Knowledge OS _varun is a Slack-first internal knowledge platform designed to go beyond a simple RAG chatbot.

It helps teams:
- ingest documents, URLs, and Slack threads
- continuously sync knowledge from connected sources
- answer questions with citations
- summarize conversations and documents
- extract decisions and structured knowledge
- detect stale, duplicate, or contradictory knowledge
- maintain scoped access control across personal, team, and org layers

This project is built as a multi-service system with:
- a Slack bot for the end-user experience
- a React admin dashboard for management and analytics
- an API service for orchestration
- background workers for ingestion, retrieval, and insights
- PostgreSQL + pgvector for metadata and semantic retrieval
- Redis + BullMQ for background jobs
- Gemini API for summarization and answer generation

---

## Architecture

```text
                 ┌─────────────────┐
                 │ Slack Workspace │
                 └────────┬────────┘
                          │
               Real-time Events / Commands
                          │
                          ▼
                   Slack Bot (Bolt)
                          │
                          ▼
                    API Gateway Layer
                          │
         ┌────────────────┼────────────────┐
         │                │                │
         ▼                ▼                ▼
   Ingestion Worker   Retrieval Worker   Insight Worker
         │                │                │
         ▼                ▼                ▼
   PostgreSQL + pgvector  Redis/BullMQ   Analytics/Audit
         │
         ▼
   Gemini API (summaries, answers, extraction)
```

---

## How It Works

### 1. Ingestion
Knowledge can come from:
- manual file uploads
- URLs
- Slack messages and threads
- Google Drive / Docs
- Notion
- Gmail

All sources pass through a common pipeline:
1. fetch source content
2. parse and normalize
3. detect secrets / PII
4. chunk content
5. generate embeddings
6. store metadata + vectors
7. extract decisions/entities
8. update caches and analytics

### 2. Retrieval
When a user asks a question:
1. validate access scope
2. generate multi-query rewrites
3. run hybrid retrieval (vector + keyword + recency)
4. rerank candidates
5. expand chunk context
6. send best evidence to Gemini
7. verify citations
8. return answer to Slack

### 3. Intelligence
Background jobs compute:
- unanswered questions
- document freshness
- contradiction alerts
- duplicate knowledge
- expert signals
- top documents
- knowledge heatmaps
- timeline updates

---

## Tech Stack

| Layer | Technology | Purpose |
|---|---|---|
| Frontend | React 19 | Admin dashboard UI |
| Frontend Tooling | Vite | Local dev server and production build |
| Styling | Tailwind CSS v4 | Utility-first styling |
| Charts | Recharts | Analytics and dashboard charts |
| Icons | Lucide | UI icons |
| Backend API | Fastify + TypeScript | Internal API and orchestration |
| Slack Integration | Slack Bolt SDK | Slash commands, events, bot logic |
| Database | PostgreSQL 16 | Metadata, scopes, decisions, audit logs |
| Vector Search | pgvector | Embedding storage and similarity search |
| Cache / Queue | Redis | Queue backend and fast cache layer |
| Background Jobs | BullMQ | Ingestion, retrieval, sync, insight jobs |
| AI Layer | Gemini API | Summaries, answers, extraction |
| Parsing | pdf-parse, mammoth, cheerio, unstructured | Document and web parsing |

---

## Repository Structure

```text
knowledge-os-varun/
├── apps/
│   ├── slack-bot/           # Slack Bolt app (Socket Mode / Events)
│   └── admin-react/         # React admin dashboard (Vite)
├── services/
│   ├── api/                 # Fastify API server
│   ├── ingestion-worker/    # BullMQ ingestion pipeline
│   ├── retrieval-worker/    # Retrieval + answer generation jobs
│   └── insight-worker/      # Analytics, freshness, contradiction jobs
├── packages/
│   ├── types/               # Shared TypeScript types
│   ├── config/              # Environment schema + constants
│   ├── db/                  # PostgreSQL + pgvector helpers
│   ├── prompts/             # LLM prompts and templates
│   └── utils/               # Shared utilities and validators
├── infra/
│   ├── docker/              # Docker Compose (Postgres + Redis)
│   └── sql/                 # DDL, migrations, seed scripts
├── docs/                    # Architecture, API docs, diagrams
└── .env.example
```

---

## Core Features

### Retrieval and Accuracy
- Hybrid search (vector + keyword + recency)
- Multi-query retrieval
- Reranking pipeline
- Parent-child chunking
- Source trust ranking
- Citation verification
- Scoped retrieval by access policy

### Knowledge Intelligence
- Decision extraction
- Document versioning
- Freshness scoring
- Knowledge decay alerts
- Contradiction detection
- Duplicate knowledge detection
- Expert finder
- Organizational memory timeline

### Slack Experience
- `/kb ask`
- `/kb summarize`
- `/kb ingest`
- `/kb sources`
- `/kb decisions`
- `/kb compare`
- `/kb expert`
- `/kb timeline`
- thread summaries
- channel memory
- auto-answer suggestions

### Cost and Performance
- Exact match cache
- Semantic answer cache
- cheap-first inference pipeline
- summary persistence
- background indexing jobs

### Security and Audit
- PII detection
- secret masking
- audit logs
- access-scoped retrieval
- prompt injection resistance

---

## Slack Commands

| Command | Description |
|---|---|
| `/kb ask <question>` | Ask a knowledge question |
| `/kb summarize` | Summarize the current Slack thread |
| `/kb ingest <url>` | Ingest a URL into the knowledge base |
| `/kb sources` | List connected and indexed sources |
| `/kb decisions` | Show recent extracted decisions |
| `/kb compare <topic>` | Compare topic coverage across sources |
| `/kb expert <topic>` | Find likely domain experts |
| `/kb timeline <project>` | View a project knowledge timeline |

---

## Admin Dashboard

### Pages
1. **Overview** — health score, query volume, freshness status
2. **Sources** — connector setup and sync status
3. **Documents** — search, browse, filter, inspect metadata
4. **Decisions** — structured decision memory
5. **Contradictions** — conflicting statement alerts
6. **Experts** — expert finder and contributor graph
7. **Analytics** — heatmaps, unanswered questions, top docs
8. **Audit Logs** — user actions, source usage, answer traces
9. **Settings** — access control, thresholds, model config

### Main UI goals
- fast operator workflows
- visibility into sync/index state
- confidence and freshness visibility
- debugging for retrieval quality
- clear auditability

---

## Prerequisites

Before running locally, install:

- Node.js 20+
- npm or pnpm
- Docker + Docker Compose
- PostgreSQL client tools (optional but useful)
- Slack app credentials
- Gemini API key

Optional:
- ngrok or Cloudflare Tunnel if you switch to HTTP event delivery
- psql for inspecting the database
- Redis CLI for queue debugging

---

## Environment Variables

Create a root `.env` from `.env.example`.

### Required variables

```bash
# Project
NODE_ENV=development
APP_NAME=knowledge-os-varun

# Database
DATABASE_URL=postgresql://postgres:postgres@localhost:5432/knowledge_os_varun

# Redis
REDIS_HOST=localhost
REDIS_PORT=6379
REDIS_URL=redis://localhost:6379

# Slack
SLACK_BOT_TOKEN=xoxb-...
SLACK_APP_TOKEN=xapp-...
SLACK_SIGNING_SECRET=...
SLACK_SOCKET_MODE=true

# Gemini
GEMINI_API_KEY=...
GEMINI_MODEL=gemini-3.5-flash
GEMINI_EMBEDDING_MODEL=gemini-embedding-001

# App URLs
API_BASE_URL=http://localhost:3001
ADMIN_BASE_URL=http://localhost:5173

# Feature flags
ENABLE_SEMANTIC_CACHE=true
ENABLE_CONTRADICTION_DETECTION=true
ENABLE_EXPERT_FINDER=true
ENABLE_THREAD_SUMMARIES=true
```

### Recommended optional variables

```bash
LOG_LEVEL=debug
QUEUE_PREFIX=knowledge_os_varun
DEFAULT_SCOPE=team
MAX_CHUNK_TOKENS=500
MAX_RETRIEVAL_CANDIDATES=20
MAX_FINAL_CONTEXT_CHUNKS=5
```

---

## Local Development Setup

### 1. Clone the repo

```bash
git clone <your-repo-url>
cd knowledge-os-varun
cp .env.example .env
```

Edit `.env` and add your keys.

### 2. Start infrastructure

```bash
cd infra/docker
docker-compose up -d
```

This starts:
- PostgreSQL
- Redis

### 3. Run database setup

From the project root, run your migration / schema setup:

```bash
cd infra/sql
# Example:
psql postgresql://postgres:postgres@localhost:5432/knowledge_os_varun -f schema.sql
psql postgresql://postgres:postgres@localhost:5432/knowledge_os_varun -f seed.sql
```

### 4. Install dependencies

If using npm workspaces or pnpm workspaces, install from the root.

```bash
npm install
```

If each app is separate, install inside each package:

```bash
cd apps/admin-react && npm install
cd ../slack-bot && npm install
cd ../../services/api && npm install
cd ../ingestion-worker && npm install
cd ../retrieval-worker && npm install
cd ../insight-worker && npm install
```

### 5. Start services

#### Admin Dashboard
```bash
cd apps/admin-react
npm run dev
```

Runs at:
- `http://localhost:5173`

#### API Server
```bash
cd services/api
npm run dev
```

Runs at:
- `http://localhost:3001`

#### Slack Bot
```bash
cd apps/slack-bot
npm run dev
```

#### Ingestion Worker
```bash
cd services/ingestion-worker
npm run dev
```

#### Retrieval Worker
```bash
cd services/retrieval-worker
npm run dev
```

#### Insight Worker
```bash
cd services/insight-worker
npm run dev
```

---

## Recommended Startup Order

For the smoothest local boot sequence:

1. Docker infrastructure
2. Database schema / migrations
3. API server
4. Ingestion worker
5. Retrieval worker
6. Insight worker
7. Slack bot
8. Admin dashboard

This order helps because the bot and UI both depend on backend services already being reachable.

---

## Health Checks

Recommended local checks:

### Database
```bash
psql postgresql://postgres:postgres@localhost:5432/knowledge_os_varun -c "SELECT 1;"
```

### Redis
```bash
redis-cli ping
```

Expected response:
```bash
PONG
```

### API
```bash
curl http://localhost:3001/health
```

Expected response:
```json
{ "status": "ok" }
```

### Admin UI
Open:
- `http://localhost:5173`

### Slack Bot
Test with:
- `/kb ask test`
- `/kb summarize`
- `/kb sources`

---

## Testing

> Replace the exact commands below if Claude generated different package scripts.

### Testing goals
This project should be tested at four levels:
1. unit tests
2. integration tests
3. worker/queue tests
4. end-to-end smoke tests

---

### 1. Frontend Testing (React Admin)

Recommended tools:
- Vitest
- React Testing Library
- jsdom

What to test:
- page rendering
- filters and search
- connector forms
- tables and pagination
- chart rendering
- error/empty/loading states
- permission-gated components

Example commands:
```bash
cd apps/admin-react
npm run test
npm run test:watch
npm run test:coverage
```

Example targets:
- Sources page renders connector cards
- Documents page filters by scope
- Decisions table sorts correctly
- Contradictions page shows conflict severity
- Audit log table paginates correctly

---

### 2. API Testing

Recommended tools:
- Vitest or Jest
- Supertest

What to test:
- health endpoints
- ingestion routes
- document metadata routes
- retrieval endpoints
- audit log endpoints
- access control validation
- citation response format

Example commands:
```bash
cd services/api
npm run test
npm run test:integration
npm run test:coverage
```

Example API scenarios:
- ingest URL with valid payload
- reject invalid scope value
- return 403 for unauthorized scope
- retrieve grounded answer with citations
- return refusal when evidence is insufficient

---

### 3. Worker and Queue Testing

What to test:
- ingestion jobs enter queue correctly
- parsing jobs update document state
- embedding jobs write vectors
- retrieval jobs respect cache
- failed jobs retry correctly
- insight jobs create analytics rows

Example commands:
```bash
cd services/ingestion-worker
npm run test

cd ../retrieval-worker
npm run test

cd ../insight-worker
npm run test
```

Example worker scenarios:
- PDF ingestion creates parent document and child chunks
- semantic cache hit skips expensive generation
- contradiction detector creates alert record
- stale-doc scanner flags outdated content

---

### 4. Slack Bot Testing

What to test:
- slash command parsing
- message shortcut handling
- thread summary action flow
- error handling when backend is unavailable
- formatting of Slack replies
- citation blocks and buttons

Example commands:
```bash
cd apps/slack-bot
npm run test
```

Example Slack scenarios:
- `/kb ask how do I deploy staging`
- `/kb summarize` in a long thread
- `/kb expert kubernetes`
- `/kb compare incident process`

---

### 5. End-to-End Smoke Testing

Run a small real flow locally:

#### Scenario A — URL Ingestion
1. Start all services
2. Run `/kb ingest <url>`
3. Verify document appears in Documents page
4. Verify chunks exist in DB
5. Ask a question about the URL
6. Confirm answer includes citations

#### Scenario B — Slack Thread Summary
1. Create a test thread with 10+ messages
2. Run `/kb summarize`
3. Check summary, actions, decisions
4. Confirm audit log entry exists

#### Scenario C — Decision Extraction
1. Ingest a thread or doc containing a clear decision
2. Open Decisions page
3. Verify topic, owner, reason, date, and source are populated

#### Scenario D — Access Control
1. Ingest a document with `team` scope
2. Query as an allowed user
3. Query as a disallowed user
4. Confirm retrieval is filtered correctly

---

## Manual QA Checklist

Before demoing:

- [ ] Slack bot connects successfully
- [ ] Admin dashboard loads without console errors
- [ ] Database migrations are applied
- [ ] Ingestion queue processes jobs
- [ ] Retrieval returns citations
- [ ] Weak-evidence questions are refused
- [ ] Thread summarization works
- [ ] Decisions are extracted
- [ ] Audit logs are written
- [ ] Freshness scores appear in UI
- [ ] Contradiction detection job completes
- [ ] Semantic cache produces hits
- [ ] Access control blocks restricted content

---

## Suggested Scripts

If these do not exist yet, add them gradually.

### Root
```json
{
  "scripts": {
    "dev": "concurrently \"npm:dev:api\" \"npm:dev:bot\" \"npm:dev:admin\"",
    "dev:admin": "npm --prefix apps/admin-react run dev",
    "dev:api": "npm --prefix services/api run dev",
    "dev:bot": "npm --prefix apps/slack-bot run dev",
    "dev:workers": "concurrently \"npm --prefix services/ingestion-worker run dev\" \"npm --prefix services/retrieval-worker run dev\" \"npm --prefix services/insight-worker run dev\"",
    "test": "npm run test --workspaces",
    "lint": "npm run lint --workspaces",
    "typecheck": "npm run typecheck --workspaces"
  }
}
```

---

## Troubleshooting

### Slack bot does not respond
Check:
- `SLACK_BOT_TOKEN`
- `SLACK_APP_TOKEN`
- Socket Mode enabled
- command scopes granted
- bot invited to channel

### API starts but requests fail
Check:
- `DATABASE_URL`
- migrations applied
- Redis reachable
- Gemini API key present

### Ingestion jobs remain pending
Check:
- worker process is running
- Redis is reachable
- queue names match across services

### No citations in answer
Check:
- retrieval returned enough chunks
- reranking did not remove all evidence
- answer formatter includes citation payload

### Admin dashboard is blank
Check:
- `API_BASE_URL`
- CORS config
- browser console for failed requests

---

## Demo Flow

A strong demo path:

1. Ingest a URL or sample PDF
2. Ingest a Slack thread
3. Ask a grounded question in Slack
4. Show cited response
5. Open admin dashboard
6. Show document metadata and freshness
7. Show extracted decision
8. Show contradiction or unanswered question analytics
9. Show audit log trail

---

## Roadmap

### MVP
- Slack bot
- React admin dashboard
- URL/file ingestion
- Slack thread summaries
- hybrid retrieval
- citations
- decision extraction
- semantic cache
- audit logs

### Next
- Google Drive sync
- Notion sync
- contradiction detection
- expert finder
- freshness alerts
- duplicate knowledge detection

### Future
- Gmail sync
- knowledge graph explorer
- MCP tools
- multi-workspace support
- fine-grained enterprise roles

---

## License

Private — `knowledge-os-varun`