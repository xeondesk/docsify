import { Eye, Code, Columns, Sparkles, GitBranch, Save } from "lucide-react";

export type ViewMode = "editor" | "preview" | "split";

interface EditorHeaderProps {
  viewMode: ViewMode;
  onViewModeChange: (mode: ViewMode) => void;
  aiOpen: boolean;
  onToggleAI: () => void;
  fileName: string;
  hasChanges: boolean;
  onSave?: () => void;
  saving?: boolean;
}

export default function EditorHeader({
  viewMode,
  onViewModeChange,
  aiOpen,
  onToggleAI,
  fileName,
  hasChanges,
  onSave,
  saving,
}: EditorHeaderProps) {
  const viewButtons: { mode: ViewMode; icon: typeof Code; label: string }[] = [
    { mode: "editor", icon: Code, label: "Editor" },
    { mode: "split", icon: Columns, label: "Split" },
    { mode: "preview", icon: Eye, label: "Preview" },
  ];

  return (
    <div className="flex items-center justify-between px-4 py-2 border-b border-border bg-background">
      <div className="flex items-center gap-3">
        <div className="flex items-center gap-1.5 text-sm text-muted-foreground">
          <GitBranch className="w-3.5 h-3.5" />
          <span className="font-mono text-xs">main</span>
        </div>
        <div className="w-px h-4 bg-border" />
        <span className="text-sm font-medium text-foreground">{fileName}</span>
        {hasChanges && (
          <span className="w-2 h-2 rounded-full bg-primary" />
        )}
      </div>

      <div className="flex items-center gap-2">
        {/* View toggle */}
        <div className="flex items-center bg-secondary rounded-lg p-0.5">
          {viewButtons.map((btn) => (
            <button
              key={btn.mode}
              onClick={() => onViewModeChange(btn.mode)}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-all ${
                viewMode === btn.mode
                  ? "bg-background text-foreground shadow-sm"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              <btn.icon className="w-3.5 h-3.5" />
              {btn.label}
            </button>
          ))}
        </div>

        <div className="w-px h-4 bg-border" />

        {/* AI toggle */}
        <button
          onClick={onToggleAI}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
            aiOpen
              ? "bg-primary text-primary-foreground"
              : "bg-secondary text-muted-foreground hover:text-foreground"
          }`}
        >
          <Sparkles className="w-3.5 h-3.5" />
          AI
        </button>

        {/* Save */}
        <button
          onClick={onSave}
          disabled={!hasChanges || saving}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-primary text-primary-foreground text-xs font-medium hover:bg-primary/90 transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
        >
          <Save className="w-3.5 h-3.5" />
          {saving ? "Saving…" : "Save & Index"}
        </button>
      </div>
    </div>
  );
}
