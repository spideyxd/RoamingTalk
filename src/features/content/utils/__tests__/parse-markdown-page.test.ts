import { isMarkdownDocument, parseMarkdownPage } from '../parse-markdown-page';

describe('parseMarkdownPage', () => {
  it('splits title, updated date, summary and body', () => {
    const md = [
      '# Turkey eSIM: Buy and Activate Before You Land',
      '',
      'Source: https://esimrules.com/destinations/turkey/',
      'Author: Nikita Drozdov',
      'Updated: 2026-10-20',
      '',
      '> Six unlimited-data day-tiers on Türk Telekom.',
      '',
      '## Buy before you arrive',
      'Body text.',
    ].join('\n');

    expect(parseMarkdownPage(md)).toEqual({
      title: 'Turkey eSIM: Buy and Activate Before You Land',
      updated: '2026-10-20',
      description: 'Six unlimited-data day-tiers on Türk Telekom.',
      body: '## Buy before you arrive\nBody text.',
    });
  });

  it('keeps the body when the page has no summary line', () => {
    const md = '# Contact\r\n\r\nSource: https://esimrules.com/contact/\r\n\r\nWrite here.\r\n## Before you write';
    const page = parseMarkdownPage(md);
    expect(page.title).toBe('Contact');
    expect(page.updated).toBeNull();
    expect(page.body).toBe('Write here.\n## Before you write');
  });

  it('recognises markdown versus an HTML fallback response', () => {
    expect(isMarkdownDocument('\n# Title')).toBe(true);
    expect(isMarkdownDocument('<!DOCTYPE html><html>')).toBe(false);
  });
});
