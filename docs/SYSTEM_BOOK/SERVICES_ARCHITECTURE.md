# מפת שירותי הפלטפורמה – ארכיטקטורת 4 שכבות (Services Funnel Architecture)

> **מסמך קיבוע** — Single Source of Truth למבנה השירותים, משפך ההסלמה וניהול הנתיבים.
> כל שירות חדש **חייב** להיכנס לשכבה מוגדרת ולא לפעול כ-standalone ללא קישוריות אנכית.

---

## שכבה א' — מניעה וחוזים (Prevention & Contracts)

> מטרה: לאפשר לעובדים ועסקים להגן על עצמם **לפני** שנוצרת בעיה.

| שירות | נתיב | סטטוס |
|---|---|---|
| בדיקת חוזה עבודה לפני חתימה | `/services/before-you-sign/` | חי |
| בניית חוזה מסחרי (B2B) | `/services/contract-construction/` | חי |

**Data Handoff:** אחרי בדיקת חוזה → אם זוהתה הפרה קיימת → הסלמה לשכבה ב'.

---

## שכבה ב' — שירותי שטח שוטפים / קו ראשון (First-Line Field Services)

> מטרה: מכתבי דרישה, מגן נהג, השבת פיקדון — טיפול מהיר בבעיות שוטפות.

| שירות | נתיב | סטטוס |
|---|---|---|
| מגן נהג שטח (ערעור דוחות תנועה) | `/services/driver-shield/` | חי |
| השבת פיקדון רכב/נכס | `/services/deposit-recovery/` | חי |
| הרעת תנאי עסקה | `/services/worsened-terms/` | חי |
| ביטול עסקה | `/services/deal-cancellation/` | חי |
| מכתבי התראה מסחריים (B2B) | `/services/demand-letters/` | בהקמה |

### כלל הסלמה — Data Handoff לשכבה ג' (EscalationCta):

לאחר שמכתב הדרישה הופק, **כל** עמוד שכבה ב' מציג רכיב `EscalationCta.astro`:

```
"החוב לא שולם? לחץ כאן להעברת הנתונים ישירות למחולל התביעות הקטנות"
```

**מנגנון העברת נתונים**: SessionStorage (מפתח `sc-prefill-data`) →
הרכיב `SmallClaimWizard.astro` קורא את הנתונים בטעינה ומאכלס את שלבי 1-4 אוטומטית.

**חריג `/services/worsened-terms/`** — אם יש פערי עמלות מורכבים (B2B),
כפתור ההסלמה מנתב ל-GoReady ולא לתביעות קטנות:
```
"פערי עמלות מורכבים? לחץ להצלבה אנליטית ב-GoReady (B2B Multi-Doc)"
```

---

## שכבה ג' — כלי המאבק המשפטי / מנועי ליבה (Legal Combat Engines)

> מטרה: הפקת מסמכים משפטיים מלאים, תיקי ראיות ומנוע אנליטי B2B.

| שירות | נתיב | מנוע | סטטוס |
|---|---|---|---|
| מחולל תביעות קטנות (תביעה + הגנה) | `/services/small-claim-filing/` | SmallClaimWizard + /api/services/small-claim/generate | חי |
| GoReady — מנוע אנליטי B2B (Multi-Doc Matcher) | `/goready/` | GoReadyAnalyzer + /api/goready/analyze | חי |
| כלי עזר Legal Tech (Self-Help 7 זרועות) | `/services/legal-tech/` | LLM + RAG + OCR | חי |

### כלל Data Handoff לשכבה ד':
- אחרי כישלון תביעה קטנה + חוב גדול → הסלמה ל-Insolvency Triage.
- אחרי ניתוח GoReady שחושף חוסר כדאיות מסחרית → הסלמה ל-Insolvency Triage.

---

## שכבה ד' — חירום וקצה (Emergency & Edge Cases)

> מטרה: אבחון חדלות פירעון, הפניה למסלול החוקי המתאים.

| שירות | נתיב | סטטוס |
|---|---|---|
| אבחון חדלות פירעון — Insolvency Triage Wizard | `/services/insolvency-triage/` | בהקמה |

**לוגיקה דטרמיניסטית (חוק חדלות פירעון ושיקום כלכלי, 2018)**:
- חברה בע"מ → פירוק בבית המשפט המחוזי
- יחיד + חובות מתחת ל-150,000 ש"ח → רשות האכיפה והגבייה (הוצל"פ)
- יחיד + חובות 150,000 ש"ח ומעלה → הממונה על הליכי חדלות פירעון (בית משפט השלום)

---

## API Endpoints Map — Worker Routes

| Route | Handler | שכבה |
|---|---|---|
| POST /api/services/small-claim/generate | handleSmallClaimGenerate | ג' |
| POST /api/goready/analyze | handleGoReadyAnalyze | ג' |
| POST /api/goready/compile-report | handleGoReadyCompileReport | ג' |
| POST /api/legal-tech/* | handleLegalTechApi | ג' |

---

## כללי ארכיטקטורה מחייבים

1. **אין שכבה בינונית בלי Data Handoff** — כל שירות שמסתיים במסמך חייב כפתור הסלמה.
2. **SessionStorage כ-Handoff Bus** — מפתח: `sc-prefill-data` (לתביעות קטנות), `gr-prefill-data` (ל-GoReady).
3. **אין שירות בלי Disclaimer** — כל עמוד יציג LegalDisclaimer ו-LegalDraftWatermark על כל פלט.
4. **מניעת כפילויות** — לא ליצור עמוד שנותן שירות זהה בנתיב אחר. כפילויות = redirect 301 בלבד.
5. **טיפוס נקי** — כל שירות חדש חייב קובץ `.test.ts` עם Unit Tests עוברים לפני מיזוג.
