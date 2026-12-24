import { allowForCluster, injectInternalLinks } from "./auto-internal-links.ts";
import { MATCH_ENABLED, isMatchHref } from "./match-visibility.ts";

function assert(cond: unknown, message: string) {
  if (!cond) throw new Error(message);
}

const tree = {
  type: "root",
  children: [
    {
      type: "paragraph",
      children: [
        {
          type: "text",
          value: "סוכן שטח שבודק חוזה עבודה, וגם פותח נקודות מכירה. קרמיקה ואינסטלציה בשטח.",
        },
      ],
    },
    {
      type: "heading",
      children: [{ type: "text", value: "סוכן שטח בכותרת לא מקבל קישור" }],
    },
    {
      type: "paragraph",
      children: [
        { type: "link", url: "/already", children: [{ type: "text", value: "סוכן שטח כבר מקושר" }] },
      ],
    },
  ],
};

const added = injectInternalLinks(tree, { maxLinks: 10 });
assert(added >= 3, `expected several links, got ${added}`);

const para = tree.children[0];
const hrefs = para.children.filter((n) => n.type === "link").map((n) => (n as { url?: string }).url);
assert(MATCH_ENABLED ? hrefs.includes("/services/match/") : !hrefs.some((h) => isMatchHref(h)), "first סוכן שטח → MATCH only while MATCH is on");
assert(hrefs.includes("/services/before-you-sign/"), "חוזה עבודה → before-you-sign");
assert(hrefs.includes("/database/"), "נקודות מכירה → database");
assert(hrefs.includes("/database/ceramics_sanitary/"), "קרמיקה → ceramics category");

const headingLinks = tree.children[1].children.filter((n) => n.type === "link");
assert(headingLinks.length === 0, "do not auto-link headings");

const nested = tree.children[2].children.filter((n) => n.type === "link");
assert(nested.length === 1 && (nested[0] as { url?: string }).url === "/already", "do not wrap existing links");

const skipSelf = {
  type: "root",
  children: [{ type: "paragraph", children: [{ type: "text", value: "סוכן שטח וגם MATCH" }] }],
};
injectInternalLinks(skipSelf, { skipHrefs: ["/services/match"], maxLinks: 10 });
const skipHrefs = skipSelf.children[0].children.filter((n) => n.type === "link").map((n) => (n as { url?: string }).url);
assert(!skipHrefs.includes("/services/match/"), "skip current/already-used href");

const timingTree = {
  type: "root",
  children: [
    {
      type: "paragraph",
      children: [{ type: "text", value: "כשעומדים בפני צומת דרכים או שוקלים מתי להחליף עבודה, כדאי לעצור ולבדוק את הנתונים." }],
    },
  ],
};
injectInternalLinks(timingTree, { allowHref: allowForCluster("sales"), maxLinks: 6 });
const timingHrefs = timingTree.children[0].children
  .filter((n) => n.type === "link")
  .map((n) => (n as { url?: string }).url);
assert(timingHrefs.includes("/services/right-timing/"), "sales cluster should link צומת דרכים → /services/right-timing/");
assert(allowForCluster("legal")("/services/small-claim-filing/"), "legal cluster should allow small-claim-filing");
assert(allowForCluster("sales")("/database/"), "sales cluster should allow /database/");

console.log("auto-internal-links tests ok");
