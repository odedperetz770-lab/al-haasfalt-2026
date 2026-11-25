// Real, free, keyless lookup against Israel's official Companies Registry
// (רשם החברות), published by the Ministry of Justice on data.gov.il and
// updated regularly. No API key needed - this is CKAN's public
// datastore_search endpoint against the real government dataset (resource
// f004176c-b85f-4542-8901-7b3176f9a054), verified working 2026-09-02.
//
// Used as a cross-check, not a discovery source: it confirms a business
// name Google Places already found corresponds to a real, currently
// active registered company - or flags that it's dissolved/unregistered,
// which is real signal about data quality, not something to hide.

const REGISTRY_RESOURCE_ID = "f004176c-b85f-4542-8901-7b3176f9a054";

export interface RegistryMatch {
  companyNumber: string;
  companyName: string;
  status: string;
  city?: string;
}

export interface RegistryVerification {
  found: boolean;
  active: boolean;
  match?: RegistryMatch;
}

// The registry only has full legal company names ("X בע"מ"), not every
// trading-name variant Google Places might return - a miss here just means
// "not independently confirmed", never "confirmed fake". Never treated as
// a reason to reject a Google-Places-discovered business, only to set
// registryVerified for the human reviewer.
export async function verifyCompanyRegistration(companyName: string): Promise<RegistryVerification> {
  const url = `https://data.gov.il/api/3/action/datastore_search?resource_id=${REGISTRY_RESOURCE_ID}&q=${encodeURIComponent(companyName)}&limit=3`;
  const response = await fetch(url, {
    headers: { "User-Agent": "Mozilla/5.0 (compatible; AlHaasfaltBusinessDatabase/1.0)" },
  });
  if (!response.ok) return { found: false, active: false };

  const data = (await response.json()) as {
    result?: { records?: Array<Record<string, string>> };
  };
  const records = data.result?.records ?? [];
  if (records.length === 0) return { found: false, active: false };

  // Field names verified directly against a live API response 2026-09-02 -
  // this dataset's real Hebrew column headers, not a guess.
  const first = records[0];
  const status = first["סטטוס חברה"] || "";
  const active = /פעיל/.test(status) && !/פירוק|מחוק/.test(status);
  return {
    found: true,
    active,
    match: {
      companyNumber: first["מספר חברה"] || "",
      companyName: first["שם חברה"] || companyName,
      status,
      city: first["שם עיר"],
    },
  };
}
