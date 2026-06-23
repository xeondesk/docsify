
-- Move vector extension out of public schema
CREATE SCHEMA IF NOT EXISTS extensions;
ALTER EXTENSION vector SET SCHEMA extensions;

-- Lock down RLS: drop permissive public write/delete policies; require authenticated.

-- doc_pages
DROP POLICY IF EXISTS "public write pages" ON public.doc_pages;
DROP POLICY IF EXISTS "public update pages" ON public.doc_pages;
DROP POLICY IF EXISTS "public delete pages" ON public.doc_pages;

CREATE POLICY "authenticated insert pages" ON public.doc_pages
  FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "authenticated update pages" ON public.doc_pages
  FOR UPDATE TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "authenticated delete pages" ON public.doc_pages
  FOR DELETE TO authenticated USING (true);

-- doc_chunks
DROP POLICY IF EXISTS "public write chunks" ON public.doc_chunks;
DROP POLICY IF EXISTS "public update chunks" ON public.doc_chunks;
DROP POLICY IF EXISTS "public delete chunks" ON public.doc_chunks;

CREATE POLICY "authenticated insert chunks" ON public.doc_chunks
  FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "authenticated update chunks" ON public.doc_chunks
  FOR UPDATE TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "authenticated delete chunks" ON public.doc_chunks
  FOR DELETE TO authenticated USING (true);

-- doc_versions
DROP POLICY IF EXISTS "public write versions" ON public.doc_versions;
DROP POLICY IF EXISTS "public read versions" ON public.doc_versions;

CREATE POLICY "authenticated insert versions" ON public.doc_versions
  FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "authenticated read versions" ON public.doc_versions
  FOR SELECT TO authenticated USING (true);

-- Ensure grants are correct for authenticated role
GRANT SELECT, INSERT, UPDATE, DELETE ON public.doc_pages TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.doc_chunks TO authenticated;
GRANT SELECT, INSERT ON public.doc_versions TO authenticated;
