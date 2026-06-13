# Knowledge OS — Comprehensive Manual Testing Scenarios

This document outlines all the manual test cases required to fully verify the functionalities of the Knowledge OS application across its different components: Admin Dashboard, Slack Bot, API, and Background Workers.

---

## 1. End-to-End Core Workflows

### 1.1 Complete Ingestion to Question Answering
- **Action**: Ingest a new document via URL or file upload containing specific, unique information.
- **Expected Result**: 
  - The document appears in the Admin Dashboard under "Documents" with status "indexed".
  - The text is chunked and stored in the database.
- **Action**: In Slack, run `/kb ask [question about the unique information]`.
- **Expected Result**: The bot returns an accurate answer, citing the newly ingested document as evidence.

### 1.2 Thread Summarization Workflow
- **Action**: In Slack, create a thread with 5-10 messages discussing a technical topic and making a decision.
- **Action**: Run `/kb summarize` inside that thread.
- **Expected Result**: The bot posts a concise summary of the thread, highlights the decision made, and stores this decision in the system (visible in the Admin Dashboard "Decisions" page).

### 1.3 Secret / PII Redaction
- **Action**: Ingest a text snippet that contains a fake API key (`api_key=sk_live_1234567890`), an email address, and an SSN.
- **Action**: Run a query that retrieves this snippet.
- **Expected Result**: The returned text replaces the secrets with `[REDACTED:api_key]`, `[REDACTED:email]`, and `[REDACTED:ssn]`.

---

## 2. Admin Dashboard Testing (http://localhost:5173)

### 2.1 Overview Page
- **Action**: Navigate to the Overview page.
- **Expected Result**: 
  - Health score and general statistics (Total Documents, Active Sources, Unanswered Questions) are visible and non-zero.
  - Recent activity feed displays the latest actions.

### 2.2 Sources Page
- **Action**: Click "Add Source", fill in details for a "Google Drive" or "Notion" source, and save.
- **Expected Result**: The new source is listed.
- **Action**: Click the "Sync" button on a source.
- **Expected Result**: A sync job is queued and appears in the job history.

### 2.3 Documents Page
- **Action**: Search for a document using the search bar.
- **Expected Result**: The list filters correctly based on the title or content.
- **Action**: Filter by scope (e.g., `org` vs `team`) or status (`indexed`).
- **Expected Result**: Only matching documents are displayed.
- **Action**: Click on a specific document.
- **Expected Result**: A detailed view opens showing document metadata, chunks, and freshness score.

### 2.4 Decisions Page
- **Action**: Navigate to Decisions.
- **Expected Result**: Displays a table of extracted decisions with Topics, Owners, and Source citations.

### 2.5 Contradictions Page
- **Action**: Navigate to Contradictions.
- **Expected Result**: Lists potential conflicts found in the knowledge base, sorted by severity (Critical, High, Medium, Low).

### 2.6 Experts Page
- **Action**: Navigate to Experts.
- **Expected Result**: Shows a list of users ranked by their authorship and citation scores, along with their top topics of expertise.

### 2.7 Analytics Page
- **Action**: Navigate to Analytics.
- **Expected Result**: 
  - The Query Volume area chart renders correctly.
  - Source Distribution pie chart renders correctly.
  - Most Cited Documents bar chart renders correctly.
  - *Note: Ensure no Recharts errors or collapsed zero-height containers occur.*

### 2.8 Audit Logs Page
- **Action**: Navigate to Audit Logs.
- **Expected Result**: A chronological list of system events is displayed. Pagination controls work correctly to view older logs.

### 2.9 Settings Page
- **Action**: Navigate to Settings, change a threshold (e.g., Default Trust Level), and save.
- **Expected Result**: The system confirms the update, and refreshing the page retains the new value.

---

## 3. Slack Bot Testing

### 3.1 Basic Commands
- **Action**: Type `/kb sources` in a channel.
- **Expected Result**: The bot replies with a list of currently connected and active knowledge sources.
- **Action**: Type `/kb ask What is our deployment process?`
- **Expected Result**: Returns an AI-generated answer with `[Source 1]` citations.
- **Action**: Ask a completely irrelevant question (`/kb ask How do I bake a cake?`).
- **Expected Result**: The bot refuses to answer or states it lacks the required company context.

### 3.2 Advanced Commands
- **Action**: Type `/kb ingest https://example.com/important-docs`.
- **Expected Result**: The bot acknowledges the request and confirms the URL has been added to the ingestion queue.
- **Action**: Type `/kb expert kubernetes`.
- **Expected Result**: The bot lists team members who frequently author or are cited in documents related to "kubernetes".
- **Action**: Type `/kb timeline Project Alpha`.
- **Expected Result**: The bot returns a chronological timeline of key decisions and document updates regarding "Project Alpha".

---

## 4. API & Backend Behavior (http://localhost:3001)

### 4.1 Health Check
- **Action**: Run `curl http://localhost:3001/api/health`.
- **Expected Result**: Returns `{ "status": "healthy", "services": { "database": "up", "redis": "up", "api": "up" } }`.

### 4.2 Caching Verification
- **Action**: Ask a complex question (`/kb ask [query]`) and note the response time (e.g., 3-5 seconds).
- **Action**: Ask the exact same question immediately after.
- **Expected Result**: The response should be nearly instantaneous (< 0.5s), indicating a hit on the Upstash Redis cache.

### 4.3 Feedback Loop
- **Action**: Submit feedback on an answer using the API: `POST /api/feedback` with `{"answer_id": "...", "user_id": "...", "type": "helpful"}`.
- **Expected Result**: The API returns a 200 OK and the feedback is stored in the database.

---

## 5. Background Jobs (Workers) Testing

### 5.1 Freshness Decay
- **Action**: Identify an older document in the database (or manually set its `last_synced_at` date to 6 months ago).
- **Action**: Wait for or manually trigger the `computeFreshnessJob`.
- **Expected Result**: The document's `freshness_score` drops significantly, and it may be flagged as "stale" in the analytics dashboard.

### 5.2 Duplicate Detection
- **Action**: Ingest the exact same file or text content twice under different names.
- **Action**: Wait for or manually trigger the `detectDuplicatesJob`.
- **Expected Result**: The system identifies them as duplicates based on the SHA-256 checksum, logging the duplicate group.
