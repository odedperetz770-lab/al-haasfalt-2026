/**
 * Advanced Legal Analytical Layers (Transparent Value-Add)
 *
 * Implements:
 * 1. Success Probability Score (Data-driven score based on evidentiary strength & statutory clarity)
 * 2. Statute of Limitations & Deadlines Tracker (Automatic statutory timeline calculator)
 * 3. Payslip Auditor (Israeli Wage Protection Law compliance & illegal deduction detector)
 * 4. Court Form Export Mapping (Standardized mapping for Net HaMishpat court submission)
 */

export interface EvidentiaryItem {
  type: "written_contract" | "invoices_receipts" | "written_messages" | "audio_recording" | "oral_claim" | "official_ticket";
  is_verified?: boolean;
  weight?: number;
}

export interface SuccessProbabilityResult {
  score_percentage: number;
  confidence_grade: "very_high" | "high" | "medium" | "low";
  strengths: string[];
  weaknesses: string[];
  risk_mitigation_advice: string;
}

/**
 * 1. Success Probability Score Engine
 * Computes deterministic evidentiary weighting grounded in Israeli civil procedure.
 */
export function calculateSuccessProbability(
  evidence: EvidentiaryItem[],
  hasStatutoryGrounding: boolean = true,
  isOpponentCorporate: boolean = false
): SuccessProbabilityResult {
  let score = 40; // baseline for prima facie dispute
  const strengths: string[] = [];
  const weaknesses: string[] = [];

  const typeCounts = new Set(evidence.map((e) => e.type));

  if (typeCounts.has("written_contract")) {
    score += 25;
    strengths.push("קיים הסכם התקשרות חתום בכתב (ראיה בכתב בעלת משקל ראייתי עליון).");
  } else {
    weaknesses.push("היעדר חוזה חתום בכתב (הסתמכות על סיכומים בעל פה עשויה להקשות על נטל הראיה).");
  }

  if (typeCounts.has("invoices_receipts")) {
    score += 15;
    strengths.push("קיימות אסמכתאות חשבונאיות, קבלות או דיווחי ביצוע מדידים.");
  }

  if (typeCounts.has("written_messages")) {
    score += 10;
    strengths.push("קיימות התכתבויות בזמן אמת (וואטסאפ / דוא\"ל) המעידות על הודאה או מצג.");
  }

  if (typeCounts.has("audio_recording")) {
    score += 10;
    strengths.push("קיימת הקלטת שיחה קבילה (בהתאם לחוק האזנת סתר, תשל\"ט-1979).");
  }

  if (hasStatutoryGrounding) {
    score += 10;
    strengths.push("הטענה מעוגנת בהוראת חוק קוגנטית או בתקנות שיפוט מחייבות.");
  }

  if (isOpponentCorporate) {
    score += 5;
    strengths.push("הנתבע הינו תאגיד החב בחובת תום לב מוגברת ובאחריות צרכנית/מסחרית רחבה.");
  }

  score = Math.min(95, Math.max(15, score));

  let grade: "very_high" | "high" | "medium" | "low" = "medium";
  if (score >= 80) grade = "very_high";
  else if (score >= 65) grade = "high";
  else if (score >= 45) grade = "medium";
  else grade = "low";

  return {
    score_percentage: score,
    confidence_grade: grade,
    strengths,
    weaknesses: weaknesses.length > 0 ? weaknesses : ["לא אותרו חולשות מהותיות במערך הראיות המוצג."],
    risk_mitigation_advice:
      grade === "very_high" || grade === "high"
        ? "הפנייה נשענת על תשתית ראייתית איתנה. מומלץ לצרף את כלל הנספחים ממוספרים ומסודרים כרונולוגית."
        : "מומלץ לחזק את התשתית בראיות משלימות (כגון התכתבויות, תיעוד פניות בכתב או אסמכתאות תשלום) בטרם נקיטת הליך.",
  };
}

export interface DeadlineWarning {
  statutory_rule_he: string;
  incident_date?: string;
  statutory_limit_days: number;
  expiration_date_estimate: string;
  days_remaining_estimate: number;
  is_expired_warning: boolean;
  action_required_he: string;
}

/**
 * 2. Statute of Limitations & Deadlines Tracker
 */
export function trackStatutoryDeadlines(
  actionType: "civil_claim" | "small_claims_defense" | "traffic_ticket_appeal" | "consumer_cancellation" | "wage_delay_damages",
  incidentDateStr?: string
): DeadlineWarning {
  const now = new Date();
  let incidentDate = incidentDateStr ? new Date(incidentDateStr) : new Date();
  if (isNaN(incidentDate.getTime())) {
    incidentDate = new Date();
  }

  let limitDays = 7 * 365; // default 7 years
  let ruleName = "התיישנות אזרחית כללית (חוק ההתיישנות, תשי\"ח-1958)";
  let actionRequired = "הגשת תביעה לבית המשפט המוסמך בטרם חלוף 7 שנים מיום היווצרות עילת התובענה.";

  switch (actionType) {
    case "civil_claim":
      limitDays = 7 * 365;
      ruleName = "התיישנות תביעה אזרחית (7 שנים לפי סעיף 5(1) לחוק ההתיישנות)";
      actionRequired = "הגשת כתב תביעה בטרם תחלוף תקופת ההתיישנות הכללית.";
      break;

    case "small_claims_defense":
      limitDays = 30;
      ruleName = "מועד הגשת כתב הגנה בתביעות קטנות (30 יום מיום קבלת כתב התביעה והזימון לדיון)";
      actionRequired = "הגשת כתב הגנה למזכירות בית המשפט או בנט המשפט תוך 30 יום למניעת פסק דין בהיעדר הגנה.";
      break;

    case "traffic_ticket_appeal":
      limitDays = 90;
      ruleName = "מועד תשלום או בקשה להישפט בדו\"ח ברירת משפט (90 יום מיום המסירה)";
      actionRequired = "הגשת בקשה להישפט או בקשת ביטול למפנ\"א/רשות מקומית תוך 90 ימים.";
      break;

    case "consumer_cancellation":
      limitDays = 14;
      ruleName = "מועד ביטול עסקה (14 יום לפי חוק הגנת הצרכן; 4 חודשים לאזרח ותיק/עולה/בעל מוגבלות)";
      actionRequired = "משלוח הודעת ביטול בכתב לעוסק בתוך 14 ימים ממועד קבלת המוצר/אישור העסקה.";
      break;

    case "wage_delay_damages":
      limitDays = 365; // 1 year for delay compensation claim
      ruleName = "פיצויי הלנת שכר (התיישנות מקוצרת של שנה לפי סעיף 17A לחוק הגנת השכר)";
      actionRequired = "הגשת תביעה לפיצויי הלנה בבית הדין לעבודה בתוך שנה מיום שהשכר נחשב מולן.";
      break;
  }

  const expirationDate = new Date(incidentDate.getTime() + limitDays * 24 * 60 * 60 * 1000);
  const diffMs = expirationDate.getTime() - now.getTime();
  const daysRemaining = Math.ceil(diffMs / (24 * 60 * 60 * 1000));
  const isExpired = daysRemaining < 0;

  return {
    statutory_rule_he: ruleName,
    incident_date: incidentDate.toISOString().slice(0, 10),
    statutory_limit_days: limitDays,
    expiration_date_estimate: expirationDate.toISOString().slice(0, 10),
    days_remaining_estimate: daysRemaining,
    is_expired_warning: isExpired,
    action_required_he: isExpired
      ? `אזהרה: המועד הסטטוטורי המוערך חלף לפני ${Math.abs(daysRemaining)} ימים. יש לבחון טענת התיישנות או בקשת הארכת מועד מטעמים מיוחדים.`
      : `${actionRequired} נותרו כ-${daysRemaining} ימים לפעולה.`,
  };
}

export interface PayslipAuditRow {
  field_name: string;
  actual_value_ils: number;
  statutory_minimum_ils: number;
  discrepancy_ils: number;
  violation_type: "none" | "underpayment" | "illegal_deduction" | "missing_mandatory_pension";
  statutory_clause: string;
}

export interface PayslipAuditReport {
  is_compliant: boolean;
  total_unlawful_gap_ils: number;
  findings: PayslipAuditRow[];
  executive_summary_he: string;
}

/**
 * 3. Payslip Auditor (Wage Protection & Minimum Rights Engine)
 */
export function auditPayslipData(input: {
  base_gross_salary_ils: number;
  overtime_hours_125?: number;
  overtime_hours_150?: number;
  actual_overtime_paid_ils?: number;
  actual_pension_employer_ils?: number;
  actual_severance_employer_ils?: number;
  travel_allowance_paid_ils?: number;
  unauthorized_deductions_ils?: number;
}): PayslipAuditReport {
  const findings: PayslipAuditRow[] = [];
  let totalGap = 0;

  const base = Math.max(0, input.base_gross_salary_ils || 0);
  const hourlyRate = base / 182; // 182 hours statutory monthly norm

  // 1. Mandatory Pension Employer (6.5% statutory minimum)
  const minPensionEmployer = base * 0.065;
  const actualPension = Number(input.actual_pension_employer_ils) || 0;
  if (actualPension < minPensionEmployer) {
    const gap = minPensionEmployer - actualPension;
    totalGap += gap;
    findings.push({
      field_name: "הפרשות מעסיק לפנסיה (תגמולים)",
      actual_value_ils: actualPension,
      statutory_minimum_ils: minPensionEmployer,
      discrepancy_ils: gap,
      violation_type: "missing_mandatory_pension",
      statutory_clause: "צו הרחבה לפנסיית חובה (חובת הפרשת 6.5% מתמורת היסוד)",
    });
  }

  // 2. Mandatory Severance Employer (6.0% under Section 14 or 8.33% full)
  const minSeverance = base * 0.06;
  const actualSeverance = Number(input.actual_severance_employer_ils) || 0;
  if (actualSeverance < minSeverance) {
    const gap = minSeverance - actualSeverance;
    totalGap += gap;
    findings.push({
      field_name: "הפרשות מעסיק לפיצויי פיטורים (סעיף 14)",
      actual_value_ils: actualSeverance,
      statutory_minimum_ils: minSeverance,
      discrepancy_ils: gap,
      violation_type: "underpayment",
      statutory_clause: "חוק פיצויי פיטורים, תשכ\"ג-1963 וצו הרחבה פנסיוני",
    });
  }

  // 3. Overtime Pay Audit (125% for first 2 hrs, 150% onwards)
  const ot125Hours = input.overtime_hours_125 || 0;
  const ot150Hours = input.overtime_hours_150 || 0;
  const requiredOtPay = (ot125Hours * hourlyRate * 1.25) + (ot150Hours * hourlyRate * 1.5);
  const actualOtPay = input.actual_overtime_paid_ils || 0;

  if (requiredOtPay > actualOtPay) {
    const gap = requiredOtPay - actualOtPay;
    totalGap += gap;
    findings.push({
      field_name: "גמול שעות נוספות (125% / 150%)",
      actual_value_ils: actualOtPay,
      statutory_minimum_ils: requiredOtPay,
      discrepancy_ils: gap,
      violation_type: "underpayment",
      statutory_clause: "סעיף 16 לחוק שעות עבודה ומנוחה, תשי\"א-1951",
    });
  }

  // 4. Unauthorized Deductions
  const unauthorized = input.unauthorized_deductions_ils || 0;
  if (unauthorized > 0) {
    totalGap += unauthorized;
    findings.push({
      field_name: "ניכויים חד-צדדיים משכר העובד",
      actual_value_ils: unauthorized,
      statutory_minimum_ils: 0,
      discrepancy_ils: unauthorized,
      violation_type: "illegal_deduction",
      statutory_clause: "סעיף 25 לחוק הגנת השכר, תשי\"ח-1958 (רשימה סגורה של ניכויים מותרים)",
    });
  }

  const isCompliant = findings.length === 0;

  return {
    is_compliant: isCompliant,
    total_unlawful_gap_ils: Math.round(totalGap),
    findings,
    executive_summary_he: isCompliant
      ? "התלוש נמצא תואם את רכיבי הבסיס הסטטוטוריים הנבדקים."
      : `אותרו ${findings.length} פערים ואי-התאמות סטטוטוריות בסך מצטבר מוערך של ${Math.round(totalGap).toLocaleString("he-IL")} ₪ בחודש הנבדק.`,
  };
}

export interface NetHaMishpatFormSchema {
  court_instance: "MAGISTRATE" | "SMALL_CLAIMS" | "DISTRICT" | "LABOR";
  claim_subject_code: string;
  claim_amount_exact: number;
  filing_plaintiff: {
    party_type: "INDIVIDUAL" | "CORPORATION";
    full_name: string;
    id_or_corp_num: string;
    city: string;
    street_address: string;
    phone_primary: string;
    email_address?: string;
  };
  filing_defendant: {
    party_type: "INDIVIDUAL" | "CORPORATION";
    full_name: string;
    id_or_corp_num?: string;
    city: string;
    street_address: string;
    phone_primary?: string;
  };
  procedural_declarations: {
    has_prior_claims_this_year_count: number;
    requires_exempt_from_court_fee: boolean;
    digital_service_consent: boolean;
  };
}

/**
 * 4. Net HaMishpat Court Form Export Mapping
 */
export function mapToNetHaMishpatSchema(
  claimData: {
    court_city: string;
    claim_amount_ils: number;
    plaintiff_name: string;
    plaintiff_id: string;
    plaintiff_address: string;
    plaintiff_phone: string;
    plaintiff_email?: string;
    defendant_name: string;
    defendant_id?: string;
    defendant_address: string;
    defendant_phone?: string;
  }
): NetHaMishpatFormSchema {
  return {
    court_instance: "SMALL_CLAIMS",
    claim_subject_code: "1010-MONETARY_SMALL_CLAIM",
    claim_amount_exact: Number(claimData.claim_amount_ils) || 0,
    filing_plaintiff: {
      party_type: "INDIVIDUAL",
      full_name: claimData.plaintiff_name,
      id_or_corp_num: claimData.plaintiff_id || "",
      city: claimData.court_city || "תל אביב - יפו",
      street_address: claimData.plaintiff_address,
      phone_primary: claimData.plaintiff_phone,
      email_address: claimData.plaintiff_email,
    },
    filing_defendant: {
      party_type: (claimData.defendant_name.includes("בע\"מ") || claimData.defendant_name.includes("חברה")) ? "CORPORATION" : "INDIVIDUAL",
      full_name: claimData.defendant_name,
      id_or_corp_num: claimData.defendant_id,
      city: claimData.court_city || "תל אביב - יפו",
      street_address: claimData.defendant_address,
      phone_primary: claimData.defendant_phone,
    },
    procedural_declarations: {
      has_prior_claims_this_year_count: 0,
      requires_exempt_from_court_fee: false,
      digital_service_consent: true,
    },
  };
}
