-- Enable pgvector for semantic search
create extension if not exists vector;

-- Pages and folders
create table public.doc_pages (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  title text not null,
  parent_id uuid references public.doc_pages(id) on delete cascade,
  content text not null default '',
  position int not null default 0,
  is_folder boolean not null default false,
  icon text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index doc_pages_parent_idx on public.doc_pages(parent_id);
create index doc_pages_slug_idx on public.doc_pages(slug);

-- Chunks with embeddings (768 dims for Gemini text-embedding-004)
create table public.doc_chunks (
  id uuid primary key default gen_random_uuid(),
  page_id uuid not null references public.doc_pages(id) on delete cascade,
  heading text,
  anchor text,
  content text not null,
  embedding vector(768),
  position int not null default 0,
  created_at timestamptz not null default now()
);

create index doc_chunks_page_idx on public.doc_chunks(page_id);
create index doc_chunks_embedding_idx on public.doc_chunks
  using ivfflat (embedding vector_cosine_ops) with (lists = 100);

-- Version history
create table public.doc_versions (
  id uuid primary key default gen_random_uuid(),
  page_id uuid not null references public.doc_pages(id) on delete cascade,
  content text not null,
  created_at timestamptz not null default now()
);

create index doc_versions_page_idx on public.doc_versions(page_id, created_at desc);

-- updated_at trigger
create or replace function public.set_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger doc_pages_updated_at
before update on public.doc_pages
for each row execute function public.set_updated_at();

-- RLS: public access for now (single-tenant, no auth yet)
alter table public.doc_pages enable row level security;
alter table public.doc_chunks enable row level security;
alter table public.doc_versions enable row level security;

create policy "public read pages" on public.doc_pages for select using (true);
create policy "public write pages" on public.doc_pages for insert with check (true);
create policy "public update pages" on public.doc_pages for update using (true);
create policy "public delete pages" on public.doc_pages for delete using (true);

create policy "public read chunks" on public.doc_chunks for select using (true);
create policy "public write chunks" on public.doc_chunks for insert with check (true);
create policy "public update chunks" on public.doc_chunks for update using (true);
create policy "public delete chunks" on public.doc_chunks for delete using (true);

create policy "public read versions" on public.doc_versions for select using (true);
create policy "public write versions" on public.doc_versions for insert with check (true);

-- Semantic search RPC
create or replace function public.match_doc_chunks(
  query_embedding vector(768),
  match_count int default 8
)
returns table (
  id uuid,
  page_id uuid,
  heading text,
  anchor text,
  content text,
  similarity float
)
language sql stable
as $$
  select
    c.id,
    c.page_id,
    c.heading,
    c.anchor,
    c.content,
    1 - (c.embedding <=> query_embedding) as similarity
  from public.doc_chunks c
  where c.embedding is not null
  order by c.embedding <=> query_embedding
  limit match_count;
$$;