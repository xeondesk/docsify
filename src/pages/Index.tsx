import { useState } from "react";
import DocsSidebar from "@/components/docs/DocsSidebar";
import MarkdownEditor from "@/components/docs/MarkdownEditor";
import MarkdownPreview from "@/components/docs/MarkdownPreview";
import AIAssistant from "@/components/docs/AIAssistant";
import EditorHeader, { ViewMode } from "@/components/docs/EditorHeader";
import { sampleDocs, findDocById } from "@/lib/sample-docs";

const Index = () => {
  const [activeDocId, setActiveDocId] = useState("introduction");
  const [viewMode, setViewMode] = useState<ViewMode>("split");
  const [aiOpen, setAiOpen] = useState(false);
  const [docContents, setDocContents] = useState<Record<string, string>>({});

  const activeDoc = findDocById(sampleDocs, activeDocId);
  const content = activeDoc
    ? docContents[activeDocId] ?? activeDoc.content
    : "";
  const hasChanges = activeDoc
    ? docContents[activeDocId] !== undefined && docContents[activeDocId] !== activeDoc.content
    : false;

  const handleContentChange = (newContent: string) => {
    setDocContents((prev) => ({ ...prev, [activeDocId]: newContent }));
  };

  const handleAIInsert = (text: string) => {
    handleContentChange(content + "\n\n" + text);
  };

  return (
    <div className="flex h-screen overflow-hidden bg-background">
      {/* Sidebar */}
      <DocsSidebar
        items={sampleDocs}
        activeId={activeDocId}
        onSelect={setActiveDocId}
      />

      {/* Main area */}
      <div className="flex-1 flex flex-col min-w-0">
        <EditorHeader
          viewMode={viewMode}
          onViewModeChange={setViewMode}
          aiOpen={aiOpen}
          onToggleAI={() => setAiOpen(!aiOpen)}
          fileName={activeDoc?.name ?? "Untitled"}
          hasChanges={hasChanges}
        />

        <div className="flex-1 flex min-h-0">
          {/* Editor/Preview area */}
          <div className="flex-1 flex min-w-0">
            {(viewMode === "editor" || viewMode === "split") && (
              <div className={viewMode === "split" ? "w-1/2 border-r border-border" : "w-full"}>
                <MarkdownEditor
                  content={content}
                  onChange={handleContentChange}
                  fileName={activeDoc?.path ?? "untitled.md"}
                />
              </div>
            )}
            {(viewMode === "preview" || viewMode === "split") && (
              <div className={viewMode === "split" ? "w-1/2" : "w-full"}>
                <MarkdownPreview content={content} />
              </div>
            )}
          </div>

          {/* AI Panel */}
          <AIAssistant
            isOpen={aiOpen}
            onClose={() => setAiOpen(false)}
            onInsert={handleAIInsert}
            currentContent={content}
          />
        </div>
      </div>
    </div>
  );
};

export default Index;
