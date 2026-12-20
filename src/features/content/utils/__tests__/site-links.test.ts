import { hrefForSitePath, normalizeSitePath, resolveSiteLink } from '../site-links';

describe('resolveSiteLink', () => {
  it('routes destination pages to the native country screen', () => {
    expect(resolveSiteLink('/destinations/turkey/')).toEqual({
      type: 'internal',
      path: '/destinations/turkey/',
      href: { pathname: '/destination/[slug]', params: { slug: 'turkey' } },
    });
  });

  it('routes absolute site URLs, query strings and hashes to the same screen', () => {
    const link = resolveSiteLink('https://esimrules.com/destinations/turkey/?plan=x#buy');
    expect(link.type === 'internal' && link.path).toBe('/destinations/turkey/');
  });

  it('routes tools, the device list and order recovery to native screens', () => {
    expect(hrefForSitePath('/tools/esim-check/')).toBe('/tools/esim-check');
    expect(hrefForSitePath('/tools/imei-fee-calculator/')).toBe('/tools/imei-fee-calculator');
    expect(hrefForSitePath('/devices/')).toBe('/devices');
    expect(hrefForSitePath('/order/recover')).toBe('/order/recover');
  });

  it('opens destination spokes and other pages in the generic page screen', () => {
    expect(hrefForSitePath('/destinations/turkey/esim-ban/')).toEqual({
      pathname: '/page/[...path]',
      params: { path: ['destinations', 'turkey', 'esim-ban'] },
    });
  });

  it('keeps payment, order and other-language pages on the web', () => {
    expect(resolveSiteLink('/pay/checkout').type).toBe('external');
    expect(resolveSiteLink('/order/abc123/').type).toBe('external');
    expect(resolveSiteLink('/de/regeln/tuerkei-imei-registrierung/').type).toBe('external');
    expect(resolveSiteLink('https://www.airalo.com/turkey-esim')).toEqual({
      type: 'external',
      url: 'https://www.airalo.com/turkey-esim',
    });
  });

  it('handles mail links and ignores anchors and unsupported schemes', () => {
    expect(resolveSiteLink('mailto:support@esimrules.com').type).toBe('mail');
    expect(resolveSiteLink('#buy').type).toBe('none');
    expect(resolveSiteLink('javascript:alert(1)').type).toBe('none');
  });
});

describe('normalizeSitePath', () => {
  it('produces the /a/b/ form used as the content key', () => {
    expect(normalizeSitePath('/rules/apn-by-country')).toBe('/rules/apn-by-country/');
    expect(normalizeSitePath('')).toBe('/');
  });
});
