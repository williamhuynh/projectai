# Delivery Hub

A mobile-first PWA for running AI/agentic delivery projects: one place for project status, key artefacts, decisions and solution knowledge — shared with clients at the right level of visibility, searchable by your team, and queryable through a built-in Claude assistant.

## What's inside

| Area | What it does |
|---|---|
| **Dashboard** | Portfolio view — active projects, health, latest reports and artefacts |
| **Projects** | Status, RAG health, progress, phase, dates, tags, team & client access |
| **Status reports** | Draft internally, publish to make visible to the client |
| **Artefacts** | Upload files (Supabase Storage) or link out (SharePoint, Drive, Figma…), typed (BRD, solution design, architecture, update pack…), per-item client/internal visibility |
| **Decisions log** | Decision, rationale, alternatives considered — the "why" behind each solution |
| **Knowledge** | Structured sections per project: use case, requirements, solution, architecture, integrations, lessons learned, key links |
| **Search** | Full-text search across artefacts, decisions and knowledge on everything you can access |
| **Ask AI** | Claude-powered chat that answers from the hub via tools — scoped to one project or across the whole portfolio |
| **Admin** | Create users (email + password), set roles, manage access |

### Roles & visibility

- **admin / team** (internal): see all projects and all content; team can edit, admin also manages users.
- **client**: sees only projects they're added to, and within those only **published** status reports and **client-visible** artefacts, decisions and knowledge.

Permissions are enforced with Postgres **row-level security**, not application code — including inside the AI chat, whose tools query the database with the requesting user's own session. A client physically cannot retrieve internal content through the assistant.

## Setup

### 1. Supabase

1. Create a project at [supabase.com](https://supabase.com).
2. In the **SQL Editor**, run the contents of `supabase/migrations/0001_init.sql`.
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

## AI chat

The assistant (`app/api/chat/route.ts`) runs Claude (`claude-opus-4-8`) in a streaming tool-use loop with four tools: `list_projects`, `get_project_details`, `search_hub`, `get_status_reports`. Tool calls execute against Supabase **as the signed-in user**, so RLS decides what the model can see. Conversations are stored per-user.

Good prompts to try as the internal team:
- *"Which projects used a RAG architecture, and what retrieval approach did they pick?"*
- *"What lessons learned do we have about client test environments?"*
- *"Summarise the risks across all active projects."*

## Notes & next steps

- **Artefact files** live in a private Supabase Storage bucket; downloads go through `/api/artefacts/[id]/download`, which checks visibility via RLS before minting a 5-minute signed URL.
- The chat searches structured content and artefact *metadata/descriptions* — write a sentence of description when adding artefacts and the assistant gets dramatically more useful. Extracting full text from uploaded PDFs/PPTX into the search index is a natural next step.
- Other candidate next steps: per-project activity feed, email notifications on published reports, conversation history UI for past chats.
