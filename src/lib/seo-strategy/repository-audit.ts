import { readFileSync, readdirSync, statSync } from "node:fs";
import { basename, extname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";

const REPOSITORY_ROOT = fileURLToPath(new URL("../../../", import.meta.url));
const DISCOVERY_ROOTS = ["src/pages", "src/components", "src/layouts", "src/content"];
const DISCOVERY_EXTENSIONS = new Set([".astro", ".md", ".mdx"]);

function filesUnder(path: string): string[] {
  const absolute = join(REPOSITORY_ROOT, path);
  return readdirSync(absolute).flatMap((name) => {
    const child = join(absolute, name);
    return statSync(child).isDirectory() ? filesUnder(relative(REPOSITORY_ROOT, child)) : [child];
  });
}

function discoveryFiles(): string[] {
  return DISCOVERY_ROOTS.flatMap(filesUnder).filter((file) => DISCOVERY_EXTENSIONS.has(extname(file)));
}

export interface ToolDiscoveryResult {
  route: string;
  routeFile: string;
  routeExists: boolean;
  inboundFiles: string[];
  status: "linked" | "orphaned" | "hidden";
}

export function inspectToolDiscovery(routes: readonly string[]): ToolDiscoveryResult[] {
  const sources = discoveryFiles();
  return routes.map((route) => {
    const segments = route.replace(/^\/+|\/+$/g, "");
    const routeFile = join(REPOSITORY_ROOT, "src/pages", `${segments}.astro`);
    let routeSource = "";
    try { routeSource = readFileSync(routeFile, "utf8"); } catch { /* missing route is reported below */ }
    const normalizedRoute = `/${segments}`;
    const inboundFiles = sources
      .filter((file) => file !== routeFile)
      .filter((file) => {
        const source = readFileSync(file, "utf8");
        return source.includes(`"${normalizedRoute}"`) || source.includes(`'${normalizedRoute}'`) || source.includes(`"${normalizedRoute}/"`) || source.includes(`'${normalizedRoute}/'`);
      })
      .map((file) => relative(REPOSITORY_ROOT, file).replaceAll("\\", "/"))
      .sort();
    const routeExists = routeSource.length > 0;
    const hidden = routeExists && /(?:noindex|indexable\s*=\s*\{?false)/i.test(routeSource);
    return {
      route: `${normalizedRoute}/`,
      routeFile: relative(REPOSITORY_ROOT, routeFile).replaceAll("\\", "/"),
      routeExists,
      inboundFiles,
      status: hidden ? "hidden" : inboundFiles.length ? "linked" : "orphaned",
    };
  });
}

export interface DuplicateTitleGroup {
  normalizedTitle: string;
  title: string;
  slugs: string[];
}

export function normalizeArticleTitle(title: string): string {
  return title.normalize("NFKC").toLocaleLowerCase("he").replace(/[\p{P}\p{S}\s]+/gu, " ").trim();
}

function frontmatterTitle(source: string): string | undefined {
  const frontmatter = source.match(/^---\s*\r?\n([\s\S]*?)\r?\n---/);
  const value = frontmatter?.[1].match(/^title:\s*(.+?)\s*$/m)?.[1];
  if (!value) return;
  const first = value[0];
  return (first === '"' || first === "'") && value.at(-1) === first ? value.slice(1, -1) : value;
}

export function detectDuplicateArticleTitles(): DuplicateTitleGroup[] {
  const groups = new Map<string, { title: string; slugs: string[] }>();
  for (const file of filesUnder("src/content/blog-posts").filter((candidate) => [".md", ".mdx"].includes(extname(candidate)))) {
    const title = frontmatterTitle(readFileSync(file, "utf8"));
    if (!title) continue;
    const normalizedTitle = normalizeArticleTitle(title);
    const group = groups.get(normalizedTitle) ?? { title, slugs: [] };
    group.slugs.push(basename(file, extname(file)));
    groups.set(normalizedTitle, group);
  }
  return [...groups.entries()]
    .filter(([, group]) => group.slugs.length > 1)
    .map(([normalizedTitle, group]) => ({ normalizedTitle, title: group.title, slugs: group.slugs.sort() }))
    .sort((left, right) => left.normalizedTitle.localeCompare(right.normalizedTitle, "he"));
}
