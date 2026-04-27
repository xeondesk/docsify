import { useEffect, useMemo, useState } from "react";

interface TocItem {
  level: 2 | 3;
  text: string;
  id: string;
}

function slugify(s: string) {
  return s
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, "")
    .trim()
    .replace(/\s+/g, "-");
}

export default function TableOfContents({ content, scrollRoot }: { content: string; scrollRoot?: HTMLElement | null }) {
  const items = useMemo<TocItem[]>(() => {
    const lines = content.split("\n");
    const out: TocItem[] = [];
    for (const line of lines) {
      const m = line.match(/^(#{2,3})\s+(.+?)\s*$/);
      if (m) {
        out.push({
          level: m[1].length as 2 | 3,
          text: m[2].replace(/[*_`]/g, ""),
          id: slugify(m[2].replace(/[*_`]/g, "")),
        });
      }
    }
    return out;
  }, [content]);

  const [activeId, setActiveId] = useState<string | null>(items[0]?.id ?? null);

  useEffect(() => {
    if (!scrollRoot || items.length === 0) return;
    const headings = items
      .map((i) => scrollRoot.querySelector(`#${CSS.escape(i.id)}`))
      .filter(Boolean) as HTMLElement[];
    if (headings.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (visible.length > 0) {
          setActiveId(visible[0].target.id);
        }
      },
      { root: scrollRoot, rootMargin: "0px 0px -70% 0px", threshold: 0 },
    );
    headings.forEach((h) => observer.observe(h));
    return () => observer.disconnect();
  }, [items, scrollRoot]);

  if (items.length === 0) return null;

  return (
    <nav className="hidden xl:block w-56 shrink-0 px-4 py-8 sticky top-0 self-start">
      <div className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-3">
        On this page
      </div>
      <ul className="space-y-1.5 text-sm">
        {items.map((i) => (
          <li
            key={i.id}
            style={{ paddingLeft: i.level === 3 ? 12 : 0 }}
          >
            <a
              href={`#${i.id}`}
              onClick={(e) => {
                e.preventDefault();
                const el = scrollRoot?.querySelector(`#${CSS.escape(i.id)}`);
                if (el) {
                  el.scrollIntoView({ behavior: "smooth", block: "start" });
                  setActiveId(i.id);
                }
              }}
              className={`block transition-colors leading-snug ${
                activeId === i.id
                  ? "text-primary font-medium"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              {i.text}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}
