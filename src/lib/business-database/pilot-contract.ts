import type { Business } from "./models";

export interface PilotDatasetContract {
  id: string;
  targetCategoryIds: readonly string[];
  targetRegionId: string;
  acceptedLocalities: readonly string[];
  minimumUsefulFields: readonly (keyof Business)[];
  preferredEnrichmentFields: readonly (keyof Business)[];
  deduplicationThresholds: { probable: number; definite: number };
  manualReviewTriggers: readonly string[];
}

export const NORTH_CERAMICS_SANITARYWARE_PILOT: PilotDatasetContract = {
  id: "north-ceramics-sanitaryware-pilot-v1",
  targetCategoryIds: ["ceramics-porcelain-tiles", "sanitaryware"],
  targetRegionId: "north",
  acceptedLocalities: [
    "Hadera", "Haifa", "Kiryat Ata", "Kiryat Bialik", "Kiryat Motzkin", "Kiryat Yam", "Akko", "Nahariya",
    "Karmiel", "Tiberias", "Safed", "Kiryat Shmona", "Afula", "Migdal HaEmek", "Nof HaGalil", "Nazareth",
    "Umm al-Fahm", "Sakhnin", "Shefa-Amr", "Tamra", "Yarka", "Kafr Yasif", "Majd al-Krum", "Kabul", "I'billin",
    "Katzrin", "Majdal Shams",
  ],
  minimumUsefulFields: ["canonicalName", "locality", "regionId"],
  preferredEnrichmentFields: ["address", "phone", "mobile", "whatsapp", "website", "facebook", "instagram", "contactPerson"],
  deduplicationThresholds: { probable: 45, definite: 80 },
  manualReviewTriggers: [
    "probable duplicate",
    "locality is missing or outside the accepted pilot list",
    "category hint maps ambiguously",
    "no phone, mobile, or website is available",
    "conflicting values are supported by similarly credible sources",
    "only one contextual source supports an important field",
  ],
};
