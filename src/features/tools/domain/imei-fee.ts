export type ImeiCountryCode = 'ID' | 'TR' | 'PK' | 'NP' | 'EG';

type Rule =
  | { kind: 'formula'; allowanceUsd: number; dutyPct: number; vatPct: number; vatOnDuty: boolean; note: string }
  | { kind: 'flat'; figures: string[]; note: string }
  | { kind: 'none'; note: string }
  | { kind: 'unpublished'; note: string };

export interface ImeiCountry {
  code: ImeiCountryCode;
  name: string;
  flag: string;
  /** Page that explains the rule. */
  sourcePath: string;
  rule: Rule;
}

/** Formulas from each regulator's own document, read 10 Aug 2026 (mirrors the website calculator). */
export const IMEI_COUNTRIES: ImeiCountry[] = [
  {
    code: 'ID',
    name: 'Indonesia',
    flag: '🇮🇩',
    sourcePath: '/rules/indonesia-imei-registration/',
    rule: {
      kind: 'formula',
      allowanceUsd: 500,
      dutyPct: 10,
      vatPct: 12,
      vatOnDuty: true,
      note: 'VAT base is the dutiable value plus the duty, with the 11/12 adjustment applied.',
    },
  },
  {
    code: 'TR',
    name: 'Türkiye',
    flag: '🇹🇷',
    sourcePath: '/rules/turkey-imei-registration/',
    rule: {
      kind: 'flat',
      figures: ['54 258 TL', '57 241 TL'],
      note: 'A flat fee, not a percentage. Only 54 258 TL is in the Official Gazette (№ 33124, 31 December 2025); 57 241 TL circulates on a travel site, not in the legal text.',
    },
  },
  {
    code: 'PK',
    name: 'Pakistan',
    flag: '🇵🇰',
    sourcePath: '/rules/pakistan-imei-registration/',
    rule: {
      kind: 'none',
      note: 'Temporary registration is free of duty and tax for 120 days from arrival. The 60-day default costs nothing either.',
    },
  },
  { code: 'NP', name: 'Nepal', flag: '🇳🇵', sourcePath: '/destinations/nepal/', rule: { kind: 'none', note: 'The NTA notice states no fee.' } },
  {
    code: 'EG',
    name: 'Egypt',
    flag: '🇪🇬',
    sourcePath: '/destinations/egypt/',
    rule: {
      kind: 'unpublished',
      note: 'Tourists keep a 90-day exemption counted from activation. NTRA publishes no rate for what follows, so nothing is calculated here.',
    },
  },
];

export type ImeiFeeResult =
  | {
      kind: 'formula';
      declaredUsd: number;
      allowanceUsd: number;
      dutiableUsd: number;
      dutyUsd: number;
      dutyPct: number;
      vatBaseUsd: number;
      vatUsd: number;
      vatPct: number;
      totalUsd: number;
      note: string;
    }
  | { kind: 'flat'; figures: string[]; note: string }
  | { kind: 'none'; note: string }
  | { kind: 'unpublished'; note: string };

export function calculateImeiFee(country: ImeiCountry, declaredUsd: number): ImeiFeeResult {
  const rule = country.rule;
  if (rule.kind !== 'formula') return rule;
  const declared = Math.max(0, Number.isFinite(declaredUsd) ? declaredUsd : 0);
  const dutiable = Math.max(0, declared - rule.allowanceUsd);
  const duty = dutiable * (rule.dutyPct / 100);
  const vatBase = (rule.vatOnDuty ? dutiable + duty : dutiable) * (11 / 12);
  const vat = vatBase * (rule.vatPct / 100);
  return {
    kind: 'formula',
    declaredUsd: declared,
    allowanceUsd: rule.allowanceUsd,
    dutiableUsd: dutiable,
    dutyUsd: duty,
    dutyPct: rule.dutyPct,
    vatBaseUsd: vatBase,
    vatUsd: vat,
    vatPct: rule.vatPct,
    totalUsd: duty + vat,
    note: rule.note,
  };
}
