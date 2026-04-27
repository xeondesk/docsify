import { ReactNode } from "react";
import { Info, AlertTriangle, AlertOctagon, Lightbulb, CheckCircle2, Copy, Check } from "lucide-react";
import { useState } from "react";

interface CalloutProps {
  type?: "note" | "tip" | "warning" | "danger" | "success";
  children: ReactNode;
}

const calloutStyles = {
  note: {
    icon: Info,
    bg: "bg-[hsl(210_100%_97%)] dark:bg-[hsl(210_50%_12%)]",
    border: "border-[hsl(210_100%_50%)]",
    iconColor: "text-[hsl(210_100%_45%)]",
    label: "Note",
  },
  tip: {
    icon: Lightbulb,
    bg: "bg-[hsl(160_60%_96%)] dark:bg-[hsl(160_40%_10%)]",
    border: "border-[hsl(160_84%_39%)]",
    iconColor: "text-[hsl(160_84%_39%)]",
    label: "Tip",
  },
  warning: {
    icon: AlertTriangle,
    bg: "bg-[hsl(38_100%_96%)] dark:bg-[hsl(38_50%_12%)]",
    border: "border-[hsl(38_92%_50%)]",
    iconColor: "text-[hsl(38_92%_50%)]",
    label: "Warning",
  },
  danger: {
    icon: AlertOctagon,
    bg: "bg-[hsl(0_100%_97%)] dark:bg-[hsl(0_50%_12%)]",
    border: "border-[hsl(0_72%_51%)]",
    iconColor: "text-[hsl(0_72%_51%)]",
    label: "Danger",
  },
  success: {
    icon: CheckCircle2,
    bg: "bg-[hsl(140_60%_96%)] dark:bg-[hsl(140_40%_10%)]",
    border: "border-[hsl(140_70%_40%)]",
    iconColor: "text-[hsl(140_70%_40%)]",
    label: "Success",
  },
};

export function Callout({ type = "note", children }: CalloutProps) {
  const style = calloutStyles[type];
  const Icon = style.icon;
  return (
    <div className={`my-4 rounded-lg border-l-4 p-4 ${style.bg} ${style.border}`}>
      <div className="flex gap-3">
        <Icon className={`w-5 h-5 shrink-0 mt-0.5 ${style.iconColor}`} />
        <div className="flex-1 min-w-0">
          <div className={`text-xs font-semibold uppercase tracking-wide mb-1 ${style.iconColor}`}>
            {style.label}
          </div>
          <div className="text-sm text-foreground [&_p]:!mb-0 [&_p:not(:last-child)]:!mb-2">{children}</div>
        </div>
      </div>
    </div>
  );
}

interface CodeBlockProps {
  language?: string;
  title?: string;
  children: string;
}

export function CodeBlock({ language, title, children }: CodeBlockProps) {
  const [copied, setCopied] = useState(false);
  const copy = () => {
    navigator.clipboard.writeText(children);
    setCopied(true);
    setTimeout(() => setCopied(false), 1600);
  };
  return (
    <div className="my-4 rounded-lg overflow-hidden border border-border bg-[hsl(220_20%_7%)]">
      {(title || language) && (
        <div className="flex items-center justify-between px-4 py-2 border-b border-[hsl(220_15%_15%)] bg-[hsl(220_20%_5%)]">
          <div className="flex items-center gap-2 text-xs">
            {title && (
              <span className="font-mono text-[hsl(220_10%_85%)]">{title}</span>
            )}
            {language && !title && (
              <span className="text-[hsl(220_10%_60%)] uppercase tracking-wide font-medium">
                {language}
              </span>
            )}
          </div>
          <div className="flex items-center gap-2">
            {language && title && (
              <span className="text-[10px] text-[hsl(220_10%_55%)] uppercase tracking-wide font-medium">
                {language}
              </span>
            )}
            <button
              onClick={copy}
              className="text-[hsl(220_10%_70%)] hover:text-white transition-colors"
              aria-label="Copy code"
            >
              {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
            </button>
          </div>
        </div>
      )}
      <pre className="p-4 overflow-x-auto text-sm leading-relaxed">
        <code className="font-mono text-[hsl(220_10%_88%)]">{children}</code>
      </pre>
      {!(title || language) && (
        <button
          onClick={copy}
          className="absolute top-2 right-2 text-[hsl(220_10%_70%)] hover:text-white transition-colors"
          aria-label="Copy code"
        >
          {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
        </button>
      )}
    </div>
  );
}
