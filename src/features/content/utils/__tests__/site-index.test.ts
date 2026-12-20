import { pagesNeedingSync, parseSiteIndexRow, parseSitemap, sectionOfPath } from '../site-index';
import { expandSearchQuery, toFtsQuery } from '../search';

describe('parseSiteIndexRow', () => {
  it('reads countries with price and badge', () => {
    expect(parseSiteIndexRow(['Turkey', 'TR', '/destinations/turkey/', '🇹🇷', 'from $3.99 · rules'])).toEqual({
      entry: {
        path: '/destinations/turkey/',
        kind: 'country',
        name: 'Turkey',
        cc: 'TR',
        flag: '🇹🇷',
        hint: 'from $3.99 · rules',
        fromCents: 399,
        badge: 'rules',
      },
      searchKey: 'turkey tr turkey',
    });
  });

  it('tells cities and devices apart', () => {
    expect(parseSiteIndexRow(['Istanbul, Turkey', 'TR', '/destinations/istanbul/', '🇹🇷', 'city · from $3.99']).entry.kind).toBe('city');
    const device = parseSiteIndexRow(['iPhone 7', '', '/devices/apple/iphone-7/', '📱', 'phone · no eSIM']).entry;
    expect(device).toMatchObject({ kind: 'device', fromCents: null, badge: null });
  });
});

describe('parseSitemap / pagesNeedingSync', () => {
  const xml = `<urlset>
    <url><loc>https://esimrules.com/destinations/turkey/</loc><lastmod>2026-10-20</lastmod></url>
    <url><loc>https://esimrules.com/guides/save-mobile-data-abroad/</loc></url>
    <url><loc>https://esimrules.com/de/regeln/tuerkei-imei-registrierung/</loc><lastmod>2026-10-20</lastmod></url>
    <url><loc>https://esimrules.com/rules/new-rule/</loc><lastmod>2026-12-01</lastmod></url>
  </urlset>`;

  it('skips non-English pages', () => {
    expect(parseSitemap(xml).map((e) => e.path)).toEqual([
      '/destinations/turkey/',
      '/guides/save-mobile-data-abroad/',
      '/rules/new-rule/',
    ]);
  });

  it('selects changed and missing pages only', () => {
    const local = new Map<string, string | null>([
      ['/destinations/turkey/', '2026-10-01'],
      ['/guides/save-mobile-data-abroad/', null],
    ]);
    expect(pagesNeedingSync(parseSitemap(xml), local).map((e) => e.path)).toEqual([
      '/destinations/turkey/',
      '/rules/new-rule/',
    ]);
  });

  it('assigns sections from the path', () => {
    expect(sectionOfPath('/')).toBe('home');
    expect(sectionOfPath('/rules/')).toBe('rules-index');
    expect(sectionOfPath('/devices/apple/iphone-7/')).toBe('devices');
    expect(sectionOfPath('/refund-policy/')).toBe('static');
  });
});

describe('search helpers', () => {
  it('expands city aliases the way the site search does', () => {
    expect(expandSearchQuery('Bali')).toEqual(['bali', 'indonesia']);
    expect(expandSearchQuery('dub')).toEqual(['dub', 'emirates']);
    expect(expandSearchQuery('  ')).toEqual([]);
  });

  it('builds a safe FTS query from free text', () => {
    expect(toFtsQuery('IMEI "fee" Türkiye')).toBe('"imei"* "fee"* "turkiye"*');
    expect(toFtsQuery('a')).toBeNull();
  });
});
