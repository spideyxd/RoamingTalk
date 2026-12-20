export type DeviceHintState = 'ok' | 'warn' | 'unknown';

export interface DeviceHint {
  state: DeviceHintState;
  text: string;
}

const CHECK = 'Check on the phone: Settings → SIMs → “Add eSIM”.';

/**
 * Best-effort eSIM hint for the buyer's own phone, ported from the website's checkout.
 * `model` is the marketing or model name reported by the OS (expo-device).
 */
export function deviceEsimHint(os: 'ios' | 'android' | 'other', model: string | null): DeviceHint | null {
  if (os === 'ios') {
    if (model && /iPad/i.test(model)) return { state: 'unknown', text: `Only Wi-Fi + Cellular iPads have eSIM. ${CHECK}` };
    return {
      state: 'ok',
      text: 'iPhone XS (2018) and newer support eSIM. iPhone X, 8 and older do not, nor do most iPhones sold in mainland China — Settings → Cellular → “Add eSIM” is the test.',
    };
  }
  if (os !== 'android') return null;

  const name = (model ?? '').replace(/\s*Build.*$/i, '').trim();
  if (!name) return { state: 'unknown', text: `Make sure your phone supports eSIM. ${CHECK}` };
  if (/^SM-(S9\d\d|S7[123]\d|F\d{3}|N98\d)/.test(name)) return { state: 'ok', text: `Samsung ${name} supports eSIM.` };
  if (/^SM-A\d{3}/.test(name)) return { state: 'warn', text: `Galaxy A-series (${name}) usually has no eSIM. ${CHECK}` };

  const pixel = /^Pixel (\d+)/.exec(name);
  if (pixel) {
    const generation = Number(pixel[1]);
    if (generation >= 4) return { state: 'ok', text: `${name} supports eSIM.` };
    return {
      state: 'warn',
      text: generation === 3 ? `${name}: eSIM only on some variants. ${CHECK}` : `${name} does not support eSIM.`,
    };
  }
  if (/Redmi|POCO|Xiaomi|^Mi \d|^M2\d{3}|^2\d{3}[0-9A-Z]{4,}$/i.test(name)) {
    return { state: 'warn', text: `Only a few Xiaomi, Redmi and POCO models have eSIM. ${CHECK}` };
  }
  if (/HUAWEI|HONOR|^[A-Z]{3}-[A-Z]{1,2}\d{1,2}$/i.test(name)) {
    return { state: 'warn', text: `Only a few Huawei and Honor variants have eSIM. ${CHECK}` };
  }
  return { state: 'unknown', text: `Make sure ${name} supports eSIM. ${CHECK}` };
}
