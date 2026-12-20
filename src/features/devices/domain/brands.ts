import type { CatalogEntry } from '@/features/content/types/content';

/** Brand folder in /devices/<brand>/<model>/ paths, e.g. "samsung". */
export function deviceBrand(path: string): string | null {
  const segments = path.split('/').filter(Boolean);
  return segments[0] === 'devices' && segments.length === 3 ? segments[1] : null;
}

const BRAND_LABELS: Record<string, string> = {
  apple: 'Apple',
  samsung: 'Samsung',
  google: 'Google',
  xiaomi: 'Xiaomi',
  honor: 'Honor',
  huawei: 'Huawei',
  sony: 'Sony',
  motorola: 'Motorola',
  oppo: 'Oppo',
  nothing: 'Nothing',
  realme: 'Realme',
  oneplus: 'OnePlus',
  vivo: 'Vivo',
};

export function brandLabel(brand: string): string {
  return BRAND_LABELS[brand] ?? brand.charAt(0).toUpperCase() + brand.slice(1);
}

/** Brands in order of how many models the list covers. */
export function brandsOf(devices: CatalogEntry[]): string[] {
  const counts = new Map<string, number>();
  for (const d of devices) {
    const brand = deviceBrand(d.path);
    if (brand) counts.set(brand, (counts.get(brand) ?? 0) + 1);
  }
  return [...counts.entries()].sort((a, b) => b[1] - a[1]).map(([brand]) => brand);
}
