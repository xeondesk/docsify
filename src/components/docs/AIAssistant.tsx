import { useState, useRef, useEffect } from "react";
import { Send, Sparkles, X, Wand2, FileText, Lightbulb, Pencil, Copy, Check, Quote } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { streamDocsAI, ChatMessage, Citation } from "@/lib/ai-stream";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { toast } from "sonner";

interface AIAssistantProps {
  isOpen: boolean;
  onClose: () => void;
  onInsert: (text: string) => void;
  onJumpToSource: (pageId: string, anchor: string | null) => void;
  currentContent: string;
}

interface MessageWithCitations extends ChatMessage {
  citations?: Citation[];
}

const suggestions = [
  { icon: Pencil, label: "Improve writing", prompt: "Improve the writing quality, clarity, and structure of the current documentation page. Provide the improved version." },
  { icon: FileText, label: "Add code examples", prompt: "Add more practical code examples to the current documentation page. Show the new examples I should add." },
  { icon: Lightbulb, label: "Suggest new sections", prompt: "Analyze the current documentation page and suggest 3-5 additional sections that would make it more comprehensive." },
];

export default function AIAssistant({ isOpen, onClose, onInsert, onJumpToSource, currentContent }: AIAssistantProps) {
  const [messages, setMessages] = useState<MessageWithCitations[]>([]);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [copiedIdx, setCopiedIdx] = useState<number | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const handleSend = async (text?: string) => {
    const message = text || input;
    if (!message.trim() || isLoading) return;

    setInput("");
    const userMsg: MessageWithCitations = { role: "user", content: message };
    const newMessages = [...messages, userMsg];
    setMessages(newMessages);
    setIsLoading(true);

    let assistantSoFar = "";
    const upsertAssistant = (chunk: string) => {
      assistantSoFar += chunk;
      setMessages((prev) => {
        const last = prev[prev.length - 1];
        if (last?.role === "assistant") {
          return prev.map((m, i) => (i === prev.length - 1 ? { ...m, content: assistantSoFar } : m));
        }
        return [...prev, { role: "assistant", content: assistantSoFar }];
      });
    };

    await streamDocsAI({
      messages: newMessages.map(({ role, content }) => ({ role, content })),
      currentContent,
      onDelta: upsertAssistant,
      onCitations: (cits) => {
        setMessages((prev) => {
          const last = prev[prev.length - 1];
          if (last?.role === "assistant") {
            return prev.map((m, i) => (i === prev.length - 1 ? { ...m, citations: cits } : m));
          }
          return prev;
        });
      },
      onDone: () => setIsLoading(false),
      onError: (err) => {
        toast.error(err);
        setIsLoading(false);
      },
    });
  };

  const copyToClipboard = (content: string, idx: number) => {
    navigator.clipboard.writeText(content);
    setCopiedIdx(idx);
    setTimeout(() => setCopiedIdx(null), 2000);
  };

  const handleInsertContent = (content: string) => {
    onInsert(content);
    toast.success("Content inserted into editor");
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ width: 0, opacity: 0 }}
          animate={{ width: 380, opacity: 1 }}
          exit={{ width: 0, opacity: 0 }}
          transition={{ duration: 0.25, ease: "easeInOut" }}
          className="h-full bg-ai-bg border-l border-ai-border flex flex-col overflow-hidden"
        >
          {/* Header */}
          <div className="flex items-center justify-between px-4 py-3 border-b border-ai-border">
            <div className="flex items-center gap-2">
              <div className="w-6 h-6 rounded-md bg-primary/20 flex items-center justify-center">
                <Sparkles className="w-3.5 h-3.5 text-primary" />
              </div>
              <span className="text-sm font-medium text-docs-sidebar-fg-active" style={{ fontFamily: "'Space Grotesk', sans-serif" }}>
                AI Assistant
              </span>
              <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-primary/20 text-primary font-medium">RAG</span>
            </div>
            <button onClick={onClose} className="p-1 rounded hover:bg-ai-input-bg text-ai-fg transition-colors">
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Messages */}
          <div className="flex-1 overflow-y-auto custom-scrollbar p-4 space-y-4">
            {messages.length === 0 && (
              <div className="text-center py-8">
                <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center mx-auto mb-3">
                  <Sparkles className="w-5 h-5 text-primary" />
                </div>
                <p className="text-sm text-ai-fg mb-1" style={{ fontFamily: "'Space Grotesk', sans-serif" }}>
                  AI Docs Assistant
                </p>
                <p className="text-xs text-ai-fg/50">
                  I search your docs and cite my sources.
                </p>
              </div>
            )}

            {messages.map((msg, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.2 }}
                className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}
              >
                <div className={`relative group max-w-[90%] rounded-xl px-3 py-2 text-sm leading-relaxed ${
                  msg.role === "user"
                    ? "bg-primary text-primary-foreground"
                    : "bg-ai-input-bg text-ai-fg"
                }`}>
                  {msg.role === "assistant" ? (
                    <div className="markdown-preview text-xs [&_h1]:text-base [&_h2]:text-sm [&_h3]:text-sm [&_p]:text-xs [&_li]:text-xs [&_code]:text-[11px] [&_pre]:text-[11px]">
                      <ReactMarkdown remarkPlugins={[remarkGfm]}>{msg.content}</ReactMarkdown>
                    </div>
                  ) : (
                    msg.content
                  )}
                  {msg.role === "assistant" && msg.citations && msg.citations.length > 0 && (
                    <div className="mt-2 pt-2 border-t border-ai-border space-y-1">
                      <div className="flex items-center gap-1 text-[10px] text-ai-fg/60 uppercase tracking-wide font-medium">
                        <Quote className="w-3 h-3" /> Sources
                      </div>
                      <div className="flex flex-wrap gap-1">
                        {msg.citations.map((c) => (
                          <button
                            key={c.n}
                            onClick={() => onJumpToSource(c.page_id, c.anchor)}
                            className="text-[10px] px-1.5 py-0.5 rounded bg-primary/15 text-primary hover:bg-primary/25 transition-colors flex items-center gap-1"
                            title={c.heading ? `${c.page_title} — ${c.heading}` : c.page_title}
                          >
                            <span className="font-mono">[{c.n}]</span>
                            <span className="truncate max-w-[120px]">{c.page_title}</span>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                  {msg.role === "assistant" && msg.content && (
                    <div className="flex gap-1 mt-2 pt-2 border-t border-ai-border">
                      <button
                        onClick={() => copyToClipboard(msg.content, i)}
                        className="flex items-center gap-1 text-[10px] px-2 py-1 rounded bg-ai-bg text-ai-fg hover:text-docs-sidebar-fg-active transition-colors"
                      >
                        {copiedIdx === i ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                        {copiedIdx === i ? "Copied" : "Copy"}
                      </button>
                      <button
                        onClick={() => handleInsertContent(msg.content)}
                        className="flex items-center gap-1 text-[10px] px-2 py-1 rounded bg-primary/20 text-primary hover:bg-primary/30 transition-colors"
                      >
                        <FileText className="w-3 h-3" />
                        Insert
                      </button>
                    </div>
                  )}
                </div>
              </motion.div>
            ))}

            {isLoading && messages[messages.length - 1]?.role !== "assistant" && (
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex justify-start">
                <div className="bg-ai-input-bg rounded-xl px-4 py-3 flex items-center gap-1.5">
                  <div className="w-1.5 h-1.5 rounded-full bg-primary animate-bounce" style={{ animationDelay: "0ms" }} />
                  <div className="w-1.5 h-1.5 rounded-full bg-primary animate-bounce" style={{ animationDelay: "150ms" }} />
                  <div className="w-1.5 h-1.5 rounded-full bg-primary animate-bounce" style={{ animationDelay: "300ms" }} />
                </div>
              </motion.div>
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* Quick suggestions */}
          {messages.length === 0 && (
            <div className="px-4 pb-2 space-y-1.5">
              {suggestions.map((s) => (
                <button
                  key={s.label}
                  onClick={() => handleSend(s.prompt)}
                  disabled={isLoading}
                  className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-sm text-ai-fg hover:bg-ai-input-bg transition-colors text-left disabled:opacity-50"
                >
                  <s.icon className="w-3.5 h-3.5 text-primary shrink-0" />
                  {s.label}
                </button>
              ))}
            </div>
          )}

          {/* Input */}
          <div className="p-3 border-t border-ai-border">
            <div className="flex items-center gap-2 bg-ai-input-bg rounded-xl px-3 py-2">
              <Wand2 className="w-4 h-4 text-primary shrink-0" />
              <input
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && !e.shiftKey && handleSend()}
                placeholder="Ask anything about your docs..."
                className="flex-1 bg-transparent text-sm text-docs-sidebar-fg-active placeholder:text-ai-fg/40 outline-none"
                disabled={isLoading}
              />
              <button
                onClick={() => handleSend()}
                disabled={!input.trim() || isLoading}
                className="p-1 rounded-md hover:bg-docs-sidebar-hover text-primary disabled:opacity-30 transition-colors"
              >
                <Send className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
