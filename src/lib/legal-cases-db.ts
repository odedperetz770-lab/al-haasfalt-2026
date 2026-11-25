// D1 storage for the three demand-letter services.
//
// Tables are created at runtime rather than in a migration file: the deploy
// pipeline does not run `wrangler d1 migrations apply`, so a migration would
// leave these services broken in production until someone ran it by hand.
// Same approach as ensureDatabaseAccessGrantsTable in database-access.ts.

import type { LegalDemandKind } from "./legal-demand";

export interface LegalCaseRow {
  id: string;
  service_request_id: string;
  kind: string;
  case_number: string;
  sender_name: string;
  sender_city: string | null;
  addressee_name: string;
  addressee_address: string | null;
  amount_ils: number | null;
  event_date: string | null;
  client_account: string;
  response_days: number;
  letter_storage_key: string | null;
  letter_sent_at: string | null;
  created_at: string;
}

export interface LegalEvidenceRow {
  id: string;
  legal_case_id: string;
  exhibit_number: number;
  storage_key: string;
  original_filename: string;
  mime_type: string;
  file_size: number;
  note_he: string | null;
  created_at: string;
}

let tablesChecked = false;

export async function ensureLegalCaseTables(db: D1Database): Promise<void> {
  if (tablesChecked) return;
  await db
    .prepare(
      `CREATE TABLE IF NOT EXISTS legal_cases (
        id TEXT PRIMARY KEY,
        service_request_id TEXT NOT NULL,
        kind TEXT NOT NULL,
        case_number TEXT NOT NULL,
        sender_name TEXT NOT NULL,
        sender_city TEXT,
        addressee_name TEXT NOT NULL,
        addressee_address TEXT,
        amount_ils INTEGER,
        event_date TEXT,
        client_account TEXT NOT NULL,
        response_days INTEGER NOT NULL DEFAULT 14,
        letter_storage_key TEXT,
        letter_sent_at TEXT,
        created_at TEXT NOT NULL
      )`,
    )
    .run();
  await db
    .prepare(
      `CREATE TABLE IF NOT EXISTS legal_evidence (
        id TEXT PRIMARY KEY,
        legal_case_id TEXT NOT NULL,
        exhibit_number INTEGER NOT NULL,
        storage_key TEXT NOT NULL,
        original_filename TEXT NOT NULL,
        mime_type TEXT NOT NULL,
        file_size INTEGER NOT NULL,
        note_he TEXT,
        created_at TEXT NOT NULL
      )`,
    )
    .run();
  await db
    .prepare(`CREATE INDEX IF NOT EXISTS idx_legal_cases_request ON legal_cases(service_request_id)`)
    .run();
  await db
    .prepare(`CREATE INDEX IF NOT EXISTS idx_legal_evidence_case ON legal_evidence(legal_case_id)`)
    .run();
  tablesChecked = true;
}

function nowIso(): string {
  return new Date().toISOString();
}

/** Short human case number for the letter head, e.g. "AH-2609-4F7B". */
export function generateLegalCaseNumber(now = new Date()): string {
  const mm = String(now.getMonth() + 1).padStart(2, "0");
  const dd = String(now.getDate()).padStart(2, "0");
  const rand = crypto.randomUUID().replaceAll("-", "").slice(0, 4).toUpperCase();
  return `AH-${mm}${dd}-${rand}`;
}

export async function createLegalCase(
  db: D1Database,
  args: {
    serviceRequestId: string;
    kind: LegalDemandKind;
    caseNumber: string;
    senderName: string;
    senderCity?: string | null;
    addresseeName: string;
    addresseeAddress?: string | null;
    amountIls?: number | null;
    eventDate?: string | null;
    clientAccount: string;
    responseDays: number;
  },
): Promise<string> {
  await ensureLegalCaseTables(db);
  const id = crypto.randomUUID();
  await db
    .prepare(
      `INSERT INTO legal_cases
         (id, service_request_id, kind, case_number, sender_name, sender_city, addressee_name,
          addressee_address, amount_ils, event_date, client_account, response_days, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    )
    .bind(
      id,
      args.serviceRequestId,
      args.kind,
      args.caseNumber,
      args.senderName,
      args.senderCity ?? null,
      args.addresseeName,
      args.addresseeAddress ?? null,
      args.amountIls ?? null,
      args.eventDate ?? null,
      args.clientAccount,
      args.responseDays,
      nowIso(),
    )
    .run();
  return id;
}

export async function insertLegalEvidence(
  db: D1Database,
  args: {
    legalCaseId: string;
    exhibitNumber: number;
    storageKey: string;
    originalFilename: string;
    mimeType: string;
    fileSize: number;
    noteHe?: string | null;
  },
): Promise<void> {
  await ensureLegalCaseTables(db);
  await db
    .prepare(
      `INSERT INTO legal_evidence
         (id, legal_case_id, exhibit_number, storage_key, original_filename, mime_type, file_size, note_he, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    )
    .bind(
      crypto.randomUUID(),
      args.legalCaseId,
      args.exhibitNumber,
      args.storageKey,
      args.originalFilename,
      args.mimeType,
      args.fileSize,
      args.noteHe ?? null,
      nowIso(),
    )
    .run();
}

export async function getLegalCaseByServiceRequestId(db: D1Database, serviceRequestId: string): Promise<LegalCaseRow | null> {
  await ensureLegalCaseTables(db);
  return db
    .prepare(`SELECT * FROM legal_cases WHERE service_request_id = ? ORDER BY created_at DESC LIMIT 1`)
    .bind(serviceRequestId)
    .first<LegalCaseRow>();
}

export async function listLegalEvidence(db: D1Database, legalCaseId: string): Promise<LegalEvidenceRow[]> {
  await ensureLegalCaseTables(db);
  const { results } = await db
    .prepare(`SELECT * FROM legal_evidence WHERE legal_case_id = ? ORDER BY exhibit_number ASC`)
    .bind(legalCaseId)
    .all<LegalEvidenceRow>();
  return results ?? [];
}

/** One evidence row by its R2 key, for the admin playback/download endpoint. */
export async function getLegalEvidenceByStorageKey(db: D1Database, storageKey: string): Promise<LegalEvidenceRow | null> {
  await ensureLegalCaseTables(db);
  return db.prepare(`SELECT * FROM legal_evidence WHERE storage_key = ? LIMIT 1`).bind(storageKey).first<LegalEvidenceRow>();
}

export async function setLegalCaseLetterKey(db: D1Database, id: string, storageKey: string): Promise<void> {
  await ensureLegalCaseTables(db);
  await db.prepare(`UPDATE legal_cases SET letter_storage_key = ? WHERE id = ?`).bind(storageKey, id).run();
}

export async function markLegalCaseLetterSent(db: D1Database, id: string): Promise<void> {
  await ensureLegalCaseTables(db);
  await db.prepare(`UPDATE legal_cases SET letter_sent_at = ? WHERE id = ? AND letter_sent_at IS NULL`).bind(nowIso(), id).run();
}

/** R2 keys are random, never derived from the filename or the case id. */
export function generateEvidenceStorageKey(originalFilename: string): string {
  const ext = originalFilename.includes(".") ? originalFilename.slice(originalFilename.lastIndexOf(".")) : "";
  return `evidence/${crypto.randomUUID()}${ext}`;
}

export function generateLetterStorageKey(): string {
  return `letters/${crypto.randomUUID()}.html`;
}
