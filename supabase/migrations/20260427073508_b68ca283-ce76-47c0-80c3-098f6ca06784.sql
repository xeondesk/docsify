-- Add full-text search column + index
alter table public.doc_chunks add column if not exists tsv tsvector
  generated always as (to_tsvector('english', coalesce(heading, '') || ' ' || coalesce(content, ''))) stored;

create index if not exists doc_chunks_tsv_idx on public.doc_chunks using gin(tsv);

-- Lexical search RPC
create or replace function public.search_doc_chunks(
  q text,
  match_count int default 8
)
returns table (
  id uuid,
  page_id uuid,
  heading text,
  anchor text,
  content text,
  score float
)
language sql stable
set search_path = public
as $$
  select
    c.id,
    c.page_id,
    c.heading,
    c.anchor,
    c.content,
    ts_rank(c.tsv, websearch_to_tsquery('english', q)) as score
  from public.doc_chunks c
  where c.tsv @@ websearch_to_tsquery('english', q)
  order by score desc
  limit match_count;
$$;