import { useRef, useEffect } from "react";
import { Bold, Italic, Code, List, Heading1, Heading2, Link, Image, Quote, Info } from "lucide-react";

interface MarkdownEditorProps {
  content: string;
  onChange: (content: string) => void;
  fileName: string;
}

const toolbarButtons = [
  { icon: Bold, label: "Bold", prefix: "**", suffix: "**" },
  { icon: Italic, label: "Italic", prefix: "_", suffix: "_" },
  { icon: Code, label: "Code", prefix: "`", suffix: "`" },
  { icon: Heading1, label: "H1", prefix: "# ", suffix: "" },
  { icon: Heading2, label: "H2", prefix: "## ", suffix: "" },
  { icon: List, label: "List", prefix: "- ", suffix: "" },
  { icon: Quote, label: "Quote", prefix: "> ", suffix: "" },
  { icon: Link, label: "Link", prefix: "[", suffix: "](url)" },
  { icon: Image, label: "Image", prefix: "![alt](", suffix: ")" },
  { icon: Info, label: "Callout", prefix: "> [!NOTE]\n> ", suffix: "" },
];

export default function MarkdownEditor({ content, onChange, fileName }: MarkdownEditorProps) {
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const lineNumbersRef = useRef<HTMLDivElement>(null);

  const lines = content.split("\n");
  const lineCount = lines.length;

  useEffect(() => {
    const textarea = textareaRef.current;
    const lineNumbers = lineNumbersRef.current;
    if (!textarea || !lineNumbers) return;

    const syncScroll = () => {
      lineNumbers.scrollTop = textarea.scrollTop;
    };
    textarea.addEventListener("scroll", syncScroll);
    return () => textarea.removeEventListener("scroll", syncScroll);
  }, []);

  const insertMarkdown = (prefix: string, suffix: string) => {
    const textarea = textareaRef.current;
    if (!textarea) return;
    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const selected = content.substring(start, end);
    const newText = content.substring(0, start) + prefix + (selected || "text") + suffix + content.substring(end);
    onChange(newText);
    setTimeout(() => {
      textarea.focus();
      textarea.setSelectionRange(start + prefix.length, start + prefix.length + (selected || "text").length);
    }, 0);
  };

  return (
    <div className="flex flex-col h-full bg-editor-bg">
      {/* Toolbar */}
      <div className="flex items-center gap-0.5 px-4 py-2 border-b border-border bg-secondary/30">
        <div className="flex items-center gap-1 mr-3">
          <span className="text-xs text-muted-foreground font-mono">{fileName}</span>
        </div>
        <div className="w-px h-4 bg-border mx-2" />
        {toolbarButtons.map((btn) => (
          <button
            key={btn.label}
            onClick={() => insertMarkdown(btn.prefix, btn.suffix)}
            className="p-1.5 rounded hover:bg-secondary text-muted-foreground hover:text-foreground transition-colors"
            title={btn.label}
          >
            <btn.icon className="w-3.5 h-3.5" />
          </button>
        ))}
      </div>

      {/* Editor body */}
      <div className="flex-1 flex overflow-hidden">
        {/* Line numbers */}
        <div
          ref={lineNumbersRef}
          className="w-12 shrink-0 overflow-hidden text-right pr-3 pt-4 select-none"
          style={{ fontFamily: "'JetBrains Mono', monospace" }}
        >
          {Array.from({ length: lineCount }, (_, i) => (
            <div key={i} className="text-[11px] leading-[21px] text-editor-gutter">
              {i + 1}
            </div>
          ))}
        </div>

        {/* Textarea */}
        <textarea
          ref={textareaRef}
          value={content}
          onChange={(e) => onChange(e.target.value)}
          className="flex-1 resize-none outline-none pt-4 pr-4 bg-transparent text-sm leading-[21px] text-foreground"
          style={{ fontFamily: "'JetBrains Mono', monospace", tabSize: 2 }}
          spellCheck={false}
        />
      </div>

      {/* Status bar */}
      <div className="flex items-center justify-between px-4 py-1.5 border-t border-border text-[11px] text-muted-foreground bg-secondary/30">
        <span>Markdown</span>
        <span>{lineCount} lines · {content.length} chars</span>
      </div>
    </div>
  );
}
