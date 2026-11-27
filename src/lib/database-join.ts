// "Join the database" public requests. They are validated here and stored in
// database_join_requests as 'pending' for admin review; nothing is written to
// local_businesses (or upserted over an existing row) by a public visitor.

export const JOIN_CATEGORIES = [
  "ceramics_sanitary", "work_tools", "claddings", "cnc_machining", "fuels_oils", "spare_parts_automotive",
  "spare_parts_tractors", "spare_parts_motorcycles", "spare_parts_cranes", "storage_products", "medical_equipment",
  "dental_implants", "dentists", "industrial_cleaning", "industrial_machines", "iron_metals", "pharma_medical",
] as const;
export const JOIN_REGIONS = ["north", "center", "south", "jerusalem"] as const;
export const JOIN_MAX_COMBOS = 20;

export interface JoinRequestInput {
  bizName: string;
  contactName: string;
  phone: string;
  mobile: string;
  city: string;
  email: string;
  address: string;
  categories: string[];
  regions: string[];
}

export type JoinValidation = { ok: true; value: JoinRequestInput } | { ok: false; error: string };

const clean = (v: unknown, max: number) => String(v ?? "").replace(/[\u0000-\u001f\u007f]/g, " ").trim().slice(0, max);

export function validateJoinRequest(body: any): JoinValidation {
  if (!body || typeof body !== "object") return { ok: false, error: "בקשה לא תקינה." };
  const bizName = clean(body.bizName, 120);
  const city = clean(body.city, 80);
  const email = clean(body.email, 200).toLowerCase();
  if (!bizName || !city || !/^[^\s@]{1,64}@[^\s@]{1,190}\.[a-z]{2,24}$/.test(email)) {
    return { ok: false, error: "חסרים פרטי עסק חובה." };
  }
  const rawCats: unknown[] = Array.isArray(body.categories) ? body.categories : [];
  const rawRegs: unknown[] = Array.isArray(body.regions) ? body.regions : [];
  if (!rawCats.length || !rawRegs.length) return { ok: false, error: "בחרו לפחות קטגוריה ואזור אחד." };
  if (rawCats.length > JOIN_CATEGORIES.length || rawRegs.length > JOIN_REGIONS.length) return { ok: false, error: "יותר מדי בחירות." };
  const categories = [...new Set(rawCats.map((c) => String(c)))];
  const regions = [...new Set(rawRegs.map((r) => String(r)))];
  if (categories.some((c) => !(JOIN_CATEGORIES as readonly string[]).includes(c)) || regions.some((r) => !(JOIN_REGIONS as readonly string[]).includes(r))) {
    return { ok: false, error: "קטגוריה או אזור לא מוכרים." };
  }
  if (categories.length * regions.length > JOIN_MAX_COMBOS) return { ok: false, error: "יותר מדי שילובים של קטגוריה ואזור." };
  return {
    ok: true,
    value: {
      bizName, city, email, categories, regions,
      contactName: clean(body.contactName, 120),
      phone: clean(body.phone, 30),
      mobile: clean(body.mobile, 30),
      address: clean(body.address, 200),
    },
  };
}
