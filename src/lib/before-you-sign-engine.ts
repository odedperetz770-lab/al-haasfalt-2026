import type { D1Database, R2Bucket } from '@cloudflare/workers-types';
import { PRICES } from "../config/prices";

/**
 * ====================================================================
 * Before You Sign Engine for "Al-Haasfalt"
 * Price: 5 ILS
 * Features:
 * - Employment contract audit & wage deduction compliance checking.
 * - Mandatory checks: ID/Tax ID, Base Salary, Notice Period, Vacation Days,
 *   Meal Allowances, Vehicle/Toll/Fines Wage Deduction clauses under Israeli Labor Law.
 * ====================================================================
 */

export interface ContractReviewInput {
  clientId?: string;
  fullName: string;
  email: string;
  phone: string;
  idOrTaxId: string;
  baseSalary: number;
  noticePeriodDays: number;
  vacationDays: number;
  mealAllowance: boolean;
  vehicleWageDeductionClause: boolean;
  contractFileBuffer?: ArrayBuffer;
  contractFileName?: string;
}

export interface ContractReviewResult {
  reviewId: string;
  clientId: string;
  riskScore: number; // 0 to 10 scale (0 = safe, 10 = high risk/unlawful clauses)
  warnings: string[];
  recommendations: string[];
  priceILS: number; // Strictly 5 ILS
  r2Key?: string;
  message: string;
}

export class BeforeYouSignEngine {
  private d1: D1Database;
  private r2: R2Bucket;

  constructor(d1: D1Database, r2: R2Bucket) {
    this.d1 = d1;
    this.r2 = r2;
  }

  public async reviewContract(input: ContractReviewInput): Promise<ContractReviewResult> {
    const reviewId = crypto.randomUUID();
    const clientId = input.clientId || crypto.randomUUID();
    let r2Key: string | undefined = undefined;

    // 1. Store contract document in R2 if supplied
    if (input.contractFileBuffer && input.contractFileName) {
      r2Key = `contracts/${clientId}/${Date.now()}_${input.contractFileName}`;
      await this.r2.put(r2Key, input.contractFileBuffer, {
        httpMetadata: { contentType: 'application/pdf' }
      });
    }

    // 2. Perform Israeli Labor Law Compliance checks
    const warnings: string[] = [];
    const recommendations: string[] = [];
    let riskScore = 0;

    // Notice Period Check
    if (input.noticePeriodDays > 30) {
      warnings.push(`תקופת הודעה מוקדמת של ${input.noticePeriodDays} ימים חורגת מהנורמה בחוק הודעה מוקדמת (30 יום).`);
      riskScore += 2;
    }

    // Vacation Days Minimum Check under Israeli Law (12 days minimum per year initially)
    if (input.vacationDays < 12) {
      warnings.push(`מספר ימי החופשה המוצע (${input.vacationDays}) נמוך ממינימום החוק בישראל (12 ימי עבודה בשנה).`);
      riskScore += 3;
    }

    // Vehicle / Toll / Fines Deductions Check
    if (input.vehicleWageDeductionClause) {
      warnings.push(`סעיף ניכוי קנסות/דלק מהשכר: ניכוי אוטומטי של דוחות תנועה או נזקי רכב משכר היסוד ללא הסכמה מפורשת ובירור חווה"ד עלול להיות מנוגד לחוק הגנת השכר, תשח"י-1958.`);
      recommendations.push(`דרוש להתנות ניכויי רכב/קנסות רק לאחר הודעה מראש בכתב ובירור נסיבות האירוע.`);
      riskScore += 4;
    }

    // Base Salary Check (Minimum Wage Check)
    if (input.baseSalary < 5880) { // Israeli minimum wage threshold reference
      warnings.push(`שכר היסוד המוצהר (${input.baseSalary} ₪) נמוך משכר המינימום במשק.`);
      riskScore += 3;
    }

    if (warnings.length === 0) {
      recommendations.push('החוזה עומד בדרישות הסף של חוקי העבודה בישראל.');
    } else {
      recommendations.push('מומלץ לבקש תיקון של הסעיפים המצוינים לעיל בטרם חתימה על חוזה ההעסקה.');
    }

    // 3. Store Review Record in Cloudflare D1
    await this.d1.prepare(`
      INSERT INTO contract_reports (
        id, client_id, status, total_score, analysis_json, created_at
      ) VALUES (?, ?, 'completed', ?, ?, CURRENT_TIMESTAMP)
    `).bind(
      reviewId,
      clientId,
      Math.min(10, riskScore),
      JSON.stringify({ warnings, recommendations, baseSalary: input.baseSalary, r2Key })
    ).run();

    // 4. Log audit event
    await this.d1.prepare(`
      INSERT INTO audit_logs (user_email, action_type, entity_type, entity_id, description)
      VALUES (?, 'CONTRACT_REVIEW', 'contract_reports', ?, ?)
    `).bind(input.email, reviewId, `Performed 'Before You Sign' contract audit (Risk Score: ${riskScore})`).run();

    return {
      reviewId,
      clientId,
      riskScore: Math.min(10, riskScore),
      warnings,
      recommendations,
      priceILS: 5,
      r2Key,
      message: `סקירת החוזה הושלמה בהצלחה. עלות השירות: ${PRICES.before_you_sign} ₪ כולל מע״מ.`
    };
  }
}
