import type { DriverShieldTicketAnalysis } from "./driver-shield-ocr";
import { matchTrafficPoints } from "./knowledge-match";
import { REQUEST_TYPE_SUBJECT, SECTION_CHANGE_COPY } from "./driver-shield-track";
import { DRIVER_TRANSFER_COPY } from "../content/disclaimers";

/** Draft appeal only — not legal advice and not a citation of a specific bylaw row. */
export function draftDriverAppealLetter(args: {
  name: string;
  analysis: DriverShieldTicketAnalysis;
  ticketTypeHint?: string;
  authorityHint?: string;
  incidentContext?: string;
  licenseYears?: string;
  commercialDeliveryProof?: boolean;
  pointsNote?: string;
  /** "cancel" | "be_tried" | "" - picks the subject line; absent on rows from before the track split. */
  requestType?: string;
  /** Only for requestType "driver_transfer": the driver who actually drove (validated on submit). */
  actualDriverName?: string;
  actualDriverId?: string;
  actualDriverAddress?: string;
  /** Police only: "fine_notice" | "summons". */
  policeNoticeKind?: string;
  /** Municipal only: the driver says parking was paid (app / meter) or a valid permit exists. */
  paidViaApp?: boolean;
  validPermit?: boolean;
  vehiclePlate?: string;
}): string {
  const authority = args.authorityHint || args.analysis.issuing_authority || "הרשות המנפיקה";
  const offense = args.analysis.offense_type || args.ticketTypeHint || "העבירה הנקובה בדוח";
  const flaws = args.analysis.procedural_flaws.filter(Boolean);
  const context = args.incidentContext?.trim();
  const points = args.analysis.points_assigned;
  const amount = args.analysis.penalty_amount;
  const pointsNote = args.pointsNote ?? matchTrafficPoints(points).note;
  const isMuni = args.analysis.ticket_type === "municipal";
  const isSectionChange = args.requestType === "section_change";
  const isTransfer = args.requestType === "driver_transfer" && !!args.actualDriverName && !!args.actualDriverId && !!args.actualDriverAddress;
  const subject = isTransfer ? DRIVER_TRANSFER_COPY.subject : isSectionChange ? SECTION_CHANGE_COPY.subject : (REQUEST_TYPE_SUBJECT[args.requestType ?? ""] ?? REQUEST_TYPE_SUBJECT[""]);

  return [
    `לכבוד ${authority}`,
    "",
    `הנדון: ${subject} — דוח מספר ${args.analysis.ticket_number || "(לא זוהה)"}${args.vehiclePlate ? `, רכב מספר ${args.vehiclePlate}` : ""}`,
    "",
    `שלום רב,`,
    "",
    `שמי ${args.name}. מצורף דוח תנועה שנקלט במערכת "מגן נהג" של על האספלט.`,
    `סוג שזוהה: ${isMuni ? "דוח עירוני / רשות מקומית" : "דוח משטרת ישראל"}.`,
    isMuni
      ? "מסלול עירוני: השגה לרשות המנפיקה. אם זה דוח חניה עירוני — בית הדין לתעבורה אינו מוסמך; אחרי דחייה מבקשים להישפט מול הרשות, לא מפנ״א."
      : "מסלול משטרה: השגה למפנ״א (gov.il). ערר לבית דין לתעבורה רק אם מצוין על הדוח — זה אינו נט-המשפט.",
    // Municipal tickets carry no licence points, so the points lines are police-only.
    isMuni
      ? `מהות: ${offense}. סכום נקוב: ${amount || "לא זוהה"} ₪.`
      : `מהות: ${offense}. סכום נקוב: ${amount || "לא זוהה"} ₪. נקודות: ${points}.`,
    isMuni ? null : `בדיקת רף ניקוד (תקנה 544, על דוח זה בלבד): ${pointsNote}`,
    !isMuni && args.policeNoticeKind === "summons" ? "סוג המסמך לפי הנהג: הזמנה לדין (מועד דיון בבית המשפט לתעבורה)." : null,
    !isMuni && args.policeNoticeKind === "fine_notice" ? "סוג המסמך לפי הנהג: ברירת קנס." : null,
    isMuni && args.paidViaApp ? "הנהג ציין ששילם על החניה באפליקציה או במדחן. יש לצרף לבקשה את אסמכתת התשלום." : null,
    isMuni && args.validPermit ? "הנהג ציין שהיה בידו היתר / תו חניה בתוקף. יש לצרף לבקשה את העתק ההיתר." : null,
    isSectionChange ? "הבקשה: להעביר את הסעיף שבו נרשמה העבירה לסעיף קל יותר, אם הנסיבות והראיות מצדיקות זאת." : null,
    isTransfer
      ? DRIVER_TRANSFER_COPY.letterLine.replace("{name}", () => args.actualDriverName!).replace("{id}", () => args.actualDriverId!).replace("{address}", () => args.actualDriverAddress!)
      : null,
    context ? `הקשר שטח שצוין על ידי הנהג: ${context}` : null,
    isMuni && args.commercialDeliveryProof
      ? "הנהג ציין פריקה/טעינה מסחרית. אין במערכת טקסט של חוק העזר של אותה רשות — הטענה דורשת בדיקה מול חוק העזר «העמדת רכב וחנייתו» של הרשות המנפיקה, בלי ציטוט סעיף מומצא. חוק תשס״ח-2008 (PDF כנסת) עוסק בסמכויות פקחים סביבתיים, לא בחניה."
      : null,
    !isMuni && args.licenseYears ? `ותק רישיון שצוין: ${args.licenseYears}` : null,
    "",
    flaws.length
      ? `פרטים שחסרים או לא קריאים בדוח עצמו (זוהו אוטומטית; ודאו מול הדוח):\n${flaws.map((f, i) => `${i + 1}. ${f}`).join("\n")}`
      : "לא זוהו פרטים חסרים בדוח. כדאי לעבור עליו בעצמכם, שורה אחר שורה.",
    "",
    "מסמך זה הוא טיוטה שנוצרה אוטומטית (מערכת ובינה מלאכותית) לשימושכם. הוא אינו ייעוץ משפטי ואינו מחליף עורך דין. את ההגשה לרשות אתם עושים בעצמכם.",
    "",
    "בכבוד רב,",
    args.name,
    // Lines that do not apply to this ticket's track are null and dropped (the "" lines are intentional gaps).
  ].filter((line): line is string => line !== null).join("\n");
}
