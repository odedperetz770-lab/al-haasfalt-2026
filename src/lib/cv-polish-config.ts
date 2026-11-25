// Single source of truth for CV Polish service configuration - see
// SERVICE-FLOW-ARCHITECTURE.md and Command 2. Never scatter these values.

export const CV_POLISH_PRICE = 65; // NIS — live site price for field-agent CV polish (executive track is 59 on its own page)
export const MAX_REVISIONS = 2; // revision requests 1 and 2; a 3rd is blocked, both client- and server-side
export const MAX_FILE_BYTES = 5 * 1024 * 1024; // 5MB — worker + executive/polish intake must share this
export const ACCEPTED_FILE_TYPES = [
  "application/pdf",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document", // .docx
];

/** File-revision loop (upload improved CV → portal + email) applies to both CV SKUs. */
export function isCvRevisionService(serviceType: string): boolean {
  return serviceType === "cv_polish" || serviceType === "cv_executive";
}

export type ServiceStatus =
  | "NEW"
  | "IN_REVIEW"
  | "IN_PROGRESS"
  | "WAITING_MANAGER_APPROVAL"
  | "PAID"
  | "WAITING_FOR_CLIENT"
  | "COMPLETED"
  | "CLOSED";
