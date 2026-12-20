import type { PlanRow } from '@/features/content/repositories/content-repository';
import { groupPlans, lowestPerDayId, matchesDayRange, parsePlanData, perDayCents, toPlan } from '../plans';

const row = (overrides: Partial<PlanRow>): PlanRow => ({
  package_id: 'p',
  destination_slug: 'turkey',
  country_param: 'turkey',
  cc: 'TR',
  title: '1 GB - 7 days',
  price_cents: 399,
  days: 7,
  clock: 'first-usage',
  group_label: 'By data',
  featured: 0,
  sort: 0,
  ...overrides,
});

describe('parsePlanData', () => {
  it('reads GB, MB, unlimited and voice plans', () => {
    expect(parsePlanData('5 GB - 30 days')).toEqual({ label: '5 GB', gb: 5, unlimited: false, includesVoice: false });
    expect(parsePlanData('500 MB - 3 days').gb).toBeCloseTo(0.49, 2);
    expect(parsePlanData('Unlimited - 7 days')).toMatchObject({ gb: null, unlimited: true });
    expect(parsePlanData('3 GB, 50 mins, 25 SMS - 30 days').includesVoice).toBe(true);
  });
});

describe('day ranges (site filter buttons)', () => {
  it.each([
    [7, 'short', true],
    [8, 'short', false],
    [7, 'mid', true],
    [15, 'mid', true],
    [16, 'mid', false],
    [28, 'long', true],
    [15, 'long', false],
  ] as const)('%i days in %s → %s', (days, range, expected) => {
    expect(matchesDayRange(days, range)).toBe(expected);
  });
});

describe('groupPlans / lowestPerDayId', () => {
  const plans = [
    row({ package_id: 'a', title: '1 GB - 7 days', price_cents: 399, days: 7 }),
    row({ package_id: 'b', title: '3 GB - 30 days', price_cents: 599, days: 30 }),
    row({ package_id: 'c', title: 'Unlimited - 30 days', price_cents: 4099, days: 30, group_label: 'Unlimited' }),
  ].map(toPlan);

  it('keeps listing order and drops groups emptied by the filter', () => {
    expect(groupPlans(plans, 'all').map((g) => [g.label, g.plans.length])).toEqual([
      ['By data', 2],
      ['Unlimited', 1],
    ]);
    expect(groupPlans(plans, 'short').map((g) => g.label)).toEqual(['By data']);
  });

  it('picks the cheapest fixed-data plan per day, ignoring unlimited', () => {
    expect(perDayCents(plans[1])).toBeCloseTo(19.97, 2);
    expect(lowestPerDayId(plans)).toBe('b');
  });
});
