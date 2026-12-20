import type { EsimCheckData } from '@/features/content/types/content';

export type VerdictTone = 'good' | 'warn' | 'bad';

export interface VerdictRow {
  tone: VerdictTone;
  title: string;
  note: string;
  /** Site path for "read more". */
  link?: { label: string; path: string };
}

export interface EsimVerdict {
  rows: VerdictRow[];
  /** Destination page to buy from, unless the phone cannot take an eSIM. */
  buy: { path: string; label: string } | null;
  readMore: { path: string; label: string };
}

const CHECK = 'Check it in a minute: Settings → Mobile network → Add eSIM. If the entry is there, the phone takes one.';

/** Ported from the website's eSIM-check tool. */
export function checkEsim(data: EsimCheckData, modelValue: string, countryCode: string): EsimVerdict | null {
  const option = data.models.find((m) => m.value === modelValue);
  const country = data.countryData[countryCode];
  if (!option || !country) return null;
  const known = data.modelData[modelValue];
  const { tier, os } = option;
  const rows: VerdictRow[] = [];

  if (known) {
    const link = { label: `Read the ${known.name} page`, path: known.url };
    if (known.verdict === 'yes') {
      rows.push({ tone: 'good', title: `eSIM works on the ${known.name}`, note: known.note ?? 'The maker lists eSIM for this model.', link });
    } else if (known.verdict === 'no') {
      rows.push({
        tone: 'bad',
        title: `The ${known.name} has no eSIM`,
        note: known.note ?? 'The maker lists no eSIM for this model — a physical SIM is the only route.',
        link,
      });
    } else {
      rows.push({
        tone: 'warn',
        title: `The ${known.name} depends on the version sold in your country`,
        note: `${known.note ?? 'The same model ships with and without eSIM depending on the market.'} ${CHECK}`,
        link,
      });
    }
  } else if (modelValue === 'android') {
    rows.push({
      tone: 'warn',
      title: 'eSIM support depends on the exact model',
      note: `Unlike iPhone, there is no single Android floor. ${CHECK}`,
      link: { label: 'The device list has a verdict per model', path: '/devices/' },
    });
  } else if (tier === 'floor') {
    rows.push({
      tone: 'bad',
      title: 'This iPhone does not support eSIM',
      note: 'Apple names the floor: iPhone XS, XS Max, XR, or later. The iPhone X and older are below it — a physical SIM is the only route.',
    });
  } else {
    rows.push({
      tone: 'good',
      title: 'This iPhone model supports eSIM',
      note: 'It is at or above Apple’s named floor: iPhone XS, XS Max, XR, or later. Two things the model cannot tell us: a phone locked to a carrier cannot add another carrier’s eSIM, and most iPhones sold in mainland China have no eSIM. Settings → Cellular → “Add eSIM” settles both.',
    });
    rows.push(
      tier === 'dual'
        ? {
            tone: 'good',
            title: 'Two eSIMs can be active at once',
            note: 'Apple lists iPhone 13 models and later, and the iPhone SE (3rd generation), as supporting two active eSIMs.',
          }
        : {
            tone: 'warn',
            title: 'One active eSIM plus a physical SIM',
            note: 'Two active eSIMs need an iPhone 13 or later, or an iPhone SE (3rd generation) — this model runs one eSIM alongside the physical card.',
          },
    );
  }

  const belowIphoneFloor = os === 'ios' && tier === 'floor';
  if (!belowIphoneFloor) {
    const apn = country.apnValue ?? '';
    if (country.apnAndroid === 'manual' && os === 'android') {
      rows.push({
        tone: 'warn',
        title: `Type the APN by hand: ${apn}`,
        note: 'On Android this destination needs the value entered manually — Settings → Mobile network → Access Point Names. Without it there is no data.',
      });
    } else if (country.apnAndroid === 'manual') {
      rows.push({
        tone: 'good',
        title: 'APN sets itself on iPhone',
        note: `Android users must type it by hand here (${apn}) — on iPhone it configures automatically.`,
      });
    } else {
      rows.push({ tone: 'good', title: 'APN sets itself', note: 'This operator configures the APN automatically on both platforms.' });
    }

    if (country.activationSplit) {
      rows.push({
        tone: 'warn',
        title: 'Two clocks: it depends on the package',
        note: 'Some packages here count days from first use, others from the moment you install. Check which one yours is before installing early — the country page names them.',
      });
    } else if (country.activation === 'installation') {
      rows.push({
        tone: 'warn',
        title: 'The clock starts at INSTALLATION',
        note: 'Install this one close to departure: the day-count runs from the moment the profile is installed, not first use.',
      });
    } else {
      rows.push({
        tone: 'good',
        title: 'The clock starts at first use',
        note: 'Install at home safely — days start counting only when the phone first connects in the country.',
      });
    }
  }

  const blocked = belowIphoneFloor || known?.verdict === 'no';
  return {
    rows,
    buy:
      !blocked && country.page && country.fromUsd
        ? { path: country.page, label: `Buy the ${country.name} eSIM — from ${country.fromUsd}` }
        : null,
    readMore: country.page
      ? { path: country.page, label: `Read the full ${country.name} page — rules, dates, sources` }
      : { path: '/destinations/', label: 'All countries' },
  };
}
