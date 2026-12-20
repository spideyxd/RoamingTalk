import type { DestinationFacts } from '@/features/content/types/content';
import type { Plan } from '@/features/destinations/domain/plans';

export interface UpsellOffer {
  packageId: string;
  title: string;
  priceLabel: string;
  extraCents: number;
  /** How many times the data of the current plan, e.g. 2 or 3.3. */
  multiplier: number;
}

/** The website's upsell rule: a bigger plan, at least as long, that costs more than the current one. */
export function upsellFor(plan: Plan, upsell: DestinationFacts['upsell'], currentPriceCents: number): UpsellOffer | null {
  if (!upsell || !plan.data.gb || plan.data.gb >= upsell.gb || plan.packageId === upsell.id) return null;
  if (plan.days && upsell.days < plan.days) return null;
  const extraCents = Math.round(upsell.priceNum * 100) - currentPriceCents;
  if (extraCents <= 0) return null;
  return {
    packageId: upsell.id,
    title: upsell.title.replace(/\s*-\s*/g, ' · '),
    priceLabel: upsell.price,
    extraCents,
    multiplier: Math.round((upsell.gb / plan.data.gb) * 10) / 10,
  };
}
