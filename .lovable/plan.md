# Adapting your roadmap to this project

Your TODO targets a Next.js + Pinecone + Vercel stack. This project is **Vite + React + Lovable Cloud** (Supabase under the hood, with `pgvector` and edge functions). Most of your goals map cleanly — but a few items don't fit and should be swapped:

| Your plan | This project |
|---|---|
| Next.js App Router, file routing | Vite + React Router (already in place) |
| Pinecone / Upstash Vector | Supabase `pgvector` (free, built-in) |
| Vercel deploys + GitHub App | Lovable Publish + native GitHub sync |
| OpenAI API key | Lovable AI Gateway (no key needed) |
| MDX (`next-mdx-remote`) | `react-markdown` + custom block components (MDX-style) |
| Custom CLI (`docs-platform dev`) | Not applicable — Lovable handles dev/deploy |

Trying to build all 6 phases in one go would take many sessions. Below is a focused **next iteration** that lands the highest-impact pieces.

## What this iteration will build

### 1. Persistent docs in Lovable Cloud (replaces in-memory `sample-docs.ts`)
- New tables: `doc_pages` (id, slug, title, parent_id, content, position, updated_at) and `doc_versions` (snapshots on save).
- Seed with the existing sample docs.
- Sidebar, editor, and preview load from / save to the database.
- Auto-save with debounce + version snapshot on demand.
- No auth yet — single-tenant workspace. (Auth/multi-tenancy deferred.)

### 2. Semantic AI search (Cmd+K) with citations
- New table `doc_chunks` with a `pgvector` `embedding` column.
- Edge function `embed-docs`: chunks pages by heading, embeds via Lovable AI Gateway (`google/text-embedding-004`-equivalent through the gateway), upserts into `doc_chunks`. Triggered on save.
- Edge function `docs-search`: takes a query, embeds it, runs cosine similarity, returns top-K chunks with page slug + heading anchor.
- Cmd+K modal (shadcn `command`) with debounced search, grouped results, keyboard nav, and "jump to page + scroll to heading."

### 3. AI chat with cited sources (upgrade existing assistant)
- Extend `docs-ai` edge function: before answering, call the same retrieval pipeline to fetch top chunks, inject them as context, and instruct the model to cite sources as `[1]`, `[2]`.
- Render citations as clickable chips under each assistant message that jump to the source page.

### 4. Richer content blocks (MDX-style without MDX)
Custom `react-markdown` components for:
- **Callouts** — `> [!NOTE]`, `> [!WARNING]`, `> [!TIP]`, `> [!DANGER]` (GitHub-style alert syntax).
- **Code blocks** — filename label (from ` ```ts title="foo.ts" `), copy button, language badge, Shiki-like theming via `rehype-pretty-code` or a lightweight `prismjs` setup.
- **Tabs** — custom fenced block ` ```tabs ` with simple frontmatter parsing.
- Editor toolbar gets buttons to insert these blocks.

### 5. Auto Table of Contents
- Parse `h2`/`h3` from rendered markdown, render a sticky right-rail ToC in preview mode with scroll-spy active state.

### 6. Polish
- Dark mode toggle in `EditorHeader` (tokens already exist in `index.css`).
- "New page" / "New folder" actions in the sidebar (writes to `doc_pages`).
- Toast on save success/failure.

## Explicitly deferred (call out so you can pick next)

These are valuable but each is its own iteration — not in this batch:

- **Auth, multi-tenancy, private docs, SSO** — needs full auth flow + RLS redesign.
- **GitHub App with PR previews** — Lovable already has GitHub sync; a custom App is a separate product.
- **OpenAPI "Try It" playground** — sizable component, deserves its own pass.
- **Versioning (`/v1.0/` URL paths)** — schema impact; do after auth.
- **Analytics dashboard, unanswered-question tracking** — needs event pipeline.
- **Custom domains per tenant, CNAME routing** — Lovable provides custom domains for the whole app, not per-tenant.
- **Notion / Slack / Jira ingestion** — connector work per source.
- **Algolia hybrid search** — pgvector + ILIKE keyword fallback covers 90% at zero cost; revisit if quality demands it.
- **Self-correcting AI feedback loop** — meaningful only after we have analytics on unanswered questions.

## Technical notes

**Database (single migration):**
```sql
create extension if not exists vector;

create table doc_pages (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  title text not null,
  parent_id uuid references doc_pages(id) on delete cascade,
  content text not null default '',
  position int not null default 0,
  is_folder boolean not null default false,
  icon text,
  updated_at timestamptz not null default now()
);

create table doc_chunks (
  id uuid primary key default gen_random_uuid(),
  page_id uuid not null references doc_pages(id) on delete cascade,
  heading text,
  anchor text,
  content text not null,
  embedding vector(768),
  position int not null
);
create index on doc_chunks using ivfflat (embedding vector_cosine_ops) with (lists = 100);

create table doc_versions (
  id uuid primary key default gen_random_uuid(),
  page_id uuid not null references doc_pages(id) on delete cascade,
  content text not null,
  created_at timestamptz not null default now()
);
```
RLS: enabled, public read + public write for now (no auth yet) — tightened when auth lands.

**Edge functions to add:**
- `embed-docs` — upsert chunks for a page (called from client after save).
- `docs-search` — `{ query }` → `{ results: [{ page_slug, heading, anchor, snippet, score }] }`.
- `docs-ai` — extended to do retrieval before generation.

**Frontend additions:**
- `src/lib/docs-api.ts` — typed CRUD over `doc_pages`.
- `src/components/docs/CommandPalette.tsx` — Cmd+K modal.
- `src/components/docs/blocks/{Callout,CodeBlock,Tabs}.tsx`.
- `src/components/docs/TableOfContents.tsx`.
- `src/lib/markdown-components.tsx` — wires custom blocks into `ReactMarkdown`.
- `src/hooks/useDocPages.ts` — TanStack Query hooks.

**Embedding model:** Lovable AI Gateway exposes Gemini embeddings. We'll call them via the same edge function pattern, dimension 768 in `pgvector`.

## Diagram

```text
  Sidebar ─┐
           ├─► doc_pages (Postgres)
  Editor ──┘        │
                    │ on save
                    ▼
              embed-docs edge fn ──► Lovable AI (embeddings)
                    │                       │
                    ▼                       ▼
              doc_chunks (pgvector ◄────────┘)
                    ▲
                    │ similarity search
  Cmd+K ──► docs-search edge fn ──► results w/ anchors
  AI Chat ──► docs-ai edge fn ──► retrieval + generation w/ [1][2] citations
```

## Out of scope checklist (your roadmap items intentionally not in this iteration)

Phases 1.MDX/Contentlayer, 4 (CI/CD, CLI), 5 (multi-tenancy, auth gating, versioning, custom domains per tenant, analytics), 6 (Algolia, image WebP pipeline beyond what Lovable already does), and the "Live API Sync / Multi-source ingestion" differentiators.

Approve to start with the database migration and persistence layer, then layer search, citations, blocks, and ToC on top.