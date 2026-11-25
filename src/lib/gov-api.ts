/**
 * Israeli Government Open Data (data.gov.il) API Service.
 * Provides programmatic access and auto-completion for:
 * 1. Companies Registrar (רשם החברות) via searchCompanies
 * 2. Active Vehicles Registry (מאגר כלי רכב פעילים - משרד התחבורה) via lookupVehicle
 */

import { searchCompanies, cleanName, normalizeCompany, parseCompanyQuery, type CompanyResult } from "./company-lookup";

export { searchCompanies, cleanName, normalizeCompany, parseCompanyQuery };
export type { CompanyResult };

export const VEHICLES_RESOURCE_ID = "053cea08-09bc-40ec-8f7a-156f0677aff3";
const DATASTORE = "https://data.gov.il/api/3/action/datastore_search";

export interface VehicleResult {
  licensePlate: string;
  manufacturer: string;
  commercialName: string;
  model: string;
  modelYear: number;
  color: string;
  fuelType: string;
  validUntil: string;
  ownership: string;
  raw?: Record<string, unknown>;
}

export function cleanPlateNumber(plate: string): string {
  return String(plate ?? "").replace(/\D/g, "");
}

export function normalizeVehicle(r: Record<string, unknown>): VehicleResult {
  return {
    licensePlate: String(r["mispar_rechev"] ?? ""),
    manufacturer: cleanName(r["tozeret_nm"]),
    commercialName: cleanName(r["kinuy_mishari"]),
    model: cleanName(r["degem_nm"]),
    modelYear: Number(r["shnat_yitzur"] ?? 0),
    color: cleanName(r["tzeva_rechev"]),
    fuelType: cleanName(r["sug_delek_nm"]),
    validUntil: cleanName(r["tokef_dt"]),
    ownership: cleanName(r["baalut"]),
    raw: r,
  };
}

export async function lookupVehicle(plate: string): Promise<VehicleResult | null> {
  const digits = cleanPlateNumber(plate);
  if (digits.length < 7 || digits.length > 8) return null;

  const u = new URL(DATASTORE);
  u.searchParams.set("resource_id", VEHICLES_RESOURCE_ID);
  u.searchParams.set("limit", "1");
  u.searchParams.set("filters", JSON.stringify({ mispar_rechev: Number(digits) }));

  try {
    const res = await fetch(u.toString(), {
      headers: { "User-Agent": "al-haasfalt.com vehicle lookup (+https://al-haasfalt.com)", Accept: "application/json" },
      signal: AbortSignal.timeout(10000),
      cf: { cacheTtl: 86400, cacheEverything: true },
    } as RequestInit);
    if (!res.ok) return null;
    const data = (await res.json()) as { result?: { records?: Array<Record<string, unknown>> } };
    const rec = data.result?.records?.[0];
    if (!rec) return null;
    return normalizeVehicle(rec);
  } catch (err) {
    console.warn("[gov-api] vehicle lookup error:", err);
    return null;
  }
}
