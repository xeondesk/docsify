import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import DocsSidebar from "@/components/docs/DocsSidebar";
import MarkdownEditor from "@/components/docs/MarkdownEditor";
import MarkdownPreview from "@/components/docs/MarkdownPreview";
import AIAssistant from "@/components/docs/AIAssistant";
import EditorHeader, { ViewMode } from "@/components/docs/EditorHeader";
import CommandPalette from "@/components/docs/CommandPalette";
import {
  buildTree,
  createPage,
  fetchAllPages,
  findNodeById,
  reindexPage,
  snapshotVersion,
  updatePageContent,
} from "@/lib/docs-api";

const Index = () => {
  const qc = useQueryClient();
  const [activeId, setActiveId] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<ViewMode>("split");
  const [aiOpen, setAiOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [draftContent, setDraftContent] = useState<string | null>(null);
  const [pendingAnchor, setPendingAnchor] = useState<string | null>(null);
  const saveTimer = useRef<number | null>(null);
  const lastSavedFor = useRef<string | null>(null);

  const { data: pages = [], isLoading } = useQuery({
    queryKey: ["doc_pages"],
    queryFn: fetchAllPages,
  });

  const tree = useMemo(() => buildTree(pages), [pages]);

  // Pick a default active page once data is loaded.
  useEffect(() => {
    if (!activeId && pages.length > 0) {
      const firstLeaf = pages.find((p) => !p.is_folder);
      if (firstLeaf) setActiveId(firstLeaf.id);
    }
  }, [pages, activeId]);

  const activeNode = activeId ? findNodeById(tree, activeId) : null;

  // Reset draft when page changes
  useEffect(() => {
    setDraftContent(null);
    lastSavedFor.current = activeId;
  }, [activeId]);

  // Scroll to anchor after page loads
  useEffect(() => {
    if (!pendingAnchor) return;
    const t = window.setTimeout(() => {
      const el = document.getElementById(pendingAnchor);
      if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
      setPendingAnchor(null);
    }, 250);
    return () => window.clearTimeout(t);
  }, [pendingAnchor, activeId]);

  const content = draftContent ?? activeNode?.content ?? "";
  const hasChanges = draftContent !== null && draftContent !== activeNode?.content;

  const saveMutation = useMutation({
    mutationFn: async ({ id, content }: { id: string; content: string }) => {
      await updatePageContent(id, content);
      await snapshotVersion(id, content);
      reindexPage(id).catch((e) => console.warn("reindex failed", e));
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["doc_pages"] });
      toast.success("Saved & reindexed");
    },
    onError: (e: Error) => toast.error(e.message ?? "Save failed"),
  });

  const createMutation = useMutation({
    mutationFn: createPage,
    onSuccess: (page) => {
      qc.invalidateQueries({ queryKey: ["doc_pages"] });
      setActiveId(page.id);
    },
    onError: (e: Error) => toast.error(e.message ?? "Create failed"),
  });

  const handleContentChange = (newContent: string) => {
    setDraftContent(newContent);
    if (saveTimer.current) window.clearTimeout(saveTimer.current);
    if (!activeId) return;
    const id = activeId;
    saveTimer.current = window.setTimeout(() => {
      updatePageContent(id, newContent)
        .then(() => {
          qc.setQueryData(["doc_pages"], (old: typeof pages | undefined) =>
            (old ?? []).map((p) => (p.id === id ? { ...p, content: newContent } : p)),
          );
        })
        .catch((e) => console.warn("autosave failed", e));
    }, 1200);
  };

  const handleManualSave = () => {
    if (!activeId || !hasChanges) return;
    saveMutation.mutate({ id: activeId, content });
  };

  const handleAIInsert = (text: string) => {
    handleContentChange(content + "\n\n" + text);
  };

  const handleJump = useCallback((pageId: string, anchor: string | null) => {
    setActiveId(pageId);
    setViewMode((m) => (m === "editor" ? "split" : m));
    setPendingAnchor(anchor);
  }, []);

  const handleAddPage = (parentId: string | null) => {
    const title = window.prompt(parentId ? "New page title:" : "New folder name:");
    if (!title?.trim()) return;
    createMutation.mutate({
      title: title.trim(),
      parent_id: parentId,
      is_folder: parentId === null,
      icon: parentId === null ? "book" : undefined,
    });
  };

  return (
    <div className="flex h-screen overflow-hidden bg-background">
      <DocsSidebar
        tree={tree}
        activeId={activeId}
        onSelect={setActiveId}
        onAddPage={handleAddPage}
        onOpenSearch={() => setPaletteOpen(true)}
        loading={isLoading}
      />

      <div className="flex-1 flex flex-col min-w-0">
        <EditorHeader
          viewMode={viewMode}
          onViewModeChange={setViewMode}
          aiOpen={aiOpen}
          onToggleAI={() => setAiOpen(!aiOpen)}
          fileName={activeNode?.title ?? "Untitled"}
          hasChanges={hasChanges}
          onSave={handleManualSave}
          saving={saveMutation.isPending}
        />

        <div className="flex-1 flex min-h-0">
          <div className="flex-1 flex min-w-0">
            {(viewMode === "editor" || viewMode === "split") && (
              <div className={viewMode === "split" ? "w-1/2 border-r border-border" : "w-full"}>
                <MarkdownEditor
                  content={content}
                  onChange={handleContentChange}
                  fileName={activeNode?.slug ?? "untitled.md"}
                />
              </div>
            )}
            {(viewMode === "preview" || viewMode === "split") && (
              <div className={viewMode === "split" ? "w-1/2" : "w-full"}>
                <MarkdownPreview content={content} showToc={viewMode === "preview"} />
              </div>
            )}
          </div>

          <AIAssistant
            isOpen={aiOpen}
            onClose={() => setAiOpen(false)}
            onInsert={handleAIInsert}
            onJumpToSource={handleJump}
            currentContent={content}
          />
        </div>
      </div>

      <CommandPalette
        open={paletteOpen}
        onOpenChange={setPaletteOpen}
        onJump={handleJump}
      />
    </div>
  );
};

export default Index;
