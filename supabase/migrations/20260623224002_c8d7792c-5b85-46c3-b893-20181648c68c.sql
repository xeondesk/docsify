
-- doc_pages
DROP POLICY IF EXISTS "authenticated insert pages" ON public.doc_pages;
DROP POLICY IF EXISTS "authenticated update pages" ON public.doc_pages;
DROP POLICY IF EXISTS "authenticated delete pages" ON public.doc_pages;

CREATE POLICY "authenticated insert pages" ON public.doc_pages
  FOR INSERT TO authenticated WITH CHECK (auth.uid() IS NOT NULL);
CREATE POLICY "authenticated update pages" ON public.doc_pages
  FOR UPDATE TO authenticated USING (auth.uid() IS NOT NULL) WITH CHECK (auth.uid() IS NOT NULL);
CREATE POLICY "authenticated delete pages" ON public.doc_pages
  FOR DELETE TO authenticated USING (auth.uid() IS NOT NULL);

-- doc_chunks
DROP POLICY IF EXISTS "authenticated insert chunks" ON public.doc_chunks;
DROP POLICY IF EXISTS "authenticated update chunks" ON public.doc_chunks;
DROP POLICY IF EXISTS "authenticated delete chunks" ON public.doc_chunks;

CREATE POLICY "authenticated insert chunks" ON public.doc_chunks
  FOR INSERT TO authenticated WITH CHECK (auth.uid() IS NOT NULL);
CREATE POLICY "authenticated update chunks" ON public.doc_chunks
  FOR UPDATE TO authenticated USING (auth.uid() IS NOT NULL) WITH CHECK (auth.uid() IS NOT NULL);
CREATE POLICY "authenticated delete chunks" ON public.doc_chunks
  FOR DELETE TO authenticated USING (auth.uid() IS NOT NULL);

-- doc_versions
DROP POLICY IF EXISTS "authenticated insert versions" ON public.doc_versions;
CREATE POLICY "authenticated insert versions" ON public.doc_versions
  FOR INSERT TO authenticated WITH CHECK (auth.uid() IS NOT NULL);
