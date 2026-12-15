/**
 * Arabic labels for the module A preview (documents-agreements.ts). Labels only:
 * the document text itself is translated at delivery (doc-translate).
 * Machine-drafted, waiting for Oded's review.
 */
import { activeFields, type AgreementKind } from "./documents-agreements";

export const AR_TITLES: Record<AgreementKind, string> = {
  lease: "عقد إيجار شقة",
  mou: "مذكرة تفاهم معيارية",
  nda: "اتفاقية السرية NDA",
};

/** Per kind: field name -> Arabic label (translate every field's Hebrew label; drop the hints in parentheses only if they make the label very long). */
export const AR_FIELD_LABELS: Record<AgreementKind, Record<string, string>> = {
  lease: {
    landlord: "اسم المؤجِّر/ة (رقم الهوية / رقم الشركة وهاتف)",
    tenant: "اسم المستأجِر/ة (رقم الهوية وهاتف)",
    leaseBalance: "توازن العقد",
    propertyAddress: "عنوان العقار المؤجَّر ووصفه",
    startDate: "تاريخ بدء فترة الإيجار",
    endDate: "تاريخ انتهاء فترة الإيجار",
    monthlyRent: "بدل الإيجار الشهري (بالشيكل ₪)",
    paymentDay: "موعد الدفع في كل شهر",
    billsPayment: "المدفوعات الجارية الملقاة على المستأجِر",
    repairsRule: "توزيع الإصلاحات والمسؤولية عن البنية التحتية",
    bondType: "نوع الضمان",
    bondAmount: "مبلغ الضمان (بالشيكل ₪)",
    securityDeposit: "تفاصيل إضافية عن الضمانات (الكفلاء، موعد الإعادة)",
    optionPeriod: "فترة خيار التمديد (إن وُجدت)",
    optionNoticeDays: "إشعار ممارسة الخيار (عدد الأيام مسبقاً)",
    optionRent: "بدل الإيجار خلال فترة الخيار",
    defectsList: "العيوب المعروفة عند التسليم (ملحق العيوب)",
    handoverDate: "موعد تسليم المأجور",
    meterWater: "قراءة عدّاد المياه",
    meterElectricity: "قراءة عدّاد الكهرباء",
    meterGas: "قراءة عدّاد الغاز",
    handoverKeys: "المفاتيح المُسلَّمة",
    handoverItems: "المعدات والأجهزة المُسلَّمة مع الشقة",
    date: "تاريخ توقيع العقد",
  },
  mou: {
    firstParty: "الطرف الأول (الاسم الكامل أو الشركة، رقم الهوية أو رقم الشركة، والعنوان)",
    secondParty: "الطرف الثاني (الاسم الكامل أو الشركة، رقم الهوية أو رقم الشركة، والعنوان)",
    niche: "نوع الصفقة",
    mouBinding: "مدى إلزامية مذكرة التفاهم",
    plate: "رقم الترخيص",
    carModel: "الشركة المصنِّعة والطراز وسنة الصنع",
    mileage: "عداد الكيلومترات يوم التوقيع",
    goodsDescription: "وصف المعدات / البضاعة",
    goodsQuantity: "الكمية",
    goodsSerials: "الأرقام التسلسلية أو رمز المنتج (إن وُجد)",
    deliveryPlace: "مكان التسليم",
    deliveryDate: "موعد التسليم",
    propertyAddress: "عنوان الشقة (الشارع، رقم المبنى، الشقة، الطابق، المدينة)",
    parcel: "الغوش / القطعة / القطعة الفرعية (إن كانت معروفة)",
    rooms: "عدد الغرف ووصف موجز",
    subjectMatter: "موضوع الصفقة والعقار أو الخدمة",
    transactionAmount: "إجمالي المقابل المتفق عليه وشروط الدفع",
    depositAmount: "دفعة مقدمة / عربون الجدية (بالشيكل ₪)",
    depositPayer: "من يدفع الدفعة المقدمة؟",
    conditionsPrecedent: "الفحوصات المسبقة والشروط المعلّقة (إن وُجدت)",
    contractDeadline: "آخر موعد للتوقيع على الاتفاق التفصيلي",
    breachPenalty: "تعويض متفق عليه عن الانسحاب غير المبرر (بالشيكل ₪)",
    date: "تاريخ التوقيع",
  },
  nda: {
    disclosingParty: "اسم الطرف المفصِح (الشركة أو صاحب العمل ورقم الشركة)",
    receivingParty: "اسم الطرف المستلم (الموظف أو الوكيل أو الشريك ورقم الهوية)",
    purpose: "غرض التعاقد",
    confidentialData: "تحديد المعلومات السرية (ما الذي يُحمى بالضبط)",
    periodYears: "مدة الالتزام بالسرية (بالسنوات)",
    nonSolicitMonths: "مدة عدم استقطاب العملاء والموظفين (بالأشهر)",
    compensationAmount: "تعويض متفق عليه عن الإخلال (بالشيكل ₪)",
    date: "تاريخ التوقيع",
  },
};

/** Option value -> Arabic label, for every select field (bondType, repairsRule, niche). Key format: `${fieldName}:${value}`. */
export const AR_OPTION_LABELS: Record<string, string> = {
  "repairsRule:fair": "وفقاً لقانون الإيجار العادل: العيب البنيوي والبلى المعقول على المؤجِّر، والاستخدام الإهمالي على المستأجِر",
  "repairsRule:custom": "وفقاً لتوزيع مخصص",
  "bondType:check": "شيك ضمان",
  "bondType:bank": "كفالة بنكية",
  "bondType:cash": "وديعة نقدية",
  "bondType:note": "سند دين",
  "leaseBalance:landlord": "مُكيَّف لصالح المؤجِّر",
  "leaseBalance:balanced": "متوازن",
  "leaseBalance:tenant": "مُكيَّف لصالح المستأجِر",
  "mouBinding:binding": "مُلزِمة",
  "mouBinding:stc": "رهن بعقد (Subject to Contract)",
  "niche:car": "مركبة",
  "niche:goods": "معدات ميدانية / بضاعة",
  "niche:apartment": "عقارات / شقة",
  "niche:general": "صفقة تجارية عامة",
  "depositPayer:first": "الطرف الأول يدفع للطرف الثاني",
  "depositPayer:second": "الطرف الثاني يدفع للطرف الأول",
};

export const AR_UI = {
  detailsHeading: "تفاصيل المستند التي أدخلتموها",
  notFilled: "لم تُملأ بعد",
  fullTextNote: "سيُترجم النص الكامل للبنود إلى العربية في المستند الذي يُرسل إليكم بعد الدفع والمراجعة.",
  draftWatermark: "معاينة · مسودة",
};

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

/**
 * Arabic preview: the details the customer entered, under Arabic labels. The clauses
 * themselves are translated only at delivery, so the preview says so instead of guessing.
 */
export function agreementArabicSummaryHtml(kind: AgreementKind, values: Record<string, string>): string {
  const labels = AR_FIELD_LABELS[kind];
  const rows = activeFields(kind, values).map((f) => {
    const raw = (values[f.name] ?? "").trim();
    const shown = raw
      ? esc(f.type === "select" ? AR_OPTION_LABELS[`${f.name}:${raw}`] ?? raw : raw).replace(/\n/g, "<br>")
      : `<span class="ag-ph">[${esc(AR_UI.notFilled)}]</span>`;
    return `<li><strong>${esc(labels[f.name] ?? f.label)}:</strong> ${shown}</li>`;
  });
  return `<div class="ag-doc" lang="ar" dir="rtl">
  <h1>${esc(AR_TITLES[kind])}</h1>
  <p class="ag-subject">${esc(AR_UI.detailsHeading)}</p>
  <ul style="list-style:none;padding:0;margin:0">${rows.join("")}</ul>
  <p class="ag-foot">${esc(AR_UI.fullTextNote)}</p>
</div>`;
}
