// The business database grows every day and /database/ shows the live total. Pages built earlier carry the build-time
// total, so the same visitor saw two numbers (1.1.2027). Here the exact build-time number is swapped for the live one.
import databaseCounts from "../data/database_counts.json";

const KEY = "ah-db-total";
const built = databaseCounts.total.toLocaleString("he-IL");

function textNodesWithTotal(): Text[] {
  const out: Text[] = [];
  const walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  while (walk.nextNode()) {
    const n = walk.currentNode as Text;
    if (n.data.includes(built) && !n.parentElement?.closest("script, style")) out.push(n);
  }
  return out;
}

async function liveTotal(): Promise<number> {
  const cached = Number(sessionStorage.getItem(KEY));
  if (cached > 0) return cached;
  const res = await fetch("/api/database-stats");
  const total = res.ok ? Number(((await res.json()) as { total?: number }).total) : 0;
  if (total > 0) sessionStorage.setItem(KEY, String(total));
  return total;
}

async function run() {
  // /database/ updates its own counters.
  if (location.pathname.startsWith("/database")) return;
  const nodes = textNodesWithTotal();
  if (!nodes.length) return;
  try {
    const total = await liveTotal();
    if (!(total > 0)) return;
    const live = total.toLocaleString("he-IL");
    if (live !== built) for (const n of nodes) n.data = n.data.replaceAll(built, live);
  } catch {
    // Offline or blocked storage: the build-time number stays.
  }
}

// Not urgent: wait until the page is idle so it never competes with the first paint.
if ("requestIdleCallback" in window) requestIdleCallback(() => void run(), { timeout: 4000 });
else setTimeout(() => void run(), 1500);
