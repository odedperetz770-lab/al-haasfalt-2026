# טיקטוק אוטומטי בחינם: אפליקציה משלך ב-TikTok for Developers (6.11.2026)

ההחלטה של עודד: אוטומטי, בלי תשלום ובלי העלאה מהטלפון. לכן משתמשים ב-API הרשמי והחינמי של טיקטוק (Content Posting API, פוסט תמונות), דרך אפליקציה שעודד פותח בעצמו. Make מפעיל אותה.

**מגבלה חשובה של טיקטוק:** כל עוד האפליקציה לא עברה את הבדיקה של טיקטוק (audit), הפוסטים שלה פרטיים בלבד. טיקטוק גם חוסם פרסום מאפליקציה כזו לחשבון ציבורי. לכן שום פוסט ציבורי לא יעלה עד שטיקטוק יאשרו.
עד האישור, הגשר החינמי הוא TikTok Studio מהמחשב (בסוף המסמך).

## מה כבר מוכן ב-Make (הכול כבוי)

| מה | מס' | תפקיד |
|---|---|---|
| מאגר "תור פרסום - על האספלט" | 248000 | 24 פוסטים לפייסבוק, 23 קרוסלות לטיקטוק, ורשומת הגדרות אחת (`tiktok-app`) |
| סנריו "TikTok - חיבור ראשון" | 8411594 | הרצה אחת: מחליף את הקוד מטיקטוק בטוקן ושומר אותו |
| סנריו "TikTok odedperetz770 - קרוסלה ביום" | 8411604 | ראשון עד חמישי ב-19:00: מרענן את הטוקן, לוקח את הקרוסלה הבאה, מפרסם ומסמן "פורסם" |

הפרטיות נשמרת ברשומת ההגדרות. כרגע היא `SELF_ONLY`. אחרי האישור של טיקטוק משנים ל-`PUBLIC_TO_EVERYONE`, בלי שינוי בסנריו.
החשבון החינמי של Make מוגבל במקום למאגרי נתונים, ולכן הכול נמצא במאגר אחד.

## חלק 1: פתיחת חשבון מפתח ואפליקציה (עודד, כ-15 דקות, במחשב)

1. להיכנס ל-https://developers.tiktok.com ← **Log in** (פינה ימנית עליונה) ← להתחבר עם חשבון הטיקטוק @odedperetz770.
2. אם מתבקשים: לאשר את תנאי המפתחים וליצור **Organization**. אפשר לקרוא לו "על האספלט".
3. למעלה: **Manage apps** ← **Connect an app** / **Create app**.
4. לבחור **Organization: על האספלט** (או **Individual**) ← **Confirm**.
5. במסך **Basic information** למלא את הפרטים מהטבלה בחלק 2.
6. **Products** ← **Add products** ← להוסיף **Login Kit** ו-**Content Posting API**.
7. ב-**Content Posting API**: להפעיל את **Direct Post**.
8. ב-**Login Kit** ← **Redirect URI** ← להוסיף `https://al-haasfalt.com/`.
9. **Scopes:** לסמן `user.info.basic`, `video.publish`, `video.upload`.
10. **URL properties** (תחת Content Posting API) ← **Add URL** ← **Domain** ← `al-haasfalt.com` ← **Verify**. טיקטוק ייתן מחרוזת לרשומת TXT.
11. **אימות הדומיין ב-Cloudflare:** dash.cloudflare.com ← al-haasfalt.com ← **DNS** ← **Add record** ← Type **TXT**, Name `@`, Content = המחרוזת מטיקטוק ← **Save**. חוזרים לטיקטוק ← **Verify**. לפעמים זה לוקח כמה דקות.
12. **Submit for review**, עם הטקסטים מחלק 2 וסרטון הדגמה (חלק 3).
13. בראש עמוד האפליקציה מופיעים **Client key** ו-**Client secret**. לא לשלוח אותם לאף אחד. הם נכנסים ל-Make בחלק 4.

## חלק 2: מה למלא בטופס (מוכן להעתקה)

| שדה | ערך |
|---|---|
| App name | `Al HaAsfalt Publisher` |
| Category | Business / Productivity |
| Description (EN) | `Publishes al-haasfalt.com's own service cards as photo posts to the owner's TikTok account (@odedperetz770) on a fixed schedule. Each post is a 3-image carousel created by the site owner, with a caption and a link to the service page. The app only posts to the owner's own account and does not read or store data of other users.` |
| Terms of Service URL | `https://al-haasfalt.com/terms/` (קיים, 200) |
| Privacy Policy URL | `https://al-haasfalt.com/privacy/` (קיים, 200) |
| Platform | Web |
| Website URL | `https://al-haasfalt.com` |
| Redirect URI | `https://al-haasfalt.com/` |
| Scopes | `user.info.basic` (לזהות את החשבון), `video.publish` (פרסום ישיר של פוסט תמונות), `video.upload` (גיבוי: העלאה לטיוטות) |
| Products | Login Kit, Content Posting API (Direct Post) |
| URL property | Domain `al-haasfalt.com` (אימות DNS) |
| Use case (EN) | `Scheduled publishing of the business owner's own content. Once a day (Sunday to Thursday) an automation picks the next service card from a queue, refreshes the owner's token and calls the Content Posting API with media_type PHOTO and source PULL_FROM_URL from the verified domain al-haasfalt.com. Captions are written by the owner in advance. Only the authorized owner's account is used.` |

## חלק 3: סרטון ההדגמה לבדיקה של טיקטוק

טיקטוק מבקשים סרטון מסך שמראה את התהליך מקצה לקצה. מקליטים אותו אחרי שהאפליקציה מחוברת (חלק 4), עם החשבון במצב פרטי:
1. כתובת ההרשאה נפתחת, עודד מתחבר ומאשר את ההרשאות.
2. ב-Make, הסנריו "קרוסלה ביום" רץ ידנית (**Run once**).
3. בטיקטוק רואים את הקרוסלה החדשה: 3 תמונות, כיתוב וקישור, במצב פרטי.
4. משפט הסבר באנגלית: `The owner authorizes the app once; the automation then posts one prepared photo carousel per weekday to the owner's own account.`

## חלק 4: חיבור החשבון ל-Make (עודד, 5 דקות)

1. **להדביק את המפתחות ב-Make:** eu1.make.com ← בתפריט השמאלי **Data stores** ← "תור פרסום - על האספלט" ← **Browse** ← הרשומה עם `slug = tiktok-app` ← לערוך ← להדביק את **Client key** ואת **Client secret** בשדות שלהם ← **Save**. (אני לא מקליד מפתחות.)
2. **לאשר את האפליקציה בטיקטוק:** לפתוח בדפדפן את הכתובת הבאה, אחרי שמחליפים את `CLIENT_KEY` במפתח:
   ```
   https://www.tiktok.com/v2/auth/authorize/?client_key=CLIENT_KEY&scope=user.info.basic,video.publish,video.upload&response_type=code&redirect_uri=https%3A%2F%2Fal-haasfalt.com%2F&state=asphalt
   ```
   לאשר. הדפדפן יחזור לאתר, ובשורת הכתובת יופיע `...al-haasfalt.com/?code=XXXX&...`.
3. **להעתיק את הקוד:** הכול אחרי `code=` ועד לפני `&`. הקוד תקף רק לכמה דקות.
4. ב-Make: **Scenarios** ← "TikTok - חיבור ראשון" ← **Run once** ← להדביק את הקוד בשדה ← **Run**. אם יוצא `connected = true`, החשבון מחובר.
5. **לכתוב לי "טיקטוק מחובר".** אני אבדוק שהטוקן נשמר.
6. **הבדיקה הראשונה:** האפליקציה עדיין לא מאושרת, ולכן טיקטוק מאפשר לה לפרסם רק לחשבון פרטי. כדי לבדוק לפני האישור, עודד יעביר את החשבון לפרטי לכמה דקות (פרופיל ← ☰ ← הגדרות ופרטיות ← פרטיות ← חשבון פרטי). אני מריץ קרוסלה אחת, עודד מוחק אותה אם רוצה ומחזיר את החשבון לציבורי. אחרת מחכים לאישור.
7. **אחרי האישור של טיקטוק:** לשנות ברשומת `tiktok-app` את `privacy_level` ל-`PUBLIC_TO_EVERYONE`. אז אני מפעיל את הסנריו.

**התנאי לפרסום:** השקפים צריכים להיות באתר החי (`al-haasfalt.com/social/tiktok/...`). הם בקומיט `5aeb8805`, שעוד לא נדחף ולא נפרס.

## הגשר החינמי עד האישור: TikTok Studio מהמחשב

ב-TikTok Studio באתר אפשר לתזמן פוסטים עד 10 ימים קדימה. כל מנה כוללת את הקבצים בסדר הנכון ואת הכיתוב.
**לא בדוק:** האם TikTok Studio באתר מקבל קרוסלת תמונות בחשבון שלך. אם הוא מקבל רק וידאו, אכין במקום זה סרטון קצר משלושת השקפים (ffmpeg קיים במחשב).

**איך מתזמנים:** https://www.tiktok.com/tiktokstudio/upload ← **Select files** ← לבחור את 3 הקבצים לפי הסדר ← להדביק את הכיתוב ← **Schedule** ← לבחור תאריך ו-19:00 ← **Schedule**.
הקבצים נמצאים בתיקייה `C:\Users\USER\al-haasfalt\public\social\tiktok\`.

### מנה 1: 08.11.2026 עד 17.11.2026 (לתזמן עד 08.11.2026)

**1. 08.11.2026, יום ראשון, 19:00: שדרוג קורות חיים בקליק**
קבצים לפי הסדר: `cv-polish-1.jpg`, `cv-polish-2.jpg`, `cv-polish-3.jpg`
```
מחפשים עבודה במכירות? השירות הזה משדרג קורות חיים לאנשי שטח:
👈 https://al-haasfalt.com/services/cv/
אתר בהרצה
#על_האספלט #אתר_בהרצה
```

**2. 09.11.2026, יום שני, 19:00: תביעה קטנה בקליק**
קבצים לפי הסדר: `small-claim-filing-1.jpg`, `small-claim-filing-2.jpg`, `small-claim-filing-3.jpg`
```
רוצה להגיש תביעה קטנה? כתב תביעה מסודר ומוכן להגשה:
👈 https://al-haasfalt.com/services/small-claim-filing/
אתר בהרצה
#על_האספלט #אתר_בהרצה
```

**3. 10.11.2026, יום שלישי, 19:00: טריטוריה חדשה? הלקוחות כבר ברשימה**
קבצים לפי הסדר: `database-1.jpg`, `database-2.jpg`, `database-3.jpg`
```
פותחים טריטוריה או מקבלים סוכן חדש? רשימת עסקים לפי אזור וענף — טלפון, כתובת ו-Waze — מוכנה מהיום הראשון:
👈 https://al-haasfalt.com/database/
אתר בהרצה
#על_האספלט #אתר_בהרצה
```

**4. 11.11.2026, יום רביעי, 19:00: מגן נהג לסוכני שטח**
קבצים לפי הסדר: `driver-shield-1.jpg`, `driver-shield-2.jpg`, `driver-shield-3.jpg`
```
קיבלת דוח תנועה? מכתב ערעור / בקשה להישפט מסודר:
👈 https://al-haasfalt.com/services/driver-shield/
אתר בהרצה
#על_האספלט #אתר_בהרצה
```

**5. 12.11.2026, יום חמישי, 19:00: זימון לשימוע**
קבצים לפי הסדר: `doc-hearing-1.jpg`, `doc-hearing-2.jpg`, `doc-hearing-3.jpg`
```
זימון לשימוע לפני פיטורין, מסודר — Word ו-PDF למייל:
👈 https://al-haasfalt.com/documents/letters/hearing/
אתר בהרצה
#על_האספלט #אתר_בהרצה
```

**6. 15.11.2026, יום ראשון, 19:00: קורות חיים בקליק**
קבצים לפי הסדר: `cv-custom-1.jpg`, `cv-custom-2.jpg`, `cv-custom-3.jpg`
```
מצאתי שירות שבונה קורות חיים מאפס או מתאים אותם למשרה — PDF מעוצב, גרסת ATS ו-Word:
👈 https://al-haasfalt.com/services/cv-custom/
אתר בהרצה
#על_האספלט #אתר_בהרצה
```

**7. 16.11.2026, יום שני, 19:00: כתב הגנה בקליק**
קבצים לפי הסדר: `statement-of-defense-1.jpg`, `statement-of-defense-2.jpg`, `statement-of-defense-3.jpg`
```
קיבלת תביעה קטנה? כתב הגנה מסודר ומוכן להגשה:
👈 https://al-haasfalt.com/services/statement-of-defense/
אתר בהרצה
#על_האספלט #אתר_בהרצה
```

**8. 17.11.2026, יום שלישי, 19:00: בדיקת חוזה עבודה**
קבצים לפי הסדר: `before-you-sign-1.jpg`, `before-you-sign-2.jpg`, `before-you-sign-3.jpg`
```
לפני שחותמים על חוזה עבודה — השוואה בין מה שכתוב בחוזה למה שסוכם איתך:
👈 https://al-haasfalt.com/services/before-you-sign/
אתר בהרצה
#על_האספלט #אתר_בהרצה
```

### מנה 2: 18.11.2026 עד 26.11.2026 (לתזמן עד 18.11.2026)

**9. 18.11.2026, יום רביעי, 19:00: מכתב התראה / דרישת חוב**
קבצים לפי הסדר: `doc-demand-1.jpg`, `doc-demand-2.jpg`, `doc-demand-3.jpg`
```
מכתב התראה או דרישת חוב מסודר — Word ו-PDF למייל:
👈 https://al-haasfalt.com/documents/letters/demand/
אתר בהרצה
#על_האספלט #אתר_בהרצה
```

**10. 19.11.2026, יום חמישי, 19:00: GoReady — מוכנים לדיון**
קבצים לפי הסדר: `goready-1.jpg`, `goready-2.jpg`, `goready-3.jpg`
```
GoReady — מוכנים לדיון. ריכוז ובדיקת ראיות:
👈 https://al-haasfalt.com/goready/
אתר בהרצה
#על_האספלט #אתר_בהרצה
```

**11. 22.11.2026, יום ראשון, 19:00: קורות חיים לבכירים**
קבצים לפי הסדר: `executive-resume-1.jpg`, `executive-resume-2.jpg`, `executive-resume-3.jpg`
```
קורות חיים למנהלי מכירות ובכירים, מנוסחים לפי הישגים:
👈 https://al-haasfalt.com/services/executive-resume/
אתר בהרצה
#על_האספלט #אתר_בהרצה
```

**12. 23.11.2026, יום שני, 19:00: תביעה נגד מעסיק בקליק**
קבצים לפי הסדר: `employer-claim-1.jpg`, `employer-claim-2.jpg`, `employer-claim-3.jpg`
```
המעסיק לא שילם שכר, עמלות או החזרי רכב? בדיקה וכתב דרישה מסודר:
👈 https://al-haasfalt.com/services/employer-claim/
אתר בהרצה
#על_האספלט #אתר_בהרצה
```

**13. 24.11.2026, יום שלישי, 19:00: מכתב פיטורין / התפטרות**
קבצים לפי הסדר: `doc-termination-1.jpg`, `doc-termination-2.jpg`, `doc-termination-3.jpg`
```
מכתב פיטורין או התפטרות מסודר — Word ו-PDF למייל:
👈 https://al-haasfalt.com/documents/letters/termination/
אתר בהרצה
#על_האספלט #אתר_בהרצה
```

**14. 25.11.2026, יום רביעי, 19:00: ביטול עסקה**
קבצים לפי הסדר: `deal-cancellation-1.jpg`, `deal-cancellation-2.jpg`, `deal-cancellation-3.jpg`
```
רוצה לבטל עסקה ולקבל את הכסף? מכתב דרישה מסודר:
👈 https://al-haasfalt.com/services/deal-cancellation/
אתר בהרצה
#על_האספלט #אתר_בהרצה
```

**15. 26.11.2026, יום חמישי, 19:00: הזמן הנכון**
קבצים לפי הסדר: `right-timing-1.jpg`, `right-timing-2.jpg`, `right-timing-3.jpg`
```
עומד/ת בפני החלטה? דוח תזמון אישי:
👈 https://al-haasfalt.com/services/right-timing/
אתר בהרצה
#על_האספלט #אתר_בהרצה
```

### מנה 3: 29.11.2026 עד 08.12.2026 (לתזמן עד 29.11.2026)

**16. 29.11.2026, יום ראשון, 19:00: חוזה שכירות דירה**
קבצים לפי הסדר: `doc-lease-1.jpg`, `doc-lease-2.jpg`, `doc-lease-3.jpg`
```
חוזה שכירות דירה מסודר — Word ו-PDF למייל:
👈 https://al-haasfalt.com/documents/agreements/lease/
אתר בהרצה
#על_האספלט #אתר_בהרצה
```

**17. 30.11.2026, יום שני, 19:00: הרעת תנאים בעבודה**
קבצים לפי הסדר: `worsened-terms-1.jpg`, `worsened-terms-2.jpg`, `worsened-terms-3.jpg`
```
הורידו לך שכר או תנאים? מכתב דרישה מסודר למעסיק:
👈 https://al-haasfalt.com/services/worsened-terms/
אתר בהרצה
#על_האספלט #אתר_בהרצה
```

**18. 01.12.2026, יום שלישי, 19:00: הודעה על תנאי עבודה**
קבצים לפי הסדר: `doc-conditions-1.jpg`, `doc-conditions-2.jpg`, `doc-conditions-3.jpg`
```
הודעה לעובד על תנאי עבודה — Word ו-PDF למייל:
👈 https://al-haasfalt.com/documents/letters/conditions/
אתר בהרצה
#על_האספלט #אתר_בהרצה
```

**19. 02.12.2026, יום רביעי, 19:00: החזר פיקדון**
קבצים לפי הסדר: `deposit-recovery-1.jpg`, `deposit-recovery-2.jpg`, `deposit-recovery-3.jpg`
```
לא מחזירים לך פיקדון? מכתב דרישה מסודר:
👈 https://al-haasfalt.com/services/deposit-recovery/
אתר בהרצה
#על_האספלט #אתר_בהרצה
```

**20. 03.12.2026, יום חמישי, 19:00: הסכם סודיות NDA**
קבצים לפי הסדר: `doc-nda-1.jpg`, `doc-nda-2.jpg`, `doc-nda-3.jpg`
```
הסכם סודיות (NDA) מסודר — Word ו-PDF למייל:
👈 https://al-haasfalt.com/documents/agreements/nda/
אתר בהרצה
#על_האספלט #אתר_בהרצה
```

**21. 06.12.2026, יום ראשון, 19:00: כל הגהה והגהה**
קבצים לפי הסדר: `doc-proofreading-1.jpg`, `doc-proofreading-2.jpg`, `doc-proofreading-3.jpg`
```
הגהה וליטוש לטקסט שלך — לפני ואחרי:
👈 https://al-haasfalt.com/documents/proofreading/
אתר בהרצה
#על_האספלט #אתר_בהרצה
```

**22. 07.12.2026, יום שני, 19:00: זיכרון דברים**
קבצים לפי הסדר: `doc-mou-1.jpg`, `doc-mou-2.jpg`, `doc-mou-3.jpg`
```
זיכרון דברים לרכב, ציוד, דירה או כל עסקה — Word ו-PDF למייל:
👈 https://al-haasfalt.com/documents/agreements/mou/
אתר בהרצה
#על_האספלט #אתר_בהרצה
```

**23. 08.12.2026, יום שלישי, 19:00: כל מאמר ומאמר**
קבצים לפי הסדר: `doc-articles-1.jpg`, `doc-articles-2.jpg`, `doc-articles-3.jpg`
```
מאמר לבלוג שלך, מותאם לגוגל:
👈 https://al-haasfalt.com/documents/articles/
אתר בהרצה
#על_האספלט #אתר_בהרצה
```

אחרי שהאפליקציה מאושרת והסנריו פועל: בתור של Make מסמנים "פורסם" על מה שכבר עלה דרך TikTok Studio, כדי שלא יעלה פעמיים. אני אעשה את זה.
