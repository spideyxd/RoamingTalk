import type { PlanRow } from '@/features/content/repositories/content-repository';
import { toPlan } from '../plans';
import { estimatePlan, shortfallMessage } from '../price-estimator';

const plan = (id: string, title: string, days: number, cents: number) =>
  toPlan({
    package_id: id,
    destination_slug: 'turkey',
    country_param: 'turkey',
    cc: 'TR',
    title,
    price_cents: cents,
    days,
    clock: 'first-usage',
    group_label: 'By data',
    featured: 0,
    sort: 0,
  } satisfies PlanRow);

// Turkey's catalogue as listed on the website.
const turkey = [
  plan('1gb-7', '1 GB - 7 days', 7, 399),
  plan('2gb-15', '2 GB - 15 days', 15, 499),
  plan('3gb-30', '3 GB - 30 days', 30, 599),
  plan('5gb-30', '5 GB - 30 days', 30, 699),
  plan('10gb-15', '10 GB - 15 days', 15, 899),
  plan('10gb-30', '10 GB - 30 days', 30, 999),
  plan('20gb-30', '20 GB - 30 days', 30, 1399),
  plan('unl-3', 'Unlimited - 3 days', 3, 899),
  plan('unl-7', 'Unlimited - 7 days', 7, 1399),
];

describe('estimatePlan', () => {
  it('picks the cheapest plan with enough data and days (the site default: 7 days, 5 GB)', () => {
    const estimate = estimatePlan(turkey, { gb: 5, days: 7 });
    expect(estimate).toMatchObject({ shortOnData: false, shortOnDays: false, perDayCents: 23 });
    expect(estimate?.plan.packageId).toBe('5gb-30');
  });

  it('counts unlimited plans as covering any data amount', () => {
    expect(estimatePlan(turkey, { gb: 20, days: 3 })?.plan.packageId).toBe('unl-3');
  });

  it('falls back to the most data among plans that last long enough', () => {
    const shortList = turkey.filter((p) => p.days === 30 && !p.data.unlimited && (p.data.gb ?? 0) <= 10);
    const estimate = estimatePlan(shortList, { gb: 20, days: 30 });
    expect(estimate?.plan.packageId).toBe('10gb-30');
    expect(estimate?.shortOnData).toBe(true);
    expect(shortfallMessage(estimate!, 'Turkey', { gb: 20, days: 30 })).toBe(
      'The largest Turkey plan for 30 days holds 10 GB, less than the 20 GB you asked for. Plan a top-up.',
    );
  });

  it('falls back to the longest plan when none lasts long enough', () => {
    const estimate = estimatePlan([turkey[0], turkey[1]], { gb: 1, days: 30 });
    expect(estimate?.plan.packageId).toBe('2gb-15');
    expect(shortfallMessage(estimate!, 'Turkey', { gb: 1, days: 30 })).toMatch(/longest Turkey plan runs 15 days/);
  });

  it('returns nothing without plans and no note when the match covers the request', () => {
    expect(estimatePlan([], { gb: 1, days: 1 })).toBeNull();
    expect(shortfallMessage(estimatePlan(turkey, { gb: 1, days: 1 })!, 'Turkey', { gb: 1, days: 1 })).toBeNull();
  });
});
