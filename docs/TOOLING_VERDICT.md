# מה נכון לסטאק של על האספלט — MCP, CLI וספריות

המטרה של האתר: מכירת שירותי שטח (קו״ח, MATCH, סינון, חוזים, GoReady, מגן נהג), סליקת PayPal, תיקים ב-CRM על **Cloudflare D1 + Worker**, בלי לחשוף PII ב-MATCH ובלי לשלוח תוצרים בלי אישור מנהל.

Cursor כבר רואה את הריפו, את `migrations/*.sql` ואת `src/worker.ts`. חיבור למסד «עמוק» לא דורש Supabase.

## 1. שרתי MCP

| כלי | פסיקה | למה |
|---|---|---|
| **Postgres MCP → Supabase** | לא | אין Supabase. אין טבלת `user_journey_state`. MATCH/CRM ב-D1. MCP ל-Postgres ינתק את הסוכן מהמציאות. |
| **Playwright MCP (רק ב-Cursor Desktop)** | כן למפתח | למלא טפסי Last Mile / MATCH בדפדפן אמיתי. לא לייבא ל-Worker. לא לזייף PayPal COMPLETED. |
| **Playwright/Puppeteer/Crawlee בפרודקשן** | לא | אין Chrome ב-Worker. זחילת לידים חיה: Google Places + OSM. אסור סקרייפ ללוחות. |
| **Context7 / תיעוד** | כן למפתח | קריאת docs עדכניים. אפס השפעה על האתר. |
| **prompts.chat (HTTP MCP)** | כן למפתח | ספריית פרומפטים. לא נוגע ב-D1/Worker. התקנה בקלוד: `claude mcp add --transport http prompts.chat https://prompts.chat/api/mcp` |

אין להוסיף MCP של Supabase לריפו. `.mcp.json` / `.cursor/mcp.json` בפרויקט מחברים רק את `prompts.chat`.

## 2. לידים

| כלי | פסיקה |
|---|---|
| Crawlee / Puppeteer | לא — סתירה ל-Worker + איסור סקרייפ |
| Hunter.io / Apollo | לא — העשרת מיילים פוגעת במסכות MATCH ובמדיניות הפרטיות |
| Google Places + Overpass (קיים) | כן — זה מנוע המאגר |

## 3. מסמכים ו-LLM

| כלי | פסיקה |
|---|---|
| **mammoth** | כן — כבר ב-`package.json` |
| **pdfjs-dist** | כן — כבר בשימוש ב-ATS |
| **pdf-parse** | לא — כפילות Node-only |
| **Gemini (fetch ל-generateContent)** | כן — GoReady, OCR, סינון |
| **OpenAI / Anthropic SDK (החבילה מ-npm)** | לא — נשאר אסור, ו-`verify-stack` עדיין נכשל אם מישהו מוסיף אותה |
| **Anthropic Messages API ב-`fetch`** | כן, מ-2026-09-18 — עודד בחר את קלוד למשימות הכבדות (ניסוח משפטי, ניתוח חוזים). הנימוק הקודם «מפתח שני, אותה עבודה» לא תקף יותר: זו לא אותה עבודה, זו בחירת מודל חזק יותר. מיושם ב-`src/lib/ai-generate.ts` בלי שום תלות npm — POST אחד, בדיוק כמו נתיב Gemini. דורש סוד `ANTHROPIC_API_KEY`, ושום משימה לא מנותבת לשם עד שמגדירים מזהה מודל שמתחיל ב-`claude`. |

## מה כן מעמיק את Cursor בלי לשבור את האתר

1. לקרוא `migrations/` ו-`src/lib/*-db.ts` במקום לנחש סכמה.
2. Playwright MCP מקומי לבדיקות UI — לא כתלות npm של הפרודקשן.
3. `npm run verify-stack` — נכשל אם מישהו מוסיף את החבילות האסורות.

יישום בקוד: `src/lib/platform-stack.ts`, `scripts/verify-stack.mjs`.
