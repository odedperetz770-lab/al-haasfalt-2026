import {
  validateIndexNowEvent,
  type IndexNowAudit,
  type IndexNowEvent,
  type IndexNowOptions,
  type IndexNowProvider,
  type IndexNowResult,
} from "./models";

export function createIndexNowProvider(options: IndexNowOptions): IndexNowProvider {
  const seen = new Set<string>();
  const now = options.now ?? (() => new Date().toISOString());
  const maxAttempts = Math.max(1, options.maxAttempts ?? 4);

  const submit = async (event: IndexNowEvent, attempt = 1): Promise<IndexNowResult> => {
    const validation = validateIndexNowEvent(event, options.host);
    const canonicalUrl = validation.canonicalUrl;
    const audit = (outcome: IndexNowAudit["outcome"], detail?: string) =>
      options.audit?.({ eventId: event.id, canonicalUrl, outcome, at: now(), attempt, detail });

    if (!options.enabled) {
      audit("disabled");
      return { status: "disabled", canonicalUrl };
    }
    if (!options.key) {
      audit("rejected", "missing-key");
      return { status: "rejected", canonicalUrl };
    }
    if (!options.transport) {
      audit("rejected", "missing-transport");
      return { status: "rejected", canonicalUrl };
    }
    if (!validation.valid || !canonicalUrl) {
      audit("rejected", validation.errors.join(","));
      return { status: "rejected" };
    }

    const fingerprint = `${event.type}:${canonicalUrl}:${event.occurredAt}`;
    if (seen.has(fingerprint)) {
      audit("duplicate");
      return { status: "duplicate", canonicalUrl };
    }

    const response = await options.transport({ host: options.host, key: options.key, keyLocation: options.keyLocation, urlList: [canonicalUrl] });
    if (response.status === 200 || response.status === 202) {
      seen.add(fingerprint);
      audit("submitted");
      return { status: "submitted", canonicalUrl, providerStatus: response.status };
    }
    if ((response.status === 429 || response.status >= 500) && attempt < maxAttempts) {
      const retryAt = new Date(Date.parse(now()) + Math.min(3_600_000, 1_000 * 2 ** (attempt - 1))).toISOString();
      audit("retry", String(response.status));
      return { status: "retry-pending", canonicalUrl, providerStatus: response.status, retryAt };
    }
    audit("rejected", String(response.status));
    return { status: "rejected", canonicalUrl, providerStatus: response.status };
  };

  return {
    provider: "indexnow",
    submit,
    submitBatch: async (events) => {
      const size = Math.min(Math.max(1, options.maxBatchSize ?? 10_000), 10_000);
      const results: IndexNowResult[] = [];
      for (let index = 0; index < events.length; index += size) {
        for (const event of events.slice(index, index + size)) results.push(await submit(event));
      }
      return results;
    },
  };
}
