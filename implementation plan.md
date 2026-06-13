# Slack Knowledge Operating System — Implementation Plan

> **Project**: `knowledge-os-varun`  
> **Location**: `c:\Users\varun\Desktop\React_Hyderabad\knowledge-os-varun`

---

## 1. Architecture Overview

```mermaid
graph TB
    subgraph Slack["Slack Workspace"]
        SC[Slash Commands]
        SE[Events API]
        MS[Message Shortcuts]
    end

    subgraph Frontend["React Admin Console"]
        AD[Admin Dashboard]
        DE[Document Explorer]
        AN[Analytics Pages]
    end

    subgraph Backend["Node.js Backend"]
        API[Fastify API Server]
        SB[Slack Bolt App]
    end

    subgraph Workers["BullMQ Workers"]
        IW[Ingestion Worker]
        RW[Retrieval Worker]
        InsW[Insight Worker]
    end

    subgraph Storage["Data Layer"]
        PG[(PostgreSQL + pgvector)]
        RD[(Redis)]
    end

    subgraph AI["AI Layer"]
        GE[Gemini Embeddings]
        GG[Gemini Generation]
    end

    SC --> SB
    SE --> SB
    MS --> SB
    AD --> API
    DE --> API
    AN --> API
    SB --> API
    API --> RD
    API --> PG
    API --> IW
    API --> RW
    IW --> PG
    IW --> GE
    RW --> PG
    RW --> GG
    InsW --> PG
```

### Logical Layers (Bottom-Up)
1. **PostgreSQL + pgvector** — Documents, chunks, embeddings, decisions, entities, audit logs
2. **Redis** — BullMQ queues, exact-match cache, semantic cache, session state
3. **BullMQ Workers** — Ingestion, retrieval, and insight background jobs
4. **Fastify API** — RESTful endpoints for admin console + internal RPCs
5. **Slack Bolt SDK** — Slash commands, events, shortcuts, interactive messages
6. **Gemini API** — Embeddings (`gemini-embedding-001`) + Generation (`gemini-2.0-flash`)
7. **React Admin Console** — Vite + TypeScript + Tailwind + shadcn/ui dashboard

---

## 2. Monorepo Folder Structure

```text
knowledge-os-varun/
├── apps/
│   ├── slack-bot/                  # Slack Bolt app (Socket Mode)
│   │   ├── src/
│   │   │   ├── app.ts              # Bolt app init
│   │   │   ├── commands/           # /kb ask, /kb summarize, etc.
│   │   │   ├── events/             # message, app_mention handlers
│   │   │   ├── shortcuts/          # message shortcuts
│   │   │   ├── views/              # Slack Block Kit views
│   │   │   └── index.ts            # entry point
│   │   ├── package.json
│   │   └── tsconfig.json
│   │
│   └── admin-react/                # React admin dashboard
│       ├── src/
│       │   ├── components/         # Reusable UI components
│       │   │   └── ui/             # shadcn/ui components
│       │   ├── pages/              # Route pages
│       │   ├── hooks/              # Custom hooks
│       │   ├── stores/             # Zustand stores
│       │   ├── lib/                # API client, utils
│       │   ├── styles/             # Global styles
│       │   ├── App.tsx
│       │   └── main.tsx
│       ├── index.html
│       ├── vite.config.ts
│       ├── tailwind.config.ts
│       ├── components.json         # shadcn config
│       ├── package.json
│       └── tsconfig.json
│
├── services/
│   ├── api/                        # Fastify REST API server
│   │   ├── src/
│   │   │   ├── routes/             # Route handlers
│   │   │   ├── middleware/         # Auth, logging, rate limiting
│   │   │   ├── services/          # Business logic
│   │   │   ├── server.ts          # Fastify server init
│   │   │   └── index.ts
│   │   ├── package.json
│   │   └── tsconfig.json
│   │
│   ├── ingestion-worker/           # BullMQ ingestion worker
│   │   ├── src/
│   │   │   ├── processors/        # Job processors per source type
│   │   │   ├── parsers/           # PDF, DOCX, HTML, Slack parsers
│   │   │   ├── chunkers/          # Parent-child chunking logic
│   │   │   ├── worker.ts
│   │   │   └── index.ts
│   │   ├── package.json
│   │   └── tsconfig.json
│   │
│   ├── retrieval-worker/           # BullMQ retrieval worker
│   │   ├── src/
│   │   │   ├── pipeline/          # Multi-query, hybrid, rerank
│   │   │   ├── generators/        # Answer generation + citation
│   │   │   ├── cache/             # Exact + semantic cache
│   │   │   ├── worker.ts
│   │   │   └── index.ts
│   │   ├── package.json
│   │   └── tsconfig.json
│   │
│   └── insight-worker/             # Scheduled analytics worker
│       ├── src/
│       │   ├── jobs/              # Contradiction, freshness, etc.
│       │   ├── worker.ts
│       │   └── index.ts
│       ├── package.json
│       └── tsconfig.json
│
├── packages/
│   ├── types/                      # Shared TypeScript interfaces
│   │   ├── src/
│   │   │   ├── database.ts
│   │   │   ├── slack.ts
│   │   │   ├── ingestion.ts
│   │   │   ├── retrieval.ts
│   │   │   └── index.ts
│   │   ├── package.json
│   │   └── tsconfig.json
│   │
│   ├── config/                     # Shared configuration
│   │   ├── src/
│   │   │   ├── env.ts
│   │   │   ├── constants.ts
│   │   │   └── index.ts
│   │   ├── package.json
│   │   └── tsconfig.json
│   │
│   ├── db/                         # Database client + migrations
│   │   ├── src/
│   │   │   ├── client.ts
│   │   │   ├── migrations/
│   │   │   └── index.ts
│   │   ├── package.json
│   │   └── tsconfig.json
│   │
│   ├── prompts/                    # LLM prompt templates
│   │   ├── src/
│   │   │   ├── answer.ts
│   │   │   ├── summarize.ts
│   │   │   ├── decisions.ts
│   │   │   ├── contradictions.ts
│   │   │   ├── rewrite.ts
│   │   │   └── index.ts
│   │   ├── package.json
│   │   └── tsconfig.json
│   │
│   └── utils/                      # Shared utilities
│       ├── src/
│       │   ├── secrets.ts          # PII/secret detection
│       │   ├── hashing.ts
│       │   ├── scoring.ts
│       │   └── index.ts
│       ├── package.json
│       └── tsconfig.json
│
├── infra/
│   ├── docker/
│   │   ├── docker-compose.yml      # Postgres + Redis + services
│   │   └── Dockerfile.*
│   └── sql/
│       ├── 001_init.sql            # Core schema
│       ├── 002_pgvector.sql        # Vector extension + indexes
│       └── 003_seed.sql            # Seed data
│
├── .env.example
├── package.json                    # Root workspace
├── tsconfig.base.json
└── README.md
```

---

## 3. Database Schema (PostgreSQL + pgvector)

> [!IMPORTANT]
> The schema uses `pgvector` extension for embedding storage and HNSW indexes for fast ANN search. Hybrid search combines vector similarity with PostgreSQL's built-in `tsvector` for keyword matching.

### Core Tables

| Table | Purpose |
|---|---|
| `workspaces` | Slack workspace registration |
| `users` | User profiles (Slack-linked) |
| `teams` | Organizational teams |
| `channels` | Slack channel registry |
| `sources` | Connected data sources (Drive, Notion, etc.) |
| `source_sync_jobs` | Sync job history and status |
| `documents` | Ingested documents with metadata |
| `document_versions` | Version history per document |
| `chunks` | Parent-child text chunks |
| `embeddings` | pgvector embeddings per chunk |
| `decisions` | Extracted structured decisions |
| `entities` | Knowledge graph entities |
| `relationships` | Entity-to-entity edges |
| `questions` | User questions log |
| `answers` | Generated answers with metadata |
| `citations` | Answer-to-chunk citation links |
| `semantic_cache` | Semantic answer cache |
| `feedback` | User feedback on answers |
| `audit_logs` | Full audit trail |
| `contradictions` | Detected conflicting statements |
| `experts` | Auto-detected domain experts |

### Key Design Decisions
- **Parent-child chunking**: `chunks` table has `parent_chunk_id` for hierarchical context
- **Trust scoring**: `documents.trust_level` (1-5) drives retrieval weighting
- **Freshness**: `documents.freshness_score` decays over time via scheduled job
- **Scoped access**: `documents.scope` enum (`personal`, `team`, `org`) filters retrieval
- **Versioning**: `document_versions` tracks full history with checksums

---

## 4. API Design

### REST Endpoints (Fastify)

| Method | Path | Description |
|---|---|---|
| `GET` | `/api/health` | Health check |
| `GET` | `/api/documents` | List documents (paginated, filtered) |
| `GET` | `/api/documents/:id` | Get document detail |
| `POST` | `/api/documents/upload` | Upload file for ingestion |
| `POST` | `/api/documents/ingest-url` | Ingest from URL |
| `DELETE` | `/api/documents/:id` | Delete document |
| `GET` | `/api/sources` | List connected sources |
| `POST` | `/api/sources` | Add new source connector |
| `POST` | `/api/sources/:id/sync` | Trigger sync |
| `GET` | `/api/sources/:id/jobs` | Get sync job history |
| `GET` | `/api/decisions` | List decisions |
| `GET` | `/api/decisions/:id` | Decision detail |
| `GET` | `/api/questions` | Unanswered questions dashboard |
| `GET` | `/api/analytics/overview` | Dashboard overview stats |
| `GET` | `/api/analytics/heatmap` | Knowledge heatmap data |
| `GET` | `/api/analytics/top-docs` | Most valuable documents |
| `GET` | `/api/analytics/experts` | Expert rankings |
| `GET` | `/api/contradictions` | Contradiction alerts |
| `GET` | `/api/audit-logs` | Audit log feed |
| `POST` | `/api/ask` | Internal ask endpoint |
| `POST` | `/api/feedback` | Submit answer feedback |
| `GET` | `/api/settings` | Get workspace settings |
| `PUT` | `/api/settings` | Update workspace settings |

---

## 5. Slack Command Design

| Command | Description |
|---|---|
| `/kb ask <question>` | Ask a knowledge question |
| `/kb summarize` | Summarize current thread |
| `/kb ingest <url>` | Ingest a URL into knowledge base |
| `/kb sources` | List connected sources |
| `/kb decisions` | Show recent decisions |
| `/kb compare <topic>` | Compare across sources |
| `/kb expert <topic>` | Find domain expert |
| `/kb timeline <project>` | Show project timeline |
| `@KnowledgeOS <question>` | App mention Q&A |

### Message Shortcuts
- **Ingest to Knowledge Base** — Save any message/thread to KB
- **Summarize Thread** — Generate thread summary
- **Extract Decisions** — Pull decisions from thread

---

## 6. Queue / Job Design (BullMQ)

| Queue | Job Types | Worker |
|---|---|---|
| `ingestion` | `ingest-file`, `ingest-url`, `ingest-slack-thread`, `sync-source` | `ingestion-worker` |
| `retrieval` | `ask-question`, `summarize`, `compare` | `retrieval-worker` |
| `insight` | `detect-contradictions`, `compute-freshness`, `find-experts`, `detect-duplicates`, `unanswered-analysis` | `insight-worker` |

### Job Flow Example: `/kb ask`
```text
User → Slack → Bolt → enqueue "ask-question" → retrieval-worker:
  1. Check exact cache
  2. Check semantic cache
  3. Generate multi-query rewrites
  4. Run hybrid search (vector + keyword)
  5. Merge + deduplicate
  6. Rerank top 20 → keep 5
  7. Expand child→parent context
  8. Apply trust + freshness weights
  9. Generate answer with Gemini
  10. Verify citation coverage
  11. Cache result
  12. Return via Slack
```

---

## 7. Retrieval Pipeline Design

```mermaid
flowchart LR
    Q[User Query] --> PC[Permission Check]
    PC --> MQ[Multi-Query Rewrite]
    MQ --> VS[Vector Search]
    MQ --> KS[Keyword Search]
    VS --> M[Merge + Dedup]
    KS --> M
    M --> RR[Rerank Top 20]
    RR --> PC2[Parent Context Expand]
    PC2 --> TF[Trust + Freshness Weight]
    TF --> LLM[Gemini Generation]
    LLM --> CV[Citation Verification]
    CV --> Cache[Cache Result]
    Cache --> R[Return Answer]
```

### Hybrid Scoring Formula
```
final_score = (0.50 × semantic_similarity) 
            + (0.30 × keyword_relevance) 
            + (0.10 × freshness_weight) 
            + (0.10 × trust_weight)
```

---

## 8. Guardrail Design

| Guardrail | Implementation |
|---|---|
| **No hallucination** | Refuse if citation coverage < 70% |
| **Prompt injection defense** | Strip instructions from retrieved content |
| **PII/Secret detection** | Regex patterns for API keys, tokens, emails, SSN before indexing |
| **Access control** | Pre-filter by scope + team before retrieval |
| **Citation verification** | Map each answer sentence to supporting chunks |
| **Content safety** | Refuse adversarial queries |

---

## 9. React Admin Dashboard Pages

| Page | Key Components |
|---|---|
| **Overview Dashboard** | Stats cards, recent activity, sync status chart, knowledge health score |
| **Sources & Connectors** | Source cards, add connector wizard, sync triggers, job history |
| **Document Explorer** | Searchable table, filters, document detail drawer, version history |
| **Decisions Explorer** | Decision cards, timeline view, filter by project/team |
| **Contradictions** | Alert cards with conflicting excerpts, resolution actions |
| **Expert Finder** | Expert cards with topic tags, contribution scores |
| **Analytics** | Recharts: query heatmap, top docs, team usage, unanswered Qs |
| **Audit Logs** | Filterable log table with user, action, timestamp |
| **Settings** | Workspace config, access control, trust weights, sync intervals |

---

## Proposed Changes

### Phase 1: Project Scaffolding & Shared Packages

#### [NEW] Root workspace configuration
- `package.json` (npm workspaces)
- `tsconfig.base.json` (shared TS config)
- `.env.example`
- `README.md`

#### [NEW] `packages/types/` — Shared TypeScript interfaces
- All database entity types, API request/response types, queue job types

#### [NEW] `packages/config/` — Environment & constants
- Validated env loading, shared constants (trust levels, cache TTLs)

#### [NEW] `packages/db/` — Database client & migrations
- PostgreSQL client (pg + pgvector), connection pooling, migration runner

#### [NEW] `packages/prompts/` — LLM prompt templates
- Answer generation, summarization, decision extraction, multi-query rewrite, contradiction detection

#### [NEW] `packages/utils/` — Shared utilities
- Secret/PII detection, hashing, scoring functions

---

### Phase 2: Database Schema

#### [NEW] `infra/sql/001_init.sql`
- Full DDL for all 20+ tables with indexes, constraints, enums

#### [NEW] `infra/sql/002_pgvector.sql`
- pgvector extension, embedding columns, HNSW indexes

#### [NEW] `infra/docker/docker-compose.yml`
- PostgreSQL 16 + pgvector, Redis 7, service containers

---

### Phase 3: Backend API

#### [NEW] `services/api/`
- Fastify server with all REST routes
- Authentication middleware (API key + Slack workspace validation)
- All service modules (documents, sources, decisions, analytics, audit)
- Request validation with Zod

---

### Phase 4: Slack Bot

#### [NEW] `apps/slack-bot/`
- Slack Bolt app with Socket Mode
- All slash command handlers
- Event handlers (app_mention, message)
- Message shortcut handlers
- Block Kit response builders

---

### Phase 5: Workers

#### [NEW] `services/ingestion-worker/`
- File parsers (PDF, DOCX, HTML, text)
- Parent-child chunker
- Embedding generation via Gemini API
- Metadata extraction and entity tagging
- Secret/PII detection pre-filter

#### [NEW] `services/retrieval-worker/`
- Multi-query rewrite
- Hybrid search (vector + keyword)
- Reranking pipeline
- Parent context expansion
- Answer generation with citations
- Two-level cache (exact + semantic)

#### [NEW] `services/insight-worker/`
- Contradiction detection jobs
- Freshness scoring / decay alerts
- Expert discovery
- Duplicate detection
- Unanswered questions analysis

---

### Phase 6: React Admin Dashboard

#### [NEW] `apps/admin-react/`
- Vite + React + TypeScript project
- Tailwind CSS v4 + shadcn/ui component library
- 9 main pages with routing (React Router)
- TanStack Query for data fetching
- Zustand for local state
- Recharts for analytics visualizations
- React Flow for knowledge graph explorer
- Dark mode with premium glassmorphism design

---

## Open Questions

> [!IMPORTANT]
> **Tailwind CSS Version**: The spec requests Tailwind CSS. Should I use **Tailwind v4** (latest, CSS-first config) or **Tailwind v3** (class-based config with `tailwind.config.ts`)? I'll default to **v4** unless you prefer v3.

> [!IMPORTANT]
> **Database provisioning**: For local dev, the plan uses Docker Compose for PostgreSQL + Redis. Do you have Docker installed, or should I provide alternative setup instructions (e.g., local Postgres/Redis installs or cloud-hosted)?

> [!IMPORTANT]
> **Gemini API key**: The AI layer requires a `GEMINI_API_KEY`. Do you have one, or should the scaffold work with mock/stub AI responses for initial development?

> [!IMPORTANT]
> **Slack app credentials**: The Slack bot needs `SLACK_BOT_TOKEN`, `SLACK_APP_TOKEN`, and `SLACK_SIGNING_SECRET`. Do you have a Slack app created, or should I include setup instructions for creating one?

> [!IMPORTANT]
> **Scope priority**: This is a very large system. Should I prioritize:
> - **(A)** Full scaffolding of ALL packages/services/apps with stubs, so the entire architecture is visible and runnable?
> - **(B)** Deep implementation of the MVP subset (Slack bot + ingestion + retrieval + basic admin dashboard) with working logic?
> - I'll default to **(A)** — full scaffolding with real implementations where possible — unless you prefer otherwise.

---

## Verification Plan

### Automated Tests
```bash
# TypeScript compilation check
npm run build --workspaces

# Lint check
npm run lint --workspaces

# Unit tests (when implemented)
npm test --workspaces
```

### Manual Verification
- Start Docker Compose → verify PostgreSQL + Redis are healthy
- Run database migrations → verify all tables created
- Start API server → verify health endpoint returns 200
- Start Slack bot → verify Socket Mode connection
- Start admin dashboard → verify all 9 pages render with mock data
- Test `/kb ask` flow end-to-end with mock Gemini responses

### Dev Server Smoke Test
```bash
# Start all services
docker-compose up -d              # Postgres + Redis
npm run dev -w services/api       # API server
npm run dev -w apps/slack-bot     # Slack bot
npm run dev -w apps/admin-react   # Admin dashboard
```
