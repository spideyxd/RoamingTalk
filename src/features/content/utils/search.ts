import { normalizeSearch } from '@/utils/text';

export { normalizeSearch };

/** City and alternative names → a word in the destination's search key (ported from the site search). */
export const SEARCH_ALIASES: Record<string, string> = {
  dubai: 'emirates',
  abudhabi: 'emirates',
  uae: 'emirates',
  bali: 'indonesia',
  phuket: 'thailand',
  pattaya: 'thailand',
  england: 'kingdom',
  britain: 'kingdom',
  london: 'kingdom',
  scotland: 'kingdom',
  usa: 'united states',
  america: 'united states',
  istanbul: 'turkey',
  antalya: 'turkey',
  tenerife: 'spain',
  mallorca: 'spain',
  goa: 'india',
  tokyo: 'japan',
  seoul: 'korea',
  hurghada: 'egypt',
  sharm: 'egypt',
  holland: 'netherlands',
  hongkong: 'hong',
  zanzibar: 'tanzania',
  boracay: 'philippines',
  cebu: 'philippines',
  palawan: 'philippines',
  manila: 'philippines',
  siargao: 'philippines',
  bangkok: 'thailand',
  samui: 'thailand',
  krabi: 'thailand',
  chiangmai: 'thailand',
  hanoi: 'vietnam',
  danang: 'vietnam',
  saigon: 'vietnam',
  lombok: 'indonesia',
  jakarta: 'indonesia',
  langkawi: 'malaysia',
  penang: 'malaysia',
  kualalumpur: 'malaysia',
  male: 'maldives',
  cancun: 'mexico',
  tulum: 'mexico',
  cabo: 'mexico',
  puntacana: 'dominican',
  barcelona: 'spain',
  madrid: 'spain',
  ibiza: 'spain',
  lisbon: 'portugal',
  porto: 'portugal',
  algarve: 'portugal',
  athens: 'greece',
  santorini: 'greece',
  crete: 'greece',
  mykonos: 'greece',
  milan: 'italy',
  venice: 'italy',
  sicily: 'italy',
  nice: 'france',
  marseille: 'france',
  osaka: 'japan',
  kyoto: 'japan',
  okinawa: 'japan',
  busan: 'korea',
  jeju: 'korea',
  taipei: 'taiwan',
  hochiminh: 'vietnam',
  colombo: 'sri',
  kathmandu: 'nepal',
  marrakech: 'morocco',
  casablanca: 'morocco',
  capetown: 'south africa',
  nairobi: 'kenya',
  tbilisi: 'georgia',
  batumi: 'georgia',
  yerevan: 'armenia',
  baku: 'azerbaijan',
  sydney: 'australia',
  melbourne: 'australia',
  auckland: 'new zealand',
  queenstown: 'new zealand',
  doha: 'qatar',
  riyadh: 'saudi',
  muscat: 'oman',
  bodrum: 'turkey',
  alanya: 'turkey',
  cappadocia: 'turkey',
};

/** Returns the terms to look for: the query itself, plus an alias target for 3+ letter prefixes. */
export function expandSearchQuery(query: string): string[] {
  const compact = normalizeSearch(query).replace(/\s/g, '');
  if (!compact) return [];
  const terms = [normalizeSearch(query)];
  if (compact.length >= 3) {
    const alias = Object.entries(SEARCH_ALIASES).find(([key]) => key.startsWith(compact));
    if (alias) terms.push(alias[1]);
  }
  return terms;
}

/** Builds a safe FTS5 MATCH expression with prefix matching per word. */
export function toFtsQuery(query: string): string | null {
  const words = normalizeSearch(query).split(' ').filter((w) => w.length > 1);
  if (words.length === 0) return null;
  return words.map((w) => `"${w}"*`).join(' ');
}
