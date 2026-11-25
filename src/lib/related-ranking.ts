/**
 * Which articles are really "related": computed at build time, no server.
 *
 * Order of priority:
 *   1. Manual `related: [ids]` in the article's front matter — always first.
 *   2. Shared specific labels (generic site-wide labels such as "מכירות שטח"
 *      or "עודד פרץ" sit on almost every post, so they never count).
 *   3. Shared topics from the closed list (blog-topics.ts).
 *   4. Text similarity (TF-IDF cosine on title, labels and body, with light
 *      Hebrew normalisation).
 * Nothing is filled in at random: below the threshold an article is simply
 * not shown, so a page may show 2 related articles, or none.
 */

export interface RankDoc {
  id: string;
  title: string;
  labels: string[];
  body: string;
  date: string;
  related?: string[];
  /** Topics from the closed list (blog-topics.ts). */
  topics?: string[];
}

export interface RankedHit {
  id: string;
  score: number;
  reason: "manual" | "labels" | "text";
  sharedLabels: string[];
}

/** Labels that appear across the whole blog and say nothing about the topic. */
export const GENERIC_LABELS = new Set(
  [
    "מכירות שטח",
    "בלוג מכירות שטח",
    "עודד פרץ",
    "סוכני שטח",
    "סוכנים",
    "מאמרים על מכירות שטח",
    "עולם מכירות השטח",
    "built for the field",
  ].map((l) => l.toLowerCase()),
);

/** Minimum combined score to count as related (tuned on the real blog, see scripts/related-report.mjs). */
export const MIN_RELATED_SCORE = 0.12;
const LABEL_WEIGHT = 0.25;
const TOPIC_WEIGHT = 0.04;

const STOP = new Set(
  (
    "של את על עם זה זו זאת הוא היא הם הן אני אנחנו אתה את אתם לא כן גם או אבל כי אם מה מי איך למה כל כך יותר פחות רק עוד כמו אחד אחת אחרי לפני בין תוך יש אין היה היו להיות שלא שזה כאשר כדי אשר בו בה בהם להם לו לה לי לך שלו שלה שלהם שלנו שלי שלך אותו אותה אותם הזה הזאת האלה אלה מאוד הרבה כבר עכשיו פה שם איפה the a an and or of to in for on is are with"
  ).split(/\s+/),
);

const PREFIX = /^(וה|וב|ול|ומ|וש|שה|שב|של|כש|מה|לה|בה|ו|ה|ב|ל|מ|ש|כ)(?=[א-ת]{3,})/;

/** Lowercase, strip niqqud/punctuation, drop stopwords, peel one common Hebrew prefix. */
export function tokenize(text: string): string[] {
  const out: string[] = [];
  const clean = text
    .toLowerCase()
    .replace(/[֑-ׇ]/g, "")
    .replace(/!\[[^\]]*\]\([^)]*\)/g, " ")
    .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/https?:\/\/\S+/g, " ")
    .replace(/[^a-z0-9א-ת\s]/g, " ");
  for (let w of clean.split(/\s+/)) {
    if (w.length < 2 || STOP.has(w)) continue;
    if (/^[א-ת]+$/.test(w)) {
      w = w.replace(PREFIX, "");
      if (STOP.has(w)) continue;
    }
    if (w.length >= 2) out.push(w);
  }
  return out;
}

export function specificLabels(labels: string[]): string[] {
  return [...new Set(labels.map((l) => l.trim().toLowerCase()).filter((l) => l && !GENERIC_LABELS.has(l)))];
}

type Vec = Map<string, number>;

function norm(v: Vec): number {
  let s = 0;
  for (const x of v.values()) s += x * x;
  return Math.sqrt(s);
}

function cosine(a: Vec, b: Vec, na: number, nb: number): number {
  if (!na || !nb) return 0;
  const [small, big] = a.size < b.size ? [a, b] : [b, a];
  let dot = 0;
  for (const [k, x] of small) {
    const y = big.get(k);
    if (y) dot += x * y;
  }
  return dot / (na * nb);
}

export interface RankIndex {
  docs: RankDoc[];
  byId: Map<string, RankDoc>;
  vecs: Map<string, { v: Vec; n: number }>;
  labels: Map<string, string[]>;
  idf: Map<string, number>;
  /** Weight per specific label: rarer labels say more about the topic. Labels on >10% of posts get 0. */
  labelWeight: Map<string, number>;
  topics: Map<string, string[]>;
  topicWeight: Map<string, number>;
}

/** Title counts 3×, specific labels 2×, body (first ~600 words) 1×. */
function termCounts(doc: Pick<RankDoc, "title" | "labels" | "body">): Map<string, number> {
  const tf = new Map<string, number>();
  const add = (words: string[], w: number) => words.forEach((t) => tf.set(t, (tf.get(t) ?? 0) + w));
  add(tokenize(doc.title), 3);
  add(tokenize(specificLabels(doc.labels).join(" ")), 2);
  add(tokenize(doc.body).slice(0, 600), 1);
  return tf;
}

export function buildIndex(docs: RankDoc[]): RankIndex {
  const counts = new Map<string, Map<string, number>>();
  const df = new Map<string, number>();
  for (const d of docs) {
    const tf = termCounts(d);
    counts.set(d.id, tf);
    for (const t of tf.keys()) df.set(t, (df.get(t) ?? 0) + 1);
  }
  const N = docs.length || 1;
  const idf = new Map<string, number>();
  for (const [t, n] of df) idf.set(t, Math.log((N + 1) / (n + 1)) + 1);
  const vecs = new Map<string, { v: Vec; n: number }>();
  for (const d of docs) {
    const v: Vec = new Map();
    for (const [t, c] of counts.get(d.id)!) v.set(t, (1 + Math.log(c)) * (idf.get(t) ?? 1));
    vecs.set(d.id, { v, n: norm(v) });
  }
  const labels = new Map(docs.map((d) => [d.id, specificLabels(d.labels)]));
  const labelDf = new Map<string, number>();
  for (const ls of labels.values()) for (const l of ls) labelDf.set(l, (labelDf.get(l) ?? 0) + 1);
  const labelWeight = new Map<string, number>();
  for (const [l, n] of labelDf) labelWeight.set(l, n > N * 0.1 ? 0 : Math.log(N / n) / Math.log(N));
  const topics = new Map(docs.map((d) => [d.id, d.topics ?? []]));
  const topicDf = new Map<string, number>();
  for (const ts of topics.values()) for (const t of ts) topicDf.set(t, (topicDf.get(t) ?? 0) + 1);
  // Rarer topics say more: a topic on half the blog adds little, a narrow one adds most.
  const topicWeight = new Map([...topicDf].map(([t, n]) => [t, Math.log(N / n) / Math.log(N)]));
  return { docs, byId: new Map(docs.map((d) => [d.id, d])), vecs, labels, idf, labelWeight, topics, topicWeight };
}

function labelOverlap(a: string[], b: string[], weight: Map<string, number>): { score: number; shared: string[] } {
  const shared = a.filter((l) => b.includes(l) && (weight.get(l) ?? 1) > 0);
  if (!shared.length) return { score: 0, shared: [] };
  // Best shared label counts fully, each further one adds a little.
  const ws = shared.map((l) => weight.get(l) ?? 1).sort((x, y) => y - x);
  return { score: Math.min(1, ws[0] + 0.25 * ws.slice(1).reduce((s, w) => s + w, 0)), shared };
}

function rank(
  index: RankIndex,
  query: { v: Vec; n: number; labels: string[]; topics?: string[] },
  opts: { exclude: Set<string>; manual: string[]; count: number; minScore: number },
): RankedHit[] {
  const hits: RankedHit[] = [];
  const seen = new Set<string>();
  for (const id of opts.manual) {
    if (index.byId.has(id) && !opts.exclude.has(id) && !seen.has(id)) {
      hits.push({ id, score: 1, reason: "manual", sharedLabels: [] });
      seen.add(id);
    }
  }
  const scored: Array<RankedHit & { t: number }> = [];
  for (const d of index.docs) {
    if (opts.exclude.has(d.id) || seen.has(d.id)) continue;
    const { v, n } = index.vecs.get(d.id)!;
    const text = cosine(query.v, v, query.n, n);
    const lab = labelOverlap(query.labels, index.labels.get(d.id) ?? [], index.labelWeight);
    // Labels and topics only reinforce a match the text already supports (bulk-applied series labels alone are not a topic).
    const support = Math.min(1, text / 0.15);
    const qt = query.topics ?? [];
    const dt = index.topics.get(d.id) ?? [];
    const topicShare = Math.max(0, ...qt.filter((t) => dt.includes(t)).map((t) => index.topicWeight.get(t) ?? 0));
    const score = text + (LABEL_WEIGHT * lab.score + TOPIC_WEIGHT * topicShare) * support;
    if (score < opts.minScore) continue;
    scored.push({
      id: d.id,
      score: Math.round(score * 1000) / 1000,
      reason: (LABEL_WEIGHT * lab.score + TOPIC_WEIGHT * topicShare) * support >= text ? "labels" : "text",
      sharedLabels: lab.shared,
      t: new Date(d.date).getTime() || 0,
    });
  }
  scored.sort((a, b) => b.score - a.score || b.t - a.t);
  for (const s of scored) {
    if (hits.length >= opts.count) break;
    hits.push({ id: s.id, score: s.score, reason: s.reason, sharedLabels: s.sharedLabels });
  }
  return hits.slice(0, opts.count);
}

/** Related articles for one article of the blog. */
export function relatedFor(index: RankIndex, id: string, opts: { count?: number; minScore?: number; exclude?: string[] } = {}): RankedHit[] {
  const doc = index.byId.get(id);
  if (!doc) return [];
  return rank(index, { ...index.vecs.get(id)!, labels: index.labels.get(id) ?? [], topics: index.topics.get(id) ?? [] }, {
    exclude: new Set([id, ...(opts.exclude ?? [])]),
    manual: doc.related ?? [],
    count: opts.count ?? 3,
    minScore: opts.minScore ?? MIN_RELATED_SCORE,
  });
}

/** Related articles for a service page described by a few topic words. */
export function relatedForTopic(index: RankIndex, needles: string[], opts: { count?: number; minScore?: number; exclude?: string[] } = {}): RankedHit[] {
  const tf = new Map<string, number>();
  for (const t of tokenize(needles.join(" "))) tf.set(t, (tf.get(t) ?? 0) + 1);
  const v: Vec = new Map();
  for (const [t, c] of tf) v.set(t, (1 + Math.log(c)) * (index.idf.get(t) ?? 1));
  return rank(index, { v, n: norm(v), labels: specificLabels(needles) }, {
    exclude: new Set(opts.exclude ?? []),
    manual: [],
    count: opts.count ?? 3,
    minScore: opts.minScore ?? MIN_RELATED_SCORE,
  });
}
