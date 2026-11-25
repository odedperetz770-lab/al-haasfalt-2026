import { MATCH_ENABLED, isMatchHref } from "./match-visibility.ts";

type Node = { type: string; url?: string; value?: string; children?: Node[] };

/**
 * While MATCH is hidden (src/lib/match-visibility.ts), links to its pages inside blog posts
 * become plain text: the sentence stays, the link goes. Raw HTML anchors get the same treatment.
 */
export function remarkHideMatchLinks() {
  return (tree: Node) => {
    if (MATCH_ENABLED) return;
    const walk = (node: Node) => {
      if (!node.children) return;
      const out: Node[] = [];
      for (const child of node.children) {
        if (child.type === "link" && isMatchHref(child.url)) {
          out.push(...(child.children ?? []));
          continue;
        }
        if (child.type === "html" && child.value) {
          child.value = child.value.replace(/<a\b[^>]*\bhref="([^"]+)"[^>]*>([\s\S]*?)<\/a>/gi, (m, href: string, inner: string) =>
            isMatchHref(href) ? inner : m,
          );
        }
        walk(child);
        out.push(child);
      }
      node.children = out;
    };
    walk(tree);
  };
}
