import type { EsimCheckData } from '@/features/content/types/content';
import { DEFAULT_HOURS, estimateTripData, PROFILES, profilePerDayGb } from '../data-calculator';
import { checkEsim } from '../esim-check';
import { calculateImeiFee, IMEI_COUNTRIES } from '../imei-fee';

describe('data calculator', () => {
  it('matches the per-person table published on the website (no hotel Wi-Fi)', () => {
    const rows = PROFILES.map((p) => {
      const day = profilePerDayGb(p.hours, false);
      return [p.key, day, (day * 7).toFixed(1)];
    });
    expect(rows).toEqual([
      ['light', 0.15, '1.1'],
      ['everyday', 0.37, '2.6'],
      ['work', 1.01, '7.1'],
      ['video', 3.08, '21.6'],
    ]);
  });

  it('estimates a trip with travellers, hotel Wi-Fi and the 15% allowance', () => {
    const estimate = estimateTripData({ days: 7, travellers: 2, hours: DEFAULT_HOURS, hotelWifi: true });
    // (1.5×5 + 2×90 + 1×60 + 1×75×0.5) MB/day × 7 days × 2 people × 1.15 / 1024
    expect(estimate?.totalGb).toBeCloseTo((285 * 14 * 1.15) / 1024, 6);
    expect(estimate?.suggestedPlanGb).toBe(5);
    expect(estimate?.breakdown[0].label).toBe('Messaging and social');
  });

  it('returns nothing for zero usage and no plan above 50 GB', () => {
    expect(estimateTripData({ days: 5, travellers: 1, hours: {}, hotelWifi: false })).toBeNull();
    expect(estimateTripData({ days: 30, travellers: 2, hours: { video: 4 }, hotelWifi: false })?.suggestedPlanGb).toBeNull();
  });
});

describe('IMEI fee calculator', () => {
  const indonesia = IMEI_COUNTRIES.find((c) => c.code === 'ID')!;

  it('applies the Indonesian allowance, duty and VAT on duty with the 11/12 base', () => {
    const result = calculateImeiFee(indonesia, 800);
    expect(result).toMatchObject({ kind: 'formula', dutiableUsd: 300, dutyUsd: 30 });
    if (result.kind !== 'formula') throw new Error('expected formula');
    expect(result.vatBaseUsd).toBeCloseTo(302.5, 6);
    expect(result.vatUsd).toBeCloseTo(36.3, 6);
    expect(result.totalUsd).toBeCloseTo(66.3, 6);
  });

  it('charges nothing inside the allowance and never computes unpublished rates', () => {
    expect(calculateImeiFee(indonesia, 450)).toMatchObject({ dutiableUsd: 0, totalUsd: 0 });
    expect(calculateImeiFee(IMEI_COUNTRIES.find((c) => c.code === 'EG')!, 1000).kind).toBe('unpublished');
  });
});

describe('eSIM check', () => {
  const data: EsimCheckData = {
    countryData: {
      CN: { name: 'China', flag: '🇨🇳', page: '/destinations/china/', apnAndroid: 'manual', apnValue: 'globaldata', activation: 'first-usage', activationSplit: false, fromUsd: '$3.99' },
      JP: { name: 'Japan', flag: '🇯🇵', page: null, apnAndroid: 'automatic', apnValue: null, activation: 'installation', activationSplit: false, fromUsd: '$4.99' },
    },
    modelData: {
      'galaxy-a15': { name: 'Galaxy A15', verdict: 'no', url: '/devices/samsung/galaxy-a15/' },
    },
    models: [
      { value: 'x-or-older', group: 'iPhone', label: 'iPhone X or older', tier: 'floor', os: 'ios' },
      { value: '15', group: 'iPhone', label: 'iPhone 15 family', tier: 'dual', os: 'ios' },
      { value: 'galaxy-a15', group: 'Samsung Galaxy', label: 'Galaxy A15', tier: null, os: 'android' },
    ],
  };

  it('blocks buying below the iPhone floor and skips catalogue details', () => {
    const verdict = checkEsim(data, 'x-or-older', 'CN');
    expect(verdict?.rows.map((r) => r.tone)).toEqual(['bad']);
    expect(verdict?.buy).toBeNull();
  });

  it('flags the manual Android APN and offers the country page for a model without eSIM', () => {
    const verdict = checkEsim(data, 'galaxy-a15', 'CN');
    expect(verdict?.rows[0]).toMatchObject({ tone: 'bad', title: 'The Galaxy A15 has no eSIM' });
    expect(verdict?.rows[1].title).toBe('Type the APN by hand: globaldata');
    expect(verdict?.buy).toBeNull();
  });

  it('reports dual eSIM, the installation clock, and links to all countries when there is no page', () => {
    const verdict = checkEsim(data, '15', 'JP');
    expect(verdict?.rows.map((r) => r.title)).toEqual([
      'This iPhone model supports eSIM',
      'Two eSIMs can be active at once',
      'APN sets itself',
      'The clock starts at INSTALLATION',
    ]);
    expect(verdict?.buy).toBeNull();
    expect(verdict?.readMore.path).toBe('/destinations/');
  });
});
