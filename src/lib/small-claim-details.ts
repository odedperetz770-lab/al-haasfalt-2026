/**
 * Details the customer fills in step 1 of the small claim and that have no field in the paid form: ID numbers, full
 * addresses, the event date (Oded, 28.12.2026: they were filled and never reached the document). The page adds them to
 * the order, the server keeps them with it, and officialFormHtml prints them. They are never sent to the AI.
 */
export interface ClaimDetails {
  plaintiffId?: string;
  plaintiffAddress?: string;
  defendantId?: string;
  defendantAddress?: string;
  defendantPhone?: string;
  defendantEmail?: string;
  incidentDate?: string;
  courtCity?: string;
}
/** Name in the order -> the wizard field it comes from, and its longest value. */
const FIELDS: Record<keyof ClaimDetails, [string, number]> = {
  plaintiffId: ["sc-p-id", 20],
  plaintiffAddress: ["sc-p-address", 160],
  defendantId: ["sc-d-id", 20],
  defendantAddress: ["sc-d-address", 160],
  defendantPhone: ["sc-d-phone", 30],
  defendantEmail: ["sc-d-email", 120],
  incidentDate: ["sc-incident-date", 60],
  courtCity: ["sc-court-city", 80],
};
const KEYS = Object.keys(FIELDS) as (keyof ClaimDetails)[];

/** In the browser: adds what was typed in the wizard to the form that is sent. */
export function appendClaimDetails(data: FormData, root: Pick<Document, "getElementById"> = document): void {
  for (const k of KEYS) {
    const v = (root.getElementById(FIELDS[k][0]) as HTMLInputElement | null)?.value?.trim();
    if (v) data.append(k, v);
  }
}

/** On the server: one clean line for each detail that came, nothing for the rest. */
export function readClaimDetails(form: Pick<FormData, "get">): ClaimDetails {
  const out: ClaimDetails = {};
  for (const k of KEYS) {
    const raw = form.get(k);
    const v = typeof raw === "string" ? raw.replace(/[\u0000-\u001f<>]+/g, " ").replace(/ {2,}/g, " ").trim().slice(0, FIELDS[k][1]) : "";
    if (v) out[k] = v;
  }
  return out;
}
