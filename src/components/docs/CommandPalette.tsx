import { useEffect, useState, useCallback, useRef } from "react";
import { Search, FileText, ArrowRight, Sparkles, Loader2 } from "lucide-react";
import {
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import { searchDocs, type SearchResult } from "@/lib/docs-api";

interface CommandPaletteProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onJump: (pageId: string, anchor: string | null) => void;
}

export default function CommandPalette({ open, onOpenChange, onJump }: CommandPaletteProps) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<SearchResult[]>([]);
  const [loading, setLoading] = useState(false);
  const debounceRef = useRef<number | null>(null);

  const runSearch = useCallback(async (q: string) => {
    if (q.trim().length < 2) {
      setResults([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const r = await searchDocs(q);
      setResults(r);
    } catch (e) {
      console.error(e);
      setResults([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (debounceRef.current) window.clearTimeout(debounceRef.current);
    debounceRef.current = window.setTimeout(() => runSearch(query), 220);
    return () => {
      if (debounceRef.current) window.clearTimeout(debounceRef.current);
    };
  }, [query, runSearch]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        onOpenChange(!open);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onOpenChange]);

  return (
    <CommandDialog open={open} onOpenChange={onOpenChange}>
      <div className="flex items-center border-b border-border px-3" cmdk-input-wrapper="">
        <Search className="mr-2 h-4 w-4 shrink-0 opacity-50" />
        <CommandInput
          placeholder="Search docs semantically..."
          value={query}
          onValueChange={setQuery}
          className="border-0"
        />
        {loading && <Loader2 className="ml-2 h-4 w-4 animate-spin opacity-50" />}
      </div>
      <CommandList className="max-h-[400px]">
        {!loading && query.length >= 2 && results.length === 0 && (
          <CommandEmpty>No results found.</CommandEmpty>
        )}
        {query.length < 2 && (
          <div className="px-4 py-6 text-center text-sm text-muted-foreground">
            <Sparkles className="w-5 h-5 mx-auto mb-2 text-primary" />
            AI-powered semantic search. Type at least 2 characters.
          </div>
        )}
        {results.length > 0 && (
          <CommandGroup heading="Top matches">
            {results.map((r) => (
              <CommandItem
                key={r.page_id + (r.anchor ?? "") + r.snippet.slice(0, 16)}
                value={r.page_slug + (r.heading ?? "") + r.snippet}
                onSelect={() => {
                  onJump(r.page_id, r.anchor);
                  onOpenChange(false);
                }}
                className="flex flex-col items-start gap-1 py-3"
              >
                <div className="flex items-center gap-2 w-full">
                  <FileText className="w-3.5 h-3.5 text-muted-foreground shrink-0" />
                  <span className="font-medium text-sm">{r.page_title}</span>
                  {r.heading && (
                    <>
                      <ArrowRight className="w-3 h-3 text-muted-foreground" />
                      <span className="text-xs text-muted-foreground">{r.heading}</span>
                    </>
                  )}
                  <span className="ml-auto text-[10px] text-muted-foreground tabular-nums">
                    {Math.round(r.score * 100)}%
                  </span>
                </div>
                <p className="text-xs text-muted-foreground line-clamp-2 pl-6">
                  {r.snippet}
                </p>
              </CommandItem>
            ))}
          </CommandGroup>
        )}
      </CommandList>
    </CommandDialog>
  );
}
