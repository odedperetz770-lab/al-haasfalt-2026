export type VehicleCoverage = "YES" | "NO" | "UNSTATED";
export type GrossUpStatus = "FULL_GROSS_UP" | "PARTIAL_GROSS_UP" | "NO_GROSS_UP" | "UNSTATED";
export type FineProtocol =
  | "UNILATERAL_SALARY_DEDUCTION"
  | "DRIVER_NOTIFIED_THEN_DEDUCTION"
  | "COMPANY_PAYS"
  | "UNSTATED";

export type VehiclePolicyInput = {
  highway_6: VehicleCoverage;
  carmel_tunnels: VehicleCoverage;
  fast_lane: VehicleCoverage;
  deductible_capped: VehicleCoverage;
  fine_transfer_protocol: FineProtocol;
  car_gross_up_status: GrossUpStatus;
  weekend_use_stated: VehicleCoverage;
  mileage_threshold_stated: VehicleCoverage;
};

export type VehiclePolicyAudit = {
  car_gross_up_status: GrossUpStatus;
  highway_6_covered: VehicleCoverage;
  carmel_tunnels_covered: VehicleCoverage;
  fast_lane_covered: VehicleCoverage;
  deductible_capped: VehicleCoverage;
  fine_transfer_protocol: FineProtocol;
  weekend_use_stated: VehicleCoverage;
  mileage_threshold_stated: VehicleCoverage;
  driver_shield_recommended: boolean;
  rules_checked: string[];
};

export type LegalRisk = "LOW_RISK" | "MEDIUM_RISK" | "HIGH_RISK";

const DEFAULT_INPUT: VehiclePolicyInput = {
  highway_6: "UNSTATED",
  carmel_tunnels: "UNSTATED",
  fast_lane: "UNSTATED",
  deductible_capped: "UNSTATED",
  fine_transfer_protocol: "UNSTATED",
  car_gross_up_status: "UNSTATED",
  weekend_use_stated: "UNSTATED",
  mileage_threshold_stated: "UNSTATED",
};

function cover(v: unknown): VehicleCoverage {
  return v === "YES" || v === "NO" || v === "UNSTATED" ? v : "UNSTATED";
}

export function parseVehicleInput(raw: unknown): VehiclePolicyInput {
  const o = raw && typeof raw === "object" ? (raw as Record<string, unknown>) : {};
  const fine = o.fine_transfer_protocol;
  const gross = o.car_gross_up_status;
  return {
    highway_6: cover(o.highway_6),
    carmel_tunnels: cover(o.carmel_tunnels),
    fast_lane: cover(o.fast_lane),
    deductible_capped: cover(o.deductible_capped),
    fine_transfer_protocol:
      fine === "UNILATERAL_SALARY_DEDUCTION" ||
      fine === "DRIVER_NOTIFIED_THEN_DEDUCTION" ||
      fine === "COMPANY_PAYS" ||
      fine === "UNSTATED"
        ? fine
        : "UNSTATED",
    car_gross_up_status:
      gross === "FULL_GROSS_UP" ||
      gross === "PARTIAL_GROSS_UP" ||
      gross === "NO_GROSS_UP" ||
      gross === "UNSTATED"
        ? gross
        : "UNSTATED",
    weekend_use_stated: cover(o.weekend_use_stated),
    mileage_threshold_stated: cover(o.mileage_threshold_stated),
  };
}

export function evaluateVehiclePolicy(raw: unknown): {
  audit: VehiclePolicyAudit;
  risk: LegalRisk;
  redFlags: string[];
  standard: string[];
} {
  const input = { ...DEFAULT_INPUT, ...parseVehicleInput(raw) };
  const redFlags: string[] = [];
  const standard: string[] = [];
  const rules_checked = [
    "כביש 6 / מנהרות הכרמל / נתיב מהיר פסקל",
    "תקרת השתתפות עצמית ברכב",
    "הסבת דוחות והרשאה",
    "גילום שווי רכב",
    "סף קילומטראז' ושימוש בסופ״ש",
  ];

  if (input.highway_6 === "NO") redFlags.push("כביש 6 לא מכוסה לפי המסמך");
  if (input.carmel_tunnels === "NO") redFlags.push("מנהרות הכרמל לא מכוסות לפי המסמך");
  if (input.fast_lane === "NO") redFlags.push("נתיב מהיר / פסקל לא מכוסה לפי המסמך");
  if (input.deductible_capped === "NO" || input.deductible_capped === "UNSTATED") {
    redFlags.push("אין תקרה ברורה להשתתפות עצמית בנזק לרכב");
  }
  if (input.fine_transfer_protocol === "UNILATERAL_SALARY_DEDUCTION" || input.fine_transfer_protocol === "UNSTATED") {
    redFlags.push("הסבת דוחות / ניכוי מהשכר לא מוסדר או חד-צדדי");
  }
  if (input.car_gross_up_status === "NO_GROSS_UP" || input.car_gross_up_status === "UNSTATED") {
    redFlags.push("גילום שווי שימוש ברכב לא מלא או לא מצוין");
  }
  if (input.weekend_use_stated === "UNSTATED") redFlags.push("שימוש ברכב בסופ״ש לא מצוין");
  if (input.mileage_threshold_stated === "UNSTATED") redFlags.push("סף קילומטראז' לא מצוין");

  if (input.highway_6 === "YES") standard.push("כביש 6 מכוסה לפי המסמך");
  if (input.car_gross_up_status === "FULL_GROSS_UP") standard.push("גילום מלא מצוין");

  const driver_shield_recommended = input.fine_transfer_protocol !== "COMPANY_PAYS";

  let risk: LegalRisk = "LOW_RISK";
  if (redFlags.length >= 2) risk = "MEDIUM_RISK";
  if (redFlags.length >= 4) risk = "HIGH_RISK";

  return {
    risk,
    redFlags,
    standard,
    audit: {
      car_gross_up_status: input.car_gross_up_status,
      highway_6_covered: input.highway_6,
      carmel_tunnels_covered: input.carmel_tunnels,
      fast_lane_covered: input.fast_lane,
      deductible_capped: input.deductible_capped,
      fine_transfer_protocol: input.fine_transfer_protocol,
      weekend_use_stated: input.weekend_use_stated,
      mileage_threshold_stated: input.mileage_threshold_stated,
      driver_shield_recommended,
      rules_checked,
    },
  };
}

export const LEGAL_REVIEW_SUMMARY =
  "תבנית בדיקה מול חוזה ונספח רכב (כביש 6, מנהרות, פסקל, השתתפות עצמית, דוחות, גילום, סופ״ש). לא ייעוץ משפטי. הדוח נוצר אוטומטית ונשלח ללקוח.";
