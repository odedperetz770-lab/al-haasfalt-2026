export type DomainIssueCode = "INVALID_SOURCE_RECORD" | "UNSUPPORTED_CATEGORY" | "UNKNOWN_LOCALITY" | "AMBIGUOUS_REGION" | "DUPLICATE_CONFLICT" | "INVALID_PACK_CONFIGURATION";
export interface DomainIssue { code: DomainIssueCode; message: string; field?: string; severity: "warning" | "error"; details?: Record<string, unknown> }
export type DomainResult<T> = { ok: true; value: T; issues: DomainIssue[] } | { ok: false; issues: DomainIssue[] };
