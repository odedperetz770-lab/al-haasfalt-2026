import { readFileSync, readdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..", "..", "content", "blog-posts");
const output = join(dirname(fileURLToPath(import.meta.url)), "content-link-map.json");
const rules = [
  { id: "recruitment", topic: "גיוס ואבחון אנשי מכירות שטח", terms: /גיוס|מועמד|בחירת.*איש.*מכירות/u, links: ["/services/candidate-screening/", "/tools/interview-questions/"] },
  { id: "cv", topic: "קורות חיים למכירות שטח", terms: /קורות חיים|שדרוג/u, links: ["/services/cv-polish/"] },
  { id: "interview", topic: "ראיונות עבודה במכירות", terms: /ראיון עבודה|להתראיין|שאלות ראיון/u, links: ["/services/interview-prep/", "/tools/interview-questions/"] },
  { id: "management", topic: "ניהול מכירות שטח", terms: /ניהול מכירות|מנהל מכירות|ניהול יעדים/u, links: [] },
  { id: "circles", topic: "מעגלי סוכנים וחיי השטח", terms: /מעגלי? סוכנים|שחיקה|בדידות/u, links: [] },
  { id: "onboarding", topic: "חפיפה וקליטת אנשי שטח", terms: /חפיפה|קליטת|כניסה לתפקיד/u, links: ["/tools/onboarding-checklist/"] },
  { id: "lectures", topic: "למידה והדרכת מכירות שטח", terms: /הרצאה|כנס|סדנה|הדרכת מכירות/u, links: ["/services/lectures/"] },
  { id: "practice", topic: "עבודת מכירות שטח", terms: /מכירות שטח|סוכן שטח|התנגדויות|גבייה|עמלות/u, links: [] },
];
const clean = (value) => value.trim().replace(/^['"]|['"]$/g, "");
const posts = readdirSync(root).filter((name) => name.endsWith(".md")).map((name) => {
  const raw = readFileSync(join(root, name), "utf8");
  const title = clean(raw.match(/^title:\s*(.+)$/m)?.[1] ?? name.replace(/\.md$/, ""));
  const frontmatter = raw.match(/^---\s*([\s\S]*?)\s*---/)?.[1] ?? "";
  const labelsBlock = frontmatter.match(/labels:\s*\n([\s\S]*?)(?:\n\w|$)/)?.[1] ?? "";
  const labels = [...labelsBlock.matchAll(/^\s*-\s*(.+)$/gm)].map((match) => clean(match[1]));
  const body = raw.replace(/^---[\s\S]*?---/, "").replace(/\[[^\]]+\]\(\/services\/[^)]+\)/g, "");
  const matches = rules.map((rule) => ({ rule, title: rule.terms.test(title), labels: labels.some((label) => rule.terms.test(label)), body: rule.terms.test(body) })).filter((match) => match.title || match.labels || match.body).map((match) => ({ id: match.rule.id, topic: match.rule.topic, score: match.title ? 0.95 : match.labels ? 0.85 : 0.62, links: match.rule.links, reason: match.title ? "Explicit topic in article title." : match.labels ? "Explicit topic in imported labels." : "Topic occurs only in article body; editorial review required." })).sort((a,b) => b.score-a.score);
  return { slug: name.replace(/\.md$/, ""), title, labels, matches };
});
const confident = posts.map((post) => {
  const accepted = post.matches.filter((match) => match.score >= 0.85); const primary = accepted[0];
  const related = primary ? posts.filter((candidate) => candidate.slug !== post.slug && candidate.matches.some((match) => match.id === primary.id && match.score >= 0.85)).sort((a,b) => (b.matches.find((m)=>m.id===primary.id)?.score ?? 0)-(a.matches.find((m)=>m.id===primary.id)?.score ?? 0)).slice(0,3).map((candidate)=>candidate.slug) : [];
  return { slug: post.slug, title: post.title, primaryTopic: primary?.topic ?? null, secondaryTopics: accepted.slice(1,3).map((match)=>match.topic), recommendedLinks: [...new Set(accepted.flatMap((match)=>match.links))], recommendedRelatedArticles: related, confidence: primary?.score ?? 0, reason: primary?.reason ?? "No title/label evidence; keep as knowledge content or review manually.", reviewNeeded: !primary };
});
const serviceMap = Object.fromEntries(["/services/cv-polish/","/services/interview-prep/","/services/candidate-screening/","/services/lectures/"].map((service) => [service, confident.filter((post)=>post.recommendedLinks.includes(service)).sort((a,b)=>b.confidence-a.confidence).slice(0,5).map(({slug,title,confidence,reason})=>({slug,title,confidence,reason}))]));
const pillars = [
  { topic:"מכירות שטח", rule:"practice", intent:"Learn the field-sales profession and practical work.", url:"/academy/field-sales/", services:["/services/lectures/"], justified:true, cannibalizationRisk:"High unless it summarizes and routes to narrower hubs rather than duplicating articles." },
  { topic:"ניהול מכירות שטח", rule:"management", intent:"Improve field-sales systems, teams and management.", url:"/academy/field-sales-management/", services:[], justified:true, cannibalizationRisk:"Medium; distinguish strategic management from consulting conversion copy." },
  { topic:"גיוס אנשי מכירות שטח", rule:"recruitment", intent:"Select and assess field-sales candidates.", url:"/academy/recruiting-field-sales/", services:["/services/candidate-screening/"], justified:true, cannibalizationRisk:"Medium; keep service page transactional and pillar educational." },
  { topic:"קריירה במכירות שטח", rule:"interview", intent:"Prepare CVs and interviews for field-sales roles.", url:"/academy/field-sales-career/", services:["/services/cv-polish/","/services/interview-prep/"], justified:true, cannibalizationRisk:"Medium; consolidate CV/interview discovery without duplicating service details." },
  { topic:"כלים לאנשי מכירות שטח", rule:"onboarding", intent:"Find practical checklists and working tools.", url:"/tools/", services:[], justified:true, cannibalizationRisk:"Low; currently orphaned tools need a genuine hub." },
].map((pillar)=>({...pillar,supportingArticleCount:posts.filter((post)=>post.matches.some((match)=>match.id===pillar.rule&&match.score>=0.85)).length,contentGaps:pillar.rule==="practice"?["A concise curriculum/navigation layer","Clear distinction between agent and manager intent"]:["Editorial introduction","Curated learning sequence","FAQ based on real user needs"]}));
writeFileSync(output, JSON.stringify({ generatedAt:"2026-08-17", methodology:"Title and imported-label evidence only; body-only matches are excluded from automatic recommendations.", articles:confident, services:serviceMap, pillars }, null, 2)+"\n");
console.log(JSON.stringify({articles:confident.length,confident:confident.filter((post)=>!post.reviewNeeded).length,reviewNeeded:confident.filter((post)=>post.reviewNeeded).length,output}));
