# "כל מסמך ומסמך (5 ₪)": final QA and wording to approve (29.10.2026)

Built: phases 3–5, the module A signature block and photo annex, the shared engine and upsells. Not deployed: the main session deploys.

Commits on `main`: `7f68e22c` (letters), `85b63a9a` (proofreading), `85457747` (articles), `38d1f00f` (signatures and upsells), plus this report.

## QA: one real test order per document type (local worker, test payment path)

For each type: submit, test payment, Oded's release (the link is created; the email fails locally only because there is no email provider), mark delivered, then fetch the page, Word and PDF and check they contain the document's text. Test orders, links, logs and images were deleted afterwards (0 left).

| Type | Page | Word | PDF | Upsell |
|---|---|---|---|---|
| Lease (bond + defects annex) | PASS | PASS | PASS | yes |
| Memorandum: car / goods / apartment / general | PASS ×4 | PASS ×4 | PASS ×4 | yes |
| NDA (compensation) | PASS | PASS | PASS | yes |
| NDA with signature block + 2 photos | PASS | PASS (images in file) | PASS (images in file) | yes |
| Demand letter | PASS | PASS | PASS | yes |
| Hearing summons | PASS | PASS | PASS | yes |
| Dismissal (pay in lieu + annex) / resignation | PASS ×2 | PASS ×2 | PASS ×2 | yes |
| Working conditions notice | PASS | PASS | PASS | yes |
| Proofreading (fixed sample reply) | PASS | PASS | PASS | yes |
| Article + image (fixed sample reply + sample image) | PASS | PASS (image in file) | PASS (image in file) | yes |

## v2 QA matrix

| Line | What was checked | Result |
|---|---|---|
| TC-NAV-01 | Mega menu (hover, keyboard), mobile accordion, hub: all 9 items live and linked, nothing "בקרוב", existing nav unchanged | PASS (1280 + 390) |
| TC-AGR-01 | Lease, memorandum (4 niches), NDA: form → live preview (he / ar / bi) → test payment → delivery page, Word, PDF | PASS (local) |
| TC-AGR-02 | Signature block: consent before the camera, selfie, drawn signature, name, ID, IP and time in the verification box; numbered photo annex; images inside Word and PDF | PASS (local; camera fed by a generated stream) — real phone camera: live check |
| TC-LTR-01 | 4 letters; risk alert fires when items are missing, stays quiet when complete, never blocks ("continue" submits); alert items kept on the order | PASS |
| TC-PRF-01 | Proofreading: before / after view (red deletions, green fixes with the reason on hover), fixes list, Word / PDF | PASS with the fixed sample — needs a live AI check |
| TC-PRF-02 | 6 tones; counts bar (fixes by type, tone, words before → after); upload of a Word / PDF / photo | PASS with the fixed sample — tone effect and OCR of uploads need a live AI check |
| TC-SEO-01 | Article: SEO question, keyword highlighting, 2 meta descriptions, LinkedIn / Facebook post, "article only" / "article + AI image", image on the page, download link, in Word / PDF | PASS with the fixed sample and sample image — needs a live AI check (text and image) |
| TC-PAY-01 | 5 ₪ payment box after submit (PaymentGate), payment activates the order, Oded's release, delivery | PASS on the local test payment path — no real payment made |

Existing pages checked unchanged: header and "השירותים" panel, mobile menu, /documents/ (filters, search, free-text box), small-claim preview modal, employment contract page, free lease template, deposit recovery.

## Live checks after deploy (need the Anthropic key / Workers AI)

Use a test contact (for example `qa-test@example.com`), mark the orders as tests, and delete them afterwards.

1. **TC-PRF-01 / 02:** /documents/proofreading/
   - Paste `שלום רב , אני פונה איתך בגלל שהמסמכים ממש חשובים לי ועדיין לא הגיעו  אשמח לקבל אותם עד סוף השבוע`. Tone: רשמי. Expect real fixes with reasons and the counts bar.
   - Repeat with the tone תמציתי, and expect a shorter text.
   - Upload a photo or a PDF of a short letter. Expect its text to be read and proofread.
2. **TC-SEO-01:** /documents/articles/
   - Fill in:
     - תחום: חנויות וקמעונאות
     - על מה: איך בוחרים מקדחה לבית
     - SEO: מקדחה לבית, איזו מקדחה לקנות
   - Choose "מאמר + תמונה שנוצרת ב-AI". Expect the title and opening with the phrases highlighted before payment.
   - After the release, expect:
     - the full article
     - 2 meta descriptions (≤155 characters)
     - the post
     - an image on the page, in Word / PDF, and as a download (JPEG from Workers AI flux-1-schnell)
3. **TC-AGR-02 on a phone:** /documents/agreements/nda/ with the signature block. Check the real camera opens only after the consent box and that the IP shows in the box (local dev has no IP header).
4. **Arabic / bilingual delivery** of one letter and one contract: translation runs at delivery and needs the key.

## Wording awaiting Oded's approval (one pass)

Each item shows in the document as a marked "TODO: תוכן ממתין לאישור עודד" line until approved. `{…}` = what the customer typed.

### Letters (module B), 8 items, in `src/lib/documents-letters.ts` (LETTER_PENDING)

1. **Demand for payment:** "אני פונה אליכם בדרישה לתשלום חוב שלא שולם עד היום. אני דורש/ת את תשלום החוב בסך {סכום} ₪ במלואו, בתוך {ימים} ימים ממועד מכתב זה, ולא יאוחר מיום {תאריך}."
2. **Hearing invitation:** "הנך מוזמן/ת לשימוע שייערך ביום {תאריך} בשעה {שעה}, ב{מקום}, על ידי {עורך/ת השימוע}. בשימוע תישקל האפשרות לסיים את העסקתך מהסיבות המפורטות להלן, ותינתן לך הזדמנות מלאה להשמיע את טענותיך לפני שתתקבל החלטה."
3. **Right to a representative:** "את/ה רשאי/ת להגיע לשימוע בליווי אדם מטעמך, לרבות עורך דין או נציג ועד העובדים."
4. **Documents and written response:** "המסמכים שעליהם מבוססות הטענות עומדים לעיונך לפני השימוע, ותוכל/י לקבל העתק מהם. את/ה רשאי/ת להשיב לטענות בעל פה בשימוע, וגם בכתב, לפני השימוע או במהלכו."
5. **Dismissal after the hearing:** "בהמשך לשימוע שנערך לך ביום {תאריך}, ולאחר ששקלנו את טענותיך, הוחלט לסיים את העסקתך."
6. **Notice period:**
   - Worked: "את/ה מתבקש/ת לעבוד בתקופת ההודעה המוקדמת, ויום העבודה האחרון שלך יהיה {תאריך}."
   - Paid in lieu: "בתקופת ההודעה המוקדמת לא תידרש/י לעבוד, ותקבל/י תשלום חלף הודעה מוקדמת. יחסי העבודה יסתיימו ביום {תאריך}."
7. **Final settlement:** "במועד סיום העבודה ישולמו לך כל הסכומים המגיעים לך בגמר החשבון, ובהם: {רכיבים}. תלוש השכר האחרון ומכתב לשחרור הכספים בקופות יימסרו לך עם גמר החשבון."
8. **Employment-period confirmation (annex):** "הרינו לאשר כי {שם העובד/ת} הועסק/ה אצלנו בתפקיד {תפקיד} מיום {תחילה} ועד יום {סיום}."

### Signature block (module A), 2 items, in `src/lib/documents-signature.ts`

9. **Signer's declaration** (in the verification box): "אני, החתום/ה מטה, מאשר/ת כי קראתי את המסמך, כי הצילום והחתימה שלעיל הם שלי, וכי חתמתי עליו באופן מקוון במועד המצוין."
10. **Privacy note next to the camera** (shown now as a draft): "התמונה, החתימה ומספר הזהות משמשים רק להוספת בלוק האימות למסמך שלכם. הם נשמרים עם ההזמנה ונמחקים אוטומטית עם שאר תוכן ההזמנה, לפי מדיניות שמירת המידע באתר."

### Page lines (HTML comments with the TODO marker; draft text is shown now)

11. **Proofreading subtitle:** "מדביקים טקסט או מעלים קובץ, בוחרים טון, ומקבלים טקסט מתוקן עם פירוט של כל תיקון."
12. **Articles subtitle:** "מאמר לבלוג של העסק, לפי התחום ולפי מה שהלקוחות שלכם מחפשים בגוגל, עם 2 תיאורי מטא ופוסט קצר."
13. **Hub module descriptions** (still open from phase 1, not shown yet):
    - A: "חוזים מוכנים לחתימה: שכירות דירה, זיכרון דברים לפי סוג העסקה, והסכם סודיות."
    - B: "מכתבים ליחסי עבודה ולגביית חוב, עם בדיקה של מה שחסר לפני התשלום."
    - C: "הגהה וליטוש של כל טקסט, בטון שבוחרים, עם פירוט של כל תיקון."
    - D: "מאמר לבלוג לפי מה שהלקוחות מחפשים בגוגל, עם תיאורי מטא ופוסט."

### UI text to glance over (not legal wording)

- The 6 tones (רשמי, עסקי, ידידותי, משכנע, תמציתי, כמו המקור).
- The 10 niches.
- The risk-alert messages.
- The 2 lines in the payment box on the proofreading and article pages.
- "עוד מסמך שכדאי להכין עכשיו" and "אחרי המסמך הזה, אולי תצטרכו גם".
- The signature panel labels.
- The machine-drafted Arabic labels.
- "(בדיקה מקומית)" appears only in the local test sample, never in production.

## Decisions and notes for Oded

- **Selfie and photo retention:** stored with the order and deleted by the existing weekly sweep 90 days after delivery (30 days if never paid). The spec asks for deletion when the access period ends (30 days); that needs a one-line change in the sweep (`runRetentionSweep`). I did not change cron code.
- **AI before payment:** proofreading and the article text are generated at intake, so the customer sees a real preview. That costs an AI call per submission, limited by the site's existing 12 requests a minute per IP. The image is made only after payment.
- **Image:** Workers AI (flux-1-schnell), JPEG. Claude does not make images. The spec said PNG; the download is the JPEG as made.
- **Not added from v2:** an English option in the language switch, and Bit / Apple Pay.
  - Payment uses the existing box (card, PayPal, and the wallet buttons that box already shows).
  - Bit stays the existing manual path.
  - Delivery links keep the site's existing 30-day rule, not 14 days.
- **One flow for all 4 modules:** one service type (`doc_document`, 5 ₪), the same payment box and gate, Oded's one-click release, the same secure link with PDF / Word (and Arabic / bilingual), the same emails.
