/**
 * Arabic labels for the module B preview (documents-letters.ts). Labels only:
 * the letter text itself is translated at delivery (doc-translate).
 * Machine-drafted, waiting for Oded's review.
 */
import { activeLetterFields, type LetterKind } from "./documents-letters";
import { AR_UI } from "./documents-agreements-ar";

export const AR_LETTER_TITLES: Record<LetterKind, string> = {
  demand: "رسالة إنذار / مطالبة بالدين",
  hearing: "استدعاء إلى جلسة استماع",
  termination: "رسالة فصل / استقالة من العمل",
  conditions: "إشعار بشروط العمل",
};

/** Per kind: field name -> Arabic label (translate every field's Hebrew label; drop the hints in parentheses only if they make the label very long). */
export const AR_LETTER_FIELD_LABELS: Record<LetterKind, Record<string, string>> = {
  demand: {
    sender: "اسمك / اسم النشاط التجاري (رقم الهوية / رقم الشركة)",
    senderAddress: "عنوانك",
    debtor: "اسم المدين (شخص أو شركة، ورقم الهوية / رقم الشركة إن كان معروفاً)",
    debtorAddress: "عنوان المدين (لإرسال الرسالة)",
    debtAmount: "مبلغ الدين (بالشيكل ₪)",
    debtGrounds: "سبب الدين: على ماذا يقوم الدين",
    debtSince: "منذ متى الدين (موعد الدفع الذي فات)",
    debtDocs: "المستندات التي تثبت الدين (فواتير، اتفاقية، رسائل)",
    paymentDays: "خلال كم يوماً يجب الدفع",
    paymentMethod: "طريقة الدفع (بيانات الحساب / تحويل / شيك)",
    date: "تاريخ الرسالة",
  },
  hearing: {
    employer: "اسم صاحب العمل (ورقم الشركة)",
    employee: "اسم الموظف/ة (رقم الهوية)",
    role: "منصب الموظف/ة",
    hearingDate: "تاريخ جلسة الاستماع",
    hearingTime: "ساعة جلسة الاستماع",
    hearingPlace: "مكان جلسة الاستماع",
    hearingBy: "من يُجري جلسة الاستماع (الاسم والمنصب)",
    reasons: "الأسباب المطروحة للنظر في إنهاء العمل",
    documents: "المستندات التي يحق للموظف/ة الاطلاع عليها قبل جلسة الاستماع",
    representative: "الإشارة إلى حق الموظف/ة في إحضار مرافق / ممثل إلى جلسة الاستماع",
    date: "تاريخ الاستدعاء",
  },
  termination: {
    letterType: "نوع الرسالة",
    name: "اسمك",
    employerName: "اسم صاحب العمل (ورقم الشركة)",
    employeeName: "اسم الموظف/ة (رقم الهوية)",
    employer: "اسم صاحب العمل",
    role: "منصبك",
    start: "تاريخ بدء العمل",
    payKind: "طريقة دفع الأجر",
    date: "تاريخ تسليم الرسالة",
    hearingDate: "تاريخ جلسة الاستماع التي عُقدت",
    noticeMode: "الإشعار المسبق",
    lastDay: "آخر يوم عمل",
    settleSalary: "تسوية الحساب: الأجر حتى آخر يوم عمل",
    settleVacation: "تسوية الحساب: صرف أيام الإجازة",
    settleSeverance: "تسوية الحساب: تعويض فصل / الإفراج عن الأموال في الصناديق",
    thanks: "عبارة شخصية (اختياري)",
    askSlip: "طلب آخر كشف راتب وتفصيل تسوية الحساب",
    askFunds: "طلب رسالة للإفراج عن الأموال في الصناديق (معاش تقاعدي / تعويض)",
    askConfirm: "طلب شهادة بمدة العمل",
    confirmAnnex: "إرفاق ملحق: شهادة مدة التوظيف",
  },
  conditions: {
    employer: "اسم صاحب العمل (ورقم الشركة / رقم الهوية)",
    employee: "اسم الموظف/ة (رقم الهوية)",
    start: "تاريخ بدء العمل",
    term: "مدة التوظيف",
    termEnd: "إذا كانت لمدة محددة: حتى متى",
    role: "المهام الرئيسية للوظيفة",
    manager: "المدير/ة المباشر/ة (الاسم أو المنصب)",
    pay: "مجموع المدفوعات كأجر عمل",
    payDay: "موعد دفع الأجر",
    hours: "يوم / أسبوع العمل المعتاد",
    restDay: "يوم الراحة الأسبوعي",
    social: "المدفوعات للحقوق الاجتماعية والجهات المستلمة لها",
    union: "اتفاقية جماعية (إن وُجدت): اسم منظمة العمال وعنوانها",
    commissionTerms: "آلية العمولات وأهداف المبيعات",
    vehicleClause: "سيارة العمل والنفقات",
    fuelCard: "بطاقة وقود لسيارة العمل",
    date: "تاريخ الإشعار",
  },
};

/** Option value -> Arabic label, for every select field (letterType, payKind, noticeMode, term). Key format: `${fieldName}:${value}`. */
export const AR_LETTER_OPTION_LABELS: Record<string, string> = {
  "letterType:dismissal": "رسالة فصل (من صاحب العمل)",
  "letterType:resignation": "رسالة استقالة (من الموظف/ة)",
  "payKind:salary": "راتب شهري",
  "payKind:wage": "أجر بالساعة / باليوم",
  "noticeMode:work": "يعمل الموظف/ة خلال فترة الإشعار",
  "noticeMode:pay": "دفع بدل عن الإشعار المسبق",
  "term:open": "غير محددة المدة",
  "term:fixed": "لمدة محددة",
};

/** Arabic for "yes", shown for a ticked checkbox. */
export const AR_CHECKBOX_ON = "نعم";

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

/**
 * Arabic preview: the details the customer entered, under Arabic labels. The letter
 * text itself is translated only at delivery, so the preview says so instead of guessing.
 */
export function letterArabicSummaryHtml(kind: LetterKind, values: Record<string, string>): string {
  const labels = AR_LETTER_FIELD_LABELS[kind];
  const rows = activeLetterFields(kind, values).map((f) => {
    const raw = (values[f.name] ?? "").trim();
    let shown: string;
    if (f.type === "checkbox") {
      shown = raw === "1" ? esc(AR_CHECKBOX_ON) : `<span class="ag-ph">[${esc(AR_UI.notFilled)}]</span>`;
    } else if (raw) {
      shown = esc(f.type === "select" ? AR_LETTER_OPTION_LABELS[`${f.name}:${raw}`] ?? raw : raw).replace(/\n/g, "<br>");
    } else {
      shown = `<span class="ag-ph">[${esc(AR_UI.notFilled)}]</span>`;
    }
    return `<li><strong>${esc(labels[f.name] ?? f.label)}:</strong> ${shown}</li>`;
  });
  return `<div class="ag-doc" lang="ar" dir="rtl">
  <h1>${esc(AR_LETTER_TITLES[kind])}</h1>
  <p class="ag-subject">${esc(AR_UI.detailsHeading)}</p>
  <ul style="list-style:none;padding:0;margin:0">${rows.join("")}</ul>
  <p class="ag-foot">${esc(AR_UI.fullTextNote)}</p>
</div>`;
}
