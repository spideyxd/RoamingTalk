import type { CatalogEntry, Page } from '@/features/content/types/content';

/** Display name: catalogue name, else the part of the page title before "eSIM", else the slug. */
export function destinationName(entry: CatalogEntry | null, page: Page | null, slug: string): string {
  if (entry?.name) return entry.name.split(',')[0].trim();
  const fromTitle = page?.title.split(/\s+eSIM\b|:/)[0]?.trim();
  if (fromTitle) return fromTitle;
  return slug
    .split('-')
    .map((w) => (w ? w[0].toUpperCase() + w.slice(1) : w))
    .join(' ');
}
