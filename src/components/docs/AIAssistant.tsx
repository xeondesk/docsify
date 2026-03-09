import { useState } from "react";
import { Send, Sparkles, X, Wand2, FileText, Lightbulb, Pencil } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

interface AIAssistantProps {
  isOpen: boolean;
  onClose: () => void;
  onInsert: (text: string) => void;
  currentContent: string;
}

interface Message {
  role: "user" | "assistant";
  content: string;
}

const suggestions = [
  { icon: Pencil, label: "Improve writing", prompt: "Improve the writing quality of this documentation" },
  { icon: FileText, label: "Add examples", prompt: "Add more code examples to this page" },
  { icon: Lightbulb, label: "Suggest sections", prompt: "Suggest additional sections for this documentation page" },
];

export default function AIAssistant({ isOpen, onClose, onInsert, currentContent }: AIAssistantProps) {
  const [messages, setMessages] = useState<Message[]>([
    {
      role: "assistant",
      content: "Hi! I'm your AI docs assistant. I can help you write, improve, and structure your documentation. What would you like to do?",
    },
  ]);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  const handleSend = async (text?: string) => {
    const message = text || input;
    if (!message.trim()) return;

    setInput("");
    setMessages((prev) => [...prev, { role: "user", content: message }]);
    setIsLoading(true);

    // Simulate AI response
    setTimeout(() => {
      let response = "";
      if (message.toLowerCase().includes("improve")) {
        response = `Here's an improved version of your content with better clarity and structure:\n\n---\n\nI've enhanced the documentation by:\n- Adding clearer transitions between sections\n- Improving code example descriptions\n- Adding callout boxes for important notes\n\nWould you like me to apply these changes?`;
      } else if (message.toLowerCase().includes("example")) {
        response = `Here are some additional code examples you could add:\n\n\`\`\`javascript\n// Fetch all projects\nconst projects = await acme.projects.list({\n  limit: 10,\n  status: 'active'\n});\n\`\`\`\n\nShall I insert this into your document?`;
      } else if (message.toLowerCase().includes("section") || message.toLowerCase().includes("suggest")) {
        response = `Based on your current content, I'd suggest adding:\n\n1. **Troubleshooting** — Common errors and their solutions\n2. **Best Practices** — Recommended patterns\n3. **FAQ** — Frequently asked questions\n4. **Migration Guide** — For users upgrading versions\n\nWant me to generate content for any of these?`;
      } else {
        response = `I can help with that! Based on the current page content, here's what I suggest:\n\nThe documentation looks well-structured. I can help you:\n- Add more detailed explanations\n- Include error handling examples\n- Create a troubleshooting section\n\nWhat would you prefer?`;
      }
      setMessages((prev) => [...prev, { role: "assistant", content: response }]);
      setIsLoading(false);
    }, 1200);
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
            </div>
            <button onClick={onClose} className="p-1 rounded hover:bg-ai-input-bg text-ai-fg transition-colors">
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Messages */}
          <div className="flex-1 overflow-y-auto custom-scrollbar p-4 space-y-4">
            {messages.map((msg, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.2 }}
                className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}
              >
                <div
                  className={`max-w-[90%] rounded-xl px-3 py-2 text-sm leading-relaxed ${
                    msg.role === "user"
                      ? "bg-primary text-primary-foreground"
                      : "bg-ai-input-bg text-ai-fg"
                  }`}
                >
                  {msg.content.split("\n").map((line, j) => (
                    <span key={j}>
                      {line}
                      {j < msg.content.split("\n").length - 1 && <br />}
                    </span>
                  ))}
                </div>
              </motion.div>
            ))}
            {isLoading && (
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex justify-start">
                <div className="bg-ai-input-bg rounded-xl px-4 py-3 flex items-center gap-1.5">
                  <div className="w-1.5 h-1.5 rounded-full bg-primary animate-bounce" style={{ animationDelay: "0ms" }} />
                  <div className="w-1.5 h-1.5 rounded-full bg-primary animate-bounce" style={{ animationDelay: "150ms" }} />
                  <div className="w-1.5 h-1.5 rounded-full bg-primary animate-bounce" style={{ animationDelay: "300ms" }} />
                </div>
              </motion.div>
            )}
          </div>

          {/* Quick suggestions */}
          {messages.length <= 1 && (
            <div className="px-4 pb-2 space-y-1.5">
              {suggestions.map((s) => (
                <button
                  key={s.label}
                  onClick={() => handleSend(s.prompt)}
                  className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-sm text-ai-fg hover:bg-ai-input-bg transition-colors text-left"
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
                placeholder="Ask AI to help..."
                className="flex-1 bg-transparent text-sm text-docs-sidebar-fg-active placeholder:text-ai-fg/40 outline-none"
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
