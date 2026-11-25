import type { ProductBundle, ProductRelationship } from "./models";

export const PRODUCT_RELATIONSHIPS: readonly ProductRelationship[] = [
  { fromProductCode: "cv-polish", toProductCode: "interview-prep", type: "next-logical-step", priority: 10 },
  { fromProductCode: "interview-prep", toProductCode: "before-you-sign", type: "next-logical-step", priority: 20 },
  { fromProductCode: "before-you-sign", toProductCode: "second-opinion", type: "related", priority: 30 },
  { fromProductCode: "candidate-final-assessment", toProductCode: "organizational-consulting", type: "upsell", priority: 10 },
  { fromProductCode: "organizational-consulting", toProductCode: "agent-circles", type: "related", priority: 20 },
  { fromProductCode: "business-database-packs", toProductCode: "territory-business-tools", type: "next-logical-step", priority: 10 },
] as const;

// Bundle infrastructure is available without inventing a commercial offer.
export const PRODUCT_BUNDLES: readonly ProductBundle[] = [];
