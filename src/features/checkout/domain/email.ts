const COMMON_DOMAINS = [
  'gmail.com',
  'yahoo.com',
  'hotmail.com',
  'outlook.com',
  'icloud.com',
  'proton.me',
  'protonmail.com',
  'live.com',
  'me.com',
  'aol.com',
  'gmx.com',
  'mail.com',
  'yandex.com',
  'msn.com',
  'comcast.net',
  'googlemail.com',
];

export function levenshtein(a: string, b: string): number {
  const row = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    let prev = row[0];
    row[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const temp = row[j];
      row[j] = Math.min(row[j] + 1, row[j - 1] + 1, prev + (a[i - 1] === b[j - 1] ? 0 : 1));
      prev = temp;
    }
  }
  return row[b.length];
}

/** Suggests "name@gmail.com" for "name@gmial.com". Returns null when nothing looks mistyped. */
export function suggestEmail(email: string): string | null {
  const match = /^([^@\s]+)@([^@\s]+)$/.exec(email.trim().toLowerCase());
  if (!match) return null;
  const [, local, domain] = match;
  if (COMMON_DOMAINS.includes(domain)) return null;
  const close = COMMON_DOMAINS.find((d) => levenshtein(d, domain) <= 2);
  return close ? `${local}@${close}` : null;
}

export function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.trim());
}

export type CheckoutFormError = { field: 'email' | 'recipient'; message: string };

export function validateCheckoutForm(email: string, recipient: string | null): CheckoutFormError | null {
  if (!isValidEmail(email)) return { field: 'email', message: 'Check the email address — the QR code goes there.' };
  if (recipient !== null && recipient.trim()) {
    if (!isValidEmail(recipient) || recipient.trim().toLowerCase() === email.trim().toLowerCase()) {
      return { field: 'recipient', message: 'Check the second address — that is where their QR goes.' };
    }
  }
  return null;
}
