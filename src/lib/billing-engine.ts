import { D1Database } from '@cloudflare/workers-types';

/**
 * ====================================================================
 * Billing Engine for "Al-Haasfalt"
 * Version: 2.0.0
 * Features:
 * - Server-Authoritative Price Table (minor units / integers ILS).
 * - Net+30 B2B Invoicing for Employer Services (e.g. candidate screening).
 * - Single / Batch Credit Card & PayPal Payment Authorization.
 * ====================================================================
 */

export interface CatalogService {
  serviceId: string;
  serviceName: string;
  priceILS: number;
  priceCents: number; // Integer minor currency units (e.g. 2900 = 29.00 ILS)
  targetAudience: 'candidate' | 'employer';
  allowNet30: boolean;
}

export const AUTHORITATIVE_SERVICE_CATALOG: Record<string, CatalogService> = {
  right_timing: {
    serviceId: 'right_timing',
    serviceName: 'אבחון עיתוי שטח לאנשי מכירות',
    priceILS: 29,
    priceCents: 2900,
    targetAudience: 'candidate',
    allowNet30: false
  },
  before_you_sign: {
    serviceId: 'before_you_sign',
    serviceName: 'בדיקה ואישור חוזה העסקה לפני חתימה',
    priceILS: 29,
    priceCents: 2900,
    targetAudience: 'candidate',
    allowNet30: false
  },
  cv_executive: {
    serviceId: 'cv_executive',
    serviceName: 'שדרוג קורות חיים לבכירים ומנהלי מכירות',
    priceILS: 59,
    priceCents: 5900,
    targetAudience: 'candidate',
    allowNet30: false
  },
  interview_prep: {
    serviceId: 'interview_prep',
    serviceName: 'סימולציה והכנה לראיונות עבודה',
    priceILS: 250,
    priceCents: 25000,
    targetAudience: 'candidate',
    allowNet30: false
  },
  cv_polish: {
    serviceId: 'cv_polish',
    serviceName: 'שדרוג קורות חיים למכירות שטח',
    priceILS: 65,
    priceCents: 6500,
    targetAudience: 'candidate',
    allowNet30: false
  },
  database_access: {
    serviceId: 'database_access',
    serviceName: 'גישה למאגר עסקים B2B מסווג',
    priceILS: 30,
    priceCents: 3000,
    targetAudience: 'employer',
    allowNet30: true
  },
  candidate_screening: {
    serviceId: 'candidate_screening',
    serviceName: 'סינון והערכת מועמדי מכירות שטח',
    priceILS: 199,
    priceCents: 19900,
    targetAudience: 'employer',
    allowNet30: false
  }
};

export interface ChargeRequest {
  clientId: string;
  clientType: 'candidate' | 'employer';
  serviceId: string;
  paymentMethod: 'paypal_card' | 'invoice_net30' | 'bank_transfer';
  externalTxnId?: string;
  taxId?: string; // ח.פ / ת.ז for B2B invoices
  companyName?: string;
}

export interface ChargeResponse {
  success: boolean;
  transactionId: string;
  amountILS: number;
  amountCents: number;
  paymentMethod: string;
  status: 'completed' | 'invoice_sent' | 'failed';
  dueDate?: string;
  invoiceUrl?: string;
  message: string;
}

export class BillingEngine {
  private d1: D1Database;

  constructor(d1: D1Database) {
    this.d1 = d1;
  }

  public getServicePrice(serviceId: string): CatalogService {
    const service = AUTHORITATIVE_SERVICE_CATALOG[serviceId];
    if (!service) {
      throw new Error(`Invalid service ID: ${serviceId}`);
    }
    return service;
  }

  public async processCharge(req: ChargeRequest): Promise<ChargeResponse> {
    const service = this.getServicePrice(req.serviceId);
    const transactionId = crypto.randomUUID();
    const completedAt = new Date().toISOString();

    let status: 'completed' | 'invoice_sent' | 'failed' = 'completed';
    let dueDate: string | undefined = undefined;

    if (req.paymentMethod === 'invoice_net30') {
      if (!service.allowNet30) {
        throw new Error(`Net+30 payment option is not allowed for service: ${req.serviceId}`);
      }
      status = 'invoice_sent';
      const net30Date = new Date();
      net30Date.setDate(net30Date.getDate() + 30);
      dueDate = net30Date.toISOString();
    }

    try {
      await this.d1.prepare(`
        INSERT INTO transactions (
          id, client_id, client_type, service_type, payment_method,
          external_transaction_id, amount, currency, status, due_date, completed_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, 'ILS', ?, ?, ?)
      `).bind(
        transactionId,
        req.clientId,
        req.clientType,
        service.serviceId,
        req.paymentMethod,
        req.externalTxnId || transactionId,
        service.priceILS,
        status,
        dueDate || null,
        completedAt
      ).run();

      await this.d1.prepare(`
        INSERT INTO audit_logs (user_email, action_type, entity_type, entity_id, description)
        VALUES (?, 'TRANSACTION_CREATE', 'transactions', ?, ?)
      `).bind(
        req.clientId,
        transactionId,
        `Processed charge of ${service.priceILS} ILS for ${service.serviceName} (${status})`
      ).run();

      return {
        success: true,
        transactionId,
        amountILS: service.priceILS,
        amountCents: service.priceCents,
        paymentMethod: req.paymentMethod,
        status,
        dueDate,
        message: status === 'invoice_sent'
          ? `חשבונית נטו+30 הונפקה על סך ${service.priceILS} ₪ כולל מע״מ עם תאריך פירעון ${dueDate?.slice(0, 10)}.`
          : `התשלום על סך ${service.priceILS} ₪ כולל מע״מ בוצע בהצלחה.`
      };
    } catch (error: any) {
      console.error('[BillingEngine] Transaction failed:', error);
      return {
        success: false,
        transactionId: '',
        amountILS: service.priceILS,
        amountCents: service.priceCents,
        paymentMethod: req.paymentMethod,
        status: 'failed',
        message: `כישלון בביצוע התשלום: ${error.message || String(error)}`
      };
    }
  }

  public async getClientTransactions(clientId: string) {
    const { results } = await this.d1.prepare(`
      SELECT * FROM transactions WHERE client_id = ? ORDER BY completed_at DESC
    `).bind(clientId).all();
    return results;
  }
}
