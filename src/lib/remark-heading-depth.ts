/**
 * Blog posts imported from Blogger often start their sections at ### or ####, right under the
 * page's single <h1>: a broken heading outline (h1 -> h3). This shifts every heading of a post up
 * by the same amount so the highest one becomes <h2>, and turns a stray "# " into <h2> (the page
 * title is the only <h1>). Text and order are unchanged (SEO, 18.12.2026).
 */
type HeadingNode = { type: string; depth?: number; children?: HeadingNode[] };

function collect(node: HeadingNode, out: HeadingNode[]): void {
  if (node.type === "heading") out.push(node);
  for (const child of node.children ?? []) collect(child, out);
}

export function remarkHeadingDepth() {
  return (tree: HeadingNode) => {
    const headings: HeadingNode[] = [];
    collect(tree, headings);
    if (!headings.length) return;
    const top = Math.min(...headings.map((h) => h.depth ?? 2));
    const shift = top - 2;
    for (const h of headings) {
      const depth = (h.depth ?? 2) - shift;
      h.depth = Math.min(6, Math.max(2, depth));
    }
  };
}
