import type { PlanRow } from '@/features/content/repositories/content-repository';

export type ActivationClock = 'first-usage' | 'installation';

export interface Plan {
  packageId: string;
  destinationSlug: string;
  /** Value the checkout API expects in `country` (e.g. "turkey", "europe"). */
  countryParam: string;
  cc: string;
  title: string;
  /** Listed price in USD cents from the last content sync. Not authoritative — see quote. */
  listedPriceCents: number;
  days: number;
  clock: ActivationClock;
  group: string;
  featured: boolean;
  data: PlanData;
}

export interface PlanData {
  label: string;
  /** Gigabytes, or null for unlimited plans. */
  gb: number | null;
  unlimited: boolean;
  includesVoice: boolean;
}

export type DayRange = 'all' | 'short' | 'mid' | 'long';

export const DAY_RANGE_OPTIONS: { value: DayRange; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'short', label: 'Up to a week' },
  { value: 'mid', label: '1–2 weeks' },
  { value: 'long', label: 'A month' },
];

/** Parses titles like "5 GB - 30 days", "500 MB - 3 days", "Unlimited - 7 days", "3 GB, 50 mins - 30 days". */
export function parsePlanData(title: string): PlanData {
  const label = (title.split(' - ')[0] ?? title).trim();
  const unlimited = /unlimited/i.test(label);
  const includesVoice = /\b(mins?|minutes|sms)\b/i.test(title);
  let gb: number | null = null;
  if (!unlimited) {
    const gbMatch = /([\d.]+)\s*GB/i.exec(label);
    const mbMatch = /([\d.]+)\s*MB/i.exec(label);
    if (gbMatch) gb = Number(gbMatch[1]);
    else if (mbMatch) gb = Math.round((Number(mbMatch[1]) / 1024) * 100) / 100;
  }
  return { label, gb, unlimited, includesVoice };
}

export function toPlan(row: PlanRow): Plan {
  return {
    packageId: row.package_id,
    destinationSlug: row.destination_slug,
    countryParam: row.country_param,
    cc: row.cc,
    title: row.title,
    listedPriceCents: row.price_cents,
    days: row.days,
    clock: row.clock === 'installation' ? 'installation' : 'first-usage',
    group: row.group_label,
    featured: row.featured === 1,
    data: parsePlanData(row.title),
  };
}

export function matchesDayRange(days: number, range: DayRange): boolean {
  switch (range) {
    case 'short':
      return days <= 7;
    case 'mid':
      return days >= 7 && days <= 15;
    case 'long':
      return days >= 28;
    case 'all':
      return true;
  }
}

export function perDayCents(plan: Pick<Plan, 'listedPriceCents' | 'days'>): number | null {
  return plan.days > 0 ? plan.listedPriceCents / plan.days : null;
}

export function perGbCents(plan: Pick<Plan, 'listedPriceCents' | 'data'>): number | null {
  return plan.data.gb && plan.data.gb > 0 ? plan.listedPriceCents / plan.data.gb : null;
}

export interface PlanGroup {
  label: string;
  plans: Plan[];
}

/** Groups plans in listing order and drops groups emptied by the day filter. */
export function groupPlans(plans: Plan[], range: DayRange): PlanGroup[] {
  const groups: PlanGroup[] = [];
  for (const plan of plans) {
    if (!matchesDayRange(plan.days, range)) continue;
    const last = groups[groups.length - 1];
    if (last && last.label === plan.group) last.plans.push(plan);
    else groups.push({ label: plan.group, plans: [plan] });
  }
  return groups;
}

/** Package id of the fixed-data plan with the lowest price per day (the site's "lowest per day" tag). */
export function lowestPerDayId(plans: Plan[]): string | null {
  let best: { id: string; value: number } | null = null;
  for (const plan of plans) {
    if (plan.data.unlimited) continue;
    const value = perDayCents(plan);
    if (value !== null && (!best || value < best.value)) best = { id: plan.packageId, value };
  }
  return best?.id ?? null;
}

export function formatUsd(cents: number): string {
  return `$${(cents / 100).toFixed(2)}`;
}

export function formatDays(days: number): string {
  return `${days} day${days === 1 ? '' : 's'}`;
}

export function clockLabel(clock: ActivationClock): string {
  return clock === 'installation' ? 'from installation' : 'from first connection';
}
