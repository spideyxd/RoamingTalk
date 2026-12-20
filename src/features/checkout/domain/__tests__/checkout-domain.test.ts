import type { Plan } from '@/features/destinations/domain/plans';
import { parsePlanData } from '@/features/destinations/domain/plans';
import { deviceEsimHint } from '../device-hint';
import { suggestEmail, validateCheckoutForm } from '../email';
import { upsellFor } from '../upsell';

describe('suggestEmail', () => {
  it('suggests a close common domain', () => {
    expect(suggestEmail('Ana@Gmial.com')).toBe('ana@gmail.com');
    expect(suggestEmail('ana@hotmial.com')).toBe('ana@hotmail.com');
  });

  it('stays quiet for known or unrelated domains', () => {
    expect(suggestEmail('ana@gmail.com')).toBeNull();
    expect(suggestEmail('ana@company.co.uk')).toBeNull();
    expect(suggestEmail('not-an-email')).toBeNull();
  });
});

describe('validateCheckoutForm', () => {
  it('requires a valid buyer email', () => {
    expect(validateCheckoutForm('ana@', null)?.field).toBe('email');
    expect(validateCheckoutForm('ana@example.com', null)).toBeNull();
  });

  it('rejects a gift recipient that is invalid or the buyer themself', () => {
    expect(validateCheckoutForm('ana@example.com', 'ANA@example.com')?.field).toBe('recipient');
    expect(validateCheckoutForm('ana@example.com', 'bob@')?.field).toBe('recipient');
    expect(validateCheckoutForm('ana@example.com', 'bob@example.com')).toBeNull();
    expect(validateCheckoutForm('ana@example.com', '  ')).toBeNull();
  });
});

describe('upsellFor', () => {
  const plan = (title: string, days: number, id = 'small'): Plan => ({
    packageId: id,
    destinationSlug: 'turkey',
    countryParam: 'turkey',
    cc: 'TR',
    title,
    listedPriceCents: 399,
    days,
    clock: 'first-usage',
    group: 'By data',
    featured: false,
    data: parsePlanData(title),
  });
  const offer = { id: 'big', title: '10 GB - 15 days', gb: 10, days: 15, price: '$8.99', priceNum: 8.99 };

  it('offers a bigger, at-least-as-long plan with the extra cost and data multiple', () => {
    expect(upsellFor(plan('1 GB - 7 days', 7), offer, 399)).toEqual({
      packageId: 'big',
      title: '10 GB · 15 days',
      priceLabel: '$8.99',
      extraCents: 500,
      multiplier: 10,
    });
  });

  it('skips shorter, smaller, unlimited, cheaper or identical offers', () => {
    expect(upsellFor(plan('1 GB - 30 days', 30), offer, 399)).toBeNull();
    expect(upsellFor(plan('20 GB - 7 days', 7), offer, 399)).toBeNull();
    expect(upsellFor(plan('Unlimited - 7 days', 7), offer, 399)).toBeNull();
    expect(upsellFor(plan('1 GB - 7 days', 7), offer, 899)).toBeNull();
    expect(upsellFor(plan('1 GB - 7 days', 7, 'big'), offer, 399)).toBeNull();
  });
});

describe('deviceEsimHint', () => {
  it('maps Android model codes the way the website checkout does', () => {
    expect(deviceEsimHint('android', 'SM-S911B')?.state).toBe('ok');
    expect(deviceEsimHint('android', 'SM-A155F')?.state).toBe('warn');
    expect(deviceEsimHint('android', 'Pixel 8')?.state).toBe('ok');
    expect(deviceEsimHint('android', 'Pixel 2')?.text).toBe('Pixel 2 does not support eSIM.');
    expect(deviceEsimHint('android', 'Redmi Note 13')?.state).toBe('warn');
    expect(deviceEsimHint('android', null)?.state).toBe('unknown');
  });

  it('gives the iPhone floor on iOS and nothing elsewhere', () => {
    expect(deviceEsimHint('ios', 'iPhone 15')?.state).toBe('ok');
    expect(deviceEsimHint('ios', 'iPad Air')?.state).toBe('unknown');
    expect(deviceEsimHint('other', null)).toBeNull();
  });
});
