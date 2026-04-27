import { supabase } from "@/integrations/supabase/client";

export interface DocPage {
  id: string;
  slug: string;
  title: string;
  parent_id: string | null;
  content: string;
  position: number;
  is_folder: boolean;
  icon: string | null;
  updated_at: string;
}

export interface DocNode extends DocPage {
  children: DocNode[];
}

export async function fetchAllPages(): Promise<DocPage[]> {
  const { data, error } = await supabase
    .from("doc_pages")
    .select("*")
    .order("position", { ascending: true });
  if (error) throw error;
  return (data ?? []) as DocPage[];
}

export function buildTree(pages: DocPage[]): DocNode[] {
  const byId = new Map<string, DocNode>();
  pages.forEach((p) => byId.set(p.id, { ...p, children: [] }));
  const roots: DocNode[] = [];
  byId.forEach((node) => {
    if (node.parent_id && byId.has(node.parent_id)) {
      byId.get(node.parent_id)!.children.push(node);
    } else {
      roots.push(node);
    }
  });
  const sortRec = (n: DocNode) => {
    n.children.sort((a, b) => a.position - b.position);
    n.children.forEach(sortRec);
  };
  roots.sort((a, b) => a.position - b.position);
  roots.forEach(sortRec);
  return roots;
}

export function findNodeById(nodes: DocNode[], id: string): DocNode | null {
  for (const n of nodes) {
    if (n.id === id) return n;
    const found = findNodeById(n.children, id);
    if (found) return found;
  }
  return null;
}

export async function updatePageContent(id: string, content: string): Promise<void> {
  const { error } = await supabase
    .from("doc_pages")
    .update({ content })
    .eq("id", id);
  if (error) throw error;
}

export async function updatePageTitle(id: string, title: string): Promise<void> {
  const { error } = await supabase.from("doc_pages").update({ title }).eq("id", id);
  if (error) throw error;
}

export async function createPage(opts: {
  title: string;
  parent_id: string | null;
  is_folder?: boolean;
  icon?: string;
}): Promise<DocPage> {
  const slug =
    (opts.parent_id ? "" : "") +
    opts.title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") +
    "-" +
    Math.random().toString(36).slice(2, 6);
  const { data, error } = await supabase
    .from("doc_pages")
    .insert({
      slug,
      title: opts.title,
      parent_id: opts.parent_id,
      is_folder: opts.is_folder ?? false,
      icon: opts.icon ?? null,
      content: opts.is_folder ? "" : `# ${opts.title}\n\nStart writing...\n`,
    })
    .select("*")
    .single();
  if (error) throw error;
  return data as DocPage;
}

export async function deletePage(id: string): Promise<void> {
  const { error } = await supabase.from("doc_pages").delete().eq("id", id);
  if (error) throw error;
}

export async function snapshotVersion(pageId: string, content: string): Promise<void> {
  await supabase.from("doc_versions").insert({ page_id: pageId, content });
}

export async function reindexPage(pageId: string): Promise<void> {
  // Fire and forget — the edge function does the heavy work.
  await supabase.functions.invoke("embed-docs", { body: { page_id: pageId } });
}

export interface SearchResult {
  page_id: string;
  page_slug: string;
  page_title: string;
  heading: string | null;
  anchor: string | null;
  snippet: string;
  score: number;
}

export async function searchDocs(query: string): Promise<SearchResult[]> {
  const { data, error } = await supabase.functions.invoke("docs-search", {
    body: { query },
  });
  if (error) throw error;
  return (data?.results ?? []) as SearchResult[];
}
