/**
 * Remark plugin: replaces {{fact:ID}} in Markdown text with the verified legal fact text from
 * src/content/legal-facts.json. Unverified fact -> "(הנתון בבדיקה)". Unknown id -> the build fails.
 * HTML comments are left alone (a TODO comment may contain the literal "{{fact:...}}").
 */
import { LEGAL_FACTS, type LegalFact } from "./legal-facts.ts";

export const FACT_UNDER_REVIEW = "(הנתון בבדיקה)";

const TOKEN = /\{\{fact:([a-z0-9-]+)\}\}/g;

/** Pure replace; throws on an id that does not exist. `where` names the file in the error. */
export function replaceFactTokens(str: string, facts: readonly LegalFact[] = LEGAL_FACTS, where = "unknown file"): string {
  if (!str.includes("{{fact:")) return str;
  return str.replace(TOKEN, (_m, id: string) => {
    const fact = facts.find((f) => f.id === id);
    if (!fact) throw new Error(`remark-legal-facts: unknown fact id "${id}" in ${where}`);
    return fact.verified === true ? fact.text : FACT_UNDER_REVIEW;
  });
}

type Node = { type: string; value?: string; children?: Node[] };

function visit(node: Node, where: string, facts: readonly LegalFact[]): void {
  if ((node.type === "text" || node.type === "html") && typeof node.value === "string") {
    // An HTML comment node is never rewritten.
    if (node.type === "html" && /^\s*<!--/.test(node.value)) return;
    node.value = replaceFactTokens(node.value, facts, where);
    return;
  }
  for (const child of node.children ?? []) visit(child, where, facts);
}

export function remarkLegalFacts(facts: readonly LegalFact[] = LEGAL_FACTS) {
  return (tree: Node, file?: { path?: string; history?: string[] }) => {
    visit(tree, file?.path ?? file?.history?.[0] ?? "unknown file", facts);
  };
}
