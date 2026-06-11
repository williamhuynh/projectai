# Delivery Hub

A mobile-first PWA for running AI/agentic delivery projects: one place for project status, key artefacts, decisions and solution knowledge — shared with clients at the right level of visibility, searchable by your team, and queryable through a built-in Claude assistant.

## What's inside

| Area | What it does |
|---|---|
| **Dashboard** | Portfolio view — active projects, health, upcoming milestones across projects, latest reports, artefacts and an activity feed |
| **Projects** | Status, RAG health, progress, phase, dates, tags, team & client access |
| **Milestones** | Roadmap timeline per project, managed inline; overdue/slipped flagged everywhere |
| **Status reports** | Draft internally, publish to make visible to the client — or have **AI draft the report** from recent activity, milestones, risks and the previous report |
| **Artefacts** | Upload files (Supabase Storage) or link out (SharePoint, Drive, Figma…), typed (BRD, solution design, architecture, update pack…), per-item client/internal visibility. Uploaded PDFs, images and text files are **read by Claude** — a summary appears on the card and the extracted text becomes searchable and chat-readable |
| **Decisions log** | Decision, rationale, alternatives considered — the "why" behind each solution |
| **Risk register** | Severity, likelihood, owner, mitigation, status — feeds AI report drafts and chat answers |
| **Knowledge** | Structured sections per project: use case, requirements, solution, architecture, integrations, lessons learned, key links |
| **Activity feed** | Who did what, when — per project and across the portfolio, visibility-aware |
| **Search** | Full-text search across artefacts (including extracted document text), reports, decisions, risks and knowledge |
| **Ask AI** | Claude-powered chat with conversation history — answers from the hub via tools, can read ingested documents, scoped to one project or the whole portfolio |
| **Settings** | Profile and password self-service (clients arrive with temporary passwords) |
| **Admin** | Create users (email + password), set roles, manage access |

The UI is mobile-first (bottom tabs, installable PWA) with automatic **dark mode** following the system preference.

### Roles & visibility

- **admin / team** (internal): see all projects and all content; team can edit, admin also manages users.
- **client**: sees only projects they're added to, and within those only **published** status reports and **client-visible** artefacts, decisions and knowledge.

Permissions are enforced with Postgres **row-level security**, not application code — including inside the AI chat, whose tools query the database with the requesting user's own session. A client physically cannot retrieve internal content through the assistant.

## Setup

### 1. Supabase

1. Create a project at [supabase.com](https://supabase.com).
2. In the **SQL Editor**, run `supabase/migrations/0001_init.sql`, then `supabase/migrations/0002_v2.sql` (in that order).
3. From **Settings → API**, copy the project URL, anon key and service-role key.

### 2. Local environment

```bash
cp .env.example .env.local   # fill in the values
npm install
npm run seed                 # optional: demo users + 3 sample projects
npm run dev
```

Demo logins created by the seed (change/delete them whenever):

| Role | Email | Password |
|---|---|---|
| admin | `admin@deliveryhub.demo` | `demo-admin-1234` |
| team | `team@deliveryhub.demo` | `demo-team-1234` |
| client | `client@deliveryhub.demo` | `demo-client-1234` |

The client login is a good demo of the visibility model — it sees only the Northwind project, its published report, and client-visible content.

If you skip the seed, create your first admin directly in Supabase: **Authentication → Users → Add user**, then in the SQL editor run
`update public.profiles set role = 'admin' where email = 'you@company.com';`

### 3. Deploy to Vercel

1. Push this repo to GitHub and import it in Vercel.
2. Add the four environment variables from `.env.example`.
3. Deploy. In Supabase, set **Authentication → URL Configuration → Site URL** to your Vercel URL.

### 4. Install as an app

Open the deployed URL on a phone → browser menu → **Add to Home Screen**. The app ships a manifest and service worker (static assets cached, pages network-first with offline fallback).

Replace the generated placeholder icons in `public/icons/` with branded ones when ready (keep the file names).

## The AI layer

Three Claude integrations, all using `claude-opus-4-8`:

1. **Chat** (`app/api/chat/route.ts`) — streaming tool-use loop with five tools: `list_projects`, `get_project_details`, `search_hub`, `get_status_reports`, `read_artefact`. Tool calls execute against Supabase **as the signed-in user**, so RLS decides what the model can see — a client physically cannot retrieve internal content. Conversations persist per-user, resumable and deletable from the chat screen.
2. **Document ingestion** (`lib/ai/ingest.ts`) — when an internal user uploads a PDF, image or text file, Claude reads it after the response returns (`next/server after()`), producing a 2–3 sentence summary and a search-indexable text digest. PPTX/DOCX are skipped (no native support) — export to PDF for ingestion.
3. **Report drafting** (`app/api/ai/draft-report/route.ts`) — builds a structured draft (title, period, RAG, summary, highlights, risks, next steps) from the project's milestones, open risks, decisions, activity and previous report, using JSON-schema structured outputs. Internal users only; always review before publishing.

Good prompts to try as the internal team:
- *"Which projects used a RAG architecture, and what retrieval approach did they pick?"* (then follow up — the assistant can read the architecture pack)
- *"What lessons learned do we have about client test environments?"*
- *"Summarise the risks across all active projects."*

## Notes & next steps

- **Artefact files** live in a private Supabase Storage bucket; downloads go through `/api/artefacts/[id]/download`, which checks visibility via RLS before minting a 5-minute signed URL.
- Ingestion handles PDFs up to 20MB. If `ANTHROPIC_API_KEY` is unset, uploads still work — they just don't get summaries.
- Candidate next steps: email notifications on published reports, a public read-only share link per report, semantic (embedding) search alongside FTS, and CSV export of the risk register.
