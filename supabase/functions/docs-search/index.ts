import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

async function embedQuery(text: string): Promise<number[]> {
  const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY")!;
  const res = await fetch("https://ai.gateway.lovable.dev/v1/embeddings", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${LOVABLE_API_KEY}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: "google/text-embedding-004",
      input: [text],
    }),
  });
  if (!res.ok) throw new Error(`Embed error ${res.status}: ${await res.text()}`);
  const json = await res.json();
  return json.data[0].embedding;
}

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });
  try {
    const { query, k } = await req.json();
    if (!query || typeof query !== "string" || query.trim().length < 2) {
      return new Response(JSON.stringify({ results: [] }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
    );

    const embedding = await embedQuery(query);

    const { data: matches, error } = await supabase.rpc("match_doc_chunks", {
      query_embedding: embedding as unknown as string,
      match_count: k ?? 8,
    });
    if (error) throw error;

    const pageIds = Array.from(new Set((matches ?? []).map((m: { page_id: string }) => m.page_id)));
    const { data: pages } = await supabase
      .from("doc_pages")
      .select("id, slug, title")
      .in("id", pageIds);
    const pageMap = new Map((pages ?? []).map((p: { id: string; slug: string; title: string }) => [p.id, p]));

    const results = (matches ?? []).map((m: {
      page_id: string;
      heading: string | null;
      anchor: string | null;
      content: string;
      similarity: number;
    }) => {
      const p = pageMap.get(m.page_id);
      return {
        page_id: m.page_id,
        page_slug: p?.slug ?? "",
        page_title: p?.title ?? "Untitled",
        heading: m.heading,
        anchor: m.anchor,
        snippet: m.content.length > 280 ? m.content.slice(0, 280) + "…" : m.content,
        score: m.similarity,
      };
    });

    return new Response(JSON.stringify({ results }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    console.error("docs-search error:", e);
    return new Response(
      JSON.stringify({ error: e instanceof Error ? e.message : "Unknown error" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } },
    );
  }
});
