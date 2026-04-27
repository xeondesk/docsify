import { useState } from "react";
import { ChevronRight, FileText, Rocket, Code, BookOpen, Sparkles, Search, Plus, Loader2 } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { DocNode } from "@/lib/docs-api";

const iconMap: Record<string, React.ReactNode> = {
  rocket: <Rocket className="w-4 h-4" />,
  code: <Code className="w-4 h-4" />,
  book: <BookOpen className="w-4 h-4" />,
};

interface DocsSidebarProps {
  tree: DocNode[];
  activeId: string | null;
  onSelect: (id: string) => void;
  onAddPage: (parentId: string | null) => void;
  onOpenSearch: () => void;
  loading?: boolean;
}

function FolderItem({
  node,
  activeId,
  onSelect,
  onAddPage,
  depth = 0,
}: {
  node: DocNode;
  activeId: string | null;
  onSelect: (id: string) => void;
  onAddPage: (parentId: string | null) => void;
  depth?: number;
}) {
  const [open, setOpen] = useState(true);

  if (!node.is_folder) {
    const isActive = node.id === activeId;
    return (
      <button
        onClick={() => onSelect(node.id)}
        className={`relative w-full text-left px-3 py-1.5 rounded-md text-sm flex items-center gap-2 transition-all duration-150 ${
          isActive
            ? "bg-docs-sidebar-accent/10 text-docs-sidebar-fg-active font-medium"
            : "text-docs-sidebar-fg hover:text-docs-sidebar-fg-active hover:bg-docs-sidebar-hover"
        }`}
        style={{ paddingLeft: `${depth * 12 + 12}px` }}
      >
        <FileText className="w-3.5 h-3.5 shrink-0 opacity-50" />
        <span className="truncate">{node.title}</span>
        {isActive && (
          <motion.div
            layoutId="sidebar-indicator"
            className="absolute left-0 w-0.5 h-5 bg-docs-sidebar-accent rounded-r-full"
          />
        )}
      </button>
    );
  }

  return (
    <div className="group/folder">
      <div className="flex items-center group">
        <button
          onClick={() => setOpen(!open)}
          className="flex-1 text-left px-3 py-2 text-xs font-semibold uppercase tracking-wider text-docs-sidebar-fg/60 hover:text-docs-sidebar-fg-active flex items-center gap-2 transition-colors"
          style={{ paddingLeft: `${depth * 12 + 12}px` }}
        >
          <ChevronRight
            className={`w-3 h-3 transition-transform duration-200 ${open ? "rotate-90" : ""}`}
          />
          {node.icon && iconMap[node.icon]}
          <span className="truncate">{node.title}</span>
        </button>
        <button
          onClick={(e) => {
            e.stopPropagation();
            onAddPage(node.id);
          }}
          className="opacity-0 group-hover:opacity-100 mr-2 p-1 rounded hover:bg-docs-sidebar-hover text-docs-sidebar-fg/60 hover:text-docs-sidebar-fg-active transition-opacity"
          title="Add page in this folder"
        >
          <Plus className="w-3 h-3" />
        </button>
      </div>
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="overflow-hidden"
          >
            {node.children.map((child) => (
              <FolderItem
                key={child.id}
                node={child}
                activeId={activeId}
                onSelect={onSelect}
                onAddPage={onAddPage}
                depth={depth + 1}
              />
            ))}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export default function DocsSidebar({ tree, activeId, onSelect, onAddPage, onOpenSearch, loading }: DocsSidebarProps) {
  return (
    <div className="w-64 h-full bg-docs-sidebar-bg border-r border-docs-sidebar-border flex flex-col">
      {/* Logo */}
      <div className="p-4 border-b border-docs-sidebar-border">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-lg bg-primary flex items-center justify-center">
            <Sparkles className="w-4 h-4 text-primary-foreground" />
          </div>
          <span className="text-docs-sidebar-fg-active font-semibold text-base tracking-tight" style={{ fontFamily: "'Space Grotesk', sans-serif" }}>
            DocuForge
          </span>
        </div>
      </div>

      {/* Search */}
      <div className="p-3">
        <button
          onClick={onOpenSearch}
          className="w-full flex items-center gap-2 px-3 py-2 rounded-lg bg-docs-sidebar-hover text-docs-sidebar-fg text-sm hover:bg-docs-sidebar-hover/80 transition-colors"
        >
          <Search className="w-3.5 h-3.5 opacity-50" />
          <span className="opacity-50">Search docs...</span>
          <kbd className="ml-auto text-[10px] px-1.5 py-0.5 rounded bg-docs-sidebar-border text-docs-sidebar-fg/50">⌘K</kbd>
        </button>
      </div>

      {/* Navigation */}
      <nav className="flex-1 overflow-y-auto custom-scrollbar px-2 py-1 space-y-1">
        {loading && (
          <div className="flex items-center justify-center py-8 text-docs-sidebar-fg/50">
            <Loader2 className="w-4 h-4 animate-spin" />
          </div>
        )}
        {!loading && tree.map((node) => (
          <FolderItem
            key={node.id}
            node={node}
            activeId={activeId}
            onSelect={onSelect}
            onAddPage={onAddPage}
          />
        ))}
      </nav>

      {/* Footer */}
      <div className="p-3 border-t border-docs-sidebar-border space-y-2">
        <button
          onClick={() => onAddPage(null)}
          className="w-full flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-md bg-docs-sidebar-hover text-docs-sidebar-fg hover:text-docs-sidebar-fg-active text-xs transition-colors"
        >
          <Plus className="w-3 h-3" />
          New folder
        </button>
        <div className="flex items-center gap-2 text-docs-sidebar-fg/50 text-xs px-1">
          <div className="w-2 h-2 rounded-full bg-primary animate-pulse" />
          AI-powered editing
        </div>
      </div>
    </div>
  );
}
