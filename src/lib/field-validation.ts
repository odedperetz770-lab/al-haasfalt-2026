/**
 * Format checks for the fields people type on service forms: Israeli ID /
 * company number (check digit), Israeli phone, email (with common-typo hints).
 * Shared by the browser guard (FieldValidation.astro) and the Worker.
 * Each check returns null when the value is fine, or a Hebrew message.
 */

const digitsOnly = (s: string) => (s || "").replace(/\D/g, "");

/**
 * Language hook: a page that translates its UI (the CV page) sets <html data-ui-lang="en|ar"> in the browser.
 * Everywhere else (other pages, the Worker, tests) there is no document, so the message stays Hebrew.
 */
const L = (he: string, en: string, ar: string): string => {
  const lang = typeof document !== "undefined" ? document.documentElement?.dataset?.uiLang : undefined;
  return lang === "en" ? en : lang === "ar" ? ar : he;
};

/** ת.ז / ח.פ: up to 9 digits, left-padded, Luhn-style check digit. */
export function isValidIsraeliId(value: string): boolean {
  const raw = (value || "").trim().replace(/[\s-]/g, "");
  if (!/^\d{5,9}$/.test(raw)) return false;
  const id = raw.padStart(9, "0");
  if (/^0+$/.test(id)) return false;
  let sum = 0;
  for (let i = 0; i < 9; i++) {
    let d = Number(id[i]) * ((i % 2) + 1);
    if (d > 9) d -= 9;
    sum += d;
  }
  return sum % 10 === 0;
}

export function idError(value: string): string | null {
  const raw = (value || "").trim();
  if (!raw) return null;
  if (/[^\d\s-]/.test(raw)) return L("מספר זהות מכיל ספרות בלבד.", "An ID number contains digits only.", "رقم الهوية يحتوي على أرقام فقط.");
  const digits = digitsOnly(raw);
  if (digits.length < 5 || digits.length > 9) return L("מספר זהות הוא עד 9 ספרות.", "An ID number has up to 9 digits.", "رقم الهوية يتكون من 9 أرقام كحد أقصى.");
  return isValidIsraeliId(raw) ? null : L("מספר הזהות לא תקין — בדקו שהקלדתם את כל 9 הספרות נכון (כולל ספרת הביקורת).", "The ID number is not valid — check that you typed all 9 digits correctly (including the check digit).", "رقم الهوية غير صحيح — تحقق من إدخال الأرقام التسعة بشكل صحيح (بما فيها رقم التحقق).");
}

/** Normalises +972 / 972 to a leading 0. Returns digits only. */
export function normalizeIsraeliPhone(value: string): string {
  let d = digitsOnly(value);
  if (d.startsWith("972")) d = "0" + d.slice(3);
  return d;
}

export function phoneError(value: string): string | null {
  const raw = (value || "").trim();
  if (!raw) return null;
  if (/[^\d\s()+\-.]/.test(raw)) return L("מספר טלפון מכיל ספרות בלבד.", "A phone number contains digits only.", "رقم الهاتف يحتوي على أرقام فقط.");
  const international = raw.startsWith("+") && !raw.replace(/\s/g, "").startsWith("+972");
  if (international) {
    const n = digitsOnly(raw).length;
    return n >= 8 && n <= 15 ? null : L("מספר טלפון בינלאומי לא תקין.", "The international phone number is not valid.", "رقم الهاتف الدولي غير صحيح.");
  }
  const d = normalizeIsraeliPhone(raw);
  const mobile = /^05\d{8}$/.test(d);
  const voip = /^07\d{8}$/.test(d);
  const landline = /^0[2-489]\d{7}$/.test(d);
  const tollFree = /^1[78]00\d{6}$/.test(d);
  if (!(mobile || voip || landline || tollFree)) {
    return L("מספר הטלפון לא תקין — נייד הוא 10 ספרות שמתחילות ב-05 (למשל 050-1234567).", "The phone number is not valid — a mobile number has 10 digits starting with 05 (for example 050-1234567).", "رقم الهاتف غير صحيح — رقم الهاتف المحمول يتكون من 10 أرقام تبدأ بـ 05 (مثل 050-1234567).");
  }
  const subscriber = d.slice(-7);
  if (/^(\d)\1{6}$/.test(subscriber)) return L("מספר הטלפון לא נראה אמיתי — בדקו שוב.", "The phone number does not look real — check again.", "رقم الهاتف لا يبدو حقيقيًا — تحقق مرة أخرى.");
  return null;
}

const DOMAIN_TYPOS: Record<string, string> = {
  "gmial.com": "gmail.com",
  "gmai.com": "gmail.com",
  "gamil.com": "gmail.com",
  "gmail.co": "gmail.com",
  "gmail.con": "gmail.com",
  "gmail.cm": "gmail.com",
  "gmail.co.il": "gmail.com",
  "gmaill.com": "gmail.com",
  "hotmial.com": "hotmail.com",
  "hotmail.con": "hotmail.com",
  "hotmai.com": "hotmail.com",
  "yahoo.con": "yahoo.com",
  "yaho.com": "yahoo.com",
  "outlook.con": "outlook.com",
  "walla.co": "walla.co.il",
  "wala.co.il": "walla.co.il",
};

export function emailError(value: string): string | null {
  const raw = (value || "").trim();
  if (!raw) return null;
  if (/\s/.test(raw)) return L("כתובת מייל לא יכולה להכיל רווחים.", "An email address cannot contain spaces.", "لا يمكن أن يحتوي عنوان البريد الإلكتروني على مسافات.");
  if (/[֐-׿]/.test(raw)) return L("כתובת המייל כתובה בעברית — החליפו שפת מקלדת לאנגלית.", "The email address is typed in Hebrew — switch the keyboard language to English.", "عنوان البريد الإلكتروني مكتوب بالعبرية — بدّل لغة لوحة المفاتيح إلى الإنجليزية.");
  const m = /^([A-Za-z0-9._%+'-]+)@([A-Za-z0-9-]+(\.[A-Za-z0-9-]+)*\.[A-Za-z]{2,})$/.exec(raw);
  if (!m || m[1].startsWith(".") || m[1].endsWith(".") || raw.includes("..")) {
    return L("כתובת המייל לא תקינה — למשל name@gmail.com.", "The email address is not valid — for example name@gmail.com.", "عنوان البريد الإلكتروني غير صحيح — مثل name@gmail.com.");
  }
  const fix = DOMAIN_TYPOS[m[2].toLowerCase()];
  if (fix) return L(`האם התכוונתם ל-${m[1]}@${fix}?`, `Did you mean ${m[1]}@${fix}?`, `هل تقصد ${m[1]}@${fix}؟`);
  return null;
}

export type FieldKind = "id" | "phone" | "email";

export function fieldError(kind: FieldKind, value: string): string | null {
  if (kind === "id") return idError(value);
  if (kind === "phone") return phoneError(value);
  return emailError(value);
}
