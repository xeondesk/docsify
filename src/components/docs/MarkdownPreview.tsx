import { useRef } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { docsMarkdownComponents } from "@/lib/markdown-components";
import TableOfContents from "@/components/docs/TableOfContents";

interface MarkdownPreviewProps {
  content: string;
  showToc?: boolean;
}

export default function MarkdownPreview({ content, showToc = true }: MarkdownPreviewProps) {
  const scrollRef = useRef<HTMLDivElement>(null);
  return (
    <div ref={scrollRef} className="h-full overflow-y-auto bg-preview-bg custom-scrollbar">
      <div className="flex max-w-5xl mx-auto">
        <div className="flex-1 min-w-0 px-8 py-8">
          <div className="markdown-preview text-foreground text-[15px] max-w-2xl">
            <ReactMarkdown remarkPlugins={[remarkGfm]} components={docsMarkdownComponents}>
              {content}
            </ReactMarkdown>
          </div>
        </div>
        {showToc && <TableOfContents content={content} scrollRoot={scrollRef.current} />}
      </div>
    </div>
  );
}
