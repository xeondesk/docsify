create or replace function public.set_updated_at()
returns trigger language plpgsql
set search_path = public
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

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
set search_path = public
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