# עלייה לאוויר — על האספלט

מצב חי/חסום לסוכן הבא (לא מחליף את הדף הזה): `docs/SYSTEM_BOOK/CURRENT_STATE.md`.

האתר החי הוא Cloudflare Worker בשם `al-haasfalt-com` (ראו `DEPLOYMENT.md`).  
אין פריסה מ-Cloud Agent בלי `CLOUDFLARE_API_TOKEN`. הייצור עולה כש-`main` מתעדכן.

## מה כבר בריפו (מוכן למיזוג)

- תפריט: **המחלקה המשפטית** בראש, לא מתחת לסוכנים. MATCH נשאר כפתור עגול.
- מגן נהג: משטרה / רשות מקומית, משלוח מערכת (+15 ₪) למייל תפעול — לא הגשה אוטומטית לרשויות.
- זכויות לסוכן שטח: `/services/employer-claim/` (גם `/services/tviat-maavid/`).
- MAN בפוטר → `/admin/login`. הסיסמה **לא** בקוד; רק Secret ב-Worker.
- תשלום: תגי Visa / Mastercard / PayPal / Apple Pay / Google Pay בקופה.
- מיילי חיוב ושוטף+30: `OPS_ALERT_RECIPIENTS` (עודד + Shelly).

## מה עודד עושה כדי שהאתר יהיה חי

1. **ממזג ל-`main`** את ה-PR של הענף (`cursor/legal-dept-platform-overhaul-2d3b`).  
   GitHub Actions `Deploy to Production` רץ רק על `main`.
2. בדשבורד Cloudflare → Worker `al-haasfalt-com` → Settings → Variables:
   - `ADMIN_SECRET` — הסיסמה שנבחרה לכניסת MAN (לא בגיט).
   - לוודא שקיימים גם: `RESEND_API_KEY`, מפתחות PayPal, `GEMINI_API_KEY` לפי הצורך.
3. Build command בדשבורד: `npm run build`. Node 22 (`22.12.0`, ראו `.nvmrc`).
4. אחרי המיזוג: לפתוח `https://al-haasfalt.com` עם `Cache-Control: no-cache` ולבדוק תפריט משפטי, מגן נהג, זכויות לסוכן שטח (`/services/employer-claim`), `/admin/login`.

## בדיקת Workers Builds על PR

הסימון `Workers Builds: al-haasfalt-com` ב-PR לעיתים נכשל מיד: האינטגרציה מחוברת לייצור על `main`, לא לענפי תכונה.  
אם `npm run build` + `npx wrangler deploy --dry-run` ירוקים מקומית / ב-GitHub Actions `CI` — זה לא באג בקוד. אחרי מיזוג ל-`main` בודקים את הבילד של הייצור.

## MCP לקלוד (מקומי)

במחשב שלך, אחרי שהריפו אצלך:

```bash
claude mcp add --transport http prompts.chat https://prompts.chat/api/mcp
```

פירוט: `.cursor/commands/claude-evening-prompts.md` (פקודה 3), `docs/TOOLING_VERDICT.md`.
