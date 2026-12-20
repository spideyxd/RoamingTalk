import type { Plan } from './plans';

/** The website encodes unlimited data as 9999 GB; using the same value keeps the ranking identical. */
const UNLIMITED_GB = 9999;

export interface EstimateRequest {
  gb: number;
  days: number;
}

export interface PlanEstimate {
  plan: Plan;
  /** True when no plan has the requested data for the requested days. */
  shortOnData: boolean;
  /** True when no plan lasts the requested number of days. */
  shortOnDays: boolean;
  perDayCents: number;
}

const gbOf = (plan: Plan) => (plan.data.unlimited ? UNLIMITED_GB : (plan.data.gb ?? 0));

/**
 * The homepage "Find your eSIM" rule, ported from the website:
 * 1. the cheapest plan with at least the data and the days asked for;
 * 2. otherwise, among plans long enough, the one with the most data (then the cheapest);
 * 3. otherwise the longest plan (then the cheapest).
 */
export function estimatePlan(plans: Plan[], request: EstimateRequest): PlanEstimate | null {
  if (plans.length === 0) return null;
  const byPrice = (a: Plan, b: Plan) => a.listedPriceCents - b.listedPriceCents;

  const covering = plans.filter((p) => gbOf(p) >= request.gb && p.days >= request.days).sort(byPrice);
  const longEnough = plans
    .filter((p) => p.days >= request.days)
    .sort((a, b) => gbOf(b) - gbOf(a) || byPrice(a, b));
  const longest = [...plans].sort((a, b) => b.days - a.days || byPrice(a, b));
  const plan = covering[0] ?? longEnough[0] ?? longest[0];

  return {
    plan,
    shortOnData: gbOf(plan) < request.gb,
    shortOnDays: plan.days < request.days,
    perDayCents: Math.round(plan.listedPriceCents / Math.max(1, plan.days)),
  };
}

/** The note the website shows under the price when the match falls short. */
export function shortfallMessage(estimate: PlanEstimate, countryName: string, request: EstimateRequest): string | null {
  const { plan, shortOnData, shortOnDays } = estimate;
  if (shortOnData && shortOnDays) {
    return `No ${countryName} plan covers ${request.gb} GB for ${request.days} days — this is the closest. Plan a top-up or a second plan.`;
  }
  if (shortOnData) {
    return `The largest ${countryName} plan for ${request.days} days holds ${plan.data.gb ?? 0} GB, less than the ${request.gb} GB you asked for. Plan a top-up.`;
  }
  if (shortOnDays) {
    return `The longest ${countryName} plan runs ${plan.days} days, shorter than your ${request.days}. You will need a second plan or a top-up.`;
  }
  return null;
}
