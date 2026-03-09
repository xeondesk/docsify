import ReactMarkdown from "react-markdown";

interface MarkdownPreviewProps {
  content: string;
}

export default function MarkdownPreview({ content }: MarkdownPreviewProps) {
  return (
    <div className="h-full overflow-y-auto bg-preview-bg custom-scrollbar">
      <div className="max-w-2xl mx-auto px-8 py-8">
        <div className="markdown-preview text-foreground text-[15px]">
          <ReactMarkdown>{content}</ReactMarkdown>
        </div>
      </div>
    </div>
  );
}
