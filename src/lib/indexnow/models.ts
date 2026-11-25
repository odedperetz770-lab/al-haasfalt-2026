export type IndexNowEventType = "publish" | "update" | "delete";

export interface IndexNowEvent {
  id: string;
  type: IndexNowEventType;
  url: string;
  occurredAt: string;
}

export interface IndexNowAudit {
  eventId: string;
  canonicalUrl?: string;
  outcome: "disabled" | "duplicate" | "queued" | "submitted" | "retry" | "rejected";
  at: string;
  attempt: number;
  detail?: string;
}

export interface IndexNowResult {
  status: "disabled" | "duplicate" | "submitted" | "retry-pending" | "rejected";
  canonicalUrl?: string;
  providerStatus?: number;
  retryAt?: string;
}

export interface IndexNowSubmission {
  host: string;
  key: string;
  keyLocation?: string;
  urlList: string[];
}

export interface IndexNowOptions {
  host: string;
  key?: string;
  keyLocation?: string;
  enabled?: boolean;
  maxBatchSize?: number;
  maxAttempts?: number;
  transport?: (body: IndexNowSubmission) => Promise<{ status: number }>;
  audit?: (event: IndexNowAudit) => void;
  now?: () => string;
}

export interface IndexNowProvider {
  readonly provider: "indexnow";
  submit(event: IndexNowEvent, attempt?: number): Promise<IndexNowResult>;
  submitBatch(events: readonly IndexNowEvent[]): Promise<IndexNowResult[]>;
}

export function canonicalizeIndexNowUrl(value: string, host: string): string | undefined {
  try {
    const url = new URL(value);
    const expectedHost = host.toLowerCase();
    if (url.protocol !== "https:" || url.hostname.toLowerCase() !== expectedHost || url.username || url.password || url.hash) return;
    url.hostname = expectedHost;
    url.pathname = url.pathname.replace(/\/{2,}/g, "/");
    return url.toString();
  } catch {
    return;
  }
}

export function validateIndexNowEvent(event: IndexNowEvent, host: string): { valid: boolean; errors: string[]; canonicalUrl?: string } {
  const errors: string[] = [];
  if (!event.id.trim()) errors.push("missing-event-id");
  if (!Number.isFinite(Date.parse(event.occurredAt))) errors.push("invalid-occurred-at");
  const canonicalUrl = canonicalizeIndexNowUrl(event.url, host);
  if (!canonicalUrl) errors.push("invalid-canonical-url");
  return { valid: errors.length === 0, errors, canonicalUrl };
}
