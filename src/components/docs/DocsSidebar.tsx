import { useState } from "react";
import { ChevronRight, FileText, Rocket, Code, BookOpen, Sparkles, Search } from "lucide-react";
import { DocItem, isFolder } from "@/lib/sample-docs";
import { motion, AnimatePresence } from "framer-motion";

const iconMap: Record<string, React.ReactNode> = {
  rocket: <Rocket className="w-4 h-4" />,
  code: <Code className="w-4 h-4" />,
  book: <BookOpen className="w-4 h-4" />,
};

interface DocsSidebarProps {
  items: DocItem[];
  activeId: string;
  onSelect: (id: string) => void;
}

function FolderItem({
  item,
  activeId,
  onSelect,
  depth = 0,
}: {
  item: DocItem;
  activeId: string;
  onSelect: (id: string) => void;
  depth?: number;
}) {
  const [open, setOpen] = useState(true);

  if (!isFolder(item)) {
    const isActive = item.id === activeId;
    return (
      <button
        onClick={() => onSelect(item.id)}
        className={`w-full text-left px-3 py-1.5 rounded-md text-sm flex items-center gap-2 transition-all duration-150 ${
          isActive
            ? "bg-docs-sidebar-accent/10 text-docs-sidebar-fg-active font-medium"
            : "text-docs-sidebar-fg hover:text-docs-sidebar-fg-active hover:bg-docs-sidebar-hover"
        }`}
        style={{ paddingLeft: `${depth * 12 + 12}px` }}
      >
        <FileText className="w-3.5 h-3.5 shrink-0 opacity-50" />
        {item.name}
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
    <div>
      <button
        onClick={() => setOpen(!open)}
        className="w-full text-left px-3 py-2 text-xs font-semibold uppercase tracking-wider text-docs-sidebar-fg/60 hover:text-docs-sidebar-fg-active flex items-center gap-2 transition-colors"
        style={{ paddingLeft: `${depth * 12 + 12}px` }}
      >
        <ChevronRight
          className={`w-3 h-3 transition-transform duration-200 ${open ? "rotate-90" : ""}`}
        />
        {item.icon && iconMap[item.icon]}
        {item.name}
      </button>
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="overflow-hidden"
          >
            {item.children.map((child) => (
              <FolderItem
                key={isFolder(child) ? child.id : child.id}
                item={child}
                activeId={activeId}
                onSelect={onSelect}
                depth={depth + 1}
              />
            ))}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export default function DocsSidebar({ items, activeId, onSelect }: DocsSidebarProps) {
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
        <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-docs-sidebar-hover text-docs-sidebar-fg text-sm">
          <Search className="w-3.5 h-3.5 opacity-50" />
          <span className="opacity-50">Search docs...</span>
          <kbd className="ml-auto text-[10px] px-1.5 py-0.5 rounded bg-docs-sidebar-border text-docs-sidebar-fg/50">⌘K</kbd>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 overflow-y-auto custom-scrollbar px-2 py-1 space-y-1">
        {items.map((item) => (
          <FolderItem key={item.id} item={item} activeId={activeId} onSelect={onSelect} />
        ))}
      </nav>

      {/* Footer */}
      <div className="p-3 border-t border-docs-sidebar-border">
        <div className="flex items-center gap-2 text-docs-sidebar-fg/50 text-xs">
          <div className="w-2 h-2 rounded-full bg-primary animate-pulse" />
          AI-powered editing
        </div>
      </div>
    </div>
  );
}
