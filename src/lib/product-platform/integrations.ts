import type { AudienceId, Product, ProductGroupId } from "./models";

export interface ProductMarketingContext {
  sourceContentId: string;
  campaignId: string;
  productCode: string;
  productTitle: string;
  productGroup: ProductGroupId;
  audienceIds: AudienceId[];
  destinationUrl?: string;
}

export function toProductMarketingContext(product: Product): ProductMarketingContext {
  return {
    sourceContentId: product.code,
    campaignId: `product-${product.code}`,
    productCode: product.code,
    productTitle: product.title,
    productGroup: product.groupId,
    audienceIds: [...product.audienceIds],
    destinationUrl: product.route ?? product.primaryCta.destination,
  };
}

export type ProductAnalyticsEventName =
  | "product_viewed"
  | "product_cta_clicked"
  | "product_inquiry_started"
  | "product_checkout_started"
  | "product_purchase_completed"
  | "product_fulfillment_started"
  | "product_fulfillment_completed";

export interface ProductAnalyticsEvent {
  name: ProductAnalyticsEventName;
  productCode: string;
  occurredAt: string;
  audienceId?: AudienceId;
  sessionId?: string;
  attribution?: { source?: string; medium?: string; campaign?: string; content?: string };
  valueMinor?: number;
  currency?: "ILS";
  metadata?: Record<string, string | number | boolean>;
}

export interface ProductPaymentReadiness {
  productCode: string;
  paymentRequired: boolean;
  providerProductReference?: string;
  providerPriceReference?: string;
  checkoutDestination?: string;
  configured: boolean;
}

export function getProductPaymentReadiness(product: Product): ProductPaymentReadiness {
  const paymentRequired = product.featureFlags.purchasable && ["fixed", "per-unit", "subscription"].includes(product.pricing.model);
  return { productCode: product.code, paymentRequired, configured: false };
}
