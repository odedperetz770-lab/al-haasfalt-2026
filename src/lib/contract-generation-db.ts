// D1 query helpers for contract generation. Same conventions as
// before-sign-db.ts/screening-db.ts.

function nowIso(): string {
  return new Date().toISOString();
}

export interface ContractGenerationRow {
  id: string;
  service_request_id: string;
  customer_id: string | null;
  requested_by: "employer" | "employee";
  contact_name: string;
  contact_email: string | null;
  contact_phone: string;
  employer_name: string;
  employee_name: string | null;
  role_title: string;
  start_date: string | null;
  employment_type: string | null;
  work_hours: string | null;
  work_days: string | null;
  base_salary: string | null;
  commission_summary: string | null;
  vehicle_terms: string | null;
  benefits_summary: string | null;
  vacation_days: number | null;
  notice_period_days: number | null;
  probation_months: number | null;
  non_compete: string | null;
  confidentiality: number;
  additional_terms: string | null;
  status: "SUBMITTED" | "IN_REVIEW" | "DRAFT_READY" | "DELIVERED" | "CLOSED";
  generated_contract_html: string | null;
  admin_notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface CreateContractGenerationArgs {
  serviceRequestId: string;
  customerId?: string | null;
  requestedBy: string;
  contactName: string;
  contactEmail?: string;
  contactPhone: string;
  employerName: string;
  employeeName?: string;
  roleTitle: string;
  startDate?: string;
  employmentType?: string;
  workHours?: string;
  workDays?: string;
  baseSalary?: string;
  commissionSummary?: string;
  vehicleTerms?: string;
  benefitsSummary?: string;
  vacationDays?: number;
  noticePeriodDays?: number;
  probationMonths?: number;
  nonCompete?: string;
  confidentiality: boolean;
  additionalTerms?: string;
}

export async function createContractGenerationRequest(db: D1Database, a: CreateContractGenerationArgs): Promise<string> {
  const id = crypto.randomUUID();
  const ts = nowIso();
  await db
    .prepare(
      `INSERT INTO contract_generation_requests (
        id, service_request_id, customer_id, requested_by, contact_name, contact_email, contact_phone,
        employer_name, employee_name, role_title, start_date, employment_type, work_hours, work_days,
        base_salary, commission_summary, vehicle_terms, benefits_summary, vacation_days, notice_period_days,
        probation_months, non_compete, confidentiality, additional_terms, status, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'SUBMITTED', ?, ?)`,
    )
    .bind(
      id, a.serviceRequestId, a.customerId ?? null, a.requestedBy, a.contactName, a.contactEmail ?? null, a.contactPhone,
      a.employerName, a.employeeName ?? null, a.roleTitle, a.startDate ?? null, a.employmentType ?? null,
      a.workHours ?? null, a.workDays ?? null, a.baseSalary ?? null, a.commissionSummary ?? null,
      a.vehicleTerms ?? null, a.benefitsSummary ?? null, a.vacationDays ?? null, a.noticePeriodDays ?? null,
      a.probationMonths ?? null, a.nonCompete ?? null, a.confidentiality ? 1 : 0, a.additionalTerms ?? null,
      ts, ts,
    )
    .run();
  return id;
}

export async function getContractGenerationRequest(db: D1Database, id: string): Promise<ContractGenerationRow | null> {
  const row = await db.prepare(`SELECT * FROM contract_generation_requests WHERE id = ?`).bind(id).first<ContractGenerationRow>();
  return row ?? null;
}

export async function getContractGenerationByServiceRequestId(db: D1Database, serviceRequestId: string): Promise<ContractGenerationRow | null> {
  const row = await db
    .prepare(`SELECT * FROM contract_generation_requests WHERE service_request_id = ?`)
    .bind(serviceRequestId)
    .first<ContractGenerationRow>();
  return row ?? null;
}

export async function saveGeneratedContractDraft(db: D1Database, id: string, html: string, adminNotes?: string): Promise<void> {
  await db
    .prepare(`UPDATE contract_generation_requests SET generated_contract_html = ?, admin_notes = ?, status = 'DRAFT_READY', updated_at = ? WHERE id = ?`)
    .bind(html, adminNotes ?? null, nowIso(), id)
    .run();
}

export async function markContractGenerationDelivered(db: D1Database, id: string): Promise<void> {
  await db.prepare(`UPDATE contract_generation_requests SET status = 'DELIVERED', updated_at = ? WHERE id = ?`).bind(nowIso(), id).run();
}
