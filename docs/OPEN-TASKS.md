# משימות פתוחות

עודכן: 3.10.2026 (לילה)

## לשבוע הבא (לבקשת עודד)

1. **PayPal: חיבור Live ו-Webhook.** הוחלט (3.10): נשארים עם חשבון ה-PayPal הקיים, ושמו שונה ל"אספלט שטח ואוטומציה". עכשיו מעדכנים ב-Cloudflare את הסודות `PAYPAL_CLIENT_ID`, `PAYPAL_SECRET` ו-`PAYPAL_WEBHOOK_ID`. הקוד מזהה לבד אם המפתחות הם Live או Sandbox. הקוד מוכן (`/api/paypal/webhook`). נשאר רק להגדיר אותו.
   - **ב-PayPal (מצב Live):** Apps & Credentials ← האפליקציה של האתר ← Add Webhook.
     - כתובת: `https://al-haasfalt.com/api/paypal/webhook`
     - אירועים: Payment capture completed ו-Checkout order approved.
   - **בדיקת Client ID:** להשוות את 4 התווים האחרונים למה שמוגדר ב-Cloudflare.
   - **ב-Cloudflare:** להוסיף Secret בשם `PAYPAL_WEBHOOK_ID`. לא מדביקים בצ'אט.
   - **לסיום:** בדף `/admin/launch-check` השורה "Webhook של PayPal" צריכה להיות ירוקה.
2. **מייל לרואה החשבון.** הטיוטה נמצאת ב-Gmail (2.10.2026): פתיחת עוסק זעיר בשם "אספלט שירותים ואוטומציה", עם 7 שאלות. עודד שולח. אחרי התשובה: לעדכן באתר את נוסח "חשבונית מס" ו"כולל מע"מ" אם צריך, ולהגדיר את Morning.
3. **Morning (חשבוניות).** לבדוק שהחיבור ל-API עובד, ושעל הזמנה ששולמה מופקת חשבונית מס/קבלה (`issueTaxInvoiceReceipt`).

## ממתין להחלטה או לפעולה של עודד

- **הזמנת בדיקה של קורות חיים בהתאמה אישית:** להוריד זמנית את המחיר ל-5 ₪ ב-`/admin/prices`.

## בוצע

- **ניקוי CRM** — בוצע ע״י עודד (3.10.2026).
