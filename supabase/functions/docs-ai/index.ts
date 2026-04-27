import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

async function embedQuery(text: string, key: string): Promise<number[] | null> {
  try {
    const res = await fetch("https://ai.gateway.lovable.dev/v1/embeddings", {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({ model: "google/text-embedding-004", input: [text] }),
    });
    if (!res.ok) return null;
    const json = await res.json();
    return json.data[0].embedding;
  } catch {
    return null;
  }
}

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const { messages, currentContent } = await req.json();
    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) throw new Error("LOVABLE_API_KEY is not configured");

    // Retrieval: embed the latest user message and pull top chunks across the docs.
    const lastUser = [...messages].reverse().find((m: { role: string }) => m.role === "user");
    let citations: { n: number; page_id: string; page_slug: string; page_title: string; heading: string | null; anchor: string | null }[] = [];
    let retrievedContext = "";

    if (lastUser?.content) {
      const supabase = createClient(
        Deno.env.get("SUPABASE_URL")!,
        Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
      );
      const emb = await embedQuery(lastUser.content, LOVABLE_API_KEY);
      if (emb) {
        const { data: matches } = await supabase.rpc("match_doc_chunks", {
          query_embedding: emb as unknown as string,
          match_count: 5,
        });
        if (matches && matches.length > 0) {
          const pageIds = Array.from(new Set(matches.map((m: { page_id: string }) => m.page_id)));
          const { data: pages } = await supabase
            .from("doc_pages")
            .select("id, slug, title")
            .in("id", pageIds);
          const pageMap = new Map(
            (pages ?? []).map((p: { id: string; slug: string; title: string }) => [p.id, p]),
          );
          citations = matches.map((m: { page_id: string; heading: string | null; anchor: string | null }, i: number) => {
            const p = pageMap.get(m.page_id);
            return {
              n: i + 1,
              page_id: m.page_id,
              page_slug: p?.slug ?? "",
              page_title: p?.title ?? "Untitled",
              heading: m.heading,
              anchor: m.anchor,
            };
          });
          retrievedContext = matches
            .map((m: { content: string }, i: number) => `[${i + 1}] ${m.content}`)
            .join("\n\n---\n\n");
        }
      }
    }

    const systemPrompt = `You are an expert technical documentation assistant embedded in a docs editor.

Your capabilities:
- **Rewrite/Improve**: Enhance clarity, grammar, structure, and tone of existing docs
- **Generate**: Create new documentation sections, code examples, API references, guides
- **Answer questions** about the docs using the retrieved context below

Guidelines:
- Write in clear, concise technical prose using proper markdown
- When you use information from the retrieved context, cite it inline as [1], [2], etc.
- Match the style and tone of the existing documentation
- Prefer concrete, runnable examples

${retrievedContext ? `\n## Retrieved context from the documentation\n\n${retrievedContext}\n` : ""}
${currentContent ? `\n## The user is currently editing this page\n\n\`\`\`markdown\n${currentContent}\n\`\`\`` : ""}`;

    const aiResp = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: { Authorization: `Bearer ${LOVABLE_API_KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        model: "google/gemini-3-flash-preview",
        messages: [{ role: "system", content: systemPrompt }, ...messages],
        stream: true,
      }),
    });

    if (!aiResp.ok) {
      if (aiResp.status === 429) {
        return new Response(JSON.stringify({ error: "Rate limit exceeded. Please try again in a moment." }), {
          status: 429,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      if (aiResp.status === 402) {
        return new Response(JSON.stringify({ error: "AI credits exhausted. Add credits in Settings → Workspace → Usage." }), {
          status: 402,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      console.error("AI gateway error:", aiResp.status, await aiResp.text());
      return new Response(JSON.stringify({ error: "AI gateway error" }), {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Stream the body and append a final SSE event with citations.
    const stream = new ReadableStream({
      async start(controller) {
        const reader = aiResp.body!.getReader();
        try {
          while (true) {
            const { done, value } = await reader.read();
            if (done) break;
            controller.enqueue(value);
          }
          // Emit citations as a custom SSE event so the client can render source chips.
          const meta = `\ndata: ${JSON.stringify({ __citations: citations })}\n\n`;
          controller.enqueue(new TextEncoder().encode(meta));
        } finally {
          controller.close();
        }
      },
    });

    return new Response(stream, {
      headers: { ...corsHeaders, "Content-Type": "text/event-stream" },
    });
  } catch (e) {
    console.error("docs-ai error:", e);
    return new Response(
      JSON.stringify({ error: e instanceof Error ? e.message : "Unknown error" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } },
    );
  }
});
