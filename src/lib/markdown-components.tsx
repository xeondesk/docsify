import ReactMarkdown, { Components } from "react-markdown";
import remarkGfm from "remark-gfm";
import { Callout, CodeBlock } from "@/components/docs/blocks/ContentBlocks";

function slugify(s: string) {
  return s
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, "")
    .trim()
    .replace(/\s+/g, "-");
}

// Detect GitHub-style alert syntax: > [!NOTE], > [!WARNING], etc.
function detectAlertType(node: any): "note" | "tip" | "warning" | "danger" | "success" | null {
  const first = node?.children?.[0]?.children?.[0];
  const text = first?.value;
  if (typeof text !== "string") return null;
  const m = text.match(/^\[!(NOTE|TIP|WARNING|DANGER|SUCCESS|IMPORTANT|CAUTION)\]\s*\n?/i);
  if (!m) return null;
  const t = m[1].toUpperCase();
  if (t === "IMPORTANT") return "tip";
  if (t === "CAUTION") return "warning";
  return t.toLowerCase() as "note" | "tip" | "warning" | "danger" | "success";
}

function stripAlertMarker(node: any) {
  const first = node?.children?.[0]?.children?.[0];
  if (typeof first?.value === "string") {
    first.value = first.value.replace(/^\[![A-Z]+\]\s*\n?/i, "");
  }
}

export const docsMarkdownComponents: Components = {
  h1: ({ children, ...rest }) => {
    const text = String(children);
    return (
      <h1 id={slugify(text)} {...rest}>
        {children}
      </h1>
    );
  },
  h2: ({ children, ...rest }) => {
    const text = String(children);
    return (
      <h2 id={slugify(text)} {...rest}>
        {children}
      </h2>
    );
  },
  h3: ({ children, ...rest }) => {
    const text = String(children);
    return (
      <h3 id={slugify(text)} {...rest}>
        {children}
      </h3>
    );
  },
  blockquote: ({ node, children }: any) => {
    const alertType = detectAlertType(node);
    if (alertType) {
      stripAlertMarker(node);
      // Re-render the (mutated) blockquote children inside a Callout
      return (
        <Callout type={alertType}>
          <ReactMarkdown remarkPlugins={[remarkGfm]}>
            {(node.children ?? [])
              .map((c: any) =>
                (c.children ?? [])
                  .map((cc: any) => cc.value ?? "")
                  .join(""),
              )
              .join("\n\n")}
          </ReactMarkdown>
        </Callout>
      );
    }
    return <blockquote>{children}</blockquote>;
  },
  pre: ({ children }: any) => {
    // Children is typically a single <code> element
    const codeChild = Array.isArray(children) ? children[0] : children;
    const className: string = codeChild?.props?.className ?? "";
    const langMatch = className.match(/language-([\w-]+)/);
    const language = langMatch ? langMatch[1] : undefined;
    let raw: string = "";
    const inner = codeChild?.props?.children;
    if (typeof inner === "string") raw = inner;
    else if (Array.isArray(inner)) raw = inner.join("");
    raw = raw.replace(/\n$/, "");

    // Extract optional title="..." from meta — react-markdown doesn't pass meta by default,
    // so we accept the convention where the first line is `// title="foo"` if present.
    let title: string | undefined;
    const titleMatch = raw.match(/^\s*\/\/\s*title=["']([^"']+)["']\s*\n/);
    if (titleMatch) {
      title = titleMatch[1];
      raw = raw.slice(titleMatch[0].length);
    }

    return <CodeBlock language={language} title={title}>{raw}</CodeBlock>;
  },
};
