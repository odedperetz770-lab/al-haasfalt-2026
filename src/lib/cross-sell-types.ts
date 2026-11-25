export type Audience = "job_seeker" | "employer";

export interface CrossSellOffer {
  title: string;
  description: string;
  ctaLabel: string;
  ctaHref: string;
  priceNote?: string;
  priceServiceId?: string;
}
