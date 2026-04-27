const CHAT_URL = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/docs-ai`;

export type ChatMessage = { role: "user" | "assistant"; content: string };

export interface Citation {
  n: number;
  page_id: string;
  page_slug: string;
  page_title: string;
  heading: string | null;
  anchor: string | null;
}

export async function streamDocsAI({
  messages,
  currentContent,
  onDelta,
  onCitations,
  onDone,
  onError,
}: {
  messages: ChatMessage[];
  currentContent: string;
  onDelta: (text: string) => void;
  onCitations?: (citations: Citation[]) => void;
  onDone: () => void;
  onError: (error: string) => void;
}) {
  const resp = await fetch(CHAT_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY}`,
    },
    body: JSON.stringify({ messages, currentContent }),
  });

  if (!resp.ok) {
    const data = await resp.json().catch(() => ({ error: "Request failed" }));
    onError(data.error || `Error ${resp.status}`);
    return;
  }
  if (!resp.body) {
    onError("No response body");
    return;
  }

  const reader = resp.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  let streamDone = false;

  const handleData = (jsonStr: string) => {
    if (jsonStr === "[DONE]") {
      streamDone = true;
      return;
    }
    try {
      const parsed = JSON.parse(jsonStr);
      if (parsed.__citations && Array.isArray(parsed.__citations)) {
        onCitations?.(parsed.__citations);
        return;
      }
      const content = parsed.choices?.[0]?.delta?.content as string | undefined;
      if (content) onDelta(content);
    } catch {
      throw new Error("partial");
    }
  };

  while (!streamDone) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });

    let newlineIndex: number;
    while ((newlineIndex = buffer.indexOf("\n")) !== -1) {
      let line = buffer.slice(0, newlineIndex);
      buffer = buffer.slice(newlineIndex + 1);

      if (line.endsWith("\r")) line = line.slice(0, -1);
      if (line.startsWith(":") || line.trim() === "") continue;
      if (!line.startsWith("data: ")) continue;

      const jsonStr = line.slice(6).trim();
      try {
        handleData(jsonStr);
        if (streamDone) break;
      } catch {
        buffer = line + "\n" + buffer;
        break;
      }
    }
  }

  // Flush remaining
  if (buffer.trim()) {
    for (let raw of buffer.split("\n")) {
      if (!raw) continue;
      if (raw.endsWith("\r")) raw = raw.slice(0, -1);
      if (raw.startsWith(":") || raw.trim() === "") continue;
      if (!raw.startsWith("data: ")) continue;
      const jsonStr = raw.slice(6).trim();
      try {
        handleData(jsonStr);
      } catch {
        /* ignore */
      }
    }
  }

  onDone();
}
