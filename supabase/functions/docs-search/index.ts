import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  const authHeader = req.headers.get("Authorization");
  if (!authHeader?.startsWith("Bearer ")) {
    return new Response(JSON.stringify({ error: "Unauthorized" }), {
      status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
  const authClient = createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("SUPABASE_ANON_KEY")!,
    { global: { headers: { Authorization: authHeader } } },
  );
  const token = authHeader.replace("Bearer ", "");
  const { data: claimsData, error: claimsErr } = await authClient.auth.getClaims(token);
  if (claimsErr || !claimsData?.claims) {
    return new Response(JSON.stringify({ error: "Unauthorized" }), {
      status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }

  try {
    const { query, k } = await req.json();
    if (!query || typeof query !== "string" || query.trim().length < 2) {
      return new Response(JSON.stringify({ results: [] }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    const supabase = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
    const { data: matches, error } = await supabase.rpc("search_doc_chunks", {
      q: query, match_count: k ?? 8,
    });
    if (error) throw error;

    const pageIds = Array.from(new Set((matches ?? []).map((m: { page_id: string }) => m.page_id)));
    const { data: pages } = await supabase
      .from("doc_pages").select("id, slug, title").in("id", pageIds);
    const pageMap = new Map((pages ?? []).map((p: { id: string; slug: string; title: string }) => [p.id, p]));

    const results = (matches ?? []).map((m: {
      page_id: string; heading: string | null; anchor: string | null; content: string; score: number;
    }) => {
      const p = pageMap.get(m.page_id);
      return {
        page_id: m.page_id,
        page_slug: p?.slug ?? "",
        page_title: p?.title ?? "Untitled",
        heading: m.heading,
        anchor: m.anchor,
        snippet: m.content.length > 280 ? m.content.slice(0, 280) + "…" : m.content,
        score: Math.min(1, m.score),
      };
    });

    return new Response(JSON.stringify({ results }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    console.error("docs-search error:", e);
    return new Response(JSON.stringify({ error: e instanceof Error ? e.message : "Unknown error" }), {
      status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
