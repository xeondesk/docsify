import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

interface Chunk {
  heading: string | null;
  anchor: string | null;
  content: string;
}

function slugifyAnchor(s: string) {
  return s
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, "")
    .trim()
    .replace(/\s+/g, "-");
}

function chunkMarkdown(md: string): Chunk[] {
  const lines = md.split("\n");
  const chunks: Chunk[] = [];
  let currentHeading: string | null = null;
  let currentAnchor: string | null = null;
  let buffer: string[] = [];

  const flush = () => {
    const content = buffer.join("\n").trim();
    if (content.length > 20) {
      chunks.push({ heading: currentHeading, anchor: currentAnchor, content });
    }
    buffer = [];
  };

  for (const line of lines) {
    const m = line.match(/^(#{1,3})\s+(.+)$/);
    if (m) {
      flush();
      currentHeading = m[2].trim();
      currentAnchor = slugifyAnchor(currentHeading);
    } else {
      buffer.push(line);
    }
  }
  flush();

  // Split overly-long chunks (>1200 chars) by paragraph.
  const final: Chunk[] = [];
  for (const c of chunks) {
    if (c.content.length <= 1200) {
      final.push(c);
      continue;
    }
    const paras = c.content.split(/\n\n+/);
    let buf = "";
    for (const p of paras) {
      if ((buf + "\n\n" + p).length > 1200 && buf) {
        final.push({ heading: c.heading, anchor: c.anchor, content: buf.trim() });
        buf = p;
      } else {
        buf = buf ? buf + "\n\n" + p : p;
      }
    }
    if (buf.trim()) final.push({ heading: c.heading, anchor: c.anchor, content: buf.trim() });
  }
  return final;
}

export async function embedTexts(texts: string[]): Promise<number[][]> {
  const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
  if (!LOVABLE_API_KEY) throw new Error("LOVABLE_API_KEY missing");
  const res = await fetch("https://ai.gateway.lovable.dev/v1/embeddings", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${LOVABLE_API_KEY}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: "google/text-embedding-004",
      input: texts,
    }),
  });
  if (!res.ok) {
    const t = await res.text();
    throw new Error(`Embeddings API error ${res.status}: ${t}`);
  }
  const json = await res.json();
  return json.data.map((d: { embedding: number[] }) => d.embedding);
}

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const { page_id } = await req.json();
    if (!page_id) {
      return new Response(JSON.stringify({ error: "page_id required" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
    );

    const { data: page, error: pageErr } = await supabase
      .from("doc_pages")
      .select("id, content, is_folder")
      .eq("id", page_id)
      .single();
    if (pageErr || !page) throw new Error(pageErr?.message ?? "Page not found");

    // Wipe existing chunks
    await supabase.from("doc_chunks").delete().eq("page_id", page_id);

    if (page.is_folder || !page.content?.trim()) {
      return new Response(JSON.stringify({ ok: true, chunks: 0 }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const chunks = chunkMarkdown(page.content);
    if (chunks.length === 0) {
      return new Response(JSON.stringify({ ok: true, chunks: 0 }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const embeddings = await embedTexts(
      chunks.map((c) => `${c.heading ?? ""}\n${c.content}`),
    );

    const rows = chunks.map((c, i) => ({
      page_id,
      heading: c.heading,
      anchor: c.anchor,
      content: c.content,
      embedding: embeddings[i] as unknown as string, // pgvector accepts JSON array
      position: i,
    }));

    const { error: insErr } = await supabase.from("doc_chunks").insert(rows);
    if (insErr) throw insErr;

    return new Response(JSON.stringify({ ok: true, chunks: rows.length }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    console.error("embed-docs error:", e);
    return new Response(
      JSON.stringify({ error: e instanceof Error ? e.message : "Unknown error" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } },
    );
  }
});
